-- migrations/021_telemetria_valor_texto.sql
-- Permite guardar lecturas de texto (estados, niveles, mensajes) además de números.
-- Antes valor era DECIMAL y la ingesta descartaba cualquier payload no numérico.

ALTER TABLE telemetria_maquina
  MODIFY COLUMN valor VARCHAR(255) DEFAULT NULL;

ALTER TABLE mqtt_topics_descubiertos
  MODIFY COLUMN ultimo_valor VARCHAR(255) DEFAULT NULL;
