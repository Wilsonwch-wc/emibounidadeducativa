-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 03-08-2025 a las 16:33:17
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
(2, 'TIENDA DE LACTEOS', 'TIENDA DE LACTEOS VARIEDADES'),
(3, 'TIENDA MATERIALES ESCOLARES', 'CUADERNOS,AGENDAS,ETC');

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
(5, 'Sin beca', 0.00),
(6, 'Beca familiar', 25.00);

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
(2, 'AV CASTILLO'),
(3, 'AV LOPEZ'),
(4, 'AV. GALINDO');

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
(4, 1, 5),
(5, 1, 2),
(6, 3, 6),
(7, 4, 7);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `compromiso_economico`
--

CREATE TABLE `compromiso_economico` (
  `id` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `inscripcion_id` int(11) DEFAULT NULL,
  `id_beca` int(11) DEFAULT NULL,
  `meses_beca` varchar(100) DEFAULT NULL,
  `total_cuotas` decimal(10,2) NOT NULL,
  `total_material` decimal(10,2) NOT NULL,
  `total_general` decimal(10,2) NOT NULL,
  `cuotas` int(11) NOT NULL DEFAULT 10,
  `descuento_aplicado` decimal(5,2) NOT NULL,
  `fecha_creacion` date NOT NULL DEFAULT curdate(),
  `observacion` varchar(255) DEFAULT NULL,
  `estado_compromiso` enum('activo','concluido','cancelado','retirado') DEFAULT 'activo',
  `fecha_cambio_estado` date DEFAULT NULL,
  `observacion_estado` varchar(255) DEFAULT NULL,
  `usuario_cambio_estado` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `compromiso_economico`
--

INSERT INTO `compromiso_economico` (`id`, `id_estudiante`, `inscripcion_id`, `id_beca`, `meses_beca`, `total_cuotas`, `total_material`, `total_general`, `cuotas`, `descuento_aplicado`, `fecha_creacion`, `observacion`, `estado_compromiso`, `fecha_cambio_estado`, `observacion_estado`, `usuario_cambio_estado`) VALUES
(28, 6, 26, 1, 'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre', 1000.00, 400.00, 1400.00, 10, 0.50, '2025-08-03', NULL, 'concluido', '2025-08-03', 'Concluido automáticamente al completar pagos', NULL),
(29, 5, 27, 1, 'febrero,marzo,abril,mayo,agosto,septiembre', 1400.00, 400.00, 1800.00, 10, 0.50, '2025-08-03', NULL, 'activo', '2025-08-03', NULL, NULL);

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
(5, 3, 'B - BIZONT'),
(6, 1, 'MARANATA'),
(7, 4, 'INICIANTES');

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
  `codigo_estudiante` varchar(30) DEFAULT NULL,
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

INSERT INTO `estudiantes` (`id`, `codigo_estudiante`, `nombre`, `apellido_paterno`, `apellido_materno`, `ci_estudiante`, `fecha_nacimiento`, `lugar_nacimiento`, `direccion`, `genero`, `nombre_padre`, `apellido_padre`, `ci_padre`, `profesion_padre`, `lugar_trabajo_padre`, `telefono_domicilio_padre`, `telefono_oficina_padre`, `telefono_celular_padre`, `nombre_madre`, `apellido_madre`, `ci_madre`, `profesion_madre`, `lugar_trabajo_madre`, `telefono_domicilio_madre`, `telefono_oficina_madre`, `telefono_celular_madre`, `autorizado1_nombre`, `autorizado1_telefono`, `autorizado2_nombre`, `autorizado2_telefono`, `evaluacion_psicologica`, `seguro_medico`, `alergias`, `vacunas`, `estado_id`, `fecha_creacion`, `fecha_actualizacion`, `estado`) VALUES
(5, 'C2025-004', 'wilson', 'Pérez', 'Vargas', '2345678', '1999-08-22', 'COCHABAMBA', 'Junin y Aroma', 'M', 'Oscar', 'Fernández', '67958901', 'Mecánico', 'Mercado', '2345678', '', '71234567', 'Lucía', 'gutierrez', '9876543', 'ama de casa', 'Hospital', '8765432', '65453345', '67879809', 'Tía Ana', '76767676', 'Tío Luis', '78787878', 'Aprobada', 'sus', 'Ninguna', 'Completas', 1, '2025-07-29 13:06:17', '2025-08-02 15:50:52', 'activo'),
(6, NULL, 'Alex', 'Quiroz', 'Morales', '76767689', '2009-09-20', 'COCHABAMBA', 'ZONA SUR', 'M', 'FERNANDO', 'QUIROZ', '57655645', 'AYUDANTE', 'OBRA', '', '', '67968909', 'SOFIA', 'MORALEZ', '45346590', 'SECRETARIA', 'OFICINA', '', '', '67867898', 'TIA LUCIA', '34343434', 'TIO JUAN', '45653454', 'NINGUNA', 'SUS', 'NINGUNA', 'COMPLETAS', 1, '2025-07-30 09:50:56', '2025-07-30 09:50:56', 'activo');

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
(40, 50.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 50 por la mensualidad de febrero.', 5, 'Efectivo', NULL, NULL),
(41, 50.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 50 por la mensualidad de febrero y Bs 15 por material didáctico.', 5, 'Efectivo', NULL, NULL),
(42, 15.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 50 por la mensualidad de febrero y Bs 15 por material didáctico.', 5, 'Efectivo', NULL, NULL),
(43, 15.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 15 por la mensualidad de febrero.', 5, 'Efectivo', NULL, NULL),
(44, 50.00, '2025-07-29', 'cuotas_material', 'Pago registrado el 2025-07-29: Bs 50 por la mensualidad de febrero.', 5, 'Efectivo', NULL, NULL),
(45, 6.00, '2025-07-30', 'ventas_productos', 'Venta de 3 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'QR', '2', NULL),
(46, 60.00, '2025-07-30', 'cuotas_material', 'Pago registrado el 2025-07-30: Bs 60 por la mensualidad de febrero.', 5, 'Efectivo', NULL, NULL),
(47, 125.00, '2025-07-30', 'ventas_productos', 'Venta de 5 AGENDA a Bs 25.00 c/u', 5, 'Efectivo', '2', NULL),
(48, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', 5, 'Efectivo', '2', NULL),
(49, 2.00, '2025-07-30', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', 5, 'Efectivo', '2', NULL),
(50, 4.00, '2025-07-30', 'ventas_productos', 'Venta de 2 PILFRUT NARANJA a Bs 2.00 c/u', 5, 'Efectivo', '2', NULL),
(51, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', 5, 'QR', '2', NULL),
(52, 2.00, '2025-07-30', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', 5, 'QR', '2', NULL),
(53, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', 5, 'Efectivo', '2', NULL),
(54, 2.00, '2025-07-30', 'ventas_productos', 'Venta de 1 PILFRUT NARANJA a Bs 2.00 c/u', 5, 'Efectivo', '2', NULL),
(55, 8.00, '2025-07-30', 'ventas_productos', 'Venta de 4 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', NULL),
(56, 6.00, '2025-07-30', 'ventas_productos', 'Venta de 3 PILFRUT NARANJA a Bs 2.00 c/u', 6, 'QR', '2', NULL),
(57, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', 6, 'Efectivo', '2', NULL),
(58, 4.00, '2025-07-30', 'ventas_productos', 'Venta de 2 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', NULL),
(59, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', NULL, 'Efectivo', '2', NULL),
(60, 6.00, '2025-07-30', 'ventas_productos', 'Venta de 3 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', 'Compra realizada el 30/7/2025, 10:15:32 - Producto: PILFRUT NARANJA - Cantidad: 3 - Total: Bs 6.00 - Pagado con: Efectivo'),
(61, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', NULL, 'Efectivo', '2', 'Compra realizada el 30/7/2025, 10:15:32 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo'),
(62, 6.00, '2025-07-30', 'ventas_productos', 'Venta de 3 PILFRUT NARANJA a Bs 2.00 c/u', NULL, 'Efectivo', '2', 'Compra realizada el 30/7/2025, 10:29:42 - Producto: PILFRUT NARANJA - Cantidad: 3 - Total: Bs 6.00 - Pagado con: Efectivo'),
(63, 25.00, '2025-07-30', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', NULL, 'Efectivo', '2', 'Compra realizada el 30/7/2025, 10:37:01 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo'),
(64, 160.00, '2025-07-30', 'cuotas_material', 'Pago registrado el 2025-07-30: Bs 160 por la mensualidad de febrero.', 6, 'Efectivo', NULL, NULL),
(65, 2280.00, '2025-07-30', 'cuotas_material', 'Pago completo registrado el 2025-07-30: Bs 2280 por todo lo pendiente (cuotas: Bs 1880 + material: Bs 400).', 5, 'Efectivo', NULL, NULL),
(66, 2280.00, '2025-07-30', 'cuotas_material', 'Pago completo registrado el 2025-07-30: Bs 2280 por todo lo pendiente (cuotas: Bs 1880 + material: Bs 400).', 5, 'Transferencia', NULL, NULL),
(67, 560.00, '2025-07-30', 'cuotas_material', 'Pago de meses específicos registrado el 2025-07-30: Bs 560 por los meses: Febrero, Marzo, Abril.', 5, 'Efectivo', NULL, NULL),
(68, 50.00, '2025-07-30', 'cuotas_material', 'Pago registrado el 2025-07-30: Bs 50 por la mensualidad de mayo.', 5, 'QR', NULL, NULL),
(69, 150.00, '2025-07-30', 'cuotas_material', 'Pago de meses específicos registrado el 2025-07-30: Bs 150 por los meses: Mayo (Bs 150).', 5, 'Efectivo', NULL, NULL),
(70, 160.00, '2025-07-30', 'cuotas_material', 'Pago de meses específicos registrado el 2025-07-30: Bs 160 por los meses: Junio (Bs 160).', 5, 'Efectivo', NULL, NULL),
(71, 50.00, '2025-07-30', 'cuotas_material', 'Pago de meses específicos registrado el 2025-07-30: Bs 50 (cuotas: Bs 50, material: Bs 0) por los meses: Julio.', 5, 'Efectivo', NULL, NULL),
(72, 200.00, '2025-07-30', 'cuotas_material', 'Pago por 1 mes(es): febrero - Cuota: Bs 200 - Material: Bs 0 - 2025-07-30', 5, 'Efectivo', NULL, NULL),
(73, 100.00, '2025-07-30', 'cuotas_material', 'Pago por 1 mes(es): marzo - Cuota: Bs 100 - Material: Bs 0 - 2025-07-30', 5, 'Efectivo', NULL, NULL),
(74, 100.00, '2025-07-30', 'cuotas_material', 'Pago por 1 mes(es): marzo - Cuota: Bs 100 - Material: Bs 0 - 2025-07-30', 5, 'Efectivo', NULL, NULL),
(75, 25.00, '2025-07-31', 'ventas_productos', 'Venta de 1 AGENDA a Bs 25.00 c/u', NULL, 'Efectivo', '2', 'Compra realizada el 31/7/2025, 10:24:25 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo'),
(76, 290.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): febrero - Cuota: Bs 240 - Material: Bs 50 - 2025-08-02', 6, 'QR', NULL, NULL),
(77, 240.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): febrero - Cuota: Bs 240 - 2025-08-02', 6, 'QR', NULL, NULL),
(78, 60.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 60 - 2025-08-02', 6, 'QR', NULL, NULL),
(79, 150.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): marzo - Cuota: Bs 150 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(80, 20.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 20 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(81, 200.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): febrero - Cuota: Bs 200 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(82, 200.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): marzo - Cuota: Bs 200 - 2025-08-02', 5, 'QR', NULL, NULL),
(83, 160.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): abril - Cuota: Bs 160 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(84, 60.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): mayo - Cuota: Bs 60 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(85, 50.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): mayo - Cuota: Bs 50 - 2025-08-02', 5, 'QR', NULL, NULL),
(86, 250.00, '2025-08-02', 'cuotas_material', 'Pago por 2 mes(es): mayo, junio - Cuota: Bs 250 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(87, 100.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(88, 75.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): junio - Cuota: Bs 75 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(89, 200.00, '2025-08-02', 'cuotas_material', 'Pago por 1 mes(es): febrero - Cuota: Bs 200 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(90, 360.00, '2025-08-02', 'cuotas_material', 'Pago por 2 mes(es): marzo, abril - Cuota: Bs 360 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(91, 400.00, '2025-08-02', 'cuotas_material', 'Pago por 2 mes(es): febrero, marzo - Cuota: Bs 400 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(92, 400.00, '2025-08-02', 'cuotas_material', 'Pago por 2 mes(es): febrero, marzo - Cuota: Bs 400 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(93, 520.00, '2025-08-02', 'cuotas_material', 'Pago por 3 mes(es): abril, mayo, junio - Cuota: Bs 520 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(94, 560.00, '2025-08-02', 'cuotas_material', 'Pago por 3 mes(es): febrero, marzo, abril - Cuota: Bs 560 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(95, 560.00, '2025-08-02', 'cuotas_material', 'Pago por 3 mes(es): febrero, marzo, abril - Cuota: Bs 560 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(96, 200.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 200 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(97, 200.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 200 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(98, 160.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(99, 160.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 160 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(100, 100.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(101, 60.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 60 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(102, 100.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(103, 100.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 100 - 2025-08-02', 5, 'QR', NULL, NULL),
(104, 150.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 150 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(105, 50.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 50 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(106, 100.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(107, 60.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 60 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(108, 100.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 100 - 2025-08-02', 5, 'QR', NULL, NULL),
(109, 100.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(110, 100.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(111, 100.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(112, 100.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(113, 100.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 100 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(114, 120.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 120 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(115, 120.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 120 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(116, 240.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 240 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(117, 240.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 240 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(118, 240.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 240 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(119, 150.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 150 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(120, 320.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 320 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(121, 50.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 50 - 2025-08-02', 5, 'Efectivo', NULL, NULL),
(122, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(123, 160.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(124, 160.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(125, 200.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(126, 200.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(127, 200.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(128, 200.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(129, 200.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(130, 200.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(131, 200.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(132, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(133, 160.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(134, 160.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(135, 200.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(136, 200.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(137, 200.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(138, 200.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(139, 200.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(140, 200.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(141, 200.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(142, 400.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 400 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(143, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(144, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(145, 160.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(146, 160.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(147, 200.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(148, 200.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(149, 200.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(150, 200.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(151, 200.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(152, 200.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(153, 200.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(154, 400.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 400 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(155, 600.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 600 - 2025-08-02', 6, 'QR', NULL, NULL),
(156, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(157, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(158, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(159, 160.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(160, 160.00, '2025-08-02', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(161, 200.00, '2025-08-02', 'cuotas_material', 'Pago de mayo - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(162, 200.00, '2025-08-02', 'cuotas_material', 'Pago de junio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(163, 200.00, '2025-08-02', 'cuotas_material', 'Pago de julio - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(164, 200.00, '2025-08-02', 'cuotas_material', 'Pago de agosto - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(165, 200.00, '2025-08-02', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(166, 200.00, '2025-08-02', 'cuotas_material', 'Pago de octubre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(167, 200.00, '2025-08-02', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 200 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(168, 400.00, '2025-08-02', 'cuotas_material', 'Pago de material didáctico - Bs 400 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(169, 160.00, '2025-08-02', 'cuotas_material', 'Pago de febrero - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(170, 160.00, '2025-08-02', 'cuotas_material', 'Pago de marzo - Cuota: Bs 160 - 2025-08-02', 6, 'Efectivo', NULL, NULL),
(171, 160.00, '2025-08-03', 'cuotas_material', 'Pago de abril - Cuota: Bs 160 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(172, 100.00, '2025-08-03', 'cuotas_material', 'Pago de febrero - Cuota: Bs 100 - 2025-08-03', 5, 'Efectivo', NULL, NULL),
(173, 100.00, '2025-08-03', 'cuotas_material', 'Pago de marzo - Cuota: Bs 100 - 2025-08-03', 5, 'Efectivo', NULL, NULL),
(174, 100.00, '2025-08-03', 'cuotas_material', 'Pago de abril - Cuota: Bs 100 - 2025-08-03', 5, 'Efectivo', NULL, NULL),
(175, 100.00, '2025-08-03', 'cuotas_material', 'Pago de febrero - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(176, 100.00, '2025-08-03', 'cuotas_material', 'Pago de marzo - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(177, 100.00, '2025-08-03', 'cuotas_material', 'Pago de abril - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(178, 100.00, '2025-08-03', 'cuotas_material', 'Pago de mayo - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(179, 100.00, '2025-08-03', 'cuotas_material', 'Pago de junio - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(180, 100.00, '2025-08-03', 'cuotas_material', 'Pago de julio - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(181, 100.00, '2025-08-03', 'cuotas_material', 'Pago de agosto - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(182, 100.00, '2025-08-03', 'cuotas_material', 'Pago de septiembre - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(183, 100.00, '2025-08-03', 'cuotas_material', 'Pago de octubre - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(184, 100.00, '2025-08-03', 'cuotas_material', 'Pago de noviembre - Cuota: Bs 100 - 2025-08-03', 6, 'Efectivo', NULL, NULL),
(185, 400.00, '2025-08-03', 'cuotas_material', 'Pago de material didáctico - Bs 400 - 2025-08-03', 6, 'Efectivo', NULL, NULL);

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
  `meses_beca` varchar(150) DEFAULT NULL,
  `estado` varchar(20) DEFAULT 'activo',
  `fecha_creacion` datetime DEFAULT current_timestamp(),
  `fecha_actualizacion` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `inscripciones`
--

INSERT INTO `inscripciones` (`id`, `estudiante_id`, `codigo_estudiante`, `nivel_id`, `curso_id`, `bloque_id`, `turno`, `fecha_inscripcion`, `id_beca`, `meses_beca`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(26, 6, 'C2025-001', 1, 1, 1, 'tarde', '2025-08-03', 1, 'febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre', 'activo', '2025-08-03 10:30:55', '2025-08-03 10:30:55'),
(27, 5, 'C2025-002', 1, 6, 3, 'tarde', '2025-08-03', 1, 'febrero,marzo,abril,mayo,agosto,septiembre', 'activo', '2025-08-03 10:31:41', '2025-08-03 10:31:41');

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
(3, 'Secundario', 4000.00),
(4, 'Universidad', 4500.00);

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
(130, 29, '2025-08-03', 100.00, 'cuota', 'Pago de febrero - Cuota: Bs 100 - 2025-08-03', 'Pago de febrero', 'febrero', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(131, 29, '2025-08-03', 100.00, 'cuota', 'Pago de marzo - Cuota: Bs 100 - 2025-08-03', 'Pago de marzo', 'marzo', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(132, 29, '2025-08-03', 100.00, 'cuota', 'Pago de abril - Cuota: Bs 100 - 2025-08-03', 'Pago de abril', 'abril', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(133, 28, '2025-08-03', 100.00, 'cuota', 'Pago de febrero - Cuota: Bs 100 - 2025-08-03', 'Pago de febrero', 'febrero', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(134, 28, '2025-08-03', 100.00, 'cuota', 'Pago de marzo - Cuota: Bs 100 - 2025-08-03', 'Pago de marzo', 'marzo', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(135, 28, '2025-08-03', 100.00, 'cuota', 'Pago de abril - Cuota: Bs 100 - 2025-08-03', 'Pago de abril', 'abril', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(136, 28, '2025-08-03', 100.00, 'cuota', 'Pago de mayo - Cuota: Bs 100 - 2025-08-03', 'Pago de mayo', 'mayo', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(137, 28, '2025-08-03', 100.00, 'cuota', 'Pago de junio - Cuota: Bs 100 - 2025-08-03', 'Pago de junio', 'junio', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(138, 28, '2025-08-03', 100.00, 'cuota', 'Pago de julio - Cuota: Bs 100 - 2025-08-03', 'Pago de julio', 'julio', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(139, 28, '2025-08-03', 100.00, 'cuota', 'Pago de agosto - Cuota: Bs 100 - 2025-08-03', 'Pago de agosto', 'agosto', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(140, 28, '2025-08-03', 100.00, 'cuota', 'Pago de septiembre - Cuota: Bs 100 - 2025-08-03', 'Pago de septiembre', 'septiembre', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(141, 28, '2025-08-03', 100.00, 'cuota', 'Pago de octubre - Cuota: Bs 100 - 2025-08-03', 'Pago de octubre', 'octubre', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(142, 28, '2025-08-03', 100.00, 'cuota', 'Pago de noviembre - Cuota: Bs 100 - 2025-08-03', 'Pago de noviembre', 'noviembre', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL),
(143, 28, '2025-08-03', 400.00, 'material', 'Pago de material didáctico - Bs 400 - 2025-08-03', 'Pago de material didáctico', 'general', 2025, 'Efectivo', NULL, NULL, NULL, NULL, NULL, NULL);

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
(57, 2, 'PILFRUT NARANJA', 'SABOR NARANJA', 1.50, 15, 'ml', 'bebidas', 'perecedero', '2025-07-29', 'imagen-1753794089342.png', '2025-08-10', 15, '40033', 'AGENCIA PIL', 2.00, 1, 50),
(58, 3, 'AGENDA', 'COLOR ROJO', 20.00, 37, 'unidad', 'material escolar', 'no_perecedero', '2025-07-29', 'imagen-1753835914788.png', NULL, 10, '40033', 'FABEL CASTEL', 25.00, 1, 50);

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
(3, 'LicRegina', '1234', 'Regina', 3);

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
(31, 2, 58, 3, 1, 25.00, '2025-07-30 13:59:40', 'Efectivo', 5, NULL, '943c33c2-47c4-4b25-92d8-0df61117d9e9'),
(32, 2, 57, 2, 1, 2.00, '2025-07-30 13:59:40', 'Efectivo', 5, NULL, '943c33c2-47c4-4b25-92d8-0df61117d9e9'),
(33, 2, 57, 2, 4, 2.00, '2025-07-30 14:07:53', 'Efectivo', NULL, NULL, '840b1c0c-0f8a-4c9f-a275-e5f3c1d88b6f'),
(34, 2, 57, 2, 3, 2.00, '2025-07-30 14:08:00', 'QR', 6, NULL, '568a7f1d-ca14-4e72-853d-dfddcb0328a5'),
(35, 2, 58, 3, 1, 25.00, '2025-07-30 14:08:09', 'Efectivo', 6, NULL, '6f8b65ef-352d-4dd4-af5c-0f316a082ed8'),
(36, 2, 57, 2, 2, 2.00, '2025-07-30 14:08:46', 'Efectivo', NULL, NULL, 'cb727071-ba29-4e75-9d6b-5aebd02bff49'),
(37, 2, 58, 3, 1, 25.00, '2025-07-30 14:08:46', 'Efectivo', NULL, NULL, 'cb727071-ba29-4e75-9d6b-5aebd02bff49'),
(38, 2, 57, 2, 3, 2.00, '2025-07-30 14:15:32', 'Efectivo', NULL, 'Compra realizada el 30/7/2025, 10:15:32 - Producto: PILFRUT NARANJA - Cantidad: 3 - Total: Bs 6.00 - Pagado con: Efectivo', 'da97f841-dfc7-49dd-b47b-26f74e6d8fa8'),
(39, 2, 58, 3, 1, 25.00, '2025-07-30 14:15:32', 'Efectivo', NULL, 'Compra realizada el 30/7/2025, 10:15:32 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo', 'da97f841-dfc7-49dd-b47b-26f74e6d8fa8'),
(40, 2, 57, 2, 3, 2.00, '2025-07-30 14:29:42', 'Efectivo', NULL, 'Compra realizada el 30/7/2025, 10:29:42 - Producto: PILFRUT NARANJA - Cantidad: 3 - Total: Bs 6.00 - Pagado con: Efectivo', 'b954aea8-f4c4-42ed-8379-6a97c1b4aab7'),
(41, 2, 58, 3, 1, 25.00, '2025-07-30 14:37:01', 'Efectivo', NULL, 'Compra realizada el 30/7/2025, 10:37:01 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo', '1dcae077-3c05-4bd7-817b-c05b1fcc20bf'),
(42, 2, 58, 3, 1, 25.00, '2025-07-31 14:24:25', 'Efectivo', NULL, 'Compra realizada el 31/7/2025, 10:24:25 - Producto: AGENDA - Cantidad: 1 - Total: Bs 25.00 - Pagado con: Efectivo', 'bb871227-15a6-4026-a4fa-3d34ea00e270');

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
  ADD KEY `fk_compromiso_beca` (`id_beca`),
  ADD KEY `idx_compromiso_inscripcion` (`inscripcion_id`),
  ADD KEY `idx_compromiso_estudiante_inscripcion` (`id_estudiante`,`inscripcion_id`),
  ADD KEY `idx_estado_compromiso` (`estado_compromiso`),
  ADD KEY `idx_estudiante_estado` (`id_estudiante`,`estado_compromiso`);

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
  ADD UNIQUE KEY `codigo_estudiante` (`codigo_estudiante`),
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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `becas`
--
ALTER TABLE `becas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `bloque`
--
ALTER TABLE `bloque`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `bloque_curso`
--
ALTER TABLE `bloque_curso`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de la tabla `compromiso_economico`
--
ALTER TABLE `compromiso_economico`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=30;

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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de la tabla `estados_estudiante`
--
ALTER TABLE `estados_estudiante`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `ingresos`
--
ALTER TABLE `ingresos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=186;

--
-- AUTO_INCREMENT de la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT de la tabla `nivel`
--
ALTER TABLE `nivel`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `pagos_realizados`
--
ALTER TABLE `pagos_realizados`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=144;

--
-- AUTO_INCREMENT de la tabla `productos`
--
ALTER TABLE `productos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=59;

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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=43;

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
  ADD CONSTRAINT `fk_compromiso_estudiante` FOREIGN KEY (`id_estudiante`) REFERENCES `estudiantes` (`id`),
  ADD CONSTRAINT `fk_compromiso_inscripcion` FOREIGN KEY (`inscripcion_id`) REFERENCES `inscripciones` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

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
