const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const QRGenerator = require('../common/qrGenerator');
const fs = require('fs');
const path = require('path');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.qrCode = null;
    this.qrImage = null;
  }

  async initialize() {
    try {
      this.client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox']
        }
      });

      this.client.on('qr', async (qr) => {
        console.log('QR RECIBIDO - Longitud:', qr.length);
        this.qrCode = qr;
        // Generar QR en terminal
        qrcode.generate(qr, { small: true });
        
        // Generar QR como imagen para el frontend
        try {
          this.qrImage = await QRGenerator.generateQRImage(qr);
          console.log('QR generado como imagen exitosamente');
        } catch (error) {
          console.error('Error generando QR como imagen:', error);
        }
      });

      this.client.on('ready', () => {
        console.log('Cliente WhatsApp listo!');
        this.isReady = true;
        this.qrCode = null;
        this.qrImage = null;
      });

      this.client.on('authenticated', () => {
        console.log('Cliente autenticado!');
      });

      this.client.on('auth_failure', (msg) => {
        console.error('Error de autenticación:', msg);
      });

      await this.client.initialize();
    } catch (error) {
      console.error('Error al inicializar WhatsApp:', error);
      throw error;
    }
  }

  async sendPDF(phoneNumber, pdfPath, message = 'Aquí tienes tu formulario de inscripción:') {
    if (!this.isReady) {
      throw new Error('Cliente WhatsApp no está listo');
    }

    try {
      // Verificar que el archivo existe
      const fullPath = path.resolve(pdfPath);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Archivo PDF no encontrado: ${fullPath}`);
      }

      // Formatear número de teléfono (agregar código de país si no está presente)
      let formattedNumber = phoneNumber.replace(/\D/g, '');
      if (!formattedNumber.startsWith('591')) {
        formattedNumber = '591' + formattedNumber;
      }
      formattedNumber += '@c.us';

      // Crear el mensaje con el archivo
      const media = MessageMedia.fromFilePath(fullPath);
      
      await this.client.sendMessage(formattedNumber, media, {
        caption: message
      });

      console.log(`PDF enviado exitosamente a ${phoneNumber}`);
      return { success: true, message: 'PDF enviado exitosamente' };
    } catch (error) {
      console.error('Error al enviar PDF:', error);
      throw error;
    }
  }

  async sendMessage(phoneNumber, message) {
    if (!this.isReady) {
      throw new Error('Cliente WhatsApp no está listo');
    }

    try {
      // Formatear número de teléfono
      let formattedNumber = phoneNumber.replace(/\D/g, '');
      if (!formattedNumber.startsWith('591')) {
        formattedNumber = '591' + formattedNumber;
      }
      formattedNumber += '@c.us';

      await this.client.sendMessage(formattedNumber, message);
      console.log(`Mensaje enviado exitosamente a ${phoneNumber}`);
      return { success: true, message: 'Mensaje enviado exitosamente' };
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      throw error;
    }
  }

  getQRCode() {
    return this.qrCode;
  }

  getQRImage() {
    return this.qrImage;
  }

  isClientReady() {
    return this.isReady;
  }

  async logout() {
    if (this.client) {
      await this.client.destroy();
      this.isReady = false;
    }
  }
}

module.exports = WhatsAppService; 