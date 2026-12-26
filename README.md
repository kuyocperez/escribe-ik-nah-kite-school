# Ik Nah Kite School — El Cuyo, Yucatán

Sitio web estático bilingüe (español / inglés), adaptable a móvil, con cursos de kitesurf y wing foil, precios, galería, escuela móvil, preguntas frecuentes y contacto por WhatsApp.

## Archivos del sitio
- `index.html`: página principal.
- `imagenes/originales/kite-real-el-cuyo.webp`: fotografía original para la portada y secciones de clases.
- `imagenes/originales/atardecer-real-el-cuyo.webp`: fotografía original para galería y secciones interiores.

Las imágenes se sirven desde rutas relativas dentro del repositorio. El WhatsApp de contacto está configurado en el código de la página.

## Publicar en Render
Crear un servicio **Static Site** conectado a este repositorio:
- Branch: `main`
- Root Directory: dejar vacío
- Build Command: dejar vacío (no requiere compilación)
- Publish Directory: `.`

Render publicará el contenido de la raíz y asignará una dirección `.onrender.com`. Los cambios futuros en `main` se publicarán automáticamente.

## Mantenimiento
Editar textos y estilos directamente en `index.html`. Mantener la carpeta `imagenes/originales/` junto al archivo principal.


## Vista previa
Los cambios visuales de revisión se publican en la rama `preview/fotos-originales-memo`; no afectan producción.
