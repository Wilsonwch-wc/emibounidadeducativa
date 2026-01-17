# 🧪 Guía de Pruebas - PWA (Progressive Web App)

## 📍 Dónde Hacer las Pruebas

### 1. **Modo Desarrollo (Recomendado para empezar)**

#### Paso 1: Iniciar el servidor de desarrollo
```bash
cd frontend
npm run dev
```

#### Paso 2: Abrir en el navegador
- Abre Chrome o Edge
- Ve a: `http://localhost:5173` (o el puerto que muestre Vite)
- **Importante**: Debes estar autenticado en la aplicación

#### Paso 3: Abrir DevTools
- Presiona `F12` o `Ctrl+Shift+I`
- Ve a la pestaña **"Application"** (Aplicación)

#### Paso 4: Verificar Service Worker
En DevTools → Application:
1. En el menú lateral, busca **"Service Workers"**
2. Deberías ver un service worker registrado con estado "activated and is running"
3. Si no aparece, recarga la página (F5)

#### Paso 5: Verificar Cache
En DevTools → Application:
1. Busca **"Cache Storage"** en el menú lateral
2. Deberías ver varios caches:
   - `api-cache` - Cache de respuestas API
   - `workbox-precache-*` - Cache de recursos estáticos

#### Paso 6: Verificar IndexedDB
En DevTools → Application:
1. Busca **"IndexedDB"** en el menú lateral
2. Deberías ver `emi-offline-db`
3. Dentro, la tabla `pending-requests` (estará vacía si no hay requests pendientes)

---

### 2. **Prueba de Funcionamiento Offline**

#### Prueba 1: Verificar Indicador Offline
1. Con la aplicación abierta y funcionando
2. En DevTools → **Network** (Red)
3. Activa el checkbox **"Offline"** (arriba a la derecha)
4. **Resultado esperado**: 
   - Deberías ver un indicador amarillo en la esquina inferior derecha que dice "Sin conexión"
   - La aplicación debería seguir funcionando

#### Prueba 2: Guardar Datos Offline (POST/PUT/DELETE)
1. Activa modo **Offline** en DevTools → Network
2. Intenta hacer una operación que guarde datos, por ejemplo:
   - Crear un nuevo pago
   - Actualizar información de un estudiante
   - Cualquier acción que haga un POST/PUT/DELETE
3. **Resultado esperado**:
   - La operación debería "completarse" (aunque esté offline)
   - Deberías ver un mensaje de éxito
   - En DevTools → Application → IndexedDB → `emi-offline-db` → `pending-requests`
   - Deberías ver el request guardado

#### Prueba 3: Sincronización Automática
1. Con requests pendientes guardados (desde Prueba 2)
2. Desactiva el modo **Offline** en DevTools → Network
3. **Resultado esperado**:
   - Después de 1 segundo, deberías ver en la consola: "✅ Conexión restaurada"
   - Luego: "Sincronizando X requests pendientes..."
   - El indicador debería mostrar "Sincronizando..."
   - Finalmente, los requests deberían desaparecer de IndexedDB
   - Si tienes permisos de notificación, verás una notificación de éxito

#### Prueba 4: Cache de GET Requests
1. Con la aplicación online, navega a una página que haga requests GET (ej: lista de estudiantes)
2. Activa modo **Offline**
3. Recarga la página o navega de nuevo a esa sección
4. **Resultado esperado**:
   - Los datos deberían aparecer desde el cache
   - La página debería funcionar normalmente

---

### 3. **Prueba de Instalación como App**

#### En Chrome/Edge (Desktop):
1. Abre la aplicación en el navegador
2. Busca el ícono de **instalación** en la barra de direcciones (al lado de la URL)
   - O ve a: Menú (⋮) → **"Instalar Unidad Educativa EMI"**
3. Haz clic en "Instalar"
4. **Resultado esperado**:
   - Se abrirá una ventana nueva como aplicación
   - No tendrá barra de direcciones del navegador
   - Funcionará como una app nativa

#### En Android (Chrome):
1. Abre la aplicación en Chrome
2. Debería aparecer un banner que dice **"Agregar a pantalla de inicio"**
3. O ve a: Menú (⋮) → **"Agregar a pantalla de inicio"**
4. **Resultado esperado**:
   - Se creará un ícono en la pantalla de inicio
   - Al abrirlo, se abrirá como app (sin barra del navegador)

#### En iOS (Safari):
1. Abre la aplicación en Safari
2. Toca el botón **"Compartir"** (cuadrado con flecha)
3. Selecciona **"Agregar a pantalla de inicio"**
4. **Resultado esperado**:
   - Se creará un ícono en la pantalla de inicio
   - Al abrirlo, se abrirá como app

---

### 4. **Prueba en Modo Producción**

#### Paso 1: Construir la aplicación
```bash
cd frontend
npm run build
```

#### Paso 2: Iniciar servidor de preview
```bash
npm run preview
```

#### Paso 3: Probar
- Abre `http://localhost:4173` (o el puerto que muestre)
- Sigue los mismos pasos de las pruebas anteriores
- **Nota**: En producción, el service worker funciona mejor y más estable

---

## 🔍 Verificaciones en Consola

Abre la consola del navegador (F12 → Console) y deberías ver:

### Al cargar la aplicación:
```
✅ Service Worker registrado: [objeto]
✅ Aplicación lista para funcionar offline
```

### Al activar modo offline:
```
❌ Sin conexión
```

### Al restaurar conexión:
```
✅ Conexión restaurada
Sincronizando X requests pendientes...
Request X sincronizado exitosamente
Sincronización completada: X exitosos, 0 fallidos
```

---

## 🐛 Solución de Problemas Comunes

### El Service Worker no se registra:
1. Verifica que estés en `localhost` o `https://`
2. Limpia el cache: DevTools → Application → Clear storage → Clear site data
3. Recarga la página (Ctrl+Shift+R para recarga forzada)

### No veo el indicador offline:
1. Verifica que estés autenticado (el componente solo aparece en Index.jsx)
2. Verifica en la consola si hay errores
3. Asegúrate de que el componente OfflineIndicator esté importado en Index.jsx

### Los datos no se sincronizan:
1. Verifica que haya conexión a internet
2. Revisa la consola para errores
3. Verifica en IndexedDB que los requests estén guardados
4. Intenta sincronización manual con el botón del indicador

### No puedo instalar la app:
1. Verifica que el manifest.json esté accesible
2. Asegúrate de tener al menos un ícono válido
3. En desarrollo, algunos navegadores no permiten instalar (usa modo producción)

---

## 📊 Checklist de Pruebas

- [ ] Service Worker se registra correctamente
- [ ] Cache de recursos estáticos funciona
- [ ] Cache de API funciona (GET requests)
- [ ] Indicador offline aparece cuando no hay conexión
- [ ] Requests POST/PUT/DELETE se guardan en IndexedDB cuando está offline
- [ ] Sincronización automática funciona al restaurar conexión
- [ ] Sincronización manual funciona (botón en indicador)
- [ ] Notificaciones aparecen cuando se completa sincronización
- [ ] La app se puede instalar en desktop
- [ ] La app se puede instalar en móvil
- [ ] La app instalada funciona correctamente offline

---

## 🎯 Pruebas Específicas por Funcionalidad

### Prueba de Crear Pago Offline:
1. Ve a la sección de pagos
2. Activa modo offline
3. Intenta crear un nuevo pago
4. Verifica que se guarde en IndexedDB
5. Restaura conexión
6. Verifica que el pago se sincronice

### Prueba de Actualizar Estudiante Offline:
1. Ve a la lista de estudiantes
2. Activa modo offline
3. Intenta actualizar información de un estudiante
4. Verifica que se guarde en IndexedDB
5. Restaura conexión
6. Verifica que los cambios se sincronicen

---

## 📝 Notas Importantes

1. **En desarrollo**: El service worker puede tardar unos segundos en registrarse
2. **Primera carga**: La primera vez que cargas la app, el service worker se instala en segundo plano
3. **Cache**: Los datos GET se cachean por 5 minutos, después de eso se actualizan
4. **Límites**: Se guardan hasta 50 requests pendientes, requests antiguos (>7 días) se eliminan automáticamente

---

## 🚀 Listo para Probar

Ahora puedes seguir estos pasos para probar todas las funcionalidades del PWA. Si encuentras algún problema, revisa la consola del navegador para ver los errores específicos.
