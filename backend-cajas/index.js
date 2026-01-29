const express = require('express');
const cors = require('cors');
const pool = require('./microservices/academia/config');
const comprobantesRoutes = require('./microservices/pagos/comprobantesRoutes');
const ocrComprobantesRoutes = require('./microservices/pagos/ocrComprobantesRoutes');
const { configurarRutasCompromisoEconomico } = require('./microservices/pagos/compromisoEconomico');
const { configurarRutasIngresosAcademicos } = require('./microservices/pagos/ingresosAcademicos');
const { configurarRutasReportes } = require('./microservices/pagos/reportes');
const { configurarRutasDashboardPagos } = require('./microservices/pagos/dashboardPagos');
const { configurarRutasEstudiantesCajas } = require('./microservices/academia/estudiantesCajas');
const { configurarRutasServiciosCajas } = require('./microservices/academia/serviciosCajas');
const { configurarRutasUsuariosCajas } = require('./microservices/academia/usuariosCajas');

const app = express();
app.use(cors());
app.use(express.json());
const { authMiddleware } = require('./middleware/auth');

// Rutas de comprobantes
app.use('/api/comprobantes', comprobantesRoutes);
// Rutas de comprobantes OCR para cajero
app.use('/api/ocr-comprobantes', ocrComprobantesRoutes);

// Configurar rutas de autenticación (solo login)
configurarRutasUsuariosCajas(app, pool);

// Configurar rutas de estudiantes (solo las necesarias para cajas)
configurarRutasEstudiantesCajas(app, pool, authMiddleware);

// Configurar rutas de servicios (solo lectura)
configurarRutasServiciosCajas(app, pool, authMiddleware);

// Endpoint para obtener becas (necesario para compromiso económico)
app.get('/api/becas', authMiddleware, async (req, res) => {
  try {
    const [becas] = await pool.execute('SELECT * FROM becas ORDER BY descripcion');
    res.json(becas);
  } catch (error) {
    console.error('Error al obtener becas:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Endpoint para obtener niveles (necesario para compromiso económico)
app.get('/api/niveles', authMiddleware, async (req, res) => {
  try {
    const [niveles] = await pool.execute('SELECT * FROM nivel ORDER BY nombre');
    res.json(niveles);
  } catch (error) {
    console.error('Error al obtener niveles:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Configurar rutas de compromiso económico
configurarRutasCompromisoEconomico(app, pool, authMiddleware);

// Configurar rutas de ingresos académicos
configurarRutasIngresosAcademicos(app, pool);

// Configurar rutas de reportes
configurarRutasReportes(app, pool, authMiddleware);

// Configurar rutas avanzadas para dashboard de pagos
configurarRutasDashboardPagos(app, pool, authMiddleware);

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
        servicio: 'backend-cajas',
        puerto: process.env.PORT || 3002,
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
      servicio: 'backend-cajas',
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


const PORT = process.env.PORT || 3002;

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
      console.error('❌ FALLO CRÍTICO: No se puede iniciar el servidor sin conexión a la base de datos');
      process.exit(1);
      return;
    }
    
    // Si la conexión es exitosa, iniciar el servidor
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ Servidor Backend Cajas escuchando en puerto: ${PORT}`);
      console.log(`📍 URL local: http://localhost:${PORT}`);
      console.log(`🔐 Servicio: Backend Cajas (Microservicio)`);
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
        
        console.log('👋 Servidor Backend Cajas cerrado completamente');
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
  iniciarServidor();
}

// Exportar la app para uso en otros archivos
module.exports = app;

