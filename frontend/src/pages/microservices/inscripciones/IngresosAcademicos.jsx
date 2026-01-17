import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import '../../../styles/Reportes.css';
import AuthService from '../../../services/authService';
import ModoDispositivo from '../../../components/modoDispositivo';
import { getApiUrl } from '../../../config/apiConfig';

const FORMA_PAGO_LABELS = {
  efectivo: { label: 'Efectivo', color: 'success', icon: 'fa-money-bill-wave' },
  qr: { label: 'QR', color: 'info', icon: 'fa-qrcode' },
  transferencia: { label: 'Transferencia', color: 'primary', icon: 'fa-exchange-alt' },
  otro: { label: 'Otro', color: 'secondary', icon: 'fa-ellipsis-h' },
};

const TIPO_PAGO_LABELS = {
  cuota: { label: 'Cuota', color: 'primary' },
  material: { label: 'Material', color: 'warning' },
  ambos: { label: 'Cuota + Material', color: 'info' },
  servicio: { label: 'Servicio', color: 'success' }
};

function IngresosAcademicos() {
  const [ingresos, setIngresos] = useState([]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState('hoy'); // 'hoy', 'semana', 'mes', 'personalizado'
  const [total, setTotal] = useState(0);
  const [totalesPorForma, setTotalesPorForma] = useState({});
  const [formaPagoFiltro, setFormaPagoFiltro] = useState('todos');
  const [tipoPagoFiltro, setTipoPagoFiltro] = useState('todos');
  const [loading, setLoading] = useState(false);

  // Estados para el menú móvil
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const navigate = useNavigate();

  // Función para calcular fechas según el período
  const calcularFechas = (periodo) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    switch (periodo) {
      case 'hoy':
        const hoyStr = hoy.toISOString().split('T')[0];
        return { inicio: hoyStr, fin: hoyStr };
      
      case 'semana':
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - hoy.getDay()); // Lunes de esta semana
        const finSemana = new Date(inicioSemana);
        finSemana.setDate(inicioSemana.getDate() + 6); // Domingo
        return {
          inicio: inicioSemana.toISOString().split('T')[0],
          fin: finSemana.toISOString().split('T')[0]
        };
      
      case 'mes':
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const finMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
        return {
          inicio: inicioMes.toISOString().split('T')[0],
          fin: finMes.toISOString().split('T')[0]
        };
      
      case 'personalizado':
        return { inicio: fechaInicio, fin: fechaFin };
      
      default:
        return { inicio: '', fin: '' };
    }
  };

  const fetchIngresos = async (periodo = periodoSeleccionado) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No hay token de autenticación');
      }
      
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };
      
      const fechas = calcularFechas(periodo);
      const user = AuthService.getUser();
      const apiUrl = getApiUrl('/ingresos-academicos', user?.rol);
      // Construir URL correctamente
      let url = `${apiUrl}/ingresos-academicos`;
      
      if (fechas.inicio && fechas.fin) {
        url += `?fechaInicio=${fechas.inicio}&fechaFin=${fechas.fin}`;
        // Actualizar campos de fecha si es personalizado
        if (periodo === 'personalizado') {
          setFechaInicio(fechas.inicio);
          setFechaFin(fechas.fin);
        }
      }
      
      console.log('🔍 Consultando ingresos académicos:', url);
      
      const res = await fetch(url, { headers });
      
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('El endpoint de ingresos académicos no está disponible');
        }
        const errorData = await res.text();
        throw new Error(`Error ${res.status}: ${errorData}`);
      }
      
      const data = await res.json();
      
      if (!data || typeof data !== 'object') {
        throw new Error('Respuesta inválida del servidor');
      }
      
      setIngresos(data.ingresos || []);
      setTotal(data.total || 0);
      setTotalesPorForma(data.totalesPorForma || {});
      
      console.log(`✅ Ingresos cargados: ${data.ingresos?.length || 0} registros, Total: ${data.total || 0} Bs`);
    } catch (error) {
      console.error('❌ Error al cargar ingresos académicos:', error);
      setIngresos([]);
      setTotal(0);
      setTotalesPorForma({});
      // Mostrar mensaje de error al usuario
      alert(`Error al cargar ingresos: ${error.message}`);
    }
    setLoading(false);
  };

  useEffect(() => {
    // Obtener información del usuario para el menú hamburguesa
    const user = AuthService.getUser();
    setUserInfo(user);
    
    // Cargar ingresos de hoy por defecto
    fetchIngresos('hoy');
    // eslint-disable-next-line
  }, []);

  const handlePeriodoChange = (periodo) => {
    setPeriodoSeleccionado(periodo);
    if (periodo === 'personalizado') {
      // Si cambia a personalizado, no hacer fetch hasta que seleccione fechas
      return;
    }
    fetchIngresos(periodo);
  };

  const handleFiltrar = (e) => {
    e.preventDefault();
    if (periodoSeleccionado === 'personalizado' && fechaInicio && fechaFin) {
      fetchIngresos('personalizado');
    }
  };

  // Filtrar ingresos por forma de pago y tipo de pago
  const ingresosFiltrados = ingresos.filter(ing => {
    const cumpleFormaPago = formaPagoFiltro === 'todos' || 
      (ing.forma_pago || 'otro').toLowerCase() === formaPagoFiltro;
    const cumpleTipoPago = tipoPagoFiltro === 'todos' || 
      (ing.tipo_pago || 'cuota').toLowerCase() === tipoPagoFiltro;
    return cumpleFormaPago && cumpleTipoPago;
  });

  // Exportar a PDF
  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Reporte de Ingresos Académicos', 14, 18);
    doc.setFontSize(10);
    
    const fechas = calcularFechas(periodoSeleccionado);
    let periodoTexto = '';
    if (periodoSeleccionado === 'hoy') {
      periodoTexto = `Hoy: ${new Date().toLocaleDateString('es-BO')}`;
    } else if (periodoSeleccionado === 'semana') {
      periodoTexto = `Semana: ${new Date(fechas.inicio).toLocaleDateString('es-BO')} - ${new Date(fechas.fin).toLocaleDateString('es-BO')}`;
    } else if (periodoSeleccionado === 'mes') {
      periodoTexto = `Mes: ${new Date(fechas.inicio).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })}`;
    } else {
      periodoTexto = `Período: ${new Date(fechas.inicio).toLocaleDateString('es-BO')} - ${new Date(fechas.fin).toLocaleDateString('es-BO')}`;
    }
    
    doc.text(`Período: ${periodoTexto}`, 14, 25);
    doc.text(`Fecha de generación: ${new Date().toLocaleString('es-BO')}`, 14, 30);
    
    let y = 38;
    // Totales por forma de pago
    doc.setFontSize(12);
    doc.text('Totales por forma de pago:', 14, y);
    y += 6;
    Object.keys(FORMA_PAGO_LABELS).forEach(key => {
      doc.text(
        `${FORMA_PAGO_LABELS[key].label}: ${(totalesPorForma[key] || 0)} Bs`,
        18,
        y
      );
      y += 6;
    });
    doc.text(`Total acumulado: ${total} Bs`, 14, y);
    y += 8;
    // Tabla de ingresos
    autoTable(doc, {
      startY: y,
      head: [[
        'Fecha',
        'Estudiante',
        'Tipo',
        'Monto (Bs)',
        'Forma de pago',
        'Mes/Año',
        'Detalle',
      ]],
      body: ingresosFiltrados.map(ing => [
        ing.fecha ? new Date(ing.fecha).toLocaleDateString('es-BO') : '-',
        ing.estudiante_nombre || 'Sin asignar',
        TIPO_PAGO_LABELS[(ing.tipo_pago || 'cuota').toLowerCase()]?.label || 'Cuota',
        ing.monto,
        FORMA_PAGO_LABELS[(ing.forma_pago || 'otro').toLowerCase()]?.label || 'Otro',
        (ing.tipo_pago || '').toLowerCase() === 'servicio'
          ? (ing.servicio_nombre || '-')
          : (ing.mes && ing.anio ? `${ing.mes}/${ing.anio}` : '-'),
        ing.detalle || '-'
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      margin: { left: 10, right: 10 },
      tableWidth: 190,
      rowPageBreak: 'avoid',
    });
    doc.save(`ingresos_academicos_${periodoSeleccionado}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Función para manejar navegación móvil
  const handleMobileNavigate = (path) => {
    setShowMobileMenu(false);
    navigate(path);
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate('/login');
  };

  const fechas = calcularFechas(periodoSeleccionado);
  const periodoTexto = periodoSeleccionado === 'hoy' 
    ? 'Hoy' 
    : periodoSeleccionado === 'semana'
    ? `Esta Semana (${new Date(fechas.inicio).toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })} - ${new Date(fechas.fin).toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })})`
    : periodoSeleccionado === 'mes'
    ? `Este Mes (${new Date(fechas.inicio).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })})`
    : `Personalizado (${fechaInicio && fechaFin ? `${new Date(fechaInicio).toLocaleDateString('es-BO')} - ${new Date(fechaFin).toLocaleDateString('es-BO')}` : 'Seleccione fechas'})`;

  return (
    <div className="container-fluid py-4" style={{ background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', minHeight: '100vh' }}>
      {/* Header mejorado */}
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
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h2 className="mb-2 fw-bold">
                    <i className="fas fa-university me-3"></i>
                    Ingresos Académicos
                  </h2>
                  <p className="mb-0 opacity-90">
                    <i className="fas fa-calendar-alt me-2"></i>
                    Período: <strong>{periodoTexto}</strong>
                  </p>
                </div>
        <button 
                  className="btn btn-outline-light d-md-none"
          onClick={() => setShowMobileMenu(true)}
          style={{ 
            border: 'none', 
            background: 'transparent',
            fontSize: '1.5rem',
            padding: '0.5rem'
          }}
        >
          <i className="fas fa-bars"></i>
        </button>
      </div>
            </div>
          </div>
        </div>
      </div>

      {/* Botones de período rápido */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <label className="form-label fw-bold mb-3">
                <i className="fas fa-clock me-2 text-primary"></i>
                Seleccionar Período
              </label>
              <div className="btn-group w-100 mb-3" role="group">
                <button
                  type="button"
                  className={`btn ${periodoSeleccionado === 'hoy' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handlePeriodoChange('hoy')}
                  disabled={loading}
                >
                  <i className="fas fa-calendar-day me-2"></i>
                  Hoy
                </button>
                <button
                  type="button"
                  className={`btn ${periodoSeleccionado === 'semana' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handlePeriodoChange('semana')}
                  disabled={loading}
                >
                  <i className="fas fa-calendar-week me-2"></i>
                  Esta Semana
                </button>
                <button
                  type="button"
                  className={`btn ${periodoSeleccionado === 'mes' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handlePeriodoChange('mes')}
                  disabled={loading}
                >
                  <i className="fas fa-calendar-alt me-2"></i>
                  Este Mes
                </button>
                <button
                  type="button"
                  className={`btn ${periodoSeleccionado === 'personalizado' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handlePeriodoChange('personalizado')}
                  disabled={loading}
                >
                  <i className="fas fa-calendar me-2"></i>
                  Personalizado
                </button>
              </div>

              {/* Campos de fecha para período personalizado */}
              {periodoSeleccionado === 'personalizado' && (
                <form className="row g-3" onSubmit={handleFiltrar}>
                  <div className="col-md-4">
                    <label className="form-label">Fecha inicio</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={fechaInicio} 
                      onChange={e => setFechaInicio(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
          <label className="form-label">Fecha fin</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={fechaFin} 
                      onChange={e => setFechaFin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4 d-flex align-items-end">
                    <button className="btn btn-primary w-100" type="submit" disabled={loading || !fechaInicio || !fechaFin}>
                      {loading ? 'Filtrando...' : 'Aplicar Fechas'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filtros y acciones */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="row g-3 align-items-end">
                <div className="col-md-3">
                  <label className="form-label fw-bold">
                    <i className="fas fa-filter me-2 text-primary"></i>
                    Forma de pago
                  </label>
                  <select 
                    className="form-select" 
                    value={formaPagoFiltro} 
                    onChange={e => setFormaPagoFiltro(e.target.value)}
                  >
                    <option value="todos">Todas</option>
                    <option value="efectivo">Efectivo</option>
                    <option value="qr">QR</option>
                    <option value="transferencia">Transferencia</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-bold">
                    <i className="fas fa-tags me-2 text-primary"></i>
                    Tipo de pago
                  </label>
                  <select 
                    className="form-select" 
                    value={tipoPagoFiltro} 
                    onChange={e => setTipoPagoFiltro(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="cuota">Cuota</option>
                    <option value="material">Material</option>
                    <option value="ambos">Cuota + Material</option>
                    <option value="servicio">Servicio</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <button 
                    className="btn btn-primary w-100" 
                    onClick={() => fetchIngresos(periodoSeleccionado)}
                    disabled={loading}
                  >
                    <i className="fas fa-sync-alt me-2"></i>
                    {loading ? 'Cargando...' : 'Actualizar'}
                  </button>
                </div>
                <div className="col-md-3">
                  <button 
                    className="btn btn-danger w-100" 
                    onClick={exportarPDF} 
                    disabled={loading || ingresosFiltrados.length === 0}
                  >
                    <i className="fas fa-file-pdf me-2"></i>
                    Exportar PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tarjetas de totales por forma de pago */}
      <div className="row g-3 mb-4">
        {Object.keys(FORMA_PAGO_LABELS).map(key => {
          const total = totalesPorForma[key] || 0;
          const porcentaje = ingresos.length > 0 ? ((total / (ingresos.reduce((sum, ing) => sum + parseFloat(ing.monto || 0), 0) || 1)) * 100).toFixed(1) : 0;
          return (
            <div className="col-lg-3 col-md-6" key={key}>
              <div className={`card border-0 shadow-sm h-100 border-start border-4 border-${FORMA_PAGO_LABELS[key].color}`}>
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-muted mb-1 small text-uppercase fw-bold">
                        {FORMA_PAGO_LABELS[key].label}
                      </p>
                      <h4 className="mb-0 fw-bold">{total.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs</h4>
                      <small className="text-muted">{porcentaje}% del total</small>
                    </div>
                    <div className={`bg-${FORMA_PAGO_LABELS[key].color} bg-opacity-10 rounded-circle p-3`}>
                      <i className={`fas ${FORMA_PAGO_LABELS[key].icon} fa-2x text-${FORMA_PAGO_LABELS[key].color}`}></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Total acumulado destacado */}
      <div className="row mb-4">
        <div className="col-12">
          <div 
            className="card border-0 shadow-lg text-white"
            style={{
              background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
              borderRadius: '15px'
            }}
          >
            <div className="card-body p-4">
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h5 className="mb-1">
                    <i className="fas fa-coins me-2"></i>
                    Total Acumulado
                  </h5>
                  <p className="mb-0 opacity-90">Ingresos del período seleccionado</p>
                </div>
                <div className="col-md-4 text-end">
                  <h2 className="mb-0 fw-bold">
                    {total.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs
                  </h2>
                  <small className="opacity-75">
                    {ingresosFiltrados.length} registro{ingresosFiltrados.length !== 1 ? 's' : ''}
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de ingresos */}
      <div className="row">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0 py-3">
              <h5 className="mb-0">
                <i className="fas fa-list me-2 text-primary"></i>
                Detalle de Ingresos
        </h5>
      </div>
        <div className="card-body">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                  </div>
                  <p className="text-muted mt-3">Cargando ingresos...</p>
                </div>
              ) : ingresosFiltrados.length === 0 ? (
                <div className="text-center py-5">
                  <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                  <p className="text-muted">No hay ingresos registrados para el período seleccionado</p>
                </div>
              ) : (
          <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Fecha</th>
                        <th>Estudiante</th>
                        <th>Tipo</th>
                        <th>Monto (Bs)</th>
                        <th>Forma de pago</th>
                        <th>Mes/Año</th>
                        <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                      {ingresosFiltrados.map((ing, idx) => (
                    <tr key={idx}>
                          <td>
                            <strong>{ing.fecha ? new Date(ing.fecha).toLocaleDateString('es-BO') : '-'}</strong>
                          </td>
                          <td>
                        <div>
                          <strong>{ing.estudiante_nombre || 'Sin asignar'}</strong>
                          {ing.ci_estudiante && (
                            <>
                              <br />
                              <small className="text-muted">CI: {ing.ci_estudiante}</small>
                            </>
                          )}
                        </div>
                      </td>
                          <td>
                        <span className={`badge bg-${TIPO_PAGO_LABELS[(ing.tipo_pago || 'cuota').toLowerCase()]?.color || 'secondary'}`}>
                          {TIPO_PAGO_LABELS[(ing.tipo_pago || 'cuota').toLowerCase()]?.label || 'Cuota'}
                        </span>
                      </td>
                          <td>
                            <strong className="text-success">
                              {parseFloat(ing.monto || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs
                            </strong>
                          </td>
                          <td>
                        <span className={`badge bg-${FORMA_PAGO_LABELS[(ing.forma_pago || 'otro').toLowerCase()]?.color || 'secondary'}`}>
                              <i className={`fas ${FORMA_PAGO_LABELS[(ing.forma_pago || 'otro').toLowerCase()]?.icon} me-1`}></i>
                          {FORMA_PAGO_LABELS[(ing.forma_pago || 'otro').toLowerCase()]?.label || 'Otro'}
                        </span>
                      </td>
                          <td>
                        {(ing.tipo_pago || '').toLowerCase() === 'servicio'
                          ? (ing.servicio_nombre || '-')
                          : (ing.mes && ing.anio ? `${ing.mes}/${ing.anio}` : '-')}
                      </td>
                          <td>
                            <small className="text-muted">{ing.detalle || '-'}</small>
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

      {/* Componente ModoDispositivo */}
      <ModoDispositivo 
        isOpen={showMobileMenu}
        onClose={() => setShowMobileMenu(false)}
        onNavigate={handleMobileNavigate}
        onLogout={handleLogout}
        user={userInfo}
      />
    </div>
  );
}

export default IngresosAcademicos;
