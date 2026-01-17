# Sistema de Análisis Autónomo del Agente Inteligente

## 📋 Descripción

Este sistema permite al agente inteligente analizar datos de la base de datos de forma autónoma, detectar patrones, generar alertas y comunicarse automáticamente con tutores/padres y administradores.

## 🚀 Funcionalidades Implementadas

### 1. Detección y Alerta de Pagos Atrasados
- Detecta automáticamente estudiantes con pagos vencidos
- Clasifica la severidad (baja, media, alta, crítica) según días de vencimiento
- Envía notificaciones automáticas por WhatsApp a tutores/padres
- Genera alertas en el sistema para el administrador

### 2. Sugerencias Proactivas de Becas
- Identifica estudiantes con dificultades económicas
- Analiza porcentaje de morosidad y cantidad de pagos vencidos
- Sugiere porcentaje de beca apropiado (20%, 30% o 50%)
- Genera recomendaciones para el administrador

### 3. Recordatorios de Inscripción para Nuevo Año
- Detecta estudiantes que no han renovado su inscripción
- Calcula días restantes hasta el nuevo año académico
- Envía recordatorios automáticos por WhatsApp
- Clasifica recordatorios según urgencia

### 4. Análisis Predictivo de Deserción
- Calcula un score de riesgo (0-100) para cada estudiante
- Analiza múltiples factores:
  - Pagos vencidos
  - Sin inscripción futura
  - Días sin pago
  - Deuda acumulada
- Clasifica nivel de riesgo: bajo, medio, alto, crítico
- Genera recomendaciones específicas para cada caso

### 5. Generación Automática de Reportes Inteligentes
- Genera reportes diarios, semanales y mensuales
- Incluye estadísticas de:
  - Ingresos por forma de pago
  - Morosidad
  - Nuevos estudiantes
  - Nuevas inscripciones
  - Alertas pendientes
- Genera recomendaciones inteligentes basadas en los datos

## 📊 Tablas de Base de Datos

El sistema utiliza las siguientes tablas (crear con el script SQL proporcionado):

- `alertas_sistema`: Almacena todas las alertas generadas
- `sugerencias_becas`: Almacena sugerencias de becas para estudiantes
- `recordatorios_inscripcion`: Almacena recordatorios de renovación
- `analisis_desercion`: Almacena análisis de riesgo de deserción
- `reportes_automaticos`: Almacena reportes generados automáticamente
- `notificaciones_enviadas`: Registra todas las notificaciones enviadas

## 🔧 Instalación

### 1. Crear las tablas en la base de datos

```bash
mysql -u usuario -p nombre_base_datos < backend/scripts/crear_tablas_analisis_autonomo.sql
```

### 2. El sistema se inicializa automáticamente

Al iniciar el servidor backend, el job de análisis autónomo se inicia automáticamente y ejecuta análisis cada 6 horas.

## 📡 Endpoints API

Todos los endpoints requieren autenticación y permisos de Administrador o Director.

### Consultas

- `GET /api/analisis-autonomo/alertas` - Obtener alertas del sistema
- `GET /api/analisis-autonomo/sugerencias-becas` - Obtener sugerencias de becas
- `GET /api/analisis-autonomo/analisis-desercion` - Obtener análisis de deserción
- `GET /api/analisis-autonomo/recordatorios-inscripcion` - Obtener recordatorios
- `GET /api/analisis-autonomo/reportes` - Obtener reportes automáticos
- `GET /api/analisis-autonomo/estadisticas` - Obtener estadísticas generales
- `GET /api/analisis-autonomo/job/estado` - Obtener estado del job

### Acciones

- `POST /api/analisis-autonomo/ejecutar-analisis` - Ejecutar análisis completo manualmente
- `POST /api/analisis-autonomo/ejecutar-analisis/:tipo` - Ejecutar análisis específico
  - Tipos: `pagos-atrasados`, `sugerencias-becas`, `recordatorios-inscripcion`, `analisis-desercion`, `reporte`
- `PUT /api/analisis-autonomo/alertas/:id/resolver` - Marcar alerta como resuelta
- `PUT /api/analisis-autonomo/sugerencias-becas/:id/aplicar` - Aplicar sugerencia de beca

## 🔄 Ejecución Automática

El sistema ejecuta análisis automáticamente cada 6 horas. El job se inicia automáticamente al cargar el módulo.

### Ejecución Manual

Puedes ejecutar análisis manualmente desde el panel de administración o usando la API:

```bash
curl -X POST http://localhost:3001/api/analisis-autonomo/ejecutar-analisis \
  -H "Authorization: Bearer TU_TOKEN"
```

## 📱 Notificaciones Automáticas

El sistema envía notificaciones automáticas por WhatsApp cuando:

1. **Pagos Atrasados**: Un estudiante tiene pagos vencidos por más de 3 días
2. **Recordatorios de Inscripción**: Faltan 30, 15 o 7 días para el nuevo año académico

Las notificaciones se envían a:
- Teléfono del padre (si está registrado)
- Teléfono de la madre (si el padre no está disponible)

## 🎯 Acceso a Datos

El agente puede acceder a:

- **Datos de estudiantes**: Información general, contacto, estado
- **Preinscripciones**: Historial de preinscripciones (año actual y anterior)
- **Compromisos económicos**: Estado de compromisos, becas aplicadas
- **Pagos mensuales**: Estado de cada pago, fechas de vencimiento, montos
- **Pagos realizados**: Historial de pagos
- **Inscripciones**: Estado de inscripciones por año académico

## 🔍 Análisis de Patrones

El sistema analiza patrones como:

- **Morosidad recurrente**: Estudiantes con múltiples pagos vencidos
- **Tendencias de pago**: Patrones de cumplimiento de pagos
- **Riesgo de deserción**: Combinación de factores económicos y académicos
- **Efectividad de becas**: Impacto de becas en retención de estudiantes

## 📊 Reportes Inteligentes

Los reportes incluyen:

- Resumen de ingresos por período
- Análisis de morosidad
- Nuevos estudiantes e inscripciones
- Alertas pendientes por severidad
- Recomendaciones automáticas basadas en los datos

## ⚙️ Configuración

### Intervalo de Ejecución

Para cambiar el intervalo de ejecución automática, modifica `analisisAutonomoJob.js`:

```javascript
analisisJob.iniciar(6); // Cambiar 6 por el número de horas deseado
```

### Umbrales de Alerta

Los umbrales están configurados en `analisisAutonomo.js`:

- **Pagos atrasados críticos**: 7+ días
- **Pagos atrasados altos**: 3+ días
- **Riesgo de deserción crítico**: Score >= 70
- **Riesgo de deserción alto**: Score >= 50

## 🛠️ Mantenimiento

### Verificar Estado del Job

```bash
curl http://localhost:3001/api/analisis-autonomo/job/estado \
  -H "Authorization: Bearer TU_TOKEN"
```

### Ver Estadísticas

```bash
curl http://localhost:3001/api/analisis-autonomo/estadisticas \
  -H "Authorization: Bearer TU_TOKEN"
```

## 📝 Notas Importantes

1. **Índices de Base de Datos**: El sistema utiliza índices para optimizar las consultas. Asegúrate de que los índices estén creados.

2. **WhatsApp**: El sistema requiere que el servicio de WhatsApp esté activo y conectado para enviar notificaciones.

3. **Permisos**: Solo usuarios con rol de Administrador o Director pueden acceder a los endpoints.

4. **Rendimiento**: Los análisis se ejecutan en segundo plano y no bloquean otras operaciones.

5. **Logs**: El sistema genera logs detallados de todas las operaciones para facilitar el debugging.

## 🔐 Seguridad

- Todos los endpoints requieren autenticación JWT
- Solo Administradores y Directores pueden acceder
- Las notificaciones se registran en la base de datos
- Los datos sensibles se manejan de forma segura

## 🐛 Troubleshooting

### El job no se ejecuta automáticamente
- Verifica que el servidor esté iniciado
- Revisa los logs del servidor
- Verifica el estado del job con el endpoint `/job/estado`

### Las notificaciones no se envían
- Verifica que WhatsApp esté conectado
- Revisa que los estudiantes tengan teléfonos registrados
- Verifica los logs de errores

### Los análisis no encuentran datos
- Verifica que las tablas estén creadas correctamente
- Revisa que haya datos en las tablas relacionadas
- Verifica los índices de la base de datos

