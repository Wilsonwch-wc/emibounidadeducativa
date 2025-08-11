const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const pool = require('./config');
const whatsappRoutes = require('./whatsappRoutes');
const uploadRoutes = require('./uploadRoutes');
const comprobantesRoutes = require('./comprobantesRoutes');
const bancarioRoutes = require('./bancarioRoutes');

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json());
const { authMiddleware } = require('./middleware/auth');

// Configuración de multer para subir imágenes
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = file.fieldname + '-' + Date.now() + ext;
    cb(null, name);
  }
});

// ===== NUEVOS ENDPOINTS PARA SISTEMA DE INVENTARIO =====

// Registrar compra de la administradora
app.post('/api/compras-administradora', authMiddleware, async (req, res) => {
  try {
    const { proveedor, fecha_compra, observaciones, productos } = req.body;
    const usuario_id = req.user.id;
    
    if (!proveedor || !fecha_compra || !productos || productos.length === 0) {
      return res.status(400).json({ ok: false, message: 'Datos incompletos' });
    }
    
    // Iniciar transacción
    await pool.query('START TRANSACTION');
    
    try {
      // Insertar compra principal
      const [compraResult] = await pool.query(
        'INSERT INTO compras_administradora (usuario_id, proveedor, fecha_compra, observaciones) VALUES (?, ?, ?, ?)',
        [usuario_id, proveedor, fecha_compra, observaciones || null]
      );
      
      const compra_id = compraResult.insertId;
      let total_compra = 0;
      
      // Insertar detalles de productos
      for (const producto of productos) {
        const { nombre, descripcion, costo_unitario, precio_venta_sugerido, cantidad, fecha_vencimiento, categoria } = producto;
        
        if (!nombre || !costo_unitario || !precio_venta_sugerido || !cantidad) {
          throw new Error('Datos de producto incompletos');
        }
        
        await pool.query(
          `INSERT INTO detalle_compras (compra_id, nombre_producto, descripcion, costo_unitario, 
           precio_venta_sugerido, cantidad, fecha_vencimiento, categoria) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [compra_id, nombre, descripcion || null, costo_unitario, precio_venta_sugerido, cantidad, fecha_vencimiento || null, categoria || null]
        );
        
        total_compra += costo_unitario * cantidad;
      }
      
      // Registrar egreso automáticamente
      await pool.query(
        `INSERT INTO movimientos_egresos (compra_id, monto, fecha, concepto, observaciones, usuario_registro)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [compra_id, total_compra, fecha_compra, 'Compra de productos para inventario', `Compra de ${proveedor}`, usuario_id]
      );
      
      await pool.query('COMMIT');
      res.json({ ok: true, message: 'Compra registrada exitosamente', compra_id });
      
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al registrar compra', error: error.message });
  }
});

// Obtener lista de compras de la administradora
app.get('/api/compras-administradora', authMiddleware, async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin, proveedor } = req.query;
    
    let query = `
      SELECT ca.*, u.nombre_completo as usuario_nombre,
             COUNT(dc.id) as total_productos,
             SUM(dc.costo_unitario * dc.cantidad) as total_compra
      FROM compras_administradora ca
      LEFT JOIN usuarios u ON ca.usuario_id = u.id
      LEFT JOIN detalle_compras dc ON ca.id = dc.compra_id
      WHERE 1=1
    `;
    const params = [];
    
    if (fecha_inicio && fecha_fin) {
      query += ' AND DATE(ca.fecha_compra) BETWEEN DATE(?) AND DATE(?)';
      params.push(fecha_inicio, fecha_fin);
    }
    
    if (proveedor) {
      query += ' AND ca.proveedor LIKE ?';
      params.push(`%${proveedor}%`);
    }
    
    query += ' GROUP BY ca.id ORDER BY ca.fecha_compra DESC';
    
    const [rows] = await pool.query(query, params);
    res.json({ ok: true, compras: rows });
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener compras', error: error.message });
  }
});

// Obtener detalle de una compra específica
app.get('/api/compras-administradora/:id', authMiddleware, async (req, res) => {
  try {
    const compra_id = req.params.id;
    
    // Obtener información de la compra
    const [compraRows] = await pool.query(
      `SELECT ca.*, u.nombre_completo as usuario_nombre
       FROM compras_administradora ca
       LEFT JOIN usuarios u ON ca.usuario_id = u.id
       WHERE ca.id = ?`,
      [compra_id]
    );
    
    if (compraRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Compra no encontrada' });
    }
    
    // Obtener productos de la compra
    const [productosRows] = await pool.query(
      `SELECT dc.*, 
             COALESCE(SUM(ia.cantidad_asignada), 0) as cantidad_distribuida,
             (dc.cantidad - COALESCE(SUM(ia.cantidad_asignada), 0)) as cantidad_disponible
       FROM detalle_compras dc
       LEFT JOIN inventario_almacenes ia ON dc.id = ia.detalle_compra_id
       WHERE dc.compra_id = ?
       GROUP BY dc.id`,
      [compra_id]
    );
    
    const compra = compraRows[0];
    compra.productos = productosRows;
    
    res.json({ ok: true, compra });
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener detalle de compra', error: error.message });
  }
});

// Distribuir productos a almacenes
app.post('/api/distribuir-productos', authMiddleware, async (req, res) => {
  try {
    const { distribuciones } = req.body;
    const usuario_id = req.user.id;
    
    if (!distribuciones || distribuciones.length === 0) {
      return res.status(400).json({ ok: false, message: 'No hay distribuciones para procesar' });
    }
    
    await pool.query('START TRANSACTION');
    
    try {
      for (const dist of distribuciones) {
        const { detalle_compra_id, almacen_id, cantidad_asignada, precio_venta_final } = dist;
        
        if (!detalle_compra_id || !almacen_id || !cantidad_asignada || cantidad_asignada <= 0) {
          throw new Error('Datos de distribución incompletos');
        }
        
        // Verificar disponibilidad
        const [disponibleRows] = await pool.query(
          `SELECT dc.cantidad - COALESCE(SUM(ia.cantidad_asignada), 0) as disponible
           FROM detalle_compras dc
           LEFT JOIN inventario_almacenes ia ON dc.id = ia.detalle_compra_id
           WHERE dc.id = ?
           GROUP BY dc.id`,
          [detalle_compra_id]
        );
        
        if (disponibleRows.length === 0 || disponibleRows[0].disponible < cantidad_asignada) {
          throw new Error('Cantidad no disponible para distribución');
        }
        
        // Insertar en inventario de almacenes
        await pool.query(
          `INSERT INTO inventario_almacenes (detalle_compra_id, almacen_id, cantidad_asignada, 
           stock_actual, precio_venta_final, usuario_asigno, fecha_asignacion)
           VALUES (?, ?, ?, ?, ?, ?, NOW())`,
          [detalle_compra_id, almacen_id, cantidad_asignada, cantidad_asignada, precio_venta_final, usuario_id]
        );
      }
      
      await pool.query('COMMIT');
      res.json({ ok: true, message: 'Productos distribuidos exitosamente' });
      
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al distribuir productos', error: error.message });
  }
});

// Obtener inventario de un almacén específico
app.get('/api/inventario-almacen/:almacen_id', authMiddleware, async (req, res) => {
  try {
    const almacen_id = req.params.almacen_id;
    const { categoria, busqueda } = req.query;
    
    let query = `
      SELECT ia.*, dc.nombre_producto, dc.descripcion, dc.costo_unitario, dc.categoria,
             dc.fecha_vencimiento, ca.proveedor, ca.fecha_compra,
             a.nombre as almacen_nombre
      FROM inventario_almacenes ia
      JOIN detalle_compras dc ON ia.detalle_compra_id = dc.id
      JOIN compras_administradora ca ON dc.compra_id = ca.id
      JOIN almacenes a ON ia.almacen_id = a.id
      WHERE ia.almacen_id = ? AND ia.stock_actual > 0
    `;
    const params = [almacen_id];
    
    if (categoria) {
      query += ' AND dc.categoria = ?';
      params.push(categoria);
    }
    
    if (busqueda) {
      query += ' AND (dc.nombre_producto LIKE ? OR dc.descripcion LIKE ?)';
      params.push(`%${busqueda}%`, `%${busqueda}%`);
    }
    
    query += ' ORDER BY dc.nombre_producto';
    
    const [rows] = await pool.query(query, params);
    res.json({ ok: true, inventario: rows });
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener inventario', error: error.message });
  }
});

// Nueva ruta para registrar ventas con el nuevo sistema
app.post('/api/ventas-inventario', authMiddleware, async (req, res) => {
  try {
    const { inventario_almacen_id, almacen_id, cantidad, precio_venta, forma_pago, estudiante_id, observaciones, transaccion_id } = req.body;
    const usuario_id = req.user.id;
    
    if (!inventario_almacen_id || !almacen_id || !cantidad || cantidad <= 0 || !forma_pago) {
      return res.status(400).json({ ok: false, message: 'Datos incompletos o inválidos' });
    }
    
    // Verificar stock disponible
    const [stockRows] = await pool.query(
      `SELECT ia.stock_actual, ia.precio_venta_final, dc.costo_unitario, dc.nombre_producto
       FROM inventario_almacenes ia
       JOIN detalle_compras dc ON ia.detalle_compra_id = dc.id
       WHERE ia.id = ? AND ia.almacen_id = ?`,
      [inventario_almacen_id, almacen_id]
    );
    
    if (stockRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado en el inventario' });
    }
    
    const { stock_actual, precio_venta_final, costo_unitario, nombre_producto } = stockRows[0];
    const precioVentaFinal = precio_venta || precio_venta_final;
    
    if (cantidad > stock_actual) {
      return res.status(400).json({ ok: false, message: 'Stock insuficiente' });
    }
    
    await pool.query('START TRANSACTION');
    
    try {
      // Descontar del inventario
      await pool.query(
        'UPDATE inventario_almacenes SET stock_actual = stock_actual - ? WHERE id = ?',
        [cantidad, inventario_almacen_id]
      );
      
      // Calcular ganancia unitaria
      const ganancia_unitaria = precioVentaFinal - costo_unitario;
      
      // Registrar venta
      const fechaHoraActual = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await pool.query(
        `INSERT INTO ventas (usuario_id, inventario_almacen_id, almacen_id, cantidad, precio_venta, 
         costo_unitario, ganancia_unitaria, forma_pago, estudiante_id, observaciones, transaccion_id, fecha)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [usuario_id, inventario_almacen_id, almacen_id, cantidad, precioVentaFinal, costo_unitario, 
         ganancia_unitaria, forma_pago, estudiante_id || null, observaciones || null, transaccion_id || null, fechaHoraActual]
      );
      
      // Registrar ingreso automáticamente
      const totalVenta = precioVentaFinal * cantidad;
      await pool.query(
        `INSERT INTO ingresos (monto, fecha, rubro, detalle, estudiante_id, forma_pago, usuario_registro, observaciones)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [totalVenta, fechaHoraActual.split(' ')[0], 'ventas_productos', 
         `Venta de ${cantidad} ${nombre_producto} a Bs ${precioVentaFinal} c/u`, 
         estudiante_id || null, forma_pago, usuario_id, observaciones || null]
      );
      
      await pool.query('COMMIT');
      res.json({ ok: true, message: 'Venta registrada correctamente' });
      
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al registrar venta', error: error.message });
  }
});

// Obtener reportes de ventas con el nuevo sistema
app.get('/api/reportes-ventas-inventario', authMiddleware, async (req, res) => {
  try {
    const { usuario_id, almacen_id, fecha_inicio, fecha_fin, forma_pago } = req.query;
    
    let query = `
      SELECT v.*, u.nombre_completo as usuario_nombre, a.nombre as almacen_nombre,
             dc.nombre_producto, dc.categoria, CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', e.apellido_materno) as estudiante_nombre,
             (v.precio_venta * v.cantidad) as total_venta,
             (v.ganancia_unitaria * v.cantidad) as ganancia_total
      FROM ventas v
      LEFT JOIN usuarios u ON v.usuario_id = u.id
      LEFT JOIN almacenes a ON v.almacen_id = a.id
      LEFT JOIN inventario_almacenes ia ON v.inventario_almacen_id = ia.id
      LEFT JOIN detalle_compras dc ON ia.detalle_compra_id = dc.id
      LEFT JOIN estudiantes e ON v.estudiante_id = e.id
      WHERE v.inventario_almacen_id IS NOT NULL
    `;
    const params = [];
    
    if (usuario_id) {
      query += ' AND v.usuario_id = ?';
      params.push(usuario_id);
    }
    
    if (almacen_id) {
      query += ' AND v.almacen_id = ?';
      params.push(almacen_id);
    }
    
    if (fecha_inicio && fecha_fin) {
      query += ' AND DATE(v.fecha) BETWEEN DATE(?) AND DATE(?)';
      params.push(fecha_inicio, fecha_fin);
    }
    
    if (forma_pago && forma_pago !== 'todos') {
      query += ' AND v.forma_pago = ?';
      params.push(forma_pago);
    }
    
    query += ' ORDER BY v.fecha DESC';
    
    const [rows] = await pool.query(query, params);
    
    // Calcular totales
    const totales = rows.reduce((acc, venta) => {
      acc.total_ventas += parseFloat(venta.total_venta);
      acc.total_ganancias += parseFloat(venta.ganancia_total);
      acc.total_costos += parseFloat(venta.costo_unitario * venta.cantidad);
      return acc;
    }, { total_ventas: 0, total_ganancias: 0, total_costos: 0 });
    
    res.json({ ok: true, ventas: rows, totales });
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener reporte de ventas', error: error.message });
  }
});

// Obtener resumen de ganancias y pérdidas
app.get('/api/resumen-ganancias-perdidas', authMiddleware, async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin, almacen_id } = req.query;
    
    let whereConditions = [];
    let params = [];
    
    if (fecha_inicio && fecha_fin) {
      whereConditions.push('DATE(v.fecha) BETWEEN DATE(?) AND DATE(?)');
      params.push(fecha_inicio, fecha_fin);
    }
    
    if (almacen_id) {
      whereConditions.push('v.almacen_id = ?');
      params.push(almacen_id);
    }
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Resumen por almacén
    const [resumenAlmacenes] = await pool.query(`
      SELECT a.nombre as almacen_nombre,
             COUNT(v.id) as total_ventas,
             SUM(v.cantidad) as productos_vendidos,
             SUM(v.precio_venta * v.cantidad) as ingresos_totales,
             SUM(v.costo_unitario * v.cantidad) as costos_totales,
             SUM(v.ganancia_unitaria * v.cantidad) as ganancias_totales
      FROM ventas v
      JOIN almacenes a ON v.almacen_id = a.id
      ${whereClause}
      GROUP BY v.almacen_id, a.nombre
      ORDER BY ganancias_totales DESC
    `, params);
    
    // Resumen por categoría
    const [resumenCategorias] = await pool.query(`
      SELECT dc.categoria,
             COUNT(v.id) as total_ventas,
             SUM(v.cantidad) as productos_vendidos,
             SUM(v.precio_venta * v.cantidad) as ingresos_totales,
             SUM(v.ganancia_unitaria * v.cantidad) as ganancias_totales
      FROM ventas v
      JOIN inventario_almacenes ia ON v.inventario_almacen_id = ia.id
      JOIN detalle_compras dc ON ia.detalle_compra_id = dc.id
      ${whereClause}
      GROUP BY dc.categoria
      ORDER BY ganancias_totales DESC
    `, params);
    
    // Totales generales
    const [totalesGenerales] = await pool.query(`
      SELECT SUM(v.precio_venta * v.cantidad) as ingresos_totales,
             SUM(v.costo_unitario * v.cantidad) as costos_totales,
             SUM(v.ganancia_unitaria * v.cantidad) as ganancias_totales,
             COUNT(v.id) as total_transacciones
      FROM ventas v
      ${whereClause}
    `, params);
    
    res.json({ 
      ok: true, 
      resumen_almacenes: resumenAlmacenes,
      resumen_categorias: resumenCategorias,
      totales_generales: totalesGenerales[0] || { ingresos_totales: 0, costos_totales: 0, ganancias_totales: 0, total_transacciones: 0 }
    });
    
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener resumen', error: error.message });
  }
});

// ===== FIN NUEVOS ENDPOINTS =====
const upload = multer({ storage });

// Rutas de WhatsApp
app.use('/api/whatsapp', whatsappRoutes);

// Rutas de upload
app.use('/api/upload', uploadRoutes);

// Rutas de comprobantes
app.use('/api/comprobantes', comprobantesRoutes);

// Rutas del sistema bancario
app.use('/api/bancario', bancarioRoutes);

// Clave secreta para JWT
const JWT_SECRET = process.env.JWT_SECRET || 'tu_clave_secreta_super_segura_2024';

app.get('/api/ping', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, message: 'Conexión a la base de datos exitosa' });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error de conexión', error: error.message });
  }
});

app.get('/api/usuarios', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.usuario, u.nombre_completo AS nombre, r.nombre AS rol, u.rol_id
      FROM usuarios u
      LEFT JOIN roles r ON u.rol_id = r.id
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener usuarios', error: error.message });
  }
});

// Obtener un usuario por ID
app.get('/api/usuarios/:id', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.usuario, u.nombre_completo AS nombre, r.nombre AS rol, u.rol_id
      FROM usuarios u
      LEFT JOIN roles r ON u.rol_id = r.id
      WHERE u.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener usuario', error: error.message });
  }
});

// Crear usuario
app.post('/api/usuarios', authMiddleware, async (req, res) => {
  try {
    const { usuario, password, nombre, rol_id } = req.body;
    
    // Validar datos requeridos
    if (!usuario || !password || !nombre || !rol_id) {
      return res.status(400).json({ 
        ok: false, 
        message: 'Todos los campos son requeridos: usuario, password, nombre, rol_id' 
      });
    }

    // Verificar si el usuario ya existe
    const [existingUser] = await pool.query(
      'SELECT id FROM usuarios WHERE usuario = ?',
      [usuario]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ 
        ok: false, 
        message: 'El nombre de usuario ya existe' 
      });
    }

    // Insertar nuevo usuario
    const [result] = await pool.query(
      'INSERT INTO usuarios (usuario, password, nombre_completo, rol_id) VALUES (?, ?, ?, ?)',
      [usuario, password, nombre, rol_id]
    );
    
    console.log('Usuario creado con ID:', result.insertId);
    
    res.json({ 
      ok: true, 
      id: result.insertId,
      message: 'Usuario creado exitosamente'
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    
    // Manejar errores específicos de MySQL
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        ok: false, 
        message: 'El nombre de usuario ya existe' 
      });
    }
    
    res.status(500).json({ 
      ok: false, 
      message: 'Error al crear usuario', 
      error: error.message 
    });
  }
});

// Actualizar usuario
app.put('/api/usuarios/:id', authMiddleware, async (req, res) => {
  try {
    const { usuario, password, nombre, rol_id } = req.body;
    await pool.query(
      'UPDATE usuarios SET usuario=?, password=?, nombre_completo=?, rol_id=? WHERE id=?',
      [usuario, password, nombre, rol_id, req.params.id]
    );
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar usuario', error: error.message });
  }
});

// Eliminar usuario
app.delete('/api/usuarios/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM usuarios WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar usuario', error: error.message });
  }
});

app.get('/api/roles', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, nombre FROM roles');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener roles', error: error.message });
  }
});

// Endpoint de autenticación
app.post('/api/auth/login', async (req, res) => {
  try {
    const { usuario, password } = req.body;
    
    // Buscar usuario por usuario y password
    const [rows] = await pool.query(`
      SELECT u.id, u.usuario, u.nombre_completo AS nombre, u.rol_id, r.nombre AS rol
      FROM usuarios u
      LEFT JOIN roles r ON u.rol_id = r.id
      WHERE u.usuario = ? AND u.password = ?
    `, [usuario, password]);

    if (rows.length === 0) {
      return res.status(401).json({ 
        ok: false, 
        message: 'Credenciales incorrectas' 
      });
    }

    const user = rows[0];

    // Verificar que el usuario sea administrador, director o tienda (rol_id = 1, 2, 3)
    if (user.rol_id !== 1 && user.rol_id !== 2 && user.rol_id !== 3) {
      return res.status(403).json({ 
        ok: false, 
        message: 'Acceso denegado. Solo administradores, directores y tiendas pueden acceder al sistema.' 
      });
    }

    // Generar token JWT
    const token = jwt.sign(
      {
        id: user.id,
        usuario: user.usuario,
        nombre: user.nombre,
        rol: user.rol,
        rol_id: user.rol_id
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Login exitoso
    res.json({
      ok: true,
      message: 'Login exitoso',
      token,
      user: {
        id: user.id,
        usuario: user.usuario,
        nombre: user.nombre,
        rol: user.rol
      }
    });

  } catch (error) {
    res.status(500).json({ 
      ok: false, 
      message: 'Error en la autenticación', 
      error: error.message 
    });
  }
});

// Endpoint para verificar token
app.get('/api/auth/verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        message: 'Token de acceso requerido'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);
    
    res.json({
      ok: true,
      user: {
        id: decoded.id,
        usuario: decoded.usuario,
        nombre: decoded.nombre,
        rol: decoded.rol
      }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        ok: false,
        message: 'Token expirado'
      });
    }
    
    return res.status(401).json({
      ok: false,
      message: 'Token inválido'
    });
  }
});

// Endpoints para Formularios de Inscripción

// Endpoints para Estudiantes e Inscripciones (reemplazando formularios_inscripcion)

// --- CRUD para Becas ---
// Obtener todas las becas
app.get('/api/becas', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM becas');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener becas', error: error.message });
  }
});

// Crear una beca
app.post('/api/becas', authMiddleware, async (req, res) => {
  try {
    const { descripcion, descuento } = req.body;
    const [result] = await pool.query('INSERT INTO becas (descripcion, descuento) VALUES (?, ?)', [descripcion, descuento]);
    res.json({ ok: true, id: result.insertId });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear beca', error: error.message });
  }
});

// Actualizar una beca
app.put('/api/becas/:id', async (req, res) => {
  try {
    const { descripcion, descuento } = req.body;
    await pool.query('UPDATE becas SET descripcion=?, descuento=? WHERE id=?', [descripcion, descuento, req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar beca', error: error.message });
  }
});

// Eliminar una beca
app.delete('/api/becas/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM becas WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar beca', error: error.message });
  }
});

// --- CRUD para Niveles ---
app.get('/api/niveles', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM nivel');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener niveles', error: error.message });
  }
});

app.post('/api/niveles', authMiddleware, async (req, res) => {
  try {
    const { nombre, precio } = req.body;
    const [result] = await pool.query('INSERT INTO nivel (nombre, precio) VALUES (?, ?)', [nombre, precio]);
    res.json({ ok: true, id: result.insertId, nombre, precio });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear nivel', error: error.message });
  }
});

app.put('/api/niveles/:id', async (req, res) => {
  try {
    const { nombre, precio } = req.body;
    await pool.query('UPDATE nivel SET nombre=?, precio=? WHERE id=?', [nombre, precio, req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar nivel', error: error.message });
  }
});

app.delete('/api/niveles/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM nivel WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar nivel', error: error.message });
  }
});

// --- Estados de Estudiante ---
app.get('/api/estados-estudiante', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM estados_estudiante');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener estados de estudiante', error: error.message });
  }
});

// --- CRUD para Cursos ---
app.get('/api/cursos', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM curso');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cursos', error: error.message });
  }
});

app.post('/api/cursos', async (req, res) => {
  try {
    const { nivel_id, nombre } = req.body;
    const [result] = await pool.query('INSERT INTO curso (nivel_id, nombre) VALUES (?, ?)', [nivel_id, nombre]);
    res.json({ ok: true, id: result.insertId, nivel_id, nombre });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear curso', error: error.message });
  }
});

app.put('/api/cursos/:id', async (req, res) => {
  try {
    const { nivel_id, nombre } = req.body;
    await pool.query('UPDATE curso SET nivel_id=?, nombre=? WHERE id=?', [nivel_id, nombre, req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar curso', error: error.message });
  }
});

app.delete('/api/cursos/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM curso WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar curso', error: error.message });
  }
});

// --- CRUD para Bloques ---
app.get('/api/bloques', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bloque');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener bloques', error: error.message });
  }
});

app.post('/api/bloques', async (req, res) => {
  try {
    const { descripcion } = req.body;
    
    // Validar campos obligatorios
    if (!descripcion) {
      return res.status(400).json({ 
        ok: false, 
        message: 'El campo descripcion es obligatorio' 
      });
    }

    const [result] = await pool.query('INSERT INTO bloque (descripcion) VALUES (?)', [descripcion]);
    res.json({ ok: true, id: result.insertId, descripcion });
  } catch (error) {
    console.error('Error al crear bloque:', error);
    res.status(500).json({ ok: false, message: 'Error al crear bloque', error: error.message });
  }
});

app.put('/api/bloques/:id', async (req, res) => {
  try {
    const { descripcion } = req.body;
    
    // Validar campos obligatorios
    if (!descripcion) {
      return res.status(400).json({ 
        ok: false, 
        message: 'El campo descripcion es obligatorio' 
      });
    }

    await pool.query('UPDATE bloque SET descripcion=? WHERE id=?', [descripcion, req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    console.error('Error al actualizar bloque:', error);
    res.status(500).json({ ok: false, message: 'Error al actualizar bloque', error: error.message });
  }
});

app.delete('/api/bloques/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM bloque WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar bloque', error: error.message });
  }
});

// --- CRUD para Bloques Generales ---
app.get('/api/bloques-generales', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bloque');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener bloques', error: error.message });
  }
});

app.post('/api/bloques-generales', async (req, res) => {
  try {
    const { descripcion } = req.body;
    const [result] = await pool.query('INSERT INTO bloque (descripcion) VALUES (?)', [descripcion]);
    res.json({ ok: true, id: result.insertId, descripcion });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear bloque', error: error.message });
  }
});

app.put('/api/bloques-generales/:id', async (req, res) => {
  try {
    const { descripcion } = req.body;
    await pool.query('UPDATE bloque SET descripcion=? WHERE id=?', [descripcion, req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar bloque', error: error.message });
  }
});

app.delete('/api/bloques-generales/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM bloque WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar bloque', error: error.message });
  }
});

// --- CRUD para bloque_curso (asignación de bloques a cursos) ---
app.get('/api/bloque_curso', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bloque_curso');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener asignaciones', error: error.message });
  }
});

app.post('/api/bloque_curso', async (req, res) => {
  try {
    const { bloque_id, curso_id } = req.body;
    const [result] = await pool.query('INSERT INTO bloque_curso (bloque_id, curso_id) VALUES (?, ?)', [bloque_id, curso_id]);
    res.json({ ok: true, id: result.insertId, bloque_id, curso_id });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al asignar bloque a curso', error: error.message });
  }
});

app.delete('/api/bloque_curso/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM bloque_curso WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar asignación', error: error.message });
  }
});

// Implementar endpoints para compromiso_economico y pagos_realizados

// Crear un compromiso económico
app.post('/api/compromiso-economico', authMiddleware, async (req, res) => {
  try {
    const { id_estudiante, inscripcion_id, total_cuotas, total_material, total_general, cuotas, descuento_aplicado, observacion } = req.body;
    
    // Validaciones básicas
    if (!id_estudiante || !inscripcion_id) {
      return res.status(400).json({ ok: false, message: 'El ID del estudiante y la inscripción son obligatorios' });
    }
    
    if (!total_cuotas || !total_material || !total_general) {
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

    // Obtener los datos de la inscripción (incluyendo id_beca, meses_beca y costo_mensual desde nivel)
    const [inscripcion] = await pool.query(
      `SELECT i.id_beca, i.meses_beca, n.precio as costo_mensual 
       FROM inscripciones i 
       LEFT JOIN nivel n ON i.nivel_id = n.id 
       WHERE i.id = ?`,
      [inscripcion_id]
    );

    if (inscripcion.length === 0) {
      return res.status(404).json({ ok: false, message: 'Inscripción no encontrada' });
    }

    const [result] = await pool.query(
      `INSERT INTO compromiso_economico (id_estudiante, inscripcion_id, id_beca, meses_beca, total_cuotas, total_material, total_general, cuotas, descuento_aplicado, observacion, estado_compromiso, fecha_cambio_estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo', CURDATE())`,
      [id_estudiante, inscripcion_id, inscripcion[0].id_beca, inscripcion[0].meses_beca, total_cuotas, total_material, total_general, cuotas || 10, descuento_aplicado || 0, observacion || null]
    );
    
    const compromisoId = result.insertId;
    
    // --- GENERAR PAGOS MENSUALES AUTOMÁTICAMENTE ---
    try {
      const numeroCuotas = cuotas || 10;
      // CORRECCIÓN: Dividir el precio del nivel entre el número de cuotas para obtener el costo mensual
      const costoMensualOriginal = parseFloat(inscripcion[0].costo_mensual) / (cuotas || 10);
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
      
      // Meses del año escolar (febrero a noviembre)
      const mesesEscolares = [
        { nombre: 'febrero', numero: 2 },
        { nombre: 'marzo', numero: 3 },
        { nombre: 'abril', numero: 4 },
        { nombre: 'mayo', numero: 5 },
        { nombre: 'junio', numero: 6 },
        { nombre: 'julio', numero: 7 },
        { nombre: 'agosto', numero: 8 },
        { nombre: 'septiembre', numero: 9 },
        { nombre: 'octubre', numero: 10 },
        { nombre: 'noviembre', numero: 11 }
      ];
      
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
          fechaVencimientoStr,
          'pendiente'
        ]);
        
        console.log(`📅 ${nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} ${anioActual}: Mes=${numeroMes}, Base=${montoBase.toFixed(2)}, Beca=${tieneBeca ? 'Sí' : 'No'}, Descuento=${montoDescuento.toFixed(2)}, Esperado=${montoEsperado.toFixed(2)}`);
      }
      
      // Material didáctico se maneja por separado en la tabla material_didactico
      if (total_material && parseFloat(total_material) > 0) {
        const montoMaterial = parseFloat(total_material);
        await pool.query(
          `INSERT INTO material_didactico (id_compromiso, descripcion, monto, estado)
           VALUES (?, ?, ?, ?)`,
          [parseInt(compromisoId), 'Material didáctico del curso', montoMaterial, 'pendiente']
        );
        console.log(`📚 Material didáctico creado en tabla material_didactico: Bs ${montoMaterial.toFixed(2)}`);
      }
      
      // Insertar todos los pagos mensuales
      if (pagosMensuales.length > 0) {
        console.log('🔍 Datos a insertar en pagos_mensuales:', JSON.stringify(pagosMensuales, null, 2));
        
        await pool.query(
          `INSERT INTO pagos_mensuales (
            id_compromiso, mes, anio, nombre_mes, tiene_beca, porcentaje_beca, 
            monto_base, monto_descuento, monto_esperado, monto_pagado, 
            fecha_vencimiento, estado
          ) VALUES ?`,
          [pagosMensuales]
        );
        
        console.log(`✅ Se generaron ${pagosMensuales.length} pagos mensuales para el compromiso ${compromisoId}`);
        console.log(`📊 Desglose: ${pagosMensuales.length} cuotas mensuales (material didáctico en tabla separada)`);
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
             n.nombre as nivel_nombre, c.nombre as curso_nombre,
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
        `INSERT INTO ingresos (monto, fecha, rubro, detalle, estudiante_id, forma_pago, usuario_registro, observaciones)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [monto, fecha_pago, rubro, detalle, estudiante_id, forma_pago, null, null]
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

    // --- Actualizar estado de material didáctico si es pago de material ---
    if (tipo_pago === 'material' || tipo_pago === 'ambos') {
      try {
        // Buscar el material didáctico correspondiente
        const [materialDidactico] = await pool.query(`
          SELECT id, monto, monto_pagado, estado FROM material_didactico 
          WHERE id_compromiso = ? AND estado IN ('pendiente', 'parcial')
          LIMIT 1
        `, [id_compromiso]);
        
        if (materialDidactico.length > 0) {
          const materialData = materialDidactico[0];
          const montoEsperado = parseFloat(materialData.monto);
          const montoPagadoAnterior = parseFloat(materialData.monto_pagado || 0);
          const montoPagadoNuevo = parseFloat(monto);
          const montoTotalPagado = montoPagadoAnterior + montoPagadoNuevo;
          
          let nuevoEstado = 'pendiente';
          if (montoTotalPagado >= montoEsperado) {
            nuevoEstado = 'pagado';
          } else if (montoTotalPagado > 0) {
            nuevoEstado = 'parcial';
          }
          
          // Actualizar el material didáctico
           await pool.query(`
             UPDATE material_didactico 
             SET monto_pagado = ?, estado = ?
             WHERE id = ?
           `, [montoTotalPagado, nuevoEstado, materialData.id]);
          
          console.log(`✅ Material didáctico ${materialData.id} actualizado: ${nuevoEstado} (${montoTotalPagado}/${montoEsperado})`);
        } else {
          // Si no existe registro de material didáctico, crearlo
          const [compromisoMaterial] = await pool.query(`
            SELECT total_material FROM compromiso_economico WHERE id = ?
          `, [id_compromiso]);
          
          if (compromisoMaterial.length > 0 && compromisoMaterial[0].total_material > 0) {
            const montoEsperado = parseFloat(compromisoMaterial[0].total_material);
            const montoPagado = parseFloat(monto);
            
            let estado = 'pendiente';
            if (montoPagado >= montoEsperado) {
              estado = 'pagado';
            } else if (montoPagado > 0) {
              estado = 'parcial';
            }
            
            await pool.query(`
               INSERT INTO material_didactico (id_compromiso, descripcion, monto, monto_pagado, estado)
               VALUES (?, ?, ?, ?, ?)
             `, [id_compromiso, 'Material didáctico', montoEsperado, montoPagado, estado]);
            
            console.log(`✅ Material didáctico creado y actualizado para compromiso ${id_compromiso}: ${estado} (${montoPagado}/${montoEsperado})`);
          }
        }
      } catch (materialError) {
        console.error('Error al actualizar estado de material didáctico:', materialError);
        // No fallar el registro del pago por este error
      }
    }
    // --- Fin actualización material didáctico ---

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
      { nombre: 'febrero', numero: 2 },
      { nombre: 'marzo', numero: 3 },
      { nombre: 'abril', numero: 4 },
      { nombre: 'mayo', numero: 5 },
      { nombre: 'junio', numero: 6 },
      { nombre: 'julio', numero: 7 },
      { nombre: 'agosto', numero: 8 },
      { nombre: 'septiembre', numero: 9 },
      { nombre: 'octubre', numero: 10 },
      { nombre: 'noviembre', numero: 11 }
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
    
    // Material didáctico se maneja por separado en la tabla material_didactico
    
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

    // Manejar material didáctico en su tabla correspondiente
    if (compromisoData.total_material && parseFloat(compromisoData.total_material) > 0) {
      // Primero eliminar material didáctico existente para este compromiso
      await pool.query('DELETE FROM material_didactico WHERE id_compromiso = ?', [id_compromiso]);

      // Crear nuevo registro de material didáctico
      const montoMaterial = parseFloat(compromisoData.total_material);
      await pool.query(
        `INSERT INTO material_didactico (id_compromiso, descripcion, monto, estado) 
         VALUES (?, ?, ?, ?)`,
        [id_compromiso, 'Material didáctico', montoMaterial, 'pendiente']
      );
      
      console.log(`✅ Se regeneró material didáctico para el compromiso ${id_compromiso}: Bs ${montoMaterial}`);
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
      LEFT JOIN bloque b ON i.bloque_id = b.id
      LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
      WHERE ce.id_estudiante = ?
    `;
    
    const params = [id];
    
    if (gestion) {
      query += ` AND i.gestion_academica = ?`;
      params.push(gestion);
    }
    
    query += ` GROUP BY ce.id ORDER BY i.gestion_academica DESC, ce.fecha_creacion DESC`;
    
    const [rows] = await pool.query(query, params);
    
    res.json({ ok: true, compromisos: rows });
    
  } catch (error) {
    console.error('Error al obtener historial de compromisos:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener historial', error: error.message });
  }
});

// Obtener gestiones académicas disponibles
app.get('/api/gestiones-academicas', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT i.gestion_academica as anio,
             CONCAT('Gestión Académica ', i.gestion_academica) as nombre,
             COUNT(DISTINCT ce.id) as total_compromisos,
             COUNT(DISTINCT CASE WHEN ce.estado_compromiso = 'activo' THEN ce.id END) as compromisos_activos,
             COUNT(DISTINCT CASE WHEN ce.estado_compromiso = 'concluido' THEN ce.id END) as compromisos_concluidos
      FROM inscripciones i
      LEFT JOIN compromiso_economico ce ON i.id = ce.inscripcion_id
      GROUP BY i.gestion_academica
      ORDER BY i.gestion_academica DESC
    `);
    
    res.json({ ok: true, gestiones: rows });
    
  } catch (error) {
    console.error('Error al obtener gestiones académicas:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener gestiones', error: error.message });
  }
});

// Verificar automáticamente compromisos que pueden ser concluidos
app.post('/api/compromisos/verificar-conclusion', authMiddleware, async (req, res) => {
  try {
    // Buscar compromisos activos que estén completamente pagados
    const [compromisos] = await pool.query(`
      SELECT ce.id, ce.id_estudiante, ce.total_general,
             COALESCE(SUM(pr.monto), 0) as total_pagado,
             (ce.total_general - COALESCE(SUM(pr.monto), 0)) as saldo_pendiente,
             e.nombre, e.apellido_paterno, e.apellido_materno
      FROM compromiso_economico ce
      INNER JOIN estudiantes e ON ce.id_estudiante = e.id
      LEFT JOIN pagos_realizados pr ON ce.id = pr.id_compromiso
      WHERE ce.estado_compromiso = 'activo'
      GROUP BY ce.id
      HAVING saldo_pendiente <= 0.01
    `);
    
    let concluidos = 0;
    const resultados = [];
    
    for (const comp of compromisos) {
      try {
        await pool.query(`
          UPDATE compromiso_economico 
          SET estado_compromiso = 'concluido',
              fecha_conclusion = CURDATE(),
              observacion_conclusion = 'Concluido automáticamente - pagos completos'
          WHERE id = ?
        `, [comp.id]);
        
        concluidos++;
        resultados.push({
          id: comp.id,
          estudiante: `${comp.nombre} ${comp.apellido_paterno} ${comp.apellido_materno}`,
          total_pagado: comp.total_pagado
        });
      } catch (error) {
        console.error(`Error al concluir compromiso ${comp.id}:`, error);
      }
    }
    
    res.json({ 
      ok: true, 
      message: `Se concluyeron ${concluidos} compromisos automáticamente`,
      compromisos_concluidos: resultados
    });
    
  } catch (error) {
    console.error('Error al verificar conclusión de compromisos:', error);
    res.status(500).json({ ok: false, message: 'Error al verificar compromisos', error: error.message });
  }
});

// Modificar la ruta existente para incluir filtro por gestión académica
app.get('/api/compromiso-economico/:id_estudiante', async (req, res) => {
  try {
    const { id_estudiante } = req.params;
    const { gestion } = req.query;
    
    let query = `
      SELECT ce.*, i.costo_mensual as costo_mensual_original, i.gestion_academica,
             n.nombre as nivel_nombre, c.nombre as curso_nombre
      FROM compromiso_economico ce
      LEFT JOIN inscripciones i ON ce.inscripcion_id = i.id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      WHERE ce.id_estudiante = ?
    `;
    
    const params = [id_estudiante];
    
    if (gestion) {
      query += ` AND i.gestion_academica = ?`;
      params.push(gestion);
    }
    
    query += ` ORDER BY ce.fecha_creacion DESC LIMIT 1`;
    
    const [rows] = await pool.query(query, params);
    
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Compromiso no encontrado' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener compromiso', error: error.message });
  }
});

// Endpoint para cantidad de estudiantes inscritos
app.get('/api/dashboard/estudiantes-count', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM estudiantes WHERE estado_id = 1");
    res.json({ count: rows[0].count });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cantidad de estudiantes', error: error.message });
  }
});
// Endpoint para cantidad de compromisos registrados
app.get('/api/dashboard/compromisos-count', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM compromiso_economico");
    res.json({ count: rows[0].count });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cantidad de compromisos', error: error.message });
  }
});
// Endpoint para cantidad de usuarios
app.get('/api/dashboard/usuarios-count', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM usuarios");
    res.json({ count: rows[0].count });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cantidad de usuarios', error: error.message });
  }
});

// Endpoint para obtener ingresos académicos (pagos realizados de compromisos económicos)
app.get('/api/ingresos-academicos', async (req, res) => {
  try {
    const { fechaInicio, fechaFin } = req.query;
    let query = `
      SELECT 
        pr.*,
        e.nombre as estudiante_nombre, 
        e.apellido_paterno, 
        e.apellido_materno,
        e.ci_estudiante,
        ce.total_cuotas,
        ce.total_material,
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
    let params = [];
    if (fechaInicio && fechaFin) {
      query += ' AND pr.fecha_pago BETWEEN ? AND ?';
      params.push(fechaInicio, fechaFin);
    }
    query += ' ORDER BY pr.fecha_pago DESC';
    
    const [rows] = await pool.query(query, params);
    
    // Sumar el total general
    const total = rows.reduce((acc, curr) => acc + Number(curr.monto), 0);
    
    // Sumar por forma de pago
    const totalesPorForma = {};
    rows.forEach(r => {
      const forma = (r.forma_pago || 'otro').toLowerCase();
      if (!totalesPorForma[forma]) totalesPorForma[forma] = 0;
      totalesPorForma[forma] += Number(r.monto);
    });
    
    // Unir nombre completo y formatear datos
    const ingresos = rows.map(r => ({
      id: r.id,
      fecha: r.fecha_pago,
      monto: r.monto,
      forma_pago: r.forma_pago,
      detalle: r.detalle,
      tipo_pago: r.tipo_pago,
      mes: r.mes,
      anio: r.anio,
      numero_comprobante: r.numero_comprobante,
      nit_ci: r.nit_ci,
      estudiante_nombre: r.estudiante_nombre ? `${r.estudiante_nombre} ${r.apellido_paterno || ''} ${r.apellido_materno || ''}`.trim() : 'Sin asignar',
      ci_estudiante: r.ci_estudiante,
      beca_descripcion: r.beca_descripcion,
      beca_descuento: r.beca_descuento,
      total_compromiso: r.total_general,
      observacion: r.observacion
    }));
    
    res.json({ ingresos, total, totalesPorForma });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener ingresos académicos', error: error.message });
  }
});

// Endpoint para obtener ingresos por ventas de productos (usando tabla ventas)
app.get('/api/ingresos-ventas', async (req, res) => {
  try {
    const { fechaInicio, fechaFin, almacen_id } = req.query;
    let query = `SELECT v.*, 
                 p.nombre as producto_nombre,
                 a.nombre as almacen_nombre,
                 e.nombre as estudiante_nombre, e.apellido_paterno, e.apellido_materno,
                 u.nombre_completo as usuario_nombre,
                 (v.cantidad * v.precio_venta) as monto_total
                 FROM ventas v
                 LEFT JOIN productos p ON v.producto_id = p.id
                 LEFT JOIN almacenes a ON v.almacen_id = a.id
                 LEFT JOIN estudiantes e ON v.estudiante_id = e.id
                 LEFT JOIN usuarios u ON v.usuario_id = u.id
                 WHERE 1=1`;
    let params = [];
    
    if (fechaInicio && fechaFin) {
      query += ' AND DATE(v.fecha) BETWEEN ? AND ?';
      params.push(fechaInicio, fechaFin);
    }
    
    if (almacen_id && almacen_id !== 'todos') {
      query += ' AND v.almacen_id = ?';
      params.push(almacen_id);
    }
    
    query += ' ORDER BY v.fecha DESC';
    const [rows] = await pool.query(query, params);
    
    // Calcular el monto total para cada venta
    const ventasConMonto = rows.map(v => ({
      ...v,
      monto: Number(v.cantidad) * Number(v.precio_venta),
      detalle: `Venta de ${v.cantidad} ${v.producto_nombre} a Bs ${Number(v.precio_venta).toFixed(2)} c/u`
    }));
    
    // Sumar el total general
    const total = ventasConMonto.reduce((acc, curr) => acc + Number(curr.monto), 0);
    
    // Sumar por forma de pago
    const totalesPorForma = {};
    ventasConMonto.forEach(v => {
      const forma = (v.forma_pago || 'otro').toLowerCase();
      if (!totalesPorForma[forma]) totalesPorForma[forma] = 0;
      totalesPorForma[forma] += Number(v.monto);
    });
    
    // Unir nombre completo del estudiante
    const ingresos = ventasConMonto.map(v => ({
      ...v,
      estudiante_nombre: v.estudiante_nombre ? `${v.estudiante_nombre} ${v.apellido_paterno || ''} ${v.apellido_materno || ''}`.trim() : 'Sin asignar',
      fecha: v.fecha // Mantener la fecha original
    }));
    
    res.json({ ingresos, total, totalesPorForma });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener ingresos por ventas', error: error.message });
  }
});

// Endpoint para obtener todos los ingresos (académicos + ventas)
app.get('/api/ingresos-todos', async (req, res) => {
  try {
    const { fechaInicio, fechaFin, rubro } = req.query;
    let query = `SELECT i.*, e.nombre as estudiante_nombre, e.apellido_paterno, e.apellido_materno,
                 u.nombre_completo as usuario_nombre
                 FROM ingresos i
                 LEFT JOIN estudiantes e ON i.estudiante_id = e.id
                 LEFT JOIN usuarios u ON i.usuario_registro = u.id
                 WHERE 1=1`;
    let params = [];
    
    if (fechaInicio && fechaFin) {
      query += ' AND i.fecha BETWEEN ? AND ?';
      params.push(fechaInicio, fechaFin);
    }
    
    if (rubro && rubro !== 'todos') {
      query += ' AND i.rubro = ?';
      params.push(rubro);
    }
    
    query += ' ORDER BY i.fecha DESC';
    const [rows] = await pool.query(query, params);
    
    // Sumar el total general
    const total = rows.reduce((acc, curr) => acc + Number(curr.monto), 0);
    
    // Sumar por forma de pago
    const totalesPorForma = {};
    rows.forEach(r => {
      const forma = (r.forma_pago || 'otro').toLowerCase();
      if (!totalesPorForma[forma]) totalesPorForma[forma] = 0;
      totalesPorForma[forma] += Number(r.monto);
    });
    
    // Sumar por rubro
    const totalesPorRubro = {};
    rows.forEach(r => {
      const rubroKey = r.rubro || 'sin_rubro';
      if (!totalesPorRubro[rubroKey]) totalesPorRubro[rubroKey] = 0;
      totalesPorRubro[rubroKey] += Number(r.monto);
    });
    
    // Unir nombre completo del estudiante
    const ingresos = rows.map(r => ({
      ...r,
      estudiante_nombre: r.estudiante_nombre ? `${r.estudiante_nombre} ${r.apellido_paterno || ''} ${r.apellido_materno || ''}`.trim() : 'Sin asignar'
    }));
    
    res.json({ ingresos, total, totalesPorForma, totalesPorRubro });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener todos los ingresos', error: error.message });
  }
});

// Endpoints CRUD para almacenes
app.get('/api/almacenes', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM almacenes ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener almacenes', error: error.message });
  }
});

app.post('/api/almacenes', async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const [result] = await pool.query('INSERT INTO almacenes (nombre, descripcion) VALUES (?, ?)', [nombre, descripcion]);
    res.json({ ok: true, id: result.insertId });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear almacén', error: error.message });
  }
});

app.put('/api/almacenes/:id', async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const { id } = req.params;
    await pool.query('UPDATE almacenes SET nombre=?, descripcion=? WHERE id=?', [nombre, descripcion, id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar almacén', error: error.message });
  }
});

app.delete('/api/almacenes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM almacenes WHERE id=?', [id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar almacén', error: error.message });
  }
});

// Listar productos con información de lotes
app.get('/api/productos', authMiddleware, async (req, res) => {
  try {
    console.log('Iniciando consulta de productos...');
    
    // Consulta simplificada sin lotes
    const [rows] = await pool.query(`
      SELECT 
        p.*,
        a.nombre AS almacen_nombre
      FROM productos p
      LEFT JOIN almacenes a ON p.almacen_id = a.id
      ORDER BY p.id DESC
    `);
    
    console.log('Productos encontrados:', rows.length);
    res.json(rows);
    
  } catch (error) {
    console.error('Error en consulta de productos:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener productos', error: error.message });
  }
});

// Obtener un producto
app.get('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM productos WHERE id=?', [id]);
    if (rows.length === 0) return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener producto', error: error.message });
  }
});

// Crear producto con sistema de lotes
app.post('/api/productos', authMiddleware, upload.single('imagen'), async (req, res) => {
  try {
    const { almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, stock_inicial, unidad, categoria, fecha_vencimiento, codigo, proveedor, imagen_original } = req.body;
    let imagen = req.file ? req.file.filename : null;
    
    // Si se especifica imagen_original y no se subió una nueva imagen, usar la original
    if (!imagen && imagen_original) {
      imagen = imagen_original;
    }
    
    // Si se proporciona stock_inicial, usarlo; si no, usar el valor de stock
    const stockInicialFinal = stock_inicial || stock;
    
    // Clasificar automáticamente el tipo de producto basado en la categoría
    let tipo_producto = 'no_perecedero'; // Por defecto
    const categorias_perecederas = ['alimentos', 'bebidas', 'farmacia'];
    if (categorias_perecederas.includes(categoria.toLowerCase())) {
      tipo_producto = 'perecedero';
    }
    
    // Configurar días de alerta según la categoría
    let dias_alerta_vencimiento = 10; // Por defecto
    const alertas_por_categoria = {
      'alimentos': 7,
      'bebidas': 15,
      'farmacia': 30
    };
    if (alertas_por_categoria[categoria.toLowerCase()]) {
      dias_alerta_vencimiento = alertas_por_categoria[categoria.toLowerCase()];
    }
    
    // SISTEMA SIMPLIFICADO: Solo insertar el producto, sin lotes ni movimientos complejos
    const [result] = await pool.query(
      'INSERT INTO productos (almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, stock_inicial, unidad, categoria, imagen, fecha_vencimiento, codigo, proveedor, tipo_producto, dias_alerta_vencimiento) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, stockInicialFinal, unidad, categoria, imagen, fecha_vencimiento || null, codigo || null, proveedor || null, tipo_producto, dias_alerta_vencimiento]
    );
    
    res.json({ 
      ok: true, 
      id: result.insertId, 
      message: 'Producto registrado exitosamente. Puedes registrar el mismo producto con diferentes fechas de vencimiento.',
      tipo_producto, 
      dias_alerta_vencimiento 
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear producto', error: error.message });
  }
});

// Editar producto (sin vendible)
app.put('/api/productos/:id', upload.single('imagen'), async (req, res) => {
  try {
    const { id } = req.params;
    const { almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, unidad, categoria, fecha_vencimiento, codigo, proveedor } = req.body;
    let imagen = null;
    if (req.file) {
      imagen = req.file.filename;
      // Eliminar imagen anterior si existe
      const [rows] = await pool.query('SELECT imagen FROM productos WHERE id=?', [id]);
      if (rows[0] && rows[0].imagen) {
        const oldPath = path.join(__dirname, 'uploads', rows[0].imagen);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }
    
    // IMPORTANTE: NO modificamos stock_inicial en las actualizaciones
    // Solo se modifica cuando se crea el producto por primera vez
    const fields = [almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, unidad, categoria, fecha_vencimiento || null, codigo || null, proveedor || null];
    let query = 'UPDATE productos SET almacen_id=?, nombre=?, descripcion=?, precio_unitario=?, precio_salida=?, stock=?, unidad=?, categoria=?, fecha_vencimiento=?, codigo=?, proveedor=?';
    if (imagen) {
      query += ', imagen=?';
      fields.push(imagen);
    }
    query += ' WHERE id=?';
    fields.push(id);
    await pool.query(query, fields);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar producto', error: error.message });
  }
});

// Eliminar toda la lógica de compras_productos

// Servir imágenes de productos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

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
        n.nombre AS nivel_nombre,
        ce.id AS compromiso_id,
        ce.total_cuotas,
        ce.total_material,
        ce.total_general,
        ce.estado_compromiso
      FROM
        estudiantes e
      INNER JOIN
        compromiso_economico ce ON e.id = ce.id_estudiante
      INNER JOIN
        inscripciones i ON ce.inscripcion_id = i.id
      LEFT JOIN
        nivel n ON i.nivel_id = n.id
      WHERE
        ${estadoFilter === 'todos' ? 
          "ce.estado_compromiso IN ('activo', 'concluido', 'cancelado', 'retirado')" : 
          "ce.estado_compromiso = ?"
        }
        AND YEAR(i.fecha_inscripcion) = ?
      ORDER BY
        e.nombre, e.apellido_paterno
    `;
    
    const queryParams = estadoFilter === 'todos' ? 
      [yearFilter] : 
      [estadoFilter, yearFilter];
    
    const [estudiantes] = await pool.query(estudiantesQuery, queryParams);
    
    console.log('Estudiantes encontrados:', estudiantes.length);
    
    // Para cada estudiante, obtener el detalle mensual
    const estudiantesConPagos = await Promise.all(estudiantes.map(async (estudiante) => {
      // Obtener pagos mensuales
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
      
      // Crear objeto de pagos por mes para compatibilidad con frontend
      const pagosPorMes = {};
      pagosDetalle.forEach(pago => {
        const mesCapitalizado = pago.nombre_mes.charAt(0).toUpperCase() + pago.nombre_mes.slice(1);
        pagosPorMes[mesCapitalizado] = {
          cuota: parseFloat(pago.monto_pagado) || 0,
          material: 0, // El material se maneja por separado
          total: parseFloat(pago.monto_pagado) || 0,
          estado: pago.estado,
          tiene_beca: pago.tiene_beca,
          descuento_beca: pago.porcentaje_beca,
          monto_esperado: parseFloat(pago.monto_base) || 0,
          monto_con_descuento: parseFloat(pago.monto_esperado) || 0,
          fecha_vencimiento: pago.fecha_vencimiento,
          observaciones: pago.observaciones
        };
      });
      
      // Calcular totales de cuotas
      const totalPagadoCuotas = pagosDetalle.reduce((sum, pago) => sum + (parseFloat(pago.monto_pagado) || 0), 0);
      const totalEsperadoCuotas = pagosDetalle.reduce((sum, pago) => sum + (parseFloat(pago.monto_esperado) || 0), 0);
      
      // Obtener información del material didáctico desde la tabla material_didactico
        const [materialInfo] = await pool.query(`
          SELECT 
            monto,
            estado,
            COALESCE(
              (SELECT SUM(monto) 
               FROM pagos_realizados 
               WHERE id_compromiso = ? AND tipo_pago IN ('material', 'ambos')), 
              0
            ) as monto_pagado
          FROM material_didactico 
          WHERE id_compromiso = ?
        `, [estudiante.compromiso_id, estudiante.compromiso_id]);
        
        const totalEsperadoMaterial = parseFloat(materialInfo[0]?.monto) || 0;
        const totalPagadoMaterial = parseFloat(materialInfo[0]?.monto_pagado) || 0;
        const estadoMaterialDB = materialInfo[0]?.estado || 'pendiente';
      
      // Totales generales
      const totalPagado = totalPagadoCuotas + totalPagadoMaterial;
      const totalEsperado = totalEsperadoCuotas + totalEsperadoMaterial;
      const saldoPendiente = Math.max(0, totalEsperado - totalPagado);
      
      // Determinar estado del material didáctico basado en pagos realizados
       let estadoMaterial = 'pendiente';
       if (totalEsperadoMaterial === 0) {
         estadoMaterial = 'no_aplica';
       } else if (totalPagadoMaterial >= totalEsperadoMaterial) {
         estadoMaterial = 'pagado';
       } else if (totalPagadoMaterial > 0) {
         estadoMaterial = 'parcial';
       } else {
         estadoMaterial = 'pendiente';
       }
      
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
        total_material: totalEsperadoMaterial,
        total_general: estudiante.total_general,
        saldo_pendiente: saldoPendiente,
        estado_compromiso: estudiante.estado_compromiso,
        
        material_didactico: {
          monto_total: totalEsperadoMaterial,
          monto_pagado: totalPagadoMaterial,
          estado: estadoMaterial,
          saldo_pendiente: Math.max(0, totalEsperadoMaterial - totalPagadoMaterial)
        }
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

const PORT = process.env.PORT || 3001;

// Solo iniciar el servidor si este archivo se ejecuta directamente
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor backend escuchando en el puerto ${PORT}`);
  });
}

// Exportar la app para uso en otros archivos
module.exports = app; 

// Endpoint para reporte completo de inventario y ventas
// Endpoint mejorado para reporte de inversión, ventas y ganancias reales por producto
app.get('/api/reportes/inversion-ganancia', async (req, res) => {
  try {
    const { tipo } = req.query; // tipo: 'vendibles', 'no_vendibles', 'todos'
    let where = '';
    if (tipo === 'vendibles') {
      where = 'WHERE p.precio_salida > 0';
    } else if (tipo === 'no_vendibles') {
      where = 'WHERE p.precio_salida = 0 OR p.precio_salida IS NULL';
    }
    
    console.log('Ejecutando consulta del reporte financiero con filtro:', tipo);
    
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.nombre,
        p.categoria,
        p.stock_inicial,
        p.stock,
        (p.stock_inicial - p.stock) AS vendidos,
        p.precio_unitario,
        p.precio_salida,
        p.fecha_registro,
        p.imagen,
        
        -- Inversión total (precio_unitario * stock_inicial)
        (p.precio_unitario * COALESCE(p.stock_inicial, 0)) AS inversion_total,
        
        -- Inversión en stock actual (precio_unitario * stock_actual)
        (p.precio_unitario * p.stock) AS inversion_stock_actual,
        
        -- Inversión recuperada por ventas (precio_unitario * vendidos)
        (p.precio_unitario * (COALESCE(p.stock_inicial, 0) - p.stock)) AS inversion_recuperada,
        
        -- Ingresos reales por ventas (suma de ventas reales)
        COALESCE(ventas_reales.ingresos_reales, 0) AS ingresos_reales,
        
        -- Ganancia real = (Stock inicial * Precio venta) - Capital invertido
        ((COALESCE(p.stock_inicial, 0) * COALESCE(p.precio_salida, 0)) - (p.precio_unitario * COALESCE(p.stock_inicial, 0))) AS ganancia_real,
        
        -- Potencial de recuperación del stock restante
        (p.precio_salida * p.stock) AS potencial_stock_restante,
        
        -- Ganancia potencial total si se vende todo el stock restante
        ((p.precio_salida - p.precio_unitario) * p.stock) AS ganancia_potencial_stock_restante,
        
        -- Estado financiero basado en la nueva fórmula de ganancia
        CASE 
          WHEN ((COALESCE(p.stock_inicial, 0) * COALESCE(p.precio_salida, 0)) - (p.precio_unitario * COALESCE(p.stock_inicial, 0))) > 0 THEN 'GANANDO'
          WHEN ((COALESCE(p.stock_inicial, 0) * COALESCE(p.precio_salida, 0)) - (p.precio_unitario * COALESCE(p.stock_inicial, 0))) = 0 THEN 'EN_PUNTO_EQUILIBRIO'
          ELSE 'PERDIENDO'
        END AS estado_financiero
        
      FROM productos p
      LEFT JOIN (
        SELECT 
          producto_id,
          SUM(precio_venta * cantidad) AS ingresos_reales
        FROM ventas 
        GROUP BY producto_id
      ) ventas_reales ON p.id = ventas_reales.producto_id
      ${where}
      ORDER BY ganancia_real DESC, p.nombre
    `);
    
    console.log('Productos encontrados:', rows.length);
    console.log('Primer producto:', rows[0]);
    
    // Calcular totales generales
    const totales = rows.reduce((acc, r) => {
      acc.inversion_total += Number(r.inversion_total) || 0;
      acc.inversion_stock_actual += Number(r.inversion_stock_actual) || 0;
      acc.inversion_recuperada += Number(r.inversion_recuperada) || 0;
      acc.ingresos_reales += Number(r.ingresos_reales) || 0;
      acc.ganancia_real += Number(r.ganancia_real) || 0;
      acc.potencial_stock_restante += Number(r.potencial_stock_restante) || 0;
      acc.ganancia_potencial_stock_restante += Number(r.ganancia_potencial_stock_restante) || 0;
      
      // Contadores por estado
      if (r.estado_financiero === 'GANANDO') acc.productos_ganando++;
      else if (r.estado_financiero === 'PERDIENDO') acc.productos_perdiendo++;
      else acc.productos_equilibrio++;
      
      return acc;
    }, { 
      inversion_total: 0, 
      inversion_stock_actual: 0,
      inversion_recuperada: 0,
      ingresos_reales: 0, 
      ganancia_real: 0,
      potencial_stock_restante: 0,
      ganancia_potencial_stock_restante: 0,
      productos_ganando: 0,
      productos_perdiendo: 0,
      productos_equilibrio: 0
    });
    
    // Calcular porcentaje de recuperación de inversión
    totales.porcentaje_recuperacion = totales.inversion_total > 0 
      ? ((totales.ingresos_reales / totales.inversion_total) * 100).toFixed(2)
      : 0;
    
    console.log('Totales calculados:', totales);
    
    res.json({ success: true, productos: rows, totales });
  } catch (error) {
    console.error('Error en reporte financiero:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener reporte', error: error.message });
  }
}); 

// Registrar una venta
app.post('/api/ventas', authMiddleware, async (req, res) => {
  try {
    const { producto_id, almacen_id, cantidad, precio_venta, forma_pago, estudiante_id, observaciones, transaccion_id } = req.body;
    const usuario_id = req.user.id;
    if (!producto_id || !almacen_id || !cantidad || cantidad <= 0 || !forma_pago) {
      return res.status(400).json({ ok: false, message: 'Datos incompletos o inválidos' });
    }
    // Verificar stock
    const [prodRows] = await pool.query('SELECT stock, precio_salida FROM productos WHERE id = ? AND almacen_id = ?', [producto_id, almacen_id]);
    if (prodRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado en el almacén' });
    }
    const stockActual = prodRows[0].stock;
    const precioVentaFinal = precio_venta || prodRows[0].precio_salida;
    if (cantidad > stockActual) {
      return res.status(400).json({ ok: false, message: 'Stock insuficiente' });
    }
    // Descontar stock
    await pool.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [cantidad, producto_id]);
    // Registrar venta con fecha y hora actual
    const fechaHoraActual = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await pool.query('INSERT INTO ventas (usuario_id, producto_id, almacen_id, cantidad, precio_venta, forma_pago, estudiante_id, observaciones, transaccion_id, fecha) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [usuario_id, producto_id, almacen_id, cantidad, precioVentaFinal, forma_pago, estudiante_id || null, observaciones || null, transaccion_id || null, fechaHoraActual]);
    
    // --- Registro automático en ingresos por venta de productos ---
    const totalVenta = precioVentaFinal * cantidad;
    const [productoInfo] = await pool.query('SELECT nombre FROM productos WHERE id = ?', [producto_id]);
    const nombreProducto = productoInfo[0]?.nombre || 'Producto desconocido';
    
    await pool.query(
      `INSERT INTO ingresos (monto, fecha, rubro, detalle, estudiante_id, forma_pago, usuario_registro, observaciones)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        totalVenta, 
        fechaHoraActual.split(' ')[0], // Solo la fecha sin hora
        'ventas_productos', 
        `Venta de ${cantidad} ${nombreProducto} a Bs ${precioVentaFinal} c/u`, 
        estudiante_id || null, 
        forma_pago, 
        usuario_id, 
        observaciones || null
      ]
    );
    // --- Fin registro automático ---
    
    res.json({ ok: true, message: 'Venta registrada correctamente' });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al registrar venta', error: error.message });
  }
});



// Obtener pagos mensuales y material didáctico de un compromiso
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
    
    // Obtener material didáctico
    const [materialDidactico] = await pool.query(`
      SELECT md.*,
             (md.monto - COALESCE(md.monto_pagado, 0)) as saldo_pendiente
      FROM material_didactico md
      WHERE md.id_compromiso = ?
      ORDER BY md.id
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
      pagosMensuales,
      materialDidactico
    });
    
  } catch (error) {
    console.error('Error al obtener detalle de pagos:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener detalle de pagos', error: error.message });
  }
});



// Obtener reporte de ventas
app.get('/api/ventas', authMiddleware, async (req, res) => {
  try {
    const { usuario_id, almacen_id, producto_id, cliente, fecha_inicio, fecha_fin, forma_pago, estudiante_filtro, estudiante_id, page = 1, limit = 15 } = req.query;
    let query = `SELECT v.*, u.nombre_completo as usuario_nombre, p.nombre as producto_nombre, p.imagen as imagen, a.nombre as almacen_nombre,
                 CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', e.apellido_materno) as estudiante_nombre, e.ci_estudiante, e.codigo_estudiante,
                 (v.precio_venta * v.cantidad) as subtotal
                 FROM ventas v
                 LEFT JOIN usuarios u ON v.usuario_id = u.id
                 LEFT JOIN productos p ON v.producto_id = p.id
                 LEFT JOIN almacenes a ON v.almacen_id = a.id
                 LEFT JOIN estudiantes e ON v.estudiante_id = e.id
                 WHERE 1=1`;
    const params = [];
    
    if (usuario_id) {
      query += ' AND v.usuario_id = ?';
      params.push(usuario_id);
    }
    if (almacen_id) {
      query += ' AND v.almacen_id = ?';
      params.push(almacen_id);
    }
    if (producto_id) {
      query += ' AND v.producto_id = ?';
      params.push(producto_id);
    }
    if (cliente) {
      query += ' AND CONCAT(e.nombre, " ", e.apellido_paterno, " ", e.apellido_materno) LIKE ?';
      params.push(`%${cliente}%`);
    }
    if (fecha_inicio && fecha_fin) {
      // Modificar para que solo considere la fecha sin la hora
      query += ' AND DATE(v.fecha) BETWEEN DATE(?) AND DATE(?)';
      params.push(fecha_inicio, fecha_fin);
    }
    if (forma_pago && forma_pago !== 'todos') {
      query += ' AND v.forma_pago = ?';
      params.push(forma_pago);
    }
    if (estudiante_id) {
      query += ' AND v.estudiante_id = ?';
      params.push(estudiante_id);
    } else if (estudiante_filtro) {
      if (estudiante_filtro === 'sin_asignar') {
        query += ' AND v.estudiante_id IS NULL';
      } else if (estudiante_filtro === 'con_asignacion') {
        query += ' AND v.estudiante_id IS NOT NULL';
      }
    }
    
    // Ordenar por fecha descendente (más recientes primero)
    query += ' ORDER BY v.fecha DESC, v.id DESC';
    
    const [rows] = await pool.query(query, params);
    
    // Agrupar ventas por transacción
    const ventasAgrupadas = [];
    const transacciones = {};
    
    rows.forEach(venta => {
      const transaccionKey = venta.transaccion_id || `single_${venta.id}`;
      
      if (!transacciones[transaccionKey]) {
        transacciones[transaccionKey] = {
          id: venta.transaccion_id || `single_${venta.id}`,
          fecha: venta.fecha,
          usuario_id: venta.usuario_id,
          usuario_nombre: venta.usuario_nombre,
          forma_pago: venta.forma_pago,
          estudiante_id: venta.estudiante_id,
          estudiante_nombre: venta.estudiante_nombre,
          ci_estudiante: venta.ci_estudiante,
          codigo_estudiante: venta.codigo_estudiante,
          observaciones: venta.observaciones,
          productos: [],
          total: 0
        };
        ventasAgrupadas.push(transacciones[transaccionKey]);
      }
      
      transacciones[transaccionKey].productos.push({
        id: venta.id,
        producto_id: venta.producto_id,
        producto_nombre: venta.producto_nombre,
        imagen: venta.imagen,
        almacen_id: venta.almacen_id,
        almacen_nombre: venta.almacen_nombre,
        cantidad: venta.cantidad,
        precio_venta: venta.precio_venta,
        subtotal: venta.subtotal
      });
      
      transacciones[transaccionKey].total += parseFloat(venta.subtotal);
    });
    
    // Ordenar las transacciones agrupadas por fecha descendente
    ventasAgrupadas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    
    // Implementar paginación
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    
    const paginatedVentas = ventasAgrupadas.slice(startIndex, endIndex);
    const totalPages = Math.ceil(ventasAgrupadas.length / limitNum);
    
    res.json({ 
      ok: true, 
      ventas: rows, 
      ventasAgrupadas: paginatedVentas,
      pagination: {
        currentPage: pageNum,
        totalPages: totalPages,
        totalRecords: ventasAgrupadas.length,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener ventas', error: error.message });
  }
});

// Endpoint para reporte completo de stock
app.get('/api/reportes/stock-completo', authMiddleware, async (req, res) => {
  try {
    const { almacen_id } = req.query;
    
    let query = `
      SELECT 
        p.id,
        p.nombre,
        p.descripcion,
        p.categoria,
        p.tipo_producto,
        p.stock,
        p.stock_inicial,
        p.precio_unitario,
        p.precio_salida,
        p.unidad,
        p.fecha_vencimiento,
        p.fecha_registro,
        p.codigo,
        p.proveedor,
        a.nombre as almacen_nombre,
        CASE 
          WHEN p.fecha_vencimiento IS NOT NULL AND p.fecha_vencimiento < CURDATE() THEN 'Vencido'
          WHEN p.fecha_vencimiento IS NOT NULL AND DATEDIFF(p.fecha_vencimiento, CURDATE()) <= 7 THEN 'Por vencer'
          WHEN p.fecha_vencimiento IS NOT NULL THEN 'Vigente'
          ELSE 'No perecedero'
        END as estado_vencimiento,
        CASE 
          WHEN p.fecha_vencimiento IS NOT NULL THEN DATEDIFF(p.fecha_vencimiento, CURDATE())
          ELSE NULL
        END as dias_hasta_vencimiento,
        (p.precio_unitario * p.stock) as valor_stock_actual,
        (p.precio_salida * p.stock) as valor_potencial_venta
      FROM productos p
      LEFT JOIN almacenes a ON p.almacen_id = a.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (almacen_id) {
      query += ' AND p.almacen_id = ?';
      params.push(almacen_id);
    }
    
    query += ' ORDER BY a.nombre, p.categoria, p.nombre';
    
    const [productos] = await pool.query(query, params);
    
    // Calcular totales
    const totales = productos.reduce((acc, producto) => {
      acc.total_productos++;
      acc.stock_total += producto.stock;
      acc.valor_inversion_total += producto.valor_stock_actual;
      acc.valor_potencial_total += producto.valor_potencial_venta;
      
      if (producto.estado_vencimiento === 'Vencido') {
        acc.productos_vencidos++;
        acc.valor_productos_vencidos += producto.valor_stock_actual;
      } else if (producto.estado_vencimiento === 'Por vencer') {
        acc.productos_por_vencer++;
        acc.valor_productos_por_vencer += producto.valor_stock_actual;
      }
      
      if (producto.stock === 0) {
        acc.productos_sin_stock++;
      } else if (producto.stock <= 5) {
        acc.productos_stock_bajo++;
      }
      
      return acc;
    }, {
      total_productos: 0,
      stock_total: 0,
      valor_inversion_total: 0,
      valor_potencial_total: 0,
      productos_vencidos: 0,
      productos_por_vencer: 0,
      productos_sin_stock: 0,
      productos_stock_bajo: 0,
      valor_productos_vencidos: 0,
      valor_productos_por_vencer: 0
    });
    
    // Calcular ganancia potencial
    totales.ganancia_potencial = totales.valor_potencial_total - totales.valor_inversion_total;
    totales.margen_ganancia = totales.valor_inversion_total > 0 
      ? ((totales.ganancia_potencial / totales.valor_inversion_total) * 100).toFixed(2)
      : 0;
    
    res.json({ 
      ok: true, 
      productos,
      totales,
      fecha_reporte: new Date().toISOString().split('T')[0]
    });
  } catch (error) {
    console.error('Error en reporte de stock:', error);
    res.status(500).json({ ok: false, message: 'Error al generar reporte de stock', error: error.message });
  }
});

// Endpoints para Estudiantes e Inscripciones

// Listar todos los estudiantes con sus inscripciones y filtros
app.get('/api/estudiantes', authMiddleware, async (req, res) => {
  try {
    const { filtro } = req.query; // Parámetro de filtro: 'con_nivel', 'sin_nivel', 'con_curso', 'sin_curso', 'con_compromiso', 'sin_compromiso'
    
    let whereCondition = 'e.estado_id = 1';
    
    // Aplicar filtros según el parámetro
    switch(filtro) {
      case 'con_nivel':
        whereCondition += ' AND i.nivel_id IS NOT NULL';
        break;
      case 'sin_nivel':
        whereCondition += ' AND i.nivel_id IS NULL';
        break;
      case 'con_curso':
        whereCondition += ' AND i.curso_id IS NOT NULL';
        break;
      case 'sin_curso':
        whereCondition += ' AND i.curso_id IS NULL';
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
             e.telefono_celular_padre, e.telefono_celular_madre,
             e.fecha_creacion,
             i.id as inscripcion_id, i.codigo_estudiante, i.nivel_id, 
             COALESCE(n.nombre, 'Sin nivel') AS nivel_nombre,
             i.curso_id, COALESCE(c.nombre, 'Sin curso') AS curso_nombre, 
             i.bloque_id, COALESCE(b.descripcion, 'Sin bloque') AS bloque_nombre,
             i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion,
             -- Información de compromiso
             ce.id as compromiso_id,
             ce.estado_compromiso,
             ce.total_general as monto_compromiso,
             ce.fecha_creacion as fecha_compromiso,
             ce.observacion as observacion_compromiso,
             -- Indicadores de estado
             CASE 
               WHEN i.nivel_id IS NOT NULL THEN 'Sí' 
               ELSE 'No' 
             END as tiene_nivel,
             CASE 
               WHEN i.curso_id IS NOT NULL THEN 'Sí' 
               ELSE 'No' 
             END as tiene_curso,
             CASE 
               WHEN ce.id IS NOT NULL THEN 'Sí' 
               ELSE 'No' 
             END as tiene_compromiso
      FROM estudiantes e
      LEFT JOIN inscripciones i ON e.id = i.estudiante_id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      LEFT JOIN compromiso_economico ce ON e.id = ce.id_estudiante
      WHERE ${whereCondition}
      ORDER BY e.fecha_creacion DESC
    `);
    
    console.log('Estudiantes encontrados:', rows.length);
    console.log('Filtro aplicado:', filtro || 'ninguno');
    res.json(rows);
  } catch (error) {
    console.error('Error en /api/estudiantes:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener estudiantes', error: error.message });
  }
});

// Endpoint específico para compromisos concluidos con información detallada
app.get('/api/estudiantes-compromisos-concluidos', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
        e.ci_estudiante, e.fecha_creacion as fecha_creacion_estudiante,
        -- Información de la inscripción relacionada al compromiso
        i.id as inscripcion_id, i.codigo_estudiante, 
        i.nivel_id, n.nombre AS nivel_nombre, 
        i.curso_id, c.nombre AS curso_nombre, 
        i.bloque_id, b.descripcion AS bloque_nombre, 
        i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion,
        -- Información de la beca
          becas.descripcion as nombre_beca, becas.descuento as porcentaje_descuento,
        -- Información del compromiso concluido
        ce.id as compromiso_id, ce.estado_compromiso, 
        ce.fecha_cambio_estado, ce.observacion_estado,
        ce.total_cuotas, ce.fecha_creacion as fecha_creacion_compromiso,
        -- Estadísticas generales del estudiante
        comp_stats.total_compromisos,
        comp_stats.compromisos_concluidos,
        comp_stats.compromisos_activos
      FROM compromiso_economico ce
      INNER JOIN estudiantes e ON ce.id_estudiante = e.id
      INNER JOIN inscripciones i ON ce.inscripcion_id = i.id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      LEFT JOIN becas ON i.id_beca = becas.id
      -- Estadísticas de compromisos por estudiante
      LEFT JOIN (
        SELECT 
          id_estudiante,
          COUNT(*) as total_compromisos,
          SUM(CASE WHEN estado_compromiso = 'concluido' THEN 1 ELSE 0 END) as compromisos_concluidos,
          SUM(CASE WHEN estado_compromiso = 'activo' THEN 1 ELSE 0 END) as compromisos_activos
        FROM compromiso_economico
        GROUP BY id_estudiante
      ) comp_stats ON e.id = comp_stats.id_estudiante
      WHERE ce.estado_compromiso = 'concluido' 
        AND e.estado_id = 1
      ORDER BY e.nombre, e.apellido_paterno, ce.fecha_cambio_estado DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener compromisos concluidos', error: error.message });
  }
});

// Listar estudiantes para la tienda (sin duplicados por inscripciones)
app.get('/api/estudiantes-tienda', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT e.id, e.nombre, e.apellido_paterno, e.apellido_materno, 
             e.ci_estudiante, e.codigo_estudiante, e.estado
      FROM estudiantes e
      WHERE e.estado_id = 1
      ORDER BY e.nombre, e.apellido_paterno
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener estudiantes para tienda', error: error.message });
  }
});


// Obtener un estudiante por ID (con JOIN)
app.get('/api/estudiantes/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT e.*, i.id as inscripcion_id, i.codigo_estudiante, i.nivel_id, n.nombre AS nivel_nombre, 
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
    res.status(500).json({ ok: false, message: 'Error al obtener estudiante', error: error.message });
  }
});

// Buscar estudiante por CI de padre o madre
app.get('/api/estudiantes/buscar-por-ci/:ci', async (req, res) => {
  try {
    const ci = req.params.ci;
    const [rows] = await pool.query(`
      SELECT e.*, i.id as inscripcion_id, i.codigo_estudiante, i.nivel_id, n.nombre AS nivel_nombre, 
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
    res.status(500).json({ ok: false, message: 'Error al buscar estudiante', error: error.message });
  }
});

// Buscar estudiante por nombre y apellidos
app.get('/api/estudiantes/buscar-por-nombre', async (req, res) => {
  try {
    const { nombre, apellido_paterno, apellido_materno } = req.query;
    if (!nombre || !apellido_paterno) {
      return res.status(400).json({ ok: false, message: 'Debe proporcionar nombre y apellido paterno' });
    }
    let query = `
      SELECT e.*, i.id as inscripcion_id, i.codigo_estudiante, i.nivel_id, n.nombre AS nivel_nombre, 
             i.curso_id, c.nombre AS curso_nombre, i.bloque_id, b.descripcion AS bloque_nombre, 
             i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion
      FROM estudiantes e
      LEFT JOIN inscripciones i ON e.id = i.estudiante_id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      WHERE e.nombre LIKE ? AND e.apellido_paterno LIKE ?
    `;
    let params = [`%${nombre}%`, `%${apellido_paterno}%`];
    if (apellido_materno) {
      query += ' AND e.apellido_materno LIKE ?';
      params.push(`%${apellido_materno}%`);
    }
    query += ' AND e.estado_id = 1 LIMIT 1';
    const [rows] = await pool.query(query, params);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al buscar estudiante', error: error.message });
  }
});

// Buscar estudiante por CI del estudiante
app.get('/api/estudiantes/buscar-por-ci-estudiante/:ci', async (req, res) => {
  try {
    const ci = req.params.ci.trim();
    const [rows] = await pool.query(`
      SELECT e.*, i.id as inscripcion_id, i.codigo_estudiante, i.nivel_id, n.nombre AS nivel_nombre, 
             i.curso_id, c.nombre AS curso_nombre, i.bloque_id, b.descripcion AS bloque_nombre, 
             i.turno, i.fecha_inscripcion, i.id_beca, i.estado as estado_inscripcion
      FROM estudiantes e
      LEFT JOIN inscripciones i ON e.id = i.estudiante_id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      WHERE TRIM(LEADING '0' FROM REPLACE(e.ci_estudiante, ' ', '')) = TRIM(LEADING '0' FROM REPLACE(?, ' ', ''))
        AND e.estado_id = 1
      LIMIT 1
    `, [ci]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Estudiante no encontrado' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al buscar estudiante', error: error.message });
  }
});

// Crear nuevo estudiante con inscripción
app.post('/api/estudiantes', authMiddleware, async (req, res) => {
  try {
    console.log('=== DATOS RECIBIDOS DEL FRONTEND ===');
    console.log('Cuerpo completo de la petición:', JSON.stringify(req.body, null, 2));
    console.log('Campos específicos:');
    console.log('- nombre:', req.body.nombre);
    console.log('- ci_estudiante:', req.body.ci_estudiante);
    console.log('- fecha_nacimiento:', req.body.fecha_nacimiento);
    console.log('=====================================');
    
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

    // Validaciones básicas
    if (!nombre || !ci_estudiante || !fecha_nacimiento) {
      return res.status(400).json({ 
        ok: false, 
        message: 'Los campos nombre, CI del estudiante y fecha de nacimiento son obligatorios' 
      });
    }

    // Verificar si ya existe un estudiante con el mismo CI
    const [existingStudent] = await pool.query(
      'SELECT id FROM estudiantes WHERE ci_estudiante = ? AND estado_id = 1',
      [ci_estudiante]
    );

    if (existingStudent.length > 0) {
      return res.status(400).json({ 
        ok: false, 
        message: 'Ya existe un estudiante registrado con este CI' 
      });
    }

    // Iniciar transacción
    await pool.query('START TRANSACTION');

    try {
      // Insertar estudiante
      const [estudianteResult] = await pool.query(
        `INSERT INTO estudiantes (
          nombre, apellido_paterno, apellido_materno, ci_estudiante,
          fecha_nacimiento, lugar_nacimiento, genero, direccion,
          nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
          telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
          nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
          telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
          autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
          evaluacion_psicologica, seguro_medico, alergias, vacunas
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nombre, apellido_paterno, apellido_materno, ci_estudiante,
          fecha_nacimiento, lugar_nacimiento, genero, direccion,
          nombre_padre, apellido_padre, ci_padre, profesion_padre, lugar_trabajo_padre,
          telefono_domicilio_padre, telefono_oficina_padre, telefono_celular_padre,
          nombre_madre, apellido_madre, ci_madre, profesion_madre, lugar_trabajo_madre,
          telefono_domicilio_madre, telefono_oficina_madre, telefono_celular_madre,
          autorizado1_nombre, autorizado1_telefono, autorizado2_nombre, autorizado2_telefono,
          evaluacion_psicologica, seguro_medico, alergias, vacunas
        ]
      );

      const estudianteId = estudianteResult.insertId;

      // Insertar inscripción solo si se proporcionan los datos necesarios
      if (nivel_id && curso_id && bloque_id) {
        const [inscripcionResult] = await pool.query(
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

      await pool.query('COMMIT');

      const message = (nivel_id && curso_id && bloque_id) 
        ? 'Estudiante e inscripción creados exitosamente'
        : 'Estudiante creado exitosamente (sin inscripción)';
      
      res.json({ ok: true, id: estudianteId, message });
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    
    // Manejo específico de errores de MySQL
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        ok: false, 
        message: 'Ya existe un registro con estos datos' 
      });
    }
    
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ 
        ok: false, 
        message: 'Error: Nivel, curso, bloque o beca seleccionado no existe' 
      });
    }
    
    if (error.code === 'ER_BAD_NULL_ERROR') {
      return res.status(400).json({ 
        ok: false, 
        message: 'Faltan campos obligatorios en el formulario' 
      });
    }

    res.status(500).json({ 
      ok: false, 
      message: 'Error interno del servidor al crear estudiante e inscripción', 
      error: error.message 
    });
  }
});

app.put('/api/estudiantes/:id', async (req, res) => {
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

    // Iniciar transacción
    await pool.query('START TRANSACTION');

    try {
      // Actualizar estudiante
      await pool.query(
        `UPDATE estudiantes SET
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
      const [inscripcionExistente] = await pool.query(
        'SELECT id FROM inscripciones WHERE estudiante_id = ?',
        [estudianteId]
      );

      if (inscripcionExistente.length > 0) {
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

      await pool.query('COMMIT');
      res.json({ ok: true, message: 'Estudiante e inscripción actualizados exitosamente' });
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al actualizar estudiante e inscripción', error: error.message });
  }
});

// Eliminar estudiante (cambiar estado a inactivo)
app.delete('/api/estudiantes/:id', async (req, res) => {
  try {
    await pool.query('UPDATE estudiantes SET estado_id = 2 WHERE id = ?', [req.params.id]);
    res.json({ ok: true, message: 'Estudiante eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al eliminar estudiante', error: error.message });
  }
});

// Endpoint para obtener lista de estudiantes activos (para selects)
app.get('/api/estudiantes-lista', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT
        e.id, 
        e.nombre, 
        e.apellido_paterno, 
        e.apellido_materno, 
        e.ci_estudiante,
        i.codigo_estudiante,
        i.nivel_id,
        n.nombre AS nivel_nombre,
        i.curso_id,
        c.nombre AS curso_nombre,
        i.estado as estado_inscripcion
      FROM estudiantes e
      LEFT JOIN inscripciones i ON e.id = i.estudiante_id AND i.estado = 'activo'
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      WHERE e.estado_id = 1
      ORDER BY e.nombre, e.apellido_paterno
    `);
    res.json({ ok: true, estudiantes: rows });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener estudiantes', error: error.message });
  }
});

// Endpoint para cantidad de estudiantes inscritos
app.get('/api/dashboard/estudiantes-count', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM estudiantes WHERE estado_id = 1");
    res.json({ count: rows[0].count });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cantidad de estudiantes', error: error.message });
  }
});

// Endpoint para crear nueva inscripción (preinscripción)
app.post('/api/inscripciones', authMiddleware, async (req, res) => {
  try {
    const {
      estudiante_id,
      nivel_id,
      curso_id,
      bloque_id,
      turno,
      fecha_inscripcion,
      id_beca,
      meses_beca,
      estado = 'activo'
    } = req.body;

    // Validar campos requeridos
    if (!estudiante_id || !nivel_id || !curso_id || !bloque_id) {
      return res.status(400).json({ 
        ok: false, 
        message: 'Faltan campos requeridos: estudiante_id, nivel_id, curso_id, bloque_id' 
      });
    }

    // Verificar que el estudiante existe y está activo
    const [estudiante] = await pool.query(
      'SELECT id, nombre, apellido_paterno, apellido_materno FROM estudiantes WHERE id = ? AND estado_id = 1',
      [estudiante_id]
    );

    if (estudiante.length === 0) {
      return res.status(404).json({ 
        ok: false, 
        message: 'Estudiante no encontrado o inactivo' 
      });
    }

    // Verificar si ya existe una inscripción activa para este estudiante en el mismo curso y nivel
    const [inscripcionExistente] = await pool.query(
      'SELECT id FROM inscripciones WHERE estudiante_id = ? AND nivel_id = ? AND curso_id = ? AND estado = "activo"',
      [estudiante_id, nivel_id, curso_id]
    );

    if (inscripcionExistente.length > 0) {
      return res.status(400).json({ 
        ok: false, 
        message: 'El estudiante ya está inscrito en este curso y nivel' 
      });
    }

    // Generar código de estudiante si no se proporciona
    let codigo_estudiante = null;
    if (!codigo_estudiante) {
      // Obtener el último código para generar uno nuevo
      const [ultimoCodigo] = await pool.query(
        'SELECT codigo_estudiante FROM inscripciones WHERE codigo_estudiante IS NOT NULL ORDER BY id DESC LIMIT 1'
      );
      
      if (ultimoCodigo.length > 0 && ultimoCodigo[0].codigo_estudiante) {
        // Extraer el número del último código (formato: C2023-XXX)
        const match = ultimoCodigo[0].codigo_estudiante.match(/C(\d{4})-(\d+)/);
        if (match) {
          const year = new Date().getFullYear();
          const lastNumber = parseInt(match[2]);
          codigo_estudiante = `C${year}-${String(lastNumber + 1).padStart(3, '0')}`;
        } else {
          codigo_estudiante = `C${new Date().getFullYear()}-001`;
        }
      } else {
        codigo_estudiante = `C${new Date().getFullYear()}-001`;
      }
    }

    // Insertar nueva inscripción
    const [result] = await pool.query(
      `INSERT INTO inscripciones (
        estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id, 
        turno, fecha_inscripcion, id_beca, meses_beca, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        estudiante_id, codigo_estudiante, nivel_id, curso_id, bloque_id, 
        turno, fecha_inscripcion, id_beca, meses_beca, estado
      ]
    );



    // Obtener los datos completos de la inscripción creada
    const [inscripcionCreada] = await pool.query(`
      SELECT i.*, e.nombre, e.apellido_paterno, e.apellido_materno,
             n.nombre as nivel_nombre, c.nombre as curso_nombre, 
             b.descripcion as bloque_nombre, bc.descripcion as beca_descripcion,
             i.meses_beca
      FROM inscripciones i
      JOIN estudiantes e ON i.estudiante_id = e.id
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      LEFT JOIN becas bc ON i.id_beca = bc.id
      WHERE i.id = ?
    `, [result.insertId]);

    res.json({ 
      ok: true, 
      message: 'Inscripción registrada exitosamente',
      inscripcion: inscripcionCreada[0]
    });

  } catch (error) {
    console.error('Error en POST /api/inscripciones:', error);
    res.status(500).json({ 
      ok: false, 
      message: 'Error al registrar la inscripción', 
      error: error.message 
    });
  }
});

// Obtener reporte de ventas
app.get('/api/ventas', authMiddleware, async (req, res) => {
  try {
    const { usuario_id, almacen_id, fecha_inicio, fecha_fin, forma_pago, estudiante_filtro, estudiante_id, page = 1, limit = 15 } = req.query;
    let query = `SELECT v.*, u.nombre_completo as usuario_nombre, p.nombre as producto_nombre, p.imagen as imagen, a.nombre as almacen_nombre,
                 e.nombre as estudiante_nombre, e.ci_estudiante, i.codigo_estudiante,
                 (v.precio_venta * v.cantidad) as subtotal
                 FROM ventas v
                 LEFT JOIN usuarios u ON v.usuario_id = u.id
                 LEFT JOIN productos p ON v.producto_id = p.id
                 LEFT JOIN almacenes a ON v.almacen_id = a.id
                 LEFT JOIN estudiantes e ON v.estudiante_id = e.id
                 LEFT JOIN inscripciones i ON e.id = i.estudiante_id
                 WHERE 1=1`;
    const params = [];
    
    if (usuario_id) {
      query += ' AND v.usuario_id = ?';
      params.push(usuario_id);
    }
    
    if (almacen_id) {
      query += ' AND v.almacen_id = ?';
      params.push(almacen_id);
    }
    
    if (fecha_inicio && fecha_fin) {
      query += ' AND DATE(v.fecha) BETWEEN ? AND ?';
      params.push(fecha_inicio, fecha_fin);
    }
    
    if (forma_pago) {
      query += ' AND v.forma_pago = ?';
      params.push(forma_pago);
    }
    
    if (estudiante_id) {
      query += ' AND v.estudiante_id = ?';
      params.push(estudiante_id);
    }
    
    if (estudiante_filtro) {
      query += ' AND (e.nombre LIKE ? OR e.apellido_paterno LIKE ? OR e.ci_estudiante LIKE ?)';
      const filtro = `%${estudiante_filtro}%`;
      params.push(filtro, filtro, filtro);
    }
    
    // Contar total de registros
    const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) as total FROM');
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;
    
    // Aplicar paginación
    const offset = (page - 1) * limit;
    query += ' ORDER BY v.fecha DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const [rows] = await pool.query(query, params);
    
    // Formatear datos
    const ventas = rows.map(v => ({
      ...v,
      estudiante_nombre: v.estudiante_nombre ? `${v.estudiante_nombre} ${v.apellido_paterno || ''} ${v.apellido_materno || ''}`.trim() : 'Sin asignar',
      fecha_formateada: new Date(v.fecha).toLocaleDateString('es-ES'),
      hora_formateada: new Date(v.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    }));
    
    res.json({
      ventas,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener ventas', error: error.message });
  }
});

