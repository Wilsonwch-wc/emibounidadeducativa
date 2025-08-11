import React, { useState, useEffect } from 'react';
import AuthService from '../services/authService';

const SistemaBancario = () => {
  const [cuentas, setCuentas] = useState([]);
  const [resumenSaldos, setResumenSaldos] = useState({});
  const [movimientos, setMovimientos] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Estados para modales
  const [showMovimientoModal, setShowMovimientoModal] = useState(false);
  const [showSolicitudModal, setShowSolicitudModal] = useState(false);
  const [showRevisarModal, setShowRevisarModal] = useState(false);
  const [showDetalleModal, setShowDetalleModal] = useState(false);
  const [selectedSolicitud, setSelectedSolicitud] = useState(null);
  const [detalleMovimientos, setDetalleMovimientos] = useState([]);
  
  // Estados para formularios
  const [movimientoForm, setMovimientoForm] = useState({
    cuenta_id: '',
    tipo_movimiento: 'ingreso',
    monto: '',
    forma_pago: 'Efectivo',
    concepto: '',
    descripcion: '',
    observaciones: ''
  });
  
  const [solicitudForm, setSolicitudForm] = useState({
    cuenta_id: '',
    monto_solicitado: '',
    forma_pago_retiro: 'Efectivo',
    concepto: '',
    justificacion: ''
  });
  
  const [revisionForm, setRevisionForm] = useState({
    estado: 'aprobada',
    comentarios_revision: ''
  });

  const user = AuthService.getCurrentUser();
  const isDirector = user?.rol === 'director';
  const isAdministrador = user?.rol === 'administrador';

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      await Promise.all([
        cargarCuentas(),
        cargarResumenSaldos(),
        cargarMovimientos(),
        cargarSolicitudes()
      ]);
    } catch (error) {
      setError('Error al cargar datos del sistema bancario');
    } finally {
      setLoading(false);
    }
  };

  const cargarCuentas = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/cuentas`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      console.log('Datos de cuentas recibidos:', data); // Log de depuración
      if (data.ok) {
        setCuentas(data.cuentas);
        console.log('Cuentas establecidas:', data.cuentas); // Log de depuración
      }
    } catch (error) {
      console.error('Error al cargar cuentas:', error);
    }
  };

  const cargarResumenSaldos = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/resumen-saldos`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      console.log('Datos recibidos del backend:', data); // Log de depuración
      if (data.ok) {
        setResumenSaldos(data);
        console.log('Estado resumenSaldos actualizado:', data); // Log de depuración
      }
    } catch (error) {
      console.error('Error al cargar resumen:', error);
    }
  };

  const cargarMovimientos = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/movimientos?limit=20`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setMovimientos(data.movimientos);
      }
    } catch (error) {
      console.error('Error al cargar movimientos:', error);
    }
  };

  const cargarSolicitudes = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes-retiro`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setSolicitudes(data.solicitudes);
      }
    } catch (error) {
      console.error('Error al cargar solicitudes:', error);
    }
  };

  const cargarDetalleMovimientos = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/movimientos?limit=1000`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setDetalleMovimientos(data.movimientos);
        setShowDetalleModal(true);
      }
    } catch (error) {
      console.error('Error al cargar detalle de movimientos:', error);
    }
  };

  const handleMovimientoSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/movimientos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthService.getToken()}`
        },
        body: JSON.stringify(movimientoForm)
      });
      
      const data = await response.json();
      if (data.ok) {
        setSuccess('Movimiento registrado exitosamente');
        setShowMovimientoModal(false);
        setMovimientoForm({
          cuenta_id: '',
          tipo_movimiento: 'ingreso',
          monto: '',
          forma_pago: 'Efectivo',
          concepto: '',
          descripcion: '',
          observaciones: ''
        });
        cargarDatos();
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Error al registrar movimiento');
    }
  };

  const handleSolicitudSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes-retiro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthService.getToken()}`
        },
        body: JSON.stringify(solicitudForm)
      });
      
      const data = await response.json();
      if (data.ok) {
        setSuccess('Solicitud de retiro creada exitosamente');
        setShowSolicitudModal(false);
        setSolicitudForm({
          cuenta_id: '',
          monto_solicitado: '',
          forma_pago_retiro: 'Efectivo',
          concepto: '',
          justificacion: ''
        });
        cargarDatos();
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Error al crear solicitud');
    }
  };

  const handleRevisarSolicitud = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes-retiro/${selectedSolicitud.id}/revisar`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthService.getToken()}`
        },
        body: JSON.stringify(revisionForm)
      });
      
      const data = await response.json();
      if (data.ok) {
        setSuccess('Solicitud revisada exitosamente');
        setShowRevisarModal(false);
        setSelectedSolicitud(null);
        setRevisionForm({
          estado: 'aprobada',
          comentarios_revision: ''
        });
        cargarDatos();
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Error al revisar solicitud');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-BO', {
      style: 'currency',
      currency: 'BOB'
    }).format(amount);
  };

  const getEstadoBadgeClass = (estado) => {
    switch (estado) {
      case 'pendiente': return 'bg-warning';
      case 'aprobada': return 'bg-success';
      case 'rechazada': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  if (loading) {
    return (
      <div className="container-fluid">
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="page-header">
        <h3 className="fw-bold mb-3">Sistema Bancario</h3>
        <ul className="breadcrumbs mb-3">
          <li className="nav-home">
            <a href="#"><i className="icon-home"></i></a>
          </li>
          <li className="separator"><i className="icon-arrow-right"></i></li>
          <li className="nav-item"><a href="#">Finanzas</a></li>
          <li className="separator"><i className="icon-arrow-right"></i></li>
          <li className="nav-item">Sistema Bancario</li>
        </ul>
      </div>

      {/* Alertas */}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}
      
      {success && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          {success}
          <button type="button" className="btn-close" onClick={() => setSuccess('')}></button>
        </div>
      )}

      {/* Resumen de Saldos */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="card bg-primary text-white" style={{ cursor: 'pointer' }} onClick={cargarDetalleMovimientos}>
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title">Saldo Total <i className="fas fa-eye fa-sm ms-1"></i></h6>
                  <h4 className="mb-0">{formatCurrency(resumenSaldos.saldo_total || 0)}</h4>
                  <small className="opacity-75">Click para ver detalle</small>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-wallet fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-success text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title">Ingresos del Mes</h6>
                  <h4 className="mb-0">{formatCurrency(resumenSaldos.ingresos_mes || 0)}</h4>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-arrow-up fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-danger text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title">Egresos del Mes</h6>
                  <h4 className="mb-0">{formatCurrency(resumenSaldos.egresos_mes || 0)}</h4>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-arrow-down fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-info text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title">Solicitudes Pendientes</h6>
                  <h4 className="mb-0">{solicitudes.filter(s => s.estado === 'pendiente').length}</h4>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-clock fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Acciones Rápidas</h5>
            </div>
            <div className="card-body">
              <div className="d-flex gap-2 flex-wrap">
                {(isAdministrador || isDirector) && (
                  <button 
                    className="btn btn-primary"
                    onClick={() => setShowMovimientoModal(true)}
                  >
                    <i className="fas fa-plus me-2"></i>
                    Registrar Movimiento
                  </button>
                )}
                
                <button 
                  className="btn btn-warning"
                  onClick={() => setShowSolicitudModal(true)}
                >
                  <i className="fas fa-hand-paper me-2"></i>
                  Solicitar Retiro
                </button>
                
                <button 
                  className="btn btn-info"
                  onClick={cargarDatos}
                >
                  <i className="fas fa-sync me-2"></i>
                  Actualizar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs de Contenido */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <ul className="nav nav-tabs card-header-tabs" role="tablist">
                <li className="nav-item">
                  <button 
                    className="nav-link active" 
                    data-bs-toggle="tab" 
                    data-bs-target="#cuentas-tab"
                    type="button"
                  >
                    Cuentas Bancarias
                  </button>
                </li>
                <li className="nav-item">
                  <button 
                    className="nav-link" 
                    data-bs-toggle="tab" 
                    data-bs-target="#movimientos-tab"
                    type="button"
                  >
                    Últimos Movimientos
                  </button>
                </li>
                <li className="nav-item">
                  <button 
                    className="nav-link" 
                    data-bs-toggle="tab" 
                    data-bs-target="#solicitudes-tab"
                    type="button"
                  >
                    Solicitudes de Retiro
                  </button>
                </li>
              </ul>
            </div>
            <div className="card-body">
              <div className="tab-content">
                {/* Tab Cuentas */}
                <div className="tab-pane fade show active" id="cuentas-tab">
                  <div className="table-responsive">
                    <table className="table table-striped table-hover">
                      <thead className="table-dark">
                        <tr>
                          <th>Banco</th>
                          <th>Tipo</th>
                          <th>Número</th>
                          <th>Titular</th>
                          <th>Saldo Actual</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cuentas.map((cuenta) => (
                          <tr key={cuenta.id}>
                            <td>{cuenta.nombre}</td>
                            <td>
                              <span className="badge bg-info">
                                {cuenta.tipo_cuenta}
                              </span>
                            </td>
                            <td>{cuenta.numero_cuenta}</td>
                            <td>{cuenta.titular}</td>
                            <td className="fw-bold text-success">
                              {formatCurrency(cuenta.saldo_total)}
                            </td>
                            <td>
                              <span className={`badge ${cuenta.activa ? 'bg-success' : 'bg-danger'}`}>
                                {cuenta.activa ? 'Activa' : 'Inactiva'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tab Movimientos */}
                <div className="tab-pane fade" id="movimientos-tab">
                  <div className="table-responsive">
                    <table className="table table-striped table-hover">
                      <thead className="table-dark">
                        <tr>
                          <th>Fecha</th>
                          <th>Cuenta</th>
                          <th>Tipo</th>
                          <th>Concepto</th>
                          <th>Monto</th>
                          <th>Usuario</th>
                        </tr>
                      </thead>
                      <tbody>
                        {movimientos.map((mov) => (
                          <tr key={mov.id}>
                            <td>{new Date(mov.fecha_movimiento).toLocaleDateString('es-BO')}</td>
                            <td>{mov.cuenta_nombre}</td>
                            <td>
                              <span className={`badge ${mov.tipo_movimiento === 'ingreso' ? 'bg-success' : 'bg-danger'}`}>
                                {mov.tipo_movimiento === 'ingreso' ? 'Ingreso' : 'Egreso'}
                              </span>
                            </td>
                            <td>{mov.concepto}</td>
                            <td className={mov.tipo_movimiento === 'ingreso' ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                              {mov.tipo_movimiento === 'ingreso' ? '+' : '-'}{formatCurrency(Math.abs(mov.monto))}
                            </td>
                            <td>{mov.usuario_nombre}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tab Solicitudes */}
                <div className="tab-pane fade" id="solicitudes-tab">
                  <div className="table-responsive">
                    <table className="table table-striped table-hover">
                      <thead className="table-dark">
                        <tr>
                          <th>Fecha</th>
                          <th>Solicitante</th>
                          <th>Cuenta</th>
                          <th>Monto</th>
                          <th>Concepto</th>
                          <th>Estado</th>
                          {(isAdministrador || isDirector) && <th>Acciones</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {solicitudes.map((sol) => (
                          <tr key={sol.id}>
                            <td>{new Date(sol.fecha_solicitud).toLocaleDateString('es-BO')}</td>
                            <td>{sol.solicitante_nombre}</td>
                            <td>{sol.cuenta_nombre}</td>
                            <td className="fw-bold">{formatCurrency(sol.monto_solicitado)}</td>
                            <td>{sol.concepto}</td>
                            <td>
                              <span className={`badge ${getEstadoBadgeClass(sol.estado)}`}>
                                {sol.estado.toUpperCase()}
                              </span>
                            </td>
                            {(isAdministrador || isDirector) && (
                              <td>
                                {sol.estado === 'pendiente' && (
                                  <button 
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => {
                                      setSelectedSolicitud(sol);
                                      setShowRevisarModal(true);
                                    }}
                                  >
                                    <i className="fas fa-eye me-1"></i>
                                    Revisar
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Registrar Movimiento */}
      {showMovimientoModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Registrar Movimiento Bancario</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowMovimientoModal(false)}
                ></button>
              </div>
              <form onSubmit={handleMovimientoSubmit}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Cuenta Bancaria</label>
                        <select 
                          className="form-select" 
                          value={movimientoForm.cuenta_id}
                          onChange={(e) => setMovimientoForm({...movimientoForm, cuenta_id: e.target.value})}
                          required
                        >
                          <option value="">Seleccionar cuenta</option>
                          {cuentas.filter(c => c.activa).map(cuenta => (
                            <option key={cuenta.id} value={cuenta.id}>
                              {cuenta.nombre} - {cuenta.tipo_cuenta}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Tipo de Movimiento</label>
                        <select 
                          className="form-select" 
                          value={movimientoForm.tipo_movimiento}
                          onChange={(e) => setMovimientoForm({...movimientoForm, tipo_movimiento: e.target.value})}
                        >
                          <option value="ingreso">Ingreso</option>
                          <option value="egreso">Egreso</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Monto (Bs)</label>
                        <input 
                          type="number" 
                          className="form-control" 
                          step="0.01"
                          value={movimientoForm.monto}
                          onChange={(e) => setMovimientoForm({...movimientoForm, monto: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Forma de Pago</label>
                        <select 
                          className="form-select" 
                          value={movimientoForm.forma_pago}
                          onChange={(e) => setMovimientoForm({...movimientoForm, forma_pago: e.target.value})}
                        >
                          <option value="Efectivo">Efectivo</option>
                          <option value="Transferencia">Transferencia</option>
                          <option value="Cheque">Cheque</option>
                          <option value="QR">QR</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Concepto</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={movimientoForm.concepto}
                      onChange={(e) => setMovimientoForm({...movimientoForm, concepto: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Descripción</label>
                    <textarea 
                      className="form-control" 
                      rows="3"
                      value={movimientoForm.descripcion}
                      onChange={(e) => setMovimientoForm({...movimientoForm, descripcion: e.target.value})}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowMovimientoModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Registrar Movimiento
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Solicitar Retiro */}
      {showSolicitudModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Solicitar Retiro de Fondos</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowSolicitudModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSolicitudSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Cuenta Bancaria</label>
                    <select 
                      className="form-select" 
                      value={solicitudForm.cuenta_id}
                      onChange={(e) => setSolicitudForm({...solicitudForm, cuenta_id: e.target.value})}
                      required
                    >
                      <option value="">Seleccionar cuenta</option>
                      {cuentas.filter(c => c.activa).map(cuenta => (
                        <option key={cuenta.id} value={cuenta.id}>
                          {cuenta.nombre} - Saldo: {formatCurrency(cuenta.saldo_actual)}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Monto Solicitado (Bs)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      step="0.01"
                      value={solicitudForm.monto_solicitado}
                      onChange={(e) => setSolicitudForm({...solicitudForm, monto_solicitado: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Forma de Retiro</label>
                    <select 
                      className="form-select" 
                      value={solicitudForm.forma_pago_retiro}
                      onChange={(e) => setSolicitudForm({...solicitudForm, forma_pago_retiro: e.target.value})}
                    >
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Concepto</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={solicitudForm.concepto}
                      onChange={(e) => setSolicitudForm({...solicitudForm, concepto: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Justificación</label>
                    <textarea 
                      className="form-control" 
                      rows="3"
                      value={solicitudForm.justificacion}
                      onChange={(e) => setSolicitudForm({...solicitudForm, justificacion: e.target.value})}
                      required
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowSolicitudModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-warning">
                    Enviar Solicitud
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Revisar Solicitud */}
      {showRevisarModal && selectedSolicitud && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Revisar Solicitud de Retiro</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowRevisarModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                {/* Información de la solicitud */}
                <div className="card mb-3">
                  <div className="card-header">
                    <h6 className="mb-0">Información de la Solicitud</h6>
                  </div>
                  <div className="card-body">
                    <div className="row">
                      <div className="col-md-6">
                        <p><strong>Solicitante:</strong> {selectedSolicitud.solicitante_nombre}</p>
                        <p><strong>Fecha:</strong> {new Date(selectedSolicitud.fecha_solicitud).toLocaleDateString('es-BO')}</p>
                        <p><strong>Cuenta:</strong> {selectedSolicitud.cuenta_nombre}</p>
                      </div>
                      <div className="col-md-6">
                        <p><strong>Monto:</strong> {formatCurrency(selectedSolicitud.monto_solicitado)}</p>
                        <p><strong>Forma de Retiro:</strong> {selectedSolicitud.forma_pago_retiro}</p>
                        <p><strong>Concepto:</strong> {selectedSolicitud.concepto}</p>
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-12">
                        <p><strong>Justificación:</strong></p>
                        <p className="text-muted">{selectedSolicitud.justificacion}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Formulario de revisión */}
                <form onSubmit={handleRevisarSolicitud}>
                  <div className="mb-3">
                    <label className="form-label">Decisión</label>
                    <select 
                      className="form-select" 
                      value={revisionForm.estado}
                      onChange={(e) => setRevisionForm({...revisionForm, estado: e.target.value})}
                    >
                      <option value="aprobada">Aprobar</option>
                      <option value="rechazada">Rechazar</option>
                    </select>
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label">Comentarios de Revisión</label>
                    <textarea 
                      className="form-control" 
                      rows="3"
                      value={revisionForm.comentarios_revision}
                      onChange={(e) => setRevisionForm({...revisionForm, comentarios_revision: e.target.value})}
                      placeholder="Comentarios sobre la decisión..."
                    ></textarea>
                  </div>
                  
                  <div className="modal-footer">
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setShowRevisarModal(false)}
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit" 
                      className={`btn ${revisionForm.estado === 'aprobada' ? 'btn-success' : 'btn-danger'}`}
                    >
                      {revisionForm.estado === 'aprobada' ? 'Aprobar' : 'Rechazar'} Solicitud
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detalle de Saldos */}
      {showDetalleModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="fas fa-chart-pie me-2"></i>
                  Detalle Completo de Saldos - Total: {formatCurrency(resumenSaldos.saldo_total || 0)}
                </h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowDetalleModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                {/* Resumen por cuenta */}
                <div className="row mb-4">
                  <div className="col-12">
                    <h6 className="text-primary mb-3">
                      <i className="fas fa-university me-2"></i>
                      Resumen por Cuenta Bancaria
                    </h6>
                    <div className="row">
                      {cuentas.map((cuenta) => (
                        <div key={cuenta.id} className="col-md-6 mb-3">
                          <div className="card border-primary">
                            <div className="card-header bg-light">
                              <h6 className="mb-0">
                                <span className={`badge ${cuenta.tipo_cuenta === 'academica' ? 'bg-info' : 'bg-success'} me-2`}>
                                  {cuenta.tipo_cuenta}
                                </span>
                                {cuenta.nombre}
                              </h6>
                            </div>
                            <div className="card-body">
                              <div className="row text-center">
                                <div className="col-4">
                                  <div className="border-end">
                                    <h6 className="text-success mb-1">{formatCurrency(cuenta.saldo_efectivo)}</h6>
                                    <small className="text-muted">Efectivo</small>
                                  </div>
                                </div>
                                <div className="col-4">
                                  <div className="border-end">
                                    <h6 className="text-info mb-1">{formatCurrency(cuenta.saldo_qr)}</h6>
                                    <small className="text-muted">QR</small>
                                  </div>
                                </div>
                                <div className="col-4">
                                  <h6 className="text-warning mb-1">{formatCurrency(cuenta.saldo_transferencia)}</h6>
                                  <small className="text-muted">Transferencia</small>
                                </div>
                              </div>
                              <hr className="my-2" />
                              <div className="text-center">
                                <h5 className="text-primary mb-0">{formatCurrency(cuenta.saldo_total)}</h5>
                                <small className="text-muted">Total de la cuenta</small>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tabla de movimientos detallados */}
                <div className="row">
                  <div className="col-12">
                    <h6 className="text-primary mb-3">
                      <i className="fas fa-list me-2"></i>
                      Historial Completo de Movimientos ({detalleMovimientos.length} registros)
                    </h6>
                    <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      <table className="table table-striped table-hover table-sm">
                        <thead className="table-dark sticky-top">
                          <tr>
                            <th>Fecha</th>
                            <th>Cuenta</th>
                            <th>Tipo</th>
                            <th>Concepto</th>
                            <th>Forma de Pago</th>
                            <th>Monto</th>
                            <th>Usuario</th>
                            <th>Origen</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detalleMovimientos.map((mov) => (
                            <tr key={mov.id}>
                              <td>{new Date(mov.fecha_movimiento).toLocaleDateString('es-BO')}</td>
                              <td>
                                <span className={`badge ${mov.tipo_cuenta === 'academica' ? 'bg-info' : 'bg-success'}`}>
                                  {mov.cuenta_nombre}
                                </span>
                              </td>
                              <td>
                                <span className={`badge ${mov.tipo_movimiento === 'ingreso' ? 'bg-success' : 'bg-danger'}`}>
                                  {mov.tipo_movimiento === 'ingreso' ? 'Ingreso' : 'Egreso'}
                                </span>
                              </td>
                              <td>{mov.concepto}</td>
                              <td>
                                <span className={`badge ${
                                  mov.forma_pago === 'Efectivo' ? 'bg-success' : 
                                  mov.forma_pago === 'QR' ? 'bg-info' : 'bg-warning'
                                }`}>
                                  {mov.forma_pago}
                                </span>
                              </td>
                              <td className={mov.tipo_movimiento === 'ingreso' ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                                {mov.tipo_movimiento === 'ingreso' ? '+' : '-'}{formatCurrency(Math.abs(mov.monto))}
                              </td>
                              <td>{mov.usuario_nombre}</td>
                              <td>
                                <small className="text-muted">
                                  {mov.referencia_tabla === 'pagos_mensuales' ? 'Pago Mensual' :
                                   mov.referencia_tabla === 'ventas' ? 'Venta' :
                                   mov.referencia_tabla === 'manual' ? 'Manual' :
                                   mov.referencia_tabla || 'Sistema'}
                                </small>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Estadísticas adicionales */}
                <div className="row mt-4">
                  <div className="col-12">
                    <h6 className="text-primary mb-3">
                      <i className="fas fa-chart-bar me-2"></i>
                      Estadísticas de Movimientos
                    </h6>
                    <div className="row">
                      <div className="col-md-3">
                        <div className="card bg-success text-white">
                          <div className="card-body text-center">
                            <h6>Total Ingresos</h6>
                            <h5>{formatCurrency(detalleMovimientos.filter(m => m.tipo_movimiento === 'ingreso').reduce((sum, m) => sum + parseFloat(m.monto), 0))}</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card bg-danger text-white">
                          <div className="card-body text-center">
                            <h6>Total Egresos</h6>
                            <h5>{formatCurrency(detalleMovimientos.filter(m => m.tipo_movimiento === 'egreso').reduce((sum, m) => sum + parseFloat(m.monto), 0))}</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card bg-info text-white">
                          <div className="card-body text-center">
                            <h6>Movimientos</h6>
                            <h5>{detalleMovimientos.length}</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card bg-warning text-white">
                          <div className="card-body text-center">
                            <h6>Saldo Neto</h6>
                            <h5>{formatCurrency(
                              detalleMovimientos.filter(m => m.tipo_movimiento === 'ingreso').reduce((sum, m) => sum + parseFloat(m.monto), 0) -
                              detalleMovimientos.filter(m => m.tipo_movimiento === 'egreso').reduce((sum, m) => sum + parseFloat(m.monto), 0)
                            )}</h5>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowDetalleModal(false)}
                >
                  Cerrar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary"
                  onClick={() => window.print()}
                >
                  <i className="fas fa-print me-2"></i>
                  Imprimir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SistemaBancario;