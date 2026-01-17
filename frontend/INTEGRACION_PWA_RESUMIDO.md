# 🔧 Integración de PWA al Proyecto - Resumen Ejecutivo

## 📋 Introducción

Se implementó **PWA (Progressive Web App)** en el sistema de gestión educativa de la Unidad Educativa EMI para permitir que la aplicación funcione offline, guardando datos localmente cuando no hay conexión al servidor y sincronizándolos automáticamente cuando se restaura la conexión.

---

## 📦 Paso 1: Instalación de Dependencias

Para implementar PWA, se requirió instalar las siguientes dependencias:

```bash
cd frontend
npm install vite-plugin-pwa workbox-window --save-dev
```

**Dependencias instaladas:**
- **`vite-plugin-pwa`**: Plugin oficial de Vite que genera automáticamente el Service Worker y configura PWA
- **`workbox-window`**: Librería de Google para manejar Service Workers y sincronización

---

## ⚙️ Paso 2: Configuración de Vite

Se modificó el archivo `frontend/vite.config.js` para agregar el plugin PWA:

```javascript
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Unidad Educativa EMI',
        short_name: 'EMI',
        // ... configuración de íconos y metadatos
      },
      workbox: {
        // Configuración de cache para recursos estáticos y API
      }
    })
  ]
})
```

**Qué hace esta configuración:**
- Genera automáticamente el Service Worker
- Configura el manifest de la aplicación
- Define estrategias de cache para recursos y API

---

## 📄 Paso 3: Creación del Manifest

Se creó el archivo `frontend/public/manifest.json` con los metadatos de la aplicación:

```json
{
  "name": "Unidad Educativa ",
  "short_name": "Sinai Montessori",
  "start_url": "/",
  "display": "standalone",
  "icons": [ /* ... */ ]
}
```

**Propósito**: Define cómo se comporta la aplicación cuando se instala como PWA.

---

## 🌐 Paso 4: Configuración de HTML

Se agregaron meta tags en `frontend/index.html`:

```html
<meta name="theme-color" content="#007bff" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<link rel="manifest" href="/manifest.json" />
```

**Propósito**: Permite que la aplicación sea instalable en dispositivos móviles.

---

## 💾 Paso 5: Implementación de Funcionalidad Offline

### **5.1. Sistema de Almacenamiento (`offlineStorage.js`)**

Se creó el archivo `frontend/src/utils/offlineStorage.js` para manejar IndexedDB:

**Funciones principales:**
- `openDB()` - Abre la base de datos IndexedDB
- `savePendingRequest()` - Guarda un request pendiente cuando falla
- `getPendingRequests()` - Obtiene todos los requests pendientes
- `deletePendingRequest()` - Elimina un request después de sincronizarlo

**Propósito**: Almacenar temporalmente las operaciones que no se pudieron enviar al servidor.

### **5.2. Interceptación de Fetch (`offlineFetch.js`)**

Se creó el archivo `frontend/src/utils/offlineFetch.js` para interceptar requests:

**Funcionalidad:**
- Intercepta todos los `fetch` que van a `/api/`
- Detecta cuando el backend está offline
- Guarda POST/PUT/DELETE en IndexedDB cuando fallan
- Retorna respuesta simulada (status 202) para que el componente sepa que se guardó

**Código principal:**
```javascript
export function setupOfflineFetch() {
  const originalFetch = window.fetch;
  window.fetch = async function(url, options) {
    // Si es request a API y falla, guardar en IndexedDB
    if (esRequestAPI && falla) {
      await savePendingRequest(url, options);
      return respuestaSimulada; // Status 202
    }
    return originalFetch(url, options);
  };
}
```

### **5.3. Hook de Sincronización (`useOfflineSync.js`)**

Se creó el archivo `frontend/src/hooks/useOfflineSync.js`:

**Funcionalidad:**
- Detecta cuando vuelve la conexión
- Sincroniza automáticamente todos los requests pendientes
- Actualiza contador de operaciones pendientes

---

## 🎨 Paso 6: Componentes de Interfaz

### **6.1. Indicador Offline (`OfflineIndicator.jsx`)**

Se creó el componente `frontend/src/components/OfflineIndicator.jsx`:

**Ubicación**: Esquina inferior derecha de la pantalla

**Funcionalidad:**
- Muestra estado de conexión (online/offline)
- Muestra contador de operaciones pendientes
- Botón para sincronización manual
- Botón para ver detalles de operaciones pendientes

### **6.2. Modal de Operaciones Pendientes (`PendingRequestsModal.jsx`)**

Se creó el componente `frontend/src/components/PendingRequestsModal.jsx`:

**Funcionalidad:**
- Muestra todas las operaciones guardadas offline
- Información detallada de cada operación
- Se actualiza automáticamente cada 5 segundos

---

## 🔗 Paso 7: Integración en la Aplicación

### **7.1. Registro de Service Worker**

En `frontend/src/main.jsx` se agregó:

```javascript
import { registerSW } from 'virtual:pwa-register'
import { setupOfflineFetch } from './utils/offlineFetch'

// Configurar interceptación de fetch
setupOfflineFetch();

// Registrar Service Worker
registerSW({
  onOfflineReady() {
    // Aplicación lista para funcionar offline
  }
});
```

### **7.2. Agregar Indicador Global**

En `frontend/src/pages/microservices/common/Index.jsx` se agregó:

```javascript
import OfflineIndicator from '../../../components/OfflineIndicator';

function Index() {
  return (
    <>
      {/* ... otros componentes ... */}
      <OfflineIndicator />  {/* ← Agregado */}
    </>
  );
}
```

### **7.3. Modificar Componentes para Manejar Offline**

Se modificaron los componentes que hacen POST/PUT/DELETE para manejar respuestas offline:

**Ejemplo en `ListaInscriptos.jsx` (Registro de Estudiante):**

```javascript
const response = await fetch(url, { method: 'POST', ... });
const data = await response.json();

// ← CÓDIGO AGREGADO: Detectar respuesta offline
if (response.status === 202 && data.offline && data.saved) {
  showSuccess('Operación guardada', 
    'Se guardó correctamente. Se sincronizará automáticamente cuando vuelva la conexión.');
  return; // No recargar lista porque aún no está en el servidor
}
```

**Componentes modificados:**
- ✅ `ListaInscriptos.jsx` - Registro de estudiantes y preinscripciones
- ✅ `Compromiso.jsx` - Registro de pagos y compromisos económicos

---

## 📍 Dónde se Aplica el PWA

### **1. Panel de Administración**

#### **Registro de Estudiantes**
- **Ubicación**: `/estudiantes` → "Nuevo Estudiante"
- **Funcionalidad**: Cuando se registra un estudiante y el backend está offline, se guarda automáticamente en IndexedDB y se sincroniza cuando vuelve la conexión

#### **Preinscripción de Estudiantes**
- **Ubicación**: Modal de preinscripción en `/estudiantes`
- **Funcionalidad**: Muestra alerta cuando está offline, guarda la preinscripción y permite ver operaciones pendientes

### **2. Panel de Cajero**

#### **Registro de Pagos**
- **Ubicación**: `/compromiso-economico` → "Control de Pagos Mensuales"
- **Funcionalidad**: Cuando se registra un pago y el backend está offline, se guarda y mantiene la vista actual (no cambia a "Resumen previo")

#### **Compromisos Económicos**
- **Ubicación**: `/compromiso-economico`
- **Funcionalidad**: Los compromisos se guardan offline y se sincronizan automáticamente

---

## 🔄 Cómo Funciona

### **Flujo de una Operación Offline:**

```
1. Usuario hace una operación (ej: registrar estudiante)
   ↓
2. Sistema intenta hacer POST al servidor
   ↓
3. Backend está offline → Request falla
   ↓
4. offlineFetch detecta el error
   ↓
5. Guarda el request en IndexedDB
   ↓
6. Retorna respuesta simulada (status 202)
   ↓
7. Componente muestra mensaje de éxito
   ↓
8. Backend vuelve online
   ↓
9. useOfflineSync detecta conexión restaurada
   ↓
10. Sincroniza automáticamente el request guardado
   ↓
11. Request exitoso → Se elimina de IndexedDB
   ↓
12. Operación queda registrada en el servidor
```

---

## 📊 Resumen de Archivos

### **Archivos Creados:**
1. `frontend/src/utils/offlineStorage.js` - Manejo de IndexedDB
2. `frontend/src/utils/offlineFetch.js` - Interceptación de fetch
3. `frontend/src/hooks/useOfflineSync.js` - Hook de sincronización
4. `frontend/src/components/OfflineIndicator.jsx` - Indicador visual
5. `frontend/src/components/PendingRequestsModal.jsx` - Modal de operaciones
6. `frontend/public/manifest.json` - Configuración PWA

### **Archivos Modificados:**
1. `frontend/vite.config.js` - Agregado plugin PWA
2. `frontend/index.html` - Agregados meta tags PWA
3. `frontend/src/main.jsx` - Registro de Service Worker
4. `frontend/src/pages/microservices/common/Index.jsx` - Indicador offline
5. `frontend/src/pages/microservices/inscripciones/ListaInscriptos.jsx` - Manejo offline
6. `frontend/src/pages/microservices/inscripciones/Compromiso.jsx` - Manejo offline

### **Dependencias Agregadas:**
- `vite-plugin-pwa` (devDependency)
- `workbox-window` (devDependency)

---

## ✅ Resultado Final

Después de la implementación, el sistema ahora:

- ✅ Funciona offline cuando el backend está desconectado
- ✅ Guarda automáticamente operaciones (estudiantes, pagos, preinscripciones)
- ✅ Sincroniza automáticamente cuando vuelve la conexión
- ✅ Muestra indicadores visuales del estado offline
- ✅ Permite ver operaciones pendientes en un modal
- ✅ Previene pérdida de datos por problemas de conexión

---

## 🎯 Operaciones con Soporte Offline

| Operación | Endpoint | Componente |
|-----------|----------|------------|
| Registro de Estudiante | `POST /api/estudiantes` | `ListaInscriptos.jsx` |
| Preinscripción | `POST /api/inscripciones` | `ListaInscriptos.jsx` |
| Registro de Pago | `POST /api/pagos-realizados` | `Compromiso.jsx` |
| Compromiso Económico | `POST /api/compromiso-economico` | `Compromiso.jsx` |

**Nota**: Cualquier POST/PUT/DELETE a la API tiene soporte offline automático.

---

## 📝 Conclusión

La integración de PWA se realizó mediante:

1. **Instalación de dependencias** necesarias
2. **Configuración de Vite** con plugin PWA
3. **Creación de sistema de almacenamiento offline** (IndexedDB)
4. **Interceptación de fetch** para detectar errores de conexión
5. **Implementación de sincronización automática**
6. **Creación de componentes visuales** para mostrar estado
7. **Modificación de componentes existentes** para manejar respuestas offline

El resultado es un sistema robusto que funciona de manera confiable incluso cuando hay problemas de conexión, garantizando que ninguna operación se pierda y que los datos se sincronizen automáticamente cuando se restaura la conexión.

---

**Fecha de Implementación**: 2024  
**Versión**: 1.0  
**Estado**: ✅ Implementado y Funcionando
