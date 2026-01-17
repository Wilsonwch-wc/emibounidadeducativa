-- ===== CORRECCIÓN RÁPIDA - Ejecutar en MySQL =====
-- Copia y pega este contenido en tu cliente MySQL (Workbench, phpMyAdmin, etc.)

USE unidad_educativa;

-- Agregar datos_adicionales a alertas_sistema (si no existe)
ALTER TABLE `alertas_sistema` 
  ADD COLUMN IF NOT EXISTS `datos_adicionales` json DEFAULT NULL;

-- Si tu MySQL no soporta IF NOT EXISTS, usa esto:
-- ALTER TABLE `alertas_sistema` ADD COLUMN `datos_adicionales` json DEFAULT NULL;

-- Agregar nivel_riesgo a analisis_desercion (si no existe)
ALTER TABLE `analisis_desercion` 
  ADD COLUMN IF NOT EXISTS `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER `score_riesgo`;

-- Si tu MySQL no soporta IF NOT EXISTS, usa esto:
-- ALTER TABLE `analisis_desercion` ADD COLUMN `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER `score_riesgo`;

-- Agregar índice único para ON DUPLICATE KEY UPDATE (si no existe)
ALTER TABLE `analisis_desercion` 
  ADD UNIQUE KEY IF NOT EXISTS `idx_estudiante_unico` (`estudiante_id`);

-- Si tu MySQL no soporta IF NOT EXISTS en UNIQUE KEY, primero verifica si existe:
-- Si el índice ya existe, este comando fallará pero no importa, simplemente ignóralo
-- ALTER TABLE `analisis_desercion` ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`);

SELECT '✅ Corrección rápida aplicada' as resultado;

