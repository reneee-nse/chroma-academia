# Chroma Academia — sitio multipágina

Esta versión separa cada sección en un archivo HTML independiente:
- `index.html` — Inicio
- `cursos.html` — Cursos
- `horarios.html` — Horarios y precios
- `galeria.html` — Galería
- `inscripciones.html` — Inscripciones
- `contacto.html` — Contacto
- `admin/index.html` — pantalla de referencia del futuro panel

## Publicar en Cloudflare Pages
1. Descomprime este ZIP.
2. En Cloudflare Pages, crea un nuevo proyecto con **Upload your static files**.
3. Sube el contenido de esta carpeta, no el ZIP.
4. Verifica que `index.html` esté en la raíz.
5. Pulsa Deploy.

## Importante
El formulario es una demostración y no guarda ni envía datos. El panel de administración no tiene autenticación. Antes de utilizar estas funciones en producción, habrá que conectarlas a un backend seguro. Las imágenes son referencias temporales cargadas desde Unsplash.
