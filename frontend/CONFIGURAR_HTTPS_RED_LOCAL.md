# Configurar HTTPS para PWA en Red Local

## Problema

Cuando accedes a la aplicación por IP de red local (ej: `http://192.168.100.25:5173`), Chrome/Edge **requieren HTTPS** para que la PWA sea instalable. Esto es un requisito de seguridad de los navegadores.

## Soluciones

### Opción 1: Usar localhost (Más fácil para desarrollo)

Si estás desarrollando en la misma máquina, usa `localhost` en lugar de la IP:

```bash
# En lugar de: http://192.168.100.25:5173
# Usa: http://localhost:5173
```

**Ventajas:**
- ✅ No requiere configuración adicional
- ✅ Funciona inmediatamente
- ✅ PWA es instalable

**Desventajas:**
- ❌ No accesible desde otros dispositivos en la red

---

### Opción 2: Configurar HTTPS con certificado autofirmado

#### Paso 1: Generar certificado autofirmado

**En Windows (PowerShell como Administrador):**

```powershell
# Instalar OpenSSL si no lo tienes
# O usar el siguiente comando de PowerShell:

$cert = New-SelfSignedCertificate `
    -DnsName "192.168.100.25", "localhost" `
    -CertStoreLocation "cert:\LocalMachine\My" `
    -FriendlyName "PWA Dev Certificate" `
    -NotAfter (Get-Date).AddYears(1)

# Exportar certificado
$pwd = ConvertTo-SecureString -String "password123" -Force -AsPlainText
Export-PfxCertificate -Cert $cert -FilePath ".\cert.pfx" -Password $pwd

# Convertir a PEM (necesitarás OpenSSL)
# openssl pkcs12 -in cert.pfx -out cert.pem -nodes -passin pass:password123
# openssl pkcs12 -in cert.pfx -out key.pem -nodes -nocerts -passin pass:password123
```

**En Linux/Mac:**

```bash
# Generar certificado
openssl req -x509 -newkey rsa:4096 -nodes \
  -keyout key.pem \
  -out cert.pem \
  -days 365 \
  -subj "/CN=192.168.100.25"

# O con múltiples dominios/IPs
openssl req -x509 -newkey rsa:4096 -nodes \
  -keyout key.pem \
  -out cert.pem \
  -days 365 \
  -subj "/CN=192.168.100.25" \
  -addext "subjectAltName=IP:192.168.100.25,IP:127.0.0.1,DNS:localhost"
```

#### Paso 2: Configurar Vite para usar HTTPS

Edita `vite.config.js`:

```javascript
import fs from 'fs';

export default defineConfig({
  // ... otras configuraciones
  server: {
    host: '0.0.0.0', // Permitir acceso desde red local
    port: 5173,
    https: {
      key: fs.readFileSync('./key.pem'),
      cert: fs.readFileSync('./cert.pem')
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      }
    }
  }
});
```

#### Paso 3: Aceptar certificado en el navegador

1. Accede a `https://192.168.100.25:5173`
2. Verás una advertencia de seguridad (certificado autofirmado)
3. Haz clic en "Avanzado" → "Continuar al sitio"
4. El navegador recordará tu elección

**Ventajas:**
- ✅ PWA es instalable
- ✅ Accesible desde otros dispositivos en la red
- ✅ Funciona como producción

**Desventajas:**
- ⚠️ Requiere aceptar certificado en cada navegador/dispositivo
- ⚠️ Advertencia de seguridad (normal en desarrollo)

---

### Opción 3: Usar ngrok (Túnel HTTPS)

#### Paso 1: Instalar ngrok

```bash
# Descargar desde https://ngrok.com/download
# O con npm:
npm install -g ngrok
```

#### Paso 2: Crear túnel

```bash
# Iniciar túnel apuntando a tu servidor local
ngrok http 5173

# O con dominio personalizado (requiere cuenta ngrok)
ngrok http 5173 --domain=tu-dominio.ngrok.io
```

#### Paso 3: Usar la URL de ngrok

ngrok te dará una URL HTTPS como: `https://abc123.ngrok.io`

Accede a esa URL desde cualquier dispositivo.

**Ventajas:**
- ✅ HTTPS automático
- ✅ Accesible desde cualquier lugar (no solo red local)
- ✅ Fácil de configurar
- ✅ PWA es instalable

**Desventajas:**
- ⚠️ URL cambia en versión gratuita
- ⚠️ Límite de ancho de banda en versión gratuita
- ⚠️ Requiere conexión a internet

---

### Opción 4: Usar mkcert (Recomendado para desarrollo local)

`mkcert` genera certificados confiables localmente.

#### Paso 1: Instalar mkcert

**Windows (con Chocolatey):**
```powershell
choco install mkcert
```

**Linux:**
```bash
sudo apt install mkcert
```

**Mac:**
```bash
brew install mkcert
```

#### Paso 2: Configurar mkcert

```bash
# Instalar CA local
mkcert -install

# Generar certificado para tu IP
mkcert 192.168.100.25 localhost 127.0.0.1

# Esto crea:
# - 192.168.100.25+2.pem (certificado)
# - 192.168.100.25+2-key.pem (clave)
```

#### Paso 3: Configurar Vite

```javascript
import fs from 'fs';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    https: {
      key: fs.readFileSync('./192.168.100.25+2-key.pem'),
      cert: fs.readFileSync('./192.168.100.25+2.pem')
    }
  }
});
```

**Ventajas:**
- ✅ Certificado confiable (sin advertencias)
- ✅ Fácil de configurar
- ✅ PWA es instalable
- ✅ Funciona en todos los navegadores

**Desventajas:**
- ⚠️ Requiere instalar mkcert en cada máquina de desarrollo

---

## Verificar que PWA es instalable

Abre la consola del navegador y busca:

1. **Service Worker registrado:**
   ```
   ✅ Service Worker registrado: ServiceWorkerRegistration
   ```

2. **Manifest cargado:**
   - Abre DevTools → Application → Manifest
   - Debe mostrar el manifest sin errores

3. **Evento beforeinstallprompt:**
   - En la consola deberías ver: `🎉 Evento beforeinstallprompt detectado!`

4. **Botón de instalación:**
   - Debe aparecer el banner "Instalar Aplicación" en la página de login

---

## Solución Rápida para Pruebas

Si solo quieres probar la funcionalidad de instalación rápidamente:

1. **Usa localhost:**
   ```bash
   # En lugar de acceder por IP, usa:
   http://localhost:5173
   ```

2. **O configura un túnel ngrok:**
   ```bash
   ngrok http 5173
   # Usa la URL HTTPS que te da ngrok
   ```

---

## Notas Importantes

- **Producción:** Siempre usa HTTPS real con certificado válido (Let's Encrypt, etc.)
- **Desarrollo:** localhost funciona sin HTTPS
- **Red Local:** Requiere HTTPS para PWA instalable
- **iOS Safari:** Tiene requisitos adicionales (ver documentación de Apple)

---

## Troubleshooting

### El botón no aparece

1. Verifica en la consola los logs de `InstallPWAButton`
2. Verifica que el service worker esté registrado
3. Verifica que el manifest.json sea válido
4. Asegúrate de usar HTTPS (o localhost)

### Error de certificado

- Acepta el certificado autofirmado en el navegador
- O usa mkcert para certificados confiables

### Service Worker no se registra

- Verifica que estés usando HTTPS (o localhost)
- Limpia el cache del navegador
- Verifica la consola por errores
