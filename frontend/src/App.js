import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { authService } from './services/authService';
import Login from './pages/microservices/common/Login';
import Index from './pages/microservices/common/Index';
import Usuarios from './pages/microservices/academia/Usuarios';
import IngresosAcademicos from './pages/microservices/inscripciones/IngresosAcademicos';
import Reportes from './pages/microservices/reports/Reportes';
import Academia from './pages/microservices/academia/Academia';
import ServiciosAdmin from './pages/microservices/academia/ServiciosAdmin';
import AdquisicionServicios from './pages/microservices/inscripciones/AdquisicionServicios';
import ReporteInscripcion from './pages/microservices/inscripciones/ReporteInscripcion';
import RecuperarPassword from './pages/microservices/common/RecuperarPassword';
import RestablecerPassword from './pages/microservices/common/RestablecerPassword';

import DashboardDirector from './pages/microservices/common/DashboardDirector';
import Layout from './components/Layout';

// Importar estilos responsivos personalizados
import './assets/css/responsive.css';

// Componente para rutas protegidas
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const isAuthenticated = authService.isAuthenticated();
  const userInfo = authService.getUserInfo();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles.length > 0 && !allowedRoles.includes(userInfo?.rol)) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Componente para redireccionar si ya está autenticado
const PublicRoute = ({ children }) => {
  const isAuthenticated = authService.isAuthenticated();
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Ruta pública - Login */}
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />

        {/* Rutas públicas - Recuperación y Restablecimiento de contraseña */}
        <Route 
          path="/recuperar-password" 
          element={
            <PublicRoute>
              <RecuperarPassword />
            </PublicRoute>
          } 
        />
        <Route 
          path="/restablecer-password" 
          element={
            <PublicRoute>
              <RestablecerPassword />
            </PublicRoute>
          } 
        />
        
        {/* Rutas protegidas con Layout */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard principal */}
          <Route index element={<Index />} />
          
          {/* Gestión de usuarios - Solo administrador y director */}
          <Route 
            path="usuarios" 
            element={
              <ProtectedRoute allowedRoles={['Administrador', 'Director']}>
                <Usuarios />
              </ProtectedRoute>
            } 
          />
          
          {/* Ingresos académicos - Todos los roles */}
          <Route path="ingresos-academicos" element={<IngresosAcademicos />} />
          {/* Administración Académica */}
          <Route 
            path="academia" 
            element={
              <ProtectedRoute allowedRoles={['Administrador', 'Director']}>
                <Academia />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="servicios" 
            element={
              <ProtectedRoute allowedRoles={['Administrador', 'Director']}>
                <ServiciosAdmin />
              </ProtectedRoute>
            } 
          />
          {/* Reportes tradicionales - Todos los roles */}
          <Route path="reportes" element={<Reportes />} />
          
          {/* Gestión Inscripciones: Apoyo Escolar */}
          <Route 
            path="adquisicion-servicios" 
            element={
              <ProtectedRoute allowedRoles={['Administrador', 'Director']}>
                <AdquisicionServicios />
              </ProtectedRoute>
            } 
          />
          
          {/* Gestión Inscripciones: Reportes de Inscripción */}
          <Route 
            path="reportes-inscripcion" 
            element={<ReporteInscripcion />} 
          />
          
          {/* Dashboard específico para directores */}
          <Route 
            path="dashboard-director" 
            element={
              <ProtectedRoute allowedRoles={['Director']}>
                <DashboardDirector />
              </ProtectedRoute>
            } 
          />

        </Route>
        
        {/* Ruta por defecto - redireccionar al login si no está autenticado */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;