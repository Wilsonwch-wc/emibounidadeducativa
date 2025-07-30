import React, { useState, useEffect, useRef } from 'react';
import CompromisoModal from '../components/CompromisoModal';
import NotificationModal from '../components/NotificationModal';
import { useNotification } from '../hooks/useNotification';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logo from '../assets/img/logo.jpg';

const Compromiso = () => {
  // Estados para búsqueda y selección de estudiante
  const [ci, setCi] = useState("");
  const [nombreBusqueda, setNombreBusqueda] = useState("");
  const [resultados, setResultados] = useState([]);
  const [form, setForm] = useState({
    nombre: "",
    fecha_nacimiento: "",
    mama: "",
    papa: "",
    celular_mama: "",
    celular_papa: "",
    costo_mensual: "",
    material_didactico: "",
    nivel: "",
    turno_tarde: false,
    fecha: "",
    detalle: "",
    nit: "",
    contribuyente: "",
    id_beca: "",
    id: undefined
  });
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(false);
  const [becas, setBecas] = useState([]);
  const [compromiso, setCompromiso] = useState(null);
  const [pagos, setPagos] = useState([]);
  const [pagoCuota, setPagoCuota] = useState('');
  const [pagoMaterial, setPagoMaterial] = useState('');
  const [observacionPago, setObservacionPago] = useState("");
  const [showModal, setShowModal] = useState(false);
  // Estados para subir comprobantes
  const [showSubirModal, setShowSubirModal] = useState(false);
  const [pagoSeleccionado, setPagoSeleccionado] = useState(null);
  const [archivoComprobante, setArchivoComprobante] = useState(null);
  const [subiendoComprobante, setSubiendoComprobante] = useState(false);
  // Agregar estados para mes, año y forma de pago
  const [mesPago, setMesPago] = useState('');
  const [anioPago, setAnioPago] = useState(new Date().getFullYear());
  const [formaPago, setFormaPago] = useState('Efectivo');
  // Agregar estados para los filtros
  const [filtroTipo, setFiltroTipo] = useState('Todos');
  const [filtroMes, setFiltroMes] = useState('Todos');
  const [niveles, setNiveles] = useState([]);
  const [errorMaterial, setErrorMaterial] = useState("");
  const [errorCuota, setErrorCuota] = useState("");
  // Estados para número de comprobante y NIT/CI
  const [numeroComprobante, setNumeroComprobante] = useState('');
  const [nitCi, setNitCi] = useState('');

  // Estados para manejar múltiples inscripciones
  const [inscripciones, setInscripciones] = useState([]);
  const [mostrarInscripciones, setMostrarInscripciones] = useState(false);
  const [inscripcionSeleccionada, setInscripcionSeleccionada] = useState(null);

  // Hook para notificaciones
  const { notification, showSuccess, showError, hideNotification } = useNotification();

  const debounceTimeout = useRef(null);

  // Lista de meses para el select (solo los 10 meses escolares)
  const mesesPagos = [
    'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre'
  ];

  const [showDatosEstudiante, setShowDatosEstudiante] = useState(false);
  const [showCompromiso, setShowCompromiso] = useState(false);
  const [showHistorial, setShowHistorial] = useState(false);
  const [showSaldos, setShowSaldos] = useState(false);
  const [seccionActiva, setSeccionActiva] = useState('resumen'); // 'resumen', 'pagos', 'historial', 'saldos'

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`http://${window.location.hostname}:3001/api/becas`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(setBecas)
      .catch(() => setBecas([]));
    fetch(`http://${window.location.hostname}:3001/api/niveles`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(setNiveles)
      .catch(() => setNiveles([]));
  }, []);

  const getBecaEstudiante = (id_beca) => {
    if (!id_beca) return null;
    return becas.find(b => String(b.id) === String(id_beca));
  };

  // Buscar por CI
  const handleBuscar = async (e) => {
    e.preventDefault();
    setBuscando(true);
    setError("");
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://${window.location.hostname}:3001/api/estudiantes/buscar-por-ci-estudiante/${encodeURIComponent(ci)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        setError("Error de conexión");
        setBuscando(false);
        return;
      }
      if (!res.ok) {
        if (res.status === 404) {
          setError("CI no pertenece a nadie o no existe");
        } else {
          setError("Error de conexión");
        }
        setForm({
          nombre: "",
          fecha_nacimiento: "",
          mama: "",
          papa: "",
          celular_mama: "",
          celular_papa: "",
          costo_mensual: "",
          material_didactico: "",
          nivel: "",
          turno_tarde: false,
          fecha: "",
          detalle: "",
          nit: "",
          contribuyente: "",
          id_beca: "",
          id: undefined
        });
        setBuscando(false);
        return;
      }
      cargarDatosEstudiante(data);
    } catch {
      setError("Error de conexión");
    }
    setBuscando(false);
  };

  // Buscar por nombre (ahora optimizada para autocompletado)
  const buscarNombreTiempoReal = async (valor) => {
    setResultados([]);
    setError("");
    if (!valor.trim() || valor.trim().length < 2) return;
    setBuscando(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://${window.location.hostname}:3001/api/estudiantes`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      const filtro = valor.trim().toLowerCase();
      const coincidencias = data.filter(est =>
        (`${est.nombre} ${est.apellido_paterno || ''} ${est.apellido_materno || ''}`.toLowerCase().includes(filtro))
      );
      if (coincidencias.length === 0) {
        setError("No se encontraron estudiantes con ese nombre");
      }
      setResultados(coincidencias);
    } catch {
      setError("Error de conexión");
    }
    setBuscando(false);
  };

  const cargarDatosEstudiante = async (data) => {
    let fechaNacimiento = data.fecha_nacimiento;
    if (fechaNacimiento) {
      const d = new Date(fechaNacimiento);
      fechaNacimiento = d.toLocaleDateString('es-ES');
    } else {
      fechaNacimiento = '';
    }
    // Buscar el precio del nivel
    let nivelPrecio = '';
    if (data.nivel_id) {
      const nivelObj = niveles.find(n => String(n.id) === String(data.nivel_id));
      nivelPrecio = nivelObj ? nivelObj.precio : '';
    }
    setForm({
      id: data.id,
      nombre: (data.nombre || '') + (data.apellido_paterno ? (' ' + data.apellido_paterno) : '') + (data.apellido_materno ? (' ' + data.apellido_materno) : ''),
      fecha_nacimiento: fechaNacimiento,
      mama: (data.nombre_madre || '') + (data.apellido_madre ? (' ' + data.apellido_madre) : ''),
      papa: (data.nombre_padre || '') + (data.apellido_padre ? (' ' + data.apellido_padre) : ''),
      celular_mama: data.telefono_celular_madre || '',
      celular_papa: data.telefono_celular_padre || '',
      costo_mensual: nivelPrecio,
      material_didactico: '',
      nivel: data.nivel_nombre || data.nivel || '',
      turno_tarde: data.turno && data.turno.toLowerCase().includes('tarde'),
      fecha: '',
      detalle: '',
      nit: '',
      contribuyente: '',
      id_beca: data.id_beca || '',
      ci_estudiante: data.ci_estudiante || ''
    });
    setResultados([]);
    setError("");
    setEstudianteSeleccionado(true);
    
    // Cargar inscripciones del estudiante
    await cargarInscripciones(data.id);
  };

  const cargarInscripciones = async (estudianteId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://${window.location.hostname}:3001/api/estudiantes/${estudianteId}/inscripciones`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (res.ok) {
        const inscripcionesData = await res.json();
        setInscripciones(inscripcionesData);
        
        // Si solo hay una inscripción, seleccionarla automáticamente
        if (inscripcionesData.length === 1) {
          setInscripcionSeleccionada(inscripcionesData[0]);
          await cargarCompromiso(inscripcionesData[0].id);
        } else if (inscripcionesData.length > 1) {
          setMostrarInscripciones(true);
        }
      }
    } catch (error) {
      console.error('Error al cargar inscripciones:', error);
    }
  };

  const seleccionarInscripcion = async (inscripcion) => {
    setInscripcionSeleccionada(inscripcion);
    setMostrarInscripciones(false);
    await cargarCompromiso(inscripcion.id);
  };

  const activarSeccionPagos = () => {
    setSeccionActiva('pagos');
    setShowCompromiso(false);
    setShowHistorial(false);
    setShowSaldos(false);
  };

  // Cargar compromiso y pagos
  const cargarCompromiso = async (inscripcion_id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://${window.location.hostname}:3001/api/compromiso-economico/inscripcion/${inscripcion_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) { 
        setCompromiso(null); 
        setPagos([]); 
        return; 
      }
      
      const data = await res.json();
      const compromiso = data.compromiso;
      setCompromiso(compromiso);
      
      if (compromiso) {
        // Cargar pagos
        const resPagos = await fetch(`http://${window.location.hostname}:3001/api/pagos-realizados/${compromiso.id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const pagos = await resPagos.json();
        setPagos(pagos);
      } else {
        setPagos([]);
      }
      
      // Mantener la sección activa actual
      if (seccionActiva === 'pagos') {
        setShowCompromiso(false);
        setShowHistorial(false);
        setShowSaldos(false);
      }
    } catch (error) { 
      setCompromiso(null); 
      setPagos([]); 
    }
  };

  useEffect(() => {
    if (form.id) cargarCompromiso(form.id);
  }, [form.id]);

  const buscarDeNuevo = () => {
    setEstudianteSeleccionado(false);
    setForm({
      nombre: '',
      fecha_nacimiento: '',
      mama: '',
      papa: '',
      celular_mama: '',
      celular_papa: '',
      costo_mensual: '',
      material_didactico: '',
      nivel: '',
      turno_tarde: false,
      fecha: '',
      detalle: '',
      nit: '',
      contribuyente: '',
      id_beca: '',
      id: undefined
    });
    setResultados([]);
    setError("");
    setCompromiso(null);
    setPagos([]);
    setInscripciones([]);
    setMostrarInscripciones(false);
    setInscripcionSeleccionada(null);
  };

  // Función para generar el PDF del pago
  const generarPDFPago = (pago, estudiante, saldoPendiente) => {
    const doc = new jsPDF();
    // Cargar el logo como imagen base64
    const img = new window.Image();
    img.src = logo;
    img.onload = function() {
      doc.addImage(img, 'JPEG', 80, 5, 50, 20); // Centrado arriba
      doc.setFontSize(16);
      doc.text('Comprobante de Pago', 105, 32, { align: 'center' });
      doc.setFontSize(11);
      doc.text(`Fecha de emisión: ${new Date().toLocaleDateString()}`, 14, 40);
      doc.text(`Estudiante: ${estudiante.nombre}`, 14, 47);
      doc.text(`CI: ${estudiante.ci_estudiante || ''}`, 14, 54);
      doc.text(`Nivel: ${estudiante.nivel || ''}`, 14, 61);
      doc.text(`Turno: ${estudiante.turno_tarde ? 'Tarde' : 'Mañana'}`, 14, 68);
      
      // Agregar campos de comprobante
      doc.setFontSize(10);
      doc.text(`N° Comprobante: ${pago.numero_comprobante || 'No especificado'}`, 14, 75);
      doc.text(`CI del pagador: ${pago.nit_ci || 'No especificado'}`, 120, 75);
      
      doc.setFontSize(13);
      doc.text('Resumen de la transacción', 14, 85);
      doc.setFontSize(11);
      // Construir filas para la tabla: mensualidad y material didáctico por separado si corresponde
      const bodyRows = [];
      if (parseFloat(pago.monto_cuota) > 0) {
        bodyRows.push([
          pago.fecha_pago ? pago.fecha_pago.slice(0, 10) : '',
          pago.mes,
          pago.anio,
          'Mensualidad',
          `Bs ${pago.monto_cuota}`,
          pago.forma_pago || '',
          pago.detalle,
          pago.observacion || 'ninguna observación',
          pago.saldoPendienteCuota === 0 ? 'Pagado' : pago.saldoPendienteCuota < pago.monto_cuota ? `Parcial (Falta Bs ${pago.saldoPendienteCuota})` : 'Pendiente'
        ]);
      }
      if (parseFloat(pago.monto_material) > 0) {
        bodyRows.push([
          pago.fecha_pago ? pago.fecha_pago.slice(0, 10) : '',
          pago.mes,
          pago.anio,
          'Material didáctico',
          `Bs ${pago.monto_material}`,
          pago.forma_pago || '',
          pago.detalle,
          pago.observacion || 'ninguna observación',
          pago.saldoPendienteMaterial === 0 ? 'Pagado' : pago.saldoPendienteMaterial < pago.monto_material ? `Parcial (Falta Bs ${pago.saldoPendienteMaterial})` : 'Pendiente'
        ]);
      }
      // Si solo hay un monto (por compatibilidad), mostrar como antes
      if (bodyRows.length === 0) {
        bodyRows.push([
          pago.fecha_pago ? pago.fecha_pago.slice(0, 10) : '',
          pago.mes,
          pago.anio,
          pago.tipo_pago === 'cuota' ? 'Mensualidad' : 'Material didáctico',
          `Bs ${pago.monto}`,
          pago.forma_pago || '',
          pago.detalle,
          pago.observacion || 'ninguna observación',
          saldoPendiente === 0 ? 'Pagado' : saldoPendiente < pago.monto ? `Parcial (Falta Bs ${saldoPendiente})` : 'Pendiente'
        ]);
      }
      autoTable(doc, {
        startY: 90,
        head: [[
          'Fecha de pago', 'Mes', 'Año', 'Tipo', 'Monto', 'Forma de pago', 'Detalle', 'Observación', 'Estado'
        ]],
        body: bodyRows,
        theme: 'grid',
        styles: { fontSize: 11 },
        headStyles: { fillColor: [41, 128, 185] },
      });
      
      // Sección de firmas mejorada - en una fila separada con más espacio
      const firmasY = doc.lastAutoTable.finalY + 30;
      doc.setFontSize(12);
      doc.text('Firmas:', 14, firmasY);
      
      // Crear dos columnas para las firmas con más espacio
      const columna1X = 20;
      const columna2X = 110;
      const firmaLineaY = firmasY + 15;
      const firmaTextoY = firmasY + 25;
      
      // Líneas para firmas más largas
      doc.setLineWidth(0.5);
      doc.line(columna1X, firmaLineaY, columna1X + 70, firmaLineaY); // Línea firma encargado
      doc.line(columna2X, firmaLineaY, columna2X + 70, firmaLineaY); // Línea firma responsable
      
      // Texto debajo de las líneas
      doc.setFontSize(10);
      doc.text('Firma del encargado', columna1X + 15, firmaTextoY);
      doc.text('Firma del responsable', columna2X + 10, firmaTextoY);
      
      doc.save(`comprobante_pago_${estudiante.nombre}_${pago.mes}_${pago.anio}.pdf`);
    };
  };

  // Registro de pagos
  const registrarPagoFlexible = async () => {
    if (!compromiso) return;
    
    try {
      // Validación: no permitir pagar más de lo pendiente en material didáctico
      const montoEsperadoMaterial = compromiso ? compromiso.total_material : 400;
      const montoPagadoMaterial = pagos.filter(p => p.tipo_pago === 'material').reduce((sum, p) => sum + Number(p.monto), 0);
      const saldoPendienteMaterialTemp = Math.max(montoEsperadoMaterial - montoPagadoMaterial, 0);
      if (parseFloat(pagoMaterial) > saldoPendienteMaterialTemp) {
        setErrorMaterial(`No puedes pagar más de Bs ${saldoPendienteMaterialTemp} en material didáctico.`);
        return;
      } else {
        setErrorMaterial("");
      }
      
      // Validación: no permitir pagar más de lo pendiente en mensualidad
      const montoEsperadoCuota = compromiso ? Math.round((compromiso.total_cuotas / 10) * 100) / 100 : 0;
      const montoPagadoCuota = pagos.filter(p => p.mes === mesPago && p.tipo_pago === 'cuota').reduce((sum, p) => sum + Number(p.monto), 0);
      const saldoPendienteCuotaTemp = Math.max(montoEsperadoCuota - montoPagadoCuota, 0);
      if (parseFloat(pagoCuota) > saldoPendienteCuotaTemp) {
        setErrorCuota(`No puedes pagar más de Bs ${saldoPendienteCuotaTemp} en la mensualidad de este mes.`);
        return;
      } else {
        setErrorCuota("");
      }
      
      let pagosARegistrar = [];
      // Generar detalle automático mejorado
      let detalleAuto = '';
      const fechaHoy = new Date().toISOString().slice(0, 10);
      if (parseFloat(pagoCuota) > 0 && parseFloat(pagoMaterial) > 0) {
        detalleAuto = `Pago registrado el ${fechaHoy}: Bs ${pagoCuota} por la mensualidad de ${mesPago} y Bs ${pagoMaterial} por material didáctico.`;
      } else if (parseFloat(pagoCuota) > 0) {
        detalleAuto = `Pago registrado el ${fechaHoy}: Bs ${pagoCuota} por la mensualidad de ${mesPago}.`;
      } else if (parseFloat(pagoMaterial) > 0) {
        detalleAuto = `Pago registrado el ${fechaHoy}: Bs ${pagoMaterial} por material didáctico.`;
      }
      
      const obsFinal = observacionPago.trim() ? observacionPago : 'ninguna observación';
      let pagoCuotaObj = null;
      let pagoMaterialObj = null;
      
      if (parseFloat(pagoCuota) > 0) {
        pagoCuotaObj = {
          id_compromiso: compromiso.id,
          fecha_pago: fechaHoy,
          monto: pagoCuota,
          tipo_pago: 'cuota',
          detalle: detalleAuto,
          mes: mesPago,
          anio: anioPago,
          forma_pago: formaPago,
          observacion: obsFinal,
          numero_comprobante: numeroComprobante.trim() || null,
          nit_ci: nitCi.trim() || null
        };
        pagosARegistrar.push(pagoCuotaObj);
      }
      
      if (parseFloat(pagoMaterial) > 0) {
        pagoMaterialObj = {
          id_compromiso: compromiso.id,
          fecha_pago: fechaHoy,
          monto: pagoMaterial,
          tipo_pago: 'material',
          detalle: detalleAuto,
          mes: mesPago,
          anio: anioPago,
          forma_pago: formaPago,
          observacion: obsFinal,
          numero_comprobante: numeroComprobante.trim() || null,
          nit_ci: nitCi.trim() || null
        };
        pagosARegistrar.push(pagoMaterialObj);
      }
      
      // Registrar pagos y verificar respuestas
      let pagosExitosos = 0;
      let erroresPago = [];
      
      for (const pago of pagosARegistrar) {
        try {
          const response = await fetch(`http://${window.location.hostname}:3001/api/pagos-realizados`, {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(pago)
          });
          
          const result = await response.json();
          
          if (response.ok && result.ok) {
            pagosExitosos++;
            console.log('Pago registrado exitosamente:', result);
          } else {
            erroresPago.push(`Error al registrar pago de ${pago.tipo_pago}: ${result.message || 'Error desconocido'}`);
            console.error('Error en respuesta del servidor:', result);
          }
        } catch (fetchError) {
          erroresPago.push(`Error de conexión al registrar pago de ${pago.tipo_pago}: ${fetchError.message}`);
          console.error('Error de fetch:', fetchError);
        }
      }
      
      // Mostrar resultados al usuario
      if (pagosExitosos > 0) {
        showSuccess('Pagos registrados', `${pagosExitosos} pago(s) registrado(s) exitosamente. Puedes continuar registrando más pagos.`);
        
        // Calcular saldos pendientes para cada concepto
        let pagadoMesCuota = pagos.filter(p => p.mes === mesPago && p.tipo_pago === 'cuota').reduce((sum, p) => sum + Number(p.monto), 0);
        let pagadoMesMaterial = pagos.filter(p => p.mes === mesPago && p.tipo_pago === 'material').reduce((sum, p) => sum + Number(p.monto), 0);
        if (pagoCuotaObj) pagadoMesCuota += Number(pagoCuota);
        if (pagoMaterialObj) pagadoMesMaterial += Number(pagoMaterial);
        const esperadoCuota = compromiso ? Math.round((compromiso.total_cuotas / 10) * 100) / 100 : 0;
        const esperadoMaterial = compromiso ? compromiso.total_material : 400;
        const saldoPendienteCuota = Math.max(esperadoCuota - pagadoMesCuota, 0);
        const saldoPendienteMaterial = Math.max(esperadoMaterial - pagadoMesMaterial, 0);
        
        // Llamar a generarPDFPago con ambos montos si corresponde
        generarPDFPago({
          ...pagoCuotaObj,
          ...pagoMaterialObj,
          monto_cuota: pagoCuotaObj ? pagoCuotaObj.monto : 0,
          monto_material: pagoMaterialObj ? pagoMaterialObj.monto : 0,
          saldoPendienteCuota,
          saldoPendienteMaterial,
          tipo_pago: pagoCuotaObj && pagoMaterialObj ? undefined : (pagoCuotaObj ? 'cuota' : 'material'),
          monto: pagoCuotaObj ? pagoCuotaObj.monto : (pagoMaterialObj ? pagoMaterialObj.monto : 0)
        }, form, saldoPendienteCuota);
        
        // Limpiar formulario
        setPagoCuota('');
        setPagoMaterial('');
        setObservacionPago('');
        setMesPago('');
        setFormaPago('Efectivo');
        setNumeroComprobante('');
        setNitCi('');
        
        // Recargar pagos y compromiso para actualizar la tabla
        if (inscripcionSeleccionada) {
          await cargarCompromiso(inscripcionSeleccionada.id);
        }
        
        // Mantener la sección de pagos activa
        activarSeccionPagos();
      }
      
      if (erroresPago.length > 0) {
        showError('Errores en el registro', erroresPago.join('\n'));
      }
      
    } catch (error) {
      console.error('Error general al registrar pagos:', error);
      showError('Error inesperado', `Error inesperado al registrar los pagos: ${error.message}`);
    }
  };

  // Cálculos de saldos
  const pagadoCuotas = pagos.filter(p => p.tipo_pago === 'cuota' || p.tipo_pago === 'ambos').reduce((sum, p) => sum + Number(p.monto), 0);
  const pagadoMaterial = pagos.filter(p => p.tipo_pago === 'material' || p.tipo_pago === 'ambos').reduce((sum, p) => sum + Number(p.monto), 0);
  const saldoCuotas = compromiso ? compromiso.total_cuotas - pagadoCuotas : 0;
  const saldoMaterial = compromiso ? compromiso.total_material - pagadoMaterial : 0;
  const saldoTotal = compromiso ? compromiso.total_general - (pagadoCuotas + pagadoMaterial) : 0;

  // Datos previos para la tabla
  // const becaPrev = getBecaEstudiante(form.id_beca); // No se usa
  // const descuentoPrev = becaPrev ? Number(becaPrev.descuento) : 0; // No se usa
  // const montoOriginalPrev = 7500; // No se usa
  // const montoConDescuentoPrev = Math.round((montoOriginalPrev - (montoOriginalPrev * (descuentoPrev / 100))) * 100) / 100; // No se usa
  // const materialPrev = 400; // No se usa
  // const totalGeneralPrev = montoConDescuentoPrev + materialPrev; // No se usa

  // Ordenar todos los pagos por fecha
  const pagosOrdenados = [...pagos].sort((a, b) => new Date(a.fecha_pago) - new Date(b.fecha_pago));

  // Filtrar los pagos antes de renderizar
  const pagosFiltrados = pagosOrdenados.filter(pago => {
    const tipoOk = filtroTipo === 'Todos' || (filtroTipo === 'Cuota' && pago.tipo_pago === 'cuota') || (filtroTipo === 'Material' && pago.tipo_pago === 'material');
    const mesOk = filtroMes === 'Todos' || pago.mes === filtroMes;
    return tipoOk && mesOk;
  });

  // Funciones para manejar comprobantes
  const subirNuevoComprobante = (pagoId) => {
    setPagoSeleccionado(pagoId);
    setShowSubirModal(true);
    setArchivoComprobante(null);
  };

  const cerrarModalSubir = () => {
    setShowSubirModal(false);
    setPagoSeleccionado(null);
    setArchivoComprobante(null);
    setSubiendoComprobante(false);
  };

  const manejarArchivoComprobante = (e) => {
    const archivo = e.target.files[0];
    if (archivo) {
      // Validar tipo de archivo
      const tiposPermitidos = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!tiposPermitidos.includes(archivo.type)) {
        showError('Solo se permiten archivos JPG, PNG o PDF');
        return;
      }
      // Validar tamaño (máximo 5MB)
      if (archivo.size > 5 * 1024 * 1024) {
        showError('El archivo no puede ser mayor a 5MB');
        return;
      }
      setArchivoComprobante(archivo);
    }
  };

  const subirComprobante = async () => {
    if (!archivoComprobante || !pagoSeleccionado) {
      showError('Selecciona un archivo primero');
      return;
    }

    setSubiendoComprobante(true);
    try {
      const formData = new FormData();
      formData.append('comprobante', archivoComprobante);
      formData.append('pago_id', pagoSeleccionado);

      const token = localStorage.getItem('token');
      const response = await fetch('/api/comprobantes/upload-comprobante-firmado', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const result = await response.json();

      if (response.ok && result.success) {
        showSuccess('Comprobante subido exitosamente');
        cerrarModalSubir();
        // Recargar los pagos para actualizar la tabla
        if (form.id) {
          cargarCompromiso(form.id);
        }
      } else {
        showError(result.error || 'Error al subir el comprobante');
      }
    } catch (error) {
      console.error('Error:', error);
      showError('Error de conexión al subir el comprobante');
    } finally {
      setSubiendoComprobante(false);
    }
  };

  return (
    <div className="container py-4">
      {/* Búsqueda por CI */}
      {!estudianteSeleccionado && (
        <form className="mb-3" onSubmit={handleBuscar}>
          <div className="row g-2 align-items-end">
            <div className="col-md-8">
              <label className="form-label">C.I. del estudiante</label>
              <input type="text" className="form-control" value={ci} onChange={e => setCi(e.target.value)} />
            </div>
            <div className="col-md-4">
              <button className="btn btn-primary w-100" type="submit" disabled={buscando}>
                {buscando ? 'Buscando...' : 'Buscar por CI'}
              </button>
            </div>
          </div>
        </form>
      )}
      {/* Búsqueda por nombre en tiempo real */}
      {!estudianteSeleccionado && (
        <div className="mb-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-8">
              <label className="form-label">Nombre del estudiante</label>
              <input
                type="text"
                className="form-control"
                value={nombreBusqueda}
                onChange={e => {
                  setNombreBusqueda(e.target.value);
                  if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
                  const valor = e.target.value;
                  debounceTimeout.current = setTimeout(() => {
                    buscarNombreTiempoReal(valor);
                  }, 300);
                }}
                placeholder="Escribe al menos 2 letras..."
              />
            </div>
            <div className="col-md-4 d-flex align-items-center">
              {buscando && <span className="text-info ms-2">Buscando...</span>}
            </div>
          </div>
        </div>
      )}
      {/* Lista de resultados por nombre */}
      {resultados.length > 0 && (
        <div className="mb-3">
          <div className="alert alert-secondary py-2 mb-1">Selecciona un estudiante:</div>
          <ul className="list-group">
            {resultados.map(est => (
              <li key={est.id} className="list-group-item list-group-item-action" style={{cursor:'pointer'}} onClick={() => cargarDatosEstudiante(est)}>
                <div>
                  <strong>{est.nombre} {est.apellido_paterno} {est.apellido_materno}</strong> - CI: {est.ci_estudiante}
                </div>
                <div className="text-muted small">
                  {est.nivel_nombre && est.curso_nombre ? 
                    `Nivel: ${est.nivel_nombre} - Curso: ${est.curso_nombre}` : 
                    'Sin inscripción activa'
                  }
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <div className="alert alert-danger mt-2 py-1">{error}</div>}
      {estudianteSeleccionado && (
        <div>
          <div className="mb-3">
            <button className="btn btn-warning" onClick={buscarDeNuevo}>
              Buscar de nuevo
            </button>
          </div>
          {/* Toggle Datos del Estudiante */}
          <div className="mb-2">
            <button
              className="btn w-100 d-flex align-items-center justify-content-center"
              style={{
                background: 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1.15em',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
                border: 'none',
                padding: '12px 0',
                marginBottom: '8px',
                transition: 'background 0.2s'
              }}
              onClick={() => setShowDatosEstudiante(v => !v)}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1565c0 0%, #1976d2 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)'}
            >
              <i className={`fas fa-chevron-${showDatosEstudiante ? 'up' : 'down'} me-2`} style={{ fontSize: '1.2em' }}></i>
              {showDatosEstudiante ? 'Ocultar Datos del Estudiante' : 'Mostrar Datos del Estudiante'}
            </button>
            {showDatosEstudiante && (
              <div className="card mb-3">
                <div className="card-header bg-primary text-white">Datos del Estudiante</div>
                <div className="card-body row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Nombre</label>
                    <input type="text" className="form-control" value={form.nombre} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Fecha de nacimiento</label>
                    <input type="text" className="form-control" value={form.fecha_nacimiento} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Mamá</label>
                    <input type="text" className="form-control" value={form.mama} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Papá</label>
                    <input type="text" className="form-control" value={form.papa} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Celular mamá</label>
                    <input type="text" className="form-control" value={form.celular_mama} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Celular papá</label>
                    <input type="text" className="form-control" value={form.celular_papa} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Nivel</label>
                    <input type="text" className="form-control" value={form.nivel} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Turno</label>
                    <input type="text" className="form-control" value={form.turno_tarde ? 'Tarde' : 'Mañana'} readOnly />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mostrar inscripciones si hay múltiples */}
          {mostrarInscripciones && inscripciones.length > 1 && (
            <div className="card mb-3">
              <div className="card-header bg-warning text-dark">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Selecciona una inscripción
              </div>
              <div className="card-body">
                <p className="text-muted mb-3">
                  Este estudiante tiene múltiples inscripciones. Selecciona la inscripción para la cual quieres gestionar el compromiso económico.
                </p>
                <div className="row">
                  {inscripciones.map((inscripcion) => (
                    <div key={inscripcion.id} className="col-md-6 mb-3">
                      <div 
                        className={`card cursor-pointer ${inscripcionSeleccionada?.id === inscripcion.id ? 'border-primary bg-light' : 'border-secondary'}`}
                        onClick={() => seleccionarInscripcion(inscripcion)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="card-body">
                          <h6 className="card-title">
                            {inscripcion.nivel_nombre} - {inscripcion.curso_nombre}
                          </h6>
                          <p className="card-text">
                            <small className="text-muted">
                              Bloque: {inscripcion.bloque_nombre}<br/>
                              Turno: {inscripcion.turno}<br/>
                              Fecha: {new Date(inscripcion.fecha_inscripcion).toLocaleDateString()}
                            </small>
                          </p>
                          {inscripcion.tiene_compromiso ? (
                            <span className="badge bg-success">Con compromiso</span>
                          ) : (
                            <span className="badge bg-warning">Sin compromiso</span>
                          )}
                          {inscripcionSeleccionada?.id === inscripcion.id && (
                            <span className="badge bg-primary ms-2">Seleccionada</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mostrar información de inscripción seleccionada */}
          {inscripcionSeleccionada && !mostrarInscripciones && (
            <div className="alert alert-info">
              <strong>Inscripción activa:</strong> {inscripcionSeleccionada.nivel_nombre} - {inscripcionSeleccionada.curso_nombre} - {inscripcionSeleccionada.bloque_nombre}
            </div>
          )}

          {/* Eliminar cualquier tabla de resumen previa antigua que muestre valores estáticos como Bs 7500. Dejar solo la tabla dinámica que usa form.costo_mensual. */}
          {/* Si no hay compromiso, mostrar resumen y botón para registrar */}
          {!compromiso && (
            <div className="card mb-3 shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">Resumen previo al compromiso</h5>
                <table className="table table-bordered w-auto mb-3">
                  <tbody>
                    <tr>
                      <th>Monto original (10 cuotas)</th>
                      <td>Bs {form.costo_mensual || 0}</td>
                    </tr>
                    <tr>
                      <th>Descuento aplicado</th>
                      <td>{getBecaEstudiante(form.id_beca)?.descuento || 0}%</td>
                    </tr>
                    <tr>
                      <th>Monto con descuento</th>
                      <td>Bs {Math.round((Number(form.costo_mensual || 0) - (Number(form.costo_mensual || 0) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) * 100) / 100}</td>
                    </tr>
                    <tr>
                      <th>Valor de cada cuota</th>
                      <td>Bs {Math.round(((Number(form.costo_mensual || 0) - (Number(form.costo_mensual || 0) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) / 10) * 100) / 100}</td>
                    </tr>
                    <tr>
                      <th>Material didáctico</th>
                      <td>Bs 400</td>
                    </tr>
                    <tr>
                      <th>Total general</th>
                      <td><strong>Bs {Math.round((Number(form.costo_mensual || 0) - (Number(form.costo_mensual || 0) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) * 100) / 100 + 400}</strong></td>
                    </tr>
                  </tbody>
                </table>
                <button className="btn btn-success" onClick={() => setShowModal(true)}>Registrar compromiso</button>
              </div>
            </div>
          )}
          {/* Si hay compromiso, mostrar datos y pagos */}
          {compromiso && (
            <>
              {/* Toggle Compromiso Económico Registrado */}
              <div className="mb-2">
                <button
                  className="btn w-100 d-flex align-items-center justify-content-center"
                  style={{
                    background: 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '1.15em',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
                    border: 'none',
                    padding: '12px 0',
                    marginBottom: '8px',
                    transition: 'background 0.2s'
                  }}
                  onClick={() => setShowCompromiso(v => !v)}
                  onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1565c0 0%, #1976d2 100%)'}
                  onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)'}
                >
                  <i className={`fas fa-chevron-${showCompromiso ? 'up' : 'down'} me-2`} style={{ fontSize: '1.2em' }}></i>
                  {showCompromiso ? 'Ocultar Compromiso Económico Registrado' : 'Mostrar Compromiso Económico Registrado'}
                </button>
                {showCompromiso && (
                  <div className="card mb-3 shadow-sm">
                    <div className="card-body">
                      <h5 className="card-title mb-3">Compromiso Económico Registrado</h5>
                      <div className="row g-3 align-items-center">
                        <div className="col-md-6">
                          <strong>Beca:</strong> {compromiso.id_beca ? getBecaEstudiante(compromiso.id_beca)?.descripcion : 'Sin beca'}
                        </div>
                        <div className="col-md-6">
                          <strong>Descuento aplicado:</strong> {compromiso.descuento_aplicado * 100}%
                        </div>
                        <div className="col-md-4">
                          <strong>Costo mensual con descuento:</strong> Bs {Math.round((750 - (750 * compromiso.descuento_aplicado)) * 100) / 100}
                        </div>
                        <div className="col-md-4">
                          <strong>Costo material didáctico:</strong> Bs {compromiso.total_material}
                        </div>
                        <div className="col-md-4">
                          <strong>Total a pagar en cuotas:</strong> Bs {compromiso.total_cuotas}
                        </div>
                        <div className="col-md-4">
                          <strong>Total general:</strong> Bs {compromiso.total_general}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {/* Toggle Saldos Pendientes */}
              <div className="mb-2">
                <button
                  className="btn w-100 d-flex align-items-center justify-content-center"
                  style={{
                    background: 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '1.15em',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
                    border: 'none',
                    padding: '12px 0',
                    marginBottom: '8px',
                    transition: 'background 0.2s'
                  }}
                  onClick={() => setShowSaldos(v => !v)}
                  onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1565c0 0%, #1976d2 100%)'}
                  onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)'}
                >
                  <i className={`fas fa-chevron-${showSaldos ? 'up' : 'down'} me-2`} style={{ fontSize: '1.2em' }}></i>
                  {showSaldos ? 'Ocultar Saldos Pendientes' : 'Mostrar Saldos Pendientes'}
                </button>
                {showSaldos && (
                  <div className="card mb-3 shadow-sm">
                    <div className="card-header bg-primary text-white text-center" style={{ fontWeight: 'bold', fontSize: '1.1em' }}>
                      Saldos Pendientes
                    </div>
                    <div className="card-body p-0">
                      <table className="table table-bordered mb-0 text-center" style={{ background: "#f8f9fa", fontSize: "1.1em" }}>
                        <thead className="table-light">
                          <tr>
                            <th className="text-center" style={{ fontWeight: "bold" }}>Saldo pendiente de cuotas</th>
                            <th className="text-center" style={{ fontWeight: "bold" }}>Saldo pendiente de material</th>
                            <th className="text-center" style={{ fontWeight: "bold" }}>Saldo total pendiente</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Bs {saldoCuotas}</td>
                            <td>Bs {saldoMaterial}</td>
                            <td>Bs {saldoTotal}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
              {/* Justo antes del historial de pagos, muestra el resumen de saldos como una tabla de una sola fila */}
          
              {/* Toggle Historial de Pagos */}
              <div className="mb-2">
                <button
                  className="btn w-100 d-flex align-items-center justify-content-center"
                  style={{
                    background: 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '1.15em',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
                    border: 'none',
                    padding: '12px 0',
                    marginBottom: '8px',
                    transition: 'background 0.2s'
                  }}
                  onClick={() => setShowHistorial(v => !v)}
                  onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1565c0 0%, #1976d2 100%)'}
                  onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1976d2 0%, #2196f3 100%)'}
                >
                  <i className={`fas fa-chevron-${showHistorial ? 'up' : 'down'} me-2`} style={{ fontSize: '1.2em' }}></i>
                  {showHistorial ? 'Ocultar Historial de Pagos' : 'Mostrar Historial de Pagos'}
                </button>
                {showHistorial && (
                  <div className="card mb-3">
                    <div className="card-header bg-info text-white">Historial de Pagos</div>
                    <div className="card-body p-0">
                      <div className="row mb-2" style={{ marginTop: '16px' }}>
                        <div className="col-md-3">
                          <select className="form-select" value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)}>
                            <option value="Todos">Todos los tipos</option>
                            <option value="Cuota">Cuota</option>
                            <option value="Material">Material</option>
                          </select>
                        </div>
                        <div className="col-md-3">
                          <select className="form-select" value={filtroMes} onChange={e => setFiltroMes(e.target.value)}>
                            <option value="Todos">Todos los meses</option>
                            {mesesPagos.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                          </select>
                        </div>
                        <div className="col-md-3 d-flex align-items-center">
                          <button className="btn btn-outline-primary ms-2" onClick={() => {
                            // Exportar a PDF usando jsPDF y autoTable
                            const doc = new jsPDF();
                            doc.setFontSize(14);
                            doc.text('Reporte de Pagos', 105, 15, { align: 'center' });
                            doc.setFontSize(11);
                            doc.text(`Estudiante: ${form.nombre || ''}`, 14, 23);
                            autoTable(doc, {
                              startY: 28,
                              head: [[
                                'Fecha', 'Tipo', 'Monto', 'Mes', 'Forma de pago', 'Detalle'
                              ]],
                              body: pagosFiltrados.map(pago => [
                                pago.fecha_pago ? pago.fecha_pago.slice(0, 10) : '',
                                pago.tipo_pago === 'cuota' ? 'Cuota' : 'Material',
                                pago.monto,
                                pago.mes,
                                pago.forma_pago || '',
                                pago.detalle
                              ]),
                              theme: 'grid',
                            });
                            doc.save('reporte_pagos.pdf');
                          }}>
                            Exportar a PDF
                          </button>
                        </div>
                      </div>
                      <table className="table table-bordered table-sm mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Fecha</th>
                            <th>Tipo</th>
                            <th>Monto</th>
                            <th>Mes</th>
                            <th>Forma de pago</th>
                            <th>N° Comprobante</th>
                            <th>NIT/CI</th>
                            <th>Detalle</th>
                            <th>Observación</th>
                            <th>Comprobantes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagosFiltrados.map((pago, idx) => (
                            <tr
                              key={idx}
                              style={{
                                background: pago.tipo_pago === 'cuota'
                                  ? '#d4edda' // verde claro
                                  : pago.tipo_pago === 'material'
                                    ? '#d1ecf1' // azul claro
                                    : 'white'
                              }}
                            >
                              <td>{pago.fecha_pago ? pago.fecha_pago.slice(0, 10) : ''}</td>
                              <td style={{ fontWeight: 'bold' }}>
                                {pago.tipo_pago === 'cuota' ? 'Cuota' : 'Material'}
                              </td>
                              <td>{pago.monto}</td>
                              <td>{pago.mes}</td>
                              <td>{pago.forma_pago || ''}</td>
                              <td>{pago.numero_comprobante || '-'}</td>
                              <td>{pago.nit_ci || '-'}</td>
                              <td>{pago.detalle}</td>
                              <td>{pago.observacion || 'ninguna observación'}</td>
                              <td>
                                {/* Mostrar botón de subir si no hay comprobante, o descarga si ya existe */}
                                {pago.pdf_firmado ? (
                                  <div className="d-flex gap-1">
                                    <a
                                      href={`/api/comprobantes/download-comprobante/${pago.id}/firmado`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn btn-success btn-sm"
                                      title="Descargar comprobante firmado"
                                    >
                                      <i className="fas fa-download me-1"></i>
                                      Descargar
                                    </a>
                                    <button
                                      className="btn btn-warning btn-sm"
                                      onClick={() => subirNuevoComprobante(pago.id)}
                                      title="Subir nuevo comprobante"
                                    >
                                      <i className="fas fa-upload me-1"></i>
                                      Cambiar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => subirNuevoComprobante(pago.id)}
                                    title="Subir comprobante"
                                  >
                                    <i className="fas fa-upload me-1"></i>
                                    Subir
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
              {/* Tabla de control de pagos mensual */}
              {compromiso && (
                <div className="card mb-3">
                  <div className="card-header bg-secondary text-white">Control de Pagos Mensuales</div>
                  <div className="card-body p-0">
                    <table className="table table-bordered table-sm mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Mes</th>
                          <th>Monto esperado</th>
                          <th>Monto pagado</th>
                          <th>Saldo pendiente</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mesesPagos.map((mes) => {
                          const mesesBeca = (compromiso.meses_beca || '').split(',').map(m => m.trim());
                          const tieneDescuento = mesesBeca.includes(mes);
                          const montoEsperado = tieneDescuento
                            ? Math.round((compromiso.total_cuotas / 10) * 100) / 100
                            : Math.round(((Number(form.costo_mensual) / 10) || 0) * 100) / 100;
                          const pagosMes = pagos.filter(p => p.tipo_pago === 'cuota' && p.mes === mes);
                          const montoPagado = pagosMes.reduce((sum, p) => sum + Number(p.monto), 0);
                          const saldoPendiente = Math.max(montoEsperado - montoPagado, 0);
                          let estado = '';
                          let color = '';
                          if (montoPagado >= montoEsperado) {
                            estado = 'Pagado';
                            color = 'success';
                          } else if (montoPagado > 0 && montoPagado < montoEsperado) {
                            estado = `Parcial (Falta Bs ${Math.round((montoEsperado - montoPagado) * 100) / 100})`;
                            color = 'warning';
                          } else {
                            estado = 'Pendiente';
                            color = 'danger';
                          }
                          return (
                            <tr key={mes} style={{ background: tieneDescuento ? '#d4edda' : 'white' }}>
                              <td style={{ fontWeight: tieneDescuento ? 'bold' : 'normal' }}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</td>
                              <td>Bs {montoEsperado}</td>
                              <td>Bs {montoPagado}</td>
                              <td>Bs {saldoPendiente}</td>
                              <td><span className={`badge bg-${color}`}>{estado}</span>{tieneDescuento && <span className="badge bg-success ms-2">Descuento</span>}</td>
                            </tr>
                          );
                        })}
                        {/* Fila para material didáctico */}
                        {(() => {
                          const montoEsperado = compromiso.total_material || 400;
                          const pagosMaterial = pagos.filter(p => p.tipo_pago === 'material');
                          const montoPagado = pagosMaterial.reduce((sum, p) => sum + Number(p.monto), 0);
                          const saldoPendiente = Math.max(montoEsperado - montoPagado, 0);
                          let estado = '';
                          let color = '';
                          if (montoPagado >= montoEsperado) {
                            estado = 'Pagado';
                            color = 'success';
                          } else if (montoPagado > 0 && montoPagado < montoEsperado) {
                            estado = `Parcial (Falta Bs ${Math.round((montoEsperado - montoPagado) * 100) / 100})`;
                            color = 'warning';
                          } else {
                            estado = 'Pendiente';
                            color = 'danger';
                          }
                          return (
                            <tr key="material" style={{ background: '#f8f9fa' }}>
                              <td style={{ fontWeight: 'bold' }}>Material didáctico</td>
                              <td>Bs {montoEsperado}</td>
                              <td>Bs {montoPagado}</td>
                              <td>Bs {saldoPendiente}</td>
                              <td><span className={`badge bg-${color}`}>{estado}</span></td>
                            </tr>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {/* Saldos pendientes */}
              {/* Registro de pagos */}
              <div className="card mb-3">
                <div className="card-header bg-success text-white">Registrar Pago</div>
                <div className="card-body row g-3 align-items-end">
                  <div className="col-md-3">
                    <label className="form-label">Mes</label>
                    <select className="form-select" value={mesPago} onChange={e => setMesPago(e.target.value)} required>
                      <option value="">Selecciona mes</option>
                      {mesesPagos.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Año</label>
                    <input type="number" className="form-control" value={anioPago} onChange={e => setAnioPago(e.target.value)} min="2020" max="2100" required />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Forma de pago</label>
                    <select className="form-select" value={formaPago} onChange={e => setFormaPago(e.target.value)} required>
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia</option>
                      <option value="QR">QR</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Monto mensualidad</label>
                    <input type="number" className="form-control" value={pagoCuota} min="0" onChange={e => setPagoCuota(e.target.value)} />
                    {errorCuota && <div className="text-danger mt-1">{errorCuota}</div>}
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Monto material didáctico</label>
                    <input type="number" className="form-control" value={pagoMaterial} min="0" onChange={e => setPagoMaterial(e.target.value)} />
                    {errorMaterial && <div className="text-danger mt-1">{errorMaterial}</div>}
                  </div>
                  <div className="col-md-3 mt-2">
                    <label className="form-label">Número de comprobante</label>
                    <input type="text" className="form-control" value={numeroComprobante} onChange={e => setNumeroComprobante(e.target.value)} placeholder="Ej: 001-123456" />
                  </div>
                  <div className="col-md-3 mt-2">
                    <label className="form-label">NIT/CI del pagador</label>
                    <input type="text" className="form-control" value={nitCi} onChange={e => setNitCi(e.target.value)} placeholder="Ej: 12345678 o 12345678-1A" />
                  </div>
                  {/* <div className="col-md-6 mt-2">
                    <label className="form-label">Detalle</label>
                    <input type="text" className="form-control" value={detallePago} onChange={e => setDetallePago(e.target.value)} />
                  </div> */}
                  <div className="col-md-6 mt-2">
                    <label className="form-label">Observación</label>
                    <input type="text" className="form-control" value={observacionPago} onChange={e => setObservacionPago(e.target.value)} placeholder="(ninguna observación)" />
                  </div>
                  <div className="col-12 mt-2">
                    <button className="btn btn-primary" onClick={registrarPagoFlexible} disabled={!pagoCuota && !pagoMaterial || !mesPago || !anioPago || !formaPago}>Registrar Pago</button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
      {/* Modal para registrar compromiso */}
      <CompromisoModal 
        isOpen={showModal} 
        onClose={async () => { 
          setShowModal(false); 
          if (inscripcionSeleccionada) {
            await cargarCompromiso(inscripcionSeleccionada.id);
            await cargarInscripciones(form.id);
          }
        }} 
        form={form} 
        becas={becas} 
        inscripcion={inscripcionSeleccionada}
      />
      
      {/* Modal para subir comprobante */}
      {showSubirModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Subir Comprobante</h5>
                <button type="button" className="btn-close" onClick={cerrarModalSubir}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Seleccionar archivo</label>
                  <input
                    type="file"
                    className="form-control"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={manejarArchivoComprobante}
                    disabled={subiendoComprobante}
                  />
                  <div className="form-text">
                    Formatos permitidos: JPG, PNG, PDF (máximo 5MB)
                  </div>
                </div>
                {archivoComprobante && (
                  <div className="alert alert-info">
                    <strong>Archivo seleccionado:</strong> {archivoComprobante.name}
                    <br />
                    <strong>Tamaño:</strong> {(archivoComprobante.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={cerrarModalSubir}
                  disabled={subiendoComprobante}
                >
                  Cancelar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={subirComprobante}
                  disabled={!archivoComprobante || subiendoComprobante}
                >
                  {subiendoComprobante ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Subiendo...
                    </>
                  ) : (
                    'Subir Comprobante'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal de notificaciones */}
      <NotificationModal
        isOpen={notification.isOpen}
        onClose={hideNotification}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        autoClose={notification.autoClose}
        autoCloseDelay={notification.autoCloseDelay}
      />
    </div>
  );
};

export default Compromiso;
