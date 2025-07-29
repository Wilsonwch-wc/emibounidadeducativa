import React, { useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import AuthService from '../services/authService';
import './ReporteVentas.css';

function ReporteVentas() {
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [clienteFiltro, setClienteFiltro] = useState('');
  const [formaPagoFiltro, setFormaPagoFiltro] = useState('');
  const [almacenFiltro, setAlmacenFiltro] = useState('');
  const [productoFiltro, setProductoFiltro] = useState('');
  const [estudianteFiltro, setEstudianteFiltro] = useState('');
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);
  const [soloSinAsignar, setSoloSinAsignar] = useState(false);
  const [sugerenciasEstudiantes, setSugerenciasEstudiantes] = useState([]);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [almacenes, setAlmacenes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    hasNextPage: false,
    hasPrevPage: false
  });
  const user = AuthService.getUser();

  useEffect(() => {
    fetchAlmacenes();
    fetchProductos();
    fetchEstudiantes();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    fetchVentas();
    // eslint-disable-next-line
  }, [fechaInicio, fechaFin, clienteFiltro, formaPagoFiltro, almacenFiltro, productoFiltro, estudianteSeleccionado, soloSinAsignar, pagination.currentPage]);

  // Filtrar estudiantes basado en el texto de búsqueda
  useEffect(() => {
    if (estudianteFiltro.trim().length >= 2) {
      const filtrados = estudiantes.filter(estudiante => {
        const nombreCompleto = `${estudiante.nombre} ${estudiante.apellido_paterno || ''} ${estudiante.apellido_materno || ''}`.toLowerCase();
        const busqueda = estudianteFiltro.toLowerCase();
        return nombreCompleto.includes(busqueda);
      }).slice(0, 10); // Limitar a 10 sugerencias
      setSugerenciasEstudiantes(filtrados);
      setMostrarSugerencias(true);
    } else {
      setSugerenciasEstudiantes([]);
      setMostrarSugerencias(false);
    }
  }, [estudianteFiltro, estudiantes]);

  const fetchAlmacenes = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:3001/api/almacenes`);
      const data = await res.json();
      // El endpoint devuelve directamente el array de almacenes
      setAlmacenes(data || []);
    } catch (error) {
      console.error('Error al obtener almacenes:', error);
      setAlmacenes([]);
    }
  };

  const fetchProductos = async () => {
    try {
      const token = AuthService.getToken();
      const res = await fetch(`http://${window.location.hostname}:3001/api/productos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      // El endpoint devuelve directamente el array de productos
      setProductos(data.filter(p => p.precio_salida && Number(p.precio_salida) > 0) || []);
    } catch (error) {
      console.error('Error al obtener productos:', error);
      setProductos([]);
    }
  };

  const fetchEstudiantes = async () => {
    try {
      const token = AuthService.getToken();
      const res = await fetch(`http://${window.location.hostname}:3001/api/estudiantes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      // El endpoint devuelve directamente el array de estudiantes
      setEstudiantes(data || []);
    } catch (error) {
      console.error('Error al obtener estudiantes:', error);
      setEstudiantes([]);
    }
  };

  const fetchVentas = async () => {
    setLoading(true);
    try {
      const token = AuthService.getToken();
      let url = `http://${window.location.hostname}:3001/api/ventas?usuario_id=${user.id}`;
      const params = [];
      
      if (fechaInicio) params.push(`fecha_inicio=${fechaInicio}`);
      if (fechaFin) params.push(`fecha_fin=${fechaFin}`);
      if (clienteFiltro) params.push(`cliente=${clienteFiltro}`);
      if (formaPagoFiltro) params.push(`forma_pago=${formaPagoFiltro}`);
      if (almacenFiltro) params.push(`almacen_id=${almacenFiltro}`);
      if (productoFiltro) params.push(`producto_id=${productoFiltro}`);
      if (estudianteSeleccionado) params.push(`estudiante_id=${estudianteSeleccionado.id}`);
      if (soloSinAsignar) params.push(`estudiante_filtro=sin_asignar`);
      params.push(`page=${pagination.currentPage}&limit=15`);
      
      if (params.length > 0) url += '&' + params.join('&');
      
      console.log('URL de ventas:', url);
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      console.log('Respuesta de ventas:', data);
      
      setVentas(data.ventasAgrupadas || []);
      setPagination({
        currentPage: data.pagination?.currentPage || 1,
        totalPages: data.pagination?.totalPages || 1,
        totalRecords: data.pagination?.totalRecords || 0,
        hasNextPage: data.pagination?.hasNextPage || false,
        hasPrevPage: data.pagination?.hasPrevPage || false
      });
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      setVentas([]);
    }
    setLoading(false);
  };

  const seleccionarEstudiante = (estudiante) => {
    setEstudianteSeleccionado(estudiante);
    setEstudianteFiltro(`${estudiante.nombre} ${estudiante.apellido_paterno || ''} ${estudiante.apellido_materno || ''}`);
    setMostrarSugerencias(false);
    setSoloSinAsignar(false); // Desactivar filtro de sin asignar si se selecciona un estudiante
  };

  const limpiarEstudiante = () => {
    setEstudianteSeleccionado(null);
    setEstudianteFiltro('');
    setSugerenciasEstudiantes([]);
    setMostrarSugerencias(false);
  };

  const toggleSoloSinAsignar = () => {
    setSoloSinAsignar(!soloSinAsignar);
    if (!soloSinAsignar) {
      // Si se activa el filtro de sin asignar, limpiar la selección de estudiante
      setEstudianteSeleccionado(null);
      setEstudianteFiltro('');
      setSugerenciasEstudiantes([]);
      setMostrarSugerencias(false);
    }
  };

  // Totales
  const totalCantidad = ventas.reduce((sum, v) => sum + (v.productos ? v.productos.reduce((s, p) => s + parseInt(p.cantidad || 0), 0) : 0), 0);
  const totalVentas = ventas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Reporte de Ventas', 14, 18);
    doc.setFontSize(10);
    doc.text(`Usuario: ${user.nombre_completo || user.usuario}`, 14, 25);
    doc.text(`Fecha de generación: ${new Date().toLocaleString('es-BO')}`, 14, 31);
    if (fechaInicio && fechaFin) doc.text(`Periodo: ${fechaInicio} a ${fechaFin}`, 14, 37);
    if (soloSinAsignar) doc.text('Filtro: Solo ventas sin asignar a estudiantes', 14, 43);
    
    autoTable(doc, {
      startY: 50,
      head: [[
        'Fecha',
        'Cliente',
        'Forma de pago',
        'Producto',
        'Cantidad',
        'Total'
      ]],
      body: ventas.map(transaccion => [
        transaccion.fecha ? new Date(transaccion.fecha).toLocaleDateString('es-BO') : '-',
        transaccion.estudiante_nombre || 'Sin asignar',
        transaccion.forma_pago || '-',
        transaccion.productos && transaccion.productos.length > 0 ? transaccion.productos[0].producto_nombre : '-',
        transaccion.productos ? transaccion.productos.reduce((s, p) => s + parseInt(p.cantidad || 0), 0) : 0,
        `Bs ${parseFloat(transaccion.total || 0).toFixed(2)}`
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [102, 126, 234], textColor: 255, fontStyle: 'bold' },
      margin: { left: 10, right: 10 },
      tableWidth: 190,
      rowPageBreak: 'avoid',
      foot: [[
        '', '', '', 'Total:', `${totalCantidad}`, `Bs ${totalVentas.toFixed(2)}`
      ]]
    });
    doc.save('reporte_ventas.pdf');
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({
      ...prev,
      currentPage: newPage
    }));
  };

  return (
    <div className="reporte-ventas-root">
      <div className="reporte-ventas-header">
        <div className="header-top">
          <h2>Reporte de Ventas</h2>
          <button 
            className="btn-exportar" 
            onClick={exportarPDF}
            disabled={ventas.length === 0}
          >
            <i className="fas fa-file-pdf"></i>
            Exportar PDF
          </button>
        </div>

        <div className="reporte-ventas-filtros">
          <div className="filtro-grupo">
            <i className="fas fa-calendar-alt"></i>
            <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} placeholder="Fecha inicio" />
          </div>
          <div className="filtro-grupo">
            <i className="fas fa-calendar-check"></i>
            <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)} placeholder="Fecha fin" />
          </div>
          <div className="filtro-grupo">
            <i className="fas fa-user"></i>
            <input type="text" value={clienteFiltro} onChange={e => setClienteFiltro(e.target.value)} placeholder="Cliente" />
          </div>
          <div className="filtro-grupo">
            <i className="fas fa-credit-card"></i>
            <select value={formaPagoFiltro} onChange={e => setFormaPagoFiltro(e.target.value)}>
              <option value="">Todas las formas de pago</option>
              <option value="Efectivo">Efectivo</option>
              <option value="QR">QR</option>
            </select>
          </div>
          <div className="filtro-grupo">
            <i className="fas fa-warehouse"></i>
            <select value={almacenFiltro} onChange={e => setAlmacenFiltro(e.target.value)}>
              <option value="">Todos los almacenes</option>
              {almacenes.map(almacen => (
                <option key={almacen.id} value={almacen.id}>{almacen.nombre}</option>
              ))}
            </select>
          </div>
          <div className="filtro-grupo">
            <i className="fas fa-box"></i>
            <select value={productoFiltro} onChange={e => setProductoFiltro(e.target.value)}>
              <option value="">Todos los productos</option>
              {productos.map(producto => (
                <option key={producto.id} value={producto.id}>{producto.nombre}</option>
              ))}
            </select>
          </div>
          <div className="filtro-grupo estudiante-filtro">
            <i className="fas fa-user-graduate"></i>
            <div className="estudiante-input-container">
              <input 
                type="text" 
                value={estudianteFiltro} 
                onChange={e => setEstudianteFiltro(e.target.value)} 
                placeholder="Buscar estudiante (mínimo 2 letras)"
                onFocus={() => setMostrarSugerencias(true)}
                disabled={soloSinAsignar}
              />
              {estudianteSeleccionado && (
                <button 
                  className="btn-limpiar-estudiante" 
                  onClick={limpiarEstudiante}
                  title="Limpiar estudiante"
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
              {mostrarSugerencias && sugerenciasEstudiantes.length > 0 && !soloSinAsignar && (
                <div className="sugerencias-estudiantes">
                  {sugerenciasEstudiantes.map(estudiante => (
                    <div 
                      key={estudiante.id} 
                      className="sugerencia-estudiante"
                      onClick={() => seleccionarEstudiante(estudiante)}
                    >
                      <div className="estudiante-nombre">
                        {estudiante.nombre} {estudiante.apellido_paterno || ''} {estudiante.apellido_materno || ''}
                      </div>
                      {estudiante.codigo_estudiante && (
                        <div className="estudiante-codigo">Código: {estudiante.codigo_estudiante}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="filtro-grupo filtro-checkbox">
            <label className="checkbox-container">
              <input 
                type="checkbox" 
                checked={soloSinAsignar} 
                onChange={toggleSoloSinAsignar}
              />
              <span className="checkmark"></span>
              <span className="checkbox-label">
                <i className="fas fa-user-slash"></i>
                Solo ventas sin asignar
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="reporte-ventas-table-container">
        <table className="reporte-ventas-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Forma de Pago</th>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center">Cargando...</td></tr>
            ) : ventas.length === 0 ? (
              <tr><td colSpan={6} className="text-center">No hay ventas para mostrar</td></tr>
            ) : (
              ventas.map((v, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'fila-par' : 'fila-impar'}>
                  <td>{v.fecha ? new Date(v.fecha).toLocaleDateString('es-BO') : '-'}</td>
                  <td>{v.estudiante_nombre ? (
                    <span className="cliente-nombre">{v.estudiante_nombre}</span>
                  ) : (
                    <span className="cliente-sin-asignar">Sin asignar</span>
                  )}</td>
                  <td>
                    <span className={`badge-pago ${v.forma_pago === 'Efectivo' ? 'efectivo' : v.forma_pago === 'QR' ? 'qr' : 'otro'}`}>
                      {v.forma_pago || 'Sin especificar'}
                    </span>
                  </td>
                  <td>
                    <div className="producto-info">
                      {v.productos && v.productos.length > 0 && v.productos[0].imagen ? (
                        <img 
                          src={`http://${window.location.hostname}:3001/uploads/${v.productos[0].imagen}`} 
                          alt={v.productos[0].producto_nombre} 
                          className="producto-imagen"
                        />
                      ) : (
                        <div className="producto-placeholder">
                          <i className="fas fa-box"></i>
                        </div>
                      )}
                      <span className="producto-nombre">
                        {v.productos && v.productos.length > 0 ? v.productos[0].producto_nombre : '-'}
                      </span>
                    </div>
                  </td>
                  <td>{v.productos ? v.productos.reduce((s, p) => s + parseInt(p.cantidad || 0), 0) : 0}</td>
                  <td className="total-venta">Bs {parseFloat(v.total || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={4} className="text-end">Totales:</th>
              <th>{totalCantidad}</th>
              <th className="total-venta">Bs {totalVentas.toFixed(2)}</th>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Paginación */}
      {pagination.totalPages > 1 && (
        <div className="paginacion">
          <div className="paginacion-info">
            <span>Página {pagination.currentPage} de {pagination.totalPages} ({pagination.totalRecords} registros)</span>
          </div>
          <div className="paginacion-controles">
            <button 
              className="btn-pagina" 
              onClick={() => handlePageChange(pagination.currentPage - 1)}
              disabled={!pagination.hasPrevPage}
            >
              Anterior
            </button>
            <button 
              className="btn-pagina" 
              onClick={() => handlePageChange(pagination.currentPage + 1)}
              disabled={!pagination.hasNextPage}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReporteVentas;