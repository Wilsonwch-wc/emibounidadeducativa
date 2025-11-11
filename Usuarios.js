const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 10;

// Clave secreta para JWT
const JWT_SECRET = process.env.JWT_SECRET || 'mi_clave_secreta_super_segura_2025';

// Función para configurar las rutas de gestión de usuarios
function configurarRutasUsuarios(app, pool, authMiddleware) {

  // Ruta de Login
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
        WHERE u.usuario = ?`, [usuario]);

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

      // Verificación de roles permitidos
      const allowedRoles = ['Administrador', 'Director', 'Secretaria', 'Cajero'];
      if (!allowedRoles.includes(user.rol)) {
        return res.status(403).json({ 
          ok: false, 
          message: 'No tienes permisos para acceder al sistema' 
        });
      }

      // Generación del token JWT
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
      res.status(500).json({ 
        ok: false, 
        message: 'Error en el servidor', 
        error: error.message 
      });
    }
  });

  // Verificar token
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

      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Verificar que el usuario aún existe
        const [rows] = await pool.query(`
          SELECT u.id, u.usuario, u.nombre_completo AS nombre, u.correo, u.rol_id, r.nombre AS rol
          FROM usuarios u
          LEFT JOIN roles r ON u.rol_id = r.id
          WHERE u.id = ?`, [decoded.id]);

        if (rows.length === 0) {
          return res.status(401).json({
            ok: false,
            message: 'Usuario no encontrado'
          });
        }

        const user = rows[0];
        res.json({
          ok: true,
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
      } catch (jwtError) {
        return res.status(401).json({
          ok: false,
          message: 'Token inválido'
        });
      }
    } catch (error) {
      res.status(500).json({
        ok: false,
        message: 'Error en el servidor',
        error: error.message
      });
    }
  });

  // Endpoint de perfil para obtener la información del usuario
  app.get('/api/auth/perfil', authMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT u.id, u.usuario, u.nombre_completo, u.correo, u.rol_id, r.nombre AS rol
        FROM usuarios u
        LEFT JOIN roles r ON u.rol_id = r.id
        WHERE u.id = ?`, [req.user.id]);

      if (rows.length === 0) {
        return res.status(404).json({ 
          ok: false, 
          message: 'Usuario no encontrado' 
        });
      }

      res.json({ 
        ok: true,
        user: rows[0]
      });
    } catch (error) {
      res.status(500).json({ 
        ok: false, 
        message: 'Error al obtener perfil', 
        error: error.message 
      });
    }
  });

  // Rutas protegidas para la gestión de usuarios (como se mostró previamente)
  // Las rutas de gestión de usuarios requerirán que se pase el `authMiddleware` antes de ejecutar las operaciones

  // Otros endpoints...

}

module.exports = { configurarRutasUsuarios };
