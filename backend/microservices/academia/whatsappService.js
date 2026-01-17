// Configurar dotenv sin logs - silenciar temporalmente todos los métodos de consola
const originalLog = console.log;
const originalInfo = console.info;
const originalWarn = console.warn;
console.log = () => {};
console.info = () => {};
console.warn = () => {};
require('dotenv').config();
console.log = originalLog;
console.info = originalInfo;
console.warn = originalWarn;
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const QRGenerator = require('./qrGenerator');
const pool = require('./config');
const { ejecutarAgente } = require('./agenteInteligente');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.qrCode = null;
    this.qrImage = null;
    this.phoneNumber = null;
    this.initializing = false;
  }

  async initialize() {
    // Evitar múltiples inicializaciones simultáneas
    if (this.initializing) {
      return;
    }

    if (this.client) {
      return;
    }

    this.initializing = true;

    try {
      // Resetear estado
      this.isReady = false;
      this.qrCode = null;
      this.qrImage = null;
      this.phoneNumber = null;

      this.client = new Client({
        authStrategy: new LocalAuth({
          dataPath: path.join(process.cwd(), '.wwebjs_auth')
        }),
        puppeteer: {
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
          ]
        }
      });

      // Evento QR - se dispara cuando se genera un nuevo QR
      this.client.on('qr', async (qr) => {
        this.qrCode = qr;
        
        try {
          this.qrImage = await QRGenerator.generateQRImage(qr);
        } catch (error) {
          console.error('❌ Error generando QR como imagen:', error);
        }
      });

      // Evento authenticated - se dispara cuando se escanea el QR
      this.client.on('authenticated', () => {
        this.qrCode = null;
        this.qrImage = null;
        
        // Verificar periódicamente si el cliente está listo después de autenticarse
        // El evento 'ready' a veces no se dispara, así que verificamos manualmente
        let intentos = 0;
        const maxIntentos = 40; // 40 intentos = 20 segundos
        
        const verificarListo = setInterval(async () => {
          intentos++;
          try {
            if (this.client) {
              // Intentar obtener el estado del cliente
              const state = await this.client.getState();
              
              // Si el estado es CONNECTED, marcar como listo (incluso si info no está disponible aún)
              if (state === 'CONNECTED') {
                this.isReady = true;
                this.qrCode = null;
                this.qrImage = null;
                
                // Intentar obtener el número de teléfono en segundo plano (no bloquear)
                this.obtenerNumeroTelefono().catch(() => {
                  // Ignorar errores, el número se obtendrá más tarde
                });
                
                clearInterval(verificarListo);
                return;
              }
            }
          } catch (error) {
            // Aún no está listo, continuar verificando
            if (intentos >= maxIntentos) {
              console.warn('⚠️ No se pudo verificar que el cliente esté listo después de autenticarse');
              clearInterval(verificarListo);
            }
          }
        }, 500); // Verificar cada 500ms
      });

      // Evento ready - se dispara cuando el cliente está completamente listo
      this.client.on('ready', async () => {
        this.isReady = true;
        this.qrCode = null;
        this.qrImage = null;
        
        // Obtener número de teléfono en segundo plano
        this.obtenerNumeroTelefono().catch(() => {
          // El número se intentará obtener más tarde
        });
      });

      // Evento auth_failure
      this.client.on('auth_failure', (msg) => {
        console.error('❌ Error de autenticación:', msg);
        this.isReady = false;
        this.qrCode = null;
        this.qrImage = null;
        this.phoneNumber = null;
      });

      // Evento disconnected
      this.client.on('disconnected', (reason) => {
        console.warn('⚠️ Cliente WhatsApp desconectado:', reason);
        this.isReady = false;
        this.qrCode = null;
        this.qrImage = null;
        this.phoneNumber = null;
      });

      // Listener para mensajes entrantes - Integración con agente inteligente
      this.client.on('message', async (message) => {
        try {
          // Ignorar mensajes propios y de grupos
          if (message.from === 'status@broadcast' || message.from.includes('@g.us') || message.fromMe) {
            return;
          }

          // Obtener número del remitente y normalizarlo
          const numeroRemitente = message.from.split('@')[0];
          const numeroNormalizado = this.normalizarNumero(numeroRemitente);
          
          // Buscar información del remitente en la base de datos
          const infoRemitente = await this.buscarRemitenteEnBD(numeroNormalizado, pool);

          let textoMensaje = '';

          // Manejar diferentes tipos de mensajes
          if (message.type === 'chat') {
            textoMensaje = message.body?.trim() || '';
          } else if (message.type === 'ptt' || message.type === 'audio') {
            // Procesar mensaje de audio
            try {
              console.log(`🎤 Audio recibido de ${message.from.split('@')[0]}, tipo: ${message.type}, procesando...`);
              
              // Descargar el audio
              const media = await message.downloadMedia();
              
              if (!media) {
                console.error('❌ No se pudo descargar el audio');
                await message.reply('❌ No pude procesar el audio. Por favor, intenta enviar tu consulta por texto.');
                return;
              }

              console.log(`📦 Audio descargado - MIME type: ${media.mimetype}, tamaño: ${media.data ? media.data.length : 0} bytes`);

              // Convertir audio a texto usando múltiples opciones gratuitas
              textoMensaje = await this.convertirAudioATexto(media);
              
              if (!textoMensaje || textoMensaje.trim().length === 0) {
                console.error('❌ No se pudo transcribir el audio - todas las opciones fallaron');
                await message.reply('❌ No pude entender el audio. Por favor, intenta enviar tu consulta por texto o habla más claro.');
                return;
              }

              console.log(`📝 Audio transcrito: ${textoMensaje.substring(0, 50)}${textoMensaje.length > 50 ? '...' : ''}`);
              
              // Responder confirmando que se recibió el audio
              await message.reply(`✅ Audio recibido. Procesando: "${textoMensaje.substring(0, 100)}${textoMensaje.length > 100 ? '...' : ''}"`);
              
            } catch (error) {
              console.error('Error procesando audio:', error);
              await message.reply('❌ Hubo un error al procesar tu audio. Por favor, envía tu consulta por texto.');
              return;
            }
          } else {
            return;
          }

          if (!textoMensaje || textoMensaje.length === 0) {
            return;
          }

          // Mensaje de bienvenida - Solo si es un saludo simple sin pregunta adicional
          const textoLower = textoMensaje.toLowerCase().trim();
          
          // Palabras que indican que hay una pregunta/consulta después del saludo
          const palabrasConsulta = ['quiero', 'necesito', 'deseo', 'cuánto', 'cuanto', 'cuál', 'cual', 'qué', 'que', 'cuánta', 'cuanta', 'cuántos', 'cuantos', 'cuántas', 'cuantas', 'pagar', 'debo', 'tengo', 'saber', 'información', 'consultar', 'preguntar', 'mensualidad', 'cuota', 'deuda', 'pendiente', '?', '¿'];
          
          // Verificar si tiene consulta (más estricto: debe estar después de "hola")
          const tieneConsulta = palabrasConsulta.some(palabra => {
            const indicePalabra = textoLower.indexOf(palabra);
            const indiceHola = textoLower.indexOf('hola');
            // La palabra de consulta debe estar después de "hola" o el mensaje debe tener más de 10 caracteres
            return indicePalabra !== -1 && (indicePalabra > indiceHola || textoLower.length > 10);
          });
          
          // Es saludo simple solo si:
          // 1. Es exactamente un saludo (sin nada más)
          // 2. O empieza con "hola" pero NO tiene consulta Y es muy corto (menos de 10 caracteres)
          const esSaludoSimple = (
            textoLower === 'hola' || 
            textoLower === 'hi' || 
            textoLower === 'buenos días' || 
            textoLower === 'buenas tardes' || 
            textoLower === 'buenas noches' || 
            textoLower === 'buen día' ||
            textoLower === 'hola!' ||
            textoLower === 'hola 👋' ||
            (textoLower.startsWith('hola') && textoLower.length <= 10 && !tieneConsulta)
          );
          
          if (esSaludoSimple) {
            let saludo = '¡Hola! 👋';
            
            // Personalizar saludo si se encontró información del remitente
            if (infoRemitente) {
              if (infoRemitente.nombre_padre) {
                saludo = `¡Hola Sr. ${infoRemitente.nombre_padre}! 👋`;
              } else if (infoRemitente.nombre_madre) {
                saludo = `¡Hola Sra. ${infoRemitente.nombre_madre}! 👋`;
              } else if (infoRemitente.nombre_autorizado) {
                saludo = `¡Hola ${infoRemitente.nombre_autorizado}! 👋`;
              }
            }
            
            await message.reply(`${saludo} Le saluda el sistema de atención inteligente de la Unidad Educativa Sinai Montessori. Estoy aquí para ayudarle con:\n\n📋 Consultas sobre el reglamento de inscripción\n📊 Información sobre estudiantes y pagos\n📅 Fechas y requisitos\n\n¿En qué puedo ayudarle?`);
            return;
          }
          
          // Si contiene "hola" pero también tiene una pregunta, agregar saludo personalizado al inicio de la respuesta
          let saludoInicial = '';
          if (textoLower.includes('hola') && infoRemitente) {
            if (infoRemitente.nombre_padre) {
              saludoInicial = `¡Hola Sr. ${infoRemitente.nombre_padre}! 👋\n\n`;
            } else if (infoRemitente.nombre_madre) {
              saludoInicial = `¡Hola Sra. ${infoRemitente.nombre_madre}! 👋\n\n`;
            } else if (infoRemitente.nombre_autorizado) {
              saludoInicial = `¡Hola ${infoRemitente.nombre_autorizado}! 👋\n\n`;
            }
          }

          // Ignorar comandos del sistema
          if (textoMensaje.startsWith('/')) {
            return;
          }

          console.log(`📱 Mensaje recibido de ${numeroRemitente}${infoRemitente ? ` (${infoRemitente.nombre_padre || infoRemitente.nombre_madre || infoRemitente.nombre_autorizado || 'Registrado'})` : ' (No registrado)'}: ${textoMensaje.substring(0, 50)}${textoMensaje.length > 50 ? '...' : ''}`);

          // Procesar con agente inteligente (pasar información del remitente si está disponible)
          try {
            const resultado = await ejecutarAgente(textoMensaje, pool, null, infoRemitente);
            
            let respuesta = resultado.respuesta
              .replace(/\*\*(.*?)\*\*/g, '*$1*')
              .replace(/\n{3,}/g, '\n\n')
              .trim();
            
            // Agregar saludo personalizado al inicio si hay uno y la respuesta no lo incluye
            if (saludoInicial && !respuesta.toLowerCase().includes('hola')) {
              respuesta = saludoInicial + respuesta;
            }
            
            if (respuesta.length > 4000) {
              respuesta = respuesta.substring(0, 4000) + '\n\n... (mensaje truncado)';
            }
            
            await message.reply(respuesta);
            console.log(`✅ Respuesta enviada a ${numeroRemitente}`);
          } catch (error) {
            console.error('Error al procesar mensaje con agente:', error);
            await message.reply('❌ Lo siento, hubo un error al procesar tu consulta. Por favor, intenta de nuevo.');
          }
        } catch (error) {
          console.error('Error en listener de mensajes WhatsApp:', error);
        }
      });

      await this.client.initialize();
      
    } catch (error) {
      console.error('❌ Error al inicializar WhatsApp:', error.message);
      
      // Limpiar en caso de error
      this.client = null;
      this.isReady = false;
      this.qrCode = null;
      this.qrImage = null;
      this.phoneNumber = null;
      
      // No reintentar automáticamente para evitar loops
      throw error;
    } finally {
      this.initializing = false;
    }
  }

  getQRCode() {
    return this.qrCode;
  }

  getQRImage() {
    return this.qrImage;
  }

  async isClientReady() {
    // Si ya está marcado como listo, verificar que realmente lo esté
    if (this.isReady && this.client) {
      try {
        const state = await this.client.getState();
        if (state === 'CONNECTED') {
          // Si el estado es CONNECTED, está listo (incluso si info no está disponible)
          // Intentar obtener número en segundo plano si no lo tenemos
          if (!this.phoneNumber) {
            this.obtenerNumeroTelefono().catch(() => {});
          }
          return true;
        } else {
          this.isReady = false;
          return false;
        }
      } catch (error) {
        this.isReady = false;
        return false;
      }
    }
    
    // Si no está marcado como listo pero hay cliente, verificar si realmente está conectado
    if (this.client && !this.isReady) {
      try {
        const state = await this.client.getState();
        if (state === 'CONNECTED') {
          // Si el estado es CONNECTED, marcar como listo
          this.isReady = true;
          this.qrCode = null;
          this.qrImage = null;
          
          // Intentar obtener número en segundo plano
          this.obtenerNumeroTelefono().catch(() => {});
          
          return true;
        }
      } catch (error) {
        // Si hay error, no está listo aún
        return false;
      }
    }
    
    return this.isReady;
  }

  // Método auxiliar para obtener el número de teléfono en segundo plano
  async obtenerNumeroTelefono() {
    if (!this.client || this.phoneNumber) {
      return; // Ya tenemos el número o no hay cliente
    }

    // Intentar múltiples veces con esperas progresivas
    for (let intento = 1; intento <= 15; intento++) {
      try {
        await new Promise(resolve => setTimeout(resolve, intento * 500)); // Esperar progresivamente más
        
        const info = await Promise.race([
          this.client.info,
          new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
        ]);
        
        if (info?.wid) {
          if (info.wid.user) {
            this.phoneNumber = info.wid.user;
            return;
          } else if (info.wid.toString) {
            // Extraer el número del wid si viene como string
            const widString = info.wid.toString();
            this.phoneNumber = widString.replace('@c.us', '').replace('@s.whatsapp.net', '');
            return;
          }
        }
      } catch (error) {
        // Continuar intentando
        if (intento === 15) {
          console.warn('⚠️ No se pudo obtener el número de teléfono después de múltiples intentos');
        }
      }
    }
  }

  async getPhoneNumber() {
    // Si no tenemos el número pero el cliente está listo, intentar obtenerlo
    if (!this.phoneNumber && this.client) {
      try {
        const state = await this.client.getState();
        if (state === 'CONNECTED') {
          try {
            const info = await Promise.race([
              this.client.info,
              new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
            ]);
            
            if (info?.wid?.user) {
              this.phoneNumber = info.wid.user;
            } else if (info?.wid?.toString) {
              // Extraer el número del wid si viene como string
              const widString = info.wid.toString();
              this.phoneNumber = widString.replace('@c.us', '').replace('@s.whatsapp.net', '');
            }
          } catch (error) {
            // Ignorar errores silenciosamente
          }
        }
      } catch (stateError) {
        // Ignorar errores de estado
      }
    }
    return this.phoneNumber;
  }

  async logout() {
    if (!this.client) {
      return;
    }

    const clientToDestroy = this.client;
    
    try {
      // Resetear estado inmediatamente
      this.isReady = false;
      this.qrCode = null;
      this.qrImage = null;
      this.phoneNumber = null;
      this.client = null;

      // Cerrar sesión y destruir cliente (sin bloquear y manejando errores)
      Promise.race([
        clientToDestroy.logout(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
      ]).catch(() => {
        // Ignorar errores de logout silenciosamente
      }).finally(() => {
        // Intentar destruir el cliente
        Promise.race([
          clientToDestroy.destroy(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
        ]).catch(() => {
          // Ignorar errores de destrucción silenciosamente
        });
      });
    } catch (error) {
      // Capturar cualquier error síncrono
      console.error('Error en logout:', error.message);
      this.client = null;
    }
  }

  // Método para convertir audio a texto usando múltiples opciones gratuitas
  async convertirAudioATexto(media) {
    let audioPath = null;
    try {
      // Guardar el audio temporalmente
      const tempDir = path.join(process.cwd(), 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      // Determinar extensión basada en el tipo MIME del audio
      let extension = 'mp3';
      if (media.mimetype) {
        console.log(`📋 MIME type detectado: ${media.mimetype}`);
        if (media.mimetype.includes('ogg') || media.mimetype.includes('opus')) {
          extension = 'ogg';
        } else if (media.mimetype.includes('wav')) {
          extension = 'wav';
        } else if (media.mimetype.includes('m4a')) {
          extension = 'm4a';
        } else if (media.mimetype.includes('mp3') || media.mimetype.includes('mpeg')) {
          extension = 'mp3';
        } else if (media.mimetype.includes('webm')) {
          extension = 'webm';
        }
      }
      
      audioPath = path.join(tempDir, `audio_${Date.now()}.${extension}`);
      console.log(`💾 Guardando audio temporal en: ${audioPath}`);
      const buffer = Buffer.from(media.data, 'base64');
      fs.writeFileSync(audioPath, buffer);
      console.log(`✅ Audio guardado, tamaño: ${fs.statSync(audioPath).size} bytes`);

      // OPCIÓN 1: Whisper Local (completamente gratis, sin límites, sin API keys)
      // Usa @xenova/transformers que ya está instalado - procesa localmente en el servidor
      try {
        console.log('🎤 Intentando transcribir con Whisper local...');
        const texto = await this.transcribirConWhisperLocal(audioPath);
        if (texto && texto.trim().length > 0) {
          console.log('✅ Whisper local transcribió exitosamente:', texto.substring(0, 50));
          fs.unlinkSync(audioPath);
          return texto.trim();
        } else {
          console.log('⚠️ Whisper local no devolvió texto válido');
        }
      } catch (whisperError) {
        // Si falla Whisper local (puede ser lento la primera vez que descarga el modelo),
        // intentar otras opciones más rápidas
        console.log('⚠️ Whisper local falló, intentando otras opciones:', whisperError.message);
      }

      // OPCIÓN 2: Google Speech-to-Text (DESHABILITADO - tiene costo)
      // Comentado porque el usuario no quiere usar servicios con costo
      /*
      try {
        console.log('🎤 Intentando transcribir con Google Speech-to-Text...');
        const texto = await this.transcribirConGoogleSpeech(audioPath);
        if (texto && texto.trim().length > 0) {
          console.log('✅ Google Speech-to-Text transcribió exitosamente:', texto.substring(0, 50));
          fs.unlinkSync(audioPath);
          return texto.trim();
        } else {
          console.log('⚠️ Google Speech-to-Text no devolvió texto válido');
        }
      } catch (googleError) {
        // Si falla Google, intentar OpenAI como último recurso
        console.log('⚠️ Google Speech-to-Text falló:', googleError.message);
      }
      */

      // OPCIÓN 3: OpenAI Whisper API (solo si hay API key y las otras fallaron)
      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (openaiApiKey) {
        try {
          console.log('🎤 Intentando transcribir con OpenAI Whisper...');
          const formData = new FormData();
          formData.append('file', fs.createReadStream(audioPath));
          formData.append('model', 'whisper-1');
          formData.append('language', 'es');

          const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
            headers: {
              'Authorization': `Bearer ${openaiApiKey}`,
              ...formData.getHeaders()
            },
            timeout: 30000
          });

          if (response.data && response.data.text) {
            console.log('✅ OpenAI Whisper transcribió exitosamente:', response.data.text.substring(0, 50));
            fs.unlinkSync(audioPath);
            return response.data.text.trim();
          }
        } catch (openaiError) {
          // OpenAI falló, continuar
          console.log('⚠️ OpenAI Whisper falló:', openaiError.message);
        }
      } else {
        console.log('ℹ️ OpenAI API key no configurada, saltando esta opción');
      }

      // Si todas las opciones fallaron
      console.error('❌ Todas las opciones de transcripción fallaron');
      if (audioPath && fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
      return null;
    } catch (error) {
      // Limpiar archivo temporal si existe
      console.error('❌ Error general al convertir audio a texto:', error.message);
      if (audioPath && fs.existsSync(audioPath)) {
        try {
          fs.unlinkSync(audioPath);
        } catch (cleanError) {
          // Ignorar errores de limpieza
        }
      }
      
      return null;
    }
  }

  // Transcribir audio usando Whisper local (completamente gratis, sin límites)
  async transcribirConWhisperLocal(audioPath) {
    try {
      console.log('📦 Verificando @xenova/transformers...');
      // Verificar si @xenova/transformers está disponible
      // Usar import() dinámico porque es un módulo ES
      let pipeline;
      try {
        const transformers = await import('@xenova/transformers');
        pipeline = transformers.pipeline;
        console.log('✅ @xenova/transformers cargado correctamente');
      } catch (e) {
        console.error('❌ Error al cargar @xenova/transformers:', e.message);
        throw new Error(`@xenova/transformers no está disponible: ${e.message}`);
      }

      // Usar modelo pequeño para velocidad (whisper-tiny es el más rápido)
      // Opciones: 'whisper-tiny', 'whisper-small', 'whisper-base', 'whisper-medium'
      const modelo = 'Xenova/whisper-tiny'; // Más rápido, suficiente para español
      console.log(`📥 Cargando modelo ${modelo} (esto puede tardar la primera vez, ~75MB)...`);

      // Cargar el modelo Whisper (se descarga automáticamente la primera vez, ~75MB)
      const transcriber = await pipeline(
        'automatic-speech-recognition',
        modelo,
        { 
          device: 'cpu', // Usar CPU (también se puede usar 'cuda' si hay GPU)
          chunk_length_s: 30, // Procesar en chunks de 30 segundos
          stride_length_s: 5 // Overlap entre chunks para mejor precisión
        }
      );

      console.log('✅ Modelo cargado, transcribiendo audio...');
      
      // Verificar que el archivo existe
      if (!fs.existsSync(audioPath)) {
        throw new Error(`El archivo de audio no existe: ${audioPath}`);
      }

      // Decodificar audio OGG Opus directamente usando prism-media (sin necesidad de ffmpeg)
      console.log('📖 Leyendo y procesando archivo de audio...');
      let float32Data;
      
      if (audioPath.endsWith('.ogg')) {
        // Decodificar OGG Opus usando prism-media
        console.log('🔄 Decodificando OGG Opus con prism-media...');
        const prism = require('prism-media');
        const { Readable } = require('stream');
        
        // Leer el archivo OGG
        const audioBuffer = fs.readFileSync(audioPath);
        const inputStream = Readable.from(audioBuffer);
        
        // Crear demuxer y decoder
        const oggDemuxer = new prism.opus.OggDemuxer();
        const opusDecoder = new prism.opus.Decoder({ 
          rate: 16000,  // 16kHz para Whisper
          channels: 1,  // Mono
          frameSize: 960 
        });
        
        // Recopilar todos los chunks de PCM
        const pcmChunks = [];
        
        await new Promise((resolve, reject) => {
          inputStream
            .pipe(oggDemuxer)
            .pipe(opusDecoder)
            .on('data', (chunk) => {
              pcmChunks.push(chunk);
            })
            .on('end', () => {
              resolve();
            })
            .on('error', (err) => {
              reject(err);
            });
        });
        
        // Combinar todos los chunks en un solo buffer
        const totalLength = pcmChunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const pcmBuffer = Buffer.concat(pcmChunks, totalLength);
        
        // Convertir PCM 16-bit a Float32Array normalizado
        const int16Data = new Int16Array(pcmBuffer.buffer, pcmBuffer.byteOffset, pcmBuffer.length / 2);
        float32Data = new Float32Array(int16Data.length);
        for (let i = 0; i < int16Data.length; i++) {
          float32Data[i] = int16Data[i] / 32768.0; // Normalizar a -1.0 a 1.0
        }
        
        console.log(`✅ Audio decodificado: 16000Hz, mono, ${float32Data.length} muestras`);
      } else {
        // Para otros formatos (WAV, MP3), leer directamente
        const audioBuffer = fs.readFileSync(audioPath);
        
        // Procesar WAV manualmente (formato PCM 16-bit, mono, 16kHz)
        // El WAV tiene un header de 44 bytes, luego los datos PCM
        const dataOffset = 44; // Típico header WAV
        const pcmData = audioBuffer.slice(dataOffset);
        
        // Convertir PCM 16-bit (Int16Array) a Float32Array normalizado (-1.0 a 1.0)
        const int16Data = new Int16Array(pcmData.buffer, pcmData.byteOffset, pcmData.length / 2);
        float32Data = new Float32Array(int16Data.length);
        for (let i = 0; i < int16Data.length; i++) {
          float32Data[i] = int16Data[i] / 32768.0; // Normalizar a -1.0 a 1.0
        }
      }
      
      console.log('✅ Audio procesado, transcribiendo...');

      // Transcribir el audio pasando los datos directamente como Float32Array
      const result = await transcriber(float32Data, {
        language: 'es', // Código de idioma en formato ISO 639-1
        task: 'transcribe',
        return_timestamps: false // No necesitamos timestamps
      });

      console.log('📝 Resultado de transcripción recibido:', typeof result, result ? Object.keys(result) : 'null');

      // El resultado puede ser un objeto con 'text' o directamente el texto
      if (result) {
        if (typeof result === 'string') {
          console.log('✅ Transcripción exitosa (string):', result.substring(0, 50));
          return result;
        } else if (result.text) {
          console.log('✅ Transcripción exitosa (text):', result.text.substring(0, 50));
          return result.text;
        } else if (result.chunks && result.chunks.length > 0) {
          // Si viene en chunks, combinarlos
          const textoCompleto = result.chunks.map(chunk => chunk.text).join(' ');
          console.log('✅ Transcripción exitosa (chunks):', textoCompleto.substring(0, 50));
          return textoCompleto;
        } else {
          console.warn('⚠️ Resultado inesperado de Whisper:', JSON.stringify(result).substring(0, 200));
        }
      }

      console.warn('⚠️ Whisper no devolvió resultado válido');
      return null;
    } catch (error) {
      console.error('❌ Error en transcribirConWhisperLocal:', error.message);
      console.error('Stack:', error.stack);
      // Si hay error, relanzarlo para que se intente la siguiente opción
      throw error;
    }
  }

  // Transcribir audio usando Google Speech-to-Text (60 minutos/mes gratis)
  async transcribirConGoogleSpeech(audioPath) {
    try {
      // Obtener la clave de Gemini (que también funciona para Speech-to-Text)
      // Usar la misma lógica que agenteInteligente.js
      let geminiKey = process.env.GEMINI_API_KEY;
      
      if (!geminiKey) {
        // Intentar leer desde gemini.txt
        try {
          const rutaGemini = path.join(process.cwd(), 'gemini.txt');
          if (fs.existsSync(rutaGemini)) {
            const contenido = fs.readFileSync(rutaGemini, 'utf-8');
            const lineas = contenido.split('\n');
            for (const linea of lineas) {
              if (linea.includes('AIza') && linea.length > 20) {
                const clave = linea.trim();
                if (clave.startsWith('AIza')) {
                  geminiKey = clave;
                  break;
                }
              }
            }
          }
        } catch (e) {
          // Continuar con fallback
        }
      }
      
      // Fallback a clave hardcodeada si no se encontró
      if (!geminiKey) {
        geminiKey = 'AIzaSyAnF0maIGZF2R4ZVQ-lGlYKIRbhXVsdUt0';
      }

      if (!geminiKey) {
        throw new Error('No hay clave de Google API disponible');
      }
      
      console.log('🔑 Clave de Google API encontrada:', geminiKey.substring(0, 10) + '...');

      // Leer el archivo de audio
      const audioBuffer = fs.readFileSync(audioPath);
      const audioBase64 = audioBuffer.toString('base64');

      // Determinar el formato del audio
      const esOgg = audioPath.endsWith('.ogg');
      const encoding = esOgg ? 'OGG_OPUS' : 'MP3';
      const sampleRate = esOgg ? 16000 : 16000; // OGG Opus generalmente es 16kHz

      // Usar Google Speech-to-Text API
      const response = await axios.post(
        `https://speech.googleapis.com/v1/speech:recognize?key=${geminiKey}`,
        {
          config: {
            encoding: encoding,
            sampleRateHertz: sampleRate,
            languageCode: 'es-BO', // Español de Bolivia
            alternativeLanguageCodes: ['es-ES', 'es-MX', 'es'],
            enableAutomaticPunctuation: true,
            model: 'latest_long' // Mejor para audios largos
          },
          audio: {
            content: audioBase64
          }
        },
        {
          timeout: 60000 // 60 segundos para audios más largos
        }
      );

      if (response.data && response.data.results && response.data.results.length > 0) {
        // Combinar todas las alternativas si hay múltiples resultados
        let transcription = '';
        response.data.results.forEach(result => {
          if (result.alternatives && result.alternatives.length > 0) {
            transcription += result.alternatives[0].transcript + ' ';
          }
        });
        return transcription.trim();
      }

      return null;
    } catch (error) {
      throw error;
    }
  }

  // Normalizar número de teléfono (eliminar espacios, guiones, etc.)
  normalizarNumero(numero) {
    // Eliminar todo excepto dígitos
    let normalizado = numero.replace(/\D/g, '');
    
    // Si empieza con 591 (código de país de Bolivia), quitar el 591
    if (normalizado.startsWith('591')) {
      normalizado = normalizado.substring(3);
    }
    
    // Si empieza con +591, quitar el +591
    if (numero.startsWith('+591')) {
      normalizado = numero.replace(/\+591/g, '').replace(/\D/g, '');
    }
    
    return normalizado;
  }

  // Buscar información del remitente en la base de datos
  async buscarRemitenteEnBD(numeroNormalizado, pool) {
    try {
      if (!pool || !numeroNormalizado || numeroNormalizado.length < 7) {
        return null;
      }

      // Buscar en todos los campos de teléfono posibles
      const [resultados] = await pool.query(`
        SELECT 
          e.id,
          e.nombre_padre,
          e.apellido_padre,
          e.nombre_madre,
          e.apellido_madre,
          e.nombre_autorizado1,
          e.nombre_autorizado2,
          e.nombre as nombre_estudiante,
          e.apellido_paterno,
          e.apellido_materno,
          CASE 
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_domicilio_padre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'padre_domicilio'
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_oficina_padre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'padre_oficina'
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_domicilio_madre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'madre_domicilio'
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_oficina_madre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'madre_oficina'
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_autorizado1, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'autorizado1'
            WHEN REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_autorizado2, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? THEN 'autorizado2'
          END as tipo_telefono
        FROM estudiantes e
        WHERE 
          REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_domicilio_padre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_oficina_padre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_domicilio_madre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_oficina_madre, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_autorizado1, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(e.telefono_autorizado2, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
        LIMIT 1
      `, [
        `%${numeroNormalizado}%`, `%${numeroNormalizado}%`, `%${numeroNormalizado}%`, 
        `%${numeroNormalizado}%`, `%${numeroNormalizado}%`, `%${numeroNormalizado}%`,
        `%${numeroNormalizado}%`, `%${numeroNormalizado}%`, `%${numeroNormalizado}%`,
        `%${numeroNormalizado}%`, `%${numeroNormalizado}%`, `%${numeroNormalizado}%`
      ]);

      if (resultados && resultados.length > 0) {
        const resultado = resultados[0];
        return {
          id_estudiante: resultado.id,
          nombre_padre: resultado.nombre_padre,
          apellido_padre: resultado.apellido_padre,
          nombre_madre: resultado.nombre_madre,
          apellido_madre: resultado.apellido_madre,
          nombre_autorizado: resultado.nombre_autorizado1 || resultado.nombre_autorizado2,
          nombre_estudiante: resultado.nombre_estudiante,
          apellido_paterno: resultado.apellido_paterno,
          apellido_materno: resultado.apellido_materno,
          tipo_telefono: resultado.tipo_telefono
        };
      }

      return null;
    } catch (error) {
      console.error('Error al buscar remitente en BD:', error.message);
      return null;
    }
  }
}

module.exports = WhatsAppService;
