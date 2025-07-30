import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import NotificationModal from '../components/NotificationModal';
import { useNotification } from '../hooks/useNotification';
import AuthService from '../services/authService';

function Becas() {
  const [becas, setBecas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBeca, setEditingBeca] = useState(null);
  const [formData, setFormData] = useState({
    descripcion: '',
    descuento: ''
  });

  // Estados para el menú hamburguesa
  const [menuHamburguesaVisible, setMenuHamburguesaVisible] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  // Hook para notificaciones
  const { notification, showSuccess, showError, hideNotification } = useNotification();

  useEffect(() => {
    // Obtener información del usuario para el menú hamburguesa
    const user = AuthService.getUser();
    setUserInfo(user);
    
    cargarBecas();
  }, []);

  const cargarBecas = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/becas`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setBecas(data);
      } else {
        setError('Error al cargar las becas');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const abrirModal = (beca = null) => {
    if (beca) {
      setEditingBeca(beca);
      setFormData({
        descripcion: beca.descripcion,
        descuento: beca.descuento
      });
    } else {
      setEditingBeca(null);
      setFormData({ descripcion: '', descuento: '' });
    }
    setShowModal(true);
  };

  const cerrarModal = () => {
    setShowModal(false);
    setEditingBeca(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingBeca
        ? `http://${window.location.hostname}:3001/api/becas/${editingBeca.id}`
        : `http://${window.location.hostname}:3001/api/becas`;
      const method = editingBeca ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.ok) {
        showSuccess(
          editingBeca ? 'Beca actualizada' : 'Beca creada',
          editingBeca ? 'Beca actualizada exitosamente' : 'Beca creada exitosamente'
        );
        cerrarModal();
        cargarBecas();
      } else {
        showError('Error', data.message);
      }
    } catch (err) {
      showError('Error de conexión', 'No se pudo conectar con el servidor');
    }
  };

  const eliminarBeca = async (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta beca?')) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://${window.location.hostname}:3001/api/becas/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.ok) {
          showSuccess('Beca eliminada', 'Beca eliminada exitosamente');
          cargarBecas();
        } else {
          showError('Error', data.message);
        }
      } catch {
        showError('Error de conexión', 'No se pudo conectar con el servidor');
      }
    }
  };

  // Funciones para el menú hamburguesa
  const cerrarMenuHamburguesa = () => {
    setMenuHamburguesaVisible(false);
  };

  const handleLogout = () => {
    AuthService.logout();
    window.location.href = '/login';
  };

  return (
    <div className="container mt-4">
      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <div className="d-flex justify-content-between align-items-center w-100">
            <h4 className="mb-0">Gestión de Becas</h4>
            <div className="d-flex align-items-center">
              <button className="btn btn-primary me-2" onClick={() => abrirModal()}>Nueva Beca</button>
              <button 
                className="btn btn-outline-primary d-md-none"
                onClick={() => setMenuHamburguesaVisible(true)}
                style={{ 
                  border: 'none', 
                  background: 'transparent',
                  fontSize: '1.5rem',
                  padding: '0.5rem'
                }}
              >
                <i className="fas fa-bars"></i>
              </button>
            </div>
          </div>
        </div>
        <div className="card-body">
          {loading ? (
            <div>Cargando...</div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">
                <thead className="thead-light">
                  <tr>
                    <th>ID</th>
                    <th>Descripción</th>
                    <th>Descuento (%)</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {becas.length === 0 ? (
                    <tr><td colSpan="4" className="text-center">No hay becas registradas</td></tr>
                  ) : (
                    becas.map(beca => (
                      <tr key={beca.id}>
                        <td>{beca.id}</td>
                        <td>{beca.descripcion}</td>
                        <td>{beca.descuento}</td>
                        <td>
                          <button className="btn btn-sm btn-warning me-2" onClick={() => abrirModal(beca)}>Editar</button>
                          <button className="btn btn-sm btn-danger" onClick={() => eliminarBeca(beca.id)}>Eliminar</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {/* Modal */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog">
          <div className="modal-dialog" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editingBeca ? 'Editar Beca' : 'Nueva Beca'}</h5>
                <button type="button" className="btn-close" onClick={cerrarModal}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Descripción</label>
                    <input
                      type="text"
                      className="form-control"
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Descuento (%)</label>
                    <input
                      type="number"
                      className="form-control"
                      name="descuento"
                      value={formData.descuento}
                      onChange={handleChange}
                      min="0"
                      max="100"
                      step="0.01"
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={cerrarModal}>Cancelar</button>
                  <button type="submit" className="btn btn-primary">{editingBeca ? 'Actualizar' : 'Crear'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Overlay del modal */}
      {showModal && (
        <div className="modal-backdrop fade show"></div>
      )}
      
      {/* Modal de notificaciones */}
      <NotificationModal
        isOpen={notification.isOpen}
        onClose={hideNotification}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        autoClose={notification.autoClose}
        autoCloseDelay={notification.autoCloseDelay}
      />

      {/* Modal del menú hamburguesa */}
      {menuHamburguesaVisible && (
        <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-fullscreen-sm-down">
            <div className="modal-content" style={{ 
              border: 'none', 
              borderRadius: '0',
              height: '100vh',
              maxHeight: '100vh'
            }}>
              <div className="modal-header" style={{ 
                borderBottom: '1px solid #dee2e6',
                backgroundColor: '#f8f9fa'
              }}>
                <div className="d-flex align-items-center">
                  <div className="me-3">
                    <i className="fas fa-user-circle text-primary" style={{ fontSize: '2rem' }}></i>
                  </div>
                  <div>
                    <h6 className="mb-0">{userInfo?.nombre || 'Usuario'}</h6>
                    <small className="text-muted">{userInfo?.rol || 'Rol'}</small>
                  </div>
                </div>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={cerrarMenuHamburguesa}
                ></button>
              </div>
              
              <div className="modal-body p-0">
                <div className="list-group list-group-flush">
                  <Link 
                    to="/" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-home me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Dashboard</span>
                  </Link>

                  <Link 
                    to="/usuarios" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-users me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Usuarios</span>
                  </Link>

                  <Link 
                    to="/estudiantes" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-list me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Estudiantes</span>
                  </Link>

                  <Link 
                    to="/becas" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-gift me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Becas</span>
                  </Link>

                  <Link 
                    to="/compromiso" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-file-invoice-dollar me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Compromiso Económico</span>
                  </Link>

                  <Link 
                    to="/academia" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-graduation-cap me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Academia</span>
                  </Link>

                  <Link 
                    to="/almacenes" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-warehouse me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Almacenes</span>
                  </Link>

                  <Link 
                    to="/productos" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-boxes me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Productos</span>
                  </Link>

                  <Link 
                    to="/tienda" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-store me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Tienda</span>
                  </Link>

                  <Link 
                    to="/compras-administradora" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-shopping-cart me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Compras Administradora</span>
                  </Link>

                  <Link 
                    to="/inventario-almacen" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-boxes me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Inventario de Almacén</span>
                  </Link>

                  <Link 
                    to="/reporte-ventas" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-chart-bar me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Reporte de Ventas</span>
                  </Link>

                  <Link 
                    to="/resumen-ganancias-perdidas" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-chart-line me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Ganancias y Pérdidas</span>
                  </Link>

                  <Link 
                    to="/ingresos-academicos" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-university me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Ingresos Académicos</span>
                  </Link>

                  <Link 
                    to="/movimientos-gastos" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-exchange-alt me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Movimientos y Gastos</span>
                  </Link>

                  <Link 
                    to="/reportes" 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={cerrarMenuHamburguesa}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem'
                    }}
                  >
                    <i className="fas fa-chart-bar me-3 text-primary" style={{ width: '20px' }}></i>
                    <span>Reportes Tradicionales</span>
                  </Link>

                  <button 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={handleLogout}
                    style={{ 
                      padding: '15px 20px', 
                      border: 'none', 
                      borderBottom: '1px solid #dee2e6',
                      fontSize: '1rem',
                      background: 'none',
                      width: '100%',
                      textAlign: 'left'
                    }}
                  >
                    <i className="fas fa-sign-out-alt me-3 text-danger" style={{ width: '20px' }}></i>
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Becas;