// ============================================================
// routes/public.routes.js — Endpoints públicos para Cartelera
// ============================================================
const express = require('express');
const router = express.Router();
const produccionRepository = require('../repositories/produccion.repository');
const paradasRepository = require('../repositories/paradas.repository');
const informacionRepository = require('../repositories/informacion.repository');
const velocidadRepository = require('../repositories/velocidad.repository');
const desperdiciosRepository = require('../repositories/desperdicios.repository');
const produccionInformativaRepository = require('../repositories/produccion_informativa.repository');
const resumenExcelRepository = require('../repositories/resumen_excel.repository');
const totalesParadasRepository = require('../repositories/totales_paradas.repository');
const metasParadaRepository = require('../repositories/metas_parada.repository');
const morrocelInformacionRepository = require('../repositories/morrocel_informacion.repository');
const morrocelProduccionInformativaRepository = require('../repositories/morrocel_produccion_informativa.repository');
const morrocelTrabajosRepository = require('../repositories/morrocel_trabajos.repository');
const morrocelTotalesParadasRepository = require('../repositories/morrocel_totales_paradas.repository');
const morrocelResumenManualRepository = require('../repositories/morrocel_resumen_manual.repository');
const { morrocelPool } = require('../config/db_morrocel');
const mantenimientoService = require('../services/mantenimiento.service');

const MOTIVOS_PARADA = [
  { id: 1, nombre: 'PREPARACION' },
  { id: 2, nombre: 'PRE-PRENSA' },
  { id: 3, nombre: 'COLORIMETRIA' },
  { id: 4, nombre: 'CALIDAD' },
  { id: 5, nombre: 'MANTENIMIENTO' },
  { id: 6, nombre: 'LIMPIEZA GENERAL DE MAQUINA' },
  { id: 7, nombre: 'PLANIFICACION' },
  { id: 8, nombre: 'LIMPIEZA DE PLANCHA' },
  { id: 9, nombre: 'LIMPIEZA DE RODILLO' },
  { id: 10, nombre: 'LIMPIEZA DE TAMBOR CENTRAL' },
  { id: 11, nombre: 'PRODUCCION' },
  { id: 12, nombre: 'PRUEBAS' },
  { id: 13, nombre: 'LOGISTICA' },
  { id: 14, nombre: 'FALLAS ELECTRICAS' },
  { id: 15, nombre: 'APROBACIONES' },
  { id: 16, nombre: 'ESTANDAR DE COLOR' },
  { id: 17, nombre: 'RRHH' },
  { id: 18, nombre: 'FALTA DE INSUMO / PEDIDO' },
];

/**
 * GET /api/public/empresas
 * Retorna las empresas registradas (para identificación de TVs).
 */
router.get('/empresas', async (req, res, next) => {
  try {
    const empresas = await produccionRepository.getAllEmpresas();
    res.json({ success: true, data: empresas });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/maquinas?empresa_id=2
 * Retorna lista de máquinas disponibles para una empresa.
 */
router.get('/maquinas', async (req, res, next) => {
  try {
    const { pool } = require('../config/db');
    const empresa_id = Number(req.query.empresa_id) || 2;
    const [rows] = await pool.execute('SELECT id, nombre FROM maquinas WHERE empresa_id = ? ORDER BY nombre ASC', [empresa_id]);
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/informacion?empresa_id=2
 * Retorna avisos activos para la cartelera.
 */
router.get('/informacion', async (req, res, next) => {
  try {
    const empresa_id = Number(req.query.empresa_id) || 2;
    const infos = await informacionRepository.findAllActive(empresa_id);
    res.json({ success: true, data: infos });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/produccion-informativa?empresa_id=2&maquina_id=1
 * Retorna tareas de producción para la cartelera.
 */
router.get('/produccion-informativa', async (req, res, next) => {
  try {
    const { maquina_id } = req.query;
    const empresa_id = Number(req.query.empresa_id) || 2;
    let data;
    if (maquina_id) {
      data = await produccionInformativaRepository.findByMaquina(Number(maquina_id), empresa_id);
    } else {
      data = await produccionInformativaRepository.findAll(empresa_id);
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/morrocel/maquinas
 * Retorna las máquinas de MORROCEL (base dedicada).
 */
router.get('/morrocel/maquinas', async (req, res, next) => {
  try {
    const [rows] = await morrocelPool.execute('SELECT id, nombre FROM maquinas ORDER BY id ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/morrocel/informacion
 * Retorna avisos activos de MORROCEL para la cartelera.
 */
router.get('/morrocel/informacion', async (req, res, next) => {
  try {
    const infos = await morrocelInformacionRepository.findAllActive();
    res.json({ success: true, data: infos });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/morrocel/produccion-informativa?maquina_id=1
 * Retorna tareas de producción de MORROCEL para la cartelera.
 */
router.get('/morrocel/produccion-informativa', async (req, res, next) => {
  try {
    const { maquina_id } = req.query;
    const data = maquina_id
      ? await morrocelProduccionInformativaRepository.findByMaquina(Number(maquina_id))
      : await morrocelProduccionInformativaRepository.findAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

/**
 * Calcula el mes anterior en formato YYYY-MM
 */
function getPreviousMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 2, 1); // m-1 es el mes actual (0-indexed), m-2 es el anterior
  return d.toISOString().slice(0, 7);
}

/**
 * Obtiene datos mensuales agregados para un mes dado
 */
async function fetchMonthlyData(month, mId, empresaId) {
  const [prodMes, paradasMes, velMes, despMes, velBreakdown, despBreakdown] = await Promise.all([
    produccionRepository.getSummaryByMonth(month, mId, empresaId),
    paradasRepository.getSummaryByMonth(month, mId, empresaId),
    velocidadRepository.getResumenMes(month, mId, empresaId),
    desperdiciosRepository.getSummaryByMonth(month, mId, empresaId),
    velocidadRepository.getBreakdownByMachine(null, month, empresaId),
    desperdiciosRepository.getBreakdownByMachine(null, month, empresaId)
  ]);

  return {
    produccion: prodMes,
    paradas: paradasMes,
    velocidad: velMes,
    desperdicio: despMes,
    breakdown_velocidad: velBreakdown,
    breakdown_desperdicio: despBreakdown
  };
}

/**
 * Verifica si los datos mensuales están vacíos
 * (sin metros producidos Y sin registros de velocidad)
 */
function isMonthlyDataEmpty(monthlyData) {
  const totalMetros = (monthlyData.produccion || [])
    .reduce((sum, row) => sum + Number(row.total_metros || 0), 0);
  const velRegistros = Number(monthlyData.velocidad?.registros || 0);
  return totalMetros === 0 && velRegistros === 0;
}

/**
 * Agrega filas de resumen por máquina en un solo objeto de velocidad global
 * (si hay varias máquinas, promedia velocidades y suma totales).
 */
function agregarVelocidad(rows) {
  const n = rows.length;
  const acc = rows.reduce(
    (a, r) => ({
      real: a.real + Number(r.vel_real_avg || 0),
      teorica: a.teorica + Number(r.vel_teorica_avg || 0),
      total_metros: a.total_metros + Number(r.total_metros || 0),
      total_kg: a.total_kg + Number(r.total_kg || 0),
      trabajos: a.trabajos + Number(r.trabajos_count || 0),
      desperdicio_kg: a.desperdicio_kg + Number(r.desperdicio_kg || 0),
      desperdicio_ml: a.desperdicio_ml + Number(r.desperdicio_ml || 0),
    }),
    { real: 0, teorica: 0, total_metros: 0, total_kg: 0, trabajos: 0, desperdicio_kg: 0, desperdicio_ml: 0 }
  );
  return {
    real: n ? Number((acc.real / n).toFixed(2)) : 0,
    teorica: n ? Number((acc.teorica / n).toFixed(2)) : 0,
    total_metros: Number(acc.total_metros.toFixed(2)),
    total_kg: Number(acc.total_kg.toFixed(2)),
    trabajos: acc.trabajos,
    desperdicio_kg: Number(acc.desperdicio_kg.toFixed(2)),
    desperdicio_ml: Number(acc.desperdicio_ml.toFixed(2)),
    pct_kg: acc.total_kg > 0 ? Number((acc.desperdicio_kg / acc.total_kg * 100).toFixed(2)) : 0,
    pct_ml: acc.total_metros > 0 ? Number((acc.desperdicio_ml / acc.total_metros * 100).toFixed(2)) : 0,
  };
}

/**
 * GET /api/public/morrocel/dashboard?maquina_id=1
 * Estadísticas diarias y mensuales de producción MORROCEL
 * (leídas desde la base `morrocel`, datos importados del Excel).
 */
router.get('/morrocel/dashboard', async (req, res, next) => {
  try {
    const mId = req.query.maquina_id ? Number(req.query.maquina_id) : null;
    const explicitMes = req.query.mes;
    const today = new Date().toISOString().split('T')[0];
    let currentMonth = explicitMes || today.slice(0, 7);

    const [machines, dailyResumen, dailyParadas, dailyVel, dailyTrabajos,
      monthlyResumen, monthlyParadas, monthlyVel, metasLam, metasCorte] = await Promise.all([
      morrocelPool.execute('SELECT id, nombre FROM maquinas ORDER BY id ASC').then(([r]) => r),
      morrocelTrabajosRepository.getResumenByDate(today, mId),
      morrocelTrabajosRepository.getParadasByDate(today, mId),
      morrocelTrabajosRepository.getResumenByDate(today, mId).then((rows) => agregarVelocidad(rows)),
      morrocelTrabajosRepository.getTrabajosHoy(mId),
      morrocelTrabajosRepository.getResumenByMonth(currentMonth, mId),
      morrocelTrabajosRepository.getParadasByMonth(currentMonth, mId),
      morrocelTrabajosRepository.getResumenByMonth(currentMonth, mId).then((rows) => agregarVelocidad(rows)),
      morrocelTrabajosRepository.getMetas('LAMINACION'),
      morrocelTrabajosRepository.getMetas('CORTE'),
    ]);

    // Fallback automático al mes más reciente con datos si el mes actual está vacío
    let fbResumen = monthlyResumen;
    let fbParadas = monthlyParadas;
    let fbVel = monthlyVel;
    let fallbackMonth = null;
    if (monthlyResumen.length === 0 && !explicitMes) {
      const meses = await morrocelTrabajosRepository.getDistinctMeses();
      const lastMes = meses.find((m) => m < currentMonth) || meses[0];
      if (lastMes && lastMes !== currentMonth) {
        [fbResumen, fbParadas, fbVel] = await Promise.all([
          morrocelTrabajosRepository.getResumenByMonth(lastMes, mId),
          morrocelTrabajosRepository.getParadasByMonth(lastMes, mId),
          morrocelTrabajosRepository.getResumenByMonth(lastMes, mId).then((rows) => agregarVelocidad(rows)),
        ]);
        if (fbResumen.length > 0) {
          fallbackMonth = lastMes;
          currentMonth = lastMes;
        }
      }
    }

    // Override: si existen totales_paradas para el mes, usarlos en lugar de los agregados vivos
    let totalesParadasUsed = false;
    let resumenManualUsed = false;
    if (currentMonth) {
      const mesTotales = await morrocelTotalesParadasRepository.findByMes(currentMonth);
      if (mesTotales.length > 0) {
        totalesParadasUsed = true;
        // Filtrar totales: si hay mId, solo esa máquina; si no, todas
        const totalesFiltrados = mId
          ? mesTotales.filter((t) => t.maquina_id === mId)
          : mesTotales;
        const maquinasConTotales = [...new Set(totalesFiltrados.map((t) => t.maquina_id))];
        // Reemplazar paradas: las del Excel son las oficiales
        // (paradas de la DB no traen maquina_id, así que siempre reemplazamos)
        fbParadas = [];
        for (const t of totalesFiltrados) {
          const machine = machines.find((m) => m.id === t.maquina_id);
          fbParadas.push({
            maquina_id: t.maquina_id,
            maquina_nombre: machine ? machine.nombre : 'M' + t.maquina_id,
            motivo: t.motivo,
            total_horas: t.total_horas,
          });
        }
      }

      // Override KPIs agregados con resumen_manual si existe
      const manualRows = await morrocelResumenManualRepository.findByMes(currentMonth);
      if (manualRows.length > 0) {
        resumenManualUsed = true;
        const manualMap = {};
        for (const r of manualRows) manualMap[r.maquina_id] = r;
        fbResumen = fbResumen.map((row) => {
          const manual = manualMap[row.maquina_id];
          if (!manual) return row;
          return {
            ...row,
            trabajos_count: manual.trabajos_count || row.trabajos_count,
            total_metros: manual.total_metros || row.total_metros,
            total_kg: manual.total_kg || row.total_kg,
            total_paradas_h: manual.total_paradas_h || row.total_paradas_h,
            tiempo_efectivo_h: manual.tiempo_efectivo_h || row.tiempo_efectivo_h,
            total_tiempo_h: manual.total_tiempo_h || row.total_tiempo_h,
            vel_teorica_avg: row.vel_teorica_avg,
            vel_real_avg: row.vel_real_avg,
            desperdicio_kg: row.desperdicio_kg,
            desperdicio_ml: row.desperdicio_ml,
            efectividad_avg: manual.efectividad_avg ?? row.efectividad_avg,
          };
        });
        fbVel = agregarVelocidad(fbResumen);
      }
    }

    res.json({
      success: true,
      data: {
        machines,
        daily: {
          resumen: dailyResumen,
          paradas: dailyParadas,
          velocidad: dailyVel,
          trabajos: dailyTrabajos,
        },
        monthly: {
          resumen: fbResumen,
          paradas: fbParadas,
          velocidad: fbVel,
          _dataMonth: currentMonth,
          _fallbackMonth: fallbackMonth,
          _totalesParadasUsed: totalesParadasUsed,
          _resumenManualUsed: resumenManualUsed,
        },
        metas_parada: { LAMINACION: metasLam, CORTE: metasCorte },
        lastSync: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/dashboard?maquina_id=2
 * Retorna estadísticas simplificadas para la cartelera sin requerir token.
 * Si el mes actual no tiene datos, usa automáticamente el mes anterior (fallback).
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const { maquina_id } = req.query;
    const mId = maquina_id ? Number(maquina_id) : null;
    const empresa_id = Number(req.query.empresa_id) || 2;
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = today.slice(0, 7);

    const { pool } = require('../config/db');
    
    // Fetch datos diarios + máquinas (siempre del día actual)
    const [
      machines,
      prodHoy,
      paradasHoy,
      velHoy, velSeries,
      despHoy,
      trabajosHoy,
      velHoyBreakdown,
      despHoyBreakdown
    ] = await Promise.all([
      pool.execute('SELECT id, nombre FROM maquinas WHERE empresa_id = ? ORDER BY nombre ASC', [empresa_id]).then(([r]) => r),
      produccionRepository.getSummaryByDate(today, mId, empresa_id),
      paradasRepository.getSummaryByDate(today, mId, empresa_id),
      velocidadRepository.getResumenHoy(mId, empresa_id),
      velocidadRepository.getSeriesHoy(mId, empresa_id),
      desperdiciosRepository.getSummaryByDate(today, mId, empresa_id),
      produccionRepository.getRecentTrabajos(today, mId, empresa_id),
      velocidadRepository.getBreakdownByMachine(today, null, empresa_id),
      desperdiciosRepository.getBreakdownByMachine(today, null, empresa_id)
    ]);

    // Datos mensuales con fallback automático al mes anterior
    let monthlyData = await fetchMonthlyData(currentMonth, mId, empresa_id);
    let dataMonth = currentMonth;
    let fallbackMonth = null;

    if (isMonthlyDataEmpty(monthlyData)) {
      // Verificar si hay datos manuales (resumen_excel) para el mes actual
      const hasCurrentMonthExcel = mId
        ? !!(await resumenExcelRepository.findByMaquinaYMes(mId, currentMonth))
        : (await resumenExcelRepository.findByMes(currentMonth, empresa_id)).length > 0;

      if (hasCurrentMonthExcel) {
        // No hacer fallback: los datos manuales se aplicarán vía override
        console.log(`[Dashboard] Datos manuales detectados para ${currentMonth}, se omite fallback`);
      } else {
        const prevMonth = getPreviousMonth(currentMonth);
        const prevData = await fetchMonthlyData(prevMonth, mId, empresa_id);
        
        if (!isMonthlyDataEmpty(prevData)) {
          monthlyData = prevData;
          dataMonth = prevMonth;
          fallbackMonth = prevMonth;
          console.log(`[Dashboard] Fallback mensual activado: ${currentMonth} → ${prevMonth}`);
        }
      }
    }

    // Obtener totales del Excel (resumen_excel) para el mes activo
    // y reemplazar los valores mensuales con los totales exactos
    let resumenExcelData = null;
    if (mId) {
      resumenExcelData = await resumenExcelRepository.findByMaquinaYMes(mId, dataMonth);
    } else {
      resumenExcelData = await resumenExcelRepository.findByMes(dataMonth, empresa_id);
    }

    if (resumenExcelData) {
      const overrideList = Array.isArray(resumenExcelData) ? resumenExcelData : [resumenExcelData];
      for (const ex of overrideList) {
        const mid = Number(ex.maquina_id);
        // Override produccion mensual con valores del Excel
        if (monthlyData.produccion) {
          const prodEntry = monthlyData.produccion.find(p => Number(p.maquina_id) === mid);
          if (prodEntry) {
            prodEntry.total_metros = Number(ex.metros_ml);
            prodEntry.total_minutos = Number(ex.tiempo_total_min);
          }
        }
        // Override velocidad mensual con promedios del Excel
        if (monthlyData.velocidad) {
          monthlyData.velocidad.promedio_real = Number(ex.vel_real_avg);
          monthlyData.velocidad.promedio_teorica = Number(ex.vel_teorica_avg);
        }
        // Override breakdown_velocidad mensual
        if (monthlyData.breakdown_velocidad) {
          const velBd = monthlyData.breakdown_velocidad.find(d => Number(d.maquina_id) === mid);
          if (velBd) {
            velBd.avg_real = Number(ex.vel_real_avg);
            velBd.avg_teorica = Number(ex.vel_teorica_avg);
          }
        }
        // Override desperdicio mensual
        if (monthlyData.desperdicio && monthlyData.desperdicio.total_kg !== undefined) {
          monthlyData.desperdicio.total_kg = Number(ex.desperdicio_kg);
          monthlyData.desperdicio.total_ml = Number(ex.desperdicio_ml);
          monthlyData.desperdicio.pct_kg_total = Number(ex.desperdicio_pct_kg);
          monthlyData.desperdicio.total_produccion_kg = Number(ex.produccion_kg);
        }
        // Override breakdown_desperdicio mensual
        if (monthlyData.breakdown_desperdicio) {
          const despBd = monthlyData.breakdown_desperdicio.find(d => Number(d.maquina_id) === mid);
          if (despBd) {
            despBd.total_kg = Number(ex.desperdicio_kg);
            despBd.total_ml = Number(ex.desperdicio_ml);
            despBd.pct_kg_total = Number(ex.desperdicio_pct_kg);
            despBd.total_produccion_kg = Number(ex.produccion_kg);
          }
        }
        // Override paradas mensual con desglose desde totales_paradas
        if (monthlyData.paradas) {
          const paradasDB = await totalesParadasRepository.findByMaquinaYMes(mid, dataMonth);
          if (paradasDB && paradasDB.length > 0) {
            const paradasExcel = paradasDB.map(p => ({
              maquina_id: mid,
              maquina_nombre: null,
              motivo_nombre: p.motivo_nombre || MOTIVOS_PARADA.find(m => m.id === p.motivo_id)?.nombre,
              total_minutos: Number(p.total_minutos),
            }));
            const otrasMaquinas = monthlyData.paradas.filter(p => Number(p.maquina_id) !== mid);
            monthlyData.paradas = [...otrasMaquinas, ...paradasExcel];
          }
        }
      }
    }

    // Adjuntar paradas normalizadas al objeto resumen_excel para consumidores
    if (resumenExcelData) {
      const list = Array.isArray(resumenExcelData) ? resumenExcelData : [resumenExcelData];
      for (const item of list) {
        item.paradas = await totalesParadasRepository.findByMaquinaYMes(item.maquina_id, dataMonth);
      }
    }

    res.json({
      success: true,
      data: {
        machines,
        daily: { 
          produccion: prodHoy, 
          paradas: paradasHoy,
          velocidad: { ...velHoy, series: velSeries },
          desperdicio: despHoy,
          trabajos: trabajosHoy,
          breakdown_velocidad: velHoyBreakdown,
          breakdown_desperdicio: despHoyBreakdown
        },
        monthly: {
          ...monthlyData,
          _dataMonth: dataMonth,
          _fallbackMonth: fallbackMonth
        },
        resumen_excel: resumenExcelData,
        metas_parada: mId
          ? await metasParadaRepository.findByMaquinaYMes(mId, dataMonth)
          : await metasParadaRepository.findByMes(dataMonth, empresa_id),
        lastSync: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/resumen-excel?maquina_id=1&mes=2026-05
 * Retorna los totales pre-calculados desde el Excel.
 */
router.get('/resumen-excel', async (req, res, next) => {
  try {
    const { maquina_id, mes } = req.query;
    const empresa_id = Number(req.query.empresa_id) || 2;
    const targetMes = mes || new Date().toISOString().slice(0, 7);

    if (maquina_id) {
      const mId = Number(maquina_id);
      const data = await resumenExcelRepository.findByMaquinaYMes(mId, targetMes);
      if (data) {
        data.paradas = await totalesParadasRepository.findByMaquinaYMes(mId, targetMes);
      }
      return res.json({ success: true, data: data || null });
    }

    const data = await resumenExcelRepository.findUltimos(2, empresa_id);
    if (data.length > 0) {
      const meses = [...new Set(data.map(r => r.mes))];
      const todasParadas = await totalesParadasRepository.findByMes(meses[0]);
      const paradasPorMaquina = {};
      for (const p of todasParadas) {
        if (!paradasPorMaquina[p.maquina_id]) paradasPorMaquina[p.maquina_id] = [];
        paradasPorMaquina[p.maquina_id].push(p);
      }
      for (const r of data) {
        r.paradas = paradasPorMaquina[r.maquina_id] || [];
      }
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/public/mantenimiento?empresa_id=3&mes=YYYY-MM
 * Bundle de KPIs agregados de mantenimiento (alimenta los widgets de la TV).
 * Default empresa 3 (MANTENIMIENTO) — NO usar fallback CUREX (|| 2).
 */
router.get('/mantenimiento', async (req, res, next) => {
  try {
    const { mes, maquina_id } = req.query;
    const empresa_id = Number(req.query.empresa_id) || 3;
    const bundle = await mantenimientoService.getBundleKPIs(
      empresa_id,
      mes,
      maquina_id ? Number(maquina_id) : null
    );
    res.json({ success: true, data: bundle });
  } catch (error) {
    next(error);
  }
});

  /**
   * POST /api/public/mantenimiento/telemetria/discovery
   * Guarda topics MQTT no mapeados para que el usuario los active/ignore.
   */
  router.post('/mantenimiento/telemetria/discovery', async (req, res, next) => {
    try {
      const expected = process.env.INGEST_TOKEN;
      if (!expected) return res.status(503).json({ success: false, error: { message: 'Telemetr?a no disponible: falta configurar INGEST_TOKEN en el servidor.' } });
      const received = req.header('x-ingest-token');
      if (received !== expected) return res.status(401).json({ success: false, error: { message: 'Token de ingesta inv?lido.' } });
      const empresa_id = Number(req.query.empresa_id) || Number(req.header('x-empresa-id')) || 3;
      const result = await mantenimientoService.ingestMqttDiscovery(req.body, empresa_id);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  });

  /**
   * GET /api/public/mantenimiento/telemetria/topics
   * Lista los topics MQTT activos para que el puente sepa qué ingestar.
   */
  router.get('/mantenimiento/telemetria/topics', async (req, res, next) => {
    try {
      const expected = process.env.INGEST_TOKEN;
      if (!expected) return res.status(503).json({ success: false, error: { message: 'Telemetría no disponible: falta configurar INGEST_TOKEN en el servidor.' } });
      const received = req.header('x-ingest-token');
      if (received !== expected) return res.status(401).json({ success: false, error: { message: 'Token de ingesta inválido.' } });
      const empresa_id = Number(req.query.empresa_id) || Number(req.header('x-empresa-id')) || 3;
      const topics = await mantenimientoService.getMqttTopicsActivos(empresa_id);
      res.json({ success: true, data: topics });
    } catch (error) { next(error); }
  });

  /**
   * POST /api/public/mantenimiento/telemetria
   * Receptor de telemetr?a publicada por Node-RED/bridge MQTT.
   */
  router.post('/mantenimiento/telemetria', async (req, res, next) => {
    try {
      const expected = process.env.INGEST_TOKEN;
      if (!expected) {
        console.error('[telemetria] Ingesta bloqueada: INGEST_TOKEN no est? definido en el .env del API.');
        return res.status(503).json({ success: false, error: { message: 'Telemetr?a no disponible: falta configurar INGEST_TOKEN en el servidor.' } });
      }
      const received = req.header('x-ingest-token');
      if (received !== expected) return res.status(401).json({ success: false, error: { message: 'Token de ingesta inv?lido.' } });
      const empresa_id = Number(req.query.empresa_id) || Number(req.header('x-empresa-id')) || 3;
      const result = await mantenimientoService.ingestTelemetria(req.body, empresa_id);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  });

/**
 * POST /api/public/mantenimiento/ingest
 * Receptor de la ingesta del ERP / Node-RED (contrato SYSMAN):
 * { lista_solicitudes, lista_ots, lista_preventivos }
 * Protegido por header x-ingest-token (configurable en .env como INGEST_TOKEN).
 * Si INGEST_TOKEN no está definido la ruta queda cerrada (503) para no
 * permitir escrituras anónimas en la base de datos.
 */
router.post('/mantenimiento/ingest', async (req, res, next) => {
  try {
    const expected = process.env.INGEST_TOKEN;
    if (!expected) {
      console.error('[mantenimiento] Ingesta bloqueada: INGEST_TOKEN no está definido en el .env del API.');
      return res.status(503).json({
        success: false,
        error: { message: 'Ingesta no disponible: falta configurar INGEST_TOKEN en el servidor.' }
      });
    }
    const received = req.header('x-ingest-token');
    if (received !== expected) {
      return res.status(401).json({ success: false, error: { message: 'Token de ingesta inválido.' } });
    }
    const empresa_id = Number(req.query.empresa_id) || Number(req.header('x-empresa-id')) || 3;
    const result = await mantenimientoService.ingest(req.body, empresa_id);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
