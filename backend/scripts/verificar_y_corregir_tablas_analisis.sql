-- ===== SCRIPT DE VERIFICACIÓN Y CORRECCIÓN DE TABLAS DE ANÁLISIS =====
-- Ejecutar este script si hay errores con las columnas

-- Verificar y corregir tabla analisis_desercion
ALTER TABLE `analisis_desercion` 
  MODIFY COLUMN `score_riesgo` decimal(5,2) NOT NULL COMMENT 'Score de 0 a 100',
  MODIFY COLUMN `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo',
  MODIFY COLUMN `factores_riesgo` json DEFAULT NULL,
  MODIFY COLUMN `recomendaciones` json DEFAULT NULL,
  MODIFY COLUMN `fecha_analisis` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `fecha_ultima_actualizacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Si la columna nivel_riesgo no existe, agregarla
SET @col_exists = (
  SELECT COUNT(*) 
  FROM information_schema.COLUMNS 
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'analisis_desercion'
    AND COLUMN_NAME = 'nivel_riesgo'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE `analisis_desercion` ADD COLUMN `nivel_riesgo` enum(''bajo'',''medio'',''alto'',''critico'') NOT NULL DEFAULT ''bajo'' AFTER `score_riesgo`',
  'SELECT "Columna nivel_riesgo ya existe" as mensaje'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Verificar índices
CREATE INDEX IF NOT EXISTS `idx_score_riesgo` ON `analisis_desercion` (`score_riesgo`);
CREATE INDEX IF NOT EXISTS `idx_nivel_riesgo` ON `analisis_desercion` (`nivel_riesgo`);
CREATE INDEX IF NOT EXISTS `idx_fecha_analisis` ON `analisis_desercion` (`fecha_analisis`);

-- Verificar que la clave única existe
SET @key_exists = (
  SELECT COUNT(*) 
  FROM information_schema.STATISTICS 
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'analisis_desercion'
    AND INDEX_NAME = 'idx_estudiante_unico'
);

SET @sql2 = IF(@key_exists = 0,
  'ALTER TABLE `analisis_desercion` ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`)',
  'SELECT "Índice único ya existe" as mensaje'
);

PREPARE stmt2 FROM @sql2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

SELECT 'Verificación y corrección completada' as resultado;

