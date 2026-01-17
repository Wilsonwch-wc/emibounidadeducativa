// ===== SERVICIO DE NOTIFICACIONES AUTOMÁTICAS Y MANUALES =====
// Gestiona notificaciones de vencimientos de cuotas y comunicados generales

const pool = require('./config');

class NotificacionesService {
  constructor(whatsappService) {
    this.whatsappService = whatsappService;
    this.procesandoNotificaciones = false;
  }

  // Normalizar número de teléfono para WhatsApp
  normalizarNumeroParaWhatsApp(numero) {
    if (!numero) {
      console.log('⚠️ Número vacío o null');
      return null;
    }
    
    // Convertir a string y eliminar espacios al inicio y final
    let normalizado = String(numero).trim();
    
    if (normalizado.length === 0) {
      console.log('⚠️ Número solo contiene espacios');
      return null;
    }
    
    // Eliminar espacios, guiones, paréntesis
    normalizado = normalizado.replace(/[\s\-\(\)]/g, '');
    
    console.log(`📞 Normalizando número: "${numero}" -> "${normalizado}"`);
    
    // Si empieza con 591 (código de país de Bolivia), mantenerlo
    if (normalizado.startsWith('591')) {
      const resultado = normalizado + '@c.us';
      console.log(`✅ Número normalizado (con código país): ${resultado}`);
      return resultado;
    }
    
    // Si no empieza con código de país, asumir que es número local boliviano
    // Los números bolivianos tienen 8 dígitos (celular) o 7-8 dígitos (fijo)
    if (normalizado.length >= 7 && normalizado.length <= 9) {
      const resultado = '591' + normalizado + '@c.us';
      console.log(`✅ Número normalizado (sin código país): ${resultado}`);
      return resultado;
    }
    
    console.log(`⚠️ Número no válido (longitud: ${normalizado.length}): ${normalizado}`);
    return null;
  }

  // Obtener teléfonos de contacto de un estudiante (padre, madre, autorizados)
  async obtenerTelefonosEstudiante(estudianteId) {
    try {
      const [estudiantes] = await pool.query(`
        SELECT 
          telefono_domicilio_padre,
          telefono_oficina_padre,
          telefono_domicilio_madre,
          telefono_oficina_madre,
          telefono_autorizado1,
          telefono_autorizado2,
          nombre_padre,
          apellido_padre,
          nombre_madre,
          apellido_madre,
          nombre_autorizado1,
          nombre_autorizado2,
          nombre as nombre_estudiante,
          apellido_paterno,
          apellido_materno
        FROM estudiantes
        WHERE id = ?
      `, [estudianteId]);

      if (estudiantes.length === 0) {
        return [];
      }

      const estudiante = estudiantes[0];
      const telefonos = [];

      // PRIORIDAD: Agregar teléfono_domicilio_padre primero (como solicitó el usuario)
      if (estudiante.telefono_domicilio_padre) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_domicilio_padre);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: `Sr. ${estudiante.nombre_padre || ''} ${estudiante.apellido_padre || ''}`.trim() || 'Padre/Tutor',
            tipo: 'padre_domicilio',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
          console.log(`✅ Teléfono domicilio padre agregado: ${numero} para estudiante ${estudianteId}`);
        } else {
          console.log(`⚠️ Teléfono domicilio padre no válido para estudiante ${estudianteId}: ${estudiante.telefono_domicilio_padre}`);
        }
      } else {
        console.log(`⚠️ Estudiante ${estudianteId} no tiene telefono_domicilio_padre registrado`);
      }
      
      // Agregar otros teléfonos del padre (opcional)
      if (estudiante.telefono_oficina_padre) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_oficina_padre);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: `Sr. ${estudiante.nombre_padre || ''} ${estudiante.apellido_padre || ''}`.trim() || 'Padre/Tutor',
            tipo: 'padre_oficina',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }
      if (estudiante.telefono_oficina_padre) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_oficina_padre);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: `Sr. ${estudiante.nombre_padre || ''} ${estudiante.apellido_padre || ''}`.trim(),
            tipo: 'padre_oficina',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }

      // Agregar teléfonos de la madre
      if (estudiante.telefono_domicilio_madre) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_domicilio_madre);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: `Sra. ${estudiante.nombre_madre || ''} ${estudiante.apellido_madre || ''}`.trim(),
            tipo: 'madre_domicilio',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }
      if (estudiante.telefono_oficina_madre) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_oficina_madre);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: `Sra. ${estudiante.nombre_madre || ''} ${estudiante.apellido_madre || ''}`.trim(),
            tipo: 'madre_oficina',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }

      // Agregar teléfonos de autorizados
      if (estudiante.telefono_autorizado1) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_autorizado1);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: estudiante.nombre_autorizado1 || 'Autorizado',
            tipo: 'autorizado1',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }
      if (estudiante.telefono_autorizado2) {
        const numero = this.normalizarNumeroParaWhatsApp(estudiante.telefono_autorizado2);
        if (numero) {
          telefonos.push({
            numero: numero,
            nombre: estudiante.nombre_autorizado2 || 'Autorizado',
            tipo: 'autorizado2',
            estudiante: `${estudiante.nombre_estudiante} ${estudiante.apellido_paterno || ''}`.trim()
          });
        }
      }

      // Eliminar duplicados (mismo número)
      const telefonosUnicos = [];
      const numerosVistos = new Set();
      for (const tel of telefonos) {
        if (!numerosVistos.has(tel.numero)) {
          numerosVistos.add(tel.numero);
          telefonosUnicos.push(tel);
        }
      }

      return telefonosUnicos;
    } catch (error) {
      console.error('Error al obtener teléfonos del estudiante:', error);
      return [];
    }
  }

  // Revisar vencimientos de cuotas y enviar notificaciones
  async revisarVencimientosYNotificar(diasAnticipacion = 2) {
    if (this.procesandoNotificaciones) {
      console.log('⚠️ Ya hay un proceso de notificaciones en ejecución');
      return { enviadas: 0, errores: 0 };
    }

    this.procesandoNotificaciones = true;
    let enviadas = 0;
    let errores = 0;

    try {
      // Verificar que WhatsApp esté conectado
      if (!this.whatsappService || !(await this.whatsappService.isClientReady())) {
        // Log silenciado
        return { enviadas: 0, errores: 0, mensaje: 'WhatsApp no está conectado' };
      }

      // Obtener cuotas que vencen en los próximos N días
      const fechaLimite = new Date();
      fechaLimite.setDate(fechaLimite.getDate() + diasAnticipacion);
      const fechaLimiteStr = fechaLimite.toISOString().split('T')[0];

      const fechaHoy = new Date();
      fechaHoy.setDate(fechaHoy.getDate() - 1); // Empezar desde ayer para no perder notificaciones
      const fechaHoyStr = fechaHoy.toISOString().split('T')[0];

      const [cuotas] = await pool.query(`
        SELECT 
          pm.id,
          pm.mes,
          pm.nombre_mes,
          pm.monto_esperado,
          pm.monto_pagado,
          pm.monto_pendiente,
          pm.estado,
          pm.fecha_vencimiento,
          ce.id_estudiante,
          e.nombre as nombre_estudiante,
          e.apellido_paterno,
          e.apellido_materno
        FROM pagos_mensuales pm
        JOIN compromiso_economico ce ON pm.id_compromiso = ce.id
        JOIN estudiantes e ON ce.id_estudiante = e.id
        WHERE pm.estado IN ('pendiente', 'parcial')
          AND pm.fecha_vencimiento BETWEEN ? AND ?
          AND pm.fecha_vencimiento >= CURDATE()
        ORDER BY pm.fecha_vencimiento ASC
      `, [fechaHoyStr, fechaLimiteStr]);

      console.log(`📊 Encontradas ${cuotas.length} cuotas próximas a vencer`);

      // Agrupar por estudiante para evitar múltiples mensajes al mismo padre
      const estudiantesNotificados = new Map();

      for (const cuota of cuotas) {
        try {
          const estudianteId = cuota.id_estudiante;
          
          // Si ya notificamos a este estudiante en esta ejecución, saltar
          if (estudiantesNotificados.has(estudianteId)) {
            continue;
          }

          // Obtener teléfonos del estudiante
          const telefonos = await this.obtenerTelefonosEstudiante(estudianteId);
          
          if (telefonos.length === 0) {
            console.log(`⚠️ Estudiante ${cuota.nombre_estudiante} no tiene teléfonos registrados`);
            continue;
          }

          // Preparar mensaje personalizado
          const fechaVencimiento = new Date(cuota.fecha_vencimiento);
          const diasRestantes = Math.ceil((fechaVencimiento - new Date()) / (1000 * 60 * 60 * 24));
          
          let mensaje = '';
          if (diasRestantes === 0) {
            mensaje = `⏰ *Recordatorio de Pago*\n\n`;
          } else if (diasRestantes === 1) {
            mensaje = `⏰ *Recordatorio de Pago*\n\n`;
          } else {
            mensaje = `📅 *Recordatorio de Pago*\n\n`;
          }

          // Enviar a cada teléfono del estudiante
          for (const telefono of telefonos) {
            const mensajePersonalizado = mensaje + 
              `Buenos días ${telefono.nombre},\n\n` +
              `Le recordamos que la mensualidad de ${cuota.nombre_mes} de su hijo/a ${telefono.estudiante} ` +
              `vencerá ${diasRestantes === 0 ? 'hoy' : `en ${diasRestantes} día${diasRestantes > 1 ? 's' : ''}`} ` +
              `(${fechaVencimiento.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })}).\n\n` +
              `💰 Monto a pagar: Bs. ${parseFloat(cuota.monto_pendiente || cuota.monto_esperado).toFixed(2)}\n\n` +
              `Por favor, realice el pago a tiempo para evitar inconvenientes.\n\n` +
              `Saludos cordiales,\n` +
              `Unidad Educativa`;

            try {
              await this.whatsappService.client.sendMessage(telefono.numero, mensajePersonalizado);
              enviadas++;
              console.log(`✅ Notificación enviada a ${telefono.nombre} (${telefono.numero})`);
              
              // Pequeña pausa para evitar rate limiting
              await new Promise(resolve => setTimeout(resolve, 2000));
            } catch (error) {
              errores++;
              console.error(`❌ Error enviando a ${telefono.numero}:`, error.message);
            }
          }

          // Marcar como notificado
          estudiantesNotificados.set(estudianteId, true);

        } catch (error) {
          errores++;
          console.error(`❌ Error procesando cuota ${cuota.id}:`, error.message);
        }
      }

      console.log(`✅ Proceso de notificaciones completado: ${enviadas} enviadas, ${errores} errores`);

      return { enviadas, errores, total_cuotas: cuotas.length };

    } catch (error) {
      console.error('❌ Error en revisarVencimientosYNotificar:', error);
      return { enviadas, errores, error: error.message };
    } finally {
      this.procesandoNotificaciones = false;
    }
  }

  // Enviar notificación manual a todos los padres/tutores
  async enviarNotificacionManual(mensaje, filtros = {}) {
    try {
      // Verificar que WhatsApp esté conectado
      if (!this.whatsappService || !(await this.whatsappService.isClientReady())) {
        throw new Error('WhatsApp no está conectado');
      }

      // Construir query para obtener estudiantes según filtros
      // IMPORTANTE: Solo buscar estudiantes con inscripciones del año actual
      // para evitar enviar mensajes a estudiantes que no están inscritos este año
      const anioActual = new Date().getFullYear();
      const tieneFiltrosAcademicos = filtros.nivel_id || filtros.curso_id || filtros.bloque_id;
      
      // SIEMPRE buscar en inscripciones del año actual, incluso sin filtros académicos
      let query = `
        SELECT DISTINCT e.id
        FROM estudiantes e
        INNER JOIN inscripciones i ON e.id = i.estudiante_id
        WHERE e.telefono_domicilio_padre IS NOT NULL 
          AND e.telefono_domicilio_padre != ''
          AND TRIM(e.telefono_domicilio_padre) != ''
          AND LENGTH(TRIM(e.telefono_domicilio_padre)) > 0
          AND (
            (i.gestion_academica IS NOT NULL AND i.gestion_academica >= ?)
            OR (i.gestion_academica IS NULL AND YEAR(i.fecha_inscripcion) >= ?)
          )
      `;
      const params = [anioActual, anioActual];
      
      // Agregar filtros académicos si existen
      if (filtros.nivel_id) {
        query += ` AND i.nivel_id = ?`;
        params.push(filtros.nivel_id);
      }
      if (filtros.curso_id) {
        query += ` AND i.curso_id = ?`;
        params.push(filtros.curso_id);
      }
      if (filtros.bloque_id) {
        query += ` AND i.bloque_id = ?`;
        params.push(filtros.bloque_id);
      }

      // Filtro por estudiante específico (siempre aplicable)
      if (filtros.estudiante_id) {
        query += ` AND e.id = ?`;
        params.push(filtros.estudiante_id);
      }

      // Primero, verificar cuántos estudiantes tienen teléfono_domicilio_padre
      const [testQuery] = await pool.query(`
        SELECT COUNT(*) as total
        FROM estudiantes
        WHERE telefono_domicilio_padre IS NOT NULL 
          AND telefono_domicilio_padre != ''
          AND TRIM(telefono_domicilio_padre) != ''
      `);
      console.log(`🔍 Total de estudiantes con telefono_domicilio_padre: ${testQuery[0]?.total || 0}`);

      let estudiantes;
      try {
        console.log(`📋 Ejecutando query: ${query}`);
        console.log(`📋 Parámetros:`, params);
        [estudiantes] = await pool.query(query, params);
        console.log(`✅ Query ejecutada exitosamente. Estudiantes encontrados: ${estudiantes.length}`);
      } catch (sqlError) {
        console.error('❌ Error en consulta SQL:', sqlError);
        console.error('❌ Stack trace:', sqlError.stack);
        throw new Error(`Error al consultar estudiantes: ${sqlError.message}`);
      }

      console.log(`📤 Enviando notificación a ${estudiantes.length} estudiantes`);
      
      if (estudiantes.length === 0) {
        console.warn('⚠️ No se encontraron estudiantes. Verificando posibles causas...');
        // Verificar si hay estudiantes sin filtros
        const [sinFiltros] = await pool.query(`
          SELECT COUNT(*) as total
          FROM estudiantes
          WHERE telefono_domicilio_padre IS NOT NULL 
            AND telefono_domicilio_padre != ''
            AND TRIM(telefono_domicilio_padre) != ''
        `);
        console.log(`📊 Estudiantes con teléfono (sin filtros): ${sinFiltros[0]?.total || 0}`);
        
        if (tieneFiltrosAcademicos) {
          const [conInscripciones] = await pool.query(`
            SELECT COUNT(DISTINCT e.id) as total
            FROM estudiantes e
            INNER JOIN inscripciones i ON e.id = i.estudiante_id
            WHERE e.telefono_domicilio_padre IS NOT NULL 
              AND e.telefono_domicilio_padre != ''
              AND TRIM(e.telefono_domicilio_padre) != ''
          `);
          console.log(`📊 Estudiantes con teléfono e inscripciones: ${conInscripciones[0]?.total || 0}`);
        }
      }

      let enviadas = 0;
      let errores = 0;
      const telefonosEnviados = new Set(); // Para evitar duplicados

      for (const estudianteRow of estudiantes) {
        try {
          const telefonos = await this.obtenerTelefonosEstudiante(estudianteRow.id);
          console.log(`📱 Estudiante ${estudianteRow.id}: ${telefonos.length} teléfonos encontrados`);

          for (const telefono of telefonos) {
            // Evitar enviar al mismo número múltiples veces
            if (telefonosEnviados.has(telefono.numero)) {
              continue;
            }

            // Personalizar mensaje
            let mensajePersonalizado = mensaje
              .replace(/\{nombre\}/g, telefono.nombre)
              .replace(/\{estudiante\}/g, telefono.estudiante);

            // Mejorar el mensaje: eliminar referencias a "padres o tutores" ya que es personalizado
            mensajePersonalizado = mensajePersonalizado
              .replace(/\s*(padres|tutores|padres\s+o\s+tutores)\s+(que|:)?\s*/gi, ' ')
              .replace(/\s+/g, ' ') // Normalizar espacios múltiples
              .trim();

            // Si el mensaje no tiene saludo personalizado, agregarlo
            let mensajeFinal = mensajePersonalizado;
            if (!mensajePersonalizado.toLowerCase().includes('buenos días') && 
                !mensajePersonalizado.toLowerCase().includes('buenas tardes') &&
                !mensajePersonalizado.toLowerCase().includes('buenas noches')) {
              // Formato profesional del mensaje
              mensajeFinal = `Buenos días ${telefono.nombre},\n\nLe informamos que ${mensajePersonalizado.toLowerCase()}\n\nSaludos cordiales,\nUnidad Educativa`;
            } else {
              // Si ya tiene saludo, solo agregar despedida si no la tiene
              if (!mensajePersonalizado.toLowerCase().includes('saludos') && 
                  !mensajePersonalizado.toLowerCase().includes('unidad educativa')) {
                mensajeFinal = `${mensajePersonalizado}\n\nSaludos cordiales,\nUnidad Educativa`;
              }
            }

            try {
              // Verificar que WhatsApp esté listo antes de enviar
              if (!(await this.whatsappService.isClientReady())) {
                throw new Error('WhatsApp no está conectado');
              }

              await this.whatsappService.client.sendMessage(telefono.numero, mensajeFinal);
              telefonosEnviados.add(telefono.numero);
              enviadas++;
              console.log(`✅ Notificación enviada a ${telefono.nombre} (${telefono.numero})`);
              
              // Pausa para evitar rate limiting
              await new Promise(resolve => setTimeout(resolve, 2000));
            } catch (error) {
              errores++;
              const errorMsg = error.message || 'Error desconocido';
              
              // Clasificar errores
              if (errorMsg.includes('No LID for user') || errorMsg.includes('not registered')) {
                console.warn(`⚠️ Número ${telefono.numero} no tiene WhatsApp o no está registrado`);
              } else if (errorMsg.includes('getChat')) {
                console.warn(`⚠️ Error de conexión WhatsApp al enviar a ${telefono.numero}, reintentando...`);
                // Reintentar una vez después de un delay
                await new Promise(resolve => setTimeout(resolve, 3000));
                try {
                  if (await this.whatsappService.isClientReady()) {
                    await this.whatsappService.client.sendMessage(telefono.numero, mensajeFinal);
                    telefonosEnviados.add(telefono.numero);
                    enviadas++;
                    errores--; // Descontar el error ya que se envió exitosamente
                    console.log(`✅ Notificación enviada a ${telefono.nombre} (${telefono.numero}) - Reintento exitoso`);
                  }
                } catch (retryError) {
                  console.error(`❌ Error en reintento para ${telefono.numero}:`, retryError.message);
                }
              } else {
                console.error(`❌ Error enviando a ${telefono.numero}:`, errorMsg);
              }
            }
          }
        } catch (error) {
          errores++;
          console.error(`❌ Error procesando estudiante ${estudianteRow.id}:`, error.message);
        }
      }

      return {
        enviadas,
        errores,
        total_estudiantes: estudiantes.length,
        total_telefonos: telefonosEnviados.size
      };

    } catch (error) {
      console.error('❌ Error en enviarNotificacionManual:', error);
      // Asegurarse de que el error no afecte la conexión de WhatsApp
      // Solo relanzar el error si no es un error de conexión de WhatsApp
      if (error.message && error.message.includes('WhatsApp')) {
        throw error;
      }
      // Para otros errores (SQL, etc.), crear un nuevo error sin afectar WhatsApp
      throw new Error(`Error al enviar notificación: ${error.message || 'Error desconocido'}`);
    }
  }

  // Generar mensaje personalizado desde texto del admin
  generarMensajePersonalizado(textoAdmin, fecha = null) {
    // Si el texto ya tiene formato, usarlo directamente
    if (textoAdmin.includes('{nombre}') || textoAdmin.includes('{estudiante}')) {
      return textoAdmin;
    }

    // Si hay fecha, incluirla
    let mensaje = textoAdmin;
    if (fecha) {
      const fechaFormateada = new Date(fecha).toLocaleDateString('es-BO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      mensaje = mensaje.replace(/\d{2}\/\d{2}\/\d{4}/g, fechaFormateada);
    }

    return mensaje;
  }
}

module.exports = NotificacionesService;

