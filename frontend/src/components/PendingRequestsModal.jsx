import React, { useState, useEffect } from 'react';
import { getPendingRequests } from '../utils/offlineStorage';

const PendingRequestsModal = ({ isOpen, onClose }) => {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadPendingRequests();
      // Actualizar cada 5 segundos cuando el modal está abierto
      const interval = setInterval(loadPendingRequests, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const loadPendingRequests = async () => {
    try {
      setLoading(true);
      const requests = await getPendingRequests();
      setPendingRequests(requests || []);
    } catch (error) {
      console.error('Error cargando requests pendientes:', error);
      setPendingRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const getRequestType = (url, method) => {
    const urlLower = url.toLowerCase();
    const methodUpper = method?.toUpperCase() || 'GET';

    if (urlLower.includes('/estudiantes') && methodUpper === 'POST') {
      return { type: 'Registro de Estudiante', icon: '👤', color: 'primary' };
    }
    if (urlLower.includes('/inscripciones') && methodUpper === 'POST') {
      return { type: 'Preinscripción', icon: '📝', color: 'info' };
    }
    if (urlLower.includes('/pagos-realizados') || urlLower.includes('/pagos') && methodUpper === 'POST') {
      return { type: 'Registro de Pago', icon: '💰', color: 'success' };
    }
    if (urlLower.includes('/compromiso-economico') && methodUpper === 'POST') {
      return { type: 'Compromiso Económico', icon: '📋', color: 'warning' };
    }
    return { type: 'Operación', icon: '📌', color: 'secondary' };
  };

  const formatBody = (body) => {
    if (!body) return 'Sin datos';
    try {
      const parsed = typeof body === 'string' ? JSON.parse(body) : body;
      // Mostrar información relevante según el tipo
      if (parsed.nombre || parsed.apellido_paterno) {
        return `Estudiante: ${parsed.nombre || ''} ${parsed.apellido_paterno || ''} ${parsed.apellido_materno || ''}`.trim();
      }
      if (parsed.estudiante_id) {
        return `Estudiante ID: ${parsed.estudiante_id}`;
      }
      if (parsed.monto || parsed.mes) {
        return `Monto: ${parsed.monto || 'N/A'}, Mes: ${parsed.mes || 'N/A'}`;
      }
      return JSON.stringify(parsed).substring(0, 100) + '...';
    } catch (e) {
      return body.substring(0, 100) + '...';
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="modal fade show" style={{ display: 'block' }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header bg-warning text-dark">
            <h5 className="modal-title">
              <i className="fas fa-exclamation-triangle me-2"></i>
              Operaciones Pendientes de Registro
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              aria-label="Close"
            ></button>
          </div>
          <div className="modal-body">
            <div className="alert alert-warning mb-3">
              <strong>⚠️ Backend Offline</strong>
              <br />
              <small>Modo offline activado - Los datos se guardarán localmente</small>
              <br />
              <small>Estas operaciones se sincronizarán automáticamente cuando vuelva la conexión.</small>
            </div>

            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-warning" role="status">
                  <span className="visually-hidden">Cargando...</span>
                </div>
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="alert alert-success">
                <i className="fas fa-check-circle me-2"></i>
                No hay operaciones pendientes. Todo está sincronizado.
              </div>
            ) : (
              <>
                <div className="mb-3">
                  <strong>Total de operaciones pendientes: {pendingRequests.length}</strong>
                </div>
                <div className="list-group">
                  {pendingRequests.map((request) => {
                    const requestInfo = getRequestType(request.url, request.method);
                    return (
                      <div
                        key={request.id}
                        className={`list-group-item list-group-item-action border-${requestInfo.color} mb-2`}
                      >
                        <div className="d-flex w-100 justify-content-between align-items-start">
                          <div className="flex-grow-1">
                            <h6 className="mb-1">
                              <span className={`badge bg-${requestInfo.color} me-2`}>
                                {requestInfo.icon} {requestInfo.type}
                              </span>
                              <span className="badge bg-secondary">{request.method || 'POST'}</span>
                            </h6>
                            <p className="mb-1 small">
                              <strong>URL:</strong> {request.url}
                            </p>
                            <p className="mb-1 small">
                              <strong>Datos:</strong> {formatBody(request.body)}
                            </p>
                            <p className="mb-0 small text-muted">
                              <i className="fas fa-clock me-1"></i>
                              Guardado: {formatDate(request.timestamp)}
                            </p>
                            {request.retries > 0 && (
                              <p className="mb-0 small text-warning">
                                <i className="fas fa-redo me-1"></i>
                                Intentos: {request.retries}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cerrar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={loadPendingRequests}
              disabled={loading}
            >
              <i className="fas fa-sync me-2"></i>
              Actualizar
            </button>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" onClick={onClose}></div>
    </div>
  );
};

export default PendingRequestsModal;
