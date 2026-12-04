-- ============================================================
-- migrations/011_telemetria_curex.sql
-- Telemetría de CUREX para el módulo MANTENIMIENTO (empresa_id = 3)
--   - maquinas      → alta idempotente de la máquina CUREX
--   - telemetria_umbrales → rangos operativos de las 6 variables Curex
--
-- Origen de los datos: Node-RED (ya existente en planta)
--   - MQTT secrxkva / secrxvl / secrxvf / secrxfrec
--     (SCADA SE_Curex, polling http://192.168.4.200/services/user/values.xml)
--   - MQTT TAH/temp        → Temp. Agua Helada
--   - ZZ Ingenieros Temp5  → Temp. Galpón (tab flow-curex-temp5)
-- y publica en POST /api/public/mantenimiento/telemetria
--
-- Umbrales: banda verde del dashboard Grafana "Monitor-One".
-- activa = 1 → las alertas funcionan desde la migración (ajustables
-- desde Mantenimiento → Ajustes → Umbrales).
-- ============================================================

-- ── Máquina CUREX en MANTENIMIENTO ──────────────────────────
-- Idempotente: solo crea la fila si no existe para esa empresa.
INSERT INTO maquinas (empresa_id, nombre)
SELECT 3, 'CUREX'
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM maquinas WHERE empresa_id = 3 AND nombre = 'CUREX'
);

-- ── Umbrales (banda verde del dashboard Monitor-One) ────────
INSERT INTO telemetria_umbrales (maquina_id, variable, minimo, maximo, activa)
SELECT m.id, v.variable, v.minimo, v.maximo, 1
FROM maquinas m
JOIN (
  SELECT 'curex_kva'          AS variable, NULL AS minimo, 350.0  AS maximo
  UNION ALL SELECT 'curex_tension_ll', 372.4, 387.6
  UNION ALL SELECT 'curex_tension_ln', 215.6, 224.4
  UNION ALL SELECT 'curex_frecuencia', 58.8, 61.2
  UNION ALL SELECT 'curex_temp_galpon', 20.0, 26.0
  UNION ALL SELECT 'temp_agua_helada', NULL, 80.0
) v
LEFT JOIN telemetria_umbrales u
  ON u.maquina_id = m.id AND u.variable = v.variable
WHERE m.empresa_id = 3
  AND m.nombre = 'CUREX'
  AND u.id IS NULL;
