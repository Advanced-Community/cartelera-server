const express = require('express');
const router = express.Router();
const informacionRepository = require('../repositories/informacion.repository');
const { getIO } = require('../socket');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../utils/constants');

router.use(verifyToken);

// Obtener todas las informaciones de la empresa del usuario
router.get('/', async (req, res, next) => {
  try {
    const empresa_id = Number(req.user?.empresa_id) || 2;
    const infos = await informacionRepository.findAll(empresa_id);
    res.json({ success: true, data: infos });
  } catch (err) {
    next(err);
  }
});

// Obtener todas las informaciones para una empresa específica (solo la propia, admin puede consultar otras)
router.get('/empresa/:empresa_id', async (req, res, next) => {
  try {
    const tokenEmpresaId = Number(req.user?.empresa_id);
    const targetEmpresaId = Number(req.params.empresa_id);
    if (req.user?.rol !== 'admin' && tokenEmpresaId !== targetEmpresaId) {
      return res.status(403).json({ success: false, error: { message: 'Acceso denegado.' } });
    }
    const infos = await informacionRepository.findAll(targetEmpresaId);
    res.json({ success: true, data: infos });
  } catch (err) {
    next(err);
  }
});

// Crear nueva informacion (admin, editor)
router.post('/', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const newInfo = await informacionRepository.create(req.body, Number(req.user?.empresa_id));
    res.status(201).json(newInfo);

    try {
      getIO().emit('info-update', newInfo);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Actualizar informacion (admin, editor)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const updated = await informacionRepository.update(req.params.id, req.body, Number(req.user?.empresa_id));
    res.json(updated);

    try {
      getIO().emit('info-update', updated);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Eliminar informacion (admin, editor)
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    await informacionRepository.delete(req.params.id, Number(req.user?.empresa_id));
    res.json({ message: 'Información eliminada correctamente' });

    try {
      getIO().emit('info-update', { id: req.params.id, deleted: true });
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

module.exports = router;
