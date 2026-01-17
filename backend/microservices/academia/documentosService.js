// ===== SERVICIO DE PROCESAMIENTO DE DOCUMENTOS PARA EL AGENTE INTELIGENTE =====
// Procesa documentos Word y PDF para extraer texto y almacenarlo en la BD

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const pool = require('./config');

// Directorio para almacenar documentos subidos
const DOCUMENTOS_DIR = path.join(__dirname, 'documentos_agente');

// Crear directorio si no existe
if (!fs.existsSync(DOCUMENTOS_DIR)) {
  fs.mkdirSync(DOCUMENTOS_DIR, { recursive: true });
}

// Inicializar tabla de documentos
async function inicializarTablaDocumentos() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS documentos_agente (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(255) NOT NULL,
        tipo ENUM('reglamento', 'becas', 'inscripcion', 'otros') DEFAULT 'otros',
        formato ENUM('pdf', 'docx', 'txt') NOT NULL,
        ruta_archivo VARCHAR(500) NOT NULL,
        texto_extraido LONGTEXT,
        tamanio_bytes INT,
        activo BOOLEAN DEFAULT TRUE,
        creado_por INT,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_tipo (tipo),
        INDEX idx_activo (activo),
        INDEX idx_creado (creado_en)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Tabla de documentos del agente inicializada');
  } catch (error) {
    console.error('❌ Error al inicializar tabla de documentos:', error);
    throw error;
  }
}

// Procesar archivo PDF
async function procesarPDF(rutaArchivo) {
  try {
    const dataBuffer = fs.readFileSync(rutaArchivo);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('Error al procesar PDF:', error);
    throw new Error(`Error al procesar PDF: ${error.message}`);
  }
}

// Procesar archivo Word (DOCX)
async function procesarDOCX(rutaArchivo) {
  try {
    const result = await mammoth.extractRawText({ path: rutaArchivo });
    return result.value;
  } catch (error) {
    console.error('Error al procesar DOCX:', error);
    throw new Error(`Error al procesar Word: ${error.message}`);
  }
}

// Procesar archivo de texto
async function procesarTXT(rutaArchivo) {
  try {
    return fs.readFileSync(rutaArchivo, 'utf-8');
  } catch (error) {
    console.error('Error al procesar TXT:', error);
    throw new Error(`Error al procesar texto: ${error.message}`);
  }
}

// Guardar documento en el sistema
async function guardarDocumento(archivo, tipo, usuarioId) {
  await inicializarTablaDocumentos();

  const extension = path.extname(archivo.originalname).toLowerCase();
  const nombreArchivo = `${Date.now()}-${archivo.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  const rutaArchivo = path.join(DOCUMENTOS_DIR, nombreArchivo);

  // Guardar archivo en disco
  fs.writeFileSync(rutaArchivo, archivo.buffer);

  // Determinar formato
  let formato = 'txt';
  if (extension === '.pdf') formato = 'pdf';
  else if (extension === '.docx' || extension === '.doc') formato = 'docx';
  else if (extension === '.txt') formato = 'txt';
  else {
    throw new Error(`Formato no soportado: ${extension}`);
  }

  // Extraer texto según el formato
  let textoExtraido = '';
  try {
    if (formato === 'pdf') {
      textoExtraido = await procesarPDF(rutaArchivo);
    } else if (formato === 'docx') {
      textoExtraido = await procesarDOCX(rutaArchivo);
    } else if (formato === 'txt') {
      textoExtraido = await procesarTXT(rutaArchivo);
    }
  } catch (error) {
    // Si falla la extracción, eliminar el archivo y lanzar error
    fs.unlinkSync(rutaArchivo);
    throw error;
  }

  // Guardar en base de datos
  const [result] = await pool.query(`
    INSERT INTO documentos_agente 
    (nombre, tipo, formato, ruta_archivo, texto_extraido, tamanio_bytes, creado_por)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    archivo.originalname,
    tipo || 'otros',
    formato,
    rutaArchivo,
    textoExtraido,
    archivo.size,
    usuarioId
  ]);

  return {
    id: result.insertId,
    nombre: archivo.originalname,
    tipo: tipo || 'otros',
    formato,
    tamanio_bytes: archivo.size,
    texto_extraido: textoExtraido.substring(0, 200) + '...' // Preview
  };
}

// Obtener todos los documentos activos
async function obtenerDocumentos(activos = true) {
  await inicializarTablaDocumentos();

  const query = activos
    ? `SELECT * FROM documentos_agente WHERE activo = TRUE ORDER BY creado_en DESC`
    : `SELECT * FROM documentos_agente ORDER BY creado_en DESC`;

  const [documentos] = await pool.query(query);
  return documentos;
}

// Obtener documento por ID
async function obtenerDocumentoPorId(id) {
  await inicializarTablaDocumentos();

  const [documentos] = await pool.query(
    `SELECT * FROM documentos_agente WHERE id = ?`,
    [id]
  );

  return documentos.length > 0 ? documentos[0] : null;
}

// Eliminar documento (marcar como inactivo o eliminar físicamente)
async function eliminarDocumento(id, eliminarFisico = false) {
  await inicializarTablaDocumentos();

  const documento = await obtenerDocumentoPorId(id);
  if (!documento) {
    throw new Error('Documento no encontrado');
  }

  if (eliminarFisico) {
    // Eliminar archivo físico
    if (fs.existsSync(documento.ruta_archivo)) {
      fs.unlinkSync(documento.ruta_archivo);
    }
    // Eliminar de BD
    await pool.query(`DELETE FROM documentos_agente WHERE id = ?`, [id]);
  } else {
    // Solo marcar como inactivo
    await pool.query(`UPDATE documentos_agente SET activo = FALSE WHERE id = ?`, [id]);
  }

  return { success: true };
}

// Activar documento
async function activarDocumento(id) {
  await inicializarTablaDocumentos();

  await pool.query(`UPDATE documentos_agente SET activo = TRUE WHERE id = ?`, [id]);
  return { success: true };
}

// Obtener todos los textos de documentos activos para el agente
async function obtenerTextosDocumentosActivos() {
  await inicializarTablaDocumentos();

  const [documentos] = await pool.query(`
    SELECT id, nombre, tipo, texto_extraido 
    FROM documentos_agente 
    WHERE activo = TRUE 
    ORDER BY tipo, nombre
  `);

  return documentos;
}

module.exports = {
  inicializarTablaDocumentos,
  guardarDocumento,
  obtenerDocumentos,
  obtenerDocumentoPorId,
  eliminarDocumento,
  activarDocumento,
  obtenerTextosDocumentosActivos,
  procesarPDF,
  procesarDOCX,
  procesarTXT
};

