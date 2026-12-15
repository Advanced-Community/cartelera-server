/**
 * Registry de widgets de la TV (motor config-driven).
 *
 * El admin guarda en `tvs.slides_config` / `empresas.slides_template` una
 * estructura como:
 *   { screens: [ { id, label, layout, widgets: [{ key, formato, meta }] } ] }
 *
 * Este registry traduce cada `key` a su valor dentro del bundle de KPIs que
 * devuelve `GET /api/public/mantenimiento` y declara su render por defecto.
 * Está deliberadamente desacoplado de los componentes para que el backend
 * (utils/mantenimiento.constants.js) sea la Única fuente de catálogo y aquÍ
 * solo exista la resolución de datos + fallbacks de render.
 */

export const WIDGETS_MANTENIMIENTO = {
  // Telemetría de máquina (IGSA): último valor recibido
  velocidad_rpm: {
    label: 'RPM Generador Curex',
    icono: 'gauge',
    acento: '#22c55e',
    tipo: 'count',
    unidad: 'rpm',
    formatoDefault: 'big-number',
    variable: 'velocidad_rpm',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.velocidad_rpm?.valor ?? null,
  },
  temp_refrigerante: {
    label: 'Temp. Generador Curex',
    icono: 'thermometer',
    acento: '#22c55e',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    variable: 'temp_refrigerante',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.temp_refrigerante?.valor ?? null,
  },
  // â”€â”€ TelemetrÍa Curex (Node-RED: SCADA SE_Curex, TAH, ZZ Ingenieros) â”€â”€
  curex_kva: {
    label: 'kVA Curex',
    icono: 'plug-zap',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: 'kVA',
    formatoDefault: 'big-number',
    variable: 'curex_kva',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_kva?.valor ?? null,
  },
  curex_corriente: {
    label: 'Corriente Curex',
    icono: 'waves',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: 'A',
    formatoDefault: 'big-number',
    variable: 'curex_corriente',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_corriente?.valor ?? null,
  },
  curex_factor_potencia: {
    label: 'FP Curex',
    icono: 'percent',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: '',
    formatoDefault: 'big-number',
    decimales: 2,
    variable: 'curex_factor_potencia',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_factor_potencia?.valor ?? null,
  },
  curex_tension_ll: {
    label: 'Tensión L-L',
    icono: 'cable',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    variable: 'curex_tension_ll',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_tension_ll?.valor ?? null,
  },
  curex_tension_ln: {
    label: 'Tensión L-N',
    icono: 'unplug',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    variable: 'curex_tension_ln',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_tension_ln?.valor ?? null,
  },
  curex_frecuencia: {
    label: 'Frecuencia',
    icono: 'activity',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: 'Hz',
    formatoDefault: 'big-number',
    variable: 'curex_frecuencia',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_frecuencia?.valor ?? null,
  },
  curex_temp_galpon: {
    label: 'Temp. Galpón',
    icono: 'warehouse',
    acento: '#fb7185',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    variable: 'curex_temp_galpon',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.curex_temp_galpon?.valor ?? null,
  },
  temp_agua_helada: {
    label: 'Temp. Agua Helada',
    icono: 'droplets',
    acento: '#fb7185',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    variable: 'temp_agua_helada',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.temp_agua_helada?.valor ?? null,
  },
  morrocel_tension_l12: {
    label: 'Tensión L12',
    icono: 'plug',
    acento: '#a78bfa',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    variable: 'morrocel_tension_l12',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.morrocel_tension_l12?.valor ?? null,
  },
  morrocel_tension_l23: {
    label: 'Tensión L23',
    icono: 'cable',
    acento: '#a78bfa',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    variable: 'morrocel_tension_l23',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.morrocel_tension_l23?.valor ?? null,
  },
  morrocel_tension_l31: {
    label: 'Tensión L31',
    icono: 'unplug',
    acento: '#a78bfa',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    variable: 'morrocel_tension_l31',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.morrocel_tension_l31?.valor ?? null,
  },
  morrocel_kva: {
    label: 'kVA Morrocel',
    icono: 'zap',
    acento: '#a78bfa',
    tipo: 'count',
    unidad: 'kVA',
    formatoDefault: 'big-number',
    variable: 'morrocel_kva',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.morrocel_kva?.valor ?? null,
  },
  morrocel_factor_potencia: {
    label: 'FP Morrocel',
    icono: 'scaling',
    acento: '#a78bfa',
    tipo: 'count',
    unidad: '',
    formatoDefault: 'big-number',
    decimales: 2,
    variable: 'morrocel_factor_potencia',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.morrocel_factor_potencia?.valor ?? null,
  },
  // â”€â”€ Variables generales de planta y generador (topics MQTT del bridge) â”€â”€
  evar_volt: {
    label: 'Voltaje Sub Equipos Aux',
    icono: 'power',
    acento: '#fbbf24',
    tipo: 'count',
    unidad: 'V',
    formatoDefault: 'big-number',
    decimales: 1,
    variable: 'evar_volt',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.evar_volt?.valor ?? null,
  },
  evar_kva: {
    label: 'Potencia Sub Equipos Aux',
    icono: 'zap',
    acento: '#fbbf24',
    tipo: 'count',
    unidad: 'kVA',
    formatoDefault: 'big-number',
    decimales: 1,
    variable: 'evar_kva',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.evar_kva?.valor ?? null,
  },
  dse8620_rpm: {
    label: 'RPM Generador Equipos Aux',
    icono: 'cog',
    acento: '#fbbf24',
    tipo: 'count',
    unidad: 'rpm',
    formatoDefault: 'big-number',
    variable: 'dse8620_rpm',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.dse8620_rpm?.valor ?? null,
  },
  dse8620_temp: {
    label: 'Temp. Generador Equipos Aux',
    icono: 'thermometer-sun',
    acento: '#fbbf24',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    decimales: 1,
    variable: 'dse8620_temp',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.dse8620_temp?.valor ?? null,
  },
  cxnfgwk: {
    label: 'Congelación WK',
    icono: 'snowflake',
    acento: '#a3e635',
    tipo: 'count',
    unidad: '',
    formatoDefault: 'big-number',
    variable: 'cxnfgwk',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.cxnfgwk?.valor ?? null,
  },
  cxnfcal1: {
    label: 'Temp. Calandra 1 Novo',
    icono: 'disc',
    acento: '#a3e635',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    variable: 'cxnfcal1',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.cxnfcal1?.valor ?? null,
  },
  cxnfcal2: {
    label: 'Temp. Calandra 2 Novo',
    icono: 'disc-2',
    acento: '#a3e635',
    tipo: 'count',
    unidad: '°C',
    formatoDefault: 'big-number',
    variable: 'cxnfcal2',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.cxnfcal2?.valor ?? null,
  },
  tap_nivel: {
    label: 'Nivel TAP',
    icono: 'droplet',
    acento: '#2dd4bf',
    tipo: 'count',
    unidad: '',
    formatoDefault: 'big-number',
    variable: 'tap_nivel',
    telemetria: true,
    alerta: true,
    value: (b) => b?.telemetria?.variables?.tap_nivel?.valor ?? null,
  },
};

/** Fallback de formato cuando el admin no guardó uno. */
export const DEFAULT_FORMATO_WIDGET = {
  count: 'big-number',
  ratio: 'donut',
  ranking: 'bar',
  lista: 'table',
  serie: 'line',
};

/** Definición de slots por layout (debe espejar LAYOUTS_MANTENIMIENTO del backend). */
export const LAYOUTS_MANTENIMIENTO = {
  hud: [
    { span: 2, size: 'big' },
    { span: 1, size: 'small' },
    { span: 1, size: 'small' },
  ],
  grid2: [{ span: 1 }, { span: 1 }, { span: 1 }, { span: 1 }],
  grid3: [{ span: 1 }, { span: 1 }, { span: 1 }, { span: 1 }, { span: 1 }, { span: 1 }],
  industrial: [
    { span: 2, size: 'big' },
    { span: 1, size: 'tall' },
    { span: 1 },
    { span: 1 },
    { span: 2 },
    { span: 2 },
    { span: 4, size: 'full' },
    { span: 4, size: 'full' },
  ],
  table: [{ span: 4, size: 'full' }],
};

export function getWidgetMeta(key) {
  return WIDGETS_MANTENIMIENTO[key] || null;
}

/**
 * Meta de un widget ya normalizado por normalizeScreens. Las variables
 * dinámicas (MQTT) no están en WIDGETS_MANTENIMIENTO, así que se reconstruye
 * su meta desde la configuración guardada en la pantalla.
 */
export function getWidgetRuntimeMeta(widget) {
  const base = getWidgetMeta(widget?.key);
  if (base) return base;
  if (!widget?.key) return null;
  return {
    key: widget.key,
    label: widget.label || widget.key,
    icono: widget.icono || 'activity',
    acento: '#38bdf8',
    tipo: widget.tipo && widget.tipo !== 'auto' ? widget.tipo : 'count',
    unidad: widget.unidad || '',
    formatoDefault: widget.formato || 'big-number',
    variable: widget.key,
    telemetria: true,
    alerta: true,
    dinamica: true,
  };
}

function getMetaDinamica(bundle, key, variablesConfig = {}) {
  const cfg = variablesConfig?.[key] || {};
  const tele = bundle?.telemetria?.variables?.[key] || bundle?.telemetria?.variables?.[cfg.variable];
  if (!tele && !cfg.label && !cfg.variable) return null;
  return {
    key,
    label: cfg.label || key,
    icono: cfg.icono || 'activity',
    acento: '#38bdf8',
    tipo: 'count',
    unidad: cfg.unidad ?? tele?.unidad ?? '',
    formatoDefault: cfg.formato || 'big-number',
    variable: cfg.variable || key,
    telemetria: true,
    alerta: true,
    dinamica: true,
    value: (b) => b?.telemetria?.variables?.[cfg.variable || key]?.valor ?? null,
  };
}

export function resolveWidgetValue(bundle, key, variablesConfig = {}) {
  const meta = getWidgetMeta(key);

  if (!meta) {

    const variable = variablesConfig?.[key]?.variable || key;

    return bundle?.telemetria?.variables?.[variable]?.valor ?? null;

  }
  if (!meta) return null;
  return meta.value(bundle);
}

/**
 * Lectura completa de una variable de telemetrÍa (valor + estado de umbral).
 * Los widgets de telemetrÍa devuelven el nÚmero plano desde `resolveWidgetValue`
 * para no romper el contrato de tipos; el estado de alerta se consulta aquÍ.
 */
export function getTelemetriaVariable(bundle, key) {
  const meta = getWidgetMeta(key);
  if (meta && !meta.telemetria) return null;
  const variable = meta?.variable || key;

  return (bundle?.telemetria?.variables?.[variable] ?? bundle?.variables?.[variable]) || null;
}

/** true si la variable de telemetrÍa está fuera de su rango operativo. */
export function isAlerta(bundle, key) {
  const v = getTelemetriaVariable(bundle, key);
  return !!(v && v.fuera_de_rango);
}

const NIVEL_COLOR = {
  ok: 'var(--col-success)',
  aviso: 'var(--col-warn)',
  peligro: 'var(--col-danger)',
};

function zonaPorTramos(valor, tramos) {
  for (const [hasta, nivel] of tramos) {
    if (valor <= hasta) return { nivel, color: NIVEL_COLOR[nivel] };
  }
  return { nivel: 'peligro', color: NIVEL_COLOR.peligro };
}

// Zonas operativas heredadas del tablero Grafana (colorMode: value).
// Solo se usan cuando la variable no tiene umbral activo configurado en el admin.
const ZONAS_GRAFANA = {
  curex_tension_ll: (v) => zonaPorTramos(v, [[368.6, 'peligro'], [372.4, 'aviso'], [387.6, 'ok'], [391.4, 'aviso'], [Infinity, 'peligro']]),
  curex_tension_ln: (v) => zonaPorTramos(v, [[213.4, 'peligro'], [215.6, 'aviso'], [224.4, 'ok'], [226.6, 'aviso'], [Infinity, 'peligro']]),
  morrocel_tension_l12: (v) => zonaPorTramos(v, [[13524, 'peligro'], [14076, 'ok'], [Infinity, 'peligro']]),
  morrocel_tension_l23: (v) => zonaPorTramos(v, [[13524, 'peligro'], [14076, 'ok'], [Infinity, 'peligro']]),
  morrocel_tension_l31: (v) => zonaPorTramos(v, [[13524, 'peligro'], [14076, 'ok'], [Infinity, 'peligro']]),
  curex_frecuencia: (v) => zonaPorTramos(v, [[58.8, 'peligro'], [61.2, 'ok'], [Infinity, 'peligro']]),
  curex_kva: (v) => zonaPorTramos(v, [[350, 'ok'], [400, 'aviso'], [Infinity, 'peligro']]),
  morrocel_kva: (v) => zonaPorTramos(v, [[350, 'ok'], [400, 'aviso'], [Infinity, 'peligro']]),
  curex_temp_galpon: (v) => zonaPorTramos(v, [[20, 'peligro'], [26, 'ok'], [28, 'aviso'], [Infinity, 'peligro']]),
  temp_agua_helada: (v) => zonaPorTramos(v, [[80, 'ok'], [Infinity, 'peligro']]),
  dse8620_temp: (v) => zonaPorTramos(v, [[96, 'ok'], [100, 'aviso'], [Infinity, 'peligro']]),
  dse8620_rpm: (v) => (v === 0 ? null : v < 1746 ? { nivel: 'peligro', color: NIVEL_COLOR.peligro } : { nivel: 'ok', color: NIVEL_COLOR.ok }),
};

/**
 * Zona de color de una variable de telemetría.
 * Prioridad: umbral activo del admin (min/max) → zonas Grafana → sin zona (acento).
 */
export function getZona(bundle, key) {
  const meta = getWidgetMeta(key);
  if (meta && !meta.telemetria) return null;
  const lectura = getTelemetriaVariable(bundle, key);
  const bruto = lectura?.valor;
  if (bruto === null || bruto === undefined) return null;
  const valor = Number(bruto);
  if (!Number.isFinite(valor)) return null;

  const umbral = lectura?.umbral;
  if (umbral && (umbral.minimo !== null || umbral.maximo !== null)) {
    const min = umbral.minimo;
    const max = umbral.maximo;
    const span = Math.abs((max ?? min) - (min ?? max));
    const banda = span * 0.03;
    if ((min !== null && valor < min) || (max !== null && valor > max)) {
      return { nivel: 'peligro', color: NIVEL_COLOR.peligro };
    }
    if ((min !== null && valor < min + banda) || (max !== null && valor > max - banda)) {
      return { nivel: 'aviso', color: NIVEL_COLOR.aviso };
    }
    return { nivel: 'ok', color: NIVEL_COLOR.ok };
  }

  const zona = ZONAS_GRAFANA[meta?.variable || key];
  return zona ? zona(valor) : null;
}

function enRango(valor, rango) {
  if (!rango) return false;
  const min = rango.min === '' || rango.min === null || rango.min === undefined ? null : Number(rango.min);
  const max = rango.max === '' || rango.max === null || rango.max === undefined ? null : Number(rango.max);
  if (min === null && max === null) return false;
  if (min !== null && !Number.isFinite(min)) return false;
  if (max !== null && !Number.isFinite(max)) return false;
  return (min === null || valor >= min) && (max === null || valor <= max);
}

export function getZonaConfigurada(bundle, key, umbrales) {
  const lectura = getTelemetriaVariable(bundle, key);
  const bruto = lectura?.valor;
  if (bruto === null || bruto === undefined) return null;
  const valor = Number(bruto);
  if (!Number.isFinite(valor)) return null;
  const rangos = umbrales || {};
  if (enRango(valor, rangos.critico)) return { nivel: 'peligro', color: NIVEL_COLOR.peligro };
  if (enRango(valor, rangos.aviso)) return { nivel: 'aviso', color: NIVEL_COLOR.aviso };
  if (enRango(valor, rangos.normal)) return { nivel: 'ok', color: NIVEL_COLOR.ok };
  return getZona(bundle, key);
}

const OVERVIEW_HEIGHT_PATTERN = [1, 1.2, 0.85, 1.1, 0.9, 1.25, 1.05, 1.15];

const OVERVIEW_COL_PATTERNS = [
  [1, 1, 1, 1, 1, 1],
  [1.5, 1, 0.8, 1.2],
  [0.8, 1.25, 1, 1.45],
  [1.1, 0.75, 1.3, 1],
  [1, 1.6, 0.9, 1.1, 0.8],
];

/** Mosaico variado (rects en %) para la pantalla resumen generada. */
export function overviewRects(count) {
  if (!count || count <= 0) return [];

  const rows = Math.min(count, Math.max(1, Math.round(count / 4)));
  const counts = [];
  let remaining = count;
  for (let i = 0; i < rows; i += 1) {
    const rowsLeft = rows - i;
    const take = Math.ceil(remaining / rowsLeft);
    counts.push(take);
    remaining -= take;
  }

  const weights = counts.map((_, i) => OVERVIEW_HEIGHT_PATTERN[i % OVERVIEW_HEIGHT_PATTERN.length]);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const rowTops = [];
  let acc = 0;
  for (let r = 0; r < rows; r += 1) {
    rowTops.push(Number(acc.toFixed(3)));
    acc += (weights[r] / totalWeight) * 100;
  }
  rowTops.push(100);

  const rects = [];

  for (let r = 0; r < rows; r += 1) {
    const perRow = counts[r];
    if (perRow <= 0) continue;
    const y = rowTops[r];
    const rowHeight = Number((rowTops[r + 1] - y).toFixed(3));
    const pattern = OVERVIEW_COL_PATTERNS[r % OVERVIEW_COL_PATTERNS.length];
    const colWeights = Array.from({ length: perRow }, (_, c) => pattern[c % pattern.length]);
    const totalCol = colWeights.reduce((a, b) => a + b, 0);
    const colBounds = [0];
    let cacc = 0;

    for (let c = 0; c < perRow; c += 1) {
      cacc += (colWeights[c] / totalCol) * 100;
      colBounds.push(c === perRow - 1 ? 100 : Number(cacc.toFixed(3)));
    }

    for (let c = 0; c < perRow; c += 1) {
      const x = colBounds[c];
      const right = colBounds[c + 1];
      rects.push({
        x,
        y,
        w: Number((right - x).toFixed(3)),
        h: rowHeight,
      });
    }
  }

  return rects;
}

/** Slots (key + rect) para la pantalla resumen: todas las variables visibles. */
function buildOverviewWidgets(variablesConfig) {
  const entries = Object.entries(variablesConfig || {})
    .map(([key, cfg]) => ({ key, cfg: cfg || {} }))
    .filter(({ cfg }) => cfg.visible !== false)
    .sort((a, b) => ((a.cfg.order ?? 0) - (b.cfg.order ?? 0)) || a.key.localeCompare(b.key));

  const rects = overviewRects(entries.length);

  return entries.map(({ key }, index) => {
    const rect = rects[index] || {};
    return {
      key,
      x: typeof rect.x === 'number' ? rect.x : null,
      y: typeof rect.y === 'number' ? rect.y : null,
      w: typeof rect.w === 'number' ? rect.w : null,
      h: typeof rect.h === 'number' ? rect.h : null,
      order: index,
    };
  });
}

/** Sanea la config guardada por el admin y devuelve solo pantallas válidas. */
export function normalizeScreens(slidesConfig, variablesConfig = slidesConfig?.variables) {
  if (!slidesConfig || !Array.isArray(slidesConfig.screens)) return [];
  return slidesConfig.screens
    .map((screen, idx) => {
      const isResumen = screen.resumen === true;
      const rawWidgets = isResumen
        ? buildOverviewWidgets(variablesConfig)
        : Array.isArray(screen.widgets)
          ? screen.widgets
          : [];

      return {
      id: screen.id || `screen-${idx}`,
      label: screen.label || `PANTALLA ${idx + 1}`,
      layout: LAYOUTS_MANTENIMIENTO[screen.layout] ? screen.layout : 'grid2',
      theme: screen.theme,
      code: screen.code,
      resumen: isResumen,
      widgets: rawWidgets
            .map((w, wi) => {
              const meta = w && (getWidgetMeta(w.key) || getMetaDinamica(null, w.key, variablesConfig));
              if (!w || !meta) return null;
              const cfg = variablesConfig?.[w.key] || {};
              const animacion = [cfg.animacion, w.animacion].find(
                (valor) => valor && valor !== 'auto'
              ) || 'auto';
              return {
                key: w.key,
                formato: cfg.formato || w.formato || DEFAULT_FORMATO_WIDGET[meta.tipo] || meta.formatoDefault || 'big-number',
                tipo: cfg.tipo || w.tipo || 'auto',
                size: cfg.size || w.size || null,
                x: typeof w.x === 'number' ? w.x : null,
                y: typeof w.y === 'number' ? w.y : null,
                w: typeof w.w === 'number' ? w.w : null,
                h: typeof w.h === 'number' ? w.h : null,
                animacion,
                label: cfg.label || w.label || meta.label,
                unidad: cfg.unidad ?? w.unidad ?? meta.unidad ?? '',
                icono: cfg.icono || w.icono || meta.icono || '',
                umbrales: cfg.umbrales || w.umbrales || null,
                fondo: cfg.fondo || w.fondo || null,
                colores: cfg.colores || w.colores || null,
                estilos: cfg.estilos || w.estilos || null,
                order: isResumen ? wi : (cfg.order ?? w.order ?? wi),
                visible: cfg.visible ?? w.visible ?? true,
                meta: w.meta,
                dinamica: !!meta.dinamica,

                variable: meta.variable || w.key,
              };
            })
            .filter((w) => w && w.visible !== false)
            .sort((a, b) => a.order - b.order),
      };
    })
    .filter((screen) => screen.widgets.length > 0);
}

/**
 * Pantallas aditivas (complemento de mantenimiento) que se ANEXAN a la
 * rotación por defecto sin reemplazarla. `slidesConfig.complemento` usa el
 * mismo formato que `screens`.
 */
export function normalizeComplemento(slidesConfig) {
  if (!slidesConfig || !Array.isArray(slidesConfig.complemento)) return [];
  return normalizeScreens({ screens: slidesConfig.complemento }, slidesConfig.variables);
}

