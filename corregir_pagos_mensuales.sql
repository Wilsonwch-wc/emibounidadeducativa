-- Script para corregir la estructura de pagos_mensuales
-- Para que coincida con lo que espera el código backend

USE `bd_sinai`;

-- Eliminar la tabla actual si existe
DROP TABLE IF EXISTS `pagos_mensuales`;

-- Crear tabla pagos_mensuales con la estructura correcta
CREATE TABLE `pagos_mensuales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `compromiso_id` int(11) NOT NULL,
  `mes` varchar(20) NOT NULL,
  `anio` int(11) NOT NULL,
  `monto_cuota_esperado` decimal(10,2) NOT NULL,
  `tiene_beca` boolean NOT NULL DEFAULT false,
  `descuento_beca` decimal(5,2) NOT NULL DEFAULT 0.00,
  `monto_con_descuento` decimal(10,2) NOT NULL,
  `estado` enum('pendiente','pagado','vencido') NOT NULL DEFAULT 'pendiente',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_pago` timestamp NULL DEFAULT NULL,
  `metodo_pago` varchar(50) DEFAULT NULL,
  `referencia` varchar(100) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `compromiso_id` (`compromiso_id`),
  KEY `idx_mes_anio` (`mes`,`anio`),
  KEY `idx_estado` (`estado`),
  CONSTRAINT `fk_pagos_mensuales_compromiso` FOREIGN KEY (`compromiso_id`) REFERENCES `compromiso_economico` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- También corregir material_didactico si es necesario
DROP TABLE IF EXISTS `material_didactico`;

CREATE TABLE `material_didactico` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `compromiso_id` int(11) NOT NULL,
  `descripcion` varchar(255) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `estado` enum('pendiente','pagado') NOT NULL DEFAULT 'pendiente',
  `fecha_pago` timestamp NULL DEFAULT NULL,
  `metodo_pago` varchar(50) DEFAULT NULL,
  `referencia` varchar(100) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `compromiso_id` (`compromiso_id`),
  CONSTRAINT `fk_material_didactico_compromiso` FOREIGN KEY (`compromiso_id`) REFERENCES `compromiso_economico` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Configurar AUTO_INCREMENT
ALTER TABLE `pagos_mensuales` AUTO_INCREMENT = 1;
ALTER TABLE `material_didactico` AUTO_INCREMENT = 1;

-- Verificar que las tablas se crearon correctamente
SELECT 'Tablas corregidas exitosamente:' as MENSAJE;
DESCRIBE pagos_mensuales;
DESCRIBE material_didactico;

SELECT '¡TABLAS CORREGIDAS PARA COINCIDIR CON EL BACKEND!' as RESULTADO;