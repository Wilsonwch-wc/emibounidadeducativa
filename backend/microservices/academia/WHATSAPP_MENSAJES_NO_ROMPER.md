# WhatsApp: recepción y respuesta de mensajes — NO MODIFICAR

Este documento describe los cambios que corrigieron los fallos para que el agente **reciba y responda** mensajes de WhatsApp correctamente. **No tocar** estas partes del código sin entender por qué existen; de lo contrario se puede volver a quebrar la funcionalidad.

---

## 1. Problema que se tenía

- Los mensajes entrantes no llegaban al handler: no había logs y el agente no respondía.
- Solo funcionaba el chat del panel admin (HTTP), no los mensajes de WhatsApp.
- Al reiniciar el servidor sí se respondían mensajes (vía poll de unread), pero con el servidor ya corriendo no se procesaban los nuevos.
- Se respondía a mensajes viejos (anteriores al arranque del servidor).
- Respuesta lenta por poll cada 60 s.

---

## 2. Soluciones implementadas (mantener)

### 2.1 Normalización segura de `from` / `author` (`toIdString`)

**Qué:** `message._data.from`, `message._data.author` y a veces `message.from` / `message.author` pueden ser **objetos** `{ user, _serialized }`, no solo strings. Llamar `.split()` o `.includes()` directamente provoca `TypeError: ... is not a function`.

**Dónde:** Helper `toIdString(val)` y uso de `fromMsg` en todo el handler.

**Regla:**  
- Usar siempre `toIdString(...)` antes de `.split('@')` o `.includes(...)` sobre `_data.from`, `_data.author`, `message.author`.  
- Definir `fromMsg` al inicio del handler y usarlo en filtros, resolución LID, Store, fallbacks y `enviarMensajeSeguro` (vía `chatId` seguro).

**No:** Hacer `message._data.from.split('@')` ni `message.author.includes('lid')` sin comprobar tipo / normalizar.

---

### 2.2 Filtro de mensajes anteriores al inicio del servidor

**Qué:** Solo se responden mensajes que llegan **después** de que el servidor esté listo. Los mensajes viejos (anteriores al arranque) se ignoran.

**Dónde:**  
- `serverStartTime = Date.now()` cuando se marca "ready" (eventos `ready` y `authenticated` → CONNECTED, y flujo "sin QR").  
- En el handler: si `message.timestamp != null` y `message.timestamp * 1000 < this.serverStartTime` → **return** (no procesar, no responder).  
- En `procesarChatsUnread` y en el listener `unread_count`: solo procesar mensajes con `timestamp >= serverStartTime`.

**Regla:**  
- No eliminar el chequeo por `timestamp` vs `serverStartTime`.  
- No usar `Date.now() - graceMs` para el cutoff; se usa `Date.now()` en el momento de "ready".

**No:** Volver a "procesar todos los mensajes" sin filtro de tiempo; se volvería a responder mensajes viejos.

---

### 2.3 Listeners `message` + `message_create` + `unread_count`

**Qué:**  
- Se escuchan **message** y **message_create** (el mismo `handlerMensaje`).  
- Además, **unread_count**: cuando cambia el contador de no leídos, se hace `fetch` de los últimos mensajes del chat y se pasan al mismo handler (respetando filtros y cutoff).

**Regla:**  
- Mantener los tres listeners.  
- En `unread_count`, seguir filtrando por `timestamp >= serverStartTime`, `fromMe`, status y grupos.

**No:** Quitar `message_create` o `unread_count`; en muchos casos los mensajes solo llegan por uno de estos canales.

---

### 2.4 Poll periódico de unread cada 10 s

**Qué:** `setInterval` cada **10 segundos** que llama a `procesarChatsUnread()` (chats con unread → fetch últimos mensajes → handler, solo si `timestamp >= serverStartTime`).

**Dónde:** `startPeriodicUnreadPoll()`, invocada al quedar "ready" junto con el poll inicial.

**Regla:**  
- Mantener el poll periódico.  
- Mantener el intervalo en **10 s** (no subir a 60 s ni quitarlo).  
- En el poll, **no** procesar mensajes con `timestamp < serverStartTime`.

**No:** Eliminar el poll o ponerlo solo cada 60+ s; se pierde el respaldo cuando `message` / `message_create` no disparan.

---

### 2.5 Poll inicial a los 8 s de "ready"

**Qué:** Una sola ejecución de `runUnreadPoll` ~8 s después de "ready", más arranque del poll periódico.

**Regla:**  
- Mantener el poll inicial.  
- Que use la misma lógica de `procesarChatsUnread` (incluyendo cutoff por `serverStartTime`).

---

### 2.6 Ignorar `e2e_notification`

**Qué:** Los mensajes con `message.type === 'e2e_notification'` no tienen cuerpo útil; se ignoran.

**Regla:** Conservar el `if (message.type === 'e2e_notification') return;` en el handler.

---

### 2.7 `chatId` seguro en `enviarMensajeSeguro`

**Qué:** `message.from` puede ser objeto. Se deriva `chatId` de forma segura (`_serialized` / `user`) antes de `sendMessage`.

**Regla:** No usar `message.from` directo como `chatId` sin comprobar tipo; conservar la derivación segura.

---

### 2.8 Limpieza del intervalo al desconectar

**Qué:** En `disconnected` y al reiniciar en `initialize`, se hace `clearInterval` del poll periódico y se pone `_unreadPollInterval = null`.

**Regla:** No dejar el intervalo activo tras desconexión o reinicio.

---

## 3. Archivos implicados

- `backend/microservices/academia/whatsappService.js`: handler, `toIdString`, `fromMsg`, `serverStartTime`, listeners, `procesarChatsUnread`, `runUnreadPoll`, `startPeriodicUnreadPoll`, `enviarMensajeSeguro`, eventos `ready` / `authenticated` / `disconnected`, flujo "sin QR".

---

## 4. Checklist antes de tocar WhatsApp/mensajes

- [ ] ¿Se usa `toIdString` / `fromMsg` para todo acceso a `from` / `author` que luego se usa con `.split` o `.includes`?
- [ ] ¿Se mantiene el filtro `timestamp < serverStartTime` → no procesar?
- [ ] ¿Siguen registrados `message`, `message_create` y `unread_count`?
- [ ] ¿El poll periódico sigue en 10 s y con cutoff por `serverStartTime`?
- [ ] ¿`enviarMensajeSeguro` sigue derivando `chatId` de forma segura?
- [ ] ¿Se limpia el intervalo del poll en `disconnected` y al reiniciar?

Si algo de esto se quita o se cambia sin tener en cuenta este documento, es muy probable que vuelvan a fallar la recepción y las respuestas por WhatsApp.
