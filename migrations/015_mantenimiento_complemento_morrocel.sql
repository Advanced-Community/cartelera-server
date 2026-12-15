-- ============================================================
-- migrations/015_mantenimiento_complemento_morrocel.sql
-- Complemento de mantenimiento para la TV de MORROCEL (empresa_id = 1).
--
-- Anexa el slide "ELÉCTRICAS MORROCEL" (las 5 variables que llegan por el
-- topic vamp255: tensiones L12/L23/L31, kVA y factor de potencia) a la
-- rotación normal de la TV de Morrocel, sin reemplazar sus pantallas de
-- producción. El complemento es aditivo (ver tv.repository._resolveSlidesConfig).
--
-- NO DESTRUCTIVA e IDEMPOTENTE: conserva cualquier `screens`/`complemento`
-- existente y solo agrega el slide si su id todavía no está presente.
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
WHERE id = 1
  AND JSON_SEARCH(COALESCE(NULLIF(slides_template, ''), '{}'), 'one', 'mto-morrocel-electricas') IS NULL;
