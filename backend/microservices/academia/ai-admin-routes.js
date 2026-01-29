// ===== RUTAS DE AGENTE INTELIGENTE - NODE.JS CON GEMINI =====
// Migrado desde Python/Flask

const express = require('express');
const pool = require('./config');
const {
  ejecutarAgente,
  registrarConsulta,
  obtenerReportesConsultas,
  inicializarAgente
} = require('./agenteInteligente');
const ConversacionManager = require('./conversacionManager');
const { authMiddleware } = require('../../middleware/auth');
const NotificacionesService = require('./notificacionesService');
const { obtenerInstancia } = require('./whatsappServiceSingleton');

const router = express.Router();
const conversacionManager = new ConversacionManager(pool);

// Inicializar servicios de notificaciones
let notificacionesService = null;

// De-duplicador de mensajes para evitar doble procesamiento ( race conditions o reintentos)
const mensajesRecientes = new Set();
const TIEMPO_DEDUPLICACION = 5000; // 5 segundos

function inicializarServiciosNotificaciones() {
  const whatsappService = obtenerInstancia();
  if (!notificacionesService) {
    notificacionesService = new NotificacionesService(whatsappService);
  }
}

// Middleware para verificar permisos según rol
const verificarPermisos = (rolesPermitidos = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        message: 'Usuario no autenticado'
      });
    }

    // Si no se especifican roles, permitir a todos los usuarios autenticados
    if (rolesPermitidos.length === 0) {
      return next();
    }

    // Verificar si el rol del usuario está permitido
    if (!rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({
        ok: false,
        message: `No tienes permisos para acceder a este recurso. Rol requerido: ${rolesPermitidos.join(', ')}`
      });
    }

    next();
  };
};

// Estado de inicialización del agente para el panel admin
let agenteInicializado = false;
let inicializacionEnCurso = false;

async function asegurarAgenteInicializado() {
  if (agenteInicializado) return;
  if (inicializacionEnCurso) {
    // Si ya se está inicializando, esperar a que termine (máximo 60s)
    let intentos = 0;
    const maxIntentos = 120;
    return new Promise((resolve, reject) => {
      const timer = setInterval(() => {
        intentos++;
        if (agenteInicializado) {
          clearInterval(timer);
          return resolve();
        }
        if (!inicializacionEnCurso && !agenteInicializado) {
          // Falló la inicialización
          clearInterval(timer);
          return reject(new Error('Inicialización del agente fallida'));
        }
        if (intentos >= maxIntentos) {
          clearInterval(timer);
          return reject(new Error('Timeout esperando inicialización del agente'));
        }
      }, 500);
    });
  }

  inicializacionEnCurso = true;
  try {
    console.log('🤖 [ai-admin] Iniciando inicialización del agente para panel admin...');
    await inicializarAgente();

    // Inicializar gestor de conversaciones
    await conversacionManager.inicializar();
    // Inicializar tabla de documentos
    const documentosService = require('./documentosService');
    await documentosService.inicializarTablaDocumentos();

    // Limpiar sesiones antiguas cada 24 horas
    setInterval(async () => {
      await conversacionManager.limpiarSesionesAntiguas();
    }, 24 * 60 * 60 * 1000);

    agenteInicializado = true;
    console.log('✅ [ai-admin] Agente para panel admin inicializado correctamente');
  } catch (error) {
    console.error('❌ [ai-admin] Error al inicializar agente para panel admin:', error);
    throw error;
  } finally {
    inicializacionEnCurso = false;
  }
}

// Endpoint principal de chat para admin (requiere autenticación)
router.post('/chat', authMiddleware, verificarPermisos(), async (req, res) => {
  const { mensaje, sesion_id } = req.body;

  // De-duplicación: evitar procesar el mismo mensaje en la misma sesión casi al mismo tiempo
  const deduplicacionKey = `${sesion_id || 'new'}-${mensaje.trim()}`;
  if (mensajesRecientes.has(deduplicacionKey)) {
    console.log('🚫 [chat] Ignorando petición duplicada detectada');
    return res.json({ ok: true, respuesta: 'Procesando mensaje...', duplicado: true });
  }

  mensajesRecientes.add(deduplicacionKey);
  setTimeout(() => mensajesRecientes.delete(deduplicacionKey), TIEMPO_DEDUPLICACION);

  try {
    // Asegurar que el agente esté listo antes de procesar la consulta
    if (!agenteInicializado) {
      try {
        await asegurarAgenteInicializado();
      } catch (initError) {
        console.error('❌ [chat] No se pudo inicializar el agente al vuelo:', initError);
        return res.status(503).json({
          ok: false,
          message: 'El agente inteligente no pudo inicializarse. Revisa los logs del backend.'
        });
      }
    }

    const usuarioId = req.user?.id || null;

    // Obtener o crear sesión
    let sesionId = sesion_id;
    if (!sesionId) {
      sesionId = await conversacionManager.obtenerOCrearSesion(
        usuarioId,
        'admin',
        null,
        {
          usuario_id: usuarioId,
          usuario: req.user.usuario,
          nombre: req.user.nombre,
          rol: req.user.rol
        }
      );
    }

    // Obtener historial de conversación
    const historial = await conversacionManager.obtenerHistorial(sesionId, 5);

    // Preparar información del usuario para personalizar respuestas
    const infoUsuario = {
      id: usuarioId,
      usuario: req.user.usuario,
      nombre: req.user.nombre,
      rol: req.user.rol,
      rol_id: req.user.rol_id
    };

    // Verificar si es un comando de notificación
    const mensajeLower = mensaje.toLowerCase().trim();
    const esComandoNotificacion = [
      'notificar', 'notifica', 'notifique', 'enviar mensaje', 'enviar mensajes',
      'comunicar', 'comunica', 'avisar', 'avisa', 'avisar a todos',
      'notificar a todos', 'notificar a los padres', 'notificar a padres',
      'enviar comunicado', 'comunicado', 'anuncio', 'anunciar'
    ].some(p => mensajeLower.includes(p));

    let resultado;

    // Si es comando de notificación y el usuario tiene permisos, procesarlo
    if (esComandoNotificacion && (infoUsuario.rol === 'Administrador' || infoUsuario.rol === 'Director')) {
      inicializarServiciosNotificaciones();

      // Extraer mensaje y fecha del comando usando el agente
      try {
        // Extraer el mensaje manualmente primero (más confiable)
        // Eliminar saludos, comandos y referencias a "padres o tutores"
        let mensajeExtraido = mensaje
          .replace(/^(hola|buenos\s+d[ií]as|buenas\s+tardes)\s*,?\s*/i, '')
          .replace(/^(puedes|puede|quiero\s+que)\s+(avisar|notificar|comunicar|enviar)\s*(a\s*(todos|los\s*(padres|tutores)))?\s*(que|:)?\s*/i, '')
          .replace(/^(avisar|notificar|comunicar|enviar)\s*(a\s*(todos|los\s*(padres|tutores)))?\s*(que|:)?\s*/i, '')
          .replace(/\s*(a\s*)?(todos\s*)?(los\s*)?(padres|tutores|padres\s+o\s+tutores)\s+(que|:)?\s*/gi, ' ') // Eliminar "a todos los padres o tutores que"
          .replace(/\s+/g, ' ') // Normalizar espacios múltiples
          .trim();

        // Si el mensaje extraído está vacío o es muy corto, usar el mensaje original
        if (!mensajeExtraido || mensajeExtraido.length < 10) {
          mensajeExtraido = mensaje
            .replace(/^(hola|buenos\s+d[ií]as|buenas\s+tardes)\s*,?\s*/i, '')
            .replace(/^(puedes|puede|quiero\s+que)\s+/i, '')
            .replace(/^(avisar|notificar|comunicar|enviar)\s*/i, '')
            .replace(/\s*(a\s*)?(todos\s*)?(los\s*)?(padres|tutores|padres\s+o\s+tutores)\s+(que|:)?\s*/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        // Mejorar el mensaje para que sea más profesional
        // Capitalizar primera letra
        if (mensajeExtraido.length > 0) {
          mensajeExtraido = mensajeExtraido.charAt(0).toUpperCase() + mensajeExtraido.slice(1);
        }

        // Agregar punto final si no lo tiene
        if (mensajeExtraido && !mensajeExtraido.match(/[.!?]$/)) {
          mensajeExtraido += '.';
        }

        console.log('📝 Mensaje extraído y mejorado:', mensajeExtraido);

        // Usar el agente para extraer información adicional (fecha y filtros)
        const promptExtraccion = `Analiza el siguiente comando de notificación y extrae SOLO la fecha y filtros (si existen). NO modifiques el mensaje.

Comando: "${mensaje}"
Mensaje extraído: "${mensajeExtraido}"

IMPORTANTE: 
- Si el mensaje dice "a todos", "todos los padres", "todos los tutores", NO agregues filtros (deja nivel_id, curso_id, bloque_id como null)
- Solo agrega filtros si el mensaje menciona ESPECÍFICAMENTE un nivel, curso o bloque
- Si menciona "mañana", calcula la fecha de mañana en formato YYYY-MM-DD

Responde SOLO en formato JSON:
{
  "fecha": "YYYY-MM-DD o null",
  "filtros": {
    "nivel_id": número o null,
    "curso_id": número o null,
    "bloque_id": número o null
  }
}`;


        const resultadoExtraccion = await ejecutarAgente(
          promptExtraccion,
          pool,
          usuarioId,
          null,
          [], // NO usar historial para extracción, evita duplicados
          infoUsuario
        );

        // Intentar parsear JSON de la respuesta del agente (solo fecha y filtros)
        let datosNotificacion = {
          mensaje: mensajeExtraido, // Usar el mensaje extraído manualmente
          fecha: null,
          filtros: {}
        };

        try {
          // Buscar JSON en la respuesta del agente
          const jsonMatch = resultadoExtraccion.respuesta.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const datosAgente = JSON.parse(jsonMatch[0]);
            // Solo usar fecha y filtros del agente, el mensaje ya lo tenemos
            datosNotificacion.fecha = datosAgente.fecha || null;
            datosNotificacion.filtros = datosAgente.filtros || {};
          }
        } catch (parseError) {
          console.log('⚠️ No se pudo parsear respuesta del agente, usando valores por defecto');
          // Mantener el mensaje extraído manualmente
        }

        // VALIDACIÓN CRÍTICA: Si el mensaje dice "a todos", eliminar TODOS los filtros
        const mensajeLower = mensaje.toLowerCase();
        const tieneTodos = mensajeLower.includes('a todos') ||
          mensajeLower.includes('todos los padres') ||
          mensajeLower.includes('todos los tutores') ||
          mensajeLower.includes('a todos los padres') ||
          mensajeLower.includes('a todos los tutores');

        if (tieneTodos) {
          console.log('🔍 Detectado "a todos" en el mensaje - eliminando TODOS los filtros académicos');
          console.log('📋 Filtros ANTES de eliminar:', datosNotificacion.filtros);
          datosNotificacion.filtros = {};
          console.log('✅ Filtros DESPUÉS de eliminar:', datosNotificacion.filtros);
        } else {
          console.log('📋 Filtros extraídos por el agente (sin "a todos"):', datosNotificacion.filtros);
        }

        // Extraer fecha si está en el mensaje (mañana o fecha específica)
        if (!datosNotificacion.fecha) {
          // Buscar fecha en formato DD/MM/YYYY
          const fechaMatch = mensaje.match(/(\d{2}\/\d{2}\/\d{4})/);
          if (fechaMatch) {
            const [dia, mes, anio] = fechaMatch[1].split('/');
            datosNotificacion.fecha = `${anio}-${mes}-${dia}`;
          } else if (mensajeLower.includes('mañana')) {
            // Si dice "mañana", calcular la fecha de mañana
            const mañana = new Date();
            mañana.setDate(mañana.getDate() + 1);
            datosNotificacion.fecha = mañana.toISOString().split('T')[0];
          }
        }

        console.log('📤 Datos de notificación finales:', {
          mensaje: datosNotificacion.mensaje?.substring(0, 50) + '...',
          fecha: datosNotificacion.fecha,
          filtros: datosNotificacion.filtros
        });

        // Enviar notificación
        const mensajePersonalizado = notificacionesService.generarMensajePersonalizado(
          datosNotificacion.mensaje,
          datosNotificacion.fecha
        );

        const resultadoNotificacion = await notificacionesService.enviarNotificacionManual(
          mensajePersonalizado,
          datosNotificacion.filtros || {}
        );

        resultado = {
          respuesta: `✅ Notificación enviada exitosamente:\n\n` +
            `📤 ${resultadoNotificacion.enviadas} mensajes enviados\n` +
            `👥 ${resultadoNotificacion.total_telefonos} contactos notificados\n` +
            `📊 ${resultadoNotificacion.total_estudiantes} estudiantes incluidos\n` +
            (resultadoNotificacion.errores > 0 ? `\n⚠️ ${resultadoNotificacion.errores} errores` : ''),
          herramienta: 'notificacion',
          clasificacion: 'notificacion',
          tiempo_ms: 0
        };
      } catch (error) {
        console.error('Error procesando comando de notificación:', error);
        // Asegurarse de que el error no afecte la conexión de WhatsApp
        const errorMessage = error.message || 'Error desconocido';
        resultado = {
          respuesta: `❌ Error al procesar el comando de notificación: ${errorMessage}\n\n` +
            `Por favor, verifica que WhatsApp esté conectado y que el mensaje sea válido.\n\n` +
            `Si el problema persiste, verifica la conexión de la base de datos.`,
          herramienta: 'notificacion',
          clasificacion: 'notificacion',
          tiempo_ms: 0
        };
        // No relanzar el error para evitar que afecte otros procesos
      }
    } else {
      // SOLO ejecutar agente si NO es comando de notificación
      // Esto evita duplicados - ejecutarAgente ya se llamó arriba para extraer datos
      resultado = await ejecutarAgente(
        mensaje.trim(),
        pool,
        usuarioId,
        null,
        historial,
        infoUsuario
      );
    }


    // Guardar mensaje del usuario
    await conversacionManager.agregarMensaje(
      sesionId,
      'usuario',
      mensaje.trim()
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

    // Registrar consulta
    registrarConsulta(
      mensaje,
      resultado.respuesta,
      resultado.herramienta,
      resultado.clasificacion,
      resultado.tiempo_ms,
      usuarioId
    );

    return res.json({
      ok: true,
      respuesta: resultado.respuesta,
      herramienta_usada: resultado.herramienta,
      clasificacion: resultado.clasificacion,
      tiempo_respuesta_ms: resultado.tiempo_ms,
      sesion_id: sesionId
    });
  } catch (error) {
    console.error('Error en agente inteligente:', error);
    return res.status(500).json({
      ok: false,
      message: 'No se pudo obtener respuesta del agente inteligente.',
      error: error.message
    });
  }
});

// Endpoint para obtener reportes de consultas (requiere autenticación, solo Administrador y Director)
router.get('/reportes/consultas', authMiddleware, verificarPermisos(['Administrador', 'Director']), async (req, res) => {
  try {
    const limite = parseInt(req.query.limite) || 100;
    const reportes = obtenerReportesConsultas(limite);
    res.json(reportes);
  } catch (error) {
    console.error('Error al obtener reportes:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check del agente
router.get('/health', (req, res) => {
  res.json({
    ok: agenteInicializado,
    message: agenteInicializado
      ? 'Agente Inteligente operativo'
      : 'Agente Inteligente inicializando...',
    modelo: 'gemini-pro',
    herramientas: ['fecha_hora', 'base_datos', 'reglamento'],
    conversacion: 'habilitada'
  });
});

// Endpoint para obtener historial de una sesión (requiere autenticación)
router.get('/sesion/:sesionId/historial', authMiddleware, verificarPermisos(), async (req, res) => {
  try {
    const { sesionId } = req.params;
    const limite = parseInt(req.query.limite) || 20;

    const historial = await conversacionManager.obtenerHistorial(sesionId, limite);
    const infoSesion = await conversacionManager.obtenerInfoSesion(sesionId);

    return res.json({
      ok: true,
      sesion: infoSesion,
      historial: historial
    });
  } catch (error) {
    console.error('Error al obtener historial:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error al obtener historial de conversación.',
      error: error.message
    });
  }
});

// Endpoint para obtener sugerencias del agente para preinscripción
router.get('/sugerencias-preinscripcion/:estudianteId', authMiddleware, verificarPermisos(), async (req, res) => {
  try {
    const { estudianteId } = req.params;

    // Obtener historial del año anterior (si estamos en 2026, buscar 2025)
    const anioActual = new Date().getFullYear();
    const anioAnterior = anioActual - 1;

    const [inscripciones] = await pool.query(`
      SELECT 
        i.id,
        i.gestion_academica,
        i.turno,
        i.fecha_inscripcion,
        i.id_beca,
        i.meses_beca,
        n.id as nivel_id,
        n.nombre AS nivel_nombre,
        c.id as curso_id,
        c.nombre AS curso_nombre,
        b.id as bloque_id,
        b.descripcion AS bloque_nombre,
        bc.descripcion AS beca_descripcion,
        bc.descuento AS beca_descuento,
        e.nombre as estudiante_nombre,
        e.apellido_paterno,
        e.apellido_materno
      FROM inscripciones i
      LEFT JOIN nivel n ON i.nivel_id = n.id
      LEFT JOIN curso c ON i.curso_id = c.id
      LEFT JOIN bloque b ON i.bloque_id = b.id
      LEFT JOIN becas bc ON i.id_beca = bc.id
      LEFT JOIN estudiantes e ON i.estudiante_id = e.id
      WHERE i.estudiante_id = ?
        AND (
          (i.gestion_academica IS NOT NULL AND i.gestion_academica = ?)
          OR (i.gestion_academica IS NULL AND YEAR(i.fecha_inscripcion) = ?)
        )
      ORDER BY i.fecha_inscripcion DESC
      LIMIT 1
    `, [estudianteId, anioAnterior, anioAnterior]);

    if (inscripciones.length === 0) {
      return res.json({
        ok: true,
        tiene_historial: false,
        sugerencias: []
      });
    }

    const inscripcionAnterior = inscripciones[0];

    // Obtener siguiente nivel
    const [siguienteNivel] = await pool.query(`
      SELECT id, nombre 
      FROM nivel 
      WHERE id > ?
      ORDER BY id ASC
      LIMIT 1
    `, [inscripcionAnterior.nivel_id]);

    // Construir sugerencias estructuradas SOLO con información directa de la BD
    // NO llamar al agente para evitar mensajes genéricos
    const sugerencias = [];

    if (siguienteNivel.length > 0) {
      sugerencias.push({
        tipo: 'nivel',
        mensaje: `Este estudiante le corresponde el siguiente nivel: ${siguienteNivel[0].nombre}`,
        valor: siguienteNivel[0].id
      });
    }

    if (inscripcionAnterior.turno) {
      sugerencias.push({
        tipo: 'turno',
        mensaje: `Este estudiante estuvo en el turno "${inscripcionAnterior.turno}" anteriormente`,
        valor: inscripcionAnterior.turno
      });
    }

    if (inscripcionAnterior.beca_descripcion) {
      sugerencias.push({
        tipo: 'beca',
        mensaje: `Este estudiante tuvo la beca "${inscripcionAnterior.beca_descripcion} (${inscripcionAnterior.beca_descuento}%)" el año pasado`,
        valor: inscripcionAnterior.id_beca
      });
    }

    res.json({
      ok: true,
      tiene_historial: true,
      inscripcion_anterior: inscripcionAnterior,
      siguiente_nivel: siguienteNivel.length > 0 ? siguienteNivel[0] : null,
      sugerencias: sugerencias
    });

  } catch (error) {
    console.error('Error al obtener sugerencias:', error);
    res.status(500).json({
      ok: false,
      message: 'Error al obtener sugerencias del agente',
      error: error.message
    });
  }
});

// Endpoint para crear nueva sesión (requiere autenticación)
router.post('/sesion/nueva', authMiddleware, verificarPermisos(), async (req, res) => {
  try {
    const usuarioId = req.user?.id || null;
    const { tipo_sesion = 'admin', identificador_externo = null, contexto = {} } = req.body;

    const sesionId = await conversacionManager.obtenerOCrearSesion(
      usuarioId,
      tipo_sesion,
      identificador_externo,
      contexto
    );

    return res.json({
      ok: true,
      sesion_id: sesionId
    });
  } catch (error) {
    console.error('Error al crear sesión:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error al crear sesión.',
      error: error.message
    });
  }
});

module.exports = router;
