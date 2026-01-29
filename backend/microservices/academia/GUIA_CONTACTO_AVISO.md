# Guía - Tabla contacto_aviso

## 🎯 Propósito

Almacenar **SOLO los números de WhatsApp que funcionan** para cada estudiante, evitando intentos fallidos en envíos masivos.

---

## 📊 Estructura de la Tabla

```sql
contacto_aviso (
  id INT PRIMARY KEY,
  estudiante_id INT,           -- FK a estudiantes
  telefono VARCHAR(20),         -- Número verificado (sin 591)
  tipo_contacto ENUM,           -- 'padre', 'madre', 'tutor', 'otro'
  nombre_contacto VARCHAR(100), -- Ej: "Juan Pérez"
  activo BOOLEAN,               -- Si sigue funcionando
  fecha_verificacion TIMESTAMP  -- Última verificación
)
```

---

## 🔧 Cómo Usar

### 1. Crear la tabla

```bash
# Ejecutar el script SQL
mysql -u root -p"root" emi < backend/microservices/academia/crear_tabla_contacto_aviso.sql
```

### 2. Poblar con datos iniciales

Puedes agregar contactos manualmente o mediante script:

```sql
-- Ejemplo: Agregar contacto verificado
INSERT INTO contacto_aviso (estudiante_id, telefono, tipo_contacto, nombre_contacto)
VALUES (1, '67958901', 'padre', 'Wilsonn López');

-- O desde los datos existentes
INSERT INTO contacto_aviso (estudiante_id, telefono, tipo_contacto, nombre_contacto)
SELECT 
  id,
  telefono_domicilio_padre,
  'padre',
  CONCAT(COALESCE(nombre_padre, 'Sr.'), ' ', COALESCE(apellido_padre, ''))
FROM estudiantes
WHERE telefono_domicilio_padre IS NOT NULL
  AND telefono_domicilio_padre != '';
```

### 3. Verificar automáticamente

Cuando envías un aviso y un número funciona, se puede auto-actualizar:

```javascript
// Después de enviar exitosamente
await pool.query(`
  INSERT INTO contacto_aviso (estudiante_id, telefono, tipo_contacto, nombre_contacto)
  VALUES (?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE 
    fecha_verificacion = NOW(),
    activo = TRUE
`, [estudianteId, telefono, 'padre', nombrePadre]);
```

---

## 📝 Ventajas

| Antes | Ahora |
|-------|-------|
| Intenta 6+ números por estudiante | Solo números verificados |
| Muchos fallos "no tiene WhatsApp" | Solo números que funcionan |
| Lento (muchos intentos fallidos) | Rápido (directo a números válidos) |
| Logs llenos de errores | Logs limpios |

---

## 🔄 Mantenimiento

### Marcar número como inactivo

Si un número deja de funcionar:

```sql
UPDATE contacto_aviso 
SET activo = FALSE 
WHERE telefono = '67958901';
```

### Actualizar número

Si cambia el teléfono de un padre:

```sql
UPDATE contacto_aviso 
SET telefono = '78645830',
    fecha_verificacion = NOW()
WHERE estudiante_id = 1 AND tipo_contacto = 'padre';
```

---

## ⚠️ Importante

1. **Solo números sin código país**: Guarda "67958901" NO "59167958901"
2. **Verificación**: Solo agrega números que has verificado que funcionan
3. **Actualización**: Marca como inactivo si un número deja de funcionar
4. **Un estudiante puede tener múltiples contactos**: Padre, madre, tutor, etc.

---

## 🚀 Próximos Pasos

1. **Ejecutar script** para crear tabla
2. **Poblar** con números conocidos que funcionan
3. **Probar** envío masivo (será mucho más rápido)
4. **Mantener** actualizada la tabla
