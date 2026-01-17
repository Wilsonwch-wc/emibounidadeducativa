# Flujo Operación Offline - Mermaid

```mermaid
flowchart TD
    A[Usuario registra pago/estudiante] --> B{¿Hay Internet?}
    
    B -->|Sí| C[Enviar al Backend]
    B -->|No| D[💾 Guardar localmente<br/>en IndexedDB]
    
    C --> E{¿Backend OK?}
    E -->|Sí| F[✅ Éxito]
    E -->|No| D
    
    D --> G[📱 Mensaje: 'Guardado offline<br/>Se sincronizará automáticamente']
    G --> H[Usuario sigue trabajando]
    
    H --> I{¿Vuelve Internet?}
    I -->|No| H
    I -->|Sí| J[🔄 Sincronizar automáticamente]
    
    J --> K[Enviar operaciones pendientes<br/>al Backend una por una]
    K --> L{¿Backend OK?}
    
    L -->|Sí| M[✅ Eliminar de IndexedDB]
    L -->|No| N[⚠️ Mantener para<br/>reintentar después]
    
    M --> O{¿Hay más<br/>pendientes?}
    N --> O
    
    O -->|Sí| K
    O -->|No| P[✅ Todo sincronizado]
    
    style A fill:#e1f5ff
    style F fill:#d4edda
    style D fill:#fff3cd
    style G fill:#fff3cd
    style J fill:#cfe2ff
    style M fill:#d4edda
    style P fill:#d4edda
```
