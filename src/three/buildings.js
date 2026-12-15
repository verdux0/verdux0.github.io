import * as THREE from 'three';

// Edificios low-poly hechos solo con primitivas (cubos, cilindros, conos).
// Todos tienen la base en y=0 y crecen hacia +Y; el planeta los orienta sobre su superficie.
// Para un tipo nuevo basta con añadir una función aquí y usar su nombre en el JSON.

const matCache = new Map();
const mat = (color) => {
  if (!matCache.has(color)) {
    matCache.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8 }));
  }
  return matCache.get(color);
};

function part(group, geometry, color, y, { x = 0, z = 0, ry = 0 } = {}) {
  const mesh = new THREE.Mesh(geometry, mat(color));
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  group.add(mesh);
  return mesh;
}

const WALL = '#e8e4da';
const DARK = '#2a2f45';

// Escala uniforme dentro de un tipo (para piezas pequeñas pensadas a otra medida).
const S = 2.6;
const lens = (g, r, len, z, color) => {
  const m = part(g, new THREE.CylinderGeometry(r * S, r * S, len * S, 8), color, 0.05 * S, { z: z * S });
  m.rotation.x = Math.PI / 2;
  return m;
};

const TYPES = {
  tower(g, c) {
    part(g, new THREE.BoxGeometry(0.28, 0.8, 0.28), WALL, 0.4);
    part(g, new THREE.BoxGeometry(0.32, 0.08, 0.32), c, 0.84);
    part(g, new THREE.CylinderGeometry(0.01, 0.01, 0.25, 4), DARK, 1.0);
  },
  house(g, c) {
    part(g, new THREE.BoxGeometry(0.4, 0.28, 0.32), WALL, 0.14);
    part(g, new THREE.ConeGeometry(0.33, 0.22, 4), c, 0.39, { ry: Math.PI / 4 });
  },
  dome(g, c) {
    part(g, new THREE.CylinderGeometry(0.3, 0.32, 0.1, 8), WALL, 0.05);
    part(g, new THREE.SphereGeometry(0.26, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), c, 0.1);
  },
  antenna(g, c) {
    part(g, new THREE.CylinderGeometry(0.06, 0.1, 0.7, 5), WALL, 0.35);
    part(g, new THREE.ConeGeometry(0.2, 0.1, 6), c, 0.75);
    part(g, new THREE.SphereGeometry(0.05, 6, 4), '#ff5a5a', 0.86);
  },
  pyramid(g, c) {
    part(g, new THREE.ConeGeometry(0.34, 0.5, 4), c, 0.25, { ry: Math.PI / 4 });
  },
  castle(g, c) {
    part(g, new THREE.BoxGeometry(0.44, 0.3, 0.44), WALL, 0.15);
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
      part(g, new THREE.CylinderGeometry(0.07, 0.07, 0.46, 6), WALL, 0.23, { x, z });
      part(g, new THREE.ConeGeometry(0.1, 0.14, 6), c, 0.53, { x, z });
    }
  },
  factory(g, c) {
    part(g, new THREE.BoxGeometry(0.46, 0.24, 0.3), WALL, 0.12);
    part(g, new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6), c, 0.25, { x: 0.14, z: 0.06 });
    part(g, new THREE.CylinderGeometry(0.04, 0.05, 0.4, 6), c, 0.2, { x: -0.04, z: 0.06 });
  },
  // Cámara de fotos réflex: cuerpo oscuro con franja de color y objetivo mirando hacia +Z.
  camera(g, c) {
    part(g, new THREE.BoxGeometry(0.17 * S, 0.1 * S, 0.07 * S), DARK, 0.05 * S);
    part(g, new THREE.BoxGeometry(0.172 * S, 0.03 * S, 0.072 * S), c, 0.05 * S);
    part(g, new THREE.BoxGeometry(0.035 * S, 0.1 * S, 0.03 * S), DARK, 0.05 * S, { x: 0.07 * S, z: 0.045 * S });
    part(g, new THREE.CylinderGeometry(0.03 * S, 0.045 * S, 0.035 * S, 4), DARK, 0.115 * S, { x: -0.01 * S, ry: Math.PI / 4 });
    part(g, new THREE.BoxGeometry(0.035 * S, 0.018 * S, 0.02 * S), '#f4f1e8', 0.112 * S, { x: -0.055 * S, z: 0.02 * S });
    part(g, new THREE.CylinderGeometry(0.011 * S, 0.011 * S, 0.012 * S, 6), '#ff5a5a', 0.106 * S, { x: 0.06 * S });
    [lens(g, 0.042, 0.03, 0.05, '#9aa3b5'), lens(g, 0.037, 0.035, 0.08, DARK), lens(g, 0.04, 0.012, 0.1, c), lens(g, 0.03, 0.004, 0.107, '#0d1020')]
      .forEach((m) => (m.position.x = -0.01 * S));
  },
};

export const buildingTypes = Object.keys(TYPES);

export function createBuilding(type, accent) {
  const group = new THREE.Group();
  (TYPES[type] || TYPES.house)(group, accent);
  return group;
}
