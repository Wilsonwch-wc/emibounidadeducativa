const { Configuration, OpenAIApi } = require('openai');
const pool = require('./config');
const moment = require('moment');

// Configuración de OpenAI
const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
const openai = new OpenAIApi(configuration);

class AIChatbotService {
  constructor() {
    this.context = {
      system: `Eres un asistente virtual educativo amigable y profesional. 
      Ayudas a padres y estudiantes con consultas sobre:
      - Estado de cuentas y deudas
      - Mensualidades pendientes
      - Programación de citas administrativas
      - Información general de la institución
      
      Responde de manera clara, concisa y en español.`
    };
  }

  // Procesar mensaje entrante de WhatsApp
  async processMessage(phoneNumber, message) {
    try {
      // 1. Identificar al estudiante/padre por número de teléfono
      const studentInfo = await this.getStudentByPhone(phoneNumber);
      
      if (!studentInfo) {
        return {
          type: 'text',
          content: 'Hola! No encontramos tu número registrado en nuestro sistema. Por favor, contacta a la administración para registrarte.'
        };
      }

      // 2. Analizar la intención del mensaje con IA
      const intent = await this.analyzeIntent(message);
      
      // 3. Procesar según la intención
      switch (intent.type) {
        case 'debt_inquiry':
          return await this.handleDebtInquiry(studentInfo);
        case 'monthly_payment':
          return await this.handleMonthlyPayment(studentInfo);
        case 'appointment':
          return await this.handleAppointment(studentInfo, message);
        case 'general_info':
          return await this.handleGeneralInfo(message);
        default:
          return await this.handleGeneralResponse(message, studentInfo);
      }

    } catch (error) {
      console.error('Error procesando mensaje:', error);
      return {
        type: 'text',
        content: 'Lo siento, estoy teniendo problemas técnicos. Por favor, intenta más tarde o contacta directamente a la administración.'
      };
    }
  }

  // Analizar intención del mensaje con IA
  async analyzeIntent(message) {
    try {
      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Analiza la intención del siguiente mensaje y responde solo con un JSON:
            {
              "type": "debt_inquiry|monthly_payment|appointment|general_info",
              "confidence": 0.95
            }
            
            Tipos de intención:
            - debt_inquiry: consultas sobre deudas, cuánto debe, estado de cuenta
            - monthly_payment: mensualidades pendientes, cuotas
            - appointment: citas, reuniones, programar
            - general_info: información general, horarios, contactos`
          },
          
          {
            role: "user",
            content: message
          }
        ],
        temperature: 0.1
      });

      return JSON.parse(response.data.choices[0].message.content);
    } catch (error) {
      
        console.error('Error analizando intención:', error);
      return { type: 'general_info', confidence: 0.5 };

    }
  }

  // Obtener información del estudiante por teléfono
  async getStudentByPhone(phoneNumber) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          e.id,
          e.nombre,
          e.apellido,
          e.telefono,
          e.email,
          c.descripcion as curso,
          n.descripcion as nivel
        FROM estudiantes e
        LEFT JOIN curso c ON e.curso_id = c.id
        LEFT JOIN nivel n ON c.nivel_id = n.id
        WHERE e.telefono = ? OR e.telefono_padre = ?
      `, [phoneNumber, phoneNumber]);

      return rows[0] || null;
    } catch (error) {
      console.error('Error obteniendo estudiante:', error);
      return null;
    }
  }

  // Manejar consulta de deudas
  async handleDebtInquiry(studentInfo) {
    try {
      // Obtener información de pagos y deudas
      const [payments] = await pool.query(`
        SELECT 
          SUM(monto) as total_pagado,
          COUNT(*) as total_pagos
        FROM pagos_realizados 
        WHERE estudiante_id = ?
      `, [studentInfo.id]);

      const [inscriptions] = await pool.query(`
        SELECT 
          SUM(monto_total) as total_inscripcion
        FROM inscripciones 
        WHERE estudiante_id = ?
      `, [studentInfo.id]);

      const totalPagado = payments[0]?.total_pagado || 0;
      const totalInscripcion = inscriptions[0]?.total_inscripcion || 0;
      const deuda = totalInscripcion - totalPagado;

      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Genera una respuesta amigable sobre el estado de cuenta del estudiante ${studentInfo.nombre} ${studentInfo.apellido}. 
            Usa estos datos:
            - Total inscripción: $${totalInscripcion}
            - Total pagado: $${totalPagado}
            - Deuda pendiente: $${deuda}
            
            Responde de manera clara y profesional.`
          },
          {
            role: "user",
            content: "¿Cuánto debo?"
          }
        ],
        temperature: 0.7
      });

      return {
        type: 'text',
        content: response.data.choices[0].message.content
      };

    } catch (error) {
      console.error('Error manejando consulta de deuda:', error);
      return {
        type: 'text',
        content: 'Lo siento, no puedo acceder a la información de pagos en este momento. Por favor, contacta directamente a la administración.'
      };
    }
  }

  // Manejar consulta de mensualidades
  async handleMonthlyPayment(studentInfo) {
    try {
      // Obtener mensualidades pendientes
      const [monthlyPayments] = await pool.query(`
        SELECT 
          fecha_vencimiento,
          monto,
          estado
        FROM compromiso_economico 
        WHERE estudiante_id = ? AND estado = 'pendiente'
        ORDER BY fecha_vencimiento ASC
      `, [studentInfo.id]);

      if (monthlyPayments.length === 0) {
        return {
          type: 'text',
          content: `¡Excelente! ${studentInfo.nombre} está al día con todas sus mensualidades. No hay pagos pendientes.`
        };
      }

      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Genera una respuesta sobre las mensualidades pendientes del estudiante ${studentInfo.nombre} ${studentInfo.apellido}.
            Datos: ${JSON.stringify(monthlyPayments)}
            
            Responde de manera clara y profesional.`
          },
          {
            role: "user",
            content: "¿Qué mensualidades me faltan?"
          }
        ],
        temperature: 0.7
      });

      return {
        type: 'text',
        content: response.data.choices[0].message.content
      };

    } catch (error) {
      console.error('Error manejando mensualidades:', error);
      return {
        type: 'text',
        content: 'Lo siento, no puedo acceder a la información de mensualidades en este momento. Por favor, contacta directamente a la administración.'
      };
    }
  }

  // Manejar solicitud de cita
  async handleAppointment(studentInfo, message) {
    try {
      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Eres un asistente para programar citas. El estudiante ${studentInfo.nombre} ${studentInfo.apellido} quiere programar una cita.
            
            Responde de manera amigable y ofrece opciones de horarios disponibles.
            Horarios disponibles: Lunes a Viernes 8:00 AM - 5:00 PM`
          },
          {
            role: "user",
            content: message
          }
        ],
        temperature: 0.7
      });

      return {
        type: 'text',
        content: response.data.choices[0].message.content + '\n\nPara confirmar tu cita, responde con "CONFIRMAR" y te contactaremos.'
      };

    } catch (error) {
      console.error('Error manejando cita:', error);
      return {
        type: 'text',
        content: 'Para programar una cita, por favor contacta directamente a la administración al teléfono: [NÚMERO]'
      };
    }
  }

  // Manejar información general
  async handleGeneralInfo(message) {
    try {
      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Eres un asistente virtual de una institución educativa. 
            Proporciona información general sobre:
            - Horarios de atención
            - Contactos de administración
            - Proceso de inscripción
            - Becas disponibles
            - Ubicación
            
            Responde de manera amigable y profesional.`
          },
          {
            role: "user",
            content: message
          }
        ],
        temperature: 0.7
      });

      return {
        type: 'text',
        content: response.data.choices[0].message.content
      };

    } catch (error) {
      console.error('Error manejando información general:', error);
      return {
        type: 'text',
        content: 'Para información general, por favor contacta a la administración al teléfono: [NÚMERO]'
      };
    }
  }

  // Respuesta general
  async handleGeneralResponse(message, studentInfo) {
    try {
      const response = await openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Eres un asistente virtual educativo. El estudiante ${studentInfo.nombre} ${studentInfo.apellido} te está consultando.
            
            Puedes ayudarle con:
            - Consultas sobre deudas y pagos
            - Mensualidades pendientes
            - Programación de citas
            - Información general
            
            Responde de manera amigable y profesional.`
          },
          {
            role: "user",
            content: message
          }
        ],
        temperature: 0.7
      });

      return {
        type: 'text',
        content: response.data.choices[0].message.content
      };

    } catch (error) {
      console.error('Error en respuesta general:', error);
      return {
        type: 'text',
        content: 'Hola! ¿En qué puedo ayudarte? Puedes consultarme sobre deudas, mensualidades, citas o información general.'
      };
    }
  }
}

module.exports = new AIChatbotService(); 