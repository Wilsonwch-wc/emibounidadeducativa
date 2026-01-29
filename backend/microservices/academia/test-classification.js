const { clasificarConsulta } = require('./agenteInteligente');

const testQueries = [
    {
        pregunta: "hola cuando debo pagar la cuota de mis hijos",
        infoRemitente: { nombre_padre: "Wilson" },
        expected: "base_datos"
    },
    {
        pregunta: "cuando debo pagar la cuota de mi hijo",
        infoRemitente: { nombre_padre: "Wilson" },
        expected: "base_datos"
    },
    {
        pregunta: "cuando vence la cuota de mis hijos",
        infoRemitente: { nombre_padre: "Wilson" },
        expected: "base_datos"
    },
    {
        pregunta: "mis hijos deben algo?",
        infoRemitente: { nombre_padre: "Wilson" },
        expected: "base_datos"
    },
    {
        pregunta: "hola como estas",
        infoRemitente: { nombre_padre: "Wilson" },
        expected: "ayuda"
    }
];

testQueries.forEach(test => {
    const result = clasificarConsulta(test.pregunta, test.infoRemitente);
    console.log(`Pregunta: "${test.pregunta}"`);
    console.log(`Resultado: ${result.herramienta} (Confianza: ${result.confianza})`);
    console.log(`Esperado: ${test.expected} -> ${result.herramienta === test.expected ? '✅ PASÓ' : '❌ FALLÓ'}`);
    console.log('---');
});
