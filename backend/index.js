const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const pool = require('./microservices/academia/config');
const whatsappRoutes = require('./microservices/academia/whatsappRoutes');
const aiAdminRoutes = require('./microservices/academia/ai-admin-routes');
const notificacionesRoutes = require('./microservices/academia/notificaciones-routes');
const documentosRoutes = require('./microservices/academia/documentosRoutes');
const { configurarRutasUsuarios } = require('./microservices/academia/Usuarios');
const { configurarRutasEstudiantes } = require('./microservices/academia/Estudiantes');
const { configurarRutasGestionAcademica } = require('./microservices/academia/GestionAcademico');
const reporteInscripcionRoutes = require('./microservices/academia/ReporteInscripcion');

const app = express();
app.use(cors());
app.use(express.json());
const { authMiddleware } = require('./middleware/auth');

// Rutas de WhatsApp
app.use('/api/whatsapp', whatsappRoutes);
// Ruta de chat IA para panel de administración (ahora en Node.js con Gemini)
app.use('/api/ai-admin', aiAdminRoutes);
// Rutas de notificaciones automáticas y manuales
app.use('/api/notificaciones', notificacionesRoutes);
// Rutas de gestión de documentos del agente inteligente
app.use('/api/documentos-agente', documentosRoutes);

// Configurar rutas de usuarios y autenticación
configurarRutasUsuarios(app, pool, authMiddleware, jwt);

// Configurar rutas de estudiantes e inscripciones
configurarRutasEstudiantes(app, pool, authMiddleware);

// Configurar rutas de gestión académica
configurarRutasGestionAcademica(app, pool, authMiddleware);

// Configurar rutas de reportes de inscripción
reporteInscripcionRoutes(app, authMiddleware);

// Configurar rutas de reportes de pagos (solo lectura para Admin/Director)
const { configurarRutasReportes } = require('./microservices/pagos/reportes');
configurarRutasReportes(app, pool, authMiddleware);

// Configurar rutas de dashboard de pagos (solo lectura para Admin/Director)
const { configurarRutasDashboardPagos } = require('./microservices/pagos/dashboardPagos');
configurarRutasDashboardPagos(app, pool, authMiddleware);

// Configurar rutas de ingresos académicos (solo lectura para Admin/Director)
const { configurarRutasIngresosAcademicos } = require('./microservices/pagos/ingresosAcademicos');
configurarRutasIngresosAcademicos(app, pool, authMiddleware);

// Configurar rutas de análisis autónomo del agente inteligente
const analisisAutonomoRoutes = require('./microservices/academia/analisisAutonomoRoutes');
app.use('/api/analisis-autonomo', analisisAutonomoRoutes);

// Endpoint para obtener becas
app.get('/api/becas', authMiddleware, async (req, res) => {
  try {
    const [becas] = await pool.execute('SELECT * FROM becas ORDER BY descripcion');
    res.json(becas);
  } catch (error) {
    // Log silenciado - solo respuesta HTTP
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
        servicio: 'backend-principal',
        puerto: process.env.PORT || 3001,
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
    // Log silenciado - solo respuesta HTTP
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
        'ECONNREFUSED': 'Verifica que MySQL esté ejecutándose',
        'ER_ACCESS_DENIED_ERROR': 'Verifica las credenciales de la base de datos',
        'ER_BAD_DB_ERROR': 'Verifica que la base de datos exista',
        'ENOTFOUND': 'Verifica la dirección del host de la base de datos'
      }[error.code] || 'Revisa la configuración de la base de datos'
    });
  }
});


const PORT = process.env.PORT || 3001;

// Función para verificar la conexión a la base de datos
async function verificarConexionBD() {
  const maxReintentos = 3;
  const tiempoEspera = 2000; // 2 segundos entre reintentos
  
  for (let intento = 1; intento <= maxReintentos; intento++) {
    try {
      // Intentar una consulta real para verificar la conexión
      const [result] = await pool.query('SELECT 1 as test, NOW() as timestamp, DATABASE() as database_name, VERSION() as mysql_version');
      
      if (result && result.length > 0) {
        console.log('✅ Conexión a la base de datos exitosa');
        return true;
      } else {
        throw new Error('La consulta no devolvió resultados esperados');
      }
    } catch (error) {
      if (intento < maxReintentos) {
        await new Promise(resolve => setTimeout(resolve, tiempoEspera));
      }
    }
  }
  
  console.error('❌ Error de conexión a la base de datos');
  return false;
}


async function iniciarServidor() {
  try {
    // Verificar conexión a la base de datos antes de iniciar el servidor
    const conexionExitosa = await verificarConexionBD();
    
    if (!conexionExitosa) {
      // Log silenciado para errores críticos
      process.exit(1);
      return;
    }
    
    // Si la conexión es exitosa, iniciar el servidor
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ Servidor Backend Principal escuchando en puerto: ${PORT}`);
      console.log(`📍 URL local: http://localhost:${PORT}`);
      console.log(`🔐 Servicio: Backend Principal (Admin/Secretaria/Director)`);
    });
    
    // Manejar errores del servidor
    server.on('error', (error) => {
      // Log silenciado - solo cerrar proceso
      process.exit(1);
    });
    
    // Manejar cierre graceful del servidor
    const gracefulShutdown = async (signal) => {
      // Log silenciado
      server.close(async () => {
        try {
          await pool.end();
        } catch (error) {
          // Log silenciado
        }
        process.exit(0);
      });
      
      // Forzar cierre después de 10 segundos
      setTimeout(() => {
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    
    // Manejar errores no capturados (silenciado)
    process.on('uncaughtException', (error) => {
      gracefulShutdown('uncaughtException');
    });
    
    process.on('unhandledRejection', (reason, promise) => {
      // No cerrar el servidor para errores no críticos
      const errorMessage = reason?.message || String(reason);
      const errorCode = reason?.code;
      
      // Errores que no deberían cerrar el servidor
      const nonCriticalErrors = [
        'EBUSY',
        'resource busy',
        'locked',
        'Timeout',
        'ENOENT' // Archivo no encontrado
      ];
      
      const isNonCritical = nonCriticalErrors.some(err => 
        errorMessage.includes(err) || errorCode === err
      );
      
      if (isNonCritical) {
        return; // No cerrar el servidor
      }
      
      // Solo cerrar en casos realmente críticos
      if (errorMessage.includes('FATAL') || errorMessage.includes('CRITICAL')) {
        gracefulShutdown('unhandledRejection');
      }
    });
    
  } catch (error) {
    // Log silenciado para errores fatales
    process.exit(1);
  }
}

// Solo iniciar el servidor si este archivo se ejecuta directamente
if (require.main === module) {
  iniciarServidor();
}

// Exportar la app para uso en otros archivos
module.exports = app;

