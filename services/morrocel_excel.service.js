// ============================================================
// services/morrocel_excel.service.js
// Importación/verificación del Excel de MORROCEL
// ============================================================
const MorrocelExcelParser = require('./morrocel_excel.parser');
const morrocelTrabajosRepository = require('../repositories/morrocel_trabajos.repository');
const morrocelTotalesRepository = require('../repositories/morrocel_totales_paradas.repository');
const morrocelResumenManualRepository = require('../repositories/morrocel_resumen_manual.repository');

class MorrocelExcelService {
  async verifyExcel(buffer) {
    const parser = new MorrocelExcelParser();
    const parsed = parser.parse(buffer);

    const preview = parsed.trabajos.slice(0, 30).map((t) => ({
      fecha: t.fecha,
      maquina: t.maquina_nombre,
      proceso: t.proceso,
      pedido: t.pedido,
      op: t.op,
      producto: t.producto,
      cliente: t.cliente,
      metros: t.metros_producidos,
      kg: t.kg_producidos,
      vel_real: t.velocidad_real,
      paradas: t.paradas.length,
    }));

    return {
      total: parsed.trabajos.length,
      conteo: parsed.conteo,
      errores: parsed.errores.slice(0, 50),
      preview,
      metas: parsed.metas,
      por_maquina: this._countByMaquina(parsed.trabajos),
    };
  }

  _countByMaquina(trabajos) {
    const acc = {};
    for (const t of trabajos) {
      acc[t.maquina_nombre] = (acc[t.maquina_nombre] || 0) + 1;
    }
    return acc;
  }

  async importExcel(buffer) {
    const parser = new MorrocelExcelParser();
    const parsed = parser.parse(buffer);

    if (parsed.trabajos.length === 0) {
      throw new Error('El Excel no contiene trabajos válidos para importar.');
    }

    const connection = await morrocelTrabajosRepository._getConnection();
    const resumenesRecompute = new Set();
    let insertados = 0;
    let actualizados = 0;

    try {
      await connection.beginTransaction();

      for (const t of parsed.trabajos) {
        const existente = await morrocelTrabajosRepository.existsByUnique(
          t.maquina_id, t.fecha, t.pedido, t.op, connection
        );

        if (existente) {
          await morrocelTrabajosRepository.updateTrabajo(existente, t, connection);
          await morrocelTrabajosRepository.replaceParadas(existente, t.paradas, connection);
          actualizados++;
        } else {
          const id = await morrocelTrabajosRepository.createTrabajo(t, connection);
          await morrocelTrabajosRepository.replaceParadas(id, t.paradas, connection);
          insertados++;
        }

        resumenesRecompute.add(`${t.maquina_id}|${t.fecha.slice(0, 7)}`);
      }

      // Metas de parada por proceso
      await morrocelTrabajosRepository.upsertMetas('LAMINACION', parsed.metas.LAMINACION, connection);
      await morrocelTrabajosRepository.upsertMetas('CORTE', parsed.metas.CORTE, connection);

      // Guardar totales extraídos directamente del Excel (fila TOTAL GENERAL DEL MES)
      const mes = parsed.trabajos[0]?.fecha?.slice(0, 7);
      if (mes && parsed.totales_del_mes) {
        for (const [maqId, totales] of Object.entries(parsed.totales_del_mes)) {
          await morrocelTotalesRepository.upsertMany(Number(maqId), mes, totales.paradas || {}, connection);
        }
      }

      // Recalcular resumen mensual de las máquinas/meses afectados
      const resumen = [];
      for (const key of resumenesRecompute) {
        const [maquinaId, mes] = key.split('|');
        resumen.push(await morrocelTrabajosRepository.recomputeResumen(Number(maquinaId), mes, connection));
      }

      // Override velocidad y desperdicio en resumen_mensual con valores del TOTAL GENERAL DEL MES
      // total_metros prioriza el total mensual de la fila TOTAL GENERAL (col BD en laminadoras / AG en cortadoras)
      if (parsed.totales_del_mes && mes) {
        for (const [maqId, totales] of Object.entries(parsed.totales_del_mes)) {
          await connection.execute(
            `UPDATE resumen_mensual SET vel_teorica_avg = ?, vel_real_avg = ?, desperdicio_kg = ?, desperdicio_ml = ?, total_metros = COALESCE(NULLIF(?, 0), total_metros) WHERE maquina_id = ? AND mes = ?`,
            [totales.vel_teorica || 0, totales.vel_real || 0, totales.desperdicio_kg || 0, totales.desperdicio_ml || 0, totales.total_metros || 0, Number(maqId), mes]
          );
        }
      }

      await connection.commit();

      return {
        total: parsed.trabajos.length,
        insertados,
        actualizados,
        errores: parsed.errores.slice(0, 50),
        conteo: parsed.conteo,
        por_maquina: this._countByMaquina(parsed.trabajos),
        resumen,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
  async saveTotales(data) {
    const { maquina_id, mes, paradas, ...kpiFields } = data;
    if (!maquina_id || !mes) throw new Error('maquina_id y mes son requeridos.');

    await morrocelTotalesRepository.upsertMany(maquina_id, mes, paradas || {});

    // Guardar KPIs agregados si se proporcionaron
    const kpiKeys = [
      'trabajos_count', 'total_metros', 'total_kg', 'total_paradas_h',
      'tiempo_efectivo_h', 'total_tiempo_h',
      'desperdicio_kg', 'desperdicio_ml', 'efectividad_avg',
    ];
    const hasKpi = kpiKeys.some((k) => kpiFields[k] != null && kpiFields[k] !== '');
    if (hasKpi) {
      const kpiData = { maquina_id, mes };
      for (const k of kpiKeys) {
        if (kpiFields[k] != null && kpiFields[k] !== '') kpiData[k] = kpiFields[k];
      }
      await morrocelResumenManualRepository.upsert(kpiData);
    }

    return { maquina_id, mes, motivo_count: Object.keys(paradas || {}).length };
  }

  async getTotales(mes) {
    return morrocelTotalesRepository.findByMes(mes);
  }

  async getResumenManual(mes) {
    return morrocelResumenManualRepository.findByMes(mes);
  }

  async getResumenManualByMaquina(maquinaId, mes) {
    return morrocelResumenManualRepository.findByMaquinaYMes(maquinaId, mes);
  }
}

module.exports = new MorrocelExcelService();
