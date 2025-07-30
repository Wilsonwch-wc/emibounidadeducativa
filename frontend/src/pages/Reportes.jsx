import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import '@fortawesome/fontawesome-free/css/all.min.css'; // Importar FontAwesome
import '../styles/Reportes.css';
import AuthService from '../services/authService';

const mesesPagos = [
  'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre'
];

function Reportes() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [compromisos, setCompromisos] = useState([]);
  const [mesInicio, setMesInicio] = useState('febrero');
  const [mesFin, setMesFin] = useState('noviembre');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState("");

  // Estados para el menú hamburguesa
  const [menuHamburguesaVisible, setMenuHamburguesaVisible] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    // Obtener información del usuario para el menú hamburguesa
    const user = AuthService.getUser();
    setUserInfo(user);
    
    async function fetchData() {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const headers = {
          'Authorization': `Bearer ${token}`
        };
        
        // 1. Obtener estudiantes
        const resEst = await fetch(`http://${window.location.hostname}:3001/api/estudiantes`, { headers });
        const dataEst = await resEst.json();
        setEstudiantes(dataEst);
        
        // 2. Obtener compromisos
        const compromisosArr = [];
        for (const est of dataEst) {
          const resComp = await fetch(`http://${window.location.hostname}:3001/api/compromiso-economico/${est.id}`, { headers });
          if (resComp.ok) {
            const comp = await resComp.json();
            compromisosArr.push({ ...comp, id_estudiante: est.id });
          }
        }
        setCompromisos(compromisosArr);
        
        // 3. Obtener pagos de todos los compromisos
        let pagosArr = [];
        for (const comp of compromisosArr) {
          const resPagos = await fetch(`http://${window.location.hostname}:3001/api/pagos-realizados/${comp.id}`, { headers });
          if (resPagos.ok) {
            const pagosComp = await resPagos.json();
            pagosArr = pagosArr.concat(pagosComp.map(p => ({ ...p, id_estudiante: comp.id_estudiante })));
          }
        }
        setPagos(pagosArr);
      } catch (err) {
        setError('Error al cargar los datos de reportes');
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  // Filtrar meses seleccionados
  const mesesFiltrados = mesesPagos.slice(
    mesesPagos.indexOf(mesInicio),
    mesesPagos.indexOf(mesFin) + 1
  );

  // Procesar resumen de pagos por estudiante
  const resumen = estudiantes.map(est => {
    const comp = compromisos.find(c => c.id_estudiante === est.id);
    const pagosEst = pagos.filter(p => p.id_estudiante === est.id);
    let totalFalta = 0;
    const estadoMeses = mesesFiltrados.map(mes => {
      if (!comp) return { mes, estado: 'Sin compromiso', falta: 0 };
      
      // Calcular el monto esperado correctamente considerando becas por mes
      let montoEsperado = 0;
      if (comp.costo_mensual_original) {
        // Usar el costo mensual original de la inscripción (corregido: sin dividir por 10)
        const montoBaseSinDescuento = comp.costo_mensual_original;
        
        // Verificar si este mes específico tiene beca
        if (comp.meses_beca && comp.descuento_aplicado) {
          const mesesConBeca = comp.meses_beca.split(',').map(m => m.trim()).filter(m => m);
          const mesNormalizado = mes.toLowerCase();
          const tieneDescuentoEsteMes = mesesConBeca.some(m => m.toLowerCase() === mesNormalizado);
          
          if (tieneDescuentoEsteMes) {
            // Aplicar descuento solo a este mes específico
            montoEsperado = Math.round(montoBaseSinDescuento * (1 - comp.descuento_aplicado) * 100) / 100;
          } else {
            // Sin descuento para este mes
            montoEsperado = Math.round(montoBaseSinDescuento * 100) / 100;
          }
        } else {
          // Sin beca, usar monto base
          montoEsperado = Math.round(montoBaseSinDescuento * 100) / 100;
        }
      }
      
      const pagosMes = pagosEst.filter(p => p.tipo_pago === 'cuota' && p.mes === mes);
      const montoPagado = pagosMes.reduce((sum, p) => sum + Number(p.monto), 0);
      let estado = '';
      let falta = Math.max(montoEsperado - montoPagado, 0);
      if (montoPagado >= montoEsperado) {
        estado = 'Pagado';
      } else if (montoPagado > 0 && montoPagado < montoEsperado) {
        estado = 'Parcial';
      } else {
        estado = 'Pendiente';
      }
      totalFalta += falta;
      return { mes, estado, falta };
    });
    // Estado de material didáctico
    let estadoMaterial = { estado: 'Sin compromiso', falta: 0 };
    if (comp) {
      const montoEsperadoMat = comp.total_material || 400;
      const pagosMat = pagosEst.filter(p => p.tipo_pago === 'material');
      const montoPagadoMat = pagosMat.reduce((sum, p) => sum + Number(p.monto), 0);
      let faltaMat = Math.max(montoEsperadoMat - montoPagadoMat, 0);
      let estadoMat = '';
      if (montoPagadoMat >= montoEsperadoMat) {
        estadoMat = 'Pagado';
      } else if (montoPagadoMat > 0 && montoPagadoMat < montoEsperadoMat) {
        estadoMat = 'Parcial';
      } else {
        estadoMat = 'Pendiente';
      }
      estadoMaterial = { estado: estadoMat, falta: faltaMat };
    }
    return {
      nombre: `${est.nombre} ${est.apellido_paterno || ''} ${est.apellido_materno || ''}`.trim(),
      ci: est.ci_estudiante,
      nivel: est.nivel_nombre,
      estadoMeses,
      totalFalta,
      estadoMaterial
    };
  });

  // Filtro avanzado + búsqueda
  const resumenFiltrado = resumen.filter(est => {
    // Filtro por estado
    if (filtro === 'pagados' && !est.estadoMeses.every(em => em.estado === 'Pagado')) return false;
    if (filtro === 'deben' && !est.estadoMeses.some(em => em.estado === 'Pendiente')) return false;
    if (filtro === 'parciales' && !(est.estadoMeses.some(em => em.estado === 'Parcial') && est.estadoMeses.every(em => em.estado !== 'Pendiente'))) return false;
    // Filtro por búsqueda rápida
    if (busqueda.trim().length >= 2) {
      const texto = busqueda.trim().toLowerCase();
      const nombreCompleto = est.nombre.toLowerCase();
      const ci = (est.ci || '').toLowerCase();
      if (!nombreCompleto.includes(texto) && !ci.includes(texto)) return false;
    }
    return true;
  });

  // Exportar a Excel
  const exportarExcel = () => {
    const data = resumenFiltrado.map(est => {
      const row = {
        Nombre: est.nombre,
        CI: est.ci,
        Nivel: est.nivel,
      };
      est.estadoMeses.forEach(em => {
        row[em.mes.charAt(0).toUpperCase() + em.mes.slice(1)] = `${em.estado}${em.falta > 0 ? ` (Falta Bs ${em.falta})` : ''}`;
      });
      row['Material didáctico'] = `${est.estadoMaterial.estado}${est.estadoMaterial.falta > 0 ? ` (Falta Bs ${est.estadoMaterial.falta})` : ''}`;
      row['Total que falta'] = est.totalFalta > 0 ? `Bs ${est.totalFalta}` : 'Al día';
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ResumenPagos');
    XLSX.writeFile(wb, 'resumen_pagos.xlsx');
  };

  // Exportar a PDF
  const exportarPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const head = [
      ['Nombre', 'CI', 'Nivel', ...mesesFiltrados.map(m => m.charAt(0).toUpperCase() + m.slice(1)), 'Material didáctico', 'Total que falta']
    ];
    const body = resumenFiltrado.map(est => [
      est.nombre,
      est.ci,
      est.nivel,
      ...est.estadoMeses.map(em => `${em.estado}${em.falta > 0 ? ` (Falta Bs ${em.falta})` : ''}`),
      `${est.estadoMaterial.estado}${est.estadoMaterial.falta > 0 ? ` (Falta Bs ${est.estadoMaterial.falta})` : ''}`,
      est.totalFalta > 0 ? `Bs ${est.totalFalta}` : 'Al día'
    ]);
    autoTable(doc, {
      head,
      body,
      startY: 20,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [41, 128, 185] },
    });
    doc.text('Resumen de Pagos de Estudiantes', 14, 12);
    doc.save('resumen_pagos.pdf');
  };

  // Funciones para el menú hamburguesa
  const cerrarMenuHamburguesa = () => {
    setMenuHamburguesaVisible(false);
  };

  const handleLogout = () => {
    AuthService.logout();
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="container">
        <div className="page-inner">
          <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '400px' }}>
            <div className="spinner-border text-primary" role="status">
              <span className="sr-only">Cargando...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-inner">
        <div className="d-flex align-items-left align-items-md-center flex-column flex-md-row pt-2 pb-4">
          <div className="d-flex justify-content-between align-items-center w-100">
            <div>
              <h3 className="fw-bold mb-3">Resumen de Pagos de Estudiantes</h3>
              <h6 className="op-7 mb-2">Control y seguimiento de pagos por estudiante</h6>
            </div>
            <button 
              className="btn btn-outline-primary d-md-none"
              onClick={() => setMenuHamburguesaVisible(true)}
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

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="fa fa-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Panel de Filtros */}
        <div className="card mb-4">
          <div className="card-header">
            <h4 className="card-title">
              <i className="fa fa-filter me-2"></i>
              Filtros de Búsqueda
            </h4>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-2">
                <div className="form-group">
                  <label>Mes Inicio</label>
                  <select 
                    className="form-control" 
                    value={mesInicio} 
                    onChange={e => setMesInicio(e.target.value)}
                  >
                    {mesesPagos.map(m => (
                      <option key={m} value={m}>
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="col-md-2">
                <div className="form-group">
                  <label>Mes Fin</label>
                  <select 
                    className="form-control" 
                    value={mesFin} 
                    onChange={e => setMesFin(e.target.value)}
                  >
                    {mesesPagos.map(m => (
                      <option key={m} value={m}>
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="col-md-3">
                <div className="form-group">
                  <label>Filtrar</label>
                  <select 
                    className="form-control" 
                    value={filtro} 
                    onChange={e => setFiltro(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="pagados">Solo pagados</option>
                    <option value="deben">Solo deudores</option>
                    <option value="parciales">Solo parciales</option>
                  </select>
                </div>
              </div>
              <div className="col-md-5">
                <div className="form-group">
                  <label>Buscar estudiante (nombre o CI)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Buscar estudiante..."
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                    maxLength={50}
                  />
                </div>
              </div>
            </div>
            <div className="row mt-3">
              <div className="col-12">
                <button className="btn btn-success me-2" onClick={exportarExcel}>
                  <i className="fas fa-file-excel me-2"></i>
                  Exportar Excel
                </button>
                <button className="btn btn-danger" onClick={exportarPDF}>
                  <i className="fas fa-file-pdf me-2"></i>
                  Exportar PDF
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabla de Reportes */}
        <div className="card shadow-sm">
          <div className="card-header bg-gradient-primary">
            <div className="d-flex align-items-center">
              <h4 className="card-title text-white mb-0">
                <i className="fas fa-users me-2"></i>
                Resumen de Pagos por Estudiante
              </h4>
              <div className="ms-auto">
                <span className="badge bg-light text-dark">
                  {resumenFiltrado.length} estudiantes
                </span>
              </div>
            </div>
          </div>
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="border-0 fw-bold">
                      <i className="fas fa-user me-2 text-primary"></i>
                      NOMBRE
                    </th>
                    <th className="border-0 fw-bold text-center">
                      <i className="fas fa-id-card me-2 text-info"></i>
                      CI
                    </th>
                    <th className="border-0 fw-bold text-center">
                      <i className="fas fa-graduation-cap me-2 text-secondary"></i>
                      NIVEL
                    </th>
                    {mesesFiltrados.map(mes => {
                      return (
                        <th key={mes} className="border-0 fw-bold text-center">
                          <i className="fas fa-calendar me-1 text-warning"></i>
                          {mes.charAt(0).toUpperCase() + mes.slice(1)}
                        </th>
                      );
                    })}
                    <th className="border-0 fw-bold text-center">
                      <i className="fas fa-book me-2 text-success"></i>
                      MATERIAL
                    </th>
                    <th className="border-0 fw-bold text-center">
                      <i className="fas fa-calculator me-2 text-danger"></i>
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resumenFiltrado.map((est, idx) => (
                    <tr key={idx} className="align-middle">
                                              <td>
                          <strong className="text-dark">{est.nombre}</strong>
                        </td>
                      <td className="text-center">
                        <span className="badge badge-secondary badge-sm">
                          {est.ci}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge badge-info badge-sm">
                          {est.nivel}
                        </span>
                      </td>
                                              {est.estadoMeses.map((em, i) => {
                          const getBadgeClass = (estado) => {
                            switch (estado) {
                              case 'Pendiente': return 'badge-danger';
                              case 'Parcial': return 'badge-warning';
                              case 'Pagado': return 'badge-success';
                              default: return 'badge-secondary';
                            }
                          };
                          
                          return (
                            <td key={i} className="text-center">
                              <div className="d-flex flex-column align-items-center">
                                <span className={`badge ${getBadgeClass(em.estado)} badge-sm mb-1`}>
                                  {em.estado}
                                </span>
                                {em.falta > 0 && (
                                  <small className="text-muted">
                                    Bs {em.falta}
                                  </small>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      <td className="text-center">
                        <div className="d-flex flex-column align-items-center">
                          <span className={`badge ${est.estadoMaterial.estado === 'Pendiente' ? 'badge-danger' : 
                                               est.estadoMaterial.estado === 'Parcial' ? 'badge-warning' : 
                                               est.estadoMaterial.estado === 'Pagado' ? 'badge-success' : 'badge-secondary'} badge-sm mb-1`}>
                            {est.estadoMaterial.estado}
                          </span>
                          {est.estadoMaterial.falta > 0 && (
                            <small className="text-muted">
                              Bs {est.estadoMaterial.falta}
                            </small>
                          )}
                        </div>
                      </td>
                      <td className="text-center">
                        <span className={`badge ${est.totalFalta > 0 ? 'badge-danger' : 'badge-success'} badge-lg`}>
                          {est.totalFalta > 0 ? `Bs ${est.totalFalta}` : 'AL DÍA'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal del menú hamburguesa */}
        {menuHamburguesaVisible && (
          <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
            <div className="modal-dialog modal-fullscreen-sm-down">
              <div className="modal-content" style={{ 
                border: 'none', 
                borderRadius: '0',
                height: '100vh',
                maxHeight: '100vh'
              }}>
                <div className="modal-header" style={{ 
                  borderBottom: '1px solid #dee2e6',
                  backgroundColor: '#f8f9fa'
                }}>
                  <div className="d-flex align-items-center">
                    <div className="me-3">
                      <i className="fas fa-user-circle text-primary" style={{ fontSize: '2rem' }}></i>
                    </div>
                    <div>
                      <h6 className="mb-0">{userInfo?.nombre || 'Usuario'}</h6>
                      <small className="text-muted">{userInfo?.rol || 'Rol'}</small>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={cerrarMenuHamburguesa}
                  ></button>
                </div>
                
                <div className="modal-body p-0">
                  <div className="list-group list-group-flush">
                    <Link 
                      to="/" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-home me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Dashboard</span>
                    </Link>

                    <Link 
                      to="/usuarios" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-users me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Usuarios</span>
                    </Link>

                    <Link 
                      to="/estudiantes" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-list me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Estudiantes</span>
                    </Link>

                    <Link 
                      to="/becas" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-gift me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Becas</span>
                    </Link>

                    <Link 
                      to="/compromiso" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-file-invoice-dollar me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Compromiso Económico</span>
                    </Link>

                    <Link 
                      to="/academia" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-graduation-cap me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Academia</span>
                    </Link>

                    <Link 
                      to="/almacenes" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-warehouse me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Almacenes</span>
                    </Link>

                    <Link 
                      to="/productos" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-boxes me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Productos</span>
                    </Link>

                    <Link 
                      to="/tienda" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-store me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Tienda</span>
                    </Link>

                    <Link 
                      to="/compras-administradora" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-shopping-cart me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Compras Administradora</span>
                    </Link>

                    <Link 
                      to="/inventario-almacen" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-boxes me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Inventario de Almacén</span>
                    </Link>

                    <Link 
                      to="/reporte-ventas" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-chart-bar me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Reporte de Ventas</span>
                    </Link>

                    <Link 
                      to="/resumen-ganancias-perdidas" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-chart-line me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Ganancias y Pérdidas</span>
                    </Link>

                    <Link 
                      to="/ingresos-academicos" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-university me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Ingresos Académicos</span>
                    </Link>

                    <Link 
                      to="/movimientos-gastos" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-exchange-alt me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Movimientos y Gastos</span>
                    </Link>

                    <Link 
                      to="/reportes" 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={cerrarMenuHamburguesa}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem'
                      }}
                    >
                      <i className="fas fa-chart-bar me-3 text-primary" style={{ width: '20px' }}></i>
                      <span>Reportes Tradicionales</span>
                    </Link>

                    <button 
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={handleLogout}
                      style={{ 
                        padding: '15px 20px', 
                        border: 'none', 
                        borderBottom: '1px solid #dee2e6',
                        fontSize: '1rem',
                        background: 'none',
                        width: '100%',
                        textAlign: 'left'
                      }}
                    >
                      <i className="fas fa-sign-out-alt me-3 text-danger" style={{ width: '20px' }}></i>
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Reportes;