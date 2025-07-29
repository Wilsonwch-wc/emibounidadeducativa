import React, { useState, useEffect } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { authService } from '../services/authService';

function Layout() {
  const [userInfo, setUserInfo] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const user = authService.getUserInfo();
    setUserInfo(user);
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const hasAccess = (allowedRoles) => {
    return allowedRoles.includes(userInfo?.rol);
  };

  return (
    <div className="wrapper">
      <div className={`sidebar ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`} data-background-color="dark">
        <div className="sidebar-logo">
          <div className="logo-header" data-background-color="dark">
            <Link to="/" className="logo">
              <img
                src="/assets/img/kaiadmin/logo_light.svg"
                alt="navbar brand"
                className="navbar-brand"
                height="20"
              />
            </Link>
            <div className="nav-toggle">
              <button className="btn btn-toggle toggle-sidebar" onClick={toggleSidebar}>
                <i className="gg-menu-right"></i>
              </button>
              <button className="btn btn-toggle sidenav-toggler">
                <i className="gg-menu-left"></i>
              </button>
            </div>
            <button className="topbar-toggler more">
              <i className="gg-more-vertical-alt"></i>
            </button>
          </div>
        </div>
        
        <div className="sidebar-wrapper scrollbar scrollbar-inner">
          <div className="sidebar-content">
            <ul className="nav nav-secondary">
              <li className="nav-item">
                <Link to="/" className="nav-link">
                  <i className="fas fa-home"></i>
                  <p>Dashboard</p>
                </Link>
              </li>

              {hasAccess(['administrador', 'director']) && (
                <li className="nav-item">
                  <Link to="/usuarios" className="nav-link">
                    <i className="fas fa-users"></i>
                    <p>Usuarios</p>
                  </Link>
                </li>
              )}

              {hasAccess(['administrador', 'director']) && (
                <li className="nav-item">
                  <Link to="/almacenes" className="nav-link">
                    <i className="fas fa-warehouse"></i>
                    <p>Almacenes</p>
                  </Link>
                </li>
              )}

              <li className="nav-item">
                <a data-bs-toggle="collapse" href="#inventario" className="collapsed" aria-expanded="false">
                  <i className="fas fa-boxes"></i>
                  <p>Sistema de Inventario</p>
                  <span className="caret"></span>
                </a>
                <div className="collapse" id="inventario">
                  <ul className="nav nav-collapse">
                    {hasAccess(['administrador']) && (
                      <li>
                        <Link to="/compras-administradora">
                          <span className="sub-item">Compras Administradora</span>
                        </Link>
                      </li>
                    )}
                    
                    {hasAccess(['administrador', 'tienda']) && (
                      <li>
                        <Link to="/inventario-almacen">
                          <span className="sub-item">Inventario de Almacén</span>
                        </Link>
                      </li>
                    )}
                    
                    <li>
                      <Link to="/reportes-ventas-inventario">
                        <span className="sub-item">Reportes de Ventas</span>
                      </Link>
                    </li>
                    
                    {hasAccess(['administrador', 'director']) && (
                      <li>
                        <Link to="/resumen-ganancias-perdidas">
                          <span className="sub-item">Ganancias y Pérdidas</span>
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>
              </li>

              <li className="nav-item">
                <a data-bs-toggle="collapse" href="#academico" className="collapsed" aria-expanded="false">
                  <i className="fas fa-graduation-cap"></i>
                  <p>Gestión Académica</p>
                  <span className="caret"></span>
                </a>
                <div className="collapse" id="academico">
                  <ul className="nav nav-collapse">
                    <li>
                      <Link to="/ingresos-academicos">
                        <span className="sub-item">Ingresos Académicos</span>
                      </Link>
                    </li>
                    <li>
                      <Link to="/movimientos-gastos">
                        <span className="sub-item">Movimientos y Gastos</span>
                      </Link>
                    </li>
                  </ul>
                </div>
              </li>

              <li className="nav-item">
                <Link to="/reportes" className="nav-link">
                  <i className="fas fa-chart-bar"></i>
                  <p>Reportes Tradicionales</p>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

    
    </div>
  );
}

export default Layout;