import React, { useState, useEffect, useCallback } from 'react';
import AuthService from '../services/authService';
import { formatCurrency } from '../utils/numberUtils';

function GestionLotesModal({ producto, isOpen, onClose, onLoteCreado }) {
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [resumen, setResumen] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [loteEditando, setLoteEditando] = useState(null);
  const [ajusteStockModalVisible, setAjusteStockModalVisible] = useState(false);
  const [loteAjustando, setLoteAjustando] = useState(null);
  const [editForm, setEditForm] = useState({
    codigo_lote: '',
    titulo_lote: '',
    precio_compra: '',
    precio_venta: '',
    stock_actual: '',
    fecha_vencimiento: '',
    proveedor: '',
    observaciones: '',
    estado: 'activo'
  });
  const [ajusteForm, setAjusteForm] = useState({
    cantidad: ''
  });
  
  // Estados del formulario
  const [nuevoLote, setNuevoLote] = useState({
    codigo_lote: '',
    titulo_lote: '',
    precio_compra: '',
    precio_venta: '',
    stock_inicial: '',
    fecha_vencimiento: '',
    proveedor: '',
    observaciones: ''
  });

  const fetchLotes = useCallback(async () => {
    if (!producto?.id) return;
    
    setLoading(true);
    try {
      const token = AuthService.getToken();
      const res = await fetch(`http://${window.location.hostname}:3001/api/productos/${producto.id}/lotes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Error al cargar lotes');
      
      const data = await res.json();
      setLotes(data.lotes || []);
    } catch (error) {
      setError('Error al cargar lotes: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [producto?.id]);

  const fetchResumen = useCallback(async () => {
    if (!producto?.id) return;
    
    try {
      const token = AuthService.getToken();
      const res = await fetch(`http://${window.location.hostname}:3001/api/productos/${producto.id}/resumen-lotes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Error al cargar resumen');
      
      const data = await res.json();
      setResumen(data.resumen);
    } catch (error) {
      console.error('Error al cargar resumen:', error);
    }
  }, [producto?.id]);

  useEffect(() => {
    if (isOpen && producto) {
      fetchLotes();
      fetchResumen();
    }
  }, [isOpen, producto, fetchLotes, fetchResumen]);

  // Función para generar el siguiente código de lote
  const generarSiguienteCodigo = () => {
    if (!producto?.nombre) return 'LOT01';
    
    if (!lotes || lotes.length === 0) {
      // Si no hay lotes, generar el primer código basado en el nombre del producto
      const prefijo = producto.nombre.substring(0, 3).toUpperCase();
      return `${prefijo}01`;
    }

    // Obtener el último código de lote
    const ultimoLote = lotes.reduce((prev, current) => {
      const prevNum = parseInt(prev.codigo_lote.replace(/\D/g, ''));
      const currentNum = parseInt(current.codigo_lote.replace(/\D/g, ''));
      return currentNum > prevNum ? current : prev;
    });

    // Extraer el prefijo y número del último código
    const ultimoCodigo = ultimoLote.codigo_lote;
    const match = ultimoCodigo.match(/^([A-Z]+)(\d+)$/);
    
    if (match) {
      const [, prefijo, numero] = match;
      const siguienteNumero = parseInt(numero) + 1;
      return `${prefijo}${siguienteNumero.toString().padStart(2, '0')}`;
    } else {
      // Si no coincide el patrón, generar basado en el nombre del producto
      const prefijo = producto.nombre.substring(0, 3).toUpperCase();
      const siguienteNumero = lotes.length + 1;
      return `${prefijo}${siguienteNumero.toString().padStart(2, '0')}`;
    }
  };

  // Función para obtener el último proveedor usado
  const obtenerUltimoProveedor = () => {
    if (!lotes || lotes.length === 0) return '';
    
    // Buscar el último lote con proveedor
    const lotesConProveedor = lotes.filter(lote => lote.proveedor && lote.proveedor.trim() !== '');
    if (lotesConProveedor.length === 0) return '';
    
    // Retornar el proveedor del último lote
    return lotesConProveedor[lotesConProveedor.length - 1].proveedor;
  };

  const handleCrearLote = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!producto?.id) {
      setError('Error: Producto no válido');
      return;
    }

    try {
      const token = AuthService.getToken();
      const formData = new FormData();
      Object.entries(nuevoLote).forEach(([k, v]) => {
        if (k === 'imagen_lote') return; // evitar adjuntarlo dos veces
        if (v !== undefined && v !== null && v !== '') formData.append(k, v);
      });
      if (nuevoLote.imagen_lote instanceof File) {
        formData.append('imagen_lote', nuevoLote.imagen_lote);
      }
      const res = await fetch(`http://${window.location.hostname}:3001/api/productos/${producto.id}/lotes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      
      if (!data.ok) {
        throw new Error(data.message || 'Error al crear lote');
      }

      setMensaje('Lote creado exitosamente');
      setNuevoLote({
        codigo_lote: '',
        titulo_lote: '',
        precio_compra: '',
        precio_venta: '',
        stock_inicial: '',
        fecha_vencimiento: '',
        proveedor: '',
        observaciones: ''
      });
      setMostrarFormulario(false);
      
      // Recargar lotes y resumen
      fetchLotes();
      fetchResumen();
      
      if (onLoteCreado) {
        onLoteCreado();
      }
      
      setTimeout(() => setMensaje(''), 3000);
      
    } catch (error) {
      setError('Error al crear lote: ' + error.message);
    }
  };

  const abrirEditarLote = (lote) => {
    setLoteEditando(lote);
    setEditForm({
      codigo_lote: lote.codigo_lote || '',
      titulo_lote: lote.titulo_lote || '',
      precio_compra: lote.precio_compra ?? '',
      precio_venta: lote.precio_venta ?? '',
      stock_actual: lote.stock_actual ?? '',
      fecha_vencimiento: lote.fecha_vencimiento ? new Date(lote.fecha_vencimiento).toISOString().slice(0, 10) : '',
      proveedor: lote.proveedor || '',
      observaciones: lote.observaciones || '',
      estado: lote.estado || 'activo'
    });
    setEditModalVisible(true);
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    if (!loteEditando) return;

    try {
      const token = AuthService.getToken();
      const formData = new FormData();
      Object.entries(editForm).forEach(([k, v]) => {
        if (k === 'imagen_lote') return; // evitar adjuntarlo dos veces
        if (v !== undefined && v !== null) formData.append(k, v);
      });
      if (editForm.imagen_lote instanceof File) {
        formData.append('imagen_lote', editForm.imagen_lote);
      }
      const res = await fetch(`http://${window.location.hostname}:3001/api/lotes/${loteEditando.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!data.ok) {
        throw new Error(data.message || 'Error al actualizar lote');
      }

      setMensaje('Lote actualizado exitosamente');
      setEditModalVisible(false);
      setLoteEditando(null);
      await fetchLotes();
      await fetchResumen();
      if (onLoteCreado) onLoteCreado();
      setTimeout(() => setMensaje(''), 3000);
    } catch (err) {
      setError('Error al actualizar lote: ' + err.message);
    }
  };

  const abrirAjustarStock = (lote) => {
    setLoteAjustando(lote);
    setAjusteForm({
      cantidad: lote.stock_actual.toString()
    });
    setAjusteStockModalVisible(true);
  };

  const handleAjustarStock = async () => {
    if (!loteAjustando) return;

    try {
      const token = AuthService.getToken();
      const cantidadActual = Number(ajusteForm.cantidad);
      
      if (isNaN(cantidadActual) || cantidadActual < 0) {
        setError('La cantidad debe ser un número válido mayor o igual a 0');
        return;
      }

      const res = await fetch(`http://${window.location.hostname}:3001/api/lotes/${loteAjustando.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          codigo_lote: loteAjustando.codigo_lote,
          precio_compra: loteAjustando.precio_compra,
          precio_venta: loteAjustando.precio_venta,
          stock_actual: cantidadActual,
          fecha_vencimiento: loteAjustando.fecha_vencimiento ? loteAjustando.fecha_vencimiento.split('T')[0] : null,
          proveedor: loteAjustando.proveedor,
          observaciones: loteAjustando.observaciones,
          estado: loteAjustando.estado
        })
      });

      const data = await res.json();
      if (!data.ok) {
        throw new Error(data.message || 'Error al actualizar stock');
      }

      const mensaje = data.stock_inicial_actualizado 
        ? 'Stock actualizado exitosamente. El stock inicial también fue actualizado.'
        : 'Stock actualizado exitosamente';
      setMensaje(mensaje);
      setAjusteStockModalVisible(false);
      setLoteAjustando(null);
      await fetchLotes();
      await fetchResumen();
      if (onLoteCreado) onLoteCreado();
      setTimeout(() => setMensaje(''), 3000);
    } catch (err) {
      setError('Error al actualizar stock: ' + err.message);
    }
  };

  const ajustarCantidad = (operacion) => {
    const cantidadActual = Number(ajusteForm.cantidad) || 0;
    let nuevaCantidad;
    
    if (operacion === 'sumar') {
      nuevaCantidad = cantidadActual + 1;
    } else {
      nuevaCantidad = Math.max(0, cantidadActual - 1);
    }
    
    setAjusteForm({ ...ajusteForm, cantidad: nuevaCantidad.toString() });
  };

  const getEstadoBadge = (lote) => {
    if (lote.estado === 'vencido') return 'bg-danger';
    if (lote.estado === 'agotado') return 'bg-warning';
    if (lote.estado_vencimiento === 'por_vencer') return 'bg-warning';
    return 'bg-success';
  };

  const getEstadoTexto = (lote) => {
    if (lote.estado === 'vencido') return 'Vencido';
    if (lote.estado === 'agotado') return 'Agotado';
    if (lote.estado_vencimiento === 'por_vencer') return 'Por vencer';
    return 'Activo';
  };

  if (!isOpen || !producto) return null;

  return (
    <>
    <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">
              <i className="fas fa-boxes me-2"></i>
              Gestión de Lotes - {producto.nombre}
            </h5>
            <button 
              type="button" 
              className="btn-close btn-close-white" 
              onClick={onClose}
            ></button>
          </div>
          
          <div className="modal-body">
            {error && <div className="alert alert-danger">{error}</div>}
            {mensaje && <div className="alert alert-success">{mensaje}</div>}
            
            {/* Resumen de lotes */}
            {resumen && (
              <div className="row mb-4">
                <div className="col-md-3">
                  <div className="card bg-primary text-white">
                    <div className="card-body text-center">
                      <h5 className="card-title">{resumen.total_lotes}</h5>
                      <p className="card-text">Total Lotes</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="card bg-success text-white">
                    <div className="card-body text-center">
                      <h5 className="card-title">{resumen.lotes_activos}</h5>
                      <p className="card-text">Lotes Activos</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="card bg-info text-white">
                    <div className="card-body text-center">
                      <h5 className="card-title">{resumen.stock_total_activo}</h5>
                      <p className="card-text">Stock Total</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="card bg-warning text-white">
                    <div className="card-body text-center">
                      <h5 className="card-title">
                        {formatCurrency(resumen.precio_venta_promedio)}
                      </h5>
                      <p className="card-text">Precio Promedio</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Botón para agregar nuevo lote */}
            <div className="mb-3">
              <button
                className="btn btn-success"
                onClick={() => {
                  if (!mostrarFormulario) {
                    // Auto-generar código y pre-llenar proveedor
                    const siguienteCodigo = generarSiguienteCodigo();
                    const ultimoProveedor = obtenerUltimoProveedor();
                    
                    setNuevoLote({
                      codigo_lote: siguienteCodigo,
                      precio_compra: '',
                      precio_venta: '',
                      stock_inicial: '',
                      fecha_vencimiento: '',
                      proveedor: ultimoProveedor,
                      observaciones: ''
                    });
                  }
                  setMostrarFormulario(!mostrarFormulario);
                }}
              >
                <i className="fas fa-plus me-2"></i>
                {mostrarFormulario ? 'Cancelar' : 'Agregar Nuevo Lote'}
              </button>
            </div>

            {/* Formulario para nuevo lote */}
            {mostrarFormulario && (
              <div className="card mb-4">
                <div className="card-header">
                  <h6 className="mb-0">Nuevo Lote</h6>
                </div>
                <div className="card-body">
                  <form onSubmit={handleCrearLote}>
                    <div className="row">
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Código del Lote *</label>
                          <div className="input-group">
                            <input 
                              type="text" 
                              className="form-control"
                              value={nuevoLote.codigo_lote}
                              onChange={(e) => setNuevoLote({...nuevoLote, codigo_lote: e.target.value})}
                              required
                              placeholder="Ej: PEP01"
                            />
                            <button 
                              type="button" 
                              className="btn btn-outline-secondary"
                              onClick={() => {
                                const nuevoCodigo = generarSiguienteCodigo();
                                setNuevoLote({...nuevoLote, codigo_lote: nuevoCodigo});
                              }}
                              title="Auto-generar código"
                            >
                              <i className="fas fa-magic"></i>
                            </button>
                          </div>
                          <small className="text-muted">El código se genera automáticamente, pero puedes editarlo</small>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Título del Lote</label>
                          <input 
                            type="text" 
                            className="form-control"
                            value={nuevoLote.titulo_lote}
                            onChange={(e) => setNuevoLote({...nuevoLote, titulo_lote: e.target.value})}
                            placeholder="Ej: Fanta Mandarina"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="row">
                      <div className="col-md-4">
                        <div className="mb-3">
                          <label className="form-label">Precio de Compra *</label>
                          <input 
                            type="number" 
                            step="0.01"
                            className="form-control"
                            value={nuevoLote.precio_compra}
                            onChange={(e) => setNuevoLote({...nuevoLote, precio_compra: e.target.value})}
                            required
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-3">
                          <label className="form-label">Precio de Venta *</label>
                          <input 
                            type="number" 
                            step="0.01"
                            className="form-control"
                            value={nuevoLote.precio_venta}
                            onChange={(e) => setNuevoLote({...nuevoLote, precio_venta: e.target.value})}
                            required
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-3">
                          <label className="form-label">Stock Inicial *</label>
                          <input 
                            type="number" 
                            className="form-control"
                            value={nuevoLote.stock_inicial}
                            onChange={(e) => setNuevoLote({...nuevoLote, stock_inicial: e.target.value})}
                            required
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="row">
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Fecha de Vencimiento</label>
                          <input 
                            type="date" 
                            className="form-control"
                            value={nuevoLote.fecha_vencimiento}
                            onChange={(e) => setNuevoLote({...nuevoLote, fecha_vencimiento: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-3">
                          <label className="form-label">Imagen del Lote</label>
                          <input 
                            type="file" 
                            className="form-control"
                            accept="image/*"
                            onChange={(e) => setNuevoLote({...nuevoLote, imagen_lote: e.target.files && e.target.files[0]})}
                          />
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-3">
                          <label className="form-label">Observaciones</label>
                          <input 
                            type="text" 
                            className="form-control"
                            value={nuevoLote.observaciones}
                            onChange={(e) => setNuevoLote({...nuevoLote, observaciones: e.target.value})}
                            placeholder="Observaciones adicionales"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="d-flex gap-2">
                      <button type="submit" className="btn btn-primary">
                        <i className="fas fa-save me-2"></i>
                        Crear Lote
                      </button>
                      <button 
                        type="button" 
                        className="btn btn-secondary"
                        onClick={() => setMostrarFormulario(false)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Lista de lotes */}
            <div className="card">
              <div className="card-header">
                <h6 className="mb-0">Lotes Existentes</h6>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Cargando...</span>
                    </div>
                  </div>
                ) : lotes.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="fas fa-box fa-3x text-muted mb-3"></i>
                    <h6 className="text-muted">No hay lotes registrados</h6>
                    <p className="text-muted">Agrega el primer lote para este producto</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead>
                        <tr>
                          <th>Imagen</th>
                          <th>Código / Título</th>
                          <th>Stock</th>
                          <th>Precio Compra</th>
                          <th>Precio Venta</th>
                          <th>Vencimiento</th>
                          <th>Estado</th>
                          <th>Proveedor</th>
                          <th>Valor Stock</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lotes.map((lote) => (
                          <tr key={lote.id}>
                            <td>
                              {lote.imagen_lote ? (
                                <img 
                                  src={`http://${window.location.hostname}:3001/uploads/${lote.imagen_lote}`}
                                  alt={lote.titulo_lote || lote.codigo_lote}
                                  style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: 6 }}
                                />
                              ) : (
                                <div className="bg-light d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', borderRadius: 6 }}>
                                  <i className="fa fa-image text-muted"></i>
                                </div>
                              )}
                            </td>
                            <td>
                              <strong>{lote.codigo_lote}</strong>
                              {lote.titulo_lote && (
                                <div className="text-muted small">{lote.titulo_lote}</div>
                              )}
                            </td>
                            <td>
                              <span className={`badge ${lote.stock_actual > 10 ? 'bg-success' : lote.stock_actual > 0 ? 'bg-warning' : 'bg-danger'}`}>
                                {lote.stock_actual}
                              </span>
                            </td>
                            <td>{formatCurrency(lote.precio_compra)}</td>
                            <td>{formatCurrency(lote.precio_venta)}</td>
                            <td>
                              {lote.fecha_vencimiento ? (
                                <span className={lote.dias_hasta_vencimiento < 0 ? 'text-danger' : lote.dias_hasta_vencimiento <= 7 ? 'text-warning' : 'text-success'}>
                                  {new Date(lote.fecha_vencimiento).toLocaleDateString('es-ES')}
                                  {lote.dias_hasta_vencimiento !== null && (
                                    <small className="d-block">
                                      {lote.dias_hasta_vencimiento < 0 ? 'Vencido' : 
                                       lote.dias_hasta_vencimiento === 0 ? 'Vence hoy' :
                                       `${lote.dias_hasta_vencimiento} días`}
                                    </small>
                                  )}
                                </span>
                              ) : (
                                <span className="text-muted">Sin vencimiento</span>
                              )}
                            </td>
                            <td>
                              <span className={`badge ${getEstadoBadge(lote)}`}>
                                {getEstadoTexto(lote)}
                              </span>
                            </td>
                            <td>{lote.proveedor || '-'}</td>
                            <td>
                              <small className="text-muted">{formatCurrency(lote.valor_stock_venta)}</small>
                            </td>
                            <td>
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => abrirEditarLote(lote)}
                                title="Editar lote"
                              >
                                <i className="fas fa-edit"></i>
                              </button>
                              <button
                                className="btn btn-sm btn-outline-success ms-1"
                                onClick={() => abrirAjustarStock(lote)}
                                title="Ajustar stock"
                              >
                                <i className="fas fa-plus-minus"></i>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Modal de edición de lote */}
    {editModalVisible && (
      <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Editar Lote - {loteEditando?.codigo_lote}</h5>
              <button type="button" className="btn-close" onClick={() => setEditModalVisible(false)}></button>
            </div>
            <form onSubmit={handleGuardarEdicion} encType="multipart/form-data">
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Código del Lote</label>
                    <input type="text" className="form-control" value={editForm.codigo_lote}
                      onChange={(e) => setEditForm({ ...editForm, codigo_lote: e.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Título del Lote</label>
                    <input type="text" className="form-control" value={editForm.titulo_lote}
                      onChange={(e) => setEditForm({ ...editForm, titulo_lote: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Precio Compra</label>
                    <input type="number" step="0.01" className="form-control" value={editForm.precio_compra}
                      onChange={(e) => setEditForm({ ...editForm, precio_compra: e.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Precio Venta</label>
                    <input type="number" step="0.01" className="form-control" value={editForm.precio_venta}
                      onChange={(e) => setEditForm({ ...editForm, precio_venta: e.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Stock actual</label>
                    <input type="number" className="form-control" value={editForm.stock_actual}
                      onChange={(e) => setEditForm({ ...editForm, stock_actual: e.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Fecha de vencimiento</label>
                    <input type="date" className="form-control" value={editForm.fecha_vencimiento}
                      onChange={(e) => setEditForm({ ...editForm, fecha_vencimiento: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Estado</label>
                    <select className="form-select" value={editForm.estado}
                      onChange={(e) => setEditForm({ ...editForm, estado: e.target.value })}>
                      <option value="activo">Activo</option>
                      <option value="agotado">Agotado</option>
                      <option value="vencido">Vencido</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Proveedor</label>
                    <input type="text" className="form-control" value={editForm.proveedor}
                      onChange={(e) => setEditForm({ ...editForm, proveedor: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Observaciones</label>
                    <input type="text" className="form-control" value={editForm.observaciones}
                      onChange={(e) => setEditForm({ ...editForm, observaciones: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Imagen del Lote</label>
                    <input type="file" className="form-control" accept="image/*"
                      onChange={(e) => setEditForm({ ...editForm, imagen_lote: e.target.files && e.target.files[0] })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalVisible(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary"><i className="fas fa-save me-2"></i>Guardar cambios</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )}

    {/* Modal de ajuste de stock */}
    {ajusteStockModalVisible && (
      <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Ajustar Stock - {loteAjustando?.codigo_lote}</h5>
              <button type="button" className="btn-close" onClick={() => setAjusteStockModalVisible(false)}></button>
            </div>
            <div className="modal-body">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Stock actual</label>
                  <div className="input-group">
                    <button 
                      className="btn btn-outline-secondary" 
                      type="button" 
                      onClick={() => ajustarCantidad('restar')}
                    >
                      <i className="fas fa-minus"></i>
                    </button>
                    <input 
                      type="number" 
                      className="form-control text-center" 
                      value={ajusteForm.cantidad}
                      onChange={(e) => setAjusteForm({ ...ajusteForm, cantidad: e.target.value })}
                      min="0"
                    />
                    <button 
                      className="btn btn-outline-secondary" 
                      type="button" 
                      onClick={() => ajustarCantidad('sumar')}
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                  <small className="text-muted">Puedes escribir directamente o usar los botones +/-</small>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setAjusteStockModalVisible(false)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleAjustarStock()}>
                <i className="fas fa-save me-2"></i>
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

export default GestionLotesModal;
