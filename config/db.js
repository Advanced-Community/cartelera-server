// ============================================================
// config/db.js — Pool de conexión MySQL con mysql2/promise
// ============================================================
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Timezone y charset para compatibilidad con phpMyAdmin
  timezone: '+00:00',
  charset: 'utf8mb4',
});

const dbStatus = {
  connected: false,
  lastCheck: null,
};

async function testConnection() {
  let connection;
  try {
    connection = await pool.getConnection();
    dbStatus.connected = true;
    dbStatus.lastCheck = new Date().toISOString();
    console.log('  ✓ MySQL conectado → Base de datos:', process.env.DB_NAME);
    return true;
  } catch (error) {
    dbStatus.connected = false;
    dbStatus.lastCheck = new Date().toISOString();
    console.error('  ✗ Error de conexión a MySQL:', error.message);
    console.error('  → API continuará en modo degradado; las rutas que usen DB responderán error.');
    return false;
  } finally {
    if (connection) connection.release();
  }
}

function getDbStatus() {
  return { ...dbStatus };
}

module.exports = { pool, testConnection, getDbStatus };
