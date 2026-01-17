# 3.2.6.4. Clasificación de Consultas Frecuentes de Padres y Personal Administrativo

Para la clasificación de consultas se desarrolló tanto un sistema automático de detección basado en patrones de texto como un mecanismo de identificación de contexto del usuario, permitiendo diferenciar las consultas realizadas por padres o tutores de aquellas efectuadas por el personal administrativo, con el fin de personalizar las respuestas y aplicar los permisos correspondientes.

## Mecanismo de Clasificación Automática

El sistema implementa la función `clasificarConsulta()` ubicada en `backend/microservices/academia/agenteInteligente.js` (líneas 1084-1189), que analiza el contenido de cada consulta y la clasifica en una de las siguientes categorías:

### 1. **Comandos Administrativos (Notificación)**
- **Patrones detectados:** "notificar", "avisar", "comunicar", "enviar mensaje", "comunicado", "anuncio"
- **Confianza:** 0.95
- **Restricción:** Solo disponible para usuarios autenticados con rol de Administrador o Director
- **Herramienta:** `notificacion`

### 2. **Consultas de Fecha y Hora**
- **Patrones detectados:** "hoy", "fecha", "día", "hora", "qué día"
- **Confianza:** 0.95
- **Herramienta:** `fecha_hora`
- **Disponible para:** Todos los usuarios (padres y administrativos)

### 3. **Consultas a Base de Datos Institucional**
- **Subcategoría A - Consultas Personales de Padres:**
  - **Patrones detectados cuando hay `infoRemitente`:** "mi hija", "mi hijo", "mis pagos", "cuánto debo", "cuánto pago", "pagos pendientes", "deuda", "mis cuotas", "mis mensualidades", "cuándo vence", "qué meses"
  - **Confianza:** 0.95
  - **Contexto:** Se activa cuando el sistema identifica que el remitente es un padre/tutor (presencia de `infoRemitente`)
  - **Acceso:** Limitado exclusivamente a información de los estudiantes asociados al remitente

- **Subcategoría B - Consultas por Nombre de Estudiante:**
  - **Patrones detectados:** Expresiones regulares que identifican "pagos de [nombre]", "información de [nombre]", "cuánto debe [nombre]", "deuda de [nombre]"
  - **Confianza:** 0.95
  - **Acceso:** Depende del rol del usuario (padres solo ven sus hijos, administrativos según permisos)

- **Subcategoría C - Consultas Generales de Datos:**
  - **Patrones detectados:** "cuántos estudiantes", "listar estudiantes", "deudas", "pagos pendientes", "usuarios del sistema", "estudiantes inscritos", "total de"
  - **Confianza:** 0.90
  - **Acceso:** Restringido según rol (solo personal administrativo con permisos)

### 4. **Consultas sobre Reglamento y Procesos Académicos (RAG)**
- **Patrones detectados:** "requisitos", "inscripción", "documentos", "uniforme", "matrícula", "turno", "horario", "becas", "aranceles", "proceso", "reglamento", "materiales", "actividades", "transferencia", "reinscripción"
- **Confianza:** 0.85 (si coincide con patrones) o 0.75 (por defecto)
- **Herramienta:** `reglamento`
- **Método:** Utiliza RAG (Retrieval-Augmented Generation) para buscar información en documentos del reglamento
- **Disponible para:** Todos los usuarios

## Identificación del Tipo de Usuario

### A. Padres y Tutores (WhatsApp)

**Ubicación del código:** `backend/microservices/academia/ai-chatbot-service.js` (líneas 72-139)

El sistema identifica a padres y tutores mediante el número de teléfono de WhatsApp:

1. **Obtención de información del remitente:**
   - El sistema recibe el número de teléfono del mensaje de WhatsApp
   - Busca en la base de datos en las tablas de estudiantes los campos: `telefono_domicilio_padre`, `telefono_oficina_padre`, `telefono_domicilio_madre`, `telefono_oficina_madre`, `telefono_autorizado1`, `telefono_autorizado2`
   - Si encuentra coincidencia, crea un objeto `infoRemitente` con la información de los estudiantes asociados

2. **Creación de sesión tipo WhatsApp:**
   - Se crea una sesión con `tipo_sesion = 'whatsapp'`
   - El `identificador_externo` almacena el número de teléfono
   - El `usuario_id` permanece como `NULL` (no hay autenticación JWT)
   - El contexto JSON almacena: `{ phone_number, info_remitente }`

3. **Clasificación personalizada:**
   - Cuando `infoRemitente` está presente, el sistema prioriza la detección de consultas personales
   - Las consultas que contienen palabras como "mi hija", "mi hijo", "mis pagos" se clasifican automáticamente como `base_datos` con alta confianza
   - El acceso a información se limita exclusivamente a los estudiantes vinculados al número de teléfono

### B. Personal Administrativo (Panel Web)

**Ubicación del código:** `backend/microservices/academia/ai-admin-routes.js` (líneas 78-357)

El sistema identifica al personal administrativo mediante autenticación JWT:

1. **Autenticación mediante token:**
   - El endpoint `/api/ai/chat` requiere el middleware `authMiddleware` que verifica el token JWT
   - El token contiene información del usuario: `id`, `usuario`, `nombre`, `rol`, `rol_id`

2. **Creación de sesión tipo Admin:**
   - Se crea una sesión con `tipo_sesion = 'admin'`
   - El `usuario_id` almacena el ID del usuario autenticado
   - El `identificador_externo` permanece como `NULL` (no hay número de teléfono)
   - El contexto JSON almacena: `{ usuario_id, usuario, nombre, rol }`

3. **Preparación de contexto de usuario:**
   - Se crea un objeto `infoUsuario` con la información del usuario autenticado
   - El sistema personaliza las respuestas según el rol:
     - **Administrador/Director:** Acceso completo al sistema
     - **Secretaria:** Acceso limitado a estudiantes y pagos, sin configuraciones administrativas
     - **Cajero:** Acceso limitado, sin información sensible de otros usuarios

4. **Aplicación de permisos:**
   - Los comandos de notificación solo se procesan si el rol es Administrador o Director
   - Las consultas a base de datos se filtran según los permisos del rol
   - Las consultas generales de datos están restringidas según el nivel de acceso

## Diferenciación de Consultas por Tipo de Usuario

### Consultas Típicas de Padres/Tutores

Las consultas de padres se centran principalmente en información personalizada de sus hijos:

1. **Estados de Pago:**
   - "¿Cuánto debo pagar?"
   - "¿Qué meses tengo pendientes?"
   - "¿Cuándo vence mi próxima cuota?"
   - "¿Cuánto pagué este mes?"

2. **Deudas:**
   - "¿Tengo alguna deuda?"
   - "¿Cuánto debo en total?"
   - "¿Qué pagos están pendientes?"

3. **Información de Inscripciones:**
   - "¿En qué curso está mi hijo?"
   - "¿Cuál es el estado de inscripción de mi hija?"

4. **Procesos Académicos:**
   - "¿Cuáles son los requisitos para inscribir?"
   - "¿Qué documentos necesito?"
   - "¿Cuándo inician las clases?"

**Características:**
- Todas las consultas de datos personales requieren la presencia de `infoRemitente`
- El acceso está limitado exclusivamente a información de los estudiantes asociados
- No pueden acceder a información de otros estudiantes ni a reportes generales

### Consultas Típicas del Personal Administrativo

Las consultas del personal administrativo se relacionan con reportes, estadísticas y gestión del sistema:

1. **Reportes y Estadísticas:**
   - "¿Cuántos estudiantes hay inscritos?"
   - "¿Cuántos estudiantes tienen deudas?"
   - "Listar todos los estudiantes"
   - "Mostrar reporte de ingresos"

2. **Gestión del Sistema:**
   - "¿Cuántos usuarios hay en el sistema?"
   - "Mostrar estadísticas de pagos"
   - "Listar inscripciones pendientes"

3. **Comandos Administrativos:**
   - "Notificar a todos los padres que mañana no hay clases"
   - "Enviar comunicado sobre el inicio de clases"
   - "Avisar a los tutores sobre el pago pendiente"

4. **Consultas según Rol:**
   - **Secretaria:** Consultas sobre estudiantes, inscripciones, estados
   - **Cajero:** Consultas sobre pagos, deudas, comprobantes
   - **Director/Administrador:** Consultas completas del sistema, reportes, estadísticas

**Características:**
- Requieren autenticación JWT válida
- El acceso se limita según el rol del usuario
- Los comandos administrativos solo están disponibles para Administrador y Director

## Almacenamiento Estructurado de Interacciones

Todas las interacciones se almacenan de forma estructurada en la base de datos, diferenciando el tipo de sesión y el origen de la consulta:

### Tabla: `sesiones_conversacion`
- **`tipo_sesion`:** Diferencia entre 'admin', 'whatsapp', 'web'
- **`usuario_id`:** ID del usuario (NULL para WhatsApp, ID numérico para admin)
- **`identificador_externo`:** Número de teléfono (WhatsApp) o NULL (admin)
- **`contexto`:** JSON con información adicional del contexto

### Tabla: `mensajes_conversacion`
- **`sesion_id`:** Referencia a la sesión
- **`rol`:** 'usuario' o 'asistente'
- **`mensaje`:** Contenido del mensaje
- **`herramienta_usada`:** Herramienta utilizada (fecha_hora, base_datos, reglamento, notificacion)
- **`clasificacion`:** Clasificación de la consulta
- **`metadata`:** JSON con información adicional (tiempo_respuesta, etc.)

## Beneficios del Sistema de Clasificación

1. **Personalización de Respuestas:**
   - Las respuestas se adaptan según el tipo de usuario y su contexto
   - Los padres reciben información personalizada de sus hijos
   - El personal administrativo recibe información según sus permisos

2. **Seguridad y Control de Acceso:**
   - Los padres solo pueden acceder a información de sus hijos
   - El personal administrativo tiene acceso limitado según su rol
   - Los comandos administrativos están restringidos a roles específicos

3. **Análisis y Optimización:**
   - El almacenamiento estructurado permite analizar patrones de uso
   - Se pueden generar reportes diferenciados por tipo de sesión
   - Facilita la optimización del comportamiento del agente

4. **Coherencia y Contexto:**
   - El historial de conversación se mantiene por sesión
   - Las respuestas son coherentes y contextualizadas
   - El sistema recuerda el contexto previo de la conversación

## Flujo de Clasificación Completo

1. **Recepción de consulta** → Identificación del tipo de usuario (WhatsApp o Admin)
2. **Obtención de contexto** → `infoRemitente` (padres) o `infoUsuario` (admin)
3. **Clasificación automática** → Análisis de patrones en el texto de la consulta
4. **Selección de herramienta** → Según la clasificación y permisos del usuario
5. **Ejecución** → Procesamiento de la consulta con las restricciones aplicadas
6. **Almacenamiento** → Guardado estructurado con clasificación y metadatos

Este sistema asegura respuestas seguras, relevantes y alineadas a las necesidades de cada tipo de usuario, manteniendo la privacidad de la información y aplicando los controles de acceso correspondientes.
