#!/usr/bin/env node

/**
 * Script de prueba de conexión a la base de datos
 * Uso: node test-connection.js
 * 
 * Este script verifica la conexión a la base de datos sin iniciar el servidor
 * Útil para:
 * - Verificar configuración antes del despliegue
 * - Scripts de CI/CD
 * - Diagnóstico de problemas de conexión
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

// Configuración de la base de datos
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'iasit25_adminsinai25',
  password: process.env.DB_PASSWORD || 'wchencsist25Cb',
  database: process.env.DB_NAME || 'iasit25_unidadsinaimonte',
  port: process.env.DB_PORT || 3306,
  acquireTimeout: 10000,
  timeout: 10000,
  reconnect: false
};

async function testDatabaseConnection() {
  let connection = null;
  
  try {
    console.log('🔍 PRUEBA DE CONEXIÓN A LA BASE DE DATOS');
    console.log('═══════════════════════════════════════════');
    console.log(`📍 Host: ${dbConfig.host}:${dbConfig.port}`);
    console.log(`👤 Usuario: ${dbConfig.user}`);
    console.log(`🗄️  Base de datos: ${dbConfig.database}`);
    console.log('');
    
    console.log('⏳ Intentando conectar...');
    
    // Crear conexión con timeout
    connection = await mysql.createConnection(dbConfig);
    
    console.log('✅ Conexión establecida exitosamente');
    
    // Realizar consultas de verificación
    console.log('🔍 Ejecutando consultas de verificación...');
    
    // 1. Verificar que la conexión funciona
    const [testResult] = await connection.execute('SELECT 1 as test');
    console.log('✅ Consulta básica: OK');
    
    // 2. Obtener información del servidor
    const [serverInfo] = await connection.execute(`
      SELECT 
        NOW() as server_time,
        DATABASE() as current_database,
        VERSION() as mysql_version,
        @@global.max_connections as max_connections,
        USER() as current_user
    `);
    
    const info = serverInfo[0];
    console.log('✅ Información del servidor obtenida:');
    console.log(`   📅 Tiempo del servidor: ${info.server_time}`);
    console.log(`   🗄️  Base de datos actual: ${info.current_database}`);
    console.log(`   📦 Versión MySQL: ${info.mysql_version}`);
    console.log(`   👤 Usuario actual: ${info.current_user}`);
    console.log(`   🔗 Conexiones máximas: ${info.max_connections}`);
    
    // 3. Verificar tablas principales (opcional)
    try {
      const [tables] = await connection.execute(`
        SELECT TABLE_NAME 
        FROM information_schema.TABLES 
        WHERE TABLE_SCHEMA = ? 
        ORDER BY TABLE_NAME
      `, [dbConfig.database]);
      
      console.log(`✅ Tablas encontradas: ${tables.length}`);
      if (tables.length > 0) {
        console.log('   📋 Algunas tablas:');
        tables.slice(0, 5).forEach(table => {
          console.log(`      - ${table.TABLE_NAME}`);
        });
        if (tables.length > 5) {
          console.log(`      ... y ${tables.length - 5} más`);
        }
      }
    } catch (tableError) {
      console.log('⚠️  No se pudieron listar las tablas (permisos limitados)');
    }
    
    console.log('');
    console.log('🎉 ¡PRUEBA DE CONEXIÓN EXITOSA!');
    console.log('═══════════════════════════════════════════');
    console.log('✅ La base de datos está lista para el servidor');
    
    return true;
    
  } catch (error) {
    console.log('');
    console.log('❌ ERROR EN LA CONEXIÓN');
    console.log('═══════════════════════════════════════════');
    console.log(`🚨 Tipo de error: ${error.code || 'UNKNOWN_ERROR'}`);
    console.log(`📝 Mensaje: ${error.message}`);
    
    // Diagnósticos específicos
    switch (error.code) {
      case 'ECONNREFUSED':
        console.log('');
        console.log('💡 SOLUCIÓN SUGERIDA:');
        console.log('   1. Verifica que XAMPP esté ejecutándose');
        console.log('   2. Inicia el servicio MySQL en XAMPP');
        console.log('   3. Verifica que el puerto 3306 esté disponible');
        break;
        
      case 'ER_ACCESS_DENIED_ERROR':
        console.log('');
        console.log('💡 SOLUCIÓN SUGERIDA:');
        console.log('   1. Verifica el usuario y contraseña en el archivo .env');
        console.log('   2. Asegúrate de que el usuario tenga permisos');
        console.log('   3. Prueba conectarte manualmente con phpMyAdmin');
        break;
        
      case 'ER_BAD_DB_ERROR':
        console.log('');
        console.log('💡 SOLUCIÓN SUGERIDA:');
        console.log(`   1. Crea la base de datos '${dbConfig.database}' en phpMyAdmin`);
        console.log('   2. Verifica que el nombre esté escrito correctamente');
        console.log('   3. Importa el archivo SQL si es necesario');
        break;
        
      case 'ENOTFOUND':
        console.log('');
        console.log('💡 SOLUCIÓN SUGERIDA:');
        console.log('   1. Verifica la dirección del host en el archivo .env');
        console.log('   2. Si usas un servidor remoto, verifica la conectividad');
        break;
        
      case 'ETIMEDOUT':
        console.log('');
        console.log('💡 SOLUCIÓN SUGERIDA:');
        console.log('   1. El servidor está tardando mucho en responder');
        console.log('   2. Verifica la conectividad de red');
        console.log('   3. Aumenta el timeout si es necesario');
        break;
        
      default:
        console.log('');
        console.log('💡 SOLUCIÓN GENERAL:');
        console.log('   1. Revisa la configuración en el archivo .env');
        console.log('   2. Verifica que todos los servicios estén activos');
        console.log('   3. Consulta los logs de MySQL para más detalles');
    }
    
    console.log('');
    console.log('📋 CONFIGURACIÓN ACTUAL:');
    console.log(`   Host: ${dbConfig.host}`);
    console.log(`   Puerto: ${dbConfig.port}`);
    console.log(`   Usuario: ${dbConfig.user}`);
    console.log(`   Base de datos: ${dbConfig.database}`);
    console.log(`   Contraseña: ${dbConfig.password ? '[CONFIGURADA]' : '[VACÍA]'}`);
    
    return false;
    
  } finally {
    if (connection) {
      try {
        await connection.end();
        console.log('🔌 Conexión cerrada');
      } catch (closeError) {
        console.log('⚠️  Error al cerrar conexión:', closeError.message);
      }
    }
  }
}

// Ejecutar la prueba si el script se ejecuta directamente
if (require.main === module) {
  testDatabaseConnection()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Error inesperado:', error);
      process.exit(1);
    });
}

module.exports = { testDatabaseConnection };