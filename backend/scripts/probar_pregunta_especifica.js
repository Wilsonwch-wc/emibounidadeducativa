/**
 * Script para probar una pregunta específica que falló
 */

const pool = require('../microservices/academia/config');
const { ejecutarAgente } = require('../microservices/academia/agenteInteligente');

async function probarPregunta() {
  console.log('🧪 Probando pregunta específica que falló\n');
  console.log('='.repeat(60));
  
  const pregunta = '¿Cuáles son los pagos de María González?';
  
  console.log(`📝 Pregunta: ${pregunta}`);
  console.log('-'.repeat(60));
  
  try {
    const inicio = Date.now();
    const resultado = await ejecutarAgente(
      pregunta,
      pool,
      null,
      null,
      [],
      { nombre: 'Administrador', rol: 'Administrador' }
    );
    
    const tiempo = Date.now() - inicio;
    
    console.log(`\n✅ Respuesta (${tiempo}ms, herramienta: ${resultado.herramienta}):`);
    console.log(resultado.respuesta);
    
    if (resultado.herramienta === 'base_datos') {
      console.log('\n✅ CORRECTO: Usó herramienta de base de datos');
    } else {
      console.log(`\n❌ INCORRECTO: Usó herramienta ${resultado.herramienta} en lugar de base_datos`);
    }
    
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}`);
    console.error(error.stack);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

probarPregunta();

