-- ===== CORRECCIÓN RÁPIDA PARA TABLA analisis_desercion =====
-- Ejecutar este script si falta la columna nivel_riesgo

-- Agregar columna nivel_riesgo si no existe
ALTER TABLE `analisis_desercion` 
  ADD COLUMN IF NOT EXISTS `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER `score_riesgo`;

-- Si MySQL no soporta IF NOT EXISTS, usar este método alternativo:
-- Primero verificar si existe, y si no, agregarla manualmente

-- Alternativa para MySQL que no soporta IF NOT EXISTS:
SET @dbname = DATABASE();
SET @tablename = 'analisis_desercion';
SET @columnname = 'nivel_riesgo';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  'SELECT 1',
  CONCAT('ALTER TABLE ', @tablename, ' ADD COLUMN ', @columnname, ' enum(''bajo'',''medio'',''alto'',''critico'') NOT NULL DEFAULT ''bajo'' AFTER score_riesgo')
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Agregar índice si no existe
CREATE INDEX IF NOT EXISTS `idx_nivel_riesgo` ON `analisis_desercion` (`nivel_riesgo`);

-- Verificar que la clave única existe para ON DUPLICATE KEY UPDATE
ALTER TABLE `analisis_desercion` 
  ADD UNIQUE KEY IF NOT EXISTS `idx_estudiante_unico` (`estudiante_id`);

-- Si no soporta IF NOT EXISTS en UNIQUE KEY, usar:
-- ALTER TABLE `analisis_desercion` ADD UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`);

SELECT 'Corrección completada. Verifica que la columna nivel_riesgo existe.' as resultado;

