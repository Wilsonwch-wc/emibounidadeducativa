import React, { useState, useEffect } from 'react';
import AuthService from '../services/authService';

const ReportesBancarios = () => {
  // Estados para filtros de reportes
  const [filtros, setFiltros] = useState({
    fecha_inicio: '',
    fecha_fin: '',
    cuenta_id: '',
    tipo_movimiento: '',
    forma_pago: '',
    concepto: ''
  });
  
  // Estados principales del sistema bancario
  const [cuentas, setCuentas] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [resumenSaldos, setResumenSaldos] = useState({});
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Estados para modales
  const [showMovimientoModal, setShowMovimientoModal] = useState(false);
  const [showSolicitudModal, setShowSolicitudModal] = useState(false);
  const [showRevisarModal, setShowRevisarModal] = useState(false);
  const [showSaldoDetalleModal, setShowSaldoDetalleModal] = useState(false);
  const [selectedSolicitud, setSelectedSolicitud] = useState(null);
  const [saldoDetalle, setSaldoDetalle] = useState([]);
  
  // Estados para formularios
  const [movimientoForm, setMovimientoForm] = useState({
    cuenta_id: '',
    tipo_movimiento: 'ingreso',
    monto: '',
    concepto: '',
    descripcion: '',
    forma_pago: 'Efectivo'
  });
  
  const [solicitudForm, setSolicitudForm] = useState({
    cuenta_id: '',
    monto_solicitado: '',
    concepto: '',
    descripcion: ''
  });
  
  // Verificar permisos de usuario
  const userInfo = AuthService.getUserInfo();
  const isAdministrador = userInfo?.rol === 'administrador';

  useEffect(() => {
    cargarDatos();
    // Establecer fechas por defecto (último mes)
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hoy.getDate() - 30);
    
    setFiltros({
      ...filtros,
      fecha_inicio: hace30Dias.toISOString().split('T')[0],
      fecha_fin: hoy.toISOString().split('T')[0]
    });
  }, []);

  const cargarDatos = async () => {
    await Promise.all([
      cargarCuentas(),
      cargarResumenSaldos(),
      cargarMovimientos(),
      cargarSolicitudes()
    ]);
  };

  const cargarCuentas = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/cuentas`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setCuentas(data.cuentas);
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
      if (data.ok) {
        setResumenSaldos(data.resumen);
      }
    } catch (error) {
      console.error('Error al cargar resumen de saldos:', error);
    }
  };

  const cargarMovimientos = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/movimientos?limit=50`, {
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
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes`, {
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
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/movimientos`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setMovimientos(data.movimientos);
      }
    } catch (error) {
      console.error('Error al cargar detalle de movimientos:', error);
    }
  };

  const cargarDetalleSaldoTotal = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/detalle-saldo-total`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      const data = await response.json();
      if (data.ok) {
        setSaldoDetalle(data.detalle);
        setShowSaldoDetalleModal(true);
      } else {
        alert(data.message || 'Error al cargar detalle del saldo');
      }
    } catch (error) {
      console.error('Error al cargar detalle del saldo:', error);
      alert('Error al cargar detalle del saldo');
    }
  };

  const generarReporte = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams();
      Object.keys(filtros).forEach(key => {
        if (filtros[key]) {
          params.append(key, filtros[key]);
        }
      });
      
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/reportes/movimientos?${params}`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      
      const data = await response.json();
      if (data.ok) {
        setMovimientos(data.movimientos);
        setResumen(data.resumen);
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Error al generar reporte');
    } finally {
      setLoading(false);
    }
  };

  const exportarExcel = async () => {
    try {
      const params = new URLSearchParams();
      Object.keys(filtros).forEach(key => {
        if (filtros[key]) {
          params.append(key, filtros[key]);
        }
      });
      params.append('formato', 'excel');
      
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/reportes/movimientos?${params}`, {
        headers: { 'Authorization': `Bearer ${AuthService.getToken()}` }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_bancario_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      setError('Error al exportar reporte');
    }
  };

  const formatCurrency = (amount) => {
    // Validar que el amount sea un número válido
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || amount === null || amount === undefined) {
      return 'Bs 0.00';
    }
    
    return new Intl.NumberFormat('es-BO', {
      style: 'currency',
      currency: 'BOB'
    }).format(numericAmount);
  };

  const handleFiltroChange = (campo, valor) => {
    setFiltros({
      ...filtros,
      [campo]: valor
    });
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
        setShowMovimientoModal(false);
        setMovimientoForm({
          cuenta_id: '',
          tipo_movimiento: 'ingreso',
          monto: '',
          concepto: '',
          descripcion: '',
          forma_pago: 'Efectivo'
        });
        cargarDatos();
        alert('Movimiento registrado exitosamente');
      } else {
        alert(data.message || 'Error al registrar movimiento');
      }
    } catch (error) {
      alert('Error al registrar movimiento');
    }
  };

  const handleSolicitudSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthService.getToken()}`
        },
        body: JSON.stringify(solicitudForm)
      });
      
      const data = await response.json();
      if (data.ok) {
        setShowSolicitudModal(false);
        setSolicitudForm({
          cuenta_id: '',
          monto_solicitado: '',
          concepto: '',
          descripcion: ''
        });
        cargarSolicitudes();
        alert('Solicitud enviada exitosamente');
      } else {
        alert(data.message || 'Error al enviar solicitud');
      }
    } catch (error) {
      alert('Error al enviar solicitud');
    }
  };

  const handleRevisarSolicitud = async (accion) => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes/${selectedSolicitud.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthService.getToken()}`
        },
        body: JSON.stringify({ accion })
      });
      
      const data = await response.json();
      if (data.ok) {
        setShowRevisarModal(false);
        setSelectedSolicitud(null);
        cargarDatos();
        alert(`Solicitud ${accion === 'aprobar' ? 'aprobada' : 'rechazada'} exitosamente`);
      } else {
        alert(data.message || 'Error al procesar solicitud');
      }
    } catch (error) {
      alert('Error al procesar solicitud');
    }
  };

  const getEstadoBadgeClass = (estado) => {
    switch (estado) {
      case 'pendiente': return 'bg-warning';
      case 'aprobada': return 'bg-success';
      case 'rechazada': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  return (
    <div className="container-fluid">
      <div className="page-header">
        <h3 className="fw-bold mb-3">Reportes Bancarios</h3>
        <ul className="breadcrumbs mb-3">
          <li className="nav-home">
            <a href="#"><i className="icon-home"></i></a>
          </li>
          <li className="separator"><i className="icon-arrow-right"></i></li>
          <li className="nav-item"><a href="#">Finanzas</a></li>
          <li className="separator"><i className="icon-arrow-right"></i></li>
          <li className="nav-item"><a href="#">Sistema Bancario</a></li>
          <li className="separator"><i className="icon-arrow-right"></i></li>
          <li className="nav-item">Reportes</li>
        </ul>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}

      {/* Tarjetas de Resumen del Sistema */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="card bg-primary text-white" style={{ cursor: 'pointer' }} onClick={cargarDetalleSaldoTotal}>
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
                {isAdministrador && (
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

      {/* Filtros */}
      <div className="card mb-4">
        <div className="card-header">
          <h5 className="card-title mb-0">Filtros de Búsqueda</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">Fecha Inicio</label>
                <input
                  type="date"
                  className="form-control"
                  value={filtros.fecha_inicio}
                  onChange={(e) => handleFiltroChange('fecha_inicio', e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">Fecha Fin</label>
                <input
                  type="date"
                  className="form-control"
                  value={filtros.fecha_fin}
                  onChange={(e) => handleFiltroChange('fecha_fin', e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">Cuenta</label>
                <select
                  className="form-select"
                  value={filtros.cuenta_id}
                  onChange={(e) => handleFiltroChange('cuenta_id', e.target.value)}
                >
                  <option value="">Todas las cuentas</option>
                  {cuentas.map(cuenta => (
                    <option key={cuenta.id} value={cuenta.id}>
                      {cuenta.nombre} ({cuenta.tipo_cuenta})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">Tipo de Movimiento</label>
                <select
                  className="form-select"
                  value={filtros.tipo_movimiento}
                  onChange={(e) => handleFiltroChange('tipo_movimiento', e.target.value)}
                >
                  <option value="">Todos</option>
                  <option value="ingreso">Ingresos</option>
                  <option value="egreso">Egresos</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="row">
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">Forma de Pago</label>
                <select
                  className="form-select"
                  value={filtros.forma_pago}
                  onChange={(e) => handleFiltroChange('forma_pago', e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="cheque">Cheque</option>
                  <option value="qr">QR</option>
                </select>
              </div>
            </div>
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">Concepto</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por concepto..."
                  value={filtros.concepto}
                  onChange={(e) => handleFiltroChange('concepto', e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <div className="mb-3">
                <label className="form-label">&nbsp;</label>
                <div className="d-grid gap-2">
                  <button 
                    className="btn btn-primary"
                    onClick={generarReporte}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Generando...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-search me-2"></i>
                        Generar Reporte
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Resumen */}
      {resumen && (
        <div className="row mb-4">
          <div className="col-md-3">
            <div className="card bg-primary text-white">
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <div>
                    <h6 className="card-title">Total Ingresos</h6>
                    <h4 className="mb-0">{formatCurrency(resumen.total_ingresos || 0)}</h4>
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
                    <h6 className="card-title">Total Egresos</h6>
                    <h4 className="mb-0">{formatCurrency(resumen.total_egresos || 0)}</h4>
                  </div>
                  <div className="align-self-center">
                    <i className="fas fa-arrow-down fa-2x"></i>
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
                    <h6 className="card-title">Balance</h6>
                    <h4 className="mb-0">{formatCurrency(resumen.balance || 0)}</h4>
                  </div>
                  <div className="align-self-center">
                    <i className="fas fa-balance-scale fa-2x"></i>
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
                    <h6 className="card-title">Movimientos</h6>
                    <h4 className="mb-0">{resumen.total_movimientos || 0}</h4>
                  </div>
                  <div className="align-self-center">
                    <i className="fas fa-list fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabla de Movimientos */}
      {movimientos.length > 0 && (
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <h5 className="card-title mb-0">Movimientos Bancarios</h5>
            <button 
              className="btn btn-success"
              onClick={exportarExcel}
            >
              <i className="fas fa-file-excel me-2"></i>
              Exportar Excel
            </button>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead className="table-dark">
                  <tr>
                    <th>Fecha</th>
                    <th>Cuenta</th>
                    <th>Tipo</th>
                    <th>Concepto</th>
                    <th>Forma de Pago</th>
                    <th>Monto</th>
                    <th>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.map((mov, index) => (
                    <tr key={index}>
                      <td>{new Date(mov.fecha).toLocaleDateString('es-BO')}</td>
                      <td>{mov.cuenta_nombre}</td>
                      <td>
                        <span className={`badge ${mov.tipo_movimiento === 'ingreso' ? 'bg-success' : 'bg-danger'}`}>
                          {mov.tipo_movimiento === 'ingreso' ? 'Ingreso' : 'Egreso'}
                        </span>
                      </td>
                      <td>{mov.concepto}</td>
                      <td>
                        <span className="badge bg-secondary">
                          {mov.forma_pago}
                        </span>
                      </td>
                      <td className={mov.tipo_movimiento === 'ingreso' ? 'text-success' : 'text-danger'}>
                        {mov.tipo_movimiento === 'ingreso' ? '+' : '-'}{formatCurrency(Math.abs(mov.monto || 0))}
                      </td>
                      <td>{formatCurrency(mov.saldo_cuenta || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {movimientos.length === 0 && !loading && (
        <div className="card">
          <div className="card-body text-center py-5">
            <i className="fas fa-search fa-3x text-muted mb-3"></i>
            <h5 className="text-muted">No se encontraron movimientos</h5>
            <p className="text-muted">Ajusta los filtros y genera un nuevo reporte</p>
          </div>
        </div>
      )}

      {/* Modal Detalle Saldo Total */}
      {showSaldoDetalleModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="fas fa-wallet me-2"></i>
                  Detalle del Saldo Total del Sistema
                </h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowSaldoDetalleModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                {saldoDetalle.length > 0 ? (
                  <>
                    <div className="row mb-3">
                      <div className="col-12">
                        <div className="alert alert-info">
                          <i className="fas fa-info-circle me-2"></i>
                          Este detalle muestra la composición del saldo total del sistema por cuenta y forma de pago.
                        </div>
                      </div>
                    </div>
                    
                    <div className="table-responsive">
                      <table className="table table-striped table-hover">
                        <thead className="table-dark">
                          <tr>
                            <th>Cuenta</th>
                            <th>Tipo de Cuenta</th>
                            <th>Efectivo</th>
                            <th>QR</th>
                            <th>Transferencia</th>
                            <th className="text-end">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {saldoDetalle.map((cuenta, index) => (
                            <tr key={index}>
                              <td>
                                <strong>{cuenta.nombre}</strong>
                              </td>
                              <td>
                                <span className="badge bg-secondary">
                                  {cuenta.tipo_cuenta}
                                </span>
                              </td>
                              <td className="text-success">
                                {formatCurrency(cuenta.saldo_efectivo || 0)}
                              </td>
                              <td className="text-info">
                                {formatCurrency(cuenta.saldo_qr || 0)}
                              </td>
                              <td className="text-warning">
                                {formatCurrency(cuenta.saldo_transferencia || 0)}
                              </td>
                              <td className="text-end">
                                <strong className="text-primary">
                                  {formatCurrency(cuenta.saldo_total || 0)}
                                </strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="table-dark">
                          <tr>
                            <th colSpan="2">TOTAL SISTEMA</th>
                            <th className="text-success">
                              {formatCurrency(saldoDetalle.reduce((sum, cuenta) => sum + (cuenta.saldo_efectivo || 0), 0))}
                            </th>
                            <th className="text-info">
                              {formatCurrency(saldoDetalle.reduce((sum, cuenta) => sum + (cuenta.saldo_qr || 0), 0))}
                            </th>
                            <th className="text-warning">
                              {formatCurrency(saldoDetalle.reduce((sum, cuenta) => sum + (cuenta.saldo_transferencia || 0), 0))}
                            </th>
                            <th className="text-end">
                              <strong className="text-primary fs-5">
                                {formatCurrency(saldoDetalle.reduce((sum, cuenta) => sum + (cuenta.saldo_total || 0), 0))}
                              </strong>
                            </th>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <i className="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
                    <h5>No hay datos disponibles</h5>
                    <p className="text-muted">No se pudo cargar el detalle del saldo total.</p>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowSaldoDetalleModal(false)}
                >
                  <i className="fas fa-times me-2"></i>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportesBancarios;