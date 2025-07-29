-- =====================================================
-- SISTEMA DE LOTES PARA PRODUCTOS CON Y SIN VENCIMIENTO
-- =====================================================

-- 1. Agregar campo tipo_producto a la tabla productos existente
ALTER TABLE `productos` 
ADD COLUMN `tipo_producto` ENUM('perecedero', 'no_perecedero') DEFAULT 'perecedero' AFTER `categoria`,
ADD COLUMN `dias_alerta_vencimiento` INT DEFAULT 10 AFTER `fecha_vencimiento`;

-- 2. Crear tabla para lotes de productos (solo para productos perecederos)
CREATE TABLE `lotes_productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `producto_id` int(11) NOT NULL,
  `lote_numero` varchar(50) NOT NULL,
  `fecha_vencimiento` date NOT NULL,
  `stock_lote` int(11) NOT NULL DEFAULT 0,
  `stock_inicial_lote` int(11) NOT NULL,
  `precio_compra_lote` decimal(10,2) NOT NULL,
  `fecha_ingreso` datetime DEFAULT current_timestamp(),
  `estado` enum('activo','agotado','vencido','descartado') DEFAULT 'activo',
  `fecha_descarte` datetime NULL,
  `observaciones` text NULL,
  PRIMARY KEY (`id`),
  KEY `producto_id` (`producto_id`),
  KEY `estado` (`estado`),
  KEY `fecha_vencimiento` (`fecha_vencimiento`),
  FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 3. Crear tabla para movimientos de descarte
CREATE TABLE `movimientos_descarte` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `lote_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `cantidad_descartada` int(11) NOT NULL,
  `valor_perdido` decimal(10,2) NOT NULL,
  `motivo` enum('vencimiento','daño','robo','otro') NOT NULL,
  `observaciones` text,
  `fecha_descarte` datetime DEFAULT current_timestamp(),
  `usuario_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `lote_id` (`lote_id`),
  KEY `producto_id` (`producto_id`),
  KEY `fecha_descarte` (`fecha_descarte`),
  FOREIGN KEY (`lote_id`) REFERENCES `lotes_productos`(`id`),
  FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 4. Crear tabla para movimientos de stock (para productos no perecederos)
CREATE TABLE `movimientos_stock_simple` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `producto_id` int(11) NOT NULL,
  `tipo_movimiento` enum('entrada','salida','ajuste') NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_compra` decimal(10,2) NULL,
  `motivo` varchar(255) NULL,
  `fecha_movimiento` datetime DEFAULT current_timestamp(),
  `usuario_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `producto_id` (`producto_id`),
  KEY `tipo_movimiento` (`tipo_movimiento`),
  KEY `fecha_movimiento` (`fecha_movimiento`),
  FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 5. Actualizar productos existentes según su categoría
UPDATE `productos` SET `tipo_producto` = 'perecedero' WHERE `categoria` IN ('alimentos', 'bebidas', 'medicinas', 'lacteos');
UPDATE `productos` SET `tipo_producto` = 'no_perecedero' WHERE `categoria` IN ('ropa', 'uniformes', 'utiles', 'oficina', 'limpieza');

-- 6. Migrar productos existentes a lotes (solo perecederos)
INSERT INTO `lotes_productos` (producto_id, lote_numero, fecha_vencimiento, stock_lote, stock_inicial_lote, precio_compra_lote)
SELECT 
    id,
    CONCAT('LOTE-INICIAL-', id),
    COALESCE(fecha_vencimiento, DATE_ADD(CURDATE(), INTERVAL 30 DAY)),
    stock,
    COALESCE(stock_inicial, stock),
    precio_unitario
FROM `productos` 
WHERE `tipo_producto` = 'perecedero' AND stock > 0;

-- 7. Crear vista para productos con información de lotes
CREATE VIEW `vista_productos_completa` AS
SELECT 
    p.id,
    p.nombre,
    p.almacen_id,
    a.nombre as almacen_nombre,
    p.categoria,
    p.tipo_producto,
    p.precio_unitario,
    p.precio_salida,
    p.stock,
    p.stock_inicial,
    p.unidad,
    p.codigo,
    p.proveedor,
    p.vendible,
    -- Para productos perecederos: información del lote más próximo a vencer
    CASE 
        WHEN p.tipo_producto = 'perecedero' THEN
            (SELECT MIN(fecha_vencimiento) FROM lotes_productos WHERE producto_id = p.id AND estado = 'activo')
        ELSE NULL
    END as proxima_fecha_vencimiento,
    -- Días hasta el vencimiento más próximo
    CASE 
        WHEN p.tipo_producto = 'perecedero' THEN
            DATEDIFF((SELECT MIN(fecha_vencimiento) FROM lotes_productos WHERE producto_id = p.id AND estado = 'activo'), CURDATE())
        ELSE NULL
    END as dias_hasta_vencimiento,
    -- Estado del producto
    CASE 
        WHEN p.tipo_producto = 'no_perecedero' THEN 'normal'
        WHEN (SELECT MIN(fecha_vencimiento) FROM lotes_productos WHERE producto_id = p.id AND estado = 'activo') < CURDATE() THEN 'vencido'
        WHEN DATEDIFF((SELECT MIN(fecha_vencimiento) FROM lotes_productos WHERE producto_id = p.id AND estado = 'activo'), CURDATE()) <= COALESCE(p.dias_alerta_vencimiento, 10) THEN 'critico'
        WHEN DATEDIFF((SELECT MIN(fecha_vencimiento) FROM lotes_productos WHERE producto_id = p.id AND estado = 'activo'), CURDATE()) <= 10 THEN 'alerta'
        ELSE 'normal'
    END as estado_producto
FROM productos p
LEFT JOIN almacenes a ON p.almacen_id = a.id;

-- 8. Crear procedimiento para agregar stock según tipo de producto
DELIMITER //
CREATE PROCEDURE AgregarStock(
    IN p_producto_id INT,
    IN p_cantidad INT,
    IN p_precio_compra DECIMAL(10,2),
    IN p_fecha_vencimiento DATE,
    IN p_lote_numero VARCHAR(50),
    IN p_usuario_id INT
)
BEGIN
    DECLARE v_tipo_producto ENUM('perecedero', 'no_perecedero');
    
    -- Obtener tipo de producto
    SELECT tipo_producto INTO v_tipo_producto FROM productos WHERE id = p_producto_id;
    
    -- Actualizar stock total del producto
    UPDATE productos 
    SET stock = stock + p_cantidad,
        stock_inicial = stock_inicial + p_cantidad
    WHERE id = p_producto_id;
    
    IF v_tipo_producto = 'perecedero' THEN
        -- Para productos perecederos: crear nuevo lote
        INSERT INTO lotes_productos (
            producto_id, lote_numero, fecha_vencimiento, 
            stock_lote, stock_inicial_lote, precio_compra_lote
        ) VALUES (
            p_producto_id, 
            COALESCE(p_lote_numero, CONCAT('LOTE-', p_producto_id, '-', DATE_FORMAT(NOW(), '%d%m%y'))),
            p_fecha_vencimiento,
            p_cantidad,
            p_cantidad,
            p_precio_compra
        );
    ELSE
        -- Para productos no perecederos: registrar movimiento simple
        INSERT INTO movimientos_stock_simple (
            producto_id, tipo_movimiento, cantidad, precio_compra, motivo, usuario_id
        ) VALUES (
            p_producto_id, 'entrada', p_cantidad, p_precio_compra, 'Ingreso de stock', p_usuario_id
        );
    END IF;
END //
DELIMITER ;

-- 9. Crear función para obtener próximo lote a vender (FIFO)
DELIMITER //
CREATE FUNCTION ObtenerProximoLote(p_producto_id INT) 
RETURNS INT
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE v_lote_id INT DEFAULT NULL;
    
    SELECT id INTO v_lote_id
    FROM lotes_productos 
    WHERE producto_id = p_producto_id 
      AND estado = 'activo' 
      AND stock_lote > 0
    ORDER BY fecha_vencimiento ASC, fecha_ingreso ASC
    LIMIT 1;
    
    RETURN v_lote_id;
END //
DELIMITER ;

-- 10. Insertar datos de ejemplo
-- Producto perecedero
INSERT INTO productos (almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, unidad, categoria, tipo_producto, codigo, proveedor, vendible, stock_inicial, dias_alerta_vencimiento)
VALUES (2, 'YOGURT FRUTILLA', 'Yogurt sabor frutilla 200ml', 2.50, 3.50, 0, 'unidad', 'lacteos', 'perecedero', 'YOG001', 'LACTEOS DEL VALLE', 1, 0, 3);

-- Producto no perecedero
INSERT INTO productos (almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, unidad, categoria, tipo_producto, codigo, proveedor, vendible, stock_inicial)
VALUES (1, 'POLERA TALLA L', 'Polera escolar talla L', 25.00, 35.00, 0, 'unidad', 'uniformes', 'no_perecedero', 'POL-L-001', 'CONFECCIONES ESCOLARES', 1, 0);

-- Agregar stock al yogurt (perecedero)
CALL AgregarStock(LAST_INSERT_ID()-1, 20, 2.50, '2025-08-15', 'LOTE-YOG-150825', 1);

-- Agregar stock a las poleras (no perecedero)
CALL AgregarStock(LAST_INSERT_ID(), 15, 25.00, NULL, NULL, 1);

-- =====================================================
-- CONSULTAS ÚTILES PARA ALERTAS Y MONITOREO
-- =====================================================

-- 11. Consulta para productos que vencen en los próximos días (ALERTA CRÍTICA)
-- Esta consulta muestra productos que necesitan atención inmediata
CREATE VIEW `alertas_vencimiento_critico` AS
SELECT 
    p.id,
    p.nombre,
    p.almacen_id,
    a.nombre as almacen_nombre,
    l.lote_numero,
    l.fecha_vencimiento,
    l.stock_lote,
    DATEDIFF(l.fecha_vencimiento, CURDATE()) as dias_restantes,
    (l.stock_lote * p.precio_salida) as valor_en_riesgo,
    CASE 
        WHEN DATEDIFF(l.fecha_vencimiento, CURDATE()) <= 0 THEN 'VENCIDO - RETIRAR INMEDIATAMENTE'
        WHEN DATEDIFF(l.fecha_vencimiento, CURDATE()) <= 3 THEN 'CRÍTICO - VENCE EN 3 DÍAS O MENOS'
        WHEN DATEDIFF(l.fecha_vencimiento, CURDATE()) <= COALESCE(p.dias_alerta_vencimiento, 10) THEN 'ALERTA - REVISAR PRONTO'
        ELSE 'NORMAL'
    END as nivel_alerta
FROM productos p
INNER JOIN lotes_productos l ON p.id = l.producto_id
LEFT JOIN almacenes a ON p.almacen_id = a.id
WHERE p.tipo_producto = 'perecedero' 
  AND l.estado = 'activo'
  AND l.stock_lote > 0
  AND DATEDIFF(l.fecha_vencimiento, CURDATE()) <= COALESCE(p.dias_alerta_vencimiento, 10)
ORDER BY l.fecha_vencimiento ASC, valor_en_riesgo DESC;

-- 12. Configurar alertas específicas por categoría de producto
UPDATE productos SET dias_alerta_vencimiento = 15 WHERE categoria = 'lacteos';
UPDATE productos SET dias_alerta_vencimiento = 7 WHERE categoria = 'bebidas';
UPDATE productos SET dias_alerta_vencimiento = 30 WHERE categoria = 'medicinas';
UPDATE productos SET dias_alerta_vencimiento = 5 WHERE categoria = 'alimentos';

-- 13. Consulta para reporte diario de alertas (para mostrar en dashboard)
CREATE VIEW `reporte_alertas_diario` AS
SELECT 
    COUNT(*) as total_productos_en_alerta,
    SUM(CASE WHEN dias_restantes <= 0 THEN 1 ELSE 0 END) as productos_vencidos,
    SUM(CASE WHEN dias_restantes BETWEEN 1 AND 3 THEN 1 ELSE 0 END) as productos_criticos,
    SUM(CASE WHEN dias_restantes BETWEEN 4 AND 10 THEN 1 ELSE 0 END) as productos_alerta,
    SUM(valor_en_riesgo) as valor_total_en_riesgo,
    SUM(CASE WHEN dias_restantes <= 0 THEN valor_en_riesgo ELSE 0 END) as valor_perdido_vencidos
FROM alertas_vencimiento_critico;

-- 14. Procedimiento para marcar productos como descartados
DELIMITER //
CREATE PROCEDURE DescartarProductoVencido(
    IN p_lote_id INT,
    IN p_cantidad_descartada INT,
    IN p_motivo ENUM('vencimiento','daño','robo','otro'),
    IN p_observaciones TEXT,
    IN p_usuario_id INT
)
BEGIN
    DECLARE v_producto_id INT;
    DECLARE v_precio_compra DECIMAL(10,2);
    DECLARE v_stock_actual INT;
    
    -- Obtener información del lote
    SELECT producto_id, precio_compra_lote, stock_lote 
    INTO v_producto_id, v_precio_compra, v_stock_actual
    FROM lotes_productos 
    WHERE id = p_lote_id;
    
    -- Registrar el descarte
    INSERT INTO movimientos_descarte (
        lote_id, producto_id, cantidad_descartada, valor_perdido, 
        motivo, observaciones, usuario_id
    ) VALUES (
        p_lote_id, v_producto_id, p_cantidad_descartada, 
        (p_cantidad_descartada * v_precio_compra), 
        p_motivo, p_observaciones, p_usuario_id
    );
    
    -- Actualizar stock del lote
    UPDATE lotes_productos 
    SET stock_lote = stock_lote - p_cantidad_descartada,
        estado = CASE 
            WHEN (stock_lote - p_cantidad_descartada) <= 0 THEN 'descartado'
            ELSE estado
        END,
        fecha_descarte = CASE 
            WHEN (stock_lote - p_cantidad_descartada) <= 0 THEN NOW()
            ELSE fecha_descarte
        END
    WHERE id = p_lote_id;
    
    -- Actualizar stock total del producto
    UPDATE productos 
    SET stock = stock - p_cantidad_descartada
    WHERE id = v_producto_id;
    
END //
DELIMITER ;