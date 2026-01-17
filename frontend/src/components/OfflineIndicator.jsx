import React, { memo, useState } from 'react';
import { useOfflineSync } from '../hooks/useOfflineSync';
import PendingRequestsModal from './PendingRequestsModal';

/**
 * Componente que muestra el estado de conexión y requests pendientes
 * Optimizado con memo para evitar re-renders innecesarios
 */
function OfflineIndicator() {
  const { isOnline, pendingCount, syncing, lastSync, manualSync } = useOfflineSync();
  const [showModal, setShowModal] = useState(false);

  // No renderizar si todo está bien (optimización temprana)
  // Pero mostrar si hay requests pendientes (aunque el navegador diga online, el backend puede estar offline)
  if (isOnline && pendingCount === 0) {
    return null;
  }
  
  // Si hay requests pendientes, mostrar indicador aunque el navegador diga online
  const showOfflineWarning = !isOnline || pendingCount > 0;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        maxWidth: '300px'
      }}
    >
      {showOfflineWarning && (
        <div className="alert alert-warning shadow-lg mb-2">
          <div className="d-flex align-items-center">
            <i className="fas fa-wifi-slash me-2"></i>
            <div className="flex-grow-1">
              <strong>{!isOnline ? 'Sin conexión' : 'Backend offline'}</strong>
              <div className="small">Modo offline activado - Los datos se guardarán localmente</div>
            </div>
          </div>
        </div>
      )}

      {pendingCount > 0 && (
        <div className={`alert ${isOnline ? 'alert-info' : 'alert-secondary'} shadow-lg`}>
          <div className="d-flex align-items-center justify-content-between">
            <div className="flex-grow-1" style={{ cursor: 'pointer' }} onClick={() => setShowModal(true)}>
              <i className={`fas ${syncing ? 'fa-sync fa-spin' : 'fa-clock'} me-2`}></i>
              <strong>{pendingCount} operación(es) pendiente(s)</strong>
              <div className="small text-muted">Click para ver detalles</div>
              {lastSync && (
                <div className="small">
                  Última sync: {new Date(lastSync).toLocaleTimeString()}
                </div>
              )}
            </div>
            <div className="d-flex gap-1">
              {isOnline && !syncing && (
                <button
                  className="btn btn-sm btn-primary"
                  onClick={manualSync}
                  title="Sincronizar ahora"
                >
                  <i className="fas fa-sync"></i>
                </button>
              )}
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setShowModal(true)}
                title="Ver operaciones pendientes"
              >
                <i className="fas fa-list"></i>
              </button>
            </div>
          </div>
        </div>
      )}

      <PendingRequestsModal isOpen={showModal} onClose={() => setShowModal(false)} />

      {syncing && (
        <div className="alert alert-info shadow-lg mt-2">
          <i className="fas fa-sync fa-spin me-2"></i>
          Sincronizando...
        </div>
      )}
    </div>
  );
}

// Memoizar componente para evitar re-renders innecesarios
export default memo(OfflineIndicator);
