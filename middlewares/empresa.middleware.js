// ============================================================
// middlewares/empresa.middleware.js — Filtro de empresa por token
// ============================================================
const AppError = require('../utils/AppError');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * Restringe una ruta a usuarios de las empresas indicadas.
 * Debe usarse DESPUÉS de verifyToken.
 * @param {...string} empresas Nombres de empresa (case-insensitive, substring)
 */
function requireEmpresa(...empresas) {
  return (req, res, next) => {
    try {
      // Admin users can access all companies
      if (req.user?.rol === 'admin') {
        return next();
      }
      const empresa = (req.user?.empresa || '').toLowerCase().trim();
      const allowed = empresas.map((e) => e.toLowerCase().trim());
      const ok = allowed.some((a) => empresa.includes(a));
      if (!ok) {
        throw new AppError('Acceso restringido a la empresa indicada.', HTTP_STATUS.FORBIDDEN);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { requireEmpresa };
