const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 10;

// Clave secreta para JWT
const JWT_SECRET = process.env.JWT_SECRET || 'tu_clave_secreta_super_segura_2024';

// Función para configurar las rutas de autenticación (solo login para cajas)
function configurarRutasUsuariosCajas(app, pool) {

  // ===== ENDPOINTS PARA AUTENTICACIÓN =====

  // Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { usuario, password } = req.body;
      if (!usuario || !password) {
        return res.status(400).json({ 
          ok: false, 
          message: 'Usuario y contraseña son requeridos' 
        });
      }
      const [rows] = await pool.query(`
        SELECT u.id, u.usuario, u.password, u.nombre_completo AS nombre, u.correo, u.rol_id, r.nombre AS rol
        FROM usuarios u
        LEFT JOIN roles r ON u.rol_id = r.id
        WHERE u.usuario = ?
      `, [usuario]);

      if (rows.length === 0) {
        return res.status(401).json({ 
          ok: false, 
          message: 'Credenciales incorrectas' 
        });
      }

      const user = rows[0];
      const passwordMatches = await bcrypt.compare(password, user.password);
      if (!passwordMatches) {
        return res.status(401).json({ ok: false, message: 'Credenciales incorrectas' });
      }

      // Verificar que el usuario tenga un rol permitido para acceder a cajas
      // Solo permitir Cajero
      const allowedRoles = ['Cajero'];
      if (!allowedRoles.includes(user.rol)) {
        return res.status(403).json({ 
          ok: false, 
          message: 'No tienes permisos para acceder al sistema de cajas' 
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

      res.json({
        ok: true,
        token,
        user: {
          id: user.id,
          usuario: user.usuario,
          nombre: user.nombre,
          nombre_completo: user.nombre,
          correo: user.correo,
          rol: user.rol,
          rol_id: user.rol_id
        }
      });
    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({ 
        ok: false, 
        message: 'Error interno del servidor', 
        error: error.message 
      });
    }
  });

  console.log('✅ Rutas de Autenticación (Cajas) configuradas correctamente');
}

module.exports = { configurarRutasUsuariosCajas };

