import * as THREE from 'three';

// Gira cualquier objeto arrastrando con ratón o dedo (con inercia).
// Distingue entre arrastrar y tocar: un toque sin movimiento llama a onTap(x, y) en coordenadas normalizadas (-1..1).
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const TAP_TOLERANCE = 6; // píxeles

export class RotationControls {
  constructor(dom, { onTap, onHover } = {}) {
    this.dom = dom;
    this.target = null;
    this.onTap = onTap;
    this.onHover = onHover;
    this.velocity = new THREE.Vector2(0, 0);
    this.idleSpin = 0.08; // giro lento cuando nadie toca
    this.pointer = null;
    this.q = new THREE.Quaternion();

    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.#down);
    dom.addEventListener('pointermove', this.#move);
    dom.addEventListener('pointerup', this.#up);
    dom.addEventListener('pointercancel', this.#up);
  }

  attach(object) {
    this.target = object;
    this.velocity.set(0, 0);
  }

  #norm(e) {
    const r = this.dom.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
  }

  #down = (e) => {
    this.dom.setPointerCapture(e.pointerId);
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    this.velocity.set(0, 0);
  };

  #move = (e) => {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId) {
      if (e.pointerType === 'mouse' && this.onHover) this.onHover(...this.#norm(e));
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > TAP_TOLERANCE) p.moved = true;
    if (!p.moved) return;
    const k = 4.5 / Math.min(this.dom.clientWidth, this.dom.clientHeight);
    this.#rotate(dx * k, dy * k);
    this.velocity.set(dx * k * 60, dy * k * 60);
  };

  #up = (e) => {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId) return;
    this.pointer = null;
    if (!p.moved && this.onTap) this.onTap(...this.#norm(e));
  };

  #rotate(ax, ay) {
    if (!this.target) return;
    this.q.setFromAxisAngle(AXIS_Y, ax);
    this.target.quaternion.premultiply(this.q);
    this.q.setFromAxisAngle(AXIS_X, ay);
    this.target.quaternion.premultiply(this.q);
  }

  update(dt) {
    if (!this.target || this.pointer) return;
    this.#rotate(this.velocity.x * dt + this.idleSpin * dt, this.velocity.y * dt);
    this.velocity.multiplyScalar(Math.pow(0.04, dt)); // frenado suave
  }
}
