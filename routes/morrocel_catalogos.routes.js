const express = require('express');
const router = express.Router();
const { morrocelPool } = require('../config/db_morrocel');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireEmpresa } = require('../middlewares/empresa.middleware');

router.use(verifyToken, requireEmpresa('morrocel'));

// Catálogos base de MORROCEL (máquinas para los módulos)
router.get('/', async (req, res, next) => {
  try {
    const [machines] = await morrocelPool.execute(
      'SELECT id, nombre as name FROM maquinas ORDER BY id ASC'
    );
    res.json({ success: true, data: { machines } });
  } catch (err) {
    next(err);
  }
});

// Máquinas de MORROCEL
router.get('/maquinas', async (req, res, next) => {
  try {
    const [rows] = await morrocelPool.execute('SELECT id, nombre FROM maquinas ORDER BY id ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
