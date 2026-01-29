image.png# 🤖 ANÁLISIS COMPLETO DEL AGENTE INTELIGENTE

**Sistema:** Unidad Educativa EMI  
**Fecha de Análisis:** 26 de Enero, 2026  
**Archivo Principal:** `backend/microservices/academia/agenteInteligente.js`

---

## 📋 RESUMEN EJECUTIVO

El agente inteligente es un sistema conversacional avanzado que utiliza **OpenRouter API** (con modelos Gemini) para responder consultas sobre estudiantes, pagos, inscripciones, reglamentos y gestionar notificaciones masivas. Funciona tanto en **WhatsApp** como en el **panel de administración web**.

---

## 🏗️ ARQUITECTURA GENERAL

### Componentes Principales

1. **Motor de Clasificación** - Determina qué tipo de consulta es
2. **Sistema de Herramientas** - Ejecuta acciones según la clasificación
3. **Generador de SQL Dinámico** - Crea consultas SQL usando IA
4. **Sistema RAG (Retrieval Augmented Generation)** - Búsqueda en documentos
5. **Gestor de Conversaciones** - Mantiene contexto histórico
6. **Integración WhatsApp** - Procesa mensajes automáticamente

---

## 🔄 FLUJO DE FUNCIONAMIENTO

```
┌─────────────────────────────────────────────────────────────┐
│                    USUARIO ENVÍA PREGUNTA                    │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│         DETECCIÓN DE MÚLTIPLES PREGUNTAS                     │
│  - Detecta si hay varias preguntas en un solo mensaje        │
│  - Separa y procesa cada una individualmente                │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              CLASIFICACIÓN DE LA CONSULTA                    │
│  - Analiza palabras clave y patrones                        │
│  - Considera contexto del remitente (padre/tutor/admin)     │
│  - Asigna tipo: base_datos, reglamento, notificacion, etc.  │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│         SELECCIÓN Y EJECUCIÓN DE HERRAMIENTA                │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Base de      │  │ Reglamento  │  │ Notificaciones│     │
│  │ Datos        │  │ (RAG)       │  │ Masivas       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              POST-PROCESAMIENTO                              │
│  - Formatea respuesta                                        │
│  - Agrega sugerencias proactivas                             │
│  - Analiza sentimiento y ajusta tono                         │
│  - Guarda en cache si aplica                                │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
                    RESPUESTA FINAL
```

---

## 🎯 SISTEMA DE CLASIFICACIÓN

### Prioridades de Clasificación (en orden)

1. **PAGOS PERSONALES** (Máxima prioridad para padres/tutores)
   - Detecta: "cuanto debo", "mi hijo", "mi hija", meses específicos
   - Si hay `infoRemitente` (padre/tutor) + menciona pagos → **SIEMPRE** `base_datos`
   - Patrones detectados:
     - "cuanto debo del mes de febrero"
     - "cuando vence la cuota de mi hija"
     - "mis pagos pendientes"

2. **SALUDOS Y AYUDA**
   - Detecta: "hola", "ayuda", "qué puedes hacer"
   - Retorna información de bienvenida y capacidades

3. **ENVÍO MASIVO**
   - Detecta: "envía mensaje a todos", "notificar a padres"
   - Solo para Administradores/Directores

4. **NOTIFICACIONES**
   - Detecta: "notificar", "avisar", "comunicar"
   - Procesa comandos de notificación masiva

5. **FECHA/HORA**
   - Detecta: "qué día es", "qué hora es", "fecha actual"

6. **BASE DE DATOS**
   - Consultas sobre estudiantes, pagos, inscripciones
   - Genera SQL dinámicamente usando IA

7. **REGLAMENTO** (Por defecto)
   - Consultas sobre becas, requisitos, procesos
   - Usa búsqueda semántica en documentos

### Ejemplo de Clasificación

```javascript
Pregunta: "cuanto debo del mes de febrero de mi hija"
InfoRemitente: { nombre_padre: "Juan", id_estudiante: 123 }

Proceso:
1. Detecta "cuanto debo" ✓
2. Detecta "febrero" (mes específico) ✓
3. Detecta "mi hija" ✓
4. Tiene infoRemitente ✓
5. Resultado: { tipo: 'base_datos', confianza: 0.99 }
```

---

## 🛠️ HERRAMIENTAS DISPONIBLES

### 1. HerramientaBaseDatos

**Función:** Consulta información de la base de datos generando SQL dinámicamente.

**Proceso:**
1. Obtiene esquema completo de la BD (tablas, columnas, relaciones)
2. Busca estudiantes relacionados si hay `infoRemitente`
3. Genera prompt para el LLM con:
   - Esquema de BD
   - Pregunta del usuario
   - Contexto del remitente (si es padre/tutor)
   - Restricciones de seguridad según rol
4. El LLM genera SQL
5. Valida y corrige SQL generado:
   - Evita consultas que seleccionen TODOS los estudiantes
   - Filtra por estudiantes relacionados del padre
   - Limita resultados a 20 filas
6. Ejecuta SQL
7. Formatea resultados en lenguaje natural

**Ejemplo de SQL Generado:**
```sql
SELECT pm.nombre_mes, pm.fecha_vencimiento, pm.monto_esperado, 
       COALESCE(SUM(pr.monto), 0) as monto_pagado,
       (pm.monto_esperado - COALESCE(SUM(pr.monto), 0)) as monto_pendiente, 
       pm.estado
FROM pagos_mensuales pm
JOIN compromiso_economico ce ON pm.id_compromiso = ce.id
LEFT JOIN pagos_realizados pr ON pr.id_compromiso = ce.id AND pr.mes = pm.nombre_mes
WHERE ce.id_estudiante = 123 AND pm.nombre_mes = 'Febrero'
GROUP BY pm.id, pm.nombre_mes, pm.fecha_vencimiento, pm.monto_esperado, pm.estado
```

**Seguridad:**
- Valida que solo se generen SELECT (no INSERT/UPDATE/DELETE)
- Filtra por estudiantes relacionados para padres/tutores
- Aplica restricciones según rol (Cajero, Secretaria, Admin)
- Limita resultados para evitar sobrecarga

---

### 2. HerramientaReglamento (RAG)

**Función:** Responde preguntas sobre reglamentos, becas, requisitos usando búsqueda semántica.

**Proceso:**
1. Carga documentos desde BD (`documentos_agente` table)
2. Divide documentos en chunks de ~800 caracteres
3. Calcula embeddings (vectores numéricos) usando modelo multilingüe
4. Cuando llega una pregunta:
   - Calcula embedding de la pregunta
   - Busca chunks más similares (búsqueda semántica)
   - O usa búsqueda por palabras clave si no hay embeddings
5. Recupera top 3-8 chunks relevantes
6. Envía pregunta + chunks al LLM
7. LLM genera respuesta basada en el contexto

**Mejoras Especiales:**
- **Sinónimos:** Expande palabras clave (ej: "inicio" → "comienzo", "apertura")
- **Preguntas sobre fechas:** Recupera más chunks (8 en lugar de 3)
- **Cache:** Recarga documentos cada 5 minutos

**Ejemplo:**
```
Pregunta: "¿Cuándo inician las clases?"
Proceso:
1. Detecta que es pregunta sobre fechas
2. Expande sinónimos: "inicio", "comienzo", "apertura", "empiezan"
3. Busca chunks que contengan estas palabras
4. Recupera 8 chunks más relevantes
5. Envía al LLM: "Basándote en estos documentos, ¿cuándo inician las clases?"
6. LLM responde con información extraída de los chunks
```

---

### 3. HerramientaFechaHora

**Función:** Responde preguntas sobre fecha y hora actual.

**Ejemplo:**
- "¿Qué día es hoy?" → "La fecha de hoy es 26 de enero de 2026"
- "¿Qué hora es?" → "La hora actual es 14:30:25"

---

### 4. HerramientaAyuda

**Función:** Proporciona información de bienvenida y capacidades del agente.

**Personalización:**
- Diferentes mensajes según si es padre/tutor o administrador
- Lista de ejemplos de preguntas según rol
- Información sobre qué puede hacer el agente

---

### 5. HerramientaNotificacion

**Función:** Procesa comandos de notificación masiva.

**Ejemplo de Comando:**
```
"Notificar a todos los padres que mañana no hay clases"
```

**Proceso:**
1. Extrae mensaje del comando
2. Detecta si es "a todos" o niveles específicos
3. Extrae fecha si menciona "mañana" o fecha específica
4. Obtiene lista de padres/tutores según filtros
5. Personaliza mensaje para cada padre
6. Envía vía WhatsApp

---

## 🧠 GENERACIÓN DE SQL DINÁMICO

### Proceso Completo

1. **Preparación del Contexto:**
   ```javascript
   - Esquema completo de BD (tablas, columnas, tipos, relaciones)
   - Información del remitente (si es padre/tutor)
   - Estudiantes relacionados con el remitente
   - Restricciones según rol del usuario
   - Ejemplos de consultas comunes
   ```

2. **Prompt al LLM:**
   ```
   INSTRUCCIONES CRÍTICAS:
   - Genera SOLO la consulta SQL válida
   - Usa nombres de tablas EXACTOS del esquema
   - Para pagos: SIEMPRE incluye FROM pagos_mensuales
   - Para meses: usa nombre_mes = 'Febrero' (capitalizado)
   - Si hay infoRemitente: filtra por id_estudiante IN (lista)
   - NUNCA generes consultas que seleccionen TODOS los estudiantes
   ```

3. **Validación y Corrección:**
   - Detecta si SQL intenta seleccionar todos los estudiantes
   - Reemplaza con filtro por estudiante específico
   - Valida que solo sea SELECT
   - Corrige JOINs si es necesario

4. **Ejecución Segura:**
   - Ejecuta SQL con parámetros preparados
   - Limita resultados a 20 filas
   - Maneja errores y proporciona fallback

### Ejemplo Real

**Pregunta:** "cuanto debo del mes de febrero de mi hija"

**SQL Generado:**
```sql
SELECT pm.nombre_mes, pm.fecha_vencimiento, pm.monto_esperado,
       COALESCE(SUM(pr.monto), 0) as monto_pagado,
       (pm.monto_esperado - COALESCE(SUM(pr.monto), 0)) as monto_pendiente,
       pm.estado
FROM pagos_mensuales pm
JOIN compromiso_economico ce ON pm.id_compromiso = ce.id
LEFT JOIN pagos_realizados pr ON pr.id_compromiso = ce.id AND pr.mes = pm.nombre_mes
WHERE ce.id_estudiante = 123 AND pm.nombre_mes = 'Febrero'
GROUP BY pm.id, pm.nombre_mes, pm.fecha_vencimiento, pm.monto_esperado, pm.estado
```

**Resultado Formateado:**
```
Para el mes de Febrero de tu hija María:

📅 Fecha de vencimiento: 5 de febrero de 2026
💰 Monto esperado: 500.00 Bs
💵 Monto pagado: 300.00 Bs
📊 Monto pendiente: 200.00 Bs
✅ Estado: Parcial
```

---

## 🔍 BÚSQUEDA SEMÁNTICA (RAG)

### Sistema de Embeddings

**Modelo Usado:** `Xenova/multilingual-e5-base`
- Modelo multilingüe optimizado para español
- Genera vectores de 768 dimensiones
- Permite búsqueda por significado, no solo palabras exactas

**Proceso:**
1. **Carga de Documentos:**
   - Lee desde tabla `documentos_agente` en BD
   - También carga `reglamento.txt` si existe (retrocompatibilidad)
   - Divide en chunks de ~800 caracteres con overlap de 150

2. **Cálculo de Embeddings:**
   ```javascript
   for (const texto of docsReglamento) {
     const output = await modelo(texto, { pooling: 'mean', normalize: true });
     embeddings.push(Array.from(output.data));
   }
   ```

3. **Búsqueda:**
   - Calcula embedding de la pregunta
   - Compara con embeddings de chunks (producto punto o coseno)
   - Selecciona top K chunks más similares

4. **Mejoras Especiales:**
   - **Sinónimos:** Expande palabras clave
   - **Preguntas sobre fechas:** Recupera más chunks (8 en lugar de 3)
   - **Búsqueda híbrida:** Combina embeddings + palabras clave

### Ejemplo de Búsqueda

**Pregunta:** "¿Cuándo empiezan las clases?"

**Proceso:**
1. Detecta que es pregunta sobre fechas
2. Expande sinónimos: "inicio", "comienzo", "apertura", "empiezan"
3. Busca chunks que contengan estas palabras
4. Calcula similitud semántica
5. Recupera top 8 chunks
6. Envía al LLM con contexto

---

## 💬 GESTIÓN DE CONVERSACIONES

### Sistema de Historial

**Almacenamiento:**
- Base de datos: tabla `mensajes_conversacion`
- Frontend: localStorage (para panel admin)
- Sesiones por usuario y tipo (admin, whatsapp)

**Uso del Historial:**
- Últimas 5-10 mensajes se incluyen en el contexto
- Permite referencias a mensajes anteriores
- Mantiene coherencia en conversaciones largas

**Ejemplo:**
```
Usuario: "¿Cuánto debo?"
Agente: "Debes 200 Bs del mes de febrero"

Usuario: "¿Y de marzo?"
Agente: [Usa historial] "De marzo debes 300 Bs"
```

---

## 🎭 ANÁLISIS DE SENTIMIENTO

### Detección de Frustración

**Patrones Detectados:**
- Palabras negativas: "no funciona", "mal", "error", "problema"
- Repetición de preguntas
- Preguntas en mayúsculas
- Uso de signos de exclamación múltiples

**Respuesta Empática:**
- Ajusta tono a más empático
- Ofrece ayuda adicional
- Sugiere escalamiento si es necesario

---

## 📊 SUGERENCIAS PROACTIVAS

### Para Padres/Tutores

Después de responder una consulta, el agente puede agregar:

**Ejemplo:**
```
[Respuesta principal sobre pagos]

💡 Sugerencias:
• Tienes 2 pagos pendientes de meses anteriores
• El próximo vencimiento es el 5 de marzo
• Puedes pagar en efectivo o transferencia bancaria
```

**Lógica:**
- Analiza estado de pagos del estudiante
- Detecta pagos pendientes o próximos vencimientos
- Solo se muestra si no hay frustración detectada

---

## 🔄 PROCESAMIENTO DE MÚLTIPLES PREGUNTAS

### Detección

El agente puede detectar cuando un mensaje contiene varias preguntas:

**Ejemplo:**
```
"¿Cuándo inician las clases? ¿Cuáles son los requisitos?"
```

**Proceso:**
1. Detecta separadores: "?", "y", "también"
2. Separa en preguntas individuales
3. Clasifica cada una
4. Procesa todas manteniendo contexto
5. Genera respuesta estructurada

**Respuesta Estructurada:**
```
1️⃣ ¿Cuándo inician las clases?
[Respuesta 1]

2️⃣ ¿Cuáles son los requisitos?
[Respuesta 2]
```

---

## 🔐 SEGURIDAD Y PERMISOS

### Control por Roles

**Administrador/Director:**
- Acceso completo
- Puede enviar notificaciones masivas
- Puede consultar cualquier información

**Secretaria:**
- Puede ver estudiantes, inscripciones, pagos
- No puede ver configuraciones del sistema
- No puede enviar notificaciones masivas

**Cajero:**
- Acceso limitado a pagos
- No puede ver información sensible
- No puede modificar datos

**Padre/Tutor (WhatsApp):**
- Solo puede consultar información de SUS hijos
- Filtrado automático por estudiantes relacionados
- No puede ver información de otros estudiantes

### Validaciones de Seguridad

1. **SQL Injection Prevention:**
   - SQL generado por LLM, no directamente del usuario
   - Validación de que solo sea SELECT
   - Filtrado por estudiantes relacionados

2. **Filtrado de Estudiantes:**
   - Si es padre/tutor, SIEMPRE filtra por sus hijos
   - Detecta y corrige SQL que selecciona todos los estudiantes
   - Usa solo el primer estudiante si hay múltiples

3. **Límites:**
   - Máximo 20 resultados por consulta
   - Timeout de 120 segundos para llamadas a API
   - Rate limiting implícito por sesión

---

## 🌐 INTEGRACIÓN CON WHATSAPP

### Flujo de Mensajes

1. **Recepción:**
   - WhatsApp recibe mensaje
   - Normaliza número de teléfono
   - Busca remitente en BD

2. **Identificación:**
   - Busca por teléfono en campos: telefono_domicilio_padre, telefono_oficina_padre, etc.
   - Si encuentra, crea `infoRemitente` con datos del padre y estudiantes

3. **Procesamiento:**
   - Llama a `ejecutarAgente()` con `infoRemitente`
   - El agente clasifica y responde
   - Respuesta se formatea para WhatsApp (máximo 4000 caracteres)

4. **Envío:**
   - Envía respuesta vía WhatsApp
   - Registra en logs

### Personalización para WhatsApp

- Saludos personalizados con nombre del padre
- Formato adaptado (máximo 4000 caracteres)
- Emojis para mejor legibilidad
- Truncamiento si es muy largo

---

## ⚡ OPTIMIZACIONES Y CACHE

### Sistema de Cache

1. **Cache de Respuestas:**
   - Almacena respuestas de preguntas comunes
   - Solo si no hay historial (para mantener coherencia)
   - Hash MD5 de la pregunta como clave

2. **Cache de Esquema BD:**
   - Esquema se carga una vez y se cachea
   - Se recarga si hay cambios en estructura

3. **Cache de Documentos:**
   - Documentos se recargan cada 5 minutos
   - Evita consultas constantes a BD

### Fallbacks

**Modelos de OpenRouter:**
1. `google/gemini-2.0-flash-001` (principal)
2. `openai/gpt-4o-mini` (fallback 1)
3. `anthropic/claude-3.5-sonnet` (fallback 2)
4. `anthropic/claude-3-haiku-20240307` (fallback 3)

Si un modelo falla (cuota, error 429, 404), intenta con el siguiente.

---

## 📈 MÉTRICAS Y LOGGING

### Información Registrada

- Tiempo de respuesta (ms)
- Herramienta utilizada
- Clasificación de la consulta
- Errores y excepciones
- Consultas SQL generadas (para debugging)

### Logs Estructurados

```javascript
🚀 [ejecutarAgente] ========== NUEVA CONSULTA ==========
🚀 [ejecutarAgente] Pregunta recibida: "cuanto debo"
🔍 [clasificarConsulta] Clasificación: base_datos (confianza: 0.98)
🔍 SQL generado: SELECT ...
✅ SQL ejecutado exitosamente. Resultados: 1 fila(s)
✅ [ejecutarAgente] Procesamiento completado en 1234ms
```

---

## 🎯 CASOS DE USO PRINCIPALES

### 1. Consulta de Pagos (Padre/Tutor)

**Pregunta:** "cuanto debo del mes de febrero de mi hija"

**Proceso:**
1. Detecta que es padre (tiene `infoRemitente`)
2. Busca estudiantes relacionados
3. Clasifica como `base_datos`
4. Genera SQL para pagos del mes específico
5. Ejecuta y formatea respuesta
6. Agrega sugerencias proactivas

**Respuesta:**
```
Para el mes de Febrero de tu hija María:

📅 Fecha de vencimiento: 5 de febrero de 2026
💰 Monto esperado: 500.00 Bs
💵 Monto pagado: 300.00 Bs
📊 Monto pendiente: 200.00 Bs
✅ Estado: Parcial

💡 Recordatorio: Tienes 2 pagos pendientes de meses anteriores.
```

### 2. Consulta sobre Reglamento

**Pregunta:** "¿Cuáles son los requisitos para inscribir?"

**Proceso:**
1. Clasifica como `reglamento`
2. Busca chunks relevantes sobre requisitos
3. Envía al LLM con contexto
4. LLM genera respuesta basada en documentos

**Respuesta:**
```
Para inscribir a un estudiante necesitas:

1. Documentos del estudiante:
   • Certificado de nacimiento
   • Fotocopia de CI
   • 2 fotografías tamaño carnet

2. Documentos del padre/madre:
   • Fotocopia de CI
   • Comprobante de domicilio
   ...
```

### 3. Notificación Masiva (Admin)

**Pregunta:** "Notificar a todos los padres que mañana no hay clases"

**Proceso:**
1. Detecta comando de notificación
2. Verifica permisos (solo Admin/Director)
3. Extrae mensaje y fecha
4. Obtiene lista de padres
5. Personaliza mensaje para cada uno
6. Envía vía WhatsApp en background

**Respuesta:**
```
📨 Notificación enviada exitosamente:

📤 150 mensajes enviados
👥 150 contactos notificados
📊 150 estudiantes incluidos
```

---

## 🔧 CONFIGURACIÓN TÉCNICA

### Variables de Entorno Requeridas

```env
OPENROUTER_API_KEY=tu_clave_aqui
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=unidad_educativa
JWT_SECRET=clave_secreta
```

### Dependencias Principales

- `axios` - Llamadas HTTP a OpenRouter API
- `mysql2` - Conexión a base de datos
- `@xenova/transformers` - Modelos de embeddings (opcional)
- `crypto` - Hash para cache

### Modelos de IA

- **Principal:** `google/gemini-2.0-flash-001` (vía OpenRouter)
- **Fallbacks:** GPT-4o-mini, Claude 3.5 Sonnet, Claude 3 Haiku
- **Embeddings:** `Xenova/multilingual-e5-base` (local, opcional)

---

## 📝 RESUMEN DE CAPACIDADES

### ✅ Lo que SÍ puede hacer:

1. **Consultas de Base de Datos:**
   - Pagos de estudiantes
   - Información de inscripciones
   - Estados de cuotas
   - Vencimientos
   - Historial de pagos

2. **Consultas sobre Reglamento:**
   - Requisitos de inscripción
   - Información sobre becas
   - Procesos administrativos
   - Horarios y fechas importantes

3. **Notificaciones:**
   - Envío masivo a padres/tutores
   - Personalización por estudiante
   - Filtrado por nivel/curso

4. **Conversación Natural:**
   - Múltiples preguntas en un mensaje
   - Contexto histórico
   - Referencias a mensajes anteriores

### ❌ Lo que NO puede hacer:

1. **Modificar Datos:**
   - Solo genera SELECT, nunca INSERT/UPDATE/DELETE
   - No puede cambiar información en la BD

2. **Acceso No Autorizado:**
   - Padres solo ven información de sus hijos
   - Roles limitan acceso según permisos

3. **Operaciones Complejas:**
   - No puede realizar transacciones financieras
   - No puede generar documentos oficiales
   - No puede modificar configuraciones del sistema

---

## 🎓 CONCLUSIÓN

El agente inteligente es un sistema sofisticado que combina:

- **IA Generativa** (OpenRouter/Gemini) para comprensión y generación
- **RAG** (Retrieval Augmented Generation) para búsqueda en documentos
- **SQL Dinámico** generado por IA para consultas a BD
- **Clasificación Inteligente** basada en patrones y contexto
- **Seguridad Multi-Capa** con validaciones y filtros
- **Personalización** según rol y contexto del usuario

Es capaz de entender lenguaje natural, mantener contexto conversacional, y proporcionar respuestas precisas y personalizadas tanto para padres/tutores vía WhatsApp como para administradores en el panel web.

---

**Última actualización:** 26 de Enero, 2026
