-- ============================================================
-- Migración 002: Multi-empresa (MANTENIMIENTO)
-- Fecha: 2026-08-11
-- ============================================================

-- 1) Nueva empresa: MANTENIMIENTO (id = 3)
INSERT INTO empresas (id, nombre, rif, color_hex) VALUES (3, 'MANTENIMIENTO', NULL, NULL);
