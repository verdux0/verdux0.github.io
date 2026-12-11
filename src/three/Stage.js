import * as THREE from 'three';

// Escenario común: renderer, cámara, luces, estrellas y bucle de animación.
// Los planetas (y más adelante la galaxia y el astronauta) se añaden aquí.
export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor('#05060f');

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.camera.position.set(0, 0, 9);

    this.scene.add(new THREE.HemisphereLight('#bcd4ff', '#20103a', 1.4));
    const sun = new THREE.DirectionalLight('#fff3dd', 2.2);
    sun.position.set(5, 4, 6);
    this.scene.add(sun);

    this.scene.add(this.#makeStars(900));

    this.updaters = new Set();
    this.clock = new THREE.Clock();
    this.running = false;

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  #makeStars(count) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 60);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfd8ff', size: 0.25, sizeAttenuation: true }));
  }

  // Ajusta la distancia de la cámara para que el planeta quepa tanto en horizontal como en vertical.
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const fitRadius = 2.9; // radio del planeta + edificios + margen
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const distV = fitRadius / Math.sin(vFov / 2);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const distH = fitRadius / Math.sin(hFov / 2);
    this.camera.position.z = Math.max(distV, distH);
    this.camera.updateProjectionMatrix();
  }

  onUpdate(fn) {
    this.updaters.add(fn);
    return () => this.updaters.delete(fn);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    this.renderer.setAnimationLoop(() => {
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.updaters.forEach((fn) => fn(dt));
      this.renderer.render(this.scene, this.camera);
    });
  }

  stop() {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }
}
