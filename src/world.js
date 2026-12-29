// The rooftop, the city behind it and the things on the roof.
import * as T from '../vendor/three.module.min.js';
import { V, mesh, toon } from './rig.js';
export const HALF_X = 7, HALF_Z = 4.6;
// parts of the edge with a wall; everywhere else a knocked-back enemy can fall off
export function walled(side, along) {
  if (side === 'back') return Math.abs(along) > 2.2;
  if (side === 'left' || side === 'right') return along < -1.6;
  return false;
}
export function buildWorld(scene) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#1a1f4e'); g.addColorStop(.45, '#8a4a72'); g.addColorStop(1, '#ff8a45');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const sky = new T.CanvasTexture(cv); sky.colorSpace = T.SRGBColorSpace; scene.background = sky;
  scene.fog = new T.Fog(0x9a5560, 26, 70);

  scene.add(new T.HemisphereLight(0xfff2e8, 0x454a78, 1.5));
  const sun = new T.DirectionalLight(0xffd9ac, 2); sun.position.set(5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 });
  scene.add(sun);
  const rim = new T.DirectionalLight(0x6fc4ff, 1.3); rim.position.set(-6, 4, -7); scene.add(rim);

  const block = (w, h, d, c, px, py, pz, line = true) => { const m = mesh(scene, new T.BoxGeometry(w, h, d), c, 0, line); m.position.set(px, py, pz); m.castShadow = false; m.receiveShadow = true; return m; };
  block(HALF_X * 2 + .8, 1, HALF_Z * 2 + .8, 0x3b4061, 0, -.5, 0);
  block(HALF_X * 2 + .5, 14, HALF_Z * 2 + .5, 0x1d2142, 0, -8, 0);
  for (let i = -6; i <= 6; i += 2) block(.05, .012, HALF_Z * 2, 0x31365a, i, .005, 0, false);
  for (let j = -4; j <= 4; j += 2) block(HALF_X * 2, .012, .05, 0x31365a, 0, .006, j, false);
  // walls and red-free warning stripes on open edges
  for (const s of [-1, 1]) {
    block(4.9, .5, .3, 0x545a82, s * 4.65, .25, -HALF_Z - .25);
    block(.3, .5, 3, 0x545a82, s * (HALF_X + .25), .25, -3.1);
    for (let z = -1.4; z < 4.4; z += .7) block(.18, .02, .35, 0xf4b62a, s * (HALF_X + .12), .012, z, false);
  }
  for (let px = -6.7; px < 7; px += .7) block(.35, .02, .18, 0xf4b62a, px, .012, HALF_Z + .12, false);
  // roof furniture just outside the fighting area
  block(2.2, 1.1, 1.2, 0x6a7096, -4.6, .55, -HALF_Z - 1.4);
  block(1.4, 2.2, 1.4, 0x545a82, 5, 1.1, -HALF_Z - 1.5);
  const tank = mesh(scene, new T.CylinderGeometry(.9, .9, 1.4, 18), 0x8a5a40); tank.position.set(5, 2.9, -HALF_Z - 1.5);
  const lid = mesh(scene, new T.ConeGeometry(1.05, .6, 18), 0x4a3050); lid.position.set(5, 3.9, -HALF_Z - 1.5);

  // city: two rings of towers with lit windows
  const win = new T.MeshBasicMaterial({ color: 0xffd28a }), wg = new T.PlaneGeometry(.35, .5);
  const windows = new T.InstancedMesh(wg, win, 900); let n = 0; const m = new T.Matrix4();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 17; i++) {
    const w = 2.4 + rnd() * 2, h = 8 + rnd() * 9 + ring * 4, px = -36 + i * 4.5 + rnd() * 2, pz = -15 - ring * 11 - rnd() * 4, top = -9 + h - ring;
    const b = new T.Mesh(new T.BoxGeometry(w, h, 2), toon(ring ? 0x3d3566 : 0x242450)); b.position.set(px, top - h / 2, pz); scene.add(b);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) if (rnd() < .3 && n < 900) {
      m.makeTranslation(px - w * .28 + c * w * .28, top - .8 - r * 1.1, pz + 1.02); windows.setMatrixAt(n++, m); }
  }
  windows.count = n; scene.add(windows);
}
export function makeBarrel(scene, x, z) {
  const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  const b = mesh(g, new T.CylinderGeometry(.36, .36, .9, 18), 0xf4b62a); b.position.y = .45;
  for (const y of [.18, .72]) { const r = mesh(g, new T.CylinderGeometry(.38, .38, .08, 18), 0x22222c, 0, false); r.position.y = y; }
  const s = mesh(g, new T.BoxGeometry(.22, .22, .04), 0x22222c, 0, false); s.position.set(0, .45, .36); s.rotation.z = .785;
  return { g, pos: g.position, alive: true };
}
