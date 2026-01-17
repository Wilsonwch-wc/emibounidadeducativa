// ===== SCRIPT DE PRUEBA PARA ANÁLISIS AUTÓNOMO =====
// Ejecutar con: node backend/scripts/test_analisis_autonomo.js

const AnalisisAutonomo = require('../microservices/academia/analisisAutonomo');
const pool = require('../microservices/academia/config');

async function testAnalisisAutonomo() {
  console.log('🧪 Iniciando pruebas del sistema de análisis autónomo...\n');

  try {
    // 1. Verificar conexión a base de datos
    console.log('1️⃣ Verificando conexión a base de datos...');
    const [test] = await pool.query('SELECT 1 as test');
    if (test.length > 0) {
      console.log('   ✅ Conexión a base de datos OK\n');
    } else {
      throw new Error('No se pudo conectar a la base de datos');
    }

    // 2. Verificar que las tablas existan
    console.log('2️⃣ Verificando existencia de tablas...');
    const tablas = [
      'alertas_sistema',
      'sugerencias_becas',
      'recordatorios_inscripcion',
      'analisis_desercion',
      'reportes_automaticos',
      'notificaciones_enviadas'
    ];

    for (const tabla of tablas) {
      const [result] = await pool.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE() 
        AND table_name = ?
      `, [tabla]);
      
      if (result[0].count > 0) {
        console.log(`   ✅ Tabla '${tabla}' existe`);
      } else {
        console.log(`   ❌ Tabla '${tabla}' NO existe`);
        throw new Error(`La tabla ${tabla} no existe. Ejecuta el script SQL primero.`);
      }
    }
    console.log('   ✅ Todas las tablas existen\n');

    // 3. Verificar que haya datos para analizar
    console.log('3️⃣ Verificando datos disponibles para análisis...');
    
    const [estudiantes] = await pool.query('SELECT COUNT(*) as total FROM estudiantes WHERE estado_id = 1');
    console.log(`   📊 Estudiantes activos: ${estudiantes[0].total}`);
    
    const [compromisos] = await pool.query('SELECT COUNT(*) as total FROM compromiso_economico WHERE estado_compromiso = "activo"');
    console.log(`   📊 Compromisos activos: ${compromisos[0].total}`);
    
    const [pagosMensuales] = await pool.query('SELECT COUNT(*) as total FROM pagos_mensuales');
    console.log(`   📊 Pagos mensuales: ${pagosMensuales[0].total}`);
    
    const [inscripciones] = await pool.query('SELECT COUNT(*) as total FROM inscripciones WHERE estado = "activo"');
    console.log(`   📊 Inscripciones activas: ${inscripciones[0].total}\n`);

    // 4. Probar instanciación del módulo
    console.log('4️⃣ Probando instanciación del módulo de análisis...');
    const analisis = new AnalisisAutonomo();
    console.log('   ✅ Módulo instanciado correctamente\n');

    // 5. Probar análisis de pagos atrasados (sin ejecutar completamente)
    console.log('5️⃣ Probando detección de pagos atrasados (consulta)...');
    const [pagosVencidos] = await pool.query(`
      SELECT COUNT(DISTINCT e.id) as total
      FROM estudiantes e
      JOIN compromiso_economico ce ON e.id = ce.id_estudiante
      JOIN pagos_mensuales pm ON ce.id = pm.id_compromiso
      WHERE pm.estado IN ('pendiente', 'parcial')
        AND pm.fecha_vencimiento < CURDATE()
        AND ce.estado_compromiso = 'activo'
        AND e.estado_id = 1
    `);
    console.log(`   📊 Estudiantes con pagos vencidos encontrados: ${pagosVencidos[0].total}\n`);

    // 6. Probar análisis de sugerencias de becas (consulta)
    console.log('6️⃣ Probando detección de candidatos a becas (consulta)...');
    const [candidatosBecas] = await pool.query(`
      SELECT COUNT(DISTINCT e.id) as total
      FROM estudiantes e
      JOIN compromiso_economico ce ON e.id = ce.id_estudiante
      JOIN pagos_mensuales pm ON ce.id = pm.id_compromiso
      WHERE pm.estado IN ('pendiente', 'parcial')
        AND pm.fecha_vencimiento < CURDATE()
        AND ce.estado_compromiso = 'activo'
        AND e.estado_id = 1
        AND (ce.id_beca IS NULL OR ce.id_beca = 0)
      GROUP BY e.id, ce.id
      HAVING COUNT(pm.id) >= 3
    `);
    console.log(`   📊 Candidatos potenciales a becas: ${candidatosBecas.length}\n`);

    // 7. Probar análisis de deserción (consulta)
    console.log('7️⃣ Probando análisis de riesgo de deserción (consulta)...');
    const [estudiantesRiesgo] = await pool.query(`
      SELECT COUNT(DISTINCT e.id) as total
      FROM estudiantes e
      JOIN compromiso_economico ce ON e.id = ce.id_estudiante
      WHERE ce.estado_compromiso = 'activo'
        AND e.estado_id = 1
    `);
    console.log(`   📊 Estudiantes a analizar para riesgo de deserción: ${estudiantesRiesgo[0].total}\n`);

    console.log('✅ Todas las pruebas básicas pasaron correctamente!\n');
    console.log('📝 Próximos pasos:');
    console.log('   1. Reinicia el servidor backend para que el job se inicie automáticamente');
    console.log('   2. El sistema ejecutará análisis cada 6 horas automáticamente');
    console.log('   3. Puedes ejecutar análisis manualmente usando la API:');
    console.log('      POST /api/analisis-autonomo/ejecutar-analisis');
    console.log('   4. Verifica los resultados en:');
    console.log('      GET /api/analisis-autonomo/estadisticas');
    console.log('      GET /api/analisis-autonomo/alertas');
    console.log('      GET /api/analisis-autonomo/sugerencias-becas\n');

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
    console.error('   Stack:', error.stack);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Ejecutar pruebas
testAnalisisAutonomo().catch(error => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});

