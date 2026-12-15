-- ============================================================
-- migrations/017_mantenimiento_tv.sql
-- TV dedicada de MANTENIMIENTO: muestra SOLO variables MQTT
-- (telemetría del bundle de mantenimiento) + el slide de OTs
-- que el display anexa automáticamente para la empresa 3.
--
-- El TV tiene slides_config propio (4 pantallas de telemetría),
-- por lo que reemplaza la plantilla de empresa (KPIs/rankings) y
-- deja únicamente variables + OTs. maquina_id = NULL para ver
-- TODAS las variables del bundle (sin filtrar por máquina).
--
-- NO DESTRUCTIVA: solo inserta si el uid todavía no existe.
-- ============================================================

INSERT INTO tvs
  (uid, empresa_id, departamento_id, maquina_id, slides_config, slide_duration_ms, informacion, ip_address, estado_conexion)
SELECT
  'TV-MANTENIMIENTO',
  3,
  COALESCE((SELECT id FROM departamentos WHERE nombre = 'PLANTA MANTENIMIENTO' LIMIT 1), 2),
  NULL,
  '{"screens":[{"id":"mto-tv-morrocel","label":"ELÉCTRICAS MORROCEL","layout":"grid3","widgets":[{"key":"morrocel_tension_l12","formato":"gauge"},{"key":"morrocel_tension_l23","formato":"gauge"},{"key":"morrocel_tension_l31","formato":"gauge"},{"key":"morrocel_kva","formato":"gauge"},{"key":"morrocel_factor_potencia","formato":"gauge"}]},{"id":"mto-tv-curex","label":"ELÉCTRICAS CUREX","layout":"grid3","widgets":[{"key":"curex_kva","formato":"gauge"},{"key":"curex_corriente","formato":"gauge"},{"key":"curex_factor_potencia","formato":"gauge"},{"key":"curex_tension_ll","formato":"gauge"},{"key":"curex_tension_ln","formato":"gauge"},{"key":"curex_frecuencia","formato":"gauge"}]},{"id":"mto-tv-planta","label":"PLANTA Y GENERADOR","layout":"grid3","widgets":[{"key":"evar_volt","formato":"gauge"},{"key":"evar_kva","formato":"gauge"},{"key":"velocidad_rpm","formato":"big-number"},{"key":"temp_refrigerante","formato":"gauge"},{"key":"dse8620_rpm","formato":"big-number"},{"key":"dse8620_temp","formato":"gauge"}]},{"id":"mto-tv-temperaturas","label":"TEMPERATURAS Y NIVEL","layout":"grid3","widgets":[{"key":"curex_temp_galpon","formato":"gauge"},{"key":"temp_agua_helada","formato":"gauge"},{"key":"cxnfgwk","formato":"big-number"},{"key":"cxnfcal1","formato":"big-number"},{"key":"cxnfcal2","formato":"big-number"},{"key":"tap_nivel","formato":"big-number"}]}]}',
  16000,
  'TV DE MANTENIMIENTO - SOLO VARIABLES MQTT Y OTs',
  NULL,
  'offline'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM tvs WHERE uid = 'TV-MANTENIMIENTO');
