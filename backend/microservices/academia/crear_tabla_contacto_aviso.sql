-- =====================================================
-- TABLA: contacto_aviso
-- Almacena los números de WhatsApp VERIFICADOS para avisos
-- Solo se guardan números que SÍ tienen WhatsApp activo
-- =====================================================

CREATE TABLE IF NOT EXISTS contacto_aviso (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estudiante_id INT NOT NULL,
  telefono VARCHAR(20) NOT NULL COMMENT 'Número de WhatsApp verificado (sin código país)',
  tipo_contacto ENUM('padre', 'madre', 'tutor', 'otro') DEFAULT 'padre' COMMENT 'Tipo de contacto',
  nombre_contacto VARCHAR(100) COMMENT 'Nombre del contacto',
  activo BOOLEAN DEFAULT TRUE COMMENT 'Si el número sigue activo',
  fecha_verificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Última vez que se verificó que funciona',
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_estudiante (estudiante_id),
  INDEX idx_activo (activo),
  INDEX idx_telefono (telefono),
  
  -- Evitar duplicados
  UNIQUE KEY uk_estudiante_telefono (estudiante_id, telefono),
  
  -- Foreign key
  FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Números de WhatsApp verificados para envío de avisos masivos';

-- Índice para búsquedas rápidas
CREATE INDEX idx_estudiante_activo ON contacto_aviso(estudiante_id, activo);
