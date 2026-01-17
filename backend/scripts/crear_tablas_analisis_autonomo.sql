-- ===== TABLAS PARA ANÁLISIS AUTÓNOMO DEL AGENTE INTELIGENTE =====

-- Tabla para alertas del sistema
CREATE TABLE IF NOT EXISTS `alertas_sistema` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tipo_alerta` varchar(50) NOT NULL COMMENT 'pago_atrasado, riesgo_desercion, inconsistencia_datos, etc.',
  `severidad` enum('baja','media','alta','critica') NOT NULL DEFAULT 'media',
  `descripcion` text NOT NULL,
  `estudiante_id` int DEFAULT NULL,
  `fecha_deteccion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_resolucion` datetime DEFAULT NULL,
  `estado` enum('pendiente','resuelta','descartada') NOT NULL DEFAULT 'pendiente',
  `usuario_resolucion` varchar(100) DEFAULT NULL,
  `datos_adicionales` json DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_estudiante` (`estudiante_id`),
  KEY `idx_tipo_alerta` (`tipo_alerta`),
  KEY `idx_severidad` (`severidad`),
  KEY `idx_estado` (`estado`),
  KEY `idx_fecha_deteccion` (`fecha_deteccion`),
  CONSTRAINT `fk_alertas_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla para sugerencias de becas
CREATE TABLE IF NOT EXISTS `sugerencias_becas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `compromiso_id` int NOT NULL,
  `porcentaje_morosidad` decimal(5,2) NOT NULL,
  `total_pagos_vencidos` int NOT NULL DEFAULT 0,
  `total_deuda` decimal(10,2) NOT NULL DEFAULT 0.00,
  `porcentaje_beca_sugerido` decimal(5,2) NOT NULL,
  `fecha_sugerencia` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_aplicacion` datetime DEFAULT NULL,
  `estado` enum('pendiente','aplicada','rechazada') NOT NULL DEFAULT 'pendiente',
  `razon` text,
  `usuario_aplicacion` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_estudiante` (`estudiante_id`),
  KEY `idx_compromiso` (`compromiso_id`),
  KEY `idx_estado` (`estado`),
  KEY `idx_fecha_sugerencia` (`fecha_sugerencia`),
  CONSTRAINT `fk_sugerencias_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sugerencias_compromiso` FOREIGN KEY (`compromiso_id`) REFERENCES `compromiso_economico` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla para recordatorios de inscripción
CREATE TABLE IF NOT EXISTS `recordatorios_inscripcion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `gestion_objetivo` year NOT NULL,
  `dias_restantes` int NOT NULL,
  `tipo_recordatorio` enum('recordatorio','importante','urgente') NOT NULL DEFAULT 'recordatorio',
  `fecha_recordatorio` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_envio` datetime DEFAULT NULL,
  `estado` enum('pendiente','enviado','completado') NOT NULL DEFAULT 'pendiente',
  PRIMARY KEY (`id`),
  KEY `idx_estudiante` (`estudiante_id`),
  KEY `idx_gestion` (`gestion_objetivo`),
  KEY `idx_estado` (`estado`),
  KEY `idx_fecha_recordatorio` (`fecha_recordatorio`),
  CONSTRAINT `fk_recordatorios_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla para análisis de deserción
CREATE TABLE IF NOT EXISTS `analisis_desercion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `score_riesgo` decimal(5,2) NOT NULL COMMENT 'Score de 0 a 100',
  `nivel_riesgo` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo',
  `factores_riesgo` json DEFAULT NULL,
  `recomendaciones` json DEFAULT NULL,
  `fecha_analisis` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_ultima_actualizacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_estudiante_unico` (`estudiante_id`),
  KEY `idx_score_riesgo` (`score_riesgo`),
  KEY `idx_nivel_riesgo` (`nivel_riesgo`),
  KEY `idx_fecha_analisis` (`fecha_analisis`),
  CONSTRAINT `fk_analisis_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla para reportes automáticos
CREATE TABLE IF NOT EXISTS `reportes_automaticos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tipo_reporte` enum('diario','semanal','mensual') NOT NULL,
  `periodo_inicio` date NOT NULL,
  `periodo_fin` date NOT NULL,
  `datos_reporte` json NOT NULL,
  `fecha_generacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tipo_reporte` (`tipo_reporte`),
  KEY `idx_fecha_generacion` (`fecha_generacion`),
  KEY `idx_periodo` (`periodo_inicio`, `periodo_fin`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla para tracking de notificaciones enviadas (si no existe)
CREATE TABLE IF NOT EXISTS `notificaciones_enviadas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int DEFAULT NULL,
  `tipo_notificacion` varchar(50) NOT NULL,
  `fecha_envio` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `estado` enum('enviada','leida','error') NOT NULL DEFAULT 'enviada',
  `mensaje` text,
  `telefono_destino` varchar(20) DEFAULT NULL,
  `respuesta` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_estudiante` (`estudiante_id`),
  KEY `idx_tipo_notificacion` (`tipo_notificacion`),
  KEY `idx_fecha_envio` (`fecha_envio`),
  KEY `idx_estado` (`estado`),
  CONSTRAINT `fk_notificaciones_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Índices adicionales para optimizar consultas de análisis
-- Nota: MySQL no soporta IF NOT EXISTS en ALTER TABLE, se deben ejecutar manualmente si no existen

-- ALTER TABLE `pagos_mensuales` 
--   ADD INDEX `idx_estado_fecha_vencimiento` (`estado`, `fecha_vencimiento`),
--   ADD INDEX `idx_vencido` (`estado`, `fecha_vencimiento`, `monto_pendiente`);

-- ALTER TABLE `compromiso_economico`
--   ADD INDEX `idx_estado_fecha_creacion` (`estado_compromiso`, `fecha_creacion`);

-- ALTER TABLE `inscripciones`
--   ADD INDEX `idx_gestion_estado` (`gestion_academica`, `estado`),
--   ADD INDEX `idx_estudiante_gestion` (`estudiante_id`, `gestion_academica`, `estado`);

-- ALTER TABLE `pagos_realizados`
--   ADD INDEX `idx_fecha_pago` (`fecha_pago`),
--   ADD INDEX `idx_compromiso_fecha` (`id_compromiso`, `fecha_pago`);

