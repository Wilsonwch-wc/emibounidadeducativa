# 🧪 Guía de Prueba: Registrar Estudiante Offline

## 📋 Escenario de Prueba
Registrar un nuevo estudiante cuando se corta la conexión al backend, verificar que se guarda en cache, y que se sincroniza automáticamente cuando vuelve el servicio.

---

## 🚀 Paso a Paso - Prueba Completa

### **PASO 1: Preparar el Entorno**

1. **Abre la aplicación en el navegador**
   - Ve a: `http://localhost:5173` (o el puerto de tu frontend)
   - **Inicia sesión** normalmente

2. **Abre las DevTools del navegador**
   - Presiona `F12` o `Ctrl+Shift+I`
   - Ve a la pestaña **"Application"** (Aplicación)
   - En el menú lateral izquierdo, expande:
     - ✅ **IndexedDB** → `emi-offline-db` → `pending-requests`
     - ✅ **Service Workers** (para ver el estado)
   - **Mantén esta ventana abierta** para ver los cambios en tiempo real

3. **Abre también la pestaña "Console"**
   - Presiona `F12` → pestaña **"Console"**
   - Aquí verás los mensajes de sincronización

4. **Abre la pestaña "Network"**
   - Presiona `F12` → pestaña **"Network"**
   - Esto te permitirá ver los requests que se hacen

---

### **PASO 2: Simular Corte de Conexión**

Tienes **2 opciones** para simular el corte:

#### **Opción A: Simular Offline en el Navegador (Más Fácil)**
1. En DevTools → pestaña **"Network"**
2. Arriba a la derecha, activa el checkbox **"Offline"** ✅
3. Verás que aparece un indicador amarillo en la esquina inferior derecha: **"Sin conexión"**

#### **Opción B: Detener el Backend (Más Realista)**
1. En la terminal donde está corriendo el backend, presiona `Ctrl+C` para detenerlo
2. O cierra la terminal del backend
3. El frontend seguirá funcionando, pero los requests fallarán

**Recomendación:** Usa la **Opción A** para pruebas rápidas, y la **Opción B** para pruebas más realistas.

---

### **PASO 3: Registrar Estudiante Offline**

1. **Navega a la sección de estudiantes**
   - Ve a: **"Estudiantes"** o **"Lista de Inscriptos"**
   - Haz clic en **"Nuevo Estudiante"** o **"Registrar"**

2. **Llena el formulario**
   - Completa todos los campos del estudiante:
     - Nombre, apellidos
     - CI, fecha de nacimiento
     - Datos del tutor, etc.
   - **NO hagas clic en "Guardar" todavía**

3. **ANTES de guardar, verifica que estás offline:**
   - Mira la esquina inferior derecha → debe decir **"Sin conexión"**
   - O en DevTools → Network → debe estar marcado **"Offline"**

4. **Ahora SÍ, haz clic en "Guardar" o "Registrar"**
   - ⚠️ **Importante:** El formulario debería mostrar un mensaje de éxito
   - Aunque estés offline, la aplicación debería decir que se guardó
   - Esto es porque se guardó en IndexedDB para sincronización posterior

---

### **PASO 4: Verificar que se Guardó en Cache**

1. **En DevTools → Application → IndexedDB**
   - Expande: `emi-offline-db` → `pending-requests`
   - Haz clic derecho en `pending-requests` → **"Refresh"** (actualizar)
   - Deberías ver **1 registro** (o más si hiciste varias pruebas)

2. **Haz doble clic en el registro para ver los detalles:**
   - Verás información como:
     - `id`: ID del request
     - `url`: La URL del endpoint (ej: `http://localhost:3001/api/estudiantes`)
     - `method`: "POST"
     - `body`: Los datos del estudiante en JSON
     - `timestamp`: Cuándo se guardó
     - `retries`: 0 (intentos de sincronización)

3. **En la consola del navegador:**
   - Deberías ver un mensaje como:
     ```
     Request falló, guardando para sincronización: [error]
     ```

---

### **PASO 5: Restaurar Conexión y Ver Sincronización Automática**

#### **Si usaste Opción A (Offline en navegador):**
1. En DevTools → Network → **Desactiva el checkbox "Offline"**
2. La conexión se restaura automáticamente

#### **Si usaste Opción B (Backend detenido):**
1. **Inicia el backend nuevamente**
   - Ve a la terminal del backend
   - Ejecuta: `npm start` (o el comando que uses)
   - Espera a que el backend esté completamente iniciado

2. **En el navegador:**
   - No necesitas hacer nada, la sincronización es automática

---

### **PASO 6: Observar la Sincronización Automática**

**En la consola del navegador (F12 → Console), deberías ver:**

```
✅ Conexión restaurada
Sincronizando 1 requests pendientes...
Request 1 sincronizado exitosamente
Sincronización completada: 1 exitosos, 0 fallidos
```

**En DevTools → Application → IndexedDB:**
1. Refresca `pending-requests`
2. **El registro debería desaparecer** (se eliminó porque se sincronizó exitosamente)

**En la esquina inferior derecha:**
- El indicador debería mostrar brevemente "Sincronizando..."
- Luego desaparecer (porque ya no hay requests pendientes)

**En DevTools → Network:**
- Deberías ver un nuevo request POST a `/api/estudiantes`
- Este es el request que se guardó offline y ahora se está ejecutando

---

### **PASO 7: Verificar que el Estudiante se Registró**

1. **Recarga la página** (F5) o navega a la lista de estudiantes
2. **Busca el estudiante que registraste offline**
3. **Debería aparecer en la lista** como si se hubiera registrado normalmente

---

## 🎯 Checklist de Verificación

Marca cada paso mientras haces la prueba:

- [ ] **Paso 1:** DevTools abierto, IndexedDB visible
- [ ] **Paso 2:** Conexión cortada (Offline activado o backend detenido)
- [ ] **Paso 3:** Formulario llenado y guardado mientras está offline
- [ ] **Paso 4:** Request visible en IndexedDB → `pending-requests`
- [ ] **Paso 5:** Conexión restaurada
- [ ] **Paso 6:** Mensajes de sincronización en consola
- [ ] **Paso 7:** Request desaparece de IndexedDB
- [ ] **Paso 8:** Estudiante aparece en la lista después de recargar

---

## 📸 Dónde Ver Cada Parte

### **1. Ver Requests Pendientes (IndexedDB)**
```
DevTools (F12)
  └─ Application (pestaña)
      └─ IndexedDB (menú lateral)
          └─ emi-offline-db
              └─ pending-requests
                  └─ [Aquí verás los requests guardados]
```

### **2. Ver Mensajes de Sincronización**
```
DevTools (F12)
  └─ Console (pestaña)
      └─ [Aquí verás los mensajes de sincronización]
```

### **3. Ver Indicador Visual**
```
Esquina inferior derecha de la pantalla
  └─ [Indicador amarillo: "Sin conexión"]
  └─ [Indicador azul: "X operación(es) pendiente(s)"]
  └─ [Indicador azul con spinner: "Sincronizando..."]
```

### **4. Ver Requests en Network**
```
DevTools (F12)
  └─ Network (pestaña)
      └─ [Filtra por "XHR" o "Fetch"]
      └─ [Verás los requests POST cuando se sincronizan]
```

---

## 🔍 Qué Buscar en IndexedDB

Cuando expandas `pending-requests` y veas un registro:

**Campos importantes:**
- `id`: Identificador único del request
- `url`: `http://localhost:3001/api/estudiantes` (o el endpoint que uses)
- `method`: `"POST"` (para crear estudiante)
- `body`: Contiene el JSON con todos los datos del estudiante
- `timestamp`: Fecha/hora cuando se guardó
- `retries`: Número de intentos (debe ser 0 inicialmente)

**Ejemplo de body:**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "ci": "12345678",
  "fecha_nacimiento": "2010-01-01",
  ...
}
```

---

## ⚠️ Solución de Problemas

### **No veo el request en IndexedDB:**
- Asegúrate de refrescar: clic derecho → "Refresh"
- Verifica que el request fue POST/PUT/DELETE (GET no se guarda offline)
- Revisa la consola por errores

### **No se sincroniza automáticamente:**
- Verifica que el backend esté corriendo
- Revisa la consola por errores
- Espera 1-2 segundos después de restaurar conexión
- Puedes hacer clic en el botón de sincronización manual (en el indicador)

### **El estudiante no aparece después:**
- Recarga la página (F5)
- Verifica en la consola que la sincronización fue exitosa
- Revisa que el request desapareció de IndexedDB

### **No veo el indicador offline:**
- Asegúrate de estar autenticado (el indicador solo aparece cuando estás logueado)
- Verifica que el componente OfflineIndicator esté importado en Index.jsx

---

## 🎬 Video Mental del Flujo

1. **Usuario llena formulario** → Datos en memoria
2. **Usuario hace clic en "Guardar"** → Request POST se intenta
3. **Request falla** (backend offline) → Se captura el error
4. **Sistema guarda en IndexedDB** → `pending-requests` tiene 1 registro
5. **Usuario ve mensaje de éxito** → "Operación guardada, se sincronizará..."
6. **Backend vuelve online** → Sistema detecta conexión
7. **Sistema sincroniza automáticamente** → Request POST se ejecuta
8. **Request exitoso** → Se elimina de IndexedDB
9. **Usuario recarga página** → Ve el estudiante registrado

---

## ✅ Prueba Exitosa

Si todo funciona correctamente, deberías ver:

1. ✅ Request guardado en IndexedDB cuando está offline
2. ✅ Mensaje de éxito aunque esté offline
3. ✅ Sincronización automática cuando vuelve la conexión
4. ✅ Request eliminado de IndexedDB después de sincronizar
5. ✅ Estudiante aparece en la lista después de recargar

---

## 🚀 ¡Listo para Probar!

Sigue estos pasos y verás cómo el PWA guarda tus datos offline y los sincroniza automáticamente. Es como tener un "modo avión" que guarda todo y lo envía cuando vuelve la conexión.
