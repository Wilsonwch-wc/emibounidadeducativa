import React from 'react';

const DashboardCajero = () => {
  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow-sm">
            <div className="card-body text-center">
              <i className="fas fa-cash-register text-success" style={{ fontSize: '3rem' }}></i>
              <h3 className="mt-3">Dashboard de Caja</h3>
              <p className="text-muted">
                Este panel estará disponible próximamente.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCajero;