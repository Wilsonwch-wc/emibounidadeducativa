import React, { useState, useEffect, useRef } from 'react';
import './AgenteInteligenteFloating.css';

const STORAGE_KEY = 'ai_admin_chat_history';

// Acciones rápidas según rol del usuario
const getQuickActions = (userRole) => {
  const commonActions = [
    { icon: 'fa-question-circle', text: '¿Qué puedes hacer?', query: 'ayuda' },
    { icon: 'fa-calendar', text: 'Inicio de clases', query: '¿Cuándo inician las clases?' },
  ];

  if (userRole === 'Administrador' || userRole === 'Director') {
    return [
      ...commonActions,
      { icon: 'fa-users', text: 'Total estudiantes', query: '¿Cuántos estudiantes hay inscritos?' },
      { icon: 'fa-exclamation-triangle', text: 'Estudiantes en mora', query: '¿Quiénes tienen deuda?' },
      { icon: 'fa-chart-bar', text: 'Recaudación del mes', query: '¿Cuánto se ha recaudado este mes?' },
    ];
  } else if (userRole === 'Secretaria') {
    return [
      ...commonActions,
      { icon: 'fa-users', text: 'Estudiantes inscritos', query: '¿Cuántos estudiantes hay?' },
      { icon: 'fa-file-alt', text: 'Requisitos inscripción', query: '¿Cuáles son los requisitos para inscribir?' },
    ];
  } else if (userRole === 'Cajero') {
    return [
      ...commonActions,
      { icon: 'fa-money-bill', text: 'Pagos pendientes', query: '¿Quiénes tienen pagos pendientes?' },
      { icon: 'fa-receipt', text: 'Consultar por nombre', query: 'Quiero consultar pagos de un estudiante' },
    ];
  }

  return commonActions;
};

// Formatear texto con markdown básico
const formatMessage = (text) => {
  if (!text) return '';

  // Convertir **texto** a <strong>
  let formatted = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Convertir *texto* a bullet points si está al inicio de línea
  formatted = formatted.replace(/^\* /gm, '• ');

  // Convertir saltos de línea
  formatted = formatted.replace(/\n/g, '<br/>');

  return formatted;
};

function AgenteInteligenteFloating() {
  const [isOpen, setIsOpen] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [conversacion, setConversacion] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [userRole, setUserRole] = useState('');
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);

  // Cargar historial y obtener rol del usuario
  useEffect(() => {
    // Cargar historial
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

    // Obtener rol del usuario del token
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserRole(payload.rol || '');
      }
    } catch (e) {
      console.error('Error al obtener rol:', e);
    }
  }, []);

  // Guardar historial
  useEffect(() => {
    if (conversacion.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversacion));
    }
  }, [conversacion]);

  // Auto-scroll
  useEffect(() => {
    if (chatContainerRef.current && isOpen) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversacion, cargando, isOpen]);

  // Focus en input al abrir
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isOpen]);

  const limpiarHistorial = () => {
    if (window.confirm('¿Limpiar el historial de conversación?')) {
      setConversacion([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const handleQuickAction = (query) => {
    setMensaje(query);
    // Auto-enviar
    enviarMensajeDirecto(query);
  };

  const enviarMensajeDirecto = async (texto) => {
    setError('');
    if (!texto.trim()) return;

    const nuevoHistorial = [
      ...conversacion,
      { autor: 'user', texto: texto.trim(), timestamp: new Date().toISOString() },
    ];
    setConversacion(nuevoHistorial);
    setMensaje('');
    setCargando(true);

    try {
      const token = localStorage.getItem('token');
      // Usar variable de entorno o fallback
      const baseUrl = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3001`;
      const resp = await fetch(`${baseUrl}/api/ai-admin/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mensaje: texto.trim() }),
      });

      if (!resp.ok) {
        throw new Error('Error al comunicarse con el agente');
      }

      const data = await resp.json();

      setConversacion((prev) => [
        ...prev,
        {
          autor: 'assistant',
          texto: data.respuesta || 'Sin respuesta del agente.',
          timestamp: new Date().toISOString(),
          herramienta: data.herramienta,
          tiempo: data.tiempo_ms
        },
      ]);
    } catch (err) {
      console.error(err);
      setError('No se pudo conectar con el agente. Verifica tu conexión.');
    } finally {
      setCargando(false);
    }
  };

  const enviarMensaje = async (e) => {
    e.preventDefault();
    await enviarMensajeDirecto(mensaje);
  };

  const quickActions = getQuickActions(userRole);

  return (
    <>
      {/* Botón flotante */}
      <button
        className="ai-floating-button"
        onClick={() => setIsOpen(true)}
        title="Abrir Agente Inteligente"
      >
        <i className="fas fa-robot"></i>
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="ai-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setIsOpen(false)}>
          <div className="ai-modal-container" onClick={(e) => e.stopPropagation()}>

            {/* Header */}
            <div className="ai-modal-header">
              <div className="ai-header-info">
                <i className="fas fa-robot"></i>
                <h5>Asistente Inteligente</h5>
              </div>
              <div className="ai-header-actions">
                <span className="ai-badge">
                  <i className="fas fa-bolt"></i> IA
                </span>
                {conversacion.length > 0 && (
                  <button className="ai-btn-icon" onClick={limpiarHistorial} title="Limpiar historial">
                    <i className="fas fa-trash-alt"></i>
                  </button>
                )}
                <button className="ai-btn-icon" onClick={() => setIsOpen(false)} title="Cerrar">
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="ai-modal-body">
              <div ref={chatContainerRef} className="ai-chat-container">
                {conversacion.length === 0 ? (
                  <div className="ai-empty-state">
                    <i className="fas fa-comments"></i>
                    <p><strong>¡Hola! Soy el asistente de la Unidad Educativa</strong></p>
                    <p>Pregúntame sobre inscripciones, pagos, requisitos, horarios, becas y más.</p>
                    <p style={{ fontSize: '0.85rem', marginTop: '12px' }}>
                      <i className="fas fa-lightbulb"></i> Usa los botones de abajo para consultas rápidas
                    </p>
                  </div>
                ) : (
                  conversacion.map((msg, idx) => (
                    <div key={idx} className={`ai-message ${msg.autor === 'user' ? 'user' : 'assistant'}`}>
                      <div className="ai-message-bubble">
                        <div className="ai-message-header">
                          <i className={msg.autor === 'user' ? 'fas fa-user' : 'fas fa-robot'}></i>
                          <span>{msg.autor === 'user' ? 'Tú' : 'Asistente'}</span>
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {msg.tiempo && <span style={{ marginLeft: '8px', opacity: 0.6 }}>({msg.tiempo}ms)</span>}
                        </div>
                        <div
                          className="ai-message-content"
                          dangerouslySetInnerHTML={{ __html: formatMessage(msg.texto) }}
                        />
                      </div>
                    </div>
                  ))
                )}

                {cargando && (
                  <div className="ai-typing-indicator">
                    <div className="ai-typing-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                    <span className="ai-typing-text">Pensando...</span>
                  </div>
                )}
              </div>

              {error && (
                <div className="ai-error">
                  <i className="fas fa-exclamation-circle"></i>
                  {error}
                </div>
              )}

              {/* Acciones rápidas */}
              {conversacion.length === 0 && (
                <div className="ai-quick-actions">
                  {quickActions.map((action, idx) => (
                    <button
                      key={idx}
                      className="ai-quick-btn"
                      onClick={() => handleQuickAction(action.query)}
                      disabled={cargando}
                    >
                      <i className={`fas ${action.icon}`}></i>
                      {action.text}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="ai-input-area">
                <form onSubmit={enviarMensaje} className="ai-input-wrapper">
                  <input
                    ref={inputRef}
                    type="text"
                    className="ai-input"
                    placeholder="Escribe tu pregunta..."
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    disabled={cargando}
                  />
                  <button
                    type="submit"
                    className="ai-send-btn"
                    disabled={cargando || !mensaje.trim()}
                  >
                    {cargando ? (
                      <i className="fas fa-spinner fa-spin"></i>
                    ) : (
                      <i className="fas fa-paper-plane"></i>
                    )}
                  </button>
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
