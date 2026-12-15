// ============================================================
// app.js — Punto de entrada del servidor Express
// ============================================================
require('dotenv').config();

const http    = require('http');
const express = require('express');
const cors    = require('cors');
const { testConnection, getDbStatus } = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const { initSocket } = require('./socket');

// ── Importar Rutas ──
const usuariosRoutes = require('./routes/usuarios.routes');
const authRoutes = require('./routes/auth.routes');
const tvRoutes = require('./routes/tv.routes');
const produccionRoutes = require('./routes/produccion.routes');
const catalogosRoutes = require('./routes/catalogos.routes');
const publicRoutes = require('./routes/public.routes');
const paradasRoutes = require('./routes/paradas.routes');
const desperdiciosRoutes = require('./routes/desperdicios.routes');
const trabajosRoutes = require('./routes/trabajos.routes');
const velocidadRoutes = require('./routes/velocidad.routes');
const logsRoutes = require('./routes/logs.routes');
const informacionRoutes = require('./routes/informacion.routes');
const produccionInformativaRoutes = require('./routes/produccion_informativa.routes');
const morrocelInformacionRoutes = require('./routes/morrocel_informacion.routes');
const morrocelProduccionInformativaRoutes = require('./routes/morrocel_produccion_informativa.routes');
const morrocelCatalogosRoutes = require('./routes/morrocel_catalogos.routes');
const morrocelTrabajosRoutes = require('./routes/morrocel_trabajos.routes');
const mantenimientoRoutes = require('./routes/mantenimiento.routes');
const mqttBridge = require('./scripts/mqtt-bridge');

const app        = express();
const httpServer = http.createServer(app);
const PORT       = process.env.PORT || 8000;

// ══════════════════════════════════════════════════════════════
// MIDDLEWARES GLOBALES
// ══════════════════════════════════════════════════════════════

// CORS — Permitir peticiones desde cualquier origen en desarrollo
app.use(cors({
  origin: '*', 
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-empresa-id', 'x-empresa', 'x-ingest-token'],
  credentials: true,
}));

// Parser de JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger de peticiones (Debug)
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ══════════════════════════════════════════════════════════════
// RUTAS
// ══════════════════════════════════════════════════════════════

// Health check
app.get('/api/health', (req, res) => {
  const db = getDbStatus();
  res.json({
    success: true,
    message: db.connected
      ? 'API Server operativo'
      : 'API Server operativo en modo degradado (MySQL no disponible)',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: {
      connected: db.connected,
      last_check: db.lastCheck,
    },
  });
});

// Módulos Públicos
app.use('/api/public', publicRoutes);

// Módulos Protegidos
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/tv', tvRoutes);
app.use('/api/produccion', produccionRoutes);
app.use('/api/catalogos', catalogosRoutes);
app.use('/api/paradas', paradasRoutes);
app.use('/api/desperdicios', desperdiciosRoutes);
app.use('/api/trabajos', trabajosRoutes);
app.use('/api/velocidad', velocidadRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/informacion', informacionRoutes);
app.use('/api/produccion-informativa', produccionInformativaRoutes);
app.use('/api/mantenimiento', mantenimientoRoutes);

// Módulos MORROCEL (base de datos dedicada)
app.use('/api/morrocel/informacion', morrocelInformacionRoutes);
app.use('/api/morrocel/produccion-informativa', morrocelProduccionInformativaRoutes);
app.use('/api/morrocel/catalogos', morrocelCatalogosRoutes);
app.use('/api/morrocel/trabajos', morrocelTrabajosRoutes);

// Ruta 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` },
  });
});

// ══════════════════════════════════════════════════════════════
// MIDDLEWARE DE ERRORES (siempre al final)
// ══════════════════════════════════════════════════════════════
app.use(errorHandler);

// ══════════════════════════════════════════════════════════════
// ARRANQUE DEL SERVIDOR
// ══════════════════════════════════════════════════════════════

// El puente MQTT se inicia junto con la API. Se desactiva con MQTT_BRIDGE=0.
function puenteHabilitado() {
  const flag = String(process.env.MQTT_BRIDGE ?? '').toLowerCase();
  if (flag === '0' || flag === 'false') return false;
  if (flag === '1' || flag === 'true') return true;
  return !!process.env.MQTT_HOST;
}

async function start() {
  console.log('');
  console.log('══════════════════════════════════════════');
  console.log('  API SERVER — Industrial Platform         ');
  console.log('══════════════════════════════════════════');

  // Verificar conexión a MySQL antes de levantar
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('  ! MySQL no disponible: la API arranca en modo degradado.');
  }

  // Inicializar Socket.io sobre el mismo servidor HTTP
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`  ✓ Servidor corriendo → http://localhost:${PORT}`);
    console.log(`  ✓ WebSocket (Socket.io) activo en el mismo puerto`);
    console.log(`  ✓ CORS habilitado → ${process.env.CORS_ORIGIN || '*'}`);
    if (puenteHabilitado()) {
      mqttBridge.start();
      console.log(`  ✓ Puente MQTT → telemetría activo (${process.env.MQTT_HOST}:${process.env.MQTT_PORT || 1883})`);
    } else {
      console.log('  · Puente MQTT deshabilitado (MQTT_BRIDGE=0)');
    }
    console.log('──────────────────────────────────────────');
    console.log('  Endpoints disponibles:');
    console.log('    POST   /api/usuarios       → Registrar usuario');
    console.log('    GET    /api/usuarios        → Listar usuarios (JWT)');
    console.log('    POST   /api/auth/login      → Iniciar sesión');
    console.log('    GET    /api/health           → Health check');
    console.log('    WS     /socket.io           → WebSocket en tiempo real');
    console.log('══════════════════════════════════════════');
    console.log('');
  });
}

function shutdown(signal) {
  console.log(`\n  ${signal} recibido — cerrando puente MQTT y servidor…`);
  try { mqttBridge.stop(); } catch (e) { console.error('[puente] error al cerrar:', e.message); }
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((err) => {
  console.error('\n  ✗ No se pudo iniciar el servidor:', err.message);
  process.exit(1);
});
