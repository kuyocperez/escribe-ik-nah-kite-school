# Fotografías de Ik Nah Kite School

Las fotografías oficiales del sitio se guardan en esta carpeta: `assets/photos/`.

## Cómo agregar una fotografía
1. Abre la carpeta `assets/photos` en GitHub.
2. Selecciona **Add file → Upload files** y sube una imagen optimizada en formato WebP.
3. Abre `assets/photos/gallery.json` y agrega un objeto al arreglo:
   `{"src":"assets/photos/nombre-de-foto.webp","alt":"Descripción real y breve de la fotografía"}`
4. Guarda los cambios en la rama `main` (o mediante una solicitud de cambios aprobada).

## Cómo quitar una fotografía de la galería
1. Elimina su entrada de `gallery.json`.
2. Si ya no se usa en ninguna otra sección, puedes eliminar también el archivo WebP de esta carpeta.
3. Guarda los cambios. La galería pública se actualizará con la siguiente publicación de Cloudflare Pages.

## Recomendaciones
- Usa WebP, nombres cortos y sin espacios.
- Optimiza las imágenes antes de subirlas; procura que cada archivo pese menos de 300 KB cuando la calidad lo permita.
- No subas datos personales ni fotografías sin autorización.
- La página conserva tres fotos de respaldo si el catálogo no puede cargarse.

**Importante:** esta galería se administra desde los archivos del repositorio. No es todavía un panel visual privado de carga desde la página; ese panel requeriría autenticación y una integración segura con GitHub.
