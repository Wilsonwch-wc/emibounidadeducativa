-- Script de migración para separar datos de estudiantes e inscripciones
-- Ejecutar después de crear las nuevas tablas

-- 1. Migrar datos de estudiantes (datos generales)
INSERT INTO estudiantes (
    nombre,
    apellido_paterno,
    apellido_materno,
    ci_estudiante,
    fecha_nacimiento,
    lugar_nacimiento,
    direccion,
    genero,
    nombre_padre,
    apellido_padre,
    ci_padre,
    profesion_padre,
    lugar_trabajo_padre,
    telefono_domicilio_padre,
    telefono_oficina_padre,
    telefono_celular_padre,
    nombre_madre,
    apellido_madre,
    ci_madre,
    profesion_madre,
    lugar_trabajo_madre,
    telefono_domicilio_madre,
    telefono_oficina_madre,
    telefono_celular_madre,
    autorizado1_nombre,
    autorizado1_telefono,
    autorizado2_nombre,
    autorizado2_telefono,
    evaluacion_psicologica,
    seguro_medico,
    alergias,
    vacunas,
    estado_id,
    fecha_creacion,
    fecha_actualizacion,
    estado
)
SELECT 
    nombre,
    apellido_paterno,
    apellido_materno,
    ci_estudiante,
    fecha_nacimiento,
    lugar_nacimiento,
    direccion,
    genero,
    nombre_padre,
    apellido_padre,
    ci_padre,
    profesion_padre,
    lugar_trabajo_padre,
    telefono_domicilio_padre,
    telefono_oficina_padre,
    telefono_celular_padre,
    nombre_madre,
    apellido_madre,
    ci_madre,
    profesion_madre,
    lugar_trabajo_madre,
    telefono_domicilio_madre,
    telefono_oficina_madre,
    telefono_celular_madre,
    autorizado1_nombre,
    autorizado1_telefono,
    autorizado2_nombre,
    autorizado2_telefono,
    evaluacion_psicologica,
    seguro_medico,
    alergias,
    vacunas,
    1 as estado_id, -- Por defecto NUEVO
    fecha_creacion,
    fecha_actualizacion,
    estado
FROM formularios_inscripcion;

-- 2. Migrar datos de inscripciones (datos académicos)
INSERT INTO inscripciones (
    estudiante_id,
    codigo_estudiante,
    nivel_id,
    curso_id,
    bloque_id,
    turno,
    fecha_inscripcion,
    id_beca,
    estado,
    fecha_creacion,
    fecha_actualizacion
)
SELECT 
    e.id as estudiante_id,
    f.codigo_estudiante,
    f.nivel_id,
    f.curso_id,
    f.bloque_id,
    f.turno,
    f.fecha_inscripcion,
    f.id_beca,
    f.estado,
    f.fecha_creacion,
    f.fecha_actualizacion
FROM formularios_inscripcion f
JOIN estudiantes e ON f.ci_estudiante = e.ci_estudiante;

-- 3. Actualizar referencias en compromiso_economico
ALTER TABLE compromiso_economico 
ADD COLUMN estudiante_id_new int(11) DEFAULT NULL;

UPDATE compromiso_economico c
JOIN estudiantes e ON c.id_estudiante = e.id
SET c.estudiante_id_new = e.id;

-- Eliminar la columna antigua y renombrar la nueva
ALTER TABLE compromiso_economico 
DROP FOREIGN KEY fk_compromiso_estudiante,
DROP COLUMN id_estudiante,
CHANGE estudiante_id_new id_estudiante int(11) NOT NULL,
ADD CONSTRAINT fk_compromiso_estudiante FOREIGN KEY (id_estudiante) REFERENCES estudiantes(id);

-- 4. Actualizar referencias en consultas_comprobantes
ALTER TABLE consultas_comprobantes 
ADD COLUMN estudiante_id_new int(11) DEFAULT NULL;

UPDATE consultas_comprobantes c
JOIN estudiantes e ON c.estudiante_id = e.id
SET c.estudiante_id_new = e.id;

-- Eliminar la columna antigua y renombrar la nueva
ALTER TABLE consultas_comprobantes 
DROP FOREIGN KEY consultas_comprobantes_ibfk_2,
DROP COLUMN estudiante_id,
CHANGE estudiante_id_new estudiante_id int(11) NOT NULL,
ADD CONSTRAINT consultas_comprobantes_ibfk_2 FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE;

-- 5. Actualizar referencias en ingresos
ALTER TABLE ingresos 
ADD COLUMN estudiante_id_new int(11) DEFAULT NULL;

UPDATE ingresos i
JOIN estudiantes e ON i.estudiante_id = e.id
SET i.estudiante_id_new = e.id;

-- Eliminar la columna antigua y renombrar la nueva
ALTER TABLE ingresos 
DROP FOREIGN KEY ingresos_ibfk_1,
DROP COLUMN estudiante_id,
CHANGE estudiante_id_new estudiante_id int(11) DEFAULT NULL,
ADD CONSTRAINT ingresos_ibfk_1 FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id);

-- 6. Crear índices para mejorar el rendimiento
CREATE INDEX idx_estudiantes_estado ON estudiantes(estado_id);
CREATE INDEX idx_estudiantes_ci ON estudiantes(ci_estudiante);
CREATE INDEX idx_inscripciones_estudiante ON inscripciones(estudiante_id);
CREATE INDEX idx_inscripciones_nivel ON inscripciones(nivel_id);
CREATE INDEX idx_inscripciones_curso ON inscripciones(curso_id);

-- 7. Crear vista para compatibilidad (opcional)
CREATE VIEW v_estudiantes_completos AS
SELECT 
    e.*,
    es.nombre as estado_nombre,
    es.color as estado_color,
    i.codigo_estudiante,
    i.nivel_id,
    i.curso_id,
    i.bloque_id,
    i.turno,
    i.fecha_inscripcion,
    i.id_beca,
    n.nombre as nivel_nombre,
    c.nombre as curso_nombre,
    b.descripcion as bloque_nombre,
    bec.descripcion as beca_nombre
FROM estudiantes e
LEFT JOIN estados_estudiante es ON e.estado_id = es.id
LEFT JOIN inscripciones i ON e.id = i.estudiante_id AND i.estado = 'activo'
LEFT JOIN nivel n ON i.nivel_id = n.id
LEFT JOIN curso c ON i.curso_id = c.id
LEFT JOIN bloque b ON i.bloque_id = b.id
LEFT JOIN becas bec ON i.id_beca = bec.id;

-- 8. Eliminar la tabla formularios_inscripcion original
-- (Descomenta esta línea después de verificar que todo funciona correctamente)
DROP TABLE IF EXISTS formularios_inscripcion; 