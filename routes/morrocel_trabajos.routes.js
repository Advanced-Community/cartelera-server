// ============================================================
// routes/morrocel_trabajos.routes.js
// Importación de datos de producción MORROCEL (Excel)
// ============================================================
const express = require('express');
const router = express.Router();
const multer = require('multer');
const morrocelTrabajosController = require('../controllers/morrocel_trabajos.controller');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');
const { requireEmpresa } = require('../middlewares/empresa.middleware');
const { ROLES } = require('../utils/constants');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

router.use(verifyToken, requireEmpresa('morrocel'));

router.get('/', morrocelTrabajosController.getAll);
router.get('/meses', morrocelTrabajosController.getMeses);
router.get('/maquinas', morrocelTrabajosController.getMaquinas);
router.get('/metas', morrocelTrabajosController.getMetas);
router.get('/export', morrocelTrabajosController.exportExcel);
router.get('/totales', morrocelTrabajosController.getTotales);
router.post('/totales', authorize(ROLES.ADMIN, ROLES.EDITOR), morrocelTrabajosController.saveTotales);
router.post('/import', authorize(ROLES.ADMIN, ROLES.EDITOR, ROLES.OPERADOR), upload.single('file'), morrocelTrabajosController.importExcel);
router.get('/:id', morrocelTrabajosController.getById);

module.exports = router;
