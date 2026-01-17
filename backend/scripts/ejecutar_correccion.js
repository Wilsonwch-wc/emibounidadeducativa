// ===== SCRIPT PARA CORREGIR TABLAS DE ANÁLISIS AUTÓNOMO =====
// Ejecutar con: node backend/scripts/ejecutar_correccion.js

const pool = require('../microservices/academia/config');

async function corregirTablas() {
  console.log('🔧 Iniciando corrección de tablas...\n');

  try {
    // 1. Agregar datos_adicionales a alertas_sistema
    console.log('1️⃣ Agregando columna datos_adicionales a alertas_sistema...');
    try {
      await pool.query(`
        ALTER TABLE alertas_sistema 
        ADD COLUMN datos_adicionales json DEFAULT NULL
      `);
      console.log('   ✅ Columna datos_adicionales agregada\n');
    } catch (error) {
      if (error.code === 'ER_DUP_FIELDNAME') {
        console.log('   ℹ️ Columna datos_adicionales ya existe\n');
      } else {
        throw error;
      }
    }

    // 2. Agregar nivel_riesgo a analisis_desercion
    console.log('2️⃣ Agregando columna nivel_riesgo a analisis_desercion...');
    try {
      await pool.query(`
        ALTER TABLE analisis_desercion 
        ADD COLUMN nivel_riesgo enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'bajo' AFTER score_riesgo
      `);
      console.log('   ✅ Columna nivel_riesgo agregada\n');
    } catch (error) {
      if (error.code === 'ER_DUP_FIELDNAME') {
        console.log('   ℹ️ Columna nivel_riesgo ya existe\n');
      } else {
        throw error;
      }
    }

    // 3. Agregar índice único
    console.log('3️⃣ Agregando índice único idx_estudiante_unico...');
    try {
      await pool.query(`
        ALTER TABLE analisis_desercion 
        ADD UNIQUE KEY idx_estudiante_unico (estudiante_id)
      `);
      console.log('   ✅ Índice único agregado\n');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('   ℹ️ Índice único ya existe\n');
      } else {
        throw error;
      }
    }

    // Verificar que todo esté correcto
    console.log('4️⃣ Verificando correcciones...');
    const [columnasAlertas] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'alertas_sistema'
        AND COLUMN_NAME = 'datos_adicionales'
    `);
    
    const [columnasAnalisis] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'analisis_desercion'
        AND COLUMN_NAME = 'nivel_riesgo'
    `);

    const [indices] = await pool.query(`
      SELECT INDEX_NAME 
      FROM information_schema.STATISTICS 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'analisis_desercion'
        AND INDEX_NAME = 'idx_estudiante_unico'
        AND NON_UNIQUE = 0
    `);

    if (columnasAlertas.length > 0 && columnasAnalisis.length > 0 && indices.length > 0) {
      console.log('   ✅ Todas las correcciones aplicadas correctamente\n');
      console.log('✅ ¡Corrección completada exitosamente!\n');
      console.log('📝 Próximos pasos:');
      console.log('   1. Reinicia el servidor backend');
      console.log('   2. El análisis de deserción debería funcionar correctamente ahora\n');
    } else {
      console.log('   ⚠️ Algunas correcciones pueden no haberse aplicado completamente\n');
    }

  } catch (error) {
    console.error('❌ Error al corregir tablas:', error.message);
    console.error('   Código:', error.code);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Ejecutar corrección
corregirTablas().catch(error => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});

