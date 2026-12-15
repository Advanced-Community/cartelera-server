// ============================================================
// controllers/mantenimiento.controller.js
// ============================================================
const mantenimientoService = require('../services/mantenimiento.service');
const mantenimientoRepository = require('../repositories/mantenimiento.repository');
const { HTTP_STATUS } = require('../utils/constants');
const { getIO, getSocketsByEmpresa } = require('../socket');
const tvRepository = require('../repositories/tv.repository');

class MantenimientoController {
  async getAll(req, res, next) {
    try {
      const { estado, tipo, equipo, desde, hasta } = req.query;
      const data = await mantenimientoService.getAll({
        empresa_id: 3,
        estado, tipo, equipo, desde, hasta,
        usuario: req.user
      });
      res.status(HTTP_STATUS.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const reg = await mantenimientoService.getById(req.params.id, 3, req.user);
      res.status(HTTP_STATUS.OK).json({ success: true, data: reg });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const created = await mantenimientoService.create(req.body, 3, req.user);
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: created });
      getIO().emit('mantenimiento-update', { action: 'create', id: created.id });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const updated = await mantenimientoService.update(req.params.id, req.body, 3, req.user);
      res.status(HTTP_STATUS.OK).json({ success: true, data: updated });
      getIO().emit('mantenimiento-update', { action: 'update', id: updated.id, estado: updated.estado });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await mantenimientoService.remove(req.params.id, 3, req.user);
      res.status(HTTP_STATUS.OK).json({ success: true, message: 'Registro eliminado.' });
      getIO().emit('mantenimiento-update', { action: 'delete', id: req.params.id });
    } catch (error) {
      next(error);
    }
  }

  async getResumen(req, res, next) {
    try {
      const { mes } = req.query;
      const bundle = await mantenimientoService.getBundleKPIs(3, mes);
      res.status(HTTP_STATUS.OK).json({ success: true, data: bundle });
    } catch (error) {
      next(error);
    }
  }

  // ── Técnicos encargados ──────────────────────────────────────
  async getTecnicos(req, res, next) {
    try {
      const empresa_id = Number(req.query.empresa_id) || 3;
      const soloActivos = req.query.activos === '1' || req.query.activos === 'true';
      const data = await mantenimientoService.getTecnicos(empresa_id, soloActivos);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async addTecnico(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || 3;
      const { nombre } = req.body;
      const result = await mantenimientoService.addTecnico(empresa_id, nombre, req.user);
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: result });
      getIO().emit('mantenimiento-update', { action: 'tecnico-create', tecnico: result });
    } catch (error) {
      next(error);
    }
  }

  async updateTecnico(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || 3;
      const result = await mantenimientoService.updateTecnico(req.params.id, empresa_id, req.body, req.user);
      res.json({ success: true, data: result });
      getIO().emit('mantenimiento-update', { action: 'tecnico-update', tecnico: result });
    } catch (error) {
      next(error);
    }
  }

  async removeTecnico(req, res, next) {
    try {
      const empresa_id = 3;
      await mantenimientoService.removeTecnico(req.params.id, empresa_id, req.user);
      res.json({ success: true, message: 'Técnico eliminado.' });
      getIO().emit('mantenimiento-update', { action: 'tecnico-delete', id: Number(req.params.id) });
    } catch (error) {
      next(error);
    }
  }

  // ── Telemetría de máquinas ───────────────────────────────────
    // Telemetria de maquinas
  async getTelemetria(req, res, next) {
    try {
      const empresa_id = Number(req.query.empresa_id) || 3;
      const maquina_id = req.query.maquina_id ? Number(req.query.maquina_id) : null;
      const [telemetria, maquinas, umbrales] = await Promise.all([
        mantenimientoService.getTelemetria(empresa_id, maquina_id),
        mantenimientoRepository.getMaquinas(empresa_id),
        mantenimientoService.getUmbrales(empresa_id, maquina_id),
      ]);
      res.json({ success: true, data: { ...telemetria, maquinas, umbrales } });
    } catch (error) {
      next(error);
    }
  }

  async getTelemetriaHistory(req, res, next) {
    try {
      const empresa_id = Number(req.query.empresa_id) || 3;
      const { variable_key, maquina, from, to, window, limit } = req.query;
      if (!variable_key) {
        return res.status(400).json({ success: false, error: { message: 'variable_key es requerido.' } });
      }
      const data = await mantenimientoService.getTelemetriaHistory(empresa_id, {
        variable_key: String(variable_key),
        maquina: maquina ? String(maquina) : undefined,
        from: from ? String(from) : '-24h',
        to: to ? String(to) : 'now()',
        window: window ? String(window) : null,
        limit: limit ? Number(limit) : 1000,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

async setUmbral(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || Number(req.header('x-empresa-id')) || 3;
      const result = await mantenimientoService.setUmbral(empresa_id, req.body, req.user);
      res.json({ success: true, message: 'Umbral actualizado.', data: result });
      getIO().emit('mantenimiento-update', { action: 'umbral-telemetria', ...result });
    } catch (error) {
      next(error);
    }
  }

  async getEmpresaTemplate(req, res, next) {
    try {
      const empresa_id = Number(req.query.empresa_id) || 3;
      const slides_template = await mantenimientoService.getEmpresaTemplate(empresa_id);
      res.status(HTTP_STATUS.OK).json({ success: true, data: { empresa_id, slides_template } });
    } catch (error) {
      next(error);
    }
  }

  async setEmpresaTemplate(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || 3;
      const { slides_template } = req.body;
      const result = await mantenimientoService.setEmpresaTemplate(empresa_id, slides_template, req.user);

      await Promise.all(
        getSocketsByEmpresa(empresa_id).map(async (socket) => {
          if (!socket.tv_uid) return;
          const config = await tvRepository.getConfigByUid(socket.tv_uid);
          if (!config) return;
          socket.emit('tv:config', {
            empresa_id: config.empresa_id,
            empresa_nombre: config.empresa_nombre,
            maquina_id: config.maquina_id,
            maquina_nombre: config.maquina_nombre,
            slides_config: config.slides_config,
            slide_duration_ms: config.slide_duration_ms
          });
        })
      );

      getIO().emit('configuracion_actualizada', { uid: null, config: { empresa_id, slides_config: slides_template } });
      res.status(HTTP_STATUS.OK).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getMqttTopics(req, res, next) {
    try {
      const empresa_id = Number(req.query.empresa_id) || 3;
      const estado = req.query.estado ? String(req.query.estado) : null;
      const data = await mantenimientoService.getMqttTopicsDescubiertos(empresa_id, estado);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async activarMqttTopic(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || 3;
      const data = await mantenimientoService.activarMqttTopic(req.params.id, empresa_id, req.body, req.user);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async ignorarMqttTopic(req, res, next) {
    try {
      const empresa_id = Number(req.body?.empresa_id) || 3;
      const data = await mantenimientoService.ignorarMqttTopic(req.params.id, empresa_id, req.user);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }
}

module.exports = new MantenimientoController();