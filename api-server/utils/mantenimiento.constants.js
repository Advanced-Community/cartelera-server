// ============================================================
// utils/mantenimiento.constants.js — Catálogo del módulo mantenimiento
// Fuente única de widgets/layouts que expone el admin y consume
// el editor de contenido de TV (tv-display resuelve con su registry).
// ============================================================

const TIPOS_MANTENIMIENTO = ['correctivo', 'preventivo', 'predictivo'];

const PRIORIDADES_MANTENIMIENTO = ['baja', 'media', 'alta', 'critica'];

const ESTADOS_MANTENIMIENTO = ['abierta', 'en_progreso', 'en_espera', 'cerrada'];

// Widgets disponibles: variables de mantenimiento que una TV puede mostrar.
// `tipo` indica la familia de render (count/ratio/ranking/lista/serie).
// `grupo` organiza el picker del editor de contenido de TV (optgroup).
const WIDGETS_MANTENIMIENTO = [
  // ── Telemetría de máquina (último valor recibido por IGSA) ──
  {
    key: 'velocidad_rpm',
    grupo: 'Telemetría IGSA',
    label: 'RPM Generador Curex',
    descripcion: 'RPM del generador Curex (IGSA, topic IGSA/rpm)',
    tipo: 'count',
    unidad: 'rpm',
    formatos: ['big-number', 'card'],
    variable: 'velocidad_rpm',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'temp_refrigerante',
    grupo: 'Telemetría IGSA',
    label: 'Temp. Generador Curex',
    descripcion: 'Temperatura del generador Curex en °C (IGSA, topic IGSA/cooltemp)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'temp_refrigerante',
    telemetria: true,
    alerta: true,
  },
  // ── Telemetría Corpoelec / Morrocel (Vamp255) ──
  {
    key: 'morrocel_tension_l12',
    grupo: 'Eléctricas Morrocel',
    label: 'Tensión L12',
    descripcion: 'Tensión L12 Corpoelec (Vamp255)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'morrocel_tension_l12',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'morrocel_tension_l23',
    grupo: 'Eléctricas Morrocel',
    label: 'Tensión L23',
    descripcion: 'Tensión L23 Corpoelec (Vamp255)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'morrocel_tension_l23',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'morrocel_tension_l31',
    grupo: 'Eléctricas Morrocel',
    label: 'Tensión L31',
    descripcion: 'Tensión L31 Corpoelec (Vamp255)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'morrocel_tension_l31',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'morrocel_kva',
    grupo: 'Eléctricas Morrocel',
    label: 'kVA Morrocel',
    descripcion: 'Potencia aparente Corpoelec (Vamp255)',
    tipo: 'count',
    unidad: 'kVA',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'morrocel_kva',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'morrocel_factor_potencia',
    grupo: 'Eléctricas Morrocel',
    label: 'FP Morrocel',
    descripcion: 'Factor de potencia Corpoelec (Vamp255)',
    tipo: 'count',
    unidad: '',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'morrocel_factor_potencia',
    telemetria: true,
    alerta: true,
  },
  // ── Telemetría Curex (Node-RED: SCADA SE_Curex, TAH, ZZ Ingenieros) ──
  {
    key: 'curex_kva',
    grupo: 'Eléctricas Curex',
    label: 'kVA Curex',
    descripcion: 'Potencia aparente del SE Curex en kVA (SCADA SE_Curex.VAI)',
    tipo: 'count',
    unidad: 'kVA',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_kva',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_corriente',
    grupo: 'Eléctricas Curex',
    label: 'Corriente Curex',
    descripcion: 'Corriente del SE Curex en A (SCADA SE_Curex.AI)',
    tipo: 'count',
    unidad: 'A',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_corriente',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_factor_potencia',
    grupo: 'Eléctricas Curex',
    label: 'FP Curex',
    descripcion: 'Factor de potencia del SE Curex (SCADA SE_Curex.PFI)',
    tipo: 'count',
    unidad: '',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_factor_potencia',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_tension_ll',
    grupo: 'Eléctricas Curex',
    label: 'Tensión L-L',
    descripcion: 'Tensión entre líneas del SE Curex en V (SCADA SE_Curex.VI123)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_tension_ll',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_tension_ln',
    grupo: 'Eléctricas Curex',
    label: 'Tensión L-N',
    descripcion: 'Tensión de fase del SE Curex en V (SCADA SE_Curex.VI)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_tension_ln',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_frecuencia',
    grupo: 'Eléctricas Curex',
    label: 'Frecuencia',
    descripcion: 'Frecuencia de la red Curex en Hz (SCADA SE_Curex.HZI)',
    tipo: 'count',
    unidad: 'Hz',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_frecuencia',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'curex_temp_galpon',
    grupo: 'Temperaturas Curex',
    label: 'Temp. Galpón',
    descripcion: 'Temperatura del galpón Curex en °C (ZZ Ingenieros, Temp5)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'curex_temp_galpon',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'temp_agua_helada',
    grupo: 'Temperaturas Curex',
    label: 'Temp. Agua Helada',
    descripcion: 'Temperatura del agua helada en °C (Node-RED, TAH/temp)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'temp_agua_helada',
    telemetria: true,
    alerta: true,
  },
  // ── Variables generales de planta y generador (topics MQTT directos) ──
  {
    key: 'evar_volt',
    grupo: 'Eléctricas Planta',
    label: 'Voltaje Sub Equipos Aux',
    descripcion: 'Voltaje de la subestación de equipos auxiliares en V (topic MQTT evar_volt)',
    tipo: 'count',
    unidad: 'V',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'evar_volt',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'evar_kva',
    grupo: 'Eléctricas Planta',
    label: 'Potencia Sub Equipos Aux',
    descripcion: 'Potencia aparente de la subestación de equipos auxiliares en kVA (topic MQTT evar_kva)',
    tipo: 'count',
    unidad: 'kVA',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'evar_kva',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'dse8620_rpm',
    grupo: 'Generador (DSE8620)',
    label: 'RPM Generador Equipos Aux',
    descripcion: 'RPM del generador de equipos auxiliares controlado por DSE8620 (topic MQTT dse8620_rpm)',
    tipo: 'count',
    unidad: 'rpm',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'dse8620_rpm',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'dse8620_temp',
    grupo: 'Generador (DSE8620)',
    label: 'Temp. Generador Equipos Aux',
    descripcion: 'Temperatura del generador de equipos auxiliares en °C (topic MQTT dse8620_temp)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card', 'gauge'],
    variable: 'dse8620_temp',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'cxnfgwk',
    grupo: 'Congelación (cxnf)',
    label: 'Congelación WK',
    descripcion: 'Variable cxnfgwk del broker MQTT (significado en confirmación)',
    tipo: 'count',
    unidad: '',
    formatos: ['big-number', 'card'],
    variable: 'cxnfgwk',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'cxnfcal1',
    grupo: 'Congelación (cxnf)',
    label: 'Temp. Calandra 1 Novo',
    descripcion: 'Temperatura de la calandra 1 de Novo en °C (topic MQTT cxnfcal1)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card'],
    variable: 'cxnfcal1',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'cxnfcal2',
    grupo: 'Congelación (cxnf)',
    label: 'Temp. Calandra 2 Novo',
    descripcion: 'Temperatura de la calandra 2 de Novo en °C (topic MQTT cxnfcal2)',
    tipo: 'count',
    unidad: '°C',
    formatos: ['big-number', 'card'],
    variable: 'cxnfcal2',
    telemetria: true,
    alerta: true,
  },
  {
    key: 'tap_nivel',
    grupo: 'Nivel de Tanque',
    label: 'Nivel TAP',
    descripcion: 'Nivel del tanque TAP (topic MQTT taplevel; payload {estado, valor})',
    tipo: 'count',
    unidad: '',
    formatos: ['big-number', 'card'],
    variable: 'tap_nivel',
    telemetria: true,
    alerta: true,
  },
];

// Variables de telemetría aceptadas por POST /api/public/mantenimiento/telemetria.
// `alias` permite que el flujo de Node-RED mande el nombre del topic tal cual.
const TELEMETRIA_VARIABLES = [
  {
    variable: 'velocidad_rpm',
    label: 'RPM Generador Curex',
    unidad: 'rpm',
    aliases: ['IGSA/rpm', 'rpm', 'velocidad', 'IGSA_RPM'],
    umbralDefecto: { minimo: 0, maximo: 120 },
  },
  {
    variable: 'temp_refrigerante',
    label: 'Temp. Generador Curex',
    unidad: '°C',
    aliases: ['IGSA/cooltemp', 'cooltemp', 'temperatura', 'temp', 'IGSA_COOLTEMP'],
    umbralDefecto: { minimo: null, maximo: 65 },
  },
  {
    variable: 'curex_kva',
    label: 'kVA Curex',
    unidad: 'kVA',
    aliases: ['secrxkva', 'SE_Curex.VAI', 'VAI', 'curex.vai'],
    umbralDefecto: { minimo: null, maximo: 350 },
  },
  {
    variable: 'curex_corriente',
    label: 'Corriente Curex',
    unidad: 'A',
    aliases: ['secrxamp', 'SE_Curex.AI', 'AI', 'corriente_curex'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'curex_factor_potencia',
    label: 'FP Curex',
    unidad: '',
    aliases: ['secrxfp', 'SE_Curex.PFI', 'PFI', 'fp_curex'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'curex_tension_ll',
    label: 'Tensión L-L',
    unidad: 'V',
    aliases: ['secrxvl', 'SE_Curex.VI123', 'VI123'],
    umbralDefecto: { minimo: 372.4, maximo: 387.6 },
  },
  {
    variable: 'curex_tension_ln',
    label: 'Tensión L-N',
    unidad: 'V',
    aliases: ['secrxvf', 'SE_Curex.VI', 'VI'],
    umbralDefecto: { minimo: 215.6, maximo: 224.4 },
  },
  {
    variable: 'curex_frecuencia',
    label: 'Frecuencia',
    unidad: 'Hz',
    aliases: ['secrxfrec', 'SE_Curex.HZI', 'HZI'],
    umbralDefecto: { minimo: 58.8, maximo: 61.2 },
  },
  {
    variable: 'curex_temp_galpon',
    label: 'Temp. Galpón',
    unidad: '°C',
    aliases: ['Temp5', 'galpon_temp', 'temp_galpon', 'curex_temp_galpon'],
    umbralDefecto: { minimo: 20, maximo: 26 },
  },
  {
    variable: 'temp_agua_helada',
    label: 'Temp. Agua Helada',
    unidad: '°C',
    aliases: ['TAH/temp', 'agua_helada', 'TAH_TEMP'],
    umbralDefecto: { minimo: null, maximo: 80 },
  },
  // ── Variables generales de planta y generador (topics MQTT directos) ──
  {
    variable: 'evar_volt',
    label: 'Voltaje Sub Equipos Aux',
    unidad: 'V',
    aliases: ['evar_volt'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'evar_kva',
    label: 'Potencia Sub Equipos Aux',
    unidad: 'kVA',
    aliases: ['evar_kva'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'dse8620_rpm',
    label: 'RPM Generador Equipos Aux',
    unidad: 'rpm',
    aliases: ['dse8620_rpm'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'dse8620_temp',
    label: 'Temp. Generador Equipos Aux',
    unidad: '°C',
    aliases: ['dse8620_temp'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'cxnfgwk',
    label: 'Congelación WK',
    unidad: '',
    aliases: ['cxnfgwk'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'cxnfcal1',
    label: 'Temp. Calandra 1 Novo',
    unidad: '°C',
    aliases: ['cxnfcal1'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'cxnfcal2',
    label: 'Temp. Calandra 2 Novo',
    unidad: '°C',
    aliases: ['cxnfcal2'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'tap_nivel',
    label: 'Nivel TAP',
    unidad: '',
    aliases: ['taplevel', 'tap_nivel', 'tap'],
    umbralDefecto: { minimo: null, maximo: null },
  },
  {
    variable: 'morrocel_tension_l12',
    label: 'Tensión L12',
    unidad: 'V',
    aliases: ['L12', 'morrocel_l12'],
    umbralDefecto: { minimo: 13524, maximo: 14076 },
  },
  {
    variable: 'morrocel_tension_l23',
    label: 'Tensión L23',
    unidad: 'V',
    aliases: ['L23', 'morrocel_l23'],
    umbralDefecto: { minimo: 13524, maximo: 14076 },
  },
  {
    variable: 'morrocel_tension_l31',
    label: 'Tensión L31',
    unidad: 'V',
    aliases: ['L31', 'morrocel_l31'],
    umbralDefecto: { minimo: 13524, maximo: 14076 },
  },
  {
    variable: 'morrocel_kva',
    label: 'kVA Morrocel',
    unidad: 'kVA',
    aliases: ['S', 'morrocel_s'],
    umbralDefecto: { minimo: null, maximo: 400 },
  },
  {
    variable: 'morrocel_factor_potencia',
    label: 'FP Morrocel',
    unidad: '',
    aliases: ['PF', 'morrocel_pf'],
    umbralDefecto: { minimo: null, maximo: null },
  },
];

// Layouts de pantalla: plantillas de huecos para componer una TV.
// `span`/`size` son hints visuales que interpreta tv-display.
const LAYOUTS_MANTENIMIENTO = [
  {
    key: 'hud',
    label: 'HUD Resumen',
    descripcion: '1 widget grande + mini KPIs en fila',
    slots: [
      { span: 2, size: 'big' },
      { size: 'small' },
      { size: 'small' },
    ],
  },
  {
    key: 'grid2',
    label: 'Rejilla 2x2',
    descripcion: '4 widgets de igual tamaño',
    slots: [{}, {}, {}, {}],
  },
  {
    key: 'grid3',
    label: 'Rejilla 3x2',
    descripcion: '6 widgets de igual tamaño',
    slots: [{}, {}, {}, {}, {}, {}],
  },
  {
    key: 'industrial',
    label: 'Panel Industrial',
    descripcion: 'Panel asimétrico con lectura principal, rieles, tanques y hasta 8 widgets',
    slots: [
      { span: 2, size: 'big' },
      { span: 1, size: 'tall' },
      {},
      {},
      { span: 2 },
      { span: 2 },
      { span: 4, size: 'full' },
      { span: 4, size: 'full' },
    ],
  },
  {
    key: 'table',
    label: 'Tabla',
    descripcion: '1 widget de tipo tabla a pantalla completa',
    slots: [{ span: 4, size: 'full' }],
  },
];

// Formato por defecto de un widget cuando no se especifica
const FORMATOS_TELEMETRIA = [
  'arc',
  'rail',
  'barra',
  'semaforo',
  'segments',
  'tank',
  'ratio',
  'line',
  'contador',
  'readout',
  'big-number',
  'card',
  'gauge',
];

WIDGETS_MANTENIMIENTO.forEach((widget) => {
  if (widget.telemetria) widget.formatos = FORMATOS_TELEMETRIA;
});

const DEFAULT_FORMATO_WIDGET = {
  count: 'big-number',
  ratio: 'donut',
  ranking: 'bar',
  lista: 'table',
  serie: 'line',
};

const ICONOS_MANTENIMIENTO = [
  { key: 'activity', label: 'Actividad' },
  { key: 'cog', label: 'Engranaje / RPM' },
  { key: 'droplet', label: 'Nivel / líquido' },
  { key: 'gauge', label: 'Galga / corriente' },
  { key: 'percent', label: 'Porcentaje' },
  { key: 'power', label: 'Voltaje' },
  { key: 'snowflake', label: 'Congelación' },
  { key: 'thermometer', label: 'Temperatura' },
  { key: 'waves', label: 'Corriente' },
  { key: 'zap', label: 'Potencia / kVA' },
];

const TIPOS_WIDGET_MANTENIMIENTO = [
  { key: 'kpi', label: 'Tarjeta numérica (KPI)', formato: 'big-number' },
  { key: 'barra', label: 'Barra de progreso / nivel', formato: 'barra' },
  { key: 'semaforo', label: 'Indicador de estado / semáforo', formato: 'semaforo' },
  { key: 'contador', label: 'Contador regresivo o acumulado', formato: 'contador' },
  { key: 'rail', label: 'Riel de rango', formato: 'rail' },
  { key: 'arc', label: 'Medidor de arco', formato: 'arc' },
  { key: 'segments', label: 'Segmentos', formato: 'segments' },
  { key: 'tank', label: 'Tanque de nivel', formato: 'tank' },
  { key: 'ratio', label: 'Anillo de proporción', formato: 'ratio' },
  { key: 'line', label: 'Línea de tendencia', formato: 'line' },
  { key: 'readout', label: 'Lectura simple', formato: 'big-number' },
  { key: 'table', label: 'Tabla', formato: 'table' },
  { key: 'ranking', label: 'Ranking', formato: 'bar' },
  { key: 'serie', label: 'Serie temporal', formato: 'line' },
];

module.exports = {
  TIPOS_MANTENIMIENTO,
  PRIORIDADES_MANTENIMIENTO,
  ESTADOS_MANTENIMIENTO,
  WIDGETS_MANTENIMIENTO,
  LAYOUTS_MANTENIMIENTO,
  DEFAULT_FORMATO_WIDGET,
  TELEMETRIA_VARIABLES,
  ICONOS_MANTENIMIENTO,
  TIPOS_WIDGET_MANTENIMIENTO,
};