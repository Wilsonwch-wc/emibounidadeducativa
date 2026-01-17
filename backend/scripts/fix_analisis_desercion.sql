-- ===== FIX RÁPIDO: Agregar columna nivel_riesgo si falta =====

-- Método 1: Intentar agregar directamente (fallará si ya existe, pero no importa)
ALTER TABLE `analisis_desercion` 
  ADD COLUMN `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER `score_riesgo`;

-- Si el comando anterior falla porque la columna ya existe, ejecuta solo estos:
-- ALTER TABLE `analisis_desercion` MODIFY COLUMN `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo';

-- Asegurar que el índice único existe para ON DUPLICATE KEY UPDATE
ALTER TABLE `analisis_desercion` 
  ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`);

-- Si el índice único ya existe, el comando anterior fallará, pero no importa

SELECT 'Fix aplicado. Verifica que nivel_riesgo existe en la tabla.' as resultado;

