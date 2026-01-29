# Ejemplos de Uso - Envío Masivo

## ✅ Casos Soportados

### 1. Aviso General (Todos los Niveles)

```
Admin: "Envía un mensaje a todos los padres que mañana no hay clases"
Admin: "Notifica a todos que la reunión es el viernes"
Admin: "Aviso general: suspensión de clases el lunes"
```

**Resultado**: Envía a TODOS los niveles educativos

---

### 2. Un Nivel Específico

```
Admin: "Envía un mensaje a los padres de PRIMER NIVEL que mañana no hay clases"
Admin: "Notifica al SEGUNDO NIVEL que hay reunión"
```

**Resultado**: Solo padres del nivel especificado

---

### 3. Múltiples Niveles Específicos

```
Admin: "Envía un mensaje a PRIMER NIVEL y SEGUNDO NIVEL que mañana no hay clases"
Admin: "Notifica a PRIMER NIVEL, SEGUNDO NIVEL y TERCER NIVEL que hay actividad"
```

**Resultado**: Solo padres de los niveles mencionados

---

## 🔍 Detección Inteligente

| Comando | Niveles Detectados | Tipo |
|---------|-------------------|------|
| "a todos los padres" | TODOS | General |
| "todos los niveles" | TODOS | General |
| "PRIMER NIVEL" | [PRIMER NIVEL] | Específico |
| "PRIMER NIVEL y SEGUNDO NIVEL" | [PRIMER, SEGUNDO] | Múltiple |
| "primer nivel, segundo nivel y tercer nivel" | [PRIMER, SEGUNDO, TERCER] | Múltiple |

---

## 📝 Formato de Mensaje

### General (Todos)
```
Hola Sr. Juan Pérez, quería informarle que mañana no hay clases. 
Estudiante: María Pérez (PRIMER NIVEL). 
Muchas gracias. Atentamente, la Unidad Educativa.
```

### Específico
```
Hola Sra. Ana López, quería informarle que mañana no hay clases. 
Estudiante: Carlos López (SEGUNDO NIVEL). 
Muchas gracias. Atentamente, la Unidad Educativa.
```

