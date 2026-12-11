// Vista lista: HTML real generado desde los datos.
// Es una función pura (datos -> texto HTML) para poder usarla en dos sitios:
// al compilar (se escribe dentro de index.html, bueno para SEO) y en el navegador.

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Enlace de un proyecto: su URL, o su página de galería si la tiene.
export const projectLink = (p) =>
  p.gallery?.length ? { href: `/galeria/${p.id}/`, label: `Ver galería (${p.gallery.length})`, external: false }
  : p.url ? { href: p.url, label: 'Ver proyecto', external: true }
  : null;

export const ageFrom = (birthYear, now = new Date()) => now.getFullYear() - birthYear;

function renderProject(p) {
  const tech = (p.tech || []).map((t) => `<li>${esc(t)}</li>`).join('');
  const techList = tech ? `<ul class="tech" aria-label="Tecnologías">${tech}</ul>` : '';
  const l = projectLink(p);
  const link = l
    ? `<a class="project-link" href="${esc(l.href)}"${l.external ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a>`
    : '';
  return `
      <article class="project" id="proyecto-${esc(p.id)}">
        <h3>${esc(p.name)}</h3>
        <dl>
          <dt>Qué es</dt><dd>${esc(p.what)}</dd>
          <dt>Qué aprendí</dt><dd>${esc(p.learned)}</dd>
        </dl>
        ${techList}
        ${link}
      </article>`;
}

function renderPlanet(planet) {
  return `
    <section class="planet-section" id="planeta-${esc(planet.id)}" style="--planet:${esc(planet.color)}">
      <h2>${esc(planet.name)}</h2>
      <p class="planet-desc">${esc(planet.description)}</p>
      <div class="projects">${planet.projects.map(renderProject).join('')}
      </div>
    </section>`;
}

export function renderList(data) {
  const { profile, planets } = data;
  return `
    <header class="list-header">
      <h1>${esc(profile.name)}</h1>
      <p class="list-meta">
        <span data-age="${esc(profile.birthYear)}">${ageFrom(profile.birthYear)} años</span> ·
        <span>${esc(profile.origin)}</span>
      </p>
      <p>${esc(profile.tagline)}</p>
      <nav aria-label="Planetas"><ul>${planets
        .map((p) => `<li><a href="#planeta-${esc(p.id)}">${esc(p.name)}</a></li>`)
        .join('')}</ul></nav>
    </header>
    ${planets.map(renderPlanet).join('')}`;
}
