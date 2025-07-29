import React, { useEffect, useState } from 'react';

function Estudiantes() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Cambiar la URL para usar el endpoint real de inscriptos
    const token = localStorage.getItem('token');
          fetch(`http://${window.location.hostname}:3001/api/estudiantes`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        setEstudiantes(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Error al cargar los estudiantes');
        setLoading(false);
      });
  }, []);

  return (
    <div className="container py-4">
      <h2>Estudiantes</h2>
      {loading ? (
        <div className="text-center">
          <i className="fas fa-spinner fa-spin fa-2x text-primary"></i>
          <p className="mt-2">Cargando estudiantes...</p>
        </div>
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : estudiantes.length === 0 ? (
        <div className="alert alert-info">No hay estudiantes registrados</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead className="table-dark">
              <tr>
                <th>No</th>
                <th>CÓDIGO ESTUDIANTE</th>
                <th>FECHA</th>
                <th>Nombre</th>
                <th>Apellido Paterno</th>
                <th>Apellido Materno</th>
                <th>Carnet/cod nacido vivo</th>
                <th>Género</th>
                <th>NIVEL</th>
                <th>TURNO</th>
                <th>CURSO</th>
                <th>BLOQUE</th>
              </tr>
            </thead>
            <tbody>
              {estudiantes.map((est, idx) => (
                <tr key={est.id || idx}>
                  <td>{idx + 1}</td>
                  <td>{est.codigo_estudiante}</td>
                  <td>{est.fecha_inscripcion ? new Date(est.fecha_inscripcion).toLocaleDateString('es-ES') : ''}</td>
                  <td>{est.nombre}</td>
                  <td>{est.apellido_paterno}</td>
                  <td>{est.apellido_materno}</td>
                  <td>{est.ci_estudiante}</td>
                  <td>{est.genero}</td>
                  <td>{est.nivel_nombre || est.nivel}</td>
                  <td>{est.turno}</td>
                  <td>{est.curso_nombre || ''}</td>
                  <td>{est.bloque_nombre || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Estudiantes;