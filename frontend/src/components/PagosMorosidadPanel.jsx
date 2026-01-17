import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getApiUrl } from '../config/apiConfig';
import AuthService from '../services/authService';

const MESES = [
  { numero: 1, nombre: 'Enero' },
  { numero: 2, nombre: 'Febrero' },
  { numero: 3, nombre: 'Marzo' },
  { numero: 4, nombre: 'Abril' },
  { numero: 5, nombre: 'Mayo' },
  { numero: 6, nombre: 'Junio' },
  { numero: 7, nombre: 'Julio' },
  { numero: 8, nombre: 'Agosto' },
  { numero: 9, nombre: 'Septiembre' },
  { numero: 10, nombre: 'Octubre' },
  { numero: 11, nombre: 'Noviembre' },
  { numero: 12, nombre: 'Diciembre' }
];

const formatCurrency = (value) =>
  `Bs ${Number(value || 0).toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const estadoBadgeClass = (estado) => {
  switch (estado) {
    case 'vencido':
      return 'badge bg-danger';
    case 'parcial':
      return 'badge bg-warning text-dark';
    case 'pendiente':
      return 'badge bg-secondary';
    case 'pagado':
      return 'badge bg-success';
    default:
      return 'badge bg-secondary';
  }
};

const formatDate = (value) => {
  if (!value) return 'Sin fecha';
  const fecha = new Date(value);
  return fecha.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });
};

const tipoLabel = (tipo) => {
  switch (tipo) {
    case 'bloque':
      return 'Bloque';
    case 'nivel':
      return 'Nivel';
    case 'curso':
      return 'Curso';
    default:
      return 'Detalle';
  }
};

// Componente para mostrar notificaciones programadas del agente inteligente
function NotificacionesAgentePanel() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [agrupadas, setAgrupadas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [diasAnticipacionVista, setDiasAnticipacionVista] = useState(30);
  const [diasAnticipacionSistema, setDiasAnticipacionSistema] = useState(2);

  const cargarNotificaciones = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const user = AuthService.getUser();
      const apiUrl = getApiUrl('/notificaciones', user?.rol);
      
      const response = await fetch(`${apiUrl}/notificaciones-programadas?dias_anticipacion_vista=${diasAnticipacionVista}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al cargar notificaciones programadas');
      }

      const data = await response.json();
      if (data.ok) {
        setNotificaciones(data.notificaciones || []);
        setAgrupadas(data.agrupadas_por_tutor || []);
        setDiasAnticipacionSistema(data.dias_anticipacion_sistema || 2);
      }
    } catch (error) {
      // Error silenciado
    } finally {
      setLoading(false);
    }
  }, [diasAnticipacionVista]);

  useEffect(() => {
    cargarNotificaciones();
    // Actualizar cada 30 segundos
    const interval = setInterval(cargarNotificaciones, 30000);
    return () => clearInterval(interval);
  }, [cargarNotificaciones]);

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-info text-white">
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            <i className="fas fa-robot me-2"></i>
            Notificaciones Automáticas del Agente Inteligente
          </h5>
          <div className="d-flex gap-2 align-items-center">
            <label className="text-white small me-2">Mostrar vencimientos próximos:</label>
            <select 
              className="form-select form-select-sm" 
              value={diasAnticipacionVista} 
              onChange={(e) => setDiasAnticipacionVista(parseInt(e.target.value))}
              style={{ width: 'auto' }}
            >
              <option value="15">15 días</option>
              <option value="30">30 días</option>
              <option value="60">60 días</option>
              <option value="90">90 días</option>
            </select>
            <button 
              className="btn btn-light btn-sm"
              onClick={cargarNotificaciones}
              disabled={loading}
            >
              <i className="fas fa-sync-alt"></i>
            </button>
          </div>
        </div>
      </div>
      <div className="card-body">
        {loading ? (
          <div className="text-center py-3">
            <div className="spinner-border text-info" role="status"></div>
            <p className="text-muted mt-2 mb-0">Cargando notificaciones programadas...</p>
          </div>
        ) : notificaciones.length === 0 ? (
          <div className="alert alert-info mb-0">
            <i className="fas fa-info-circle me-2"></i>
            No hay cuotas pendientes que vencen en los próximos {diasAnticipacionVista} días.
          </div>
        ) : (
          <>
            <div className="alert alert-success mb-3">
              <i className="fas fa-robot me-2"></i>
              <strong>El agente inteligente revisará automáticamente la base de datos</strong> y enviará {notificaciones.length} notificación(es) 
              a {agrupadas.length} tutor(es) cuando las cuotas estén por vencer (con {diasAnticipacionSistema} días de anticipación).
            </div>
            
            {/* Mensajes del agente */}
            <div className="mb-3">
              <h6 className="text-muted mb-2">
                <i className="fas fa-comments me-2"></i>
                Plan de Notificaciones del Agente
              </h6>
              <div className="list-group">
                {notificaciones
                  .filter(notif => notif.dias_hasta_notificacion >= 0)
                  .sort((a, b) => a.dias_hasta_notificacion - b.dias_hasta_notificacion)
                  .map((notif, idx) => {
                    const fechaVencimiento = new Date(notif.fecha_vencimiento);
                    const fechaVencimientoStr = fechaVencimiento.toLocaleDateString('es-BO', { 
                      day: '2-digit', 
                      month: 'long', 
                      year: 'numeric' 
                    });
                    
                    let mensajeAgente = '';
                    if (notif.dias_hasta_notificacion === 0) {
                      mensajeAgente = `Hoy voy a notificar a ${notif.tutor} que la mensualidad de ${notif.mes} de su hijo ${notif.estudiante} vence el ${fechaVencimientoStr}.`;
                    } else if (notif.dias_hasta_notificacion === 1) {
                      mensajeAgente = `Mañana voy a notificar a ${notif.tutor} que la mensualidad de ${notif.mes} de su hijo ${notif.estudiante} vence el ${fechaVencimientoStr}.`;
                    } else {
                      mensajeAgente = `En ${notif.dias_hasta_notificacion} días voy a notificar a ${notif.tutor} que la mensualidad de ${notif.mes} de su hijo ${notif.estudiante} vence el ${fechaVencimientoStr}.`;
                    }
                    
                    return (
                      <div key={`mensaje-${notif.id}-${idx}`} className="list-group-item">
                        <div className="d-flex align-items-start">
                          <i className="fas fa-robot text-info me-2 mt-1"></i>
                          <div className="flex-grow-1">
                            <p className="mb-1">{mensajeAgente}</p>
                            <small className="text-muted">
                              Monto: {formatCurrency(notif.monto_pendiente)} | 
                              Vencimiento: {formatDate(notif.fecha_vencimiento)} | 
                              {notif.nivel} - {notif.curso}
                            </small>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
            
            <div className="table-responsive">
              <table className="table table-sm table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Tutor</th>
                    <th>Estudiante</th>
                    <th>Mes</th>
                    <th>Monto</th>
                    <th>Vencimiento</th>
                    <th>Notificación en</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {notificaciones.map((notif, idx) => (
                    <tr key={`${notif.id}-${idx}`}>
                      <td>
                        <strong>{notif.tutor}</strong>
                        {notif.telefono && (
                          <div className="small text-muted">{notif.telefono}</div>
                        )}
                      </td>
                      <td>
                        {notif.estudiante}
                        <div className="small text-muted">
                          {notif.nivel} - {notif.curso}
                        </div>
                      </td>
                      <td>{notif.mes}</td>
                      <td>
                        <strong>{formatCurrency(notif.monto_pendiente)}</strong>
                      </td>
                      <td>{formatDate(notif.fecha_vencimiento)}</td>
                      <td>
                        {notif.dias_hasta_notificacion < 0 ? (
                          <span className="badge bg-secondary">Ya pasó</span>
                        ) : notif.dias_hasta_notificacion === 0 ? (
                          <span className="badge bg-warning text-dark">Hoy</span>
                        ) : notif.dias_hasta_notificacion === 1 ? (
                          <span className="badge bg-info">Mañana</span>
                        ) : (
                          <span className="badge bg-primary">
                            En {notif.dias_hasta_notificacion} días
                          </span>
                        )}
                        <div className="small text-muted mt-1">
                          {formatDate(notif.fecha_notificacion)}
                        </div>
                      </td>
                      <td>
                        <span className={estadoBadgeClass(notif.estado)}>
                          {notif.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {agrupadas.length > 0 && (
              <div className="mt-3">
                <h6 className="text-muted mb-2">
                  <i className="fas fa-users me-2"></i>
                  Resumen por Tutor
                </h6>
                <div className="row g-2">
                  {agrupadas.map((grupo, idx) => (
                    <div key={idx} className="col-md-6 col-lg-4">
                      <div className="card border-info">
                        <div className="card-body p-2">
                          <div className="d-flex justify-content-between align-items-start">
                            <div>
                              <strong className="small">{grupo.tutor}</strong>
                              {grupo.telefono && (
                                <div className="small text-muted">{grupo.telefono}</div>
                              )}
                            </div>
                            <span className="badge bg-info">
                              {grupo.total_notificaciones}
                            </span>
                          </div>
                          <div className="small text-muted mt-1">
                            {grupo.estudiantes.map(e => e.estudiante).join(', ')}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function PagosMorosidadPanel({
  title = 'Dashboard de Pagos',
  showHint = true,
  variant = 'default'
}) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  // Estado para el filtro de mes (por defecto 'todos' para mostrar todos los meses)
  const [mesFiltro, setMesFiltro] = useState('todos');
  const [anioFiltro, setAnioFiltro] = useState(currentYear);

  const [resumen, setResumen] = useState(null);
  const [ranking, setRanking] = useState({ bloques: [], niveles: [], cursos: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeudores, setModalDeudores] = useState([]);
  const [modalType, setModalType] = useState(''); // 'todos', 'pagado', 'pendiente', 'vencido'
  const [modalFilters, setModalFilters] = useState({
    anio: currentYear,
    mes: 'todos',
    estado: 'todos',
    bloque_id: '',
    nivel_id: '',
    curso_id: ''
  });
  const [niveles, setNiveles] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [bloques, setBloques] = useState([]);
  const [loadingModal, setLoadingModal] = useState(false);

  const yearsOptions = Array.from({ length: 5 }, (_, index) => currentYear - 2 + index);
  const isAdminVariant = variant === 'admin';
  const isCajeroVariant = variant === 'cajero';

  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = token
          ? {
              Authorization: `Bearer ${token}`
            }
          : {};

        const [nivelesRes, cursosRes, bloquesRes] = await Promise.all([
          fetch(`http://${window.location.hostname}:3001/api/niveles`, { headers }),
          fetch(`http://${window.location.hostname}:3001/api/cursos`, { headers }),
          fetch(`http://${window.location.hostname}:3001/api/bloques`)
        ]);

        const [nivelesData, cursosData, bloquesData] = await Promise.all([
          nivelesRes.json(),
          cursosRes.json(),
          bloquesRes.json()
        ]);

        setNiveles(Array.isArray(nivelesData) ? nivelesData : []);
        setCursos(Array.isArray(cursosData) ? cursosData : []);
        setBloques(Array.isArray(bloquesData) ? bloquesData : []);
      } catch (catalogError) {
        console.error('Error al cargar catálogos:', catalogError);
      }
    };

    cargarCatalogos();
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      
      // Obtener datos de deudores
      const paramsDeudores = new URLSearchParams();
      paramsDeudores.append('anio', anioFiltro);
      // Si mesFiltro es 'todos', no agregar el parámetro mes (o agregarlo como 'todos')
      if (mesFiltro !== 'todos') {
        paramsDeudores.append('mes', mesFiltro);
      } else {
        paramsDeudores.append('mes', 'todos');
      }

      const user = AuthService.getUser();
      const apiUrl = getApiUrl('/dashboard/pagos', user?.rol);
      const urlDeudores = `${apiUrl}/dashboard/pagos/deudores?${paramsDeudores.toString()}`;
      
      const responseDeudores = await fetch(urlDeudores, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      const dataDeudores = await responseDeudores.json();

      if (!responseDeudores.ok || !dataDeudores.ok) {
        console.error('[PagosMorosidadPanel] Error en respuesta:', dataDeudores);
        throw new Error(dataDeudores.message || 'No se pudo cargar la información del dashboard');
      }

      // Obtener datos de pagados para calcular el total correcto
      const paramsPagados = new URLSearchParams();
      paramsPagados.append('anio', anioFiltro);
      if (mesFiltro !== 'todos') {
        paramsPagados.append('mes', mesFiltro);
      } else {
        paramsPagados.append('mes', 'todos');
      }
      paramsPagados.append('incluir_pagados', 'true');

      const responsePagados = await fetch(
        `${apiUrl}/dashboard/pagos/deudores?${paramsPagados.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      const dataPagados = await responsePagados.json();

      // Combinar resúmenes: usar deudores para cuotas/pendientes y pagados para total_pagado
      const resumenCombinado = {
        ...dataDeudores.resumen,
        total_pagado: dataPagados.ok ? dataPagados.resumen.total_pagado : dataDeudores.resumen.total_pagado,
        total_esperado: dataPagados.ok ? dataPagados.resumen.total_esperado : dataDeudores.resumen.total_esperado,
        porcentaje_pagado: dataPagados.ok 
          ? dataPagados.resumen.porcentaje_pagado 
          : dataDeudores.resumen.porcentaje_pagado
      };

      setResumen(resumenCombinado);
      setRanking(dataDeudores.ranking || { bloques: [], niveles: [], cursos: [] });
    } catch (dashError) {
      console.error('Error al obtener datos del dashboard:', dashError);
      setError(dashError.message || 'Error al obtener datos');
    } finally {
      setLoading(false);
    }
  }, [anioFiltro, mesFiltro]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const nivelesDisponiblesModal = useMemo(() => {
    if (!modalFilters.bloque_id) return niveles;
    return niveles.filter((nivel) => String(nivel.bloque_id) === String(modalFilters.bloque_id));
  }, [niveles, modalFilters.bloque_id]);

  const cursosDisponiblesModal = useMemo(() => {
    if (modalFilters.nivel_id) {
      return cursos.filter((curso) => String(curso.nivel_id) === String(modalFilters.nivel_id));
    }
    if (modalFilters.bloque_id) {
      const idsNivel = new Set(nivelesDisponiblesModal.map((nivel) => String(nivel.id)));
      return cursos.filter((curso) => idsNivel.has(String(curso.nivel_id)));
    }
    return cursos;
  }, [cursos, modalFilters.nivel_id, modalFilters.bloque_id, nivelesDisponiblesModal]);

  const handleModalFilterChange = (name, value) => {
    setModalFilters((prev) => {
      const newFilters = { ...prev, [name]: value };
      // Si cambia bloque, limpiar nivel y curso
      if (name === 'bloque_id') {
        newFilters.nivel_id = '';
        newFilters.curso_id = '';
      }
      // Si cambia nivel, limpiar curso
      if (name === 'nivel_id') {
        newFilters.curso_id = '';
      }
      return newFilters;
    });
  };

  const limpiarFiltrosModal = () => {
    setModalFilters({
      anio: currentYear,
      mes: 'todos',
      estado: 'todos',
      bloque_id: '',
      nivel_id: '',
      curso_id: ''
    });
  };

  const fetchModalData = useCallback(async () => {
    if (!modalVisible) return;
    
    try {
      setLoadingModal(true);
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      params.append('anio', modalFilters.anio);
      // Enviar 'todos' explícitamente cuando sea 'todos', o el número del mes
      if (modalFilters.mes) {
        if (modalFilters.mes === 'todos') {
          params.append('mes', 'todos');
        } else {
          params.append('mes', modalFilters.mes);
        }
      }
      if (modalFilters.estado && modalFilters.estado !== 'todos') params.append('estado', modalFilters.estado);
      if (modalFilters.bloque_id) params.append('bloque_id', modalFilters.bloque_id);
      if (modalFilters.nivel_id) params.append('nivel_id', modalFilters.nivel_id);
      if (modalFilters.curso_id) params.append('curso_id', modalFilters.curso_id);

      // Incluir pagados si el modal es de tipo 'pagado' o 'todos'
      if (modalType === 'pagado' || modalType === 'todos') {
        params.append('incluir_pagados', 'true');
      }

      const user = AuthService.getUser();
      const apiUrl = getApiUrl('/dashboard/pagos', user?.rol);
      const response = await fetch(
        `${apiUrl}/dashboard/pagos/deudores?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || 'No se pudo cargar la información');
      }

      let estudiantes = Array.isArray(data.deudores) ? data.deudores : [];

      // Filtrar según el tipo de modal
      if (modalType === 'pagado') {
        estudiantes = estudiantes.filter((item) => item.estado === 'pagado' || item.saldo_pendiente <= 0.05);
      } else if (modalType === 'pendiente') {
        estudiantes = estudiantes.filter((item) => item.estado === 'pendiente' || item.estado === 'parcial');
      } else if (modalType === 'vencido') {
        estudiantes = estudiantes.filter((item) => item.estado === 'vencido');
      }
      // Si es 'todos', mostrar todos los estudiantes

      setModalDeudores(estudiantes);
    } catch (error) {
      console.error('Error al cargar datos del modal:', error);
      setError(error.message || 'Error al cargar datos');
    } finally {
      setLoadingModal(false);
    }
  }, [modalFilters, modalType, modalVisible]);

  useEffect(() => {
    if (modalVisible) {
      fetchModalData();
    }
  }, [modalVisible, modalFilters, modalType, fetchModalData]);

  const handleCopyMessage = async (mensaje) => {
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopyFeedback('Mensaje copiado al portapapeles');
      setTimeout(() => setCopyFeedback(''), 2500);
    } catch (clipboardError) {
      console.error('No se pudo copiar el mensaje:', clipboardError);
      alert('No se pudo copiar el mensaje automáticamente. Intenta copiarlo manualmente.');
    }
  };

  const exportarExcel = async () => {
    if (!modalDeudores.length) {
      alert('No hay datos para exportar.');
      return;
    }

    try {
      const xlsx = await import('xlsx');
      const rows = modalDeudores.map((item) => ({
        Estudiante: item.estudiante,
        Nivel: item.nivel_nombre,
        Curso: item.curso_nombre,
        Bloque: item.bloque_nombre,
        Mes: item.mes_nombre,
        Estado: item.estado,
        'Monto esperado': item.monto_esperado,
        'Monto pagado': item.monto_pagado,
        'Saldo pendiente': item.saldo_pendiente,
        'Tutor / contacto': item.tutor || '',
        'Teléfono domicilio': item.telefono_referencia || '',
        'Fecha vencimiento': item.fecha_vencimiento ? formatDate(item.fecha_vencimiento) : '',
        'Días en mora': item.dias_atraso || 0
      }));

      const worksheet = xlsx.utils.json_to_sheet(rows);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Morosidad');
      const nombreArchivo = `Reporte_${modalTitle.replace(/\s+/g, '_')}_${modalFilters.anio}_${modalFilters.mes || 'todos'}.xlsx`;
      xlsx.writeFile(workbook, nombreArchivo);
    } catch (error) {
      console.error('Error al exportar a Excel:', error);
      alert('No se pudo generar el archivo. Revisa la consola para más detalles.');
    }
  };

  const normalizarTelefono = (telefono) => {
    if (!telefono) return '';
    const soloNumeros = telefono.replace(/\D/g, '');
    if (!soloNumeros) return '';
    if (soloNumeros.startsWith('591')) return soloNumeros;
    return `591${soloNumeros}`;
  };

  const handleSendWhatsApp = (telefono, mensaje) => {
    const telefonoNormalizado = normalizarTelefono(telefono);
    if (!telefonoNormalizado) {
      alert('No hay un número de contacto válido para este estudiante.');
      return;
    }
    const url = `https://wa.me/${telefonoNormalizado}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
  };

  const abrirModalCard = (tipo) => {
    setModalType(tipo);
    let titulo = '';
    if (tipo === 'todos') {
      titulo = 'Cuotas Monitoreadas';
    } else if (tipo === 'pagado') {
      titulo = 'Estudiantes que han Pagado';
    } else if (tipo === 'pendiente') {
      titulo = 'Estudiantes con Pagos Pendientes';
    } else if (tipo === 'vencido') {
      titulo = 'Estudiantes con Pagos Vencidos';
    }
    setModalTitle(titulo);
    setModalFilters({
      anio: currentYear,
      mes: 'todos',
      estado: tipo === 'todos' ? 'todos' : tipo,
      bloque_id: '',
      nivel_id: '',
      curso_id: ''
    });
    setModalVisible(true);
  };

  const abrirModalDetalle = (tipo, item) => {
    if (!item) return;
    setModalType('todos');
    setModalTitle(`${tipoLabel(tipo)}: ${item.nombre}`);
    setModalFilters({
      anio: currentYear,
      mes: 'todos',
      estado: 'todos',
      bloque_id: tipo === 'bloque' ? String(item.id) : '',
      nivel_id: tipo === 'nivel' ? String(item.id) : '',
      curso_id: tipo === 'curso' ? String(item.id) : ''
    });
    setModalVisible(true);
  };

  const cerrarModalDetalle = () => {
    setModalVisible(false);
    setModalDeudores([]);
    setModalType('');
  };

  useEffect(() => {
    if (modalVisible) {
      fetchModalData();
    }
  }, [modalVisible, modalFilters, modalType, fetchModalData]);

  const renderRanking = (titulo, datos, icono, tipo) => {
    const isCajero = variant === 'cajero';
    return (
    <div className="col-lg-4 col-md-6">
      <div className="card h-100 shadow-sm">
        <div className={`card-header ${isCajero ? 'bg-success text-white' : 'bg-light'}`}>
          <h6 className="mb-0">
            <i className={`fas ${icono} me-2 ${isCajero ? 'text-white' : 'text-primary'}`}></i>
            {titulo}
          </h6>
        </div>
        <ul className="list-group list-group-flush">
          {datos.length === 0 ? (
            <li className="list-group-item text-muted">Sin datos para mostrar</li>
          ) : (
            datos.map((item, index) => (
              <button
                key={`${item.nombre}-${index}`}
                type="button"
                className="list-group-item d-flex justify-content-between align-items-center text-start btn btn-link text-decoration-none"
                onClick={() => abrirModalDetalle(tipo, item)}
              >
                <div>
                  <strong>{item.nombre}</strong>
                  <div className="small text-muted">{item.deudores} deudor(es)</div>
                </div>
                <span className="badge bg-secondary">{formatCurrency(item.montoPendiente)}</span>
              </button>
            ))
          )}
        </ul>
      </div>
    </div>
    );
  };

  const containerClass = isAdminVariant ? 'card shadow-sm mb-0' : 'container-fluid py-4';
  const headerBgClass = isCajeroVariant ? 'bg-success text-white' : '';
  const btnClass = isCajeroVariant ? 'btn-success' : 'btn-primary';
  const iconClass = isCajeroVariant ? 'text-white' : 'text-success';

  return (
    <>
      <div 
        className={containerClass} 
        style={
          isAdminVariant 
            ? { marginTop: 0, marginBottom: 0, borderRadius: 0 } 
            : isCajeroVariant 
            ? { background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)', minHeight: '100vh', padding: '2rem' }
            : {}
        }
      >
        <div className={isAdminVariant ? 'card-body' : ''} style={isAdminVariant ? { padding: '1rem' } : {}}>
        <div className={`d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3 ${isCajeroVariant ? 'p-3 rounded' : ''}`} style={isCajeroVariant ? { background: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px' } : {}}>
          <div>
            <h2 className={`mb-0 ${isCajeroVariant ? 'text-success' : ''}`}>
              <i className={`fas fa-cash-register me-2 ${isCajeroVariant ? 'text-success' : iconClass}`}></i>
              {title}
            </h2>
            <small className={isCajeroVariant ? 'text-muted' : 'text-muted'}>
              Seguimiento automático de cuotas · Año {anioFiltro} · Mes {mesFiltro === 'todos' ? 'Todos' : (MESES.find((m) => m.numero === parseInt(mesFiltro))?.nombre || '')}
            </small>
          </div>
          <div className="d-flex gap-2 align-items-center">
            <div className="d-flex gap-2">
              <select 
                className="form-select form-select-sm" 
                value={anioFiltro} 
                onChange={(e) => setAnioFiltro(parseInt(e.target.value))}
                style={{ width: 'auto' }}
              >
                {yearsOptions.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <select 
                className="form-select form-select-sm" 
                value={mesFiltro} 
                onChange={(e) => setMesFiltro(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="todos">Todos los meses</option>
                {MESES.map(mes => (
                  <option key={mes.numero} value={mes.numero}>{mes.nombre}</option>
                ))}
              </select>
            </div>
            <button className={`btn ${btnClass}`} onClick={fetchDashboardData}>
              <i className="fas fa-sync-alt me-2"></i>
              Actualizar
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {copyFeedback && (
          <div className="alert alert-success" role="alert">
            <i className="fas fa-check-circle me-2"></i>
            {copyFeedback}
          </div>
        )}


        <div className="row g-3 mb-4">
          <div className="col-lg-3 col-md-6">
            <div 
              className={`card shadow-sm border-start border-4 ${isCajeroVariant ? 'border-success' : 'border-primary'} h-100 cursor-pointer`}
              style={{ cursor: 'pointer' }}
              onClick={() => abrirModalCard('todos')}
            >
              <div className="card-body" style={{ padding: '1rem' }}>
                <p className="text-muted mb-1">Cuotas monitoreadas</p>
                <h4 className="mb-0">{resumen?.total_cuotas || 0}</h4>
                <small className="text-muted">Estudiantes con deuda: {resumen?.estudiantes_con_deuda || 0}</small>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div 
              className="card shadow-sm border-start border-4 border-success h-100 cursor-pointer" 
              style={{ cursor: 'pointer' }}
              onClick={() => abrirModalCard('pagado')}
            >
              <div className="card-body" style={{ padding: '1rem' }}>
                <p className="text-muted mb-1">Pagado</p>
                <h4 className="mb-0">{formatCurrency(resumen?.total_pagado)}</h4>
                <div className="progress mt-2" style={{ height: '6px' }}>
                  <div
                    className="progress-bar bg-success"
                    role="progressbar"
                    style={{ width: `${resumen?.porcentaje_pagado || 0}%` }}
                    aria-valuenow={resumen?.porcentaje_pagado || 0}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  ></div>
                </div>
                <small className="text-muted">{resumen?.porcentaje_pagado || 0}% del monto esperado</small>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div 
              className="card shadow-sm border-start border-4 border-warning h-100 cursor-pointer" 
              style={{ cursor: 'pointer' }}
              onClick={() => abrirModalCard('pendiente')}
            >
              <div className="card-body" style={{ padding: '1rem' }}>
                <p className="text-muted mb-1">Pendiente</p>
                <h4 className="mb-0">{formatCurrency(resumen?.total_pendiente)}</h4>
                <small className="text-muted">Incluye pagos parciales</small>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div 
              className="card shadow-sm border-start border-4 border-danger h-100 cursor-pointer" 
              style={{ cursor: 'pointer' }}
              onClick={() => abrirModalCard('vencido')}
            >
              <div className="card-body" style={{ padding: '1rem' }}>
                <p className="text-muted mb-1">Vencido</p>
                <h4 className="mb-0">{formatCurrency(resumen?.total_vencido)}</h4>
                <small className="text-muted">Monto en mora</small>
              </div>
            </div>
          </div>
        </div>

        <div className="row g-3 mb-4">
          {renderRanking('Bloques con más deuda', ranking.bloques || [], 'fa-th-large', 'bloque')}
          {renderRanking('Niveles con más deuda', ranking.niveles || [], 'fa-layer-group', 'nivel')}
          {renderRanking('Cursos con más deuda', ranking.cursos || [], 'fa-book-open', 'curso')}
        </div>


        {loading && (
          <div className="text-center py-5">
            <div className={`spinner-border ${isCajeroVariant ? 'text-success' : 'text-primary'}`} role="status"></div>
            <p className="text-muted mt-3 mb-0">Cargando información...</p>
          </div>
        )}

        {!loading && showHint && (
          <div className={`alert ${isCajeroVariant ? 'alert-success' : 'alert-info'}`}>
            <i className={`fas ${isCajeroVariant ? 'fa-info-circle' : 'fa-info-circle'} me-2`}></i>
            Haz clic en cualquier bloque, nivel o curso del ranking para ver el detalle de estudiantes y enviarles un
            recordatorio personalizado.
          </div>
        )}
        </div>
      </div>

      {modalVisible && (
        <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className={`modal-header ${isCajeroVariant ? 'bg-success' : 'bg-primary'} text-white`}>
                <h5 className="modal-title">
                  <i className="fas fa-users me-2"></i>
                  {modalTitle} ({modalDeudores.length} estudiante{modalDeudores.length === 1 ? '' : 's'})
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={cerrarModalDetalle}></button>
              </div>
              <div className="modal-body">
                  <div className="card mb-3">
                    <div className="card-header bg-light">
                      <h6 className="mb-0">
                        <i className="fas fa-filter me-2"></i>
                        Filtros
                      </h6>
                    </div>
                    <div className="card-body">
                      <div className="row g-3">
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Año</label>
                          <select
                            className="form-select"
                            value={modalFilters.anio}
                            onChange={(e) => handleModalFilterChange('anio', parseInt(e.target.value, 10))}
                          >
                            {yearsOptions.map((year) => (
                              <option key={year} value={year}>
                                {year}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Mes</label>
                          <select
                            className="form-select"
                            value={modalFilters.mes}
                            onChange={(e) => handleModalFilterChange('mes', e.target.value)}
                          >
                            <option value="todos">Todos</option>
                            {MESES.map((mes) => (
                              <option key={mes.numero} value={mes.numero}>
                                {mes.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Estado</label>
                          <select
                            className="form-select"
                            value={modalFilters.estado}
                            onChange={(e) => handleModalFilterChange('estado', e.target.value)}
                          >
                            <option value="todos">Todos</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="parcial">Parcial</option>
                            <option value="vencido">Vencido</option>
                            <option value="pagado">Pagado</option>
                          </select>
                        </div>
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Bloque</label>
                          <select
                            className="form-select"
                            value={modalFilters.bloque_id}
                            onChange={(e) => handleModalFilterChange('bloque_id', e.target.value)}
                          >
                            <option value="">Todos</option>
                            {bloques.map((bloque) => (
                              <option key={bloque.id} value={bloque.id}>
                                {bloque.descripcion}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Nivel</label>
                          <select
                            className="form-select"
                            value={modalFilters.nivel_id}
                            onChange={(e) => handleModalFilterChange('nivel_id', e.target.value)}
                          >
                            <option value="">Todos</option>
                            {nivelesDisponiblesModal.map((nivel) => (
                              <option key={nivel.id} value={nivel.id}>
                                {nivel.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6 col-md-2">
                          <label className="form-label">Curso</label>
                          <select
                            className="form-select"
                            value={modalFilters.curso_id}
                            onChange={(e) => handleModalFilterChange('curso_id', e.target.value)}
                          >
                            <option value="">Todos</option>
                            {cursosDisponiblesModal.map((curso) => (
                              <option key={curso.id} value={curso.id}>
                                {curso.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-12 d-flex gap-2">
                          <button className="btn btn-outline-secondary" onClick={limpiarFiltrosModal}>
                            <i className="fas fa-broom me-2"></i>
                            Limpiar filtros
                          </button>
                          <button className="btn btn-outline-success" onClick={exportarExcel} disabled={!modalDeudores.length}>
                            <i className="fas fa-file-excel me-2"></i>
                            Exportar Excel
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {loadingModal ? (
                    <div className="text-center py-5">
                      <div className={`spinner-border ${isCajeroVariant ? 'text-success' : 'text-primary'}`} role="status"></div>
                      <p className="text-muted mt-3 mb-0">Cargando información...</p>
                    </div>
                  ) : modalDeudores.length === 0 ? (
                    <div className="text-center py-4 text-muted">No hay estudiantes para mostrar con los filtros seleccionados.</div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table align-middle">
                        <thead className="table-light">
                          <tr>
                            <th>Estudiante</th>
                            <th>Nivel</th>
                            <th>Curso</th>
                            <th>Bloque</th>
                            <th>Mes</th>
                            <th>Saldo</th>
                            <th>Vencimiento</th>
                            <th>Estado</th>
                            <th>Tutor</th>
                            {modalType !== 'pagado' && <th>Acciones</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {modalDeudores.map((item) => (
                            <tr key={item.pago_id}>
                              <td>
                                <strong>{item.estudiante}</strong>
                              </td>
                              <td>{item.nivel_nombre}</td>
                              <td>{item.curso_nombre}</td>
                              <td>{item.bloque_nombre}</td>
                              <td>{item.mes_nombre}</td>
                              <td>
                                <strong>{formatCurrency(item.saldo_pendiente)}</strong>
                                <div className="small text-muted">Esperado: {formatCurrency(item.monto_esperado)}</div>
                                <div className="small text-muted">Pagado: {formatCurrency(item.monto_pagado)}</div>
                              </td>
                              <td>
                                <div>{formatDate(item.fecha_vencimiento)}</div>
                                {item.dias_atraso > 0 && (
                                  <small className="text-danger">{item.dias_atraso} día(s)</small>
                                )}
                              </td>
                              <td>
                                <span className={estadoBadgeClass(item.estado)}>{item.estado}</span>
                              </td>
                              <td>
                                <div>{item.tutor}</div>
                                <small className="text-muted">{item.telefono_referencia || 'Sin contacto'}</small>
                              </td>
                              {modalType !== 'pagado' && (
                                <td>
                                  <div className="d-grid gap-2">
                                    {item.mensaje_recordatorio && (
                                      <>
                                        <button
                                          className="btn btn-sm btn-outline-secondary"
                                          onClick={() => handleCopyMessage(item.mensaje_recordatorio)}
                                        >
                                          <i className="far fa-copy me-1"></i>
                                          Copiar mensaje
                                        </button>
                                        <button
                                          className="btn btn-sm btn-success"
                                          disabled={!item.telefono_referencia}
                                          onClick={() => handleSendWhatsApp(item.telefono_referencia, item.mensaje_recordatorio)}
                                        >
                                          <i className="fab fa-whatsapp me-1"></i>
                                          WhatsApp
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={cerrarModalDetalle}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PagosMorosidadPanel;

