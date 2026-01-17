# 🎯 Resumen Rápido: Prueba de Registro Offline

## 📍 Dónde Ver Todo

### **1. Ver que se Guardó en Cache:**
```
F12 → Application → IndexedDB → emi-offline-db → pending-requests
```
**Aquí verás el request guardado con todos los datos del estudiante**

### **2. Ver Mensajes de Sincronización:**
```
F12 → Console
```
**Aquí verás: "✅ Conexión restaurada" y "Sincronizando..."**

### **3. Ver Indicador Visual:**
```
Esquina inferior derecha de la pantalla
```
**Indicadores:**
- 🟡 Amarillo: "Sin conexión"
- 🔵 Azul: "X operación(es) pendiente(s)"
- 🔵 Azul con spinner: "Sincronizando..."

---

## 🚀 Pasos Rápidos

### **1. Preparar:**
- Abre F12 → Application → IndexedDB
- Abre F12 → Console
- Logueate en la app

### **2. Cortar Conexión:**
- F12 → Network → Activa checkbox "Offline" ✅
- O detén el backend (Ctrl+C en terminal)

### **3. Registrar Estudiante:**
- Llena el formulario
- Haz clic en "Guardar"
- Verás mensaje de éxito (aunque esté offline)

### **4. Verificar en IndexedDB:**
- F12 → Application → IndexedDB → emi-offline-db → pending-requests
- **Refresca** (clic derecho → Refresh)
- Deberías ver **1 registro** con los datos del estudiante

### **5. Restaurar Conexión:**
- F12 → Network → Desactiva "Offline"
- O inicia el backend nuevamente

### **6. Ver Sincronización:**
- En Console verás: "✅ Conexión restaurada"
- En IndexedDB, el registro **desaparece** (se sincronizó)
- En la esquina, verás "Sincronizando..." brevemente

### **7. Verificar Resultado:**
- Recarga la página (F5)
- El estudiante debería aparecer en la lista

---

## 🎬 Flujo Visual

```
1. Usuario llena formulario
   ↓
2. Usuario hace clic en "Guardar"
   ↓
3. Request falla (backend offline)
   ↓
4. Sistema guarda en IndexedDB
   📦 pending-requests: [request con datos del estudiante]
   ↓
5. Usuario ve: "Operación guardada, se sincronizará..."
   ↓
6. Backend vuelve online
   ↓
7. Sistema detecta conexión
   ↓
8. Sistema sincroniza automáticamente
   🔄 Console: "Sincronizando 1 requests..."
   ↓
9. Request se ejecuta exitosamente
   ✅ Console: "Request sincronizado exitosamente"
   ↓
10. Request se elimina de IndexedDB
    📦 pending-requests: [] (vacío)
    ↓
11. Usuario recarga página
    ↓
12. Estudiante aparece en la lista ✅
```

---

## 🔍 Qué Buscar en IndexedDB

Cuando veas el registro en `pending-requests`:

**Haz doble clic para ver:**
- `url`: `http://localhost:3001/api/estudiantes`
- `method`: `"POST"`
- `body`: `{ "nombre": "...", "apellido": "...", ... }` (todos los datos)
- `timestamp`: Cuándo se guardó
- `retries`: 0 (intentos de sincronización)

---

## ✅ Checklist

- [ ] Request visible en IndexedDB cuando está offline
- [ ] Mensaje de éxito aunque esté offline
- [ ] Sincronización automática cuando vuelve conexión
- [ ] Request desaparece de IndexedDB
- [ ] Estudiante aparece en lista después de recargar

---

## 🎯 Ubicación Exacta en DevTools

```
DevTools (F12)
│
├─ Application (pestaña)
│   └─ Storage (menú lateral izquierdo)
│       └─ IndexedDB
│           └─ emi-offline-db
│               └─ pending-requests
│                   └─ [Aquí están los requests guardados]
│
├─ Console (pestaña)
│   └─ [Aquí verás los mensajes de sincronización]
│
└─ Network (pestaña)
    └─ [Aquí puedes activar/desactivar "Offline"]
```

---

## 💡 Tips

1. **Refresca IndexedDB:** Clic derecho en `pending-requests` → "Refresh" para ver cambios
2. **Filtra en Network:** Filtra por "XHR" para ver solo requests de API
3. **Indicador visual:** Siempre mira la esquina inferior derecha para ver el estado
4. **Console limpia:** Puedes limpiar la consola (🚫) antes de empezar para ver mejor los mensajes

---

## 🐛 Si No Funciona

1. **No veo el request en IndexedDB:**
   - Refresca: clic derecho → "Refresh"
   - Verifica que sea POST/PUT/DELETE (GET no se guarda)
   - Revisa Console por errores

2. **No se sincroniza:**
   - Verifica que backend esté corriendo
   - Espera 1-2 segundos después de restaurar conexión
   - Haz clic en botón de sincronización manual (en el indicador)

3. **No veo el indicador:**
   - Asegúrate de estar autenticado
   - El indicador solo aparece cuando hay algo que mostrar

---

¡Listo! Ahora sabes exactamente dónde ver cada parte del proceso. 🚀
