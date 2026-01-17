/**
 * Script para ejecutar datos de prueba en la base de datos
 * Uso: node scripts/ejecutar_datos_prueba.js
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

async function ejecutarDatosPrueba() {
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
    const sqlPath = path.join(__dirname, 'insertar_datos_prueba.sql');
    console.log(`📖 Leyendo archivo: ${sqlPath}`);
    
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`El archivo ${sqlPath} no existe`);
    }
    
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('📝 Archivo SQL leído correctamente');
    
    // Ejecutar todo el SQL de una vez (permite variables SET)
    console.log('📊 Ejecutando script SQL completo...');
    console.log('');
    
    let ejecutados = 0;
    let errores = 0;
    
    try {
      // Ejecutar todo el SQL como múltiples statements
      const results = await connection.query(sql);
      
      // Si hay resultados (último SELECT), mostrarlos
      if (Array.isArray(results) && results.length > 0) {
        const ultimoResultado = results[results.length - 1];
        if (Array.isArray(ultimoResultado) && ultimoResultado.length > 0) {
          const datos = ultimoResultado[0];
          if (Array.isArray(datos) && datos.length > 0 && typeof datos[0] === 'object') {
            console.log('📋 Resultado final:');
            console.table(datos);
          }
        }
      }
      
      ejecutados = 1; // Se ejecutó todo el script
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
          const [results] = await connection.query(statement);
          
          // Si el statement es un SELECT, mostrar resultados
          if (statement.trim().toUpperCase().startsWith('SELECT')) {
            console.log('📋 Resultado del SELECT:');
            console.table(results);
          } else {
            ejecutados++;
            if (ejecutados % 10 === 0) {
              process.stdout.write(`\r⏳ Procesando... ${ejecutados} statements ejecutados`);
            }
          }
        } catch (error) {
          // Algunos errores son esperados
          if (error.code === 'ER_DUP_ENTRY' || 
              error.message.includes('Unknown column') ||
              error.message.includes('already exists') ||
              error.message.includes('Duplicate entry')) {
            // Ignorar errores esperados
            continue;
          }
          
          errores++;
          if (errores < 5) { // Solo mostrar los primeros 5 errores
            console.error(`\n⚠️ Advertencia en statement ${i + 1}: ${error.message.substring(0, 80)}`);
          }
        }
      }
    }
    
    console.log('\n');
    console.log('✅ Proceso completado');
    if (ejecutados > 0) {
      console.log(`   ✓ Script ejecutado correctamente`);
    }
    if (errores > 0) {
      console.log(`   ⚠️ Errores: ${errores}`);
    }
    
    // Verificar datos insertados
    console.log('\n📊 Verificando datos insertados...');
    
    const [estudiantes] = await connection.query('SELECT COUNT(*) as total FROM estudiantes');
    const [inscripciones] = await connection.query('SELECT COUNT(*) as total FROM inscripciones');
    const [compromisos] = await connection.query('SELECT COUNT(*) as total FROM compromiso_economico');
    const [pagosMensuales] = await connection.query('SELECT COUNT(*) as total FROM pagos_mensuales');
    const [pagosRealizados] = await connection.query('SELECT COUNT(*) as total FROM pagos_realizados');
    const [becas] = await connection.query('SELECT COUNT(*) as total FROM becas');
    
    console.log(`   📚 Estudiantes: ${estudiantes[0].total}`);
    console.log(`   📝 Inscripciones: ${inscripciones[0].total}`);
    console.log(`   💰 Compromisos económicos: ${compromisos[0].total}`);
    console.log(`   📅 Pagos mensuales: ${pagosMensuales[0].total}`);
    console.log(`   💵 Pagos realizados: ${pagosRealizados[0].total}`);
    console.log(`   🎓 Becas: ${becas[0].total}`);
    
    // Mostrar algunos estudiantes de ejemplo
    console.log('\n👥 Algunos estudiantes insertados:');
    const [estudiantesEjemplo] = await connection.query(`
      SELECT id, nombre, apellido_paterno, apellido_materno, codigo_estudiante 
      FROM estudiantes 
      ORDER BY id DESC 
      LIMIT 5
    `);
    console.table(estudiantesEjemplo);
    
    console.log('\n✨ ¡Datos de prueba insertados correctamente!');
    console.log('💡 Ahora puedes probar el agente inteligente con preguntas como:');
    console.log('   - "¿Cuántos estudiantes hay?"');
    console.log('   - "¿Cuáles son los pagos de María González?"');
    console.log('   - "¿Qué estudiantes tienen deudas?"');
    console.log('   - "¿Cuántas becas hay disponibles?"');
    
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
  ejecutarDatosPrueba()
    .then(() => {
      console.log('\n✅ Script finalizado exitosamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Error fatal:', error);
      process.exit(1);
    });
}

module.exports = { ejecutarDatosPrueba };

