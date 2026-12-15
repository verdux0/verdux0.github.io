import * as THREE from 'three';
import { Stage } from './Stage.js';
import { Planet } from './Planet.js';
import { RotationControls } from './RotationControls.js';
import { NavArrows } from './NavArrows.js';
import { ProjectLabels } from '../ui/labels.js';

const SLIDE = 14; // distancia a la que se aparta un planeta al cambiar

// Vista 3D: escenario + planetas en fila (navegación lineal con flechas) + clic en edificios -> cartel.
export function createUniverse({ data, canvas, labelsEl, titleEl, hintEl, prevBtn, nextBtn }) {
  const stage = new Stage(canvas);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const planets = data.planets.map((p) => new Planet(p));
  planets.forEach((p, i) => {
    p.addTo(stage.scene);
    p.group.position.x = i * SLIDE;
    p.setOffset(i * SLIDE, 0);
  });
  let index = 0;
  let current = planets[0];

  const labels = new ProjectLabels(stage, labelsEl, {
    onPick: (b) => openProject(b),
    onClose: () => {
      current.select(null);
      current.setOffset(0, 0);
      controls.idleSpin = 0.08;
    },
  });

  function openProject(b) {
    hintEl.classList.add('gone');
    current.select(b);
    controls.idleSpin = 0;
    labels.expand(b);
    // Deja sitio al cartel abierto: el planeta se aparta a la izquierda (horizontal) o hacia abajo (vertical).
    const vertical = stage.camera.aspect < 1;
    current.setOffset(vertical ? 0 : -1.3, vertical ? -1.8 : 0);
  }

  const pickAt = (x, y) => {
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, stage.camera);
    return current.pick(raycaster);
  };

  const controls = new RotationControls(canvas, {
    onTap: (x, y) => {
      const b = pickAt(x, y);
      if (!b) return labels.close();
      openProject(b);
    },
    onHover: (x, y) => {
      const b = pickAt(x, y);
      current.setHovered(b);
      canvas.style.cursor = b ? 'pointer' : 'grab';
    },
  });
  canvas.addEventListener('pointerdown', () => current.cancelFocus());

  function goTo(i) {
    if (i < 0 || i >= planets.length) return;
    labels.close();
    current.setHovered(null);
    index = i;
    current = planets[i];
    labels.setPlanet(current);
    planets.forEach((p, j) => p.setOffset((j - i) * SLIDE, 0));
    controls.attach(current.group);
    titleEl.textContent = current.data.name;
    // El enlace recuerda el planeta (#planeta-arte), así "volver" desde una galería te deja donde estabas.
    history.replaceState(null, '', `#planeta-${current.data.id}`);
    // Las flechas solo aparecen si hay planeta en esa dirección.
    prevBtn.hidden = i === 0;
    nextBtn.hidden = i === planets.length - 1;
    prevBtn.setAttribute('aria-label', i > 0 ? `Ir a ${planets[i - 1].data.name}` : '');
    nextBtn.setAttribute('aria-label', i < planets.length - 1 ? `Ir a ${planets[i + 1].data.name}` : '');
  }

  prevBtn.addEventListener('click', () => goTo(index - 1));
  nextBtn.addEventListener('click', () => goTo(index + 1));
  window.addEventListener('keydown', (e) => {
    if (!stage.running || e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowLeft') goTo(index - 1);
    if (e.key === 'ArrowRight') goTo(index + 1);
  });

  const arrows = new NavArrows(stage, prevBtn, nextBtn);

  stage.onUpdate((dt) => {
    controls.update(dt);
    arrows.update(dt);
    planets.forEach((p) => {
      p.update(dt);
      // Solo se dibujan los planetas que están en pantalla o entrando.
      const visible = Math.abs(p.group.position.x) < SLIDE * 0.9;
      p.group.visible = p.atmosphere.visible = visible;
    });
    labels.update();
  });

  const fromHash = planets.findIndex((p) => location.hash === `#planeta-${p.data.id}`);
  if (fromHash > 0) planets.forEach((p, j) => p.group.position.setX((j - fromHash) * SLIDE));
  goTo(Math.max(fromHash, 0));

  return {
    get index() {
      return index;
    },
    goTo,
    start: () => {
      stage.resize();
      stage.start();
    },
    stop: () => {
      labels.close();
      stage.stop();
    },
  };
}
