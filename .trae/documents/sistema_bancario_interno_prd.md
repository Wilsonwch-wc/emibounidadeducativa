# Sistema Bancario Interno - Unidad Educativa

## 1. Resumen del Proyecto

Sistema bancario interno para la gestión centralizada de ingresos y egresos de la unidad educativa, con cuentas separadas por tipo de ingreso y sistema formal de solicitudes de retiro con aprobación directorial.

**Objetivo**: Centralizar el control financiero institucional con separación de fondos por origen (académico vs comercial) y establecer un proceso formal de autorización para retiros de fondos.

**Valor del proyecto**: Transparencia financiera, control de gastos institucionales y trazabilidad completa de movimientos monetarios.

## 2. Funcionalidades Principales

### 2.1 Roles de Usuario

| Rol            | Método de Acceso        | Permisos Principales                                            |
| -------------- | ----------------------- | --------------------------------------------------------------- |
| Administradora | Credenciales existentes | Crear solicitudes de retiro, consultar saldos, generar reportes |
| Directora      | Credenciales existentes | Aprobar/rechazar solicitudes, consultar todos los movimientos   |
| Sistema        | Automático              | Registrar ingresos automáticamente desde ventas y pagos         |

### 2.2 Módulos del Sistema

Nuestro sistema bancario interno consiste de las siguientes páginas principales:
1. **Dashboard Bancario**: resumen de cuentas, saldos totales, movimientos recientes, gráficos de ingresos.
2. **Gestión de Cuentas**: listado de cuentas bancarias (académica y comercial), detalles de cada cuenta, historial de movimientos.
3. **Solicitudes de Retiro**: formulario de nueva solicitud, listado de solicitudes pendientes, aprobación/rechazo de solicitudes.
4. **Reportes Financieros**: reportes de ingresos por período, análisis de flujo de efectivo, exportación de datos.
5. **Configuración del Sistema**: gestión de tipos de pago, configuración de cuentas bancarias, parámetros del sistema.

### 2.3 Tipos de Pago Disponibles
El sistema maneja los siguientes tipos de pago, manteniendo consistencia con el sistema actual:
- **Efectivo**: Pagos en dinero físico
- **QR**: Pagos mediante código QR (billeteras digitales)
- **Transferencia**: Transferencias bancarias

Estos tipos de pago se aplicarán tanto para:
- **Ingresos automáticos**: Ventas de tienda y cuotas mensuales se registrarán automáticamente con su tipo de pago correspondiente
- **Solicitudes de retiro**: El administrador podrá especificar el método de retiro deseado (efectivo de caja, transferencia bancaria, etc.)

### 2.4 Detalles de Funcionalidades

| Página                   | Módulo                | Descripción de Funcionalidades                                                                             |
| ------------------------ | --------------------- | ---------------------------------------------------------------------------------------------------------- |
| Dashboard Bancario       | Resumen General       | Mostrar saldos actuales de cada cuenta, gráficos de ingresos vs egresos, alertas de solicitudes pendientes |
| Dashboard Bancario       | Movimientos Recientes | Listar últimos 10 movimientos por cuenta, filtros por fecha y tipo                                         |
| Gestión de Cuentas       | Cuenta Académica      | Visualizar ingresos de cuotas, material didáctico, becas. Calcular saldo disponible                        |
| Gestión de Cuentas       | Cuenta Comercial      | Mostrar ingresos de ventas de almacenes (uniformes, lácteos, materiales). Control de stock monetario       |
| Solicitudes de Retiro    | Crear Solicitud       | Formulario con campos: solicitante, monto, cuenta origen, destino, justificación, documentos adjuntos      |
| Solicitudes de Retiro    | Aprobar Solicitud     | Panel para directora con detalles completos, opción de aprobar/rechazar con comentarios                    |
| Solicitudes de Retiro    | Seguimiento           | Estado de solicitudes (pendiente, aprobada, rechazada, ejecutada), notificaciones automáticas              |
| Historial de Movimientos | Registro Completo     | Tabla con todos los movimientos, filtros avanzados, exportación a Excel/PDF                                |
| Reportes Financieros     | Estados Financieros   | Balance general, estado de resultados, flujo de caja por período                                           |

## 3. Flujo de Procesos

### 3.1 Flujo de Acumulación Automática de Fondos
1. **Ventas de Tienda**: Cada venta registrada en el sistema se acumula automáticamente en la cuenta "Comercial" con su tipo de pago correspondiente
2. **Pagos de Cuotas**: Cada pago de mensualidad se acumula automáticamente en la cuenta "Académica" con su tipo de pago correspondiente
3. **Registro de Movimientos**: Todos los ingresos se registran con fecha, monto, tipo de pago, y descripción detallada

### 3.2 Flujo de Solicitud de Retiro (Administrador)
1. El administrador accede al módulo de solicitudes de retiro
2. Completa el formulario especificando: monto, cuenta origen, tipo de retiro (efectivo/transferencia), justificación
3. El sistema genera automáticamente un PDF con los detalles de la solicitud
4. La solicitud queda en estado "Pendiente" esperando aprobación del director

### 3.3 Flujo de Aprobación (Director)
1. El director revisa las solicitudes pendientes en su panel
2. Puede aprobar o rechazar cada solicitud con comentarios
3. Si aprueba, puede subir el documento firmado escaneado
4. El sistema actualiza los saldos de las cuentas y registra el movimiento

### Flujo de Navegación del Sistema

```mermaid
graph TD
  A[Dashboard Bancario] --> B[Gestión de Cuentas]
  A --> C[Solicitudes de Retiro]
  A --> D[Reportes Financieros]
  C --> E[Nueva Solicitud]
  C --> F[Solicitudes Pendientes]
  E --> G[Formulario de Retiro]
  G --> H[PDF Generado]
  F --> I[Aprobación Director]
  I --> J[Documento Firmado]
  B --> K[Historial de Movimientos]
```

## 4. Diseño de Interfaz

### 4.1 Estilo de Diseño

* **Colores primarios**: #2c3e50 (azul oscuro), #3498db (azul claro)

* **Colores secundarios**: #27ae60 (verde para ingresos), #e74c3c (rojo para egresos)

* **Estilo de botones**: Redondeados con sombras suaves

* **Tipografía**: Roboto 14px para texto, 16px para títulos

* **Layout**: Diseño de tarjetas con navegación lateral

* **Iconos**: FontAwesome para consistencia visual

### 4.2 Diseño por Página

| Página                | Módulo               | Elementos de UI                                                                                |
| --------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Dashboard Bancario    | Panel Principal      | Tarjetas de saldo con iconos de banco, gráficos circulares para distribución, tabla responsiva |
| Gestión de Cuentas    | Detalles de Cuenta   | Encabezado con saldo destacado, timeline de movimientos, botones de acción primarios           |
| Solicitudes de Retiro | Formulario           | Campos organizados en secciones, validación en tiempo real, preview del PDF                    |
| Historial             | Tabla de Movimientos | DataTable con filtros avanzados, códigos de color por tipo, exportación con iconos             |

### 4.3 Responsividad

Diseño mobile-first con adaptación completa para tablets y escritorio. Navegación hamburguesa en móviles y menú lateral fijo en desktop.

## 5. Integraciones del Sistema

### 5.1 Integración con Módulos Existentes

* **Sistema de Ventas**: Los ingresos de tienda se registran automáticamente en Cuenta Comercial

* **Sistema de Cuotas**: Los pagos de mensualidades se registran en Cuenta Académica

* **Sistema de Usuarios**: Utiliza roles existentes para permisos de acceso

* **Sistema de Notificaciones**: Envío de alertas por email/WhatsApp para solicitudes

### 5.2 Generación de Documentos

* **PDFs de Solicitudes**: Formularios oficiales con logo institucional

* **Reportes Financieros**: Estados contables en formato profesional

* **Comprobantes de Egreso**: Documentos numerados para control interno

## 6. Seguridad y Auditoría

### 6.1 Control de Acceso

* Autenticación JWT existente

* Permisos granulares por funcionalidad

* Registro de todas las acciones de usuario

* Timeout de sesión para operaciones sensibles

### 6.2 Auditoría Financiera

* Log completo de todos los movimientos

* Trazabilidad de aprobaciones y rechazos

* Backup automático de datos financieros

* Reportes de auditoría para control interno

