import * as THREE from 'three';
import { createBuilding, createPaperPlane } from './buildings.js';
import { visibleProjects } from '../listView.js';

// Planeta genérico: se construye entero a partir de un objeto "planet" del JSON.
// Esfera low-poly + un edificio por proyecto, repartidos solos por la superficie.
export const PLANET_RADIUS = 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const FRONT = new THREE.Vector3(0, 0, 1);

// Reparte n puntos de forma uniforme sobre la esfera (espiral de Fibonacci).
function spread(n, i) {
  if (n === 1) return new THREE.Vector3(0, 0.35, 1).normalize(); // uno solo: de frente, para que se vea al entrar
  const y = (1 - ((i + 0.5) / n) * 2) * 0.85; // 0.85: evita los polos
  const r = Math.sqrt(1 - y * y);
  const t = GOLDEN * i;
  return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r).normalize();
}

// Pseudoaleatorio con semilla: el planeta siempre sale igual.
function seeded(seedText) {
  let s = [...seedText].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class Planet {
  constructor(data) {
    this.data = data;
    this.group = new THREE.Group();
    this.buildings = [];
    this.animated = [];
    this.hovered = null;
    this.selected = null;
    this.focusQ = null;
    this.time = 0;
    this.offset = new THREE.Vector3();
    const rand = seeded(data.id);

    this.#makeSurface(rand);
    this.#makeAtmosphere();
    const projects = visibleProjects(data);
    projects.forEach((project, i) => this.#addBuilding(project, spread(projects.length, i)));
    this.#makeTrees(rand, 60);
  }

  #makeSurface(rand) {
    const geo = new THREE.IcosahedronGeometry(PLANET_RADIUS, 3);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    // Relieve suave pero estable: el mismo vértice siempre recibe el mismo desplazamiento.
    const bumps = new Map();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      if (!bumps.has(key)) bumps.set(key, 1 + (rand() - 0.5) * 0.03);
      v.multiplyScalar(bumps.get(key));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: this.data.color, flatShading: true, roughness: 0.95 });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  #makeAtmosphere() {
    const mat = new THREE.MeshBasicMaterial({
      color: this.data.accent,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.atmosphere = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 32, 16), mat);
    this.atmosphere.raycast = () => {}; // no bloquea los clics
  }

  #addBuilding(project, dir) {
    const b = project.building || {};
    const pivot = new THREE.Group();
    pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pivot.position.copy(dir).multiplyScalar(PLANET_RADIUS * 0.985);

    const model = createBuilding(b.type, b.color || this.data.accent);
    // Giro sobre sí mismo: building.rotate (grados) o uno automático según el id.
    model.rotation.y = b.rotate != null ? THREE.MathUtils.degToRad(b.rotate) : (project.id.length * 0.7) % (Math.PI * 2);
    // Tamaño opcional desde el JSON (building.scale, 1 = normal).
    const size = Number(b.scale) > 0 ? Number(b.scale) : 1;
    model.scale.setScalar(size);
    pivot.add(model);
    // Avión de papel opcional dando vueltas alrededor (building.plane: true).
    if (b.plane) {
      const plane = createPaperPlane();
      plane.traverse((o) => (o.raycast = () => {})); // no tapa los clics
      model.add(plane);
      this.animated.push(plane);
    }

    // Caja invisible más grande que el edificio: más fácil de tocar con el dedo.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.scale.setScalar(Math.max(size, 1));
    hit.position.y = 0.45 * Math.max(size, 1);
    pivot.add(hit);

    pivot.userData = { project, model, dir, size };
    this.group.add(pivot);
    this.buildings.push(pivot);
  }

  #makeTrees(rand, count) {
    const geo = new THREE.ConeGeometry(0.07, 0.2, 5);
    geo.translate(0, 0.1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: this.data.accent, flatShading: true });
    const trees = new THREE.InstancedMesh(geo, mat, count);
    trees.raycast = () => {};
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 20; tries++) {
      const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      if (this.buildings.some((b) => b.userData.dir.angleTo(dir) < 0.32)) continue;
      q.setFromUnitVectors(up, dir);
      s.setScalar(0.6 + rand() * 0.8);
      m.compose(dir.clone().multiplyScalar(PLANET_RADIUS * 0.99), q, s);
      trees.setMatrixAt(placed++, m);
    }
    trees.count = placed;
    this.group.add(trees);
  }

  addTo(scene) {
    scene.add(this.group, this.atmosphere);
  }

  // Devuelve el edificio bajo el rayo (o null).
  pick(raycaster) {
    const hit = raycaster.intersectObjects(this.buildings, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.project) o = o.parent;
    return o || null;
  }

  setHovered(b) {
    this.hovered = b;
  }

  // Selecciona un edificio y gira el planeta para ponerlo de frente.
  select(b) {
    this.selected = b;
    if (!b) {
      this.focusQ = null;
      return;
    }
    const worldDir = b.userData.dir.clone().applyQuaternion(this.group.quaternion);
    // Un poco por encima del centro para que el cartel no lo tape en móvil.
    const goal = FRONT.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize();
    this.focusQ = new THREE.Quaternion().setFromUnitVectors(worldDir, goal).multiply(this.group.quaternion);
  }

  // Desplaza el planeta (p. ej. para dejar sitio al cartel).
  setOffset(x, y) {
    this.offset.set(x, y, 0);
  }

  cancelFocus() {
    this.focusQ = null;
  }

  update(dt) {
    this.time += dt;
    this.group.position.lerp(this.offset, 1 - Math.pow(0.005, dt));
    this.atmosphere.position.copy(this.group.position);
    if (this.focusQ) {
      this.group.quaternion.slerp(this.focusQ, 1 - Math.pow(0.002, dt));
      if (this.group.quaternion.angleTo(this.focusQ) < 0.002) this.focusQ = null;
    }
    for (const a of this.animated) a.userData.tick(this.time);
    for (const b of this.buildings) {
      const { model, size } = b.userData;
      let target = 1;
      if (b === this.hovered) target = 1.15;
      if (b === this.selected) target = 1.2 + Math.sin(this.time * 5) * 0.05;
      target *= size;
      const s = THREE.MathUtils.lerp(model.scale.x, target, 1 - Math.pow(0.001, dt));
      model.scale.setScalar(s);
    }
  }
}
