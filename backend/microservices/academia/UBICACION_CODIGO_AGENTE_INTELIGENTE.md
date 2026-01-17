# Ubicación del Código - Funcionalidades del Agente Inteligente

Este documento mapea la explicación del funcionamiento del agente inteligente con las ubicaciones específicas en el código.

## 1. Clasificación Automática de Consultas

**Ubicación:** `backend/microservices/academia/agenteInteligente.js`

### Función Principal: `clasificarConsulta()`
**Líneas:** 1084-1189

Esta función clasifica las consultas según su contenido:

- **Fecha/Hora** (líneas 1100-1103): Detecta consultas sobre fechas y horas
- **Base de Datos** (líneas 1105-1160): Identifica consultas que requieren acceso a datos institucionales
- **Reglamento/RAG** (líneas 1162-1180): Detecta consultas sobre procesos académicos, documentos y reglamento
- **Comandos Administrativos** (líneas 1087-1098): Identifica comandos de notificación restringidos

```javascript
// Línea 1084
function clasificarConsulta(pregunta, infoRemitente = null) {
  // Clasificación por tipo de consulta
  // - fecha_hora
  // - base_datos
  // - reglamento (RAG)
  // - notificacion (comandos administrativos)
}
```

---

## 2. Identificación del Tipo de Usuario

### A. Padres/Tutores (WhatsApp)

**Ubicación:** `backend/microservices/academia/ai-chatbot-service.js`

#### Procesamiento de Mensajes de WhatsApp
**Líneas:** 72-139

```javascript
// Línea 75: Obtener información del remitente usando número de teléfono
const infoRemitente = await this.obtenerInfoRemitente(phoneNumber);

// Líneas 78-88: Crear sesión de tipo 'whatsapp'
sesionId = await conversacionManager.obtenerOCrearSesion(
  null,
  'whatsapp',  // Tipo de sesión
  phoneNumber, // Identificador externo (número de teléfono)
  { 
    phone_number: phoneNumber,
    info_remitente: infoRemitente 
  }
);
```

**Ubicación:** `backend/microservices/academia/whatsappService.js`

#### Búsqueda del Remitente en Base de Datos
**Líneas:** 164-307

El sistema busca el número de teléfono en las tablas de estudiantes para vincular con padres/tutores.

---

### B. Personal Administrativo (Panel Web)

**Ubicación:** `backend/microservices/academia/ai-admin-routes.js`

#### Endpoint de Chat para Admin
**Líneas:** 78-357

```javascript
// Línea 79: Endpoint requiere autenticación JWT
router.post('/chat', authMiddleware, verificarPermisos(), async (req, res) => {

// Líneas 97-125: Obtener información del usuario autenticado
const usuarioId = req.user?.id || null;
const infoUsuario = {
  id: usuarioId,
  usuario: req.user.usuario,
  nombre: req.user.nombre,
  rol: req.user.rol,  // Rol del usuario (Administrador, Director, etc.)
  rol_id: req.user.rol_id
};

// Líneas 102-112: Crear sesión de tipo 'admin'
sesionId = await conversacionManager.obtenerOCrearSesion(
  usuarioId, 
  'admin',  // Tipo de sesión
  null, 
  { 
    usuario_id: usuarioId,
    usuario: req.user.usuario,
    nombre: req.user.nombre,
    rol: req.user.rol
  }
);
```

---

## 3. Gestión de Sesiones y Almacenamiento Estructurado

**Ubicación:** `backend/microservices/academia/conversacionManager.js`

### Clase: `ConversacionManager`

#### Creación de Tablas
**Líneas:** 14-58

```javascript
// Líneas 19-33: Tabla de sesiones
CREATE TABLE IF NOT EXISTS sesiones_conversacion (
  id VARCHAR(64) PRIMARY KEY,
  usuario_id INT,
  tipo_sesion ENUM('admin', 'whatsapp', 'web') DEFAULT 'admin',
  identificador_externo VARCHAR(255) COMMENT 'Número de teléfono para WhatsApp, etc.',
  contexto JSON COMMENT 'Información adicional del contexto',
  ...
)

// Líneas 36-50: Tabla de mensajes
CREATE TABLE IF NOT EXISTS mensajes_conversacion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesion_id VARCHAR(64) NOT NULL,
  rol ENUM('usuario', 'asistente') NOT NULL,
  mensaje TEXT NOT NULL,
  herramienta_usada VARCHAR(50),
  clasificacion VARCHAR(50),
  metadata JSON COMMENT 'Información adicional (tiempo_respuesta, etc.)',
  ...
)
```

#### Crear/Obtener Sesión
**Líneas:** 61-96

```javascript
// Línea 61
async obtenerOCrearSesion(usuarioId = null, tipoSesion = 'admin', identificadorExterno = null, contexto = {}) {
  // Busca sesión existente o crea una nueva
  // Diferencia entre tipo 'admin' y 'whatsapp'
}
```

#### Agregar Mensaje
**Líneas:** 98-116

```javascript
// Línea 99
async agregarMensaje(sesionId, rol, mensaje, herramientaUsada = null, clasificacion = null, metadata = {}) {
  // Almacena mensajes con clasificación y herramienta usada
  // Permite análisis posterior de patrones
}
```

#### Obtener Historial
**Líneas:** 118-153

```javascript
// Línea 119
async obtenerHistorial(sesionId, limite = 10) {
  // Recupera historial de conversación para contexto
  // Útil para respuestas coherentes y contextualizadas
}
```

---

## 4. Personalización de Respuestas según Tipo de Usuario

**Ubicación:** `backend/microservices/academia/agenteInteligente.js`

### Función: `ejecutarAgente()`
**Líneas:** 1192-1297

#### Contexto para Padres/Tutores
**Líneas:** 1105-1124

```javascript
// Si hay infoRemitente (padre/tutor), prioriza consultas personales
if (infoRemitente) {
  const palabrasPagosPersonales = [
    'mi hija', 'mi hijo', 'mis pagos', 'cuánto debo', ...
  ];
  // Clasifica como 'base_datos' para consultas personales
}
```

#### Contexto para Administrativos
**Líneas:** 1223-1248

```javascript
// Línea 1225: Preparar contexto del usuario autenticado
let contextoUsuario = '';
if (infoUsuario) {
  // Personaliza según el rol:
  // - Administrador: Acceso completo
  // - Director: Acceso a reportes y gestión
  // - Secretaria: Acceso limitado a estudiantes
  // - Cajero: Acceso a pagos
}
```

---

## 5. Aplicación de Permisos y Restricciones

**Ubicación:** `backend/microservices/academia/agenteInteligente.js`

### Herramientas con Restricciones de Permisos

#### Base de Datos (Consultas a BD)
**Líneas:** 1252-1254

```javascript
// Línea 1252
else if (clasificacion.herramienta === 'base_datos') {
  // Verifica permisos según rol del usuario
  // Padres: Solo información de sus hijos
  // Admin/Director: Acceso completo
  // Secretaria: Acceso limitado
}
```

#### Comandos de Notificación
**Líneas:** 1255-1283

```javascript
// Línea 1255
else if (clasificacion.herramienta === 'notificacion') {
  // Solo Administrador y Director pueden ejecutar
  // Verificación en ai-admin-routes.js línea 139
  if (esComandoNotificacion && (infoUsuario.rol === 'Administrador' || infoUsuario.rol === 'Director')) {
    // Procesar comando
  }
}
```

---

## 6. Flujo Completo de una Consulta

### Para Padres/Tutores (WhatsApp):

1. **Recepción del mensaje:** `whatsappService.js` línea 152
2. **Identificación del remitente:** `ai-chatbot-service.js` línea 75
3. **Creación de sesión WhatsApp:** `conversacionManager.js` línea 61
4. **Clasificación:** `agenteInteligente.js` línea 1084
5. **Ejecución:** `agenteInteligente.js` línea 1192
6. **Almacenamiento:** `conversacionManager.js` línea 99

### Para Administrativos (Panel Web):

1. **Recepción del mensaje:** `ai-admin-routes.js` línea 79
2. **Autenticación JWT:** `authMiddleware` (verifica token)
3. **Identificación del usuario:** `ai-admin-routes.js` línea 97
4. **Creación de sesión admin:** `conversacionManager.js` línea 61
5. **Clasificación:** `agenteInteligente.js` línea 1084
6. **Ejecución con permisos:** `agenteInteligente.js` línea 1192
7. **Almacenamiento:** `conversacionManager.js` línea 99

---

## 7. Análisis y Reportes

**Ubicación:** `backend/microservices/academia/agenteInteligente.js`

### Registro de Consultas
**Líneas:** 1300-1340

```javascript
// Línea 1300
function registrarConsulta(pregunta, respuesta, herramienta, clasificacion, tiempoMs, usuarioId = null) {
  // Almacena consultas para análisis posterior
  // Permite generar reportes diferenciados
}
```

### Reportes de Consultas
**Líneas:** 1342-1400

```javascript
// Genera reportes por:
// - Tipo de sesión (admin/whatsapp)
// - Clasificación (fecha_hora/base_datos/reglamento/notificacion)
// - Usuario
// - Herramienta usada
```

**Endpoint:** `ai-admin-routes.js` línea 360

```javascript
router.get('/reportes/consultas', authMiddleware, verificarPermisos(['Administrador', 'Director']), ...)
```

---

## Resumen de Archivos Clave

| Funcionalidad | Archivo | Líneas Clave |
|---------------|---------|--------------|
| Clasificación de consultas | `agenteInteligente.js` | 1084-1189 |
| Identificación WhatsApp | `ai-chatbot-service.js` | 72-139 |
| Identificación Admin | `ai-admin-routes.js` | 78-357 |
| Gestión de sesiones | `conversacionManager.js` | 14-234 |
| Ejecución del agente | `agenteInteligente.js` | 1192-1297 |
| Aplicación de permisos | `agenteInteligente.js` | 1223-1283 |
| Almacenamiento | `conversacionManager.js` | 98-116 |
| Reportes | `agenteInteligente.js` | 1342-1400 |

---

## Estructura de Base de Datos

### Tabla: `sesiones_conversacion`
- `id`: Identificador único de sesión
- `usuario_id`: ID del usuario (NULL para WhatsApp)
- `tipo_sesion`: 'admin', 'whatsapp', 'web'
- `identificador_externo`: Número de teléfono (WhatsApp) o NULL (admin)
- `contexto`: JSON con información adicional

### Tabla: `mensajes_conversacion`
- `id`: ID del mensaje
- `sesion_id`: Referencia a la sesión
- `rol`: 'usuario' o 'asistente'
- `mensaje`: Contenido del mensaje
- `herramienta_usada`: Herramienta utilizada (fecha_hora, base_datos, reglamento, notificacion)
- `clasificacion`: Clasificación de la consulta
- `metadata`: JSON con información adicional (tiempo_respuesta, etc.)

---

## Notas Importantes

1. **Seguridad:** Los permisos se verifican en múltiples capas:
   - `authMiddleware`: Verifica autenticación JWT
   - `verificarPermisos()`: Verifica roles específicos
   - `ejecutarAgente()`: Aplica restricciones según rol

2. **Personalización:** El sistema adapta las respuestas según:
   - Tipo de sesión (admin/whatsapp)
   - Información del remitente (padres/tutores)
   - Rol del usuario (Administrador/Director/Secretaria/Cajero)

3. **Almacenamiento Estructurado:** Todas las interacciones se guardan con:
   - Tipo de sesión
   - Clasificación de consulta
   - Herramienta utilizada
   - Metadatos adicionales

Esto permite análisis posterior, optimización del agente y generación de reportes diferenciados.
