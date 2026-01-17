// ===== AGENTE INTELIGENTE - NODE.JS CON GEMINI API =====
// Migrado desde Python/Flask a Node.js/Express
// Usa Google Gemini API (gratis con límites generosos)

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios'); // Para llamadas HTTP directass
const pool = require('./config');
const { obtenerTextosDocumentosActivos } = require('./documentosService');
// Función simple para dividir texto en chunks (sin dependencia externa)
function dividirTextoEnChunks(texto, chunkSize = 800, chunkOverlap = 150) {
  const chunks = [];
  let inicio = 0;
  
  while (inicio < texto.length) {
    const fin = Math.min(inicio + chunkSize, texto.length);
    let chunk = texto.slice(inicio, fin);
    
    // Intentar cortar en un punto/párrafo si no es el final
    if (fin < texto.length) {
      const ultimoPunto = chunk.lastIndexOf('.');
      const ultimoSalto = chunk.lastIndexOf('\n');
      const corte = Math.max(ultimoPunto, ultimoSalto);
      
      if (corte > chunkSize * 0.5) {
        chunk = chunk.slice(0, corte + 1);
        inicio += corte + 1 - chunkOverlap;
      } else {
        inicio = fin - chunkOverlap;
      }
    } else {
      inicio = fin;
    }
    
    if (chunk.trim().length > 0) {
      chunks.push(chunk.trim());
    }
  }
  
  return chunks;
}
// Embeddings opcionales (se cargarán solo si están disponibles)
let pipeline = null;
try {
  pipeline = require('@xenova/transformers').pipeline;
} catch (e) {
  // Log silenciado
}

// Configuración
const RUTA_REGLAMENTO = path.join(__dirname, 'reglamento.txt');
const RUTA_LOGS = path.join(__dirname, '..', '..', 'logs_consultas.json');
const RUTA_GEMINI_KEY = path.join(__dirname, '..', '..', '..', 'gemini.txt');

// Leer clave API de Gemini desde .env, gemini.txt, o usar la hardcodeada como fallback
function obtenerClaveGemini() {
  // 1. Intentar desde variable de entorno
  if (process.env.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY.trim();
  }
  
  // 2. Intentar leer desde gemini.txt
  try {
    if (fs.existsSync(RUTA_GEMINI_KEY)) {
      const contenido = fs.readFileSync(RUTA_GEMINI_KEY, 'utf-8');
      // Buscar la línea que contiene "AIza" (formato de clave de Google)
      const lineas = contenido.split('\n');
      for (const linea of lineas) {
        if (linea.includes('AIza') && linea.length > 20) {
          const clave = linea.trim();
          if (clave.startsWith('AIza')) {
            // Log silenciado
            return clave;
          }
        }
      }
    }
  } catch (error) {
    console.warn('⚠️  No se pudo leer gemini.txt:', error.message);
  }
  
  // 3. Fallback a clave hardcodeada
  return 'AIzaSyAnF0maIGZF2R4ZVQ-lGlYKIRbhXVsdUt0';
}

const GEMINI_API_KEY = obtenerClaveGemini();
// Modelos disponibles: 'gemini-pro', 'gemini-1.5-pro', 'gemini-1.5-flash-latest'
const GEMINI_MODEL = 'gemini-pro'; // Modelo estándar y estable

// Variables globales
let genAI = null;
let modeloEmbeddings = null;
let docsReglamento = [];
let docsEmbeddings = null;
let esquemaBdCache = null;
let documentosBdCache = null; // Cache de documentos de BD
let ultimaCargaDocumentos = null; // Timestamp de última carga
const cacheRespuestas = new Map();
const TIEMPO_CACHE_DOCUMENTOS = 5 * 60 * 1000; // 5 minutos

// Inicializar Gemini
function inicializarGemini() {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    // Log silenciado
  }
  return genAI;
}

// Cargar modelo de embeddings (local, gratis) - OPCIONAL
async function cargarModeloEmbeddings() {
  if (!modeloEmbeddings && pipeline) {
    console.log('📥 Cargando modelo de embeddings local...');
    try {
      // Usar un modelo pequeño y rápido de transformers.js
      modeloEmbeddings = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      console.log('✅ Modelo de embeddings cargado');
    } catch (error) {
      console.error('⚠️  Error al cargar embeddings, usando búsqueda simple:', error.message);
      modeloEmbeddings = null;
    }
  }
  return modeloEmbeddings;
}

// Cargar documentos desde la base de datos
async function cargarDocumentosDesdeBD() {
  try {
    // Verificar si hay cache válido
    const ahora = Date.now();
    if (documentosBdCache && ultimaCargaDocumentos && 
        (ahora - ultimaCargaDocumentos) < TIEMPO_CACHE_DOCUMENTOS) {
      return documentosBdCache;
    }

    // Cargar documentos activos desde BD
    const documentos = await obtenerTextosDocumentosActivos();
    
    // Combinar todos los textos de documentos
    let textoCompleto = '';
    
    if (documentos && documentos.length > 0) {
      documentos.forEach(doc => {
        textoCompleto += `\n\n=== DOCUMENTO: ${doc.nombre} (Tipo: ${doc.tipo}) ===\n\n`;
        textoCompleto += doc.texto_extraido || '';
        textoCompleto += '\n\n';
      });
    }

    // También cargar el reglamento estático si existe (para retrocompatibilidad)
    try {
      if (fs.existsSync(RUTA_REGLAMENTO)) {
        const contenidoReglamento = fs.readFileSync(RUTA_REGLAMENTO, 'utf-8');
        textoCompleto += `\n\n=== REGLAMENTO ESTÁTICO (archivo reglamento.txt) ===\n\n`;
        textoCompleto += contenidoReglamento;
      }
    } catch (error) {
      // Si no existe el archivo estático, no es crítico
      console.log('ℹ️  No se encontró reglamento estático, usando solo documentos de BD');
    }

    // Dividir en chunks
    const chunks = dividirTextoEnChunks(textoCompleto, 800, 150);
    
    // Actualizar cache
    documentosBdCache = chunks;
    ultimaCargaDocumentos = ahora;
    
    console.log(`✅ Cargados ${documentos.length} documento(s) desde BD (${chunks.length} chunks)`);
    
    return chunks;
  } catch (error) {
    console.error('❌ Error al cargar documentos desde BD:', error);
    // Fallback al reglamento estático si existe
    try {
      if (fs.existsSync(RUTA_REGLAMENTO)) {
        const contenido = fs.readFileSync(RUTA_REGLAMENTO, 'utf-8');
        return dividirTextoEnChunks(contenido, 800, 150);
      }
    } catch (fallbackError) {
      console.error('❌ Error en fallback:', fallbackError);
    }
    return [];
  }
}

// Cargar reglamento y calcular embeddings (ahora incluye documentos de BD)
async function cargarReglamentoYEmbeddings() {
  try {
    // Cargar documentos desde BD (incluye reglamento estático si existe)
    docsReglamento = await cargarDocumentosDesdeBD();
    
    if (docsReglamento.length === 0) {
      console.warn('⚠️  No se encontraron documentos para cargar');
      return;
    }
    
    // Calcular embeddings si el modelo está disponible
    const modelo = await cargarModeloEmbeddings();
    if (modelo) {
      const embeddings = [];
      for (const texto of docsReglamento) {
        const output = await modelo(texto, { pooling: 'mean', normalize: true });
        embeddings.push(Array.from(output.data));
      }
      docsEmbeddings = embeddings;
      console.log('✅ Embeddings calculados');
    } else {
      // Log silenciado
    }
  } catch (error) {
    console.error('❌ Error al cargar reglamento:', error);
    throw error;
  }
}

// Función para forzar recarga de documentos (útil después de subir/eliminar)
async function recargarDocumentos() {
  documentosBdCache = null;
  ultimaCargaDocumentos = null;
  await cargarReglamentoYEmbeddings();
}

// Recuperar contexto desde reglamento usando embeddings o búsqueda simple
async function recuperarContextoDesdeReglamento(pregunta, k = 3) {
  // Verificar si el cache está expirado y recargar si es necesario
  const ahora = Date.now();
  if (!documentosBdCache || !ultimaCargaDocumentos || 
      (ahora - ultimaCargaDocumentos) >= TIEMPO_CACHE_DOCUMENTOS) {
    // Recargar documentos si el cache expiró
    try {
      docsReglamento = await cargarDocumentosDesdeBD();
    } catch (error) {
      console.warn('⚠️  Error al recargar documentos, usando cache:', error.message);
    }
  }

  if (!docsReglamento || docsReglamento.length === 0) {
    return 'No hay documentos cargados. Por favor, contacta con la administración.';
  }

  // Si hay embeddings, usar búsqueda semántica
  if (docsEmbeddings && modeloEmbeddings) {
    // Búsqueda simple por palabras clave (implementación básica)
    const preguntaLower = pregunta.toLowerCase();
    const palabras = preguntaLower.split(/\s+/);
    
    const scores = docsReglamento.map((doc, idx) => {
      const docLower = doc.toLowerCase();
      let score = 0;
      palabras.forEach(palabra => {
        if (docLower.includes(palabra)) {
          score += 1;
        }
      });
      return { idx, score };
    });
    
    scores.sort((a, b) => b.score - a.score);
    const topIndices = scores.slice(0, k).map(s => s.idx);
    return topIndices.map(idx => docsReglamento[idx]).join('\n\n');
  }
  
  // Búsqueda simple por palabras clave
  const preguntaLower = pregunta.toLowerCase();
  const palabras = preguntaLower.split(/\s+/).filter(p => p.length > 2);
  
  const scores = docsReglamento.map((doc, idx) => {
    const docLower = doc.toLowerCase();
    let score = 0;
    palabras.forEach(palabra => {
      const matches = (docLower.match(new RegExp(palabra, 'g')) || []).length;
      score += matches;
    });
    return { idx, score };
  });
  
  scores.sort((a, b) => b.score - a.score);
  const topIndices = scores.slice(0, k).map(s => s.idx);
  return topIndices.map(idx => docsReglamento[idx]).join('\n\n');
}

// Obtener esquema de base de datos (mejorado con más detalles)
async function obtenerEsquemaBd(pool) {
  if (esquemaBdCache) {
    return esquemaBdCache;
  }

  try {
    const [tablas] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME
    `);

    let esquema = 'ESQUEMA COMPLETO DE BASE DE DATOS - Unidad Educativa:\n\n';
    
    // Tablas principales con descripción
    const descripcionesTablas = {
      'estudiantes': 'Tabla principal de estudiantes. Contiene: nombre, apellido_paterno, apellido_materno, ci_estudiante, fecha_nacimiento, datos de padres, etc.',
      'inscripciones': 'Inscripciones de estudiantes a niveles/cursos. Relaciona estudiantes con niveles, cursos, bloques y becas.',
      'compromiso_economico': 'Compromisos económicos de estudiantes. Relaciona estudiantes con inscripciones y becas. Contiene total_cuotas, total_material, total_general.',
      'pagos_mensuales': 'Pagos mensuales por compromiso. Cada fila es un mes (febrero=2, marzo=3, etc.). Contiene: mes (1-12), anio, nombre_mes, monto_esperado, monto_pagado, estado (pendiente/parcial/pagado/vencido).',
      'pagos_realizados': 'Registro de pagos realizados. Relaciona con compromiso_economico. Contiene: fecha_pago, monto, tipo_pago (cuota/material/ambos), mes, anio.',
      'nivel': 'Niveles académicos (ej: PRIMER NIVEL, SEGUNDO NIVEL). Tiene precio y meses (JSON array).',
      'curso': 'Cursos dentro de niveles.',
      'bloque': 'Bloques académicos.',
      'becas': 'Becas disponibles con descuento.',
      'servicios_estudiante': 'Servicios adicionales contratados por estudiantes (ej: APOYO ESCOLAR).',
      'ingresos': 'Registro de todos los ingresos (académicos y servicios).',
      'usuarios': 'Usuarios del sistema con roles.',
      'roles': 'Roles del sistema (Administrador, Director, Secretaria, Cajero, etc.).'
    };

    for (const tablaRow of tablas) {
      const tabla = tablaRow.TABLE_NAME;
      const [columnas] = await pool.query(`
        SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_COMMENT
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION
      `, [tabla]);
      
      esquema += `\n=== ${tabla.toUpperCase()} ===\n`;
      if (descripcionesTablas[tabla]) {
        esquema += `Descripción: ${descripcionesTablas[tabla]}\n`;
      }
      esquema += 'Columnas:\n';
      columnas.forEach(col => {
        let colInfo = `  - ${col.COLUMN_NAME} (${col.DATA_TYPE}`;
        if (col.IS_NULLABLE === 'NO') colInfo += ', NOT NULL';
        if (col.COLUMN_KEY === 'PRI') colInfo += ', PRIMARY KEY';
        if (col.COLUMN_KEY === 'MUL') colInfo += ', INDEX';
        if (col.COLUMN_COMMENT) colInfo += `, ${col.COLUMN_COMMENT}`;
        colInfo += ')';
        esquema += colInfo + '\n';
      });
      esquema += '\n';
    }

    // Obtener foreign keys con más detalle
    const [foreignKeys] = await pool.query(`
      SELECT 
        TABLE_NAME,
        COLUMN_NAME,
        REFERENCED_TABLE_NAME,
        REFERENCED_COLUMN_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND REFERENCED_TABLE_NAME IS NOT NULL
      ORDER BY TABLE_NAME, COLUMN_NAME
    `);

    if (foreignKeys.length > 0) {
      esquema += '\n=== RELACIONES ENTRE TABLAS (Foreign Keys) ===\n';
      foreignKeys.forEach(fk => {
        esquema += `${fk.TABLE_NAME}.${fk.COLUMN_NAME} -> ${fk.REFERENCED_TABLE_NAME}.${fk.REFERENCED_COLUMN_NAME}\n`;
      });
    }

    // Agregar ejemplos de consultas comunes
    esquema += '\n=== EJEMPLOS DE CONSULTAS COMUNES ===\n';
    esquema += `1. Para ver pagos de un estudiante:
   SELECT pm.mes, pm.nombre_mes, pm.monto_esperado, pm.monto_pagado, pm.estado
   FROM pagos_mensuales pm
   JOIN compromiso_economico ce ON pm.id_compromiso = ce.id
   JOIN estudiantes e ON ce.id_estudiante = e.id
   WHERE e.nombre = 'Mariana' AND e.apellido_paterno = 'Rodríguez'
   ORDER BY pm.mes;

2. Para ver todos los pagos realizados de un estudiante:
   SELECT pr.fecha_pago, pr.monto, pr.mes, pr.anio, pr.tipo_pago, pr.detalle
   FROM pagos_realizados pr
   JOIN compromiso_economico ce ON pr.id_compromiso = ce.id
   JOIN estudiantes e ON ce.id_estudiante = e.id
   WHERE e.nombre = 'Mariana' AND e.apellido_paterno = 'Rodríguez'
   ORDER BY pr.anio, pr.mes;

3. Para ver cuotas pendientes:
   SELECT pm.nombre_mes, pm.monto_pendiente, pm.estado
   FROM pagos_mensuales pm
   JOIN compromiso_economico ce ON pm.id_compromiso = ce.id
   JOIN estudiantes e ON ce.id_estudiante = e.id
   WHERE e.nombre = 'Mariana' AND pm.estado IN ('pendiente', 'parcial')
   ORDER BY pm.mes;

4. Nombres de meses en español: febrero=2, marzo=3, abril=4, mayo=5, junio=6, julio=7, agosto=8, septiembre=9, octubre=10, noviembre=11, diciembre=12
`;

    esquemaBdCache = esquema;
    return esquema;
  } catch (error) {
    console.error('Error al obtener esquema BD:', error);
    return 'Error al obtener esquema de BD';
  }
}

// Listar modelos disponibles (función auxiliar)
let modelosDisponiblesCache = null;
async function listarModelosDisponibles() {
  if (modelosDisponiblesCache) {
    return modelosDisponiblesCache;
  }
  
  try {
    // Log silenciado
    const response = await axios.get(`https://generativelanguage.googleapis.com/v1/models?key=${GEMINI_API_KEY}`);
    if (response.data && response.data.models) {
      const modelos = response.data.models
        .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace('models/', ''));
      
      // Log silenciado
      modelosDisponiblesCache = modelos;
      return modelos;
    }
  } catch (error) {
    console.warn('⚠️  No se pudieron listar modelos:', error.response?.data?.error?.message || error.message);
  }
  
  // Fallback: modelos comunes
  modelosDisponiblesCache = ['gemini-pro', 'gemini-1.5-flash', 'gemini-1.5-pro'];
  return modelosDisponiblesCache;
}

// Llamar a Gemini API
async function llamarGemini(prompt, maxTokens = 2000) {
  try {
    // Primero, obtener modelos disponibles
    const modelosDisponibles = await listarModelosDisponibles();
    
    if (!modelosDisponibles || modelosDisponibles.length === 0) {
      throw new Error('No se encontraron modelos disponibles. Verifica tu clave API de Gemini.');
    }
    
    // Intentar con API REST directa primero (más confiable)
    // Priorizar modelos lite que tienen más cuota gratuita
    const modelosOrdenados = [...modelosDisponibles].sort((a, b) => {
      // Priorizar modelos lite
      if (a.includes('lite') && !b.includes('lite')) return -1;
      if (!a.includes('lite') && b.includes('lite')) return 1;
      return 0;
    });
    
    for (const modeloNombre of modelosOrdenados) {
      try {
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1/models/${modeloNombre}:generateContent?key=${GEMINI_API_KEY}`,
          {
            contents: [{
              parts: [{
                text: prompt
              }]
            }],
            generationConfig: {
              maxOutputTokens: maxTokens,
              temperature: 0.1,
              topP: 0.9,
            }
          },
          {
            headers: {
              'Content-Type': 'application/json',
            },
            timeout: 30000 // 30 segundos timeout
          }
        );
        
        if (response.data && response.data.candidates && response.data.candidates[0]) {
          const texto = response.data.candidates[0].content.parts[0].text.trim();
          console.log(`✅ API REST con ${modeloNombre} funcionó correctamente`);
          return texto;
        }
      } catch (apiError) {
        const errorMsg = apiError.response?.data?.error?.message || apiError.message;
        
        // Si es error de cuota, esperar un poco antes de continuar
        if (errorMsg.includes('quota') || errorMsg.includes('Quota exceeded')) {
          // Extraer tiempo de espera del mensaje de error si está disponible
          const retryMatch = errorMsg.match(/retry in ([\d.]+)s/i);
          const retryAfter = retryMatch ? parseFloat(retryMatch[1]) : 30;
          console.warn(`⚠️ Cuota excedida para ${modeloNombre}, esperando ${retryAfter}s...`);
          await new Promise(resolve => setTimeout(resolve, Math.min(retryAfter * 1000, 30000))); // Máximo 30 segundos
        }
        
        // No loguear cada error para evitar spam en consola
        if (!errorMsg.includes('quota')) {
          console.warn(`❌ API REST con ${modeloNombre} falló:`, errorMsg.substring(0, 100));
        }
        continue;
      }
    }
    
    // Si la API REST falló, intentar con el SDK
    console.log('🔄 Intentando con SDK de Google Generative AI...');
    const genAI = inicializarGemini();
    
    for (const modeloNombre of modelosDisponibles) {
      try {
        console.log(`🔄 Intentando SDK con modelo: ${modeloNombre}`);
        
        const model = genAI.getGenerativeModel({ 
          model: modeloNombre,
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature: 0.1,
            topP: 0.9,
          }
        });
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const texto = response.text().trim();
        
        console.log(`✅ SDK con ${modeloNombre} funcionó correctamente`);
        return texto;
      } catch (modelError) {
        const errorMsg = modelError.message || 'Error desconocido';
        console.warn(`❌ SDK con ${modeloNombre} falló:`, errorMsg);
        continue;
      }
    }
    
    // Si todo falló
    throw new Error(`No se pudo conectar con ningún modelo disponible. Modelos probados: ${modelosDisponibles.join(', ')}. Verifica tu clave API en https://aistudio.google.com/`);
  } catch (error) {
    console.error('❌ Error al llamar Gemini:', error.message);
    throw new Error(`Error al comunicarse con Gemini: ${error.message}`);
  }
}

// ===== HERRAMIENTAS =====
class Herramienta {
  constructor(nombre, descripcion) {
    this.nombre = nombre;
    this.descripcion = descripcion;
  }

  async ejecutar(pregunta, contexto = {}) {
    throw new Error('Método ejecutar debe ser implementado');
  }
}

class HerramientaFechaHora extends Herramienta {
  constructor() {
    super('fecha_hora', 'Responde preguntas sobre la fecha y hora actual');
  }

  async ejecutar(pregunta, contexto = {}) {
    const ahora = new Date();
    const fechaStr = ahora.toLocaleDateString('es-BO', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
    const horaStr = ahora.toLocaleTimeString('es-BO', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });

    const preguntaLower = pregunta.toLowerCase();
    if (preguntaLower.includes('hoy') || preguntaLower.includes('fecha')) {
      return `La fecha de hoy es **${fechaStr}** y la hora actual es **${horaStr}**.`;
    } else if (preguntaLower.includes('hora')) {
      return `La hora actual es **${horaStr}**.`;
    }
    return `Fecha: ${fechaStr}, Hora: ${horaStr}`;
  }
}

class HerramientaBaseDatos extends Herramienta {
  constructor(pool) {
    super('base_datos', 'Consulta información de la base de datos (estudiantes, pagos, inscripciones, etc.)');
    this.pool = pool;
  }

  async ejecutar(pregunta, infoRemitente = null, contextoHistorial = '', infoUsuario = null) {
    try {
      const esquema = await obtenerEsquemaBd(this.pool);
      
      // Verificar permisos para consultas sensibles
      if (infoUsuario) {
        const rol = infoUsuario.rol;
        const preguntaLower = pregunta.toLowerCase();
        
        // Restricciones para Cajero
        if (rol === 'Cajero') {
          const consultasRestringidas = [
            'eliminar', 'borrar', 'modificar', 'cambiar', 'actualizar',
            'configuración', 'configuracion', 'configurar',
            'usuarios del sistema', 'roles', 'permisos'
          ];
          
          if (consultasRestringidas.some(p => preguntaLower.includes(p))) {
            return 'Lo siento, no tienes permisos para realizar esta consulta. Por favor, contacta con un administrador.';
          }
        }
        
        // Restricciones para Secretaria
        if (rol === 'Secretaria') {
          const consultasRestringidas = [
            'eliminar', 'borrar', 'modificar usuarios', 'cambiar roles',
            'configuración del sistema', 'configuracion del sistema'
          ];
          
          if (consultasRestringidas.some(p => preguntaLower.includes(p))) {
            return 'Lo siento, no tienes permisos para realizar esta consulta. Por favor, contacta con un administrador.';
          }
        }
      }
      
      // Si hay información del remitente, buscar estudiantes relacionados
      let contextoRemitente = '';
      let estudiantesRelacionados = [];
      
      // Extraer nombre de hijo/hija de la pregunta si se menciona
      let nombreHijoMencionado = null;
      const preguntaLower = pregunta.toLowerCase();
      
      // Patrones más flexibles para extraer nombres (incluye letras simples como "N")
      const patronesNombre = [
        /(?:mi|de mi)\s+(?:hija|hijo|estudiante)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]*(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]*)*)/i,
        /(?:hija|hijo|estudiante)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]*(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]*)*)/i,
        /(?:se llama|llamada|llamado)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]*(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]*)*)/i,
        /(?:hija|hijo)\s+([A-ZÁÉÍÓÚÑ])/i, // Para casos como "mi hija N"
        /\b([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})\b(?=.*(?:cuota|pago|mensualidad|deuda))/i // Nombre antes de mencionar cuota/pago
      ];
      
      for (const patron of patronesNombre) {
        const match = pregunta.match(patron);
        if (match && match[1]) {
          const nombreExtraido = match[1].trim();
          // Validar que no sea una palabra común
          const palabrasComunes = ['hija', 'hijo', 'estudiante', 'cuota', 'pago', 'mensualidad', 'deuda', 'me', 'puede', 'decir'];
          if (!palabrasComunes.includes(nombreExtraido.toLowerCase()) && nombreExtraido.length > 0) {
            nombreHijoMencionado = nombreExtraido;
            break;
          }
        }
      }
      
      if (infoRemitente) {
        try {
          // Buscar estudiantes donde el remitente sea padre, madre o autorizado
          // Usar búsqueda más flexible con LIKE para manejar variaciones
          const condiciones = [];
          const parametros = [];
          
          if (infoRemitente.nombre_padre && infoRemitente.apellido_padre) {
            condiciones.push(`(e.nombre_padre LIKE ? AND e.apellido_padre LIKE ?)`);
            parametros.push(`%${infoRemitente.nombre_padre}%`, `%${infoRemitente.apellido_padre}%`);
          }
          
          if (infoRemitente.nombre_madre && infoRemitente.apellido_madre) {
            condiciones.push(`(e.nombre_madre LIKE ? AND e.apellido_madre LIKE ?)`);
            parametros.push(`%${infoRemitente.nombre_madre}%`, `%${infoRemitente.apellido_madre}%`);
          }
          
          if (infoRemitente.nombre_autorizado) {
            condiciones.push(`(e.nombre_autorizado1 LIKE ? OR e.nombre_autorizado2 LIKE ?)`);
            parametros.push(`%${infoRemitente.nombre_autorizado}%`, `%${infoRemitente.nombre_autorizado}%`);
          }
          
          if (condiciones.length === 0) {
            throw new Error('No hay información suficiente del remitente');
          }
          
          const querySQL = `
            SELECT 
              e.id,
              e.nombre,
              e.apellido_paterno,
              e.apellido_materno,
              e.nombre_padre,
              e.apellido_padre,
              e.nombre_madre,
              e.apellido_madre
            FROM estudiantes e
            WHERE ${condiciones.join(' OR ')}
          `;
          
          const [estudiantes] = await this.pool.query(querySQL, parametros);
          
          if (estudiantes && estudiantes.length > 0) {
            // Si se mencionó un nombre específico, filtrar estudiantes
            if (nombreHijoMencionado) {
              const nombreMencionadoLower = nombreHijoMencionado.toLowerCase();
              const estudiantesFiltrados = estudiantes.filter(est => {
                const nombreCompleto = `${est.nombre} ${est.apellido_paterno || ''} ${est.apellido_materno || ''}`.toLowerCase();
                const soloNombre = est.nombre.toLowerCase();
                
                // Búsqueda flexible:
                // 1. Si el nombre mencionado es una letra (ej: "N"), buscar si el nombre empieza con esa letra
                // 2. Si es un nombre completo, buscar si está contenido en el nombre completo
                if (nombreMencionadoLower.length === 1) {
                  // Búsqueda por inicial
                  return soloNombre.startsWith(nombreMencionadoLower) || 
                         nombreCompleto.includes(nombreMencionadoLower);
                } else {
                  // Búsqueda por nombre completo o parcial
                  return nombreCompleto.includes(nombreMencionadoLower) || 
                         soloNombre.includes(nombreMencionadoLower) ||
                         soloNombre.startsWith(nombreMencionadoLower);
                }
              });
              
              if (estudiantesFiltrados.length > 0) {
                estudiantesRelacionados = estudiantesFiltrados;
                console.log(`✅ Filtrado: Encontrado ${estudiantesFiltrados.length} estudiante(s) que coinciden con "${nombreHijoMencionado}"`);
              } else {
                // Si no se encuentra con el nombre exacto, usar todos los estudiantes relacionados
                console.log(`⚠️ No se encontró estudiante con nombre "${nombreHijoMencionado}", usando todos los estudiantes relacionados`);
                estudiantesRelacionados = estudiantes;
              }
            } else {
              estudiantesRelacionados = estudiantes;
            }
            
            contextoRemitente = `\n\nINFORMACIÓN CRÍTICA DEL REMITENTE:\n`;
            contextoRemitente += `- El usuario es: ${infoRemitente.nombre_padre || infoRemitente.nombre_madre || infoRemitente.nombre_autorizado || 'Padre/Tutor'}\n`;
            contextoRemitente += `- Estudiantes relacionados con este usuario:\n`;
            estudiantesRelacionados.forEach(est => {
              contextoRemitente += `  * ID: ${est.id}, Nombre: ${est.nombre} ${est.apellido_paterno || ''} ${est.apellido_materno || ''}\n`;
            });
            if (nombreHijoMencionado && estudiantesRelacionados.length < estudiantes.length) {
              contextoRemitente += `\nNOTA: El usuario mencionó específicamente a "${nombreHijoMencionado}", se filtraron los estudiantes para mostrar solo los que coinciden.\n`;
            }
            contextoRemitente += `\nIMPORTANTE: Cuando el usuario pregunta sobre "mi hija", "mi hijo", "mi estudiante", "mis pagos", "mis mensualidades", etc.,`;
            contextoRemitente += ` debes buscar SOLO información de estos estudiantes (IDs: ${estudiantesRelacionados.map(e => e.id).join(', ')}).\n`;
            contextoRemitente += `- Si pregunta sobre pagos/mensualidades, filtra por id_estudiante IN (${estudiantesRelacionados.map(e => e.id).join(', ')}) en la tabla compromiso_economico.\n`;
            contextoRemitente += `- Si pregunta sobre cuánto debe, qué meses vencen, etc., busca en pagos_mensuales uniendo con compromiso_economico donde id_estudiante IN (${estudiantesRelacionados.map(e => e.id).join(', ')}).\n`;
            contextoRemitente += `- Si pregunta "qué cuota me falta pagar" o "qué cuotas faltan", muestra SOLO las cuotas pendientes (estado = 'pendiente' o 'parcial') de estos estudiantes.\n`;
          }
        } catch (error) {
          console.error('Error al buscar estudiantes relacionados:', error.message);
        }
      }
      
      // Preparar contexto de usuario para SQL
      let contextoUsuarioSQL = '';
      if (infoUsuario) {
        contextoUsuarioSQL = `\n\nINFORMACIÓN DEL USUARIO:\n`;
        contextoUsuarioSQL += `- Rol: ${infoUsuario.rol}\n`;
        if (infoUsuario.rol === 'Cajero') {
          contextoUsuarioSQL += `- IMPORTANTE: Este usuario es Cajero, solo puede ver información de pagos y estudiantes. No debe ver información de otros usuarios o configuraciones.\n`;
        } else if (infoUsuario.rol === 'Secretaria') {
          contextoUsuarioSQL += `- IMPORTANTE: Este usuario es Secretaria, puede ver información de estudiantes, inscripciones y pagos, pero no configuraciones del sistema.\n`;
        }
      }

      const promptSQL = `Eres un experto en SQL y MySQL. Dada esta pregunta del usuario y el esquema completo de la base de datos, genera UNA SOLA consulta SQL válida que responda la pregunta.

${esquema}${contextoRemitente}${contextoHistorial}${contextoUsuarioSQL}

PREGUNTA DEL USUARIO: ${pregunta}

INSTRUCCIONES CRÍTICAS:
- Genera SOLO la consulta SQL válida, sin explicaciones, sin markdown, sin código de bloque, sin comentarios, sin texto adicional.
- La respuesta debe comenzar directamente con SELECT y terminar con punto y coma (;).
- Usa nombres de tablas y columnas EXACTOS del esquema (respetando mayúsculas/minúsculas).
- IMPORTANTE: Para buscar estudiantes por nombre completo, usa: WHERE nombre = 'Nombre' AND apellido_paterno = 'Apellido1' AND apellido_materno = 'Apellido2'
- Si la pregunta es sobre PAGOS o MENSUALIDADES de un estudiante:
  * Usa la tabla 'pagos_mensuales' para ver el estado de cada mes (pendiente/parcial/pagado/vencido)
  * Usa la tabla 'pagos_realizados' para ver los pagos que se han hecho
  * Une: estudiantes -> compromiso_economico -> pagos_mensuales
  * Une: estudiantes -> compromiso_economico -> pagos_realizados
  * La columna 'mes' en pagos_mensuales es numérica (2=febrero, 3=marzo, etc.)
  * La columna 'nombre_mes' en pagos_mensuales tiene el nombre en español
  * 'monto_esperado' es lo que debe pagar, 'monto_pagado' es lo pagado, 'monto_pendiente' es lo que falta
  * 'estado' puede ser: 'pendiente', 'parcial', 'pagado', 'vencido'
  * 'fecha_vencimiento' indica cuándo vence cada mensualidad
- Si el usuario pregunta sobre "mi hija", "mi hijo", "mis pagos", "mis mensualidades", etc., y hay INFORMACIÓN CRÍTICA DEL REMITENTE arriba:
  * DEBES usar los IDs de estudiantes proporcionados en esa sección
  * Filtra por id_estudiante IN (lista de IDs) en compromiso_economico
  * Ejemplo: SELECT pm.nombre_mes, pm.monto_esperado, pm.monto_pagado, pm.monto_pendiente, pm.estado, pm.fecha_vencimiento FROM pagos_mensuales pm JOIN compromiso_economico ce ON pm.id_compromiso = ce.id WHERE ce.id_estudiante IN (lista_de_ids)
- Si necesitas unir tablas, usa las relaciones (Foreign Keys) indicadas en el esquema.
- Para fechas actuales, usa funciones MySQL: YEAR(CURDATE()), MONTH(CURDATE()), CURDATE().
- Si pregunta por meses, usa la columna 'mes' (1-12) o 'nombre_mes' según corresponda.
- Para conteos, usa COUNT(*). Para sumas, usa SUM(columna).
- Si la pregunta dice 'este año', usa WHERE gestion_academica = YEAR(CURDATE()) o WHERE anio = YEAR(CURDATE()).
- Si la pregunta dice 'este mes', usa WHERE YEAR(fecha) = YEAR(CURDATE()) AND MONTH(fecha) = MONTH(CURDATE()).
- Si pregunta "cuáles pagó" o "cuáles le falta", muestra los meses con su estado y monto.
- NUNCA generes consultas vacías o incompletas. Siempre incluye al menos SELECT y FROM.
- Si no puedes generar una consulta válida, responde solo con: "ERROR: No se puede generar consulta"

SQL:`;

      let sqlGenerado = await llamarGemini(promptSQL, 200);
      
      // Limpiar SQL
      sqlGenerado = sqlGenerado.replace(/```sql/g, '').replace(/```/g, '').trim();
      
      // Extraer solo la consulta SQL (eliminar explicaciones antes o después)
      const sqlMatch = sqlGenerado.match(/(SELECT[\s\S]*?)(?:;|$)/i);
      if (sqlMatch) {
        sqlGenerado = sqlMatch[1].trim();
      } else if (sqlGenerado.toLowerCase().startsWith('select')) {
        sqlGenerado = sqlGenerado.split(';')[0].trim();
      } else {
        // Si no hay SQL válido, lanzar error
        throw new Error('No se pudo generar una consulta SQL válida. Por favor, reformula tu pregunta.');
      }

      // Validar que el SQL no esté vacío y sea seguro (solo SELECT)
      if (!sqlGenerado || sqlGenerado.length < 10) {
        throw new Error('La consulta SQL generada está vacía o es inválida.');
      }
      
      if (!sqlGenerado.trim().toUpperCase().startsWith('SELECT')) {
        throw new Error('Solo se permiten consultas SELECT. No se pueden ejecutar modificaciones a la base de datos.');
      }

      // Ejecutar SQL con manejo de errores mejorado
      let resultados;
      try {
        [resultados] = await this.pool.query(sqlGenerado);
      } catch (sqlError) {
        console.error('Error SQL generado:', sqlGenerado);
        console.error('Error SQL:', sqlError.message);
        // Si hay error SQL, intentar responder desde el reglamento como fallback
        throw new Error(`Error en la consulta: ${sqlError.message}. Por favor, reformula tu pregunta de manera más específica.`);
      }

      if (!resultados || resultados.length === 0) {
        return 'No se encontraron resultados para tu consulta.';
      }

      // Formatear respuesta de manera más clara
      if (resultados.length === 1 && Object.keys(resultados[0]).length === 1) {
        const valor = Object.values(resultados[0])[0];
        return `**${valor}**`;
      }

      // Si es información de pagos mensuales, formatear de manera especial
      if (resultados.length > 0 && resultados[0].nombre_mes) {
        let respuesta = '';
        
        // Si hay información del remitente, personalizar
        if (infoRemitente && estudiantesRelacionados.length > 0) {
          const estudiante = estudiantesRelacionados[0];
          respuesta = `📊 Información de pagos para *${estudiante.nombre} ${estudiante.apellido_paterno || ''}*:\n\n`;
        } else {
          respuesta = `📊 Información de pagos:\n\n`;
        }
        
        resultados.forEach((row, idx) => {
          const mes = row.nombre_mes || `Mes ${row.mes || idx + 1}`;
          // Convertir a números de forma segura
          const montoEsperado = parseFloat(row.monto_esperado || row.monto || 0) || 0;
          const montoPagado = parseFloat(row.monto_pagado || 0) || 0;
          const montoPendienteCalculado = parseFloat(row.monto_pendiente) || (montoEsperado - montoPagado);
          const montoPendiente = isNaN(montoPendienteCalculado) ? 0 : montoPendienteCalculado;
          const estado = row.estado || 'pendiente';
          const fechaVencimiento = row.fecha_vencimiento || '';
          
          let estadoEmoji = '⏳';
          if (estado === 'pagado') estadoEmoji = '✅';
          else if (estado === 'parcial') estadoEmoji = '⚠️';
          else if (estado === 'vencido') estadoEmoji = '❌';
          
          respuesta += `${estadoEmoji} *${mes}*:\n`;
          respuesta += `   Monto: Bs. ${montoEsperado.toFixed(2)}\n`;
          respuesta += `   Pagado: Bs. ${montoPagado.toFixed(2)}\n`;
          respuesta += `   Pendiente: Bs. ${montoPendiente.toFixed(2)}\n`;
          respuesta += `   Estado: ${estado}\n`;
          if (fechaVencimiento) {
            respuesta += `   Vence: ${fechaVencimiento}\n`;
          }
          respuesta += `\n`;
        });
        
        // Calcular totales si están disponibles
        const totalEsperado = resultados.reduce((sum, row) => {
          const valor = parseFloat(row.monto_esperado || row.monto || 0) || 0;
          return sum + valor;
        }, 0);
        const totalPagado = resultados.reduce((sum, row) => {
          const valor = parseFloat(row.monto_pagado || 0) || 0;
          return sum + valor;
        }, 0);
        const totalPendiente = resultados.reduce((sum, row) => {
          const valorEsperado = parseFloat(row.monto_esperado || row.monto || 0) || 0;
          const valorPagado = parseFloat(row.monto_pagado || 0) || 0;
          const valorPendiente = parseFloat(row.monto_pendiente) || (valorEsperado - valorPagado);
          return sum + (isNaN(valorPendiente) ? 0 : valorPendiente);
        }, 0);
        
        if (totalEsperado > 0) {
          respuesta += `\n💰 *Resumen:*\n`;
          respuesta += `Total esperado: Bs. ${totalEsperado.toFixed(2)}\n`;
          respuesta += `Total pagado: Bs. ${totalPagado.toFixed(2)}\n`;
          respuesta += `Total pendiente: Bs. ${totalPendiente.toFixed(2)}\n`;
        }
        
        return respuesta.trim();
      }

      // Formato genérico para otros tipos de resultados
      let respuesta = `Se encontraron **${resultados.length}** resultado(s):\n\n`;
      resultados.slice(0, 20).forEach((row, idx) => {
        if (row.nombre && (row.apellido_paterno || row.apellido_materno)) {
          const nombre = `${row.nombre} ${row.apellido_paterno || ''} ${row.apellido_materno || ''}`.trim();
          respuesta += `${idx + 1}. ${nombre}\n`;
        } else {
          const campos = Object.entries(row).slice(0, 3).map(([k, v]) => `${k}: ${v}`).join(', ');
          respuesta += `${idx + 1}. ${campos}\n`;
        }
      });

      if (resultados.length > 20) {
        respuesta += `\n... y ${resultados.length - 20} resultado(s) más.`;
      }

      return respuesta;
    } catch (error) {
      console.error('Error en HerramientaBaseDatos:', error);
      
      // Si el error es de SQL inválido, intentar responder desde el reglamento como fallback
      if (error.message.includes('SQL') || error.message.includes('syntax') || error.message.includes('Error en la consulta')) {
        console.log('⚠️ Error SQL detectado, intentando fallback al reglamento...');
        try {
          const herramientaReglamento = new HerramientaReglamento();
          const respuestaReglamento = await herramientaReglamento.ejecutar(pregunta);
          return respuestaReglamento;
        } catch (reglamentoError) {
          // Si también falla el reglamento, devolver el error original
          return `No pude encontrar información específica en la base de datos. Por favor, reformula tu pregunta o consulta con Secretaría.`;
        }
      }
      
      return `Error al consultar la base de datos: ${error.message}`;
    }
  }
}

class HerramientaNotificacion extends Herramienta {
  constructor(notificacionesService) {
    super('notificacion', 'Procesa comandos de notificación a padres y tutores');
    this.notificacionesService = notificacionesService;
  }

  async ejecutar(pregunta, infoRemitente = null, contextoHistorial = '', infoUsuario = null) {
    // Esta herramienta solo procesa comandos, la ejecución real se hace desde las rutas
    // Retornar instrucciones para el usuario
    return 'Comando de notificación detectado. Por favor, use el endpoint de notificaciones manuales para enviar mensajes.';
  }
}

class HerramientaReglamento extends Herramienta {
  constructor() {
    super('reglamento', 'Responde preguntas sobre el reglamento académico, requisitos, fechas de inscripción, uniformes, etc.');
  }

  async ejecutar(pregunta, infoRemitente = null, contextoHistorial = '', infoUsuario = null) {
    try {
      // Determinar cuántos chunks recuperar según el tipo de pregunta
      // Para preguntas sobre tipos/listas (ej: "qué becas existen"), necesitamos más contexto para capturar tablas completas
      const preguntaLower = pregunta.toLowerCase();
      const necesitaTabla = preguntaLower.includes('qué') || preguntaLower.includes('cuáles') || 
                            preguntaLower.includes('tipos') || preguntaLower.includes('lista') ||
                            preguntaLower.includes('requisitos') || preguntaLower.includes('documentos');
      
      const numChunks = necesitaTabla ? 8 : 5; // Más chunks para capturar tablas completas
      const contexto = await recuperarContextoDesdeReglamento(pregunta, numChunks);
      
      // Personalizar el prompt si hay información del remitente
      let contextoPersonalizado = '';
      if (infoRemitente) {
        if (infoRemitente.nombre_padre) {
          contextoPersonalizado = `\nNOTA: El usuario es el padre del estudiante ${infoRemitente.nombre_estudiante} ${infoRemitente.apellido_paterno || ''}. Puedes personalizar la respuesta refiriéndote a él como "Sr. ${infoRemitente.nombre_padre}".\n`;
        } else if (infoRemitente.nombre_madre) {
          contextoPersonalizado = `\nNOTA: El usuario es la madre del estudiante ${infoRemitente.nombre_estudiante} ${infoRemitente.apellido_paterno || ''}. Puedes personalizar la respuesta refiriéndote a ella como "Sra. ${infoRemitente.nombre_madre}".\n`;
        } else if (infoRemitente.nombre_autorizado) {
          contextoPersonalizado = `\nNOTA: El usuario es una persona autorizada para el estudiante ${infoRemitente.nombre_estudiante} ${infoRemitente.apellido_paterno || ''}.\n`;
        }
      }
      
      // Personalizar según usuario autenticado
      let contextoUsuarioReglamento = '';
      if (infoUsuario) {
        contextoUsuarioReglamento = `\n\nINFORMACIÓN DEL USUARIO AUTENTICADO:\n`;
        contextoUsuarioReglamento += `- Nombre: ${infoUsuario.nombre || 'N/A'}\n`;
        contextoUsuarioReglamento += `- Rol: ${infoUsuario.rol || 'N/A'}\n`;
        contextoUsuarioReglamento += `Puedes referirte a él por su nombre cuando sea apropiado.\n`;
      }
      
      const prompt = `Eres un agente inteligente de una unidad educativa. DEBES LEER Y ENTENDER COMPLETAMENTE los documentos en el CONTEXTO antes de responder.${contextoHistorial}${contextoUsuarioReglamento} 

INSTRUCCIONES CRÍTICAS - LECTURA Y COMPRENSIÓN:

1. LECTURA DETALLADA DEL CONTEXTO:
   - LEE COMPLETAMENTE todos los documentos proporcionados en el CONTEXTO
   - PRESTA ESPECIAL ATENCIÓN a TABLAS, que contienen información estructurada importante
   - Las TABLAS suelen tener columnas como "Tipo", "Porcentaje", "Descripción", "Requisitos", etc.
   - Si ves una TABLA sobre el tema de la pregunta, DEBES incluir TODA la información de esa tabla en tu respuesta
   - No digas "no se detallan" o "no están explícitamente" si la información está en una TABLA del contexto

2. COMPRENSIÓN DE TABLAS:
   - Las tablas pueden estar en formato texto con separadores (|, tabulaciones, etc.)
   - Cada fila de una tabla representa un elemento completo (por ejemplo, un tipo de beca)
   - Si la pregunta es sobre tipos/categorías (ej: "qué becas existen"), DEBES listar TODOS los tipos de la tabla
   - Incluye: nombre/tipo, porcentaje/valor, descripción, y requisitos de CADA elemento de la tabla

3. RESPUESTAS COMPLETAS Y PRECISAS:
   - Responde de forma COMPLETA y DETALLADA sobre el tema que se pregunta
   - Incluye TODA la información relevante que encuentres en el CONTEXTO
   - Si hay una TABLA sobre el tema, lista TODOS los elementos de esa tabla
   - Sé PRECISO y específico, usando exactamente los datos del contexto
   - NO digas "no se detallan" si la información está claramente en el contexto

4. REGLAS ESPECÍFICAS POR TIPO DE PREGUNTA:
   - Si preguntan "qué becas existen" o "tipos de becas": Lista TODAS las becas de la tabla con su porcentaje, descripción y requisitos
   - Si preguntan sobre fechas: Incluye TODAS las fechas relevantes (inicio, actos, períodos, trimestres, etc.)
   - Si preguntan sobre requisitos: Lista TODOS los requisitos sin omitir ninguno
   - Si preguntan sobre documentos: Lista TODOS los documentos necesarios
   - Si preguntan sobre procesos: Explica TODOS los pasos en orden detallado

5. EXCLUSIÓN DE INFORMACIÓN NO RELACIONADA:
   - Solo incluye información directamente relacionada con el tema específico de la pregunta
   - Si la pregunta es sobre "becas", NO incluyas información sobre inscripción general, pasajes, etc.
   - Si la pregunta es sobre "inicio de clases", NO incluyas información sobre pagos, pasajes, becas, etc.

6. BÚSQUEDA EN EL CONTEXTO:
   - Los documentos en el CONTEXTO pueden incluir reglamentos, tablas, listas, y texto estructurado
   - Busca TODA la información relevante al tema de la pregunta en todos los documentos del contexto
   - Si encuentras TABLAS sobre el tema, úsalas como fuente principal de información
   - Si no hay información suficiente en el contexto, explica brevemente que no puedes responder y que consulten con Secretaría

7. FORMATO DE RESPUESTA (IMPORTANTE - Formato para WhatsApp):
   - NO uses formato de tabla con pipes (|) o separadores, ya que WhatsApp no los muestra bien
   - Si hay una tabla en el contexto, convierte esa información a un formato de lista con viñetas (*)
   - Para listar tipos/categorías (ej: tipos de becas):
     * Usa el formato: *Nombre/Tipo* - Porcentaje/Valor
     * Descripción completa
     * Requisitos: lista de requisitos
   - Usa viñetas (*) para organizar información
   - Usa saltos de línea para separar elementos
   - Organiza la información de forma clara y estructurada, pero en formato texto simple
   - Proporciona descripciones completas y precisas
   - Ejemplo correcto de formato:
     * Beca Salud - 25%
     Apoyo para estudiantes con situaciones médicas comprobadas que afecten la economía familiar.
     Requisitos: Informe médico oficial y evaluación socioeconómica.
   - Ejemplo INCORRECTO (NO usar):
     | Tipo de Beca | Porcentaje | Descripción | Requisitos |
     |---|---|---|---|
${contextoPersonalizado}

CONTEXTO (información de documentos oficiales - LEE COMPLETAMENTE, especialmente TABLAS):
${contexto}

PREGUNTA: ${pregunta}

IMPORTANTE: Antes de responder, LEE COMPLETAMENTE el CONTEXTO, especialmente cualquier TABLA relacionada con la pregunta. Responde de forma COMPLETA, PRECISA y DETALLADA usando TODA la información relevante del contexto:`;

      // Límite de tokens suficiente para respuestas completas y detalladas
      const respuesta = await llamarGemini(prompt, 2000); // Suficiente para respuestas completas y detalladas
      
      if (!respuesta || respuesta.trim().length === 0) {
        return 'No encontré información suficiente en el reglamento. Por favor, consulta con Secretaría.';
      }
      
      // Verificar si la respuesta parece estar cortada (termina abruptamente)
      const respuestaTrim = respuesta.trim();
      if (respuestaTrim.length > 0 && !respuestaTrim.match(/[.!?]$/)) {
        // Si no termina con puntuación, puede estar cortada
        console.warn('⚠️ Respuesta puede estar incompleta, intentando obtener más...');
      }
      
      return respuesta;
    } catch (error) {
      console.error('Error en HerramientaReglamento:', error);
      return `Error al consultar el reglamento: ${error.message}`;
    }
  }
}

// ===== AGENTE BASADO EN UTILIDAD =====
function clasificarConsulta(pregunta, infoRemitente = null) {
  const preguntaLower = pregunta.toLowerCase();
  
  // Detectar comandos de notificación (solo para usuarios autenticados con permisos)
  const palabrasNotificacion = [
    'notificar', 'notifica', 'notifique', 'enviar mensaje', 'enviar mensajes',
    'comunicar', 'comunica', 'avisar', 'avisa', 'avisar a todos',
    'notificar a todos', 'notificar a los padres', 'notificar a padres',
    'enviar comunicado', 'comunicado', 'anuncio', 'anunciar'
  ];
  
  const esComandoNotificacion = palabrasNotificacion.some(p => preguntaLower.includes(p));
  if (esComandoNotificacion) {
    return { tipo: 'notificacion', herramienta: 'notificacion', confianza: 0.95 };
  }
  
  // Fecha/Hora
  if (['hoy', 'fecha', 'día', 'día es', 'hora', 'qué día'].some(p => preguntaLower.includes(p))) {
    return { tipo: 'fecha_hora', herramienta: 'fecha_hora', confianza: 0.95 };
  }
  
  // PRIORIDAD: Si hay infoRemitente y pregunta sobre pagos personales → Base de Datos
  if (infoRemitente) {
    const palabrasPagosPersonales = [
      'mi hija', 'mi hijo', 'mi estudiante', 'mis pagos', 'mis mensualidades',
      'cuánto debo', 'cuanto debo', 'cuánto debo pagar', 'cuanto debo pagar',
      'cuánto pago', 'cuanto pago', 'cuánto pagué', 'cuanto pague',
      'qué debo', 'que debo', 'qué debo pagar', 'que debo pagar',
      'cuánto tengo que pagar', 'cuanto tengo que pagar',
      'cuándo vence', 'cuando vence', 'cada qué mes', 'cada que mes',
      'qué meses', 'que meses', 'cuáles meses', 'cuales meses',
      'pagos pendientes', 'deuda', 'deudas', 'pendiente',
      'estado de pagos', 'mis cuotas', 'mis mensualidades'
    ];
    
    const esConsultaPersonalPagos = palabrasPagosPersonales.some(p => preguntaLower.includes(p));
    
    if (esConsultaPersonalPagos) {
      return { tipo: 'base_datos', herramienta: 'base_datos', confianza: 0.95 };
    }
  }
  
  // PRIORIDAD ALTA: Si menciona un nombre específico de estudiante + pagos/información → Base de Datos
  // Detectar patrones como "pagos de [nombre]", "información de [nombre]", etc.
  const patronesNombreEstudiante = [
    /pagos?\s+(de|del|de la)\s+[a-záéíóúñ]+/i,
    /información\s+(de|del|de la|sobre)\s+[a-záéíóúñ]+/i,
    /cuáles?\s+son\s+los\s+pagos\s+(de|del|de la)\s+[a-záéíóúñ]+/i,
    /cuánto\s+(debe|pag[óo]|tiene)\s+[a-záéíóúñ]+/i,
    /estado\s+(de|del)\s+pagos?\s+(de|del|de la)\s+[a-záéíóúñ]+/i,
    /deuda\s+(de|del|de la)\s+[a-záéíóúñ]+/i
  ];
  
  const mencionaEstudianteEspecifico = patronesNombreEstudiante.some(patron => patron.test(pregunta));
  
  // Si menciona pagos/información de un estudiante específico → Base de Datos
  if (mencionaEstudianteEspecifico || preguntaLower.includes('pagos de') || preguntaLower.includes('pago de')) {
    return { tipo: 'base_datos', herramienta: 'base_datos', confianza: 0.95 };
  }
  
  // Base de datos - consultas generales de datos
  const palabrasDatos = [
    'cuántos estudiantes', 'cuantos estudiantes', 'cuántas inscripciones', 'cuantas inscripciones',
    'listar estudiantes', 'mostrar estudiantes', 'ver estudiantes',
    'deuda', 'deudas', 'pendiente de pago', 'pagos pendientes',
    'usuarios del sistema', 'estudiantes inscritos', 'total de',
    'cuánto debe', 'cuanto debe', 'cuánto pagó', 'cuanto pago',
    'cuánto debo', 'cuanto debo', 'cuánto tengo que pagar', 'cuanto tengo que pagar',
    'cuándo vence', 'cuando vence', 'fecha de vencimiento', 'fechas de vencimiento',
    'pagos de', 'pago de', 'estado de pago', 'estado de pagos'
  ];
  
  const esBaseDatos = palabrasDatos.some(p => preguntaLower.includes(p));
  
  if (esBaseDatos) {
    return { tipo: 'base_datos', herramienta: 'base_datos', confianza: 0.90 };
  }
  
  // Reglamento - información general sobre procesos, requisitos, etc.
  // NOTA: Removemos palabras genéricas como "qué", "cuáles" que causan falsos positivos
  const palabrasReglamento = [
    'requisitos', 'requisito', 'inscribir', 'inscripción', 'inscripcion', 'inscribirse',
    'documentos', 'documento', 'necesito', 'necesita', 'traer', 'presentar',
    'uniforme', 'uniformes', 'matrícula', 'matricula',
    'turno', 'turnos', 'horario', 'horarios', 'clases', 'inicio', 'cuándo inicia',
    'cuando inicia', 'fechas', 'fecha de', 'calendario', 'vacaciones',
    'becas', 'beca', 'descuento', 'descuentos', 'aranceles', 'arancel',
    'proceso', 'paso', 'pasos', 'cómo', 'como',
    'reglamento', 'normas', 'norma', 'política', 'politica', 'procedimiento',
    'materiales', 'material', 'útiles', 'utiles', 'escolares',
    'actividades', 'extracurriculares', 'transporte', 'almuerzo',
    'transferencia', 'cambio', 'reinscripción', 'reinscripcion'
  ];
  
  // Solo usar reglamento si NO menciona un estudiante específico y NO es sobre pagos de alguien
  const esReglamento = palabrasReglamento.some(p => preguntaLower.includes(p));
  const esSobrePagosEspecificos = preguntaLower.includes('pagos') && 
                                   (preguntaLower.includes(' de ') || preguntaLower.includes(' del ') || preguntaLower.includes(' de la '));
  
  if (esReglamento && !esSobrePagosEspecificos) {
    return { tipo: 'reglamento', herramienta: 'reglamento', confianza: 0.85 };
  }
  
  // Por defecto: reglamento
  return { tipo: 'reglamento', herramienta: 'reglamento', confianza: 0.75 };
}

// Ejecutar agente
async function ejecutarAgente(pregunta, pool, usuarioId = null, infoRemitente = null, historialConversacion = [], infoUsuario = null) {
  const inicio = Date.now();
  
  // Verificar cache (solo si no hay historial, para mantener coherencia conversacional)
  if (historialConversacion.length === 0) {
    const preguntaHash = crypto.createHash('md5').update(pregunta.toLowerCase().trim()).digest('hex');
    if (cacheRespuestas.has(preguntaHash)) {
      const tiempo = Date.now() - inicio;
      return {
        respuesta: cacheRespuestas.get(preguntaHash),
        herramienta: 'cache',
        clasificacion: 'cache',
        tiempo_ms: tiempo
      };
    }
  }
  
  // Clasificar consulta (pasar infoRemitente para mejor clasificación)
  const clasificacion = clasificarConsulta(pregunta, infoRemitente);
  
  // Preparar contexto del historial
  let contextoHistorial = '';
  if (historialConversacion && historialConversacion.length > 0) {
    contextoHistorial = '\n\nHISTORIAL DE CONVERSACIÓN PREVIA:\n';
    historialConversacion.slice(-5).forEach((msg) => {
      const rol = msg.rol === 'usuario' ? 'Usuario' : 'Asistente';
      contextoHistorial += `${rol}: ${msg.mensaje}\n`;
    });
    contextoHistorial += '\nIMPORTANTE: Considera el historial anterior para dar respuestas coherentes y contextualizadas. Si el usuario hace referencia a algo mencionado antes, usa ese contexto.\n';
  }

  // Preparar contexto del usuario autenticado
  let contextoUsuario = '';
  if (infoUsuario) {
    contextoUsuario = `\n\nINFORMACIÓN DEL USUARIO AUTENTICADO:\n`;
    contextoUsuario += `- Nombre: ${infoUsuario.nombre || 'N/A'}\n`;
    contextoUsuario += `- Usuario: ${infoUsuario.usuario || 'N/A'}\n`;
    contextoUsuario += `- Rol: ${infoUsuario.rol || 'N/A'}\n`;
    contextoUsuario += `\nIMPORTANTE: Personaliza las respuestas según el rol del usuario. `;
    
    // Restricciones según rol
    if (infoUsuario.rol === 'Cajero') {
      contextoUsuario += `Este usuario es Cajero, tiene acceso limitado. No debe ver información sensible de otros usuarios o configuraciones del sistema. `;
    } else if (infoUsuario.rol === 'Secretaria') {
      contextoUsuario += `Este usuario es Secretaria, puede ver información de estudiantes y pagos, pero no configuraciones administrativas. `;
    } else if (infoUsuario.rol === 'Administrador' || infoUsuario.rol === 'Director') {
      contextoUsuario += `Este usuario tiene acceso completo al sistema. `;
    }
    
    contextoUsuario += `Puedes referirte a él por su nombre cuando sea apropiado.\n`;
  }
  
  // Seleccionar y ejecutar herramienta
  let respuesta;
  let herramienta;
  
  try {
    if (clasificacion.herramienta === 'fecha_hora') {
      herramienta = new HerramientaFechaHora();
      respuesta = await herramienta.ejecutar(pregunta, { historial: contextoHistorial });
    } else if (clasificacion.herramienta === 'base_datos') {
      herramienta = new HerramientaBaseDatos(pool);
      respuesta = await herramienta.ejecutar(pregunta, infoRemitente, contextoHistorial, infoUsuario);
    } else if (clasificacion.herramienta === 'notificacion') {
      // Para comandos de notificación, retornar instrucciones para usar el endpoint
      respuesta = `He detectado que quieres enviar una notificación. Para enviar notificaciones a padres y tutores, por favor usa el endpoint de notificaciones manuales:\n\n` +
        `POST /api/notificaciones/enviar-manual\n\n` +
        `Ejemplo de uso:\n` +
        `{\n` +
        `  "mensaje": "Su mensaje aquí. Puede usar {nombre} y {estudiante} para personalizar.",\n` +
        `  "fecha": "2026-01-02",\n` +
        `  "filtros": {\n` +
        `    "nivel_id": 1,\n` +
        `    "curso_id": 2\n` +
        `  }\n` +
        `}\n\n` +
        `O puedes decirme directamente qué mensaje quieres enviar y yo lo procesaré.`;
      herramienta = { nombre: 'notificacion' };
    } else {
      herramienta = new HerramientaReglamento();
      respuesta = await herramienta.ejecutar(pregunta, infoRemitente, contextoHistorial, infoUsuario);
    }
    
    // Guardar en cache solo si no hay historial
    if (historialConversacion.length === 0) {
      const preguntaHash = crypto.createHash('md5').update(pregunta.toLowerCase().trim()).digest('hex');
      cacheRespuestas.set(preguntaHash, respuesta);
    }
    
    const tiempo = Date.now() - inicio;
    return {
      respuesta,
      herramienta: herramienta.nombre,
      clasificacion: clasificacion.tipo,
      tiempo_ms: tiempo
    };
  } catch (error) {
    const tiempo = Date.now() - inicio;
    return {
      respuesta: `Error al procesar la consulta: ${error.message}`,
      herramienta: clasificacion.herramienta,
      clasificacion: clasificacion.tipo,
      tiempo_ms: tiempo
    };
  }
}

// Registrar consulta en logs
function registrarConsulta(pregunta, respuesta, herramienta, clasificacion, tiempoMs, usuarioId = null) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    pregunta,
    herramienta,
    clasificacion,
    tiempo_respuesta_ms: tiempoMs,
    usuario_id: usuarioId
  };
  
  let logs = [];
  if (fs.existsSync(RUTA_LOGS)) {
    try {
      const contenido = fs.readFileSync(RUTA_LOGS, 'utf-8');
      logs = JSON.parse(contenido);
    } catch (error) {
      console.warn('Error al leer logs, creando nuevo archivo');
      logs = [];
    }
  }
  
  logs.push(logEntry);
  
  // Mantener solo los últimos 1000 logs
  if (logs.length > 1000) {
    logs = logs.slice(-1000);
  }
  
  try {
    fs.writeFileSync(RUTA_LOGS, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (error) {
    console.error('⚠️  Error al guardar log:', error);
  }
}

// Obtener reportes de consultas
function obtenerReportesConsultas(limite = 100) {
  if (!fs.existsSync(RUTA_LOGS)) {
    return { consultas: [], total: 0 };
  }
  
  try {
    const contenido = fs.readFileSync(RUTA_LOGS, 'utf-8');
    const logs = JSON.parse(contenido);
    
    const total = logs.length;
    const porHerramienta = {};
    const porClasificacion = {};
    
    logs.slice(-limite).forEach(log => {
      const herramienta = log.herramienta || 'desconocida';
      const clasificacion = log.clasificacion || 'desconocida';
      porHerramienta[herramienta] = (porHerramienta[herramienta] || 0) + 1;
      porClasificacion[clasificacion] = (porClasificacion[clasificacion] || 0) + 1;
    });
    
    return {
      total,
      ultimas_consultas: logs.slice(-limite),
      estadisticas: {
        por_herramienta: porHerramienta,
        por_clasificacion: porClasificacion
      }
    };
  } catch (error) {
    return { error: error.message };
  }
}

// Inicializar agente (cargar reglamento y embeddings)
async function inicializarAgente() {
  // Log silenciado
  try {
    await cargarReglamentoYEmbeddings();
    inicializarGemini();
    
    // Verificar que hay modelos disponibles
    try {
      const modelos = await listarModelosDisponibles();
      if (modelos && modelos.length > 0) {
        // Log silenciado
      } else {
        console.warn('⚠️  No se detectaron modelos disponibles. El agente puede no funcionar correctamente.');
      }
    } catch (error) {
      console.warn('⚠️  No se pudieron verificar modelos al inicio:', error.message);
    }
    
    // Log silenciado
  } catch (error) {
    console.error('❌ Error al inicializar agente:', error);
    throw error;
  }
}

module.exports = {
  ejecutarAgente,
  registrarConsulta,
  obtenerReportesConsultas,
  inicializarAgente,
  obtenerEsquemaBd,
  clasificarConsulta,
  recargarDocumentos
};

