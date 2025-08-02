-- Mejoras para la base de datos - Gestión de Compromisos Económicos
-- Fecha: 2025-08-02

-- 1. Agregar campo de gestión académica a la tabla inscripciones
ALTER TABLE `inscripciones` 
ADD COLUMN `gestion_academica` YEAR NOT NULL DEFAULT YEAR(CURDATE()) AFTER `turno`,
ADD COLUMN `estado_inscripcion` ENUM('activa', 'concluida', 'cancelada') DEFAULT 'activa' AFTER `estado`;

-- 2. Agregar campo de estado al compromiso económico
ALTER TABLE `compromiso_economico` 
ADD COLUMN `estado_compromiso` ENUM('activo', 'concluido', 'cancelado') DEFAULT 'activo' AFTER `observacion`,
ADD COLUMN `fecha_conclusion` DATE NULL AFTER `estado_compromiso`,
ADD COLUMN `observacion_conclusion` VARCHAR(255) NULL AFTER `fecha_conclusion`;

-- 3. Crear tabla para gestiones académicas (opcional, para mejor control)
CREATE TABLE IF NOT EXISTS `gestiones_academicas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `anio` YEAR NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `estado` enum('planificada','activa','concluida') DEFAULT 'planificada',
  `observaciones` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `anio_unico` (`anio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 4. Insertar gestión académica actual
INSERT INTO `gestiones_academicas` (`anio`, `nombre`, `fecha_inicio`, `fecha_fin`, `estado`) 
VALUES (2025, 'Gestión Académica 2025', '2025-02-01', '2025-11-30', 'activa')
ON DUPLICATE KEY UPDATE `estado` = 'activa';

-- 5. Actualizar inscripciones existentes con gestión académica
UPDATE `inscripciones` 
SET `gestion_academica` = YEAR(`fecha_inscripcion`) 
WHERE `gestion_academica` IS NULL OR `gestion_academica` = 0;

-- 6. Agregar índices para mejorar rendimiento
ALTER TABLE `inscripciones` 
ADD INDEX `idx_estudiante_gestion` (`estudiante_id`, `gestion_academica`),
ADD INDEX `idx_gestion_estado` (`gestion_academica`, `estado_inscripcion`);

ALTER TABLE `compromiso_economico` 
ADD INDEX `idx_estudiante_estado` (`id_estudiante`, `estado_compromiso`),
ADD INDEX `idx_inscripcion_estado` (`inscripcion_id`, `estado_compromiso`);

-- 7. Agregar restricción para evitar múltiples compromisos activos por inscripción
-- (Comentado por si se necesita flexibilidad)
-- ALTER TABLE `compromiso_economico` 
-- ADD CONSTRAINT `unico_compromiso_activo_inscripcion` 
-- UNIQUE (`inscripcion_id`, `estado_compromiso`);

-- 8. Crear vista para compromisos con información completa
CREATE OR REPLACE VIEW `vista_compromisos_completa` AS
SELECT 
    ce.id as compromiso_id,
    ce.id_estudiante,
    ce.inscripcion_id,
    ce.total_cuotas,
    ce.total_material,
    ce.total_general,
    ce.estado_compromiso,
    ce.fecha_creacion as fecha_compromiso,
    ce.fecha_conclusion,
    i.gestion_academica,
    i.estado_inscripcion,
    e.nombre,
    e.apellido_paterno,
    e.apellido_materno,
    e.ci_estudiante,
    n.nombre as nivel_nombre,
    c.nombre as curso_nombre,
    -- Calcular total pagado
    COALESCE(SUM(pr.monto), 0) as total_pagado,
    -- Calcular saldo pendiente
    (ce.total_general - COALESCE(SUM(pr.monto), 0)) as saldo_pendiente,
    -- Determinar si está completamente pagado
    CASE 
        WHEN (ce.total_general - COALESCE(SUM(pr.monto), 0)) <= 0 THEN 'SI'
        ELSE 'NO'
    END as completamente_pagado
FROM compromiso_economico ce
INNER JOIN inscripciones i ON ce.inscripcion_id = i.id
INNER JOIN estudiantes e ON ce.id_estudiante = e.id
INNER JOIN nivel n ON i.nivel_id = n.id
INNER JOIN curso c ON i.curso_id = c.id
LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
GROUP BY ce.id, ce.id_estudiante, ce.inscripcion_id, ce.total_cuotas, 
         ce.total_material, ce.total_general, ce.estado_compromiso, 
         ce.fecha_creacion, ce.fecha_conclusion, i.gestion_academica, 
         i.estado_inscripcion, e.nombre, e.apellido_paterno, 
         e.apellido_materno, e.ci_estudiante, n.nombre, c.nombre;

-- 9. Procedimiento almacenado para marcar compromiso como concluido
DELIMITER //
CREATE OR REPLACE PROCEDURE `ConcluirCompromiso`(
    IN p_compromiso_id INT,
    IN p_observacion VARCHAR(255)
)
BEGIN
    DECLARE v_saldo_pendiente DECIMAL(10,2);
    DECLARE v_total_general DECIMAL(10,2);
    DECLARE v_total_pagado DECIMAL(10,2);
    
    -- Obtener información del compromiso
    SELECT 
        ce.total_general,
        COALESCE(SUM(pr.monto), 0)
    INTO v_total_general, v_total_pagado
    FROM compromiso_economico ce
    LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
    WHERE ce.id = p_compromiso_id
    GROUP BY ce.id, ce.total_general;
    
    SET v_saldo_pendiente = v_total_general - v_total_pagado;
    
    -- Solo permitir conclusión si está completamente pagado
    IF v_saldo_pendiente <= 0 THEN
        UPDATE compromiso_economico 
        SET 
            estado_compromiso = 'concluido',
            fecha_conclusion = CURDATE(),
            observacion_conclusion = p_observacion
        WHERE id = p_compromiso_id;
        
        SELECT 'SUCCESS' as resultado, 'Compromiso marcado como concluido exitosamente' as mensaje;
    ELSE
        SELECT 'ERROR' as resultado, 
               CONCAT('No se puede concluir. Saldo pendiente: Bs ', v_saldo_pendiente) as mensaje;
    END IF;
END //
DELIMITER ;

-- 10. Función para obtener compromisos por estudiante y gestión
DELIMITER //
CREATE OR REPLACE FUNCTION `ObtenerCompromisosEstudiante`(
    p_estudiante_id INT,
    p_gestion_academica YEAR
) RETURNS JSON
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE resultado JSON;
    
    SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
            'compromiso_id', compromiso_id,
            'gestion_academica', gestion_academica,
            'nivel_nombre', nivel_nombre,
            'curso_nombre', curso_nombre,
            'total_general', total_general,
            'total_pagado', total_pagado,
            'saldo_pendiente', saldo_pendiente,
            'estado_compromiso', estado_compromiso,
            'completamente_pagado', completamente_pagado
        )
    ) INTO resultado
    FROM vista_compromisos_completa
    WHERE id_estudiante = p_estudiante_id 
    AND (p_gestion_academica IS NULL OR gestion_academica = p_gestion_academica);
    
    RETURN COALESCE(resultado, JSON_ARRAY());
END //
DELIMITER ;