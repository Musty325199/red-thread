// Sparks, rings, the red scarf and floating damage numbers.
import * as T from '../vendor/three.module.min.js';
import { V } from './rig.js';
export class FX {
  constructor(scene) {
    this.scene = scene; this.bits = []; this.rings = [];
    this.sg = new T.BoxGeometry(.07, .07, .24); this.rg = new T.RingGeometry(.72, 1, 36);
  }
  sparks(p, color = 0xfff2b0, n = 10, speed = 6) {
    const mat = new T.MeshBasicMaterial({ color });
    for (let i = 0; i < n; i++) { const m = new T.Mesh(this.sg, mat); m.position.copy(p); this.scene.add(m);
      const v = V(Math.random() - .5, Math.random() * .8 - .2, Math.random() - .5).normalize().multiplyScalar(speed * (.4 + Math.random()));
      this.bits.push({ m, v, life: .22 + Math.random() * .2 }); }
  }
  ring(p, color, from, to, life, flat = true) {
    const m = new T.Mesh(this.rg, new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide, depthWrite: false }));
    m.position.copy(p); if (flat) m.rotation.x = -Math.PI / 2; this.scene.add(m);
    this.rings.push({ m, from, to, life, age: 0 });
  }
  update(dt) {
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.life -= dt; b.v.y -= 14 * dt;
      b.m.position.addScaledVector(b.v, dt); b.m.lookAt(b.m.position.x + b.v.x, b.m.position.y + b.v.y, b.m.position.z + b.v.z);
      b.m.scale.setScalar(Math.min(1, b.life * 5));
      if (b.life <= 0) { this.scene.remove(b.m); this.bits.splice(i, 1); } }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.age += dt; const k = Math.min(1, r.age / r.life);
      r.m.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - k) ** 3)); r.m.material.opacity = 1 - k;
      if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); } }
  }
  clear() { this.update(99); }
}
const N = 16;
export class Scarf {
  constructor(scene) {
    this.pts = Array.from({ length: N }, () => V()); this.old = this.pts.map(p => p.clone());
    const strip = (color, order) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3));
      const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m;
    };
    this.edge = strip(0x140510, 0); this.m = strip(0xff2740, 1);
    this.m.material.polygonOffset = true; this.m.material.polygonOffsetFactor = -4; this.m.material.polygonOffsetUnits = -4;
    this.lash = null; this.t = 0; this._d = V(); this._s = V(); this._v = V();
  }
  reset(a) { this.pts.forEach((p, i) => { p.copy(a); p.z -= i * .07; p.y -= i * .03; this.old[i].copy(p); }); this.lash = null; this.draw(.12); }
  strike(target) { this.lash = { age: 0, dur: .42, to: target }; }   // target: function returning a point
  update(dt, anchor, back, eye) {
    this.t += dt; this.eye = eye; const P = this.pts;
    P[0].copy(anchor);
    for (let i = 1; i < N; i++) { const p = P[i], o = this.old[i];
      const vx = (p.x - o.x) * .9, vy = (p.y - o.y) * .9, vz = (p.z - o.z) * .9; o.copy(p);
      const wave = Math.sin(this.t * 8 - i * .8) * dt * dt * 14;
      p.x += vx + back.x * dt * dt * 46 + back.z * wave; p.z += vz + back.z * dt * dt * 46 - back.x * wave;
      p.y += vy - dt * dt * 5 + wave * .6; if (p.y < .04) p.y = .04; }
    for (let k = 0; k < 4; k++) for (let i = 1; i < N; i++) {
      const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1, f = .095 / d;
      b.set(a.x + dx * f, a.y + dy * f, a.z + dz * f); }
    let width = .12;
    if (this.lash) { const L = this.lash; L.age += dt; const u = L.age / L.dur;
      const ext = u < .34 ? u / .34 : u < .55 ? 1 : Math.max(0, 1 - (u - .55) / .45), end = L.to();
      for (let i = 1; i < N; i++) { const k = i / (N - 1) * ext, p = P[i];
        p.lerpVectors(anchor, end, k); p.y += Math.sin(k * Math.PI) * .25 + Math.sin(k * 14 - u * 22) * .09 * (1 - u); this.old[i].copy(p); }
      width = .15; if (u >= 1) this.lash = null; }
    this.draw(width);
  }
  draw(width) {                                   // a ribbon that always turns its flat side to the camera
    const P = this.pts, a = this.m.geometry.attributes.position.array, b = this.edge.geometry.attributes.position.array;
    for (let i = 0; i < N; i++) { const p = P[i], w = width * (1 - i / N * .55);
      this._d.subVectors(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)]);
      if (this.eye) this._v.subVectors(this.eye, p); else this._v.set(0, .6, 1);
      this._s.crossVectors(this._d, this._v).normalize();
      for (const [arr, k] of [[a, w], [b, w + .035]]) arr.set([p.x + this._s.x * k, p.y + this._s.y * k, p.z + this._s.z * k, p.x - this._s.x * k, p.y - this._s.y * k, p.z - this._s.z * k], i * 6); }
    this.m.geometry.attributes.position.needsUpdate = true; this.edge.geometry.attributes.position.needsUpdate = true;
  }
}
