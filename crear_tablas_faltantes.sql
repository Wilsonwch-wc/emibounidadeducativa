-- Script para crear las tablas faltantes: pagos_mensuales y material_didactico
-- Ejecutar después de haber cargado bd_sinai.sql

USE `bd_sinai`;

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

-- Configurar AUTO_INCREMENT
ALTER TABLE `pagos_mensuales` AUTO_INCREMENT = 1;
ALTER TABLE `material_didactico` AUTO_INCREMENT = 1;

-- Verificar que las tablas se crearon correctamente
SELECT 'Tablas creadas exitosamente:' as MENSAJE;
SHOW TABLES LIKE '%pagos_mensuales%';
SHOW TABLES LIKE '%material_didactico%';

-- Mostrar estructura de las tablas creadas
DESCRIBE pagos_mensuales;
DESCRIBE material_didactico;

SELECT '¡TABLAS FALTANTES CREADAS EXITOSAMENTE!' as RESULTADO;