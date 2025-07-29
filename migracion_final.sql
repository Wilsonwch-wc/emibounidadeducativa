-- ===== MIGRACIÓN FINAL: FORMULARIOS_INSCRIPCION → ESTUDIANTES + INSCRIPCIONES =====

-- 1. MIGRAR DATOS GENERALES A TABLA ESTUDIANTES
INSERT INTO estudiantes (
    id, nombre, apellido_paterno, apellido_materno, ci_estudiante,
    fecha_nacimiento, lugar_nacimiento, direccion, genero,
    nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
    telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
    nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
    telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
    autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
    evaluacion_psicologica, seguro_medico, alergias, vacunas, estado_id,
    fecha_creacion, fecha_actualizacion, estado
)
SELECT 
    id, nombre, apellido_paterno, apellido_materno, ci_estudiante,
    fecha_nacimiento, lugar_nacimiento, direccion, genero,
    nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
    telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
    nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
    telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
    autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
    evaluacion_psicologica, seguro_medico, alergias, vacunas, 
    CASE 
        WHEN estado = 'activo' THEN 2  -- VIGENTE
        ELSE 4  -- NO VIGENTE
    END as estado_id,
    fecha_creacion, fecha_actualizacion, estado
FROM formularios_inscripcion
WHERE estado = 'activo';

-- 2. MIGRAR DATOS ACADÉMICOS A TABLA INSCRIPCIONES
INSERT INTO inscripciones (
    estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id,
    turno, fecha_inscripcion, id_beca, estado, fecha_creacion, fecha_actualizacion
)
SELECT 
    id as estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id,
    turno, fecha_inscripcion, id_beca, estado, fecha_creacion, fecha_actualizacion
FROM formularios_inscripcion
WHERE estado = 'activo' 
  AND nivel_id IS NOT NULL 
  AND curso_id IS NOT NULL;

-- 3. ACTUALIZAR REFERENCIAS EN COMPROMISO_ECONÓMICO
-- Primero crear tabla temporal para mapear IDs
CREATE TEMPORARY TABLE temp_mapping AS
SELECT 
    fi.id as old_id,
    e.id as new_id
FROM formularios_inscripcion fi
INNER JOIN estudiantes e ON fi.ci_estudiante = e.ci_estudiante
WHERE fi.estado = 'activo';

-- Actualizar compromiso_economico
UPDATE compromiso_economico ce
INNER JOIN temp_mapping tm ON ce.id_estudiante = tm.old_id
SET ce.id_estudiante = tm.new_id;

-- 4. ACTUALIZAR REFERENCIAS EN CONSULTAS_COMPROBANTES
UPDATE consultas_comprobantes cc
INNER JOIN temp_mapping tm ON cc.estudiante_id = tm.old_id
SET cc.estudiante_id = tm.new_id;

-- 5. ACTUALIZAR REFERENCIAS EN INGRESOS
UPDATE ingresos i
INNER JOIN temp_mapping tm ON i.estudiante_id = tm.old_id
SET i.estudiante_id = tm.new_id;

-- 6. ACTUALIZAR REFERENCIAS EN VENTAS
UPDATE ventas v
INNER JOIN temp_mapping tm ON v.estudiante_id = tm.old_id
SET v.estudiante_id = tm.new_id;

-- 7. ELIMINAR TABLA TEMPORAL
DROP TEMPORARY TABLE temp_mapping;

-- 8. ELIMINAR RESTRICCIONES DE CLAVE FORÁNEA
ALTER TABLE compromiso_economico DROP FOREIGN KEY fk_compromiso_estudiante;
ALTER TABLE consultas_comprobantes DROP FOREIGN KEY consultas_comprobantes_ibfk_2;
ALTER TABLE ingresos DROP FOREIGN KEY ingresos_ibfk_1;
ALTER TABLE ventas DROP FOREIGN KEY ventas_ibfk_4;

-- 9. AGREGAR NUEVAS RESTRICCIONES DE CLAVE FORÁNEA
ALTER TABLE compromiso_economico 
ADD CONSTRAINT fk_compromiso_estudiante_new 
FOREIGN KEY (id_estudiante) REFERENCES estudiantes(id);

ALTER TABLE consultas_comprobantes 
ADD CONSTRAINT consultas_comprobantes_estudiante_new 
FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE;

ALTER TABLE ingresos 
ADD CONSTRAINT ingresos_estudiante_new 
FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id);

ALTER TABLE ventas 
ADD CONSTRAINT ventas_estudiante_new 
FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id);

-- 10. ELIMINAR LA TABLA FORMULARIOS_INSCRIPCION
DROP TABLE IF EXISTS formularios_inscripcion;

-- 11. CREAR VISTA PARA COMPATIBILIDAD (OPCIONAL)
CREATE VIEW v_estudiantes_completos AS
SELECT 
    e.*,
    i.id as inscripcion_id,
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
    bec.descripcion as beca_nombre,
    ee.nombre as estado_nombre,
    ee.color as estado_color
FROM estudiantes e
LEFT JOIN inscripciones i ON e.id = i.estudiante_id AND i.estado = 'activo'
LEFT JOIN nivel n ON i.nivel_id = n.id
LEFT JOIN curso c ON i.curso_id = c.id
LEFT JOIN bloque b ON i.bloque_id = b.id
LEFT JOIN becas bec ON i.id_beca = bec.id
LEFT JOIN estados_estudiante ee ON e.estado_id = ee.id
WHERE e.estado = 'activo';

-- 12. CREAR ÍNDICES PARA MEJOR RENDIMIENTO
CREATE INDEX idx_estudiantes_ci ON estudiantes(ci_estudiante);
CREATE INDEX idx_estudiantes_estado ON estudiantes(estado);
CREATE INDEX idx_inscripciones_estudiante ON inscripciones(estudiante_id);
CREATE INDEX idx_inscripciones_nivel ON inscripciones(nivel_id);
CREATE INDEX idx_inscripciones_curso ON inscripciones(curso_id);

-- ===== VERIFICACIÓN =====
-- Verificar que la migración fue exitosa
SELECT 'Estudiantes migrados:' as info, COUNT(*) as total FROM estudiantes;
SELECT 'Inscripciones migradas:' as info, COUNT(*) as total FROM inscripciones;
SELECT 'Compromisos actualizados:' as info, COUNT(*) as total FROM compromiso_economico;
SELECT 'Ingresos actualizados:' as info, COUNT(*) as total FROM ingresos WHERE estudiante_id IS NOT NULL;
SELECT 'Ventas actualizadas:' as info, COUNT(*) as total FROM ventas WHERE estudiante_id IS NOT NULL;

-- Mostrar algunos ejemplos
SELECT 'Ejemplo de estudiante migrado:' as info;
SELECT e.nombre, e.ci_estudiante, i.codigo_estudiante, n.nombre as nivel, c.nombre as curso
FROM estudiantes e
LEFT JOIN inscripciones i ON e.id = i.estudiante_id
LEFT JOIN nivel n ON i.nivel_id = n.id
LEFT JOIN curso c ON i.curso_id = c.id
LIMIT 3; 