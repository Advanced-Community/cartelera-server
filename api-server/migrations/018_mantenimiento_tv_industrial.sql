-- ============================================================
-- migrations/018_mantenimiento_tv_industrial.sql
-- Actualiza TV-MANTENIMIENTO al tema industrial: panel asimétrico,
-- lecturas hero, rieles, tanques y estados de alarma.
--
-- MISMAS variables y mismas reglas de telemetría que 017; solo
-- cambia layout/tema/códigos de pantalla. Idempotente.
-- ============================================================

SET @cfg = '{"screens":[{"id":"mto-tv-morrocel","label":"ELÉCTRICAS MORROCEL","layout":"industrial","theme":"industrial","code":"MTO-PNL-01","widgets":[{"key":"morrocel_kva","formato":"gauge"},{"key":"morrocel_tension_l12","formato":"gauge"},{"key":"morrocel_tension_l23","formato":"gauge"},{"key":"morrocel_tension_l31","formato":"gauge"},{"key":"morrocel_factor_potencia","formato":"gauge"}]},{"id":"mto-tv-curex","label":"ELÉCTRICAS CUREX","layout":"industrial","theme":"industrial","code":"MTO-PNL-02","widgets":[{"key":"curex_kva","formato":"gauge"},{"key":"curex_corriente","formato":"gauge"},{"key":"curex_factor_potencia","formato":"gauge"},{"key":"curex_frecuencia","formato":"gauge"},{"key":"curex_tension_ll","formato":"gauge"},{"key":"curex_tension_ln","formato":"gauge"}]},{"id":"mto-tv-planta","label":"PLANTA Y GENERADOR","layout":"industrial","theme":"industrial","code":"MTO-PNL-03","widgets":[{"key":"evar_kva","formato":"gauge"},{"key":"evar_volt","formato":"gauge"},{"key":"dse8620_rpm","formato":"big-number"},{"key":"dse8620_temp","formato":"gauge"},{"key":"velocidad_rpm","formato":"big-number"},{"key":"temp_refrigerante","formato":"gauge"}]},{"id":"mto-tv-temperaturas","label":"TEMPERATURAS Y NIVEL","layout":"industrial","theme":"industrial","code":"MTO-PNL-04","widgets":[{"key":"tap_nivel","formato":"big-number"},{"key":"temp_agua_helada","formato":"gauge"},{"key":"curex_temp_galpon","formato":"gauge"},{"key":"cxnfgwk","formato":"big-number"},{"key":"cxnfcal1","formato":"big-number"},{"key":"cxnfcal2","formato":"big-number"}]}]}';

INSERT INTO tvs
  (uid, empresa_id, departamento_id, maquina_id, slides_config, slide_duration_ms, informacion, ip_address, estado_conexion)
SELECT
  'TV-MANTENIMIENTO',
  3,
  COALESCE((SELECT id FROM departamentos WHERE nombre = 'PLANTA MANTENIMIENTO' LIMIT 1), 2),
  NULL,
  @cfg,
  16000,
  'TV DE MANTENIMIENTO - PANEL INDUSTRIAL MQTT Y OTs',
  NULL,
  'offline'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM tvs WHERE uid = 'TV-MANTENIMIENTO');

UPDATE tvs
SET slides_config = @cfg,
    informacion = 'TV DE MANTENIMIENTO - PANEL INDUSTRIAL MQTT Y OTs'
WHERE uid = 'TV-MANTENIMIENTO'
  AND (slides_config IS NULL OR slides_config NOT LIKE '%"industrial"%');
