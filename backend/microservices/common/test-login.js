require('dotenv').config();
const mysql = require('mysql2/promise');

async function testLogin() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'iasit25_adminsinai25',
      password: process.env.DB_PASSWORD || 'wchencsist25Cb',
      database: process.env.DB_NAME || 'iasit25_unidadsinaimonte',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    const usuario = 'wilson';
    const password = '123123';

    console.log('🔍 Probando login con:', { usuario, password });

    const [rows] = await pool.query(`
      SELECT u.id, u.usuario, u.nombre_completo AS nombre, u.rol_id, r.nombre AS rol
      FROM usuarios u
      LEFT JOIN roles r ON u.rol_id = r.id
      WHERE u.usuario = ? AND u.password = ?
    `, [usuario, password]);

    console.log('📊 Resultado de la consulta:', rows);

    if (rows.length === 0) {
      console.log('❌ Credenciales incorrectas');
      return;
    }

    const user = rows[0];
    console.log('👤 Usuario encontrado:', user);

    // Verificar que el usuario sea administrador, director o tienda (rol_id = 1, 2, 3)
    if (user.rol_id !== 1 && user.rol_id !== 2 && user.rol_id !== 3) {
      console.log('❌ No tienes permisos para acceder al sistema');
      console.log('🔑 Rol ID:', user.rol_id);
      return;
    }

    console.log('✅ Login exitoso');
    console.log('👤 Usuario:', user.usuario);
    console.log('🎭 Rol:', user.rol);
    console.log('🔑 Rol ID:', user.rol_id);

    await pool.end();
  } catch (error) {
    console.error('💥 Error:', error.message);
  }
}

testLogin();