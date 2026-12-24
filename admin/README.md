# Panel privado de Ik Nah Kite School

El panel se publica en `/admin/`. Usa Pages Functions para autenticar y escribir únicamente en el repositorio `kuyocperez/escribe-ik-nah-kite-school`, rama `main`. El token de GitHub nunca se envía al navegador.

## Secretos requeridos en Cloudflare Pages (Production)

- `ADMIN_PASSWORD`: contraseña privada del panel (usa al menos 16 caracteres).
- `SESSION_SECRET`: clave aleatoria de al menos 32 caracteres para firmar sesiones.
- `GITHUB_TOKEN`: Fine-grained personal access token limitado a este repositorio, con permiso **Contents: Read and write**. No necesita permisos de Actions, administración ni otros repositorios.

Configurar estos valores en Settings → Environment variables → Production → Encrypt. No guardarlos en GitHub ni en archivos del sitio. Después de añadirlos, volver a desplegar para que estén disponibles en Pages Functions.

El panel permite ordenar y describir la galería, subir imágenes WebP optimizadas desde el teléfono, quitar fotografías de la galería (las originales se conservan en el repositorio), editar textos con atributos bilingües `data-es`/`data-en` y actualizar metadatos SEO/contacto.
