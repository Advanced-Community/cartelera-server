-- ============================================================
-- migrations/012_mantenimiento_slides_template.sql
-- Plantilla de pantallas (slides_template) por defecto para la
-- empresa MANTENIMIENTO (id = 3).
--
-- 6 pantallas que cubren los 20 widgets del catálogo
-- (utils/mantenimiento.constants.js), incluidos los 6 indicadores
-- de telemetría Curex. La TV los hereda cuando no tiene
-- slides_config propio (ver tv.repository._resolveSlidesConfig).
--
-- NO DESTRUCTIVA: solo escribe si la empresa todavía no tiene
-- pantallas configuradas, para no pisar la edición del admin.
-- ============================================================

UPDATE empresas
SET slides_template = '{"screens":[{"id":"mto-ot-resumen","label":"RESUMEN OTs","layout":"hud","widgets":[{"key":"ot_abiertas","formato":"big-number"},{"key":"ot_progreso","formato":"big-number"},{"key":"ot_espera","formato":"big-number"}]},{"id":"mto-ot-gestion","label":"GESTIÓN OTs","layout":"grid2","widgets":[{"key":"ot_cerradas_hoy","formato":"big-number"},{"key":"ot_antiguedad","formato":"big-number"},{"key":"horas_detencion_mes","formato":"big-number"},{"key":"ratio_preventivo_correctivo","formato":"donut"}]},{"id":"mto-equipos","label":"TOP EQUIPOS","layout":"grid2","widgets":[{"key":"ranking_equipos_ot","formato":"bar"},{"key":"ranking_equipos_horas","formato":"bar"},{"key":"ots_por_dia","formato":"line"},{"key":"solicitudes_sin_ot","formato":"table"}]},{"id":"mto-ot-lista","label":"OTs ABIERTAS","layout":"table","widgets":[{"key":"ots_abiertas_lista","formato":"table"}]},{"id":"mto-curex-energia","label":"ENERGÍA CUREX","layout":"grid2","widgets":[{"key":"curex_kva","formato":"big-number"},{"key":"curex_tension_ll","formato":"big-number"},{"key":"curex_tension_ln","formato":"big-number"},{"key":"curex_frecuencia","formato":"big-number"}]},{"id":"mto-telemetria","label":"TELEMETRÍA PLANTA","layout":"grid2","widgets":[{"key":"curex_temp_galpon","formato":"big-number"},{"key":"temp_agua_helada","formato":"big-number"},{"key":"temp_refrigerante","formato":"big-number"},{"key":"velocidad_rpm","formato":"big-number"}]}]}'
WHERE id = 3
  AND (
    slides_template IS NULL
    OR COALESCE(JSON_LENGTH(JSON_EXTRACT(slides_template, '$.screens')), 0) = 0
  );
