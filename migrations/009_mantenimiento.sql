-- ============================================================
-- migrations/009_mantenimiento.sql
-- Módulo MANTENIMIENTO (empresa_id = 3)
--   - solicitudes_mantenimiento      → OTs/solicitudes normalizadas
--   - equipos_excluidos              → black list de equipos (SYSMAN)
--   - usuarios_excluidos             → black list de usuarios (SYSMAN)
--   - tvs.slides_config              → composición de pantallas por TV
--   - tvs.slide_duration_ms          → duración de cada pantalla
--   - empresas.slides_template       → plantilla de contenido por empresa
-- ============================================================

CREATE TABLE IF NOT EXISTS solicitudes_mantenimiento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id INT NOT NULL DEFAULT 3,
  codigo_ot VARCHAR(50) DEFAULT NULL,
  equipo VARCHAR(150) NOT NULL,
  descripcion TEXT,
  tipo ENUM('correctivo','preventivo','predictivo') NOT NULL DEFAULT 'correctivo',
  prioridad ENUM('baja','media','alta','critica') NOT NULL DEFAULT 'media',
  estado ENUM('abierta','en_progreso','en_espera','cerrada') NOT NULL DEFAULT 'abierta',
  reportada_por VARCHAR(100) DEFAULT NULL,
  fecha_reporte DATETIME DEFAULT CURRENT_TIMESTAMP,
  fecha_inicio DATETIME DEFAULT NULL,
  fecha_fin DATETIME DEFAULT NULL,
  horas_detencion DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_mto_empresa (empresa_id),
  INDEX idx_mto_estado (estado),
  INDEX idx_mto_equipo (equipo),
  INDEX idx_mto_fecha (fecha_reporte)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS equipos_excluidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL UNIQUE,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuarios_excluidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO equipos_excluidos (nombre) VALUES
  ('EXTRUSORAS_VFL'),
  ('CORTADORAS_VFL'),
  ('EDIFICACIONES_VFL'),
  ('SERV_CARGA VFL'),
  ('EQUIPO_DESINC'),
  ('SERV_GENERADOR_VFL'),
  ('SURTIDOR COMBUSTIBLE'),
  ('TANQUES'),
  ('EMBALAJE VFL'),
  ('SERV_REFRIG_VFL')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO usuarios_excluidos (nombre) VALUES
  ('JGIL'), ('JDAWAHER'), ('JMANCILLA'), ('JFRANCO')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

-- Configuración de contenido por TV (qué pantallas muestra y cómo)
ALTER TABLE tvs
  ADD COLUMN slides_config JSON NULL AFTER maquina_id,
  ADD COLUMN slide_duration_ms INT NOT NULL DEFAULT 16000 AFTER slides_config;

-- Plantilla de contenido por empresa (fallback si la TV no define slides_config)
ALTER TABLE empresas
  ADD COLUMN slides_template JSON NULL;