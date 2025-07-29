-- SOLUCIÓN DEFINITIVA PARA EL PROBLEMA DE AUTO_INCREMENT
-- Ejecutar estos comandos UNO POR UNO en MySQL

-- PASO 1: Verificar el estado actual
SELECT * FROM usuarios;
SHOW TABLE STATUS LIKE 'usuarios';

-- PASO 2: Deshabilitar verificaciones de claves foráneas
SET FOREIGN_KEY_CHECKS = 0;
SET sql_mode = '';

-- PASO 3: Eliminar completamente la tabla usuarios
DROP TABLE IF EXISTS usuarios;

-- PASO 4: Recrear la tabla usuarios desde cero
CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `rol_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario` (`usuario`),
  KEY `rol_id` (`rol_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- PASO 5: Establecer AUTO_INCREMENT explícitamente
ALTER TABLE `usuarios` AUTO_INCREMENT = 1;

-- PASO 6: Agregar la restricción de clave foránea
ALTER TABLE `usuarios` 
ADD CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`);

-- PASO 7: Habilitar verificaciones de claves foráneas
SET FOREIGN_KEY_CHECKS = 1;

-- PASO 8: Insertar usuarios de prueba
INSERT INTO `usuarios` (`usuario`, `password`, `nombre_completo`, `rol_id`) VALUES 
('wilson', '1234', 'Wilson Carvajal - Administrador', 1),
('director', '1234', 'Director General', 2);

-- PASO 9: Verificar que todo funciona correctamente
SELECT * FROM usuarios;
SHOW TABLE STATUS LIKE 'usuarios';

-- PASO 10: Probar inserción adicional para verificar AUTO_INCREMENT
INSERT INTO `usuarios` (`usuario`, `password`, `nombre_completo`, `rol_id`) VALUES 
('test', '1234', 'Usuario de Prueba', 1);

SELECT * FROM usuarios;

-- PASO 11: Eliminar el usuario de prueba
DELETE FROM usuarios WHERE usuario = 'test';