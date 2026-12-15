// ============================================================
// config/db_morrocel.js — Pool de conexión MySQL dedicado a MORROCEL
// ============================================================
const mysql = require('mysql2/promise');
require('dotenv').config();

const morrocelPool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.MORROCEL_DB_NAME || 'morrocel',
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
  charset: 'utf8mb4',
});

module.exports = { morrocelPool };
