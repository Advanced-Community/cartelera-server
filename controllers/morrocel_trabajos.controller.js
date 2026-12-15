// ============================================================
// controllers/morrocel_trabajos.controller.js
// ============================================================
const morrocelExcelService = require('../services/morrocel_excel.service');
const morrocelTrabajosRepository = require('../repositories/morrocel_trabajos.repository');
const { getIO } = require('../socket');
const XLSX = require('xlsx');

class MorrocelTrabajosController {
  async importExcel(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: { message: 'Archivo Excel requerido.' } });
      }
      const preview = req.query.preview === 'true';
      const resultado = preview
        ? await morrocelExcelService.verifyExcel(req.file.buffer)
        : await morrocelExcelService.importExcel(req.file.buffer);

      res.json({ success: true, data: resultado });

      if (!preview) {
        try { getIO().emit('morrocel-produccion-data-update', resultado); } catch (_) {}
      }
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const { mes, maquina_id, fecha_inicio, fecha_fin, limit, offset } = req.query;
      const data = await morrocelTrabajosRepository.findAll({
        mes: mes || undefined,
        maquina_id: maquina_id ? Number(maquina_id) : undefined,
        fecha_inicio: fecha_inicio || undefined,
        fecha_fin: fecha_fin || undefined,
        limit: limit ? Number(limit) : 200,
        offset: offset ? Number(offset) : 0,
      });
      const total = await morrocelTrabajosRepository.countAll({
        mes: mes || undefined,
        maquina_id: maquina_id ? Number(maquina_id) : undefined,
        fecha_inicio: fecha_inicio || undefined,
        fecha_fin: fecha_fin || undefined,
      });
      res.json({ success: true, data, total });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const data = await morrocelTrabajosRepository.getTrabajoById(req.params.id);
      if (!data) return res.status(404).json({ success: false, error: { message: 'Trabajo no encontrado.' } });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getMeses(req, res, next) {
    try {
      const meses = await morrocelTrabajosRepository.getDistinctMeses();
      res.json({ success: true, data: meses });
    } catch (error) {
      next(error);
    }
  }

  async getMaquinas(req, res, next) {
    try {
      const data = await morrocelTrabajosRepository.getMaquinas();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getMetas(req, res, next) {
    try {
      const proceso = (req.query.proceso || 'LAMINACION').toUpperCase();
      const data = await morrocelTrabajosRepository.getMetas(proceso);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async saveTotales(req, res, next) {
    try {
      const data = req.body;
      if (!data.maquina_id || !data.mes) {
        return res.status(400).json({ success: false, error: { message: 'maquina_id y mes son requeridos.' } });
      }
      const result = await morrocelExcelService.saveTotales(data);
      res.json({ success: true, data: result });
      try { getIO().emit('morrocel-totales-update', { maquina_id: data.maquina_id, mes: data.mes }); } catch (_) {}
    } catch (error) {
      next(error);
    }
  }

  async getTotales(req, res, next) {
    try {
      const { mes } = req.query;
      if (!mes) return res.status(400).json({ success: false, error: { message: 'mes requerido.' } });
      const [paradas, resumen] = await Promise.all([
        morrocelExcelService.getTotales(mes),
        morrocelExcelService.getResumenManual(mes),
      ]);
      res.json({ success: true, data: { paradas, resumen } });
    } catch (error) {
      next(error);
    }
  }

  async exportExcel(req, res, next) {
    try {
      const { mes, maquina_id, fecha_inicio, fecha_fin } = req.query;
      const rows = await morrocelTrabajosRepository.findAll({
        mes: mes || undefined,
        maquina_id: maquina_id ? Number(maquina_id) : undefined,
        fecha_inicio: fecha_inicio || undefined,
        fecha_fin: fecha_fin || undefined,
      });

      const data = rows.map((r) => ({
        'Fecha': r.fecha,
        'Máquina': r.maquina_nombre,
        'Proceso': r.proceso,
        'Pedido': r.pedido,
        'OP': r.op,
        'Compañía': r.compania,
        'Cliente': r.cliente,
        'Producto': r.producto,
        'Metros': r.metros_producidos,
        'Kg': r.kg_producidos,
        'Vel Teórica': r.velocidad_teorica,
        'Vel Real': r.velocidad_real,
        'Paradas (h)': r.total_paradas_h,
        'Tiempo Efectivo (h)': r.tiempo_efectivo_h,
        'Total Tiempo (h)': r.total_tiempo_h,
        'Desperdicio ML': r.desperdicio_ml,
        'Desperdicio Kg': r.desperdicio_kg,
        'Efectividad %': r.efectividad_pct,
        'Observaciones': r.observaciones,
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      ws['!cols'] = [
        { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 18 }, { wch: 14 },
        { wch: 14 }, { wch: 18 }, { wch: 30 }, { wch: 12 }, { wch: 10 },
        { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 },
        { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 30 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Producción MORROCEL');
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=morrocel_produccion_${mes || 'todo'}.xlsx`);
      res.send(Buffer.from(buf));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MorrocelTrabajosController();
