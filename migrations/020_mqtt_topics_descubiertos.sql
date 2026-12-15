-- migrations/020_mqtt_topics_descubiertos.sql
-- Bandeja de topics MQTT no mapeados + variables dinamicas activables.

CREATE TABLE IF NOT EXISTS mqtt_topics_descubiertos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  topic VARCHAR(191) NOT NULL,
  empresa_id INT NOT NULL DEFAULT 3,
  payload_muestra TEXT DEFAULT NULL,
  ultimo_valor DECIMAL(12,3) DEFAULT NULL,
  ultima_vez DATETIME DEFAULT NULL,
  hits INT NOT NULL DEFAULT 1,
  estado ENUM('nuevo','ignorado','activo') NOT NULL DEFAULT 'nuevo',
  variable_key VARCHAR(64) DEFAULT NULL,
  label VARCHAR(120) DEFAULT NULL,
  unidad VARCHAR(24) DEFAULT NULL,
  maquina_nombre VARCHAR(120) DEFAULT NULL,
  formato VARCHAR(40) DEFAULT 'big-number',
  icono VARCHAR(40) DEFAULT 'activity',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_mqtt_topic_empresa (topic, empresa_id),
  INDEX idx_mqtt_desc_estado (empresa_id, estado, ultima_vez)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
