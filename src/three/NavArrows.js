import * as THREE from 'three';

// Flechas 3D amarillas para cambiar de planeta.
// Los clics y el teclado los recogen botones HTML reales (accesibles) que se colocan encima de cada flecha en cada fotograma.
const YELLOW = '#ffd400';
const SIDE_GAP = 3.5; // distancia al centro del planeta en ordenador
const BELOW = -3.3; // altura en pantalla vertical (debajo del planeta)

function makeArrow() {
  const mat = new THREE.MeshStandardMaterial({ color: YELLOW, flatShading: true, roughness: 0.5, emissive: '#8a6400' });
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.2), mat);
  shaft.position.x = -0.15;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 4), mat);
  head.rotation.z = -Math.PI / 2; // la punta mira a +X
  head.rotation.x = Math.PI / 4;
  head.position.x = 0.28;
  g.add(shaft, head);
  return g;
}

export class NavArrows {
  constructor(stage, prevBtn, nextBtn) {
    this.stage = stage;
    this.group = new THREE.Group();
    this.prev = makeArrow();
    this.prev.rotation.y = Math.PI; // apunta a la izquierda
    this.next = makeArrow();
    this.group.add(this.prev, this.next);
    stage.scene.add(this.group);
    this.items = [
      { mesh: this.prev, btn: prevBtn, dir: -1, hover: false },
      { mesh: this.next, btn: nextBtn, dir: 1, hover: false },
    ];
    for (const it of this.items) {
      it.btn.addEventListener('pointerenter', () => (it.hover = true));
      it.btn.addEventListener('pointerleave', () => (it.hover = false));
      it.btn.addEventListener('focus', () => (it.hover = true));
      it.btn.addEventListener('blur', () => (it.hover = false));
    }
    this.time = 0;
    this.v = new THREE.Vector3();
  }

  // Mitad del ancho visible a la altura del planeta (z = 0).
  #halfWidth() {
    const cam = this.stage.camera;
    return cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect;
  }

  update(dt) {
    this.time += dt;
    const halfW = this.#halfWidth();
    const side = this.stage.camera.aspect >= 1; // horizontal: a los lados; vertical: debajo
    const gap = Math.min(SIDE_GAP, halfW - 0.55);
    const rect = this.stage.canvas.getBoundingClientRect();
    for (const it of this.items) {
      const show = !it.btn.hidden && !document.body.classList.contains('card-open');
      it.mesh.visible = show;
      if (!show) continue;
      const x = side ? it.dir * gap : it.dir * 1.1;
      const halfH = this.stage.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.stage.camera.fov) / 2);
      const y = side ? 0 : Math.max(BELOW, -(halfH - 1.4)); // debajo del planeta, sin pisar el título
      // Pequeño vaivén hacia su dirección y giro suave; crece al pasar el ratón.
      it.mesh.position.set(x + it.dir * Math.sin(this.time * 3) * 0.08, y, 0);
      it.mesh.rotation.x = Math.sin(this.time * 1.5) * 0.4;
      const s = THREE.MathUtils.lerp(it.mesh.scale.x, it.hover ? 1.35 : 1, 1 - Math.pow(0.001, dt));
      it.mesh.scale.setScalar(s);
      // Coloca el botón HTML encima de la flecha.
      this.v.set(x, y, 0).project(this.stage.camera);
      it.btn.style.left = `${((this.v.x + 1) / 2) * rect.width}px`;
      it.btn.style.top = `${((1 - this.v.y) / 2) * rect.height}px`;
    }
  }
}
