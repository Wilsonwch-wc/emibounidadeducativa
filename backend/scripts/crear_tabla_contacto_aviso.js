/**
 * Script para crear la tabla contacto_aviso
 * Uso: node backend/scripts/crear_tabla_contacto_aviso.js
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

// Configuración de base de datos
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || 'root';
const DB_NAME = process.env.DB_NAME || 'unidad_educativa';
const DB_PORT = process.env.DB_PORT || 3306;

async function crearTablaContactoAviso() {
  let connection;
  
  try {
    console.log('🔌 Conectando a la base de datos...');
    connection = await mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      port: DB_PORT,
      multipleStatements: true // Permitir múltiples statements
    });
    
    console.log('✅ Conexión establecida');
    
    // Leer el archivo SQL
    const sqlPath = path.join(__dirname, '..', 'microservices', 'academia', 'crear_tabla_contacto_aviso.sql');
    console.log(`📖 Leyendo archivo: ${sqlPath}`);
    
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`El archivo ${sqlPath} no existe`);
    }
    
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('📝 Archivo SQL leído correctamente');
    
    // Ejecutar el SQL
    console.log('📊 Ejecutando script SQL...');
    console.log('');
    
    try {
      // Ejecutar todo el SQL como múltiples statements
      await connection.query(sql);
      console.log('✅ Script SQL ejecutado correctamente');
    } catch (error) {
      // Si hay error, intentar ejecutar statement por statement
      console.log('⚠️ Error al ejecutar todo el script, intentando statement por statement...');
      console.log(`   Error: ${error.message.substring(0, 100)}`);
      
      // Dividir el SQL en statements individuales
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--') && !s.match(/^\/\*/));
      
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i];
        
        // Saltar statements vacíos o solo con comentarios
        if (!statement || statement.length < 10) {
          continue;
        }
        
        try {
          // Ejecutar cada statement
          await connection.query(statement);
          console.log(`✅ Statement ${i + 1} ejecutado correctamente`);
        } catch (error) {
          // Algunos errores son esperados (tabla ya existe, índice ya existe, etc.)
          if (error.code === 'ER_DUP_ENTRY' || 
              error.message.includes('already exists') ||
              error.message.includes('Duplicate entry') ||
              error.message.includes('Duplicate key name')) {
            console.log(`ℹ️ Statement ${i + 1}: ${error.message.substring(0, 80)}`);
            continue;
          }
          
          throw error;
        }
      }
    }
    
    // Verificar que la tabla se creó correctamente
    console.log('\n📊 Verificando creación de tabla...');
    
    const [tablas] = await connection.query(`
      SELECT TABLE_NAME, TABLE_COMMENT
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'contacto_aviso'
    `);
    
    if (tablas.length > 0) {
      console.log('✅ Tabla contacto_aviso creada correctamente');
      console.log(`   Comentario: ${tablas[0].TABLE_COMMENT || 'Sin comentario'}`);
    } else {
      throw new Error('La tabla contacto_aviso no se creó');
    }
    
    // Verificar estructura de la tabla
    const [columnas] = await connection.query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'contacto_aviso'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('\n📋 Estructura de la tabla:');
    console.table(columnas.map(col => ({
      Columna: col.COLUMN_NAME,
      Tipo: col.DATA_TYPE,
      Nulo: col.IS_NULLABLE,
      Default: col.COLUMN_DEFAULT || '',
      Comentario: col.COLUMN_COMMENT || ''
    })));
    
    // Verificar índices
    const [indices] = await connection.query(`
      SELECT INDEX_NAME, COLUMN_NAME, NON_UNIQUE
      FROM information_schema.STATISTICS 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'contacto_aviso'
      ORDER BY INDEX_NAME, SEQ_IN_INDEX
    `);
    
    console.log('\n🔍 Índices creados:');
    console.table(indices.map(idx => ({
      Índice: idx.INDEX_NAME,
      Columna: idx.COLUMN_NAME,
      'No único': idx.NON_UNIQUE === 1 ? 'Sí' : 'No'
    })));
    
    console.log('\n✨ ¡Tabla contacto_aviso creada exitosamente!');
    
  } catch (error) {
    console.error('\n❌ Error al ejecutar el script:');
    console.error(error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Conexión cerrada');
    }
  }
}

// Ejecutar el script
if (require.main === module) {
  crearTablaContactoAviso()
    .then(() => {
      console.log('\n✅ Script finalizado exitosamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Error fatal:', error);
      process.exit(1);
    });
}

module.exports = { crearTablaContactoAviso };
