# 🔍 Dónde Verificar que el PWA Está Funcionando

## 📍 Ubicaciones Exactas en DevTools

### **1. Ver Requests Guardados en IndexedDB (Lo Más Importante)**

```
F12 → Application (pestaña)
  └─ Storage (menú lateral izquierdo)
      └─ IndexedDB
          └─ emi-offline-db
              └─ pending-requests
                  └─ [Aquí verás los requests guardados]
```

**Cómo verificar:**
1. Abre DevTools (F12)
2. Ve a la pestaña **"Application"**
3. En el menú lateral izquierdo, expande **"IndexedDB"**
4. Expande **"emi-offline-db"**
5. Haz clic en **"pending-requests"**
6. **Refresca** (clic derecho → "Refresh" o F5)
7. Deberías ver una tabla con los requests guardados

**Si está vacío:** No hay requests pendientes (todo está sincronizado o no se ha guardado nada offline)

**Si tiene registros:** Cada fila es un request guardado. Haz doble clic para ver los detalles (URL, método, body con los datos del estudiante, etc.)

---

### **2. Ver Mensajes en Consola**

```
F12 → Console (pestaña)
```

**Qué buscar:**
- ❌ **NO deberías ver:** Logs repetidos de "POST ... ERR_CONNECTION_REFUSED" (esto indica que algo está intentando hacer requests repetidamente)
- ✅ **SÍ deberías ver:** Solo errores normales del navegador cuando el backend está offline

---

### **3. Ver Indicador Visual**

```
Esquina inferior derecha de la pantalla
```

**Indicadores:**
- 🟡 **Amarillo:** "Sin conexión" o "Backend offline" - Aparece cuando:
  - El navegador está offline (Network → Offline activado), O
  - Hay requests pendientes en IndexedDB (aunque el navegador diga online)
- 🔵 **Azul:** "X operación(es) pendiente(s)" - Muestra cuántos requests están guardados
- 🔵 **Azul con spinner:** "Sincronizando..." - Cuando se están sincronizando los requests

---

### **4. Ver Requests en Network**

```
F12 → Network (pestaña)
```

**Qué buscar:**
- Cuando guardas offline: **NO deberías ver** el request POST (porque se guardó en IndexedDB)
- Cuando vuelve la conexión: **SÍ deberías ver** el request POST ejecutándose (sincronización)

---

## ⚠️ Problema: Errores Repetidos en Consola

### **¿Por qué aparece "POST ... ERR_CONNECTION_REFUSED" repetidamente?**

Esto puede pasar por varias razones:

1. **El componente se está re-renderizando** y volviendo a intentar el POST
2. **Hay un useEffect o listener** que está causando múltiples intentos
3. **El flag `allowSubmit` no se está reseteando correctamente**

### **Solución Implementada:**

He agregado:
- ✅ Flag `isSubmitting` para prevenir múltiples submits simultáneos
- ✅ Reset inmediato de `allowSubmit` antes de hacer el request
- ✅ Mejor detección de errores de conexión
- ✅ Manejo correcto de respuestas offline (status 202)

### **Cómo Verificar que Funciona:**

1. **Abre IndexedDB** (como se explicó arriba)
2. **Detén el backend** (Ctrl+C en la terminal)
3. **Registra un estudiante**
4. **Verifica en IndexedDB:**
   - Deberías ver **1 registro** en `pending-requests`
   - Haz doble clic para ver los datos del estudiante
5. **En la consola:**
   - Puede aparecer **1 error** de conexión (normal)
   - **NO debería aparecer** repetidamente
6. **Levanta el backend**
7. **Espera 1-2 segundos**
8. **Verifica en IndexedDB:**
   - El registro debería **desaparecer** (se sincronizó)
9. **Recarga la página**
10. **El estudiante debería aparecer en la lista**

---

## 🐛 Si Sigue Apareciendo el Error Repetidamente

### **Posibles Causas:**

1. **El componente se está re-renderizando:**
   - Verifica si hay `useEffect` que dependa de `formData` o `allowSubmit`
   - Revisa si hay listeners que se ejecuten múltiples veces

2. **El modal no se está cerrando:**
   - Verifica que `cerrarModal()` se esté llamando correctamente
   - Asegúrate de que `isSubmitting` se resetee al cerrar

3. **Hay múltiples instancias del componente:**
   - Verifica que no haya duplicados en el DOM

### **Debug Rápido:**

Agrega esto temporalmente en `ListaInscriptos.jsx` línea 590:

```javascript
if (currentStep === 3 && allowSubmit && !isSubmitting) {
  console.log('🔵 Intentando submit - allowSubmit:', allowSubmit, 'isSubmitting:', isSubmitting);
  // ... resto del código
}
```

Esto te dirá cuántas veces se está intentando hacer el submit.

---

## ✅ Checklist de Verificación

Marca cada paso:

- [ ] IndexedDB visible en DevTools → Application
- [ ] Al guardar offline, aparece 1 registro en `pending-requests`
- [ ] El registro tiene los datos correctos del estudiante
- [ ] Al levantar backend, el registro desaparece de IndexedDB
- [ ] El estudiante aparece en la lista después de recargar
- [ ] **NO hay errores repetidos** en consola (solo 1 error inicial es normal)
- [ ] El indicador visual aparece cuando hay requests pendientes

---

## 📊 Resumen: Dónde Ver Cada Cosa

| Qué Verificar | Dónde | Qué Buscar |
|--------------|-------|------------|
| **Requests guardados** | DevTools → Application → IndexedDB → emi-offline-db → pending-requests | Tabla con registros |
| **Mensajes de sync** | DevTools → Console | "Sincronizando..." (si está habilitado en desarrollo) |
| **Indicador visual** | Esquina inferior derecha | Alertas amarillas/azules |
| **Requests ejecutándose** | DevTools → Network | POST requests cuando se sincronizan |
| **Errores repetidos** | DevTools → Console | NO deberían aparecer repetidamente |

---

## 🎯 Prueba Rápida

1. **Abre:** F12 → Application → IndexedDB → emi-offline-db → pending-requests
2. **Detén backend:** Ctrl+C en terminal
3. **Registra estudiante:** Llena formulario y guarda
4. **Verifica IndexedDB:** Deberías ver 1 registro
5. **Levanta backend:** Inicia el servidor
6. **Espera 2 segundos**
7. **Verifica IndexedDB:** El registro debería desaparecer
8. **Recarga página:** El estudiante debería aparecer

Si todo esto funciona, **el PWA está funcionando correctamente**. ✅

Los errores en consola son normales cuando el backend está offline, pero **NO deberían aparecer repetidamente** después de que se guarda en IndexedDB.
