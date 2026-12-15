// ============================================================
// routes/mantenimiento.routes.js — Módulo mantenimiento (protegido)
// ============================================================
const { Router } = require('express');
const mantenimientoController = require('../controllers/mantenimiento.controller');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../utils/constants');

const router = Router();

router.use(verifyToken);

router.get('/',              mantenimientoController.getAll);
router.get('/resumen',       mantenimientoController.getResumen);
router.get('/telemetria',    mantenimientoController.getTelemetria);
router.get('/telemetria/history', mantenimientoController.getTelemetriaHistory);
router.get('/mqtt-topics',   mantenimientoController.getMqttTopics);
router.post('/mqtt-topics/:id/activar', authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.activarMqttTopic);
router.post('/mqtt-topics/:id/ignorar', authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.ignorarMqttTopic);
router.get('/tecnicos',      mantenimientoController.getTecnicos);
router.get('/empresa-template', mantenimientoController.getEmpresaTemplate);
router.get('/:id',           mantenimientoController.getById);
router.post('/',             authorize(ROLES.ADMIN, ROLES.EDITOR, ROLES.OPERADOR), mantenimientoController.create);
router.post('/tecnicos',     authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.addTecnico);
router.delete('/tecnicos/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.removeTecnico);
router.put('/umbrales',      authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.setUmbral);
router.put('/tecnicos/:id',  authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.updateTecnico);
router.put('/empresa-template', authorize(ROLES.ADMIN), mantenimientoController.setEmpresaTemplate);
router.put('/:id',           authorize(ROLES.ADMIN, ROLES.EDITOR, ROLES.OPERADOR), mantenimientoController.update);
router.delete('/:id',        authorize(ROLES.ADMIN, ROLES.EDITOR), mantenimientoController.remove);

module.exports = router;