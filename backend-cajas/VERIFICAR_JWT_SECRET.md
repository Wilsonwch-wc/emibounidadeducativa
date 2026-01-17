# Verificación de JWT_SECRET

## IMPORTANTE: Ambos backends deben usar el MISMO JWT_SECRET

Para que los tokens funcionen entre ambos backends, ambos deben tener el mismo `JWT_SECRET` en sus archivos `.env`.

### Verificar configuración:

1. **Backend Principal** (`backend/.env`):
   ```
   JWT_SECRET=tu_clave_secreta_super_segura_2024
   ```

2. **Backend Cajas** (`backend-cajas/.env`):
   ```
   JWT_SECRET=tu_clave_secreta_super_segura_2024
   ```

### Si los JWT_SECRET son diferentes:

Los tokens generados en un backend NO funcionarán en el otro, causando el error "Token inválido".

### Solución:

Asegúrate de que ambos archivos `.env` tengan exactamente el mismo valor para `JWT_SECRET`.

