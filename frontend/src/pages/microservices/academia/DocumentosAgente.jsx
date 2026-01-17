import React, { useState, useEffect } from 'react';
import { useNotification } from '../../../hooks/useNotification';
import AuthService from '../../../services/authService';
import ModoDispositivo from '../../../components/modoDispositivo.jsx';

function DocumentosAgente() {
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [archivoSeleccionado, setArchivoSeleccionado] = useState(null);
  const [tipoDocumento, setTipoDocumento] = useState('otros');
  const [mostrarInactivos, setMostrarInactivos] = useState(false);

  const { notification, showSuccess, showError, hideNotification } = useNotification();

  useEffect(() => {
    cargarDocumentos();
  }, [mostrarInactivos]);

  const cargarDocumentos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://${window.location.hostname}:3001/api/documentos-agente/listar?activos=${mostrarInactivos ? 'false' : 'true'}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (response.ok && data.ok) {
        setDocumentos(data.documentos || []);
      } else {
        setError(data.message || 'Error al cargar los documentos');
        showError(data.message || 'Error al cargar los documentos');
      }
    } catch (err) {
      setError('Error de conexión');
      showError('Error de conexión al servidor');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validar tipo de archivo
      const extension = file.name.split('.').pop().toLowerCase();
      const tiposPermitidos = ['pdf', 'docx', 'doc', 'txt'];
      
      if (!tiposPermitidos.includes(extension)) {
        showError('Solo se permiten archivos PDF, Word (DOCX) o TXT');
        return;
      }

      // Validar tamaño (10MB máximo)
      if (file.size > 10 * 1024 * 1024) {
        showError('El archivo no puede ser mayor a 10MB');
        return;
      }

      setArchivoSeleccionado(file);
    }
  };

  const handleSubir = async () => {
    if (!archivoSeleccionado) {
      showError('Por favor selecciona un archivo');
      return;
    }

    setSubiendo(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('documento', archivoSeleccionado);
      formData.append('tipo', tipoDocumento);

      const response = await fetch(
        `http://${window.location.hostname}:3001/api/documentos-agente/subir`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json();
      if (response.ok && data.ok) {
        showSuccess('Documento subido exitosamente. El agente inteligente ha sido actualizado.');
        setShowModal(false);
        setArchivoSeleccionado(null);
        setTipoDocumento('otros');
        cargarDocumentos();
      } else {
        showError(data.message || 'Error al subir el documento');
      }
    } catch (err) {
      console.error('Error:', err);
      showError('Error de conexión al subir el documento');
    } finally {
      setSubiendo(false);
    }
  };

  const handleEliminar = async (id, eliminarFisico = false) => {
    const confirmacion = window.confirm(
      eliminarFisico
        ? '¿Estás seguro de que quieres eliminar permanentemente este documento? Esta acción no se puede deshacer.'
        : '¿Estás seguro de que quieres desactivar este documento?'
    );

    if (!confirmacion) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://${window.location.hostname}:3001/api/documentos-agente/${id}?eliminar_fisico=${eliminarFisico}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (response.ok && data.ok) {
        showSuccess(data.message || 'Documento eliminado exitosamente');
        cargarDocumentos();
      } else {
        showError(data.message || 'Error al eliminar el documento');
      }
    } catch (err) {
      console.error('Error:', err);
      showError('Error de conexión al eliminar el documento');
    }
  };

  const handleActivar = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://${window.location.hostname}:3001/api/documentos-agente/${id}/activar`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (response.ok && data.ok) {
        showSuccess('Documento activado exitosamente');
        cargarDocumentos();
      } else {
        showError(data.message || 'Error al activar el documento');
      }
    } catch (err) {
      console.error('Error:', err);
      showError('Error de conexión al activar el documento');
    }
  };

  const formatearTamanio = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleString('es-BO');
  };

  return (
    <div className="container-fluid py-4">
      <ModoDispositivo />
      
      <div className="card shadow-sm">
        <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <h4 className="mb-0">Gestión de Documentos del Agente Inteligente</h4>
          <button
            className="btn btn-light btn-sm"
            onClick={() => setShowModal(true)}
          >
            <i className="fas fa-upload me-2"></i>
            Subir Documento
          </button>
        </div>

        <div className="card-body">
          <div className="mb-3 d-flex justify-content-between align-items-center">
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="mostrarInactivos"
                checked={mostrarInactivos}
                onChange={(e) => setMostrarInactivos(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="mostrarInactivos">
                Mostrar documentos inactivos
              </label>
            </div>
            <div>
              <span className="badge bg-info">
                Total: {documentos.length} documento(s)
              </span>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Cargando...</span>
              </div>
            </div>
          ) : documentos.length === 0 ? (
            <div className="alert alert-info">
              <i className="fas fa-info-circle me-2"></i>
              No hay documentos {mostrarInactivos ? 'inactivos' : 'activos'}.
              {!mostrarInactivos && (
                <span> Sube un documento para que el agente inteligente pueda usarlo.</span>
              )}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th>Formato</th>
                    <th>Tamaño</th>
                    <th>Estado</th>
                    <th>Fecha de Carga</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {documentos.map((doc) => (
                    <tr key={doc.id}>
                      <td>
                        <strong>{doc.nombre}</strong>
                        {doc.preview && (
                          <div className="text-muted small mt-1" style={{ maxWidth: '300px' }}>
                            {doc.preview}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge bg-${getTipoColor(doc.tipo)}`}>
                          {doc.tipo}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {doc.formato.toUpperCase()}
                        </span>
                      </td>
                      <td>{formatearTamanio(doc.tamanio_bytes)}</td>
                      <td>
                        {doc.activo ? (
                          <span className="badge bg-success">Activo</span>
                        ) : (
                          <span className="badge bg-secondary">Inactivo</span>
                        )}
                      </td>
                      <td>{formatearFecha(doc.creado_en)}</td>
                      <td>
                        <div className="btn-group" role="group">
                          {!doc.activo && (
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => handleActivar(doc.id)}
                              title="Activar documento"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                          )}
                          <button
                            className="btn btn-sm btn-warning"
                            onClick={() => handleEliminar(doc.id, false)}
                            title="Desactivar documento"
                          >
                            <i className="fas fa-eye-slash"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleEliminar(doc.id, true)}
                            title="Eliminar permanentemente"
                          >
                            <i className="fas fa-trash"></i>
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

      {/* Modal para subir documento */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Subir Documento</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowModal(false);
                    setArchivoSeleccionado(null);
                    setTipoDocumento('otros');
                  }}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Tipo de Documento</label>
                  <select
                    className="form-select"
                    value={tipoDocumento}
                    onChange={(e) => setTipoDocumento(e.target.value)}
                  >
                    <option value="reglamento">Reglamento</option>
                    <option value="becas">Reglamento de Becas</option>
                    <option value="inscripcion">Inscripción</option>
                    <option value="otros">Otros</option>
                  </select>
                  <small className="form-text text-muted">
                    El tipo ayuda al agente a clasificar y buscar información relevante.
                  </small>
                </div>

                <div className="mb-3">
                  <label className="form-label">Archivo (PDF, Word o TXT)</label>
                  <input
                    type="file"
                    className="form-control"
                    accept=".pdf,.docx,.doc,.txt"
                    onChange={handleFileChange}
                  />
                  <small className="form-text text-muted">
                    Formatos permitidos: PDF, DOCX, DOC, TXT. Tamaño máximo: 10MB
                  </small>
                  {archivoSeleccionado && (
                    <div className="mt-2">
                      <span className="badge bg-info">
                        {archivoSeleccionado.name} ({formatearTamanio(archivoSeleccionado.size)})
                      </span>
                    </div>
                  )}
                </div>

                <div className="alert alert-info">
                  <i className="fas fa-info-circle me-2"></i>
                  <strong>Importante:</strong> El documento será procesado y el texto extraído será usado
                  por el agente inteligente para responder consultas. El agente se actualizará automáticamente.
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setArchivoSeleccionado(null);
                    setTipoDocumento('otros');
                  }}
                  disabled={subiendo}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubir}
                  disabled={!archivoSeleccionado || subiendo}
                >
                  {subiendo ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Subiendo...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-upload me-2"></i>
                      Subir
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {notification.show && (
        <div
          className={`alert alert-${notification.type} alert-dismissible fade show position-fixed`}
          style={{ top: '20px', right: '20px', zIndex: 9999, minWidth: '300px' }}
          role="alert"
        >
          {notification.message}
          <button
            type="button"
            className="btn-close"
            onClick={hideNotification}
          ></button>
        </div>
      )}
    </div>
  );
}

function getTipoColor(tipo) {
  const colores = {
    reglamento: 'primary',
    becas: 'success',
    inscripcion: 'info',
    otros: 'secondary'
  };
  return colores[tipo] || 'secondary';
}

export default DocumentosAgente;

