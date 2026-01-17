-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: unidad_educativa
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `becas`
--

DROP TABLE IF EXISTS `becas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `becas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descuento` decimal(5,2) NOT NULL,
  `tipo` enum('porcentaje','monto_fijo') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'porcentaje',
  `estado` enum('activo','inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `becas`
--

LOCK TABLES `becas` WRITE;
/*!40000 ALTER TABLE `becas` DISABLE KEYS */;
INSERT INTO `becas` VALUES (1,'Beca iniciante',10.00,'porcentaje','activo','2025-12-28 15:43:06');
/*!40000 ALTER TABLE `becas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bloque`
--

DROP TABLE IF EXISTS `bloque`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bloque` (
  `id` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bloque`
--

LOCK TABLES `bloque` WRITE;
/*!40000 ALTER TABLE `bloque` DISABLE KEYS */;
INSERT INTO `bloque` VALUES (1,'BLOQUE INICIAL');
/*!40000 ALTER TABLE `bloque` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `compromiso_economico`
--

DROP TABLE IF EXISTS `compromiso_economico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `compromiso_economico` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_estudiante` int NOT NULL,
  `inscripcion_id` int DEFAULT NULL,
  `id_beca` int DEFAULT NULL,
  `meses_beca` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `total_cuotas` decimal(10,2) NOT NULL,
  `total_material` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_general` decimal(10,2) NOT NULL,
  `cuotas` int NOT NULL DEFAULT '10',
  `descuento_aplicado` decimal(5,2) NOT NULL,
  `fecha_creacion` date NOT NULL DEFAULT (curdate()),
  `observacion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estado_compromiso` enum('activo','concluido','cancelado','retirado') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_cambio_estado` date DEFAULT NULL,
  `observacion_estado` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_cambio_estado` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_compromiso_estudiante` (`id_estudiante`),
  KEY `fk_compromiso_beca` (`id_beca`),
  KEY `idx_compromiso_inscripcion` (`inscripcion_id`),
  KEY `idx_compromiso_estudiante_inscripcion` (`id_estudiante`,`inscripcion_id`),
  KEY `idx_estado_compromiso` (`estado_compromiso`),
  KEY `idx_estudiante_estado` (`id_estudiante`,`estado_compromiso`),
  CONSTRAINT `fk_compromiso_beca` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`),
  CONSTRAINT `fk_compromiso_estudiante` FOREIGN KEY (`id_estudiante`) REFERENCES `estudiantes` (`id`),
  CONSTRAINT `fk_compromiso_inscripcion` FOREIGN KEY (`inscripcion_id`) REFERENCES `inscripciones` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `compromiso_economico`
--

LOCK TABLES `compromiso_economico` WRITE;
/*!40000 ALTER TABLE `compromiso_economico` DISABLE KEYS */;
INSERT INTO `compromiso_economico` VALUES (1,1,1,1,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',5000.00,0.00,5000.00,10,0.10,'2025-12-28','Compromiso creado automáticamente con la inscripción','activo','2025-12-28',NULL,NULL),(2,2,2,1,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',5000.00,0.00,5000.00,10,0.10,'2025-12-28','Compromiso creado automáticamente con la inscripción','activo','2025-12-28',NULL,NULL);
/*!40000 ALTER TABLE `compromiso_economico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `consultas_comprobantes`
--

DROP TABLE IF EXISTS `consultas_comprobantes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `consultas_comprobantes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pago_id` int NOT NULL,
  `estudiante_id` int NOT NULL,
  `fecha_consulta` datetime DEFAULT CURRENT_TIMESTAMP,
  `ip_consulta` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `user_agent` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `pago_id` (`pago_id`),
  KEY `estudiante_id` (`estudiante_id`),
  CONSTRAINT `consultas_comprobantes_ibfk_1` FOREIGN KEY (`pago_id`) REFERENCES `pagos_realizados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `consultas_comprobantes_ibfk_2` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `consultas_comprobantes`
--

LOCK TABLES `consultas_comprobantes` WRITE;
/*!40000 ALTER TABLE `consultas_comprobantes` DISABLE KEYS */;
/*!40000 ALTER TABLE `consultas_comprobantes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `curso`
--

DROP TABLE IF EXISTS `curso`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `curso` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nivel_id` int NOT NULL,
  `nombre` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `curso_ibfk_1` (`nivel_id`),
  CONSTRAINT `curso_ibfk_1` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curso`
--

LOCK TABLES `curso` WRITE;
/*!40000 ALTER TABLE `curso` DISABLE KEYS */;
INSERT INTO `curso` VALUES (1,1,'CURSO PRIMER NIVEL',NULL),(2,2,'CURSO SEGUNDO NIVEL',NULL);
/*!40000 ALTER TABLE `curso` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `estados_estudiante`
--

DROP TABLE IF EXISTS `estados_estudiante`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `estados_estudiante` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estados_estudiante`
--

LOCK TABLES `estados_estudiante` WRITE;
/*!40000 ALTER TABLE `estados_estudiante` DISABLE KEYS */;
INSERT INTO `estados_estudiante` VALUES (1,'Activo','Estudiante activo en el sistema'),(2,'Inactivo','Estudiante inactivo'),(3,'Egresado','Estudiante que ha egresado'),(4,'Retirado','Estudiante retirado del sistema');
/*!40000 ALTER TABLE `estados_estudiante` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `estudiantes`
--

DROP TABLE IF EXISTS `estudiantes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `estudiantes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `apellido_paterno` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `apellido_materno` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_estudiante` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `fecha_nacimiento` date DEFAULT NULL,
  `lugar_nacimiento` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `genero` enum('masculino','femenino') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `direccion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_padre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `apellido_padre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_padre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `tipo_ci_padre` enum('ci','extranjero','ci_extension') COLLATE utf8mb4_general_ci DEFAULT 'ci',
  `extension_ci_padre` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_madre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `apellido_madre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_madre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `tipo_ci_madre` enum('ci','extranjero','ci_extension') COLLATE utf8mb4_general_ci DEFAULT 'ci',
  `extension_ci_madre` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_domicilio_padre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_oficina_padre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_domicilio_madre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_oficina_madre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `estado_id` int DEFAULT '1',
  `codigo_estudiante` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `profesion_padre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lugar_trabajo_padre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `profesion_madre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lugar_trabajo_madre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_autorizado1` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_autorizado1` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_autorizado2` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_autorizado2` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `alergias` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `vacunas` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `seguro_medico` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ci_estudiante` (`ci_estudiante`),
  UNIQUE KEY `codigo_estudiante` (`codigo_estudiante`),
  KEY `estado_id` (`estado_id`),
  CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`estado_id`) REFERENCES `estados_estudiante` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estudiantes`
--

LOCK TABLES `estudiantes` WRITE;
/*!40000 ALTER TABLE `estudiantes` DISABLE KEYS */;
INSERT INTO `estudiantes` VALUES (1,'Mariana','Rodríguez','Pérez','5320024','2015-09-14','Pando','masculino','Av. Rodríguez #191','Alizon','García','7976730','ci',NULL,'Victor','González','2715945','ci',NULL,'6423198','4685964','9981385','5652441','2025-12-28 15:41:55',1,'EST5320024','Abogado','Universidad Mayor','Ingeniero','Ministerio de Educación','Miguel Ramírez','5044451','Cristian López','5006088','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(2,'Alizon','Rodríguez','Martínez','9156849','2015-08-12','Tarija','femenino','Av. Martínez #195','Elena','Sánchez','3645945','ci',NULL,'Lizeth','Ramírez','1082307','ci',NULL,'9433723','2224813','9786680','9552009','2025-12-28 17:13:11',1,'EST9156849','Médico','Hospital Central','Abogado','Hospital Central','Analia Martínez','5674008','Elena González','3691867','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','CNS');
/*!40000 ALTER TABLE `estudiantes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ingresos`
--

DROP TABLE IF EXISTS `ingresos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ingresos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `monto` decimal(10,2) NOT NULL,
  `fecha` date NOT NULL,
  `tipo` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estudiante_id` int DEFAULT NULL,
  `forma_pago` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `numero_comprobante` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nit_ci` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `rubro` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `detalle` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_registro` int DEFAULT NULL,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  CONSTRAINT `ingresos_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ingresos`
--

LOCK TABLES `ingresos` WRITE;
/*!40000 ALTER TABLE `ingresos` DISABLE KEYS */;
INSERT INTO `ingresos` VALUES (1,450.00,'2025-12-28','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 450 - 2025-12-28',NULL,NULL),(2,100.00,'2025-12-28','servicios_estudiante',NULL,1,'efectivo','0000','00000','servicios_estudiante','servicio:2',NULL,NULL),(3,100.00,'2025-12-28','servicios_estudiante',NULL,1,'efectivo','09090','675675','servicios_estudiante','servicio:1',NULL,NULL),(4,450.00,'2025-12-28','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de marzo - Cuota: Bs 450 - 2025-12-28',NULL,NULL),(5,450.00,'2025-12-28','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de abril - Cuota: Bs 450 - 2025-12-28',NULL,NULL);
/*!40000 ALTER TABLE `ingresos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inscripciones`
--

DROP TABLE IF EXISTS `inscripciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inscripciones` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `codigo_estudiante` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nivel_id` int DEFAULT NULL,
  `curso_id` int DEFAULT NULL,
  `bloque_id` int DEFAULT NULL,
  `turno` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_inscripcion` date DEFAULT NULL,
  `id_beca` int DEFAULT NULL,
  `meses_beca` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estado` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `gestion_academica` year DEFAULT '2025',
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  KEY `nivel_id` (`nivel_id`),
  KEY `curso_id` (`curso_id`),
  KEY `bloque_id` (`bloque_id`),
  KEY `id_beca` (`id_beca`),
  CONSTRAINT `inscripciones_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`),
  CONSTRAINT `inscripciones_ibfk_5` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`),
  CONSTRAINT `inscripciones_ibfk_6` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`) ON DELETE CASCADE,
  CONSTRAINT `inscripciones_ibfk_7` FOREIGN KEY (`curso_id`) REFERENCES `curso` (`id`) ON DELETE CASCADE,
  CONSTRAINT `inscripciones_ibfk_8` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inscripciones`
--

LOCK TABLES `inscripciones` WRITE;
/*!40000 ALTER TABLE `inscripciones` DISABLE KEYS */;
INSERT INTO `inscripciones` VALUES (1,1,NULL,1,1,1,'mañana','2025-02-03',1,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-12-28 15:52:37','2025-12-28 15:52:37',2025),(2,2,NULL,1,1,1,'mañana','2025-12-28',1,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-12-28 17:53:32','2025-12-28 17:53:32',2025);
/*!40000 ALTER TABLE `inscripciones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nivel`
--

DROP TABLE IF EXISTS `nivel`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nivel` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bloque_id` int NOT NULL,
  `nombre` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `meses` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
  PRIMARY KEY (`id`),
  KEY `nivel_ibfk_1` (`bloque_id`),
  CONSTRAINT `nivel_ibfk_1` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`) ON DELETE CASCADE,
  CONSTRAINT `nivel_chk_1` CHECK (json_valid(`meses`))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nivel`
--

LOCK TABLES `nivel` WRITE;
/*!40000 ALTER TABLE `nivel` DISABLE KEYS */;
INSERT INTO `nivel` VALUES (1,1,'PRIMER NIVEL','DE FEBRERO A NOVIEMBRE 15',5000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\"]'),(2,1,'SEGUNDO NIVEL','N A N',4000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\"]');
/*!40000 ALTER TABLE `nivel` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pagos_mensuales`
--

DROP TABLE IF EXISTS `pagos_mensuales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pagos_mensuales` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_compromiso` int NOT NULL,
  `mes` int NOT NULL COMMENT 'Número del mes (1-12)',
  `anio` int NOT NULL,
  `nombre_mes` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT 'Nombre del mes en español',
  `tiene_beca` tinyint(1) DEFAULT '0',
  `porcentaje_beca` decimal(5,2) DEFAULT '0.00',
  `monto_base` decimal(10,2) NOT NULL DEFAULT '0.00',
  `monto_descuento` decimal(10,2) DEFAULT '0.00',
  `monto_esperado` decimal(10,2) NOT NULL DEFAULT '0.00',
  `monto_pagado` decimal(10,2) DEFAULT '0.00',
  `monto_pendiente` decimal(10,2) DEFAULT '0.00',
  `fecha_vencimiento` date DEFAULT NULL,
  `estado` enum('pendiente','parcial','pagado','vencido') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'pendiente',
  `fecha_creacion` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `idx_compromiso` (`id_compromiso`),
  KEY `idx_mes_anio` (`mes`,`anio`),
  KEY `idx_estado` (`estado`),
  KEY `idx_pagos_anio_mes` (`anio`,`mes`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_mensuales`
--

LOCK TABLES `pagos_mensuales` WRITE;
/*!40000 ALTER TABLE `pagos_mensuales` DISABLE KEYS */;
INSERT INTO `pagos_mensuales` VALUES (1,1,2,2025,'Febrero',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-02-15','pagado','2025-12-28 19:52:37','2025-12-28 20:16:28',NULL),(2,1,3,2025,'Marzo',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-03-15','pagado','2025-12-28 19:52:37','2025-12-28 21:46:20',NULL),(3,1,4,2025,'Abril',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-04-15','pagado','2025-12-28 19:52:37','2025-12-28 21:52:51',NULL),(4,1,5,2025,'Mayo',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-05-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(5,1,6,2025,'Junio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-06-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(6,1,7,2025,'Julio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-07-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(7,1,8,2025,'Agosto',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-08-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(8,1,9,2025,'Septiembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-09-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(9,1,10,2025,'Octubre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-10-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(10,1,11,2025,'Noviembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-11-15','pendiente','2025-12-28 19:52:37','2025-12-28 19:52:37',NULL),(11,2,2,2025,'Febrero',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-02-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(12,2,3,2025,'Marzo',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-03-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(13,2,4,2025,'Abril',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-04-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(14,2,5,2025,'Mayo',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-05-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(15,2,6,2025,'Junio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-06-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(16,2,7,2025,'Julio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-07-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(17,2,8,2025,'Agosto',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-08-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(18,2,9,2025,'Septiembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-09-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(19,2,10,2025,'Octubre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-10-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL),(20,2,11,2025,'Noviembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-11-15','pendiente','2025-12-28 21:53:32','2025-12-28 21:53:32',NULL);
/*!40000 ALTER TABLE `pagos_mensuales` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pagos_realizados`
--

DROP TABLE IF EXISTS `pagos_realizados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pagos_realizados` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_compromiso` int NOT NULL,
  `fecha_pago` date NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `tipo_pago` enum('cuota','material','ambos') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `detalle` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `observacion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'ninguna observación',
  `mes` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `anio` int DEFAULT NULL,
  `forma_pago` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `numero_comprobante` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Número de factura o recibo',
  `nit_ci` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'NIT o CI del pagador',
  `pdf_original` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Ruta del PDF generado automáticamente',
  `pdf_firmado` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Ruta del PDF escaneado con firma',
  `fecha_subida_firmado` datetime DEFAULT NULL COMMENT 'Fecha cuando se subió el comprobante firmado',
  `subido_por` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Usuario que subió el comprobante firmado',
  PRIMARY KEY (`id`),
  KEY `fk_pago_compromiso` (`id_compromiso`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_realizados`
--

LOCK TABLES `pagos_realizados` WRITE;
/*!40000 ALTER TABLE `pagos_realizados` DISABLE KEYS */;
INSERT INTO `pagos_realizados` VALUES (1,1,'2025-12-28',450.00,'cuota','Pago de febrero - Cuota: Bs 450 - 2025-12-28','Pago de febrero','febrero',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,'2025-12-28',450.00,'cuota','Pago de marzo - Cuota: Bs 450 - 2025-12-28','Pago de marzo','marzo',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,'2025-12-28',450.00,'cuota','Pago de abril - Cuota: Bs 450 - 2025-12-28','Pago de abril','abril',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `pagos_realizados` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'Administrador'),(5,'Cajero'),(3,'Director'),(4,'Secretaria'),(2,'Tienda');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `servicios`
--

DROP TABLE IF EXISTS `servicios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `servicios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_servicio_descripcion` (`descripcion`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `servicios`
--

LOCK TABLES `servicios` WRITE;
/*!40000 ALTER TABLE `servicios` DISABLE KEYS */;
INSERT INTO `servicios` VALUES (1,'APOYO ESCOLAR','2025-12-28 15:44:38');
/*!40000 ALTER TABLE `servicios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `servicios_estudiante`
--

DROP TABLE IF EXISTS `servicios_estudiante`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `servicios_estudiante` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `servicio_id` int NOT NULL,
  `anio` int NOT NULL,
  `mes_inicio` tinyint NOT NULL,
  `mes_fin` tinyint NOT NULL,
  `meses_total` int GENERATED ALWAYS AS (((`mes_fin` - `mes_inicio`) + 1)) STORED,
  `monto_mensual` decimal(10,2) NOT NULL,
  `monto_total` decimal(10,2) GENERATED ALWAYS AS ((`monto_mensual` * ((`mes_fin` - `mes_inicio`) + 1))) STORED,
  `monto_pagado` decimal(10,2) NOT NULL DEFAULT '0.00',
  `saldo_pendiente` decimal(10,2) NOT NULL DEFAULT '0.00',
  `estado` enum('activo','anulado','concluido') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  `fecha_anulacion` datetime DEFAULT NULL,
  `motivo_anulacion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_estudiante` (`estudiante_id`),
  KEY `idx_servicio` (`servicio_id`),
  CONSTRAINT `fk_se_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_se_servicio` FOREIGN KEY (`servicio_id`) REFERENCES `servicios` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_mes_valido` CHECK (((`mes_inicio` between 1 and 12) and (`mes_fin` between 1 and 12) and (`mes_fin` >= `mes_inicio`)))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `servicios_estudiante`
--

LOCK TABLES `servicios_estudiante` WRITE;
/*!40000 ALTER TABLE `servicios_estudiante` DISABLE KEYS */;
INSERT INTO `servicios_estudiante` (`id`, `estudiante_id`, `servicio_id`, `anio`, `mes_inicio`, `mes_fin`, `monto_mensual`, `monto_pagado`, `saldo_pendiente`, `estado`, `fecha_creacion`, `fecha_anulacion`, `motivo_anulacion`) VALUES (1,1,1,2025,11,11,100.00,0.00,100.00,'activo','2025-12-28 16:17:54',NULL,NULL),(2,1,1,2025,10,10,100.00,0.00,100.00,'activo','2025-12-28 16:17:54',NULL,NULL);
/*!40000 ALTER TABLE `servicios_estudiante` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `nombre_completo` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `rol_id` int NOT NULL,
  `correo` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reset_token` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reset_expires` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario` (`usuario`),
  KEY `rol_id` (`rol_id`),
  KEY `idx_usuarios_correo` (`correo`),
  KEY `idx_usuarios_reset_token` (`reset_token`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'admin','$2b$10$rDrBACZJV4AkUBhl5o96wehhkSBJqj1G5Lf6qjMvjZp9Oyo5cCHau','Administrador del Sistema - 2025',1,'wch21chw@gmail.com',NULL,NULL),(3,'secre','$2b$10$rtP2vaEQCLG4h/aramMnAuUV8UJGRrlZRlAGSUDKqFVTAu5OvDJqW','Secretaria Academica',4,'vigiba4520@nyfhk.com',NULL,NULL),(4,'director','$2b$10$S9D4D5ZymaWJHlUQqplvrucbZPSxLhaMEOe7t1WZlmFCJXvZaje3K','Director Academico',3,NULL,NULL,NULL),(5,'caja','$2b$10$lkY6jlnl79khy.ij5fevc.Uyh4Tx6LX21xQWsAB2quz8V/pUf343.','Cajero Academico',5,NULL,NULL,NULL),(6,'caja2','$2b$10$7t17z5kFTh8vWIr/sa.BKOQqO7uocVLRljWBtgulGQxl99jM7Hcii','cajero 2',5,'sin@gmail.com',NULL,NULL);
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vista_inscripciones_resumen`
--

DROP TABLE IF EXISTS `vista_inscripciones_resumen`;
/*!50001 DROP VIEW IF EXISTS `vista_inscripciones_resumen`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_inscripciones_resumen` AS SELECT 
 1 AS `inscripcion_id`,
 1 AS `anio`,
 1 AS `estudiante_id`,
 1 AS `nombre`,
 1 AS `apellido_paterno`,
 1 AS `apellido_materno`,
 1 AS `nivel_id`,
 1 AS `nivel_nombre`,
 1 AS `curso_id`,
 1 AS `curso_nombre`,
 1 AS `bloque_id`,
 1 AS `bloque_nombre`,
 1 AS `turno`,
 1 AS `estado`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `vista_inscripciones_resumen`
--

/*!50001 DROP VIEW IF EXISTS `vista_inscripciones_resumen`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_inscripciones_resumen` AS select `i`.`id` AS `inscripcion_id`,`i`.`gestion_academica` AS `anio`,`e`.`id` AS `estudiante_id`,`e`.`nombre` AS `nombre`,`e`.`apellido_paterno` AS `apellido_paterno`,`e`.`apellido_materno` AS `apellido_materno`,`i`.`nivel_id` AS `nivel_id`,`n`.`nombre` AS `nivel_nombre`,`i`.`curso_id` AS `curso_id`,`c`.`nombre` AS `curso_nombre`,`i`.`bloque_id` AS `bloque_id`,`b`.`descripcion` AS `bloque_nombre`,`i`.`turno` AS `turno`,`i`.`estado` AS `estado` from ((((`inscripciones` `i` join `estudiantes` `e` on((`e`.`id` = `i`.`estudiante_id`))) left join `nivel` `n` on((`n`.`id` = `i`.`nivel_id`))) left join `curso` `c` on((`c`.`id` = `i`.`curso_id`))) left join `bloque` `b` on((`b`.`id` = `i`.`bloque_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-29 10:41:02
