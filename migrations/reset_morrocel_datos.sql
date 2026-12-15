-- ============================================================
-- RESET de datos de producción cargados desde Excel en MORROCEL
-- Base dedicada: `morrocel`
--
-- Borra SOLO los datos generados por la importación de Excel:
--   trabajos, paradas, resumen_mensual, totales_paradas
-- NO toca el catálogo base `maquinas`
-- (si maquinas tuviera hijos se borrarían en cascada, por eso
--  primero se limpian las tablas que no tienen FK a maquinas)
-- ============================================================

USE `morrocel`;

-- Tabla sin FK declarada (se puebla al importar).
TRUNCATE TABLE `totales_paradas`;

-- resumen_mensual tiene FK a maquinas (ON DELETE CASCADE).
-- Se borra con DELETE de todos sus registros.
DELETE FROM `resumen_mensual`;

-- paradas tiene FK a trabajos (ON DELETE CASCADE).
DELETE FROM `paradas`;

-- trabajos tiene FK a maquinas. Borrar sus registros NO elimina
-- las máquinas (solo las que tuvieran hijos en cascada).
DELETE FROM `trabajos`;

-- Opcional: reiniciar el AUTO_INCREMENT para que las pruebas
-- manuales empiecen en id 1. Descomentar las líneas que apliquen.
-- ALTER TABLE `trabajos` AUTO_INCREMENT = 1;
-- ALTER TABLE `paradas` AUTO_INCREMENT = 1;
-- ALTER TABLE `resumen_mensual` AUTO_INCREMENT = 1;
-- ALTER TABLE `totales_paradas` AUTO_INCREMENT = 1;

-- ============================================================
-- Nota: las tablas maquinas/informacion_diaria/produccion_informativa
-- no se modifican. Para limpiarlas a mano:
--   DELETE FROM produccion_informativa;
--   DELETE FROM informacion_diaria;
-- ============================================================
