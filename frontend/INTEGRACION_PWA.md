# 🔧 Integración de PWA al Proyecto - Documentación Técnica

## 📋 Tabla de Contenidos
1. [Requisitos Previos](#requisitos-previos)
2. [Instalación de Dependencias](#instalación-de-dependencias)
3. [Configuración de Vite](#configuración-de-vite)
4. [Configuración del Manifest](#configuración-del-manifest)
5. [Configuración de HTML](#configuración-de-html)
6. [Implementación de Funcionalidad Offline](#implementación-de-funcionalidad-offline)
7. [Integración en Componentes](#integración-en-componentes)
8. [Ejemplos de Aplicación](#ejemplos-de-aplicación)
9. [Verificación de la Integración](#verificación-de-la-integración)

---

## 📦 Requisitos Previos

Antes de implementar PWA, el proyecto debe tener:
- ✅ Node.js instalado (versión 14 o superior)
- ✅ Proyecto React con Vite configurado
- ✅ Sistema de gestión de dependencias (npm o yarn)

---

## 📦 Instalación de Dependencias

### **Paso 1: Instalar el Plugin PWA**

Para implementar PWA en un proyecto Vite, se requiere instalar el plugin oficial:

```bash
cd frontend
npm install vite-plugin-pwa workbox-window --save-dev
```

**Dependencias instaladas:**
- `vite-plugin-pwa`: Plugin oficial de Vite para PWA
- `workbox-window`: Librería de Google para manejo de Service Workers

### **Verificación de Instalación**

Verificar que las dependencias se instalaron correctamente en `package.json`:

```json
{
  "devDependencies": {
    "vite-plugin-pwa": "^0.x.x",
    "workbox-window": "^6.x.x"
  }
}
```

---

## ⚙️ Configuración de Vite

### **Paso 2: Modificar `vite.config.js`**

Se modificó el archivo de configuración de Vite para incluir el plugin PWA:

**Ubicación**: `frontend/vite.config.js`

**Código agregado:**

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'  // ← Importación agregada

export default defineConfig({
  plugins: [
    react(),
    VitePWA({  // ← Plugin agregado
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'logo-simple.svg', 'vite.svg'],
      manifest: {
        name: 'Unidad Educativa EMI',
        short_name: 'EMI',
        description: 'Sistema de gestión educativa - Unidad Educativa EMI',
        theme_color: '#007bff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [
          {
            src: '/logo-simple.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: '/vite.svg',
            sizes: '192x192',
            type: 'image/svg+xml'
          },
          {
            src: '/vite.svg',
            sizes: '512x512',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 año
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^http:\/\/localhost:\d+\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5 // 5 minutos
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module'
      }
    })
  ]
})
```

**Explicación de la configuración:**

1. **`registerType: 'autoUpdate'`**: El Service Worker se actualiza automáticamente
2. **`includeAssets`**: Archivos estáticos que se incluyen en el cache
3. **`manifest`**: Metadatos de la aplicación PWA
4. **`workbox.runtimeCaching`**: Estrategias de cache para recursos externos y API
5. **`devOptions.enabled: true`**: Habilita PWA en modo desarrollo

---

## 📄 Configuración del Manifest

### **Paso 3: Crear `manifest.json`**

Se creó el archivo manifest en la carpeta pública:

**Ubicación**: `frontend/public/manifest.json`

**Contenido:**

```json
{
  "name": "Unidad Educativa EMI",
  "short_name": "EMI",
  "description": "Sistema de gestión educativa - Unidad Educativa EMI",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#007bff",
  "orientation": "portrait-primary",
  "icons": [
    {
      "src": "/logo-simple.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    },
    {
      "src": "/vite.svg",
      "sizes": "192x192",
      "type": "image/svg+xml"
    },
    {
      "src": "/vite.svg",
      "sizes": "512x512",
      "type": "image/svg+xml"
    }
  ],
  "categories": ["education", "productivity"],
  "screenshots": [],
  "shortcuts": []
}
```

**Propósito**: Define cómo se comporta la aplicación cuando se instala como PWA.

---

## 🌐 Configuración de HTML

### **Paso 4: Modificar `index.html`**

Se agregaron meta tags PWA en el archivo HTML principal:

**Ubicación**: `frontend/index.html`

**Meta tags agregados:**

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <link rel="icon" type="image/svg+xml" href="/logo-simple.svg" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unidad Educativa EMI</title>
  
  <!-- Meta tags PWA agregados -->
  <meta name="description" content="Sistema de gestión educativa - Unidad Educativa EMI" />
  <meta name="theme-color" content="#007bff" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="EMI" />
  <meta name="mobile-web-app-capable" content="yes" />
  
  <!-- Link al manifest -->
  <link rel="manifest" href="/manifest.json" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

**Propósito**: Permite que la aplicación sea instalable y se comporte como app nativa.

---

## 💾 Implementación de Funcionalidad Offline

### **Paso 5: Crear Sistema de Almacenamiento Offline**

#### **5.1. Crear `offlineStorage.js`**

**Ubicación**: `frontend/src/utils/offlineStorage.js`

**Propósito**: Manejar IndexedDB para almacenar requests pendientes.

**Funciones implementadas:**

```javascript
// Abre la base de datos IndexedDB
export async function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('emi-offline-db', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('pending-requests')) {
        const store = db.createObjectStore('pending-requests', {
          keyPath: 'id',
          autoIncrement: true
        });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
}

// Guarda un request pendiente
export async function savePendingRequest(url, options = {}) {
  const database = await openDB();
  const transaction = database.transaction([STORE_NAME], 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  
  const requestData = {
    url,
    method: options.method || 'GET',
    headers: options.headers || {},
    body: options.body || null,
    timestamp: Date.now(),
    retries: 0
  };
  
  return new Promise((resolve, reject) => {
    const request = store.add(requestData);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Obtiene todos los requests pendientes
export async function getPendingRequests() {
  const database = await openDB();
  const transaction = database.transaction([STORE_NAME], 'readonly');
  const store = transaction.objectStore(STORE_NAME);
  const index = store.index('timestamp');
  
  return new Promise((resolve, reject) => {
    const request = index.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}
```

#### **5.2. Crear `offlineFetch.js`**

**Ubicación**: `frontend/src/utils/offlineFetch.js`

**Propósito**: Interceptar fetch globalmente para manejar requests offline.

**Funcionalidad principal:**

```javascript
// Guarda referencia al fetch nativo antes de interceptarlo
let NATIVE_FETCH = null;
if (typeof window !== 'undefined') {
  NATIVE_FETCH = window.fetch;
}

// Función que intercepta fetch
export function setupOfflineFetch() {
  if (typeof window === 'undefined') return;
  
  const originalFetch = window.fetch;
  window.fetch._originalFetch = originalFetch;
  
  window.fetch = async function(url, options = {}) {
    const urlString = typeof url === 'string' ? url : url.url;
    
    // Solo interceptar requests a la API
    const isApiRequest = urlString && (
      urlString.includes('/api/') || 
      urlString.includes('localhost:3001') || 
      urlString.includes('localhost:3002')
    );
    
    if (!isApiRequest) {
      return originalFetch(url, options);
    }
    
    // Excluir autenticación para mejor rendimiento
    const isAuthRequest = urlString && urlString.includes('/auth/');
    if (isAuthRequest) {
      return originalFetch(url, options);
    }
    
    // Si estamos online, intentar fetch normal
    if (navigator.onLine) {
      try {
        const response = await originalFetch(url, options);
        if (response.ok) {
          return response;
        }
      } catch (error) {
        // Si es POST/PUT/DELETE y falló, guardar para sincronización
        const isGetRequest = !options.method || options.method === 'GET';
        if (!isGetRequest) {
          // Continuar para guardar en IndexedDB
        }
      }
    }
    
    // Para POST/PUT/DELETE offline, guardar en IndexedDB
    return await offlineFetch(url, options);
  };
  
  window.fetch._offlineWrapped = true;
}
```

**Cómo funciona:**
1. Intercepta todos los `fetch` que van a `/api/`
2. Si el request es exitoso, lo retorna normalmente
3. Si falla y es POST/PUT/DELETE, lo guarda en IndexedDB
4. Retorna una respuesta simulada (status 202) para que el componente sepa que se guardó

#### **5.3. Crear Hook `useOfflineSync.js`**

**Ubicación**: `frontend/src/hooks/useOfflineSync.js`

**Propósito**: Hook de React para manejar sincronización offline.

**Funcionalidad:**

```javascript
export function useOfflineSync() {
  const [isOnlineState, setIsOnlineState] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  
  useEffect(() => {
    // Detectar cambios de conexión
    const handleOnline = async () => {
      setIsOnlineState(true);
      // Esperar 2 segundos antes de sincronizar
      setTimeout(async () => {
        const result = await syncPendingRequests();
        setPendingCount(result.pending.length);
      }, 2000);
    };
    
    const handleOffline = () => {
      setIsOnlineState(false);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Sincronizar periódicamente cada 60 segundos
    const syncInterval = setInterval(async () => {
      if (navigator.onLine) {
        await syncPendingRequests();
      }
    }, 60000);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(syncInterval);
    };
  }, []);
  
  return { isOnline, pendingCount, syncing, manualSync };
}
```

---

## 🎨 Integración en Componentes

### **Paso 6: Registrar Service Worker en `main.jsx`**

**Ubicación**: `frontend/src/main.jsx`

**Código agregado:**

```javascript
import { registerSW } from 'virtual:pwa-register'
import { setupOfflineFetch } from './utils/offlineFetch'
import { cleanOldRequests } from './utils/offlineStorage'

// Configurar fetch offline (solo una vez)
if (typeof window !== 'undefined') {
  setupOfflineFetch();
  cleanOldRequests().catch(console.error);
}

// Registrar Service Worker para PWA
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    onNeedRefresh() {
      // Hay una nueva versión disponible
    },
    onOfflineReady() {
      // Aplicación lista para funcionar offline
    },
    onRegistered(registration) {
      // Service Worker registrado exitosamente
    },
    onRegisterError(error) {
      console.error('Error registrando Service Worker:', error);
    }
  });
}
```

### **Paso 7: Agregar Indicador Offline Global**

**Ubicación**: `frontend/src/pages/microservices/common/Index.jsx`

**Código agregado:**

```javascript
import OfflineIndicator from '../../../components/OfflineIndicator';

function Index() {
  // ... resto del código
  
  return (
    <>
      {/* ... otros componentes ... */}
      <OfflineIndicator />  {/* ← Componente agregado */}
    </>
  );
}
```

### **Paso 8: Modificar Componentes para Manejar Respuestas Offline**

#### **Ejemplo 1: `ListaInscriptos.jsx` (Registro de Estudiante)**

**Ubicación**: `frontend/src/pages/microservices/inscripciones/ListaInscriptos.jsx`

**Modificación en `handleSubmit`:**

```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  setIsSubmitting(true);
  setAllowSubmit(false);
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { /* ... */ },
      body: JSON.stringify(formData)
    });
    
    const data = await response.json();
    
    // ← CÓDIGO AGREGADO: Verificar si es respuesta offline
    if (response.status === 202 && data.offline && data.saved) {
      showSuccess('Operación guardada', 
        data.message || 'Se guardó correctamente. Se sincronizará automáticamente cuando vuelva la conexión.');
      cerrarModal();
      setIsSubmitting(false);
      return; // Salir temprano - no recargar lista
    }
    
    if (data.ok) {
      showSuccess('Estudiante registrado', 'Estudiante registrado exitosamente');
      cerrarModal();
      cargarInscriptos();
    }
  } catch (error) {
    // Manejo de errores
  } finally {
    setIsSubmitting(false);
  }
};
```

**Explicación:**
- Detecta cuando la respuesta es status 202 (guardada offline)
- Muestra mensaje apropiado
- No recarga la lista porque el estudiante aún no está en el servidor
- Sale temprano para evitar procesamiento adicional

#### **Ejemplo 2: `ListaInscriptos.jsx` (Preinscripción)**

**Modificación en `handleSubmitPreinscripcion`:**

```javascript
const handleSubmitPreinscripcion = async (e) => {
  e.preventDefault();
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { /* ... */ },
      body: JSON.stringify({ /* datos de preinscripción */ })
    });
    
    const data = await response.json();
    
    // ← CÓDIGO AGREGADO: Verificar si es respuesta offline
    if (response.status === 202 && data.offline && data.saved) {
      showSuccess('Preinscripción guardada', 
        data.message || 'Se guardó correctamente. Se sincronizará automáticamente cuando vuelva la conexión.');
      cerrarModalPreinscripcion();
      return; // Salir temprano
    }
    
    if (data.ok) {
      showSuccess('Preinscripción exitosa', 'Estudiante inscrito exitosamente');
      cerrarModalPreinscripcion();
      cargarInscriptos();
    }
  } catch (error) {
    // Manejo de errores
  }
};
```

**Además, se agregó alerta en el modal de preinscripción:**

```javascript
// En el JSX del modal de preinscripción
{(!isOnline || pendingCount > 0) && (
  <div className="alert alert-warning mb-3">
    <strong>
      {!isOnline ? 'Backend Offline' : 'Datos Pendientes de Registro'}
    </strong>
    <div className="small mt-1">
      Modo offline activado - Los datos se guardarán localmente
    </div>
    {pendingCount > 0 && (
      <button
        type="button"
        className="btn btn-sm btn-outline-primary"
        onClick={() => setShowPendingRequestsModal(true)}
      >
        Ver Detalles
      </button>
    )}
  </div>
)}
```

#### **Ejemplo 3: `Compromiso.jsx` (Registro de Pago)**

**Modificación en `cargarCompromiso`:**

```javascript
const cargarCompromiso = async (inscripcion_id) => {
  try {
    const res = await fetch(`${apiUrl}/compromiso-economico/inscripcion/${inscripcion_id}`, {
      headers: { /* ... */ }
    });
    
    // ← CÓDIGO AGREGADO: Manejar respuesta 503 (backend offline)
    if (!res.ok) {
      if (res.status === 503) {
        // Backend offline - mantener datos existentes y sección activa
        return; // No resetear nada
      }
      // ... manejo de otros errores
    }
    
    // ... resto del código
  } catch (error) {
    // ← CÓDIGO AGREGADO: Manejar errores de conexión silenciosamente
    if (error.message && (
      error.message.includes('Failed to fetch') || 
      error.message.includes('ERR_CONNECTION_REFUSED')
    )) {
      // Backend offline - mantener estado actual
      return; // No resetear datos ni cambiar sección
    }
  }
};
```

**Explicación:**
- Cuando el backend está offline, mantiene los datos existentes
- No cambia la sección activa (se mantiene en "Control de Pagos Mensuales")
- No resetea el estado del componente

---

## 📝 Ejemplos de Aplicación

### **Ejemplo 1: Registro de Estudiante Offline**

**Ubicación**: Panel de Administración → `/estudiantes` → "Nuevo Estudiante"

**Flujo completo:**

1. **Usuario llena formulario** de registro de estudiante
2. **Usuario hace clic en "Guardar"**
3. **Sistema intenta** `POST /api/estudiantes`
4. **Backend está offline** → Request falla con `ERR_CONNECTION_REFUSED`
5. **`offlineFetch` detecta** el error de conexión
6. **Guarda en IndexedDB**:
   ```javascript
   {
     id: 1,
     url: "http://localhost:3001/api/estudiantes",
     method: "POST",
     body: JSON.stringify({
       nombre: "Juan",
       apellido_paterno: "Pérez",
       // ... resto de datos
     }),
     timestamp: 1234567890,
     retries: 0
   }
   ```
7. **Retorna respuesta simulada**:
   ```javascript
   {
     status: 202,
     ok: true,
     offline: true,
     saved: true,
     message: "Operación guardada. Se sincronizará automáticamente..."
   }
   ```
8. **Componente muestra** mensaje de éxito
9. **Cuando vuelve la conexión**, `useOfflineSync` detecta el cambio
10. **`syncPendingRequests()` ejecuta** el POST guardado
11. **Request exitoso** → Se elimina de IndexedDB
12. **Estudiante queda registrado** en el servidor

**Código relevante en `ListaInscriptos.jsx`:**

```javascript
// Línea ~603
if (response.status === 202 && data.offline && data.saved) {
  showSuccess('Operación guardada', 
    data.message || 'Se guardó correctamente. Se sincronizará automáticamente cuando vuelva la conexión.');
  cerrarModal();
  setIsSubmitting(false);
  return; // No recargar lista porque aún no está en el servidor
}
```

### **Ejemplo 2: Preinscripción Offline**

**Ubicación**: Panel de Administración → `/estudiantes` → "Preinscripción"

**Flujo completo:**

1. **Usuario abre modal** de preinscripción
2. **Sistema detecta** que hay requests pendientes o backend offline
3. **Muestra alerta** en el modal:
   ```
   ⚠️ Backend Offline
   Modo offline activado - Los datos se guardarán localmente
   X operación(es) pendiente(s) - Se sincronizarán automáticamente...
   [Ver Detalles]
   ```
4. **Usuario completa** formulario de preinscripción
5. **Usuario hace clic** en "Registrar Preinscripción"
6. **Sistema guarda** en IndexedDB (mismo proceso que ejemplo 1)
7. **Usuario puede hacer clic** en "Ver Detalles" para ver todas las operaciones pendientes
8. **Cuando vuelve la conexión**, se sincroniza automáticamente

**Código relevante:**

```javascript
// En el JSX del modal (línea ~2818)
{(!isOnline || pendingCount > 0) && (
  <div className="alert alert-warning mb-3">
    <strong>
      {!isOnline ? 'Backend Offline' : 'Datos Pendientes de Registro'}
    </strong>
    <div className="small mt-1">
      Modo offline activado - Los datos se guardarán localmente
    </div>
    {pendingCount > 0 && (
      <button onClick={() => setShowPendingRequestsModal(true)}>
        Ver Detalles
      </button>
    )}
  </div>
)}

// En handleSubmitPreinscripcion (línea ~1065)
if (response.status === 202 && data.offline && data.saved) {
  showSuccess('Preinscripción guardada', 
    data.message || 'Se guardó correctamente. Se sincronizará automáticamente...');
  cerrarModalPreinscripcion();
  return;
}
```

### **Ejemplo 3: Registro de Pago Offline (Cajero)**

**Ubicación**: Panel de Cajero → `/compromiso-economico` → "Control de Pagos Mensuales"

**Flujo completo:**

1. **Cajero busca** estudiante por CI
2. **Selecciona** mes y cuota a pagar
3. **Backend se corta** justo antes de registrar
4. **Sistema guarda** el pago en IndexedDB
5. **Muestra mensaje** de éxito
6. **Mantiene la sección activa** (no cambia a "Resumen previo al compromiso")
7. **Cuando vuelve la conexión**, se sincroniza automáticamente

**Código relevante en `Compromiso.jsx`:**

```javascript
// En cargarCompromiso (línea ~424)
if (!res.ok) {
  if (res.status === 503) {
    // Backend offline - mantener datos existentes y sección activa
    return; // No resetear nada
  }
}

// En catch (línea ~541)
catch (error) {
  if (error.message && (
    error.message.includes('Failed to fetch') || 
    error.message.includes('ERR_CONNECTION_REFUSED')
  )) {
    // Backend offline - mantener estado actual
    return; // No resetear datos ni cambiar sección
  }
}
```

---

## ✅ Verificación de la Integración

### **Paso 1: Verificar Service Worker**

1. Abrir aplicación en navegador
2. Abrir DevTools (F12)
3. Ir a **Application** → **Service Workers**
4. Deberías ver: `sw.js` con estado "activated and is running"

### **Paso 2: Verificar Manifest**

1. En DevTools → **Application** → **Manifest**
2. Deberías ver los metadatos de la aplicación
3. Verificar que los íconos se cargan correctamente

### **Paso 3: Verificar IndexedDB**

1. En DevTools → **Application** → **IndexedDB**
2. Deberías ver: `emi-offline-db` → `pending-requests`
3. Inicialmente estará vacío

### **Paso 4: Verificar Interceptación de Fetch**

1. Abrir consola (F12 → Console)
2. Hacer una operación que requiera POST (ej: registrar estudiante)
3. En Network tab, verificar que el request pasa por el interceptor
4. Si está offline, deberías ver mensaje en consola:
   ```
   💾 REGISTRO DE ESTUDIANTE guardado offline: POST /api/estudiantes
   ```

### **Paso 5: Probar Funcionamiento Offline**

1. Detener backend (Ctrl+C)
2. Intentar registrar un estudiante
3. Verificar en IndexedDB que aparece el registro
4. Verificar mensaje de éxito en pantalla
5. Levantar backend
6. Esperar 1-2 segundos
7. Verificar que el registro desaparece de IndexedDB
8. Recargar página y verificar que el estudiante aparece

---

## 📊 Resumen de Archivos Modificados/Creados

### **Archivos Creados:**

1. ✅ `frontend/src/utils/offlineStorage.js` - Manejo de IndexedDB
2. ✅ `frontend/src/utils/offlineFetch.js` - Interceptación de fetch
3. ✅ `frontend/src/hooks/useOfflineSync.js` - Hook de sincronización
4. ✅ `frontend/src/components/OfflineIndicator.jsx` - Indicador visual
5. ✅ `frontend/src/components/PendingRequestsModal.jsx` - Modal de operaciones pendientes
6. ✅ `frontend/public/manifest.json` - Configuración PWA

### **Archivos Modificados:**

1. ✅ `frontend/vite.config.js` - Agregado plugin PWA
2. ✅ `frontend/index.html` - Agregados meta tags PWA
3. ✅ `frontend/src/main.jsx` - Registro de Service Worker
4. ✅ `frontend/src/pages/microservices/common/Index.jsx` - Integración de indicador
5. ✅ `frontend/src/pages/microservices/inscripciones/ListaInscriptos.jsx` - Manejo de respuestas offline
6. ✅ `frontend/src/pages/microservices/inscripciones/Compromiso.jsx` - Manejo de estado offline

### **Dependencias Agregadas:**

1. ✅ `vite-plugin-pwa` - Plugin de Vite para PWA
2. ✅ `workbox-window` - Librería de Google para Service Workers

---

## 🔍 Estructura de la Integración

```
frontend/
├── vite.config.js                    ← Configuración PWA
├── index.html                        ← Meta tags PWA
├── public/
│   └── manifest.json                ← Manifest PWA
├── src/
│   ├── main.jsx                      ← Registro Service Worker
│   ├── utils/
│   │   ├── offlineStorage.js        ← IndexedDB
│   │   └── offlineFetch.js          ← Interceptación fetch
│   ├── hooks/
│   │   └── useOfflineSync.js        ← Hook sincronización
│   ├── components/
│   │   ├── OfflineIndicator.jsx      ← Indicador visual
│   │   └── PendingRequestsModal.jsx  ← Modal operaciones
│   └── pages/
│       └── microservices/
│           ├── common/
│           │   └── Index.jsx        ← Integración indicador
│           └── inscripciones/
│               ├── ListaInscriptos.jsx  ← Manejo offline
│               └── Compromiso.jsx       ← Manejo offline
```

---

## 🎯 Puntos Clave de la Integración

1. **Interceptación Global**: `setupOfflineFetch()` intercepta todos los fetch a la API
2. **Almacenamiento Local**: IndexedDB guarda requests pendientes
3. **Sincronización Automática**: `useOfflineSync` detecta conexión y sincroniza
4. **Indicadores Visuales**: Componentes muestran estado offline al usuario
5. **Manejo en Componentes**: Cada componente maneja respuestas offline (status 202)

---

## 📝 Notas Importantes

- **Autenticación excluida**: Los endpoints `/auth/*` no se interceptan para mejor rendimiento
- **Solo POST/PUT/DELETE**: Los GET se cachean pero no se guardan para sincronización
- **Límite de requests**: Máximo 50 requests pendientes
- **Limpieza automática**: Requests >7 días se eliminan automáticamente
- **Reintentos**: Máximo 3 intentos por request antes de eliminarlo

---

**Fecha de Integración**: 2024
**Versión**: 1.0
**Estado**: ✅ Integrado y Funcionando
