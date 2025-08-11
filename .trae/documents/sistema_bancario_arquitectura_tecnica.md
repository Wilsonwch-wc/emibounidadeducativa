# Arquitectura Técnica - Sistema Bancario Interno

## 1. Arquitectura del Sistema

```mermaid
graph TD
    A[Frontend React] --> B[Backend Express.js]
    B --> C[Base de Datos MySQL]
    B --> D[Generador PDF]
    B --> E[Sistema de Notificaciones]
    B --> F[Módulo de Auditoría]
    
    subgraph "Capa de Presentación"
        A
    end
    
    subgraph "Capa de Lógica de Negocio"
        B
        D
        E
        F
    end
    
    subgraph "Capa de Datos"
        C
    end
    
    subgraph "Integraciones Existentes"
        G[Sistema de Ventas]
        H[Sistema de Cuotas]
        I[Sistema de Usuarios]
    end
    
    B --> G
    B --> H
    B --> I
```

## 2. Stack Tecnológico

* **Frontend**: React\@19.1.0 + React Router + Bootstrap + FontAwesome

* **Backend**: Express.js + Node.js + JWT + Multer

* **Base de Datos**: MySQL 8.0 con conexiones pool

* **Generación PDF**: PDFKit + jsPDF

* **Notificaciones**: WhatsApp Web.js + Email

* **Auditoría**: Logs estructurados + MySQL

## 3. Definición de Rutas

| Ruta                   | Propósito                                    |
| ---------------------- | -------------------------------------------- |
| /banco                 | Dashboard principal del sistema bancario     |
| /banco/cuentas         | Gestión y visualización de cuentas internas  |
| /banco/solicitudes     | Crear y gestionar solicitudes de retiro      |
| /banco/solicitudes/:id | Detalle y aprobación de solicitud específica |
| /banco/movimientos     | Historial completo de transacciones          |
| /banco/reportes        | Generación de reportes financieros           |
| /banco/auditoria       | Logs de auditoría para administradores       |

## 4. APIs del Sistema Bancario

### 4.1 APIs de Cuentas Bancarias

**Obtener resumen de cuentas bancarias**

```
GET /api/banco/cuentas
```

Request Headers:

| Parámetro     | Tipo   | Requerido | Descripción      |
| ------------- | ------ | --------- | ---------------- |
| Authorization | string | true      | Bearer token JWT |

Response:

| Parámetro                   | Tipo    | Descripción                                         |
| --------------------------- | ------- | --------------------------------------------------- |
| cuentas                     | array   | Lista de cuentas bancarias con saldos por tipo pago |
| saldo\_total\_efectivo      | decimal | Suma total de efectivo en todas las cuentas         |
| saldo\_total\_qr            | decimal | Suma total de QR en todas las cuentas               |
| saldo\_total\_transferencia | decimal | Suma total de transferencias en todas las cuentas   |

Ejemplo Response:

```json
{
  "cuentas": [
    {
      "id": 1,
      "nombre": "Cuenta Académica",
      "tipo": "academica",
      "saldo_efectivo": 15000.50,
      "saldo_qr": 8500.25,
      "saldo_transferencia": 12000.00,
      "saldo_total": 35500.75
    },
    {
      "id": 2,
      "nombre": "Cuenta Comercial",
      "tipo": "comercial",
      "saldo_efectivo": 5200.00,
      "saldo_qr": 3100.50,
      "saldo_transferencia": 1800.25,
      "saldo_total": 10100.75
    }
  ],
  "saldo_total_efectivo": 20200.50,
  "saldo_total_qr": 11600.75,
  "saldo_total_transferencia": 13800.25
}
```

**Registrar movimiento bancario**

```
POST /api/banco/movimientos
```

Request:

| Parámetro        | Tipo    | Requerido | Descripción                                        |
| ---------------- | ------- | --------- | -------------------------------------------------- |
| cuenta\_id       | integer | true      | ID de la cuenta bancaria                           |
| tipo             | string  | true      | 'ingreso' o 'egreso'                               |
| monto            | decimal | true      | Cantidad de dinero                                 |
| concepto         | string  | true      | Descripción del movimiento                         |
| referencia\_id   | integer | false     | ID de referencia (venta, pago, etc.)               |
| referencia\_tipo | string  | false     | Tipo de referencia ('venta', 'cuota', 'solicitud') |

### 4.2 APIs de Solicitudes de Retiro

**Crear solicitud de retiro**

```
POST /api/banco/solicitudes-retiro
```

Request:

| Parámetro          | Tipo    | Requerido | Descripción                                  |
| ------------------ | ------- | --------- | -------------------------------------------- |
| cuenta\_origen\_id | integer | true      | ID de la cuenta de origen                    |
| monto\_solicitado  | decimal | true      | Monto a retirar                              |
| tipo\_retiro       | string  | true      | Tipo de retiro: 'Efectivo' o 'Transferencia' |
| justificacion      | string  | true      | Justificación detallada del retiro           |

Ejemplo Request:

```json
{
  "cuenta_origen_id": 1,
  "monto_solicitado": 500.00,
  "tipo_retiro": "Efectivo",
  "justificacion": "Compra de material didáctico para el aula de matemáticas"
}
```

**Aprobar/Rechazar solicitud de retiro**

```
PUT /api/banco/solicitudes-retiro/:id/decision
```

Request:

| Parámetro    | Tipo   | Requerido | Descripción                              |
| ------------ | ------ | --------- | ---------------------------------------- |
| decision     | string | true      | 'aprobada' o 'rechazada'                 |
| comentarios  | string | false     | Comentarios de la decisión               |
| pdf\_firmado | file   | false     | Archivo PDF firmado (solo si se aprueba) |

**Obtener movimientos bancarios**

```
GET /api/banco/movimientos
```

Query Parameters:

| Parámetro        | Tipo    | Requerido | Descripción                                                 |
| ---------------- | ------- | --------- | ----------------------------------------------------------- |
| cuenta\_id       | integer | false     | Filtrar por cuenta específica                               |
| forma\_pago      | string  | false     | Filtrar por tipo de pago: 'Efectivo', 'QR', 'Transferencia' |
| fecha\_desde     | date    | false     | Fecha de inicio del rango                                   |
| fecha\_hasta     | date    | false     | Fecha de fin del rango                                      |
| tipo\_movimiento | string  | false     | 'ingreso' o 'egreso'                                        |

### 4.3 APIs de Reportes

**Generar reporte financiero**

```
GET /api/banco/reportes/financiero
```

Request Parameters:

| Parámetro     | Tipo    | Requerido | Descripción                             |
| ------------- | ------- | --------- | --------------------------------------- |
| fecha\_inicio | date    | true      | Fecha inicial del reporte               |
| fecha\_fin    | date    | true      | Fecha final del reporte                 |
| cuenta\_id    | integer | false     | ID de cuenta específica                 |
| tipo\_reporte | string  | true      | 'balance', 'flujo\_caja', 'movimientos' |

## 5. Arquitectura de Base de Datos

### 5.1 Diagrama de Entidades

```mermaid
erDiagram
    CUENTAS_BANCARIAS ||--o{ MOVIMIENTOS_BANCARIOS : tiene
    CUENTAS_BANCARIAS ||--o{ SOLICITUDES_RETIRO : origen
    USUARIOS ||--o{ SOLICITUDES_RETIRO : solicita
    USUARIOS ||--o{ SOLICITUDES_RETIRO : aprueba
    SOLICITUDES_RETIRO ||--o{ MOVIMIENTOS_BANCARIOS : genera
    MOVIMIENTOS_BANCARIOS ||--o{ AUDITORIA_BANCARIA : registra
    
    CUENTAS_BANCARIAS {
        int id PK
        string nombre
        string tipo
        decimal saldo_actual
        boolean activa
        datetime created_at
        datetime updated_at
    }
    
    MOVIMIENTOS_BANCARIOS {
        int id PK
        int cuenta_id FK
        string tipo
        decimal monto
        decimal saldo_anterior
        decimal saldo_nuevo
        string concepto
        string referencia_tipo
        int referencia_id
        int usuario_id FK
        datetime fecha_movimiento
        datetime created_at
    }
    
    SOLICITUDES_RETIRO {
        int id PK
        string numero_solicitud
        int solicitante_id FK
        int cuenta_origen_id FK
        decimal monto
        string destino
        text justificacion
        string estado
        int aprobador_id FK
        text comentarios_aprobacion
        string documento_firmado_url
        datetime fecha_solicitud
        datetime fecha_decision
        datetime created_at
        datetime updated_at
    }
    
    AUDITORIA_BANCARIA {
        int id PK
        int usuario_id FK
        string accion
        string tabla_afectada
        int registro_id
        json datos_anteriores
        json datos_nuevos
        string ip_address
        datetime created_at
    }
```

### 5.2 Scripts de Creación de Tablas

**Tabla: cuentas\_bancarias**

```sql
-- Crear tabla de cuentas bancarias
CREATE TABLE cuentas_bancarias (
    id INT(11) NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    tipo ENUM('academica', 'comercial') NOT NULL,
    saldo_efectivo DECIMAL(10,2) DEFAULT 0.00,
    saldo_qr DECIMAL(10,2) DEFAULT 0.00,
    saldo_transferencia DECIMAL(10,2) DEFAULT 0.00,
    saldo_total DECIMAL(10,2) GENERATED ALWAYS AS (saldo_efectivo + saldo_qr + saldo_transferencia) STORED,
    descripcion TEXT,
    estado ENUM('activa', 'inactiva') DEFAULT 'activa',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear índices
CREATE INDEX idx_cuentas_tipo ON cuentas_bancarias(tipo);
CREATE INDEX idx_cuentas_estado ON cuentas_bancarias(estado);

-- Datos iniciales
INSERT INTO cuentas_bancarias (nombre, tipo, descripcion) VALUES
('Cuenta Académica', 'academica', 'Ingresos por cuotas mensuales y material didáctico'),
('Cuenta Comercial', 'comercial', 'Ingresos por ventas de productos en la tienda');
```

**Tabla: movimientos\_bancarios**

```sql
-- Crear tabla de movimientos bancarios
CREATE TABLE movimientos_bancarios (
    id INT(11) NOT NULL AUTO_INCREMENT,
    cuenta_id INT(11) NOT NULL,
    tipo_movimiento ENUM('ingreso', 'egreso') NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    forma_pago ENUM('Efectivo', 'QR', 'Transferencia') NOT NULL,
    concepto VARCHAR(255) NOT NULL,
    descripcion TEXT,
    referencia_tabla VARCHAR(50), -- 'ingresos', 'solicitudes_retiro'
    referencia_id INT(11),
    usuario_registro VARCHAR(100),
    fecha_movimiento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (cuenta_id) REFERENCES cuentas_bancarias(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear índices
CREATE INDEX idx_movimientos_cuenta ON movimientos_bancarios(cuenta_id);
CREATE INDEX idx_movimientos_tipo ON movimientos_bancarios(tipo_movimiento);
CREATE INDEX idx_movimientos_forma_pago ON movimientos_bancarios(forma_pago);
CREATE INDEX idx_movimientos_fecha ON movimientos_bancarios(fecha_movimiento DESC);
CREATE INDEX idx_movimientos_referencia ON movimientos_bancarios(referencia_tabla, referencia_id);
```

**Tabla: solicitudes\_retiro**

```sql
-- Crear tabla de solicitudes de retiro
CREATE TABLE solicitudes_retiro (
    id INT(11) NOT NULL AUTO_INCREMENT,
    cuenta_origen_id INT(11) NOT NULL,
    monto_solicitado DECIMAL(10,2) NOT NULL,
    tipo_retiro ENUM('Efectivo', 'Transferencia') NOT NULL,
    justificacion TEXT NOT NULL,
    estado ENUM('pendiente', 'aprobada', 'rechazada', 'ejecutada') DEFAULT 'pendiente',
    solicitado_por VARCHAR(100) NOT NULL,
    fecha_solicitud TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    aprobado_por VARCHAR(100),
    fecha_aprobacion TIMESTAMP NULL,
    comentarios_aprobacion TEXT,
    pdf_original VARCHAR(255),
    pdf_firmado VARCHAR(255),
    fecha_subida_firmado TIMESTAMP NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (cuenta_origen_id) REFERENCES cuentas_bancarias(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Crear índices
CREATE INDEX idx_solicitudes_cuenta ON solicitudes_retiro(cuenta_origen_id);
CREATE INDEX idx_solicitudes_estado ON solicitudes_retiro(estado);
CREATE INDEX idx_solicitudes_fecha ON solicitudes_retiro(fecha_solicitud DESC);
CREATE INDEX idx_solicitudes_solicitante ON solicitudes_retiro(solicitado_por);
```

**Tabla: auditoria\_bancaria**

```sql
CREATE TABLE auditoria_bancaria (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    accion VARCHAR(50) NOT NULL, -- 'crear', 'actualizar', 'eliminar', 'aprobar'
    tabla_afectada VARCHAR(50) NOT NULL,
    registro_id INT NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_usuario_fecha (usuario_id, created_at),
    INDEX idx_tabla_registro (tabla_afectada, registro_id)
);
```

**Triggers para actualización automática de saldos**

```sql
-- Trigger para actualizar saldos después de insertar movimiento
DELIMITER //
CREATE TRIGGER actualizar_saldo_after_insert
AFTER INSERT ON movimientos_bancarios
FOR EACH ROW
BEGIN
    IF NEW.tipo_movimiento = 'ingreso' THEN
        CASE NEW.forma_pago
            WHEN 'Efectivo' THEN
                UPDATE cuentas_bancarias 
                SET saldo_efectivo = saldo_efectivo + NEW.monto 
                WHERE id = NEW.cuenta_id;
            WHEN 'QR' THEN
                UPDATE cuentas_bancarias 
                SET saldo_qr = saldo_qr + NEW.monto 
                WHERE id = NEW.cuenta_id;
            WHEN 'Transferencia' THEN
                UPDATE cuentas_bancarias 
                SET saldo_transferencia = saldo_transferencia + NEW.monto 
                WHERE id = NEW.cuenta_id;
        END CASE;
    ELSE
        CASE NEW.forma_pago
            WHEN 'Efectivo' THEN
                UPDATE cuentas_bancarias 
                SET saldo_efectivo = saldo_efectivo - NEW.monto 
                WHERE id = NEW.cuenta_id;
            WHEN 'QR' THEN
                UPDATE cuentas_bancarias 
                SET saldo_qr = saldo_qr - NEW.monto 
                WHERE id = NEW.cuenta_id;
            WHEN 'Transferencia' THEN
                UPDATE cuentas_bancarias 
                SET saldo_transferencia = saldo_transferencia - NEW.monto 
                WHERE id = NEW.cuenta_id;
        END CASE;
    END IF;
END//
DELIMITER ;
```

**Función para generar número de solicitud**

```sql
DELIMITER //

CREATE FUNCTION generar_numero_solicitud() RETURNS VARCHAR(20)
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE nuevo_numero VARCHAR(20);
    DECLARE contador INT;
    
    SELECT COUNT(*) + 1 INTO contador 
    FROM solicitudes_retiro 
    WHERE DATE(fecha_solicitud) = CURDATE();
    
    SET nuevo_numero = CONCAT('SR-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(contador, 3, '0'));
    
    RETURN nuevo_numero;
END//

DELIMITER ;
```

## 6. Integración con Sistema Existente

### 6.1 Acumulación Automática de Fondos

**Integración con Ventas de Tienda**

```sql
-- Trigger en tabla 'ingresos' para registrar automáticamente en sistema bancario
DELIMITER //
CREATE TRIGGER registrar_venta_en_banco
AFTER INSERT ON ingresos
FOR EACH ROW
BEGIN
    IF NEW.rubro = 'ventas_productos' THEN
        INSERT INTO movimientos_bancarios (
            cuenta_id, 
            tipo_movimiento, 
            monto, 
            forma_pago, 
            concepto, 
            descripcion,
            referencia_tabla,
            referencia_id,
            usuario_registro
        ) VALUES (
            2, -- ID de cuenta comercial
            'ingreso',
            NEW.monto,
            NEW.forma_pago,
            'Venta de productos',
            NEW.detalle,
            'ingresos',
            NEW.id,
            NEW.usuario_registro
        );
    END IF;
END//
DELIMITER ;
```

**Integración con Pagos de Cuotas**

```sql
-- Trigger en tabla 'ingresos' para pagos académicos
DELIMITER //
CREATE TRIGGER registrar_cuota_en_banco
AFTER INSERT ON ingresos
FOR EACH ROW
BEGIN
    IF NEW.rubro = 'cuotas_material' THEN
        INSERT INTO movimientos_bancarios (
            cuenta_id, 
            tipo_movimiento, 
            monto, 
            forma_pago, 
            concepto, 
            descripcion,
            referencia_tabla,
            referencia_id,
            usuario_registro
        ) VALUES (
            1, -- ID de cuenta académica
            'ingreso',
            NEW.monto,
            NEW.forma_pago,
            'Pago de cuotas/material',
            NEW.detalle,
            'ingresos',
            NEW.id,
            NEW.usuario_registro
        );
    END IF;
END//
DELIMITER ;
```

### 6.2 Arquitectura del Servidor

```mermaid
graph TD
  A[Frontend React] --> B[API Routes]
  B --> C[Middleware de Autenticación]
  C --> D[Controladores Bancarios]
  D --> E[Servicios de Negocio]
  E --> F[Repositorio de Datos]
  F --> G[(Base de Datos MySQL)]
  
  subgraph "Integración Automática"
    H[Trigger Ventas] --> I[Movimientos Bancarios]
    J[Trigger Cuotas] --> I
    K[Sistema Existente] --> H
    K --> J
  end
  
  subgraph "Servicios Externos"
    L[Generador PDF]
    M[Sistema de Archivos]
  end
  
  E --> L
  E --> M
  G --> I
```

## 7. Seguridad y Validaciones

### 7.1 Middleware de Autorización

```javascript
const authorizeBancoAccess = (requiredRole) => {
  return (req, res, next) => {
    const userRole = req.user.rol;
    
    if (requiredRole === 'director' && userRole !== 'director') {
      return res.status(403).json({ 
        ok: false, 
        message: 'Acceso denegado. Se requieren permisos de director.' 
      });
    }
    
    if (requiredRole === 'admin' && !['administrador', 'director'].includes(userRole)) {
      return res.status(403).json({ 
        ok: false, 
        message: 'Acceso denegado. Se requieren permisos administrativos.' 
      });
    }
    
    next();
  };
};
```

### 7.2 Validaciones de Negocio

```javascript
const validarSolicitudRetiro = async (solicitud) => {
  const { cuenta_origen_id, monto } = solicitud;
  
  // Verificar saldo suficiente
  const cuenta = await obtenerCuentaPorId(cuenta_origen_id);
  if (cuenta.saldo_actual < monto) {
    throw new Error('Saldo insuficiente en la cuenta seleccionada');
  }
  
  // Verificar límites de retiro
  const limiteMaximo = 10000; // Bs 10,000
  if (monto > limiteMaximo) {
    throw new Error(`El monto excede el límite máximo de retiro (Bs ${limiteMaximo})`);
  }
  
  return true;
};
```

