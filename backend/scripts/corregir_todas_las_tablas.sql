s-- ===== CORRECCIÓN COMPLETA DE TABLAS DE ANÁLISIS AUTÓNOMO =====
-- Ejecutar este script para corregir todas las columnas faltantes

-- 1. Corregir tabla alertas_sistema - Agregar datos_adicionales si falta
SET @col_exists = (
  SELECT COUNT(*) 
  FROM information_schema.COLUMNS 
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'alertas_sistema'
    AND COLUMN_NAME = 'datos_adicionales'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE `alertas_sistema` ADD COLUMN `datos_adicionales` json DEFAULT NULL AFTER `usuario_resolucion`',
  'SELECT "Columna datos_adicionales ya existe en alertas_sistema" as mensaje'
);0
1
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Corregir tabla analisis_desercion - Agregar nivel_riesgo si falta
SET @col_exists2 = (
  SELECT COUNT(*) 
  FROM information_schema.COLUMNS 
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'analisis_desercion'
    AND COLUMN_NAME = 'nivel_riesgo'
);

SET @sql2 = IF(@col_exists2 = 0,
  'ALTER TABLE `analisis_desercion` ADD COLUMN `nivel_riesgo` enum(''bajo'',''medio'',''alto'',''critico'') NOT NULL DEFAULT ''bajo'' AFTER `score_riesgo`',
  'SELECT "Columna nivel_riesgo ya existe en analisis_desercion" as mensaje'
);

PREPARE stmt2 FROM @sql2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

-- 3. Asegurar que existe el índice único en analisis_desercion
SET @key_exists = (
  SELECT COUNT(*) 
  FROM information_schema.STATISTICS 
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'analisis_desercion'
    AND INDEX_NAME = 'idx_estudiante_unico'
    AND NON_UNIQUE = 0
);

SET @sql3 = IF(@key_exists = 0,
  'ALTER TABLE `analisis_desercion` ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`)',
  'SELECT "Índice único ya existe en analisis_desercion" as mensaje'
);

PREPARE stmt3 FROM @sql3;
EXECUTE stmt3;
DEALLOCATE PREPARE stmt3;

-- 4. Agregar índices faltantes si no existen
CREATE INDEX IF NOT EXISTS `idx_nivel_riesgo` ON `analisis_desercion` (`nivel_riesgo`);

SELECT '✅ Corrección completada. Todas las columnas e índices necesarios han sido verificados/agregados.' as resultado;

