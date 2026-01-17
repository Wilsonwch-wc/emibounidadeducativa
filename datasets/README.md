# 📊 Datasets para Entrenamiento del Agente Inteligente

Este directorio contiene los datasets estructurados utilizados para entrenar el agente inteligente del sistema de gestión educativa.

## 📁 Archivos Disponibles

### `dataset_reglamento_inscripcion.json`

Dataset completo del reglamento de inscripción con fragmentos, preguntas y respuestas esperadas.

**Contenido:**
- **14 fragmentos** del reglamento de inscripción
- **43 preguntas** con sus respuestas esperadas
- Metadatos completos (categorías, niveles educativos, etiquetas)

**Estructura del Dataset:**

```json
{
  "metadata": {
    "nombre": "...",
    "version": "1.0",
    "total_fragmentos": 14,
    "total_preguntas": 43,
    "categorias": [...]
  },
  "fragmentos": [
    {
      "id": "frag_001",
      "titulo": "...",
      "contenido": "...",
      "categoria": "...",
      "nivel_educativo": "...",
      "etiquetas": [...],
      "preguntas": [
        {
          "id": "preg_001",
          "pregunta": "...",
          "respuesta_esperada": "...",
          "tipo_usuario": "...",
          "dificultad": "..."
        }
      ]
    }
  ]
}
```

## 📋 Categorías Incluidas

El dataset cubre las siguientes categorías:

1. **disposiciones_generales** - Información general sobre la institución
2. **niveles_educativos** - Niveles ofrecidos (Inicial, Primaria, Secundaria)
3. **turnos_horarios** - Turnos mañana/tarde y horarios
4. **fechas_calendario** - Fechas de inicio, trimestres, vacaciones
5. **requisitos_documentos** - Documentos necesarios para inscripción
6. **proceso_inscripcion** - Pasos del proceso de inscripción
7. **pagos_aranceles** - Información sobre pagos y aranceles
8. **uniforme** - Especificaciones del uniforme oficial
9. **materiales_utiles** - Lista de materiales escolares
10. **actividades_extracurriculares** - Actividades opcionales
11. **servicios_adicionales** - Transporte, almuerzo, etc.
12. **reinscripcion** - Proceso de reinscripción
13. **transferencias** - Cambios y transferencias

## 🎯 Uso del Dataset

### Para Entrenamiento del Agente

Este dataset se utiliza para:

1. **Entrenar la clasificación de consultas**: Identificar qué tipo de pregunta requiere qué tipo de respuesta
2. **Entrenar la recuperación de información (RAG)**: Encontrar fragmentos relevantes del reglamento
3. **Validar respuestas**: Comparar respuestas generadas con respuestas esperadas
4. **Mejorar precisión**: Identificar áreas donde el agente necesita mejoras

### Ejemplo de Uso

```javascript
const dataset = require('./dataset_reglamento_inscripcion.json');

// Obtener todos los fragmentos de una categoría
const fragmentosRequisitos = dataset.fragmentos.filter(
  f => f.categoria === 'requisitos_documentos'
);

// Obtener todas las preguntas de un nivel educativo
const preguntasPrimaria = dataset.fragmentos
  .filter(f => f.nivel_educativo === 'primaria')
  .flatMap(f => f.preguntas);

// Buscar fragmentos por etiqueta
const fragmentosEdad = dataset.fragmentos.filter(
  f => f.etiquetas.includes('edad')
);
```

## 📊 Estadísticas del Dataset

- **Total de fragmentos**: 14
- **Total de preguntas**: 43
- **Niveles educativos cubiertos**: Inicial, Primaria, Secundaria, Todos
- **Tipos de usuario**: Padre, General, Administrador
- **Niveles de dificultad**: Baja, Media, Alta

## 🔄 Actualización del Dataset

Para agregar nuevos fragmentos o preguntas:

1. Agregar un nuevo objeto al array `fragmentos`
2. Incluir al menos una pregunta con su respuesta esperada
3. Actualizar los metadatos (`total_fragmentos`, `total_preguntas`)
4. Validar el formato JSON

## 📝 Formato de Fragmentos

Cada fragmento debe incluir:

- **id**: Identificador único (ej: "frag_001")
- **titulo**: Título descriptivo del fragmento
- **contenido**: Texto completo del fragmento (máximo ~800 caracteres)
- **categoria**: Una de las categorías listadas arriba
- **nivel_educativo**: "inicial", "primaria", "secundaria", o "todos"
- **etiquetas**: Array de palabras clave relevantes
- **preguntas**: Array de objetos pregunta-respuesta

## 📝 Formato de Preguntas

Cada pregunta debe incluir:

- **id**: Identificador único (ej: "preg_001")
- **pregunta**: Texto de la pregunta
- **respuesta_esperada**: Respuesta completa esperada
- **tipo_usuario**: "padre", "general", o "administrador"
- **dificultad**: "baja", "media", o "alta"

## 🎓 Próximos Datasets

Se planea crear datasets adicionales para:

- Reglamento de Becas
- Reglamento de Pagos
- Políticas de Convivencia
- Procesos Académicos

---

*Última actualización: 2026-01-08*

