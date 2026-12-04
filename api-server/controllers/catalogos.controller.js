// ============================================================
// controllers/catalogos.controller.js
// ============================================================
const { pool } = require('../config/db');
const { HTTP_STATUS } = require('../utils/constants');
const {
  WIDGETS_MANTENIMIENTO,
  LAYOUTS_MANTENIMIENTO,
  DEFAULT_FORMATO_WIDGET,
  ICONOS_MANTENIMIENTO,
  TIPOS_WIDGET_MANTENIMIENTO,
  TELEMETRIA_VARIABLES,
} = require('../utils/mantenimiento.constants');

class CatalogosController {
  async getProductionCatalogs(req, res, next) {
    try {
      const empresa_id = Number(req.user?.empresa_id) || 2;

      let machines = [];
      let clients = [];

      if (empresa_id === 1) {
        // MORROCEL: catálogo de máquinas en la base dedicada `morrocel`
        const { morrocelPool } = require('../config/db_morrocel');
        const [m] = await morrocelPool.execute('SELECT id, nombre as name FROM maquinas ORDER BY id ASC');
        machines = m;
      } else {
        const [m] = await pool.execute(
          'SELECT id, nombre as name FROM maquinas WHERE empresa_id = ? ORDER BY nombre ASC',
          [empresa_id]
        );
        machines = m;

        const [c] = await pool.execute(
          'SELECT id, nombre as name FROM clientes WHERE empresa_id = ? ORDER BY nombre ASC',
          [empresa_id]
        );
        clients = c;
      }

      const [reasons] = await pool.execute(
        'SELECT id, nombre as name, tipo FROM motivos_parada ORDER BY nombre ASC'
      );

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          machines,
          clients,
          reasons
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async getMantenimientoWidgets(req, res, next) {
    try {
      const mantenimientoRepository = require('../repositories/mantenimiento.repository');
      const empresa_id = Number(req.query.empresa_id) || 3;
      let dinamicas = [];
      try { dinamicas = await mantenimientoRepository.getMqttVariablesActivas(empresa_id); } catch (_) { dinamicas = []; }
      const widgets = [...WIDGETS_MANTENIMIENTO, ...dinamicas.map((d) => ({
        key: d.variable_key,
        grupo: 'MQTT Detectadas',
        label: d.label || d.variable_key,
        descripcion: `Variable detectada desde MQTT (${d.topic})`,
        tipo: 'count',
        formatos: ['big-number','gauge','arc','rail','barra','semaforo','segments','tank','contador','readout','card'],
        unidad: d.unidad || '',
        variable: d.variable_key,
        telemetria: true,
        alerta: true,
        icono: d.icono || 'activity',
      }))];
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          widgets,
          layouts: LAYOUTS_MANTENIMIENTO,
          formatos_default: DEFAULT_FORMATO_WIDGET,
          iconos: ICONOS_MANTENIMIENTO,
          tipos_widget: TIPOS_WIDGET_MANTENIMIENTO,
          umbrales_default: Object.fromEntries(TELEMETRIA_VARIABLES.map((v) => [v.variable, v.umbralDefecto])),
          mqtt_topics_activos: dinamicas,
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CatalogosController();
