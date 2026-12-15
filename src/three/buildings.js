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

// Pieza plana extruida a partir de una lista de puntos 2D (mira hacia +Z).
const flat = (points, depth) => {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -depth / 2);
  return geo;
};

// Silueta de gato estilo "marca de GitHub", hecha con un polígono: cabeza redonda, orejas y cuello.
function catPoints(r) {
  const pts = [];
  for (let a = -60; a <= 240; a += 15) {
    const rad = (a * Math.PI) / 180;
    if (a === 45 || a === 135) {
      const e = ((a === 45 ? 52 : 128) * Math.PI) / 180;
      pts.push([Math.cos(e) * r * 1.3, Math.sin(e) * r * 1.25]); // punta de la oreja
    } else if (!(a > 45 && a < 135 && a !== 90)) {
      pts.push([Math.cos(rad) * r * 1.15, Math.sin(rad) * r * (a === 90 ? 0.8 : 0.9)]); // cabeza más ancha que alta
    }
  }
  // cuello que baja hasta el borde del círculo
  pts.push([-r * 0.4, -r * 1.3], [r * 0.4, -r * 1.3]);
  return pts;
}

// Bocadillo de cómic: rectángulo redondeado con piquito abajo a la izquierda.
function bubblePoints(w, h, rr) {
  const pts = [];
  const corner = (cx, cy, from) => {
    for (let i = 0; i <= 4; i++) {
      const a = ((from + i * 22.5) * Math.PI) / 180;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
  };
  corner(w / 2 - rr, -h / 2 + rr, 270);
  corner(w / 2 - rr, h / 2 - rr, 0);
  corner(-w / 2 + rr, h / 2 - rr, 90);
  corner(-w / 2 + rr, -h / 2 + rr, 180);
  pts.push([-w / 2 + rr, -h / 2], [-w / 2 + rr * 0.2, -h / 2 - rr * 1.6], [-w / 2 + rr * 2.2, -h / 2]);
  return pts;
}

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
  // Estantería de libros: marco de madera, tres baldas y lomos de colores (uno con el acento).
  bookshelf(g, c) {
    const W = 0.48, H = 0.62, D = 0.2, T = 0.03;
    const WOOD = '#8a5a3c';
    part(g, new THREE.BoxGeometry(W, H, T), WOOD, H / 2, { z: -D / 2 + T / 2 }); // fondo
    for (const x of [-W / 2 + T / 2, W / 2 - T / 2]) part(g, new THREE.BoxGeometry(T, H, D), WOOD, H / 2, { x }); // laterales
    const levels = [0, 0.2, 0.4, H - T];
    for (const y of levels) part(g, new THREE.BoxGeometry(W, T, D), WOOD, y + T / 2); // baldas y techo
    const colors = [c, '#ff5a5a', '#f4c95d', WALL, '#6bcB77', DARK, '#b48cff'];
    let k = 0;
    for (let row = 0; row < 3; row++) {
      let x = -W / 2 + T + 0.01;
      while (true) {
        const bw = 0.035 + ((k * 7) % 3) * 0.01;
        if (x + bw > W / 2 - T - 0.01) break;
        const bh = 0.12 + ((k * 5) % 4) * 0.012;
        const book = part(g, new THREE.BoxGeometry(bw, bh, D * 0.75), colors[k % colors.length], levels[row] + T + bh / 2, { x: x + bw / 2, z: 0.01 });
        if (k % 9 === 4) book.rotation.z = 0.25; // algún libro inclinado
        x += bw + 0.004;
        k++;
      }
    }
  },
  // Símbolo de GitHub (gato en un círculo) sobre un poste, con un bocadillo de texto al lado.
  githubBubble(g, c) {
    part(g, new THREE.CylinderGeometry(0.13, 0.15, 0.05, 8), WALL, 0.025);
    part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), DARK, 0.15);
    const sign = new THREE.Group();
    sign.position.y = 0.4;
    sign.rotation.x = -0.45; // inclinado hacia atrás: se lee bien desde arriba
    g.add(sign);
    const disc = part(sign, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), '#1b1f2a', 0);
    disc.rotation.x = Math.PI / 2;
    part(sign, new THREE.TorusGeometry(0.17, 0.012, 4, 16), c, 0); // aro de color
    for (const z of [0.026, -0.026]) {
      const cat = part(sign, flat(catPoints(0.075), 0.006), '#f4f1e8', 0.015, { z });
      if (z < 0) cat.rotation.y = Math.PI;
    }
    // Bocadillo arriba a la derecha, con tres puntos de "escribiendo…".
    const bubble = new THREE.Group();
    bubble.position.set(0.22, 0.2, 0.03);
    bubble.rotation.z = 0.08;
    sign.add(bubble);
    part(bubble, flat(bubblePoints(0.26, 0.15, 0.04), 0.04), '#ffffff', 0);
    for (let i = -1; i <= 1; i++) {
      const dot = part(bubble, new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8), c, 0, { x: i * 0.06, z: 0.022 });
      dot.rotation.x = Math.PI / 2;
    }
  },
};

export const buildingTypes = Object.keys(TYPES);

// Avión de papel que da vueltas alrededor del edificio (JSON: building.plane: true).
// Devuelve un grupo con tick(t) para animarlo; el planeta lo llama en cada frame.
export function createPaperPlane({ radius = 0.42, height = 0.5, speed = 0.9 } = {}) {
  const nose = [0, 0, 0.12], top = [0, 0, -0.08], keel = [0, -0.035, -0.08];
  const left = [-0.075, 0.012, -0.08], right = [0.075, 0.012, -0.08];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...nose, ...left, ...top, ...nose, ...top, ...right, ...nose, ...top, ...keel], 3));
  geo.computeVertexNormals();
  const plane = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#f4f1e8', flatShading: true, side: THREE.DoubleSide, roughness: 0.9 }));
  plane.scale.setScalar(1.5);
  plane.rotation.y = Math.PI; // la órbita gira hacia -Z: el morro mira en esa dirección
  const holder = new THREE.Group();
  holder.position.set(radius, height, 0);
  holder.rotation.z = 0.35; // se inclina hacia dentro, como al girar
  holder.add(plane);
  const orbit = new THREE.Group();
  orbit.add(holder);
  orbit.userData.tick = (t) => {
    orbit.rotation.y = t * speed;
    holder.position.y = height + Math.sin(t * 2.3) * 0.04;
    plane.rotation.x = Math.sin(t * 2.3 + 1) * 0.15;
  };
  return orbit;
}

export function createBuilding(type, accent) {
  const group = new THREE.Group();
  (TYPES[type] || TYPES.house)(group, accent);
  return group;
}
