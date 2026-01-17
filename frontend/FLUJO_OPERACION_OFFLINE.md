# Flujo de una Operación Offline

## Diagrama Mermaid

```mermaid
flowchart TD
    A[Usuario realiza acción<br/>Ej: Registrar Pago/Estudiante] --> B{¿Hay conexión<br/>a Internet?}
    
    B -->|Sí - Online| C[Enviar request al Backend]
    C --> D{¿Backend<br/>responde?}
    
    D -->|Sí - OK| E[✅ Operación exitosa<br/>Mostrar confirmación]
    D -->|No - Error| F[Guardar en IndexedDB<br/>pending-requests]
    
    B -->|No - Offline| F
    
    F --> G[💾 Datos guardados localmente<br/>Status: 202 Accepted]
    G --> H[Mostrar mensaje al usuario:<br/>'Datos guardados offline<br/>Se sincronizarán automáticamente']
    
    H --> I[Usuario continúa trabajando<br/>Puede hacer más operaciones]
    
    I --> J{¿Se restablece<br/>la conexión?}
    
    J -->|No| K[Operaciones siguen<br/>guardándose offline]
    K --> J
    
    J -->|Sí| L[🔄 Sincronización automática<br/>syncPendingRequests]
    
    L --> M[Leer todas las operaciones<br/>pendientes de IndexedDB]
    M --> N[Procesar cada operación<br/>en orden cronológico]
    
    N --> O[Enviar request al Backend]
    O --> P{¿Backend<br/>responde OK?}
    
    P -->|Sí| Q[✅ Operación sincronizada<br/>Eliminar de IndexedDB]
    P -->|No| R[⚠️ Error en sincronización<br/>Mantener en IndexedDB<br/>Reintentar más tarde]
    
    Q --> S{¿Hay más<br/>operaciones pendientes?}
    R --> S
    
    S -->|Sí| N
    S -->|No| T[✅ Todas las operaciones<br/>sincronizadas]
    
    T --> U[Notificar al usuario:<br/>'Todas las operaciones<br/>se registraron correctamente']
    
    style A fill:#e1f5ff
    style E fill:#d4edda
    style G fill:#fff3cd
    style H fill:#fff3cd
    style L fill:#cfe2ff
    style Q fill:#d4edda
    style R fill:#f8d7da
    style T fill:#d4edda
    style U fill:#d4edda
```

## Flujo Detallado Paso a Paso

### 1. **Usuario Realiza una Acción**
- Ejemplo: Registrar un pago, crear un estudiante, hacer una preinscripción
- El usuario completa el formulario y hace clic en "Guardar"

### 2. **Verificación de Conexión**
- El sistema verifica si hay conexión a Internet (`navigator.onLine`)
- También intenta conectar con el backend

### 3. **Caso A: Sistema Online y Backend Disponible**
- ✅ La operación se envía directamente al backend
- ✅ Se recibe confirmación inmediata
- ✅ Se muestra mensaje de éxito al usuario

### 4. **Caso B: Sistema Offline o Backend No Disponible**
- 💾 La operación se guarda en **IndexedDB** (base de datos local)
- 📝 Se almacena en la tabla `pending-requests` con:
  - URL del endpoint
  - Método HTTP (POST, PUT, DELETE)
  - Datos del formulario
  - Timestamp de creación
- ✅ Se devuelve al usuario un **status 202 Accepted** con mensaje:
  > "Datos guardados offline. Se sincronizarán automáticamente cuando vuelva la conexión"

### 5. **Usuario Continúa Trabajando**
- El usuario puede seguir realizando más operaciones
- Todas se guardan en IndexedDB mientras esté offline
- Puede ver las operaciones pendientes en el modal "Ver operaciones pendientes"

### 6. **Detección de Reconexión**
- El sistema monitorea constantemente la conexión
- Cuando detecta que hay Internet, inicia la sincronización automática

### 7. **Sincronización Automática**
- 🔄 Se ejecuta `syncPendingRequests()`
- 📋 Lee todas las operaciones pendientes de IndexedDB
- ⏱️ Las procesa en orden cronológico (más antiguas primero)

### 8. **Procesamiento de Cada Operación**
- Para cada operación pendiente:
  - Se envía el request al backend
  - Si el backend responde OK:
    - ✅ Se elimina de IndexedDB
    - ✅ Se marca como sincronizada
  - Si el backend no responde:
    - ⚠️ Se mantiene en IndexedDB
    - ⚠️ Se reintentará en el próximo ciclo de sincronización

### 9. **Confirmación Final**
- Cuando todas las operaciones se sincronizan:
  - ✅ Se muestra notificación al usuario
  - ✅ El contador de operaciones pendientes vuelve a 0

## Ejemplo Práctico

### Escenario: Registro de Pago Offline

```
1. Usuario selecciona estudiante y mes de pago
2. Usuario hace clic en "Registrar Pago"
3. Sistema detecta: Backend offline ❌
4. Sistema guarda en IndexedDB:
   {
     url: "/api/pagos",
     method: "POST",
     body: { estudiante_id: 1, mes: "enero", monto: 100 },
     timestamp: "2025-01-15T10:30:00Z"
   }
5. Usuario ve mensaje: "Pago guardado offline ✅"
6. Usuario puede seguir trabajando normalmente
7. Backend vuelve a estar online
8. Sistema detecta conexión y sincroniza automáticamente
9. Pago se registra en el backend
10. Sistema elimina de IndexedDB
11. Usuario ve: "Todas las operaciones sincronizadas ✅"
```

## Componentes Involucrados

- **`offlineFetch.js`**: Intercepta todas las peticiones fetch y maneja el guardado offline
- **`offlineStorage.js`**: Gestiona IndexedDB (guardar, leer, eliminar operaciones pendientes)
- **`useOfflineSync.js`**: Hook que monitorea la conexión y sincroniza automáticamente
- **`PendingRequestsModal.jsx`**: Muestra las operaciones pendientes al usuario

## Ventajas de este Flujo

✅ **Sin pérdida de datos**: Todo se guarda localmente
✅ **Transparente para el usuario**: Funciona automáticamente
✅ **Sincronización automática**: No requiere intervención manual
✅ **Orden cronológico**: Las operaciones se procesan en el orden correcto
✅ **Resiliente**: Si una operación falla, se reintenta más tarde
