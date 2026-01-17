# Diagrama de Casos de Uso - Director

## Diagrama Mermaid

```mermaid
graph TB
    Director[👔 Director]
    
    %% Casos de uso principales
    IniciarSesion[Iniciar Sesión]
    GestionCatalogo[Gestión de Catálogo Académico]
    ConsultarEstudiantes[Consultar Estudiantes]
    VerReportes[Ver Reportes]
    
    %% Casos de uso incluidos - Gestión de Catálogo
    GestionBloques[Gestionar Bloques]
    GestionNiveles[Gestionar Niveles]
    GestionCursos[Gestionar Cursos]
    GestionBecas[Gestionar Becas]
    GestionServicios[Gestionar Servicios]
    
    %% Casos de uso incluidos - Consultar Estudiantes
    BuscarEstudiante[Buscar Estudiante]
    ListarEstudiantes[Listar Estudiantes]
    VerDatosEstudiante[Ver Datos<br/>de Estudiante]
    
    %% Casos de uso incluidos - Reportes
    VerReportesIngresos[Ver Reportes<br/>Ingresos Académicos]
    ExportarReportesIngresos[Exportar Reportes<br/>Ingresos Académicos]
    
    %% Casos de uso extendidos
    RecuperarContrasena[Recuperar Contraseña]
    
    %% Relaciones del actor
    Director --> IniciarSesion
    Director --> GestionCatalogo
    Director --> ConsultarEstudiantes
    Director --> VerReportes
    
    %% Relaciones include - Gestión de Catálogo
    GestionCatalogo -.->|<<include>>| GestionBloques
    GestionCatalogo -.->|<<include>>| GestionNiveles
    GestionCatalogo -.->|<<include>>| GestionCursos
    GestionCatalogo -.->|<<include>>| GestionBecas
    GestionCatalogo -.->|<<include>>| GestionServicios
    
    %% Relaciones include - Consultar Estudiantes
    ConsultarEstudiantes -.->|<<include>>| BuscarEstudiante
    ConsultarEstudiantes -.->|<<include>>| ListarEstudiantes
    ConsultarEstudiantes -.->|<<include>>| VerDatosEstudiante
    
    %% Relaciones include - Reportes
    VerReportes -.->|<<include>>| VerReportesIngresos
    VerReportes -.->|<<include>>| ExportarReportesIngresos
    
    %% Relaciones extend
    IniciarSesion -.->|<<extend>>| RecuperarContrasena
    
    %% Estilos
    classDef actor fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    classDef useCase fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef include fill:#e1bee7,stroke:#8e24aa,stroke-width:1px
    classDef extend fill:#ffecb3,stroke:#f9a825,stroke-width:1px
    
    class Director actor
    class IniciarSesion,GestionCatalogo,ConsultarEstudiantes,VerReportes useCase
    class GestionBloques,GestionNiveles,GestionCursos,GestionBecas,GestionServicios,BuscarEstudiante,ListarEstudiantes,VerDatosEstudiante,VerReportesIngresos,ExportarReportesIngresos include
    class RecuperarContrasena extend
```

## Versión Simplificada (Alternativa)

```mermaid
graph LR
    Director[👔 Director]
    
    Login[Iniciar Sesión]
    Catalogo[Gestión Catálogo]
    Estudiantes[Consultar Estudiantes]
    Reportes[Ver Reportes]
    
    Bloques[Gestionar Bloques]
    Niveles[Gestionar Niveles]
    Cursos[Gestionar Cursos]
    Becas[Gestionar Becas]
    Servicios[Gestionar Servicios]
    
    Buscar[Buscar Estudiante]
    Listar[Listar Estudiantes]
    VerDatos[Ver Datos]
    
    VerRep[Ver Reportes]
    Exportar[Exportar Reportes]
    
    Recuperar[Recuperar Contraseña]
    
    Director --> Login
    Director --> Catalogo
    Director --> Estudiantes
    Director --> Reportes
    
    Login -.->|<<extend>>| Recuperar
    
    Catalogo -.->|<<include>>| Bloques
    Catalogo -.->|<<include>>| Niveles
    Catalogo -.->|<<include>>| Cursos
    Catalogo -.->|<<include>>| Becas
    Catalogo -.->|<<include>>| Servicios
    
    Estudiantes -.->|<<include>>| Buscar
    Estudiantes -.->|<<include>>| Listar
    Estudiantes -.->|<<include>>| VerDatos
    
    Reportes -.->|<<include>>| VerRep
    Reportes -.->|<<include>>| Exportar
```

## Descripción de Casos de Uso

### Casos de Uso Principales

1. **Iniciar Sesión**
   - Permite al Director autenticarse en el sistema
   - **Extiende:** Recuperar Contraseña (opcional)

2. **Gestión de Catálogo Académico**
   - Control completo sobre el catálogo académico
   - **Incluye:**
     - Gestionar Bloques
     - Gestionar Niveles
     - Gestionar Cursos
     - Gestionar Becas
     - Gestionar Servicios

3. **Consultar Estudiantes**
   - Acceso de lectura a información de estudiantes
   - **Incluye:**
     - Buscar Estudiante
     - Listar Estudiantes
     - Ver Datos de Estudiante

4. **Ver Reportes**
   - Visualización de reportes de ingresos
   - **Incluye:**
     - Ver Reportes Ingresos Académicos
     - Exportar Reportes Ingresos Académicos

### Casos de Uso Incluidos (Include)

**Gestión de Catálogo Académico:**
- **Gestionar Bloques:** Crear, actualizar, eliminar bloques académicos
- **Gestionar Niveles:** Administrar niveles educativos (Inicial, Primario, Secundario)
- **Gestionar Cursos:** Administrar cursos dentro de cada nivel
- **Gestionar Becas:** Crear, modificar y eliminar becas disponibles
- **Gestionar Servicios:** Administrar servicios adicionales ofrecidos

**Consultar Estudiantes:**
- **Buscar Estudiante:** Buscar estudiantes por diferentes criterios
- **Listar Estudiantes:** Ver lista completa de estudiantes
- **Ver Datos de Estudiante:** Consultar información detallada de estudiantes

**Reportes:**
- **Ver Reportes Ingresos Académicos:** Visualizar reportes de ingresos
- **Exportar Reportes Ingresos Académicos:** Exportar reportes en diferentes formatos

### Casos de Uso Extendidos (Extend)

- **Recuperar Contraseña:** Caso de uso opcional durante el inicio de sesión

## Restricciones (No mostradas en el diagrama)

El Director **NO puede:**
- ❌ Registrar pagos
- ❌ Validar pagos
- ❌ Ejecutar operaciones de mantenimiento (limpieza de base de datos)

Estas restricciones se implementan a nivel de código y no aparecen como casos de uso en el diagrama, ya que representan funcionalidades a las que no tiene acceso.
