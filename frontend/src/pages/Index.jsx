import React, { useEffect, useState } from 'react';
import '../assets/css/bootstrap.min.css';
import '../assets/css/plugins.min.css';
import '../assets/css/kaiadmin.min.css';
import '../assets/css/demo.css';
import logo from '../assets/img/kaiadmin/logo_light.svg';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import Usuarios from './Usuarios';
import ListaInscriptos from './ListaInscriptos';
import CerrarSesion from './CerrarSesion';
import Becas from './Becas';
import Compromiso from './Compromiso';
import CompromisoModal from '../components/CompromisoModal';
import Academia from './Academia';
import Estudiantes from './Estudiantes';
// Si necesitas fuentes personalizadas, importa su CSS aquí
import Reportes from './Reportes';
import IngresosAcademicos from './IngresosAcademicos';
import Almacenes from './Almacenes';
import Productos from './Productos';
import MovimientosGastos from './MovimientosGastos';
import Tienda from './Tienda';
import ReporteProductos from './ReporteProductos';
import ReporteVentas from './ReporteVentas';
import Dashboard from './Dashboard';
import ModoDispositivo from '../components/modoDispositivo';

// Componente wrapper que usa useNavigate dentro del Router
function IndexContent({ onLogout, user }) {
  const [stats, setStats] = useState({ estudiantes: 0, compromisos: 0, usuarios: 0 });
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    async function fetchStats() {
      try {
        const token = localStorage.getItem('token');
        const headers = {
          'Authorization': `Bearer ${token}`
        };
        
        // Obtener cantidad de estudiantes inscritos
        const estudiantesRes = await fetch(`http://${window.location.hostname}:3001/api/dashboard/estudiantes-count`, { headers });
        const estudiantesData = await estudiantesRes.json();
        
        // Obtener cantidad de compromisos registrados
        const compromisosRes = await fetch(`http://${window.location.hostname}:3001/api/dashboard/compromisos-count`, { headers });
        const compromisosData = await compromisosRes.json();
        
        // Obtener cantidad de usuarios
        const usuariosRes = await fetch(`http://${window.location.hostname}:3001/api/dashboard/usuarios-count`, { headers });
        const usuariosData = await usuariosRes.json();
        
        setStats({
          estudiantes: estudiantesData.count || 0,
          compromisos: compromisosData.count || 0,
          usuarios: usuariosData.count || 0
        });
      } catch (error) {
        console.error('Error al cargar estadísticas:', error);
      }
    }
    fetchStats();
  }, []);

  useEffect(() => {
    // 1. Cargar jQuery primero
    const jqueryScript = document.createElement('script');
    jqueryScript.src = '/src/assets/js/core/jquery-3.7.1.min.js';
    jqueryScript.async = false;
    document.body.appendChild(jqueryScript);

    let scriptElements = [];
    jqueryScript.onload = () => {
      window.$ = window.jQuery = window.$ || window.jQuery || window.$;
      // 2. Cargar el resto de scripts en orden
      const scripts = [
        '/src/assets/js/core/popper.min.js',
        '/src/assets/js/core/bootstrap.min.js',
        '/src/assets/js/plugin/jquery-scrollbar/jquery.scrollbar.min.js',
        '/src/assets/js/plugin/chart.js/chart.min.js',
        '/src/assets/js/plugin/jquery.sparkline/jquery.sparkline.min.js',
        '/src/assets/js/plugin/chart-circle/circles.min.js',
        '/src/assets/js/plugin/datatables/datatables.min.js',
        '/src/assets/js/plugin/jsvectormap/jsvectormap.min.js',
        '/src/assets/js/plugin/jsvectormap/world.js',
        '/src/assets/js/plugin/sweetalert/sweetalert.min.js',
        '/src/assets/js/plugin/bootstrap-notify/bootstrap-notify.min.js',
        '/src/assets/js/kaiadmin.min.js',
        '/src/assets/js/setting-demo.js',
      ];
      scriptElements = scripts.map(src => {
        const script = document.createElement('script');
        script.src = src;
        script.async = false;
        document.body.appendChild(script);
        return script;
      });
    };

    // Limpieza
    return () => {
      scriptElements.forEach(script => {
        if (document.body.contains(script)) {
          document.body.removeChild(script);
        }
      });
      if (document.body.contains(jqueryScript)) {
        document.body.removeChild(jqueryScript);
      }
    };
  }, []);

  const [showCompromiso, setShowCompromiso] = React.useState(false);

  // Función para manejar navegación móvil
  const handleMobileNavigate = (path) => {
    setShowMobileMenu(false);
    // Si el path está vacío, navegar a la raíz, sino agregar la barra
    navigate(path === '' ? '/' : `/${path}`);
  };

  const handleLogout = () => {
    if (onLogout) onLogout();
  };

  return (
    <>
        <div className="wrapper">
        {/* Sidebar - Oculto en móviles */}
        <div className="sidebar d-none d-lg-block" data-background-color="dark">
          <div className="sidebar-logo">
            <div className="logo-header" data-background-color="dark">
              <a href="#" className="logo">
                <img
                  src={logo}
                  alt="navbar brand"
                  className="navbar-brand"
                  height="20"
                />
              </a>
              <div className="nav-toggle">
                <button className="btn btn-toggle toggle-sidebar">
                  <i className="gg-menu-right"></i>
                </button>
                <button className="btn btn-toggle sidenav-toggler">
                  <i className="gg-menu-left"></i>
                </button>
              </div>
              {/* Eliminar el botón innecesario de los tres puntos verticales */}
            </div>
          </div>
          <div className="sidebar-wrapper scrollbar scrollbar-inner">
            <div className="sidebar-content">

              
              <ul className="nav nav-secondary">
                <li className="nav-item active">
                  <Link to="/" className="nav-link">
                    <i className="fas fa-home"></i>
                    <p>Dashboard</p>
                  </Link>
                </li>
                <li className="nav-section">
                  <span className="sidebar-mini-icon">
                    <i className="fa fa-ellipsis-h"></i>
                  </span>
                  <h4 className="text-section">Menú</h4>
                </li>
                {(user.rol === 'administrador' || user.rol === 'director') && (
                  <>
                    <li className="nav-item">
                      <Link to="/usuarios" className="nav-link">
                        <i className="fas fa-users"></i>
                        <p>Usuarios</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/estudiantes" className="nav-link">
                        <i className="fas fa-list"></i>
                        <p>Estudiantes</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/becas" className="nav-link">
                        <i className="fas fa-gift"></i>
                        <p>Becas</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/compromiso" className="nav-link">
                        <i className="fas fa-file-invoice-dollar"></i>
                        <p>Compromiso Económico</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/academia" className="nav-link">
                        <i className="fas fa-graduation-cap"></i>
                        <p>Academia</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/almacenes" className="nav-link">
                        <i className="fas fa-warehouse"></i>
                        <p>Almacenes</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/productos" className="nav-link">
                        <i className="fas fa-boxes"></i>
                        <p>Productos</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/movimientos-gastos" className="nav-link">
                        <i className="fas fa-money-bill-wave"></i>
                        <p>Movimiento de Gastos</p>
                      </Link>
                    </li>
                  </>
                )}
                {user.rol === 'tienda' && (
                  <>
                    <li className="nav-item">
                      <Link to="/tienda" className="nav-link">
                        <i className="fas fa-store"></i>
                        <p>Tienda</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/reporte-ventas" className="nav-link">
                        <i className="fas fa-file-invoice-dollar"></i>
                        <p>Reporte de ventas</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/cerrar-sesion" className="nav-link" onClick={e => { e.preventDefault(); if (onLogout) onLogout(); }}>
                        <i className="fas fa-sign-out-alt"></i>
                        <p>Cerrar Sesión</p>
                      </Link>
                    </li>
                  </>
                )}
                {/* Opciones comunes solo para administrador y director */}
                {(user.rol === 'administrador' || user.rol === 'director') && (
                  <>
                    <li className="nav-item">
                      <Link to="/reportes" className="nav-link">
                        <i className="fas fa-chart-bar"></i>
                        <p>Reportes</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/ingresos-academicos" className="nav-link">
                        <i className="fas fa-university"></i>
                        <p>Ingresos Académicos</p>
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/cerrar-sesion" className="nav-link" onClick={e => { e.preventDefault(); if (onLogout) onLogout(); }}>
                        <i className="fas fa-sign-out-alt"></i>
                        <p>Cerrar Sesión</p>
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
        {/* End Sidebar */}

        {/* Header móvil */}
        <div className="d-lg-none position-fixed w-100 bg-primary text-white p-3" style={{ zIndex: 1030, top: 0 }}>
          <div className="d-flex align-items-center justify-content-between">
            <button 
              className="btn btn-outline-light me-3" 
              onClick={() => setShowMobileMenu(true)}
              title="Menú de navegación"
            >
              <i className="fas fa-bars"></i>
            </button>
            <h5 className="mb-0">Sistema Educativo</h5>
            <div style={{ width: '40px' }}></div> {/* Espaciador para centrar el título */}
          </div>
        </div>

        <div className="main-panel" style={{ marginLeft: window.innerWidth < 992 ? '0' : undefined }}>
          <div className="container" style={{ paddingTop: window.innerWidth < 992 ? '80px' : undefined }}>
            <Routes>
              {/* Modificar la ruta principal para mostrar el Dashboard cuando el usuario es de tienda */}
              <Route path="/" element={
                user.rol === 'tienda' ? (
                  <Dashboard />
                ) : (
                  <div className="row">
                    <div className="col-12">
                      <div className="row g-4 mb-4">
                        <div className="col-md-4 col-12">
                          <div className="card text-center shadow-sm">
                            <div className="card-body">
                              <i className="fas fa-users fa-2x mb-2 text-primary"></i>
                              <h5 className="card-title">Estudiantes Inscritos</h5>
                              <h2 className="fw-bold">{stats.estudiantes}</h2>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4 col-12">
                          <div className="card text-center shadow-sm">
                            <div className="card-body">
                              <i className="fas fa-file-invoice-dollar fa-2x mb-2 text-success"></i>
                              <h5 className="card-title">Compromisos Registrados</h5>
                              <h2 className="fw-bold">{stats.compromisos}</h2>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4 col-12">
                          <div className="card text-center shadow-sm">
                            <div className="card-body">
                              <i className="fas fa-user-shield fa-2x mb-2 text-warning"></i>
                              <h5 className="card-title">Usuarios</h5>
                              <h2 className="fw-bold">{stats.usuarios}</h2>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              } />
              {(user.rol === 'administrador' || user.rol === 'director') && (
                <>
                  <Route path="/usuarios" element={<Usuarios />} />
                  <Route path="/estudiantes" element={<ListaInscriptos />} />
                  <Route path="/estudiantes" element={<Estudiantes />} />
                  <Route path="/becas" element={<Becas />} />
                  <Route path="/compromiso" element={<Compromiso />} />
                  <Route path="/academia" element={<Academia />} />
                  <Route path="/almacenes" element={<Almacenes />} />
                  <Route path="/productos" element={<Productos />} />
                  <Route path="/movimientos-gastos" element={<MovimientosGastos />} />
                </>
              )}
              {user.rol === 'tienda' && (
                <>
                  <Route path="/tienda" element={<Tienda />} />
                  <Route path="/reporte-ventas" element={<ReporteVentas />} />
                </>
              )}
              {/* Rutas comunes para ambos roles */}
              {user.rol !== 'tienda' && (
                <>
                  <Route path="/reportes" element={<Reportes />} />
                  <Route path="/ingresos-academicos" element={<IngresosAcademicos />} />
                </>
              )}
              <Route path="/cerrar-sesion" element={<CerrarSesion />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <footer className="footer">
          </footer>
        </div>
      </div>
      
      <CompromisoModal isOpen={showCompromiso} onClose={() => setShowCompromiso(false)} />

      {/* Componente ModoDispositivo */}
      <ModoDispositivo 
        isOpen={showMobileMenu}
        onClose={() => setShowMobileMenu(false)}
        onNavigate={handleMobileNavigate}
        onLogout={handleLogout}
        user={user}
      />

      </>
    );
}

// Función Index principal que envuelve todo en Router
function Index({ onLogout, user }) {
  return (
    <Router>
      <IndexContent onLogout={onLogout} user={user} />
    </Router>
  );
}

export default Index;
