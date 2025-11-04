
DROP TABLE IF EXISTS `almacenes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `almacenes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ubicacion` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `responsable` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_creacion` date DEFAULT (curdate()),
  `estado` enum('activo','inactivo') COLLATE utf8mb4_general_ci DEFAULT 'activo',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `almacenes`
--

LOCK TABLES `almacenes` WRITE;
/*!40000 ALTER TABLE `almacenes` DISABLE KEYS */;
INSERT INTO `almacenes` VALUES (3,'TIENDA DE SINAI','ENCARGADA DE SINAI',NULL,NULL,'2025-10-09','activo');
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
  `descripcion` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `descuento` decimal(5,2) NOT NULL,
  `tipo` enum('porcentaje','monto_fijo') COLLATE utf8mb4_general_ci DEFAULT 'porcentaje',
  `estado` enum('activo','inactivo') COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `becas`
--

LOCK TABLES `becas` WRITE;
/*!40000 ALTER TABLE `becas` DISABLE KEYS */;
INSERT INTO `becas` VALUES (7,'beca asistencia',10.00,'porcentaje','activo','2025-10-09 11:02:24'),(8,'BECA SALUD',25.00,'porcentaje','activo','2025-10-09 11:11:31');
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
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bloque`
--

LOCK TABLES `bloque` WRITE;
/*!40000 ALTER TABLE `bloque` DISABLE KEYS */;
INSERT INTO `bloque` VALUES (4,'BLOQUE INICIAL'),(5,'BLOQUE KINDER');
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
  `meses_beca` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `total_cuotas` decimal(10,2) NOT NULL,
  `total_material` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_general` decimal(10,2) NOT NULL,
  `cuotas` int NOT NULL DEFAULT '10',
  `descuento_aplicado` decimal(5,2) NOT NULL,
  `fecha_creacion` date NOT NULL DEFAULT (curdate()),
  `observacion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estado_compromiso` enum('activo','concluido','cancelado','retirado') COLLATE utf8mb4_general_ci DEFAULT 'activo',
  `fecha_cambio_estado` date DEFAULT NULL,
  `observacion_estado` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_cambio_estado` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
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
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `compromiso_economico`
--

LOCK TABLES `compromiso_economico` WRITE;
/*!40000 ALTER TABLE `compromiso_economico` DISABLE KEYS */;
INSERT INTO `compromiso_economico` VALUES (4,7,6,8,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',5000.00,0.00,5000.00,10,0.25,'2025-10-09','Compromiso creado automáticamente con la inscripción','activo','2025-10-09',NULL,NULL),(5,8,7,7,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre',6000.00,0.00,6000.00,10,0.10,'2025-10-09','Compromiso creado automáticamente con la inscripción','activo','2025-10-09',NULL,NULL),(6,9,8,7,'enero,febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre,diciembre',3000.00,0.00,3000.00,12,0.10,'2025-10-09','Compromiso creado automáticamente con la inscripción','activo','2025-10-09',NULL,NULL);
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
  `ip_consulta` varchar(45) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_general_ci,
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
  `nombre` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `tipo` enum('ingreso','egreso') COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_general_ci,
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
  `nombre` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `curso_ibfk_1` (`nivel_id`),
  CONSTRAINT `curso_ibfk_1` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curso`
--

LOCK TABLES `curso` WRITE;
/*!40000 ALTER TABLE `curso` DISABLE KEYS */;
INSERT INTO `curso` VALUES (15,8,'CURSO PRIMARIO A',NULL),(16,9,'CURSO KINDER',NULL),(17,10,'KINDER A',NULL);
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
  `nombre` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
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
  `nombre` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `apellido_paterno` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `apellido_materno` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_estudiante` varchar(20) COLLATE utf8mb4_general_ci NOT NULL,
  `fecha_nacimiento` date DEFAULT NULL,
  `lugar_nacimiento` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `genero` enum('masculino','femenino') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `direccion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_padre` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `apellido_padre` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_padre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_madre` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `apellido_madre` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ci_madre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_domicilio_padre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_oficina_padre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_domicilio_madre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_oficina_madre` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_registro` datetime DEFAULT CURRENT_TIMESTAMP,
  `estado_id` int DEFAULT '1',
  `codigo_estudiante` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `profesion_padre` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lugar_trabajo_padre` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `profesion_madre` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lugar_trabajo_madre` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_autorizado1` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_autorizado1` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nombre_autorizado2` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `telefono_autorizado2` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `alergias` text COLLATE utf8mb4_general_ci,
  `vacunas` text COLLATE utf8mb4_general_ci,
  `seguro_medico` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ci_estudiante` (`ci_estudiante`),
  UNIQUE KEY `codigo_estudiante` (`codigo_estudiante`),
  KEY `estado_id` (`estado_id`),
  CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`estado_id`) REFERENCES `estados_estudiante` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estudiantes`
--

LOCK TABLES `estudiantes` WRITE;
/*!40000 ALTER TABLE `estudiantes` DISABLE KEYS */;
INSERT INTO `estudiantes` VALUES (6,'Elena','Rodríguez','González','3890417','2017-02-16','Beni','femenino','Av. González #527','Miguel','Ramírez','7374018','Carmen','Pérez','1025708','2766433','2883498','8269846','9361327','2025-10-09 11:03:46',1,'EST3890417','Profesor','Ministerio de Educación','Contador','Banco Nacional','Luis López','9897034','Miguel Ramírez','2478389','Ninguna alergia conocida','BCG, DPT, Polio, Sarampión, Hepatitis B','CNS'),(7,'Rosa','González','Ramírez','5810105','2014-06-07','Potosí','femenino','Av. González #521','Rosa','García','1774287','Carlos','Cruz','4531994','2912813','2052789','1354985','6476503','2025-10-09 11:18:55',1,'EST5810105','Comerciante','ENDE','Técnico','Banco Nacional','Miguel Ramírez','3203846','Luis Flores','7901014','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(8,'Carmen','García','Cruz','9405327','2015-05-28','Potosí','femenino','Av. Ramírez #232','Juan','Sánchez','1750865','Luis','García','4734538','4345524','5135381','8029178','7179194','2025-10-09 19:48:00',1,'EST9405327','Comerciante','Hospital Central','Comerciante','Hospital Central','Juan Flores','3869185','Pedro Flores','3698777','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado'),(9,'Jose','Pérez','López','9191274','2013-02-08','La Paz','femenino','Av. Sánchez #572','Ana','Sánchez','7236651','Rosa','Rodríguez','9841355','4243484','3577213','9627027','5714090','2025-10-09 19:53:57',1,'EST9191274','Profesor','Banco Nacional','Contador','Ministerio de Educación','Rosa Pérez','2377279','Carmen Sánchez','9692465','Alergia a medicamentos','BCG, DPT, Polio, Sarampión, Hepatitis B','Seguro Privado');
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
  `tipo` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estudiante_id` int DEFAULT NULL,
  `forma_pago` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `numero_comprobante` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nit_ci` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `rubro` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `detalle` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_registro` int DEFAULT NULL,
  `observaciones` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  CONSTRAINT `ingresos_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ingresos`
--

LOCK TABLES `ingresos` WRITE;
/*!40000 ALTER TABLE `ingresos` DISABLE KEYS */;
INSERT INTO `ingresos` VALUES (5,375.00,'2025-10-09','academico',NULL,7,'Efectivo',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 375 - 2025-10-09',NULL,NULL),(6,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(7,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(8,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de marzo - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(9,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de abril - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(10,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de mayo - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(11,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de junio - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(12,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de julio - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(13,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de agosto - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(14,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de septiembre - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(15,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de octubre - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(16,540.00,'2025-10-09','academico',NULL,8,'QR',NULL,NULL,'cuotas_material','Pago de noviembre - Cuota: Bs 540 - 2025-10-09',NULL,NULL),(17,225.00,'2025-10-09','academico',NULL,9,'QR',NULL,NULL,'cuotas_material','Pago de enero - Cuota: Bs 225 - 2025-10-09',NULL,NULL),(18,87.50,'2025-10-16','academico',NULL,9,'Efectivo','657567','0009998','cuotas_material','Pago de septiembre - Cuota: Bs 87.5 - 2025-10-16',NULL,NULL),(19,87.50,'2025-10-16','academico',NULL,9,'Efectivo','657567','0009998','cuotas_material','Pago de febrero - Cuota: Bs 87.5 - 2025-10-16',NULL,NULL),(20,137.50,'2025-10-16','academico',NULL,9,'QR',NULL,NULL,'cuotas_material','Pago de febrero - Cuota: Bs 137.5 - 2025-10-16',NULL,NULL),(21,15.00,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: CHETOS (Cantidad: 5)',2,'Compra realizada el 17/10/2025, 13:07:10 - Producto: CHETOS (Lote: CHETS) - Cantidad: 5 - Total: Bs 15.00 - Pagado con: Efectivo'),(22,3.50,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: MINI PEPSI 300ML (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 13:07:10 - Producto: MINI PEPSI 300ML - Cantidad: 1 - Total: Bs 3.50 - Pagado con: Efectivo'),(23,20.00,'2025-10-17','ventas_productos',NULL,NULL,'QR',NULL,NULL,NULL,'Venta de producto: CHETOS (Cantidad: 5)',2,'Compra realizada el 17/10/2025, 13:07:44 - Producto: CHETOS (Lote: CHETS1) - Cantidad: 5 - Total: Bs 20.00 - Pagado con: QR'),(24,2.00,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: PILFRUT NARANJA (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 13:28:09 - Producto: PILFRUT NARANJA (Lote: C9000) - Cantidad: 1 - Total: Bs 2.00 - Pagado con: Efectivo'),(25,3.50,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: PILFRUT NARANJA (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 13:28:17 - Producto: PILFRUT NARANJA (Lote: C9002) - Cantidad: 1 - Total: Bs 3.50 - Pagado con: Efectivo'),(26,2.00,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: PILFRUT NARANJA (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 13:29:13 - Producto: PILFRUT NARANJA (Lote: C9000) - Cantidad: 1 - Total: Bs 2.00 - Pagado con: Efectivo'),(27,7.00,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: PILFRUT NARANJA (Cantidad: 2)',2,'Compra realizada el 17/10/2025, 13:30:16 - Producto: PILFRUT NARANJA (Lote: C9002) - Cantidad: 2 - Total: Bs 7.00 - Pagado con: Efectivo'),(28,4.50,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: MINI PEPSI 300ML (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 14:31:34 - Producto: MINI PEPSI 300ML (Lote: PEP02) - Cantidad: 1 - Total: Bs 4.50 - Pagado con: Efectivo'),(29,4.50,'2025-10-17','ventas_productos',NULL,NULL,'Efectivo',NULL,NULL,NULL,'Venta de producto: MINI PEPSI 300ML (Cantidad: 1)',2,'Compra realizada el 17/10/2025, 14:31:55 - Producto: MINI PEPSI 300ML (Lote: PEP02) - Cantidad: 1 - Total: Bs 4.50 - Pagado con: Efectivo');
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
  `codigo_estudiante` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nivel_id` int DEFAULT NULL,
  `curso_id` int DEFAULT NULL,
  `bloque_id` int DEFAULT NULL,
  `turno` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_inscripcion` date DEFAULT NULL,
  `id_beca` int DEFAULT NULL,
  `meses_beca` varchar(150) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estado` varchar(20) COLLATE utf8mb4_general_ci DEFAULT 'activo',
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
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inscripciones`
--

LOCK TABLES `inscripciones` WRITE;
/*!40000 ALTER TABLE `inscripciones` DISABLE KEYS */;
INSERT INTO `inscripciones` VALUES (5,6,NULL,9,16,4,'','2025-10-09',7,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-10-09 11:11:55','2025-10-09 11:11:55',2025),(6,7,NULL,9,16,4,'mañana','2025-10-09',8,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-10-09 11:20:00','2025-10-09 11:20:00',2025),(7,8,NULL,8,15,4,'tarde','2025-10-09',7,'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre','activo','2025-10-09 19:48:35','2025-10-09 19:48:35',2025),(8,9,NULL,10,17,5,'mañana','2025-10-09',7,'enero,febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre,diciembre','activo','2025-10-09 19:55:46','2025-10-09 19:55:46',2025);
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
  `codigo_lote` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `precio_compra` decimal(10,2) NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `stock_inicial` int NOT NULL DEFAULT '0',
  `stock_actual` int NOT NULL DEFAULT '0',
  `fecha_vencimiento` date DEFAULT NULL,
  `fecha_ingreso` date DEFAULT (curdate()),
  `proveedor` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `observaciones` text COLLATE utf8mb4_general_ci,
  `estado` enum('activo','agotado','vencido','inactivo') COLLATE utf8mb4_general_ci DEFAULT 'activo',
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
INSERT INTO `lotes_productos` VALUES (1,1,'C9000',1.20,2.00,50,30,'2025-10-28','2025-01-15','Distribuidora ABC','Lote inicial','activo','2025-10-16 10:35:18','2025-10-16 10:35:18'),(2,1,'C9001',1.30,2.20,40,40,'2025-11-15','2025-01-20','Distribuidora XYZ','Segundo lote con precio actualizado','activo','2025-10-16 10:35:18','2025-10-16 10:35:18'),(3,4,'C9000',1.50,2.00,100,98,'2025-11-09','2025-10-16','AGENCIA PIL',NULL,'activo','2025-10-16 10:44:34','2025-10-17 13:29:14'),(4,4,'C9002',3.00,3.50,100,97,'2025-12-01','2025-10-16','AGENCIA PIL',NULL,'activo','2025-10-16 10:46:54','2025-10-17 13:30:17'),(5,6,'CHETS',2.00,3.00,110,105,'2025-11-09','2025-10-17','CONSUMIDOR','Lote inicial creado automáticamente','activo','2025-10-17 11:30:53','2025-10-17 13:07:10'),(6,6,'CHETS1',3.00,4.00,50,45,'2025-11-22','2025-10-17','CONSUMIDOR',NULL,'activo','2025-10-17 11:39:39','2025-10-17 13:07:44'),(7,7,'PEP01',3.00,3.50,25,24,'2025-11-13','2025-10-17','PEPSI','Lote inicial creado automáticamente','activo','2025-10-17 11:41:10','2025-10-17 13:11:36'),(8,7,'PEP02',4.00,4.50,10,8,'2025-11-28','2025-10-17','PEPSI',NULL,'activo','2025-10-17 14:30:30','2025-10-17 14:31:55');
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
  `tipo_movimiento` enum('entrada','salida','ajuste','transferencia') COLLATE utf8mb4_general_ci NOT NULL,
  `cantidad` int NOT NULL,
  `stock_anterior` int NOT NULL,
  `stock_nuevo` int NOT NULL,
  `motivo` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usuario_id` int DEFAULT NULL,
  `fecha_movimiento` datetime DEFAULT CURRENT_TIMESTAMP,
  `observaciones` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `fk_movimiento_lote` (`lote_id`),
  KEY `fk_movimiento_usuario` (`usuario_id`),
  KEY `idx_tipo_movimiento` (`tipo_movimiento`),
  KEY `idx_fecha_movimiento` (`fecha_movimiento`),
  CONSTRAINT `fk_movimiento_lote` FOREIGN KEY (`lote_id`) REFERENCES `lotes_productos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_movimiento_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `movimientos_stock`
--

LOCK TABLES `movimientos_stock` WRITE;
/*!40000 ALTER TABLE `movimientos_stock` DISABLE KEYS */;
INSERT INTO `movimientos_stock` VALUES (1,3,'entrada',100,0,100,'Creación de nuevo lote',1,'2025-10-16 10:44:34',NULL),(2,4,'entrada',100,0,100,'Creación de nuevo lote',1,'2025-10-16 10:46:54',NULL),(5,5,'entrada',100,0,100,'Creación automática de primer lote',1,'2025-10-17 11:30:53',NULL),(6,6,'entrada',50,0,50,'Creación de nuevo lote',1,'2025-10-17 11:39:39',NULL),(7,7,'entrada',25,0,25,'Creación automática de primer lote',1,'2025-10-17 11:41:10',NULL),(8,5,'entrada',7,100,107,'Actualización automática de stock',NULL,'2025-10-17 11:54:29',NULL),(9,5,'entrada',7,100,107,'Actualización manual de stock',1,'2025-10-17 11:54:30',NULL),(10,5,'entrada',3,107,110,'Actualización automática de stock',NULL,'2025-10-17 11:54:36',NULL),(11,5,'entrada',3,107,110,'Actualización manual de stock',1,'2025-10-17 11:54:36',NULL),(16,5,'salida',5,110,105,'Actualización automática de stock',NULL,'2025-10-17 13:07:10',NULL),(17,5,'salida',5,110,105,'Venta de producto',2,'2025-10-17 13:07:10',NULL),(18,7,'salida',1,25,24,'Actualización automática de stock',NULL,'2025-10-17 13:07:10',NULL),(19,7,'salida',1,25,24,'Venta de producto',2,'2025-10-17 13:07:10',NULL),(20,6,'salida',5,50,45,'Actualización automática de stock',NULL,'2025-10-17 13:07:44',NULL),(21,6,'salida',5,50,45,'Venta de producto',2,'2025-10-17 13:07:44',NULL),(22,3,'salida',1,100,99,'Actualización automática de stock',NULL,'2025-10-17 13:28:10',NULL),(23,3,'salida',1,100,99,'Venta de producto',2,'2025-10-17 13:28:10',NULL),(24,4,'salida',1,100,99,'Actualización automática de stock',NULL,'2025-10-17 13:28:17',NULL),(25,4,'salida',1,100,99,'Venta de producto',2,'2025-10-17 13:28:17',NULL),(26,3,'salida',1,99,98,'Actualización automática de stock',NULL,'2025-10-17 13:29:14',NULL),(27,3,'salida',1,99,98,'Venta de producto',2,'2025-10-17 13:29:14',NULL),(28,4,'salida',2,99,97,'Actualización automática de stock',NULL,'2025-10-17 13:30:17',NULL),(29,4,'salida',2,99,97,'Venta de producto',2,'2025-10-17 13:30:17',NULL),(30,8,'entrada',10,0,10,'Creación de nuevo lote',1,'2025-10-17 14:30:30',NULL),(31,8,'salida',1,10,9,'Actualización automática de stock',NULL,'2025-10-17 14:31:34',NULL),(32,8,'salida',1,10,9,'Venta de producto',2,'2025-10-17 14:31:34',NULL),(33,8,'salida',1,9,8,'Actualización automática de stock',NULL,'2025-10-17 14:31:55',NULL),(34,8,'salida',1,9,8,'Venta de producto',2,'2025-10-17 14:31:55',NULL);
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
  `nombre` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `meses` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
  PRIMARY KEY (`id`),
  KEY `nivel_ibfk_1` (`bloque_id`),
  CONSTRAINT `nivel_ibfk_1` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`) ON DELETE CASCADE,
  CONSTRAINT `nivel_chk_1` CHECK (json_valid(`meses`))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nivel`
--

LOCK TABLES `nivel` WRITE;
/*!40000 ALTER TABLE `nivel` DISABLE KEYS */;
INSERT INTO `nivel` VALUES (8,4,'PRIMARIO A','NIVEL INICIAL',6000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\"]'),(9,4,'KINDER ','NIVEL INICIAL',5000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\"]'),(10,5,'KINDER A ','KINDER DE ENERO A DICIEMBRE',3000.00,'[\"febrero\",\"marzo\",\"abril\",\"mayo\",\"junio\",\"julio\",\"agosto\",\"septiembre\",\"octubre\",\"noviembre\",\"enero\",\"diciembre\"]');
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
  `nombre_mes` varchar(20) COLLATE utf8mb4_general_ci NOT NULL COMMENT 'Nombre del mes en español',
  `tiene_beca` tinyint(1) DEFAULT '0',
  `porcentaje_beca` decimal(5,2) DEFAULT '0.00',
  `monto_base` decimal(10,2) NOT NULL DEFAULT '0.00',
  `monto_descuento` decimal(10,2) DEFAULT '0.00',
  `monto_esperado` decimal(10,2) NOT NULL DEFAULT '0.00',
  `monto_pagado` decimal(10,2) DEFAULT '0.00',
  `monto_pendiente` decimal(10,2) DEFAULT '0.00',
  `fecha_vencimiento` date DEFAULT NULL,
  `estado` enum('pendiente','parcial','pagado','vencido') COLLATE utf8mb4_general_ci DEFAULT 'pendiente',
  `fecha_creacion` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `observaciones` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`),
  KEY `idx_compromiso` (`id_compromiso`),
  KEY `idx_mes_anio` (`mes`,`anio`),
  KEY `idx_estado` (`estado`)
) ENGINE=InnoDB AUTO_INCREMENT=65 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_mensuales`
--

LOCK TABLES `pagos_mensuales` WRITE;
/*!40000 ALTER TABLE `pagos_mensuales` DISABLE KEYS */;
INSERT INTO `pagos_mensuales` VALUES (33,4,2,2025,'Febrero',1,25.00,500.00,125.00,375.00,375.00,375.00,'2025-02-15','pagado','2025-10-09 15:20:00','2025-10-09 23:38:03',NULL),(34,4,3,2025,'Marzo',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-03-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(35,4,4,2025,'Abril',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-04-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(36,4,5,2025,'Mayo',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-05-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(37,4,6,2025,'Junio',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-06-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(38,4,7,2025,'Julio',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-07-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(39,4,8,2025,'Agosto',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-08-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(40,4,9,2025,'Septiembre',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-09-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(41,4,10,2025,'Octubre',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-10-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(42,4,11,2025,'Noviembre',1,25.00,500.00,125.00,375.00,0.00,375.00,'2025-11-15','pendiente','2025-10-09 15:20:00','2025-10-09 15:20:00',NULL),(43,5,2,2025,'Febrero',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-02-15','pagado','2025-10-09 23:48:35','2025-10-09 23:50:03',NULL),(44,5,3,2025,'Marzo',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-03-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(45,5,4,2025,'Abril',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-04-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(46,5,5,2025,'Mayo',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-05-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(47,5,6,2025,'Junio',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-06-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(48,5,7,2025,'Julio',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-07-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(49,5,8,2025,'Agosto',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-08-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(50,5,9,2025,'Septiembre',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-09-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(51,5,10,2025,'Octubre',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-10-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(52,5,11,2025,'Noviembre',1,10.00,600.00,60.00,540.00,540.00,540.00,'2025-11-15','pagado','2025-10-09 23:48:35','2025-10-09 23:51:49',NULL),(53,6,2,2025,'Febrero',1,10.00,250.00,25.00,225.00,225.00,225.00,'2025-02-15','pagado','2025-10-09 23:55:46','2025-10-16 14:14:05',NULL),(54,6,3,2025,'Marzo',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-03-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(55,6,4,2025,'Abril',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-04-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(56,6,5,2025,'Mayo',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-05-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(57,6,6,2025,'Junio',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-06-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(58,6,7,2025,'Julio',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-07-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(59,6,8,2025,'Agosto',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-08-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(60,6,9,2025,'Septiembre',1,10.00,250.00,25.00,225.00,87.50,225.00,'2025-09-15','parcial','2025-10-09 23:55:46','2025-10-16 14:13:13',NULL),(61,6,10,2025,'Octubre',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-10-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(62,6,11,2025,'Noviembre',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-11-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL),(63,6,1,2025,'Enero',1,10.00,250.00,25.00,225.00,225.00,225.00,'2025-01-15','pagado','2025-10-09 23:55:46','2025-10-09 23:56:25',NULL),(64,6,12,2025,'Diciembre',1,10.00,250.00,25.00,225.00,0.00,225.00,'2025-12-15','pendiente','2025-10-09 23:55:46','2025-10-09 23:55:46',NULL);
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
  `tipo_pago` enum('cuota','material','ambos') COLLATE utf8mb4_general_ci NOT NULL,
  `detalle` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `observacion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT 'ninguna observación',
  `mes` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `anio` int DEFAULT NULL,
  `forma_pago` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `numero_comprobante` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Número de factura o recibo',
  `nit_ci` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'NIT o CI del pagador',
  `pdf_original` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Ruta del PDF generado automáticamente',
  `pdf_firmado` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Ruta del PDF escaneado con firma',
  `fecha_subida_firmado` datetime DEFAULT NULL COMMENT 'Fecha cuando se subió el comprobante firmado',
  `subido_por` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT 'Usuario que subió el comprobante firmado',
  PRIMARY KEY (`id`),
  KEY `fk_pago_compromiso` (`id_compromiso`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagos_realizados`
--

LOCK TABLES `pagos_realizados` WRITE;
/*!40000 ALTER TABLE `pagos_realizados` DISABLE KEYS */;
INSERT INTO `pagos_realizados` VALUES (6,4,'2025-10-09',375.00,'cuota','Pago de febrero - Cuota: Bs 375 - 2025-10-09','Pago de febrero','febrero',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(7,4,'2025-10-09',375.00,'cuota','Pago de febrero - Cuota: Bs 375 - 2025-10-09','Pago de febrero','febrero',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(8,4,'2025-10-09',375.00,'cuota','Pago de febrero - Cuota: Bs 375 - 2025-10-09','Pago de febrero','febrero',2025,'Efectivo',NULL,NULL,NULL,NULL,NULL,NULL),(9,5,'2025-10-09',540.00,'cuota','Pago de febrero - Cuota: Bs 540 - 2025-10-09','Pago de febrero','febrero',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(10,5,'2025-10-09',540.00,'cuota','Pago de febrero - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','febrero',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(11,5,'2025-10-09',540.00,'cuota','Pago de marzo - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','marzo',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(12,5,'2025-10-09',540.00,'cuota','Pago de abril - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','abril',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(13,5,'2025-10-09',540.00,'cuota','Pago de mayo - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','mayo',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(14,5,'2025-10-09',540.00,'cuota','Pago de junio - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','junio',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(15,5,'2025-10-09',540.00,'cuota','Pago de julio - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','julio',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(16,5,'2025-10-09',540.00,'cuota','Pago de agosto - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','agosto',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(17,5,'2025-10-09',540.00,'cuota','Pago de septiembre - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','septiembre',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(18,5,'2025-10-09',540.00,'cuota','Pago de octubre - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','octubre',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(19,5,'2025-10-09',540.00,'cuota','Pago de noviembre - Cuota: Bs 540 - 2025-10-09','cancelacion de todas las cuotas','noviembre',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(20,6,'2025-10-09',225.00,'cuota','Pago de enero - Cuota: Bs 225 - 2025-10-09','Pago de enero','enero',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL),(21,6,'2025-10-16',87.50,'cuota','Pago de septiembre - Cuota: Bs 87.5 - 2025-10-16','Pago de septiembre','septiembre',2025,'Efectivo','657567','0009998',NULL,NULL,NULL,NULL),(22,6,'2025-10-16',87.50,'cuota','Pago de febrero - Cuota: Bs 87.5 - 2025-10-16','Pago de febrero','febrero',2025,'Efectivo','657567','0009998',NULL,NULL,NULL,NULL),(23,6,'2025-10-16',137.50,'cuota','Pago de febrero - Cuota: Bs 137.5 - 2025-10-16','Pago de febrero','febrero',2025,'QR',NULL,NULL,NULL,NULL,NULL,NULL);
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
  `nombre` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `unidad` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `categoria` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `tipo_producto` enum('perecedero','no_perecedero') COLLATE utf8mb4_general_ci DEFAULT 'perecedero',
  `fecha_registro` date DEFAULT (curdate()),
  `imagen` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fecha_vencimiento` date DEFAULT NULL,
  `dias_alerta_vencimiento` int DEFAULT '10',
  `codigo` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `proveedor` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `precio_salida` decimal(10,2) DEFAULT '0.00',
  `vendible` tinyint(1) DEFAULT '1',
  `stock_inicial` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `almacen_id` (`almacen_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productos`
--

LOCK TABLES `productos` WRITE;
/*!40000 ALTER TABLE `productos` DISABLE KEYS */;
INSERT INTO `productos` VALUES (1,1,'Pilfrut Sabor Naranja','Bebida refrescante sabor naranja 500ml',1.50,0,'unidad','bebidas','perecedero','2025-10-16',NULL,NULL,10,NULL,NULL,0.00,0,NULL),(2,3,'PILFRUT NARANJA','pilfrut sabor naranja',1.50,50,'ml','alimentos','no_perecedero','2025-10-16','imagen-1760624318822-357384452.png','2025-11-09',10,'C9004','AGENCIA PIL',2.00,0,50),(3,3,'PILFRUT NARANJA','pilfrut sabor naranja',1.50,100,'ml','alimentos','no_perecedero','2025-10-16','imagen-1760625396067-247786740.png','2025-11-09',10,'C9000','AGENCIA PIL',2.00,0,100),(4,3,'PILFRUT NARANJA','pilfrut sabor naranja',1.50,195,'ml','alimentos','no_perecedero','2025-10-16','imagen-1760625828877-786183415.png','2025-11-15',10,'01','AGENCIA PIL',2.00,1,100),(5,3,'CHETOS','SABOR A QUESO',2.00,100,'unidad','alimentos','no_perecedero','2025-10-17','imagen-1760714633099-881854385.png','2025-11-20',10,'CHETS','CONSUMIDOR',2.50,0,100),(6,3,'CHETOS','SABOR A QUESO',2.00,150,'unidad','alimentos','no_perecedero','2025-10-17','imagen-1760715053030-820105429.png','2025-11-28',10,'CHETS','CONSUMIDOR',3.00,1,100),(7,3,'MINI PEPSI 300ML','ML 300',3.00,32,'ml','bebidas','perecedero','2025-10-17','imagen-1760715669996-655356589.png','2025-11-05',15,'PEP01','PEPSI',3.50,1,25);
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
  `nombre` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'Administrador'),(3,'director'),(2,'Tienda');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `nombre_completo` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `rol_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario` (`usuario`),
  KEY `rol_id` (`rol_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'admin','1234','Administrador del Sistema',1),(2,'tienda','1234','encargado de vender',2);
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
  `forma_pago` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `estudiante_id` int DEFAULT NULL,
  `observaciones` text COLLATE utf8mb4_general_ci,
  `transaccion_id` varchar(36) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `producto_id` (`producto_id`),
  KEY `almacen_id` (`almacen_id`),
  KEY `idx_transaccion_id` (`transaccion_id`),
  KEY `fk_venta_lote` (`lote_id`),
  CONSTRAINT `fk_venta_lote` FOREIGN KEY (`lote_id`) REFERENCES `lotes_productos` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ventas`
--

LOCK TABLES `ventas` WRITE;
/*!40000 ALTER TABLE `ventas` DISABLE KEYS */;
INSERT INTO `ventas` VALUES (4,2,6,5,3,5,3.00,'2025-10-17 17:07:10','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:07:10 - Producto: CHETOS (Lote: CHETS) - Cantidad: 5 - Total: Bs 15.00 - Pagado con: Efectivo','8d083137-8027-4fce-8cf1-2182b85dbdc3'),(5,2,7,7,3,1,3.50,'2025-10-17 17:07:10','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:07:10 - Producto: MINI PEPSI 300ML - Cantidad: 1 - Total: Bs 3.50 - Pagado con: Efectivo','8d083137-8027-4fce-8cf1-2182b85dbdc3'),(6,2,6,6,3,5,4.00,'2025-10-17 17:07:44','QR',NULL,'Compra realizada el 17/10/2025, 13:07:44 - Producto: CHETOS (Lote: CHETS1) - Cantidad: 5 - Total: Bs 20.00 - Pagado con: QR','c1adde8b-2a04-4cc3-a489-15e648b5a8f2'),(7,2,4,3,3,1,2.00,'2025-10-17 17:28:10','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:28:09 - Producto: PILFRUT NARANJA (Lote: C9000) - Cantidad: 1 - Total: Bs 2.00 - Pagado con: Efectivo','efad0cdd-0161-4b40-857d-99203d7a12a3'),(8,2,4,4,3,1,3.50,'2025-10-17 17:28:17','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:28:17 - Producto: PILFRUT NARANJA (Lote: C9002) - Cantidad: 1 - Total: Bs 3.50 - Pagado con: Efectivo','bd867846-1ed2-46a1-aaee-bd25159e7ada'),(9,2,4,3,3,1,2.00,'2025-10-17 17:29:14','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:29:13 - Producto: PILFRUT NARANJA (Lote: C9000) - Cantidad: 1 - Total: Bs 2.00 - Pagado con: Efectivo','852f40d3-6c5c-489e-9e5e-4674fcfb039f'),(10,2,4,4,3,2,3.50,'2025-10-17 17:30:17','Efectivo',NULL,'Compra realizada el 17/10/2025, 13:30:16 - Producto: PILFRUT NARANJA (Lote: C9002) - Cantidad: 2 - Total: Bs 7.00 - Pagado con: Efectivo','f868bf95-1553-46f8-8791-1ec9d79b54d9'),(11,2,7,8,3,1,4.50,'2025-10-17 18:31:34','Efectivo',NULL,'Compra realizada el 17/10/2025, 14:31:34 - Producto: MINI PEPSI 300ML (Lote: PEP02) - Cantidad: 1 - Total: Bs 4.50 - Pagado con: Efectivo','7f962fb4-43f2-44c3-b4a5-dcdf9aa3c674'),(12,2,7,8,3,1,4.50,'2025-10-17 18:31:55','Efectivo',NULL,'Compra realizada el 17/10/2025, 14:31:55 - Producto: MINI PEPSI 300ML (Lote: PEP02) - Cantidad: 1 - Total: Bs 4.50 - Pagado con: Efectivo','2719ef3a-bea3-4b35-a3f3-4740d34cada4');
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

-- Dump completed on 2025-10-19 10:29:14
