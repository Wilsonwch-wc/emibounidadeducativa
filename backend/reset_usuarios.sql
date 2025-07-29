-- Script para limpiar y resetear la tabla de usuarios
-- IMPORTANTE: Este script eliminará todos los usuarios existentes

-- Eliminar todos los usuarios
DELETE FROM usuarios;

-- Resetear el AUTO_INCREMENT a 1
ALTER TABLE usuarios AUTO_INCREMENT = 1;

-- Insertar usuarios de prueba
INSERT INTO usuarios (usuario, password, nombre_completo, rol_id) VALUES
('admin', '1234', 'Administrador Principal', 1),
('director', '1234', 'Director General', 2);

-- Verificar que el AUTO_INCREMENT esté configurado correctamente
SHOW TABLE STATUS LIKE 'usuarios';

-- Mostrar los usuarios insertados
SELECT * FROM usuarios;