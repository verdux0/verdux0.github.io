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

// Un proyecto con "hidden": true se queda en los datos pero no aparece en ninguna vista (para recuperarlo, bórralo o pon false).
export const visibleProjects = (planet) => planet.projects.filter((p) => !p.hidden);

export const ageFrom = (birthYear, now = new Date()) => now.getFullYear() - birthYear;

// Los textos pendientes ("TODO: ...") no se publican en la lista: un campo que empieza por TODO se omite,
// y si el TODO va al final, se corta ahí.
export const clean = (s = '') => (/^\s*TODO\b/i.test(s) ? '' : String(s).split(/\s*TODO\b/i)[0].trim());

function renderProject(p) {
  const what = clean(p.what);
  const learned = clean(p.learned);
  const tech = (p.tech || []).map(esc).join(' · ');
  const l = projectLink(p);
  const title = l
    ? `<a href="${esc(l.href)}"${l.external ? ' target="_blank" rel="noopener"' : ''}>${esc(p.name)}</a>`
    : esc(p.name);
  const go = l ? `<span class="row-go" aria-hidden="true">${l.external ? '↗' : '→'}</span>` : '';
  return `
        <li class="row${l ? ' has-link' : ''}" id="proyecto-${esc(p.id)}">
          <div class="row-body">
            <h3>${title}</h3>
            ${what ? `<p class="row-what">${esc(what)}</p>` : ''}
            ${learned ? `<p class="row-learned"><span>Aprendí:</span> ${esc(learned)}</p>` : ''}
          </div>
          <p class="row-meta">${tech}${p.gallery?.length ? `${tech ? ' · ' : ''}${p.gallery.length} imágenes` : ''}</p>
          ${go}
        </li>`;
}

function renderPlanet(planet) {
  const projects = visibleProjects(planet).filter((p) => clean(p.name));
  const desc = clean(planet.description);
  return `
    <section class="planet-section" id="planeta-${esc(planet.id)}" style="--planet:${esc(planet.accent || planet.color)}">
      <header class="section-head">
        <h2>${esc(planet.name)}</h2>
        <span class="section-count">${projects.length || ''}</span>
      </header>
      ${desc ? `<p class="planet-desc">${esc(desc)}</p>` : ''}
      ${
        projects.length
          ? `<ul class="rows">${projects.map(renderProject).join('')}
      </ul>`
          : '<p class="empty">Próximamente.</p>'
      }
    </section>`;
}

export function renderList(data) {
  const { profile, planets } = data;
  const origin = clean(profile.origin);
  const tagline = clean(profile.tagline);
  return `
    <header class="list-header">
      <h1>${esc(profile.name)}</h1>
      <p class="list-meta">
        <span data-age="${esc(profile.birthYear)}">${ageFrom(profile.birthYear)} años</span>${origin ? ` · <span>${esc(origin)}</span>` : ''}${
          profile.github ? ` · <a href="${esc(profile.github)}" target="_blank" rel="noopener">GitHub</a>` : ''
        }
      </p>
      ${tagline ? `<p class="list-tagline">${esc(tagline)}</p>` : ''}
    </header>
    <nav class="list-nav" aria-label="Secciones"><ul>${planets
      .map((p) => `<li><a href="#planeta-${esc(p.id)}" style="--planet:${esc(p.accent || p.color)}">${esc(p.name)}</a></li>`)
      .join('')}</ul></nav>
    ${planets.map(renderPlanet).join('')}`;
}
