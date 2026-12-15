import './styles.css';
import data from '../data/portfolio.json';
import { ageFrom } from './listView.js';

// La lista ya viene escrita en el HTML (se genera al compilar). Solo actualizamos la edad.
document.querySelectorAll('[data-age]').forEach((el) => {
  el.textContent = `${ageFrom(Number(el.dataset.age))} años`;
});

const hasWebGL = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
})();

let universe = null;
const buttons = document.querySelectorAll('.view-toggle button');

async function setView(view) {
  if (view === '3d' && !hasWebGL) view = 'list';
  document.body.classList.toggle('view-3d', view === '3d');
  document.body.classList.toggle('view-list', view === 'list');
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  try {
    localStorage.setItem('view', view);
  } catch {} // sin almacenamiento (p. ej. modo privado): no pasa nada

  if (view === '3d') {
    // Three.js solo se descarga si se usa la vista 3D.
    if (!universe) {
      const { createUniverse } = await import('./three/universe.js');
      universe = createUniverse({
        data,
        canvas: document.getElementById('scene'),
        labelsEl: document.getElementById('labels'),
        titleEl: document.getElementById('planet-title'),
        hintEl: document.getElementById('hint'),
        prevBtn: document.getElementById('prev-planet'),
        nextBtn: document.getElementById('next-planet'),
      });
    }
    universe.start();
  } else {
    universe?.stop();
  }
}

buttons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

if (!hasWebGL) document.querySelector('[data-view="3d"]').disabled = true;
const saved = (() => {
  try {
    return localStorage.getItem('view');
  } catch {
    return null;
  }
})();
const initial = location.hash === '#lista' ? 'list' : saved || '3d';
setView(initial);
