// ============================================================
// scripts/mqtt-bridge.js — Puente MQTT → API de telemetría
//
// Se subscribe a los topics de telemetría del broker (el mismo que mira
// MQTT Studio), traduce cada topic a una variable del catálogo y
// publica lotes en POST /api/public/mantenimiento/telemetria cada 2 s
// (los parámetros eléctricos cambian cada segundo).
//
// Configuración por api-server/.env:
//   MQTT_HOST / MQTT_PORT / MQTT_USERNAME / MQTT_PASSWORD
//   MQTT_TOPICS       lista separada por comas (vacío = todos los topics)
//   MQTT_MAP          JSON opcional { "topic": { variable, maquina } }
//                     que reemplaza el mapeo por defecto
//   MQTT_DEFAULT_MACHINE  máquina para topics dinámicos sin máquina (default CUREX)
//   MQTT_MAP_REFRESH_MS   cadencia de refresco del mapeo dinámico (default 60000)
//   TELEMETRIA_URL    endpoint de ingesta (default localhost:<PORT>)
//   INGEST_TOKEN      token del API (el mismo del .env del servidor)
//   FLUSH_MS          cadencia del lote (default 5000)
//   DRY_RUN=1         no hace POST, imprime el lote (útil para probar)
//
// Uso:  node scripts/mqtt-bridge.js
// ============================================================
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mqtt = require('mqtt');

// ── Mapeo por defecto topic → variable (nombres canónicos del catálogo) ──
// `maquina` debe existir en la tabla `maquinas` de la empresa 3; si no
// existe, la API descarta la lectura con "máquina no encontrada" (no es
// fatal: ajustá el nombre o creala en el panel de máquinas).
const MAPA_DEFECTO = {
  // SCADA SE_Curex — máquina 'CUREX' (id 7 de la tabla maquinas, empresa 3)
  secrxkva:  { variable: 'curex_kva',             maquina: 'CUREX' },
  secrxamp:  { variable: 'curex_corriente',       maquina: 'CUREX' },
  secrxfp:   { variable: 'curex_factor_potencia', maquina: 'CUREX' },
  secrxvl:   { variable: 'curex_tension_ll',      maquina: 'CUREX' },
  secrxvf:   { variable: 'curex_tension_ln',      maquina: 'CUREX' },
  secrxfrec: { variable: 'curex_frecuencia',      maquina: 'CUREX' },
  // IGSA: RPM y temperatura del generador Curex
  'IGSA/rpm':      { variable: 'velocidad_rpm',     maquina: 'CUREX' },
  'IGSA/cooltemp': { variable: 'temp_refrigerante', maquina: 'CUREX' },
  'TAH/temp':      { variable: 'temp_agua_helada',  maquina: 'CUREX' },
  // Vamp255: topic con las 5 eléctricas de Corpoelec — parseo especial
  vamp255: { variable: 'vamp255', maquina: 'VAMP255' },
  // Equipos auxiliares (evar_*, dse8620_*) y congelación/Novo (cxnf*) — máquina CUREX
  evar_volt:    { variable: 'evar_volt',    maquina: 'CUREX' },
  evar_kva:     { variable: 'evar_kva',     maquina: 'CUREX' },
  dse8620_rpm:  { variable: 'dse8620_rpm',  maquina: 'CUREX' },
  dse8620_temp: { variable: 'dse8620_temp', maquina: 'CUREX' },
  cxnfgwk:      { variable: 'cxnfgwk',     maquina: 'CUREX' },
  cxnfcal1:     { variable: 'cxnfcal1',    maquina: 'CUREX' },
  cxnfcal2:     { variable: 'cxnfcal2',    maquina: 'CUREX' },
  // Tanque TAP: payload JSON {"estado":"Nivel Normal", "valor":1} — el parser JSON ya extrae 'valor'
  taplevel:     { variable: 'tap_nivel',    maquina: 'CUREX' },
};

const cfg = {
  host: process.env.MQTT_HOST || 'localhost',
  port: Number(process.env.MQTT_PORT || 1883),
  username: process.env.MQTT_USERNAME || undefined,
  password: process.env.MQTT_PASSWORD || undefined,
  topics: (process.env.MQTT_TOPICS || '').split(',').map((t) => t.trim()).filter(Boolean),
  mapaExtra: (() => { try { return JSON.parse(process.env.MQTT_MAP || '{}'); } catch { return {}; } })(),
  defaultMachine: process.env.MQTT_DEFAULT_MACHINE || 'CUREX',
  mapRefreshMs: Number(process.env.MQTT_MAP_REFRESH_MS || 60000),
  url: process.env.TELEMETRIA_URL
    || `http://localhost:${process.env.PORT || 8000}/api/public/mantenimiento/telemetria`,
  token: process.env.INGEST_TOKEN,
  flushMs: Number(process.env.FLUSH_MS || 2000),
  dryRun: process.env.DRY_RUN === '1',
};

const MAPA = { ...MAPA_DEFECTO, ...cfg.mapaExtra };
let MAPA_DINAMICO = {};

// ── Traslado de lecturas ─────────────────────────────────────────
// Acumula lecturas entre flushes y las envía en un solo lote.
let lote = [];
let loteDescubiertos = [];
const vistosDescubiertos = new Map(); // topic -> ts
const DISCOVERY_THROTTLE_MS = Number(process.env.MQTT_DISCOVERY_THROTTLE_MS || 30000);

function normalizarValor(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw === 'boolean') return String(raw);
  if (typeof raw === 'object') return JSON.stringify(raw).slice(0, 255);
  const texto = String(raw).trim();
  if (!texto) return null;
  const numero = Number(texto.replace(',', '.'));
  return Number.isFinite(numero) ? numero : texto.slice(0, 255);
}

function extraerValorPayload(texto) {
  const directo = normalizarValor(texto);
  if (directo === null) return null;
  // Si es JSON, priorizar campos de valor/estado antes que el JSON completo.
  if (texto.startsWith('{') || texto.startsWith('[')) {
    try {
      const obj = JSON.parse(texto);
      if (Array.isArray(obj)) return normalizarValor(obj[0]);
      if (obj && typeof obj === 'object') {
        for (const key of ['valor', 'value', 'status', 'estado', 'nivel', 'raw']) {
          if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
            return normalizarValor(obj[key]);
          }
        }
      }
    } catch { /* fallback al texto original */ }
  }
  return directo;
}

function agregarLectura(topic, variable, valor, maquina, unidad) {
  const normalizado = normalizarValor(valor);
  if (normalizado === null) return;
  if (lote.length >= 200) {
    // Salvaguarda: flush de emergencia para no exceder el límite del API.
    enviarLote(true);
  }
  lote.push({ variable, valor: normalizado, maquina, unidad: unidad || undefined, topic });
}

function flushDescubiertos() {
  if (loteDescubiertos.length === 0) return;
  const pendientes = loteDescubiertos;
  loteDescubiertos = [];
  if (cfg.dryRun || !cfg.token) return;
  const url = cfg.url.replace(/\/telemetria(\?.*)?$/, '/telemetria/discovery$1');
  fetch(`${url}${url.includes('?') ? '&' : '?'}empresa_id=3`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-ingest-token': cfg.token },
    body: JSON.stringify({ topics: pendientes }),
  }).catch((e) => console.error('[puente] discovery fallo:', e.message));
}

async function refrescarMapaDinamico() {
  if (!cfg.token) return;
  const url = cfg.url.replace(/\/telemetria(\?.*)?$/, '/telemetria/topics$1');
  try {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}empresa_id=3`, {
      headers: { 'x-ingest-token': cfg.token },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      console.error('[puente] no se pudo leer topics activos:', res.status, json?.error?.message || json);
      return;
    }
    const siguiente = {};
    for (const item of json.data || []) {
      if (!item?.topic || !item?.variable_key) continue;
      siguiente[item.topic] = {
        variable: item.variable_key,
        maquina: item.maquina_nombre || cfg.defaultMachine,
        unidad: item.unidad || undefined,
      };
    }
    const anteriores = Object.keys(MAPA_DINAMICO).length;
    MAPA_DINAMICO = siguiente;
    const total = Object.keys(MAPA_DINAMICO).length;
    if (total !== anteriores) {
      console.log(`[puente] topics dinámicos activos: ${total}`);
    }
  } catch (e) {
    console.error('[puente] fallo al leer topics activos:', e.message);
  }
}

function enviarLote(forzado = false) {
  flushDescubiertos();
  if (lote.length === 0) return;
  const pendiente = lote;
  lote = [];

  if (cfg.dryRun) {
    const resumen = pendiente.map((l) => `${l.variable}=${l.valor}`).join(' | ');
    console.log(`[DRY-RUN] lote de ${pendiente.length}: ${resumen}`);
    return;
  }
  if (!cfg.token) {
    console.error(`[puente] INGEST_TOKEN no definido; lote de ${pendiente.length} descartado.`);
    return;
  }

  const body = { maquina: undefined, lecturas: pendiente.map(({ variable, valor, maquina, unidad, topic }) => ({ variable, valor, maquina, unidad, topic })) };
  fetch(`${cfg.url}?empresa_id=3`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-ingest-token': cfg.token },
    body: JSON.stringify(body),
  })
    .then(async (res) => {
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        console.error('[puente] API rechazó el lote:', res.status, json?.error?.message || json);
        return;
      }
      const d = json.data;
      const avisos = d?.errores?.length ? ` | avisos: ${d.errores.map((e) => `${e.variable ?? e.maquina}=${e.motivo}`).join(', ')}` : '';
      console.log(`[puente] lote enviado: ${d.recibidos} recibidos, ${d.aceptadas} aceptadas, ${d.descartadas} descartadas${avisos}`);
    })
    .catch((e) => console.error('[puente] fallo al enviar lote:', e.message));
  if (forzado) return; // el flush programado sigue igual
}

// ── Lectura de un mensaje MQTT ───────────────────────────────────
function reportarDescubierto(topic, payload, valor = null) {
  const ahora = Date.now();
  const prev = vistosDescubiertos.get(topic) || 0;
  if (ahora - prev < DISCOVERY_THROTTLE_MS) return;
  vistosDescubiertos.set(topic, ahora);
  const texto = payload.toString().slice(0, 200);
  loteDescubiertos.push({ topic, payload_muestra: texto, ultimo_valor: normalizarValor(valor), ultima_vez: new Date(ahora).toISOString() });
  if (loteDescubiertos.length > 200) loteDescubiertos = loteDescubiertos.slice(-200);
}

function procesarMensaje(topic, payload) {
  const texto = payload.toString().trim();
  const regla = MAPA_DINAMICO[topic] || MAPA[topic];
  if (!regla) { reportarDescubierto(topic, payload, extraerValorPayload(texto)); return; }

  if (topic === 'vamp255') {
    // Formato observado: [[L12,L23,L31],[S,PF]] (PF puede venir en % o 0-1)
    try {
      const parsed = JSON.parse(texto);
      const [tensiones, sYfp] = Array.isArray(parsed) ? parsed : [[], []];
      if (Array.isArray(tensiones)) {
        const clavesTension = ['morrocel_tension_l12', 'morrocel_tension_l23', 'morrocel_tension_l31'];
        tensiones.slice(0, 3).forEach((v, i) => agregarLectura(topic, clavesTension[i], Number(v), regla.maquina, 'V'));
      }
      if (Array.isArray(sYfp)) {
        if (Number.isFinite(Number(sYfp[0]))) agregarLectura(topic, 'morrocel_kva', Number(sYfp[0]), regla.maquina, 'kVA');
        const pfBruto = Number(sYfp[1]);
        if (Number.isFinite(pfBruto)) agregarLectura(topic, 'morrocel_factor_potencia', pfBruto > 1 ? pfBruto / 100 : pfBruto, regla.maquina, '');
      }
    } catch {
      console.warn(`[puente] vamp255 payload no parseable: ${texto.slice(0, 80)}`);
    }
    return;
  }

  // Números, textos (BAJO, conectado...) o JSON con campos valor/estado/status.
  const valor = extraerValorPayload(texto);
  if (valor !== null) agregarLectura(topic, regla.variable, valor, regla.maquina, regla.unidad);
}

// ── Cliente MQTT ─────────────────────────────────────────────────
let client = null;
let flushTimer = null;
let mapTimer = null;

function start() {
  if (client) return client;
  const topicos = cfg.topics.length ? cfg.topics : ['#'];
  client = mqtt.connect({
    host: cfg.host,
    port: cfg.port,
    username: cfg.username,
    password: cfg.password,
    keepalive: 60,
    reconnectPeriod: 3000,
    connectTimeout: 45000,
  });

  client.on('connect', () => {
    console.log(`[puente] conectado a ${cfg.host}:${cfg.port} — topics: ${topicos.join(', ')}`);
    console.log(`[puente] destino: ${cfg.url}${cfg.dryRun ? ' (DRY RUN)' : ''}`);
    client.subscribe(topicos, (err) => {
      if (err) console.error('[puente] error al subscribir:', err.message);
    });
    refrescarMapaDinamico();
  });

  client.on('reconnect', () => console.log('[puente] reconectando…'));
  client.on('error', (e) => console.error('[puente] error MQTT:', e.message));
  client.on('message', (topic, payload) => {
    try { procesarMensaje(topic, payload); } catch (e) { console.error('[puente] error procesando', topic, e.message); }
  });

  flushTimer = setInterval(() => enviarLote(), cfg.flushMs);
  mapTimer = setInterval(refrescarMapaDinamico, cfg.mapRefreshMs);
  return client;
}

function stop() {
  if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  if (mapTimer) { clearInterval(mapTimer); mapTimer = null; }
  if (client) { enviarLote(true); client.end(true); client = null; }
}

module.exports = { start, stop };

// Uso como CLI: node scripts/mqtt-bridge.js
if (require.main === module) {
  start();
  process.on('SIGINT', () => { stop(); process.exit(0); });
}
