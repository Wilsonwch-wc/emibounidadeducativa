# Plan - Envío de Mensajes Masivos por Nivel

## 🎯 Objetivo

Implementar funcionalidad para que el admin pueda enviar mensajes personalizados a todos los padres de un nivel específico mediante el agente inteligente.

---

## 📝 Ejemplo de Uso

```
Admin: "Hola quiero que envíes un mensaje a todos los padres que mañana no hay clases a todos los alumnos que pertenecen a PRIMER NIVEL"

Agente: 
1. Detecta comando de notificación
2. Extrae nivel: "PRIMER NIVEL"
3. Extrae mensaje: "mañana no hay clases"
4. Busca en BD estudiantes del PRIMER NIVEL (año actual)
5. Obtiene teléfonos de padres
6. Envía mensaje personalizado a cada uno

Mensaje enviado:
"Hola Sr. Juan Pérez, quería informarle que mañana no hay clases. Muchas gracias. Atentamente, la Unidad Educativa."
```

---

## 🗄️ Estructura de Base de Datos

### Tablas Relevantes

```sql
-- Nivel educativo
nivel (
  id INT,
  nombre VARCHAR (ej: "PRIMER NIVEL", "SEGUNDO NIVEL"),
  precio DECIMAL,
  meses JSON
)

-- Inscripciones del año actual
inscripciones (
  id INT,
  id_estudiante INT,
  id_nivel INT,
  id_curso INT,
  gestion INT,  // Ej: 2026
  activo BOOLEAN
)

-- Estudiantes
estudiantes (
  id INT,
  nombre VARCHAR,
  apellido_paterno VARCHAR,
  apellido_materno VARCHAR,
  nombre_padre VARCHAR,
  apellido_padre VARCHAR,
  telefono_padre VARCHAR,  // Teléfono para enviar mensaje
  nombre_madre VARCHAR,
  apellido_madre VARCHAR,
  telefono_madre VARCHAR   // Teléfono alternativo
)
```

---

## 🛠️ Implementación

### Fase 1: Detección del Comando

#### [MODIFY] [agenteInteligente.js](file:///c:/Users/wilson/Desktop/UnidadEducativaEMI/backend/microservices/academia/agenteInteligente.js)

**Mejorar detección de comando de notificación (línea ~1896):**

```javascript
// Detectar comando de envío masivo
const patronEnvioMasivo = /(envía|envia|envíe|enviar|manda|mandar).*mensaje.*a.*(todos|padres|tutores)/i;
const esEnvioMasivo = patronEnvioMasivo.test(pregunta);

if (esEnvioMasivo) {
  console.log(`📨 [clasificarConsulta] Comando de envío masivo detectado`);
  return { 
    tipo: 'envio_masivo', 
    herramienta: 'envio_masivo', 
    confianza: 0.99 
  };
}
```

---

### Fase 2: Extracción de Parámetros

#### [NEW] Función `extraerParametrosEnvioMasivo(pregunta)`

```javascript
/**
 * Extrae nivel(es) educativo(s) y mensaje de un comando de envío masivo
 * @param {string} pregunta - Comando del admin
 * @returns {Object} - { niveles, esGeneral, mensaje, error }
 */
function extraerParametrosEnvioMasivo(pregunta) {
  const preguntaLower = pregunta.toLowerCase();
  
  // 1. Detectar si es aviso GENERAL (a todos)
  const esGeneral = /(a\s+todos|todos\s+los\s+niveles|toda\s+la\s+unidad|todos\s+los\s+padres(?!\s+de)|general)/i.test(pregunta) 
    && !/(de\s+primer|de\s+segundo|del\s+primer|del\s+segundo)/i.test(pregunta);
  
  if (esGeneral) {
    console.log('📢 Detectado: Envío GENERAL a todos los niveles');
    
    // Extraer mensaje
    const mensaje = extraerMensaje(pregunta);
    if (!mensaje) {
      return { error: 'No se pudo identificar el mensaje a enviar.' };
    }
    
    return { 
      niveles: null,  // null = todos
      esGeneral: true, 
      mensaje, 
      error: null 
    };
  }
  
  // 2. Extraer nivel(es) específico(s)
  const niveles = [];
  
  // Detectar múltiples niveles con "y"
  // Ej: "primer nivel y segundo nivel"
  const patronMultiple = /(primer|segundo|tercer|cuarto|quinto|sexto)\s+(nivel|grado)(\s+y\s+(primer|segundo|tercer|cuarto|quinto|sexto)\s+(nivel|grado))*/gi;
  const matchesMultiple = pregunta.matchAll(patronMultiple);
  
  for (const match of matchesMultiple) {
    const nivelTexto = match[0];
    // Separar por "y"
    const partes = nivelTexto.split(/\s+y\s+/i);
    
    for (const parte of partes) {
      const nivelNormalizado = normalizarNivel(parte.trim());
      if (nivelNormalizado && !niveles.includes(nivelNormalizado)) {
        niveles.push(nivelNormalizado);
      }
    }
  }
  
  // Si no se detectaron con el patrón múltiple, intentar uno por uno
  if (niveles.length === 0) {
    const nivelesConocidos = [
      'PRIMER NIVEL', 'SEGUNDO NIVEL', 'TERCER NIVEL', 
      'CUARTO NIVEL', 'QUINTO NIVEL', 'SEXTO NIVEL'
    ];
    
    for (const n of nivelesConocidos) {
      if (preguntaLower.includes(n.toLowerCase())) {
        niveles.push(n);
      }
    }
  }
  
  if (niveles.length === 0) {
    return { 
      error: 'No se pudo identificar el nivel educativo. Especifica:\n' +
             '• Un nivel: "PRIMER NIVEL"\n' +
             '• Múltiples: "PRIMER NIVEL Y SEGUNDO NIVEL"\n' +
             '• Todos: "todos los niveles" o "todos los padres"'
    };
  }
  
  // 3. Extraer mensaje
  const mensaje = extraerMensaje(pregunta);
  if (!mensaje) {
    return { error: 'No se pudo identificar el mensaje a enviar.' };
  }
  
  console.log(`📢 Detectados ${niveles.length} nivel(es): ${niveles.join(', ')}`);
  
  return { 
    niveles, 
    esGeneral: false, 
    mensaje, 
    error: null 
  };
}

/**
 * Normaliza nombre de nivel educativo
 * Ej: "primer nivel" -> "PRIMER NIVEL"
 */
function normalizarNivel(texto) {
  const mapeo = {
    'primer': 'PRIMER',
    'segundo': 'SEGUNDO',
    'tercer': 'TERCER',
    'tercero': 'TERCER',
    'cuarto': 'CUARTO',
    'quinto': 'QUINTO',
    'sexto': 'SEXTO'
  };
  
  const palabras = texto.toLowerCase().split(/\s+/);
  const numero = palabras.find(p => mapeo[p]);
  
  if (numero && (texto.includes('nivel') || texto.includes('grado'))) {
    return `${mapeo[numero]} NIVEL`;
  }
  
  return null;
}

/**
 * Extrae el mensaje del comando
 */
function extraerMensaje(pregunta) {
  // Intentar extraer entre comillas
  const matchComillas = pregunta.match(/["'](.+?)["']/);
  if (matchComillas) {
    return matchComillas[1];
  }
  
  // Extraer después de "que"
  const matchQue = pregunta.match(/que\s+(.+?)\s+(?:a\s+todos|para|del?|en)/i);
  if (matchQue) {
    return matchQue[1];
  }
  
  // Extraer entre "mensaje" y nivel/todos
  const matchMensaje = pregunta.match(/mensaje\s+(.+?)\s+(?:a\s+todos|para|del?|primer|segundo)/i);
  if (matchMensaje) {
    return matchMensaje[1];
  }
  
  return null;
}
```

---

### Fase 3: Consulta a Base de Datos

#### [NEW] Función `obtenerPadresPorNivel(nivel, pool)`

```javascript
/**
 * Obtiene lista de padres/tutores de nivel(es) especificado(s) (año actual)
 * @param {Array|null} niveles - Array de nombres de niveles o null para todos
 * @param {Object} pool - Pool de BD
 * @returns {Promise<Array>} - Lista de padres con teléfonos
 */
async function obtenerPadresPorNivel(niveles, pool) {
  try {
    const anioActual = new Date().getFullYear();
    
    let query;
    let params;
    
    if (niveles === null) {
      // TODOS los niveles
      query = `
        SELECT DISTINCT
          e.id as estudiante_id,
          e.nombre as estudiante_nombre,
          e.apellido_paterno as estudiante_apellido_paterno,
          e.apellido_materno as estudiante_apellido_materno,
          e.nombre_padre,
          e.apellido_padre,
          e.telefono_padre,
          e.nombre_madre,
          e.apellido_madre,
          e.telefono_madre,
          n.nombre as nivel_nombre
        FROM estudiantes e
        INNER JOIN inscripciones i ON e.id = i.id_estudiante
        INNER JOIN nivel n ON i.id_nivel = n.id
        WHERE i.gestion = ?
          AND i.activo = TRUE
          AND (e.telefono_padre IS NOT NULL OR e.telefono_madre IS NOT NULL)
        ORDER BY n.nombre, e.apellido_paterno, e.nombre
      `;
      params = [anioActual];
      
    } else {
      // Niveles específicos (uno o varios)
      const placeholders = niveles.map(() => 'n.nombre LIKE ?').join(' OR ');
      query = `
        SELECT DISTINCT
          e.id as estudiante_id,
          e.nombre as estudiante_nombre,
          e.apellido_paterno as estudiante_apellido_paterno,
          e.apellido_materno as estudiante_apellido_materno,
          e.nombre_padre,
          e.apellido_padre,
          e.telefono_padre,
          e.nombre_madre,
          e.apellido_madre,
          e.telefono_madre,
          n.nombre as nivel_nombre
        FROM estudiantes e
        INNER JOIN inscripciones i ON e.id = i.id_estudiante
        INNER JOIN nivel n ON i.id_nivel = n.id
        WHERE (${placeholders})
          AND i.gestion = ?
          AND i.activo = TRUE
          AND (e.telefono_padre IS NOT NULL OR e.telefono_madre IS NOT NULL)
        ORDER BY n.nombre, e.apellido_paterno, e.nombre
      `;
      params = [...niveles.map(n => `%${n}%`), anioActual];
    }
    
    const [padres] = await pool.query(query, params);
    
    const nivelesTexto = niveles === null ? 'TODOS los niveles' : niveles.join(', ');
    console.log(`📊 Encontrados ${padres.length} padres/tutores en ${nivelesTexto} (${anioActual})`);
    
    return padres;
  } catch (error) {
    console.error('Error obteniendo padres por nivel:', error);
    throw error;
  }
}
```

---

### Fase 4: Personalización de Mensajes

#### [NEW] Función `personalizarMensaje(template, padre)`

```javascript
/**
 * Personaliza un mensaje para un padre específico
 * @param {string} template - Mensaje base
 * @param {Object} padre - Datos del padre y estudiante
 * @returns {string} - Mensaje personalizado
 */
function personalizarMensaje(template, padre) {
  // Determinar a quién dirigir el mensaje (padre o madre)
  let nombreTutor = 'Estimado/a';
  let apellidoTutor = '';
  
  if (padre.telefono_padre) {
    nombreTutor = padre.nombre_padre || 'Sr.';
    apellidoTutor = padre.apellido_padre || '';
  } else if (padre.telefono_madre) {
    nombreTutor = padre.nombre_madre || 'Sra.';
    apellidoTutor = padre.apellido_madre || '';
  }
  
  // Nombre del estudiante
  const nombreEstudiante = `${padre.estudiante_nombre} ${padre.estudiante_apellido_paterno || ''}`.trim();
  
  // Construir mensaje personalizado
  const mensaje = `Hola ${nombreTutor} ${apellidoTutor}, quería informarle que ${template}. `
    + `Estudiante: ${nombreEstudiante}. `
    + `Muchas gracias. Atentamente, la Unidad Educativa.`;
  
  return mensaje.trim();
}
```

---

### Fase 5: Envío Masivo

#### [NEW] Herramienta `HerramientaEnvioMasivo`

```javascript
class HerramientaEnvioMasivo extends Herramienta {
  constructor(pool, whatsappService) {
    super('envio_masivo', 'Envía mensajes personalizados masivos a padres por nivel');
    this.pool = pool;
    this.whatsappService = whatsappService;
  }

  async ejecutar(pregunta, infoRemitente = null, contextoHistorial = '', infoUsuario = null) {
    try {
      // 1. Verificar que es administrador
      if (!infoUsuario || (infoUsuario.rol !== 'Administrador' && infoUsuario.rol !== 'Director')) {
        return 'Lo siento, solo administradores y directores pueden enviar mensajes masivos.';
      }
      
      // 2. Extraer parámetros
      const params = extraerParametrosEnvioMasivo(pregunta);
      if (params.error) {
        return `❌ Error: ${params.error}\n\nEjemplo de uso:\n"Envía un mensaje a todos los padres de PRIMER NIVEL que mañana no hay clases"`;
      }
      
      console.log(`📨 Envío masivo - Nivel: ${params.nivel}, Mensaje: ${params.mensaje}`);
      
      // 3. Obtener padres del nivel
      const padres = await obtenerPadresPorNivel(params.nivel, this.pool);
      
      if (padres.length === 0) {
        return `No se encontraron estudiantes inscritos en ${params.nivel} para el año actual.`;
      }
      
      // 4. Verificar que WhatsApp esté conectado
      if (!this.whatsappService || !(await this.whatsappService.isClientReady())) {
        return `⚠️ WhatsApp no está conectado. Por favor, conecta WhatsApp primero antes de enviar mensajes masivos.`;
      }
      
      // 5. Confirmar envío
      const confirmacion = `📨 *Envío Masivo*\n\n`
        + `📚 Nivel: ${params.nivel}\n`
        + `👥 Destinatarios: ${padres.length} padres/tutores\n`
        + `📝 Mensaje: "${params.mensaje}"\n\n`
        + `¿Deseas continuar?\n\n`
        + `Para confirmar, responde: "Sí, enviar mensajes"\n`
        + `Para cancelar, responde: "Cancelar"`;
      
      // TODO: Implementar confirmación con estado de sesión
      // Por ahora, procedemos directamente
      
      // 6. Enviar mensajes
      let enviados = 0;
      let errores = 0;
      const resultados = [];
      
      for (const padre of padres) {
        try {
          // Determinar teléfono a usar
          const telefono = padre.telefono_padre || padre.telefono_madre;
          if (!telefono) {
            console.warn(`⚠️ Sin teléfono para padre de ${padre.estudiante_nombre}`);
            errores++;
            continue;
          }
          
          // Personalizar mensaje
          const mensajePersonalizado = personalizarMensaje(params.mensaje, padre);
          
          // Enviar
          await this.whatsappService.enviarMensajeANumero(telefono, mensajePersonalizado);
          
          enviados++;
          resultados.push({
            estudiante: `${padre.estudiante_nombre} ${padre.estudiante_apellido_paterno}`,
            tutor: `${padre.nombre_padre || padre.nombre_madre} ${padre.apellido_padre || padre.apellido_madre}`,
            status: 'enviado'
          });
          
          // Delay entre mensajes para evitar bloqueo de WhatsApp
          await new Promise(resolve => setTimeout(resolve, 2000)); // 2 segundos entre mensajes
          
        } catch (error) {
          console.error(`Error enviando a ${padre.nombre_padre}:`, error);
          errores++;
          resultados.push({
            estudiante: `${padre.estudiante_nombre} ${padre.estudiante_apellido_paterno}`,
            tutor: `${padre.nombre_padre || padre.nombre_madre}`,
            status: 'error'
          });
        }
      }
      
      // 7. Reporte final
      const reporte = `✅ *Envío Masivo Completado*\n\n`
        + `📊 Resultados:\n`
        + `• Mensajes enviados: ${enviados}\n`
        + `• Errores: ${errores}\n`
        + `• Total procesados: ${padres.length}\n\n`
        + `📚 Nivel: ${params.nivel}\n`
        + `📝 Mensaje: "${params.mensaje}"`;
      
      return reporte;
      
    } catch (error) {
      console.error('Error en envío masivo:', error);
      return `❌ Error al procesar envío masivo: ${error.message}`;
    }
  }
}
```

---

## 🔄 Integración en ejecutarAgente

```javascript
// En función ejecutarAgente, agregar caso para envio_masivo

if (clasificacion.herramienta === 'envio_masivo') {
  // Obtener instancia de WhatsAppService
  const { obtenerInstancia } = require('./whatsappServiceSingleton');
  const whatsappService = obtenerInstancia();
  
  herramienta = new HerramientaEnvioMasivo(pool, whatsappService);
  respuesta = await herramienta.ejecutar(pregunta, infoRemitente, contextoHistorial, infoUsuario);
}
```

---

## 🧪 Testing

### Caso 1: Comando Básico
```
Entrada: "Envía un mensaje a todos los padres de PRIMER NIVEL que mañana no hay clases"

Pasos:
1. Detecta comando ✅
2. Extrae nivel: "PRIMER NIVEL" ✅
3. Extrae mensaje: "mañana no hay clases" ✅
4. Busca estudiantes en BD ✅
5. Envía mensajes personalizados ✅
```

### Caso 2: Con Comillas
```
Entrada: "Envía a todos los padres del SEGUNDO NIVEL el mensaje 'La reunión es el viernes a las 3pm'"

Resultado: Extrae mensaje exacto entre comillas
```

### Caso 3: Nivel No Encontrado
```
Entrada: "Envía mensaje que no hay clases"

Resultado: Error - especificar nivel
```

---

## ⚠️ Consideraciones

1. **Seguridad**: Solo admin/director pueden usar esta función
2. **Rate Limiting**: 2 segundos entre mensajes (evitar ban de WhatsApp)
3. **Año Actual**: Solo envía a estudiantes inscritos este año (gestion = 2026)
4. **Confirmación**: TODO - Implementar confirmación antes de enviar
5. **Logs**: Registrar todos los envíos en BD para auditoría

---

## 📊 Próximas Mejoras

- [ ] Sistema de confirmación (responder "Sí/No")
- [ ] Filtros additional es (por curso, por bloque)
- [ ] Programar envíos (enviar mañana a las 8am)
- [ ] Templates guardados
- [ ] Historial de envíos masivos
- [ ] Preview antes de enviar

