const express = require('express');
const router = express.Router();
const aiChatbotService = require('../common/ai-chatbot-service');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// Cliente de WhatsApp
let client;

// Inicializar cliente de WhatsApp
function initializeWhatsApp() {
  client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  });

  // Evento cuando el cliente está listo
  client.on('ready', () => {
    console.log('🤖 Chatbot de IA conectado a WhatsApp');
  });

  // Evento cuando se recibe un mensaje
  client.on('message', async (message) => {
    try {
      // Ignorar mensajes del propio bot
      if (message.fromMe) return;

      console.log(`📱 Mensaje recibido de ${message.from}: ${message.body}`);

      // Procesar mensaje con IA
      const response = await aiChatbotService.processMessage(message.from, message.body);

      // Enviar respuesta
      if (response && response.content) {
        await client.sendMessage(message.from, response.content);
        console.log(`🤖 Respuesta enviada: ${response.content}`);
      }

    } catch (error) {
      console.error('Error procesando mensaje de WhatsApp:', error);
      
      // Respuesta de error
      await client.sendMessage(message.from, 
        'Lo siento, estoy teniendo problemas técnicos. Por favor, intenta más tarde o contacta directamente a la administración.'
      );
    }
  });

  // Evento de autenticación
  client.on('qr', (qr) => {
    console.log('📱 Escanea este código QR para conectar WhatsApp:');
    qrcode.generate(qr, { small: true });
  });

  // Evento de autenticación exitosa
  client.on('authenticated', () => {
    console.log('✅ WhatsApp autenticado exitosamente');
  });

  // Evento de desconexión
  client.on('disconnected', (reason) => {
    console.log('❌ WhatsApp desconectado:', reason);
  });

  // Inicializar cliente
  client.initialize();
}

// Inicializar WhatsApp al cargar el módulo
initializeWhatsApp();

// Ruta para obtener estado de conexión
router.get('/status', (req, res) => {
  const status = {
    connected: client ? client.isConnected : false,
    authenticated: client ? client.isAuthenticated : false,
    timestamp: new Date().toISOString()
  };
  
  res.json(status);
});

// Ruta para enviar mensaje de prueba
router.post('/send-test', async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;
    
    if (!phoneNumber || !message) {
      return res.status(400).json({ 
        success: false, 
        message: 'Número de teléfono y mensaje son requeridos' 
      });
    }

    if (!client || !client.isConnected) {
      return res.status(500).json({ 
        success: false, 
        message: 'WhatsApp no está conectado' 
      });
    }

    // Enviar mensaje
    await client.sendMessage(phoneNumber, message);
    
    res.json({ 
      success: true, 
      message: 'Mensaje enviado exitosamente' 
    });

  } catch (error) {
    console.error('Error enviando mensaje de prueba:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error enviando mensaje',
      error: error.message 
    });
  }
});

// Ruta para reiniciar conexión de WhatsApp
router.post('/restart', async (req, res) => {
  try {
    if (client) {
      await client.destroy();
    }
    
    // Reinicializar
    initializeWhatsApp();
    
    res.json({ 
      success: true, 
      message: 'WhatsApp reiniciado exitosamente' 
    });

  } catch (error) {
    console.error('Error reiniciando WhatsApp:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error reiniciando WhatsApp',
      error: error.message 
    });
  }
});

// Ruta para obtener estadísticas del chatbot
router.get('/stats', async (req, res) => {
  try {
    // Aquí puedes agregar estadísticas como:
    // - Mensajes procesados
    // - Consultas más frecuentes
    // - Tiempo de respuesta promedio
    // - Satisfacción del usuario
    
    const stats = {
      totalMessages: 0, // Implementar contador
      averageResponseTime: 0, // Implementar métrica
      mostFrequentQueries: [], // Implementar análisis
      satisfactionRate: 0, // Implementar métrica
      timestamp: new Date().toISOString()
    };
    
    res.json(stats);

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo estadísticas',
      error: error.message 
    });
  }
});

// Ruta para configurar respuestas personalizadas
router.post('/configure', async (req, res) => {
  try {
    const { 
      welcomeMessage, 
      businessHours, 
      contactInfo, 
      appointmentSlots 
    } = req.body;

    // Aquí puedes guardar la configuración en la base de datos
    // y actualizar el contexto del chatbot

    res.json({ 
      success: true, 
      message: 'Configuración actualizada exitosamente' 
    });

  } catch (error) {
    console.error('Error configurando chatbot:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error configurando chatbot',
      error: error.message 
    });
  }
});

// Ruta para obtener historial de conversaciones
router.get('/conversations/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    
    // Aquí puedes implementar el historial de conversaciones
    // desde la base de datos
    
    const conversations = []; // Implementar consulta a BD
    
    res.json({
      success: true,
      phoneNumber,
      conversations
    });

  } catch (error) {
    console.error('Error obteniendo conversaciones:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo conversaciones',
      error: error.message 
    });
  }
});

module.exports = router; 