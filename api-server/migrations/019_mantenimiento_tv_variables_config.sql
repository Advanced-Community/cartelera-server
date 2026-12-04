-- ============================================================
-- migrations/019_mantenimiento_tv_variables_config.sql
-- Agrega el contenedor de configuración modulable de variables
# dentro de slides_config de TV-MANTENIMIENTO y de la plantilla
# de la empresa 3. Idempotente por ruta JSON.
-- ============================================================

UPDATE tvs
SET slides_config = JSON_SET(
  COALESCE(NULLIF(slides_config, ''), '{}'),
  '$.variables', JSON_OBJECT(),
  '$.config_version', 1
)
WHERE uid = 'TV-MANTENIMIENTO'
  AND JSON_CONTAINS_PATH(COALESCE(NULLIF(slides_config, ''), '{}'), 'none', '$.config_version') = 1;

UPDATE empresas
SET slides_template = JSON_SET(
  COALESCE(NULLIF(slides_template, ''), '{}'),
  '$.variables', JSON_OBJECT(),
  '$.config_version', 1
)
WHERE id = 3
  AND JSON_CONTAINS_PATH(COALESCE(NULLIF(slides_template, ''), '{}'), 'none', '$.config_version') = 1;
