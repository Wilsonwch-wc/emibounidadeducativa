const express = require('express');
const { authMiddleware } = require('../../middleware/auth');
const {
  listarOcrComprobantes,
  obtenerOcrComprobante,
  obtenerImagenOcr,
  marcarRevisado,
  eliminarTodosComprobantes
} = require('./ocrComprobantesStore');

const router = express.Router();

// Función para enviar mensaje vía backend principal (ya que WhatsApp solo está en backend principal)
async function enviarMensajeViaBackendPrincipal(numero, mensaje, authToken = null) {
  try {
    const http = require('http');
    const https = require('https');
    
    // URL del backend principal (puerto 3001 por defecto)
    const backendPrincipalUrl = process.env.BACKEND_PRINCIPAL_URL || 'http://localhost:3001';
    const url = new URL(`${backendPrincipalUrl}/api/whatsapp/enviar-mensaje`);
    
    const isHttps = url.protocol === 'https:';
    const httpModule = isHttps ? https : http;

    const postData = JSON.stringify({ numero, mensaje });

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    // Agregar token de autenticación si está disponible
    if (authToken) {
      options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    return new Promise((resolve, reject) => {
      const req = httpModule.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const jsonData = JSON.parse(data);
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(jsonData.success);
            } else {
              reject(new Error(jsonData.error || `Error HTTP ${res.statusCode}`));
            }
          } catch (parseError) {
            reject(new Error(`Error parseando respuesta: ${parseError.message}`));
          }
        });
      });

      req.on('error', (error) => {
        reject(new Error(`Error de conexión: ${error.message}`));
      });

      req.write(postData);
      req.end();
    });
  } catch (error) {
    console.error('❌ Error enviando mensaje vía backend principal:', error.message);
    throw error;
  }
}

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { estado, limite } = req.query;
    const items = await listarOcrComprobantes({ estado, limite: limite || 100 });
    res.json({ ok: true, items });
  } catch (error) {
    console.error('Error listando ocr_comprobantes:', error);
    res.status(500).json({ ok: false, message: 'Error al listar comprobantes OCR' });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const item = await obtenerOcrComprobante(req.params.id);
    if (!item) return res.status(404).json({ ok: false, message: 'No encontrado' });
    res.json({ ok: true, item });
  } catch (error) {
    console.error('Error obteniendo ocr_comprobante:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener comprobante OCR' });
  }
});

router.get('/:id/imagen', authMiddleware, async (req, res) => {
  try {
    const img = await obtenerImagenOcr(req.params.id);
    if (!img) return res.status(404).json({ ok: false, message: 'Imagen no encontrada' });
    res.json({ ok: true, ...img });
  } catch (error) {
    console.error('Error obteniendo imagen de ocr_comprobante:', error);
    res.status(500).json({ ok: false, message: 'Error al obtener imagen' });
  }
});

// Eliminar todos los comprobantes (útil para pruebas)
router.delete('/todos', authMiddleware, async (req, res) => {
  try {
    const eliminados = await eliminarTodosComprobantes();
    res.json({ ok: true, message: `Se eliminaron ${eliminados} comprobante(s)` });
  } catch (error) {
    console.error('Error eliminando todos los comprobantes:', error);
    res.status(500).json({ ok: false, message: 'Error al eliminar comprobantes' });
  }
});

router.patch('/:id/revisar', authMiddleware, async (req, res) => {
  try {
    const observaciones = req.body?.observaciones || null;
    
    // Obtener los datos del comprobante antes de marcarlo como revisado
    const comprobante = await obtenerOcrComprobante(req.params.id);
    if (!comprobante) {
      return res.status(404).json({ ok: false, message: 'Comprobante no encontrado' });
    }

    // Marcar como revisado
    await marcarRevisado(req.params.id, req.user?.id || null, observaciones);

    // Enviar mensaje de confirmación por WhatsApp vía backend principal
    console.log(`📋 [backend-cajas] Intentando enviar mensaje de confirmación para comprobante ${req.params.id}...`);
    
    try {
      const datos = comprobante.datos || {};
      const numeroRemitente = comprobante.numero_remitente;
      
      // Extraer datos del remitente desde observaciones si están disponibles
      const parseRemitente = (obs) => {
        const txt = String(obs || '');
        const get = (re) => {
          const m = txt.match(re);
          return m ? String(m[1]).trim() : null;
        };
        return {
          nombre: get(/Nombre\s+remitente:\s*([^|;]+)/i),
          telefono: get(/Tel[eé]fono\s+remitente:\s*([^|;]+)/i),
          descripcionMonto: get(/Descripci[oó]n\s+del\s+monto:\s*([^|;]+)/i)
        };
      };

      const remit = parseRemitente(datos.observaciones);
      const telefonoParaEnviar = remit.telefono || numeroRemitente;

      console.log(`📱 [backend-cajas] Teléfono para enviar: ${telefonoParaEnviar || 'No encontrado'}`);
      console.log(`📝 [backend-cajas] Descripción del monto: ${remit.descripcionMonto || 'No especificada'}`);

      if (!telefonoParaEnviar) {
        console.warn(`⚠️ [backend-cajas] No se encontró número de teléfono para enviar confirmación del comprobante ${req.params.id}`);
      } else {
        // Construir mensaje de confirmación simplificado
        const monto = datos.monto_detectado ? `${datos.monto_detectado} ${datos.moneda || 'BOB'}` : 'No especificado';
        const fecha = datos.fecha_detectada || 'No especificada';
        const banco = datos.banco_detectado || 'No especificado';
        
        // Formatear fecha de manera más legible si está disponible
        let fechaFormateada = fecha;
        if (fecha && fecha !== 'No especificada' && fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const [año, mes, dia] = fecha.split('-');
          const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
          fechaFormateada = `${dia} de ${meses[parseInt(mes) - 1]} de ${año}`;
        }
        
        // Personalizar saludo con nombre del remitente
        const nombreRemitente = remit.nombre || 'Estimado/a';
        const saludo = remit.nombre ? `${nombreRemitente}` : 'Estimado/a';
        
        const mensaje = 
          `✅ *Comprobante revisado*\n\n` +
          `Se recibió comprobante de pago:\n\n` +
          `*Monto:* ${monto}\n` +
          `*Fecha:* ${fechaFormateada}\n` +
          `*Banco:* ${banco}\n\n` +
          `En un momento actualizaremos la cuota.`;

        try {
          // Obtener token del usuario autenticado desde el request
          const authToken = req.headers.authorization?.replace('Bearer ', '') || null;
          
          // Enviar mensaje vía backend principal
          await enviarMensajeViaBackendPrincipal(telefonoParaEnviar, mensaje, authToken);
          console.log(`✅ [backend-cajas] Mensaje de confirmación enviado exitosamente a ${telefonoParaEnviar} para comprobante ${req.params.id}`);
        } catch (whatsappSendError) {
          console.error(`❌ [backend-cajas] Error al enviar mensaje de confirmación a ${telefonoParaEnviar}:`, whatsappSendError.message);
          // No relanzar el error para que la operación de marcar como revisado se complete
        }
      }
    } catch (whatsappError) {
      // No fallar la operación si el envío de WhatsApp falla, solo loguear
      console.error('⚠️ [backend-cajas] Error en proceso de envío de mensaje por WhatsApp:', whatsappError.message);
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Error marcando ocr_comprobante como revisado:', error);
    res.status(500).json({ ok: false, message: 'Error al actualizar estado' });
  }
});

module.exports = router;
