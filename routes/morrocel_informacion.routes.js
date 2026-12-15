const express = require('express');
const router = express.Router();
const informacionRepository = require('../repositories/morrocel_informacion.repository');
const { getIO } = require('../socket');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');
const { requireEmpresa } = require('../middlewares/empresa.middleware');
const { ROLES } = require('../utils/constants');

router.use(verifyToken, requireEmpresa('morrocel'));

// Obtener todas las informaciones de MORROCEL
router.get('/', async (req, res, next) => {
  try {
    const infos = await informacionRepository.findAll();
    res.json({ success: true, data: infos });
  } catch (err) {
    next(err);
  }
});

// Crear nueva informacion (admin, editor)
router.post('/', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const newInfo = await informacionRepository.create(req.body);
    res.status(201).json({ success: true, data: newInfo });

    try {
      getIO().emit('morrocel-info-update', newInfo);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Actualizar informacion (admin, editor)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const updated = await informacionRepository.update(req.params.id, req.body);
    res.json({ success: true, data: updated });

    try {
      getIO().emit('morrocel-info-update', updated);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Eliminar informacion (admin, editor)
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    await informacionRepository.delete(req.params.id);
    res.json({ success: true, message: 'Información eliminada correctamente' });

    try {
      getIO().emit('morrocel-info-update', { id: req.params.id, deleted: true });
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

module.exports = router;
