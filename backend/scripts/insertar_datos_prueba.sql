-- Script para insertar datos de prueba para el agente inteligente
-- Ejecutar con: node scripts/ejecutar_datos_prueba.js

-- Limpiar datos existentes (opcional, comentar si no quieres borrar)
-- DELETE FROM pagos_realizados;
-- DELETE FROM pagos_mensuales;
-- DELETE FROM compromiso_economico;
-- DELETE FROM inscripciones;
-- DELETE FROM estudiantes WHERE id > 2; -- Mantener los 2 estudiantes existentes

-- Insertar más estudiantes
INSERT INTO estudiantes (nombre, apellido_paterno, apellido_materno, ci_estudiante, fecha_nacimiento, lugar_nacimiento, genero, direccion, nombre_padre, apellido_padre, ci_padre, nombre_madre, apellido_madre, ci_madre, telefono_domicilio_padre, telefono_domicilio_madre, codigo_estudiante, estado_id) VALUES
('María', 'González', 'López', '1234567', '2010-05-15', 'La Paz', 'femenino', 'Av. 16 de Julio #123', 'Carlos', 'González', '2345678', 'Ana', 'López', '3456789', '70123456', '70123457', 'EST1234567', 1),
('Juan', 'Pérez', 'Martínez', '2345678', '2009-08-20', 'Cochabamba', 'masculino', 'Av. Heroínas #456', 'Pedro', 'Pérez', '3456789', 'Laura', 'Martínez', '4567890', '70234567', '70234568', 'EST2345678', 1),
('Sofía', 'Ramírez', 'Torres', '3456789', '2011-03-10', 'Santa Cruz', 'femenino', 'Av. Banzer #789', 'Luis', 'Ramírez', '4567890', 'Carmen', 'Torres', '5678901', '70345678', '70345679', 'EST3456789', 1),
('Diego', 'Sánchez', 'Vargas', '4567890', '2010-11-25', 'La Paz', 'masculino', 'Av. Mariscal Santa Cruz #321', 'Roberto', 'Sánchez', '5678901', 'Patricia', 'Vargas', '6789012', '70456789', '70456790', 'EST4567890', 1),
('Valentina', 'Morales', 'Jiménez', '5678901', '2012-01-30', 'El Alto', 'femenino', 'Av. 6 de Marzo #654', 'Fernando', 'Morales', '6789012', 'Rosa', 'Jiménez', '7890123', '70567890', '70567891', 'EST5678901', 1);

-- Obtener IDs de estudiantes insertados
SET @maria_id = (SELECT id FROM estudiantes WHERE ci_estudiante = '1234567');
SET @juan_id = (SELECT id FROM estudiantes WHERE ci_estudiante = '2345678');
SET @sofia_id = (SELECT id FROM estudiantes WHERE ci_estudiante = '3456789');
SET @diego_id = (SELECT id FROM estudiantes WHERE ci_estudiante = '4567890');
SET @valentina_id = (SELECT id FROM estudiantes WHERE ci_estudiante = '5678901');

-- Insertar inscripciones para el año 2026
INSERT INTO inscripciones (estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id, turno, fecha_inscripcion, id_beca, estado, gestion_academica) VALUES
(@maria_id, 'EST1234567', 1, 1, 1, 'Mañana', '2026-01-15', NULL, 'activo', 2026),
(@juan_id, 'EST2345678', 2, 2, 1, 'Tarde', '2026-01-16', NULL, 'activo', 2026),
(@sofia_id, 'EST3456789', 1, 1, 1, 'Mañana', '2026-01-17', NULL, 'activo', 2026),
(@diego_id, 'EST4567890', 3, 3, 1, 'Tarde', '2026-01-18', NULL, 'activo', 2026),
(@valentina_id, 'EST5678901', 1, 1, 1, 'Mañana', '2026-01-19', 1, 'activo', 2026);

-- Obtener IDs de inscripciones
SET @maria_insc = (SELECT id FROM inscripciones WHERE estudiante_id = @maria_id AND gestion_academica = 2026);
SET @juan_insc = (SELECT id FROM inscripciones WHERE estudiante_id = @juan_id AND gestion_academica = 2026);
SET @sofia_insc = (SELECT id FROM inscripciones WHERE estudiante_id = @sofia_id AND gestion_academica = 2026);
SET @diego_insc = (SELECT id FROM inscripciones WHERE estudiante_id = @diego_id AND gestion_academica = 2026);
SET @valentina_insc = (SELECT id FROM inscripciones WHERE estudiante_id = @valentina_id AND gestion_academica = 2026);

-- Insertar compromisos económicos
INSERT INTO compromiso_economico (id_estudiante, inscripcion_id, id_beca, total_cuotas, total_material, total_general, cuotas, descuento_aplicado, fecha_creacion, estado_compromiso) VALUES
(@maria_id, @maria_insc, NULL, 5000.00, 500.00, 5500.00, 10, 0.00, '2026-01-15', 'activo'),
(@juan_id, @juan_insc, NULL, 4500.00, 450.00, 4950.00, 10, 0.00, '2026-01-16', 'activo'),
(@sofia_id, @sofia_insc, NULL, 5000.00, 500.00, 5500.00, 10, 0.00, '2026-01-17', 'activo'),
(@diego_id, @diego_insc, NULL, 5000.00, 500.00, 5500.00, 10, 0.00, '2026-01-18', 'activo'),
(@valentina_id, @valentina_insc, 1, 4500.00, 450.00, 4950.00, 10, 10.00, '2026-01-19', 'activo');

-- Obtener IDs de compromisos
SET @maria_comp = (SELECT id FROM compromiso_economico WHERE id_estudiante = @maria_id AND inscripcion_id = @maria_insc);
SET @juan_comp = (SELECT id FROM compromiso_economico WHERE id_estudiante = @juan_id AND inscripcion_id = @juan_insc);
SET @sofia_comp = (SELECT id FROM compromiso_economico WHERE id_estudiante = @sofia_id AND inscripcion_id = @sofia_insc);
SET @diego_comp = (SELECT id FROM compromiso_economico WHERE id_estudiante = @diego_id AND inscripcion_id = @diego_insc);
SET @valentina_comp = (SELECT id FROM compromiso_economico WHERE id_estudiante = @valentina_id AND inscripcion_id = @valentina_insc);

-- Insertar pagos mensuales para María (algunos pagados, algunos pendientes)
INSERT INTO pagos_mensuales (id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente, fecha_vencimiento, estado) VALUES
(@maria_comp, 2, 2026, 'febrero', 0, 0.00, 500.00, 0.00, 500.00, 500.00, 0.00, '2026-02-28', 'pagado'),
(@maria_comp, 3, 2026, 'marzo', 0, 0.00, 500.00, 0.00, 500.00, 500.00, 0.00, '2026-03-31', 'pagado'),
(@maria_comp, 4, 2026, 'abril', 0, 0.00, 500.00, 0.00, 500.00, 300.00, 200.00, '2026-04-30', 'parcial'),
(@maria_comp, 5, 2026, 'mayo', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-05-31', 'pendiente'),
(@maria_comp, 6, 2026, 'junio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-06-30', 'pendiente'),
(@maria_comp, 7, 2026, 'julio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-07-31', 'pendiente'),
(@maria_comp, 8, 2026, 'agosto', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-08-31', 'pendiente'),
(@maria_comp, 9, 2026, 'septiembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-09-30', 'pendiente'),
(@maria_comp, 10, 2026, 'octubre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-10-31', 'pendiente'),
(@maria_comp, 11, 2026, 'noviembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-11-30', 'pendiente');

-- Insertar pagos mensuales para Juan (todos pagados)
INSERT INTO pagos_mensuales (id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente, fecha_vencimiento, estado) VALUES
(@juan_comp, 2, 2026, 'febrero', 0, 0.00, 450.00, 0.00, 450.00, 450.00, 0.00, '2026-02-28', 'pagado'),
(@juan_comp, 3, 2026, 'marzo', 0, 0.00, 450.00, 0.00, 450.00, 450.00, 0.00, '2026-03-31', 'pagado'),
(@juan_comp, 4, 2026, 'abril', 0, 0.00, 450.00, 0.00, 450.00, 450.00, 0.00, '2026-04-30', 'pagado'),
(@juan_comp, 5, 2026, 'mayo', 0, 0.00, 450.00, 0.00, 450.00, 450.00, 0.00, '2026-05-31', 'pagado'),
(@juan_comp, 6, 2026, 'junio', 0, 0.00, 450.00, 0.00, 450.00, 450.00, 0.00, '2026-06-30', 'pagado'),
(@juan_comp, 7, 2026, 'julio', 0, 0.00, 450.00, 0.00, 450.00, 0.00, 450.00, '2026-07-31', 'pendiente'),
(@juan_comp, 8, 2026, 'agosto', 0, 0.00, 450.00, 0.00, 450.00, 0.00, 450.00, '2026-08-31', 'pendiente'),
(@juan_comp, 9, 2026, 'septiembre', 0, 0.00, 450.00, 0.00, 450.00, 0.00, 450.00, '2026-09-30', 'pendiente'),
(@juan_comp, 10, 2026, 'octubre', 0, 0.00, 450.00, 0.00, 450.00, 0.00, 450.00, '2026-10-31', 'pendiente'),
(@juan_comp, 11, 2026, 'noviembre', 0, 0.00, 450.00, 0.00, 450.00, 0.00, 450.00, '2026-11-30', 'pendiente');

-- Insertar pagos mensuales para Sofía (algunos vencidos)
INSERT INTO pagos_mensuales (id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente, fecha_vencimiento, estado) VALUES
(@sofia_comp, 2, 2026, 'febrero', 0, 0.00, 500.00, 0.00, 500.00, 500.00, 0.00, '2026-02-28', 'pagado'),
(@sofia_comp, 3, 2026, 'marzo', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-03-31', 'vencido'),
(@sofia_comp, 4, 2026, 'abril', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-04-30', 'vencido'),
(@sofia_comp, 5, 2026, 'mayo', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-05-31', 'pendiente'),
(@sofia_comp, 6, 2026, 'junio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-06-30', 'pendiente'),
(@sofia_comp, 7, 2026, 'julio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-07-31', 'pendiente'),
(@sofia_comp, 8, 2026, 'agosto', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-08-31', 'pendiente'),
(@sofia_comp, 9, 2026, 'septiembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-09-30', 'pendiente'),
(@sofia_comp, 10, 2026, 'octubre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-10-31', 'pendiente'),
(@sofia_comp, 11, 2026, 'noviembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-11-30', 'pendiente');

-- Insertar pagos mensuales para Diego (todos pendientes)
INSERT INTO pagos_mensuales (id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente, fecha_vencimiento, estado) VALUES
(@diego_comp, 2, 2026, 'febrero', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-02-28', 'pendiente'),
(@diego_comp, 3, 2026, 'marzo', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-03-31', 'pendiente'),
(@diego_comp, 4, 2026, 'abril', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-04-30', 'pendiente'),
(@diego_comp, 5, 2026, 'mayo', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-05-31', 'pendiente'),
(@diego_comp, 6, 2026, 'junio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-06-30', 'pendiente'),
(@diego_comp, 7, 2026, 'julio', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-07-31', 'pendiente'),
(@diego_comp, 8, 2026, 'agosto', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-08-31', 'pendiente'),
(@diego_comp, 9, 2026, 'septiembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-09-30', 'pendiente'),
(@diego_comp, 10, 2026, 'octubre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-10-31', 'pendiente'),
(@diego_comp, 11, 2026, 'noviembre', 0, 0.00, 500.00, 0.00, 500.00, 0.00, 500.00, '2026-11-30', 'pendiente');

-- Insertar pagos mensuales para Valentina (con beca del 10%)
INSERT INTO pagos_mensuales (id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente, fecha_vencimiento, estado) VALUES
(@valentina_comp, 2, 2026, 'febrero', 1, 10.00, 450.00, 45.00, 405.00, 405.00, 0.00, '2026-02-28', 'pagado'),
(@valentina_comp, 3, 2026, 'marzo', 1, 10.00, 450.00, 45.00, 405.00, 405.00, 0.00, '2026-03-31', 'pagado'),
(@valentina_comp, 4, 2026, 'abril', 1, 10.00, 450.00, 45.00, 405.00, 405.00, 0.00, '2026-04-30', 'pagado'),
(@valentina_comp, 5, 2026, 'mayo', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-05-31', 'pendiente'),
(@valentina_comp, 6, 2026, 'junio', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-06-30', 'pendiente'),
(@valentina_comp, 7, 2026, 'julio', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-07-31', 'pendiente'),
(@valentina_comp, 8, 2026, 'agosto', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-08-31', 'pendiente'),
(@valentina_comp, 9, 2026, 'septiembre', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-09-30', 'pendiente'),
(@valentina_comp, 10, 2026, 'octubre', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-10-31', 'pendiente'),
(@valentina_comp, 11, 2026, 'noviembre', 1, 10.00, 450.00, 45.00, 405.00, 0.00, 405.00, '2026-11-30', 'pendiente');

-- Insertar pagos realizados para María
INSERT INTO pagos_realizados (id_compromiso, fecha_pago, monto, tipo_pago, detalle, mes, anio, forma_pago) VALUES
(@maria_comp, '2026-02-15', 500.00, 'cuota', 'Pago de febrero - Cuota: Bs 500', 'febrero', 2026, 'Efectivo'),
(@maria_comp, '2026-03-10', 500.00, 'cuota', 'Pago de marzo - Cuota: Bs 500', 'marzo', 2026, 'Transferencia'),
(@maria_comp, '2026-04-05', 300.00, 'cuota', 'Pago parcial de abril - Cuota: Bs 500', 'abril', 2026, 'Efectivo');

-- Insertar pagos realizados para Juan
INSERT INTO pagos_realizados (id_compromiso, fecha_pago, monto, tipo_pago, detalle, mes, anio, forma_pago) VALUES
(@juan_comp, '2026-02-20', 450.00, 'cuota', 'Pago de febrero - Cuota: Bs 450', 'febrero', 2026, 'Efectivo'),
(@juan_comp, '2026-03-12', 450.00, 'cuota', 'Pago de marzo - Cuota: Bs 450', 'marzo', 2026, 'Transferencia'),
(@juan_comp, '2026-04-08', 450.00, 'cuota', 'Pago de abril - Cuota: Bs 450', 'abril', 2026, 'Efectivo'),
(@juan_comp, '2026-05-03', 450.00, 'cuota', 'Pago de mayo - Cuota: Bs 450', 'mayo', 2026, 'Transferencia'),
(@juan_comp, '2026-06-01', 450.00, 'cuota', 'Pago de junio - Cuota: Bs 450', 'junio', 2026, 'Efectivo');

-- Insertar pagos realizados para Sofía
INSERT INTO pagos_realizados (id_compromiso, fecha_pago, monto, tipo_pago, detalle, mes, anio, forma_pago) VALUES
(@sofia_comp, '2026-02-18', 500.00, 'cuota', 'Pago de febrero - Cuota: Bs 500', 'febrero', 2026, 'Efectivo');

-- Insertar pagos realizados para Valentina
INSERT INTO pagos_realizados (id_compromiso, fecha_pago, monto, tipo_pago, detalle, mes, anio, forma_pago) VALUES
(@valentina_comp, '2026-02-22', 405.00, 'cuota', 'Pago de febrero - Cuota: Bs 405 (con beca 10%)', 'febrero', 2026, 'Efectivo'),
(@valentina_comp, '2026-03-15', 405.00, 'cuota', 'Pago de marzo - Cuota: Bs 405 (con beca 10%)', 'marzo', 2026, 'Transferencia'),
(@valentina_comp, '2026-04-10', 405.00, 'cuota', 'Pago de abril - Cuota: Bs 405 (con beca 10%)', 'abril', 2026, 'Efectivo');

-- Insertar más becas
INSERT INTO becas (descripcion, descuento, tipo, estado) VALUES
('Beca Excelencia Académica', 15.00, 'porcentaje', 'activo'),
('Beca Salud', 25.00, 'porcentaje', 'activo'),
('Beca Asistencia', 5.00, 'porcentaje', 'activo'),
('Beca Socioeconómica', 20.00, 'porcentaje', 'activo');

-- Mensaje de confirmación
SELECT 'Datos de prueba insertados correctamente' AS mensaje,
       (SELECT COUNT(*) FROM estudiantes) AS total_estudiantes,
       (SELECT COUNT(*) FROM inscripciones) AS total_inscripciones,
       (SELECT COUNT(*) FROM compromiso_economico) AS total_compromisos,
       (SELECT COUNT(*) FROM pagos_mensuales) AS total_pagos_mensuales,
       (SELECT COUNT(*) FROM pagos_realizados) AS total_pagos_realizados,
       (SELECT COUNT(*) FROM becas) AS total_becas;

