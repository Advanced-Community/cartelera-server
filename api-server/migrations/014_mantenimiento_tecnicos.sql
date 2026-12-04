-- ============================================================
-- migrations/014_mantenimiento_tecnicos.sql
-- Técnicos encargados de mantenimiento (empresa_id = 3)
--   - tecnicos_mantenimiento               → lista editable de técnicos
--   - solicitudes_mantenimiento.tecnico_id → técnico asignado a la OT
--
-- Sintaxis MariaDB (ADD COLUMN/INDEX IF NOT EXISTS) para que sea idempotente.
-- ============================================================

CREATE TABLE IF NOT EXISTS tecnicos_mantenimiento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id INT NOT NULL DEFAULT 3,
  nombre VARCHAR(120) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tecnico_empresa_nombre (empresa_id, nombre),
  INDEX idx_tecnico_empresa (empresa_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE solicitudes_mantenimiento
  ADD COLUMN IF NOT EXISTS tecnico_id INT NULL AFTER reportada_por;

ALTER TABLE solicitudes_mantenimiento
  ADD INDEX IF NOT EXISTS idx_mto_tecnico (tecnico_id);
