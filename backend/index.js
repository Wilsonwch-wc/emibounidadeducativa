const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const pool = require('./microservices/common/config');
const whatsappRoutes = require('./microservices/whatsapp/whatsappRoutes');
const uploadRoutes = require('./microservices/productos/uploadRoutes');
const comprobantesRoutes = require('./microservices/inscripciones/comprobantesRoutes');

const { configurarRutasProductos } = require('./microservices/productos/GestionProductos');
const { configurarRutasUsuarios } = require('./microservices/academia/Usuarios');
const { configurarRutasEstudiantes } = require('./microservices/inscripciones/Estudiantes');
const { configurarRutasGestionAcademica } = require('./microservices/academia/GestionAcademico');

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
    const dir = path.join(__dirname, 'microservices/productos/uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = file.fieldname + '-' + Date.now() + ext;
    cb(null, name);
  }
});

const upload = multer({ storage });

// Servir archivos estáticos desde la carpeta uploads
app.use('/uploads', express.static(path.join(__dirname, 'microservices/productos/uploads')));

// Rutas de WhatsApp
app.use('/api/whatsapp', whatsappRoutes);

// Rutas de upload
app.use('/api/upload', uploadRoutes);

// Rutas de comprobantes
app.use('/api/comprobantes', comprobantesRoutes);



// Configurar rutas de gestión de productos
configurarRutasProductos(app, pool, authMiddleware);

// Configurar rutas de usuarios y autenticación
configurarRutasUsuarios(app, pool, authMiddleware, jwt);

// Configurar rutas de estudiantes e inscripciones
configurarRutasEstudiantes(app, pool, authMiddleware);

// Configurar rutas de gestión académica
configurarRutasGestionAcademica(app, pool, authMiddleware);

// Endpoint para obtener becas
app.get('/api/becas', authMiddleware, async (req, res) => {
  try {
    const [becas] = await pool.execute('SELECT * FROM becas ORDER BY descripcion');
    res.json(becas);
  } catch (error) {
    console.error('Error al obtener becas:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Clave secreta para JWT
const JWT_SECRET = process.env.JWT_SECRET || 'tu_clave_secreta_super_segura_2024';

app.get('/api/ping', async (req, res) => {
  try {
    const startTime = Date.now();
    
    // Realizar una consulta más completa para verificar el estado
    const [result] = await pool.query(`
      SELECT 
        1 as test,
        NOW() as server_time,
        DATABASE() as database_name,
        VERSION() as mysql_version,
        @@global.max_connections as max_connections,
        (SELECT COUNT(*) FROM information_schema.processlist) as active_connections
    `);
    
    const responseTime = Date.now() - startTime;
    
    if (result && result.length > 0) {
      const dbInfo = result[0];
      res.json({ 
        ok: true, 
        message: 'Conexión a la base de datos exitosa',
        timestamp: new Date().toISOString(),
        response_time_ms: responseTime,
        database_info: {
          name: dbInfo.database_name,
          mysql_version: dbInfo.mysql_version,
          server_time: dbInfo.server_time,
          max_connections: dbInfo.max_connections,
          active_connections: dbInfo.active_connections
        },
        server_info: {
          node_version: process.version,
          platform: process.platform,
          uptime_seconds: Math.floor(process.uptime()),
          memory_usage: {
            rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB',
            heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
            heap_total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
          }
        }
      });
    } else {
      throw new Error('La consulta no devolvió resultados esperados');
    }
  } catch (error) {
    console.error('Error en /api/ping:', error);
    res.status(500).json({ 
      ok: false, 
      message: 'Error de conexión a la base de datos',
      timestamp: new Date().toISOString(),
      error: {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message,
        type: error.constructor.name
      },
      suggestions: {
        'ECONNREFUSED': 'Verifica que MySQL esté ejecutándose en XAMPP',
        'ER_ACCESS_DENIED_ERROR': 'Verifica las credenciales de la base de datos',
        'ER_BAD_DB_ERROR': 'Verifica que la base de datos exista',
        'ENOTFOUND': 'Verifica la dirección del host de la base de datos'
      }[error.code] || 'Revisa la configuración de la base de datos'
    });
  }
});

// Los endpoints de usuarios, autenticación y roles han sido movidos al módulo Usuarios.js
// Los endpoints de estudiantes, inscripciones, compromisos económicos, pagos y reportes han sido movidos al módulo Estudiantes.js
// Los endpoints de gestión académica (becas, niveles, cursos, bloques, asignaciones) han sido movidos al módulo GestionAcademico.js

const PORT = process.env.PORT || 3001;

// Función para verificar la conexión a la base de datos
async function verificarConexionBD() {
  const maxReintentos = 3;
  const tiempoEspera = 2000; // 2 segundos entre reintentos
  
  for (let intento = 1; intento <= maxReintentos; intento++) {
    try {
      console.log(`🔍 Verificando conexión a la base de datos... (Intento ${intento}/${maxReintentos})`);
      
      // Intentar una consulta real para verificar la conexión
      const [result] = await pool.query('SELECT 1 as test, NOW() as timestamp, DATABASE() as database_name, VERSION() as mysql_version');
      
      if (result && result.length > 0) {
        console.log('✅ Conexión a la base de datos exitosa');
        console.log(`📊 Base de datos: ${result[0].database_name}`);
        console.log(`🗄️  MySQL versión: ${result[0].mysql_version}`);
        console.log(`⏰ Timestamp del servidor: ${result[0].timestamp}`);
        return true;
      } else {
        throw new Error('La consulta no devolvió resultados esperados');
      }
    } catch (error) {
      console.error(`❌ Error de conexión a la base de datos (Intento ${intento}/${maxReintentos}):`);
      console.error(`   Tipo: ${error.code || 'UNKNOWN_ERROR'}`);
      console.error(`   Mensaje: ${error.message}`);
      
      if (error.code === 'ECONNREFUSED') {
        console.error('   💡 Solución: Verifica que MySQL esté ejecutándose en XAMPP');
      } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        console.error('   💡 Solución: Verifica las credenciales de la base de datos');
      } else if (error.code === 'ER_BAD_DB_ERROR') {
        console.error('   💡 Solución: Verifica que la base de datos exista');
      } else if (error.code === 'ENOTFOUND') {
        console.error('   💡 Solución: Verifica la dirección del host de la base de datos');
      }
      
      // Si no es el último intento, esperar antes del siguiente
      if (intento < maxReintentos) {
        console.log(`⏳ Esperando ${tiempoEspera/1000} segundos antes del siguiente intento...`);
        await new Promise(resolve => setTimeout(resolve, tiempoEspera));
      }
    }
  }
  
  console.error('❌ Se agotaron todos los intentos de conexión a la base de datos');
  return false;
}

// Función para iniciar el servidor con verificación de BD
async function iniciarServidor() {
  try {
    console.log('🚀 Iniciando servidor backend...');
    console.log(`🔧 Entorno: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📦 Node.js versión: ${process.version}`);
    
    // Verificar conexión a la base de datos antes de iniciar el servidor
    const conexionExitosa = await verificarConexionBD();
    
    if (!conexionExitosa) {
      console.error('❌ FALLO CRÍTICO: No se puede iniciar el servidor sin conexión a la base de datos');
      console.error('   📋 Checklist de verificación:');
      console.error('   1. ¿Está XAMPP ejecutándose?');
      console.error('   2. ¿Está el servicio MySQL activo en XAMPP?');
      console.error('   3. ¿Son correctas las credenciales en el archivo .env?');
      console.error('   4. ¿Existe la base de datos especificada?');
      console.error('');
      console.error('🛑 DETENIENDO PROCESO DEL SERVIDOR...');
      
      // Forzar salida del proceso con código de error
      setTimeout(() => {
        process.exit(1);
      }, 1000);
      return;
    }
    
    // Si la conexión es exitosa, iniciar el servidor
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log('');
      console.log('🎉 ¡SERVIDOR INICIADO EXITOSAMENTE!');
      console.log('═══════════════════════════════════════');
      console.log(`🌐 Servidor backend escuchando en puerto: ${PORT}`);
      console.log(`📍 URL local: http://localhost:${PORT}`);
      console.log(`🔗 Health Check: http://localhost:${PORT}/api/ping`);
      console.log(`📊 Base de datos: Conectada y verificada`);
      console.log('═══════════════════════════════════════');
      console.log('📝 Logs del servidor:');
    });
    
    // Manejar errores del servidor
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Error: El puerto ${PORT} ya está en uso`);
        console.error('   💡 Solución: Cambia el puerto en el archivo .env o detén el proceso que usa este puerto');
      } else {
        console.error('❌ Error del servidor:', error.message);
      }
      process.exit(1);
    });
    
    // Manejar cierre graceful del servidor
    const gracefulShutdown = async (signal) => {
      console.log(`\n🛑 Señal ${signal} recibida. Cerrando servidor gracefully...`);
      
      server.close(async () => {
        console.log('🔌 Servidor HTTP cerrado');
        
        try {
          await pool.end();
          console.log('✅ Conexiones de base de datos cerradas');
        } catch (error) {
          console.error('❌ Error al cerrar conexiones de BD:', error.message);
        }
        
        console.log('👋 Servidor cerrado completamente');
        process.exit(0);
      });
      
      // Forzar cierre después de 10 segundos
      setTimeout(() => {
        console.error('❌ Forzando cierre del servidor...');
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    
    // Manejar errores no capturados
    process.on('uncaughtException', (error) => {
      console.error('❌ Error no capturado:', error);
      gracefulShutdown('uncaughtException');
    });
    
    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Promesa rechazada no manejada:', reason);
      gracefulShutdown('unhandledRejection');
    });
    
  } catch (error) {
    console.error('❌ ERROR FATAL al iniciar el servidor:', error.message);
    console.error('🛑 DETENIENDO PROCESO...');
    process.exit(1);
  }
}

// Solo iniciar el servidor si este archivo se ejecuta directamente
if (require.main === module) {
  // Verificar argumentos de línea de comandos
  const args = process.argv.slice(2);
  
  if (args.includes('--test-connection') || args.includes('-t')) {
    // Solo verificar conexión sin iniciar servidor
    console.log('🔍 MODO: Solo verificación de conexión');
    verificarConexionBD()
      .then(success => {
        if (success) {
          console.log('✅ Conexión verificada exitosamente');
          process.exit(0);
        } else {
          console.log('❌ Fallo en la verificación de conexión');
          process.exit(1);
        }
      })
      .catch(error => {
        console.error('❌ Error en verificación:', error.message);
        process.exit(1);
      });
  } else {
    // Iniciar servidor normalmente
    iniciarServidor();
  }
}

// Exportar la app para uso en otros archivos
module.exports = app;

