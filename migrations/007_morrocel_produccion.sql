-- ============================================================
-- Migración 007: Datos de producción MORROCEL desde Excel
-- Tablas: trabajos, paradas, metas_parada, resumen_mensual
-- Base dedicada `morrocel`
-- ============================================================

USE `morrocel`;

-- ----------------------------------------------------------
-- trabajos (una fila por trabajo del Excel: LAMINACION y CORTE)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `trabajos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `maquina_id` int(11) NOT NULL,
  `proceso` varchar(20) NOT NULL DEFAULT 'LAMINACION',
  `fecha` date NOT NULL,
  `pedido` varchar(30) DEFAULT NULL,
  `codigo_producto` varchar(50) DEFAULT NULL,
  `op` varchar(30) DEFAULT NULL,
  `compania` varchar(20) DEFAULT NULL,
  `cliente` varchar(150) DEFAULT NULL,
  `producto` varchar(200) DEFAULT NULL,
  `metros_producidos` decimal(14,2) DEFAULT NULL,
  `kg_producidos` decimal(14,2) DEFAULT NULL,
  `total_paradas_h` decimal(10,2) DEFAULT NULL,
  `tiempo_efectivo_h` decimal(10,2) DEFAULT NULL,
  `total_tiempo_h` decimal(10,2) DEFAULT NULL,
  `velocidad_teorica` decimal(10,2) DEFAULT NULL,
  `velocidad_real` decimal(10,2) DEFAULT NULL,
  `desperdicio_kg` decimal(12,2) DEFAULT NULL,
  `desperdicio_ml` decimal(14,2) DEFAULT NULL,
  `efectividad_pct` decimal(6,2) DEFAULT NULL,
  `estructura` varchar(120) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trabajo_maquina_fecha_pedido_op` (`maquina_id`, `fecha`, `pedido`, `op`),
  KEY `idx_trabajo_fecha` (`fecha`),
  KEY `idx_trabajo_maquina_fecha` (`maquina_id`, `fecha`),
  CONSTRAINT `fk_morrocel_trabajo_maquina` FOREIGN KEY (`maquina_id`) REFERENCES `maquinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- paradas (horas de parada por trabajo y motivo)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `paradas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `trabajo_id` int(11) NOT NULL,
  `motivo` varchar(60) NOT NULL,
  `horas` decimal(10,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_parada_trabajo` (`trabajo_id`),
  KEY `idx_parada_motivo` (`motivo`),
  CONSTRAINT `fk_morrocel_parada_trabajo` FOREIGN KEY (`trabajo_id`) REFERENCES `trabajos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- metas_parada (meta en horas por proceso y motivo de parada)
-- Proceso: LAMINACION (LAMINEX/VARICOTER) | CORTE (COMEXI/KAMPF/TITAN)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `metas_parada` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `proceso` varchar(20) NOT NULL DEFAULT 'LAMINACION',
  `motivo` varchar(60) NOT NULL,
  `meta_horas` decimal(8,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_meta_proceso_motivo` (`proceso`, `motivo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- resumen_mensual (totales por máquina y mes, recalculado al importar)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `resumen_mensual` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `maquina_id` int(11) NOT NULL,
  `mes` char(7) NOT NULL,
  `trabajos_count` int(11) NOT NULL DEFAULT 0,
  `total_metros` decimal(14,2) NOT NULL DEFAULT 0,
  `total_kg` decimal(14,2) NOT NULL DEFAULT 0,
  `total_paradas_h` decimal(12,2) NOT NULL DEFAULT 0,
  `tiempo_efectivo_h` decimal(12,2) NOT NULL DEFAULT 0,
  `total_tiempo_h` decimal(12,2) NOT NULL DEFAULT 0,
  `vel_teorica_avg` decimal(10,2) NOT NULL DEFAULT 0,
  `vel_real_avg` decimal(10,2) NOT NULL DEFAULT 0,
  `desperdicio_kg` decimal(14,2) NOT NULL DEFAULT 0,
  `desperdicio_ml` decimal(14,2) NOT NULL DEFAULT 0,
  `efectividad_avg` decimal(6,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_resumen_maquina_mes` (`maquina_id`, `mes`),
  CONSTRAINT `fk_morrocel_resumen_maquina` FOREIGN KEY (`maquina_id`) REFERENCES `maquinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
