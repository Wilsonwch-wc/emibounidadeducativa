import React, { useState, useEffect } from 'react';
import ProductoModal from '../components/ProductoModal';
import DuplicarProductoModal from '../components/DuplicarProductoModal';

const Productos = () => {
  const [productos, setProductos] = useState([]);
  const [almacenes, setAlmacenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDuplicarModal, setShowDuplicarModal] = useState(false);
  const [selectedProducto, setSelectedProducto] = useState(null);
  const [productoDuplicar, setProductoDuplicar] = useState(null);
  const [filtroAlmacen, setFiltroAlmacen] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const categorias = [
    'alimentos', 'bebidas', 'farmacia', 'limpieza', 'papeleria', 
    'material escolar', 'muebles', 'tecnologia', 'ropa', 'juguetes', 
    'deportes', 'ferreteria', 'otros'
  ];

  useEffect(() => {
    fetchProductos();
    fetchAlmacenes();
  }, []);

  const fetchProductos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/productos`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProductos(data);
      } else {
        setError('Error al cargar productos');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlmacenes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/almacenes`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAlmacenes(data);
      }
    } catch (error) {
      console.error('Error al cargar almacenes:', error);
    }
  };

  const handleNuevoProducto = () => {
    setSelectedProducto(null);
    setShowModal(true);
  };

  const handleEditarProducto = (producto) => {
    setSelectedProducto(producto);
    setShowModal(true);
  };

  const handleDuplicarProducto = (producto) => {
    setProductoDuplicar(producto);
    setShowDuplicarModal(true);
  };

  const handleEliminarProducto = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este producto?')) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://${window.location.hostname}:3001/api/productos/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          fetchProductos();
        } else {
          setError('Error al eliminar producto');
        }
      } catch (error) {
        console.error('Error:', error);
        setError('Error de conexión');
      }
    }
  };

  const handleGuardarProductoDuplicado = async (formData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/productos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        fetchProductos();
        setShowDuplicarModal(false);
        setProductoDuplicar(null);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Error al duplicar producto');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Error de conexión');
    }
  };

  const handleGuardarProducto = async (formData) => {
    try {
      const token = localStorage.getItem('token');
      const url = selectedProducto 
        ? `http://${window.location.hostname}:3001/api/productos/${selectedProducto.id}`
        : `http://${window.location.hostname}:3001/api/productos`;
      
      const method = selectedProducto ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        fetchProductos();
        setShowModal(false);
        setSelectedProducto(null);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Error al guardar producto');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Error de conexión');
    }
  };

  // Filtrar productos
  const productosFiltrados = productos.filter(producto => {
    const cumpleFiltroAlmacen = !filtroAlmacen || producto.almacen_id.toString() === filtroAlmacen;
    const cumpleFiltroCategoria = !filtroCategoria || producto.categoria.toLowerCase() === filtroCategoria.toLowerCase();
    const cumpleBusqueda = !busqueda || 
      producto.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (producto.codigo && producto.codigo.toLowerCase().includes(busqueda.toLowerCase()));
    
    return cumpleFiltroAlmacen && cumpleFiltroCategoria && cumpleBusqueda;
  });

  if (loading) {
    return (
      <div className="container">
        <div className="page-inner">
          <div className="d-flex align-items-left align-items-md-center flex-column flex-md-row pt-2 pb-4">
            <div>
              <h3 className="fw-bold mb-3">Productos</h3>
            </div>
          </div>
          <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '400px' }}>
            <div className="spinner-border text-primary" role="status">
              <span className="sr-only">Cargando...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-inner">
        <div className="d-flex align-items-left align-items-md-center flex-column flex-md-row pt-2 pb-4">
          <div>
            <h3 className="fw-bold mb-3">Gestión de Productos</h3>
            <h6 className="op-7 mb-2">Administración de productos del inventario</h6>
          </div>
          <div className="ms-md-auto py-2 py-md-0">
            <button 
              className="btn btn-primary btn-round"
              onClick={handleNuevoProducto}
            >
              <i className="fa fa-plus"></i> Nuevo Producto
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="fa fa-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Estadísticas rápidas */}
        <div className="row mb-4">
          <div className="col-sm-6 col-md-3">
            <div className="card card-stats card-round">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-icon">
                    <div className="icon-big text-center icon-primary bubble-shadow-small">
                      <i className="fas fa-boxes"></i>
                    </div>
                  </div>
                  <div className="col col-stats ms-3 ms-sm-0">
                    <div className="numbers">
                      <p className="card-category">Total Productos</p>
                      <h4 className="card-title">{productos.length}</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <div className="card card-stats card-round">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-icon">
                    <div className="icon-big text-center icon-danger bubble-shadow-small">
                      <i className="fas fa-exclamation-triangle"></i>
                    </div>
                  </div>
                  <div className="col col-stats ms-3 ms-sm-0">
                    <div className="numbers">
                      <p className="card-category">Stock Crítico</p>
                      <h4 className="card-title">
                        {productos.filter(p => p.stock <= 5).length}
                      </h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <div className="card card-stats card-round">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-icon">
                    <div className="icon-big text-center icon-warning bubble-shadow-small">
                      <i className="fas fa-clock"></i>
                    </div>
                  </div>
                  <div className="col col-stats ms-3 ms-sm-0">
                    <div className="numbers">
                      <p className="card-category">Productos Perecederos</p>
                      <h4 className="card-title">
                        {productos.filter(p => p.tipo_producto === 'perecedero').length}
                      </h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <div className="card card-stats card-round">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-icon">
                    <div className="icon-big text-center icon-success bubble-shadow-small">
                      <i className="fas fa-warehouse"></i>
                    </div>
                  </div>
                  <div className="col col-stats ms-3 ms-sm-0">
                    <div className="numbers">
                      <p className="card-category">Almacenes</p>
                      <h4 className="card-title">{almacenes.length}</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12">
            <div className="card">
              <div className="card-header">
                <div className="d-flex align-items-center">
                  <h4 className="card-title">Lista de Productos</h4>
                </div>
              </div>
              <div className="card-body">
                {/* Filtros */}
                <div className="row mb-3">
                  <div className="col-md-3">
                    <label className="form-label">Almacén</label>
                    <select 
                      className="form-control"
                      value={filtroAlmacen}
                      onChange={(e) => setFiltroAlmacen(e.target.value)}
                    >
                      <option value="">Todos los almacenes</option>
                      {almacenes.map(almacen => (
                        <option key={almacen.id} value={almacen.id}>
                          {almacen.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Categoría</label>
                    <select 
                      className="form-control"
                      value={filtroCategoria}
                      onChange={(e) => setFiltroCategoria(e.target.value)}
                    >
                      <option value="">Todas las categorías</option>
                      {categorias.map(categoria => (
                        <option key={categoria} value={categoria}>
                          {categoria.charAt(0).toUpperCase() + categoria.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Buscar</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Buscar por nombre, código..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </div>
                  <div className="col-md-3 d-flex align-items-end">
                    <button 
                      className="btn btn-secondary"
                      onClick={() => {
                        setFiltroAlmacen('');
                        setFiltroCategoria('');
                        setBusqueda('');
                      }}
                    >
                      <i className="fa fa-refresh"></i> Limpiar Filtros
                    </button>
                  </div>
                </div>

                {/* Tabla de productos */}
                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead>
                      <tr>
                        <th>Imagen</th>
                        <th>Código</th>
                        <th>Nombre</th>
                        <th>Categoría</th>
                        <th>Almacén</th>
                        <th>Stock</th>
                        <th>Precio Compra</th>
                        <th>Precio Venta</th>
                        <th>Fecha Vencimiento</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productosFiltrados.length === 0 ? (
                        <tr>
                          <td colSpan="10" className="text-center">
                            No se encontraron productos
                          </td>
                        </tr>
                      ) : (
                        productosFiltrados.map(producto => (
                          <tr key={producto.id}>
                            <td>
                              {producto.imagen ? (
                                <img 
                                  src={`http://${window.location.hostname}:3001/uploads/${producto.imagen}`}
                                  alt={producto.nombre}
                                  style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                                  className="rounded"
                                />
                              ) : (
                                <div 
                                  className="bg-secondary rounded d-flex align-items-center justify-content-center"
                                  style={{ width: '50px', height: '50px' }}
                                >
                                  <i className="fa fa-image text-white"></i>
                                </div>
                              )}
                            </td>
                            <td>
                              {producto.codigo ? (
                                <code>{producto.codigo}</code>
                              ) : (
                                <span className="text-muted">Sin código</span>
                              )}
                            </td>
                            <td>
                              <strong>{producto.nombre}</strong>
                              {producto.descripcion && (
                                <div className="text-muted small">{producto.descripcion}</div>
                              )}
                            </td>
                            <td>
                              <span className="badge badge-secondary">
                                {producto.categoria}
                              </span>
                            </td>
                            <td>{producto.almacen_nombre}</td>
                            <td>
                              <span className={`badge ${producto.stock <= 5 ? 'badge-danger' : 'badge-success'}`}>
                                {producto.stock} {producto.unidad}
                              </span>
                            </td>
                            <td>
                              <strong>${parseFloat(producto.precio_unitario || 0).toFixed(2)}</strong>
                            </td>
                            <td>
                              <strong>${parseFloat(producto.precio_salida || 0).toFixed(2)}</strong>
                            </td>
                            <td>
                              {producto.fecha_vencimiento ? (
                                <span className="text-warning">
                                  {new Date(producto.fecha_vencimiento).toLocaleDateString()}
                                </span>
                              ) : (
                                <span className="text-muted">No aplica</span>
                              )}
                            </td>
                            <td>
                              <div className="btn-group" role="group">
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => handleEditarProducto(producto)}
                                  title="Editar"
                                >
                                  <i className="fa fa-edit"></i>
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-info"
                                  onClick={() => handleDuplicarProducto(producto)}
                                  title="Duplicar Producto"
                                >
                                  <i className="fa fa-copy"></i>
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => handleEliminarProducto(producto.id)}
                                  title="Eliminar"
                                >
                                  <i className="fa fa-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal de Producto */}
        {showModal && (
          <ProductoModal
            isOpen={showModal}
            onClose={() => {
              setShowModal(false);
              setSelectedProducto(null);
            }}
            producto={selectedProducto}
            almacenes={almacenes}
            onSave={handleGuardarProducto}
          />
        )}

        {/* Modal de Duplicar Producto */}
        {showDuplicarModal && (
          <DuplicarProductoModal
            isOpen={showDuplicarModal}
            onClose={() => {
              setShowDuplicarModal(false);
              setProductoDuplicar(null);
            }}
            producto={productoDuplicar}
            almacenes={almacenes}
            onSave={handleGuardarProductoDuplicado}
          />
        )}
      </div>
    </div>
  );
};

export default Productos;