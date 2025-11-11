import React, { useState } from 'react';

const ModoDispositivo = ({ isOpen, onClose, onNavigate, onLogout, user }) => {
  const [expandedMenus, setExpandedMenus] = useState({});

  if (!isOpen) return null;

  // Función para manejar la expansión de menús
  const toggleMenu = (menuKey) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  // Definir menús según el rol del usuario
  const getMenuItems = () => {
    // Ítems comunes para todos los roles (sin Dashboard por defecto)
    const commonItems = [];
    const adminDashboardItem = {
      icon: 'fas fa-home',
      label: 'Dashboard',
      path: '',
      type: 'simple'
    };

    if (user?.rol === 'Tienda') {
      return [
        ...commonItems,
        {
          icon: 'fas fa-store',
          label: 'Tienda',
          path: 'tienda',
          type: 'simple'
        },
        {
          icon: 'fas fa-file-invoice-dollar',
          label: 'Reporte de Ventas',
          path: 'reporte-ventas',
          type: 'simple'
        }
      ];
    }

    // Para administrador - menú completo con submenús
    if (user?.rol === 'Administrador') {
      return [
        adminDashboardItem,
        ...commonItems,
        {
          icon: 'fas fa-graduation-cap',
          label: 'Administración Académica',
          type: 'dropdown',
          key: 'admin-academica',
          items: [
            { icon: 'fas fa-users', label: 'Usuarios', path: 'usuarios' },
            { icon: 'fas fa-gift', label: 'Becas', path: 'becas' },
            { icon: 'fas fa-graduation-cap', label: 'Academia', path: 'academia' },
            { icon: 'fas fa-cogs', label: 'Servicios', path: 'servicios' }
          ]
        },
        {
          icon: 'fas fa-clipboard-list',
          label: 'Gestión Inscripciones',
          type: 'dropdown',
          key: 'gestion-inscripciones',
          items: [
            { icon: 'fas fa-list', label: 'Estudiantes', path: 'estudiantes' },
            { icon: 'fas fa-file-contract', label: 'Compromiso Económico', path: 'compromiso' },
            { icon: 'fas fa-chart-line', label: 'Reportes', path: 'reportes' },
            { icon: 'fas fa-university', label: 'Ingresos Académicos', path: 'ingresos-academicos' },
            { icon: 'fas fa-shopping-cart', label: 'Adquisición de Servicios', path: 'adquisicion-servicios' }
          ]
        },
        {
          icon: 'fas fa-shopping-cart',
          label: 'Gestión Productos',
          type: 'dropdown',
          key: 'gestion-productos',
          items: [
            { icon: 'fas fa-warehouse', label: 'Almacén', path: 'almacenes' },
            { icon: 'fas fa-boxes', label: 'Productos', path: 'productos' },
            { icon: 'fas fa-money-bill-wave', label: 'Movimientos Gastos', path: 'movimientos-gastos' }
          ]
        }
      ];
    }

    // Para secretaria - accesos de gestión de inscripciones
    if (user?.rol === 'Secretaria') {
      return [
        ...commonItems,
        {
          icon: 'fas fa-user-secret',
          label: 'Panel de Secretaría',
          path: 'dashboard-secretaria',
          type: 'simple'
        },
        {
          icon: 'fas fa-clipboard-list',
          label: 'Gestión Inscripciones',
          type: 'dropdown',
          key: 'gestion-inscripciones-secretaria',
          items: [
            { icon: 'fas fa-list', label: 'Estudiantes', path: 'estudiantes' },
            { icon: 'fas fa-shopping-cart', label: 'Adquisición de Servicios', path: 'adquisicion-servicios' },
            { icon: 'fas fa-chart-line', label: 'Reportes', path: 'reportes' }
          ]
        }
      ];
    }

    // Para director - menús específicos
    if (user?.rol === 'Director') {
      return [
        ...commonItems,
        {
          icon: 'fas fa-user-tie',
          label: 'Panel de Dirección',
          path: 'dashboard-director',
          type: 'simple'
        },
        {
          icon: 'fas fa-clipboard-list',
          label: 'Gestión Inscripciones',
          type: 'dropdown',
          key: 'gestion-inscripciones-director',
          items: [
            { icon: 'fas fa-list', label: 'Estudiantes', path: 'estudiantes' },
            { icon: 'fas fa-file-contract', label: 'Compromiso Económico', path: 'compromiso' },
            { icon: 'fas fa-chart-line', label: 'Reportes', path: 'reportes' },
            { icon: 'fas fa-university', label: 'Ingresos Académicos', path: 'ingresos-academicos' }
          ]
        },
        {
          icon: 'fas fa-graduation-cap',
          label: 'Administración Académica',
          type: 'dropdown',
          key: 'admin-academica-director',
          items: [
            { icon: 'fas fa-gift', label: 'Becas', path: 'becas' },
            { icon: 'fas fa-graduation-cap', label: 'Academia', path: 'academia' }
          ]
        }
      ];
    }

    // Para cajero - accesos solicitados
    if (user?.rol === 'Cajero') {
      return [
        ...commonItems,
        {
          icon: 'fas fa-cash-register',
          label: 'Panel de Caja',
          path: 'dashboard-cajero',
          type: 'simple'
        },
        {
          icon: 'fas fa-clipboard-list',
          label: 'Gestión Inscripciones',
          type: 'dropdown',
          key: 'gestion-inscripciones-cajero',
          items: [
            { icon: 'fas fa-file-contract', label: 'Compromiso Económico', path: 'compromiso' },
            { icon: 'fas fa-university', label: 'Ingresos Académicos', path: 'ingresos-academicos' },
            { icon: 'fas fa-chart-line', label: 'Reportes', path: 'reportes' }
          ]
        }
      ];
    }

    // Fallback para otros roles
    return commonItems;
  };

  const menuItems = getMenuItems();

  const handleItemClick = (path) => {
    onNavigate(path);
    onClose();
  };

  const handleLogout = () => {
    onLogout();
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      <div 
        className="modal-backdrop fade show" 
        style={{ zIndex: 1040 }}
        onClick={onClose}
      ></div>
      
      {/* Modal */}
      <div 
        className="modal fade show d-block" 
        style={{ zIndex: 1050 }}
        tabIndex="-1"
      >
        <div className="modal-dialog modal-dialog-start" style={{ margin: 0, height: '100vh', maxWidth: '300px' }}>
          <div className="modal-content" style={{ 
            height: '100vh', 
            borderRadius: 0, 
            border: 'none',
            animation: 'slideInLeft 0.3s ease-out'
          }}>
            {/* Header con información del usuario */}
            <div className="modal-header bg-primary text-white" style={{ borderBottom: '1px solid #dee2e6' }}>
              <div className="d-flex align-items-center">
                <div className="bg-white rounded-circle d-flex align-items-center justify-content-center me-3" 
                     style={{ width: '40px', height: '40px' }}>
                  <i className="fas fa-user text-primary"></i>
                </div>
                <div>
                  <h6 className="mb-0">{user?.nombre || 'Usuario'}</h6>
                  <small className="opacity-75">{user?.rol || 'administrador'}</small>
                </div>
              </div>
              <button 
                type="button" 
                className="btn-close btn-close-white" 
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>
            
            {/* Body con el menú */}
            <div className="modal-body p-0" style={{ overflowY: 'auto' }}>
              <div className="list-group list-group-flush">
                {menuItems.map((item, index) => (
                  <div key={index}>
                    {item.type === 'simple' ? (
                      <button
                        className="list-group-item list-group-item-action border-0 py-3 px-4 mobile-menu-item"
                        onClick={() => handleItemClick(item.path)}
                        style={{ 
                          borderBottom: '1px solid #f8f9fa',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div className="d-flex align-items-center">
                          <i className={`${item.icon} text-primary me-3`} style={{ width: '20px' }}></i>
                          <span className="fw-medium">{item.label}</span>
                        </div>
                      </button>
                    ) : (
                      <div>
                        <button
                          className="list-group-item list-group-item-action border-0 py-3 px-4 d-flex align-items-center justify-content-between mobile-menu-item"
                          onClick={() => toggleMenu(item.key)}
                          style={{ 
                            borderBottom: '1px solid #f8f9fa',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div className="d-flex align-items-center">
                            <i className={`${item.icon} text-primary me-3`} style={{ width: '20px' }}></i>
                            <span className="fw-medium">{item.label}</span>
                          </div>
                          <i className={`fas fa-chevron-${expandedMenus[item.key] ? 'up' : 'down'} text-muted`}></i>
                        </button>
                        
                        {expandedMenus[item.key] && (
                          <div className="bg-light">
                            {item.items.map((subItem, subIndex) => (
                              <button
                                key={subIndex}
                                className="list-group-item list-group-item-action border-0 py-2 px-5 mobile-submenu-item"
                                onClick={() => handleItemClick(subItem.path)}
                                style={{ 
                                  borderBottom: '1px solid #e9ecef',
                                  transition: 'all 0.2s ease',
                                  backgroundColor: '#f8f9fa'
                                }}
                              >
                                <div className="d-flex align-items-center">
                                  <i className={`${subItem.icon} text-secondary me-3`} style={{ width: '20px', fontSize: '14px' }}></i>
                                  <span className="text-muted">{subItem.label}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            {/* Footer con cerrar sesión */}
            <div className="modal-footer border-top" style={{ padding: '1rem' }}>
              <button 
                className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center"
                onClick={handleLogout}
              >
                <i className="fas fa-sign-out-alt me-2"></i>
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ModoDispositivo;