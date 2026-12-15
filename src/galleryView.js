// Página de galería (una por edificio del planeta Arte). Función pura: datos -> documento HTML completo.
// Se genera al compilar como /galeria/<id>/index.html: HTML real, sin depender de JavaScript.
import { esc, visibleProjects } from './listView.js';

const STYLE = `
:root{color-scheme:dark;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#05060f;color:#e9ecff}
body{margin:0}a{color:#ffb3c7}
header{max-width:1200px;margin:0 auto;padding:24px 20px 8px}
.back{display:inline-block;border:1px solid rgba(255,179,199,.3);border-radius:999px;padding:4px 14px;text-decoration:none}
h1{margin:18px 0 4px;font-size:2rem}p{color:#9aa3c7;margin:0}
nav ul{list-style:none;padding:0;margin:16px 0 0;display:flex;flex-wrap:wrap;gap:8px}
nav a{font-size:.9rem;text-decoration:none;opacity:.7}nav a[aria-current]{opacity:1;font-weight:700;text-decoration:underline}
.grid{max-width:1200px;margin:0 auto;padding:16px 20px 60px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,42vw),1fr));gap:12px}
.grid a{display:block;border-radius:12px;overflow:hidden;background:#11142a}
.grid img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;display:block;transition:transform .3s}
.grid a:hover img{transform:scale(1.04)}
figure{margin:0}figcaption{padding:6px 10px;font-size:.85rem;color:#9aa3c7}
dialog{padding:0;border:0;background:transparent;max-width:96vw;max-height:96vh}
dialog::backdrop{background:rgba(0,0,0,.85)}
dialog img{max-width:96vw;max-height:88vh;display:block;border-radius:8px}
dialog p{text-align:center;padding:8px}
dialog button{position:fixed;top:12px;right:16px;font-size:2rem;background:none;border:0;color:#fff;cursor:pointer}
@media (prefers-reduced-motion:reduce){.grid img{transition:none}}`;

// Visor a pantalla completa: mejora opcional. Sin JavaScript, el enlace abre la imagen grande.
const SCRIPT = `
const d=document.querySelector('dialog'),img=d.querySelector('img'),cap=d.querySelector('p');
document.querySelectorAll('.grid a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();
img.src=a.href;img.alt=a.querySelector('img').alt;cap.textContent=a.dataset.title||'';d.showModal();}));
d.addEventListener('click',()=>d.close());`;

export function renderGallery(planet, project) {
  const siblings = visibleProjects(planet).filter((p) => p.gallery?.length);
  const items = project.gallery
    .map(
      (im) => `
    <figure><a href="${esc(im.src)}" data-title="${esc(im.title)}">
      <img src="${esc(im.thumb || im.src)}" alt="${esc(im.alt)}" width="${im.width || 1200}" height="${im.height || 900}" loading="lazy" decoding="async">
    </a>${im.title ? `<figcaption>${esc(im.title)}</figcaption>` : ''}</figure>`,
    )
    .join('');
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(project.name)} · ${esc(planet.name)} · verduxo</title>
<meta name="description" content="${esc(project.what)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${STYLE}</style>
</head>
<body>
<header>
  <a class="back" href="/#planeta-${esc(planet.id)}">← Volver al universo</a>
  <h1>${esc(project.name)}</h1>
  <p>${esc(project.what)}</p>
  <nav aria-label="Otras galerías"><ul>${siblings
    .map((p) => `<li><a href="/galeria/${esc(p.id)}/"${p.id === project.id ? ' aria-current="page"' : ''}>${esc(p.name)}</a></li>`)
    .join('')}</ul></nav>
</header>
<main class="grid">${items}
</main>
<dialog aria-label="Imagen ampliada"><button type="button" aria-label="Cerrar">×</button><img alt=""><p></p></dialog>
<script>${SCRIPT}</script>
</body>
</html>`;
}

// Todas las galerías del portfolio: [{ id, html }]
export const allGalleries = (data) =>
  data.planets.flatMap((planet) =>
    visibleProjects(planet).filter((p) => p.gallery?.length).map((p) => ({ id: p.id, html: renderGallery(planet, p) })),
  );
