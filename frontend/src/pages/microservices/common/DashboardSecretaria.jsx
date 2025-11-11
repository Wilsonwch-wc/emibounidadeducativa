import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = `http://${window.location.hostname}:3001/api`;

const DashboardSecretaria = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [registradosCount, setRegistradosCount] = useState(0);
  const [inscritosCount, setInscriptosCount] = useState(0);
  const [registradosLista, setRegistradosLista] = useState([]);
  const [inscritosLista, setInscriptosLista] = useState([]);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('token');

        const headers = { Authorization: `Bearer ${token}` };

        // 1) Estudiantes registrados (activos) - usamos busqueda-basica
        const respRegistrados = await axios.get(`${API_URL}/estudiantes/busqueda-basica`, { headers });
        const registrados = Array.isArray(respRegistrados.data) ? respRegistrados.data : [];
        setRegistradosCount(registrados.length);
        setRegistradosLista(registrados.slice(0, 8));

        // 2) Estudiantes inscritos activos (count)
        const respInscriptosCount = await axios.get(`${API_URL}/dashboard/estudiantes-count`, { headers });
        if (respInscriptosCount.data?.ok) {
          setInscriptosCount(respInscriptosCount.data.count || 0);
        }

        // 3) Listado de inscripciones activas (para muestra)
        const respInscriptosLista = await axios.get(`${API_URL}/inscripciones?estado=activo`, { headers });
        const inscripciones = Array.isArray(respInscriptosLista.data) ? respInscriptosLista.data : [];
        setInscriptosLista(inscripciones.slice(0, 8));
      } catch (err) {
        console.error('Error cargando datos de Secretaría:', err);
        setError('No se pudieron cargar los datos del panel.');
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
  }, []);

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12 d-flex align-items-center">
          <i className="fas fa-user-secret text-primary me-2" style={{ fontSize: '1.5rem' }}></i>
          <h5 className="mb-0">Panel de Secretaría</h5>
        </div>
      </div>

      {loading && (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="fas fa-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Métricas principales */}
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="text-muted mb-1">Estudiantes Registrados al Sistema</h6>
                      <h3 className="mb-0">{registradosCount}</h3>
                    </div>
                    <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                      <i className="fas fa-users"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="text-muted mb-1">Estudiantes Inscriptos (Activos)</h6>
                      <h3 className="mb-0">{inscritosCount}</h3>
                    </div>
                    <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                      <i className="fas fa-user-check"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Listas rápidas */}
          <div className="row g-3">
            <div className="col-md-6">
              <div className="card shadow-sm">
                <div className="card-header bg-light">
                  <strong><i className="fas fa-users me-2"></i>Registrados Recientes</strong>
                </div>
                <div className="card-body">
                  {registradosLista.length === 0 ? (
                    <p className="text-muted mb-0">Sin registros recientes.</p>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Nombre</th>
                            <th>CI</th>
                          </tr>
                        </thead>
                        <tbody>
                          {registradosLista.map((e, idx) => (
                            <tr key={idx}>
                              <td>{e.nombre} {e.apellido_paterno} {e.apellido_materno || ''}</td>
                              <td>{e.ci_estudiante}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card shadow-sm">
                <div className="card-header bg-light">
                  <strong><i className="fas fa-user-check me-2"></i>Inscriptos Activos</strong>
                </div>
                <div className="card-body">
                  {inscritosLista.length === 0 ? (
                    <p className="text-muted mb-0">Sin inscripciones activas recientes.</p>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Estudiante</th>
                            <th>Curso</th>
                            <th>Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inscritosLista.map((i, idx) => (
                            <tr key={idx}>
                              <td>{i.estudiante_nombre || `${i.nombre || ''} ${i.apellido_paterno || ''} ${i.apellido_materno || ''}`.trim()}</td>
                              <td>{i.curso_nombre || i.curso_id || '-'}</td>
                              <td>{i.estado || 'activo'}</td>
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

          {/* Enlaces rápidos */}
          <div className="row g-3 mt-3">
            <div className="col-md-4">
              <a href="/estudiantes" className="text-decoration-none">
                <div className="card card-hover shadow-sm">
                  <div className="card-body d-flex align-items-center">
                    <i className="fas fa-list text-primary me-3"></i>
                    <div>
                      <div className="fw-bold">Ver Inscriptos</div>
                      <small className="text-muted">Lista de estudiantes inscritos</small>
                    </div>
                  </div>
                </div>
              </a>
            </div>
            <div className="col-md-4">
              <a href="/adquisicion-servicios" className="text-decoration-none">
                <div className="card card-hover shadow-sm">
                  <div className="card-body d-flex align-items-center">
                    <i className="fas fa-shopping-cart text-success me-3"></i>
                    <div>
                      <div className="fw-bold">Adquisición de Servicios</div>
                      <small className="text-muted">Gestionar servicios para estudiantes</small>
                    </div>
                  </div>
                </div>
              </a>
            </div>
            <div className="col-md-4">
              <a href="/reportes" className="text-decoration-none">
                <div className="card card-hover shadow-sm">
                  <div className="card-body d-flex align-items-center">
                    <i className="fas fa-chart-line text-info me-3"></i>
                    <div>
                      <div className="fw-bold">Reportes</div>
                      <small className="text-muted">Ver reportes académicos y financieros</small>
                    </div>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardSecretaria;