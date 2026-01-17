# 📱 PWA (Progressive Web App) - Unidad Educativa EMI

## Descripción

El sistema ahora incluye funcionalidad PWA completa que permite:

- ✅ **Funcionar offline**: La aplicación puede seguir funcionando sin conexión a internet
- ✅ **Cache inteligente**: Los recursos estáticos y respuestas API se guardan en cache
- ✅ **Sincronización automática**: Los datos guardados offline se sincronizan automáticamente cuando vuelve la conexión
- ✅ **Instalable**: La aplicación se puede instalar como una app nativa en dispositivos móviles y desktop
- ✅ **Notificaciones**: Soporte para notificaciones push (cuando se configure)

## 🚀 Características Implementadas

### 1. Service Worker
- Cache automático de recursos estáticos (JS, CSS, imágenes)
- Cache de respuestas API con estrategia NetworkFirst (5 minutos de validez)
- Actualización automática cuando hay nueva versión disponible

### 2. Almacenamiento Offline (IndexedDB)
- Guarda automáticamente requests POST/PUT/DELETE cuando fallan por falta de conexión
- Almacena hasta 50 requests pendientes
- Limpieza automática de requests antiguos (más de 7 días)

### 3. Sincronización Automática
- Detecta cuando vuelve la conexión a internet
- Sincroniza automáticamente todos los requests pendientes
- Reintentos automáticos (hasta 3 intentos por request)
- Sincronización periódica cada 30 segundos si hay requests pendientes

### 4. Indicador Visual
- Muestra estado de conexión (online/offline)
- Muestra cantidad de operaciones pendientes
- Botón para sincronización manual
- Notificaciones cuando se completa la sincronización

## 📋 Cómo Funciona

### Cuando estás Online:
1. Los requests se ejecutan normalmente
2. Las respuestas GET se guardan en cache (5 minutos)
3. Las respuestas POST/PUT/DELETE se ejecutan directamente

### Cuando estás Offline:
1. **Requests GET**: Se intenta obtener del cache. Si no hay cache, muestra error
2. **Requests POST/PUT/DELETE**: Se guardan automáticamente en IndexedDB para sincronización posterior
3. El usuario ve un indicador de "Sin conexión" y puede seguir trabajando

### Cuando vuelve la Conexión:
1. Se detecta automáticamente el cambio de estado
2. Se sincronizan todos los requests pendientes
3. Se muestra notificación de éxito
4. Los requests exitosos se eliminan de la cola

## 🛠️ Archivos Creados/Modificados

### Nuevos Archivos:
- `frontend/src/utils/offlineStorage.js` - Manejo de IndexedDB
- `frontend/src/utils/offlineFetch.js` - Wrapper de fetch con soporte offline
- `frontend/src/hooks/useOfflineSync.js` - Hook para sincronización
- `frontend/src/components/OfflineIndicator.jsx` - Componente visual de estado
- `frontend/public/manifest.json` - Configuración PWA

### Archivos Modificados:
- `frontend/vite.config.js` - Configuración del plugin PWA
- `frontend/src/main.jsx` - Registro del service worker
- `frontend/src/pages/microservices/common/Index.jsx` - Integración del indicador offline
- `frontend/index.html` - Meta tags PWA

## 📱 Instalación como App

### En Chrome/Edge (Desktop):
1. Abre la aplicación en el navegador
2. Haz clic en el ícono de "Instalar" en la barra de direcciones
3. O ve a Menú → "Instalar aplicación"

### En Android:
1. Abre la aplicación en Chrome
2. Aparecerá un banner "Agregar a pantalla de inicio"
3. O ve a Menú → "Agregar a pantalla de inicio"

### En iOS (Safari):
1. Abre la aplicación en Safari
2. Toca el botón "Compartir"
3. Selecciona "Agregar a pantalla de inicio"

## 🔧 Configuración Avanzada

### Cambiar tiempo de cache de API:
Edita `frontend/vite.config.js`:
```javascript
maxAgeSeconds: 60 * 5 // Cambiar a los segundos deseados
```

### Cambiar intervalo de sincronización:
Edita `frontend/src/hooks/useOfflineSync.js`:
```javascript
setInterval(..., 30000); // Cambiar a los milisegundos deseados
```

### Limitar cantidad de requests pendientes:
Edita `frontend/src/utils/offlineStorage.js`:
```javascript
maxEntries: 50 // Cambiar al número deseado
```

## 🐛 Solución de Problemas

### El Service Worker no se registra:
- Verifica que estés usando HTTPS (o localhost en desarrollo)
- Revisa la consola del navegador para errores
- Intenta limpiar el cache del navegador

### Los datos no se sincronizan:
- Verifica que haya conexión a internet
- Revisa la consola para errores de sincronización
- Los requests con más de 3 reintentos se eliminan automáticamente

### La app no se puede instalar:
- Verifica que el manifest.json esté accesible
- Asegúrate de tener al menos un ícono de 192x192 o 512x512
- Verifica que estés usando HTTPS (o localhost)

## 📝 Notas Importantes

1. **Solo requests a la API se manejan offline**: Los requests a otros dominios no se interceptan
2. **Cache de GET limitado**: Las respuestas GET se cachean por 5 minutos para evitar datos obsoletos
3. **Límite de reintentos**: Los requests que fallan más de 3 veces se eliminan de la cola
4. **Limpieza automática**: Los requests antiguos (más de 7 días) se eliminan automáticamente

## 🔐 Seguridad

- Los tokens de autenticación se mantienen en localStorage (no en IndexedDB)
- Los requests pendientes incluyen headers de autenticación
- Se recomienda usar HTTPS en producción para mayor seguridad

## 📚 Recursos

- [MDN - Service Workers](https://developer.mozilla.org/es/docs/Web/API/Service_Worker_API)
- [MDN - IndexedDB](https://developer.mozilla.org/es/docs/Web/API/IndexedDB_API)
- [Vite PWA Plugin](https://vite-pwa-org.netlify.app/)
- [Web.dev - PWA](https://web.dev/progressive-web-apps/)
