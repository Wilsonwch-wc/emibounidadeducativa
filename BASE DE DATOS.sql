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
-- Table structure for table `almacenes`
--

DROP TABLE IF EXISTS `almacenes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `almacenes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ubicacion` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `responsable` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_creacion` date DEFAULT (curdate()),
  `estado` enum('activo','inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'activo',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `almacenes`
--

LOCK TABLES `almacenes` WRITE;
/*!40000 ALTER TABLE `almacenes` DISABLE KEYS */;
INSERT INTO `almacenes` VALUES (1,'ALMACEN DE TIENDA','VENTAS',NULL,NULL,'2025-10-22','activo'),(2,'ALMACEN DE UNIFORMES','UNIFORME ESCOLAR',NULL,NULL,'2025-10-23','activo');
/*!40000 ALTER TABLE `almacenes` ENABLE KEYS */;
UNLOCK TABLES;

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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `becas`
--

LOCK TABLES `becas` WRITE;
/*!40000 ALTER TABLE `becas` DISABLE KEYS */;
INSERT INTO `becas` VALUES (1,'Beca salud',20.00,'porcentaje','activo','2025-10-23 08:45:59'),(2,'Beca Asistencia',10.00,'porcentaje','activo','2025-10-23 08:46:27'),(3,'Beca Excelencia',50.00,'porcentaje','activo','2025-10-23 08:46:46');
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
INSERT INTO `bloque` VALUES (1,'BLOQUE PRIMARIA');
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
INSERT INTO `compromiso_economico` VALUES (1,1,1,2,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',5000.00,0.00,5000.00,10,0.10,'2025-10-27','Compromiso creado automáticamente con la inscripción','activo','2025-10-27',NULL,NULL),(2,4,2,2,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',5000.00,0.00,5000.00,10,0.10,'2025-11-05','Compromiso creado automáticamente con la inscripción','activo','2025-11-05',NULL,NULL);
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
-- Table structure for table `cuentas`
--

DROP TABLE IF EXISTS `cuentas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cuentas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `tipo` enum('ingreso','egreso') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cuentas`
--

LOCK TABLES `cuentas` WRITE;
/*!40000 ALTER TABLE `cuentas` DISABLE KEYS */;
/*!40000 ALTER TABLE `cuentas` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curso`
--

LOCK TABLES `curso` WRITE;
/*!40000 ALTER TABLE `curso` DISABLE KEYS */;
INSERT INTO `curso` VALUES (1,1,'CURSO KINDER',NULL);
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
  `nombre_madre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `apellido_madre` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_madre` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estudiantes`
--

LOCK TABLES `estudiantes` WRITE;
/*!40000 ALTER TABLE `estudiantes` DISABLE KEYS */;
INSERT INTO `estudiantes` VALUES (1,'Elena','González','Cruz','4788871','2014-05-08','Tarija','femenino','Av. Cruz #178','Miguel','Sánchez','4911406','Luis','López','6635477','3214342','4279688','4525601','4596687','2025-10-27 09:32:05',1,'EST4788871','Abogado','Ministerio de Educación','Profesor','Banco Nacional','Pedro Cruz','5107523','Miguel Cruz','7764163','Ninguna alergia conocida','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(2,'Maria Elena','Flores','Pérez','4279288','2011-11-11','Oruro','femenino','Av. García #133','Juan','Martínez','3243653','Luis','Flores','4951136','1663233','1296528','3041645','6046326','2025-10-30 11:14:26',1,'EST4279288','Comerciante','YPFB','Contador','Ministerio de Educación','Rosa Martínez','4489240','Carmen Martínez','6736133','Ninguna alergia conocida','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(3,'María','Ramírez','González','4844679','2016-09-07','Cochabamba','masculino','Av. Martínez #501','Ana','López','8116802','Juan','García','5663193','2508343','9633118','5887503','7303037','2025-11-05 22:02:42',1,'EST4844679','Técnico','YPFB','Abogado','Universidad Mayor','Elena Ramírez','2789791','Carlos Martínez','7266893','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(4,'Carmen','Ramírez','Rodríguez','7314507','2017-09-25','Sucre','femenino','Av. Ramírez #188','Elena','González','5344004','Miguel','Rodríguez','4946889','5584449','3134437','5206440','3596703','2025-11-05 22:02:54',1,'EST7314507','Técnico','ENDE','Técnico','Banco Nacional','Carmen Martínez','7736037','Ana García','1358206','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','CNS'),(5,'Pedro','Ramírez','Pérez','5491772','2013-04-12','Tarija','femenino','Av. Cruz #146','Elena','Rodríguez','4419325','Luis','Ramírez','8346486','7705663','2411428','7833200','6436659','2025-11-06 11:03:59',1,'EST5491772','Técnico','Banco Nacional','Médico','Hospital Central','Rosa López','7321808','Elena Pérez','2529911','Ninguna alergia conocida','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado');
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
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ingresos`
--

LOCK TABLES `ingresos` WRITE;
/*!40000 ALTER TABLE `ingresos` DISABLE KEYS */;
INSERT INTO `ingresos` VALUES (1,4.00,'2025-10-22','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: CHETOS (Cantidad: 1)',2,'Compra realizada el 22/10/2025, 19:12:45 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 1 - Total: Bs 4.00 - Pagado con: Efectivo'),(2,4.00,'2025-10-22','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: CHETOS (Cantidad: 1)',2,'Compra realizada el 22/10/2025, 19:14:11 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 1 - Total: Bs 4.00 - Pagado con: Efectivo'),(3,12.00,'2025-10-23','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: CHETOS (Cantidad: 3)',2,'Compra realizada el 23/10/2025, 11:07:04 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 3 - Total: Bs 12.00 - Pagado con: Efectivo'),(4,450.00,'2025-10-27','academico',NULL,1,'QR',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 450 - 2025-10-27',NULL,NULL),(5,450.00,'2025-10-27','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de marzo - Cuota: Bs 450 - 2025-10-27',NULL,NULL),(6,450.00,'2025-10-30','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de abril - Cuota: Bs 450 - 2025-10-30',NULL,NULL),(7,450.00,'2025-10-30','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de mayo - Cuota: Bs 450 - 2025-10-30',NULL,NULL),(8,450.00,'2025-10-30','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de junio - Cuota: Bs 450 - 2025-10-30',NULL,NULL),(9,300.00,'2025-10-30','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de julio - Cuota: Bs 300 - 2025-10-30',NULL,NULL),(10,150.00,'2025-11-07','academico',NULL,1,'Efectivo',NULL,NULL,'cuotas_material','Pago de julio - Cuota: Bs 150 - 2025-11-07',NULL,NULL);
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
INSERT INTO `inscripciones` VALUES (1,1,NULL,1,1,1,'mañana','2025-10-27',2,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-10-27 10:27:20','2025-10-27 10:27:20',2025),(2,4,NULL,1,1,1,'tarde','2025-11-06',2,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-11-05 22:03:29','2025-11-05 22:03:29',2025);
/*!40000 ALTER TABLE `inscripciones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lotes_productos`
--

DROP TABLE IF EXISTS `lotes_productos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lotes_productos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `producto_id` int NOT NULL,
  `codigo_lote` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `titulo_lote` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `imagen_lote` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio_compra` decimal(10,2) NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `stock_inicial` int NOT NULL DEFAULT '0',
  `stock_actual` int NOT NULL DEFAULT '0',
  `fecha_vencimiento` date DEFAULT NULL,
  `fecha_ingreso` date DEFAULT (curdate()),
  `proveedor` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `estado` enum('activo','agotado','vencido','inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_lote_producto` (`producto_id`),
  KEY `idx_codigo_lote` (`codigo_lote`),
  KEY `idx_fecha_vencimiento` (`fecha_vencimiento`),
  KEY `idx_estado` (`estado`),
  KEY `idx_producto_estado` (`producto_id`,`estado`),
  KEY `idx_fecha_ingreso` (`fecha_ingreso`),
  KEY `idx_proveedor` (`proveedor`),
  CONSTRAINT `fk_lote_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lotes_productos`
--

LOCK TABLES `lotes_productos` WRITE;
/*!40000 ALTER TABLE `lotes_productos` DISABLE KEYS */;
INSERT INTO `lotes_productos` VALUES (1,1,'CHETOS QUESO',NULL,NULL,2.50,3.00,100,100,'2025-11-23','2025-10-22','CHETOS','Lote inicial creado automáticamente','activo','2025-10-22 18:55:26','2025-10-22 18:55:26'),(2,2,'COC203','CHETOS','imagen-1761173978519-871522235.png',2.50,3.00,100,100,'2025-11-22','2025-10-22','CHETOS','Lote inicial creado automáticamente','activo','2025-10-22 18:59:38','2025-10-22 18:59:38'),(3,2,'COC204','CHETOS','imagen-1761173978519-871522235.png',3.00,4.00,50,50,'2025-12-14','2025-10-22','CHETOS',NULL,'activo','2025-10-22 19:01:26','2025-10-22 19:01:26'),(4,2,'COC205','CHETOS PICANTES','imagen_lote-1761174385773-700835124.png',3.00,4.00,20,15,'2025-11-28','2025-10-22','CHETOS',NULL,'activo','2025-10-22 19:06:25','2025-10-23 11:07:04'),(5,3,'PEPSI00',NULL,'imagen-1761231680530-333645713.png',3.00,4.00,60,60,'2025-11-23','2025-10-23','PEPSI','Lote inicial creado automáticamente','activo','2025-10-23 11:01:20','2025-10-23 11:02:12'),(6,3,'PEPSI01',NULL,'imagen-1761231680530-333645713.png',3.50,4.50,35,35,'2025-11-29','2025-10-23','PEPSI',NULL,'activo','2025-10-23 11:02:04','2025-10-23 11:05:32'),(7,4,'CAM00','Camisa L','imagen-1761234108948-489404095.png',40.00,50.00,25,25,NULL,'2025-10-23','MAYORISTA','Lote inicial creado automáticamente','activo','2025-10-23 11:41:48','2025-10-23 11:41:48'),(8,4,'CAM01','POLERA TALLA L','imagen_lote-1761234146464-896232246.png',45.00,50.00,100,100,NULL,'2025-10-23','MAYORISTA',NULL,'activo','2025-10-23 11:42:26','2025-10-23 11:42:26');
/*!40000 ALTER TABLE `lotes_productos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `movimientos_stock`
--

DROP TABLE IF EXISTS `movimientos_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `movimientos_stock` (
  `id` int NOT NULL AUTO_INCREMENT,
  `lote_id` int NOT NULL,
  `tipo_movimiento` enum('entrada','salida','ajuste','transferencia') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `cantidad` int NOT NULL,
  `stock_anterior` int NOT NULL,
  `stock_nuevo` int NOT NULL,
  `motivo` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_id` int DEFAULT NULL,
  `fecha_movimiento` datetime DEFAULT CURRENT_TIMESTAMP,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `fk_movimiento_lote` (`lote_id`),
  KEY `fk_movimiento_usuario` (`usuario_id`),
  KEY `idx_tipo_movimiento` (`tipo_movimiento`),
  KEY `idx_fecha_movimiento` (`fecha_movimiento`),
  CONSTRAINT `fk_movimiento_lote` FOREIGN KEY (`lote_id`) REFERENCES `lotes_productos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_movimiento_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `movimientos_stock`
--

LOCK TABLES `movimientos_stock` WRITE;
/*!40000 ALTER TABLE `movimientos_stock` DISABLE KEYS */;
INSERT INTO `movimientos_stock` VALUES (1,1,'entrada',100,0,100,'Creación automática de primer lote',1,'2025-10-22 18:55:26',NULL),(2,2,'entrada',100,0,100,'Creación automática de primer lote',1,'2025-10-22 18:59:38',NULL),(3,3,'entrada',50,0,50,'Creación de nuevo lote',1,'2025-10-22 19:01:26',NULL),(4,4,'entrada',20,0,20,'Creación de nuevo lote',1,'2025-10-22 19:06:25',NULL),(5,4,'salida',1,20,19,'Actualización automática de stock',NULL,'2025-10-22 19:12:45',NULL),(6,4,'salida',1,20,19,'Venta de producto',2,'2025-10-22 19:12:45',NULL),(7,4,'salida',1,19,18,'Actualización automática de stock',NULL,'2025-10-22 19:14:11',NULL),(8,4,'salida',1,19,18,'Venta de producto',2,'2025-10-22 19:14:11',NULL),(9,5,'entrada',50,0,50,'Creación automática de primer lote',1,'2025-10-23 11:01:20',NULL),(10,6,'entrada',30,0,30,'Creación de nuevo lote',1,'2025-10-23 11:02:04',NULL),(11,5,'entrada',10,50,60,'Actualización automática de stock',NULL,'2025-10-23 11:02:12',NULL),(12,5,'entrada',10,50,60,'Actualización manual de stock',1,'2025-10-23 11:02:13',NULL),(13,6,'entrada',5,30,35,'Actualización automática de stock',NULL,'2025-10-23 11:05:32',NULL),(14,6,'entrada',5,30,35,'Actualización manual de stock',1,'2025-10-23 11:05:32',NULL),(15,4,'salida',3,18,15,'Actualización automática de stock',NULL,'2025-10-23 11:07:04',NULL),(16,4,'salida',3,18,15,'Venta de producto',2,'2025-10-23 11:07:04',NULL),(17,7,'entrada',25,0,25,'Creación automática de primer lote',1,'2025-10-23 11:41:48',NULL),(18,8,'entrada',100,0,100,'Creación de nuevo lote',1,'2025-10-23 11:42:26',NULL);
/*!40000 ALTER TABLE `movimientos_stock` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nivel`
--

LOCK TABLES `nivel` WRITE;
/*!40000 ALTER TABLE `nivel` DISABLE KEYS */;
INSERT INTO `nivel` VALUES (1,1,'KINDER','CLASES',5000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\"]');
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
  KEY `idx_estado` (`estado`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_mensuales`
--

LOCK TABLES `pagos_mensuales` WRITE;
/*!40000 ALTER TABLE `pagos_mensuales` DISABLE KEYS */;
INSERT INTO `pagos_mensuales` VALUES (1,1,2,2025,'Febrero',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-02-15','pagado','2025-10-27 14:27:21','2025-10-27 14:28:01',NULL),(2,1,3,2025,'Marzo',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-03-15','pagado','2025-10-27 14:27:21','2025-10-27 14:39:33',NULL),(3,1,4,2025,'Abril',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-04-15','pagado','2025-10-27 14:27:21','2025-10-30 15:18:28',NULL),(4,1,5,2025,'Mayo',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-05-15','pagado','2025-10-27 14:27:21','2025-10-30 15:18:28',NULL),(5,1,6,2025,'Junio',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-06-15','pagado','2025-10-27 14:27:21','2025-10-30 15:18:28',NULL),(6,1,7,2025,'Julio',1,10.00,500.00,50.00,450.00,450.00,450.00,'2025-07-15','pagado','2025-10-27 14:27:21','2025-11-07 15:00:43',NULL),(7,1,8,2025,'Agosto',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-08-15','pendiente','2025-10-27 14:27:21','2025-10-27 14:27:21',NULL),(8,1,9,2025,'Septiembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-09-15','pendiente','2025-10-27 14:27:21','2025-10-27 14:27:21',NULL),(9,1,10,2025,'Octubre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-10-15','pendiente','2025-10-27 14:27:21','2025-10-27 14:27:21',NULL),(10,1,11,2025,'Noviembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-11-15','pendiente','2025-10-27 14:27:21','2025-10-27 14:27:21',NULL),(11,2,2,2025,'Febrero',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-02-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(12,2,3,2025,'Marzo',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-03-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(13,2,4,2025,'Abril',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-04-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(14,2,5,2025,'Mayo',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-05-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(15,2,6,2025,'Junio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-06-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(16,2,7,2025,'Julio',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-07-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(17,2,8,2025,'Agosto',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-08-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(18,2,9,2025,'Septiembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-09-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(19,2,10,2025,'Octubre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-10-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL),(20,2,11,2025,'Noviembre',1,10.00,500.00,50.00,450.00,0.00,450.00,'2025-11-15','pendiente','2025-11-06 02:03:29','2025-11-06 02:03:29',NULL);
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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_realizados`
--

LOCK TABLES `pagos_realizados` WRITE;
/*!40000 ALTER TABLE `pagos_realizados` DISABLE KEYS */;
INSERT INTO `pagos_realizados` VALUES (1,1,'2025-10-27',450.00,'cuota','Pago de febrero - Cuota: Bs 450 - 2025-10-27','Pago de febrero','febrero',2025,'QR',NULL,NULL,NULL,'comprobante-1-1761576365916-final.pdf','2025-10-27 10:46:05','admin'),(2,1,'2025-10-27',450.00,'cuota','Pago de marzo - Cuota: Bs 450 - 2025-10-27','Pago de marzo','marzo',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,'2025-10-30',450.00,'cuota','Pago de abril - Cuota: Bs 450 - 2025-10-30','Pago de abril','abril',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(4,1,'2025-10-30',450.00,'cuota','Pago de mayo - Cuota: Bs 450 - 2025-10-30','Pago de mayo','mayo',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(5,1,'2025-10-30',450.00,'cuota','Pago de junio - Cuota: Bs 450 - 2025-10-30','Pago de junio','junio',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(6,1,'2025-10-30',300.00,'cuota','Pago de julio - Cuota: Bs 300 - 2025-10-30','Pago de julio','julio',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(7,1,'2025-11-07',150.00,'cuota','Pago de julio - Cuota: Bs 150 - 2025-11-07','Pago de julio','julio',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `pagos_realizados` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `productos`
--

DROP TABLE IF EXISTS `productos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `productos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `almacen_id` int NOT NULL,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `unidad` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `categoria` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `tipo_producto` enum('perecedero','no_perecedero') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'perecedero',
  `fecha_registro` date DEFAULT (curdate()),
  `imagen` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_vencimiento` date DEFAULT NULL,
  `dias_alerta_vencimiento` int DEFAULT '10',
  `codigo` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `proveedor` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio_salida` decimal(10,2) DEFAULT '0.00',
  `vendible` tinyint(1) DEFAULT '1',
  `stock_inicial` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `almacen_id` (`almacen_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productos`
--

LOCK TABLES `productos` WRITE;
/*!40000 ALTER TABLE `productos` DISABLE KEYS */;
INSERT INTO `productos` VALUES (1,1,'CHETOS','SABER A QUESO',2.50,100,'unidad','alimentos','perecedero','2025-10-22','imagen-1761173726648-524189263.png','2025-11-23',7,'CHETOS QUESO','CHETOS',3.00,0,100),(2,1,'CHETOS','SABOR A QUESO',2.50,165,'unidad','alimentos','perecedero','2025-10-22','imagen-1761173978519-871522235.png','2025-11-22',7,'COC203','CHETOS',3.00,1,100),(3,1,'Mini Pepsi','Mini pepsi de 300 ml',3.00,95,'ml','bebidas','perecedero','2025-10-23','imagen-1761231680530-333645713.png','2025-11-23',15,'PEPSI00','PEPSI',4.00,1,50),(4,2,'Camisa L','Camisa de talla L',40.00,25,'unidad','ropa','no_perecedero','2025-10-23','imagen-1761234108948-489404095.png',NULL,10,'CAM00','MAYORISTA',50.00,1,25);
/*!40000 ALTER TABLE `productos` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `servicios`
--

LOCK TABLES `servicios` WRITE;
/*!40000 ALTER TABLE `servicios` DISABLE KEYS */;
INSERT INTO `servicios` VALUES (1,'APOYO ESCOLAR','2025-10-20 19:21:30'),(2,'Almuerzo','2025-10-20 19:34:23');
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
INSERT INTO `servicios_estudiante` (`id`, `estudiante_id`, `servicio_id`, `anio`, `mes_inicio`, `mes_fin`, `monto_mensual`, `monto_pagado`, `saldo_pendiente`, `estado`, `fecha_creacion`, `fecha_anulacion`, `motivo_anulacion`) VALUES (1,1,1,2025,11,11,300.00,0.00,300.00,'activo','2025-10-27 12:44:02',NULL,NULL),(2,1,1,2025,10,10,300.00,0.00,300.00,'activo','2025-10-27 12:44:02',NULL,NULL);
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'admin','123123','Administrador del Sistema',1,NULL,NULL,NULL),(2,'tienda','1234','encargado de vender',2,NULL,NULL,NULL),(3,'secre','46391e7b095e','Secretaria Academica',4,'vigiba4520@nyfhk.com',NULL,NULL),(4,'director','1234','Director Academico',3,NULL,NULL,NULL),(5,'caja','123123','Cajero Academico',5,'wch21chw@gmail.com',NULL,NULL);
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ventas`
--

DROP TABLE IF EXISTS `ventas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ventas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `producto_id` int NOT NULL,
  `lote_id` int DEFAULT NULL,
  `almacen_id` int NOT NULL,
  `cantidad` int NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `fecha` datetime DEFAULT CURRENT_TIMESTAMP,
  `forma_pago` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estudiante_id` int DEFAULT NULL,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `transaccion_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `producto_id` (`producto_id`),
  KEY `almacen_id` (`almacen_id`),
  KEY `idx_transaccion_id` (`transaccion_id`),
  KEY `fk_venta_lote` (`lote_id`),
  CONSTRAINT `fk_venta_lote` FOREIGN KEY (`lote_id`) REFERENCES `lotes_productos` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ventas`
--

LOCK TABLES `ventas` WRITE;
/*!40000 ALTER TABLE `ventas` DISABLE KEYS */;
INSERT INTO `ventas` VALUES (1,2,2,4,1,1,4.00,'2025-10-22 23:12:45','Efectivo',NULL,'Compra realizada el 22/10/2025, 19:12:45 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 1 - Total: Bs 4.00 - Pagado con: Efectivo','d847fec3-1dfd-49df-95a0-4f2198811c78'),(2,2,2,4,1,1,4.00,'2025-10-22 23:14:11','Efectivo',NULL,'Compra realizada el 22/10/2025, 19:14:11 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 1 - Total: Bs 4.00 - Pagado con: Efectivo','4ea575c7-d2e4-4650-ba73-8308d941d696'),(3,2,2,4,1,3,4.00,'2025-10-23 15:07:04','Efectivo',NULL,'Compra realizada el 23/10/2025, 11:07:04 - Producto: CHETOS PICANTES (Lote: COC205) - Cantidad: 3 - Total: Bs 12.00 - Pagado con: Efectivo','892fb1a7-557e-43e7-92a6-0466aec776af');
/*!40000 ALTER TABLE `ventas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vista_lotes_detalle`
--

DROP TABLE IF EXISTS `vista_lotes_detalle`;
/*!50001 DROP VIEW IF EXISTS `vista_lotes_detalle`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_lotes_detalle` AS SELECT 
 1 AS `id`,
 1 AS `producto_id`,
 1 AS `codigo_lote`,
 1 AS `precio_compra`,
 1 AS `precio_venta`,
 1 AS `stock_inicial`,
 1 AS `stock_actual`,
 1 AS `fecha_vencimiento`,
 1 AS `fecha_ingreso`,
 1 AS `proveedor`,
 1 AS `observaciones`,
 1 AS `estado`,
 1 AS `fecha_creacion`,
 1 AS `fecha_actualizacion`,
 1 AS `producto_nombre`,
 1 AS `producto_descripcion`,
 1 AS `categoria`,
 1 AS `unidad`,
 1 AS `almacen_nombre`,
 1 AS `dias_hasta_vencimiento`,
 1 AS `estado_vencimiento`,
 1 AS `valor_stock_compra`,
 1 AS `valor_stock_venta`,
 1 AS `ganancia_potencial`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_productos_stock`
--

DROP TABLE IF EXISTS `vista_productos_stock`;
/*!50001 DROP VIEW IF EXISTS `vista_productos_stock`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_productos_stock` AS SELECT 
 1 AS `id`,
 1 AS `almacen_id`,
 1 AS `nombre`,
 1 AS `descripcion`,
 1 AS `unidad`,
 1 AS `categoria`,
 1 AS `tipo_producto`,
 1 AS `fecha_registro`,
 1 AS `imagen`,
 1 AS `dias_alerta_vencimiento`,
 1 AS `vendible`,
 1 AS `almacen_nombre`,
 1 AS `stock_total`,
 1 AS `precio_venta_promedio`,
 1 AS `precio_compra_promedio`,
 1 AS `total_lotes`,
 1 AS `lotes_activos`,
 1 AS `lotes_agotados`,
 1 AS `lotes_vencidos`,
 1 AS `fecha_vencimiento_proxima`,
 1 AS `estado_stock`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `vista_lotes_detalle`
--

/*!50001 DROP VIEW IF EXISTS `vista_lotes_detalle`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_lotes_detalle` AS select `lp`.`id` AS `id`,`lp`.`producto_id` AS `producto_id`,`lp`.`codigo_lote` AS `codigo_lote`,`lp`.`precio_compra` AS `precio_compra`,`lp`.`precio_venta` AS `precio_venta`,`lp`.`stock_inicial` AS `stock_inicial`,`lp`.`stock_actual` AS `stock_actual`,`lp`.`fecha_vencimiento` AS `fecha_vencimiento`,`lp`.`fecha_ingreso` AS `fecha_ingreso`,`lp`.`proveedor` AS `proveedor`,`lp`.`observaciones` AS `observaciones`,`lp`.`estado` AS `estado`,`lp`.`fecha_creacion` AS `fecha_creacion`,`lp`.`fecha_actualizacion` AS `fecha_actualizacion`,`p`.`nombre` AS `producto_nombre`,`p`.`descripcion` AS `producto_descripcion`,`p`.`categoria` AS `categoria`,`p`.`unidad` AS `unidad`,`a`.`nombre` AS `almacen_nombre`,(case when (`lp`.`fecha_vencimiento` is not null) then (to_days(`lp`.`fecha_vencimiento`) - to_days(curdate())) else NULL end) AS `dias_hasta_vencimiento`,(case when (`lp`.`fecha_vencimiento` is null) then 'sin_vencimiento' when (`lp`.`fecha_vencimiento` < curdate()) then 'vencido' when (`lp`.`fecha_vencimiento` <= (curdate() + interval 7 day)) then 'por_vencer' when (`lp`.`fecha_vencimiento` <= (curdate() + interval 30 day)) then 'vencimiento_proximo' else 'vigente' end) AS `estado_vencimiento`,(`lp`.`stock_actual` * `lp`.`precio_compra`) AS `valor_stock_compra`,(`lp`.`stock_actual` * `lp`.`precio_venta`) AS `valor_stock_venta`,(`lp`.`stock_actual` * (`lp`.`precio_venta` - `lp`.`precio_compra`)) AS `ganancia_potencial` from ((`lotes_productos` `lp` join `productos` `p` on((`lp`.`producto_id` = `p`.`id`))) join `almacenes` `a` on((`p`.`almacen_id` = `a`.`id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_productos_stock`
--

/*!50001 DROP VIEW IF EXISTS `vista_productos_stock`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_productos_stock` AS select `p`.`id` AS `id`,`p`.`almacen_id` AS `almacen_id`,`p`.`nombre` AS `nombre`,`p`.`descripcion` AS `descripcion`,`p`.`unidad` AS `unidad`,`p`.`categoria` AS `categoria`,`p`.`tipo_producto` AS `tipo_producto`,`p`.`fecha_registro` AS `fecha_registro`,`p`.`imagen` AS `imagen`,`p`.`dias_alerta_vencimiento` AS `dias_alerta_vencimiento`,`p`.`vendible` AS `vendible`,`a`.`nombre` AS `almacen_nombre`,coalesce(sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end)),0) AS `stock_total`,(case when (sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end)) > 0) then (sum((case when (`lp`.`estado` = 'activo') then (`lp`.`precio_venta` * `lp`.`stock_actual`) else 0 end)) / sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end))) else 0 end) AS `precio_venta_promedio`,(case when (sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end)) > 0) then (sum((case when (`lp`.`estado` = 'activo') then (`lp`.`precio_compra` * `lp`.`stock_actual`) else 0 end)) / sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end))) else 0 end) AS `precio_compra_promedio`,count(`lp`.`id`) AS `total_lotes`,count((case when (`lp`.`estado` = 'activo') then `lp`.`id` end)) AS `lotes_activos`,count((case when (`lp`.`estado` = 'agotado') then `lp`.`id` end)) AS `lotes_agotados`,count((case when (`lp`.`estado` = 'vencido') then `lp`.`id` end)) AS `lotes_vencidos`,min((case when ((`lp`.`estado` = 'activo') and (`lp`.`fecha_vencimiento` is not null)) then `lp`.`fecha_vencimiento` end)) AS `fecha_vencimiento_proxima`,(case when (coalesce(sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end)),0) <= 0) then 'sin_stock' when (coalesce(sum((case when (`lp`.`estado` = 'activo') then `lp`.`stock_actual` else 0 end)),0) <= 5) then 'stock_bajo' when (min((case when ((`lp`.`estado` = 'activo') and (`lp`.`fecha_vencimiento` is not null)) then `lp`.`fecha_vencimiento` end)) <= (curdate() + interval 7 day)) then 'por_vencer' else 'normal' end) AS `estado_stock` from ((`productos` `p` left join `almacenes` `a` on((`p`.`almacen_id` = `a`.`id`))) left join `lotes_productos` `lp` on((`p`.`id` = `lp`.`producto_id`))) where (`p`.`vendible` = 1) group by `p`.`id`,`p`.`almacen_id`,`p`.`nombre`,`p`.`descripcion`,`p`.`unidad`,`p`.`categoria`,`p`.`tipo_producto`,`p`.`fecha_registro`,`p`.`imagen`,`p`.`dias_alerta_vencimiento`,`p`.`vendible`,`a`.`nombre` */;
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

-- Dump completed on 2025-11-09 13:50:52
