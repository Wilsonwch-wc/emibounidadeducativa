const express = require('express');
const { obtenerInstancia } = require('./whatsappServiceSingleton');
const router = express.Router();
const { authMiddleware } = require('../../middleware/auth');

// Obtener instancia única del servicio de WhatsApp
const whatsappService = obtenerInstancia();

// Inicializar WhatsApp (solo desde este módulo principal)
const { inicializar } = require('./whatsappServiceSingleton');
inicializar().catch((error) => {
  console.error('❌ Error al inicializar servicio de WhatsApp:', error.message);
});

// Ruta para obtener el estado del cliente WhatsApp
router.get('/status', authMiddleware, async (req, res) => {
  try {
    // Verificar realmente si el cliente está conectado (como en el proyecto Entradas)
    const isReady = await whatsappService.isClientReady();
    const qrCode = whatsappService.getQRCode();
    const qrImage = whatsappService.getQRImage();
    const phoneNumber = await whatsappService.getPhoneNumber();
    
    res.json({
      success: true,
      isReady,
      qrCode: isReady ? null : qrCode,
      qrImage: isReady ? null : qrImage,
      phoneNumber
    });
  } catch (error) {
    console.error('❌ Error al obtener estado de WhatsApp:', error);
    res.status(500).json({ 
      success: false,
      error: 'Error al obtener el estado de WhatsApp',
      isReady: false,
      qrCode: null,
      qrImage: null,
      phoneNumber: null
    });
  }
});

// Ruta para cerrar sesión de WhatsApp
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    await whatsappService.logout();
    
    // Limpiar archivos de autenticación para forzar nuevo QR
    const fs = require('fs');
    const path = require('path');
    const authPath = path.join(process.cwd(), '.wwebjs_auth');
    
    try {
      if (fs.existsSync(authPath)) {
        fs.rmSync(authPath, { recursive: true, force: true });
        console.log('✅ Archivos de autenticación eliminados');
      }
    } catch (cleanError) {
      console.warn('⚠️ No se pudieron eliminar archivos de autenticación:', cleanError.message);
    }
    
    // Reiniciar después de cerrar sesión
    setTimeout(async () => {
      try {
        await whatsappService.initialize();
        console.log('✅ WhatsApp reiniciado después de logout');
      } catch (err) {
        console.error('❌ Error al reiniciar WhatsApp:', err);
      }
    }, 2000);
    
    res.json({ 
      success: true,
      message: 'Sesión de WhatsApp cerrada exitosamente. El servicio se está reiniciando...'
    });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({ 
      success: false,
      error: error.message,
      message: 'Error al cerrar sesión'
    });
  }
});

// Ruta para reiniciar/forzar reinicio del servicio de WhatsApp
router.post('/reiniciar', authMiddleware, async (req, res) => {
  try {
    console.log('🔄 Reiniciando servicio de WhatsApp...');
    
    // Cerrar sesión si hay cliente activo
    if (whatsappService.client) {
      try {
        await whatsappService.logout();
      } catch (logoutError) {
        console.warn('⚠️ Error al cerrar sesión previa:', logoutError.message);
      }
    }
    
    // Limpiar archivos de autenticación para forzar nuevo QR
    const fs = require('fs');
    const path = require('path');
    const authPath = path.join(process.cwd(), '.wwebjs_auth');
    
    try {
      if (fs.existsSync(authPath)) {
        fs.rmSync(authPath, { recursive: true, force: true });
        console.log('✅ Archivos de autenticación eliminados');
      }
    } catch (cleanError) {
      console.warn('⚠️ No se pudieron eliminar archivos de autenticación:', cleanError.message);
    }
    
    // Resetear estado del servicio
    whatsappService.client = null;
    whatsappService.isReady = false;
    whatsappService.qrCode = null;
    whatsappService.qrImage = null;
    whatsappService.phoneNumber = null;
    whatsappService.initializing = false;
    
    // Esperar un momento antes de reinicializar
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Reinicializar
    try {
      await whatsappService.initialize();
      console.log('✅ WhatsApp reiniciado correctamente');
      
      res.json({ 
        success: true,
        message: 'Servicio de WhatsApp reiniciado. El código QR debería aparecer en breve.'
      });
    } catch (initError) {
      console.error('❌ Error al reinicializar WhatsApp:', initError);
      res.status(500).json({ 
        success: false,
        error: initError.message,
        message: 'Error al reinicializar el servicio'
      });
    }
  } catch (error) {
    console.error('Error en reiniciar:', error);
    res.status(500).json({ 
      success: false,
      error: error.message,
      message: 'Error al reiniciar el servicio'
    });
  }
});

module.exports = router;
