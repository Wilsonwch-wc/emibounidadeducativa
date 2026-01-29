import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getApiUrl } from '../../../config/apiConfig';
import AuthService from '../../../services/authService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logo from '../../../assets/img/logo.jpg';

const Reportes = () => {
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroAnio, setFiltroAnio] = useState(new Date().getFullYear());
  const [filtroBusqueda, setFiltroBusqueda] = useState('');
  const [mesInicio, setMesInicio] = useState('Enero');
  const [mesFin, setMesFin] = useState('Diciembre');
  const [filtroEstadoCompromiso, setFiltroEstadoCompromiso] = useState('todos');

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  useEffect(() => {
    cargarDatos();
  }, [filtroAnio, filtroEstadoCompromiso]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      const user = AuthService.getUser();
      const apiUrl = getApiUrl('/reporte-pagos-estudiantes', user?.rol);
      const response = await fetch(`${apiUrl}/reporte-pagos-estudiantes?anio=${filtroAnio}&estado_compromiso=${filtroEstadoCompromiso}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al cargar datos');
      }

      const data = await response.json();
      
      if (data.ok) {
        setEstudiantes(data.estudiantes);
      } else {
        throw new Error(data.message || 'Error al cargar datos');
      }
    } catch (error) {
      console.error('Error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const obtenerEstadoPago = (estudiante, mes) => {
    const pagoMes = estudiante.pagos_por_mes[mes];

    // Determinar los meses correspondientes al nivel del estudiante (si están disponibles)
    let mesesNivel = [];
    if (estudiante.nivel_meses) {
      try {
        const parsed = JSON.parse(estudiante.nivel_meses);
        if (Array.isArray(parsed)) {
          mesesNivel = parsed
            .filter(m => typeof m === 'string' && m.trim() !== '')
            .map(m => {
              const limpio = m.trim().toLowerCase();
              // Normalizar a formato con mayúscula inicial para coincidir con 'mes'
              return limpio.charAt(0).toUpperCase() + limpio.slice(1);
            });
        }
      } catch (e) {
        console.error('Error al parsear nivel_meses:', e);
      }
    }
    
    // IMPORTANTE: Si el compromiso está concluido, no mostrar deudas pendientes
    if (estudiante.estado_compromiso === 'concluido') {
      // Si hay información del pago, mostrarla como está
      if (pagoMes) {
        const montoPagado = parseFloat(pagoMes.cuota) || 0;
        const montoEsperado = parseFloat(pagoMes.monto_con_descuento) || 0;
        
        return { 
          estado: montoPagado > 0 ? 'Pagado' : 'No Aplica', 
          color: montoPagado > 0 ? 'success' : 'secondary',
          montoPendiente: 0, // No hay pendientes en compromisos concluidos
          montoPagado: montoPagado,
          montoEsperado: montoEsperado,
          conBeca: pagoMes.tiene_beca === 1,
          descuentoBeca: pagoMes.descuento_beca || 0,
          fechaVencimiento: pagoMes.fecha_vencimiento || null
        };
      } else {
        // Si no hay información del mes en un compromiso concluido
        return { 
          estado: 'No Aplica', 
          color: 'secondary',
          montoPendiente: 0,
          montoPagado: 0,
          montoEsperado: 0,
          conBeca: false,
          fechaVencimiento: null
        };
      }
    }
    
    // Si no hay información del mes
    if (!pagoMes) {
      // Si el mes NO corresponde al plan del nivel, no aplica
      if (mesesNivel.length > 0 && !mesesNivel.includes(mes)) {
        return {
          estado: 'No Aplica',
          color: 'secondary',
          montoPendiente: 0,
          montoPagado: 0,
          montoEsperado: 0,
          conBeca: false,
          fechaVencimiento: null
        };
      }

      // Obtener el número de meses del nivel
      let numeroCuotas = 10; // Fallback por defecto
      if (mesesNivel.length > 0) {
        numeroCuotas = mesesNivel.length;
      }
      const cuotaMensual = estudiante.total_cuotas / numeroCuotas;
      return { 
        estado: 'Pendiente', 
        color: 'danger',
        montoPendiente: cuotaMensual,
        montoPagado: 0,
        montoEsperado: cuotaMensual,
        conBeca: false,
        fechaVencimiento: null
      };
    }

    const montoPagado = parseFloat(pagoMes.cuota) || 0;
    const montoEsperado = parseFloat(pagoMes.monto_con_descuento) || 0;
    const montoPendiente = Math.max(0, montoEsperado - montoPagado);

    // Usar el estado directamente de la nueva estructura
    switch (pagoMes.estado) {
      case 'no_aplica':
        return {
          estado: 'No contado',
          color: 'secondary',
          montoPendiente: 0,
          montoPagado: 0,
          montoEsperado: 0,
          conBeca: false,
          descuentoBeca: 0,
          fechaVencimiento: pagoMes.fecha_vencimiento || null
        };
      case 'pagado':
        return { 
          estado: 'Pagado', 
          color: 'success',
          montoPendiente: 0,
          montoPagado: montoPagado,
          montoEsperado: montoEsperado,
          conBeca: pagoMes.tiene_beca === 1,
          descuentoBeca: pagoMes.descuento_beca || 0,
          fechaVencimiento: pagoMes.fecha_vencimiento || null
        };
        
      case 'parcial':
        return { 
          estado: 'Parcial', 
          color: 'warning',
          montoPendiente: montoPendiente,
          montoPagado: montoPagado,
          montoEsperado: montoEsperado,
          conBeca: pagoMes.tiene_beca === 1,
          descuentoBeca: pagoMes.descuento_beca || 0,
          fechaVencimiento: pagoMes.fecha_vencimiento || null
        };
        
      case 'beca_completa':
        return { 
          estado: 'Beca Completa', 
          color: 'info',
          montoPendiente: 0,
          montoPagado: montoPagado,
          montoEsperado: montoEsperado,
          conBeca: true,
          descuentoBeca: 100,
          fechaVencimiento: pagoMes.fecha_vencimiento || null
        };
        
      case 'pendiente':
      default:
        // Verificar si tiene beca pero aún no ha pagado
        if (pagoMes.tiene_beca === 1 && pagoMes.descuento_beca > 0) {
          return { 
            estado: 'Pendiente', 
            color: 'danger',
            montoPendiente: montoEsperado,
            montoPagado: 0,
            montoEsperado: montoEsperado,
            conBeca: true,
            descuentoBeca: pagoMes.descuento_beca || 0,
            fechaVencimiento: pagoMes.fecha_vencimiento || null
          };
        } else {
          return { 
            estado: 'Pendiente', 
            color: 'danger',
            montoPendiente: montoEsperado,
            montoPagado: 0,
            montoEsperado: montoEsperado,
            conBeca: false,
            descuentoBeca: 0,
            fechaVencimiento: pagoMes.fecha_vencimiento || null
          };
        }
    }
  };

  const estudiantesFiltrados = estudiantes.filter(estudiante => {
    const nombreCompleto = estudiante.nombre.toLowerCase();
    const ci = estudiante.ci_estudiante.toString();
    const busqueda = filtroBusqueda.toLowerCase();
    
    return nombreCompleto.includes(busqueda) || ci.includes(busqueda);
  });

  const mesesAMostrar = meses.slice(
    meses.indexOf(mesInicio),
    meses.indexOf(mesFin) + 1
  );

  // Función para generar PDF del reporte
  const generarPDF = () => {
    try {
      const doc = new jsPDF('landscape', 'mm', 'a4');
      
      // Calcular ancho disponible (A4 landscape: 297mm, márgenes: 5mm cada lado = 287mm)
      const anchoDisponible = 287;
      const numColumnasFijas = 4; // Nombre, CI, Nivel, Estado
      const numColumnasMeses = mesesAMostrar.length;
      const numColumnasTotales = 2; // Total Pagado, Saldo Pendiente
      const totalColumnas = numColumnasFijas + numColumnasMeses + numColumnasTotales;
      
      // Anchos fijos para columnas básicas
      const anchoNombre = 35;
      const anchoCI = 20;
      const anchoNivel = 20;
      const anchoEstado = 18;
      const anchoTotal = 22;
      const anchoFijoTotal = anchoNombre + anchoCI + anchoNivel + anchoEstado + (anchoTotal * 2);
      
      // Calcular ancho para cada mes (distribuir el espacio restante)
      const anchoRestante = anchoDisponible - anchoFijoTotal;
      const anchoPorMes = Math.max(18, Math.floor(anchoRestante / numColumnasMeses));
      
      // Cargar logo
      const img = new window.Image();
      img.src = logo;
      
      const generarTabla = () => {
        // Preparar datos para la tabla con formato más compacto
        const tableData = [];
        
        estudiantesFiltrados.forEach((estudiante) => {
          const row = [
            estudiante.nombre,
            estudiante.ci_estudiante || '',
            estudiante.nivel_nombre || '',
            estudiante.estado_compromiso || ''
          ];
          
          // Agregar datos de cada mes con formato compacto
          mesesAMostrar.forEach(mes => {
            const estadoPago = obtenerEstadoPago(estudiante, mes);
            let infoMes = '';
            
            // Formato compacto: Vence: DD/MM | Esperado: Bs X | Pagado: Bs Y | Pendiente: Bs Z | Estado
            if (estadoPago.fechaVencimiento) {
              const fechaVenc = new Date(estadoPago.fechaVencimiento).toLocaleDateString('es-BO', { 
                day: '2-digit', 
                month: '2-digit' 
              });
              infoMes = `V: ${fechaVenc} | `;
            }
            
            infoMes += `E: Bs ${estadoPago.montoEsperado.toFixed(2)}`;
            if (estadoPago.montoPagado > 0) {
              infoMes += ` | P: Bs ${estadoPago.montoPagado.toFixed(2)}`;
            }
            if (estadoPago.montoPendiente > 0) {
              infoMes += ` | Pend: Bs ${estadoPago.montoPendiente.toFixed(2)}`;
            }
            infoMes += ` | ${estadoPago.estado}`;
            
            row.push(infoMes);
          });
          
          // Agregar totales
          row.push(`Bs ${parseFloat(estudiante.total_pagado).toFixed(2)}`);
          const saldoMostrar = estudiante.estado_compromiso === 'concluido' ? 0 : parseFloat(estudiante.saldo_pendiente);
          row.push(`Bs ${saldoMostrar.toFixed(2)}`);
          
          tableData.push(row);
        });
        
        // Encabezados de la tabla (abreviados para ahorrar espacio)
        const headers = [
          'Nombre',
          'CI',
          'Nivel',
          'Estado',
          ...mesesAMostrar.map(m => m.substring(0, 3).toUpperCase()), // Solo primeras 3 letras
          'Total Pag.',
          'Saldo Pend.'
        ];
        
        // Configurar estilos de columnas
        const columnStyles = {
          0: { cellWidth: anchoNombre, fontSize: 6 },
          1: { cellWidth: anchoCI, fontSize: 6 },
          2: { cellWidth: anchoNivel, fontSize: 6 },
          3: { cellWidth: anchoEstado, fontSize: 6 }
        };
        
        // Agregar estilos para meses
        mesesAMostrar.forEach((_, index) => {
          columnStyles[4 + index] = { 
            cellWidth: anchoPorMes, 
            fontSize: 5,
            cellPadding: 1
          };
        });
        
        // Agregar estilos para totales
        columnStyles[4 + numColumnasMeses] = { cellWidth: anchoTotal, fontSize: 6 };
        columnStyles[5 + numColumnasMeses] = { cellWidth: anchoTotal, fontSize: 6 };
        
        // Generar tabla
        autoTable(doc, {
          startY: 30,
          head: [headers],
          body: tableData,
          styles: { 
            fontSize: 5,
            cellPadding: 1,
            overflow: 'linebreak',
            halign: 'left',
            valign: 'middle'
          },
          headStyles: { 
            fillColor: [66, 139, 202], 
            textColor: 255, 
            fontStyle: 'bold',
            fontSize: 6,
            cellPadding: 2
          },
          columnStyles: columnStyles,
          margin: { top: 30, left: 5, right: 5 },
          tableWidth: 'wrap',
          showHead: 'everyPage',
          pageBreak: 'auto',
          rowPageBreak: 'avoid'
        });
      };
      
      img.onload = function() {
        // Logo y título
        doc.addImage(img, 'JPEG', 5, 5, 25, 10);
        doc.setFontSize(14);
        doc.text('Reporte de Pagos de Estudiantes', 35, 12);
        
        // Información del reporte (más compacta)
        doc.setFontSize(8);
        doc.text(`Año: ${filtroAnio === 'todos' ? 'Todos' : filtroAnio} | Estado: ${filtroEstadoCompromiso === 'todos' ? 'Todos' : filtroEstadoCompromiso}`, 35, 18);
        doc.text(`Meses: ${mesInicio} - ${mesFin} | Fecha: ${new Date().toLocaleDateString('es-BO')} | Total: ${estudiantesFiltrados.length} estudiantes`, 35, 23);
        
        generarTabla();
        
        // Guardar PDF
        const nombreArchivo = `Reporte_Pagos_${filtroAnio}_${new Date().getTime()}.pdf`;
        doc.save(nombreArchivo);
      };
      
      img.onerror = function() {
        // Si no se puede cargar el logo, generar PDF sin logo
        doc.setFontSize(14);
        doc.text('Reporte de Pagos de Estudiantes', 5, 12);
        doc.setFontSize(8);
        doc.text(`Año: ${filtroAnio === 'todos' ? 'Todos' : filtroAnio} | Estado: ${filtroEstadoCompromiso === 'todos' ? 'Todos' : filtroEstadoCompromiso}`, 5, 18);
        doc.text(`Meses: ${mesInicio} - ${mesFin} | Fecha: ${new Date().toLocaleDateString('es-BO')} | Total: ${estudiantesFiltrados.length} estudiantes`, 5, 23);
        
        generarTabla();
        
        const nombreArchivo = `Reporte_Pagos_${filtroAnio}_${new Date().getTime()}.pdf`;
        doc.save(nombreArchivo);
      };
    } catch (error) {
      console.error('Error al generar PDF:', error);
      alert('Error al generar el PDF. Por favor, intente nuevamente.');
    }
  };

  if (loading) {
    return (
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body text-center">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Cargando...</span>
                </div>
                <p className="mt-2">Cargando reporte de pagos...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body text-center">
                <div className="alert alert-danger">
                  <h5>Error al cargar datos</h5>
                  <p>{error}</p>
                  <button className="btn btn-primary" onClick={cargarDatos}>
                    Reintentar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Header */}
      <div className="row">
        <div className="col-12">
          <div className="page-title-box">
            <div className="row align-items-center">
              <div className="col-sm-6">
                <h4 className="page-title">Resumen de Pagos de Estudiantes</h4>
                <ol className="breadcrumb">
                  <li className="breadcrumb-item">
                    <Link to="/">Dashboard</Link>
                  </li>
                  <li className="breadcrumb-item active">Reportes</li>
                </ol>
              </div>
              <div className="col-sm-6">
                <div className="float-end d-none d-md-block">
                  <div className="dropdown">
                    <button className="btn btn-primary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                      <i className="fas fa-download me-1"></i> Exportar
                    </button>
                    <ul className="dropdown-menu">
                      <li><a className="dropdown-item" href="#"><i className="fas fa-file-excel me-2"></i>Excel</a></li>
                      <li><a className="dropdown-item" href="#" onClick={(e) => { e.preventDefault(); generarPDF(); }}><i className="fas fa-file-pdf me-2"></i>PDF</a></li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">
                <i className="fas fa-filter me-2"></i>
                Filtros de Búsqueda
              </h5>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-2">
                  <label className="form-label">Mes Inicio</label>
                  <select 
                    className="form-select" 
                    value={mesInicio} 
                    onChange={(e) => setMesInicio(e.target.value)}
                  >
                    {meses.map(mes => (
                      <option key={mes} value={mes}>{mes}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Mes Fin</label>
                  <select 
                    className="form-select" 
                    value={mesFin} 
                    onChange={(e) => setMesFin(e.target.value)}
                  >
                    {meses.map(mes => (
                      <option key={mes} value={mes}>{mes}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Año</label>
                  <select 
                    className="form-select" 
                    value={filtroAnio} 
                    onChange={(e) => setFiltroAnio(e.target.value)}
                  >
                    <option value="todos">Todos los años</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Estado Compromiso</label>
                  <select 
                    className="form-select" 
                    value={filtroEstadoCompromiso} 
                    onChange={(e) => setFiltroEstadoCompromiso(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="activo">Activos</option>
                    <option value="concluido">Concluidos</option>
                    <option value="cancelado">Cancelados</option>
                    <option value="retirado">Retirados</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Buscar estudiante</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nombre o CI..."
                    value={filtroBusqueda}
                    onChange={(e) => setFiltroBusqueda(e.target.value)}
                  />
                </div>
                <div className="col-md-2">
                  <label className="form-label">&nbsp;</label>
                  <div className="d-flex gap-1">
                    <button className="btn btn-success btn-sm">
                      <i className="fas fa-file-excel me-1"></i>
                      Excel
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={generarPDF}>
                      <i className="fas fa-file-pdf me-1"></i>
                      PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">
                <i className="fas fa-users me-2"></i>
                Resumen de Pagos por Estudiante
              </h5>
              <span className="badge bg-primary fs-6">
                {estudiantesFiltrados.length} estudiantes
              </span>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-bordered table-hover">
                  <thead className="table-light">
                    <tr>
                      <th>
                        <i className="fas fa-user me-1"></i>
                        NOMBRE
                      </th>
                      <th>
                        <i className="fas fa-id-card me-1"></i>
                        CI
                      </th>
                      <th>
                        <i className="fas fa-graduation-cap me-1"></i>
                        NIVEL
                      </th>
                      <th>
                        <i className="fas fa-flag me-1"></i>
                        ESTADO
                      </th>
                      {mesesAMostrar.map(mes => (
                        <th key={mes}>
                          <i className="fas fa-calendar me-1"></i>
                          {mes.toUpperCase()}
                        </th>
                      ))}
                      <th>
                        <i className="fas fa-money-bill me-1"></i>
                        TOTAL PAGADO
                      </th>
                      <th>
                        <i className="fas fa-balance-scale me-1"></i>
                        SALDO PENDIENTE
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {estudiantesFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={mesesAMostrar.length + 6} className="text-center">
                          <div className="alert alert-info mb-0">
                            No se encontraron estudiantes con los filtros aplicados
                          </div>
                        </td>
                      </tr>
                    ) : (
                      estudiantesFiltrados.map((estudiante, index) => (
                        <tr key={`${estudiante.id}-${estudiante.compromiso_id}`}>
                          <td>
                            <strong>{estudiante.nombre}</strong>
                          </td>
                          <td>{estudiante.ci_estudiante}</td>
                          <td>
                            <span className={`badge bg-${estudiante.nivel_nombre === 'Primario' ? 'primary' : 
                                                   estudiante.nivel_nombre === 'Kinder' ? 'info' : 
                                                   estudiante.nivel_nombre === 'Secundario' ? 'success' : 'warning'}`}>
                              {estudiante.nivel_nombre}
                            </span>
                          </td>
                          <td>
                            <span className={`badge bg-${
                              estudiante.estado_compromiso === 'activo' ? 'success' :
                              estudiante.estado_compromiso === 'concluido' ? 'primary' :
                              estudiante.estado_compromiso === 'cancelado' ? 'danger' :
                              estudiante.estado_compromiso === 'retirado' ? 'warning' : 'secondary'
                            }`}>
                              {estudiante.estado_compromiso === 'activo' ? 'Activo' :
                               estudiante.estado_compromiso === 'concluido' ? 'Concluido' :
                               estudiante.estado_compromiso === 'cancelado' ? 'Cancelado' :
                               estudiante.estado_compromiso === 'retirado' ? 'Retirado' : 
                               estudiante.estado_compromiso}
                            </span>
                          </td>
                                                     {mesesAMostrar.map(mes => {
                             const estadoPago = obtenerEstadoPago(estudiante, mes);
                             
                             return (
                                <td key={mes} className="text-center" style={{minWidth: '140px'}}>
                                  <div className="d-flex flex-column align-items-center">
                                    {/* Badge de estado */}
                                    <span className={`badge bg-${estadoPago.color} mb-2`} 
                                          style={{fontSize: '0.75rem', minWidth: '70px'}}>
                                      {estadoPago.estado}
                                    </span>
                                    
                                    {/* Información de beca */}
                                    {estadoPago.conBeca && estadoPago.descuentoBeca > 0 && (
                                      <div className="mb-2">
                                        <small className="text-info fw-bold" 
                                               title={`Descuento aplicado: ${estadoPago.descuentoBeca}%`}>
                                          <i className="fas fa-gift me-1"></i>
                                          {estadoPago.descuentoBeca}% desc.
                                        </small>
                                      </div>
                                    )}
                                    
                                    {/* Información de montos */}
                                    <div className="text-center w-100">
                                      {/* Monto esperado */}
                                      <div className="mb-1">
                                        <small className="text-muted d-block" style={{fontSize: '0.7rem'}}>
                                          Esperado:
                                        </small>
                                        <span className="fw-bold text-dark" style={{fontSize: '0.8rem'}}>
                                          Bs {estadoPago.montoEsperado.toFixed(2)}
                                        </span>
                                      </div>
                                      
                                      {/* Para pagos parciales, mostrar ambos montos con colores específicos */}
                                      {estadoPago.estado === 'Parcial' ? (
                                        <>
                                          {/* Monto pagado en naranja */}
                                          <div className="mb-1">
                                            <small className="d-block" style={{fontSize: '0.7rem', color: '#fd7e14'}}>
                                              <i className="fas fa-coins me-1"></i>
                                              Pagado:
                                            </small>
                                            <span className="fw-bold" style={{fontSize: '0.8rem', color: '#fd7e14'}}>
                                              Bs {estadoPago.montoPagado.toFixed(2)}
                                            </span>
                                          </div>
                                          
                                          {/* Monto pendiente en rojo */}
                                          <div className="mb-1">
                                            <small className="text-danger d-block" style={{fontSize: '0.7rem'}}>
                                              <i className="fas fa-exclamation-triangle me-1"></i>
                                              Pendiente:
                                            </small>
                                            <span className="fw-bold text-danger" style={{fontSize: '0.8rem'}}>
                                              Bs {estadoPago.montoPendiente.toFixed(2)}
                                            </span>
                                          </div>
                                        </>
                                      ) : (
                                        <>
                                          {/* Monto pagado (si hay) para otros estados */}
                                          {estadoPago.montoPagado > 0 && (
                                            <div className="mb-1">
                                              <small className="text-success d-block" style={{fontSize: '0.7rem'}}>
                                                <i className="fas fa-check-circle me-1"></i>
                                                Pagado:
                                              </small>
                                              <span className="fw-bold text-success" style={{fontSize: '0.8rem'}}>
                                                Bs {estadoPago.montoPagado.toFixed(2)}
                                              </span>
                                            </div>
                                          )}
                                          
                                          {/* Monto pendiente (si hay) para otros estados */}
                                          {estadoPago.montoPendiente > 0 && (
                                            <div className="mb-1">
                                              <small className="text-danger d-block" style={{fontSize: '0.7rem'}}>
                                                <i className="fas fa-exclamation-triangle me-1"></i>
                                                Pendiente:
                                              </small>
                                              <span className="fw-bold text-danger" style={{fontSize: '0.8rem'}}>
                                                Bs {estadoPago.montoPendiente.toFixed(2)}
                                              </span>
                                            </div>
                                          )}
                                        </>
                                      )}
                                      
                                      {/* Mensaje especial para pagos completos */}
                                      {estadoPago.estado === 'Pagado' && (
                                        <div className="mt-1">
                                          <small className="text-success">
                                            <i className="fas fa-check-double me-1"></i>
                                            Completo
                                          </small>
                                        </div>
                                      )}
                                      
                                      {/* Fecha de vencimiento */}
                                      {estadoPago.fechaVencimiento && (
                                        <div className="mt-1">
                                          <small className="text-muted d-block" style={{fontSize: '0.65rem'}}>
                                            <i className="fas fa-calendar-alt me-1"></i>
                                            Vence:
                                          </small>
                                          <span className="fw-bold" style={{fontSize: '0.7rem'}}>
                                            {new Date(estadoPago.fechaVencimiento).toLocaleDateString('es-BO', { 
                                              day: '2-digit', 
                                              month: '2-digit', 
                                              year: 'numeric' 
                                            })}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              );
                           })}
                          <td className="text-end">
                            <strong className="text-success">
                              Bs {parseFloat(estudiante.total_pagado).toFixed(2)}
                            </strong>
                          </td>

                          <td className="text-end">
                            {(() => {
                              // Si el compromiso está concluido, el saldo pendiente debe ser 0
                              const saldoMostrar = estudiante.estado_compromiso === 'concluido' ? 0 : parseFloat(estudiante.saldo_pendiente);
                              return (
                                <strong className={`text-${saldoMostrar > 0 ? 'danger' : 'success'}`}>
                                  Bs {saldoMostrar.toFixed(2)}
                                </strong>
                              );
                            })()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reportes;