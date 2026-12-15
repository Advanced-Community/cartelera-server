-- ============================================================
-- Migración 006: Base de datos dedicada para MORROCEL
-- Crea la base `morrocel` con estructura espejo de admin_cartelera
-- (informacion_diaria, produccion_informativa, maquinas)
-- ============================================================

CREATE DATABASE IF NOT EXISTS `morrocel`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;

USE `morrocel`;

-- ----------------------------------------------------------
-- maquinas (catálogo base para los módulos de MORROCEL)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `maquinas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `empresa_id` int(11) NOT NULL DEFAULT 1,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_maquina_empresa` (`empresa_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- informacion_diaria
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `informacion_diaria` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `empresa_id` int(11) NOT NULL DEFAULT 1,
  `titulo` varchar(100) NOT NULL,
  `contenido` text NOT NULL,
  `prioridad` enum('baja','media','alta') DEFAULT 'baja',
  `fecha_publicacion` date NOT NULL DEFAULT curdate(),
  `fecha_expiracion` date DEFAULT NULL,
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `fk_info_empresa` (`empresa_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- produccion_informativa
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produccion_informativa` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `empresa_id` int(11) NOT NULL DEFAULT 1,
  `maquina_id` int(11) NOT NULL,
  `orden` int(11) NOT NULL DEFAULT 0,
  `tarea` varchar(255) NOT NULL,
  `meta_valor` varchar(50) DEFAULT NULL,
  `descripcion_secundaria` text DEFAULT NULL,
  `prioridad` enum('baja','media','alta') DEFAULT 'media',
  `estado` enum('pendiente','en_progreso','completado') DEFAULT 'pendiente',
  `fecha_asignada` date NOT NULL DEFAULT curdate(),
  `fecha_completado` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_prod_info_empresa` (`empresa_id`),
  KEY `fk_prod_info_maquina` (`maquina_id`),
  CONSTRAINT `fk_prod_info_maquina_mor` FOREIGN KEY (`maquina_id`) REFERENCES `maquinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------
-- Datos iniciales de ejemplo
-- ----------------------------------------------------------
INSERT INTO `maquinas` (`empresa_id`, `nombre`) VALUES
(1, 'LAMINEX'),
(1, 'VARICOTER'),
(1, 'COMEXI'),
(1, 'KAMPF'),
(1, 'TITAN');
