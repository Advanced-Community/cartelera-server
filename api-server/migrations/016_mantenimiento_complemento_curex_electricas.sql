-- ============================================================
-- migrations/016_mantenimiento_complemento_curex_electricas.sql
-- Anexa el slide "ELÉCTRICAS MORROCEL" (las 5 variables del topic vamp255:
-- tensiones L12/L23/L31, kVA y factor de potencia) a la rotación de las TVs
-- de CUREX (empresa_id = 2), incluida la SUPER CARTELERA.
--
-- Es el mismo slide que se agregó a MORROCEL en 015. Aditivo: no reemplaza
-- las pantallas de producción. NO DESTRUCTIVA e IDEMPOTENTE (mismo patrón).
-- ============================================================

UPDATE empresas
SET slides_template = JSON_SET(
  COALESCE(NULLIF(slides_template, ''), '{}'),
  '$.complemento',
  JSON_ARRAY_APPEND(
    COALESCE(
      JSON_EXTRACT(COALESCE(NULLIF(slides_template, ''), '{}'), '$.complemento'),
      JSON_ARRAY()
    ),
    '$',
    JSON_EXTRACT('{"id":"mto-morrocel-electricas","label":"ELÉCTRICAS MORROCEL","layout":"grid3","widgets":[{"key":"morrocel_tension_l12","formato":"big-number"},{"key":"morrocel_tension_l23","formato":"big-number"},{"key":"morrocel_tension_l31","formato":"big-number"},{"key":"morrocel_kva","formato":"big-number"},{"key":"morrocel_factor_potencia","formato":"big-number"}]}', '$')
  )
)
WHERE id = 2
  AND JSON_SEARCH(COALESCE(NULLIF(slides_template, ''), '{}'), 'one', 'mto-morrocel-electricas') IS NULL;
