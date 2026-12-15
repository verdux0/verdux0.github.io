import * as THREE from 'three';
import { clean, esc, projectLink } from '../listView.js';
import { PLANET_RADIUS } from '../three/Planet.js';

// Carteles de terminal antigua que flotan junto a cada edificio, unidos a él con una línea.
// Pequeños (solo el nombre) hasta que se toca el edificio; entonces el cartel se expande con toda la información.
// Son HTML real colocado encima del canvas en cada fotograma.

const GAP_X = 26; // separación horizontal entre el edificio y la esquina del cartel (px)
const GAP_Y = 22; // separación vertical
const MARGIN = 10; // margen con los bordes de la pantalla
const TOP_SAFE = 56; // deja libre el selector 3D/Lista
const ANCHOR_Y = 0.8; // altura (en el edificio) de la que sale la línea
const SVG_NS = 'http://www.w3.org/2000/svg';

const fileName = (p) => `${p.id}.txt`;

function miniHTML(p) {
  return `<p class="term-name"><span class="term-prompt">&gt;</span> ${esc(p.name)}<span class="term-cursor" aria-hidden="true"></span></p>
    <p class="term-what">${esc(clean(p.what))}</p>`;
}

function fullHTML(p) {
  const link = projectLink(p);
  const tech = (p.tech || []).map((t) => `<li>[${esc(t)}]</li>`).join('');
  return `
    <div class="term-bar">
      <span>${esc(fileName(p))}</span>
      <button type="button" class="term-close" aria-label="Cerrar">[x]</button>
    </div>
    <p class="term-cmd"><span class="term-prompt">$</span> cat ${esc(fileName(p))}</p>
    <h2 class="term-title" id="term-title-${esc(p.id)}">${esc(p.name)}</h2>
    <dl>
      ${clean(p.what) ? `<dt># qué es</dt><dd>${esc(clean(p.what))}</dd>` : ''}
      ${clean(p.learned) ? `<dt># qué aprendí</dt><dd>${esc(clean(p.learned))}</dd>` : ''}
    </dl>
    ${tech ? `<ul class="term-tech" aria-label="Tecnologías">${tech}</ul>` : ''}
    ${
      link
        ? `<a class="term-link" href="${esc(link.href)}"${link.external ? ' target="_blank" rel="noopener"' : ''}>&gt; ${esc(link.label)}</a>`
        : ''
    }
    <p class="term-cmd"><span class="term-prompt">$</span><span class="term-cursor" aria-hidden="true"></span></p>`;
}

export class ProjectLabels {
  constructor(stage, layer, { onPick, onClose } = {}) {
    this.stage = stage;
    this.layer = layer;
    this.onPick = onPick;
    this.onClose = onClose;
    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.classList.add('term-lines');
    this.svg.setAttribute('aria-hidden', 'true');
    layer.append(this.svg);
    this.items = [];
    this.open = null;
    this.planet = null;
    this.v = new THREE.Vector3();
    this.camDir = new THREE.Vector3();
    this.resizeObs = new ResizeObserver((entries) => {
      for (const e of entries) {
        const it = this.items.find((i) => i.el === e.target);
        if (it) [it.w, it.h] = [e.target.offsetWidth, e.target.offsetHeight];
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.open) this.close();
    });
  }

  get isOpen() {
    return !!this.open;
  }

  // Crea un cartel por edificio del planeta actual.
  setPlanet(planet) {
    this.close(false);
    for (const it of this.items) {
      this.resizeObs.unobserve(it.el);
      it.el.remove();
      it.line.remove();
      it.dot.remove();
    }
    this.planet = planet;
    this.items = planet.buildings.map((b) => {
      const p = b.userData.project;
      const el = document.createElement('div');
      el.className = 'term';
      el.innerHTML = miniHTML(p);
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.setAttribute('aria-label', `Abrir ${p.name}`);
      el.addEventListener('click', (e) => {
        if (e.target.closest('.term-close')) return this.close();
        if (this.open?.b !== b) this.onPick?.(b);
      });
      el.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && this.open?.b !== b) {
          e.preventDefault();
          this.onPick?.(b);
        }
      });
      const line = document.createElementNS(SVG_NS, 'line');
      const dot = document.createElementNS(SVG_NS, 'rect');
      dot.setAttribute('width', 5);
      dot.setAttribute('height', 5);
      this.svg.append(line, dot);
      this.layer.append(el);
      const it = { b, p, el, line, dot, w: 0, h: 0, side: 1 };
      this.resizeObs.observe(el);
      return it;
    });
  }

  // Expande el cartel de un edificio.
  expand(b) {
    const it = this.items.find((i) => i.b === b);
    if (!it || this.open === it) return;
    this.close(false);
    this.open = it;
    it.el.innerHTML = fullHTML(it.p);
    it.el.classList.add('open');
    it.el.setAttribute('role', 'dialog');
    it.el.setAttribute('aria-labelledby', `term-title-${it.p.id}`);
    it.el.removeAttribute('aria-label');
    it.el.removeAttribute('tabindex');
    document.body.classList.add('card-open');
    it.el.querySelector('.term-close').focus({ preventScroll: true });
  }

  close(notify = true) {
    const it = this.open;
    if (!it) return;
    this.open = null;
    it.el.classList.remove('open');
    it.el.innerHTML = miniHTML(it.p);
    it.el.setAttribute('role', 'button');
    it.el.setAttribute('aria-label', `Abrir ${it.p.name}`);
    it.el.removeAttribute('aria-labelledby');
    it.el.tabIndex = 0;
    document.body.classList.remove('card-open');
    if (notify) this.onClose?.();
  }

  update() {
    if (!this.planet) return;
    const cam = this.stage.camera;
    const W = this.stage.canvas.clientWidth;
    const H = this.stage.canvas.clientHeight;
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // Centro y radio del planeta en pantalla: el cartel abierto se coloca fuera del planeta.
    const center = this.v.copy(this.planet.group.position).project(cam);
    const cx = ((center.x + 1) / 2) * W;
    const cy = ((1 - center.y) / 2) * H;
    const edge = this.v.copy(this.planet.group.position).add(new THREE.Vector3(PLANET_RADIUS * 1.15, 0, 0)).project(cam);
    const rPx = ((edge.x + 1) / 2) * W - cx;
    const wide = cam.aspect >= 1;
    const placed = [];

    // Primero los que miran más a la cámara: si dos carteles chocan, gana el de delante.
    const rows = this.items.map((it) => {
      const worldDir = it.b.userData.dir.clone().applyQuaternion(this.planet.group.quaternion);
      this.camDir.copy(cam.position).sub(this.planet.group.position).normalize();
      const facing = worldDir.dot(this.camDir);
      const anchor = it.b.localToWorld(new THREE.Vector3(0, ANCHOR_Y, 0)).project(cam);
      return { it, facing, ax: ((anchor.x + 1) / 2) * W, ay: ((1 - anchor.y) / 2) * H };
    });
    rows.sort((a, b) => (b.it === this.open) - (a.it === this.open) || b.facing - a.facing);

    for (const { it, facing, ax, ay } of rows) {
      const isOpen = it === this.open;
      let show = isOpen || (!this.open && facing > 0.35 && this.planet.group.visible);
      const w = it.w;
      const h = it.h;

      // Lado: hacia fuera del planeta, con margen para no parpadear al girar.
      if (isOpen) it.side = wide ? 1 : ax >= W / 2 ? 1 : -1;
      else if (Math.abs(ax - cx) > 12) it.side = ax > cx ? 1 : -1;
      const side = it.side;

      // La esquina inferior más cercana al edificio queda unida a él con la línea.
      let left = side > 0 ? ax + GAP_X : ax - GAP_X - w;
      let top = ay - GAP_Y - h;
      if (isOpen && wide) {
        // Ordenador: a la derecha del planeta, a la altura del edificio.
        left = Math.max(left, cx + rPx + 16);
        top = ay - h * 0.55;
      } else if (isOpen) {
        // Móvil: encima del planeta.
        left = ax - w / 2;
        top = Math.min(top, cy - rPx - 16 - h);
      }
      let below = false;
      if (isOpen && top < TOP_SAFE && ay + GAP_Y + h <= H - MARGIN && !wide) {
        // No cabe encima: el cartel baja y la línea sale de su esquina superior.
        top = ay + GAP_Y;
        below = true;
      }
      left = Math.min(Math.max(left, MARGIN), W - MARGIN - w);
      top = Math.min(Math.max(top, isOpen ? TOP_SAFE : MARGIN), H - MARGIN - h);

      const rect = { l: left, t: top, r: left + w, b: top + h };
      if (show && !isOpen && placed.some((o) => rect.l < o.r && rect.r > o.l && rect.t < o.b && rect.b > o.t)) show = false;
      if (show) placed.push(rect);

      const cornerX = Math.abs(left - ax) <= Math.abs(left + w - ax) ? left : left + w;
      const cornerY = below ? top : top + h;
      it.el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      it.el.classList.toggle('shown', show);
      it.el.classList.toggle('below', below);
      it.el.dataset.side = side > 0 ? 'right' : 'left';
      it.el.inert = !show;
      it.line.setAttribute('x1', ax.toFixed(1));
      it.line.setAttribute('y1', ay.toFixed(1));
      it.line.setAttribute('x2', cornerX.toFixed(1));
      it.line.setAttribute('y2', cornerY.toFixed(1));
      it.dot.setAttribute('x', (ax - 2.5).toFixed(1));
      it.dot.setAttribute('y', (ay - 2.5).toFixed(1));
      it.line.classList.toggle('shown', show);
      it.dot.classList.toggle('shown', show);
    }
  }
}
