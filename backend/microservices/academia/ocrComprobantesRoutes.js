const express = require('express');
const { authMiddleware } = require('../../middleware/auth');
const { obtenerInstancia } = require('./whatsappServiceSingleton');
const {
  listarOcrComprobantes,
  obtenerOcrComprobante,
  obtenerImagenOcr,
  marcarRevisado,
  eliminarTodosComprobantes
} = require('./ocrComprobantesStore');

const router = express.Router();
const whatsappService = obtenerInstancia();

// Listar comprobantes OCR (pendientes o revisados)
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

// Obtener detalle sin imagen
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

// Obtener imagen en base64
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

// Marcar como revisado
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

    // Enviar mensaje de confirmación por WhatsApp
    console.log(`📋 Intentando enviar mensaje de confirmación para comprobante ${req.params.id}...`);
    
    try {
      // Verificar que WhatsApp esté disponible
      if (!whatsappService) {
        console.error('❌ WhatsAppService no está disponible (null)');
        throw new Error('WhatsAppService no está disponible');
      }

      // Verificar que WhatsApp esté conectado
      const isReady = await whatsappService.isClientReady();
      console.log(`📱 Estado de WhatsApp: ${isReady ? 'Conectado' : 'No conectado'}`);
      
      if (!isReady) {
        throw new Error('WhatsApp no está conectado. Por favor, verifique la conexión en el panel de administración.');
      }

      const datos = comprobante.datos || {};
      const numeroRemitente = comprobante.numero_remitente;
      
      console.log(`📞 Número remitente en BD: ${numeroRemitente || 'No disponible'}`);
      console.log(`📝 Observaciones: ${datos.observaciones || 'No disponible'}`);
      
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

      console.log(`📱 Teléfono extraído para enviar: ${telefonoParaEnviar || 'No encontrado'}`);
      console.log(`📝 Descripción del monto: ${remit.descripcionMonto || 'No especificada'}`);

      if (!telefonoParaEnviar) {
        console.warn(`⚠️ No se encontró número de teléfono para enviar confirmación del comprobante ${req.params.id}`);
        throw new Error('No se encontró número de teléfono del remitente');
      }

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

      console.log(`📤 Preparando envío de mensaje a ${telefonoParaEnviar}...`);
      console.log(`📄 Contenido del mensaje (primeros 100 chars): "${mensaje.substring(0, 100)}..."`);
      
      await whatsappService.enviarMensajeANumero(telefonoParaEnviar, mensaje);
      console.log(`✅ ✅ Mensaje de confirmación enviado exitosamente a ${telefonoParaEnviar} para comprobante ${req.params.id}`);
      
    } catch (whatsappError) {
      // No fallar la operación si el envío de WhatsApp falla, pero loguear el error completo
      console.error('❌ ❌ Error al enviar mensaje de confirmación por WhatsApp:');
      console.error('   Mensaje:', whatsappError.message);
      console.error('   Stack:', whatsappError.stack);
      // Continuar con la respuesta exitosa aunque falle el envío
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Error marcando ocr_comprobante como revisado:', error);
    res.status(500).json({ ok: false, message: 'Error al actualizar estado' });
  }
});

module.exports = router;
