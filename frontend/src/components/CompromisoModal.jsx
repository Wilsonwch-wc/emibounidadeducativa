import React from 'react';
import NotificationModal from './NotificationModal';
import { useNotification } from '../hooks/useNotification';

function CompromisoModal({ isOpen, onClose, form, becas, inscripcion }) {
  const { notification, showSuccess, showError, hideNotification } = useNotification();
  const [mesesBeca, setMesesBeca] = React.useState([]);
  const mesesDisponibles = [
    'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre'
  ];
  if (!isOpen) return null;

  // Utilidad para obtener la beca seleccionada
  const getBecaEstudiante = (id_beca) => {
    if (!id_beca) return null;
    return becas.find(b => String(b.id) === String(id_beca));
  };

  // Función para registrar el compromiso económico
  const registrarCompromiso = async () => {
    if (!inscripcion) {
      showError('No hay inscripción seleccionada');
      return;
    }

    const beca = getBecaEstudiante(form.id_beca);
    const descuentoPorc = beca ? Number(beca.descuento) : 0;
    const precioNivel = Number(form.costo_mensual) || 0; // ahora es el total
    const montoConDescuento = Math.round((precioNivel - (precioNivel * (descuentoPorc / 100))) * 100) / 100;
    const costoMaterial = 400;
    const totalGeneral = montoConDescuento + costoMaterial;
    
    try {
      const res = await fetch(`http://${window.location.hostname}:3001/api/compromiso-economico`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          id_estudiante: form.id,
          inscripcion_id: inscripcion.id,
          id_beca: form.id_beca || null,
          meses_beca: mesesBeca.join(','),
          total_cuotas: montoConDescuento,
          total_material: costoMaterial,
          total_general: totalGeneral,
          cuotas: 10,
          descuento_aplicado: descuentoPorc,
          observacion: ''
        })
      });
      
      const data = await res.json();
      
      if (data.ok) {
        showSuccess(data.message || 'Compromiso registrado correctamente');
        onClose();
      } else {
        showError(`Error: ${data.message || 'Error al registrar el compromiso'}`);
        console.error('Error del servidor:', data);
      }
    } catch (error) {
      showError('Error de conexión al registrar el compromiso');
      console.error('Error de conexión:', error);
    }
  };

  return (
    <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Registrar Compromiso Económico</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <form>
              <div className="card mb-3">
                <div className="card-header bg-primary text-white">Datos del Estudiante</div>
                <div className="card-body row g-3">
                  {inscripcion && (
                    <div className="col-12 mb-3">
                      <div className="alert alert-info">
                        <strong>Inscripción seleccionada:</strong> {inscripcion.nivel_nombre} - {inscripcion.curso_nombre} - {inscripcion.bloque_nombre}
                      </div>
                    </div>
                  )}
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
                    <label className="form-label">Precio del nivel</label>
                    <input type="text" className="form-control" value={form.costo_mensual} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Turno</label>
                    <input type="text" className="form-control" value={form.turno_tarde ? 'Tarde' : 'Mañana'} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Beca</label>
                    <input type="text" className="form-control" value={getBecaEstudiante(form.id_beca)?.descripcion || 'Sin beca'} readOnly />
                  </div>
                  {form.id_beca && (
                    <div className="col-md-8">
                      <label className="form-label">Selecciona los meses que cubrirá la beca:</label>
                      <div className="mb-2">
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setMesesBeca(mesesDisponibles)}>
                          Seleccionar todos
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary ms-2" onClick={() => setMesesBeca([])}>
                          Limpiar selección
                        </button>
                      </div>
                      <div className="d-flex flex-wrap gap-3">
                        {mesesDisponibles.map(mes => (
                          <div key={mes} className="form-check" style={{ minWidth: 120, marginBottom: 10 }}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`mes-beca-${mes}`}
                              checked={mesesBeca.includes(mes)}
                              onChange={e => {
                                if (e.target.checked) {
                                  setMesesBeca([...mesesBeca, mes]);
                                } else {
                                  setMesesBeca(mesesBeca.filter(m => m !== mes));
                                }
                              }}
                              style={{ width: 24, height: 24 }}
                            />
                            <label className="form-check-label" htmlFor={`mes-beca-${mes}`} style={{ fontSize: '1.25rem', marginLeft: 8 }}>
                              {mes.charAt(0).toUpperCase() + mes.slice(1)}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {/* Resumen del compromiso */}
              <div className="card mb-3 shadow-sm">
                <div className="card-body">
                  <h5 className="card-title mb-3">Resumen del compromiso</h5>
                  <table className="table table-bordered w-auto mb-3">
                    <tbody>
                      <tr>
                        <th>Monto original (10 cuotas)</th>
                        <td>Bs {form.costo_mensual}</td>
                      </tr>
                      <tr>
                        <th>Descuento aplicado</th>
                        <td>{getBecaEstudiante(form.id_beca)?.descuento || 0}%</td>
                      </tr>
                      <tr>
                        <th>Monto con descuento</th>
                        <td>Bs {Math.round((Number(form.costo_mensual) - (Number(form.costo_mensual) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) * 100) / 100}</td>
                      </tr>
                      <tr>
                        <th>Valor de cada cuota</th>
                        <td>Bs {Math.round(((Number(form.costo_mensual) - (Number(form.costo_mensual) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) / 10) * 100) / 100}</td>
                      </tr>
                      <tr>
                        <th>Material didáctico</th>
                        <td>Bs 400</td>
                      </tr>
                      <tr>
                        <th>Total general</th>
                        <td><strong>Bs {Math.round((Number(form.costo_mensual) - (Number(form.costo_mensual) * ((getBecaEstudiante(form.id_beca)?.descuento || 0) / 100))) * 100) / 100 + 400}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cerrar</button>
            <button type="button" className="btn btn-success" onClick={registrarCompromiso}>Registrar Compromiso</button>
          </div>
        </div>
      </div>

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

export default CompromisoModal;