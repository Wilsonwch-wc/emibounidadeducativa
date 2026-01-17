-- ===== CORRECCIÓN RÁPIDA - Ejecutar directamente =====

-- Agregar datos_adicionales a alertas_sistema
ALTER TABLE `alertas_sistema` 
  ADD COLUMN `datos_adicionales` json DEFAULT NULL;

-- Agregar nivel_riesgo a analisis_desercion
ALTER TABLE `analisis_desercion` 
  ADD COLUMN `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER `score_riesgo`;

-- Agregar índice único para ON DUPLICATE KEY UPDATE
ALTER TABLE `analisis_desercion` 
  ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`);

SELECT '✅ Corrección rápida aplicada' as resultado;

