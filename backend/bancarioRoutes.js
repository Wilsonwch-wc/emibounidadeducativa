const express = require('express');
const router = express.Router();
const pool = require('./config');
const { authMiddleware } = require('./middleware/auth');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// =====================================================
// RUTAS PARA CUENTAS BANCARIAS
// =====================================================

// Obtener todas las cuentas bancarias
router.get('/cuentas', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT cb.*, u.nombre_completo as usuario_creacion_nombre
      FROM cuentas_bancarias cb
      LEFT JOIN usuarios u ON cb.usuario_creacion = u.id
      WHERE cb.activa = TRUE
      ORDER BY cb.tipo_cuenta, cb.nombre
    `);
    
    res.json({ ok: true, cuentas: rows });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener cuentas bancarias', error: error.message });
  }
});

// Obtener resumen de saldos
router.get('/resumen-saldos', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        tipo_cuenta,
        SUM(saldo_efectivo) as total_efectivo,
        SUM(saldo_qr) as total_qr,
        SUM(saldo_transferencia) as total_transferencia,
        SUM(saldo_total) as total_general
      FROM cuentas_bancarias 
      WHERE activa = TRUE
      GROUP BY tipo_cuenta
    `);
    
    // Calcular totales generales
    const [totales] = await pool.query(`
      SELECT 
        SUM(saldo_efectivo) as gran_total_efectivo,
        SUM(saldo_qr) as gran_total_qr,
        SUM(saldo_transferencia) as gran_total_transferencia,
        SUM(saldo_total) as gran_total_general
      FROM cuentas_bancarias 
      WHERE activa = TRUE
    `);

    // Calcular ingresos y egresos del mes actual
    const [movimientosMes] = await pool.query(`
      SELECT 
        SUM(CASE WHEN tipo_movimiento = 'ingreso' THEN monto ELSE 0 END) as ingresos_mes,
        SUM(CASE WHEN tipo_movimiento = 'egreso' THEN monto ELSE 0 END) as egresos_mes
      FROM movimientos_bancarios 
      WHERE YEAR(fecha_movimiento) = YEAR(CURDATE()) 
        AND MONTH(fecha_movimiento) = MONTH(CURDATE())
    `);
    
    res.json({ 
      ok: true, 
      resumen_por_tipo: rows,
      totales_generales: totales[0] || {},
      saldo_total: totales[0]?.gran_total_general || 0,
      ingresos_mes: movimientosMes[0]?.ingresos_mes || 0,
      egresos_mes: movimientosMes[0]?.egresos_mes || 0
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener resumen de saldos', error: error.message });
  }
});

// Obtener detalle del saldo total del sistema
router.get('/detalle-saldo-total', authMiddleware, async (req, res) => {
  try {
    // Verificar que el usuario sea administrador o director
    if (req.user.rol !== 'administrador' && req.user.rol !== 'director') {
      return res.status(403).json({ ok: false, message: 'No tienes permisos para ver este detalle' });
    }

    // Obtener detalle de saldos por cuenta
    const [cuentas] = await pool.query(`
      SELECT 
        id,
        nombre,
        tipo_cuenta,
        saldo_efectivo,
        saldo_qr,
        saldo_transferencia,
        saldo_total,
        fecha_creacion
      FROM cuentas_bancarias 
      WHERE activa = TRUE
      ORDER BY nombre ASC
    `);

    res.json({ 
      ok: true, 
      detalle: cuentas
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener detalle del saldo total', error: error.message });
  }
});

// =====================================================
// RUTAS PARA MOVIMIENTOS BANCARIOS
// =====================================================

// Obtener movimientos bancarios con filtros
router.get('/movimientos', authMiddleware, async (req, res) => {
  try {
    const { cuenta_id, tipo_movimiento, forma_pago, fecha_inicio, fecha_fin, page = 1, limit = 50 } = req.query;
    
    let query = `
      SELECT mb.*, cb.nombre as cuenta_nombre, cb.tipo_cuenta,
             u.nombre_completo as usuario_nombre
      FROM movimientos_bancarios mb
      LEFT JOIN cuentas_bancarias cb ON mb.cuenta_id = cb.id
      LEFT JOIN usuarios u ON mb.usuario_registro = u.id
      WHERE 1=1
    `;
    const params = [];
    
    if (cuenta_id) {
      query += ' AND mb.cuenta_id = ?';
      params.push(cuenta_id);
    }
    
    if (tipo_movimiento) {
      query += ' AND mb.tipo_movimiento = ?';
      params.push(tipo_movimiento);
    }
    
    if (forma_pago) {
      query += ' AND mb.forma_pago = ?';
      params.push(forma_pago);
    }
    
    if (fecha_inicio && fecha_fin) {
      query += ' AND DATE(mb.fecha_movimiento) BETWEEN DATE(?) AND DATE(?)';
      params.push(fecha_inicio, fecha_fin);
    }
    
    query += ' ORDER BY mb.fecha_movimiento DESC';
    
    // Paginación
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [rows] = await pool.query(query, params);
    
    // Contar total de registros
    let countQuery = query.replace(/SELECT mb\.\*, cb\.nombre as cuenta_nombre, cb\.tipo_cuenta,\s*u\.nombre_completo as usuario_nombre/, 'SELECT COUNT(*) as total');
    countQuery = countQuery.replace(/ORDER BY mb\.fecha_movimiento DESC\s*LIMIT \? OFFSET \?/, '');
    const countParams = params.slice(0, -2);
    const [countResult] = await pool.query(countQuery, countParams);
    
    res.json({ 
      ok: true, 
      movimientos: rows,
      total: countResult[0].total,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener movimientos', error: error.message });
  }
});

// Registrar movimiento manual (solo para administradores)
router.post('/movimientos', authMiddleware, async (req, res) => {
  try {
    // Verificar que el usuario sea administrador o director
    if (req.user.rol !== 'administrador' && req.user.rol !== 'director') {
      return res.status(403).json({ ok: false, message: 'No tienes permisos para registrar movimientos manuales' });
    }
    
    const { cuenta_id, tipo_movimiento, monto, forma_pago, concepto, descripcion, observaciones } = req.body;
    
    if (!cuenta_id || !tipo_movimiento || !monto || !forma_pago || !concepto) {
      return res.status(400).json({ ok: false, message: 'Datos incompletos' });
    }
    
    // Verificar que la cuenta existe
    const [cuentaRows] = await pool.query('SELECT * FROM cuentas_bancarias WHERE id = ? AND activa = TRUE', [cuenta_id]);
    if (cuentaRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Cuenta bancaria no encontrada' });
    }
    
    // Verificar saldo suficiente para egresos
    if (tipo_movimiento === 'egreso') {
      const cuenta = cuentaRows[0];
      let saldoDisponible = 0;
      
      switch (forma_pago) {
        case 'Efectivo':
          saldoDisponible = cuenta.saldo_efectivo;
          break;
        case 'QR':
          saldoDisponible = cuenta.saldo_qr;
          break;
        case 'Transferencia':
          saldoDisponible = cuenta.saldo_transferencia;
          break;
      }
      
      if (saldoDisponible < monto) {
        return res.status(400).json({ 
          ok: false, 
          message: `Saldo insuficiente. Disponible: ${saldoDisponible}, Solicitado: ${monto}` 
        });
      }
    }
    
    // Insertar movimiento
    const [result] = await pool.query(`
      INSERT INTO movimientos_bancarios 
      (cuenta_id, tipo_movimiento, monto, forma_pago, concepto, descripcion, 
       referencia_tabla, usuario_registro, observaciones)
      VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ?)
    `, [cuenta_id, tipo_movimiento, monto, forma_pago, concepto, descripcion, req.user.id, observaciones]);
    
    res.json({ ok: true, message: 'Movimiento registrado exitosamente', movimiento_id: result.insertId });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al registrar movimiento', error: error.message });
  }
});

// =====================================================
// RUTAS PARA SOLICITUDES DE RETIRO
// =====================================================

// Obtener solicitudes de retiro
router.get('/solicitudes-retiro', authMiddleware, async (req, res) => {
  try {
    const { estado, fecha_inicio, fecha_fin, usuario_solicitante } = req.query;
    
    let query = `
      SELECT sr.*, cb.nombre as cuenta_nombre, cb.tipo_cuenta,
             us.nombre_completo as solicitante_nombre,
             ur.nombre_completo as revisor_nombre,
             up.nombre_completo as procesador_nombre
      FROM solicitudes_retiro sr
      LEFT JOIN cuentas_bancarias cb ON sr.cuenta_id = cb.id
      LEFT JOIN usuarios us ON sr.usuario_solicitante = us.id
      LEFT JOIN usuarios ur ON sr.usuario_revisor = ur.id
      LEFT JOIN usuarios up ON sr.usuario_procesamiento = up.id
      WHERE 1=1
    `;
    const params = [];
    
    // Filtrar por rol del usuario
    if (req.user.rol === 'administrador') {
      // Los administradores solo ven sus propias solicitudes
      query += ' AND sr.usuario_solicitante = ?';
      params.push(req.user.id);
    }
    // Los directores ven todas las solicitudes
    
    if (estado) {
      query += ' AND sr.estado = ?';
      params.push(estado);
    }
    
    if (fecha_inicio && fecha_fin) {
      query += ' AND DATE(sr.fecha_solicitud) BETWEEN DATE(?) AND DATE(?)';
      params.push(fecha_inicio, fecha_fin);
    }
    
    if (usuario_solicitante && req.user.rol === 'director') {
      query += ' AND sr.usuario_solicitante = ?';
      params.push(usuario_solicitante);
    }
    
    query += ' ORDER BY sr.fecha_solicitud DESC';
    
    const [rows] = await pool.query(query, params);
    res.json({ ok: true, solicitudes: rows });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener solicitudes', error: error.message });
  }
});

// Crear nueva solicitud de retiro
router.post('/solicitudes-retiro', authMiddleware, async (req, res) => {
  try {
    // Solo administradores pueden crear solicitudes
    if (req.user.rol !== 'administrador') {
      return res.status(403).json({ ok: false, message: 'Solo los administradores pueden crear solicitudes de retiro' });
    }
    
    const { cuenta_id, monto_solicitado, forma_pago_retiro, concepto, justificacion } = req.body;
    
    if (!cuenta_id || !monto_solicitado || !forma_pago_retiro || !concepto || !justificacion) {
      return res.status(400).json({ ok: false, message: 'Datos incompletos' });
    }
    
    // Verificar que la cuenta existe y tiene saldo suficiente
    const [cuentaRows] = await pool.query('SELECT * FROM cuentas_bancarias WHERE id = ? AND activa = TRUE', [cuenta_id]);
    if (cuentaRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Cuenta bancaria no encontrada' });
    }
    
    const cuenta = cuentaRows[0];
    let saldoDisponible = 0;
    
    switch (forma_pago_retiro) {
      case 'Efectivo':
        saldoDisponible = cuenta.saldo_efectivo;
        break;
      case 'QR':
        saldoDisponible = cuenta.saldo_qr;
        break;
      case 'Transferencia':
        saldoDisponible = cuenta.saldo_transferencia;
        break;
    }
    
    if (saldoDisponible < monto_solicitado) {
      return res.status(400).json({ 
        ok: false, 
        message: `Saldo insuficiente. Disponible: ${saldoDisponible}, Solicitado: ${monto_solicitado}` 
      });
    }
    
    // Insertar solicitud
    const [result] = await pool.query(`
      INSERT INTO solicitudes_retiro 
      (cuenta_id, monto_solicitado, forma_pago_retiro, concepto, justificacion, usuario_solicitante)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [cuenta_id, monto_solicitado, forma_pago_retiro, concepto, justificacion, req.user.id]);
    
    const solicitud_id = result.insertId;
    
    // Generar PDF de solicitud
    await generarPDFSolicitud(solicitud_id);
    
    res.json({ ok: true, message: 'Solicitud creada exitosamente', solicitud_id });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al crear solicitud', error: error.message });
  }
});

// Revisar solicitud de retiro (aprobar/rechazar)
router.put('/solicitudes-retiro/:id/revisar', authMiddleware, async (req, res) => {
  try {
    // Solo directores pueden revisar solicitudes
    if (req.user.rol !== 'director') {
      return res.status(403).json({ ok: false, message: 'Solo los directores pueden revisar solicitudes' });
    }
    
    const solicitud_id = req.params.id;
    const { estado, comentarios_revision } = req.body;
    
    if (!estado || !['aprobada', 'rechazada'].includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado inválido' });
    }
    
    // Verificar que la solicitud existe y está pendiente
    const [solicitudRows] = await pool.query('SELECT * FROM solicitudes_retiro WHERE id = ? AND estado = "pendiente"', [solicitud_id]);
    if (solicitudRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Solicitud no encontrada o ya procesada' });
    }
    
    // Actualizar solicitud
    await pool.query(`
      UPDATE solicitudes_retiro 
      SET estado = ?, fecha_revision = NOW(), usuario_revisor = ?, comentarios_revision = ?
      WHERE id = ?
    `, [estado, req.user.id, comentarios_revision, solicitud_id]);
    
    res.json({ ok: true, message: `Solicitud ${estado} exitosamente` });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al revisar solicitud', error: error.message });
  }
});

// Procesar solicitud aprobada (generar movimiento)
router.put('/solicitudes-retiro/:id/procesar', authMiddleware, async (req, res) => {
  try {
    // Solo administradores pueden procesar solicitudes
    if (req.user.rol !== 'administrador') {
      return res.status(403).json({ ok: false, message: 'Solo los administradores pueden procesar solicitudes' });
    }
    
    const solicitud_id = req.params.id;
    const { numero_comprobante } = req.body;
    
    // Verificar que la solicitud existe y está aprobada
    const [solicitudRows] = await pool.query('SELECT * FROM solicitudes_retiro WHERE id = ? AND estado = "aprobada"', [solicitud_id]);
    if (solicitudRows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Solicitud no encontrada o no aprobada' });
    }
    
    const solicitud = solicitudRows[0];
    
    await pool.query('START TRANSACTION');
    
    try {
      // Crear movimiento bancario
      const [movimientoResult] = await pool.query(`
        INSERT INTO movimientos_bancarios 
        (cuenta_id, tipo_movimiento, monto, forma_pago, concepto, descripcion, 
         referencia_tabla, referencia_id, usuario_registro)
        VALUES (?, 'egreso', ?, ?, ?, ?, 'solicitudes_retiro', ?, ?)
      `, [
        solicitud.cuenta_id, 
        solicitud.monto_solicitado, 
        solicitud.forma_pago_retiro, 
        solicitud.concepto,
        solicitud.justificacion,
        solicitud_id,
        req.user.id
      ]);
      
      // Actualizar solicitud
      await pool.query(`
        UPDATE solicitudes_retiro 
        SET estado = 'procesada', fecha_procesamiento = NOW(), 
            usuario_procesamiento = ?, numero_comprobante = ?, movimiento_id = ?
        WHERE id = ?
      `, [req.user.id, numero_comprobante, movimientoResult.insertId, solicitud_id]);
      
      await pool.query('COMMIT');
      res.json({ ok: true, message: 'Solicitud procesada exitosamente' });
      
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al procesar solicitud', error: error.message });
  }
});

// =====================================================
// DASHBOARD ESPECÍFICO PARA DIRECTORES
// =====================================================

// Obtener estadísticas para el dashboard del director
router.get('/dashboard-director', authMiddleware, async (req, res) => {
  try {
    // Verificar que el usuario sea director
    if (req.user.rol !== 'director') {
      return res.status(403).json({ ok: false, message: 'Solo los directores pueden acceder a este dashboard' });
    }

    // Obtener estadísticas de solicitudes
    const [solicitudesStats] = await pool.query(`
      SELECT 
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as solicitudesPendientes,
        COUNT(CASE WHEN estado = 'pendiente' AND DATE(fecha_solicitud) = CURDATE() THEN 1 END) as solicitudesHoy,
        COUNT(CASE WHEN estado = 'aprobada' OR estado = 'procesada' THEN 1 END) as totalAprobadas,
        COUNT(CASE WHEN estado = 'rechazada' THEN 1 END) as totalRechazadas
      FROM solicitudes_retiro
    `);

    // Obtener saldo total del sistema
    const [saldoTotal] = await pool.query(`
      SELECT 
        SUM(saldo_total) as saldoTotal
      FROM cuentas_bancarias 
      WHERE activa = TRUE
    `);

    // Obtener movimientos del día actual
    const [movimientosHoy] = await pool.query(`
      SELECT COUNT(*) as movimientosHoy
      FROM movimientos_bancarios 
      WHERE DATE(fecha_movimiento) = CURDATE()
    `);

    // Obtener estadísticas adicionales para el director
    const [estadisticasAdicionales] = await pool.query(`
      SELECT 
        SUM(CASE WHEN tipo_movimiento = 'ingreso' AND DATE(fecha_movimiento) = CURDATE() THEN monto ELSE 0 END) as ingresosHoy,
        SUM(CASE WHEN tipo_movimiento = 'egreso' AND DATE(fecha_movimiento) = CURDATE() THEN monto ELSE 0 END) as egresosHoy,
        SUM(CASE WHEN tipo_movimiento = 'ingreso' AND MONTH(fecha_movimiento) = MONTH(CURDATE()) AND YEAR(fecha_movimiento) = YEAR(CURDATE()) THEN monto ELSE 0 END) as ingresosMes,
        SUM(CASE WHEN tipo_movimiento = 'egreso' AND MONTH(fecha_movimiento) = MONTH(CURDATE()) AND YEAR(fecha_movimiento) = YEAR(CURDATE()) THEN monto ELSE 0 END) as egresosMes
      FROM movimientos_bancarios
    `);

    const data = {
      solicitudesPendientes: solicitudesStats[0]?.solicitudesPendientes || 0,
      solicitudesHoy: solicitudesStats[0]?.solicitudesHoy || 0,
      totalAprobadas: solicitudesStats[0]?.totalAprobadas || 0,
      totalRechazadas: solicitudesStats[0]?.totalRechazadas || 0,
      saldoTotal: saldoTotal[0]?.saldoTotal || 0,
      movimientosHoy: movimientosHoy[0]?.movimientosHoy || 0,
      ingresosHoy: estadisticasAdicionales[0]?.ingresosHoy || 0,
      egresosHoy: estadisticasAdicionales[0]?.egresosHoy || 0,
      ingresosMes: estadisticasAdicionales[0]?.ingresosMes || 0,
      egresosMes: estadisticasAdicionales[0]?.egresosMes || 0
    };

    res.json({ ok: true, data });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al obtener estadísticas del director', error: error.message });
  }
});

// =====================================================
// RUTAS PARA REPORTES
// =====================================================

// Reporte de movimientos por período (solo administradores)
router.get('/reportes/movimientos', authMiddleware, async (req, res) => {
  try {
    // Verificar que el usuario sea administrador
    if (req.user.rol !== 'administrador') {
      return res.status(403).json({ ok: false, message: 'Solo los administradores pueden acceder a los reportes' });
    }
    
    const { fecha_inicio, fecha_fin, cuenta_id, tipo_movimiento, forma_pago, concepto } = req.query;
    
    if (!fecha_inicio || !fecha_fin) {
      return res.status(400).json({ ok: false, message: 'Fechas de inicio y fin son requeridas' });
    }
    
    let query = `
      SELECT 
        mb.fecha_movimiento as fecha,
        cb.nombre as cuenta_nombre,
        cb.tipo_cuenta,
        mb.tipo_movimiento,
        mb.forma_pago,
        mb.monto,
        mb.concepto,
        mb.saldo_cuenta
      FROM movimientos_bancarios mb
      LEFT JOIN cuentas_bancarias cb ON mb.cuenta_id = cb.id
      WHERE DATE(mb.fecha_movimiento) BETWEEN DATE(?) AND DATE(?)
    `;
    const params = [fecha_inicio, fecha_fin];
    
    if (cuenta_id) {
      query += ' AND mb.cuenta_id = ?';
      params.push(cuenta_id);
    }
    
    if (tipo_movimiento) {
      query += ' AND mb.tipo_movimiento = ?';
      params.push(tipo_movimiento);
    }
    
    if (forma_pago) {
      query += ' AND mb.forma_pago = ?';
      params.push(forma_pago);
    }
    
    if (concepto) {
      query += ' AND mb.concepto LIKE ?';
      params.push(`%${concepto}%`);
    }
    
    query += ' ORDER BY mb.fecha_movimiento DESC';
    
    const [rows] = await pool.query(query, params);
    
    // Resumen consolidado
    let resumenQuery = `
      SELECT 
        SUM(CASE WHEN mb.tipo_movimiento = 'ingreso' THEN mb.monto ELSE 0 END) as total_ingresos,
        SUM(CASE WHEN mb.tipo_movimiento = 'egreso' THEN mb.monto ELSE 0 END) as total_egresos,
        COUNT(*) as total_movimientos
      FROM movimientos_bancarios mb
      WHERE DATE(mb.fecha_movimiento) BETWEEN DATE(?) AND DATE(?)
    `;
    
    let resumenParams = [fecha_inicio, fecha_fin];
    
    if (cuenta_id) {
      resumenQuery += ' AND mb.cuenta_id = ?';
      resumenParams.push(cuenta_id);
    }
    
    if (tipo_movimiento) {
      resumenQuery += ' AND mb.tipo_movimiento = ?';
      resumenParams.push(tipo_movimiento);
    }
    
    if (forma_pago) {
      resumenQuery += ' AND mb.forma_pago = ?';
      resumenParams.push(forma_pago);
    }
    
    if (concepto) {
      resumenQuery += ' AND mb.concepto LIKE ?';
      resumenParams.push(`%${concepto}%`);
    }
    
    const [resumenData] = await pool.query(resumenQuery, resumenParams);

    const resumen = {
      total_ingresos: resumenData[0]?.total_ingresos || 0,
      total_egresos: resumenData[0]?.total_egresos || 0,
      balance: (resumenData[0]?.total_ingresos || 0) - (resumenData[0]?.total_egresos || 0),
      total_movimientos: resumenData[0]?.total_movimientos || 0
    };
    
    res.json({ ok: true, movimientos: rows, resumen });
  } catch (error) {
    res.status(500).json({ ok: false, message: 'Error al generar reporte', error: error.message });
  }
});

// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

async function generarPDFSolicitud(solicitud_id) {
  try {
    // Obtener datos de la solicitud
    const [solicitudRows] = await pool.query(`
      SELECT sr.*, cb.nombre as cuenta_nombre, cb.tipo_cuenta,
             u.nombre_completo as solicitante_nombre
      FROM solicitudes_retiro sr
      LEFT JOIN cuentas_bancarias cb ON sr.cuenta_id = cb.id
      LEFT JOIN usuarios u ON sr.usuario_solicitante = u.id
      WHERE sr.id = ?
    `, [solicitud_id]);
    
    if (solicitudRows.length === 0) return;
    
    const solicitud = solicitudRows[0];
    
    // Crear directorio si no existe
    const uploadsDir = path.join(__dirname, 'uploads', 'solicitudes_retiro');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Crear PDF
    const doc = new PDFDocument();
    const filename = `solicitud_retiro_${solicitud_id}_${Date.now()}.pdf`;
    const filepath = path.join(uploadsDir, filename);
    
    doc.pipe(fs.createWriteStream(filepath));
    
    // Contenido del PDF
    doc.fontSize(16).text('SOLICITUD DE RETIRO DE FONDOS', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12);
    doc.text(`Número de Solicitud: ${solicitud_id}`);
    doc.text(`Fecha: ${new Date(solicitud.fecha_solicitud).toLocaleDateString()}`);
    doc.text(`Solicitante: ${solicitud.solicitante_nombre}`);
    doc.moveDown();
    
    doc.text(`Cuenta: ${solicitud.cuenta_nombre} (${solicitud.tipo_cuenta})`);
    doc.text(`Monto Solicitado: Bs. ${solicitud.monto_solicitado}`);
    doc.text(`Forma de Pago: ${solicitud.forma_pago_retiro}`);
    doc.text(`Concepto: ${solicitud.concepto}`);
    doc.moveDown();
    
    doc.text('Justificación:');
    doc.text(solicitud.justificacion, { width: 400 });
    doc.moveDown(2);
    
    doc.text('_________________________', { align: 'left' });
    doc.text('Firma del Solicitante', { align: 'left' });
    doc.moveDown();
    
    doc.text('_________________________', { align: 'right' });
    doc.text('Firma del Director', { align: 'right' });
    
    doc.end();
    
    // Actualizar ruta del archivo en la base de datos
    await pool.query('UPDATE solicitudes_retiro SET archivo_solicitud = ? WHERE id = ?', [filename, solicitud_id]);
    
  } catch (error) {
    console.error('Error generando PDF:', error);
  }
}

module.exports = router;