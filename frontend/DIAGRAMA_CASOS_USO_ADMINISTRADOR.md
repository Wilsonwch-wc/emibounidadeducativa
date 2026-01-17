# Diagrama de Casos de Uso - Administrador

## Diagrama Mermaid

```mermaid
graph TB
    Administrador[👑 Administrador]
    
    %% Casos de uso principales
    IniciarSesion[Iniciar Sesión]
    GestionUsuarios[Gestión de Usuarios]
    GestionEstudiantes[Gestión de Estudiantes]
    GestionInscripciones[Gestión de Inscripciones]
    GestionCompromisos[Gestión de Compromisos Económicos]
    GestionPagos[Gestión de Pagos]
    MantenimientoSistema[Mantenimiento del Sistema]
    VerReportes[Ver Reportes]
    
    %% Casos de uso incluidos - Gestión de Usuarios
    CrearUsuario[Crear Usuario]
    ActualizarUsuario[Actualizar Usuario]
    EliminarUsuario[Eliminar Usuario]
    GestionRoles[Gestionar Roles]
    CambiarContrasena[Cambiar Contraseñas]
    
    %% Casos de uso incluidos - Gestión de Estudiantes
    CrearEstudiante[Crear Estudiante]
    ActualizarEstudiante[Actualizar Estudiante]
    BuscarEstudiante[Buscar Estudiante]
    ListarEstudiantes[Listar Estudiantes]
    EliminarEstudiante[Eliminar Estudiante]
    
    %% Casos de uso incluidos - Gestión de Inscripciones
    CrearInscripcion[Crear Inscripción]
    ActualizarInscripcion[Actualizar Inscripción]
    EliminarInscripcion[Eliminar Inscripción]
    ConsultarInscripciones[Consultar Inscripciones]
    
    %% Casos de uso incluidos - Gestión de Compromisos
    CrearCompromiso[Crear Compromiso]
    ActualizarCompromiso[Actualizar Compromiso]
    EliminarCompromiso[Eliminar Compromiso]
    ConsultarCompromisos[Consultar Compromisos]
    
    %% Casos de uso incluidos - Gestión de Pagos
    RegistrarPago[Registrar Pago]
    ValidarPago[Validar Pago]
    AprobarPago[Aprobar Pago]
    AnularPago[Anular Pago]
    EmitirComprobante[Emitir Comprobante]
    ConsultarPagos[Consultar Pagos]
    
    %% Casos de uso incluidos - Mantenimiento
    LimpiarDatos[Limpiar Datos]
    TareasCriticas[Tareas Críticas]
    Cierres[Cierres]
    
    %% Casos de uso incluidos - Reportes
    VerReportesCompletos[Ver Reportes Completos]
    ExportarReportes[Exportar Reportes]
    
    %% Casos de uso extendidos
    RecuperarContrasena[Recuperar Contraseña]
    
    %% Relaciones del actor
    Administrador --> IniciarSesion
    Administrador --> GestionUsuarios
    Administrador --> GestionEstudiantes
    Administrador --> GestionInscripciones
    Administrador --> GestionCompromisos
    Administrador --> GestionPagos
    Administrador --> MantenimientoSistema
    Administrador --> VerReportes
    
    %% Relaciones include - Gestión de Usuarios
    GestionUsuarios -.->|<<include>>| CrearUsuario
    GestionUsuarios -.->|<<include>>| ActualizarUsuario
    GestionUsuarios -.->|<<include>>| EliminarUsuario
    GestionUsuarios -.->|<<include>>| GestionRoles
    GestionUsuarios -.->|<<include>>| CambiarContrasena
    
    %% Relaciones include - Gestión de Estudiantes
    GestionEstudiantes -.->|<<include>>| CrearEstudiante
    GestionEstudiantes -.->|<<include>>| ActualizarEstudiante
    GestionEstudiantes -.->|<<include>>| BuscarEstudiante
    GestionEstudiantes -.->|<<include>>| ListarEstudiantes
    GestionEstudiantes -.->|<<include>>| EliminarEstudiante
    
    %% Relaciones include - Gestión de Inscripciones
    GestionInscripciones -.->|<<include>>| CrearInscripcion
    GestionInscripciones -.->|<<include>>| ActualizarInscripcion
    GestionInscripciones -.->|<<include>>| EliminarInscripcion
    GestionInscripciones -.->|<<include>>| ConsultarInscripciones
    
    %% Relaciones include - Gestión de Compromisos
    GestionCompromisos -.->|<<include>>| CrearCompromiso
    GestionCompromisos -.->|<<include>>| ActualizarCompromiso
    GestionCompromisos -.->|<<include>>| EliminarCompromiso
    GestionCompromisos -.->|<<include>>| ConsultarCompromisos
    
    %% Relaciones include - Gestión de Pagos
    GestionPagos -.->|<<include>>| RegistrarPago
    GestionPagos -.->|<<include>>| ValidarPago
    GestionPagos -.->|<<include>>| AprobarPago
    GestionPagos -.->|<<include>>| AnularPago
    GestionPagos -.->|<<include>>| EmitirComprobante
    GestionPagos -.->|<<include>>| ConsultarPagos
    
    %% Relaciones include - Mantenimiento
    MantenimientoSistema -.->|<<include>>| LimpiarDatos
    MantenimientoSistema -.->|<<include>>| TareasCriticas
    MantenimientoSistema -.->|<<include>>| Cierres
    
    %% Relaciones include - Reportes
    VerReportes -.->|<<include>>| VerReportesCompletos
    VerReportes -.->|<<include>>| ExportarReportes
    
    %% Relaciones extend
    IniciarSesion -.->|<<extend>>| RecuperarContrasena
    
    %% Estilos
    classDef actor fill:#e8f5e9,stroke:#2e7d32,stroke-width:3px
    classDef useCase fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef include fill:#c8e6c9,stroke:#388e3c,stroke-width:1px
    classDef extend fill:#ffecb3,stroke:#f9a825,stroke-width:1px
    classDef mantenimiento fill:#ffcdd2,stroke:#c62828,stroke-width:2px
    
    class Administrador actor
    class IniciarSesion,GestionUsuarios,GestionEstudiantes,GestionInscripciones,GestionCompromisos,GestionPagos,VerReportes useCase
    class MantenimientoSistema mantenimiento
    class CrearUsuario,ActualizarUsuario,EliminarUsuario,GestionRoles,CambiarContrasena,CrearEstudiante,ActualizarEstudiante,BuscarEstudiante,ListarEstudiantes,EliminarEstudiante,CrearInscripcion,ActualizarInscripcion,EliminarInscripcion,ConsultarInscripciones,CrearCompromiso,ActualizarCompromiso,EliminarCompromiso,ConsultarCompromisos,RegistrarPago,ValidarPago,AprobarPago,AnularPago,EmitirComprobante,ConsultarPagos,VerReportesCompletos,ExportarReportes include
    class LimpiarDatos,TareasCriticas,Cierres mantenimiento
    class RecuperarContrasena extend
```

## Versión Simplificada (Alternativa)

```mermaid
graph LR
    Admin[👑 Administrador]
    
    Login[Iniciar Sesión]
    Usuarios[Gestión Usuarios]
    Estudiantes[Gestión Estudiantes]
    Inscripciones[Gestión Inscripciones]
    Compromisos[Gestión Compromisos]
    Pagos[Gestión Pagos]
    Mantenimiento[Mantenimiento]
    Reportes[Ver Reportes]
    
    Admin --> Login
    Admin --> Usuarios
    Admin --> Estudiantes
    Admin --> Inscripciones
    Admin --> Compromisos
    Admin --> Pagos
    Admin --> Mantenimiento
    Admin --> Reportes
    
    Login -.->|<<extend>>| Recuperar[Recuperar Contraseña]
    
    Usuarios -.->|<<include>>| CrearU[Crear Usuario]
    Usuarios -.->|<<include>>| Roles[Gestionar Roles]
    Usuarios -.->|<<include>>| Pass[Cambiar Contraseñas]
    
    Estudiantes -.->|<<include>>| CRUD_Est[CRUD Estudiantes]
    
    Inscripciones -.->|<<include>>| CRUD_Ins[CRUD Inscripciones]
    
    Compromisos -.->|<<include>>| CRUD_Comp[CRUD Compromisos]
    
    Pagos -.->|<<include>>| CRUD_Pagos[CRUD Pagos]
    
    Mantenimiento -.->|<<include>>| Limpiar[Limpiar Datos]
    Mantenimiento -.->|<<include>>| Criticas[Tareas Críticas]
    
    Reportes -.->|<<include>>| VerR[Ver Reportes]
    Reportes -.->|<<include>>| Exportar[Exportar]
```

## Descripción de Casos de Uso

### Casos de Uso Principales

1. **Iniciar Sesión**
   - Permite al Administrador autenticarse en el sistema
   - **Extiende:** Recuperar Contraseña (opcional)

2. **Gestión de Usuarios**
   - Control completo sobre usuarios del sistema
   - **Incluye:**
     - Crear Usuario
     - Actualizar Usuario
     - Eliminar Usuario
     - Gestionar Roles
     - Cambiar Contraseñas

3. **Gestión de Estudiantes**
   - CRUD completo de estudiantes
   - **Incluye:**
     - Crear Estudiante
     - Actualizar Estudiante
     - Buscar Estudiante
     - Listar Estudiantes
     - Eliminar Estudiante

4. **Gestión de Inscripciones**
   - Control total sobre inscripciones
   - **Incluye:**
     - Crear Inscripción
     - Actualizar Inscripción
     - Eliminar Inscripción
     - Consultar Inscripciones

5. **Gestión de Compromisos Económicos**
   - Administración de compromisos económicos
   - **Incluye:**
     - Crear Compromiso
     - Actualizar Compromiso
     - Eliminar Compromiso
     - Consultar Compromisos

6. **Gestión de Pagos**
   - Control completo sobre pagos
   - **Incluye:**
     - Registrar Pago
     - Validar Pago
     - Aprobar Pago
     - Anular Pago
     - Emitir Comprobante
     - Consultar Pagos

7. **Mantenimiento del Sistema**
   - Tareas críticas del sistema
   - **Incluye:**
     - Limpiar Datos
     - Tareas Críticas
     - Cierres

8. **Ver Reportes**
   - Acceso completo a todos los reportes
   - **Incluye:**
     - Ver Reportes Completos
     - Exportar Reportes

### Casos de Uso Incluidos (Include)

**Gestión de Usuarios:**
- Crear, actualizar, eliminar usuarios
- Gestionar roles del sistema
- Cambiar contraseñas de usuarios

**Gestión de Estudiantes:**
- CRUD completo (Crear, Leer, Actualizar, Eliminar)
- Búsqueda y listado de estudiantes

**Gestión de Inscripciones:**
- CRUD completo de inscripciones
- Consulta de inscripciones

**Gestión de Compromisos:**
- CRUD completo de compromisos económicos
- Consulta de compromisos

**Gestión de Pagos:**
- Registrar, validar, aprobar, anular pagos
- Emitir y consultar comprobantes

**Mantenimiento:**
- Limpieza de datos (excepto usuarios, roles, estados)
- Ejecución de tareas críticas
- Realización de cierres

**Reportes:**
- Visualización de todos los reportes
- Exportación de reportes

### Casos de Uso Extendidos (Extend)

- **Recuperar Contraseña:** Caso de uso opcional durante el inicio de sesión

## Características del Administrador

✅ **Sin restricciones:** El Administrador tiene acceso completo a todas las funcionalidades del sistema

✅ **Control total:** Puede gestionar usuarios, roles, estudiantes, inscripciones, compromisos, pagos y realizar mantenimiento

✅ **Tareas críticas:** Único rol con acceso a operaciones de mantenimiento y limpieza de datos
