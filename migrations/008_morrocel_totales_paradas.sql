-- Migration 008: Tabla totales_paradas para MORROCEL
-- Pre-agregación de horas por motivo de parada por máquina/mes.
-- Se puebla automáticamente al importar Excel y permite carga manual.

CREATE TABLE IF NOT EXISTS totales_paradas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  maquina_id INT NOT NULL,
  mes VARCHAR(7) NOT NULL,          -- 'YYYY-MM'
  motivo VARCHAR(100) NOT NULL,     -- nombre canónico del motivo
  total_horas DECIMAL(10,2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_totales (maquina_id, mes, motivo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Poblar desde datos existentes (si los hay)
INSERT IGNORE INTO totales_paradas (maquina_id, mes, motivo, total_horas)
SELECT t.maquina_id,
       DATE_FORMAT(t.fecha, '%Y-%m') AS mes,
       p.motivo,
       COALESCE(SUM(p.horas), 0) AS total_horas
FROM trabajos t
JOIN paradas p ON p.trabajo_id = t.id
GROUP BY t.maquina_id, mes, p.motivo
HAVING total_horas > 0;
