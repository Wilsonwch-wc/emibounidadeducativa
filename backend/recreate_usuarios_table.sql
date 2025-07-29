-- Solución alternativa: Recrear la tabla usuarios desde cero

-- 1. Hacer backup de roles si es necesario
CREATE TEMPORARY TABLE temp_roles AS SELECT * FROM roles;

-- 2. Eliminar la tabla usuarios
DROP TABLE IF EXISTS usuarios;

-- 3. Recrear la tabla usuarios con la estructura correcta
CREATE TABLE usuarios (
  id int(11) NOT NULL AUTO_INCREMENT,
  usuario varchar(50) NOT NULL,
  password varchar(255) NOT NULL,
  nombre_completo varchar(100) NOT NULL,
  rol_id int(11) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY usuario (usuario),
  KEY rol_id (rol_id),
  CONSTRAINT usuarios_ibfk_1 FOREIGN KEY (rol_id) REFERENCES roles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=1;

-- 4. Insertar usuarios de prueba
INSERT INTO usuarios (usuario, password, nombre_completo, rol_id) VALUES 
('wilson', '1234', 'Wilson Carvajal - Administrador', 1),
('director', '1234', 'Director General', 2);

-- 5. Verificar que todo está correcto
SELECT * FROM usuarios;
SHOW TABLE STATUS LIKE 'usuarios';