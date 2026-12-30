# VIGÍA, sitio corporativo

Sitio estático para GitHub Pages: https://estebangalvez.github.io/

No necesita compilación. Para verlo en local: `python -m http.server` dentro de esta carpeta y abrir http://localhost:8000.

| Archivo | Qué contiene |
|---|---|
| `index.html` | Todos los textos, servicios, precios y planes |
| `ley-karin/`, `ds-44/`, `matriz-iper/` | Guías para buscadores (estilos en `assets/css/guia.css`) |
| `assets/css/vigia.css` | Colores, tipografías y diseño |
| `assets/js/pagina.js` | Scroll, calculadora mensual (`MENSUAL`) y envío por WhatsApp o correo |
| `assets/js/medicion.js` | Eventos de visitas para GoatCounter, sin cookies. Sin cuenta configurada no mide nada |
| `assets/js/escena.js` | Las 360 láminas 3D y sus formas |
| `assets/video/` | Video corporativo en 1080p |

Al cambiar el precio de un servicio en `index.html`, actualiza el texto visible y su atributo `data-valor`.
