// Función para configurar las rutas de gestión de estudiantes
function configurarRutasEstudiantes(app, pool, authMiddleware) {

  // ===== ENDPOINTS PARA GESTIÓN DE ESTUDIANTES =====

  // Endpoint específico para búsqueda básica de estudiantes (sin datos de inscripciones)
  app.get('/api/estudiantes/busqueda-basica', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.fecha_nacimiento, e.lugar_nacimiento, e.genero, e.direccion,
               e.nombre_padre, e.apellido_padre, e.ci_padre, 
               e.nombre_madre, e.apellido_madre, e.ci_madre,
               e.telefono_domicilio_padre, e.telefono_oficina_padre,
               e.telefono_domicilio_madre, e.telefono_oficina_madre,
               e.codigo_estudiante, e.fecha_registro as fecha_creacion
        FROM estudiantes e
        WHERE e.estado_id = 1
        ORDER BY e.apellido_paterno, e.apellido_materno, e.nombre
      `);
      
      res.json(rows);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener estudiantes', 
        error: error.message 
      });
    }
  });

  // Listar todos los estudiantes con sus inscripciones y filtros
  app.get('/api/estudiantes', authMiddleware, async (req, res) => {
    try {
      const { filtro } = req.query; // Parámetro de filtro: 'con_nivel', 'sin_nivel', 'con_curso', 'sin_curso', 'con_compromiso', 'sin_compromiso'
      
      let whereCondition = 'e.estado_id = 1';
      
      // Aplicar filtros según el parámetro
      switch(filtro) {
        case 'con_nivel':
          whereCondition += ' AND (SELECT i.nivel_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NOT NULL';
          break;
        case 'sin_nivel':
          whereCondition += ' AND (SELECT i.nivel_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NULL';
          break;
        case 'con_curso':
          whereCondition += ' AND (SELECT i.curso_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NOT NULL';
          break;
        case 'sin_curso':
          whereCondition += ' AND (SELECT i.curso_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NULL';
          break;
        case 'con_compromiso':
          whereCondition += ' AND ce.id IS NOT NULL';
          break;
        case 'sin_compromiso':
          whereCondition += ' AND ce.id IS NULL';
          break;
        case 'compromiso_activo':
          whereCondition += ' AND ce.estado_compromiso = "activo"';
          break;
        case 'compromiso_concluido':
          whereCondition += ' AND ce.estado_compromiso = "concluido"';
          break;
      }

      const [rows] = await pool.query(`
        SELECT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.fecha_nacimiento, e.lugar_nacimiento, e.genero, e.direccion,
               e.nombre_padre, e.apellido_padre, e.ci_padre, 
               e.nombre_madre, e.apellido_madre, e.ci_madre,
               e.telefono_domicilio_padre, e.telefono_oficina_padre,
               e.telefono_domicilio_madre, e.telefono_oficina_madre,
               e.fecha_registro as fecha_creacion,
               e.codigo_estudiante,
               -- Información de la inscripción más reciente
               (SELECT i.id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as inscripcion_id,
               (SELECT i.nivel_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as nivel_id,
               COALESCE((SELECT n.nombre FROM inscripciones i LEFT JOIN nivel n ON i.nivel_id = n.id WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1), 'Sin nivel') AS nivel_nombre,
               (SELECT i.curso_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as curso_id,
               COALESCE((SELECT c.nombre FROM inscripciones i LEFT JOIN curso c ON i.curso_id = c.id WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1), 'Sin curso') AS curso_nombre,
               (SELECT i.bloque_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as bloque_id,
               COALESCE((SELECT b.descripcion FROM inscripciones i LEFT JOIN bloque b ON i.bloque_id = b.id WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1), 'Sin bloque') AS bloque_nombre,
               (SELECT i.turno FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as turno,
               (SELECT i.fecha_inscripcion FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as fecha_inscripcion,
               (SELECT i.id_beca FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as id_beca,
               (SELECT i.estado FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) as estado_inscripcion,
               -- Información del compromiso
               ce.id as compromiso_id,
               ce.estado_compromiso,
               ce.total_general as monto_compromiso,
               ce.fecha_creacion as fecha_compromiso,
               ce.observacion as observacion_compromiso,
               -- Indicadores de estado
               CASE 
                 WHEN (SELECT i.nivel_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NOT NULL THEN 'Sí' 
                 ELSE 'No' 
               END as tiene_nivel,
               CASE 
                 WHEN (SELECT i.curso_id FROM inscripciones i WHERE i.estudiante_id = e.id ORDER BY i.fecha_inscripcion DESC LIMIT 1) IS NOT NULL THEN 'Sí' 
                 ELSE 'No' 
               END as tiene_curso,
               CASE 
                 WHEN ce.id IS NOT NULL THEN 'Sí' 
                 ELSE 'No' 
               END as tiene_compromiso
        FROM estudiantes e
        LEFT JOIN compromiso_economico ce ON e.id = ce.id_estudiante
        WHERE ${whereCondition}
        ORDER BY e.apellido_paterno, e.apellido_materno, e.nombre, ce.fecha_creacion DESC
      `);
      
      res.json(rows);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener estudiantes', 
        error: error.message 
      });
    }
  });

  // Obtener un estudiante por ID (con JOIN)
  app.get('/api/estudiantes/:id', async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT e.*, i.id as inscripcion_id, i.nivel_id, n.nombre AS nivel_nombre, 
               i.curso_id, c.nombre AS curso_nombre, i.bloque_id, b.descripcion AS bloque_nombre, 
               i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion
        FROM estudiantes e
        LEFT JOIN inscripciones i ON e.id = i.estudiante_id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        WHERE e.id = ? AND e.estado_id = 1
      `, [req.params.id]);
      
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      }
      
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener estudiante', 
        error: error.message 
      });
    }
  });

  // Buscar estudiante por CI de padre o madre
  app.get('/api/estudiantes/buscar-por-ci-padre/:ci', async (req, res) => {
    try {
      const { ci } = req.params;
      const [rows] = await pool.query(`
        SELECT e.*, i.id as inscripcion_id, i.nivel_id, n.nombre AS nivel_nombre, 
               i.curso_id, c.nombre AS curso_nombre, i.bloque_id, b.descripcion AS bloque_nombre, 
               i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion
        FROM estudiantes e
        LEFT JOIN inscripciones i ON e.id = i.estudiante_id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        WHERE (e.ci_padre = ? OR e.ci_madre = ?) AND e.estado_id = 1
        LIMIT 1
      `, [ci, ci]);
      
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      }
      
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al buscar estudiante', 
        error: error.message 
      });
    }
  });

  // Buscar estudiante por nombre (con apellido materno)
  app.get('/api/estudiantes/buscar/:nombre/:apellido_paterno/:apellido_materno', async (req, res) => {
    try {
      const { nombre, apellido_paterno, apellido_materno } = req.params;
      const query = `
        SELECT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.fecha_nacimiento, e.lugar_nacimiento, e.genero, e.direccion,
               e.nombre_padre, e.apellido_padre, e.ci_padre, 
               e.nombre_madre, e.apellido_madre, e.ci_madre,
               e.telefono_domicilio_padre, e.telefono_oficina_padre,
               e.telefono_domicilio_madre, e.telefono_oficina_madre,
               e.fecha_registro, e.estado_id, e.codigo_estudiante
        FROM estudiantes e
        WHERE e.nombre LIKE ? AND e.apellido_paterno LIKE ? AND e.apellido_materno LIKE ? AND e.estado_id = 1
        LIMIT 1
      `;
      
      const params = [`%${nombre}%`, `%${apellido_paterno}%`, `%${apellido_materno}%`];
      const [rows] = await pool.query(query, params);
      
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      }
      
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al buscar estudiante', 
        error: error.message 
      });
    }
  });

  // Buscar estudiante por nombre (sin apellido materno)
  app.get('/api/estudiantes/buscar/:nombre/:apellido_paterno', async (req, res) => {
    try {
      const { nombre, apellido_paterno } = req.params;
      const query = `
        SELECT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.fecha_nacimiento, e.lugar_nacimiento, e.genero, e.direccion,
               e.nombre_padre, e.apellido_padre, e.ci_padre, 
               e.nombre_madre, e.apellido_madre, e.ci_madre,
               e.telefono_domicilio_padre, e.telefono_oficina_padre,
               e.telefono_domicilio_madre, e.telefono_oficina_madre,
               e.fecha_registro, e.estado_id, e.codigo_estudiante
        FROM estudiantes e
        WHERE e.nombre LIKE ? AND e.apellido_paterno LIKE ? AND e.estado_id = 1
        LIMIT 1
      `;
      
      const params = [`%${nombre}%`, `%${apellido_paterno}%`];
      const [rows] = await pool.query(query, params);
      
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      }
      
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al buscar estudiante', 
        error: error.message 
      });
    }
  });

  // Buscar estudiante por CI
  app.get('/api/estudiantes/buscar-por-ci/:ci', async (req, res) => {
    try {
      const { ci } = req.params;
      const [rows] = await pool.query(`
        SELECT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.fecha_nacimiento, e.lugar_nacimiento, e.genero, e.direccion,
               e.nombre_padre, e.apellido_padre, e.ci_padre, 
               e.nombre_madre, e.apellido_madre, e.ci_madre,
               e.telefono_domicilio_padre, e.telefono_oficina_padre,
               e.telefono_domicilio_madre, e.telefono_oficina_madre,
               e.fecha_registro, e.estado_id, e.codigo_estudiante
        FROM estudiantes e
        WHERE e.ci_estudiante = ? AND e.estado_id = 1
        LIMIT 1
      `, [ci]);
      
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      }
      
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al buscar estudiante', 
        error: error.message 
      });
    }
  });

  // Buscar estudiantes por query (para el buscador del MaterialApoyo)
  app.get('/api/estudiantes/buscar', authMiddleware, async (req, res) => {
    try {
      const { q } = req.query;
      
      if (!q || q.trim().length < 2) {
        return res.json([]);
      }
      
      const searchTerm = `%${q.trim()}%`;
      const [rows] = await pool.query(`
        SELECT DISTINCT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
               e.ci_estudiante, e.codigo_estudiante,
               CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', IFNULL(e.apellido_materno, '')) as nombre_completo,
               i.nivel_id, n.nombre as nivel_nombre,
               i.bloque_id, b.nombre as bloque_nombre,
               i.curso_id, c.nombre as curso_nombre,
               i.turno, i.estado as estado_inscripcion
        FROM estudiantes e
        INNER JOIN inscripciones i ON e.id = i.estudiante_id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        LEFT JOIN curso c ON i.curso_id = c.id
        WHERE e.estado_id = 1 
        AND i.estado = 'activo'
        AND (
          e.nombre LIKE ? OR 
          e.apellido_paterno LIKE ? OR 
          e.apellido_materno LIKE ? OR
          e.ci_estudiante LIKE ? OR
          e.codigo_estudiante LIKE ? OR
          CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', IFNULL(e.apellido_materno, '')) LIKE ?
        )
        ORDER BY e.apellido_paterno, e.apellido_materno, e.nombre
        LIMIT 20
      `, [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm]);
      
      res.json(rows);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al buscar estudiantes', 
        error: error.message 
      });
    }
  });

  // Crear nuevo estudiante
  app.post('/api/estudiantes', authMiddleware, async (req, res) => {
    try {
      console.log('Datos recibidos en el backend:', req.body);
      
      const {
        codigo_estudiante, nombre, apellido_paterno, apellido_materno, ci_estudiante,
        fecha_nacimiento, lugar_nacimiento, genero, direccion,
        nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
        telefono_domicilio_padre, telefono_oficina_padre,
        nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
        telefono_domicilio_madre, telefono_oficina_madre,
        nombre_autorizado1, telefono_autorizado1,
        nombre_autorizado2, telefono_autorizado2,
        alergias, vacunas, seguro_medico
      } = req.body;

      // Mapear género de M/F a masculino/femenino
      const generoMapeado = genero === 'M' ? 'masculino' : genero === 'F' ? 'femenino' : genero;

      // Validaciones básicas
      if (!nombre || !ci_estudiante || !fecha_nacimiento) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Nombre, CI y fecha de nacimiento son requeridos' 
        });
      }

      // Verificar si el CI ya existe
      const [existingStudent] = await pool.query(
        'SELECT id FROM estudiantes WHERE ci_estudiante = ? AND estado_id = 1',
        [ci_estudiante]
      );

      if (existingStudent.length > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Ya existe un estudiante con este CI' 
        });
      }

      console.log('Valores a insertar:', [
        codigo_estudiante, nombre, apellido_paterno, apellido_materno, ci_estudiante,
        fecha_nacimiento, lugar_nacimiento, generoMapeado, direccion,
        nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
        telefono_domicilio_padre, telefono_oficina_padre,
        nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
        telefono_domicilio_madre, telefono_oficina_madre,
        nombre_autorizado1, telefono_autorizado1,
        nombre_autorizado2, telefono_autorizado2,
        alergias, 1, vacunas, seguro_medico
      ]);

      console.log('Ejecutando consulta SQL...');
      
      const [result] = await pool.query(`
        INSERT INTO estudiantes (
          codigo_estudiante, nombre, apellido_paterno, apellido_materno, ci_estudiante,
          fecha_nacimiento, lugar_nacimiento, genero, direccion,
          nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
          telefono_domicilio_padre, telefono_oficina_padre,
          nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
          telefono_domicilio_madre, telefono_oficina_madre,
          nombre_autorizado1, telefono_autorizado1,
          nombre_autorizado2, telefono_autorizado2,
          alergias, estado_id, vacunas, seguro_medico
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          codigo_estudiante, nombre, apellido_paterno, apellido_materno, ci_estudiante,
          fecha_nacimiento, lugar_nacimiento, generoMapeado, direccion,
          nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
          telefono_domicilio_padre, telefono_oficina_padre,
          nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
          telefono_domicilio_madre, telefono_oficina_madre,
          nombre_autorizado1, telefono_autorizado1,
          nombre_autorizado2, telefono_autorizado2,
          alergias, 1, vacunas, seguro_medico
        ]
      );

      console.log('Consulta ejecutada exitosamente. Insert ID:', result.insertId);

      const estudianteId = result.insertId;

      // Si se proporciona información de inscripción, crear la inscripción
      if (req.body.nivel_id || req.body.curso_id) {
        const {
          nivel_id, curso_id, bloque_id, 
          turno, fecha_inscripcion, id_beca, meses_beca
        } = req.body;

        await pool.query(
          `INSERT INTO inscripciones (
            estudiante_id, nivel_id, curso_id, bloque_id, 
            turno, fecha_inscripcion, id_beca, meses_beca
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            estudianteId, nivel_id, curso_id, bloque_id, 
            turno, fecha_inscripcion, id_beca, meses_beca
          ]
        );
      }

      res.json({ 
        ok: true, 
        id: estudianteId,
        message: 'Estudiante creado exitosamente'
      });
    } catch (error) {
      console.error('Error completo al crear estudiante:', error);
      console.error('Código de error SQL:', error.code);
      console.error('Número de error SQL:', error.errno);
      console.error('Estado SQL:', error.sqlState);
      console.error('Mensaje SQL:', error.sqlMessage);
      
      res.status(500).json({ 
        ok: false, 
        message: 'Error al crear estudiante', 
        error: error.message,
        sqlError: error.sqlMessage || error.message
      });
    }
  });

  // Actualizar estudiante
  app.put('/api/estudiantes/:id', authMiddleware, async (req, res) => {
    try {
      const {
        nombre, apellido_paterno, apellido_materno, ci_estudiante, 
        fecha_nacimiento, lugar_nacimiento, genero, direccion, codigo_estudiante,
        nivel_id, curso_id, bloque_id, turno, fecha_inscripcion,
        nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
        telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
        nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
        telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
        autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
        evaluacion_psicologica, seguro_medico, alergias, vacunas, id_beca
      } = req.body;

      const estudianteId = req.params.id;

      // Verificar si el estudiante existe
      const [existingStudent] = await pool.query(
        'SELECT id FROM estudiantes WHERE id = ? AND estado_id = 1',
        [estudianteId]
      );

      if (existingStudent.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Estudiante no encontrado' 
        });
      }

      // Verificar si el CI ya existe (excluyendo el estudiante actual)
      const [duplicateCI] = await pool.query(
        'SELECT id FROM estudiantes WHERE ci_estudiante = ? AND id != ? AND estado_id = 1',
        [ci_estudiante, estudianteId]
      );

      if (duplicateCI.length > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Ya existe otro estudiante con este CI' 
        });
      }

      // Actualizar datos del estudiante
      await pool.query(`
        UPDATE estudiantes SET 
          nombre=?, apellido_paterno=?, apellido_materno=?, ci_estudiante=?,
          fecha_nacimiento=?, lugar_nacimiento=?, genero=?, direccion=?,
          nombre_padre=?, apellido_padre=?, ci_padre=?, profesion_padre=?, lugar_trabajo_padre=?,
          telefono_domicilio_padre=?, telefono_oficina_padre=?, telefono_celular_padre=?,
          nombre_madre=?, apellido_madre=?, ci_madre=?, profesion_madre=?, lugar_trabajo_madre=?,
          telefono_domicilio_madre=?, telefono_oficina_madre=?, telefono_celular_madre=?,
          autorizado1_nombre=?, autorizado1_telefono=?, autorizado2_nombre=?, autorizado2_telefono=?,
          evaluacion_psicologica=?, seguro_medico=?, alergias=?, vacunas=?
        WHERE id=?`,
        [
          nombre, apellido_paterno, apellido_materno, ci_estudiante,
          fecha_nacimiento, lugar_nacimiento, genero, direccion,
          nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
          telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
          nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
          telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
          autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
          evaluacion_psicologica, seguro_medico, alergias, vacunas, estudianteId
        ]
      );

      // Verificar si existe inscripción
      const [existingInscription] = await pool.query(
        'SELECT id FROM inscripciones WHERE estudiante_id = ?',
        [estudianteId]
      );

      if (existingInscription.length > 0) {
        // Actualizar inscripción existente
        await pool.query(
          `UPDATE inscripciones SET 
            codigo_estudiante=?, nivel_id=?, curso_id=?, bloque_id=?, 
            turno=?, fecha_inscripcion=?, id_beca=?
          WHERE estudiante_id=?`,
          [
            codigo_estudiante, nivel_id, curso_id, bloque_id, 
            turno, fecha_inscripcion, id_beca, estudianteId
          ]
        );
      } else {
        // Crear nueva inscripción
        await pool.query(
          `INSERT INTO inscripciones (
            estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id, 
            turno, fecha_inscripcion, id_beca
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            estudianteId, codigo_estudiante, nivel_id, curso_id, bloque_id, 
            turno, fecha_inscripcion, id_beca
          ]
        );
      }

      res.json({ 
        ok: true,
        message: 'Estudiante actualizado exitosamente'
      });
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al actualizar estudiante', 
        error: error.message 
      });
    }
  });

  // Eliminar estudiante (soft delete)
  app.delete('/api/estudiantes/:id', authMiddleware, async (req, res) => {
    try {
      const estudianteId = req.params.id;

      // Verificar si el estudiante existe
      const [existingStudent] = await pool.query(
        'SELECT id FROM estudiantes WHERE id = ? AND estado_id = 1',
        [estudianteId]
      );

      if (existingStudent.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Estudiante no encontrado' 
        });
      }

      // Verificar si tiene compromisos económicos activos
      const [activeCommitments] = await pool.query(
        'SELECT COUNT(*) as count FROM compromiso_economico WHERE id_estudiante = ? AND estado_compromiso = "activo"',
        [estudianteId]
      );

      if (activeCommitments[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar el estudiante porque tiene compromisos económicos activos' 
        });
      }

      // Soft delete del estudiante
      await pool.query(
        'UPDATE estudiantes SET estado_id = 2 WHERE id = ?',
        [estudianteId]
      );

      res.json({ 
        ok: true,
        message: 'Estudiante eliminado exitosamente'
      });
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al eliminar estudiante', 
        error: error.message 
      });
    }
  });

  // ===== ENDPOINTS PARA GESTIÓN DE INSCRIPCIONES =====

  // Listar todas las inscripciones
  app.get('/api/inscripciones', authMiddleware, async (req, res) => {
    try {
      const { nivel_id, curso_id, bloque_id, estado } = req.query;
      
      let query = `
        SELECT i.*, e.nombre, e.apellido_paterno, e.apellido_materno,
               n.nombre as nivel_nombre, c.nombre as curso_nombre, 
               b.descripcion as bloque_nombre, bc.descripcion as beca_descripcion,
               u.nombre_completo as usuario_registro_nombre
        FROM inscripciones i
        JOIN estudiantes e ON i.estudiante_id = e.id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        LEFT JOIN beca bc ON i.id_beca = bc.id
        LEFT JOIN usuarios u ON i.usuario_registro = u.id
        WHERE e.estado_id = 1
      `;
      
      const params = [];
      
      if (nivel_id) {
        query += ' AND i.nivel_id = ?';
        params.push(nivel_id);
      }
      
      if (curso_id) {
        query += ' AND i.curso_id = ?';
        params.push(curso_id);
      }
      
      if (bloque_id) {
        query += ' AND i.bloque_id = ?';
        params.push(bloque_id);
      }
      
      if (estado) {
        query += ' AND i.estado = ?';
        params.push(estado);
      }
      
      query += ' ORDER BY e.apellido_paterno, e.apellido_materno, e.nombre';
      
      const [rows] = await pool.query(query, params);
      res.json(rows);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener inscripciones', 
        error: error.message 
      });
    }
  });

  // Crear nueva inscripción
  app.post('/api/inscripciones', authMiddleware, async (req, res) => {
    try {
      console.log('Datos recibidos para inscripción:', req.body);
      
      const {
        estudiante_id,
        codigo_estudiante,
        nivel_id,
        curso_id,
        bloque_id,
        turno,
        fecha_inscripcion,
        id_beca,
        meses_beca,
        estado = 'activo',
        gestion_academica = new Date().getFullYear()
      } = req.body;

      // Validar campos requeridos
      if (!estudiante_id) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El ID del estudiante es requerido' 
        });
      }

      // Verificar si el estudiante existe
      const [existingStudent] = await pool.query(
        'SELECT id FROM estudiantes WHERE id = ? AND estado_id = 1',
        [estudiante_id]
      );

      if (existingStudent.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Estudiante no encontrado' 
        });
      }

      // Verificar si ya existe una inscripción activa para este estudiante en la misma gestión académica
      const [existingInscription] = await pool.query(
        'SELECT id FROM inscripciones WHERE estudiante_id = ? AND gestion_academica = ? AND estado = "activo"',
        [estudiante_id, gestion_academica]
      );

      if (existingInscription.length > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: `El estudiante ya tiene una inscripción activa para la gestión ${gestion_academica}` 
        });
      }

      // Marcar inscripciones anteriores como concluidas
      await pool.query(
        'UPDATE inscripciones SET estado = "concluido" WHERE estudiante_id = ? AND estado = "activo" AND gestion_academica < ?',
        [estudiante_id, gestion_academica]
      );

      console.log('Valores para insertar:', [
        estudiante_id, nivel_id, curso_id, bloque_id,
        turno, fecha_inscripcion, id_beca, meses_beca, estado, gestion_academica
      ]);

      const [result] = await pool.query(
        `INSERT INTO inscripciones (
          estudiante_id, nivel_id, curso_id, bloque_id,
          turno, fecha_inscripcion, id_beca, meses_beca, estado, gestion_academica
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          estudiante_id, nivel_id, curso_id, bloque_id,
          turno, fecha_inscripcion, id_beca, meses_beca, estado, gestion_academica
        ]
      );

      console.log('Inscripción creada con ID:', result.insertId);

      // ===== CREAR COMPROMISO ECONÓMICO AUTOMÁTICAMENTE =====
      try {
        // Obtener el precio y los meses del nivel para calcular los montos
        const [nivelInfo] = await pool.query(
          'SELECT precio, meses FROM nivel WHERE id = ?',
          [nivel_id]
        );

        if (nivelInfo.length > 0) {
          const precioNivel = parseFloat(nivelInfo[0].precio);
          const mesesNivel = JSON.parse(nivelInfo[0].meses || '[]');
          const cuotas = mesesNivel.length; // Número de cuotas según los meses del nivel
          const total_cuotas = precioNivel;
          const total_general = total_cuotas;
          
          // Calcular descuento si hay beca
          let descuento_aplicado = 0;
          let porcentaje_beca_real = 0;
          if (id_beca && id_beca !== null && id_beca !== '') { // Si hay beca válida
            // Obtener el descuento real de la tabla becas
            const [becaInfo] = await pool.query(
              'SELECT descuento FROM becas WHERE id = ?',
              [id_beca]
            );
            if (becaInfo.length > 0) {
              porcentaje_beca_real = parseFloat(becaInfo[0].descuento);
              descuento_aplicado = porcentaje_beca_real / 100; // Convertir porcentaje a decimal
            }
          }

          // Crear el compromiso económico
          const [compromisoResult] = await pool.query(
            `INSERT INTO compromiso_economico (
              id_estudiante, inscripcion_id, id_beca, meses_beca, 
              total_cuotas, total_general, cuotas, 
              descuento_aplicado, observacion, estado_compromiso, fecha_cambio_estado
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo', CURDATE())`,
            [
              estudiante_id, result.insertId, id_beca, meses_beca,
              total_cuotas, total_general, cuotas,
              descuento_aplicado, 'Compromiso creado automáticamente con la inscripción'
            ]
          );

          const compromisoId = compromisoResult.insertId;
          console.log('Compromiso económico creado automáticamente para inscripción:', result.insertId, 'con ID:', compromisoId);

          // ===== GENERAR PAGOS MENSUALES AUTOMÁTICAMENTE =====
          try {
            const numeroCuotas = cuotas || 10;
            const costoMensualOriginal = precioNivel / numeroCuotas;
            const anioActual = new Date().getFullYear();
            
            // Obtener información de la beca
            let becaInfo = { 
              descuento: 0, 
              meses_beca: [], 
              porcentaje_descuento: 0 
            };
            
            if (id_beca && meses_beca) {
               becaInfo.porcentaje_descuento = porcentaje_beca_real; // Usar el porcentaje real obtenido de la tabla becas
               
               // Procesar los meses de beca (viene como string: "febrero,marzo,abril")
               const mesesBecaArray = meses_beca.split(',').map(mes => mes.trim().toLowerCase());
               becaInfo.meses_beca = mesesBecaArray;
               
               console.log(`📊 Beca configurada: ${becaInfo.porcentaje_descuento}% en meses: ${mesesBecaArray.join(', ')}`);
             }
            
            // Función para convertir nombre de mes a número
            const obtenerNumeroMes = (nombreMes) => {
              const meses = {
                'enero': 1, 'febrero': 2, 'marzo': 3, 'abril': 4,
                'mayo': 5, 'junio': 6, 'julio': 7, 'agosto': 8,
                'septiembre': 9, 'octubre': 10, 'noviembre': 11, 'diciembre': 12
              };
              return meses[nombreMes.toLowerCase()] || 0;
            };

            // Meses del año escolar según el nivel específico
            console.log(`📅 Meses del nivel ${nivel_id}:`, mesesNivel);
            const mesesEscolares = mesesNivel.map(nombreMes => ({
              nombre: nombreMes.toLowerCase(),
              numero: obtenerNumeroMes(nombreMes)
            })).filter(mes => mes.numero > 0); // Filtrar meses válidos
            
            console.log(`📅 Meses procesados para pagos:`, mesesEscolares.map(m => `${m.nombre}(${m.numero})`).join(', '));
            
            // Función para verificar si un mes tiene beca
            const mesConBeca = (nombreMes) => {
              return becaInfo.meses_beca.includes(nombreMes.toLowerCase());
            };
            
            // Generar los pagos mensuales
            const pagosMensuales = [];
            
            for (let i = 0; i < mesesEscolares.length; i++) {
              const mesInfo = mesesEscolares[i];
              const nombreMes = mesInfo.nombre;
              const numeroMes = mesInfo.numero;
              
              // Determinar si este mes tiene beca
              const tieneBeca = mesConBeca(nombreMes);
              
              // Calcular montos usando el costo original del nivel
              const montoBase = costoMensualOriginal;
              const porcentajeBeca = tieneBeca ? becaInfo.porcentaje_descuento : 0;
              const montoDescuento = tieneBeca ? (montoBase * porcentajeBeca / 100) : 0;
              const montoEsperado = montoBase - montoDescuento;
              
              // Calcular fecha de vencimiento (día 15 de cada mes)
              const fechaVencimiento = new Date(anioActual, numeroMes - 1, 15); // numeroMes-1 porque Date usa 0-11
              const fechaVencimientoStr = fechaVencimiento.toISOString().split('T')[0];
              
              pagosMensuales.push([
                parseInt(compromisoId),
                parseInt(numeroMes),
                parseInt(anioActual),
                nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1), // Capitalizar primera letra
                tieneBeca ? 1 : 0,
                tieneBeca ? parseFloat(porcentajeBeca) : null,
                parseFloat(montoBase.toFixed(2)),
                parseFloat(montoDescuento.toFixed(2)),
                parseFloat(montoEsperado.toFixed(2)),
                0.00, // monto_pagado inicial
                parseFloat(montoEsperado.toFixed(2)), // monto_pendiente inicial (igual al esperado)
                fechaVencimientoStr,
                'pendiente'
              ]);
              
              console.log(`📅 ${nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} ${anioActual}: Mes=${numeroMes}, Base=${montoBase.toFixed(2)}, Beca=${tieneBeca ? 'Sí' : 'No'}, Descuento=${montoDescuento.toFixed(2)}, Esperado=${montoEsperado.toFixed(2)}`);
            }
            

            
            // Insertar todos los pagos mensuales
            if (pagosMensuales.length > 0) {
              console.log('🔍 Datos a insertar en pagos_mensuales:', JSON.stringify(pagosMensuales, null, 2));
              
              await pool.query(
                `INSERT INTO pagos_mensuales (
                  id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, 
                  monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente,
                  fecha_vencimiento, estado
                ) VALUES ?`,
                [pagosMensuales]
              );
              
              console.log(`✅ Se generaron ${pagosMensuales.length} pagos mensuales para el compromiso ${compromisoId}`);
              console.log(`📊 Desglose: ${pagosMensuales.length} cuotas mensuales`);
              console.log(`📊 Beca aplicada: ${becaInfo.porcentaje_descuento}% en ${becaInfo.meses_beca.length} meses específicos`);
            }
            
          } catch (pagoError) {
            console.error('❌ ERROR CRÍTICO al generar pagos mensuales:', pagoError);
            console.error('❌ Stack trace:', pagoError.stack);
            // No fallar la inscripción si hay error en los pagos
          }
          // ===== FIN GENERACIÓN PAGOS MENSUALES =====
        }
      } catch (compromisoError) {
        console.error('Error al crear compromiso económico automático:', compromisoError);
        // No fallar la inscripción si hay error en el compromiso
      }

      res.json({ 
        ok: true, 
        id: result.insertId,
        message: 'Inscripción y compromiso económico creados exitosamente'
      });
    } catch (error) {
      console.error('Error completo al crear inscripción:', error);
      console.error('Error code:', error.code);
      console.error('Error errno:', error.errno);
      console.error('Error sqlState:', error.sqlState);
      console.error('Error sqlMessage:', error.sqlMessage);
      
      res.status(500).json({ 
        ok: false, 
        message: 'Error al crear inscripción', 
        error: error.message 
      });
    }
  });

  // Obtener inscripción por ID
  app.get('/api/inscripciones/:id', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT i.*, e.nombre, e.apellido_paterno, e.apellido_materno,
               n.nombre as nivel_nombre, c.nombre as curso_nombre, 
               b.descripcion as bloque_nombre, bc.descripcion as beca_descripcion,
               i.meses_beca
        FROM inscripciones i
        JOIN estudiantes e ON i.estudiante_id = e.id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        LEFT JOIN beca bc ON i.id_beca = bc.id
        WHERE i.id = ? AND e.estado_id = 1
      `, [req.params.id]);

      if (rows.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Inscripción no encontrada' 
        });
      }

      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener inscripción', 
        error: error.message 
      });
    }
  });

  // Actualizar inscripción
  app.put('/api/inscripciones/:id', authMiddleware, async (req, res) => {
    try {
      const {
        codigo_estudiante,
        nivel_id,
        curso_id,
        bloque_id,
        turno,
        fecha_inscripcion,
        id_beca,
        meses_beca,
        estado
      } = req.body;

      // Verificar si la inscripción existe
      const [existingInscription] = await pool.query(
        'SELECT id FROM inscripciones WHERE id = ?',
        [req.params.id]
      );

      if (existingInscription.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Inscripción no encontrada' 
        });
      }

      await pool.query(
        `UPDATE inscripciones SET 
          codigo_estudiante=?, nivel_id=?, curso_id=?, bloque_id=?,
          turno=?, fecha_inscripcion=?, id_beca=?, meses_beca=?, estado=?
        WHERE id=?`,
        [
          codigo_estudiante, nivel_id, curso_id, bloque_id,
          turno, fecha_inscripcion, id_beca, meses_beca, estado,
          req.params.id
        ]
      );

      res.json({ 
        ok: true,
        message: 'Inscripción actualizada exitosamente'
      });
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al actualizar inscripción', 
        error: error.message 
      });
    }
  });

  // Eliminar inscripción
  app.delete('/api/inscripciones/:id', authMiddleware, async (req, res) => {
    try {
      // Verificar si la inscripción existe
      const [existingInscription] = await pool.query(
        'SELECT estudiante_id FROM inscripciones WHERE id = ?',
        [req.params.id]
      );

      if (existingInscription.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Inscripción no encontrada' 
        });
      }

      // Verificar si hay compromisos económicos asociados
      const [commitments] = await pool.query(
        'SELECT COUNT(*) as count FROM compromiso_economico WHERE inscripcion_id = ?',
        [req.params.id]
      );

      if (commitments[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar la inscripción porque tiene compromisos económicos asociados' 
        });
      }

      await pool.query('DELETE FROM inscripciones WHERE id = ?', [req.params.id]);

      res.json({ 
        ok: true,
        message: 'Inscripción eliminada exitosamente'
      });
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al eliminar inscripción', 
        error: error.message 
      });
    }
  });

  // ===== SERVICIOS ADQUIRIDOS POR ESTUDIANTE (modelo simple) =====

  // Crear servicio adquirido
  app.post('/api/servicios-estudiante', authMiddleware, async (req, res) => {
    try {
      const { estudiante_id, servicio_id, anio, mes_inicio, mes_fin, monto_mensual } = req.body;

      // Validaciones básicas
      if (!estudiante_id || !servicio_id || !anio || !mes_inicio || !mes_fin || !monto_mensual) {
        return res.status(400).json({ ok: false, message: 'Campos requeridos: estudiante_id, servicio_id, anio, mes_inicio, mes_fin, monto_mensual' });
      }
      if (mes_inicio < 1 || mes_inicio > 12 || mes_fin < 1 || mes_fin > 12 || mes_fin < mes_inicio) {
        return res.status(400).json({ ok: false, message: 'Rango de meses inválido' });
      }

      // Verificar existencia de estudiante y servicio
      const [estExists] = await pool.query('SELECT id FROM estudiantes WHERE id = ? AND estado_id = 1', [estudiante_id]);
      if (estExists.length === 0) return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
      const [srvExists] = await pool.query('SELECT id FROM servicios WHERE id = ?', [servicio_id]);
      if (srvExists.length === 0) return res.status(404).json({ ok: false, message: 'Servicio no encontrado' });

      const meses_total = (mes_fin - mes_inicio + 1);
      const monto_total = parseFloat(monto_mensual) * meses_total;

      const [result] = await pool.query(
        `INSERT INTO servicios_estudiante (
          estudiante_id, servicio_id, anio, mes_inicio, mes_fin, monto_mensual, monto_pagado, saldo_pendiente, estado
        ) VALUES (?, ?, ?, ?, ?, ?, 0.00, ?, 'activo')`,
        [estudiante_id, servicio_id, anio, mes_inicio, mes_fin, parseFloat(monto_mensual), monto_total]
      );

      res.json({ ok: true, id: result.insertId, message: 'Servicio adquirido registrado' });
    } catch (error) {
      console.error('Error al crear servicio_estudiante:', error);
      res.status(500).json({ ok: false, message: 'Error al registrar servicio del estudiante', error: error.message });
    }
  });

  // Listar servicios adquiridos por estudiante
  app.get('/api/servicios-estudiante/:estudiante_id', authMiddleware, async (req, res) => {
    try {
      const { estudiante_id } = req.params;
      const [rows] = await pool.query(
        `SELECT se.*, s.descripcion as servicio_descripcion,
                (se.mes_fin - se.mes_inicio + 1) as meses_total,
                (se.monto_mensual * (se.mes_fin - se.mes_inicio + 1)) as monto_total,
                CASE 
                  WHEN ig.id IS NOT NULL THEN 1 ELSE 0
                END AS pagado,
                ig.forma_pago AS forma_pago,
                ig.fecha AS fecha_pago,
                ig.numero_comprobante,
                ig.nit_ci
         FROM servicios_estudiante se
         JOIN servicios s ON se.servicio_id = s.id
         LEFT JOIN ingresos ig 
           ON ig.tipo = 'servicios_estudiante' 
          AND ig.detalle = CONCAT('servicio:', se.id)
         WHERE se.estudiante_id = ?
         ORDER BY se.anio DESC, se.mes_inicio ASC`,
        [estudiante_id]
      );
      res.json(rows);
    } catch (error) {
      console.error('Error al listar servicios_estudiante:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener servicios del estudiante', error: error.message });
    }
  });

  // Registrar pago de un servicio adquirido (mes)
  app.post('/api/servicios-estudiante/:id/pagar', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params; // id de servicios_estudiante
      const { fecha_pago, forma_pago, numero_comprobante, nit_ci } = req.body;

      // Obtener el registro del servicio adquirido
      const [serv] = await pool.query('SELECT * FROM servicios_estudiante WHERE id = ?', [id]);
      if (serv.length === 0) return res.status(404).json({ ok: false, message: 'Servicio adquirido no encontrado' });
      const registro = serv[0];

      // Verificar si ya fue pagado (por id)
      const [yaPagado] = await pool.query(
        `SELECT 1 FROM ingresos WHERE tipo='servicios_estudiante' AND detalle = CONCAT('servicio:', ?) LIMIT 1`,
        [id]
      );
      if (yaPagado.length > 0) return res.status(400).json({ ok: false, message: 'Este mes ya fue pagado' });

      // Registrar en ingresos
      await pool.query(
        `INSERT INTO ingresos (monto, fecha, tipo, rubro, detalle, estudiante_id, forma_pago, numero_comprobante, nit_ci)
         VALUES (?, ?, 'servicios_estudiante', 'servicios_estudiante', ?, ?, ?, ?, ?)`,
        [registro.monto_mensual, fecha_pago || new Date(), `servicio:${id}`, registro.estudiante_id, forma_pago || null, numero_comprobante || null, nit_ci || null]
      );

      res.json({ ok: true, message: 'Pago registrado' });
    } catch (error) {
      console.error('Error al registrar pago de servicio:', error);
      res.status(500).json({ ok: false, message: 'Error al registrar pago', error: error.message });
    }
  });

  // Anular servicio adquirido (desde ahora en adelante)
  app.put('/api/servicios-estudiante/:id/anular', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { motivo } = req.body;

      const [exists] = await pool.query('SELECT id FROM servicios_estudiante WHERE id = ?', [id]);
      if (exists.length === 0) return res.status(404).json({ ok: false, message: 'Registro no encontrado' });

      await pool.query(
        `UPDATE servicios_estudiante 
         SET estado='anulado', fecha_anulacion = NOW(), motivo_anulacion = ?
         WHERE id = ?`,
        [motivo || null, id]
      );

      res.json({ ok: true, message: 'Servicio anulado correctamente' });
    } catch (error) {
      console.error('Error al anular servicio_estudiante:', error);
      res.status(500).json({ ok: false, message: 'Error al anular servicio', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA COMPROMISOS ECONÓMICOS =====

  // Crear un compromiso económico
  app.post('/api/compromiso-economico', authMiddleware, async (req, res) => {
    try {
      const { id_estudiante, inscripcion_id, total_cuotas, total_general, cuotas, descuento_aplicado, observacion } = req.body;
      
      // Validaciones básicas
      if (!id_estudiante || !inscripcion_id) {
        return res.status(400).json({ ok: false, message: 'El ID del estudiante y la inscripción son obligatorios' });
      }
      
      if (!total_cuotas || !total_general) {
        return res.status(400).json({ ok: false, message: 'Los montos son obligatorios' });
      }

      // Verificar si ya existe un compromiso para esta inscripción específica
      const [existingCompromiso] = await pool.query(
        'SELECT id FROM compromiso_economico WHERE inscripcion_id = ?',
        [inscripcion_id]
      );
      
      if (existingCompromiso.length > 0) {
        return res.status(400).json({ ok: false, message: 'Ya existe un compromiso económico para esta inscripción' });
      }

      // Obtener los datos de la inscripción (incluyendo id_beca, meses_beca, costo_mensual y meses desde nivel)
      const [inscripcion] = await pool.query(
        `SELECT i.id_beca, i.meses_beca, n.precio as costo_mensual, n.meses as meses_nivel 
         FROM inscripciones i 
         LEFT JOIN nivel n ON i.nivel_id = n.id 
         WHERE i.id = ?`,
        [inscripcion_id]
      );

      if (inscripcion.length === 0) {
        return res.status(404).json({ ok: false, message: 'Inscripción no encontrada' });
      }

      const [result] = await pool.query(
        `INSERT INTO compromiso_economico (id_estudiante, inscripcion_id, id_beca, meses_beca, total_cuotas, total_general, cuotas, descuento_aplicado, observacion, estado_compromiso, fecha_cambio_estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo', CURDATE())`,
        [id_estudiante, inscripcion_id, inscripcion[0].id_beca, inscripcion[0].meses_beca, total_cuotas, total_general, cuotas || 10, descuento_aplicado || 0, observacion || null]
      );
      
      const compromisoId = result.insertId;
      
      // --- GENERAR PAGOS MENSUALES AUTOMÁTICAMENTE ---
      try {
        // Obtener los meses del nivel desde la base de datos
        const mesesNivel = JSON.parse(inscripcion[0].meses_nivel || '[]');
        const numeroCuotas = cuotas || mesesNivel.length;
        // CORRECCIÓN: Dividir el precio del nivel entre el número de cuotas para obtener el costo mensual
        const costoMensualOriginal = parseFloat(inscripcion[0].costo_mensual) / numeroCuotas;
        const anioActual = new Date().getFullYear();
        
        // Obtener información de la beca del compromiso económico
        let becaInfo = { 
          descuento: 0, 
          meses_beca: [], 
          porcentaje_descuento: 0 
        };
        
        if (inscripcion[0].id_beca && inscripcion[0].meses_beca) {
          // Usar la información directamente del compromiso económico
          becaInfo.porcentaje_descuento = parseFloat(descuento_aplicado || 0) * 100; // Convertir decimal a porcentaje
          
          // Procesar los meses de beca (viene como string: "febrero,marzo,abril")
          const mesesBecaArray = inscripcion[0].meses_beca.split(',').map(mes => mes.trim().toLowerCase());
          becaInfo.meses_beca = mesesBecaArray;
          
          console.log(`📊 Beca configurada: ${becaInfo.porcentaje_descuento}% en meses: ${mesesBecaArray.join(', ')}`);
        }
        
        // Función para convertir nombre de mes a número
        const obtenerNumeroMes = (nombreMes) => {
          const meses = {
            'enero': 1, 'febrero': 2, 'marzo': 3, 'abril': 4,
            'mayo': 5, 'junio': 6, 'julio': 7, 'agosto': 8,
            'septiembre': 9, 'octubre': 10, 'noviembre': 11, 'diciembre': 12
          };
          return meses[nombreMes.toLowerCase()] || 0;
        };

        // Meses del año escolar según el nivel específico
        console.log(`📅 Meses del nivel (compromiso):`, mesesNivel);
        const mesesEscolares = mesesNivel.map(nombreMes => ({
          nombre: nombreMes.toLowerCase(),
          numero: obtenerNumeroMes(nombreMes)
        })).filter(mes => mes.numero > 0); // Filtrar meses válidos
        
        console.log(`📅 Meses procesados para pagos (compromiso):`, mesesEscolares.map(m => `${m.nombre}(${m.numero})`).join(', '));
        
        // Función para verificar si un mes tiene beca
        const mesConBeca = (nombreMes) => {
          return becaInfo.meses_beca.includes(nombreMes.toLowerCase());
        };
        
        // Generar los pagos mensuales
        const pagosMensuales = [];
        
        for (let i = 0; i < mesesEscolares.length; i++) {
          const mesInfo = mesesEscolares[i];
          const nombreMes = mesInfo.nombre;
          const numeroMes = mesInfo.numero;
          
          // Determinar si este mes tiene beca
          const tieneBeca = mesConBeca(nombreMes);
          
          // Calcular montos usando el costo original del nivel
          const montoBase = costoMensualOriginal;
          const porcentajeBeca = tieneBeca ? becaInfo.porcentaje_descuento : 0;
          const montoDescuento = tieneBeca ? (montoBase * porcentajeBeca / 100) : 0;
          const montoEsperado = montoBase - montoDescuento;
          
          // Calcular fecha de vencimiento (día 15 de cada mes)
          const fechaVencimiento = new Date(anioActual, numeroMes - 1, 15); // numeroMes-1 porque Date usa 0-11
          const fechaVencimientoStr = fechaVencimiento.toISOString().split('T')[0];
          
          pagosMensuales.push([
            parseInt(compromisoId),
            parseInt(numeroMes),
            parseInt(anioActual),
            nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1), // Capitalizar primera letra
            tieneBeca ? 1 : 0,
            tieneBeca ? parseFloat(porcentajeBeca) : null,
            parseFloat(montoBase.toFixed(2)),
            parseFloat(montoDescuento.toFixed(2)),
            parseFloat(montoEsperado.toFixed(2)),
            0.00, // monto_pagado inicial
            parseFloat(montoEsperado.toFixed(2)), // monto_pendiente inicial (igual al esperado)
            fechaVencimientoStr,
            'pendiente'
          ]);
          
          console.log(`📅 ${nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} ${anioActual}: Mes=${numeroMes}, Base=${montoBase.toFixed(2)}, Beca=${tieneBeca ? 'Sí' : 'No'}, Descuento=${montoDescuento.toFixed(2)}, Esperado=${montoEsperado.toFixed(2)}`);
        }
        

        
        // Insertar todos los pagos mensuales
        if (pagosMensuales.length > 0) {
          console.log('🔍 Datos a insertar en pagos_mensuales:', JSON.stringify(pagosMensuales, null, 2));
          
          await pool.query(
            `INSERT INTO pagos_mensuales (
              id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, 
              monto_base, monto_descuento, monto_esperado, monto_pagado, monto_pendiente,
              fecha_vencimiento, estado
            ) VALUES ?`,
            [pagosMensuales]
          );
          
          console.log(`✅ Se generaron ${pagosMensuales.length} pagos mensuales para el compromiso ${compromisoId}`);
          console.log(`📊 Desglose: ${pagosMensuales.length} cuotas mensuales`);
          console.log(`📊 Beca aplicada: ${becaInfo.porcentaje_descuento}% en ${becaInfo.meses_beca.length} meses específicos`);
        }
        
      } catch (pagoError) {
        console.error('❌ ERROR CRÍTICO al generar pagos mensuales:', pagoError);
        console.error('❌ Stack trace:', pagoError.stack);
        // Retornar error para que sea visible
        return res.status(500).json({ 
          ok: false, 
          message: 'Error al generar pagos mensuales automáticamente', 
          error: pagoError.message,
          compromiso_id: compromisoId
        });
      }
      // --- FIN GENERACIÓN PAGOS MENSUALES ---
      
      res.json({ 
        ok: true, 
        id: compromisoId, 
        message: 'Compromiso económico registrado correctamente con pagos mensuales generados automáticamente',
        pagos_generados: cuotas || 10
      });
    } catch (error) {
      console.error('Error al crear compromiso:', error);
      
      // Manejo específico de errores
      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ ok: false, message: 'El estudiante, la inscripción o la beca especificada no existe' });
      }
      
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ ok: false, message: 'Ya existe un compromiso para esta inscripción' });
      }
      
      res.status(500).json({ ok: false, message: 'Error interno del servidor al crear compromiso', error: error.message });
    }
  });

  // Obtener el compromiso económico de un estudiante
  app.get('/api/compromiso-economico/:id_estudiante', async (req, res) => {
    try {
      const { id_estudiante } = req.params;
      const [rows] = await pool.query(`
        SELECT ce.*, n.precio as costo_mensual_original
        FROM compromiso_economico ce
        LEFT JOIN inscripciones i ON ce.inscripcion_id = i.id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        WHERE ce.id_estudiante = ? 
        ORDER BY ce.fecha_creacion DESC LIMIT 1
      `, [id_estudiante]);
      if (rows.length === 0) return res.status(404).json({ ok: false, message: 'Compromiso no encontrado' });
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener compromiso', error: error.message });
    }
  });

  // Obtener todas las inscripciones de un estudiante
  app.get('/api/estudiantes/:id/inscripciones', async (req, res) => {
    try {
      const estudianteId = req.params.id;
      const [rows] = await pool.query(`
        SELECT i.*, n.nombre AS nivel_nombre, c.nombre AS curso_nombre, 
               b.descripcion AS bloque_nombre, i.meses_beca,
               CASE WHEN ce.id IS NOT NULL THEN 1 ELSE 0 END as tiene_compromiso,
               ce.estado_compromiso
        FROM inscripciones i
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        LEFT JOIN compromiso_economico ce ON i.id = ce.inscripcion_id
        WHERE i.estudiante_id = ?
        ORDER BY i.fecha_inscripcion DESC
      `, [estudianteId]);
      
      res.json(rows);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener inscripciones', error: error.message });
    }
  });

  // Obtener compromiso por inscripción específica
  app.get('/api/compromiso-economico/inscripcion/:inscripcion_id', async (req, res) => {
    try {
      const { inscripcion_id } = req.params;
      const [rows] = await pool.query(`
        SELECT ce.*, i.nivel_id, i.curso_id, i.bloque_id, i.turno,
               n.nombre as nivel_nombre, n.meses as nivel_meses, c.nombre as curso_nombre,
               b.descripcion as bloque_nombre
        FROM compromiso_economico ce
        LEFT JOIN inscripciones i ON ce.inscripcion_id = i.id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        WHERE ce.inscripcion_id = ?
      `, [inscripcion_id]);
      
      if (rows.length === 0) {
        return res.json({ ok: true, compromiso: null });
      }
      
      res.json({ ok: true, compromiso: rows[0] });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener compromiso', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA PAGOS =====

  // Registrar un pago realizado
  app.post('/api/pagos-realizados', authMiddleware, async (req, res) => {
    try {
      const { id_compromiso, fecha_pago, monto, tipo_pago, detalle, observacion, mes, anio, forma_pago, numero_comprobante, nit_ci } = req.body;
      
      // Validaciones básicas
      if (!id_compromiso || !fecha_pago || !monto || !tipo_pago) {
        return res.status(400).json({ ok: false, message: 'Los campos id_compromiso, fecha_pago, monto y tipo_pago son obligatorios' });
      }

      const [result] = await pool.query(
        `INSERT INTO pagos_realizados (id_compromiso, fecha_pago, monto, tipo_pago, detalle, observacion, mes, anio, forma_pago, numero_comprobante, nit_ci)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id_compromiso, fecha_pago, monto, tipo_pago, detalle || null, observacion || 'ninguna observación', mes || null, anio || null, forma_pago || null, numero_comprobante || null, nit_ci || null]
      );

      // --- Registro automático en ingresos ---
      // Buscar el estudiante relacionado al compromiso
      const [compromisoRows] = await pool.query(
        `SELECT id_estudiante FROM compromiso_economico WHERE id = ?`,
        [id_compromiso]
      );
      const estudiante_id = compromisoRows[0]?.id_estudiante || null;

      // Determinar el rubro
      let rubro = '';
      if (tipo_pago === 'cuota' || tipo_pago === 'material' || tipo_pago === 'ambos') {
        rubro = 'cuotas_material';
      }
      // Solo registrar si el rubro es válido
      if (rubro) {
        await pool.query(
          `INSERT INTO ingresos (monto, fecha, tipo, rubro, detalle, estudiante_id, forma_pago, numero_comprobante, nit_ci, usuario_registro, observaciones)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [monto, fecha_pago, 'academico', rubro, detalle, estudiante_id, forma_pago || null, numero_comprobante || null, nit_ci || null, null, null]
        );
      }
      // --- Fin registro automático ---

      // --- Actualizar estado de pagos mensuales si es pago de cuota ---
      if ((tipo_pago === 'cuota' || tipo_pago === 'ambos') && mes && anio) {
        try {
          // Convertir nombre del mes a número si es necesario
          const mesesMap = {
            'enero': 1, 'febrero': 2, 'marzo': 3, 'abril': 4, 'mayo': 5, 'junio': 6,
            'julio': 7, 'agosto': 8, 'septiembre': 9, 'octubre': 10, 'noviembre': 11, 'diciembre': 12
          };
          
          let numeroMes = mes;
          if (isNaN(mes)) {
            // Si mes no es un número, convertir desde nombre
            numeroMes = mesesMap[mes.toLowerCase()] || null;
          }
          
          if (numeroMes) {
            // Buscar el pago mensual correspondiente
            const [pagoMensual] = await pool.query(`
              SELECT id, monto_esperado, monto_pagado, estado FROM pagos_mensuales 
              WHERE id_compromiso = ? AND mes = ? AND anio = ? AND estado IN ('pendiente', 'parcial')
              LIMIT 1
            `, [id_compromiso, numeroMes, anio]);
          
          if (pagoMensual.length > 0) {
            const pagoMensualData = pagoMensual[0];
            const montoEsperado = parseFloat(pagoMensualData.monto_esperado);
            const montoPagadoAnterior = parseFloat(pagoMensualData.monto_pagado || 0);
            const montoPagadoNuevo = parseFloat(monto);
            const montoTotalPagado = montoPagadoAnterior + montoPagadoNuevo;
            
            let nuevoEstado = 'pendiente';
            if (montoTotalPagado >= montoEsperado) {
              nuevoEstado = 'pagado';
            } else if (montoTotalPagado > 0) {
              nuevoEstado = 'parcial';
            }
            
            // Actualizar el pago mensual
            await pool.query(`
              UPDATE pagos_mensuales 
              SET monto_pagado = ?, estado = ?
              WHERE id = ?
            `, [montoTotalPagado, nuevoEstado, pagoMensualData.id]);
            
            console.log(`✅ Pago mensual ${pagoMensualData.id} actualizado: ${nuevoEstado} (${montoTotalPagado}/${montoEsperado})`);
          }
          } else {
            console.log(`⚠️ No se pudo convertir el mes "${mes}" a número`);
          }
        } catch (pagoMensualError) {
          console.error('Error al actualizar estado de pago mensual:', pagoMensualError);
          // No fallar el registro del pago por este error
        }
      }
      // --- Fin actualización pagos mensuales ---



      // --- Verificar si el compromiso está completamente pagado ---
      const [compromisoCheck] = await pool.query(`
        SELECT ce.id, ce.total_general, ce.estado_compromiso,
               COALESCE(SUM(pr.monto), 0) as total_pagado,
               (ce.total_general - COALESCE(SUM(pr.monto), 0)) as saldo_pendiente
        FROM compromiso_economico ce
        LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
        WHERE ce.id = ?
        GROUP BY ce.id
      `, [id_compromiso]);

      if (compromisoCheck.length > 0) {
        const comp = compromisoCheck[0];
        
        // Si está completamente pagado y aún está activo, marcarlo como concluido
        if (comp.saldo_pendiente <= 0.01 && comp.estado_compromiso === 'activo') {
          await pool.query(`
            UPDATE compromiso_economico 
            SET estado_compromiso = 'concluido',
                fecha_cambio_estado = CURDATE(),
                observacion_estado = 'Concluido automáticamente al completar pagos'
            WHERE id = ?
          `, [id_compromiso]);
          
          res.json({ 
            ok: true, 
            id: result.insertId, 
            message: 'Pago registrado correctamente. Compromiso marcado como CONCLUIDO.',
            compromiso_concluido: true,
            total_pagado: comp.total_pagado + parseFloat(monto),
            total_general: comp.total_general
          });
        } else {
          res.json({ 
            ok: true, 
            id: result.insertId, 
            message: 'Pago registrado correctamente',
            compromiso_concluido: false,
            saldo_pendiente: comp.saldo_pendiente
          });
        }
      } else {
        res.json({ ok: true, id: result.insertId, message: 'Pago registrado correctamente' });
      }
    } catch (error) {
      console.error('Error al registrar pago:', error);
      
      // Manejo específico de errores
      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ ok: false, message: 'El compromiso especificado no existe' });
      }
      
      res.status(500).json({ ok: false, message: 'Error interno del servidor al registrar pago', error: error.message });
    }
  });

  // Regenerar pagos mensuales para un compromiso existente
  app.post('/api/regenerar-pagos-mensuales/:id_compromiso', authMiddleware, async (req, res) => {
    try {
      const { id_compromiso } = req.params;
      
      // Obtener información del compromiso y la inscripción
      const [compromiso] = await pool.query(`
        SELECT ce.*, i.id_beca, i.meses_beca, i.costo_mensual
        FROM compromiso_economico ce
        LEFT JOIN inscripciones i ON ce.inscripcion_id = i.id
        WHERE ce.id = ?
      `, [id_compromiso]);
      
      if (compromiso.length === 0) {
        return res.status(404).json({ ok: false, message: 'Compromiso no encontrado' });
      }
      
      const compromisoData = compromiso[0];
      const anioActual = new Date().getFullYear();
      // CORRECCIÓN: Usar el costo original del nivel, no el total_cuotas que ya tiene descuentos
      const costoMensualOriginal = parseFloat(compromisoData.costo_mensual);
      
      // Eliminar pagos mensuales existentes
      await pool.query('DELETE FROM pagos_mensuales WHERE id_compromiso = ?', [id_compromiso]);
      
      // Configurar información de beca
      let becaInfo = { 
        descuento: 0, 
        meses_beca: [], 
        porcentaje_descuento: 0 
      };
      
      if (compromisoData.id_beca && compromisoData.meses_beca) {
        becaInfo.porcentaje_descuento = parseFloat(compromisoData.descuento_aplicado || 0) * 100;
        const mesesBecaArray = compromisoData.meses_beca.split(',').map(mes => mes.trim().toLowerCase());
        becaInfo.meses_beca = mesesBecaArray;
      }
      
      // Meses del año escolar
      const mesesEscolares = [
        { nombre: 'enero', numero: 1 },
        { nombre: 'febrero', numero: 2 },
        { nombre: 'marzo', numero: 3 },
        { nombre: 'abril', numero: 4 },
        { nombre: 'mayo', numero: 5 },
        { nombre: 'junio', numero: 6 },
        { nombre: 'julio', numero: 7 },
        { nombre: 'agosto', numero: 8 },
        { nombre: 'septiembre', numero: 9 },
        { nombre: 'octubre', numero: 10 },
        { nombre: 'noviembre', numero: 11 },
        { nombre: 'diciembre', numero: 12 }
      ];
      
      const mesConBeca = (nombreMes) => {
        return becaInfo.meses_beca.includes(nombreMes.toLowerCase());
      };
      
      // Generar los pagos mensuales
      const pagosMensuales = [];
      
      for (let i = 0; i < mesesEscolares.length; i++) {
        const mesInfo = mesesEscolares[i];
        const nombreMes = mesInfo.nombre;
        const numeroMes = mesInfo.numero;
        
        const tieneBeca = mesConBeca(nombreMes);
        const montoBase = costoMensualOriginal;
        const porcentajeBeca = tieneBeca ? becaInfo.porcentaje_descuento : 0;
        const montoDescuento = tieneBeca ? (montoBase * porcentajeBeca / 100) : 0;
        const montoEsperado = montoBase - montoDescuento;
        
        const fechaVencimiento = new Date(anioActual, numeroMes - 1, 15);
        const fechaVencimientoStr = fechaVencimiento.toISOString().split('T')[0];
        
        pagosMensuales.push([
          parseInt(id_compromiso),
          parseInt(numeroMes),
          parseInt(anioActual),
          nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1),
          tieneBeca ? 1 : 0,
          tieneBeca ? parseFloat(porcentajeBeca) : null,
          parseFloat(montoBase.toFixed(2)),
          parseFloat(montoDescuento.toFixed(2)),
          parseFloat(montoEsperado.toFixed(2)),
          0.00,
          fechaVencimientoStr,
          'pendiente'
        ]);
      }
      
      // Insertar todos los pagos mensuales
      if (pagosMensuales.length > 0) {
        await pool.query(
          `INSERT INTO pagos_mensuales (
            id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, 
            monto_base, monto_descuento, monto_esperado, monto_pagado, 
            fecha_vencimiento, estado
          ) VALUES ?`,
          [pagosMensuales]
        );
        
        console.log(`✅ Se regeneraron ${pagosMensuales.length} pagos mensuales para el compromiso ${id_compromiso}`);
      }


      
      res.json({ 
        ok: true, 
        message: `Se regeneraron ${pagosMensuales.length} pagos mensuales correctamente`,
        pagos_generados: pagosMensuales.length
      });
      
    } catch (error) {
      console.error('Error al regenerar pagos mensuales:', error);
      res.status(500).json({ ok: false, message: 'Error al regenerar pagos mensuales', error: error.message });
    }
  });

  // Obtener todos los pagos realizados de un compromiso
  app.get('/api/pagos-realizados/:id_compromiso', async (req, res) => {
    try {
      const { id_compromiso } = req.params;
      const [rows] = await pool.query('SELECT * FROM pagos_realizados WHERE id_compromiso = ? ORDER BY fecha_pago', [id_compromiso]);
      res.json(rows);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener pagos', error: error.message });
    }
  });

  // Actualizar estado de un pago mensual específico
  app.put('/api/pagos-mensuales/:id/estado', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { estado, monto_pagado, observaciones } = req.body;
      
      // Validar estado
      if (!['pendiente', 'pagado', 'vencido', 'parcial'].includes(estado)) {
        return res.status(400).json({ ok: false, message: 'Estado inválido. Debe ser: pendiente, pagado, vencido o parcial' });
      }
      
      // Verificar que el pago mensual existe
      const [pagoMensual] = await pool.query('SELECT * FROM pagos_mensuales WHERE id = ?', [id]);
      
      if (pagoMensual.length === 0) {
        return res.status(404).json({ ok: false, message: 'Pago mensual no encontrado' });
      }
      
      // Preparar campos a actualizar
      let updateFields = ['estado = ?'];
      let updateValues = [estado];
      
      // Si se proporciona monto_pagado, actualizarlo
      if (monto_pagado !== undefined) {
        updateFields.push('monto_pagado = ?');
        updateValues.push(parseFloat(monto_pagado));
      }
      
      // Si se proporcionan observaciones, actualizarlas
      if (observaciones !== undefined) {
        updateFields.push('observaciones = ?');
        updateValues.push(observaciones);
      }
      
      updateValues.push(id);
      
      // Actualizar el pago mensual
      await pool.query(
        `UPDATE pagos_mensuales SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
      
      // Obtener el pago actualizado
      const [pagoActualizado] = await pool.query('SELECT * FROM pagos_mensuales WHERE id = ?', [id]);
      
      res.json({ 
        ok: true, 
        message: `Pago mensual actualizado exitosamente`,
        pago_mensual: pagoActualizado[0]
      });
      
    } catch (error) {
      console.error('Error al actualizar pago mensual:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar pago mensual', error: error.message });
    }
  });

  // Eliminar un pago realizado
  app.delete('/api/pagos-realizados/:id', async (req, res) => {
    try {
      await pool.query('DELETE FROM pagos_realizados WHERE id = ?', [req.params.id]);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al eliminar pago', error: error.message });
    }
  });

  // Marcar compromiso como concluido
  app.put('/api/compromiso-economico/:id/concluir', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { observacion } = req.body;
      
      // Verificar que el compromiso existe y obtener información
      const [compromiso] = await pool.query(`
        SELECT ce.*, 
               COALESCE(SUM(pr.monto), 0) as total_pagado,
               (ce.total_general - COALESCE(SUM(pr.monto), 0)) as saldo_pendiente
        FROM compromiso_economico ce
        LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
        WHERE ce.id = ?
        GROUP BY ce.id
      `, [id]);
      
      if (compromiso.length === 0) {
        return res.status(404).json({ ok: false, message: 'Compromiso no encontrado' });
      }
      
      const comp = compromiso[0];
      
      // Verificar que esté completamente pagado
      if (comp.saldo_pendiente > 0.01) { // Tolerancia para decimales
        return res.status(400).json({ 
          ok: false, 
          message: `No se puede concluir el compromiso. Saldo pendiente: Bs ${comp.saldo_pendiente.toFixed(2)}` 
        });
      }
      
      // Marcar como concluido
      await pool.query(`
        UPDATE compromiso_economico 
        SET estado_compromiso = 'concluido',
            fecha_conclusion = CURDATE(),
            observacion_conclusion = ?
        WHERE id = ?
      `, [observacion || 'Compromiso concluido automáticamente', id]);
      
      res.json({ 
        ok: true, 
        message: 'Compromiso marcado como concluido exitosamente',
        total_pagado: comp.total_pagado,
        total_general: comp.total_general
      });
      
    } catch (error) {
      console.error('Error al concluir compromiso:', error);
      res.status(500).json({ ok: false, message: 'Error al concluir compromiso', error: error.message });
    }
  });

  // Obtener compromisos por estudiante y gestión académica
  app.get('/api/estudiante/:id/compromisos-historial', async (req, res) => {
    try {
      const { id } = req.params;
      const { gestion } = req.query;
      
      let query = `
        SELECT ce.*, 
               i.gestion_academica,
               i.estado_inscripcion,
               n.nombre as nivel_nombre,
               c.nombre as curso_nombre,
               b.descripcion as bloque_nombre,
               COALESCE(SUM(pr.monto), 0) as total_pagado,
               (ce.total_general - COALESCE(SUM(pr.monto), 0)) as saldo_pendiente,
               CASE 
                 WHEN (ce.total_general - COALESCE(SUM(pr.monto), 0)) <= 0.01 THEN 'SI'
                 ELSE 'NO'
               END as completamente_pagado
        FROM compromiso_economico ce
        INNER JOIN inscripciones i ON ce.inscripcion_id = i.id
        INNER JOIN nivel n ON i.nivel_id = n.id
        INNER JOIN curso c ON i.curso_id = c.id
        INNER JOIN bloque b ON i.bloque_id = b.id
        LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
        WHERE ce.id_estudiante = ?
      `;
      
      let params = [id];
      
      if (gestion) {
        query += ' AND i.gestion_academica = ?';
        params.push(gestion);
      }
      
      query += ' GROUP BY ce.id ORDER BY i.gestion_academica DESC, ce.fecha_creacion DESC';
      
      const [rows] = await pool.query(query, params);
      res.json(rows);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener historial de compromisos', error: error.message });
    }
  });

  // Obtener pagos mensuales de un compromiso
  app.get('/api/compromiso-economico/:id_compromiso/detalle-pagos', async (req, res) => {
    try {
      const { id_compromiso } = req.params;
      
      // Obtener pagos mensuales
      const [pagosMensuales] = await pool.query(`
        SELECT pm.*, 
               CASE pm.mes
                 WHEN 1 THEN 'Enero'
                 WHEN 2 THEN 'Febrero'
                 WHEN 3 THEN 'Marzo'
                 WHEN 4 THEN 'Abril'
                 WHEN 5 THEN 'Mayo'
                 WHEN 6 THEN 'Junio'
                 WHEN 7 THEN 'Julio'
                 WHEN 8 THEN 'Agosto'
                 WHEN 9 THEN 'Septiembre'
                 WHEN 10 THEN 'Octubre'
                 WHEN 11 THEN 'Noviembre'
                 WHEN 12 THEN 'Diciembre'
               END as nombre_mes,
               (pm.monto_esperado - COALESCE(pm.monto_pagado, 0)) as saldo_pendiente
        FROM pagos_mensuales pm
        WHERE pm.id_compromiso = ?
        ORDER BY pm.anio, pm.mes
      `, [id_compromiso]);
      
      // Obtener información del compromiso
      const [compromiso] = await pool.query(`
        SELECT ce.*, e.nombre, e.apellido_paterno, e.apellido_materno,
               i.nivel_id, i.curso_id, i.bloque_id,
               n.nombre as nivel_nombre, c.nombre as curso_nombre, b.descripcion as bloque_nombre
        FROM compromiso_economico ce
        LEFT JOIN inscripciones i ON ce.inscripcion_id = i.id
        LEFT JOIN estudiantes e ON i.estudiante_id = e.id
        LEFT JOIN nivel n ON i.nivel_id = n.id
        LEFT JOIN curso c ON i.curso_id = c.id
        LEFT JOIN bloque b ON i.bloque_id = b.id
        WHERE ce.id = ?
      `, [id_compromiso]);
      
      if (compromiso.length === 0) {
        return res.status(404).json({ ok: false, message: 'Compromiso no encontrado' });
      }
      
      res.json({
        ok: true,
        compromiso: compromiso[0],
        pagosMensuales
      });
      
    } catch (error) {
      console.error('Error al obtener detalle de pagos:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener detalle de pagos', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA INGRESOS ACADÉMICOS =====

  // Endpoint para obtener ingresos académicos (pagos de compromisos y servicios pagados)
  app.get('/api/ingresos-academicos', async (req, res) => {
    try {
      const { fechaInicio, fechaFin } = req.query;

      // Pagos de mensualidades/material (pagos_realizados)
      let queryPagos = `
        SELECT 
          pr.id,
          pr.fecha_pago,
          pr.monto,
          pr.forma_pago,
          pr.detalle,
          pr.tipo_pago,
          pr.mes,
          pr.anio,
          pr.numero_comprobante,
          pr.nit_ci,
          e.nombre as estudiante_nombre, 
          e.apellido_paterno, 
          e.apellido_materno,
          e.ci_estudiante,
          ce.total_cuotas,
          ce.total_general,
          ce.estado_compromiso,
          b.descripcion as beca_descripcion,
          b.descuento as beca_descuento
        FROM pagos_realizados pr
        LEFT JOIN compromiso_economico ce ON pr.id_compromiso = ce.id
        LEFT JOIN estudiantes e ON ce.id_estudiante = e.id
        LEFT JOIN becas b ON ce.id_beca = b.id
        WHERE 1=1
      `;
      const paramsPagos = [];
      if (fechaInicio && fechaFin) {
        queryPagos += ' AND pr.fecha_pago BETWEEN ? AND ?';
        paramsPagos.push(fechaInicio, fechaFin);
      }

      // Pagos de servicios (ingresos)
      let queryServicios = `
        SELECT 
          i.id,
          i.fecha as fecha_pago,
          i.monto,
          i.forma_pago,
          i.detalle,
          'servicio' as tipo_pago,
          NULL as mes,
          NULL as anio,
          i.numero_comprobante,
          i.nit_ci,
          e.nombre as estudiante_nombre,
          e.apellido_paterno,
          e.apellido_materno,
          e.ci_estudiante,
          NULL as total_cuotas,
          NULL as total_general,
          NULL as estado_compromiso,
          NULL as beca_descripcion,
          NULL as beca_descuento,
          s.descripcion AS servicio_nombre
        FROM ingresos i
        LEFT JOIN estudiantes e ON i.estudiante_id = e.id
        LEFT JOIN servicios_estudiante se ON i.detalle = CONCAT('servicio:', se.id)
        LEFT JOIN servicios s ON se.servicio_id = s.id
        WHERE i.tipo = 'servicios_estudiante'
      `;
      const paramsServicios = [];
      if (fechaInicio && fechaFin) {
        queryServicios += ' AND DATE(i.fecha) BETWEEN DATE(?) AND DATE(?)';
        paramsServicios.push(fechaInicio, fechaFin);
      }

      const [rowsPagos] = await pool.query(queryPagos + ' ORDER BY pr.fecha_pago DESC', paramsPagos);
      const [rowsServicios] = await pool.query(queryServicios + ' ORDER BY i.fecha DESC', paramsServicios);

      // Combinar y ordenar por fecha desc
      const rowsCombined = [...rowsPagos, ...rowsServicios].sort((a, b) => {
        const fa = new Date(a.fecha_pago).getTime();
        const fb = new Date(b.fecha_pago).getTime();
        return fb - fa;
      });

      // Totales
      const total = rowsCombined.reduce((acc, curr) => acc + Number(curr.monto || 0), 0);
      const totalesPorForma = {};
      rowsCombined.forEach(r => {
        const forma = (r.forma_pago || 'otro').toLowerCase();
        if (!totalesPorForma[forma]) totalesPorForma[forma] = 0;
        totalesPorForma[forma] += Number(r.monto || 0);
      });

      // Formatear respuesta para frontend
      const ingresos = rowsCombined.map(r => ({
        id: r.id,
        fecha: r.fecha_pago,
        monto: r.monto,
        forma_pago: r.forma_pago,
        detalle: r.detalle,
        tipo_pago: r.tipo_pago, // 'cuota' | 'material' | 'ambos' | 'servicio'
        mes: r.mes,
        anio: r.anio,
        numero_comprobante: r.numero_comprobante,
        nit_ci: r.nit_ci,
        estudiante_nombre: r.estudiante_nombre ? `${r.estudiante_nombre} ${r.apellido_paterno || ''} ${r.apellido_materno || ''}`.trim() : 'Sin asignar',
        ci_estudiante: r.ci_estudiante,
        beca_descripcion: r.beca_descripcion,
        beca_descuento: r.beca_descuento,
        total_compromiso: r.total_general,
        observacion: r.observacion,
        servicio_nombre: r.servicio_nombre || null
      }));

      res.json({ ingresos, total, totalesPorForma });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener ingresos académicos', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA REPORTES DE ESTUDIANTES =====

  // Endpoint para reporte de pagos de estudiantes (CORREGIDO)
  app.get('/api/reporte-pagos-estudiantes', authMiddleware, async (req, res) => {
    try {
      const { anio, estado_compromiso } = req.query;
      const yearFilter = anio || new Date().getFullYear();
      const estadoFilter = estado_compromiso || 'todos';
      
      console.log('Solicitud de reporte de pagos para año:', yearFilter);
      
      // Obtener estudiantes con compromisos económicos
      const estudiantesQuery = `
        SELECT
          e.id as estudiante_id,
          e.nombre,
          e.apellido_paterno,
          e.apellido_materno,
          e.ci_estudiante,
          (SELECT n.nombre 
           FROM inscripciones i 
           LEFT JOIN nivel n ON i.nivel_id = n.id 
           WHERE i.id = ce.inscripcion_id 
           LIMIT 1) AS nivel_nombre,
          (SELECT n.meses 
           FROM inscripciones i 
           LEFT JOIN nivel n ON i.nivel_id = n.id 
           WHERE i.id = ce.inscripcion_id 
           LIMIT 1) AS nivel_meses,
          ce.id AS compromiso_id,
          ce.total_cuotas,
          ce.total_general,
          ce.estado_compromiso,
          ce.fecha_creacion
        FROM
          estudiantes e
        INNER JOIN
          compromiso_economico ce ON e.id = ce.id_estudiante
        WHERE
          ${estadoFilter === 'todos' ? 
            "ce.estado_compromiso IN ('activo', 'concluido', 'cancelado', 'retirado')" : 
            "ce.estado_compromiso = ?"
          }
          AND YEAR(ce.fecha_creacion) = ?
        ORDER BY
          e.nombre, e.apellido_paterno, ce.fecha_creacion DESC
      `;
      
      const queryParams = estadoFilter === 'todos' ? 
        [yearFilter] : 
        [estadoFilter, yearFilter];
      
      const [estudiantes] = await pool.query(estudiantesQuery, queryParams);
      
      console.log('Estudiantes encontrados:', estudiantes.length);
      
      // Para cada estudiante, obtener el detalle mensual
      const estudiantesConPagos = await Promise.all(estudiantes.map(async (estudiante) => {
        // Parsear meses válidos del nivel (si existen)
        let mesesPlan = [];
        if (estudiante.nivel_meses) {
          try {
            const parsed = JSON.parse(estudiante.nivel_meses);
            if (Array.isArray(parsed)) {
              mesesPlan = parsed
                .filter(m => typeof m === 'string' && m.trim() !== '')
                .map(m => {
                  const limpio = m.trim().toLowerCase();
                  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
                });
            }
          } catch (e) {
            console.error('Error parseando nivel_meses:', e);
          }
        }
        // Obtener pagos mensuales desde pagos_mensuales (si existen)
        const pagosDetalleQuery = `
          SELECT
            pm.mes,
            pm.nombre_mes,
            pm.monto_base,
            pm.tiene_beca,
            pm.porcentaje_beca,
            pm.monto_descuento,
            pm.monto_esperado,
            pm.monto_pagado,
            pm.estado,
            pm.fecha_vencimiento,
            pm.observaciones
          FROM
            pagos_mensuales pm
          WHERE
            pm.id_compromiso = ? AND pm.anio = ?
          ORDER BY
            pm.mes
        `;
        
        const [pagosDetalle] = await pool.query(pagosDetalleQuery, [estudiante.compromiso_id, yearFilter]);
        
        // Obtener pagos realizados por mes desde pagos_realizados
        const pagosRealizadosQuery = `
          SELECT 
            mes,
            SUM(monto) as total_pagado_mes
          FROM pagos_realizados 
          WHERE id_compromiso = ? AND tipo_pago = 'cuota' AND anio = ?
          GROUP BY mes
        `;
        
        const [pagosRealizados] = await pool.query(pagosRealizadosQuery, [estudiante.compromiso_id, yearFilter]);
        
        // Crear mapa de pagos realizados por mes
        const pagosRealizadosPorMes = {};
        pagosRealizados.forEach(pago => {
          pagosRealizadosPorMes[pago.mes] = parseFloat(pago.total_pagado_mes) || 0;
        });
        
        // Crear objeto de pagos por mes para compatibilidad con frontend
        const pagosPorMes = {};
        const mesesDelAnio = [
          { numero: 1, nombre: 'Enero' },
          { numero: 2, nombre: 'Febrero' },
          { numero: 3, nombre: 'Marzo' },
          { numero: 4, nombre: 'Abril' },
          { numero: 5, nombre: 'Mayo' },
          { numero: 6, nombre: 'Junio' },
          { numero: 7, nombre: 'Julio' },
          { numero: 8, nombre: 'Agosto' },
          { numero: 9, nombre: 'Septiembre' },
          { numero: 10, nombre: 'Octubre' },
          { numero: 11, nombre: 'Noviembre' },
          { numero: 12, nombre: 'Diciembre' }
        ];
        
        let totalPagadoCuotas = 0;
        let totalEsperadoCuotas = 0;
        
        mesesDelAnio.forEach(mesInfo => {
          // Si el nivel define meses y este mes NO está en el plan, marcar como no aplicable
          if (mesesPlan.length > 0 && !mesesPlan.includes(mesInfo.nombre)) {
            pagosPorMes[mesInfo.nombre] = {
              cuota: 0,
              material: 0,
              total: 0,
              estado: 'no_aplica',
              tiene_beca: false,
              descuento_beca: 0,
              monto_esperado: 0,
              monto_con_descuento: 0,
              fecha_vencimiento: null,
              observaciones: 'Mes fuera del plan del nivel'
            };
            return; // No sumar a esperados ni pagados
          }

          const pagoMensual = pagosDetalle.find(p => p.mes === mesInfo.numero);
          const montoPagadoRealizado = pagosRealizadosPorMes[mesInfo.nombre.toLowerCase()] || 0;
          
          if (pagoMensual) {
            // Si existe en pagos_mensuales, usar esos datos como fuente de verdad
            const montoPagado = parseFloat(pagoMensual.monto_pagado) || 0;
            const montoEsperado = parseFloat(pagoMensual.monto_esperado) || 0;
            
            let estado = 'pendiente';
            if (montoPagado >= montoEsperado && montoEsperado > 0) {
              estado = 'pagado';
            } else if (montoPagado > 0) {
              estado = 'parcial';
            }
            
            pagosPorMes[mesInfo.nombre] = {
              cuota: montoPagado,
              material: 0,
              total: montoPagado,
              estado: estado,
              tiene_beca: pagoMensual.tiene_beca,
              descuento_beca: pagoMensual.porcentaje_beca,
              monto_esperado: parseFloat(pagoMensual.monto_base) || 0,
              monto_con_descuento: montoEsperado,
              fecha_vencimiento: pagoMensual.fecha_vencimiento,
              observaciones: pagoMensual.observaciones
            };
            
            totalPagadoCuotas += montoPagado;
            totalEsperadoCuotas += montoEsperado;
          } else if (montoPagadoRealizado > 0) {
            // Si no existe en pagos_mensuales pero hay pagos realizados
            pagosPorMes[mesInfo.nombre] = {
              cuota: montoPagadoRealizado,
              material: 0,
              total: montoPagadoRealizado,
              estado: 'pagado',
              tiene_beca: false,
              descuento_beca: 0,
              monto_esperado: montoPagadoRealizado,
              monto_con_descuento: montoPagadoRealizado,
              fecha_vencimiento: null,
              observaciones: null
            };
            
            totalPagadoCuotas += montoPagadoRealizado;
            totalEsperadoCuotas += montoPagadoRealizado;
          } else {
            // Si no existe en pagos_mensuales ni hay pagos realizados, generar registro por defecto
            // Calcular cuota mensual base considerando el plan del nivel si existe
            const divisor = mesesPlan.length > 0 ? mesesPlan.length : 12;
            const cuotaMensualBase = parseFloat(estudiante.total_cuotas) / divisor;
            
            pagosPorMes[mesInfo.nombre] = {
              cuota: 0,
              material: 0,
              total: 0,
              estado: 'pendiente',
              tiene_beca: false,
              descuento_beca: 0,
              monto_esperado: cuotaMensualBase,
              monto_con_descuento: cuotaMensualBase,
              fecha_vencimiento: null,
              observaciones: null
            };
            
            totalEsperadoCuotas += cuotaMensualBase;
          }
        });
        
        // Totales generales
        const totalPagado = totalPagadoCuotas;
        const totalEsperado = totalEsperadoCuotas;
        const saldoPendiente = Math.max(0, totalEsperado - totalPagado);
        
        return {
          id: estudiante.estudiante_id,
          compromiso_id: estudiante.compromiso_id,
          nombre: `${estudiante.nombre} ${estudiante.apellido_paterno} ${estudiante.apellido_materno}`,
          ci_estudiante: estudiante.ci_estudiante,
          nivel_nombre: estudiante.nivel_nombre,
          pagos_por_mes: pagosPorMes,
          total_pagado: totalPagado,
          total_esperado: totalEsperado,
          total_cuotas: estudiante.total_cuotas,
          total_general: estudiante.total_general,
          saldo_pendiente: saldoPendiente,
          estado_compromiso: estudiante.estado_compromiso
        };
      }));
      
      console.log('Estudiantes procesados:', estudiantesConPagos.length);
      
      res.json({
        ok: true,
        estudiantes: estudiantesConPagos,
        total_estudiantes: estudiantesConPagos.length
      });
      
    } catch (error) {
      console.error('Error al obtener reporte de pagos:', error);
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener reporte de pagos', 
        error: error.message 
      });
    }
  });

  // Obtener estudiantes con compromisos concluidos
  app.get('/api/estudiantes-compromisos-concluidos', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT 
          e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
          e.ci_estudiante, e.fecha_creacion as fecha_creacion_estudiante,
          ce.id as compromiso_id, ce.total_general, ce.estado_compromiso,
          ce.fecha_creacion as fecha_compromiso, ce.fecha_conclusion
        FROM estudiantes e
        INNER JOIN compromiso_economico ce ON e.id = ce.id_estudiante
        WHERE ce.estado_compromiso = 'concluido' AND e.estado_id = 1
        ORDER BY ce.fecha_conclusion DESC, e.apellido_paterno, e.apellido_materno, e.nombre
      `);
      
      res.json(rows);
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener estudiantes con compromisos concluidos', 
        error: error.message 
      });
    }
  });

}

module.exports = { configurarRutasEstudiantes };