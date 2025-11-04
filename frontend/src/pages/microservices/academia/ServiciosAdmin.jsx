import React, { useEffect, useState } from 'react';

const API_URL = `http://${window.location.hostname}:3001/api`;

function ServiciosAdmin() {
  const [servicios, setServicios] = useState([]);
  const [descripcion, setDescripcion] = useState('');
  const [editServicio, setEditServicio] = useState(null);
  const [loading, setLoading] = useState(false);

  const cargar = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/servicios`, { headers: { 'Authorization': `Bearer ${token}` } });
    const data = await res.json();
    setServicios(Array.isArray(data) ? data : []);
  };

  useEffect(() => { cargar(); }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (!descripcion.trim()) return;
    setLoading(true);
    const token = localStorage.getItem('token');
    const url = editServicio ? `${API_URL}/servicios/${editServicio.id}` : `${API_URL}/servicios`;
    const method = editServicio ? 'PUT' : 'POST';
    const resp = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ descripcion: descripcion.trim() })
    });
    setLoading(false);
    if (resp.ok) {
      setDescripcion('');
      setEditServicio(null);
      cargar();
    }
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar servicio?')) return;
    const token = localStorage.getItem('token');
    const resp = await fetch(`${API_URL}/servicios/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    if (resp.ok) cargar();
  };

  return (
    <div className="container py-4">
      <h2 className="mb-3">Servicios</h2>
      <form onSubmit={guardar} className="card p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-6">
            <label className="form-label">Descripción</label>
            <input className="form-control" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej: Almuerzo, Apoyo escolar" />
          </div>
          <div className="col-md-3">
            <button className="btn btn-success w-100" type="submit" disabled={loading}>
              {loading ? 'Guardando...' : (editServicio ? 'Actualizar' : 'Crear')}
            </button>
          </div>
          {editServicio && (
            <div className="col-md-3">
              <button className="btn btn-secondary w-100" type="button" onClick={() => { setEditServicio(null); setDescripcion(''); }}>Cancelar edición</button>
            </div>
          )}
        </div>
      </form>

      <div className="card">
        <div className="card-header">Registrados</div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-striped mb-0">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Descripción</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {servicios.map(s => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.descripcion}</td>
                    <td>
                      <button className="btn btn-sm btn-warning me-2" onClick={() => { setEditServicio(s); setDescripcion(s.descripcion); }}>Editar</button>
                      <button className="btn btn-sm btn-danger" onClick={() => eliminar(s.id)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                {servicios.length === 0 && (
                  <tr><td colSpan="3" className="text-center py-3">Sin registros</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ServiciosAdmin;


