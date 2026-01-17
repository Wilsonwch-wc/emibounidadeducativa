import React, { useState, useEffect, useRef } from 'react';

const STORAGE_KEY = 'ai_admin_chat_history';

function AgenteInteligenteFloating() {
  const [isOpen, setIsOpen] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [conversacion, setConversacion] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const chatContainerRef = useRef(null);

  // Cargar historial guardado al montar el componente
  useEffect(() => {
    const historialGuardado = localStorage.getItem(STORAGE_KEY);
    if (historialGuardado) {
      try {
        const historial = JSON.parse(historialGuardado);
        setConversacion(historial);
      } catch (e) {
        console.error('Error al cargar historial:', e);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Guardar historial en localStorage cada vez que cambie
  useEffect(() => {
    if (conversacion.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversacion));
    }
  }, [conversacion]);

  // Auto-scroll al final del chat cuando hay nuevos mensajes
  useEffect(() => {
    if (chatContainerRef.current && isOpen) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversacion, cargando, isOpen]);

  // Función para limpiar el historial
  const limpiarHistorial = () => {
    if (window.confirm('¿Estás seguro de que quieres limpiar el historial de conversación?')) {
      setConversacion([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const enviarMensaje = async (e) => {
    e.preventDefault();
    setError('');

    const texto = mensaje.trim();
    if (!texto) return;

    const nuevoHistorial = [
      ...conversacion,
      { autor: 'admin', texto, timestamp: new Date().toISOString() },
    ];
    setConversacion(nuevoHistorial);
    setMensaje('');
    setCargando(true);

    try {
      const token = localStorage.getItem('token');
      const baseUrl = `http://${window.location.hostname}:3001`;
      const resp = await fetch(`${baseUrl}/api/ai-admin/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mensaje: texto }),
      });

      if (!resp.ok) {
        throw new Error('Error al comunicarse con el agente inteligente');
      }

      const data = await resp.json();

      setConversacion((prev) => [
        ...prev,
        {
          autor: 'ia',
          texto: data.respuesta || 'No se recibió respuesta del agente.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      console.error(err);
      setError('Ocurrió un error al contactar al agente inteligente.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      {/* Botón flotante */}
      <button
        onClick={() => setIsOpen(true)}
        className="btn btn-primary"
        style={{
          position: 'fixed',
          bottom: '30px',
          right: '30px',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'scale(1.1)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'scale(1)';
        }}
        title="Abrir Agente Inteligente"
      >
        <i className="fas fa-robot" style={{ fontSize: '24px' }}></i>
      </button>

      {/* Modal */}
      {isOpen && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 10000 }}
          tabIndex="-1"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content" style={{ height: '80vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header bg-primary text-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="fas fa-robot me-2"></i>
                  Agente Inteligente
                </h5>
                <div className="d-flex align-items-center gap-2">
                  {conversacion.length > 0 && (
                    <button
                      className="btn btn-sm btn-outline-light"
                      onClick={limpiarHistorial}
                      title="Limpiar historial"
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  )}
                  <span className="badge bg-light text-primary">
                    Reglamentos + Datos
                  </span>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => setIsOpen(false)}
                  ></button>
                </div>
              </div>
              <div
                className="modal-body"
                style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
              >
                <div
                  ref={chatContainerRef}
                  className="mb-3"
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    padding: '15px',
                    backgroundColor: '#f9fafb',
                    minHeight: '300px'
                  }}
                >
                  {conversacion.length === 0 && (
                    <div className="text-muted text-center" style={{ fontSize: '0.9rem', marginTop: '50px' }}>
                      <i className="fas fa-robot fa-3x mb-3" style={{ opacity: 0.3 }}></i>
                      <p>
                        Escribe una pregunta sobre el reglamento o sobre datos del sistema
                        (por ejemplo: &quot;¿Cuándo son las inscripciones ordinarias?&quot; o &quot;¿Cuántos usuarios hay?&quot;).
                      </p>
                      <p>
                        <small>También puedes pedirle que notifique a los padres, por ejemplo: &quot;quiero que informes que mañana no hay clases&quot;</small>
                      </p>
                      <small>Tu conversación se guardará automáticamente.</small>
                    </div>
                  )}
                  {conversacion.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`d-flex mb-3 ${
                        msg.autor === 'admin' ? 'justify-content-end' : 'justify-content-start'
                      }`}
                    >
                      <div
                        className={`p-3 rounded ${
                          msg.autor === 'admin'
                            ? 'bg-primary text-white'
                            : 'bg-white border'
                        }`}
                        style={{ maxWidth: '75%', wordWrap: 'break-word' }}
                      >
                        <div style={{ fontSize: '0.8rem', marginBottom: 4, opacity: 0.8 }}>
                          {msg.autor === 'admin' ? (
                            <i className="fas fa-user me-1"></i>
                          ) : (
                            <i className="fas fa-robot me-1"></i>
                          )}
                          {msg.autor === 'admin' ? 'Tú' : 'Agente'}
                          <span style={{ marginLeft: '8px', fontSize: '0.75rem' }}>
                            {new Date(msg.timestamp).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
                          {msg.texto}
                        </div>
                      </div>
                    </div>
                  ))}
                  {cargando && (
                    <div className="d-flex justify-content-start mb-3">
                      <div className="bg-white border p-3 rounded">
                        <i className="fas fa-spinner fa-spin me-2"></i>
                        El agente está pensando...
                      </div>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="alert alert-danger py-2" style={{ fontSize: '0.85rem' }}>
                    {error}
                  </div>
                )}

                <form onSubmit={enviarMensaje} className="mt-2">
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Escribe tu pregunta para el agente..."
                      value={mensaje}
                      onChange={(e) => setMensaje(e.target.value)}
                      disabled={cargando}
                      autoFocus
                    />
                    <button className="btn btn-primary" type="submit" disabled={cargando}>
                      {cargando ? (
                        <>
                          <i className="fas fa-spinner fa-spin me-1" /> Enviando
                        </>
                      ) : (
                        <>
                          <i className="fas fa-paper-plane me-1" /> Enviar
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AgenteInteligenteFloating;

