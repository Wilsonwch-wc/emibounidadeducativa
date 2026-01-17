// Servicio de chatbot con IA para WhatsApp
// Integrado con el agente inteligente

const pool = require('./config');
const { ejecutarAgente, clasificarConsulta } = require('./agenteInteligente');
const ConversacionManager = require('./conversacionManager');

const conversacionManager = new ConversacionManager(pool);

// Inicializar gestor de conversaciones
conversacionManager.inicializar().catch(err => {
  console.error('Error al inicializar gestor de conversaciones:', err);
});

class AIChatbotService {
  constructor() {
    this.pool = pool;
  }

  // Buscar información del remitente desde la base de datos
  async obtenerInfoRemitente(phoneNumber) {
    try {
      // Limpiar número de teléfono (remover caracteres especiales)
      const numeroLimpio = phoneNumber.replace(/[^0-9]/g, '');
      
      // Buscar en estudiantes por teléfono de padre, madre o autorizado
      const [estudiantes] = await this.pool.query(`
        SELECT 
          e.id as estudiante_id,
          e.nombre as nombre_estudiante,
          e.apellido_paterno,
          e.apellido_materno,
          e.nombre_padre,
          e.apellido_padre,
          e.telefono_padre,
          e.nombre_madre,
          e.apellido_madre,
          e.telefono_madre,
          e.nombre_autorizado1,
          e.telefono_autorizado1,
          e.nombre_autorizado2,
          e.telefono_autorizado2
        FROM estudiantes e
        WHERE e.telefono_padre LIKE ? 
           OR e.telefono_madre LIKE ?
           OR e.telefono_autorizado1 LIKE ?
           OR e.telefono_autorizado2 LIKE ?
        LIMIT 1
      `, [`%${numeroLimpio}%`, `%${numeroLimpio}%`, `%${numeroLimpio}%`, `%${numeroLimpio}%`]);

      if (estudiantes.length > 0) {
        const est = estudiantes[0];
        return {
          nombre_estudiante: est.nombre_estudiante,
          apellido_paterno: est.apellido_paterno,
          apellido_materno: est.apellido_materno,
          nombre_padre: est.nombre_padre,
          apellido_padre: est.apellido_padre,
          nombre_madre: est.nombre_madre,
          apellido_madre: est.apellido_madre,
          nombre_autorizado: est.nombre_autorizado1 || est.nombre_autorizado2
        };
      }

      return null;
    } catch (error) {
      console.error('Error al buscar info del remitente:', error);
      return null;
    }
  }

  async processMessage(phoneNumber, message) {
    try {
      // Obtener información del remitente (padre/madre/autorizado)
      const infoRemitente = await this.obtenerInfoRemitente(phoneNumber);
      
      // Obtener o crear sesión de WhatsApp
      let sesionId = await conversacionManager.buscarSesionPorIdentificador(phoneNumber, 'whatsapp');
      if (!sesionId) {
        sesionId = await conversacionManager.obtenerOCrearSesion(
          null,
          'whatsapp',
          phoneNumber,
          { 
            phone_number: phoneNumber,
            info_remitente: infoRemitente 
          }
        );
      }

      // Obtener historial de conversación
      const historial = await conversacionManager.obtenerHistorial(sesionId, 5);

      // Ejecutar agente inteligente
      const resultado = await ejecutarAgente(
        message.trim(),
        this.pool,
        null, // No hay usuario_id para WhatsApp
        infoRemitente,
        historial
      );

      // Guardar mensaje del usuario
      await conversacionManager.agregarMensaje(
        sesionId,
        'usuario',
        message.trim()
      );

      // Guardar respuesta del asistente
      await conversacionManager.agregarMensaje(
        sesionId,
        'asistente',
        resultado.respuesta,
        resultado.herramienta,
        resultado.clasificacion,
        { tiempo_respuesta_ms: resultado.tiempo_ms }
      );

      const response = {
        content: resultado.respuesta,
        timestamp: new Date().toISOString(),
        herramienta: resultado.herramienta,
        clasificacion: resultado.clasificacion,
        sesion_id: sesionId
      };
      
      return response;
    } catch (error) {
      console.error('Error procesando mensaje de WhatsApp:', error);
      
      // Respuesta de error amigable
      return {
        content: 'Lo siento, estoy teniendo problemas técnicos. Por favor, intenta más tarde o contacta directamente a la administración.',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    }
  }

  // Obtener historial de conversación para un número
  async obtenerHistorial(phoneNumber, limite = 10) {
    try {
      const sesionId = await conversacionManager.buscarSesionPorIdentificador(phoneNumber, 'whatsapp');
      if (!sesionId) {
        return [];
      }
      return await conversacionManager.obtenerHistorial(sesionId, limite);
    } catch (error) {
      console.error('Error al obtener historial:', error);
      return [];
    }
  }
}

module.exports = new AIChatbotService();

