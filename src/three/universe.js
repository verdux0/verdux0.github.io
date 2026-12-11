import * as THREE from 'three';
import { Stage } from './Stage.js';
import { Planet } from './Planet.js';
import { RotationControls } from './RotationControls.js';
import { Card } from '../ui/card.js';

// Monta la vista 3D: escenario + planeta actual + giro + clic en edificios -> cartel.
// MVP: un solo planeta. Las flechas entre planetas y la galaxia vendrán después reutilizando Planet.
export function createUniverse({ data, canvas, cardEl, titleEl, hintEl }) {
  const stage = new Stage(canvas);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const planet = new Planet(data.planets[0]);
  planet.addTo(stage.scene);
  titleEl.textContent = planet.data.name;

  const card = new Card(cardEl, {
    onClose: () => {
      planet.select(null);
      planet.setOffset(0, 0);
      controls.idleSpin = 0.08;
    },
  });

  const pickAt = (x, y) => {
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, stage.camera);
    return planet.pick(raycaster);
  };

  const controls = new RotationControls(canvas, {
    onTap: (x, y) => {
      const b = pickAt(x, y);
      if (!b) return card.close();
      hintEl.classList.add('gone');
      planet.select(b);
      controls.idleSpin = 0;
      card.open(b.userData.project);
      // Deja sitio al cartel: a la derecha en horizontal, abajo en vertical (mismo criterio que el CSS).
      const vertical = matchMedia('(max-width: 700px), (orientation: portrait)').matches;
      planet.setOffset(vertical ? 0 : -1.4, vertical ? 1.1 : 0);
    },
    onHover: (x, y) => {
      const b = pickAt(x, y);
      planet.setHovered(b);
      canvas.style.cursor = b ? 'pointer' : 'grab';
    },
  });
  controls.attach(planet.group);
  canvas.addEventListener('pointerdown', () => planet.cancelFocus());

  stage.onUpdate((dt) => {
    controls.update(dt);
    planet.update(dt);
  });

  return {
    start: () => {
      stage.resize();
      stage.start();
    },
    stop: () => {
      card.close();
      stage.stop();
    },
  };
}
