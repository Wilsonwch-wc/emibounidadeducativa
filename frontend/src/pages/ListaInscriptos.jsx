import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import WhatsAppPDFSender from '../components/WhatsAppPDFSender';
import NotificationModal from '../components/NotificationModal';
import { useNotification } from '../hooks/useNotification';

function ListaInscriptos() {
  const [inscriptos, setInscriptos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingInscripto, setEditingInscripto] = useState(null);
  // Nuevos estados para selects dependientes
  const [niveles, setNiveles] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [bloques, setBloques] = useState([]); // Nuevo estado para bloques
  // Estado para becas
  const [becas, setBecas] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [inscriptoToDelete, setInscriptoToDelete] = useState(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);

  // Estados para el modal de preinscripción
  const [showPreinscripcionModal, setShowPreinscripcionModal] = useState(false);
  const [busquedaEstudiante, setBusquedaEstudiante] = useState('');
  const [sugerenciasEstudiantes, setSugerenciasEstudiantes] = useState([]);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);
  const [formPreinscripcion, setFormPreinscripcion] = useState({
    nivel_id: '',
    curso_id: '',
    bloque_id: '',
    turno: '',
    fecha_inscripcion: '',
    id_beca: ''
  });

  // Estado inicial actualizado
  const [formData, setFormData] = useState({
    nombre: '',
    apellido_paterno: '',
    apellido_materno: '',
    ci_estudiante: '',
    fecha_nacimiento: '',
    lugar_nacimiento: '',
    genero: '',
    direccion: '',
    codigo_estudiante: '',
    nivel_id: '',
    curso_id: '',
    bloque_id: '',
    turno: '',
    fecha_inscripcion: '',
    nombre_padre: '',
    apellido_padre: '',
    ci_padre: '',
    profesion_padre: '',
    lugar_trabajo_padre: '',
    telefono_domicilio_padre: '',
    telefono_oficina_padre: '',
    telefono_celular_padre: '',
    nombre_madre: '',
    apellido_madre: '',
    ci_madre: '',
    profesion_madre: '',
    lugar_trabajo_madre: '',
    telefono_domicilio_madre: '',
    telefono_oficina_madre: '',
    telefono_celular_madre: '',
    autorizado1_nombre: '',
    autorizado1_telefono: '',
    autorizado2_nombre: '',
    autorizado2_telefono: '',
    evaluacion_psicologica: '',
    seguro_medico: '',
    alergias: '',
    vacunas: '',
    id_beca: ''
  });

  // Estados para WhatsApp
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [selectedInscripto, setSelectedInscripto] = useState(null);
  const [pdfBlob, setPdfBlob] = useState(null);

  // Hook para notificaciones
  const { notification, showSuccess, showError, hideNotification } = useNotification();

  useEffect(() => {
    cargarInscriptos();
  }, []);

  // Filtrar estudiantes basado en la búsqueda
  useEffect(() => {
    if (busquedaEstudiante.trim().length >= 2) {
      const filtrados = inscriptos.filter(estudiante => {
        const nombreCompleto = `${estudiante.nombre} ${estudiante.apellido_paterno || ''} ${estudiante.apellido_materno || ''}`.toLowerCase();
        const ci = estudiante.ci_estudiante || '';
        const busqueda = busquedaEstudiante.toLowerCase();
        return nombreCompleto.includes(busqueda) || ci.includes(busqueda);
      }).slice(0, 10); // Limitar a 10 sugerencias
      setSugerenciasEstudiantes(filtrados);
      setMostrarSugerencias(true);
    } else {
      setSugerenciasEstudiantes([]);
      setMostrarSugerencias(false);
    }
  }, [busquedaEstudiante, inscriptos]);

  const cargarInscriptos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/estudiantes`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      
      if (response.ok) {
        setInscriptos(data);
      } else {
        setError('Error al cargar los estudiantes');
      }
    } catch {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  // Cargar niveles al inicio
  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`http://${window.location.hostname}:3001/api/niveles`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setNiveles);
  }, []);

  // Modificar el useEffect de cursos para no borrar curso_id si ya existe
  useEffect(() => {
    if (formData.nivel_id) {
      const token = localStorage.getItem('token');
      fetch(`http://${window.location.hostname}:3001/api/cursos`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => res.json())
        .then(data => {
          let cursosFiltrados = data.filter(c => c.nivel_id == formData.nivel_id);
          // Si el curso_id ya está en formData y no está en la lista, lo agrego
          if (formData.curso_id && !cursosFiltrados.some(c => c.id == formData.curso_id)) {
            const cursoActual = data.find(c => c.id == formData.curso_id);
            if (cursoActual) cursosFiltrados = [...cursosFiltrados, cursoActual];
          }
          setCursos(cursosFiltrados);
        });
    } else {
      setCursos([]);
    }
    // Solo borro curso_id si no hay ninguno seleccionado
    if (!formData.nivel_id) {
      setFormData(f => ({ ...f, curso_id: '', bloque_id: '' }));
    }
  }, [formData.nivel_id]);

  // Cargar bloques cuando cambia el curso
  useEffect(() => {
    if (formData.curso_id) {
      const token = localStorage.getItem('token');
      fetch(`http://${window.location.hostname}:3001/api/bloque_curso`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => res.json())
        .then(data => {
          // data: [{id, bloque_id, curso_id}]
          const bloquesIds = data.filter(bc => bc.curso_id == formData.curso_id).map(bc => bc.bloque_id);
          fetch(`http://${window.location.hostname}:3001/api/bloques-generales`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
            .then(res => res.json())
            .then(bloquesAll => {
              // Solo incluir bloques que estén en bloquesIds
              const filteredBloques = bloquesAll.filter(b => bloquesIds.includes(b.id));
              setBloques(filteredBloques); // ACTUALIZA EL ESTADO PARA EL SELECT
              // Si el bloque_id seleccionado es uno de los bloques de este curso, lo mantengo seleccionado
              const selectedBloque = filteredBloques.find(b => b.id === formData.bloque_id);
              if (selectedBloque) {
                setFormData(f => ({ ...f, bloque_id: selectedBloque.id }));
              } else {
                setFormData(f => ({ ...f, bloque_id: '' }));
              }
            });
        });
    } else {
      setBloques([]); // LIMPIA EL SELECT SI NO HAY CURSO
      setFormData(f => ({ ...f, bloque_id: '' }));
    }
  }, [formData.curso_id]);

  // Cargar becas al inicio
  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`http://${window.location.hostname}:3001/api/becas`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(res => res.json()).then(setBecas);
  }, []);

  // Cargar cursos cuando cambia el nivel en preinscripción
  useEffect(() => {
    if (formPreinscripcion.nivel_id) {
      const token = localStorage.getItem('token');
      fetch(`http://${window.location.hostname}:3001/api/cursos`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => res.json())
        .then(cursosData => {
          const cursosFiltrados = cursosData.filter(c => c.nivel_id == formPreinscripcion.nivel_id);
          setCursos(cursosFiltrados);
          // Limpiar curso y bloque seleccionados
          setFormPreinscripcion(prev => ({
            ...prev,
            curso_id: '',
            bloque_id: ''
          }));
        });
    } else {
      setCursos([]);
      setFormPreinscripcion(prev => ({
        ...prev,
        curso_id: '',
        bloque_id: ''
      }));
    }
  }, [formPreinscripcion.nivel_id]);

  // Cargar bloques cuando cambia el curso en preinscripción
  useEffect(() => {
    if (formPreinscripcion.curso_id) {
      const token = localStorage.getItem('token');
      fetch(`http://${window.location.hostname}:3001/api/bloque_curso`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => res.json())
        .then(data => {
          const bloquesIds = data.filter(bc => bc.curso_id == formPreinscripcion.curso_id).map(bc => bc.bloque_id);
          fetch(`http://${window.location.hostname}:3001/api/bloques-generales`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
            .then(res => res.json())
            .then(bloquesAll => {
              const filteredBloques = bloquesAll.filter(b => bloquesIds.includes(b.id));
              setBloques(filteredBloques);
              // Limpiar bloque seleccionado
              setFormPreinscripcion(prev => ({
                ...prev,
                bloque_id: ''
              }));
            });
        });
    } else {
      setBloques([]);
      setFormPreinscripcion(prev => ({
        ...prev,
        bloque_id: ''
      }));
    }
  }, [formPreinscripcion.curso_id]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const abrirModal = async (inscripto = null) => {
    if (inscripto) {
      try {
        // Obtener todos los datos del estudiante desde el backend
        const token = localStorage.getItem('token');
        const response = await fetch(`http://${window.location.hostname}:3001/api/estudiantes/${inscripto.id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (response.ok) {
          // 1. Cargar cursos del nivel
          let cursosData = [];
          let cursosFiltrados = [];
          if (data.nivel_id) {
            const resCursos = await fetch(`http://${window.location.hostname}:3001/api/cursos`, {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            });
            cursosData = await resCursos.json();
            cursosFiltrados = cursosData.filter(c => c.nivel_id == data.nivel_id);
            // Si el curso_id no está en la lista, agrégalo manualmente
            if (data.curso_id && !cursosFiltrados.some(c => c.id == data.curso_id)) {
              const cursoActual = cursosData.find(c => c.id == data.curso_id);
              if (cursoActual) cursosFiltrados = [...cursosFiltrados, cursoActual];
            }
            setCursos(cursosFiltrados);
          } else {
            setCursos([]);
          }
          // 2. Cargar bloques del curso
          let bloquesFiltrados = [];
          if (data.curso_id) {
            const resBC = await fetch(`http://${window.location.hostname}:3001/api/bloque_curso`, {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            });
            const bcData = await resBC.json();
            const bloquesIds = bcData.filter(bc => bc.curso_id == data.curso_id).map(bc => bc.bloque_id);
            const resBloques = await fetch(`http://${window.location.hostname}:3001/api/bloques-generales`, {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            });
            const bloquesAll = await resBloques.json();
            bloquesFiltrados = bloquesAll.filter(b => bloquesIds.includes(b.id));
            setBloques(bloquesFiltrados);
          } else {
            setBloques([]);
          }
          // 3. Setear formData y mostrar modal (después de setCursos)
          setTimeout(() => {
            const formDataCompleto = {
              nombre: data.nombre || '',
              apellido_paterno: data.apellido_paterno || '',
              apellido_materno: data.apellido_materno || '',
              fecha_nacimiento: data.fecha_nacimiento ? data.fecha_nacimiento.split('T')[0] : '',
              lugar_nacimiento: data.lugar_nacimiento || '',
              direccion: data.direccion || '',
              genero: data.genero || '',
              codigo_estudiante: data.codigo_estudiante || '',
              nivel_id: data.nivel_id || '',
              curso_id: data.curso_id || '',
              bloque_id: data.bloque_id || '',
              turno: data.turno || '',
              fecha_inscripcion: data.fecha_inscripcion ? data.fecha_inscripcion.split('T')[0] : '',
              nombre_padre: data.nombre_padre || '',
              apellido_padre: data.apellido_padre || '',
              ci_padre: data.ci_padre || '',
              profesion_padre: data.profesion_padre || '',
              lugar_trabajo_padre: data.lugar_trabajo_padre || '',
              telefono_domicilio_padre: data.telefono_domicilio_padre || '',
              telefono_oficina_padre: data.telefono_oficina_padre || '',
              telefono_celular_padre: data.telefono_celular_padre || '',
              nombre_madre: data.nombre_madre || '',
              apellido_madre: data.apellido_madre || '',
              ci_madre: data.ci_madre || '',
              profesion_madre: data.profesion_madre || '',
              lugar_trabajo_madre: data.lugar_trabajo_madre || '',
              telefono_domicilio_madre: data.telefono_domicilio_madre || '',
              telefono_oficina_madre: data.telefono_oficina_madre || '',
              telefono_celular_madre: data.telefono_celular_madre || '',
              autorizado1_nombre: data.autorizado1_nombre || '',
              autorizado1_telefono: data.autorizado1_telefono || '',
              autorizado2_nombre: data.autorizado2_nombre || '',
              autorizado2_telefono: data.autorizado2_telefono || '',
              evaluacion_psicologica: data.evaluacion_psicologica || '',
              seguro_medico: data.seguro_medico || '',
              alergias: data.alergias || '',
              vacunas: data.vacunas || '',
              ci_estudiante: data.ci_estudiante || '',
              id_beca: data.id_beca || ''
            };
            setEditingInscripto(data);
            setFormData(formDataCompleto);
            setShowModal(true);
          }, 0);
        } else {
          showError('Error al cargar datos', 'Error al cargar los datos del inscripto: ' + data.message);
          return;
        }
      } catch {
        showError('Error de conexión', 'Error de conexión al cargar los datos del estudiante');
        return;
      }
    } else {
      setEditingInscripto(null);
      setFormData({
        nombre: '', apellido_paterno: '', apellido_materno: '', fecha_nacimiento: '', lugar_nacimiento: '', direccion: '',
        genero: '', codigo_estudiante: '', nivel_id: '', curso_id: '', bloque_id: '', turno: '', fecha_inscripcion: '', nombre_padre: '', apellido_padre: '',
        ci_padre: '', profesion_padre: '', lugar_trabajo_padre: '', telefono_domicilio_padre: '', telefono_oficina_padre: '', telefono_celular_padre: '', nombre_madre: '', apellido_madre: '',
        ci_madre: '', profesion_madre: '', lugar_trabajo_madre: '', telefono_domicilio_madre: '', telefono_oficina_madre: '', telefono_celular_madre: '', autorizado1_nombre: '', autorizado1_telefono: '', autorizado2_nombre: '', autorizado2_telefono: '', evaluacion_psicologica: '', seguro_medico: '', alergias: '', vacunas: '', ci_estudiante: '', id_beca: ''
      });
      setCursos([]);
      setBloques([]);
      setShowModal(true);
    }
  };

  const cerrarModal = () => {
    setShowModal(false);
    setEditingInscripto(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingInscripto) {
      setPendingSubmit(true);
      setShowUpdateModal(true);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const url = 'http://' + window.location.hostname + ':3001/api/estudiantes';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.ok) {
        showSuccess('Estudiante registrado', 'Estudiante registrado exitosamente');
        cerrarModal();
        cargarInscriptos();
      } else {
        showError('Error al registrar', 'Error al registrar estudiante: ' + (data.message || 'Error desconocido'));
      }
    } catch (error) {
      console.error('Error en handleSubmit:', error);
      showError('Error de conexión', 'Error de conexión al registrar estudiante. Verifique su conexión a internet y que el servidor esté funcionando.');
    }
  };

  const confirmUpdate = async () => {
    if (pendingSubmit && editingInscripto) {
      try {
        const token = localStorage.getItem('token');
        const url = `http://${window.location.hostname}:3001/api/estudiantes/${editingInscripto.id}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
        const data = await response.json();
        if (data.ok) {
          showSuccess('Estudiante actualizado', 'Estudiante actualizado exitosamente');
          setShowUpdateModal(false);
          setPendingSubmit(false);
          cerrarModal();
          cargarInscriptos();
        } else {
          showError('Error al actualizar', 'Error al actualizar estudiante: ' + (data.message || 'Error desconocido'));
        }
      } catch (error) {
        console.error('Error en confirmUpdate:', error);
        showError('Error de conexión', 'Error de conexión al actualizar estudiante. Verifique su conexión a internet y que el servidor esté funcionando.');
      }
    }
  };

  const cancelUpdate = () => {
    setShowUpdateModal(false);
    setPendingSubmit(false);
  };

  const eliminarInscripto = id => {
    setInscriptoToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (inscriptoToDelete) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://${window.location.hostname}:3001/api/estudiantes/${inscriptoToDelete}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.ok) {
          showSuccess('Estudiante eliminado', 'Estudiante eliminado exitosamente');
          cargarInscriptos();
        } else {
          showError('Error al eliminar', 'Error al eliminar estudiante: ' + (data.message || 'Error desconocido'));
        }
      } catch (error) {
        console.error('Error en confirmDelete:', error);
        showError('Error de conexión', 'Error de conexión al eliminar estudiante. Verifique su conexión a internet y que el servidor esté funcionando.');
      }
      setShowDeleteModal(false);
      setInscriptoToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setInscriptoToDelete(null);
  };

  // Funciones para el modal de preinscripción
  const abrirModalPreinscripcion = () => {
    setShowPreinscripcionModal(true);
    setEstudianteSeleccionado(null);
    setBusquedaEstudiante('');
    setFormPreinscripcion({
      nivel_id: '',
      curso_id: '',
      bloque_id: '',
      turno: '',
      fecha_inscripcion: new Date().toISOString().split('T')[0],
      id_beca: ''
    });
  };

  const cerrarModalPreinscripcion = () => {
    setShowPreinscripcionModal(false);
    setEstudianteSeleccionado(null);
    setBusquedaEstudiante('');
    setSugerenciasEstudiantes([]);
    setMostrarSugerencias(false);
  };

  const seleccionarEstudiante = (estudiante) => {
    setEstudianteSeleccionado(estudiante);
    setBusquedaEstudiante(`${estudiante.nombre} ${estudiante.apellido_paterno || ''} ${estudiante.apellido_materno || ''}`);
    setMostrarSugerencias(false);
  };

  const limpiarEstudiante = () => {
    setEstudianteSeleccionado(null);
    setBusquedaEstudiante('');
    setSugerenciasEstudiantes([]);
    setMostrarSugerencias(false);
  };

  const handleChangePreinscripcion = (e) => {
    setFormPreinscripcion({
      ...formPreinscripcion,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmitPreinscripcion = async (e) => {
    e.preventDefault();
    
    if (!estudianteSeleccionado) {
      showError('Error', 'Debe seleccionar un estudiante');
      return;
    }

    if (!formPreinscripcion.nivel_id || !formPreinscripcion.curso_id || !formPreinscripcion.bloque_id) {
      showError('Error', 'Debe completar nivel, curso y bloque');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const url = 'http://' + window.location.hostname + ':3001/api/inscripciones';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          estudiante_id: estudianteSeleccionado.id,
          nivel_id: formPreinscripcion.nivel_id,
          curso_id: formPreinscripcion.curso_id,
          bloque_id: formPreinscripcion.bloque_id,
          turno: formPreinscripcion.turno,
          fecha_inscripcion: formPreinscripcion.fecha_inscripcion,
          id_beca: formPreinscripcion.id_beca || null,
          estado: 'activo'
        })
      });
      const data = await response.json();
      if (data.ok) {
        showSuccess('Preinscripción exitosa', 'Estudiante inscrito en el nuevo curso exitosamente');
        cerrarModalPreinscripcion();
        cargarInscriptos();
      } else {
        showError('Error al preinscribir', 'Error al registrar la preinscripción: ' + (data.message || 'Error desconocido'));
      }
    } catch (error) {
      console.error('Error en handleSubmitPreinscripcion:', error);
      showError('Error de conexión', 'Error de conexión al registrar la preinscripción. Verifique su conexión a internet y que el servidor esté funcionando.');
    }
  };

  // Utilidad para convertir imagen a base64
  const getImageBase64 = (url) => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = 'Anonymous';
      img.onload = function () {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg'));
      };
      img.onerror = function (err) {
        reject(err);
      };
      img.src = url;
    });
  };

  const generarPDF = async (inscripto) => {
    try {
      console.log('Generando PDF para inscripto ID:', inscripto.id);
      // Obtener todos los datos del estudiante desde el backend
      const token = localStorage.getItem('token');
      const response = await fetch(`http://${window.location.hostname}:3001/api/estudiantes/${inscripto.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        showError('Error al obtener datos', 'Error al obtener los datos del estudiante: ' + data.message);
        return;
      }
      // Cargar solo el logo a base64
      const logoBase64 = await getImageBase64('/src/assets/img/logo.jpg');
      const doc = new jsPDF();
      // Insertar logo centrado arriba, ancho 32 y altura 20
      doc.addImage(logoBase64, 'JPEG', 89, 8, 32, 20);
      // Fondo blanco semitransparente para el título
      doc.setFillColor(255,255,255);
      doc.rect(20, 28, 170, 14, 'F');
      // Configurar fuente y tamaños (más compacto)
      doc.setFontSize(14);
      doc.text('FORMULARIO DE INSCRIPCIÓN', 105, 35, { align: 'center' });
      doc.setFontSize(9);
      doc.text('Unidad Educativa', 105, 41, { align: 'center' });
      // Línea separadora
      doc.line(20, 45, 190, 45);
      let yPosition = 53;
      
      // Datos del Estudiante
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('DATOS DEL ESTUDIANTE', 20, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(7);
      
      yPosition += 6;
      
      // Tabla de datos del estudiante (muy compacta)
      autoTable(doc, {
        startY: yPosition,
        head: [['Campo', 'Información']],
        body: [
          ['Nombre Completo', `${data.nombre} ${data.apellido_paterno || ''} ${data.apellido_materno || ''}`],
          ['C.I. del Estudiante', data.ci_estudiante || ''],
          ['Género', data.genero || ''],
          ['Código Estudiante', data.codigo_estudiante || ''],
          ['Nivel', data.nivel_nombre || data.nivel || ''],
          ['Curso', data.curso_nombre || ''],
          ['Bloque', data.bloque_nombre || ''],
          ['Fecha de Nacimiento', data.fecha_nacimiento ? data.fecha_nacimiento.split('T')[0] : ''],
          ['Lugar de Nacimiento', data.lugar_nacimiento || ''],
          ['Dirección', data.direccion || ''],
          ['Turno', data.turno || ''],
          ['Fecha de Inscripción', data.fecha_inscripcion ? data.fecha_inscripcion.split('T')[0] : '']
        ],
        theme: 'grid',
        styles: { fontSize: 5, cellPadding: 1 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold', fontSize: 5 },
        margin: { left: 10, right: 10 },
        tableWidth: 190,
        rowMinHeight: 4
      });
      
      yPosition = doc.lastAutoTable.finalY + 2;
      
      // Datos del Padre (muy compacto)
      yPosition += 6; // Espacio extra antes del título
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('DATOS DEL PADRE', 10, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5);
      
      yPosition += 4;
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Campo', 'Información']],
        body: [
          ['Nombre Completo', `${data.nombre_padre || ''} ${data.apellido_padre || ''}`],
          ['C.I.', data.ci_padre || ''],
          ['Profesión', data.profesion_padre || ''],
          ['Lugar de Trabajo', data.lugar_trabajo_padre || ''],
          ['Teléfonos', `${data.telefono_domicilio_padre || ''} / ${data.telefono_celular_padre || ''}`]
        ],
        theme: 'grid',
        styles: { fontSize: 5, cellPadding: 1 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold', fontSize: 5 },
        margin: { left: 10, right: 10 },
        tableWidth: 190,
        rowMinHeight: 4
      });
      
      yPosition = doc.lastAutoTable.finalY + 2;
      
      // Datos de la Madre (muy compacto)
      yPosition += 6; // Espacio extra antes del título
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('DATOS DE LA MADRE', 10, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5);
      
      yPosition += 4;
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Campo', 'Información']],
        body: [
          ['Nombre Completo', `${data.nombre_madre || ''} ${data.apellido_madre || ''}`],
          ['C.I.', data.ci_madre || ''],
          ['Profesión', data.profesion_madre || ''],
          ['Lugar de Trabajo', data.lugar_trabajo_madre || ''],
          ['Teléfonos', `${data.telefono_domicilio_madre || ''} / ${data.telefono_celular_madre || ''}`]
        ],
        theme: 'grid',
        styles: { fontSize: 5, cellPadding: 1 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold', fontSize: 5 },
        margin: { left: 10, right: 10 },
        tableWidth: 190,
        rowMinHeight: 4
      });
      
      yPosition = doc.lastAutoTable.finalY + 2;
      
      // Personas Autorizadas (muy compacto)
      yPosition += 6; // Espacio extra antes del título
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('PERSONAS AUTORIZADAS', 10, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5);
      
      yPosition += 4;
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Campo', 'Información']],
        body: [
          ['Autorizado 1', `${data.autorizado1_nombre || ''} - ${data.autorizado1_telefono || ''}`],
          ['Autorizado 2', `${data.autorizado2_nombre || ''} - ${data.autorizado2_telefono || ''}`]
        ],
        theme: 'grid',
        styles: { fontSize: 5, cellPadding: 1 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold', fontSize: 5 },
        margin: { left: 10, right: 10 },
        tableWidth: 190,
        rowMinHeight: 4
      });
      
      yPosition = doc.lastAutoTable.finalY + 2;
      
      // Salud y Otros (muy compacto)
      yPosition += 6; // Espacio extra antes del título
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('SALUD Y OTROS', 10, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5);
      
      yPosition += 4;
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Campo', 'Información']],
        body: [
          ['Evaluación Psicológica', data.evaluacion_psicologica || ''],
          ['Seguro Médico', data.seguro_medico || ''],
          ['Alergias', data.alergias || ''],
          ['Vacunas', data.vacunas || '']
        ],
        theme: 'grid',
        styles: { fontSize: 5, cellPadding: 1 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold', fontSize: 5 },
        margin: { left: 10, right: 10 },
        tableWidth: 190,
        rowMinHeight: 4
      });
      
      yPosition = doc.lastAutoTable.finalY + 4;
      
      // Sección de Firmas (más compacta)
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('FIRMAS', 105, yPosition, { align: 'center' });
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5);
      
      yPosition += 6;
      
      // Líneas para firmas
      doc.line(30, yPosition, 90, yPosition); // Línea para firma del tutor/padre/madre
      doc.line(120, yPosition, 180, yPosition); // Línea para firma de la unidad
      
      doc.text('Firma del Tutor/Padre/Madre', 60, yPosition + 3, { align: 'center' });
      doc.text('Firma de la Unidad Educativa', 150, yPosition + 3, { align: 'center' });
      
      // Información adicional (más compacta)
      yPosition += 8;
      doc.setFontSize(4);
      doc.text(`Documento generado el: ${new Date().toLocaleDateString('es-ES')}`, 10, yPosition);
      doc.text(`ID de Inscripción: ${data.id}`, 10, yPosition + 2);
      
      // Generar el PDF como blob
      const pdfBlob = doc.output('blob');

      // Descargar automáticamente el PDF
      doc.save(`Inscripcion_${data.nombre}_${data.apellido_paterno}_${data.apellido_materno}.pdf`);

      console.log('PDF generado exitosamente como blob');
      
      // Guardar el blob del PDF para WhatsApp
      setPdfBlob(pdfBlob);
      setSelectedInscripto(data);
      
      return pdfBlob;
    } catch (error) {
      console.error('Error al generar PDF:', error);
      showError('Error al generar PDF', 'Error al generar el PDF. Verifica la consola para más detalles.');
      return null;
    }
  };

  // Función para abrir modal de WhatsApp
  const abrirWhatsAppModal = async (inscripto) => {
    const pdfPath = await generarPDF(inscripto);
    if (pdfPath) {
      setWhatsappModalOpen(true);
    }
  };

  // Función para cerrar modal de WhatsApp
  const cerrarWhatsAppModal = () => {
    setWhatsappModalOpen(false);
    setSelectedInscripto(null);
    setPdfBlob(null);
  };

  if (loading) {
    return (
      <div className="container py-4">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin fa-2x text-primary"></i>
          <p className="mt-2">Cargando estudiantes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Estudiantes</h2>
        <div>
          <button className="btn btn-primary me-2" onClick={() => abrirModal()}>
            <i className="fas fa-plus mr-2"></i> Nuevo Estudiante
          </button>
          <button className="btn btn-success me-2" onClick={abrirModalPreinscripcion}>
            <i className="fas fa-user-plus mr-2"></i> Preinscripción
          </button>
          <a href="/reportes" className="btn btn-secondary">
            <i className="fas fa-chart-bar me-2"></i> Reportes
          </a>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-body">
          {inscriptos.length === 0 ? (
            <div className="text-center py-4">
              <i className="fas fa-users fa-3x text-muted mb-3"></i>
              <p className="text-muted">No hay estudiantes registrados</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead className="table-dark">
                  <tr>
                    <th>Código</th>
                    <th>Nombre</th>
                    <th>Apellido Paterno</th>
                    <th>Apellido Materno</th>
                    <th>CI Estudiante</th>
                    <th>Nivel</th>
                    <th>Curso</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {inscriptos.map((inscripto) => (
                    <tr key={inscripto.id}>
                      <td>{inscripto.codigo_estudiante}</td>
                      <td>{inscripto.nombre}</td>
                      <td>{inscripto.apellido_paterno}</td>
                      <td>{inscripto.apellido_materno}</td>
                      <td>{inscripto.ci_estudiante}</td>
                      <td>{inscripto.nivel_nombre || inscripto.nivel || ''}</td>
                      <td>{inscripto.curso_nombre || ''}</td>
                      <td>
                        {/* Botones de acciones CRUD aquí */}
                        <div className="btn-group" role="group">
                          <button
                            className="btn btn-sm btn-info"
                            onClick={() => generarPDF(inscripto)}
                            title="Generar PDF"
                          >
                            <i className="fas fa-file-pdf"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => abrirWhatsAppModal(inscripto)}
                            title="Enviar por WhatsApp"
                          >
                            <i className="fab fa-whatsapp"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-warning"
                            onClick={() => abrirModal(inscripto)}
                            title="Editar"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => eliminarInscripto(inscripto.id)}
                            title="Eliminar"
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

      {/* Modal para crear/editar inscripto */}
      {showModal && (
        <div className="modal fade show" style={{ display: 'block' }} tabIndex="-1">
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingInscripto ? 'Editar Estudiante' : 'Nuevo Estudiante'}
                </h5>
                <button type="button" className="btn-close" onClick={cerrarModal}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="row g-3">
                    {/* Campos principales */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-primary text-white p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-id-card me-2"></i> Datos Principales del Estudiante
                      </h6>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Código Estudiante *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="codigo_estudiante"
                        value={formData.codigo_estudiante}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Nombres *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Apellido Paterno *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="apellido_paterno"
                        value={formData.apellido_paterno}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Apellido Materno *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="apellido_materno"
                        value={formData.apellido_materno}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">CI del Estudiante *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="ci_estudiante"
                        value={formData.ci_estudiante || ''}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Fecha de Nacimiento *</label>
                      <input
                        type="date"
                        className="form-control"
                        name="fecha_nacimiento"
                        value={formData.fecha_nacimiento}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Lugar de Nacimiento *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="lugar_nacimiento"
                        value={formData.lugar_nacimiento}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Dirección *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="direccion"
                        value={formData.direccion}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Género *</label>
                      <select
                        className="form-select"
                        name="genero"
                        value={formData.genero}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Selecciona género</option>
                        <option value="M">Masculino</option>
                        <option value="F">Femenino</option>
                      </select>
                    </div>
                    {/* Datos del Curso */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-info text-white p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-chalkboard-teacher me-2"></i> Datos del Curso
                      </h6>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Nivel *</label>
                      <select
                        className="form-select"
                        name="nivel_id"
                        value={formData.nivel_id}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Selecciona nivel</option>
                        {niveles.map(n => (
                          <option key={n.id} value={n.id}>{n.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Curso *</label>
                      <select
                        className="form-select"
                        name="curso_id"
                        value={formData.curso_id}
                        onChange={handleChange}
                        required
                        disabled={!formData.nivel_id}
                      >
                        <option value="">Selecciona curso</option>
                        {cursos.map(c => (
                          <option key={c.id} value={c.id}>{c.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Bloque *</label>
                      <select
                        className="form-select"
                        name="bloque_id"
                        value={formData.bloque_id}
                        onChange={handleChange}
                        required
                        disabled={!formData.curso_id}
                      >
                        <option value="">Selecciona bloque</option>
                        {Array.isArray(bloques) && bloques.map(b => (
                          <option key={b.id} value={b.id}>{b.descripcion}</option>
                        ))}
                      </select>
                    </div>
                    {/* Resto de campos secundarios */}
                    <div className="col-md-4">
                      <label className="form-label">Turno *</label>
                      <select
                        className="form-select"
                        name="turno"
                        value={formData.turno}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Selecciona turno</option>
                        <option value="Mañana">Mañana</option>
                        <option value="Tarde">Tarde</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Fecha de Inscripción *</label>
                      <input
                        type="date"
                        className="form-control"
                        name="fecha_inscripcion"
                        value={formData.fecha_inscripcion}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    {/* Datos del padre */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-info text-white p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-male me-2"></i> Datos del Padre
                      </h6>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Nombres</label>
                      <input
                        type="text"
                        className="form-control"
                        name="nombre_padre"
                        value={formData.nombre_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Apellidos</label>
                      <input
                        type="text"
                        className="form-control"
                        name="apellido_padre"
                        value={formData.apellido_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">C.I.</label>
                      <input
                        type="text"
                        className="form-control"
                        name="ci_padre"
                        value={formData.ci_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Profesión</label>
                      <input
                        type="text"
                        className="form-control"
                        name="profesion_padre"
                        value={formData.profesion_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Lugar de Trabajo</label>
                      <input
                        type="text"
                        className="form-control"
                        name="lugar_trabajo_padre"
                        value={formData.lugar_trabajo_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Domicilio</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_domicilio_padre"
                        value={formData.telefono_domicilio_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Oficina</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_oficina_padre"
                        value={formData.telefono_oficina_padre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Celular</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_celular_padre"
                        value={formData.telefono_celular_padre}
                        onChange={handleChange}
                      />
                    </div>

                    {/* Datos de la madre */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-warning text-dark p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-female me-2"></i> Datos de la Madre
                      </h6>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Nombres</label>
                      <input
                        type="text"
                        className="form-control"
                        name="nombre_madre"
                        value={formData.nombre_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Apellidos</label>
                      <input
                        type="text"
                        className="form-control"
                        name="apellido_madre"
                        value={formData.apellido_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">C.I.</label>
                      <input
                        type="text"
                        className="form-control"
                        name="ci_madre"
                        value={formData.ci_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Profesión</label>
                      <input
                        type="text"
                        className="form-control"
                        name="profesion_madre"
                        value={formData.profesion_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Lugar de Trabajo</label>
                      <input
                        type="text"
                        className="form-control"
                        name="lugar_trabajo_madre"
                        value={formData.lugar_trabajo_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Domicilio</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_domicilio_madre"
                        value={formData.telefono_domicilio_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Oficina</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_oficina_madre"
                        value={formData.telefono_oficina_madre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Teléfono Celular</label>
                      <input
                        type="text"
                        className="form-control"
                        name="telefono_celular_madre"
                        value={formData.telefono_celular_madre}
                        onChange={handleChange}
                      />
                    </div>

                    {/* Personas autorizadas */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-success text-white p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-users me-2"></i> Personas Autorizadas
                      </h6>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Autorizado 1 - Nombre</label>
                      <input
                        type="text"
                        className="form-control"
                        name="autorizado1_nombre"
                        value={formData.autorizado1_nombre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Autorizado 1 - Teléfono</label>
                      <input
                        type="text"
                        className="form-control"
                        name="autorizado1_telefono"
                        value={formData.autorizado1_telefono}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Autorizado 2 - Nombre</label>
                      <input
                        type="text"
                        className="form-control"
                        name="autorizado2_nombre"
                        value={formData.autorizado2_nombre}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Autorizado 2 - Teléfono</label>
                      <input
                        type="text"
                        className="form-control"
                        name="autorizado2_telefono"
                        value={formData.autorizado2_telefono}
                        onChange={handleChange}
                      />
                    </div>

                    {/* Salud y otros */}
                    <div className="col-12 mt-4">
                      <h6 className="bg-danger text-white p-2 rounded shadow-sm d-flex align-items-center">
                        <i className="fas fa-heartbeat me-2"></i> Salud y Otros
                      </h6>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Evaluación Psicológica</label>
                      <input
                        type="text"
                        className="form-control"
                        name="evaluacion_psicologica"
                        value={formData.evaluacion_psicologica}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Seguro Médico</label>
                      <input
                        type="text"
                        className="form-control"
                        name="seguro_medico"
                        value={formData.seguro_medico}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Alergias</label>
                      <input
                        type="text"
                        className="form-control"
                        name="alergias"
                        value={formData.alergias}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Vacunas</label>
                      <input
                        type="text"
                        className="form-control"
                        name="vacunas"
                        value={formData.vacunas}
                        onChange={handleChange}
                      />
                    </div>
                    {/* Beca */}
                    <div className="col-md-4">
                      <label className="form-label">Beca</label>
                      <select
                        className="form-select"
                        name="id_beca"
                        value={formData.id_beca}
                        onChange={handleChange}
                      >
                        <option value="">Sin beca</option>
                        {becas.map(b => (
                          <option key={b.id} value={b.id}>{b.descripcion} ({b.descuento}%)</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={cerrarModal}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingInscripto ? 'Actualizar' : 'Registrar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Overlay del modal */}
      {showModal && (
        <div className="modal-backdrop fade show"></div>
      )}

      {/* Modal de WhatsApp */}
      <WhatsAppPDFSender
        isOpen={whatsappModalOpen}
        onClose={cerrarWhatsAppModal}
        pdfBlob={pdfBlob}
        studentName={selectedInscripto ? `${selectedInscripto.nombre} ${selectedInscripto.apellido_paterno} ${selectedInscripto.apellido_materno}` : ''}
      />

      {/* Modal de confirmación de eliminación */}
      {showDeleteModal && (
        <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.3)' }} tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmar Eliminación</h5>
                <button type="button" className="btn-close" onClick={cancelDelete}></button>
              </div>
              <div className="modal-body">
                <p>¿Estás seguro de que deseas eliminar este estudiante?</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={cancelDelete}>Cancelar</button>
                <button type="button" className="btn btn-danger" onClick={confirmDelete}>Eliminar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showUpdateModal && (
        <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.3)' }} tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmar Actualización</h5>
                <button type="button" className="btn-close" onClick={cancelUpdate}></button>
              </div>
              <div className="modal-body">
                <p>¿Estás seguro de que deseas actualizar este estudiante?</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={cancelUpdate}>Cancelar</button>
                <button type="button" className="btn btn-primary" onClick={confirmUpdate}>Actualizar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Preinscripción */}
      {showPreinscripcionModal && (
        <div className="modal fade show" style={{ display: 'block' }} tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="fas fa-user-plus me-2"></i>
                  Preinscripción de Estudiante
                </h5>
                <button type="button" className="btn-close" onClick={cerrarModalPreinscripcion}></button>
              </div>
              <form onSubmit={handleSubmitPreinscripcion}>
                <div className="modal-body">
                  {/* Búsqueda de estudiante */}
                  <div className="mb-4">
                    <label className="form-label fw-bold">
                      <i className="fas fa-search me-2"></i>
                      Buscar Estudiante Existente
                    </label>
                    <div className="position-relative">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Escriba nombre o CI del estudiante (mínimo 2 letras)"
                        value={busquedaEstudiante}
                        onChange={(e) => setBusquedaEstudiante(e.target.value)}
                        onFocus={() => setMostrarSugerencias(true)}
                      />
                      {estudianteSeleccionado && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger position-absolute"
                          style={{ right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                          onClick={limpiarEstudiante}
                          title="Limpiar selección"
                        >
                          <i className="fas fa-times"></i>
                        </button>
                      )}
                      {mostrarSugerencias && sugerenciasEstudiantes.length > 0 && (
                        <div className="position-absolute w-100 bg-white border rounded-bottom shadow-sm" style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto' }}>
                          {sugerenciasEstudiantes.map(estudiante => (
                            <div
                              key={estudiante.id}
                              className="p-2 border-bottom cursor-pointer hover-bg-light"
                              style={{ cursor: 'pointer' }}
                              onClick={() => seleccionarEstudiante(estudiante)}
                            >
                              <div className="fw-bold">
                                {estudiante.nombre} {estudiante.apellido_paterno || ''} {estudiante.apellido_materno || ''}
                              </div>
                              <div className="text-muted small">
                                CI: {estudiante.ci_estudiante} | Código: {estudiante.codigo_estudiante || 'Sin código'}
                              </div>
                              {estudiante.nivel_nombre && estudiante.curso_nombre && (
                                <div className="text-info small">
                                  <i className="fas fa-graduation-cap me-1"></i>
                                  Actualmente en: {estudiante.nivel_nombre} - {estudiante.curso_nombre}
                                </div>
                              )}
                              {!estudiante.nivel_nombre && (
                                <div className="text-warning small">
                                  <i className="fas fa-exclamation-triangle me-1"></i>
                                  Sin inscripción activa
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {estudianteSeleccionado && (
                      <div className="alert alert-success mt-2">
                        <i className="fas fa-check-circle me-2"></i>
                        <strong>Estudiante seleccionado:</strong> {estudianteSeleccionado.nombre} {estudianteSeleccionado.apellido_paterno || ''} {estudianteSeleccionado.apellido_materno || ''}
                      </div>
                    )}
                  </div>

                  {/* Formulario de inscripción */}
                  {estudianteSeleccionado && (
                    <div>
                      <h6 className="mb-3">
                        <i className="fas fa-graduation-cap me-2"></i>
                        Datos de la Nueva Inscripción
                      </h6>
                      
                      <div className="row">
                        {/* Nivel */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Nivel *</label>
                          <select
                            className="form-select"
                            name="nivel_id"
                            value={formPreinscripcion.nivel_id}
                            onChange={handleChangePreinscripcion}
                            required
                          >
                            <option value="">Seleccione nivel</option>
                            {niveles.map(nivel => (
                              <option key={nivel.id} value={nivel.id}>{nivel.nombre}</option>
                            ))}
                          </select>
                        </div>

                        {/* Curso */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Curso *</label>
                          <select
                            className="form-select"
                            name="curso_id"
                            value={formPreinscripcion.curso_id}
                            onChange={handleChangePreinscripcion}
                            required
                            disabled={!formPreinscripcion.nivel_id}
                          >
                            <option value="">Seleccione curso</option>
                            {cursos.filter(curso => curso.nivel_id == formPreinscripcion.nivel_id).map(curso => (
                              <option key={curso.id} value={curso.id}>{curso.nombre}</option>
                            ))}
                          </select>
                        </div>

                        {/* Bloque */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Bloque *</label>
                          <select
                            className="form-select"
                            name="bloque_id"
                            value={formPreinscripcion.bloque_id}
                            onChange={handleChangePreinscripcion}
                            required
                            disabled={!formPreinscripcion.curso_id}
                          >
                            <option value="">Seleccione bloque</option>
                            {bloques.map(bloque => (
                              <option key={bloque.id} value={bloque.id}>{bloque.descripcion}</option>
                            ))}
                          </select>
                        </div>

                        {/* Turno */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Turno</label>
                          <select
                            className="form-select"
                            name="turno"
                            value={formPreinscripcion.turno}
                            onChange={handleChangePreinscripcion}
                          >
                            <option value="">Seleccione turno</option>
                            <option value="mañana">Mañana</option>
                            <option value="tarde">Tarde</option>
                            <option value="noche">Noche</option>
                          </select>
                        </div>

                        {/* Fecha de inscripción */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Fecha de Inscripción</label>
                          <input
                            type="date"
                            className="form-control"
                            name="fecha_inscripcion"
                            value={formPreinscripcion.fecha_inscripcion}
                            onChange={handleChangePreinscripcion}
                          />
                        </div>

                        {/* Beca */}
                        <div className="col-md-6 mb-3">
                          <label className="form-label">Beca</label>
                          <select
                            className="form-select"
                            name="id_beca"
                            value={formPreinscripcion.id_beca}
                            onChange={handleChangePreinscripcion}
                          >
                            <option value="">Sin beca</option>
                            {becas.map(b => (
                              <option key={b.id} value={b.id}>{b.descripcion} ({b.descuento}%)</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={cerrarModalPreinscripcion}>
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-success"
                    disabled={!estudianteSeleccionado}
                  >
                    <i className="fas fa-user-plus me-2"></i>
                    Registrar Preinscripción
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Overlay del modal de preinscripción */}
      {showPreinscripcionModal && (
        <div className="modal-backdrop fade show"></div>
      )}

      {/* Componente de notificaciones */}
      <NotificationModal
        show={notification.show}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        onClose={hideNotification}
      />
    </div>
  );
}

export default ListaInscriptos;