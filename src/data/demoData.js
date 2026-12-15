/**
 * Modo demo (?demo=1) — simulación de las lecturas de Node-RED.
 *
 * Genera un bundle con la misma forma que devuelve
 * GET /api/public/mantenimiento para poder pulir las vistas de la cartelera
 * sin DB ni API en marcha. Las 15 variables y sus umbrales replican
 * TELEMETRIA_VARIABLES de api-server/utils/mantenimiento.constants.js, con
 * bases/amplitudes que hacen cruzar los umbrales de vez en cuando (estado de
 * alerta) y con ruido natural. El tick es de 5 s, la cadencia con la que
 * el IGSA/SCADA publica.
 */
import { useState, useEffect } from 'react';

/* Las variables que debe entregar Node-RED tal como se ingieren en el backend.
   `umbral` = umbralDefecto del backend (null = sin umbral configurado). */
const DEMO_VARS = [
  // SCADA SE_Curex (secrx*)
  { variable: 'curex_kva', nombre: 'SE CUREX', unidad: 'kVA', base: 316, amp: 44, periodo: 41, decimales: 1, umbral: { minimo: null, maximo: 350 } },
  { variable: 'curex_corriente', nombre: 'SE CUREX', unidad: 'A', base: 186, amp: 26, periodo: 17, decimales: 1, umbral: null },
  { variable: 'curex_factor_potencia', nombre: 'SE CUREX', unidad: '', base: 0.978, amp: 0.018, periodo: 75, decimales: 3, clamp: { min: 0.905, max: 0.999 }, umbral: null },
  { variable: 'curex_tension_ll', nombre: 'SE CUREX', unidad: 'V', base: 380, amp: 9, periodo: 31, decimales: 1, umbral: { minimo: 372.4, maximo: 387.6 } },
  { variable: 'curex_tension_ln', nombre: 'SE CUREX', unidad: 'V', base: 220, amp: 5, periodo: 23, decimales: 1, umbral: { minimo: 215.6, maximo: 224.4 } },
  { variable: 'curex_frecuencia', nombre: 'SE CUREX', unidad: 'Hz', base: 60, amp: 1.5, periodo: 12, decimales: 2, umbral: { minimo: 58.8, maximo: 61.2 } },
  // ZZ Ingenieros (Temp5) + TAH
  { variable: 'curex_temp_galpon', nombre: 'ZZ - GALPÓN CUREX', unidad: '°C', base: 24.6, amp: 2.1, periodo: 120, decimales: 1, umbral: { minimo: 20, maximo: 26 } },
  { variable: 'temp_agua_helada', nombre: 'TAH - CUREX', unidad: '°C', base: 7.8, amp: 1.6, periodo: 89, decimales: 1, umbral: { minimo: null, maximo: 80 } },
  // IGSA (velocidad de línea + temp refrigerante)
  { variable: 'velocidad_rpm', nombre: 'IGSA HR-1030', unidad: 'rpm', base: 78, amp: 52, periodo: 29, decimales: 0, clamp: { min: 0, max: 180 }, umbral: { minimo: 0, maximo: 120 } },
  { variable: 'temp_refrigerante', nombre: 'IGSA HR-1025', unidad: '°C', base: 54, amp: 12, periodo: 71, decimales: 1, clamp: { min: 25, max: 92 }, umbral: { minimo: null, maximo: 65 } },
  // Vamp255 Corpoelec (Morrocel)
  { variable: 'morrocel_tension_l12', nombre: 'VAMP255 CORPOELEC', unidad: 'V', base: 13800, amp: 560, periodo: 37, decimales: 0, umbral: { minimo: 13524, maximo: 14076 } },
  { variable: 'morrocel_tension_l23', nombre: 'VAMP255 CORPOELEC', unidad: 'V', base: 13800, amp: 560, periodo: 43, decimales: 0, umbral: { minimo: 13524, maximo: 14076 } },
  { variable: 'morrocel_tension_l31', nombre: 'VAMP255 CORPOELEC', unidad: 'V', base: 13800, amp: 560, periodo: 57, decimales: 0, umbral: { minimo: 13524, maximo: 14076 } },
  { variable: 'morrocel_kva', nombre: 'VAMP255 CORPOELEC', unidad: 'kVA', base: 330, amp: 90, periodo: 47, decimales: 1, umbral: { minimo: null, maximo: 400 } },
  { variable: 'morrocel_factor_potencia', nombre: 'VAMP255 CORPOELEC', unidad: '', base: 0.96, amp: 0.045, periodo: 67, decimales: 3, clamp: { min: 0.05, max: 0.999 }, umbral: null },
  // Variables generales de planta / generador (rangos observados en el broker MQTT)
  { variable: 'evar_volt', nombre: 'MEDICIÓN GENERAL PLANTA', unidad: 'V', base: 464.6, amp: 3.5, periodo: 19, decimales: 1, umbral: null },
  { variable: 'evar_kva', nombre: 'MEDICIÓN GENERAL PLANTA', unidad: 'kVA', base: 576, amp: 12, periodo: 23, decimales: 1, umbral: null },
  { variable: 'dse8620_rpm', nombre: 'GENERADOR DSE8620', unidad: 'rpm', base: 1500, amp: 60, periodo: 25, decimales: 0, clamp: { min: 0, max: 2000 }, umbral: null },
  { variable: 'dse8620_temp', nombre: 'GENERADOR DSE8620', unidad: '°C', base: 72, amp: 8, periodo: 97, decimales: 1, clamp: { min: 15, max: 95 }, umbral: null },
  { variable: 'cxnfgwk', nombre: 'CONGELACIÓN', unidad: '', base: 29, amp: 1.5, periodo: 53, decimales: 0, umbral: null },
  { variable: 'cxnfcal1', nombre: 'CONGELACIÓN', unidad: '', base: 15.5, amp: 0.8, periodo: 83, decimales: 0, umbral: null },
  { variable: 'cxnfcal2', nombre: 'CONGELACIÓN', unidad: '', base: 15.5, amp: 0.8, periodo: 91, decimales: 0, umbral: null },
];

/** Pantallas de ejemplo con las variables de Curex (se usan si la TV no tiene pantallas configuradas). */
export const DEMO_SCREENS = [
  {
    id: 'demo-se-curex',
    label: 'SE CUREX',
    layout: 'hud',
    widgets: [
      { key: 'curex_kva', formato: 'big-number' },
      { key: 'curex_corriente', formato: 'big-number' },
      { key: 'curex_frecuencia', formato: 'big-number' },
    ],
  },
  {
    id: 'demo-electricas-curex',
    label: 'ELÉCTRICAS CUREX',
    layout: 'grid3',
    widgets: [
      { key: 'curex_tension_ll', formato: 'gauge', meta: 387.6 },
      { key: 'curex_tension_ln', formato: 'gauge', meta: 224.4 },
      { key: 'curex_frecuencia', formato: 'big-number' },
      { key: 'curex_corriente', formato: 'big-number' },
      { key: 'curex_factor_potencia', formato: 'gauge', meta: 1 },
      { key: 'curex_kva', formato: 'gauge', meta: 350 },
    ],
  },
  {
    id: 'demo-ambiente-curex',
    label: 'AMBIENTE Y CONSUMOS',
    layout: 'grid2',
    widgets: [
      { key: 'curex_temp_galpon', formato: 'gauge', meta: 26 },
      { key: 'temp_agua_helada', formato: 'gauge', meta: 12 },
      { key: 'ratio_preventivo_correctivo', formato: 'donut' },
      { key: 'ranking_equipos_ot', formato: 'bar' },
    ],
  },
  {
    id: 'demo-ots-curex',
    label: 'ÓRDENES DE TRABAJO',
    layout: 'table',
    widgets: [
      { key: 'ots_abiertas_lista', formato: 'table' },
    ],
  },
];

const DEMO_OTS = [
  { id: 101, equipo: 'CHILLER 1', descripcion: 'Reparación de fuga en circuito de agua helada', prioridad: 'critica', estado: 'en_progreso', codigo_ot: 'OT-2401', tecnico_nombre: 'J. RODRÍGUEZ' },
  { id: 102, equipo: 'COMPRESOR 2', descripcion: 'Cambio de aceite y filtros', prioridad: 'alta', estado: 'abierta', codigo_ot: 'OT-2402', tecnico_nombre: null },
  { id: 103, equipo: 'TORRE DE ENFRIAMIENTO', descripcion: 'Limpieza y tratamiento de agua', prioridad: 'media', estado: 'en_progreso', codigo_ot: 'OT-2403', tecnico_nombre: 'M. PÉREZ' },
  { id: 104, equipo: 'CASA DE MÁQUINAS', descripcion: 'Revisión de tablero eléctrico principal', prioridad: 'alta', estado: 'abierta', codigo_ot: 'OT-2404', tecnico_nombre: null },
  { id: 105, equipo: 'CHILLER 2', descripcion: 'Diagnóstico de vibración en compresor', prioridad: 'media', estado: 'abierta', codigo_ot: 'OT-2405', tecnico_nombre: 'A. GONZÁLEZ' },
  { id: 106, equipo: 'BOMBA 3 AH', descripcion: 'Cambio de sello mecánico', prioridad: 'baja', estado: 'en_progreso', codigo_ot: 'OT-2406', tecnico_nombre: null },
  { id: 107, equipo: 'SE CUREX', descripcion: 'Termografía de barra y medición de cargas', prioridad: 'media', estado: 'abierta', codigo_ot: 'OT-2407', tecnico_nombre: null },
];

const DEMO_SOLICITUDES = [
  { id: 201, equipo: 'ÁREA PRODUCCIÓN', descripcion: 'Fuga de agua bajo pasillo de rods', prioridad: 'media', estado: 'abierta' },
  { id: 202, equipo: 'BODEGA FRÍA', descripcion: 'Luminaria quemada en pasillo 3', prioridad: 'baja', estado: 'abierta' },
  { id: 203, equipo: 'SOLAR 2', descripcion: 'Piso desgastado cerca de porta palas', prioridad: 'alta', estado: 'abierta' },
];

const DEMO_RANKINGS_OT = [
  { equipo: 'CHILLER 1', total: 9 },
  { equipo: 'COMPRESOR 2', total: 7 },
  { equipo: 'TORRE DE ENFRIAMIENTO', total: 6 },
  { equipo: 'CASA DE MÁQUINAS', total: 4 },
  { equipo: 'BOMBA 3 AH', total: 3 },
  { equipo: 'SE CUREX', total: 2 },
];

const DEMO_RANKINGS_HORAS = [
  { equipo: 'CHILLER 1', total: 12.5 },
  { equipo: 'TORRE DE ENFRIAMIENTO', total: 9 },
  { equipo: 'COMPRESOR 2', total: 7.5 },
  { equipo: 'CASA DE MÁQUINAS', total: 4 },
  { equipo: 'BOMBA 3 AH', total: 3 },
  { equipo: 'SE CUREX', total: 2 },
];

function valorDemo(v, ahora) {
  const angulo = (ahora / v.periodo) * 2 * Math.PI + v.base * 0.7;
  let valor = v.base + v.amp * Math.sin(angulo) + (Math.random() - 0.5) * v.amp * 0.12;
  if (v.clamp?.min !== undefined) valor = Math.max(v.clamp.min, valor);
  if (v.clamp?.max !== undefined) valor = Math.min(v.clamp.max, valor);
  return Number(valor.toFixed(v.decimales ?? 1));
}

function variablesDemo(ahora) {
  const variables = {};
  for (const v of DEMO_VARS) {
    const valor = valorDemo(v, ahora);
    const umbral = v.umbral;
    const fuera = !!(umbral && ((umbral.minimo !== null && valor < umbral.minimo) || (umbral.maximo !== null && valor > umbral.maximo)));
    variables[v.variable] = {
      maquina: v.nombre,
      maquina_id: null,
      valor,
      unidad: v.unidad,
      lectura_at: new Date().toISOString(),
      fuera_de_rango: fuera,
      umbral: umbral ? { minimo: umbral.minimo, maximo: umbral.maximo } : null,
    };
  }
  return variables;
}

/** Bundle completo con la misma forma que getBundleKPIs del backend. */
export function crearBundleDemo() {
  const ahora = Math.floor(Date.now() / 1000);
  console.log('[DEMO] Generando bundle de simulación de Node-RED (tick telemetría)');
  const mes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date()).toUpperCase();
  return {
    mes,
    _demo: true,
    kpis: {
      ot_abiertas: 4,
      ot_progreso: 3,
      ot_espera: 2,
      ot_cerradas_hoy: 11,
      ot_antiguedad: 3.6,
      horas_detencion_mes: 46.5,
      total_abiertas: 9,
    },
    ratio_preventivo_correctivo: { preventivos: 8, correctivos: 5, pct_preventivo: 62 },
    rankings: { equipos_ot: DEMO_RANKINGS_OT, equipos_horas: DEMO_RANKINGS_HORAS },
    listas: { ots_abiertas: DEMO_OTS, ots_activas: DEMO_OTS, solicitudes_sin_ot: DEMO_SOLICITUDES },
    serie: Array.from({ length: 30 }, (_, i) => ({ dia: i + 1, total: 1 + Math.floor(Math.random() * 4) })),
    telemetria: {
      maquina_id: null,
      variables: variablesDemo(ahora),
      actualizado: new Date().toISOString(),
    },
  };
}

function tickTelemetria(telemetria) {
  const ahora = Math.floor(Date.now() / 1000);
  return {
    ...telemetria,
    variables: variablesDemo(ahora),
    actualizado: new Date().toISOString(),
  };
}

/**
 * Hook del modo demo: devuelve el bundle simulado refrescando la telemetría
 * cada 5 s (igual que llegan las lecturas reales). activo=false → null.
 */
export function useDemoMantenimiento(activo) {
  const [bundle, setBundle] = useState(crearBundleDemo);

  useEffect(() => {
    if (!activo) return undefined;
    setBundle(crearBundleDemo());
    const id = setInterval(() => {
      setBundle((b) => ({ ...b, telemetria: tickTelemetria(b.telemetria) }));
    }, 5000);
    return () => clearInterval(id);
  }, [activo]);

  return activo ? bundle : null;
}
