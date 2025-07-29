-- Script completo para solucionar el problema de AUTO_INCREMENT
-- Ejecutar estos comandos uno por uno en MySQL

-- 1. Deshabilitar las verificaciones de claves foráneas temporalmente
SET FOREIGN_KEY_CHECKS = 0;

-- 2. Eliminar todos los usuarios
DELETE FROM usuarios;

-- 3. Resetear la tabla completamente
ALTER TABLE usuarios AUTO_INCREMENT = 1;

-- 4. Verificar la estructura de la tabla
DESCRIBE usuarios;

-- 5. Verificar el estado del AUTO_INCREMENT
SHOW TABLE STATUS LIKE 'usuarios';

-- 6. Habilitar nuevamente las verificaciones de claves foráneas
SET FOREIGN_KEY_CHECKS = 1;

-- 7. Insertar usuarios de prueba (SIN especificar ID)
INSERT INTO usuarios (usuario, password, nombre_completo, rol_id) VALUES 
('wilson', '1234', 'Wilson Carvajal - Administrador', 1),
('director', '1234', 'Director General', 2);

-- 8. Verificar que se insertaron correctamente
SELECT * FROM usuarios;

-- 9. Verificar el próximo AUTO_INCREMENT
SHOW TABLE STATUS LIKE 'usuarios';