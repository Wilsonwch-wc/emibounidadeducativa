-- Script para poblar contacto_aviso con datos iniciales
-- Solo agrega números que existen en telefono_domicilio_padre/madre

-- Insertar contactos desde telefono_domicilio_padre
INSERT INTO contacto_aviso (estudiante_id, telefono, tipo_contacto, nombre_contacto, activo)
SELECT 
  e.id,
  e.telefono_domicilio_padre,
  'padre',
  TRIM(CONCAT(
    COALESCE(e.nombre_padre, 'Sr.'),
    ' ',
    COALESCE(e.apellido_padre, '')
  )),
  TRUE
FROM estudiantes e
WHERE e.telefono_domicilio_padre IS NOT NULL
  AND e.telefono_domicilio_padre != ''
  AND LENGTH(TRIM(e.telefono_domicilio_padre)) >= 7
ON DUPLICATE KEY UPDATE 
  nombre_contacto = VALUES(nombre_contacto),
  fecha_verificacion = NOW();

-- Insertar contactos desde telefono_domicilio_madre
INSERT INTO contacto_aviso (estudiante_id, telefono, tipo_contacto, nombre_contacto, activo)
SELECT 
  e.id,
  e.telefono_domicilio_madre,
  'madre',
  TRIM(CONCAT(
    COALESCE(e.nombre_madre, 'Sra.'),
    ' ',
    COALESCE(e.apellido_madre, '')
  )),
  TRUE
FROM estudiantes e
WHERE e.telefono_domicilio_madre IS NOT NULL
  AND e.telefono_domicilio_madre != ''
  AND LENGTH(TRIM(e.telefono_domicilio_madre)) >= 7
  -- Solo insertar si NO existe ya para este estudiante
  AND NOT EXISTS (
    SELECT 1 FROM contacto_aviso ca 
    WHERE ca.estudiante_id = e.id 
    AND ca.telefono = e.telefono_domicilio_madre
  );

-- Mostrar resumen
SELECT 
  tipo_contacto,
  COUNT(*) as total,
  COUNT(DISTINCT estudiante_id) as estudiantes_unicos
FROM contacto_aviso
WHERE activo = TRUE
GROUP BY tipo_contacto
ORDER BY tipo_contacto;

-- Total general
SELECT 
  COUNT(*) as total_contactos,
  COUNT(DISTINCT estudiante_id) as total_estudiantes
FROM contacto_aviso
WHERE activo = TRUE;
