# Diagrama de Casos de Uso - Cajero

## Diagrama Mermaid

```mermaid
graph TB
    Cajero[💰 Cajero]
    
    %% Casos de uso principales
    IniciarSesion[Iniciar Sesión]
    GestionCompromisos[Gestión de Compromisos Económicos]
    GestionPagos[Gestión de Pagos]
    VerReportes[Ver Reportes]
    
    %% Casos de uso incluidos - Compromisos Económicos
    ConsultarEstadosEstudiantiles[Consultar Estados<br/>Estudiantiles]
    ConsultarEstadosCuenta[Consultar Estados<br/>de Cuenta]
    RegistrarIngresosAcademicos[Registrar Ingresos<br/>Académicos]
    
    %% Casos de uso incluidos - Gestión de Pagos
    RegistrarPago[Registrar Pago]
    ValidarPago[Validar Pago]
    AprobarPago[Aprobar Pago]
    AnularPago[Anular Pago]
    EmitirComprobante[Emitir Comprobante]
    ReenviarComprobante[Reenviar Comprobante]
    ConsultarPagos[Consultar Pagos]
    
    %% Casos de uso incluidos - Reportes
    VerReportesIngresos[Ver Reportes<br/>Ingresos Académicos]
    ExportarReportesIngresos[Exportar Reportes<br/>Ingresos Académicos]
    
    %% Casos de uso extendidos
    RecuperarContrasena[Recuperar Contraseña]
    
    %% Relaciones del actor
    Cajero --> IniciarSesion
    Cajero --> GestionCompromisos
    Cajero --> GestionPagos
    Cajero --> VerReportes
    
    %% Relaciones include - Compromisos Económicos
    GestionCompromisos -.->|<<include>>| ConsultarEstadosEstudiantiles
    GestionCompromisos -.->|<<include>>| ConsultarEstadosCuenta
    GestionCompromisos -.->|<<include>>| RegistrarIngresosAcademicos
    
    %% Relaciones include - Gestión de Pagos
    GestionPagos -.->|<<include>>| RegistrarPago
    GestionPagos -.->|<<include>>| ValidarPago
    GestionPagos -.->|<<include>>| AprobarPago
    GestionPagos -.->|<<include>>| AnularPago
    GestionPagos -.->|<<include>>| EmitirComprobante
    GestionPagos -.->|<<include>>| ReenviarComprobante
    GestionPagos -.->|<<include>>| ConsultarPagos
    
    %% Relaciones include - Reportes
    VerReportes -.->|<<include>>| VerReportesIngresos
    VerReportes -.->|<<include>>| ExportarReportesIngresos
    
    %% Relaciones extend
    IniciarSesion -.->|<<extend>>| RecuperarContrasena
    
    %% Estilos
    classDef actor fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef useCase fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef include fill:#fff9c4,stroke:#f9a825,stroke-width:1px
    classDef extend fill:#ffecb3,stroke:#f9a825,stroke-width:1px
    classDef restriccion fill:#ffcdd2,stroke:#c62828,stroke-width:1px,stroke-dasharray: 5 5
    
    class Cajero actor
    class IniciarSesion,GestionCompromisos,GestionPagos,VerReportes useCase
    class ConsultarEstadosEstudiantiles,ConsultarEstadosCuenta,RegistrarIngresosAcademicos,RegistrarPago,ValidarPago,AprobarPago,AnularPago,EmitirComprobante,ReenviarComprobante,ConsultarPagos,VerReportesIngresos,ExportarReportesIngresos include
    class RecuperarContrasena extend
```

## Versión Simplificada (Alternativa)

```mermaid
graph LR
    Cajero[💰 Cajero]
    
    Login[Iniciar Sesión]
    Compromisos[Gestión Compromisos]
    Pagos[Gestión Pagos]
    Reportes[Ver Reportes]
    
    EstadosEst[Consultar Estados<br/>Estudiantiles]
    EstadosCta[Consultar Estados<br/>de Cuenta]
    Ingresos[Registrar Ingresos]
    
    RegPago[Registrar Pago]
    ValPago[Validar Pago]
    AproPago[Aprobar Pago]
    AnulPago[Anular Pago]
    Comprobante[Emitir/Reenviar<br/>Comprobante]
    
    VerRep[Ver Reportes]
    Exportar[Exportar Reportes]
    
    Recuperar[Recuperar Contraseña]
    
    Cajero --> Login
    Cajero --> Compromisos
    Cajero --> Pagos
    Cajero --> Reportes
    
    Login -.->|<<extend>>| Recuperar
    
    Compromisos -.->|<<include>>| EstadosEst
    Compromisos -.->|<<include>>| EstadosCta
    Compromisos -.->|<<include>>| Ingresos
    
    Pagos -.->|<<include>>| RegPago
    Pagos -.->|<<include>>| ValPago
    Pagos -.->|<<include>>| AproPago
    Pagos -.->|<<include>>| AnulPago
    Pagos -.->|<<include>>| Comprobante
    
    Reportes -.->|<<include>>| VerRep
    Reportes -.->|<<include>>| Exportar
```

## Descripción de Casos de Uso

### Casos de Uso Principales

1. **Iniciar Sesión**
   - Permite al Cajero autenticarse en el sistema
   - **Extiende:** Recuperar Contraseña (opcional)

2. **Gestión de Compromisos Económicos**
   - Administración de compromisos y consultas relacionadas
   - **Incluye:**
     - Consultar Estados Estudiantiles
     - Consultar Estados de Cuenta
     - Registrar Ingresos Académicos

3. **Gestión de Pagos**
   - Control completo sobre operaciones de pago
   - **Incluye:**
     - Registrar Pago
     - Validar Pago
     - Aprobar Pago
     - Anular Pago (con restricción)
     - Emitir Comprobante
     - Reenviar Comprobante
     - Consultar Pagos

4. **Ver Reportes**
   - Visualización de reportes de ingresos
   - **Incluye:**
     - Ver Reportes Ingresos Académicos
     - Exportar Reportes Ingresos Académicos

### Casos de Uso Incluidos (Include)

**Gestión de Compromisos Económicos:**
- **Consultar Estados Estudiantiles:** Ver estados académicos de estudiantes
- **Consultar Estados de Cuenta:** Consultar información de cuentas de estudiantes
- **Registrar Ingresos Académicos:** Registrar ingresos relacionados con servicios académicos

**Gestión de Pagos:**
- **Registrar Pago:** Registrar nuevos pagos de estudiantes
- **Validar Pago:** Validar pagos registrados
- **Aprobar Pago:** Aprobar pagos validados
- **Anular Pago:** Anular pagos (requiere doble aprobación o Administrador)
- **Emitir Comprobante:** Generar comprobantes de pago
- **Reenviar Comprobante:** Reenviar comprobantes ya emitidos
- **Consultar Pagos:** Consultar historial y estado de pagos

**Reportes:**
- **Ver Reportes Ingresos Académicos:** Visualizar reportes de ingresos
- **Exportar Reportes Ingresos Académicos:** Exportar reportes en diferentes formatos

### Casos de Uso Extendidos (Extend)

- **Recuperar Contraseña:** Caso de uso opcional durante el inicio de sesión

## Restricciones (No mostradas en el diagrama)

El Cajero **NO puede:**
- ❌ Editar catálogo académico (bloques, niveles, cursos, becas, servicios)
- ❌ Cambiar becas de estudiantes (solo lectura)
- ⚠️ **Anulación de pagos:** Requiere doble aprobación o debe ser realizada por el Administrador

Estas restricciones se implementan a nivel de código y no aparecen como casos de uso en el diagrama, ya que representan funcionalidades a las que no tiene acceso o tienen limitaciones.
