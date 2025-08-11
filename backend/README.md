# Backend - Sistema Unidad Educativa

## 🚀 Comandos Disponibles

### 📋 Verificación de Conexión (Sin iniciar servidor)

```bash
# Opción 1: Script dedicado de prueba (MÁS DETALLADO)
npm test
# o
npm run test-db
# o
node test-connection.js

# Opción 2: Verificación rápida con index.js
npm run test-connection
# o
npm run check
# o
node index.js --test-connection
# o
node index.js -t
```

### 🌐 Iniciar Servidor

```bash
# Desarrollo (con nodemon - reinicio automático)
npm run dev

# Producción
npm start
# o
npm run start:prod
# o
node index.js
```

## 🔍 Diferencias entre los Comandos de Verificación

### `npm test` (Recomendado para diagnóstico)
- ✅ Verificación completa y detallada
- ✅ Información del servidor MySQL
- ✅ Lista de tablas disponibles
- ✅ Diagnósticos específicos por tipo de error
- ✅ Sugerencias de solución
- ❌ NO inicia el servidor

### `npm run test-connection`
- ✅ Verificación rápida
- ✅ Usa la misma función que el servidor
- ✅ Consistente con el comportamiento del servidor
- ❌ NO inicia el servidor

## 🛠️ Configuración

### Variables de Entorno (.env)
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=bd_sinai
DB_PORT=3306
JWT_SECRET=tu_clave_secreta
PORT=3001
```

## 📊 Flujo Recomendado para Producción

### 1. Verificar Conexión Antes del Despliegue
```bash
npm test
```

### 2. Si la verificación es exitosa, iniciar servidor
```bash
npm run start:prod
```

### 3. Verificar que el servidor esté funcionando
```bash
curl http://localhost:3001/api/ping
```

## 🚨 Comportamiento en Caso de Errores

### ❌ Si MySQL no está disponible:
- **Verificación**: Termina con código de error 1
- **Servidor**: NO se inicia, proceso termina

### ❌ Si hay problemas de credenciales:
- **Verificación**: Muestra diagnóstico detallado
- **Servidor**: NO se inicia, proceso termina

### ❌ Si la base de datos no existe:
- **Verificación**: Sugiere crear la BD
- **Servidor**: NO se inicia, proceso termina

## 🔧 Scripts de CI/CD

### Ejemplo para Docker o scripts de despliegue:
```bash
# Verificar conexión antes de iniciar
npm test
if [ $? -eq 0 ]; then
    echo "✅ Base de datos disponible, iniciando servidor..."
    npm start
else
    echo "❌ Error de conexión, no se puede iniciar el servidor"
    exit 1
fi
```

## 📝 Logs del Servidor

### Inicio Exitoso:
```
🎉 ¡SERVIDOR INICIADO EXITOSAMENTE!
═══════════════════════════════════════
🌐 Servidor backend escuchando en puerto: 3001
📍 URL local: http://localhost:3001
🔗 Health Check: http://localhost:3001/api/ping
📊 Base de datos: Conectada y verificada
═══════════════════════════════════════
```

### Error de Conexión:
```
❌ FALLO CRÍTICO: No se puede iniciar el servidor sin conexión a la base de datos
   📋 Checklist de verificación:
   1. ¿Está XAMPP ejecutándose?
   2. ¿Está el servicio MySQL activo en XAMPP?
   3. ¿Son correctas las credenciales en el archivo .env?
   4. ¿Existe la base de datos especificada?

🛑 DETENIENDO PROCESO DEL SERVIDOR...
```

## 🔗 Endpoints Principales

- `GET /api/ping` - Health check y estado del sistema
- `POST /api/auth/login` - Autenticación
- `GET /api/estudiantes` - Gestión de estudiantes
- `GET /api/becas` - Gestión académica

## 🏗️ Arquitectura Modular

- `index.js` - Servidor principal y configuración
- `Estudiantes.js` - Gestión de estudiantes y pagos
- `GestionAcademico.js` - Becas, niveles, cursos
- `Usuarios.js` - Autenticación y usuarios
- `GestionProductos.js` - Productos y ventas