const express = require('express');
const WhatsAppService = require('./whatsappService');
const router = express.Router();
const { authMiddleware } = require('../../middleware/auth');

// Instancia global del servicio de WhatsApp
const whatsappService = new WhatsAppService();

// Inicializar WhatsApp al cargar el módulo
whatsappService.initialize().catch(console.error);

// Ruta para obtener el estado del cliente WhatsApp
router.get('/status', authMiddleware, (req, res) => {
  res.json({
    isReady: whatsappService.isClientReady(),
    qrCode: whatsappService.getQRCode(),
    qrImage: whatsappService.getQRImage()
  });
});

// Ruta para obtener el código QR
router.get('/qr', authMiddleware, (req, res) => {
  const qrCode = whatsappService.getQRCode();
  const qrImage = whatsappService.getQRImage();
  if (qrCode && qrImage) {
    res.json({ qrCode, qrImage });
  } else {
    res.json({ message: 'No hay código QR disponible o el cliente ya está autenticado' });
  }
});

// Ruta para enviar un PDF por WhatsApp
router.post('/send-pdf', authMiddleware, async (req, res) => {
  try {
    const { phoneNumber, pdfPath, message } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'Número de teléfono es requerido' });
    }

    if (!pdfPath) {
      return res.status(400).json({ error: 'Ruta del PDF es requerida' });
    }

    const result = await whatsappService.sendPDF(phoneNumber, pdfPath, message);
    res.json(result);
  } catch (error) {
    console.error('Error en send-pdf:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para enviar un mensaje de texto
router.post('/send-message', authMiddleware, async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({ error: 'Número de teléfono y mensaje son requeridos' });
    }

    const result = await whatsappService.sendMessage(phoneNumber, message);
    res.json(result);
  } catch (error) {
    console.error('Error en send-message:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para cerrar sesión de WhatsApp
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    await whatsappService.logout();
    res.json({ message: 'Sesión de WhatsApp cerrada exitosamente' });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;