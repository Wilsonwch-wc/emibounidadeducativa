# Diagrama de Casos de Uso - Secretaria

## Diagrama Mermaid

```mermaid
graph TB
    Secretaria[👩‍💼 Secretaria]
    
    %% Casos de uso principales
    IniciarSesion[Iniciar Sesión]
    GestionEstudiantes[Gestión de Estudiantes]
    VerReportes[Ver Reportes]
    
    %% Casos de uso incluidos (include)
    CrearEstudiante[Crear Estudiante]
    ActualizarEstudiante[Actualizar Estudiante]
    BuscarEstudiante[Buscar Estudiante]
    ListarEstudiantes[Listar Estudiantes]
    AccesoDatosGenerales[Acceso a Datos Generales]
    VerReportesOperativos[Ver Reportes Operativos<br/>de Inscritos]
    VerEstadosAcademicos[Ver Estados Académicos]
    
    %% Casos de uso extendidos (extend)
    RecuperarContrasena[Recuperar Contraseña]
    
    %% Relaciones del actor
    Secretaria --> IniciarSesion
    Secretaria --> GestionEstudiantes
    Secretaria --> VerReportes
    
    %% Relaciones include (obligatorias)
    GestionEstudiantes -.->|<<include>>| CrearEstudiante
    GestionEstudiantes -.->|<<include>>| ActualizarEstudiante
    GestionEstudiantes -.->|<<include>>| BuscarEstudiante
    GestionEstudiantes -.->|<<include>>| ListarEstudiantes
    GestionEstudiantes -.->|<<include>>| AccesoDatosGenerales
    
    VerReportes -.->|<<include>>| VerReportesOperativos
    VerReportes -.->|<<include>>| VerEstadosAcademicos
    
    %% Relaciones extend (opcionales)
    IniciarSesion -.->|<<extend>>| RecuperarContrasena
    
    %% Estilos
    classDef actor fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    classDef useCase fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef include fill:#c8e6c9,stroke:#388e3c,stroke-width:1px
    classDef extend fill:#ffecb3,stroke:#f9a825,stroke-width:1px
    
    class Secretaria actor
    class IniciarSesion,GestionEstudiantes,VerReportes useCase
    class CrearEstudiante,ActualizarEstudiante,BuscarEstudiante,ListarEstudiantes,AccesoDatosGenerales,VerReportesOperativos,VerEstadosAcademicos include
    class RecuperarContrasena extend
```

## Versión Simplificada (Alternativa)

```mermaid
graph LR
    Secretaria[👩‍💼 Secretaria]
    
    IniciarSesion[Iniciar Sesión]
    GestionEstudiantes[Gestión de Estudiantes]
    VerReportes[Ver Reportes]
    
    CrearEst[Crear Estudiante]
    ActualizarEst[Actualizar Estudiante]
    BuscarEst[Buscar Estudiante]
    ListarEst[Listar Estudiantes]
    DatosGen[Datos Generales]
    
    ReportesOp[Reportes Operativos]
    EstadosAcad[Estados Académicos]
    
    RecuperarPass[Recuperar Contraseña]
    
    Secretaria --> IniciarSesion
    Secretaria --> GestionEstudiantes
    Secretaria --> VerReportes
    
    IniciarSesion -.->|<<extend>>| RecuperarPass
    
    GestionEstudiantes -.->|<<include>>| CrearEst
    GestionEstudiantes -.->|<<include>>| ActualizarEst
    GestionEstudiantes -.->|<<include>>| BuscarEst
    GestionEstudiantes -.->|<<include>>| ListarEst
    GestionEstudiantes -.->|<<include>>| DatosGen
    
    VerReportes -.->|<<include>>| ReportesOp
    VerReportes -.->|<<include>>| EstadosAcad
```

## Descripción de Casos de Uso

### Casos de Uso Principales

1. **Iniciar Sesión**
   - Permite a la Secretaria autenticarse en el sistema
   - **Extiende:** Recuperar Contraseña (opcional, cuando olvida su contraseña)

2. **Gestión de Estudiantes**
   - Caso de uso principal que agrupa todas las operaciones académicas
   - **Incluye (obligatorio):**
     - Crear Estudiante
     - Actualizar Estudiante
     - Buscar Estudiante
     - Listar Estudiantes
     - Acceso a Datos Generales

3. **Ver Reportes**
   - Permite visualizar información operativa del sistema
   - **Incluye (obligatorio):**
     - Ver Reportes Operativos de Inscritos
     - Ver Estados Académicos

### Casos de Uso Incluidos (Include)

**Dentro de Gestión de Estudiantes:**
- **Crear Estudiante:** Registrar nuevos estudiantes en el sistema
- **Actualizar Estudiante:** Modificar información de estudiantes existentes
- **Buscar Estudiante:** Buscar estudiantes por diferentes criterios
- **Listar Estudiantes:** Ver lista completa de estudiantes
- **Acceso a Datos Generales:** Consultar información general de estudiantes

**Dentro de Ver Reportes:**
- **Ver Reportes Operativos de Inscritos:** Visualizar reportes de estudiantes inscritos
- **Ver Estados Académicos:** Consultar estados académicos de estudiantes

### Casos de Uso Extendidos (Extend)

- **Recuperar Contraseña:** Caso de uso opcional que se activa cuando la Secretaria olvida su contraseña durante el proceso de inicio de sesión

## Restricciones (No mostradas en el diagrama)

La Secretaria **NO puede:**
- ❌ Registrar pagos
- ❌ Validar pagos
- ❌ Anular pagos
- ❌ Editar catálogo académico (bloques, niveles, cursos, becas, servicios)

Estas restricciones se implementan a nivel de código y no aparecen como casos de uso en el diagrama, ya que representan funcionalidades a las que no tiene acceso.
