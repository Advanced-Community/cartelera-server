-- ============================================================
-- migrations/013_mantenimiento_complemento_curex.sql
-- Complemento de mantenimiento para las TVs de CUREX (empresa_id = 2).
--
-- Anexa las 6 pantallas de mantenimiento a la rotación normal de toda
-- TV de CUREX (las vistas de producción siguen igual; el complemento es
-- aditivo, no reemplaza nada). Las pantallas son las mismas del catálogo
-- de MANTENIMIENTO (ver 012_mantenimiento_slides_template.sql y
-- utils/mantenimiento.constants.js).
--
-- NO DESTRUCTIVA: usa JSON_SET para conservar cualquier `screens` que la
-- empresa ya tenga, y solo escribe si todavía no hay `complemento`.
-- ============================================================

UPDATE empresas
SET slides_template = JSON_SET(
  COALESCE(slides_template, '{}'),
  '$.complemento',
  JSON_EXTRACT('[{"id":"mto-ot-resumen","label":"RESUMEN OTs","layout":"hud","widgets":[{"key":"ot_abiertas","formato":"big-number"},{"key":"ot_progreso","formato":"big-number"},{"key":"ot_espera","formato":"big-number"}]},{"id":"mto-ot-gestion","label":"GESTIÓN OTs","layout":"grid2","widgets":[{"key":"ot_cerradas_hoy","formato":"big-number"},{"key":"ot_antiguedad","formato":"big-number"},{"key":"horas_detencion_mes","formato":"big-number"},{"key":"ratio_preventivo_correctivo","formato":"donut"}]},{"id":"mto-equipos","label":"TOP EQUIPOS","layout":"grid2","widgets":[{"key":"ranking_equipos_ot","formato":"bar"},{"key":"ranking_equipos_horas","formato":"bar"},{"key":"ots_por_dia","formato":"line"},{"key":"solicitudes_sin_ot","formato":"table"}]},{"id":"mto-ot-lista","label":"OTs ABIERTAS","layout":"table","widgets":[{"key":"ots_abiertas_lista","formato":"table"}]},{"id":"mto-curex-energia","label":"ENERGÍA CUREX","layout":"grid2","widgets":[{"key":"curex_kva","formato":"big-number"},{"key":"curex_tension_ll","formato":"big-number"},{"key":"curex_tension_ln","formato":"big-number"},{"key":"curex_frecuencia","formato":"big-number"}]},{"id":"mto-telemetria","label":"TELEMETRÍA PLANTA","layout":"grid2","widgets":[{"key":"curex_temp_galpon","formato":"big-number"},{"key":"temp_agua_helada","formato":"big-number"},{"key":"temp_refrigerante","formato":"big-number"},{"key":"velocidad_rpm","formato":"big-number"}]}]', '$')
)
WHERE id = 2
  AND (
    slides_template IS NULL
    OR COALESCE(JSON_TYPE(JSON_EXTRACT(slides_template, '$.complemento')), '') <> 'ARRAY'
    OR COALESCE(JSON_LENGTH(JSON_EXTRACT(slides_template, '$.complemento')), 0) = 0
  );
