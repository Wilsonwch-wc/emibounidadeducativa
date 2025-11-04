# Arquitectura de Microservicios - Frontend

## 📁 Estructura de Carpetas Reorganizada

Esta estructura organiza el frontend siguiendo los mismos principios de microservicios implementados en el backend, mejorando la **escalabilidad**, **mantenibilidad** y **flexibilidad** del sistema.

### 🎓 **microservices/academia/**
**Dominio**: Gestión académica y usuarios
- `Usuarios.jsx` - Gestión de usuarios, autenticación y roles
- `Becas.jsx` - Gestión de becas estudiantiles
- `Academia.jsx` - Gestión de niveles, cursos y bloques académicos
- `ServiciosAdmin.jsx` - Administración de servicios académicos

### 📝 **microservices/inscripciones/**
**Dominio**: Proceso de inscripciones y compromisos económicos
- `Estudiantes.jsx` - Gestión de estudiantes
- `ListaInscriptos.jsx` - Lista de estudiantes inscritos
- `Compromiso.jsx` - Gestión de compromisos económicos
- `AdquisicionServicios.jsx` - Adquisición de servicios académicos
- `IngresosAcademicos.jsx` - Gestión de ingresos académicos
- `tables/Compromiso.jsx` - Tabla específica de compromisos

### 🛒 **microservices/productos/**
**Dominio**: Gestión de productos e inventario
- `Almacenes.jsx` - Gestión de almacenes
- `Productos.jsx` - CRUD de productos
- `Movimientosgastos.jsx` - Gestión de movimientos y gastos
- `MovimientosGastos.css` - Estilos específicos para movimientos
- `InventarioAlmacen.jsx` - Inventario de almacén
- `ComprasAdministradora.jsx` - Compras realizadas por administradora
- `CompraDetalle.jsx` - Detalle de compras específicas
- `Tienda.jsx` - Interfaz de tienda para ventas

### 📊 **microservices/reports/**
**Dominio**: Reportes y análisis
- `Reportes.jsx` - Reportes tradicionales del sistema
- `ReporteProductos.jsx` - Reportes específicos de productos
- `ReportesVentasInventario.jsx` - Reportes de ventas e inventario
- `ReporteVentas.jsx` - Reportes de ventas
- `ReporteVentas.css` - Estilos para reportes de ventas
- `ResumenGananciasPerdidas.jsx` - Resumen financiero

### 🔧 **microservices/common/**
**Dominio**: Componentes compartidos y dashboards
- `Index.jsx` - Página principal con navegación
- `Login.jsx` - Página de inicio de sesión
- `CerrarSesion.jsx` - Página de cierre de sesión
- `Dashboard.jsx` - Dashboard principal
- `DashboardDirector.jsx` - Dashboard específico para directores
- `DashboardEstudiante.jsx` - Dashboard para estudiantes
- `components/DashboardCards.css` - Estilos para tarjetas del dashboard

## 🚀 Beneficios de esta Estructura

### ✅ **Escalabilidad**
- Cada microservicio puede desarrollarse independientemente
- Fácil agregar nuevas funcionalidades sin afectar existentes
- Posibilidad de dividir el trabajo entre diferentes equipos

### ✅ **Mantenibilidad**
- Código organizado por dominio de negocio
- Responsabilidades claras y separadas
- Fácil localización de funcionalidades específicas
- Imports organizados y predecibles

### ✅ **Flexibilidad**
- Desarrollo independiente por módulos
- Reutilización de componentes entre servicios
- Actualizaciones sin afectar otros servicios
- Testing independiente por dominio

## 🔄 Flujo de Navegación

```
App.js → Layout → Index.jsx → Microservicios específicos
```

### Rutas Principales:
- `/usuarios` → academia/Usuarios.jsx
- `/estudiantes` → inscripciones/Estudiantes.jsx
- `/productos` → productos/Productos.jsx
- `/reportes` → reports/Reportes.jsx
- `/almacenes` → productos/Almacenes.jsx

## 📋 Estructura de Imports Actualizada

### Antes:
```javascript
import Usuarios from './pages/Usuarios';
import Productos from './pages/Productos';
```

### Después:
```javascript
import Usuarios from './pages/microservices/academia/Usuarios';
import Productos from './pages/microservices/productos/Productos';
```

## 🛠️ Desarrollo

Para agregar nuevas funcionalidades:
1. Identificar el dominio de negocio correspondiente
2. Crear/modificar archivos en la carpeta del microservicio
3. Actualizar imports en `App.js` e `Index.jsx`
4. Mantener la separación de responsabilidades
5. Seguir las convenciones de nomenclatura establecidas

## 📝 Convenciones

- **Archivos de componentes**: PascalCase (ej: `Usuarios.jsx`)
- **Archivos de estilos**: PascalCase con extensión `.css`
- **Carpetas**: lowercase con guiones si es necesario
- **Imports**: Rutas relativas desde la raíz de microservices

## 🔮 Próximos Pasos

1. **Componentes Compartidos**: Crear carpeta de componentes reutilizables
2. **Hooks Personalizados**: Organizar hooks por dominio
3. **Servicios**: Separar servicios de API por microservicio
4. **Testing**: Estructura de tests por dominio
5. **Storybook**: Documentación de componentes por servicio
