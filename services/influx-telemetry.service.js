// api-server/services/influx-telemetry.service.js
const { Point, getWriteApi, getQueryApi, warnOnce, BUCKET } = require('../config/influx');

function sanitizeKey(v) {
  return String(v ?? '').trim().slice(0, 128);
}

function sanitizeTag(v) {
  return String(v ?? '').trim().slice(0, 200);
}

function toFluxString(v) {
  return String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function writeTelemetriaPoints(rows = []) {
  const writeApi = getWriteApi();
  if (!writeApi) return { written: 0, enabled: false };
  try {
    let written = 0;
    for (const row of rows) {
      const variableKey = sanitizeKey(row.variable_key || row.variable);
      if (!variableKey) continue;
      const point = new Point('telemetria_variable')
        .tag('empresa_id', String(row.empresa_id ?? ''))
        .tag('variable_key', variableKey);
      if (row.maquina) point.tag('maquina', sanitizeTag(row.maquina));
      if (row.topic) point.tag('topic', sanitizeTag(row.topic));
      if (row.unidad) point.tag('unidad', sanitizeTag(row.unidad));

      const value = row.valor;
      if (typeof value === 'number' && Number.isFinite(value)) {
        point.floatField('value_num', value);
      } else if (value !== null && value !== undefined) {
        point.stringField('value_text', String(value).slice(0, 500));
      } else {
        continue;
      }
      if (typeof row.fuera_de_rango === 'boolean') point.booleanField('fuera_de_rango', row.fuera_de_rango);
      if (row.ts instanceof Date) point.timestamp(row.ts);
      else if (row.ts) point.timestamp(new Date(row.ts));
      else point.timestamp(new Date());

      writeApi.writePoint(point);
      written++;
    }
    return { written, enabled: true };
  } catch (err) {
    warnOnce(`write error: ${err.message}`);
    return { written: 0, enabled: false, error: 'influx_unavailable' };
  }
}

async function flushInflux() {
  const writeApi = getWriteApi();
  if (!writeApi) return;
  try {
    await writeApi.flush();
  } catch (err) {
    warnOnce(`flush error: ${err.message}`);
  }
}

async function queryTelemetriaHistory({ empresa_id, variable_key, maquina, from = '-24h', to = 'now()', window = null, limit = 1000 }) {
  const queryApi = getQueryApi();
  if (!queryApi) return { enabled: false, available: false, source: 'influx', points: [], error: 'influx_disabled' };

  const key = sanitizeKey(variable_key);
  if (!key) throw new Error('variable_key es obligatorio');

  const rangeStart = normalizeRange(from, '-24h');
  const rangeStop = normalizeRange(to, 'now()');
  const safeLimit = Math.max(1, Math.min(Number(limit) || 1000, 5000));
  const empresa = String(Number(empresa_id) || 0);
  const maquinaFilter = maquina ? ` |> filter(fn: (r) => r.maquina == "${toFluxString(maquina)}")` : '';
  const agg = normalizeWindow(window);
  const aggregate = agg
    ? ` |> aggregateWindow(every: ${agg}, fn: last, createEmpty: false)`
    : '';

  const flux = `from(bucket: "${toFluxString(BUCKET)}")
  |> range(start: ${rangeStart}, stop: ${rangeStop})
  |> filter(fn: (r) => r._measurement == "telemetria_variable")
  |> filter(fn: (r) => r.empresa_id == "${toFluxString(empresa)}")
  |> filter(fn: (r) => r.variable_key == "${toFluxString(key)}")${maquinaFilter}${aggregate}
  |> filter(fn: (r) => r._field == "value_num" || r._field == "value_text" || r._field == "fuera_de_rango")
  |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
  |> sort(columns: ["_time"], desc: false)
  |> limit(n: ${safeLimit})`;

  let rows;
  try {
    rows = await queryApi.collectRows(flux);
  } catch (err) {
    warnOnce(`query error: ${err.message}`);
    return { enabled: false, available: false, source: 'influx', points: [], error: 'influx_unavailable' };
  }
  const points = rows.map((r) => ({
    ts: r._time,
    variable_key: key,
    empresa_id: Number(empresa),
    maquina: r.maquina ?? null,
    topic: r.topic ?? null,
    unidad: r.unidad ?? null,
    value_num: typeof r.value_num === 'number' ? r.value_num : null,
    value_text: r.value_text != null ? String(r.value_text) : null,
    value: typeof r.value_num === 'number' ? r.value_num : (r.value_text != null ? r.value_text : null),
    fuera_de_rango: typeof r.fuera_de_rango === 'boolean' ? r.fuera_de_rango : null,
  }));
  return { enabled: true, available: true, source: 'influx', points };
}

function normalizeRange(v, fallback) {
  const s = String(v ?? '').trim();
  if (!s) return fallback;
  if (s === 'now()') return 'now()';
  if (/^-\d+[smhdw]$/.test(s)) return s;
  // ISO date
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return `time(v: "${d.toISOString()}")`;
  return fallback;
}

function normalizeWindow(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  if (/^\d+[smhd]$/.test(s)) return s;
  return null;
}

module.exports = {
  writeTelemetriaPoints,
  flushInflux,
  queryTelemetriaHistory,
};
