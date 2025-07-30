-- Script para identificar y limpiar ventas duplicadas causadas por el problema de las inscripciones
-- Este script identifica ventas que se duplicaron debido al LEFT JOIN con inscripciones

-- 1. Primero, identificar ventas duplicadas
SELECT 
    v1.id as venta_id_1,
    v2.id as venta_id_2,
    v1.producto_id,
    v1.estudiante_id,
    v1.cantidad,
    v1.precio_venta,
    v1.fecha,
    v1.transaccion_id
FROM ventas v1
INNER JOIN ventas v2 ON 
    v1.producto_id = v2.producto_id 
    AND v1.estudiante_id = v2.estudiante_id 
    AND v1.cantidad = v2.cantidad 
    AND v1.precio_venta = v2.precio_venta 
    AND v1.fecha = v2.fecha 
    AND v1.transaccion_id = v2.transaccion_id
    AND v1.id < v2.id
ORDER BY v1.fecha DESC;

-- 2. Verificar el total de ventas por estudiante
SELECT 
    e.nombre,
    e.apellido_paterno,
    e.ci_estudiante,
    COUNT(v.id) as total_ventas,
    SUM(v.cantidad * v.precio_venta) as total_monto
FROM ventas v
LEFT JOIN estudiantes e ON v.estudiante_id = e.id
WHERE v.estudiante_id IS NOT NULL
GROUP BY v.estudiante_id, e.nombre, e.apellido_paterno, e.ci_estudiante
ORDER BY total_ventas DESC;

-- 3. Verificar ventas recientes para el estudiante con ID 5
SELECT 
    v.id,
    v.producto_id,
    p.nombre as producto_nombre,
    v.cantidad,
    v.precio_venta,
    v.fecha,
    v.transaccion_id,
    e.nombre,
    e.apellido_paterno
FROM ventas v
LEFT JOIN productos p ON v.producto_id = p.id
LEFT JOIN estudiantes e ON v.estudiante_id = e.id
WHERE v.estudiante_id = 5
ORDER BY v.fecha DESC;

-- 4. Si hay duplicados, eliminar las ventas duplicadas (mantener solo la primera)
-- DESCOMENTAR Y EJECUTAR SOLO SI SE CONFIRMA QUE HAY DUPLICADOS

/*
DELETE v2 FROM ventas v1
INNER JOIN ventas v2 ON 
    v1.producto_id = v2.producto_id 
    AND v1.estudiante_id = v2.estudiante_id 
    AND v1.cantidad = v2.cantidad 
    AND v1.precio_venta = v2.precio_venta 
    AND v1.fecha = v2.fecha 
    AND v1.transaccion_id = v2.transaccion_id
    AND v1.id < v2.id;
*/

-- 5. Verificar que no haya duplicados después de la limpieza
SELECT 
    COUNT(*) as total_ventas,
    COUNT(DISTINCT CONCAT(producto_id, '-', estudiante_id, '-', cantidad, '-', precio_venta, '-', fecha, '-', transaccion_id)) as ventas_unicas
FROM ventas; 