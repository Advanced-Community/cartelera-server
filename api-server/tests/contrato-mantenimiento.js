/**
 * tests/contrato-mantenimiento.js — Test de contrato backend <-> tv-display
 *
 *   npm run test:contrato
 *
 * 1. Compara catálogos (widgets, layouts, formatos) del backend contra el registry de la TV.
 * 2. Siembra datos en una transacción y verifica que CADA widget del registry resuelva
 *    el TIPO que declara su catálogo contra el bundle real.
 * 3. Verifica los valores esperados de cada KPI/ranking/lista.
 * 4. Verifica el saneo de normalizeScreens().
 *
 * Deja la tabla como estaba (borra solo las filas con prefijo CONTRACT-).
 */
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const C = require('../utils/mantenimiento.constants');
// Ojo: el servicio se exporta como instancia. Desestructurar el método perdería
// el `this` interno (getBundleKPIs llama a this.getTelemetria).
const mantenimientoService = require('../services/mantenimiento.service');
const getBundleKPIs = (empresa, mes, maquinaId) =>
  mantenimientoService.getBundleKPIs(empresa, mes, maquinaId);

let ok = 0;
let fail = 0;
function check(label, cond, extra = '') {
  if (cond) {
    ok++;
    console.log(`OK   ${label}${extra ? ' -> ' + extra : ''}`);
  } else {
    fail++;
    console.log(`FAIL ${label}${extra ? ' -> ' + extra : ''}`);
  }
}

const EMPRESA = 3;
const MARCA = 'CONTRACT-';
const MAQUINA_CONTRATO = 'CONTRACT-MACHINE';

/* Fechas relativas al día de hoy, siempre dentro del mes en curso: el test no
   debe romperse al cambiar de mes ni depender del calendario. */
const hoy = new Date();
const diaHoy = hoy.getDate();
const pad = (n) => String(n).padStart(2, '0');
const fecha = (diasAtras, hora = '08:00:00') => {
  const d = new Date(hoy);
  d.setDate(Math.max(1, diaHoy - diasAtras));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hora}`;
};

(async () => {
  const registryUrl = 'file:///' + path.resolve(__dirname, '../../tv-display/src/data/widgetRegistry.js').replace(/\\/g, '/');
  const R = await import(registryUrl);

  // ── 0. El componente de la TV debe implementar todos los formatos declarados ──
  const compPath = path.resolve(__dirname, '../../tv-display/src/components/slides/SlideWidgetScreen.jsx');
  const comp = require('fs').readFileSync(compPath, 'utf8');
  const formatos = [...new Set([...Object.values(C.DEFAULT_FORMATO_WIDGET), ...C.WIDGETS_MANTENIMIENTO.flatMap((w) => w.formatos || [])])];
  const faltan = formatos.filter((f) => !new RegExp(`['"]?${f}['"]?\\s*:`).test(comp));
  check('Componente TV: implementa todos los formatos del catálogo', faltan.length === 0,
    faltan.length ? `faltan: ${faltan.join(', ')}` : `${formatos.length} formatos: ${formatos.join(', ')}`);

  // ── 1. Catálogo: claves de widgets ───────────────────────────
  const backKeys = C.WIDGETS_MANTENIMIENTO.map((w) => w.key).sort();
  const regKeys = Object.keys(R.WIDGETS_MANTENIMIENTO).sort();
  const soloBackend = backKeys.filter((k) => !regKeys.includes(k));
  const soloTv = regKeys.filter((k) => !backKeys.includes(k));
  check('Widgets: mismas claves backend <-> TV', soloBackend.length === 0 && soloTv.length === 0,
    `${backKeys.length} widgets | solo backend: [${soloBackend}] | solo TV: [${soloTv}]`);

  // tipo y unidad deben coincidir
  const tiposDistintos = backKeys.filter(
    (k) => C.WIDGETS_MANTENIMIENTO.find((w) => w.key === k).tipo !== R.WIDGETS_MANTENIMIENTO[k].tipo
  );
  check('Widgets: mismo "tipo" en ambas fuentes', tiposDistintos.length === 0, `distintos: [${tiposDistintos}]`);

  // ── 2. Catálogo: layouts ─────────────────────────────────────
  const backLayouts = C.LAYOUTS_MANTENIMIENTO.map((l) => `${l.key}:${l.slots.length}`).sort();
  const regLayouts = Object.entries(R.LAYOUTS_MANTENIMIENTO).map(([k, s]) => `${k}:${s.length}`).sort();
  check('Layouts: mismos slots backend <-> TV', JSON.stringify(backLayouts) === JSON.stringify(regLayouts),
    `backend=${backLayouts} tv=${regLayouts}`);

  // ── 3. Catálogo: formatos por defecto ────────────────────────
  check('Formatos default: iguales backend <-> TV',
    JSON.stringify(C.DEFAULT_FORMATO_WIDGET) === JSON.stringify(R.DEFAULT_FORMATO_WIDGET),
    JSON.stringify(C.DEFAULT_FORMATO_WIDGET));

  // ── 4. Datos reales: todos los widgets deben resolver ────────
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: +(process.env.DB_PORT || 3306),
  });
  const mes = new Date().toISOString().slice(0, 7);
  // Limpieza previa: el script es reentrante aunque una corrida previa haya fallado.
  await db.execute('DELETE FROM solicitudes_mantenimiento WHERE equipo LIKE ?', [`${MARCA}%`]);
  // [equipo, codigo_ot, tipo, prioridad, estado, descripcion, horas, fecha_inicio, fecha_fin]
  const filas = [
    [`${MARCA}A`, 'OT-CONTR-1', 'correctivo', 'alta', 'abierta', 'Falla de rodamiento', 0, null, null],
    [`${MARCA}A`, 'OT-CONTR-2', 'correctivo', 'media', 'en_progreso', 'Cambio de aceite', 2, fecha(2), null],
    [`${MARCA}A`, 'OT-CONTR-3', 'correctivo', 'baja', 'en_espera', 'Ajuste de alineación', 3, fecha(3), null],
    [`${MARCA}B`, 'OT-CONTR-4', 'preventivo', 'media', 'abierta', 'Lubricación mensual', 0, null, null],
    [`${MARCA}B`, 'OT-CONTR-5', 'preventivo', 'alta', 'en_espera', 'Reemplazo de filtro', 0, fecha(3), null],
    [`${MARCA}C`, 'OT-CONTR-6', 'predictivo', 'critica', 'cerrada', 'Vibración fuera de rango', 4, fecha(3), fecha(0, '14:00:00')],
  ];
  for (const f of filas) {
    await db.execute(
      `INSERT INTO solicitudes_mantenimiento
        (codigo_ot, empresa_id, equipo, tipo, prioridad, estado, descripcion,
         fecha_reporte, fecha_inicio, fecha_fin, horas_detencion, reportada_por)
       VALUES (?,?,?,?,?,?,?, CURDATE(), ?,?,?, 'CONTR-OPER')`,
      [f[1], EMPRESA, f[0], f[2], f[3], f[4], f[5], f[7], f[8], f[6]]
    );
  }
  // 2 solicitudes sin OT (codigo_ot NULL): una abierta y una en espera
  for (const [eq, estado] of [[`${MARCA}G`, 'abierta'], [`${MARCA}H`, 'en_espera']]) {
    await db.execute(
      `INSERT INTO solicitudes_mantenimiento
        (empresa_id, equipo, tipo, prioridad, estado, descripcion, fecha_reporte, fecha_inicio, reportada_por)
       VALUES (?,?, 'correctivo','media',?,?, CURDATE(), ?, 'CONTR-OPER')`,
      [EMPRESA, eq, estado, 'Solicitud sin OT ' + eq, estado === 'abierta' ? null : fecha(3)]
    );
  }

  // Máquina de contrato para la telemetría (se elimina al final en cascada).
  await db.execute('DELETE FROM maquinas WHERE nombre = ?', [MAQUINA_CONTRATO]);
  const [maq] = await db.execute('INSERT INTO maquinas (empresa_id, nombre) VALUES (?,?)', [EMPRESA, MAQUINA_CONTRATO]);
  const maquinaId = maq.insertId;
  // [variable, valor, unidad, minimo, maximo] — cubre todo TELEMETRIA_VARIABLES
  // (los widgets count de telemetria deben resolver un número, no null).
  const telemetriaSembrada = [
    ['velocidad_rpm', 88.5, 'rpm', 10, 100],
    ['temp_refrigerante', 12.4, '°C', null, 65],
    ['curex_kva', 240.5, 'kVA', null, 350],
    ['curex_tension_ll', 380.0, 'V', 372.4, 387.6],
    ['curex_tension_ln', 220.1, 'V', 215.6, 224.4],
    ['curex_frecuencia', 60.0, 'Hz', 58.8, 61.2],
    ['curex_temp_galpon', 23.7, '°C', 20, 26],
    ['temp_agua_helada', 4.2, '°C', null, 80],
  ];
  for (const [variable, valor, unidad, min, max] of telemetriaSembrada) {
    await db.execute(
      `INSERT INTO telemetria_maquina (maquina_id, variable, valor, unidad, lectura_at, fuera_de_rango)
       VALUES (?,?,?,?, UTC_TIMESTAMP(), 0)`,
      [maquinaId, variable, valor, unidad]
    );
    await db.execute(
      `INSERT INTO telemetria_umbrales (maquina_id, variable, minimo, maximo, activa)
       VALUES (?,?,?,?,1)`,
      [maquinaId, variable, min, max]
    );
  }

  const bundle = await getBundleKPIs(EMPRESA, mes, maquinaId);
  check('Bundle: devuelve mes/kpis/ratio/rankings/listas/serie',
    !!(bundle.mes && bundle.kpis && bundle.ratio_preventivo_correctivo && bundle.rankings && bundle.listas && bundle.serie),
    Object.keys(bundle).join(','));
  check('Bundle: incluye el bloque de telemetría', !!bundle.telemetria?.variables,
    Object.keys(bundle.telemetria?.variables || {}).join(','));

  // Cada widget debe devolver el TIPO que declara su catálogo, no solo "algo".
  const problemas = [];
  for (const key of regKeys) {
    const meta = R.WIDGETS_MANTENIMIENTO[key];
    const v = R.resolveWidgetValue(bundle, key);
    switch (meta.tipo) {
      case 'count': {
        const cero = key === 'ot_antiguedad'; // depende del reloj: filas sembradas hoy
        if (typeof v !== 'number' || Number.isNaN(v) || (v === 0 && !cero)) problemas.push(`${key}: count != number (${JSON.stringify(v)})`);
        break;
      }
      case 'ratio':
        if (!v || typeof v.pct_preventivo !== 'number' || typeof v.preventivos !== 'number')
          problemas.push(`${key}: ratio incompleto (${JSON.stringify(v)})`);
        break;
      case 'ranking':
        if (!Array.isArray(v) || v.length === 0) problemas.push(`${key}: ranking no es array con datos (${JSON.stringify(v)})`);
        else if (!v.every((r) => typeof r.equipo === 'string' && typeof r.total === 'number'))
          problemas.push(`${key}: ranking sin {equipo,total} (${JSON.stringify(v[0])})`);
        break;
      case 'lista':
        if (!Array.isArray(v) || v.length === 0) problemas.push(`${key}: lista no es array con datos (${JSON.stringify(v)})`);
        break;
      case 'serie':
        if (!Array.isArray(v) || v.length === 0) problemas.push(`${key}: serie no es array con datos (${JSON.stringify(v)})`);
        else if (!v.every((p) => p && p.fecha && typeof p.total === 'number'))
          problemas.push(`${key}: serie sin {fecha,total} (${JSON.stringify(v[0])})`);
        break;
      default:
        problemas.push(`${key}: tipo desconocido "${meta.tipo}"`);
    }
  }
  check(`Bundle: los ${regKeys.length} widgets devuelven el tipo que declara el catálogo`, problemas.length === 0,
    problemas.length ? problemas.join(' | ') : `${regKeys.length}/${regKeys.length} correctos`);

  // ── Valores esperados (6 OTs: 3 abiertas, 1 progreso, 3 espera, 1 cerrada + 2 sin OT) ──
  const k = bundle.kpis;
  check('KPI: 3 abiertas (A1, B4, G)', k.ot_abiertas === 3, `${k.ot_abiertas}`);
  check('KPI: 1 en progreso (A2)', k.ot_progreso === 1, `${k.ot_progreso}`);
  check('KPI: 3 en espera (A3, B5, H)', k.ot_espera === 3, `${k.ot_espera}`);
  check('KPI: total_abiertas = 7', k.total_abiertas === 7, `${k.total_abiertas}`);
  check('KPI: 1 cerrada en el mes (C6)', k.ot_cerradas_hoy === 1, `${k.ot_cerradas_hoy}`);
  check('KPI: 9 h de detención en el mes (2+3+4)', k.horas_detencion_mes === 9, `${k.horas_detencion_mes}`);
  check('Ratio: 2 preventivo / 5 correctivo = 29%',
    bundle.ratio_preventivo_correctivo.preventivos === 2 &&
      bundle.ratio_preventivo_correctivo.correctivos === 5 &&
      bundle.ratio_preventivo_correctivo.pct_preventivo === 29,
    JSON.stringify(bundle.ratio_preventivo_correctivo));
  check('Ranking OTs: A=3, B=2 y el resto en 1',
    bundle.rankings.equipos_ot[0].equipo === `${MARCA}A` && bundle.rankings.equipos_ot[0].total === 3 &&
      bundle.rankings.equipos_ot[1].equipo === `${MARCA}B` && bundle.rankings.equipos_ot[1].total === 2,
    bundle.rankings.equipos_ot.map((r) => `${r.equipo}:${r.total}`).join(' '));
  check('Ranking horas: A=5 h primero, C=4 h segundo',
    bundle.rankings.equipos_horas[0].equipo === `${MARCA}A` && bundle.rankings.equipos_horas[0].total === 5 &&
      bundle.rankings.equipos_horas[1].equipo === `${MARCA}C` && bundle.rankings.equipos_horas[1].total === 4,
    bundle.rankings.equipos_horas.slice(0, 3).map((r) => `${r.equipo}:${r.total}h`).join(' '));
  check('Lista OTs abiertas: 7 (excluye la cerrada)', bundle.listas.ots_abiertas.length === 7, `${bundle.listas.ots_abiertas.length}`);
  check('Lista sin OT: 2 (G, H)', bundle.listas.solicitudes_sin_ot.length === 2, `${bundle.listas.solicitudes_sin_ot.length}`);
  check('Serie: 8 OTs el día de hoy', bundle.serie.length === 1 && bundle.serie[0].total === 8,
    JSON.stringify(bundle.serie));

  // ── 4b. Telemetría: último valor por variable y alerta por umbral ──
  const tv = bundle.telemetria.variables;
  check('Telemetría: velocidad = 88.5 rpm', R.resolveWidgetValue(bundle, 'velocidad_rpm') === 88.5,
    JSON.stringify(tv.velocidad_rpm));
  check('Telemetría: temperatura = 12.4 °C', R.resolveWidgetValue(bundle, 'temp_refrigerante') === 12.4,
    JSON.stringify(tv.temp_refrigerante));
  check('Telemetría: lectura dentro de rango -> sin alerta',
    R.isAlerta(bundle, 'velocidad_rpm') === false && R.isAlerta(bundle, 'temp_refrigerante') === false);
  check('Telemetría: el bundle expone el umbral de la máquina', Number(tv.velocidad_rpm.umbral.maximo) === 100,
    JSON.stringify(tv.velocidad_rpm.umbral));

  // Curex: las 6 variables nuevas resuelven y están en rango.
  const curexEsperado = {
    curex_kva: 240.5,
    curex_tension_ll: 380.0,
    curex_tension_ln: 220.1,
    curex_frecuencia: 60.0,
    curex_temp_galpon: 23.7,
    temp_agua_helada: 4.2,
  };
  const curexMal = Object.entries(curexEsperado)
    .filter(([key, val]) => R.resolveWidgetValue(bundle, key) !== val)
    .map(([key]) => `${key}=${JSON.stringify(R.resolveWidgetValue(bundle, key))}`);
  check('Telemetría Curex: 6 variables con su valor sembrado', curexMal.length === 0,
    curexMal.length ? curexMal.join(' | ') : Object.keys(curexEsperado).join(', '));
  check('Telemetría Curex: lecturas dentro de rango -> sin alerta',
    Object.keys(curexEsperado).every((key) => R.isAlerta(bundle, key) === false));
  check('Telemetría Curex: umbral de tensión L-L 372.4–387.6',
    Number(tv.curex_tension_ll.umbral.minimo) === 372.4 && Number(tv.curex_tension_ll.umbral.maximo) === 387.6,
    JSON.stringify(tv.curex_tension_ll.umbral));

  // Lectura fuera de rango (150 > 100) -> la TV debe pintar la alarma.
  await db.execute('UPDATE telemetria_maquina SET valor = 150 WHERE maquina_id = ? AND variable = ?',
    [maquinaId, 'velocidad_rpm']);
  const bundleAlerta = await getBundleKPIs(EMPRESA, mes, maquinaId);
  check('Telemetría: lectura > máximo -> isAlerta true',
    R.isAlerta(bundleAlerta, 'velocidad_rpm') === true &&
    R.getTelemetriaVariable(bundleAlerta, 'velocidad_rpm').fuera_de_rango === true);
  check('Telemetría: otra variable sigue sin alerta',
    R.isAlerta(bundleAlerta, 'temp_refrigerante') === false);

  // ── 5. normalizeScreens ──────────────────────────────────────
  const norm = R.normalizeScreens({
    screens: [
      { label: 'A', layout: 'inventado', widgets: [{ key: 'ot_abiertas' }, { key: 'no_existe' }] },
      { label: 'B', layout: 'hud', widgets: [{ key: 'ranking_equipos_ot', formato: 'bar' }, { key: 'ots_por_dia' }] },
      { label: 'C', layout: 'grid2', widgets: [] },
    ],
  });
  check('normalizeScreens: descarta widget inexistente', norm[0].widgets.length === 1, `${norm[0].widgets.length}`);
  check('normalizeScreens: layout inválido -> grid2', norm[0].layout === 'grid2', norm[0].layout);
  check('normalizeScreens: id por defecto', norm[0].id === 'screen-0', norm[0].id);
  check('normalizeScreens: formato explícito se respeta', norm[1].widgets[0].formato === 'bar', norm[1].widgets[0].formato);
  check('normalizeScreens: formato por tipo si falta', norm[1].widgets[1].formato === 'line', norm[1].widgets[1].formato);
  check('normalizeScreens: descarta pantalla sin widgets', norm.length === 2, `${norm.length} pantallas`);
  check('normalizeScreens: null -> []', R.normalizeScreens(null).length === 0);

  const animCfg = {
    screens: [{ label: 'Anim', layout: 'industrial', widgets: [{ key: 'ot_abiertas', animacion: 'glow' }, { key: 'ranking_equipos_ot' }] }],
    variables: { ot_abiertas: { animacion: 'auto' }, ranking_equipos_ot: { animacion: 'scan' } },
  };
  const animNorm = R.normalizeScreens(animCfg);
  check('normalizeScreens: animacion del widget no es opacada por "auto"', animNorm[0].widgets[0].animacion === 'glow', animNorm[0].widgets[0].animacion);
  check('normalizeScreens: animacion de variables se aplica', animNorm[0].widgets[1].animacion === 'scan', animNorm[0].widgets[1].animacion);

  // ── Limpieza ────────────────────────────────────────────────
  const [del] = await db.execute('DELETE FROM solicitudes_mantenimiento WHERE equipo LIKE ?', [`${MARCA}%`]);
  const [delMaq] = await db.execute('DELETE FROM maquinas WHERE id = ?', [maquinaId]);
  const [restan] = await db.execute('SELECT COUNT(*) n FROM solicitudes_mantenimiento');
  console.log(`\nLimpieza -> borradas=${del.affectedRows} | maquinas=${delMaq.affectedRows} | solicitudes restantes=${restan[0].n}`);
  await db.end();
  console.log(`\n=== ${ok} OK / ${fail} FAIL ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
