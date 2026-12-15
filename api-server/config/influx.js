// api-server/config/influx.js
const { InfluxDB, Point } = require('@influxdata/influxdb-client');

const ENABLED = String(process.env.INFLUX_ENABLED || '').toLowerCase() === 'true';
const URL = process.env.INFLUX_URL || 'http://localhost:8086';
const TOKEN = process.env.INFLUX_TOKEN || '';
const ORG = process.env.INFLUX_ORG || '';
const BUCKET = process.env.INFLUX_BUCKET || '';

let writeApi = null;
let queryApi = null;
let warned = false;

function isConfigured() {
  return ENABLED && URL && TOKEN && ORG && BUCKET;
}

function getWriteApi() {
  if (!isConfigured()) return null;
  if (!writeApi) {
    const client = new InfluxDB({ url: URL, token: TOKEN });
    writeApi = client.getWriteApi(ORG, BUCKET, 'ms', {
      batchSize: 100,
      flushInterval: 5000,
      maxRetries: 2,
    });
    writeApi.useDefaultTags({ app: 'admin-cartelera' });
  }
  return writeApi;
}

function getQueryApi() {
  if (!isConfigured()) return null;
  if (!queryApi) {
    const client = new InfluxDB({ url: URL, token: TOKEN });
    queryApi = client.getQueryApi(ORG);
  }
  return queryApi;
}

function warnOnce(msg) {
  if (warned) return;
  warned = true;
  console.warn(`[influx] ${msg}`);
}

module.exports = {
  ENABLED,
  URL,
  ORG,
  BUCKET,
  Point,
  isConfigured,
  getWriteApi,
  getQueryApi,
  warnOnce,
};
