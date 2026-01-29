// Script para probar el agente inteligente con múltiples preguntas
// Uso: node backend/scripts/probar_agente_multiple.js

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = require('../microservices/academia/config');
const { ejecutarAgente, inicializarAgente } = require('../microservices/academia/agenteInteligente');

// Casos de prueba
const CASOS_PRUEBA = [
    {
        nombre: 'Dos preguntas básicas',
        mensaje: 'Hola, ¿cuándo inician las clases? y ¿cuánto cuesta la inscripción?',
        infoRemitente: null
    },
    {
        nombre: 'Tres preguntas con saludo',
        mensaje: 'Buenos días, ¿cuáles son los requisitos?, ¿cuándo puedo inscribir? y ¿aceptan becas?',
        infoRemitente: null
    },
    {
        nombre: 'Pregunta sobre pagos (padre)',
        mensaje: '¿Cuánto debo de febrero de mi hija? y ¿cuándo vence marzo?',
        infoRemitente: {
            nombre_padre: 'Juan',
            apellido_padre: 'Pérez',
            nombre_madre: 'María',
            apellido_madre: 'González'
        }
    },
    {
        nombre: 'Múltiples preguntas con "también"',
        mensaje: '¿Qué horarios tienen? También quiero saber los costos y además si hay transporte',
        infoRemitente: null
    },
    {
        nombre: 'Una sola pregunta (control)',
        mensaje: '¿Cuándo inician las clases?',
        infoRemitente: null
    }
];

async function ejecutarPruebas() {
    console.log('🧪 ========== INICIANDO PRUEBAS DEL AGENTE INTELIGENTE ==========\n');

    try {
        // Inicializar agente
        console.log('⏳ Inicializando agente...');
        await inicializarAgente();
        console.log('✅ Agente inicializado correctamente\n');

        // Ejecutar cada caso de prueba
        for (let i = 0; i < CASOS_PRUEBA.length; i++) {
            const caso = CASOS_PRUEBA[i];
            console.log(`\n${'='.repeat(80)}`);
            console.log(`📋 CASO ${i + 1}: ${caso.nombre}`);
            console.log(`${'='.repeat(80)}`);
            console.log(`📨 Mensaje enviado:\n   "${caso.mensaje}"\n`);

            if (caso.infoRemitente) {
                console.log(`👤 Info remitente:`, caso.infoRemitente);
            }

            try {
                const resultado = await ejecutarAgente(
                    caso.mensaje,
                    pool,
                    null, // usuarioId
                    caso.infoRemitente,
                    [], // historial vacío
                    null // infoUsuario
                );

                console.log(`\n✅ RESPUESTA:`);
                console.log(`${'─'.repeat(80)}`);
                console.log(resultado.respuesta);
                console.log(`${'─'.repeat(80)}`);
                console.log(`\n📊 METADATA:`);
                console.log(`   - Herramienta: ${resultado.herramienta}`);
                console.log(`   - Clasificación: ${resultado.clasificacion}`);
                console.log(`   - Tiempo: ${resultado.tiempo_ms}ms`);
                if (resultado.cantidad_preguntas) {
                    console.log(`   - Cantidad de preguntas: ${resultado.cantidad_preguntas}`);
                    console.log(`   - Preguntas individuales:`);
                    resultado.preguntas_individuales.forEach((p, idx) => {
                        console.log(`      ${idx + 1}. "${p}"`);
                    });
                }

            } catch (error) {
                console.error(`\n❌ ERROR en caso ${i + 1}:`, error.message);
                console.error(error.stack);
            }

            // Pausa entre pruebas
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        console.log(`\n\n✅ ========== PRUEBAS COMPLETADAS ==========\n`);

    } catch (error) {
        console.error('❌ Error fatal:', error);
    } finally {
        // Cerrar conexión a BD
        await pool.end();
        console.log('🔌 Conexión a BD cerrada');
    }
}

// Ejecutar pruebas
ejecutarPruebas().catch(console.error);
