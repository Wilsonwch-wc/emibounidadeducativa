import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { getApiUrl } from '../../../config/apiConfig';

const DashboardDirector = () => {
  const [loading, setLoading] = useState(true);
  const [estadisticas, setEstadisticas] = useState({
    totalEstudiantes: 0,
    totalInscripciones: 0,
    totalIngresos: 0,
    totalBecas: 0,
    estudiantesActivos: 0,
    estudiantesInactivos: 0
  });
  const navigate = useNavigate();

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Cargar estadísticas
      const user = authService.getUser();
      const apiUrlPrincipal = getApiUrl('/estudiantes', user?.rol);
      const apiUrlIngresos = getApiUrl('/ingresos-academicos', user?.rol);
      
      const [resEstudiantes, resInscripciones, resIngresos, resBecas] = await Promise.all([
        fetch(`${apiUrlPrincipal}/estudiantes`, { headers }),
        fetch(`${apiUrlPrincipal}/inscripciones`, { headers }),
        fetch(`${apiUrlIngresos}/ingresos-academicos`, { headers }),
        fetch(`${apiUrlPrincipal}/becas`, { headers })
      ]);

      const estudiantes = await resEstudiantes.json();
      const inscripciones = await resInscripciones.json();
      const ingresos = await resIngresos.json();
      const becas = await resBecas.json();

      const estudiantesArray = Array.isArray(estudiantes) ? estudiantes : [];
      const inscripcionesArray = Array.isArray(inscripciones) ? inscripciones : [];
      const ingresosData = ingresos.ingresos || [];
      const becasArray = Array.isArray(becas) ? becas : [];

      // Calcular estadísticas
      const estudiantesActivos = estudiantesArray.filter(e => e.estado_estudiante_id === 1).length;
      const estudiantesInactivos = estudiantesArray.filter(e => e.estado_estudiante_id !== 1).length;
      const totalIngresos = ingresos.total || ingresosData.reduce((sum, ing) => sum + parseFloat(ing.monto || 0), 0);

      setEstadisticas({
        totalEstudiantes: estudiantesArray.length,
        totalInscripciones: inscripcionesArray.length,
        totalIngresos: totalIngresos,
        totalBecas: becasArray.length,
        estudiantesActivos,
        estudiantesInactivos
      });
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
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
      <div className="container-fluid py-5">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Cargando...</span>
            </div>
            <p className="text-muted">Cargando información del director...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      {/* Header del Dashboard con diseño moderno */}
      <div className="row mb-4">
        <div className="col-12">
          <div 
            className="card border-0 shadow-lg text-white"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '15px'
            }}
          >
            <div className="card-body p-4">
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h2 className="mb-2 fw-bold">
                    <i className="fas fa-user-tie me-3"></i>
                    Panel de Dirección
                  </h2>
                  <p className="mb-0 opacity-90">
                    <i className="fas fa-graduation-cap me-2"></i>
                    Gestión y supervisión del sistema educativo
                  </p>
                </div>
                <div className="col-md-4 text-end">
                  <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-white bg-opacity-20 p-3">
                    <i className="fas fa-chart-line fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tarjetas de estadísticas principales */}
      <div className="row g-4 mb-4">
        <div className="col-lg-3 col-md-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderTop: '4px solid #667eea' }}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-1 small text-uppercase fw-bold">Total Estudiantes</p>
                  <h3 className="mb-0 fw-bold text-primary">{estadisticas.totalEstudiantes}</h3>
                  <small className="text-muted">
                    {estadisticas.estudiantesActivos} activos
                  </small>
                </div>
                <div className="bg-primary bg-opacity-10 rounded-circle p-3">
                  <i className="fas fa-user-graduate fa-2x text-primary"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-md-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderTop: '4px solid #28a745' }}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-1 small text-uppercase fw-bold">Inscripciones</p>
                  <h3 className="mb-0 fw-bold text-success">{estadisticas.totalInscripciones}</h3>
                  <small className="text-muted">Registradas</small>
                </div>
                <div className="bg-success bg-opacity-10 rounded-circle p-3">
                  <i className="fas fa-clipboard-list fa-2x text-success"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-md-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderTop: '4px solid #ffc107' }}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-1 small text-uppercase fw-bold">Ingresos Totales</p>
                  <h3 className="mb-0 fw-bold text-warning">{formatCurrency(estadisticas.totalIngresos)}</h3>
                  <small className="text-muted">Acumulado</small>
                </div>
                <div className="bg-warning bg-opacity-10 rounded-circle p-3">
                  <i className="fas fa-money-bill-wave fa-2x text-warning"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-3 col-md-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderTop: '4px solid #17a2b8' }}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-1 small text-uppercase fw-bold">Becas Activas</p>
                  <h3 className="mb-0 fw-bold text-info">{estadisticas.totalBecas}</h3>
                  <small className="text-muted">Registradas</small>
                </div>
                <div className="bg-info bg-opacity-10 rounded-circle p-3">
                  <i className="fas fa-gift fa-2x text-info"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="row g-4">
        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/becas')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-primary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-gift fa-3x text-primary"></i>
              </div>
              <h5 className="fw-bold">Gestión de Becas</h5>
              <p className="text-muted mb-0">Administrar becas y descuentos</p>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/academia')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-success bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-book fa-3x text-success"></i>
              </div>
              <h5 className="fw-bold">Administración Académica</h5>
              <p className="text-muted mb-0">Gestionar niveles, cursos y bloques</p>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/ingresos-academicos')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-warning bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-university fa-3x text-warning"></i>
              </div>
              <h5 className="fw-bold">Ingresos Académicos</h5>
              <p className="text-muted mb-0">Ver ingresos y reportes financieros</p>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/servicios')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-info bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-cogs fa-3x text-info"></i>
              </div>
              <h5 className="fw-bold">Servicios</h5>
              <p className="text-muted mb-0">Gestionar servicios disponibles</p>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/reportes')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-danger bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-chart-bar fa-3x text-danger"></i>
              </div>
              <h5 className="fw-bold">Reportes</h5>
              <p className="text-muted mb-0">Ver reportes y estadísticas</p>
            </div>
          </div>
        </div>

        <div className="col-lg-4 col-md-6">
          <div 
            className="card border-0 shadow-sm h-100 cursor-pointer"
            style={{ 
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            onClick={() => navigate('/reportes-inscripcion')}
          >
            <div className="card-body text-center p-4">
              <div className="bg-secondary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                <i className="fas fa-file-alt fa-3x text-secondary"></i>
              </div>
              <h5 className="fw-bold">Reportes de Inscripción</h5>
              <p className="text-muted mb-0">Ver reportes de inscripciones</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardDirector;
