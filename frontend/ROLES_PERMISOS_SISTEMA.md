# Roles y Permisos del Sistema

## Tabla de Roles y Permisos

| Rol | Permisos y Funciones | Restricciones |
|-----|---------------------|---------------|
| **👩‍💼 Secretaria** | **✅ Académico:**<br/>• Crear estudiantes<br/>• Actualizar estudiantes<br/>• Buscar estudiantes<br/>• Listar estudiantes<br/>• Datos generales<br/><br/>**✅ Reportes:**<br/>• Ver reportes operativos de inscritos<br/>• Ver estados | **❌ No puede:**<br/>• Registrar pagos<br/>• Validar pagos<br/>• Anular pagos<br/>• Editar catálogo académico<br/><br/>**⚠️ Requiere aprobación:**<br/>• Cambios de becas (Director/Administrador) |
| **💰 Cajera** | **✅ Compromisos Económicos:**<br/>• Registrar pagos<br/>• Validar pagos<br/>• Aprobar pagos<br/>• Emitir comprobantes<br/>• Reenviar comprobantes<br/>• Consultar estados estudiantiles<br/>• Consultar estados de cuenta<br/>• Registrar ingresos académicos<br/><br/>**✅ Reportes:**<br/>• Ver reportes ingresos académicos<br/>• Exportar reportes ingresos académicos | **❌ No puede:**<br/>• Editar catálogo académico<br/>• Cambiar becas de estudiantes (solo lectura)<br/><br/>**⚠️ Requiere aprobación:**<br/>• Anulación de pagos (doble aprobación o Administrador) |
| **👔 Director** | **✅ Académico:**<br/>• Gestionar catálogo completo<br/>  - Bloques<br/>  - Niveles<br/>  - Cursos<br/>  - Becas<br/>  - Servicios<br/>• Lectura de estudiantes<br/><br/>**✅ Reportes:**<br/>• Ver reportes ingresos académicos<br/>• Exportar reportes ingresos académicos | **❌ No puede:**<br/>• Registrar pagos<br/>• Validar pagos<br/>• Ejecutar operaciones de mantenimiento<br/>• Limpieza de base de datos |
| **👑 Administrador** | **✅ Control Total:**<br/>• Gestionar usuarios<br/>• Gestionar roles<br/>• Cambiar contraseñas<br/>• CRUD completo:<br/>  - Estudiantes<br/>  - Inscripciones<br/>  - Compromisos<br/>  - Pagos<br/><br/>**✅ Mantenimiento:**<br/>• Tareas críticas<br/>• Limpieza de datos<br/>• Cierres | **✅ Sin restricciones** |

## Tabla Detallada por Módulo

### Módulo Académico

| Funcionalidad | Secretaria | Cajera | Director | Administrador |
|---------------|:----------:|:------:|:--------:|:-------------:|
| Crear estudiantes | ✅ | ❌ | ❌ | ✅ |
| Actualizar estudiantes | ✅ | ❌ | ❌ | ✅ |
| Buscar estudiantes | ✅ | ❌ | ✅ | ✅ |
| Listar estudiantes | ✅ | ❌ | ✅ | ✅ |
| Gestionar catálogo (bloques, niveles, cursos) | ❌ | ❌ | ✅ | ✅ |
| Gestionar becas | ⚠️* | ❌** | ✅ | ✅ |
| Gestionar servicios | ❌ | ❌ | ✅ | ✅ |

\* *Requiere aprobación Director/Administrador*  
\** *Solo lectura*

### Módulo de Pagos

| Funcionalidad | Secretaria | Cajera | Director | Administrador |
|---------------|:----------:|:------:|:--------:|:-------------:|
| Registrar pagos | ❌ | ✅ | ❌ | ✅ |
| Validar pagos | ❌ | ✅ | ❌ | ✅ |
| Aprobar pagos | ❌ | ✅ | ❌ | ✅ |
| Anular pagos | ❌ | ⚠️* | ❌ | ✅ |
| Emitir comprobantes | ❌ | ✅ | ❌ | ✅ |
| Reenviar comprobantes | ❌ | ✅ | ❌ | ✅ |
| Consultar estados estudiantiles | ❌ | ✅ | ❌ | ✅ |
| Consultar estados de cuenta | ❌ | ✅ | ❌ | ✅ |
| Registrar ingresos académicos | ❌ | ✅ | ❌ | ✅ |

\* *Requiere doble aprobación o Administrador*

### Módulo de Reportes

| Funcionalidad | Secretaria | Cajera | Director | Administrador |
|---------------|:----------:|:------:|:--------:|:-------------:|
| Ver reportes operativos inscritos | ✅ | ❌ | ❌ | ✅ |
| Ver estados | ✅ | ❌ | ❌ | ✅ |
| Ver reportes ingresos académicos | ❌ | ✅ | ✅ | ✅ |
| Exportar reportes ingresos académicos | ❌ | ✅ | ✅ | ✅ |

### Módulo de Administración

| Funcionalidad | Secretaria | Cajera | Director | Administrador |
|---------------|:----------:|:------:|:--------:|:-------------:|
| Gestionar usuarios | ❌ | ❌ | ❌ | ✅ |
| Gestionar roles | ❌ | ❌ | ❌ | ✅ |
| Cambiar contraseñas | ❌ | ❌ | ❌ | ✅ |
| Limpieza de base de datos | ❌ | ❌ | ❌ | ✅ |
| Operaciones de mantenimiento | ❌ | ❌ | ❌ | ✅ |
| Cierres | ❌ | ❌ | ❌ | ✅ |

## Leyenda

- ✅ **Permitido**: El rol tiene acceso completo a esta funcionalidad
- ❌ **No permitido**: El rol no tiene acceso a esta funcionalidad
- ⚠️ **Con restricciones**: El rol puede realizar esta acción pero requiere aprobación o tiene limitaciones
