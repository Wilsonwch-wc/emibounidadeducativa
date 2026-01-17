/**
 * Script para probar el agente inteligente con los datos de prueba
 * Uso: node scripts/probar_agente.js
 */

const pool = require('../microservices/academia/config');
const { ejecutarAgente } = require('../microservices/academia/agenteInteligente');

async function probarAgente() {
  console.log('🤖 Probando Agente Inteligente con datos de prueba\n');
  console.log('=' .repeat(60));
  
  const preguntas = [
    '¿Cuántos estudiantes hay?',
    '¿Cuáles son los pagos de María González?',
    '¿Qué estudiantes tienen deudas?',
    '¿Cuántas becas hay disponibles?',
    '¿Cuántos estudiantes tienen pagos pendientes?',
    '¿Qué beca tiene Valentina Morales?',
    '¿Cuánto debe pagar Sofía Ramírez?'
  ];
  
  for (let i = 0; i < preguntas.length; i++) {
    const pregunta = preguntas[i];
    console.log(`\n📝 Pregunta ${i + 1}/${preguntas.length}: ${pregunta}`);
    console.log('-'.repeat(60));
    
    try {
      const inicio = Date.now();
      const resultado = await ejecutarAgente(
        pregunta,
        pool,
        null, // usuarioId
        null, // infoRemitente
        [], // historialConversacion
        { nombre: 'Administrador', rol: 'Administrador' } // infoUsuario
      );
      
      const tiempo = Date.now() - inicio;
      
      console.log(`\n✅ Respuesta (${tiempo}ms, herramienta: ${resultado.herramienta}):`);
      console.log(resultado.respuesta);
      
      // Esperar un poco entre preguntas para no saturar la API
      if (i < preguntas.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    } catch (error) {
      console.error(`\n❌ Error: ${error.message}`);
      console.error(error.stack);
    }
    
    console.log('\n' + '='.repeat(60));
  }
  
  console.log('\n✨ Pruebas completadas');
  await pool.end();
  process.exit(0);
}

// Ejecutar
if (require.main === module) {
  probarAgente().catch(error => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
}

module.exports = { probarAgente };

