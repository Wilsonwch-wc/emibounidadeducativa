-- Agregar campo de estado al compromiso económico
-- Fecha: 2025-08-02

-- 1. Agregar el campo estado_compromiso a la tabla compromiso_economico
ALTER TABLE `compromiso_economico` 
ADD COLUMN `estado_compromiso` ENUM('activo', 'concluido', 'cancelado', 'retirado') DEFAULT 'activo' AFTER `observacion`;

-- 2. Agregar campos adicionales para el seguimiento del estado
ALTER TABLE `compromiso_economico` 
ADD COLUMN `fecha_cambio_estado` DATE NULL AFTER `estado_compromiso`,
ADD COLUMN `observacion_estado` VARCHAR(255) NULL AFTER `fecha_cambio_estado`,
ADD COLUMN `usuario_cambio_estado` VARCHAR(100) NULL AFTER `observacion_estado`;

-- 3. Crear índice para mejorar consultas por estado
ALTER TABLE `compromiso_economico` 
ADD INDEX `idx_estado_compromiso` (`estado_compromiso`),
ADD INDEX `idx_estudiante_estado` (`id_estudiante`, `estado_compromiso`);

-- 4. Actualizar compromisos existentes que están completamente pagados
UPDATE `compromiso_economico` ce
SET 
    estado_compromiso = 'concluido',
    fecha_cambio_estado = CURDATE(),
    observacion_estado = 'Marcado como concluido automáticamente - pagos completos'
WHERE ce.id IN (
    SELECT compromiso_id FROM (
        SELECT ce2.id as compromiso_id,
               ce2.total_general,
               COALESCE(SUM(pr.monto), 0) as total_pagado
        FROM compromiso_economico ce2
        LEFT JOIN pagos_realizados pr ON ce2.id = pr.id_compromiso
        GROUP BY ce2.id, ce2.total_general
        HAVING (ce2.total_general - COALESCE(SUM(pr.monto), 0)) <= 0.01
    ) AS compromisos_pagados
);

-- 5. Mostrar el resultado de la actualización
SELECT 
    estado_compromiso,
    COUNT(*) as cantidad,
    CONCAT(ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM compromiso_economico)), 2), '%') as porcentaje
FROM compromiso_economico 
GROUP BY estado_compromiso
ORDER BY cantidad DESC;