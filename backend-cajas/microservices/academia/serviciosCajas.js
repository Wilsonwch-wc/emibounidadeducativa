// ===== GESTIÓN DE SERVICIOS (Solo lectura para Cajas) =====

function configurarRutasServiciosCajas(app, pool, authMiddleware) {
  // Listar servicios (solo lectura)
  app.get('/api/servicios', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT id, descripcion FROM servicios ORDER BY descripcion');
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener servicios:', error);
      res.status(500).json({ ok: false, message: 'Error al obtener servicios', error: error.message });
    }
  });

  console.log('✅ Rutas de Servicios (Cajas) configuradas correctamente');
}

module.exports = { configurarRutasServiciosCajas };

