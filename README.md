# 🖤 GarynFurf Studio — Escaparate Público & Portal Privado de Clientes (Repo 1)

**Proyecto:** `PRY-IA-TECH-002_GarynFurf` (`AI-PEPITO · ECO-TECH`)  
**Identidad Visual:** *Scarlett · Rocker · Magia · Caligrafitti · 国画 (Guóhuà) · 凤凰 / 朱雀 (Fénix Escarlata)*

## Estructura del Repositorio

```text
garynfurf-studio/
├── index.html               # Escaparate público (Galería, Tarifas claras, Reglas y Agenda en vivo)
├── clientes.html            # Portal privado de clientes (Login SHA-256, Apartados, Reprogramar >=48h / Cancelar)
├── config.js                # Único archivo a editar (API_URL /exec, WhatsApp, Redes y Galería)
├── css/
│   └── garynfurf-theme.css  # Design System oficial compartido
├── js/
│   ├── studio.js            # Consumo GET ?action=public (sanitizado) + enlaces WhatsApp
│   └── clientes.js          # Autenticación POST + manejo aislado de sesiones del cliente
└── assets/
    └── galeria/             # Sube aquí tus fotos (.jpg/.webp) y referéncialas en config.js
```

## Publicación en GitHub Pages (4 pasos)

1. Crea un repositorio público nuevo en GitHub llamado **`garynfurf-studio`**.
2. Edita **`config.js`**:
   - Pega tu URL `/exec` de Google Apps Script (`Codigo.gs v2.2.1`) en `API_URL`.
   - Coloca tu número de WhatsApp (`521...`) en `WHATSAPP_PHONE` y tus redes en `SOCIAL`.
3. Sube todos los archivos de esta carpeta a la rama `main`.
4. En GitHub ve a **Settings > Pages > Build and deployment > Source: Deploy from a branch (`main` / `/root`)** y guarda. En ~1 minuto tendrás tu sitio publicado en `https://<tu-usuario>.github.io/garynfurf-studio/`.

## Seguridad
- Ninguna contraseña, dato de cliente o nota privada vive en este repositorio.
- La vista pública consume únicamente `?action=public` (campos marcados `Público` / `Sanitizado` en `SYS_Diccionario_Datos`).
- El Portal de Clientes valida credenciales SHA-256 en el servidor de Apps Script y restringe cada sesión estrictamente a su `ID_Cliente_FK`.
