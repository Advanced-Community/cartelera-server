// ============================================================
// controllers/tv.controller.js
// ============================================================
const tvService = require('../services/tv.service');
const { HTTP_STATUS } = require('../utils/constants');

class TvController {
  async getAll(req, res, next) {
    try {
      // Admin can see all TVs, others see only their company
      if (req.user?.rol === 'admin') {
        const tvRepository = require('../repositories/tv.repository');
        const { pool } = require('../config/db');
        const [rows] = await pool.execute(
          `SELECT t.*, d.nombre as departamento, e.nombre as empresa 
           FROM tvs t
           JOIN departamentos d ON t.departamento_id = d.id
           LEFT JOIN empresas e ON t.empresa_id = e.id
           ORDER BY t.empresa_id ASC, t.id DESC`
        );
        const tvs = await Promise.all(rows.map(async (r) => ({
          ...r,
          maquina_nombre: await tvRepository._resolveMaquinaNombre(r.empresa_id, r.maquina_id)
        })));
        return res.status(HTTP_STATUS.OK).json({
          success: true,
          message: 'Lista de TVs obtenida exitosamente.',
          data: tvs
        });
      }
      const empresa = req.user?.empresa;
      const tvs = await tvService.getAll(empresa);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Lista de TVs obtenida exitosamente.',
        data: tvs
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      // Admin can see any TV
      if (req.user?.rol === 'admin') {
        const tvRepository = require('../repositories/tv.repository');
        const tv = await tvRepository.findById(req.params.id);
        if (!tv) {
          return res.status(HTTP_STATUS.NOT_FOUND).json({
            success: false,
            error: { message: 'TV no encontrada.' }
          });
        }
        return res.status(HTTP_STATUS.OK).json({
          success: true,
          data: tv
        });
      }
      const empresa = req.user?.empresa;
      const tv = await tvService.getById(req.params.id, empresa);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: tv
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      // Admin: la nueva TV adopta la empresa de la máquina seleccionada (MORROCEL o CUREX)
      let empresa = req.user?.empresa;
      const data = { ...req.body };
      if (req.user?.rol === 'admin' && req.body.empresa_id) {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute(
          'SELECT nombre FROM empresas WHERE id = ?',
          [Number(req.body.empresa_id)]
        );
        if (rows[0]?.nombre) {
          empresa = rows[0].nombre;
          data.empresa = empresa;
        }
      } else {
        data.empresa = empresa;
      }

      const nuevaTv = await tvService.create(data, empresa);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'TV registrada exitosamente.',
        data: nuevaTv
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      // Admin can update any TV
      if (req.user?.rol === 'admin') {
        const tvService = require('../services/tv.service');
        const tvActualizada = await tvService.updateForAdmin(req.params.id, req.body);
        return res.status(HTTP_STATUS.OK).json({
          success: true,
          message: 'TV actualizada exitosamente.',
          data: tvActualizada
        });
      }
      const empresa = req.user?.empresa;
      const data = { ...req.body, empresa };

      const tvActualizada = await tvService.update(req.params.id, data, empresa);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'TV actualizada exitosamente.',
        data: tvActualizada
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      // Admin can delete any TV
      if (req.user?.rol === 'admin') {
        const tvRepository = require('../repositories/tv.repository');
        const result = await tvRepository.delete(req.params.id);
        return res.status(HTTP_STATUS.OK).json({
          success: true,
          message: 'TV eliminada exitosamente.'
        });
      }
      const empresa = req.user?.empresa;
      await tvService.delete(req.params.id, empresa);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'TV eliminada exitosamente.'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TvController();
