### 3.2.6.5. Adaptación del agente inteligente para dar respuestas precisas

El agente inteligente fue **adaptado y ajustado** para brindar respuestas precisas y confiables en el dominio educativo, aprovechando un **modelo de lenguaje grande (LLM) ya preentrenado**.  
En lugar de entrenar un modelo propio desde cero, el sistema utiliza:

- Técnicas de **procesamiento de lenguaje natural (NLP)**.
- **Ingeniería de prompts**.
- Conexión directa con la **base de datos institucional**.
- **Búsqueda semántica** sobre reglamentos y documentos académicos (RAG ligero).
- Reglas de **seguridad, validación y formato de respuesta**.

---

### Metodología de adaptación

#### 1. Especialización con datos del dominio educativo

El agente se adapta al contexto de la unidad educativa integrando información propia de la institución:

- **Reglamentos institucionales**: documentos oficiales de inscripción, pagos, becas, etc., que se preparan para que el agente pueda consultarlos.
- **Esquema de la base de datos**: tablas, campos y relaciones del sistema académico y financiero.
- **Ejemplos de consultas reales**: tipos de preguntas frecuentes de padres, tutores y personal administrativo, usados como referencia en los prompts.
- **Contextos conversacionales**: formas típicas de saludo, aclaración y cierre para mantener un estilo de comunicación coherente.

Para los reglamentos se aplica un proceso tipo RAG:

- Los documentos se dividen en **fragmentos de texto (chunks)**, manteniendo párrafos completos.
- A cada fragmento se le calcula una **representación semántica (embedding)** y se guarda en un índice para búsqueda rápida.
- Ante una pregunta, el sistema **recupera los fragmentos más relevantes** y el modelo genera la respuesta usando solo esa información institucional.

**Ejemplo:**  
Un padre pregunta: *“¿Qué requisitos se necesitan para inscribir a un estudiante nuevo en secundaria?”*  
El sistema localiza en los reglamentos los apartados donde se listan los requisitos de inscripción a secundaria y el agente responde resumiendo esos puntos (documentos, pagos, plazos), sin inventar requisitos que no estén en el reglamento.

---

#### 2. Clasificación de consultas

El agente utiliza el LLM con **prompts de clasificación** para identificar el tipo de consulta y decidir qué “ruta” seguir dentro del sistema. Entre las categorías principales se consideran:

- **Consultas a base de datos**: información sobre estudiantes, deudas, pagos realizados, inscripciones, compromisos económicos.
- **Consultas a documentos**: reglamentos, requisitos, procesos administrativos.
- **Consultas de fecha/hora y calendario**.
- **Comandos de notificación**: solicitudes para enviar avisos a padres o tutores.

Con base en esta clasificación, el agente decide si debe:

- Generar una consulta SQL a la base de datos.
- Buscar fragmentos relevantes en los reglamentos.
- Responder directamente con información simple (por ejemplo, la fecha actual).

**Ejemplo:**  
Si un usuario pregunta: *“¿Cuánto debe actualmente el estudiante con CI 9876543?”*,  
el agente clasifica la pregunta como **“consulta a base de datos”** y activa la parte del sistema encargada de generar y ejecutar una consulta SQL sobre las tablas de pagos, en lugar de buscar en documentos.

---

#### 3. Generación controlada de consultas SQL

Una función central del agente es su capacidad para **proponer consultas SQL** a partir de preguntas en lenguaje natural.  
No se entrena un modelo nuevo para SQL, sino que se configura el LLM mediante:

- **Prompts específicos para SQL** que incluyen:
  - El esquema de la base de datos (tablas, campos, relaciones).
  - Ejemplos de consultas SQL correctas para diferentes casos típicos.
  - Reglas claras: solo se permiten consultas de lectura (`SELECT`), no se pueden modificar datos.

- **Validaciones en el backend**, que revisan cada consulta propuesta:
  - Bloqueo de palabras clave peligrosas (`DELETE`, `UPDATE`, `DROP`, etc.).
  - Rechazo de consultas que intenten alterar la información.
  - Manejo de errores de sintaxis y mensajes explicativos para el usuario.

De este modo, la precisión de las respuestas no depende de que el modelo “recuerde” los datos, sino de que **consulte directamente la base de datos oficial** con consultas generadas y validadas de forma segura.

**Ejemplo:**  
Un administrador pregunta: *“Muéstrame todos los estudiantes con pagos pendientes en la gestión 2026.”*  
El agente genera una consulta `SELECT` que une las tablas de estudiantes, compromisos económicos y pagos, la ejecuta en la base de datos y luego transforma los resultados en una respuesta entendible (por ejemplo, una lista con nombres, curso y monto pendiente).

---

#### 4. Análisis de documentos académicos (RAG ligero)

Para responder preguntas sobre reglamentos y otros documentos institucionales se utiliza un enfoque de **generación aumentada por recuperación (RAG)**:

1. **División de documentos en fragmentos:**
   - Los reglamentos se dividen en fragmentos de texto con cierto solapamiento.
   - Se preservan párrafos completos para garantizar la coherencia del contenido.

2. **Búsqueda semántica:**
   - Ante una consulta, se calculan las similitudes entre la pregunta y los fragmentos indexados.
   - Se seleccionan los fragmentos más relacionados mediante embeddings y, en algunos casos, palabras clave.

3. **Generación de respuestas contextualizadas:**
   - El LLM recibe solo los fragmentos relevantes y genera una respuesta que:
     - Extrae la información solicitada.
     - Combina varios fragmentos cuando es necesario.
     - Mantiene un lenguaje claro y acorde al perfil del usuario (padre, estudiante, administrativo).

**Ejemplo:**  
Un usuario pregunta: *“¿Cuántos días de tolerancia hay para el pago de la mensualidad antes de que se cobre mora?”*  
El agente busca en los reglamentos el párrafo donde se especifican días de tolerancia y recargos. Luego responde, por ejemplo:  
*“Según el reglamento de pagos, se otorgan X días de tolerancia a partir de la fecha límite; pasado ese plazo se aplica un recargo del Y%.”*

---

#### 5. Ajuste mediante prompts especializados (en lugar de reentrenar el modelo)

En vez de hacer **fine‑tuning** del modelo base, el sistema utiliza **ingeniería de prompts**: se definen distintos conjuntos de instrucciones para cada tipo de tarea.

- **Prompt para consultas SQL:**
  - Incluye el esquema de la base de datos.
  - Muestra ejemplos de consultas válidas.
  - Establece reglas de seguridad y formato de salida.

- **Prompt para análisis de documentos:**
  - Indica cómo leer artículos, incisos y tablas de los reglamentos.
  - Define el formato de la respuesta (clara, en español, con viñetas si es necesario).
  - Prohíbe agregar información que no provenga de los documentos proporcionados.

- **Prompt para clasificación de consultas:**
  - Describe las categorías de consulta disponibles (BD, documentos, fechas, notificaciones, etc.).
  - Indica reglas de prioridad (por ejemplo, primero verificar si la pregunta requiere datos personales del estudiante antes de responder algo general).
  - Incluye ejemplos de frases típicas para cada categoría.

**Ejemplo:**  
Si la pregunta es: *“Avisa a todos los padres que mañana empiezan las inscripciones”*,  
el prompt de clasificación guía al modelo para entender que no se trata de una consulta de información, sino de un **comando de notificación**, y activa la lógica que prepara un mensaje estandarizado para enviarlo a los contactos correspondientes.

---

### Técnicas de optimización implementadas

- **Validación de consultas SQL**
  - Revisión de patrones peligrosos antes de ejecutar.
  - Restricción a consultas de solo lectura.
  - Manejo de errores SQL con mensajes amigables para el usuario.

- **Mecanismos de fallback**
  - Estrategias alternativas cuando no se encuentra información suficiente (por ejemplo, sugerir reformular la pregunta).
  - Uso de búsqueda por palabras clave cuando la búsqueda semántica no es concluyente.
  - Respuestas por defecto cuando el sistema no puede garantizar una respuesta confiable.

- **Sistema de caché**
  - Almacenamiento de respuestas a preguntas muy frecuentes para reducir tiempos de respuesta.
  - Actualización de la caché cuando cambian datos relevantes (por ejemplo, reglamentos o aranceles).

- **Registros y mejora continua**
  - Registro de consultas, respuestas y errores.
  - Análisis periódico de casos problemáticos.
  - Ajuste iterativo de prompts, reglas y mensajes para mejorar la precisión y utilidad del agente **sin necesidad de reentrenar el modelo base**.