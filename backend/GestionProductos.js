const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuración de multer para subida de imágenes
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Función para configurar las rutas de gestión de productos
function configurarRutasProductos(app, pool, authMiddleware) {

  // ===== ENDPOINTS PARA SISTEMA DE INVENTARIO =====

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

  // Registrar ventas con el nuevo sistema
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

  // ===== ENDPOINTS PARA ALMACENES =====

  // Obtener todos los almacenes
  app.get('/api/almacenes', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM almacenes');
      res.json(rows);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener almacenes', error: error.message });
    }
  });

  // Crear un almacén
  app.post('/api/almacenes', async (req, res) => {
    try {
      const { nombre, descripcion } = req.body;
      const [result] = await pool.query('INSERT INTO almacenes (nombre, descripcion) VALUES (?, ?)', [nombre, descripcion]);
      res.json({ ok: true, id: result.insertId });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al crear almacén', error: error.message });
    }
  });

  // Actualizar un almacén
  app.put('/api/almacenes/:id', async (req, res) => {
    try {
      const { nombre, descripcion } = req.body;
      await pool.query('UPDATE almacenes SET nombre=?, descripcion=? WHERE id=?', [nombre, descripcion, req.params.id]);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al actualizar almacén', error: error.message });
    }
  });

  // Eliminar un almacén
  app.delete('/api/almacenes/:id', async (req, res) => {
    try {
      await pool.query('DELETE FROM almacenes WHERE id=?', [req.params.id]);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al eliminar almacén', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA PRODUCTOS =====

  // Obtener todos los productos
  app.get('/api/productos', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT p.*, a.nombre as almacen_nombre,
               CASE 
                 WHEN p.tipo_producto = 'perecedero' THEN 1 
                 ELSE 0 
               END as es_perecedero,
               p.precio_unitario as precio,
               p.precio_salida
        FROM productos p 
        LEFT JOIN almacenes a ON p.almacen_id = a.id
        WHERE p.vendible = 1
        ORDER BY p.nombre
      `);
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener productos:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener productos', error: error.message });
    }
  });

  // Obtener un producto por ID
  app.get('/api/productos/:id', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener producto', error: error.message });
    }
  });

  // Crear un producto
  app.post('/api/productos', authMiddleware, upload.single('imagen'), async (req, res) => {
    try {
      const { 
        almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, 
        unidad, categoria, tipo_producto, fecha_vencimiento, dias_alerta_vencimiento, 
        codigo, proveedor 
      } = req.body;
      const imagen = req.file ? req.file.filename : null;
      
      if (!nombre || !precio_unitario || !almacen_id) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Nombre, precio unitario y almacén son requeridos' 
        });
      }

      const [result] = await pool.query(
        `INSERT INTO productos (
          almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, stock_inicial,
          unidad, categoria, tipo_producto, fecha_vencimiento, dias_alerta_vencimiento, 
          codigo, proveedor, imagen, vendible
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          almacen_id, nombre, descripcion || null, precio_unitario, precio_salida || precio_unitario, 
          stock || 0, stock || 0, unidad || 'unidad', categoria || null, tipo_producto || 'no_perecedero', 
          fecha_vencimiento || null, dias_alerta_vencimiento || 10, codigo || null, 
          proveedor || null, imagen, 1
        ]
      );
      
      res.json({ 
        ok: true, 
        id: result.insertId,
        message: 'Producto creado exitosamente'
      });
    } catch (error) {
      console.error('Error al crear producto:', error);
      res.status(500).json({ ok: false, message: 'Error al crear producto', error: error.message });
    }
  });

  // Actualizar un producto
  app.put('/api/productos/:id', authMiddleware, upload.single('imagen'), async (req, res) => {
    try {
      const { id } = req.params;
      const { 
        almacen_id, nombre, descripcion, precio_unitario, precio_salida, stock, 
        unidad, categoria, tipo_producto, fecha_vencimiento, dias_alerta_vencimiento, 
        codigo, proveedor 
      } = req.body;
      const imagen = req.file ? req.file.filename : null;
      
      if (!nombre || !precio_unitario) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Nombre y precio unitario son requeridos' 
        });
      }

      let query = `UPDATE productos SET 
        almacen_id = ?, nombre = ?, descripcion = ?, precio_unitario = ?, precio_salida = ?, 
        stock = ?, unidad = ?, categoria = ?, tipo_producto = ?, fecha_vencimiento = ?, 
        dias_alerta_vencimiento = ?, codigo = ?, proveedor = ?`;
      let params = [
        almacen_id, nombre, descripcion || null, precio_unitario, precio_salida || precio_unitario, 
        stock || 0, unidad || 'unidad', categoria || null, tipo_producto || 'no_perecedero', 
        fecha_vencimiento || null, dias_alerta_vencimiento || 10, codigo || null, proveedor || null
      ];
      
      if (imagen) {
        query += ', imagen = ?';
        params.push(imagen);
      }
      
      query += ' WHERE id = ?';
      params.push(id);

      const [result] = await pool.query(query, params);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
      }
      
      res.json({ 
        ok: true, 
        message: 'Producto actualizado exitosamente'
      });
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      res.status(500).json({ ok: false, message: 'Error al actualizar producto', error: error.message });
    }
  });

  // Eliminar un producto
  app.delete('/api/productos/:id', authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      
      const [result] = await pool.query('UPDATE productos SET vendible = 0 WHERE id = ?', [id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
      }
      
      res.json({ 
        ok: true, 
        message: 'Producto eliminado exitosamente'
      });
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      res.status(500).json({ ok: false, message: 'Error al eliminar producto', error: error.message });
    }
  });

  // Obtener almacenes disponibles
  app.get('/api/almacenes', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT id, nombre FROM almacenes ORDER BY nombre');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener almacenes:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener almacenes', error: error.message });
    }
  });

  // Endpoint de prueba para productos (sin autenticación)
  app.get('/api/productos-test', async (req, res) => {
    try {
      console.log('🔍 Endpoint de prueba de productos llamado');
      const [rows] = await pool.query(`
        SELECT p.*, a.nombre as almacen_nombre,
               CASE 
                 WHEN p.tipo_producto = 'perecedero' THEN 1 
                 ELSE 0 
               END as es_perecedero,
               p.precio_unitario as precio,
               p.precio_salida
        FROM productos p 
        LEFT JOIN almacenes a ON p.almacen_id = a.id
        WHERE p.vendible = 1
        ORDER BY p.nombre
      `);
      console.log(`✅ Productos encontrados: ${rows.length}`);
      res.json({ ok: true, productos: rows, total: rows.length });
    } catch (error) {
      console.error('❌ Error en endpoint de prueba:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener productos', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA VENTAS =====

  // Registrar venta (sistema anterior)
  app.post('/api/ventas', authMiddleware, async (req, res) => {
    try {
      const { producto_id, cantidad, precio_unitario, forma_pago, estudiante_id, observaciones, transaccion_id } = req.body;
      const usuario_id = req.user.id;
      
      if (!producto_id || !cantidad || cantidad <= 0) {
        return res.status(400).json({ ok: false, message: 'Debe incluir un producto válido con cantidad' });
      }
      
      await pool.query('START TRANSACTION');
      
      try {
        // Verificar stock disponible
        const [stockRows] = await pool.query('SELECT stock, nombre, almacen_id FROM productos WHERE id = ?', [producto_id]);
        
        if (stockRows.length === 0) {
          throw new Error(`Producto con ID ${producto_id} no encontrado`);
        }
        
        const { stock, nombre, almacen_id: producto_almacen_id } = stockRows[0];
        
        if (cantidad > stock) {
          throw new Error(`Stock insuficiente para ${nombre}. Disponible: ${stock}, Solicitado: ${cantidad}`);
        }
        
        // Usar precio_venta del frontend o precio_unitario como fallback
        const precio_final = req.body.precio_venta || precio_unitario || 0;
        const total_venta = precio_final * cantidad;
        
        // Registrar venta directamente en la tabla ventas
        const fechaHoraActual = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const [ventaResult] = await pool.query(
          `INSERT INTO ventas (usuario_id, producto_id, almacen_id, cantidad, precio_venta, forma_pago, estudiante_id, observaciones, transaccion_id, fecha)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [usuario_id, producto_id, req.body.almacen_id || producto_almacen_id, cantidad, precio_final, forma_pago, estudiante_id || null, observaciones || null, transaccion_id || null, fechaHoraActual]
        );
        
        const venta_id = ventaResult.insertId;
        
        // Actualizar stock
        await pool.query(
          'UPDATE productos SET stock = stock - ? WHERE id = ?',
          [cantidad, producto_id]
        );
        
        // Registrar ingreso automáticamente
        await pool.query(
          `INSERT INTO ingresos (monto, fecha, rubro, detalle, estudiante_id, forma_pago, usuario_registro, observaciones)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [total_venta, fechaHoraActual.split(' ')[0], 'ventas_productos', 
           `Venta de producto: ${nombre} (Cantidad: ${cantidad})`, 
           estudiante_id || null, forma_pago, usuario_id, observaciones || null]
        );
        
        await pool.query('COMMIT');
        res.json({ 
          ok: true, 
          message: 'Venta registrada correctamente',
          venta_id,
          total: total_venta
        });
        
      } catch (error) {
        await pool.query('ROLLBACK');
        throw error;
      }
      
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al registrar venta', error: error.message });
    }
  });

  // Obtener ventas agrupadas por transacción
  app.get('/api/ventas', authMiddleware, async (req, res) => {
    try {
      const { usuario_id, fecha_inicio, fecha_fin, forma_pago, estudiante_id, producto_id } = req.query;
      
      let query = `
        SELECT v.transaccion_id, v.fecha, v.forma_pago, v.usuario_id, v.estudiante_id,
               u.nombre_completo as usuario_nombre,
               CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', e.apellido_materno) as estudiante_nombre,
               SUM(v.precio_venta * v.cantidad) as total,
               GROUP_CONCAT(CONCAT(p.nombre, ' (', v.cantidad, ')') SEPARATOR ', ') as productos_descripcion
        FROM ventas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN estudiantes e ON v.estudiante_id = e.id
        LEFT JOIN productos p ON v.producto_id = p.id
        WHERE 1=1
      `;
      const params = [];
      
      if (usuario_id) {
        query += ' AND v.usuario_id = ?';
        params.push(usuario_id);
      }
      
      if (fecha_inicio && fecha_fin) {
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
      }
      
      if (producto_id) {
        query += ' AND v.producto_id = ?';
        params.push(producto_id);
      }
      
      query += ' GROUP BY v.transaccion_id, v.fecha, v.forma_pago, v.usuario_id, v.estudiante_id ORDER BY v.fecha DESC';
      
      const [ventasAgrupadas] = await pool.query(query, params);
      
      // Obtener detalles de cada transacción
      for (let venta of ventasAgrupadas) {
        const [productos] = await pool.query(`
          SELECT v.producto_id, p.nombre as producto_nombre, v.cantidad, v.precio_venta,
                 (v.cantidad * v.precio_venta) as subtotal, p.categoria
          FROM ventas v
          LEFT JOIN productos p ON v.producto_id = p.id
          WHERE v.transaccion_id = ?
        `, [venta.transaccion_id]);
        venta.productos = productos;
      }
      
      res.json({ 
        ok: true, 
        ventas: ventasAgrupadas,
        ventasAgrupadas: ventasAgrupadas 
      });
      
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener ventas', error: error.message });
    }
  });

  // Endpoint específico para el dashboard - ventas individuales
  app.get('/api/ventas-dashboard', authMiddleware, async (req, res) => {
    try {
      const { usuario_id, fecha_inicio, fecha_fin, forma_pago, estudiante_id, producto_id } = req.query;
      
      let query = `
        SELECT v.id, v.producto_id, v.almacen_id, v.cantidad, v.precio_venta, v.forma_pago, 
               v.estudiante_id, v.observaciones, v.transaccion_id, v.fecha, v.usuario_id,
               p.nombre as producto_nombre, p.categoria, p.codigo,
               a.nombre as almacen_nombre,
               u.nombre_completo as usuario_nombre,
               CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', e.apellido_materno) as estudiante_nombre
        FROM ventas v
        LEFT JOIN productos p ON v.producto_id = p.id
        LEFT JOIN almacenes a ON v.almacen_id = a.id
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN estudiantes e ON v.estudiante_id = e.id
        WHERE 1=1
      `;
      const params = [];
      
      if (usuario_id) {
        query += ' AND v.usuario_id = ?';
        params.push(usuario_id);
      }
      
      if (fecha_inicio && fecha_fin) {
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
      }
      
      if (producto_id) {
        query += ' AND v.producto_id = ?';
        params.push(producto_id);
      }
      
      query += ' ORDER BY v.fecha DESC, v.id DESC';
      
      const [ventas] = await pool.query(query, params);
      
      res.json({ 
        ok: true, 
        ventas: ventas
      });
      
    } catch (error) {
      console.error('Error al obtener ventas para dashboard:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener ventas para dashboard', error: error.message });
    }
  });

  // ===== ENDPOINTS PARA REPORTES =====

  // Obtener ingresos por ventas
  app.get('/api/ingresos-ventas', async (req, res) => {
    try {
      const { fecha_inicio, fecha_fin, forma_pago } = req.query;
      
      let query = `
        SELECT i.*, CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', e.apellido_materno) as estudiante_nombre,
               u.nombre_completo as usuario_nombre
        FROM ingresos i
        LEFT JOIN estudiantes e ON i.estudiante_id = e.id
        LEFT JOIN usuarios u ON i.usuario_registro = u.id
        WHERE i.rubro = 'ventas_productos'
      `;
      const params = [];
      
      if (fecha_inicio && fecha_fin) {
        query += ' AND DATE(i.fecha) BETWEEN DATE(?) AND DATE(?)';
        params.push(fecha_inicio, fecha_fin);
      }
      
      if (forma_pago && forma_pago !== 'todos') {
        query += ' AND i.forma_pago = ?';
        params.push(forma_pago);
      }
      
      query += ' ORDER BY i.fecha DESC';
      
      const [rows] = await pool.query(query, params);
      
      // Calcular total
      const total = rows.reduce((sum, ingreso) => sum + parseFloat(ingreso.monto), 0);
      
      res.json({ ok: true, ingresos: rows, total });
      
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al obtener ingresos de ventas', error: error.message });
    }
  });

  // Reporte de inversión vs ganancia por productos
  app.get('/api/reportes/inversion-ganancia', async (req, res) => {
    try {
      const { fecha_inicio, fecha_fin, almacen_id, producto_id, tipo } = req.query;
      
      let whereClause = 'WHERE p.vendible = 1';
      const params = [];
      
      if (fecha_inicio && fecha_fin) {
        whereClause += ' AND DATE(p.fecha_registro) BETWEEN DATE(?) AND DATE(?)';
        params.push(fecha_inicio, fecha_fin);
      }
      
      if (almacen_id) {
        whereClause += ' AND p.almacen_id = ?';
        params.push(almacen_id);
      }
      
      if (producto_id) {
        whereClause += ' AND p.id = ?';
        params.push(producto_id);
      }
      
      // Obtener análisis de productos con ventas
      const [productosData] = await pool.query(`
        SELECT 
          p.id,
          p.nombre,
          p.categoria,
          p.imagen,
          p.almacen_id,
          a.nombre as almacen_nombre,
          p.stock_inicial,
          p.stock,
          p.precio_unitario,
          p.precio_salida,
          (p.stock_inicial * p.precio_unitario) as inversion_total,
          COALESCE(SUM(v.cantidad), 0) as cantidad_vendida,
          COALESCE(SUM(v.cantidad * v.precio_venta), 0) as ingresos_ventas,
          COALESCE(SUM(v.cantidad * p.precio_unitario), 0) as costo_vendido,
          COALESCE(SUM(v.cantidad * (v.precio_venta - p.precio_unitario)), 0) as ganancia_real,
          (p.stock * (p.precio_salida - p.precio_unitario)) as ganancia_potencial_stock_restante,
          CASE 
            WHEN p.stock <= 0 THEN 'Agotado'
            WHEN p.stock <= 5 THEN 'Stock Bajo'
            WHEN COALESCE(SUM(v.cantidad), 0) > 0 THEN 'Con Ventas'
            ELSE 'Sin Ventas'
          END as estado_financiero,
          p.fecha_registro
        FROM productos p
        LEFT JOIN almacenes a ON p.almacen_id = a.id
        LEFT JOIN ventas v ON p.id = v.producto_id
        ${whereClause}
        GROUP BY p.id, p.nombre, p.categoria, p.imagen, p.almacen_id, a.nombre, p.stock_inicial, 
                 p.stock, p.precio_unitario, p.precio_salida, p.fecha_registro
        ORDER BY ganancia_real DESC, p.nombre
      `, params);
      
      // Calcular totales generales
      const totales = productosData.reduce((acc, producto) => {
        acc.inversion_total += parseFloat(producto.inversion_total || 0);
        acc.ingresos_ventas += parseFloat(producto.ingresos_ventas || 0);
        acc.costo_vendido += parseFloat(producto.costo_vendido || 0);
        acc.ganancia_real += parseFloat(producto.ganancia_real || 0);
        acc.ganancia_potencial_stock_restante += parseFloat(producto.ganancia_potencial_stock_restante || 0);
        return acc;
      }, { 
        inversion_total: 0, 
        ingresos_ventas: 0, 
        costo_vendido: 0, 
        ganancia_real: 0, 
        ganancia_potencial_stock_restante: 0 
      });
      
      res.json({ 
        ok: true, 
        productos: productosData,
        totales,
        resumen: {
          total_productos: productosData.length,
          productos_con_ventas: productosData.filter(p => p.cantidad_vendida > 0).length,
          productos_sin_ventas: productosData.filter(p => p.cantidad_vendida === 0).length,
          productos_agotados: productosData.filter(p => p.stock <= 0).length
        }
      });
      
    } catch (error) {
      console.error('Error al generar reporte de inversión:', error);
      res.status(500).json({ ok: false, message: 'Error al generar reporte', error: error.message });
    }
  });

  // Reporte de stock completo
  app.get('/api/reportes/stock-completo', authMiddleware, async (req, res) => {
    try {
      const { categoria, stock_minimo } = req.query;
      
      let query = `
        SELECT p.*, 
               CASE 
                 WHEN p.es_perecedero = 1 AND p.fecha_vencimiento < CURDATE() THEN 'Vencido'
                 WHEN p.es_perecedero = 1 AND p.fecha_vencimiento <= DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 'Por vencer'
                 WHEN p.stock <= 5 THEN 'Stock bajo'
                 ELSE 'Normal'
               END as estado_stock
        FROM productos p
        WHERE 1=1
      `;
      const params = [];
      
      if (categoria) {
        query += ' AND p.categoria = ?';
        params.push(categoria);
      }
      
      if (stock_minimo) {
        query += ' AND p.stock <= ?';
        params.push(stock_minimo);
      }
      
      query += ' ORDER BY p.nombre';
      
      const [productos] = await pool.query(query, params);
      
      // Estadísticas generales
      const [estadisticas] = await pool.query(`
        SELECT 
          COUNT(*) as total_productos,
          SUM(stock) as total_stock,
          SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) as productos_stock_bajo,
          SUM(CASE WHEN es_perecedero = 1 AND fecha_vencimiento <= DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as productos_por_vencer
        FROM productos
      `);
      
      res.json({ 
        ok: true, 
        productos,
        estadisticas: estadisticas[0]
      });
      
    } catch (error) {
      res.status(500).json({ ok: false, message: 'Error al generar reporte de stock', error: error.message });
    }
  });

}

module.exports = { configurarRutasProductos };