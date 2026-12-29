// The roof you fight on, in four places, and the city behind it.
import * as T from '../vendor/three.module.min.js';
import { V, mesh, toon } from './rig.js';
export const HALF_X = 7, HALF_Z = 4.6;
// walls as [from, to] along each side. Anywhere without a wall, a knocked-back enemy falls off.
const PLACES = {
  roof:   { sky: ['#1a1f4e', '#8a4a72', '#ff8a45'], fog: 0x9a5560, floor: 0x3b4061, line: 0x31365a, wall: 0x545a82,
            walls: { back: [[-7.4, -2.2], [2.2, 7.4]], left: [[-4.6, -1.6]], right: [[-4.6, -1.6]], front: [] } },
  market: { sky: ['#0b0d2a', '#3a1f5c', '#c2417a'], fog: 0x3a1f4c, floor: 0x4a3348, line: 0x3a2739, wall: 0x7a3d5c,
            walls: { back: [[-7.4, 7.4]], left: [[-4.6, 1.4]], right: [[-4.6, 1.4]], front: [] } },
  site:   { sky: ['#4a6aa8', '#d99a6a', '#ffd9a0'], fog: 0xd3a67c, floor: 0x74706a, line: 0x5f5b57, wall: 0x8d877d,
            walls: { back: [[-1.8, 1.8]], left: [], right: [], front: [] } },
  train:  { sky: ['#0f2a3f', '#2f6d73', '#f0b46a'], fog: 0x4f7a78, floor: 0x8e3b3b, line: 0x6b2a2e, wall: 0x5a2326,
            walls: { back: [[-7.4, -5], [-1.2, 1.2], [5, 7.4]], left: [[-4.6, 4.6]], right: [[-4.6, 4.6]], front: [] } },
};
let place = PLACES.roof;
const grey = (hex, k) => { const c = new T.Color(hex), l = c.r * .3 + c.g * .55 + c.b * .15; return c.lerp(new T.Color(l, l, l), 1 - k).getHex(); };
export const walled = (side, along) => place.walls[side].some(([a, b]) => along >= a && along <= b);

export function buildWorld(scene) {
  scene.add(new T.HemisphereLight(0xfff2e8, 0x454a78, 1.5));
  const sun = new T.DirectionalLight(0xffd9ac, 2); sun.position.set(5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 });
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight(0x6fc4ff, 1.3); rim.position.set(-6, 4, -7); scene.add(rim);
  const skies = {};
  const skyOf = (k, c) => skies[k] || (skies[k] = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    c.forEach((col, i) => g.addColorStop([0, .45, 1][i], col)); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; })());

  const city = new T.Group(); scene.add(city);
  const win = new T.MeshBasicMaterial({ color: 0xffd28a }), wg = new T.PlaneGeometry(.35, .5);
  const windows = new T.InstancedMesh(wg, win, 900); let n = 0; const m = new T.Matrix4();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 17; i++) {
    const w = 2.4 + rnd() * 2, h = 8 + rnd() * 9 + ring * 4, px = -36 + i * 4.5 + rnd() * 2, pz = -15 - ring * 11 - rnd() * 4, top = -9 + h - ring;
    const b = new T.Mesh(new T.BoxGeometry(w, h, 2), toon(ring ? 0x3d3566 : 0x242450)); b.position.set(px, top - h / 2, pz); city.add(b);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) if (rnd() < .3 && n < 900) {
      m.makeTranslation(px - w * .28 + c * w * .28, top - .8 - r * 1.1, pz + 1.02); windows.setMatrixAt(n++, m); }
  }
  windows.count = n; city.add(windows);

  const roof = new T.Group(); scene.add(roof); let moving = [], name = null;
  function set(key, colour = 1) {
    roof.visible = true; const P = PLACES[key], id = key + colour.toFixed(2);
    place = { ...P, sky: P.sky.map(c => '#' + new T.Color(grey(c, colour)).getHexString()), fog: grey(P.fog, colour), floor: grey(P.floor, colour), line: grey(P.line, colour), wall: grey(P.wall, colour) };
    win.color.setHex(grey(0xffd28a, colour)); if (name === id) return; name = id;
    scene.background = skyOf(id, place.sky); scene.fog = new T.Fog(place.fog, 26, 70); roof.clear(); moving = [];
    const block = (w, h, d, c, px, py, pz, line = true) => { const b = mesh(roof, new T.BoxGeometry(w, h, d), c, 0, line); b.position.set(px, py, pz); b.castShadow = false; b.receiveShadow = true; return b; };
    block(HALF_X * 2 + .8, 1, HALF_Z * 2 + .8, place.floor, 0, -.5, 0);
    block(HALF_X * 2 + .5, key === 'train' ? 2.4 : 14, HALF_Z * 2 + .5, key === 'train' ? 0x5a2326 : 0x1d2142, 0, key === 'train' ? -2.2 : -8, 0);
    for (let i = -6; i <= 6; i += 2) block(.05, .012, HALF_Z * 2, place.line, i, .005, 0, false);
    for (let j = -4; j <= 4; j += 2) block(HALF_X * 2, .012, .05, place.line, 0, .006, j, false);
    for (const side of ['back', 'left', 'right']) for (const [a, b] of place.walls[side]) {
      const len = b - a, mid = (a + b) / 2;
      if (side === 'back') block(len, .5, .3, place.wall, mid, .25, -HALF_Z - .25);
      else block(.3, .5, len, place.wall, (side === 'left' ? -1 : 1) * (HALF_X + .25), .25, mid);
    }
    // yellow stripes wherever you can fall
    for (let x = -6.7; x < 7; x += .7) { if (!walled('front', x)) block(.35, .02, .18, 0xf4b62a, x, .012, HALF_Z + .12, false); if (!walled('back', x)) block(.35, .02, .18, 0xf4b62a, x, .012, -HALF_Z - .12, false); }
    for (let z = -4.3; z < 4.5; z += .7) for (const [side, s] of [['left', -1], ['right', 1]]) if (!walled(side, z)) block(.18, .02, .35, 0xf4b62a, s * (HALF_X + .12), .012, z, false);
    city.visible = true;
    if (key === 'roof') {
      block(2.2, 1.1, 1.2, 0x6a7096, -4.6, .55, -HALF_Z - 1.4); block(1.4, 2.2, 1.4, 0x545a82, 5, 1.1, -HALF_Z - 1.5);
      const tank = mesh(roof, new T.CylinderGeometry(.9, .9, 1.4, 18), 0x8a5a40); tank.position.set(5, 2.9, -HALF_Z - 1.5);
      const lid = mesh(roof, new T.ConeGeometry(1.05, .6, 18), 0x4a3050); lid.position.set(5, 3.9, -HALF_Z - 1.5);
    }
    if (key === 'market') {
      const colors = [0xe0483f, 0xf4b62a, 0x2a9d8f, 0x8a5cf0];
      for (let i = 0; i < 4; i++) { const x = -5.4 + i * 3.6; block(2.4, .9, .9, 0x5a3b30, x, .45, -HALF_Z - 1.2);
        for (const s of [-1.1, 1.1]) block(.1, 2.2, .1, 0x3a2a26, x + s, 1.1, -HALF_Z - 1.6);
        block(2.8, .12, 1.4, colors[i], x, 2.25, -HALF_Z - 1.3).rotation.x = .25; }
      for (let i = 0; i < 15; i++) { const l = mesh(roof, new T.SphereGeometry(.17, 12, 10), colors[i % 4], colors[i % 4], false); l.position.set(-7 + i, 3.3 - Math.sin(i / 14 * Math.PI) * .5, -HALF_Z - .6); }
    }
    if (key === 'site') {
      for (let x = -7; x <= 7; x += 3.5) { block(.22, 5, .22, 0xd8872a, x, 1.5, -HALF_Z - 2.2); }
      for (const y of [1.6, 3.9]) block(14.4, .25, .25, 0xd8872a, 0, y, -HALF_Z - 2.2);
      block(.4, 8, .4, 0xf4b62a, -8.6, 2, -HALF_Z - 3); block(10, .35, .35, 0xf4b62a, -4, 6, -HALF_Z - 3); block(1.2, .8, 1, 0x8d877d, -.4, 5.2, -HALF_Z - 3);
      for (let i = 0; i < 4; i++) block(1.6, .18, .5, 0xa06a3c, 4.8, .1 + i * .2, -HALF_Z - 1.1);
    }
    if (key === 'train') {
      // the carriage roof stays still; poles and lamps rush past to show speed
      for (let i = 0; i < 6; i++) { const g = new T.Group(); roof.add(g); g.position.set(-30 + i * 11, 0, -HALF_Z - 2.6);
        const pole = mesh(g, new T.BoxGeometry(.22, 6, .22), 0x1c2b33); pole.position.y = .6;
        const lamp = mesh(g, new T.SphereGeometry(.25, 10, 8), 0xffd28a, 0xffb050, false); lamp.position.y = 3.7;
        moving.push({ g, speed: 17, from: -30, to: 36 }); }
      for (let i = 0; i < 10; i++) { const b = block(3, .15, .25, 0x2b3a40, -30 + i * 7, -3.6, HALF_Z + 2, false); moving.push({ g: b, speed: 22, from: -35, to: 35 }); }
      for (const x of [-4.2, 0, 4.2]) block(1.6, .1, 1, 0x3a1a1c, x, .02, -2.8, false);
    }
  }
  function update(dt) { for (const o of moving) { o.g.position.x -= o.speed * dt; if (o.g.position.x < o.from) o.g.position.x += o.to - o.from; } }
  set('roof');
  return { set, update, sun, city, roof };
}
export function makeBarrel(scene, x, z) {
  const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  const b = mesh(g, new T.CylinderGeometry(.36, .36, .9, 18), 0xf4b62a); b.position.y = .45;
  for (const y of [.18, .72]) { const r = mesh(g, new T.CylinderGeometry(.38, .38, .08, 18), 0x22222c, 0, false); r.position.y = y; }
  const s = mesh(g, new T.BoxGeometry(.22, .22, .04), 0x22222c, 0, false); s.position.set(0, .45, .36); s.rotation.z = .785;
  return { g, pos: g.position, alive: true };
}
