import React, { useState, useEffect } from "react";
import { Link } from 'react-router-dom';
import NotificationModal from '../components/NotificationModal';
import { useNotification } from '../hooks/useNotification';
import AuthService from '../services/authService';

const API_URL = `http://${window.location.hostname}:3001/api`;

function Academia() {
  const [tab, setTab] = useState("niveles");
  
  // Estados para el menú hamburguesa
  const [menuHamburguesaVisible, setMenuHamburguesaVisible] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  
  // Hook para notificaciones
  const { notification, showSuccess, showError, showWarning, hideNotification } = useNotification();
  
  useEffect(() => {
    // Obtener información del usuario para el menú hamburguesa
    const user = AuthService.getUser();
    setUserInfo(user);
  }, []);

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
      {/* Header con botón hamburguesa para móviles */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Academia</h2>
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

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button className={`nav-link ${tab === "niveles" ? "active" : ""}`} onClick={() => setTab("niveles")}>Niveles</button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === "cursos" ? "active" : ""}`} onClick={() => setTab("cursos")}>Cursos</button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === "bloques-generales" ? "active" : ""}`} onClick={() => setTab("bloques-generales")}>Bloques Generales</button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === "bloque-curso" ? "active" : ""}`} onClick={() => setTab("bloque-curso")}>Asignar Bloques a Cursos</button>
        </li>
      </ul>
      {tab === "niveles" && <Niveles showSuccess={showSuccess} showError={showError} />}
      {tab === "cursos" && <Cursos showSuccess={showSuccess} showError={showError} showWarning={showWarning} />}
      {tab === "bloques-generales" && <BloquesGenerales showSuccess={showSuccess} showError={showError} showWarning={showWarning} />}
      {tab === "bloque-curso" && <BloqueCurso showSuccess={showSuccess} showError={showError} showWarning={showWarning} />}
      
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

function Niveles({ showSuccess, showError }) {
  const [niveles, setNiveles] = useState([]);
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [editId, setEditId] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [editPrecio, setEditPrecio] = useState("");

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/niveles`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setNiveles);
  }, []);

  const agregarNivel = e => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/niveles`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nombre, precio })
    })
      .then(res => res.json())
      .then(nuevo => setNiveles([...niveles, { id: nuevo.id, nombre: nuevo.nombre, precio: nuevo.precio }]));
    setNombre("");
    setPrecio("");
  };

  const eliminarNivel = id => {
    if (!window.confirm("¿Seguro que deseas eliminar este nivel?")) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/niveles/${id}`, { 
      method: "DELETE",
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(() => setNiveles(niveles.filter(n => n.id !== id)));
  };

  const iniciarEdicion = (id, nombre, precio) => {
    setEditId(id);
    setEditNombre(nombre);
    setEditPrecio(precio);
  };

  const guardarEdicion = e => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/niveles/${editId}`, {
      method: "PUT",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nombre: editNombre, precio: editPrecio })
    })
      .then(() => {
        setNiveles(niveles.map(n => n.id === editId ? { ...n, nombre: editNombre, precio: editPrecio } : n));
        setEditId(null);
        setEditNombre("");
        setEditPrecio("");
      });
  };

  return (
    <div>
      <h4>Agregar Nivel</h4>
      <form onSubmit={agregarNivel} className="mb-3 d-flex gap-2 align-items-center">
        <input value={nombre} onChange={e => setNombre(e.target.value)} required placeholder="Nombre del nivel" className="form-control w-25" />
        <input value={precio} onChange={e => setPrecio(e.target.value)} required placeholder="Precio" type="number" min="0" className="form-control w-25" />
        <button className="btn btn-primary" type="submit">Agregar</button>
      </form>
      <h5>Niveles existentes</h5>
      <ul className="list-group w-75">
        {niveles.map(n => (
          <li key={n.id} className="list-group-item d-flex justify-content-between align-items-center">
            {editId === n.id ? (
              <form onSubmit={guardarEdicion} className="d-flex w-100 gap-2 align-items-center">
                <input value={editNombre} onChange={e => setEditNombre(e.target.value)} className="form-control w-25" required />
                <input value={editPrecio} onChange={e => setEditPrecio(e.target.value)} className="form-control w-25" type="number" min="0" required />
                <button className="btn btn-success btn-sm" type="submit">Guardar</button>
                <button className="btn btn-secondary btn-sm" type="button" onClick={() => setEditId(null)}>Cancelar</button>
              </form>
            ) : (
              <>
                <span>{n.nombre} - <b>${n.precio}</b></span>
                <div>
                  <button className="btn btn-warning btn-sm me-2" onClick={() => iniciarEdicion(n.id, n.nombre, n.precio)}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => eliminarNivel(n.id)}>Eliminar</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Cursos({ showSuccess, showError, showWarning }) {
  const [niveles, setNiveles] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [nivelId, setNivelId] = useState("");
  const [nombre, setNombre] = useState("");
  const [editId, setEditId] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [editNivelId, setEditNivelId] = useState("");
  const [filtroNivelId, setFiltroNivelId] = useState("");

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/niveles`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setNiveles);
    fetch(`${API_URL}/cursos`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setCursos);
  }, []);

  // Filtrar cursos por nivel seleccionado
  const cursosFiltrados = filtroNivelId ? cursos.filter(c => c.nivel_id == filtroNivelId) : cursos;

  const agregarCurso = e => {
    e.preventDefault();
    // Validar que no exista un curso con el mismo nombre en el mismo nivel
    if (cursos.some(c => c.nivel_id == nivelId && c.nombre.trim().toLowerCase() === nombre.trim().toLowerCase())) {
      showWarning("Curso duplicado", "Ya existe un curso con ese nombre en el nivel seleccionado.");
      return;
    }
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/cursos`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nivel_id: nivelId, nombre })
    })
      .then(res => res.json())
      .then(nuevo => setCursos([...cursos, { id: nuevo.id, nivel_id: nuevo.nivel_id, nombre: nuevo.nombre }]));
    setNombre("");
  };

  const eliminarCurso = id => {
    if (!window.confirm("¿Seguro que deseas eliminar este curso?")) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/cursos/${id}`, { 
      method: "DELETE",
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(() => setCursos(cursos.filter(c => c.id !== id)));
  };

  const iniciarEdicion = (id, nivel_id, nombre) => {
    setEditId(id);
    setEditNivelId(nivel_id);
    setEditNombre(nombre);
  };

  const guardarEdicion = e => {
    e.preventDefault();
    // Validar que no exista un curso con el mismo nombre en el mismo nivel (excepto el que se está editando)
    if (cursos.some(c => c.id !== editId && c.nivel_id == editNivelId && c.nombre.trim().toLowerCase() === editNombre.trim().toLowerCase())) {
      showWarning("Curso duplicado", "Ya existe un curso con ese nombre en el nivel seleccionado.");
      return;
    }
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/cursos/${editId}`, {
      method: "PUT",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nivel_id: editNivelId, nombre: editNombre })
    })
      .then(() => {
        setCursos(cursos.map(c => c.id === editId ? { ...c, nivel_id: editNivelId, nombre: editNombre } : c));
        setEditId(null);
        setEditNivelId("");
        setEditNombre("");
      });
  };

  return (
    <div>
      <h4>Agregar Curso</h4>
      <form onSubmit={agregarCurso} className="mb-3">
        <select value={nivelId} onChange={e => setNivelId(e.target.value)} required className="form-select w-25 d-inline">
          <option value="">Selecciona un nivel</option>
          {niveles.map(n => <option key={n.id} value={n.id}>{n.nombre}</option>)}
        </select>
        <input value={nombre} onChange={e => setNombre(e.target.value)} required placeholder="Nombre del curso" className="form-control w-25 d-inline ms-2" />
        <button className="btn btn-primary ms-2" type="submit">Agregar</button>
      </form>
      <div className="mb-2">
        <label>Filtrar por nivel: </label>
        <select value={filtroNivelId} onChange={e => setFiltroNivelId(e.target.value)} className="form-select w-25 d-inline ms-2">
          <option value="">Todos</option>
          {niveles.map(n => <option key={n.id} value={n.id}>{n.nombre}</option>)}
        </select>
        <span className="ms-3">Cantidad de cursos: <b>{cursosFiltrados.length}</b></span>
      </div>
      <h5>Cursos existentes</h5>
      <ul className="list-group w-75">
        {cursosFiltrados.map(c => (
          <li key={c.id} className="list-group-item d-flex justify-content-between align-items-center">
            {editId === c.id ? (
              <form onSubmit={guardarEdicion} className="d-flex w-100">
                <select value={editNivelId} onChange={e => setEditNivelId(e.target.value)} className="form-select w-25">
                  {niveles.map(n => <option key={n.id} value={n.id}>{n.nombre}</option>)}
                </select>
                <input value={editNombre} onChange={e => setEditNombre(e.target.value)} className="form-control ms-2" required />
                <button className="btn btn-success btn-sm ms-2" type="submit">Guardar</button>
                <button className="btn btn-secondary btn-sm ms-2" type="button" onClick={() => setEditId(null)}>Cancelar</button>
              </form>
            ) : (
              <>
                <span>{c.nombre} (Nivel: {niveles.find(n => n.id === c.nivel_id)?.nombre || "?"})</span>
                <div>
                  <button className="btn btn-warning btn-sm me-2" onClick={() => iniciarEdicion(c.id, c.nivel_id, c.nombre)}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => eliminarCurso(c.id)}>Eliminar</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BloquesGenerales({ showSuccess, showError, showWarning }) {
  const [bloques, setBloques] = useState([]);
  const [descripcion, setDescripcion] = useState("");
  const [editId, setEditId] = useState(null);
  const [editDescripcion, setEditDescripcion] = useState("");

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloques-generales`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setBloques);
  }, []);

  const agregarBloque = e => {
    e.preventDefault();
    if (bloques.some(b => b.descripcion.trim().toLowerCase() === descripcion.trim().toLowerCase())) {
      showWarning("Bloque duplicado", "Ya existe un bloque con esa descripción.");
      return;
    }
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloques-generales`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ descripcion })
    })
      .then(res => res.json())
      .then(nuevo => setBloques([...bloques, { id: nuevo.id, descripcion: nuevo.descripcion }]));
    setDescripcion("");
  };

  const eliminarBloque = id => {
    if (!window.confirm("¿Seguro que deseas eliminar este bloque?")) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloques-generales/${id}`, { 
      method: "DELETE",
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(() => setBloques(bloques.filter(b => b.id !== id)));
  };

  const iniciarEdicion = (id, descripcion) => {
    setEditId(id);
    setEditDescripcion(descripcion);
  };

  const guardarEdicion = e => {
    e.preventDefault();
    if (bloques.some(b => b.id !== editId && b.descripcion.trim().toLowerCase() === editDescripcion.trim().toLowerCase())) {
      showWarning("Bloque duplicado", "Ya existe un bloque con esa descripción.");
      return;
    }
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloques-generales/${editId}`, {
      method: "PUT",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ descripcion: editDescripcion })
    })
      .then(() => {
        setBloques(bloques.map(b => b.id === editId ? { ...b, descripcion: editDescripcion } : b));
        setEditId(null);
        setEditDescripcion("");
      });
  };

  return (
    <div>
      <h4>Bloques Generales</h4>
      <form onSubmit={agregarBloque} className="mb-3">
        <input value={descripcion} onChange={e => setDescripcion(e.target.value)} required placeholder="Descripción del bloque" className="form-control w-50 d-inline" />
        <button className="btn btn-primary ms-2" type="submit">Agregar</button>
      </form>
      <h5>Lista de Bloques</h5>
      <ul className="list-group w-50">
        {bloques.map(b => (
          <li key={b.id} className="list-group-item d-flex justify-content-between align-items-center">
            {editId === b.id ? (
              <form onSubmit={guardarEdicion} className="d-flex w-100">
                <input value={editDescripcion} onChange={e => setEditDescripcion(e.target.value)} className="form-control" required />
                <button className="btn btn-success btn-sm ms-2" type="submit">Guardar</button>
                <button className="btn btn-secondary btn-sm ms-2" type="button" onClick={() => setEditId(null)}>Cancelar</button>
              </form>
            ) : (
              <>
                <span>{b.descripcion}</span>
                <div>
                  <button className="btn btn-warning btn-sm me-2" onClick={() => iniciarEdicion(b.id, b.descripcion)}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => eliminarBloque(b.id)}>Eliminar</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BloqueCurso({ showSuccess, showError, showWarning }) {
  const [bloques, setBloques] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);
  const [bloqueId, setBloqueId] = useState("");
  const [cursoId, setCursoId] = useState("");
  const [filtroCursoId, setFiltroCursoId] = useState("");
  const [filtroBloqueId, setFiltroBloqueId] = useState("");
  const [niveles, setNiveles] = useState([]);

  // Función para recargar bloques, cursos y niveles
  const recargarBloquesCursosNiveles = () => {
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloques-generales`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setBloques);
    fetch(`${API_URL}/cursos`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setCursos);
    fetch(`${API_URL}/niveles`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setNiveles);
  };

  // Cargar datos al inicio
  useEffect(() => {
    recargarBloquesCursosNiveles();
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloque_curso`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setAsignaciones);
  }, []);

  // Filtrar asignaciones
  const asignacionesFiltradas = asignaciones.filter(a => {
    let ok = true;
    if (filtroCursoId) ok = ok && a.curso_id == filtroCursoId;
    if (filtroBloqueId) ok = ok && a.bloque_id == filtroBloqueId;
    return ok;
  });

  const agregarAsignacion = e => {
    e.preventDefault();
    if (asignaciones.some(a => a.bloque_id == bloqueId && a.curso_id == cursoId)) {
      showWarning("Asignación duplicada", "Ya existe esa asignación de bloque a curso.");
      return;
    }
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloque_curso`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ bloque_id: bloqueId, curso_id: cursoId })
    })
      .then(res => res.json())
      .then(() => {
        // Recargar datos para evitar mostrar ?
        recargarBloquesCursosNiveles();
        const token = localStorage.getItem('token');
        fetch(`${API_URL}/bloque_curso`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }).then(res => res.json()).then(setAsignaciones);
      });
  };

  const eliminarAsignacion = id => {
    if (!window.confirm("¿Seguro que deseas eliminar esta asignación?")) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/bloque_curso/${id}`, { 
      method: "DELETE",
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(() => setAsignaciones(asignaciones.filter(a => a.id !== id)));
  };

  // Función para obtener el nombre del nivel dado el curso_id
  const getNivelNombre = (curso_id) => {
    const curso = cursos.find(c => c.id === curso_id);
    if (!curso) return "?";
    const nivel = niveles.find(n => n.id === curso.nivel_id);
    return nivel ? nivel.nombre : "?";
  };

  return (
    <div>
      <h4>Asignar Bloques a Cursos</h4>
      <form onSubmit={agregarAsignacion} className="mb-3">
        <select value={bloqueId} onChange={e => setBloqueId(e.target.value)} required className="form-select w-25 d-inline">
          <option value="">Selecciona un bloque</option>
          {bloques.map(b => <option key={b.id} value={b.id}>{b.descripcion}</option>)}
        </select>
        <select value={cursoId} onChange={e => setCursoId(e.target.value)} required className="form-select w-25 d-inline ms-2">
          <option value="">Selecciona un curso</option>
          {cursos.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <button className="btn btn-primary ms-2" type="submit">Asignar</button>
      </form>
      <div className="mb-2">
        <label>Filtrar por curso: </label>
        <select value={filtroCursoId} onChange={e => setFiltroCursoId(e.target.value)} className="form-select w-25 d-inline ms-2">
          <option value="">Todos</option>
          {cursos.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <label className="ms-3">Filtrar por bloque: </label>
        <select value={filtroBloqueId} onChange={e => setFiltroBloqueId(e.target.value)} className="form-select w-25 d-inline ms-2">
          <option value="">Todos</option>
          {bloques.map(b => <option key={b.id} value={b.id}>{b.descripcion}</option>)}
        </select>
        <span className="ms-3">Cantidad de asignaciones: <b>{asignacionesFiltradas.length}</b></span>
      </div>
      <h5>Asignaciones actuales</h5>
      <ul className="list-group w-75">
        {asignacionesFiltradas.map(a => {
          const bloqueDesc = bloques.find(b => b.id === a.bloque_id)?.descripcion || "(sin datos)";
          const cursoObj = cursos.find(c => c.id === a.curso_id);
          const cursoNombre = cursoObj?.nombre || "(sin datos)";
          const nivelNombre = getNivelNombre(a.curso_id);
          return (
            <li key={a.id} className="list-group-item d-flex justify-content-between align-items-center">
              <span>Bloque: {bloqueDesc} - Curso: {cursoNombre} del NIVEL {nivelNombre.toUpperCase()}</span>
              <button className="btn btn-danger btn-sm" onClick={() => eliminarAsignacion(a.id)}>Eliminar</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default Academia;