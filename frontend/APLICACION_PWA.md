# 📱 Aplicación de PWA (Progressive Web App)

## 📋 Índice
1. [Introducción](#introducción)
2. [Objetivo de la Implementación](#objetivo-de-la-implementación)
3. [Componentes y Archivos Implementados](#componentes-y-archivos-implementados)
4. [Funcionalidades Implementadas](#funcionalidades-implementadas)
5. [Procedimiento de Implementación](#procedimiento-de-implementación)
6. [Dónde se Aplica el PWA](#dónde-se-aplica-el-pwa)
7. [Flujo de Funcionamiento](#flujo-de-funcionamiento)
8. [Configuración Técnica](#configuración-técnica)
9. [Pruebas y Verificación](#pruebas-y-verificación)

---

## 🎯 Introducción

Se implementó **PWA (Progressive Web App)** en el sistema de gestión educativa de la Unidad Educativa EMI. Esta tecnología permite que la aplicación funcione de manera offline, guardando datos localmente cuando no hay conexión al servidor y sincronizándolos automáticamente cuando se restaura la conexión.

### ¿Qué es PWA?

Una **Progressive Web App (PWA)** es una aplicación web que utiliza tecnologías web modernas para proporcionar una experiencia similar a una aplicación nativa, incluyendo:

- ✅ **Funcionamiento offline** - La aplicación puede funcionar sin conexión a internet
- ✅ **Almacenamiento local** - Los datos se guardan temporalmente en el navegador
- ✅ **Sincronización automática** - Los datos se sincronizan cuando vuelve la conexión
- ✅ **Instalable** - Se puede instalar como aplicación en dispositivos móviles y desktop
- ✅ **Notificaciones** - Puede mostrar notificaciones al usuario

---

## 🎯 Objetivo de la Implementación

El objetivo principal de implementar PWA en el sistema es:

1. **Continuidad del servicio**: Permitir que los usuarios puedan seguir trabajando aunque se corte la conexión al servidor
2. **Prevención de pérdida de datos**: Guardar automáticamente las operaciones cuando el backend está offline
3. **Mejor experiencia de usuario**: Evitar que los usuarios pierdan información al registrar estudiantes, pagos o preinscripciones
4. **Sincronización transparente**: Los datos se sincronizan automáticamente sin intervención del usuario

---

## 📁 Componentes y Archivos Implementados

### **Archivos de Configuración**

#### 1. `frontend/vite.config.js`
- **Propósito**: Configuración de Vite con plugin PWA
- **Contenido**:
  - Plugin `vite-plugin-pwa` configurado
  - Service Worker con estrategias de cache
  - Configuración de Workbox para cache de recursos estáticos y API

#### 2. `frontend/public/manifest.json`
- **Propósito**: Define los metadatos de la PWA
- **Contenido**:
  - Nombre de la aplicación: "Unidad Educativa EMI"
  - Íconos de la aplicación
  - Configuración de pantalla completa (standalone)
  - Colores de tema

#### 3. `frontend/index.html`
- **Propósito**: HTML principal con meta tags PWA
- **Contenido**:
  - Meta tags para PWA (theme-color, apple-mobile-web-app-capable, etc.)
  - Link al manifest.json
  - Configuración para instalación en dispositivos móviles

### **Archivos de Funcionalidad Offline**

#### 4. `frontend/src/utils/offlineStorage.js`
- **Propósito**: Manejo de IndexedDB para almacenar requests pendientes
- **Funciones principales**:
  - `openDB()` - Abre la base de datos IndexedDB
  - `savePendingRequest()` - Guarda un request pendiente
  - `getPendingRequests()` - Obtiene todos los requests pendientes
  - `deletePendingRequest()` - Elimina un request después de sincronizarlo
  - `incrementRetries()` - Incrementa contador de reintentos
  - `cleanOldRequests()` - Limpia requests antiguos (>7 días)

#### 5. `frontend/src/utils/offlineFetch.js`
- **Propósito**: Intercepta fetch globalmente para manejar requests offline
- **Funciones principales**:
  - `offlineFetch()` - Wrapper de fetch con soporte offline
  - `syncPendingRequests()` - Sincroniza requests pendientes cuando vuelve la conexión
  - `setupOfflineFetch()` - Configura la interceptación global de fetch
- **Características**:
  - Detecta cuando el backend está offline
  - Guarda POST/PUT/DELETE en IndexedDB cuando fallan
  - Retorna respuestas simuladas (status 202) para operaciones guardadas offline
  - Excluye endpoints de autenticación para mejor rendimiento

#### 6. `frontend/src/hooks/useOfflineSync.js`
- **Propósito**: Hook de React para manejar sincronización offline
- **Funcionalidades**:
  - Detecta cambios de conexión (online/offline)
  - Actualiza contador de requests pendientes
  - Sincroniza automáticamente cuando vuelve la conexión
  - Proporciona función de sincronización manual
  - Optimizado para evitar loops infinitos y re-renders innecesarios

### **Componentes de Interfaz**

#### 7. `frontend/src/components/OfflineIndicator.jsx`
- **Propósito**: Componente visual que muestra el estado de conexión
- **Ubicación**: Esquina inferior derecha de la pantalla
- **Indicadores**:
  - 🟡 Amarillo: "Sin conexión" o "Backend offline"
  - 🔵 Azul: "X operación(es) pendiente(s)"
  - 🔵 Azul con spinner: "Sincronizando..."
- **Funcionalidades**:
  - Botón para sincronización manual
  - Botón para ver detalles de requests pendientes
  - Actualización automática del estado

#### 8. `frontend/src/components/PendingRequestsModal.jsx`
- **Propósito**: Modal que muestra todas las operaciones pendientes de registro
- **Información mostrada**:
  - Tipo de operación (Registro de Estudiante, Preinscripción, Pago, etc.)
  - URL del endpoint
  - Datos del request (estudiante, monto, etc.)
  - Fecha/hora cuando se guardó
  - Número de intentos de sincronización
- **Características**:
  - Se actualiza automáticamente cada 5 segundos
  - Muestra mensaje claro cuando no hay operaciones pendientes
  - Diseño responsive y fácil de usar

#### 9. `frontend/src/main.jsx`
- **Propósito**: Punto de entrada principal de la aplicación
- **Funcionalidades PWA**:
  - Registra el Service Worker
  - Inicializa `setupOfflineFetch()` para interceptar requests
  - Limpia requests antiguos al iniciar
  - Maneja actualizaciones del Service Worker

---

## ⚙️ Funcionalidades Implementadas

### **1. Funcionamiento Offline**

#### **Guardado Automático de Operaciones**
Cuando el backend está offline, las siguientes operaciones se guardan automáticamente en IndexedDB:

- ✅ **Registro de estudiantes** (`POST /api/estudiantes`)
- ✅ **Preinscripciones** (`POST /api/inscripciones`)
- ✅ **Registro de pagos** (`POST /api/pagos-realizados`)
- ✅ **Compromisos económicos** (`POST /api/compromiso-economico`)
- ✅ **Cualquier POST/PUT/DELETE** a la API

#### **Sincronización Automática**
Cuando vuelve la conexión:
- El sistema detecta automáticamente que hay conexión
- Sincroniza todos los requests pendientes (1-2 segundos después)
- Elimina los requests sincronizados de IndexedDB
- Muestra notificaciones de éxito (si el usuario lo permite)

### **2. Cache de Recursos**

#### **Cache de Recursos Estáticos**
- HTML, CSS, JavaScript se cachean automáticamente
- Fuentes de Google Fonts se cachean
- Imágenes y assets se cachean para acceso offline

#### **Cache de Respuestas API (GET)**
- Las respuestas GET se cachean por 5 minutos
- Si el backend está offline, se muestran datos del cache
- Estrategia: NetworkFirst (intenta red primero, luego cache)

### **3. Indicadores Visuales**

#### **Indicador de Estado Offline**
- Aparece en la esquina inferior derecha
- Muestra estado de conexión y operaciones pendientes
- Permite sincronización manual
- Permite ver detalles de operaciones pendientes

#### **Alertas en Modales**
- En el modal de preinscripción, muestra alerta cuando está offline
- Indica que los datos se guardarán localmente
- Muestra contador de operaciones pendientes

### **4. Modal de Operaciones Pendientes**

- Muestra todas las operaciones guardadas offline
- Información detallada de cada operación
- Se actualiza automáticamente
- Fácil acceso desde el indicador offline

---

## 🔧 Procedimiento de Implementación

### **Paso 1: Instalación de Dependencias**

```bash
cd frontend
npm install vite-plugin-pwa workbox-window
```

### **Paso 2: Configuración de Vite**

Se agregó el plugin PWA en `vite.config.js`:

```javascript
import { VitePWA } from 'vite-plugin-pwa'

export default {
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Configuración de cache
      }
    })
  ]
}
```

### **Paso 3: Creación de Manifest**

Se creó `public/manifest.json` con:
- Metadatos de la aplicación
- Íconos
- Configuración de pantalla completa
- Colores de tema

### **Paso 4: Configuración de HTML**

Se agregaron meta tags en `index.html`:
- Theme color
- Apple mobile web app capable
- Mobile web app capable
- Link al manifest

### **Paso 5: Implementación de Offline Storage**

Se creó `offlineStorage.js` para:
- Manejar IndexedDB
- Guardar requests pendientes
- Gestionar sincronización

### **Paso 6: Implementación de Offline Fetch**

Se creó `offlineFetch.js` para:
- Interceptar fetch globalmente
- Detectar errores de conexión
- Guardar requests offline
- Sincronizar cuando vuelve la conexión

### **Paso 7: Creación de Hook de Sincronización**

Se creó `useOfflineSync.js` para:
- Detectar cambios de conexión
- Sincronizar automáticamente
- Actualizar contador de pendientes

### **Paso 8: Componentes de Interfaz**

Se crearon:
- `OfflineIndicator.jsx` - Indicador visual
- `PendingRequestsModal.jsx` - Modal de operaciones pendientes

### **Paso 9: Integración en Componentes**

Se modificaron componentes para:
- Manejar respuestas offline (status 202)
- Mostrar mensajes apropiados
- Prevenir múltiples submits
- Mantener estado cuando está offline

---

## 📍 Dónde se Aplica el PWA

### **1. Panel de Administración**

#### **Registro de Estudiantes** (`ListaInscriptos.jsx`)
- **Ubicación**: `/estudiantes`
- **Funcionalidad**: Cuando se registra un estudiante y el backend está offline:
  - Se guarda automáticamente en IndexedDB
  - Muestra mensaje: "Operación guardada. Se sincronizará automáticamente cuando vuelva la conexión."
  - Se sincroniza automáticamente cuando vuelve la conexión

#### **Preinscripción de Estudiantes** (`ListaInscriptos.jsx`)
- **Ubicación**: Modal de preinscripción en `/estudiantes`
- **Funcionalidad**: Cuando se hace una preinscripción y el backend está offline:
  - Se guarda automáticamente en IndexedDB
  - Muestra alerta en el modal: "Backend Offline - Modo offline activado"
  - Botón "Ver Detalles" para ver operaciones pendientes
  - Se sincroniza automáticamente cuando vuelve la conexión

### **2. Panel de Cajero**

#### **Registro de Pagos** (`Compromiso.jsx`)
- **Ubicación**: `/compromiso-economico` (módulo de Cajero)
- **Funcionalidad**: Cuando se registra un pago y el backend está offline:
  - Se guarda automáticamente en IndexedDB
  - Muestra mensaje de éxito
  - Se sincroniza automáticamente cuando vuelve la conexión
  - Mantiene la sección activa (no cambia a "Resumen previo al compromiso")

#### **Compromisos Económicos** (`Compromiso.jsx`)
- **Ubicación**: `/compromiso-economico`
- **Funcionalidad**: Cuando se crea un compromiso económico y el backend está offline:
  - Se guarda automáticamente en IndexedDB
  - Se sincroniza automáticamente cuando vuelve la conexión

### **3. Componentes Globales**

#### **Indicador Offline** (`OfflineIndicator.jsx`)
- **Ubicación**: Esquina inferior derecha (global)
- **Funcionalidad**:
  - Muestra estado de conexión
  - Muestra contador de operaciones pendientes
  - Permite sincronización manual
  - Permite ver detalles de operaciones pendientes

#### **Modal de Operaciones Pendientes** (`PendingRequestsModal.jsx`)
- **Ubicación**: Se abre desde el indicador offline o desde modales
- **Funcionalidad**:
  - Muestra todas las operaciones pendientes
  - Información detallada de cada operación
  - Se actualiza automáticamente

---

## 🔄 Flujo de Funcionamiento

### **Escenario 1: Registro de Estudiante Offline**

```
1. Usuario llena formulario de registro
   ↓
2. Usuario hace clic en "Guardar"
   ↓
3. Sistema intenta hacer POST /api/estudiantes
   ↓
4. Backend está offline → Request falla
   ↓
5. offlineFetch detecta el error
   ↓
6. Guarda el request en IndexedDB (pending-requests)
   ↓
7. Retorna respuesta simulada (status 202)
   ↓
8. Componente muestra mensaje de éxito
   ↓
9. Usuario ve: "Operación guardada. Se sincronizará automáticamente..."
   ↓
10. Backend vuelve online
   ↓
11. useOfflineSync detecta conexión restaurada
   ↓
12. syncPendingRequests() ejecuta el POST guardado
   ↓
13. Request exitoso → Se elimina de IndexedDB
   ↓
14. Estudiante queda registrado en el servidor
```

### **Escenario 2: Preinscripción Offline**

```
1. Usuario abre modal de preinscripción
   ↓
2. Sistema detecta que hay requests pendientes o backend offline
   ↓
3. Muestra alerta: "Backend Offline - Modo offline activado"
   ↓
4. Usuario completa formulario y hace clic en "Registrar Preinscripción"
   ↓
5. Sistema guarda en IndexedDB
   ↓
6. Muestra mensaje de éxito
   ↓
7. Usuario puede hacer clic en "Ver Detalles" para ver operaciones pendientes
   ↓
8. Cuando vuelve la conexión, se sincroniza automáticamente
```

### **Escenario 3: Registro de Pago Offline**

```
1. Cajero busca estudiante
   ↓
2. Selecciona mes y cuota
   ↓
3. Backend se corta justo antes de registrar
   ↓
4. Sistema guarda el pago en IndexedDB
   ↓
5. Muestra mensaje de éxito
   ↓
6. Mantiene la sección activa (no cambia de vista)
   ↓
7. Cuando vuelve la conexión, se sincroniza automáticamente
   ↓
8. El pago queda registrado en el servidor
```

---

## ⚙️ Configuración Técnica

### **Service Worker**

El Service Worker se genera automáticamente por `vite-plugin-pwa` y se registra en `main.jsx`:

```javascript
import { registerSW } from 'virtual:pwa-register'

registerSW({
  onNeedRefresh() {
    // Hay una nueva versión disponible
  },
  onOfflineReady() {
    // La aplicación está lista para funcionar offline
  },
  onRegistered(registration) {
    // Service Worker registrado exitosamente
  },
  onRegisterError(error) {
    // Error al registrar Service Worker
  }
})
```

### **Estrategias de Cache**

#### **Cache de Recursos Estáticos**
- **Estrategia**: CacheFirst
- **Duración**: Indefinida (hasta que cambie el hash del archivo)
- **Recursos**: HTML, CSS, JS, imágenes, fuentes

#### **Cache de API (GET)**
- **Estrategia**: NetworkFirst
- **Duración**: 5 minutos
- **Timeout**: 3 segundos
- **Fallback**: Cache si la red falla

#### **Almacenamiento de Requests Pendientes**
- **Tecnología**: IndexedDB
- **Base de datos**: `emi-offline-db`
- **Store**: `pending-requests`
- **Límite**: 50 requests pendientes
- **Limpieza**: Requests >7 días se eliminan automáticamente

### **Interceptación de Fetch**

El sistema intercepta `window.fetch` globalmente para:

1. **Detectar requests a la API**: Solo intercepta requests que incluyen `/api/`
2. **Excluir autenticación**: Los endpoints `/auth/*` no se interceptan para mejor rendimiento
3. **Manejar errores**: Detecta `ERR_CONNECTION_REFUSED`, `Failed to fetch`, etc.
4. **Guardar offline**: POST/PUT/DELETE se guardan en IndexedDB cuando fallan
5. **Sincronizar**: Cuando vuelve la conexión, se ejecutan automáticamente

### **Optimizaciones Implementadas**

1. **Prevención de loops infinitos**:
   - Uso de `useRef` para evitar re-renders
   - Comparación de valores en lugar de referencias
   - `useCallback` y `useMemo` para optimizar renders

2. **Rendimiento**:
   - Autenticación excluida de interceptación
   - Intervals reducidos (30s para contador, 60s para sync)
   - Cache de fetch original para evitar interceptación recursiva

3. **Manejo de errores**:
   - GET requests offline retornan 503 en lugar de lanzar errores
   - Errores de conexión se manejan silenciosamente
   - No se resetean datos cuando el backend está offline

---

## 🧪 Pruebas y Verificación

### **Prueba 1: Registro de Estudiante Offline**

**Pasos**:
1. Abrir DevTools → Application → IndexedDB → `emi-offline-db` → `pending-requests`
2. Detener el backend (Ctrl+C)
3. Ir a `/estudiantes` → "Nuevo Estudiante"
4. Llenar formulario y hacer clic en "Guardar"
5. Verificar en IndexedDB que aparece 1 registro
6. Verificar mensaje de éxito en pantalla
7. Levantar el backend
8. Esperar 1-2 segundos
9. Verificar que el registro desaparece de IndexedDB
10. Recargar página y verificar que el estudiante aparece en la lista

**Resultado esperado**: ✅ Estudiante se registra automáticamente cuando vuelve la conexión

### **Prueba 2: Preinscripción Offline**

**Pasos**:
1. Detener el backend
2. Ir a `/estudiantes` → "Preinscripción"
3. Verificar que aparece alerta: "Backend Offline - Modo offline activado"
4. Buscar estudiante y completar formulario
5. Hacer clic en "Registrar Preinscripción"
6. Verificar mensaje de éxito
7. Hacer clic en "Ver Detalles" en la alerta
8. Verificar que aparece el modal con la preinscripción pendiente
9. Levantar el backend
10. Esperar sincronización
11. Verificar que la preinscripción se registró

**Resultado esperado**: ✅ Preinscripción se guarda y sincroniza automáticamente

### **Prueba 3: Registro de Pago Offline**

**Pasos**:
1. Detener backend de cajas (puerto 3002)
2. Ir a módulo de Cajero → Buscar estudiante
3. Seleccionar mes y cuota
4. Hacer clic en "Registrar Pago"
5. Verificar que se mantiene en la tabla (no cambia a "Resumen previo")
6. Verificar en IndexedDB que se guardó
7. Levantar backend
8. Verificar sincronización

**Resultado esperado**: ✅ Pago se registra y se mantiene la vista actual

### **Prueba 4: Indicador Visual**

**Pasos**:
1. Detener backend
2. Hacer una operación offline
3. Verificar indicador en esquina inferior derecha
4. Verificar que muestra "X operación(es) pendiente(s)"
5. Hacer clic en botón de lista
6. Verificar que se abre modal con operaciones pendientes

**Resultado esperado**: ✅ Indicador funciona correctamente

### **Prueba 5: Sincronización Automática**

**Pasos**:
1. Detener backend
2. Hacer varias operaciones offline (estudiante, preinscripción, pago)
3. Verificar en IndexedDB que hay múltiples registros
4. Levantar backend
5. Esperar 2 segundos
6. Verificar que todos los registros desaparecen de IndexedDB
7. Verificar en consola mensajes de sincronización
8. Recargar página y verificar que todos los datos están registrados

**Resultado esperado**: ✅ Todas las operaciones se sincronizan automáticamente

---

## 📊 Resumen de Funcionalidades

### **Operaciones con Soporte Offline**

| Operación | Endpoint | Componente | Estado |
|-----------|----------|-----------|--------|
| Registro de Estudiante | `POST /api/estudiantes` | `ListaInscriptos.jsx` | ✅ Implementado |
| Preinscripción | `POST /api/inscripciones` | `ListaInscriptos.jsx` | ✅ Implementado |
| Registro de Pago | `POST /api/pagos-realizados` | `Compromiso.jsx` | ✅ Implementado |
| Compromiso Económico | `POST /api/compromiso-economico` | `Compromiso.jsx` | ✅ Implementado |
| Cualquier POST/PUT/DELETE | `/api/*` | Global | ✅ Implementado |

### **Operaciones SIN Soporte Offline**

| Operación | Razón |
|-----------|-------|
| Requests GET | Se cachean pero no se guardan para sincronización |
| Autenticación (`/auth/*`) | Excluidos para mejor rendimiento |

---

## 🎯 Beneficios de la Implementación

1. **Continuidad del Servicio**: Los usuarios pueden seguir trabajando aunque se corte la conexión
2. **Prevención de Pérdida de Datos**: No se pierden operaciones cuando el backend está offline
3. **Mejor Experiencia de Usuario**: Mensajes claros y sincronización transparente
4. **Reducción de Errores**: Menos errores por conexión intermitente
5. **Instalable**: La aplicación se puede instalar como app nativa
6. **Funcionamiento Offline**: Acceso a datos cacheados cuando no hay conexión

---

## 📝 Notas Técnicas

### **Límites y Consideraciones**

- **Máximo de requests pendientes**: 50 (configurable)
- **Limpieza automática**: Requests >7 días se eliminan
- **Reintentos**: Máximo 3 intentos por request
- **Timeout de red**: 3 segundos para requests GET
- **Intervalo de sincronización**: 60 segundos
- **Intervalo de actualización de contador**: 30 segundos

### **Compatibilidad**

- ✅ Chrome/Edge (Desktop y Mobile)
- ✅ Firefox (Desktop y Mobile)
- ✅ Safari (iOS 11.3+)
- ✅ Opera

### **Requisitos**

- Navegador moderno con soporte para:
  - Service Workers
  - IndexedDB
  - Fetch API
  - Promises

---

## 🔍 Dónde Verificar el Funcionamiento

### **1. IndexedDB (Lo Más Importante)**
```
F12 → Application → IndexedDB → emi-offline-db → pending-requests
```

### **2. Consola del Navegador**
```
F12 → Console
```
- Mensajes de operaciones guardadas offline
- Mensajes de sincronización

### **3. Indicador Visual**
```
Esquina inferior derecha de la pantalla
```
- Estado de conexión
- Contador de operaciones pendientes
- Botones de acción

### **4. Network Tab**
```
F12 → Network
```
- Requests cuando se sincronizan
- Estado de requests offline

---

## ✅ Conclusión

La implementación de PWA en el sistema de gestión educativa de la Unidad Educativa EMI proporciona:

- ✅ Funcionamiento offline completo
- ✅ Sincronización automática de datos
- ✅ Prevención de pérdida de información
- ✅ Mejor experiencia de usuario
- ✅ Indicadores visuales claros
- ✅ Modal de operaciones pendientes

El sistema ahora puede funcionar de manera confiable incluso cuando hay problemas de conexión, garantizando que ninguna operación se pierda y que los datos se sincronicen automáticamente cuando se restaura la conexión.

---

## 📚 Referencias

- [Documentación de Vite PWA Plugin](https://vite-pwa-org.netlify.app/)
- [Workbox Documentation](https://developers.google.com/web/tools/workbox)
- [MDN - Progressive Web Apps](https://developer.mozilla.org/es/docs/Web/Progressive_web_apps)
- [IndexedDB API](https://developer.mozilla.org/es/docs/Web/API/IndexedDB_API)

---

**Fecha de Implementación**: 2024
**Versión**: 1.0
**Estado**: ✅ Implementado y Funcionando
