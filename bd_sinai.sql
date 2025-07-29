-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 29-07-2025 a las 17:40:12
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `bd_sinai`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `almacenes`
--

CREATE TABLE `almacenes` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `almacenes`
--

INSERT INTO `almacenes` (`id`, `nombre`, `descripcion`) VALUES
(1, 'TIENDA DE UNIFORME', 'ENCARGADO DE VENDER ROPAS'),
(2, 'TIENDA DE LACTEOS', 'TIENDA DE LACTEOS VARIEDADES');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `becas`
--

CREATE TABLE `becas` (
  `id` int(11) NOT NULL,
  `descripcion` varchar(255) NOT NULL,
  `descuento` decimal(5,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `becas`
--

INSERT INTO `becas` (`id`, `descripcion`, `descuento`) VALUES
(1, 'Beca por excelencia', 50.00),
(2, 'Beca salud', 40.00),
(3, 'Beca Hermanos', 20.00),
(4, 'Sin beca', 0.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `bloque`
--

CREATE TABLE `bloque` (
  `id` int(11) NOT NULL,
  `descripcion` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `bloque`
--

INSERT INTO `bloque` (`id`, `descripcion`) VALUES
(1, 'AV-VENEZUELA'),
(2, 'AV CASTILLO');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `bloque_curso`
--

CREATE TABLE `bloque_curso` (
  `id` int(11) NOT NULL,
  `bloque_id` int(11) NOT NULL,
  `curso_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `bloque_curso`
--

INSERT INTO `bloque_curso` (`id`, `bloque_id`, `curso_id`) VALUES
(1, 1, 1),
(2, 2, 2),
(3, 1, 4),
(4, 1, 5);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `compromiso_economico`
--

CREATE TABLE `compromiso_economico` (
  `id` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `id_beca` int(11) DEFAULT NULL,
  `meses_beca` varchar(100) DEFAULT NULL,
  `total_cuotas` decimal(10,2) NOT NULL,
  `total_material` decimal(10,2) NOT NULL,
  `total_general` decimal(10,2) NOT NULL,
  `cuotas` int(11) NOT NULL DEFAULT 10,
  `descuento_aplicado` decimal(5,2) NOT NULL,
  `fecha_creacion` date NOT NULL DEFAULT curdate(),
  `observacion` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `compromiso_economico`
--

INSERT INTO `compromiso_economico` (`id`, `id_estudiante`, `id_beca`, `meses_beca`, `total_cuotas`, `total_material`, `total_general`, `cuotas`, `descuento_aplicado`, `fecha_creacion`, `observacion`) VALUES
(4, 1, 2, 'febrero,marzo', 1200.00, 400.00, 1600.00, 10, 40.00, '2025-07-29', NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `consultas_comprobantes`
--

CREATE TABLE `consultas_comprobantes` (
  `id` int(11) NOT NULL,
  `pago_id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `consultado_por` varchar(100) NOT NULL COMMENT 'Nombre del familiar que consulta',
  `parentesco` varchar(50) DEFAULT NULL,
  `fecha_consulta` datetime DEFAULT current_timestamp(),
  `ip_consulta` varchar(45) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cuentas`
--

CREATE TABLE `cuentas` (
  `id` int(11) NOT NULL,
  `nombre` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `curso`
--

CREATE TABLE `curso` (
  `id` int(11) NOT NULL,
  `nivel_id` int(11) NOT NULL,
  `nombre` varchar(10) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `curso`
--

INSERT INTO `curso` (`id`, `nivel_id`, `nombre`) VALUES
(1, 1, 'CURSO AVEN'),
(2, 2, 'abejitas'),
(3, 3, 'ALCONES'),
(4, 3, 'A - ALCONE'),
(5, 3, 'B - BIZONT');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `estados_estudiante`
--

CREATE TABLE `estados_estudiante` (
  `id` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `color` varchar(20) DEFAULT '#007bff'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `estados_estudiante`
--

INSERT INTO `estados_estudiante` (`id`, `nombre`, `descripcion`, `color`) VALUES
(1, 'NUEVO', 'Estudiante que se inscribe por primera vez', '#28a745'),
(2, 'VIGENTE', 'Estudiante activo y al día con sus pagos', '#007bff'),
(3, 'REINCORPORADO', 'Estudiante que regresa después de un período', '#ffc107'),
(4, 'NO VIGENTE', 'Estudiante inactivo o con pagos pendientes', '#dc3545');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `estudiantes`
--

CREATE TABLE `estudiantes` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido_paterno` varchar(100) DEFAULT NULL,
  `apellido_materno` varchar(100) DEFAULT NULL,
  `ci_estudiante` varchar(30) NOT NULL,
  `fecha_nacimiento` date NOT NULL,
  `lugar_nacimiento` varchar(100) DEFAULT NULL,
  `direccion` varchar(200) DEFAULT NULL,
  `genero` varchar(20) DEFAULT NULL,
  `nombre_padre` varchar(100) DEFAULT NULL,
  `apellido_padre` varchar(100) DEFAULT NULL,
  `ci_padre` varchar(30) DEFAULT NULL,
  `profesion_padre` varchar(100) DEFAULT NULL,
  `lugar_trabajo_padre` varchar(100) DEFAULT NULL,
  `telefono_domicilio_padre` varchar(30) DEFAULT NULL,
  `telefono_oficina_padre` varchar(30) DEFAULT NULL,
  `telefono_celular_padre` varchar(30) DEFAULT NULL,
  `nombre_madre` varchar(100) DEFAULT NULL,
  `apellido_madre` varchar(100) DEFAULT NULL,
  `ci_madre` varchar(30) DEFAULT NULL,
  `profesion_madre` varchar(100) DEFAULT NULL,
  `lugar_trabajo_madre` varchar(100) DEFAULT NULL,
  `telefono_domicilio_madre` varchar(30) DEFAULT NULL,
  `telefono_oficina_madre` varchar(30) DEFAULT NULL,
  `telefono_celular_madre` varchar(30) DEFAULT NULL,
  `autorizado1_nombre` varchar(100) DEFAULT NULL,
  `autorizado1_telefono` varchar(30) DEFAULT NULL,
  `autorizado2_nombre` varchar(100) DEFAULT NULL,
  `autorizado2_telefono` varchar(30) DEFAULT NULL,
  `evaluacion_psicologica` varchar(200) DEFAULT NULL,
  `seguro_medico` varchar(100) DEFAULT NULL,
  `alergias` varchar(200) DEFAULT NULL,
  `vacunas` varchar(200) DEFAULT NULL,
  `estado_id` int(11) DEFAULT 1,
  `fecha_creacion` datetime DEFAULT current_timestamp(),
  `fecha_actualizacion` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `estado` varchar(20) DEFAULT 'activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `estudiantes`
--

INSERT INTO `estudiantes` (`id`, `nombre`, `apellido_paterno`, `apellido_materno`, `ci_estudiante`, `fecha_nacimiento`, `lugar_nacimiento`, `direccion`, `genero`, `nombre_padre`, `apellido_padre`, `ci_padre`, `profesion_padre`, `lugar_trabajo_padre`, `telefono_domicilio_padre`, `telefono_oficina_padre`, `telefono_celular_padre`, `nombre_madre`, `apellido_madre`, `ci_madre`, `profesion_madre`, `lugar_trabajo_madre`, `telefono_domicilio_madre`, `telefono_oficina_madre`, `telefono_celular_madre`, `autorizado1_nombre`, `autorizado1_telefono`, `autorizado2_nombre`, `autorizado2_telefono`, `evaluacion_psicologica`, `seguro_medico`, `alergias`, `vacunas`, `estado_id`, `fecha_creacion`, `fecha_actualizacion`, `estado`) VALUES
(1, 'wilson', 'Ramírez', 'Vargas', '2345678', '2025-07-01', 'Cochabamba', 'Calle 5 #45', 'M', 'alfonso', 'Pérez', '34567890', 'Mecánico', 'Taller', '2345678', '', '71234567', 'Lucía', 'gutierrez', '9876543', 'ama de casa', 'casa', '8765432', '', '77890124', 'Tío Juan', '76767676', 'Tía Rosa', '76543213', 'Aprobada', 'sus', 'ninguna', 'Completas', 1, '2025-07-29 08:57:26', '2025-07-29 08:57:26', 'activo');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ingresos`
--

CREATE TABLE `ingresos` (
  `id` int(11) NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha` date NOT NULL,
  `rubro` varchar(30) NOT NULL,
  `detalle` varchar(255) DEFAULT NULL,
  `estudiante_id` int(11) DEFAULT NULL,
  `forma_pago` varchar(20) DEFAULT NULL,
  `usuario_registro` varchar(50) DEFAULT NULL,
  `observaciones` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `ingresos`
--

INSERT INTO `ingresos` (`id`, `monto`, `fecha`, `rubro`, `detalle`, `estudiante_id`, `forma_pago`, `usuario_registro`, `observaciones`) VALUES
(32, 60.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 60 por la mensualidad de febrero.', 1, 'Efectivo', NULL, NULL),
(33, 6.00, '2025-07-29', 'ventas_productos', 'Venta de 3 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', NULL),
(34, 2.00, '2025-07-29', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', NULL),
(35, 2.00, '2025-07-29', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', NULL),
(36, 10.00, '2025-07-29', 'ventas_productos', 'Venta de 5 PILFRUT NARANJA a Bs 2.00 c/u', 1, 'Efectivo', '2', NULL),
(37, 2.00, '2025-07-29', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', 1, 'Efectivo', '2', NULL),
(38, 2.00, '2025-07-29', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', 1, 'QR', '2', NULL),
(39, 60.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 60 por la mensualidad de febrero.', 1, 'QR', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inscripciones`
--

CREATE TABLE `inscripciones` (
  `id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `codigo_estudiante` varchar(30) DEFAULT NULL,
  `nivel_id` int(11) DEFAULT NULL,
  `curso_id` int(11) DEFAULT NULL,
  `bloque_id` int(11) DEFAULT NULL,
  `turno` varchar(20) DEFAULT NULL,
  `fecha_inscripcion` date DEFAULT NULL,
  `id_beca` int(11) DEFAULT NULL,
  `estado` varchar(20) DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT current_timestamp(),
  `fecha_actualizacion` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `inscripciones`
--

INSERT INTO `inscripciones` (`id`, `estudiante_id`, `codigo_estudiante`, `nivel_id`, `curso_id`, `bloque_id`, `turno`, `fecha_inscripcion`, `id_beca`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 1, 'C2023-002', 1, 1, 1, 'Tarde', '2025-07-29', 2, 'activo', '2025-07-29 08:57:26', '2025-07-29 08:57:26');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `nivel`
--

CREATE TABLE `nivel` (
  `id` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `precio` decimal(10,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `nivel`
--

INSERT INTO `nivel` (`id`, `nombre`, `precio`) VALUES
(1, 'Primario', 2000.00),
(2, 'Kinder', 7500.00),
(3, 'Secundario', 4000.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pagos_realizados`
--

CREATE TABLE `pagos_realizados` (
  `id` int(11) NOT NULL,
  `id_compromiso` int(11) NOT NULL,
  `fecha_pago` date NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `tipo_pago` enum('cuota','material','ambos') NOT NULL,
  `detalle` varchar(255) DEFAULT NULL,
  `observacion` varchar(255) DEFAULT 'ninguna observación',
  `mes` varchar(20) DEFAULT NULL,
  `anio` int(11) DEFAULT NULL,
  `forma_pago` varchar(30) DEFAULT NULL,
  `numero_comprobante` varchar(50) DEFAULT NULL COMMENT 'Número de factura o recibo',
  `nit_ci` varchar(20) DEFAULT NULL COMMENT 'NIT o CI del pagador',
  `pdf_original` varchar(255) DEFAULT NULL COMMENT 'Ruta del PDF generado automáticamente',
  `pdf_firmado` varchar(255) DEFAULT NULL COMMENT 'Ruta del PDF escaneado con firma',
  `fecha_subida_firmado` datetime DEFAULT NULL COMMENT 'Fecha cuando se subió el comprobante firmado',
  `subido_por` varchar(100) DEFAULT NULL COMMENT 'Usuario que subió el comprobante firmado'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `pagos_realizados`
--

INSERT INTO `pagos_realizados` (`id`, `id_compromiso`, `fecha_pago`, `monto`, `tipo_pago`, `detalle`, `observacion`, `mes`, `anio`, `forma_pago`, `numero_comprobante`, `nit_ci`, `pdf_original`, `pdf_firmado`, `fecha_subida_firmado`, `subido_por`) VALUES
(15, 4, '2025-07-29', 60.00, 'cuota', 'Pago registrado el 2025-07-29: Bs 60 por la mensualidad de febrero.', 'ninguna observación', 'febrero', 2025, 'Efectivo', '565755656', '46464565', NULL, NULL, NULL, NULL),
(16, 4, '2025-07-29', 60.00, 'cuota', 'Pago registrado el 2025-07-29: Bs 60 por la mensualidad de febrero.', '345345345', 'febrero', 2025, 'QR', '5454545', '3545344', NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `productos`
--

CREATE TABLE `productos` (
  `id` int(11) NOT NULL,
  `almacen_id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `unidad` varchar(20) DEFAULT NULL,
  `categoria` varchar(50) DEFAULT NULL,
  `tipo_producto` enum('perecedero','no_perecedero') DEFAULT 'perecedero',
  `fecha_registro` date DEFAULT curdate(),
  `imagen` varchar(255) DEFAULT NULL,
  `fecha_vencimiento` date DEFAULT NULL,
  `dias_alerta_vencimiento` int(11) DEFAULT 10,
  `codigo` varchar(50) DEFAULT NULL,
  `proveedor` varchar(100) DEFAULT NULL,
  `precio_salida` decimal(10,2) DEFAULT 0.00,
  `vendible` tinyint(1) DEFAULT 1,
  `stock_inicial` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `productos`
--

INSERT INTO `productos` (`id`, `almacen_id`, `nombre`, `descripcion`, `precio_unitario`, `stock`, `unidad`, `categoria`, `tipo_producto`, `fecha_registro`, `imagen`, `fecha_vencimiento`, `dias_alerta_vencimiento`, `codigo`, `proveedor`, `precio_salida`, `vendible`, `stock_inicial`) VALUES
(57, 2, 'PILFRUT NARANJA', 'SABOR NARANJA', 1.50, 38, 'ml', 'bebidas', 'perecedero', '2025-07-29', 'imagen-1753794089342.png', '2025-08-10', 15, '40033', 'AGENCIA PIL', 2.00, 1, 50);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `roles`
--

INSERT INTO `roles` (`id`, `nombre`) VALUES
(1, 'administrador'),
(3, 'director'),
(2, 'tienda');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `usuario` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `rol_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `usuario`, `password`, `nombre_completo`, `rol_id`) VALUES
(1, 'wilson', '1234', 'wilson admin', 1),
(2, 'tienda', '1234', 'Pedro', 2),
(3, 'LicRegina', '1234', 'Regina', 3),
(4, 'Dani', '1234', 'daniela cespedez', 2),
(6, 'admin', '1234', 'pilfrut', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ventas`
--

CREATE TABLE `ventas` (
  `id` int(11) NOT NULL,
  `usuario_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `almacen_id` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `fecha` datetime DEFAULT current_timestamp(),
  `forma_pago` varchar(20) DEFAULT NULL,
  `estudiante_id` int(11) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `transaccion_id` varchar(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `ventas`
--

INSERT INTO `ventas` (`id`, `usuario_id`, `producto_id`, `almacen_id`, `cantidad`, `precio_venta`, `fecha`, `forma_pago`, `estudiante_id`, `observaciones`, `transaccion_id`) VALUES
(18, 2, 57, 2, 3, 2.00, '2025-07-29 13:02:07', 'Efectivo', NULL, NULL, '636ba3a1-9751-4e83-b600-b29165ecc2c2'),
(19, 2, 57, 2, 1, 2.00, '2025-07-29 13:14:39', 'Efectivo', NULL, NULL, 'b24c8389-5567-40ac-a686-521754b06d2f'),
(20, 2, 57, 2, 1, 2.00, '2025-07-29 13:55:32', 'Efectivo', NULL, NULL, '6beeddab-c9ca-46ba-8b07-b746b9e4cd62'),
(21, 2, 57, 2, 5, 2.00, '2025-07-29 14:01:44', 'Efectivo', 1, NULL, '4d0f5875-f684-4bfd-8aee-95c15e8946c1'),
(22, 2, 57, 2, 1, 2.00, '2025-07-29 14:01:51', 'Efectivo', 1, NULL, '27931c5d-0ad3-4e08-afdc-f67cba5e2175'),
(23, 2, 57, 2, 1, 2.00, '2025-07-29 14:50:48', 'QR', 1, NULL, 'd4b4b19e-22fb-4e45-bac3-269b83d93d1d');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `almacenes`
--
ALTER TABLE `almacenes`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `becas`
--
ALTER TABLE `becas`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `bloque`
--
ALTER TABLE `bloque`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `bloque_curso`
--
ALTER TABLE `bloque_curso`
  ADD PRIMARY KEY (`id`),
  ADD KEY `bloque_id` (`bloque_id`),
  ADD KEY `curso_id` (`curso_id`);

--
-- Indices de la tabla `compromiso_economico`
--
ALTER TABLE `compromiso_economico`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_compromiso_estudiante` (`id_estudiante`),
  ADD KEY `fk_compromiso_beca` (`id_beca`);

--
-- Indices de la tabla `consultas_comprobantes`
--
ALTER TABLE `consultas_comprobantes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `pago_id` (`pago_id`),
  ADD KEY `estudiante_id` (`estudiante_id`);

--
-- Indices de la tabla `cuentas`
--
ALTER TABLE `cuentas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nombre` (`nombre`);

--
-- Indices de la tabla `curso`
--
ALTER TABLE `curso`
  ADD PRIMARY KEY (`id`),
  ADD KEY `nivel_id` (`nivel_id`);

--
-- Indices de la tabla `estados_estudiante`
--
ALTER TABLE `estados_estudiante`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ci_estudiante` (`ci_estudiante`),
  ADD KEY `estado_id` (`estado_id`);

--
-- Indices de la tabla `ingresos`
--
ALTER TABLE `ingresos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `estudiante_id` (`estudiante_id`);

--
-- Indices de la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  ADD PRIMARY KEY (`id`),
  ADD KEY `estudiante_id` (`estudiante_id`),
  ADD KEY `nivel_id` (`nivel_id`),
  ADD KEY `curso_id` (`curso_id`),
  ADD KEY `bloque_id` (`bloque_id`),
  ADD KEY `id_beca` (`id_beca`);

--
-- Indices de la tabla `nivel`
--
ALTER TABLE `nivel`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `pagos_realizados`
--
ALTER TABLE `pagos_realizados`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_pago_compromiso` (`id_compromiso`);

--
-- Indices de la tabla `productos`
--
ALTER TABLE `productos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `almacen_id` (`almacen_id`);

--
-- Indices de la tabla `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nombre` (`nombre`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `usuario` (`usuario`),
  ADD KEY `rol_id` (`rol_id`);

--
-- Indices de la tabla `ventas`
--
ALTER TABLE `ventas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `usuario_id` (`usuario_id`),
  ADD KEY `producto_id` (`producto_id`),
  ADD KEY `almacen_id` (`almacen_id`),
  ADD KEY `idx_transaccion_id` (`transaccion_id`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `almacenes`
--
ALTER TABLE `almacenes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `becas`
--
ALTER TABLE `becas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `bloque`
--
ALTER TABLE `bloque`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `bloque_curso`
--
ALTER TABLE `bloque_curso`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `compromiso_economico`
--
ALTER TABLE `compromiso_economico`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `consultas_comprobantes`
--
ALTER TABLE `consultas_comprobantes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `cuentas`
--
ALTER TABLE `cuentas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `curso`
--
ALTER TABLE `curso`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `estados_estudiante`
--
ALTER TABLE `estados_estudiante`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `ingresos`
--
ALTER TABLE `ingresos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT de la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `nivel`
--
ALTER TABLE `nivel`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `pagos_realizados`
--
ALTER TABLE `pagos_realizados`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT de la tabla `productos`
--
ALTER TABLE `productos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=58;

--
-- AUTO_INCREMENT de la tabla `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `ventas`
--
ALTER TABLE `ventas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `bloque_curso`
--
ALTER TABLE `bloque_curso`
  ADD CONSTRAINT `bloque_curso_ibfk_1` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`),
  ADD CONSTRAINT `bloque_curso_ibfk_2` FOREIGN KEY (`curso_id`) REFERENCES `curso` (`id`);

--
-- Filtros para la tabla `compromiso_economico`
--
ALTER TABLE `compromiso_economico`
  ADD CONSTRAINT `fk_compromiso_beca` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`),
  ADD CONSTRAINT `fk_compromiso_estudiante` FOREIGN KEY (`id_estudiante`) REFERENCES `estudiantes` (`id`);

--
-- Filtros para la tabla `consultas_comprobantes`
--
ALTER TABLE `consultas_comprobantes`
  ADD CONSTRAINT `consultas_comprobantes_ibfk_1` FOREIGN KEY (`pago_id`) REFERENCES `pagos_realizados` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `consultas_comprobantes_ibfk_2` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `curso`
--
ALTER TABLE `curso`
  ADD CONSTRAINT `curso_ibfk_1` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`);

--
-- Filtros para la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  ADD CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`estado_id`) REFERENCES `estados_estudiante` (`id`);

--
-- Filtros para la tabla `ingresos`
--
ALTER TABLE `ingresos`
  ADD CONSTRAINT `ingresos_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`);

--
-- Filtros para la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  ADD CONSTRAINT `inscripciones_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`),
  ADD CONSTRAINT `inscripciones_ibfk_2` FOREIGN KEY (`nivel_id`) REFERENCES `nivel` (`id`),
  ADD CONSTRAINT `inscripciones_ibfk_3` FOREIGN KEY (`curso_id`) REFERENCES `curso` (`id`),
  ADD CONSTRAINT `inscripciones_ibfk_4` FOREIGN KEY (`bloque_id`) REFERENCES `bloque` (`id`),
  ADD CONSTRAINT `inscripciones_ibfk_5` FOREIGN KEY (`id_beca`) REFERENCES `becas` (`id`);

--
-- Filtros para la tabla `pagos_realizados`
--
ALTER TABLE `pagos_realizados`
  ADD CONSTRAINT `fk_pago_compromiso` FOREIGN KEY (`id_compromiso`) REFERENCES `compromiso_economico` (`id`);

--
-- Filtros para la tabla `productos`
--
ALTER TABLE `productos`
  ADD CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`);

--
-- Filtros para la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`);

--
-- Filtros para la tabla `ventas`
--
ALTER TABLE `ventas`
  ADD CONSTRAINT `ventas_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  ADD CONSTRAINT `ventas_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`),
  ADD CONSTRAINT `ventas_ibfk_3` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
