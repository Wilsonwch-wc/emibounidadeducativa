-- Script para limpiar tablas duplicadas o innecesarias
-- Ejecutar con precaución - Hacer backup antes

USE bd_sinai;

-- 1. Eliminar tabla 'ingresos' (duplicada con 'pagos_realizados')
-- Primero verificar si hay datos importantes antes de eliminar
SELECT COUNT(*) as total_registros FROM ingresos WHERE rubro = 'cuotas_material';

-- Si no hay datos importantes, eliminar la tabla
-- DROP TABLE IF EXISTS ingresos;

-- 2. Eliminar tabla 'movimientos_stock_simple' (duplicada con 'movimientos_stock')
-- Primero verificar si hay datos
SELECT COUNT(*) as total_registros FROM movimientos_stock_simple;

-- Si no hay datos importantes, eliminar la tabla
-- DROP TABLE IF EXISTS movimientos_stock_simple;

-- 3. Eliminar tabla 'cuentas' (no se está usando)
-- Primero verificar si hay datos
SELECT COUNT(*) as total_registros FROM cuentas;

-- Si no hay datos importantes, eliminar la tabla
-- DROP TABLE IF EXISTS cuentas;

-- 4. Eliminar tabla 'consultas_comprobantes' (no se está usando)
-- Primero verificar si hay datos
SELECT COUNT(*) as total_registros FROM consultas_comprobantes;

-- Si no hay datos importantes, eliminar la tabla
-- DROP TABLE IF EXISTS consultas_comprobantes;

-- 5. Verificar integridad referencial antes de eliminar
-- Verificar si hay referencias a la tabla 'ingresos' en otras tablas
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
WHERE REFERENCED_TABLE_NAME = 'ingresos';

-- 6. Mostrar las tablas que quedan después de la limpieza
SHOW TABLES;

-- 7. Verificar que las tablas principales del sistema académico estén intactas
SELECT 
    'compromiso_economico' as tabla,
    COUNT(*) as registros
FROM compromiso_economico
UNION ALL
SELECT 
    'pagos_realizados' as tabla,
    COUNT(*) as registros
FROM pagos_realizados
UNION ALL
SELECT 
    'formularios_inscripcion' as tabla,
    COUNT(*) as registros
FROM formularios_inscripcion
UNION ALL
SELECT 
    'becas' as tabla,
    COUNT(*) as registros
FROM becas;

-- NOTA: Descomentar las líneas DROP TABLE solo después de verificar que no hay datos importantes
-- y que no hay dependencias referenciales. 