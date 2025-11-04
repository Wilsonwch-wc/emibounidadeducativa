// ===== MÓDULO DE GESTIÓN ACADÉMICA =====
// Este módulo maneja todas las funcionalidades relacionadas con:
// - Becas
// - Niveles educativos
// - Cursos
// - Bloques
// - Estados de estudiante
// - Asignaciones de profesores

function configurarRutasGestionAcademica(app, pool, authMiddleware) {

  // ===== GESTIÓN DE BECAS =====
  
  // Obtener todas las becas
  app.get('/api/becas', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM becas ORDER BY descripcion');
      
      // Los datos ya están en formato de porcentaje (valores enteros)
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener becas:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener becas', error: error.message });
    }
  });

  // Crear una nueva beca
  app.post('/api/becas', authMiddleware, async (req, res) => {
    try {
      const { descripcion, descuento } = req.body;
      
      // Validaciones
      if (!descripcion || !descuento) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos descripcion y descuento son obligatorios' 
        });
      }

      if (descuento < 0 || descuento > 100) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El descuento debe estar entre 0 y 100 (0% a 100%)' 
        });
      }

      // Almacenar el porcentaje directamente como valor entero
      const [result] = await pool.query(
        'INSERT INTO becas (descripcion, descuento) VALUES (?, ?)', 
        [descripcion, parseFloat(descuento)]
      );
      
      res.json({ 
        ok: true, 
        id: result.insertId,
        message: 'Beca creada exitosamente',
        beca: { id: result.insertId, descripcion, descuento }
      });
    } catch (error) {
      console.error('Error al crear beca:', error);
      res.status(500).json({ ok: false, message: 'Error al crear beca', error: error.message });
    }
  });

  // Actualizar una beca
  app.put('/api/becas/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { descripcion, descuento } = req.body;
      
      // Validaciones
      if (!descripcion || !descuento) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos descripcion y descuento son obligatorios' 
        });
      }

      if (descuento < 0 || descuento > 100) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El descuento debe estar entre 0 y 100 (0% a 100%)' 
        });
      }

      // Verificar que la beca existe
      const [existingBeca] = await pool.query('SELECT id FROM becas WHERE id = ?', [id]);
      if (existingBeca.length === 0) {
        return res.status(404).json({ ok: false, message: 'Beca no encontrada' });
      }

      // Almacenar el porcentaje directamente como valor entero
      await pool.query(
        'UPDATE becas SET descripcion=?, descuento=? WHERE id=?', 
        [descripcion, parseFloat(descuento), id]
      );
      
      res.json({ 
        ok: true, 
        message: 'Beca actualizada exitosamente',
        beca: { id, descripcion, descuento }
      });
    } catch (error) {
      console.error('Error al actualizar beca:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar beca', error: error.message });
    }
  });

  // Eliminar una beca
  app.delete('/api/becas/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;

      // Verificar que la beca existe
      const [existingBeca] = await pool.query('SELECT id FROM becas WHERE id = ?', [id]);
      if (existingBeca.length === 0) {
        return res.status(404).json({ ok: false, message: 'Beca no encontrada' });
      }

      // Verificar si la beca está siendo utilizada
      const [usageCheck] = await pool.query(
        'SELECT COUNT(*) as count FROM inscripciones WHERE id_beca = ?', 
        [id]
      );
      
      if (usageCheck[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar la beca porque está siendo utilizada en inscripciones' 
        });
      }

      await pool.query('DELETE FROM becas WHERE id=?', [id]);
      res.json({ ok: true, message: 'Beca eliminada exitosamente' });
    } catch (error) {
      console.error('Error al eliminar beca:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar beca', error: error.message });
    }
  });

  // ===== GESTIÓN DE NIVELES EDUCATIVOS =====
  
  // Obtener todos los niveles
  app.get('/api/niveles', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT n.id, n.bloque_id, n.nombre, n.descripcion, n.precio, n.meses, b.descripcion as bloque_nombre 
        FROM nivel n 
        LEFT JOIN bloque b ON n.bloque_id = b.id 
        ORDER BY b.id, n.nombre
      `);
      
      // Parsear el campo meses de JSON a array
      const processedRows = rows.map(row => ({
        ...row,
        meses: row.meses ? JSON.parse(row.meses) : []
      }));
      
      res.json(processedRows);
    } catch (error) {
      console.error('Error al obtener niveles:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener niveles', error: error.message });
    }
  });

  // Crear un nuevo nivel (con curso por defecto)
  app.post('/api/niveles', authMiddleware, async (req, res) => {
    try {
      const { bloque_id, nombre, descripcion, precio, meses } = req.body;

      // Validaciones
      if (!bloque_id || !nombre || !precio) {
        return res.status(400).json({
          ok: false,
          message: 'Los campos bloque_id, nombre y precio son obligatorios'
        });
      }

      if (precio < 0) {
        return res.status(400).json({
          ok: false,
          message: 'El precio debe ser mayor o igual a 0'
        });
      }

      // Validar meses si se proporciona
      if (meses && (!Array.isArray(meses) || meses.length === 0)) {
        return res.status(400).json({
          ok: false,
          message: 'El campo meses debe ser un array con al menos un mes'
        });
      }

      // Verificar que el bloque existe
      const [bloqueExists] = await pool.query('SELECT id FROM bloque WHERE id = ?', [bloque_id]);
      if (bloqueExists.length === 0) {
        return res.status(404).json({ ok: false, message: 'El bloque especificado no existe' });
      }

      // Preparar los meses por defecto si no se proporcionan
      const mesesDefault = meses || ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      const mesesJson = JSON.stringify(mesesDefault);

      // Transacción: crear nivel y curso inicial automáticamente
      await pool.query('START TRANSACTION');
      try {
        const [nivelResult] = await pool.query(
          'INSERT INTO nivel (bloque_id, nombre, descripcion, precio, meses) VALUES (?, ?, ?, ?, ?)',
          [bloque_id, nombre, descripcion || null, parseFloat(precio), mesesJson]
        );

        const nivelId = nivelResult.insertId;
        // Crear curso por defecto con prefijo "CURSO " para diferenciar del nivel
        const cursoNombre = 'CURSO ' + nombre;
        const [cursoResult] = await pool.query(
          'INSERT INTO curso (nivel_id, nombre) VALUES (?, ?)',
          [nivelId, cursoNombre]
        );

        await pool.query('COMMIT');

        return res.json({
          ok: true,
          id: nivelId,
          message: 'Nivel creado exitosamente (con curso inicial)',
          nivel: { id: nivelId, bloque_id, nombre, descripcion, precio, meses: mesesDefault },
          curso_inicial: { id: cursoResult.insertId, nivel_id: nivelId, nombre: cursoNombre }
        });
      } catch (txError) {
        await pool.query('ROLLBACK');
        console.error('Error en transacción al crear nivel y curso:', txError);
        return res.status(500).json({ ok: false, message: 'Error al crear nivel y curso inicial', error: txError.message });
      }
    } catch (error) {
      console.error('Error al crear nivel:', error);
      res.status(500).json({ ok: false, message: 'Error al crear nivel', error: error.message });
    }
  });

  // Actualizar un nivel
  app.put('/api/niveles/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { bloque_id, nombre, descripcion, precio, meses } = req.body;
      
      // Validaciones
      if (!nombre || !precio) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos nombre y precio son obligatorios' 
        });
      }

      if (precio < 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El precio debe ser mayor o igual a 0' 
        });
      }

      // Validar meses si se proporciona
      if (meses && (!Array.isArray(meses) || meses.length === 0)) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El campo meses debe ser un array con al menos un mes' 
        });
      }

      // Verificar que el nivel existe
      const [existingNivel] = await pool.query('SELECT id FROM nivel WHERE id = ?', [id]);
      if (existingNivel.length === 0) {
        return res.status(404).json({ ok: false, message: 'Nivel no encontrado' });
      }

      // Si se proporciona bloque_id, verificar que existe
      if (bloque_id) {
        const [bloqueExists] = await pool.query('SELECT id FROM bloque WHERE id = ?', [bloque_id]);
        if (bloqueExists.length === 0) {
          return res.status(404).json({ ok: false, message: 'El bloque especificado no existe' });
        }
      }

      // Construir la consulta dinámicamente
      let updateQuery = 'UPDATE nivel SET nombre=?, descripcion=?, precio=?';
      let updateParams = [nombre, descripcion || null, parseFloat(precio)];
      
      if (bloque_id) {
        updateQuery += ', bloque_id=?';
        updateParams.push(bloque_id);
      }

      if (meses) {
        updateQuery += ', meses=?';
        updateParams.push(JSON.stringify(meses));
      }
      
      updateQuery += ' WHERE id=?';
      updateParams.push(id);

      await pool.query(updateQuery, updateParams);
      
      res.json({ 
        ok: true, 
        message: 'Nivel actualizado exitosamente',
        nivel: { id, bloque_id, nombre, descripcion, precio, meses }
      });
    } catch (error) {
      console.error('Error al actualizar nivel:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar nivel', error: error.message });
    }
  });

  // Eliminar un nivel
  app.delete('/api/niveles/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;

      // Verificar que el nivel existe
      const [existingNivel] = await pool.query('SELECT id FROM nivel WHERE id = ?', [id]);
      if (existingNivel.length === 0) {
        return res.status(404).json({ ok: false, message: 'Nivel no encontrado' });
      }

      // Verificar si el nivel está siendo utilizado
      const [usageCheck] = await pool.query(
        'SELECT COUNT(*) as count FROM inscripciones WHERE nivel_id = ?', 
        [id]
      );
      
      if (usageCheck[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar el nivel porque está siendo utilizado en inscripciones' 
        });
      }

      await pool.query('DELETE FROM nivel WHERE id=?', [id]);
      res.json({ ok: true, message: 'Nivel eliminado exitosamente' });
    } catch (error) {
      console.error('Error al eliminar nivel:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar nivel', error: error.message });
    }
  });

  // Obtener niveles por bloque
  app.get('/api/bloques/:bloque_id/niveles', authMiddleware, async (req, res) => {
    try {
      const { bloque_id } = req.params;
      
      // Verificar que el bloque existe
      const [bloqueExists] = await pool.query('SELECT id, descripcion FROM bloque WHERE id = ?', [bloque_id]);
      if (bloqueExists.length === 0) {
        return res.status(404).json({ ok: false, message: 'Bloque no encontrado' });
      }

      const [rows] = await pool.query(`
        SELECT n.*, b.descripcion as bloque_nombre 
        FROM nivel n 
        LEFT JOIN bloque b ON n.bloque_id = b.id 
        WHERE n.bloque_id = ?
        ORDER BY n.nombre
      `, [bloque_id]);
      
      res.json({
        ok: true,
        bloque: bloqueExists[0],
        niveles: rows
      });
    } catch (error) {
      console.error('Error al obtener niveles por bloque:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener niveles por bloque', error: error.message });
    }
  });

  // ===== GESTIÓN DE CURSOS =====
  
  // Obtener todos los cursos
  app.get('/api/cursos', async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, 
               n.nombre as nivel_nombre, 
               n.precio as nivel_precio,
               b.id as bloque_id,
               b.descripcion as bloque_nombre
        FROM curso c
        LEFT JOIN nivel n ON c.nivel_id = n.id
        LEFT JOIN bloque b ON n.bloque_id = b.id
        ORDER BY b.id, n.nombre, c.nombre
      `);
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener cursos:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener cursos', error: error.message });
    }
  });

  // Obtener cursos por nivel
  app.get('/api/cursos/nivel/:nivel_id', async (req, res) => {
    try {
      const { nivel_id } = req.params;
      const [rows] = await pool.query(
        'SELECT * FROM curso WHERE nivel_id = ? ORDER BY nombre', 
        [nivel_id]
      );
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener cursos por nivel:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener cursos', error: error.message });
    }
  });

  // Obtener cursos por bloque
  app.get('/api/bloques/:bloque_id/cursos', authMiddleware, async (req, res) => {
    try {
      const { bloque_id } = req.params;
      
      // Verificar que el bloque existe
      const [bloqueExists] = await pool.query('SELECT id, descripcion FROM bloque WHERE id = ?', [bloque_id]);
      if (bloqueExists.length === 0) {
        return res.status(404).json({ ok: false, message: 'Bloque no encontrado' });
      }

      const [rows] = await pool.query(`
        SELECT c.*, 
               n.nombre as nivel_nombre, 
               n.precio as nivel_precio,
               b.descripcion as bloque_nombre
        FROM curso c
        LEFT JOIN nivel n ON c.nivel_id = n.id
        LEFT JOIN bloque b ON n.bloque_id = b.id
        WHERE b.id = ?
        ORDER BY n.nombre, c.nombre
      `, [bloque_id]);
      
      res.json({
        ok: true,
        bloque: bloqueExists[0],
        cursos: rows
      });
    } catch (error) {
      console.error('Error al obtener cursos por bloque:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener cursos por bloque', error: error.message });
    }
  });

  // Crear un nuevo curso
  app.post('/api/cursos', authMiddleware, async (req, res) => {
    try {
      const { nivel_id, nombre } = req.body;
      
      // Validaciones
      if (!nivel_id || !nombre) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos nivel_id y nombre son obligatorios' 
        });
      }

      // Verificar que el nivel existe
      const [nivelExists] = await pool.query('SELECT id FROM nivel WHERE id = ?', [nivel_id]);
      if (nivelExists.length === 0) {
        return res.status(400).json({ ok: false, message: 'El nivel especificado no existe' });
      }

      const [result] = await pool.query(
        'INSERT INTO curso (nivel_id, nombre) VALUES (?, ?)', 
        [nivel_id, nombre]
      );
      
      res.json({ 
        ok: true, 
        id: result.insertId, 
        message: 'Curso creado exitosamente',
        curso: { id: result.insertId, nivel_id, nombre }
      });
    } catch (error) {
      console.error('Error al crear curso:', error);
      res.status(500).json({ ok: false, message: 'Error al crear curso', error: error.message });
    }
  });

  // Actualizar un curso
  app.put('/api/cursos/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { nivel_id, nombre } = req.body;
      
      // Validaciones
      if (!nivel_id || !nombre) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos nivel_id y nombre son obligatorios' 
        });
      }

      // Verificar que el curso existe
      const [existingCurso] = await pool.query('SELECT id FROM curso WHERE id = ?', [id]);
      if (existingCurso.length === 0) {
        return res.status(404).json({ ok: false, message: 'Curso no encontrado' });
      }

      // Verificar que el nivel existe
      const [nivelExists] = await pool.query('SELECT id FROM nivel WHERE id = ?', [nivel_id]);
      if (nivelExists.length === 0) {
        return res.status(400).json({ ok: false, message: 'El nivel especificado no existe' });
      }

      await pool.query(
        'UPDATE curso SET nivel_id=?, nombre=? WHERE id=?', 
        [nivel_id, nombre, id]
      );
      
      res.json({ 
        ok: true, 
        message: 'Curso actualizado exitosamente',
        curso: { id, nivel_id, nombre }
      });
    } catch (error) {
      console.error('Error al actualizar curso:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar curso', error: error.message });
    }
  });

  // Eliminar un curso
  app.delete('/api/cursos/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;

      // Verificar que el curso existe
      const [existingCurso] = await pool.query('SELECT id FROM curso WHERE id = ?', [id]);
      if (existingCurso.length === 0) {
        return res.status(404).json({ ok: false, message: 'Curso no encontrado' });
      }

      // Verificar si el curso está siendo utilizado
      const [usageCheck] = await pool.query(
        'SELECT COUNT(*) as count FROM inscripciones WHERE curso_id = ?', 
        [id]
      );
      
      if (usageCheck[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar el curso porque está siendo utilizado en inscripciones' 
        });
      }

      await pool.query('DELETE FROM curso WHERE id=?', [id]);
      res.json({ ok: true, message: 'Curso eliminado exitosamente' });
    } catch (error) {
      console.error('Error al eliminar curso:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar curso', error: error.message });
    }
  });

  // ===== GESTIÓN DE BLOQUES =====
  
  // Obtener todos los bloques
  app.get('/api/bloques', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM bloque ORDER BY descripcion');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener bloques:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener bloques', error: error.message });
    }
  });

  // Crear un nuevo bloque
  app.post('/api/bloques', authMiddleware, async (req, res) => {
    try {
      const { descripcion } = req.body;
      
      // Validar campos obligatorios
      if (!descripcion) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El campo descripcion es obligatorio' 
        });
      }

      const [result] = await pool.query(
        'INSERT INTO bloque (descripcion) VALUES (?)', 
        [descripcion]
      );
      
      res.json({ 
        ok: true, 
        id: result.insertId, 
        message: 'Bloque creado exitosamente',
        bloque: { id: result.insertId, descripcion }
      });
    } catch (error) {
      console.error('Error al crear bloque:', error);
      res.status(500).json({ ok: false, message: 'Error al crear bloque', error: error.message });
    }
  });

  // Actualizar un bloque
  app.put('/api/bloques/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { descripcion } = req.body;
      
      // Validar campos obligatorios
      if (!descripcion) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El campo descripcion es obligatorio' 
        });
      }

      // Verificar que el bloque existe
      const [existingBloque] = await pool.query('SELECT id FROM bloque WHERE id = ?', [id]);
      if (existingBloque.length === 0) {
        return res.status(404).json({ ok: false, message: 'Bloque no encontrado' });
      }

      await pool.query('UPDATE bloque SET descripcion=? WHERE id=?', [descripcion, id]);
      res.json({ 
        ok: true, 
        message: 'Bloque actualizado exitosamente',
        bloque: { id, descripcion }
      });
    } catch (error) {
      console.error('Error al actualizar bloque:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar bloque', error: error.message });
    }
  });

  // Eliminar un bloque
  app.delete('/api/bloques/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;

      // Verificar que el bloque existe
      const [existingBloque] = await pool.query('SELECT id FROM bloque WHERE id = ?', [id]);
      if (existingBloque.length === 0) {
        return res.status(404).json({ ok: false, message: 'Bloque no encontrado' });
      }

      // Verificar si el bloque está siendo utilizado
      const [usageCheck] = await pool.query(
        'SELECT COUNT(*) as count FROM inscripciones WHERE bloque_id = ?', 
        [id]
      );
      
      if (usageCheck[0].count > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'No se puede eliminar el bloque porque está siendo utilizado en inscripciones' 
        });
      }

      await pool.query('DELETE FROM bloque WHERE id=?', [id]);
      res.json({ ok: true, message: 'Bloque eliminado exitosamente' });
    } catch (error) {
      console.error('Error al eliminar bloque:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar bloque', error: error.message });
    }
  });

  // ===== ESTADOS DE ESTUDIANTE =====
  
  // Obtener todos los estados de estudiante
  app.get('/api/estados-estudiante', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM estados_estudiante ORDER BY descripcion');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener estados de estudiante:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener estados de estudiante', error: error.message });
    }
  });

  // ===== ASIGNACIONES DE PROFESORES =====
  
  // Obtener todas las asignaciones
  app.get('/api/asignaciones', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT a.*, 
               u.nombre as profesor_nombre, u.apellido_paterno, u.apellido_materno,
               n.nombre as nivel_nombre, 
               c.nombre as curso_nombre, 
               b.descripcion as bloque_descripcion
        FROM asignaciones a
        LEFT JOIN usuarios u ON a.profesor_id = u.id
        LEFT JOIN nivel n ON a.nivel_id = n.id
        LEFT JOIN curso c ON a.curso_id = c.id
        LEFT JOIN bloque b ON a.bloque_id = b.id
        ORDER BY n.nombre, c.nombre, b.descripcion
      `);
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener asignaciones:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener asignaciones', error: error.message });
    }
  });

  // Crear una nueva asignación
  app.post('/api/asignaciones', authMiddleware, async (req, res) => {
    try {
      const { profesor_id, nivel_id, curso_id, bloque_id, turno } = req.body;
      
      // Validaciones
      if (!profesor_id || !nivel_id || !curso_id || !bloque_id || !turno) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Todos los campos son obligatorios' 
        });
      }

      // Verificar que el profesor existe
      const [profesorExists] = await pool.query('SELECT id FROM usuarios WHERE id = ?', [profesor_id]);
      if (profesorExists.length === 0) {
        return res.status(400).json({ ok: false, message: 'El profesor especificado no existe' });
      }

      // Verificar que no existe una asignación duplicada
      const [duplicateCheck] = await pool.query(`
        SELECT id FROM asignaciones 
        WHERE profesor_id = ? AND nivel_id = ? AND curso_id = ? AND bloque_id = ? AND turno = ?
      `, [profesor_id, nivel_id, curso_id, bloque_id, turno]);
      
      if (duplicateCheck.length > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Ya existe una asignación idéntica para este profesor' 
        });
      }

      const [result] = await pool.query(
        'INSERT INTO asignaciones (profesor_id, nivel_id, curso_id, bloque_id, turno) VALUES (?, ?, ?, ?, ?)',
        [profesor_id, nivel_id, curso_id, bloque_id, turno]
      );
      
      res.json({ 
        ok: true, 
        id: result.insertId,
        message: 'Asignación creada exitosamente'
      });
    } catch (error) {
      console.error('Error al crear asignación:', error);
      res.status(500).json({ ok: false, message: 'Error al crear asignación', error: error.message });
    }
  });

  // Actualizar una asignación
  app.put('/api/asignaciones/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { profesor_id, nivel_id, curso_id, bloque_id, turno } = req.body;
      
      // Validaciones
      if (!profesor_id || !nivel_id || !curso_id || !bloque_id || !turno) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Todos los campos son obligatorios' 
        });
      }

      // Verificar que la asignación existe
      const [existingAsignacion] = await pool.query('SELECT id FROM asignaciones WHERE id = ?', [id]);
      if (existingAsignacion.length === 0) {
        return res.status(404).json({ ok: false, message: 'Asignación no encontrada' });
      }

      // Verificar que el profesor existe
      const [profesorExists] = await pool.query('SELECT id FROM usuarios WHERE id = ?', [profesor_id]);
      if (profesorExists.length === 0) {
        return res.status(400).json({ ok: false, message: 'El profesor especificado no existe' });
      }

      await pool.query(
        'UPDATE asignaciones SET profesor_id=?, nivel_id=?, curso_id=?, bloque_id=?, turno=? WHERE id=?',
        [profesor_id, nivel_id, curso_id, bloque_id, turno, id]
      );
      
      res.json({ 
        ok: true, 
        message: 'Asignación actualizada exitosamente'
      });
    } catch (error) {
      console.error('Error al actualizar asignación:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar asignación', error: error.message });
    }
  });

  // Eliminar una asignación
  app.delete('/api/asignaciones/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;

      // Verificar que la asignación existe
      const [existingAsignacion] = await pool.query('SELECT id FROM asignaciones WHERE id = ?', [id]);
      if (existingAsignacion.length === 0) {
        return res.status(404).json({ ok: false, message: 'Asignación no encontrada' });
      }

      await pool.query('DELETE FROM asignaciones WHERE id=?', [id]);
      res.json({ ok: true, message: 'Asignación eliminada exitosamente' });
    } catch (error) {
      console.error('Error al eliminar asignación:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar asignación', error: error.message });
    }
  });

  // ===== ENDPOINTS ADICIONALES =====

  // Obtener resumen de la gestión académica
  app.get('/api/gestion-academica/resumen', authMiddleware, async (req, res) => {
    try {
      const [becasCount] = await pool.query('SELECT COUNT(*) as count FROM becas');
      const [nivelesCount] = await pool.query('SELECT COUNT(*) as count FROM nivel');
      const [cursosCount] = await pool.query('SELECT COUNT(*) as count FROM curso');
      const [bloquesCount] = await pool.query('SELECT COUNT(*) as count FROM bloque');
      const [asignacionesCount] = await pool.query('SELECT COUNT(*) as count FROM asignaciones');

      res.json({
        ok: true,
        resumen: {
          becas: becasCount[0].count,
          niveles: nivelesCount[0].count,
          cursos: cursosCount[0].count,
          bloques: bloquesCount[0].count,
          asignaciones: asignacionesCount[0].count
        }
      });
    } catch (error) {
      console.error('Error al obtener resumen:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener resumen', error: error.message });
    }
  });

  // ==================== ENDPOINTS BLOQUE_CURSO ====================

  // Obtener todas las asignaciones bloque-curso
  app.get('/api/bloque_curso', async (req, res) => {
    try {
      const [rows] = await pool.execute('SELECT * FROM bloque_curso ORDER BY id DESC');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener asignaciones bloque-curso:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener asignaciones', error: error.message });
    }
  });

  // Crear nueva asignación bloque-curso
  app.post('/api/bloque_curso', authMiddleware, async (req, res) => {
    try {
      const { bloque_id, curso_id } = req.body;
      
      // Validar campos obligatorios
      if (!bloque_id || !curso_id) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Los campos bloque_id y curso_id son obligatorios' 
        });
      }

      // Verificar que no exista ya la asignación
      const [existing] = await pool.execute(
        'SELECT id FROM bloque_curso WHERE bloque_id = ? AND curso_id = ?',
        [bloque_id, curso_id]
      );

      if (existing.length > 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Ya existe una asignación entre este bloque y curso' 
        });
      }

      // Verificar que el bloque existe
      const [bloqueExists] = await pool.execute('SELECT id FROM bloque WHERE id = ?', [bloque_id]);
      if (bloqueExists.length === 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El bloque especificado no existe' 
        });
      }

      // Verificar que el curso existe
      const [cursoExists] = await pool.execute('SELECT id FROM curso WHERE id = ?', [curso_id]);
      if (cursoExists.length === 0) {
        return res.status(400).json({ 
          ok: false, 
          message: 'El curso especificado no existe' 
        });
      }

      // Crear la asignación
      const [result] = await pool.execute(
        'INSERT INTO bloque_curso (bloque_id, curso_id) VALUES (?, ?)',
        [bloque_id, curso_id]
      );

      res.json({ 
        ok: true, 
        id: result.insertId, 
        message: 'Asignación bloque-curso creada exitosamente',
        asignacion: { id: result.insertId, bloque_id, curso_id }
      });
    } catch (error) {
      console.error('Error al crear asignación bloque-curso:', error);
      res.status(500).json({ ok: false, message: 'Error al crear asignación', error: error.message });
    }
  });

  // Eliminar asignación bloque-curso
  app.delete('/api/bloque_curso/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Verificar que la asignación existe
      const [existing] = await pool.execute('SELECT id FROM bloque_curso WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Asignación no encontrada' 
        });
      }

      // Eliminar la asignación
      await pool.execute('DELETE FROM bloque_curso WHERE id = ?', [id]);

      res.json({ 
        ok: true, 
        message: 'Asignación eliminada exitosamente' 
      });
    } catch (error) {
      console.error('Error al eliminar asignación bloque-curso:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar asignación', error: error.message });
    }
  });

  console.log('✅ Rutas de Gestión Académica configuradas correctamente');

  // ===== GESTIÓN DE SERVICIOS (Catálogo simple) =====

  // Listar servicios
  app.get('/api/servicios', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT id, descripcion FROM servicios ORDER BY descripcion');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener servicios:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener servicios', error: error.message });
    }
  });

  // Crear servicio
  app.post('/api/servicios', authMiddleware, async (req, res) => {
    try {
      const { descripcion } = req.body;
      if (!descripcion || !descripcion.trim()) {
        return res.status(400).json({ ok: false, message: 'La descripción es obligatoria' });
      }

      // Evitar duplicados por nombre
      const [dup] = await pool.query('SELECT id FROM servicios WHERE descripcion = ?', [descripcion.trim()]);
      if (dup.length > 0) {
        return res.status(400).json({ ok: false, message: 'Ya existe un servicio con esa descripción' });
      }

      const [result] = await pool.query('INSERT INTO servicios (descripcion) VALUES (?)', [descripcion.trim()]);
      res.json({ ok: true, id: result.insertId, message: 'Servicio creado' });
    } catch (error) {
      console.error('Error al crear servicio:', error);
      res.status(500).json({ ok: false, message: 'Error al crear servicio', error: error.message });
    }
  });

  // Actualizar servicio
  app.put('/api/servicios/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const { descripcion } = req.body;
      if (!descripcion || !descripcion.trim()) {
        return res.status(400).json({ ok: false, message: 'La descripción es obligatoria' });
      }

      const [exists] = await pool.query('SELECT id FROM servicios WHERE id = ?', [id]);
      if (exists.length === 0) {
        return res.status(404).json({ ok: false, message: 'Servicio no encontrado' });
      }

      // Evitar duplicados
      const [dup] = await pool.query('SELECT id FROM servicios WHERE descripcion = ? AND id != ?', [descripcion.trim(), id]);
      if (dup.length > 0) {
        return res.status(400).json({ ok: false, message: 'Ya existe un servicio con esa descripción' });
      }

      await pool.query('UPDATE servicios SET descripcion=? WHERE id=?', [descripcion.trim(), id]);
      res.json({ ok: true, message: 'Servicio actualizado' });
    } catch (error) {
      console.error('Error al actualizar servicio:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar servicio', error: error.message });
    }
  });

  // Eliminar servicio
  app.delete('/api/servicios/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const [exists] = await pool.query('SELECT id FROM servicios WHERE id = ?', [id]);
      if (exists.length === 0) {
        return res.status(404).json({ ok: false, message: 'Servicio no encontrado' });
      }

      // Verificar uso en servicios_estudiante
      const [usage] = await pool.query('SELECT COUNT(*) as count FROM servicios_estudiante WHERE servicio_id = ?', [id]);
      if (usage[0].count > 0) {
        return res.status(400).json({ ok: false, message: 'No se puede eliminar: hay estudiantes con este servicio' });
      }

      await pool.query('DELETE FROM servicios WHERE id = ?', [id]);
      res.json({ ok: true, message: 'Servicio eliminado' });
    } catch (error) {
      console.error('Error al eliminar servicio:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar servicio', error: error.message });
    }
  });
}

module.exports = { configurarRutasGestionAcademica };