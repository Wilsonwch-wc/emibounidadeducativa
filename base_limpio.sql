-- Script para limpiar y recrear la base de datos bd_sinai
-- Preserva: roles, usuarios, becas, nivel, curso, bloque, productos
-- Limpia: todas las tablas transaccionales

-- Configuración inicial
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- Configuración de caracteres
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

-- Usar la base de datos
USE `bd_sinai`;

-- Deshabilitar verificación de claves foráneas
SET FOREIGN_KEY_CHECKS = 0;


-- Crear tabla roles
CREATE TABLE `roles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en roles
INSERT INTO `roles` (`id`, `nombre`) VALUES
(1, 'administrador'),
(2, 'tienda'),
(3, 'director');

-- Crear tabla usuarios
CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `rol_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario` (`usuario`),
  KEY `rol_id` (`rol_id`),
  CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en usuarios
INSERT INTO `usuarios` (`id`, `usuario`, `password`, `nombre_completo`, `rol_id`) VALUES
(1, 'wilson', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Wilson Administrador', 1),
(2, 'tienda', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Usuario Tienda', 2),
(6, 'LicRegina', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Licenciada Regina', 3);

-- Crear tabla becas
CREATE TABLE `becas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `porcentaje_descuento` decimal(5,2) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en becas
INSERT INTO `becas` (`id`, `nombre`, `porcentaje_descuento`) VALUES
(1, 'Beca por excelencia', 50.00),
(2, 'Beca salud', 30.00),
(3, 'Beca Hermanos', 20.00),
(4, 'Sin beca', 0.00),
(6, 'Beca familiar', 15.00);

-- Crear tabla nivel
CREATE TABLE `nivel` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `precio` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en nivel
INSERT INTO `nivel` (`id`, `nombre`, `precio`) VALUES
(1, 'Primario', 150.00),
(2, 'Kinder', 120.00),
(3, 'Secundario', 180.00),
(4, 'Universidad', 200.00);

-- Crear tabla curso
CREATE TABLE `curso` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `nivel_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `nivel_id` (`nivel_id`),
  CONSTRAINT `curso_ibfk_1` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en curso
INSERT INTO `curso` (`id`, `nombre`, `nivel_id`) VALUES
(1, 'CURSO AVEN', 1),
(2, 'abejitas', 2),
(3, 'ALCONES', 3),
(4, 'A - ALCONE', 1),
(5, 'B - BIZONT', 1),
(6, 'MARANATA', 4),
(7, 'INICIANTES', 2);

-- Crear tabla bloque
CREATE TABLE `bloque` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en bloque
INSERT INTO `bloque` (`id`, `nombre`) VALUES
(1, 'AV-VENEZUELA'),
(2, 'AV CASTILLO'),
(3, 'AV LOPEZ'),
(4, 'AV. GALINDO');

-- Crear tabla bloque_curso
CREATE TABLE `bloque_curso` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `bloque_id` int(11) NOT NULL,
  `curso_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `bloque_id` (`bloque_id`),
  KEY `curso_id` (`curso_id`),
  CONSTRAINT `bloque_curso_ibfk_1` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`),
  CONSTRAINT `bloque_curso_ibfk_2` FOREIGN KEY (`curso_id`) REFERENCES `curso` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en bloque_curso
INSERT INTO `bloque_curso` (`id`, `bloque_id`, `curso_id`) VALUES
(1, 1, 1),
(2, 2, 2),
(3, 3, 3),
(4, 1, 4),
(5, 2, 5),
(6, 4, 6),
(7, 3, 7);

-- Crear tabla almacenes
CREATE TABLE `almacenes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `ubicacion` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en almacenes
INSERT INTO `almacenes` (`id`, `nombre`, `ubicacion`) VALUES
(1, 'Almacén Principal', 'Edificio A - Planta Baja'),
(2, 'Almacén Secundario', 'Edificio B - Primer Piso'),
(3, 'Almacén de Emergencia', 'Edificio C - Sótano');

-- Crear tabla productos
CREATE TABLE `productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `detalle` text DEFAULT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `precio` decimal(10,2) NOT NULL,
  `almacen_id` int(11) NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `almacen_id` (`almacen_id`),
  CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en productos
INSERT INTO `productos` (`id`, `nombre`, `detalle`, `stock`, `precio`, `almacen_id`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'PILFRUT NARANJA', 'Jugo de naranja natural', 50, 2.50, 1, '2024-01-15 10:30:00', '2024-01-15 10:30:00'),
(2, 'AGENDA', 'Agenda escolar 2024', 30, 15.00, 1, '2024-01-15 11:00:00', '2024-01-15 11:00:00');

-- Crear tabla estados_estudiante
CREATE TABLE `estados_estudiante` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Insertar datos en estados_estudiante
INSERT INTO `estados_estudiante` (`id`, `nombre`) VALUES
(1, 'Activo'),
(2, 'Inactivo'),
(3, 'Suspendido'),
(4, 'Graduado');

-- Crear tabla estudiantes
CREATE TABLE `estudiantes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `fecha_nacimiento` date NOT NULL,
  `cedula` varchar(20) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `direccion` text DEFAULT NULL,
  `nombre_padre` varchar(100) DEFAULT NULL,
  `telefono_padre` varchar(20) DEFAULT NULL,
  `nombre_madre` varchar(100) DEFAULT NULL,
  `telefono_madre` varchar(20) DEFAULT NULL,
  `estado_id` int(11) NOT NULL DEFAULT 1,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `cedula` (`cedula`),
  KEY `estado_id` (`estado_id`),
  CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`estado_id`) REFERENCES `estados_estudiante` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla inscripciones
CREATE TABLE `inscripciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estudiante_id` int(11) NOT NULL,
  `nivel_id` int(11) NOT NULL,
  `curso_id` int(11) NOT NULL,
  `bloque_id` int(11) NOT NULL,
  `id_beca` int(11) NOT NULL DEFAULT 4,
  `fecha_inscripcion` timestamp NOT NULL DEFAULT current_timestamp(),
  `anio_escolar` varchar(10) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  KEY `nivel_id` (`nivel_id`),
  KEY `curso_id` (`curso_id`),
  KEY `bloque_id` (`bloque_id`),
  KEY `id_beca` (`id_beca`),
  CONSTRAINT `inscripciones_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`),
  CONSTRAINT `inscripciones_ibfk_2` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`),
  CONSTRAINT `inscripciones_ibfk_3` FOREIGN KEY (`curso_id`) REFERENCES `curso` (`id`),
  CONSTRAINT `inscripciones_ibfk_4` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`),
  CONSTRAINT `inscripciones_ibfk_5` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla compromiso_economico
CREATE TABLE `compromiso_economico` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_estudiante` int(11) NOT NULL,
  `inscripcion_id` int(11) NOT NULL,
  `id_beca` int(11) NOT NULL,
  `monto_total` decimal(10,2) NOT NULL,
  `monto_con_descuento` decimal(10,2) NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `estado` enum('activo','completado','cancelado') NOT NULL DEFAULT 'activo',
  PRIMARY KEY (`id`),
  KEY `id_estudiante` (`id_estudiante`),
  KEY `inscripcion_id` (`inscripcion_id`),
  KEY `id_beca` (`id_beca`),
  CONSTRAINT `fk_compromiso_beca` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`),
  CONSTRAINT `fk_compromiso_estudiante` FOREIGN KEY (`id_estudiante`) REFERENCES `estudiantes` (`id`),
  CONSTRAINT `fk_compromiso_inscripcion` FOREIGN KEY (`inscripcion_id`) REFERENCES `inscripciones` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla pagos_mensuales
CREATE TABLE `pagos_mensuales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_compromiso` int(11) NOT NULL,
  `mes` int(11) NOT NULL,
  `anio` int(11) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha_vencimiento` date NOT NULL,
  `estado` enum('pendiente','pagado','vencido') NOT NULL DEFAULT 'pendiente',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `id_compromiso` (`id_compromiso`),
  KEY `idx_mes_anio` (`mes`,`anio`),
  KEY `idx_estado` (`estado`),
  CONSTRAINT `fk_pagos_mensuales_compromiso` FOREIGN KEY (`id_compromiso`) REFERENCES `compromiso_economico` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla material_didactico
CREATE TABLE `material_didactico` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_compromiso` int(11) NOT NULL,
  `descripcion` varchar(255) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `estado` enum('pendiente','pagado') NOT NULL DEFAULT 'pendiente',
  PRIMARY KEY (`id`),
  KEY `id_compromiso` (`id_compromiso`),
  CONSTRAINT `fk_material_didactico_compromiso` FOREIGN KEY (`id_compromiso`) REFERENCES `compromiso_economico` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla pagos_realizados
CREATE TABLE `pagos_realizados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_compromiso` int(11) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha_pago` timestamp NOT NULL DEFAULT current_timestamp(),
  `metodo_pago` varchar(50) NOT NULL,
  `referencia` varchar(100) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `tipo_pago` enum('mensualidad','material','otro') NOT NULL DEFAULT 'mensualidad',
  PRIMARY KEY (`id`),
  KEY `id_compromiso` (`id_compromiso`),
  KEY `idx_fecha_pago` (`fecha_pago`),
  KEY `idx_tipo_pago` (`tipo_pago`),
  CONSTRAINT `fk_pago_compromiso` FOREIGN KEY (`id_compromiso`) REFERENCES `compromiso_economico` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla ingresos
CREATE TABLE `ingresos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estudiante_id` int(11) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `concepto` varchar(255) NOT NULL,
  `fecha` timestamp NOT NULL DEFAULT current_timestamp(),
  `metodo_pago` varchar(50) NOT NULL,
  `referencia` varchar(100) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  KEY `idx_fecha` (`fecha`),
  CONSTRAINT `ingresos_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla ventas
CREATE TABLE `ventas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `fecha_venta` timestamp NOT NULL DEFAULT current_timestamp(),
  `almacen_id` int(11) NOT NULL,
  `transaccion_id` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `producto_id` (`producto_id`),
  KEY `almacen_id` (`almacen_id`),
  KEY `idx_transaccion_id` (`transaccion_id`),
  CONSTRAINT `ventas_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `ventas_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`),
  CONSTRAINT `ventas_ibfk_3` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla consultas_comprobantes
CREATE TABLE `consultas_comprobantes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pago_id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `fecha_consulta` timestamp NOT NULL DEFAULT current_timestamp(),
  `ip_consulta` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `pago_id` (`pago_id`),
  KEY `estudiante_id` (`estudiante_id`),
  CONSTRAINT `consultas_comprobantes_ibfk_1` FOREIGN KEY (`pago_id`) REFERENCES `pagos_realizados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `consultas_comprobantes_ibfk_2` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear tabla cuentas
CREATE TABLE `cuentas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `tipo` enum('ingreso','egreso') NOT NULL,
  `descripcion` text DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Configurar AUTO_INCREMENT para las tablas preservadas
ALTER TABLE `roles` AUTO_INCREMENT = 4;
ALTER TABLE `usuarios` AUTO_INCREMENT = 7;
ALTER TABLE `becas` AUTO_INCREMENT = 7;
ALTER TABLE `nivel` AUTO_INCREMENT = 5;
ALTER TABLE `curso` AUTO_INCREMENT = 8;
ALTER TABLE `bloque` AUTO_INCREMENT = 5;
ALTER TABLE `bloque_curso` AUTO_INCREMENT = 8;
ALTER TABLE `almacenes` AUTO_INCREMENT = 4;
ALTER TABLE `productos` AUTO_INCREMENT = 3;
ALTER TABLE `estados_estudiante` AUTO_INCREMENT = 5;

-- Configurar AUTO_INCREMENT para las tablas limpias
ALTER TABLE `estudiantes` AUTO_INCREMENT = 1;
ALTER TABLE `inscripciones` AUTO_INCREMENT = 1;
ALTER TABLE `compromiso_economico` AUTO_INCREMENT = 1;
ALTER TABLE `pagos_mensuales` AUTO_INCREMENT = 1;
ALTER TABLE `material_didactico` AUTO_INCREMENT = 1;
ALTER TABLE `pagos_realizados` AUTO_INCREMENT = 1;
ALTER TABLE `ingresos` AUTO_INCREMENT = 1;
ALTER TABLE `ventas` AUTO_INCREMENT = 1;
ALTER TABLE `consultas_comprobantes` AUTO_INCREMENT = 1;
ALTER TABLE `cuentas` AUTO_INCREMENT = 1;

-- Habilitar verificación de claves foráneas
SET FOREIGN_KEY_CHECKS = 1;

-- Confirmar la operación
COMMIT;

-- Restaurar configuración de caracteres
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

-- Mostrar resumen de datos preservados
SELECT 'DATOS PRESERVADOS:' as RESUMEN;
SELECT 'Roles:' as TABLA, COUNT(*) as REGISTROS FROM roles
UNION ALL
SELECT 'Usuarios:', COUNT(*) FROM usuarios
UNION ALL
SELECT 'Becas:', COUNT(*) FROM becas
UNION ALL
SELECT 'Niveles:', COUNT(*) FROM nivel
UNION ALL
SELECT 'Cursos:', COUNT(*) FROM curso
UNION ALL
SELECT 'Bloques:', COUNT(*) FROM bloque
UNION ALL
SELECT 'Bloque-Curso:', COUNT(*) FROM bloque_curso
UNION ALL
SELECT 'Almacenes:', COUNT(*) FROM almacenes
UNION ALL
SELECT 'Productos:', COUNT(*) FROM productos
UNION ALL
SELECT 'Estados Estudiante:', COUNT(*) FROM estados_estudiante;

-- Mostrar resumen de tablas limpias
SELECT 'TABLAS LIMPIAS:' as RESUMEN;
SELECT 'Estudiantes:' as TABLA, COUNT(*) as REGISTROS FROM estudiantes
UNION ALL
SELECT 'Inscripciones:', COUNT(*) FROM inscripciones
UNION ALL
SELECT 'Compromisos Económicos:', COUNT(*) FROM compromiso_economico
UNION ALL
SELECT 'Pagos Mensuales:', COUNT(*) FROM pagos_mensuales
UNION ALL
SELECT 'Material Didáctico:', COUNT(*) FROM material_didactico
UNION ALL
SELECT 'Pagos Realizados:', COUNT(*) FROM pagos_realizados
UNION ALL
SELECT 'Ingresos:', COUNT(*) FROM ingresos
UNION ALL
SELECT 'Ventas:', COUNT(*) FROM ventas;

SELECT '¡BASE DE DATOS LIMPIA Y RECREADA EXITOSAMENTE!' as MENSAJE;