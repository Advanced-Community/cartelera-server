-- ============================================================
-- migrations/010_telemetria.sql
-- Telemetría de máquinas para el módulo MANTENIMIENTO (empresa_id = 3)
--   - telemetria_maquina  → último valor recibido por máquina y variable
--   - telemetria_umbrales → rangos operativos por máquina y variable
--   - maquinas            → alta idempotente de la línea 255 (VAMP255)
--
-- Origen de los datos: Node-RED (tab "Flow 1") lee el IGSA por Modbus TCP
--   - HR 1030 → IGSA/rpm        (velocidad, cada 5 s)
--   - HR 1025 → IGSA/cooltemp   (temp. refrigerante, cada 5 s)
-- y publica en MQTT; el flujo de ingesta los envía a
--   POST /api/public/mantenimiento/telemetria
--
-- Solo se guarda el último valor: las TVs muestran gauges, no tendencia.
-- ============================================================

-- ── Último valor por máquina + variable ───────────────────────
CREATE TABLE IF NOT EXISTS telemetria_maquina (
  id INT AUTO_INCREMENT PRIMARY KEY,
  maquina_id INT NOT NULL,
  variable VARCHAR(40) NOT NULL,
  valor DECIMAL(12,3) DEFAULT NULL,
  unidad VARCHAR(12) DEFAULT NULL,
  lectura_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fuera_de_rango TINYINT(1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_telemetria_maquina_variable (maquina_id, variable),
  INDEX idx_telemetria_maquina (maquina_id),
  CONSTRAINT fk_telemetria_maquina FOREIGN KEY (maquina_id)
    REFERENCES maquinas (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Rangos operativos: fuera de rango => la TV lo marca en rojo ──
CREATE TABLE IF NOT EXISTS telemetria_umbrales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  maquina_id INT NOT NULL,
  variable VARCHAR(40) NOT NULL,
  minimo DECIMAL(12,3) DEFAULT NULL,
  maximo DECIMAL(12,3) DEFAULT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_umbral_maquina_variable (maquina_id, variable),
  CONSTRAINT fk_umbral_maquina FOREIGN KEY (maquina_id)
    REFERENCES maquinas (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Línea 255 (VAMP255) en MANTENIMIENTO ─────────────────────
-- Idempotente: solo crea la fila si no existe para esa empresa.
-- El IGSA de esta línea es el origen de velocidad y temperatura.
INSERT INTO maquinas (empresa_id, nombre)
SELECT 3, 'VAMP255'
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM maquinas WHERE empresa_id = 3 AND nombre = 'VAMP255'
);

-- Umbrales iniciales deactivated (activa = 0): se activan desde
-- Mantenimiento → Ajustes cuando el área de planta defina los rangos.
INSERT INTO telemetria_umbrales (maquina_id, variable, minimo, maximo, activa)
SELECT m.id, v.variable, v.minimo, v.maximo, 0
FROM maquinas m
JOIN (
  SELECT 'velocidad_rpm' AS variable, 0 AS minimo, 120 AS maximo
  UNION ALL SELECT 'temp_refrigerante', NULL, 65
) v
LEFT JOIN telemetria_umbrales u
  ON u.maquina_id = m.id AND u.variable = v.variable
WHERE m.empresa_id = 3
  AND m.nombre = 'VAMP255'
  AND u.id IS NULL;