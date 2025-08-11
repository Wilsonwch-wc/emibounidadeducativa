import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';

const DashboardDirector = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    solicitudesPendientes: 0,
    solicitudesHoy: 0,
    totalAprobadas: 0,
    totalRechazadas: 0,
    saldoTotal: 0,
    movimientosHoy: 0
  });
  const [solicitudesPendientes, setSolicitudesPendientes] = useState([]);
  const [showSolicitudModal, setShowSolicitudModal] = useState(false);
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState(null);
  const [comentarios, setComentarios] = useState('');
  const [accionModal, setAccionModal] = useState(''); // 'aprobar' o 'rechazar'
  const navigate = useNavigate();

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Cargar estadísticas del director
      const [statsRes, solicitudesRes] = await Promise.all([
        fetch(`http://${window.location.hostname}:3001/api/bancario/dashboard-director`, { headers }),
        fetch(`http://${window.location.hostname}:3001/api/bancario/solicitudes-retiro?estado=pendiente`, { headers })
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.data || {});
      }

      if (solicitudesRes.ok) {
        const solicitudesData = await solicitudesRes.json();
        setSolicitudesPendientes(solicitudesData.solicitudes || []);
      }

    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModalSolicitud = (solicitud, accion) => {
    setSolicitudSeleccionada(solicitud);
    setAccionModal(accion);
    setComentarios('');
    setShowSolicitudModal(true);
  };

  const procesarSolicitud = async () => {
    if (!solicitudSeleccionada || !accionModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://${window.location.hostname}:3001/api/bancario/solicitudes-retiro/${solicitudSeleccionada.id}/revisar`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            estado: accionModal === 'aprobar' ? 'aprobada' : 'rechazada',
            comentarios_revision: comentarios
          })
        }
      );

      if (response.ok) {
        setShowSolicitudModal(false);
        cargarDatos(); // Recargar datos
        alert(`Solicitud ${accionModal === 'aprobar' ? 'aprobada' : 'rechazada'} exitosamente`);
      } else {
        const error = await response.json();
        alert(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error('Error al procesar solicitud:', error);
      alert('Error al procesar la solicitud');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-BO', {
      style: 'currency',
      currency: 'BOB',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Header del Dashboard */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card bg-primary text-white">
            <div className="card-body">
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h3 className="mb-1">
                    <i className="fas fa-user-tie me-2"></i>
                    Panel de Dirección
                  </h3>
                  <p className="mb-0">Gestión y supervisión del sistema bancario interno</p>
                </div>
                <div className="col-md-4 text-end">
                  <div className="d-flex justify-content-end gap-2">
                    <button 
                      className="btn btn-light btn-sm"
                      onClick={() => navigate('/sistema-bancario')}
                    >
                      <i className="fas fa-university me-1"></i>
                      Sistema Bancario
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Estadísticas principales */}
      <div className="row mb-4">
        <div className="col-lg-3 col-md-6 mb-3">
          <div className="card border-warning">
            <div className="card-body text-center">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-warning mb-1">Solicitudes Pendientes</h6>
                  <h3 className="mb-0 text-warning">{stats.solicitudesPendientes || 0}</h3>
                </div>
                <div className="text-warning">
                  <i className="fas fa-clock fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-lg-3 col-md-6 mb-3">
          <div className="card border-info">
            <div className="card-body text-center">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-info mb-1">Solicitudes Hoy</h6>
                  <h3 className="mb-0 text-info">{stats.solicitudesHoy || 0}</h3>
                </div>
                <div className="text-info">
                  <i className="fas fa-calendar-day fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-lg-3 col-md-6 mb-3">
          <div className="card border-success">
            <div className="card-body text-center">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-success mb-1">Total Aprobadas</h6>
                  <h3 className="mb-0 text-success">{stats.totalAprobadas || 0}</h3>
                </div>
                <div className="text-success">
                  <i className="fas fa-check-circle fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-lg-3 col-md-6 mb-3">
          <div className="card border-danger">
            <div className="card-body text-center">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-danger mb-1">Total Rechazadas</h6>
                  <h3 className="mb-0 text-danger">{stats.totalRechazadas || 0}</h3>
                </div>
                <div className="text-danger">
                  <i className="fas fa-times-circle fa-2x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saldo total y movimientos */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="card bg-success text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1">Saldo Total del Sistema</h6>
                  <h4 className="mb-0">{formatCurrency(stats.saldoTotal)}</h4>
                </div>
                <div>
                  <i className="fas fa-wallet fa-3x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-md-6">
          <div className="card bg-info text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1">Movimientos Hoy</h6>
                  <h4 className="mb-0">{stats.movimientosHoy || 0}</h4>
                </div>
                <div>
                  <i className="fas fa-exchange-alt fa-3x"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Solicitudes pendientes de aprobación */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header bg-warning text-dark">
              <h5 className="mb-0">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Solicitudes de Retiro Pendientes de Aprobación
              </h5>
            </div>
            <div className="card-body">
              {solicitudesPendientes.length === 0 ? (
                <div className="text-center py-4">
                  <i className="fas fa-check-circle fa-3x text-success mb-3"></i>
                  <h5>No hay solicitudes pendientes</h5>
                  <p className="text-muted">Todas las solicitudes han sido procesadas</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-dark">
                      <tr>
                        <th>ID</th>
                        <th>Fecha</th>
                        <th>Solicitante</th>
                        <th>Cuenta</th>
                        <th>Monto</th>
                        <th>Concepto</th>
                        <th>Forma de Pago</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {solicitudesPendientes.map((solicitud) => (
                        <tr key={solicitud.id}>
                          <td>#{solicitud.id}</td>
                          <td>{new Date(solicitud.fecha_solicitud).toLocaleDateString('es-BO')}</td>
                          <td>{solicitud.solicitante_nombre}</td>
                          <td>
                            <span className={`badge ${solicitud.tipo_cuenta === 'academica' ? 'bg-info' : 'bg-success'}`}>
                              {solicitud.cuenta_nombre}
                            </span>
                          </td>
                          <td className="fw-bold">{formatCurrency(solicitud.monto_solicitado)}</td>
                          <td>{solicitud.concepto}</td>
                          <td>
                            <span className={`badge ${
                              solicitud.forma_pago_retiro === 'Efectivo' ? 'bg-success' : 
                              solicitud.forma_pago_retiro === 'QR' ? 'bg-info' : 'bg-warning'
                            }`}>
                              {solicitud.forma_pago_retiro}
                            </span>
                          </td>
                          <td>
                            <div className="btn-group" role="group">
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => abrirModalSolicitud(solicitud, 'aprobar')}
                                title="Aprobar solicitud"
                              >
                                <i className="fas fa-check"></i>
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => abrirModalSolicitud(solicitud, 'rechazar')}
                                title="Rechazar solicitud"
                              >
                                <i className="fas fa-times"></i>
                              </button>
                            </div>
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
      </div>

      {/* Modal para aprobar/rechazar solicitudes */}
      {showSolicitudModal && solicitudSeleccionada && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className={`fas ${accionModal === 'aprobar' ? 'fa-check-circle text-success' : 'fa-times-circle text-danger'} me-2`}></i>
                  {accionModal === 'aprobar' ? 'Aprobar' : 'Rechazar'} Solicitud #{solicitudSeleccionada.id}
                </h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowSolicitudModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                {/* Detalles de la solicitud */}
                <div className="row mb-3">
                  <div className="col-md-6">
                    <strong>Solicitante:</strong> {solicitudSeleccionada.solicitante_nombre}
                  </div>
                  <div className="col-md-6">
                    <strong>Fecha:</strong> {new Date(solicitudSeleccionada.fecha_solicitud).toLocaleDateString('es-BO')}
                  </div>
                </div>
                <div className="row mb-3">
                  <div className="col-md-6">
                    <strong>Cuenta:</strong> {solicitudSeleccionada.cuenta_nombre}
                  </div>
                  <div className="col-md-6">
                    <strong>Monto:</strong> {formatCurrency(solicitudSeleccionada.monto_solicitado)}
                  </div>
                </div>
                <div className="row mb-3">
                  <div className="col-md-6">
                    <strong>Forma de Pago:</strong> {solicitudSeleccionada.forma_pago_retiro}
                  </div>
                  <div className="col-md-6">
                    <strong>Concepto:</strong> {solicitudSeleccionada.concepto}
                  </div>
                </div>
                {solicitudSeleccionada.justificacion && (
                  <div className="row mb-3">
                    <div className="col-12">
                      <strong>Justificación:</strong>
                      <p className="mt-1 p-2 bg-light rounded">{solicitudSeleccionada.justificacion}</p>
                    </div>
                  </div>
                )}

                <hr />

                {/* Comentarios de revisión */}
                <div className="mb-3">
                  <label className="form-label">
                    <strong>Comentarios de {accionModal === 'aprobar' ? 'Aprobación' : 'Rechazo'}:</strong>
                  </label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={comentarios}
                    onChange={(e) => setComentarios(e.target.value)}
                    placeholder={`Ingrese los comentarios para ${accionModal === 'aprobar' ? 'la aprobación' : 'el rechazo'} de esta solicitud...`}
                  />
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
                <button 
                  type="button" 
                  className={`btn ${accionModal === 'aprobar' ? 'btn-success' : 'btn-danger'}`}
                  onClick={procesarSolicitud}
                >
                  <i className={`fas ${accionModal === 'aprobar' ? 'fa-check' : 'fa-times'} me-2`}></i>
                  {accionModal === 'aprobar' ? 'Aprobar' : 'Rechazar'} Solicitud
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardDirector;