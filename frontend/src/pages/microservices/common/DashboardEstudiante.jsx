import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { getApiUrl } from '../../../config/apiConfig';
import AuthService from '../../../services/authService';

function DashboardEstudiante() {
  const [datosEstudiante, setDatosEstudiante] = useState(null);
  const [pagosPendientes, setPagosPendientes] = useState([]);
  const [estadisticas, setEstadisticas] = useState({
    totalPendiente: 0,
    pagosVencidos: 0,
    proximoVencimiento: null,
    mesesConDeuda: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarDatosEstudiante();
  }, []);

  const cargarDatosEstudiante = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user'));
      
      if (!user || !user.ci) {
        setError('No se pudo obtener la información del usuario');
        return;
      }

      // Obtener datos del estudiante por CI
      const apiUrl = getApiUrl('/estudiantes', user?.rol);
      const responseEstudiante = await axios.get(
        `${apiUrl}/estudiantes/buscar-por-ci/${user.ci}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (responseEstudiante.data) {
        setDatosEstudiante(responseEstudiante.data);
        
        // Obtener pagos pendientes del estudiante
        await cargarPagosPendientes(responseEstudiante.data.id);
      }
    } catch (error) {
      console.error('Error al cargar datos del estudiante:', error);
      setError('Error al cargar los datos del estudiante');
    } finally {
      setLoading(false);
    }
  };

  const cargarPagosPendientes = async (estudianteId) => {
    try {
      const token = localStorage.getItem('token');
      
      // Obtener pagos pendientes (todos los meses del año actual)
      const apiUrlPagos = getApiUrl('/dashboard/pagos', user?.rol);
      const response = await axios.get(
        `${apiUrlPagos}/dashboard/pagos-pendientes?anio=2025&todos_los_meses=true`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.ok) {
        // Filtrar solo los pagos del estudiante actual
        const pagosEstudiante = response.data.pagos.filter(pago => {
          // Necesitamos comparar por CI ya que no tenemos el ID del estudiante en la respuesta
          return pago.nombre_estudiante === datosEstudiante?.nombre && 
                 pago.apellido_estudiante === `${datosEstudiante?.apellido_paterno} ${datosEstudiante?.apellido_materno || ''}`.trim();
        });

        setPagosPendientes(pagosEstudiante);
        calcularEstadisticas(pagosEstudiante);
      }
    } catch (error) {
      console.error('Error al cargar pagos pendientes:', error);
    }
  };

  const calcularEstadisticas = (pagos) => {
    const ahora = new Date();
    let totalPendiente = 0;
    let pagosVencidos = 0;
    let proximoVencimiento = null;
    
    pagos.forEach(pago => {
      totalPendiente += parseFloat(pago.monto_esperado - pago.monto_pagado);
      
      const fechaVencimiento = new Date(pago.fecha_vencimiento);
      if (fechaVencimiento < ahora) {
        pagosVencidos++;
      }
      
      if (!proximoVencimiento || fechaVencimiento < new Date(proximoVencimiento)) {
        if (fechaVencimiento >= ahora) {
          proximoVencimiento = pago.fecha_vencimiento;
        }
      }
    });

    setEstadisticas({
      totalPendiente: totalPendiente.toFixed(2),
      pagosVencidos,
      proximoVencimiento,
      mesesConDeuda: pagos.length
    });
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return 'N/A';
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const obtenerEstadoClase = (estado) => {
    switch (estado) {
      case 'pendiente': return 'badge bg-warning text-dark';
      case 'vencido': return 'badge bg-danger';
      case 'pagado': return 'badge bg-success';
      default: return 'badge bg-secondary';
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        <i className="fas fa-exclamation-triangle me-2"></i>
        {error}
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Información del Estudiante */}
      {datosEstudiante && (
        <div className="row mb-4">
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header bg-primary text-white">
                <h5 className="mb-0">
                  <i className="fas fa-user-graduate me-2"></i>
                  Mi Información Personal
                </h5>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-6">
                    <p><strong>Nombre Completo:</strong> {datosEstudiante.nombre} {datosEstudiante.apellido_paterno} {datosEstudiante.apellido_materno}</p>
                    <p><strong>CI:</strong> {datosEstudiante.ci_estudiante}</p>
                    <p><strong>Código de Estudiante:</strong> {datosEstudiante.codigo_estudiante}</p>
                  </div>
                  <div className="col-md-6">
                    <p><strong>Fecha de Nacimiento:</strong> {formatearFecha(datosEstudiante.fecha_nacimiento)}</p>
                    <p><strong>Género:</strong> {datosEstudiante.genero}</p>
                    <p><strong>Dirección:</strong> {datosEstudiante.direccion}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Estadísticas de Pagos */}
      <div className="row mb-4">
        <div className="col-md-3 col-sm-6 mb-3">
          <div className="card text-center shadow-sm">
            <div className="card-body">
              <i className="fas fa-dollar-sign fa-2x mb-2 text-danger"></i>
              <h5 className="card-title">Total Pendiente</h5>
              <h3 className="fw-bold text-danger">Bs {estadisticas.totalPendiente}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6 mb-3">
          <div className="card text-center shadow-sm">
            <div className="card-body">
              <i className="fas fa-exclamation-triangle fa-2x mb-2 text-warning"></i>
              <h5 className="card-title">Pagos Vencidos</h5>
              <h3 className="fw-bold text-warning">{estadisticas.pagosVencidos}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6 mb-3">
          <div className="card text-center shadow-sm">
            <div className="card-body">
              <i className="fas fa-calendar-alt fa-2x mb-2 text-info"></i>
              <h5 className="card-title">Próximo Vencimiento</h5>
              <h6 className="fw-bold text-info">{formatearFecha(estadisticas.proximoVencimiento)}</h6>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6 mb-3">
          <div className="card text-center shadow-sm">
            <div className="card-body">
              <i className="fas fa-list fa-2x mb-2 text-primary"></i>
              <h5 className="card-title">Meses con Deuda</h5>
              <h3 className="fw-bold text-primary">{estadisticas.mesesConDeuda}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Pagos Pendientes */}
      <div className="row">
        <div className="col-12">
          <div className="card shadow-sm">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">
                <i className="fas fa-credit-card me-2"></i>
                Mis Pagos Pendientes - Año 2025
              </h5>
            </div>
            <div className="card-body">
              {pagosPendientes.length === 0 ? (
                <div className="text-center py-4">
                  <i className="fas fa-check-circle fa-3x text-success mb-3"></i>
                  <h5 className="text-success">¡Felicitaciones!</h5>
                  <p className="text-muted">No tienes pagos pendientes en este momento.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-striped table-hover">
                    <thead className="table-dark">
                      <tr>
                        <th>Mes</th>
                        <th>Monto Esperado</th>
                        <th>Monto Pagado</th>
                        <th>Saldo Pendiente</th>
                        <th>Fecha Vencimiento</th>
                        <th>Estado</th>
                        <th>Días</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagosPendientes.map((pago, index) => {
                        const fechaVencimiento = new Date(pago.fecha_vencimiento);
                        const ahora = new Date();
                        const diasDiferencia = Math.ceil((fechaVencimiento - ahora) / (1000 * 60 * 60 * 24));
                        const saldoPendiente = parseFloat(pago.monto_esperado) - parseFloat(pago.monto_pagado);
                        
                        return (
                          <tr key={index}>
                            <td>
                              <strong>{pago.nombre_mes}</strong>
                            </td>
                            <td>Bs {parseFloat(pago.monto_esperado).toFixed(2)}</td>
                            <td>Bs {parseFloat(pago.monto_pagado).toFixed(2)}</td>
                            <td>
                              <strong className="text-danger">
                                Bs {saldoPendiente.toFixed(2)}
                              </strong>
                            </td>
                            <td>{formatearFecha(pago.fecha_vencimiento)}</td>
                            <td>
                              <span className={obtenerEstadoClase(pago.estado)}>
                                {pago.estado}
                              </span>
                            </td>
                            <td>
                              <span className={diasDiferencia < 0 ? 'text-danger fw-bold' : diasDiferencia <= 7 ? 'text-warning fw-bold' : 'text-success'}>
                                {diasDiferencia < 0 ? `${Math.abs(diasDiferencia)} días vencido` : 
                                 diasDiferencia === 0 ? 'Vence hoy' : 
                                 `${diasDiferencia} días`}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardEstudiante;