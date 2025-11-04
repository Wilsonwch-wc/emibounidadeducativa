# Arquitectura de Microservicios - Sistema Educativo

## 📁 Estructura de Carpetas

Esta estructura organiza el backend siguiendo principios de microservicios para mejorar la **escalabilidad**, **mantenibilidad** y **flexibilidad** del sistema.

### 🎓 **microservices/academia/**
**Dominio**: Gestión académica y usuarios
- `Usuarios.js` - Gestión de usuarios, autenticación y roles
- `GestionAcademico.js` - Becas, niveles, cursos, bloques, servicios académicos

### 📝 **microservices/inscripciones/**
**Dominio**: Proceso de inscripciones y compromisos económicos
- `Estudiantes.js` - Gestión de estudiantes, inscripciones, pagos
- `comprobantesRoutes.js` - Generación y gestión de comprobantes firmados
- `comprobantes_firmados/` - Archivos PDF de comprobantes generados

### 🛒 **microservices/productos/**
**Dominio**: Gestión de productos e inventario
- `GestionProductos.js` - CRUD de productos, almacenes, movimientos
- `uploadRoutes.js` - Subida de archivos e imágenes de productos
- `uploads/` - Archivos subidos (imágenes de productos)

### 📱 **microservices/whatsapp/**
**Dominio**: Comunicación y notificaciones
- `whatsappRoutes.js` - Rutas principales de WhatsApp
- `whatsapp-ai-routes.js` - Integración con IA para respuestas automáticas
- `whatsappService.js` - Servicio principal de WhatsApp

### 🔧 **microservices/common/**
**Dominio**: Servicios compartidos y configuración
- `config.js` - Configuración de base de datos
- `ai-chatbot-service.js` - Servicio de IA para chatbot
- `qrGenerator.js` - Generación de códigos QR
- `test-connection.js` - Pruebas de conexión a BD
- `test-login.js` - Pruebas de autenticación
- `pdfs/` - Archivos PDF generados por el sistema

### 📊 **microservices/reports/**
**Dominio**: Reportes y análisis (futuro)
- *Pendiente de implementación*

## 🚀 Beneficios de esta Estructura

### ✅ **Escalabilidad**
- Cada microservicio puede escalarse independientemente
- Fácil agregar nuevos servicios sin afectar existentes
- Posibilidad de desplegar servicios en diferentes servidores

### ✅ **Mantenibilidad**
- Código organizado por dominio de negocio
- Responsabilidades claras y separadas
- Fácil localización de funcionalidades específicas

### ✅ **Flexibilidad**
- Desarrollo independiente por equipos
- Tecnologías específicas por servicio
- Actualizaciones sin afectar otros servicios

## 🔄 Flujo de Datos

```
Frontend → index.js → Microservicios específicos → Base de Datos
```

### Rutas Principales:
- `/api/usuarios` → academia/Usuarios.js
- `/api/estudiantes` → inscripciones/Estudiantes.js
- `/api/productos` → productos/GestionProductos.js
- `/api/whatsapp` → whatsapp/whatsappRoutes.js
- `/api/comprobantes` → inscripciones/comprobantesRoutes.js

## 📋 Próximos Pasos

1. **Separación de Bases de Datos**: Cada microservicio podría tener su propia BD
2. **API Gateway**: Implementar un gateway centralizado
3. **Comunicación entre Servicios**: Implementar comunicación asíncrona
4. **Monitoreo**: Agregar logging y métricas por servicio
5. **Despliegue**: Configurar CI/CD independiente por servicio

## 🛠️ Desarrollo

Para agregar nuevas funcionalidades:
1. Identificar el dominio de negocio correspondiente
2. Crear/modificar archivos en la carpeta del microservicio
3. Actualizar imports en `index.js` si es necesario
4. Mantener la separación de responsabilidades
