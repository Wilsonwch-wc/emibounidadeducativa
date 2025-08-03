-- =====================================================
-- NUEVA ESTRUCTURA DE PAGOS MENSUALES
-- =====================================================

-- Tabla para pagos mensuales detallados
CREATE TABLE pagos_mensuales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    compromiso_id INT NOT NULL,
    mes ENUM('febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre') NOT NULL,
    anio INT NOT NULL,
    monto_cuota_esperado DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tiene_beca BOOLEAN DEFAULT FALSE,
    descuento_beca DECIMAL(5,2) DEFAULT 0.00, -- Porcentaje de descuento (ej: 50.00 para 50%)
    monto_con_descuento DECIMAL(10,2) NOT NULL DEFAULT 0.00, -- Monto después del descuento
    monto_pagado DECIMAL(10,2) DEFAULT 0.00,
    estado ENUM('pendiente', 'pagado', 'parcial', 'beca_completa') DEFAULT 'pendiente',
    fecha_pago DATETIME NULL,
    observaciones TEXT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (compromiso_id) REFERENCES compromiso_economico(id) ON DELETE CASCADE,
    UNIQUE KEY unique_compromiso_mes_anio (compromiso_id, mes, anio),
    INDEX idx_compromiso_anio (compromiso_id, anio),
    INDEX idx_estado (estado),
    INDEX idx_mes_anio (mes, anio)
);

-- Tabla para material didáctico
CREATE TABLE material_didactico (
    id INT AUTO_INCREMENT PRIMARY KEY,
    compromiso_id INT NOT NULL,
    monto_material DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    monto_pagado DECIMAL(10,2) DEFAULT 0.00,
    estado ENUM('pendiente', 'pagado', 'parcial') DEFAULT 'pendiente',
    fecha_pago DATETIME NULL,
    observaciones TEXT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (compromiso_id) REFERENCES compromiso_economico(id) ON DELETE CASCADE,
    UNIQUE KEY unique_compromiso_material (compromiso_id)
);

-- =====================================================
-- MIGRACIÓN DE DATOS EXISTENTES
-- =====================================================

-- Insertar registros mensuales para cada compromiso económico
INSERT INTO pagos_mensuales (
    compromiso_id, 
    mes, 
    anio, 
    monto_cuota_esperado, 
    tiene_beca, 
    descuento_beca, 
    monto_con_descuento,
    estado
)
SELECT 
    ce.id as compromiso_id,
    meses.mes,
    2025 as anio,
    ROUND(ce.total_cuotas / 10, 2) as monto_cuota_esperado,
    CASE 
        WHEN ce.meses_beca IS NOT NULL 
        AND FIND_IN_SET(meses.mes, REPLACE(ce.meses_beca, ' ', '')) > 0 
        THEN TRUE 
        ELSE FALSE 
    END as tiene_beca,
    CASE 
        WHEN ce.meses_beca IS NOT NULL 
        AND FIND_IN_SET(meses.mes, REPLACE(ce.meses_beca, ' ', '')) > 0 
        THEN COALESCE(b.descuento, 0)
        ELSE 0 
    END as descuento_beca,
    CASE 
        WHEN ce.meses_beca IS NOT NULL 
        AND FIND_IN_SET(meses.mes, REPLACE(ce.meses_beca, ' ', '')) > 0 
        THEN ROUND((ce.total_cuotas / 10) * (1 - COALESCE(b.descuento, 0) / 100), 2)
        ELSE ROUND(ce.total_cuotas / 10, 2)
    END as monto_con_descuento,
    CASE 
        WHEN ce.meses_beca IS NOT NULL 
        AND FIND_IN_SET(meses.mes, REPLACE(ce.meses_beca, ' ', '')) > 0 
        AND COALESCE(b.descuento, 0) = 100
        THEN 'beca_completa'
        ELSE 'pendiente'
    END as estado
FROM compromiso_economico ce
LEFT JOIN becas b ON ce.id_beca = b.id
CROSS JOIN (
    SELECT 'febrero' as mes UNION ALL
    SELECT 'marzo' UNION ALL
    SELECT 'abril' UNION ALL
    SELECT 'mayo' UNION ALL
    SELECT 'junio' UNION ALL
    SELECT 'julio' UNION ALL
    SELECT 'agosto' UNION ALL
    SELECT 'septiembre' UNION ALL
    SELECT 'octubre' UNION ALL
    SELECT 'noviembre'
) as meses
WHERE ce.estado_compromiso IN ('activo', 'concluido');

-- Insertar registros de material didáctico
INSERT INTO material_didactico (compromiso_id, monto_material)
SELECT 
    id as compromiso_id,
    total_material as monto_material
FROM compromiso_economico 
WHERE estado_compromiso IN ('activo', 'concluido');

-- =====================================================
-- MIGRAR PAGOS EXISTENTES
-- =====================================================

-- Actualizar pagos mensuales con los pagos realizados
UPDATE pagos_mensuales pm
JOIN pagos_realizados pr ON pm.compromiso_id = pr.id_compromiso 
    AND pm.mes = pr.mes 
    AND pm.anio = pr.anio
    AND pr.tipo_pago = 'cuota'
SET 
    pm.monto_pagado = pr.monto,
    pm.fecha_pago = pr.fecha_pago,
    pm.estado = CASE 
        WHEN pr.monto >= pm.monto_con_descuento THEN 'pagado'
        WHEN pr.monto > 0 AND pr.monto < pm.monto_con_descuento THEN 'parcial'
        ELSE pm.estado
    END;

-- Actualizar material didáctico con pagos realizados
UPDATE material_didactico md
JOIN (
    SELECT 
        id_compromiso,
        SUM(monto) as total_pagado_material
    FROM pagos_realizados 
    WHERE tipo_pago = 'material'
    GROUP BY id_compromiso
) pr ON md.compromiso_id = pr.id_compromiso
SET 
    md.monto_pagado = pr.total_pagado_material,
    md.estado = CASE 
        WHEN pr.total_pagado_material >= md.monto_material THEN 'pagado'
        WHEN pr.total_pagado_material > 0 AND pr.total_pagado_material < md.monto_material THEN 'parcial'
        ELSE 'pendiente'
    END;

-- =====================================================
-- VERIFICACIÓN DE DATOS
-- =====================================================

-- Consulta para verificar la migración
SELECT 
    'Pagos mensuales creados' as descripcion,
    COUNT(*) as cantidad
FROM pagos_mensuales
UNION ALL
SELECT 
    'Material didáctico creado' as descripcion,
    COUNT(*) as cantidad
FROM material_didactico
UNION ALL
SELECT 
    'Pagos con beca completa' as descripcion,
    COUNT(*) as cantidad
FROM pagos_mensuales 
WHERE estado = 'beca_completa'
UNION ALL
SELECT 
    'Pagos realizados' as descripcion,
    COUNT(*) as cantidad
FROM pagos_mensuales 
WHERE estado = 'pagado';