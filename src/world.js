// The roof you fight on, in four places, and the city behind it.
import * as T from '../vendor/three.module.min.js';
import { V, mesh, toon } from './rig.js';
export const HALF_X = 7, HALF_Z = 4.6;
// walls as [from, to] along each side. Anywhere without a wall, a knocked-back enemy falls off.
const PLACES = {
  home:   { sky: ['#161a4a', '#c2507a', '#ff9a4a'], fog: 0xa55a70, floor: 0x3b4061, line: 0x31365a, wall: 0x545a82,
            walls: { back: [[-7.4, 7.4]], left: [[-4.6, 4.6]], right: [[-4.6, 4.6]], front: [] } },
  roof:   { sky: ['#1a1f4e', '#8a4a72', '#ff8a45'], fog: 0x9a5560, floor: 0x3b4061, line: 0x31365a, wall: 0x545a82,
            walls: { back: [[-7.4, -2.2], [2.2, 7.4]], left: [[-4.6, -1.6]], right: [[-4.6, -1.6]], front: [] } },
  market: { sky: ['#0b0d2a', '#3a1f5c', '#c2417a'], fog: 0x3a1f4c, floor: 0x4a3348, line: 0x3a2739, wall: 0x7a3d5c,
            walls: { back: [[-7.4, 7.4]], left: [[-4.6, 1.4]], right: [[-4.6, 1.4]], front: [] } },
  site:   { sky: ['#4a6aa8', '#d99a6a', '#ffd9a0'], fog: 0xd3a67c, floor: 0x74706a, line: 0x5f5b57, wall: 0x8d877d,
            walls: { back: [[-1.8, 1.8]], left: [], right: [], front: [] } },
  train:  { sky: ['#0f2a3f', '#2f6d73', '#f0b46a'], fog: 0x4f7a78, floor: 0x8e3b3b, line: 0x6b2a2e, wall: 0x5a2326,
            walls: { back: [[-7.4, -5], [-1.2, 1.2], [5, 7.4]], left: [[-4.6, 4.6]], right: [[-4.6, 4.6]], front: [] } },
  harbour: { sky: ['#1c2a5e', '#8a7aa8', '#ffc58a'], fog: 0xc9906e, floor: 0x77706a, line: 0x5d5752, wall: 0x8d877d,
            walls: { back: [[-7.4, -4], [4, 7.4]], left: [[-4.6, 2]], right: [[-4.6, 2]], front: [] } },
  temple: { sky: ['#2a1a5a', '#c2507a', '#ffc26a'], fog: 0xc86a6a, floor: 0x2f5a5a, line: 0x3d7470, wall: 0xc9962f,
            walls: { back: [[-7.4, -3], [3, 7.4]], left: [[-4.6, -1]], right: [[-4.6, -1]], front: [] } },
  subway: { sky: ['#07080f', '#141a2a', '#24344a'], fog: 0x1c2436, floor: 0x6d6f7a, line: 0x565866, wall: 0xb9c4c0,
            walls: { back: [], left: [[-4.6, 4.6]], right: [[-4.6, 4.6]], front: [] } },
  highway: { sky: ['#243a6e', '#e8784a', '#ffd28a'], fog: 0xd08a66, floor: 0x55627a, line: 0x46516a, wall: 0x2f3a52,
            walls: { back: [[-7.4, -5.5], [5.5, 7.4]], left: [[-4.6, 4.6]], right: [[-4.6, 4.6]], front: [] } },
  factory: { sky: ['#14101a', '#4a2a2a', '#c8641e'], fog: 0x6a3a28, floor: 0x45434a, line: 0x35343b, wall: 0x6a5a4a,
            walls: { back: [[-7.4, -2.5], [2.5, 7.4]], left: [[-4.6, 1]], right: [[-4.6, 1]], front: [] } },
  snow:   { sky: ['#1a2a52', '#6a86b8', '#e8eefc'], fog: 0xaab8d8, floor: 0xb4c0da, line: 0x9eaac6, wall: 0x6a78a0,
            walls: { back: [[-7.4, -2], [2, 7.4]], left: [[-4.6, -2]], right: [[-4.6, -2]], front: [] } },
  sky:    { sky: ['#0a0c2e', '#4a2a7a', '#ff8a6a'], fog: 0x6a4a8a, floor: 0x2b2d44, line: 0x44466a, wall: 0x8a8fb8,
            walls: { back: [[-1.5, 1.5]], left: [], right: [], front: [] } },
};
let place = PLACES.roof;
const grey = (hex, k) => { const c = new T.Color(hex), l = c.r * .3 + c.g * .55 + c.b * .15; return c.lerp(new T.Color(l, l, l), 1 - k).getHex(); };
export function makeCrate(scene, x, z, n) {
  const g = new T.Group(); g.position.set(x, 0, z); const colour = [0xb9824a, 0x2a9d8f, 0x8fd0ff, 0xffc83a, 0xb06aff][n < 3 ? n : n === 3 ? 3 : 4] ;
  if (n === 3) { const m = mesh(g, new T.BoxGeometry(.95, .5, .6), 0x7a4a22); m.position.y = .25; const lid = mesh(g, new T.CylinderGeometry(.3, .3, .95, 14, 1, false, 0, Math.PI), colour); lid.rotation.z = Math.PI / 2; lid.position.y = .5;
    mesh(g, new T.BoxGeometry(.18, .24, .06), 0xffe27a, .5).position.set(0, .42, .32); }
  else if (n === 4) { const m = mesh(g, new T.BoxGeometry(1, 1.3, .22), 0x2a2340); m.position.y = .65; for (const [x, y, a] of [[-.1, .9, .7], [.12, .65, -.6], [-.05, .4, .5]]) mesh(g, new T.BoxGeometry(.45, .05, .02), colour, 1, false).position.set(x, y, .13), g.children.at(-1).rotation.z = a; }
  else if (n % 3 === 2) { const m = new T.Mesh(new T.BoxGeometry(.12, 1.2, 1.3), new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: .45 })); m.position.y = .65; g.add(m);
    for (const s of [-.68, .68]) mesh(g, new T.BoxGeometry(.14, 1.3, .08), 0x444a5a).position.set(0, .65, s); }
  else { const m = mesh(g, new T.BoxGeometry(.8, .8, .8), colour); m.position.y = .4; m.rotation.y = .3 + n;
    for (const y of [-.28, .28]) mesh(m, new T.BoxGeometry(.84, .08, .84), 0x4a2f18, 0, false).position.y = y; }
  scene.add(g); return { g, pos: g.position, alive: true, colour, n };
}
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

  const roof = new T.Group(); scene.add(roof); let moving = [], name = null, fall = null, clock = 0;
  // rain, snow or petals drifting across the fight
  function weather(n, color, size, vy, vx, sway) {
    const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = -11 + rnd() * 22; pos[i * 3 + 1] = rnd() * 9; pos[i * 3 + 2] = -9 + rnd() * 16; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(g, new T.PointsMaterial({ color, size, transparent: true, opacity: .75, depthWrite: false })); p.frustumCulled = false; roof.add(p); fall = { g, vy, vx, sway };
  }
  function set(key, colour = 1, rain = false) {
    api.ice = key === 'snow'; const wet = api.wet = rain || key === 'market' || key === 'subway';
    roof.visible = true; const P = PLACES[key], id = key + colour.toFixed(2) + wet;
    place = { ...P, sky: P.sky.map(c => '#' + new T.Color(grey(c, colour)).getHexString()), fog: grey(P.fog, colour), floor: grey(P.floor, colour), line: grey(P.line, colour), wall: grey(P.wall, colour) };
    win.color.setHex(grey(0xffd28a, colour)); if (name === id) return; name = id; fall = null;
    scene.background = skyOf(id, place.sky); scene.fog = new T.Fog(place.fog, 26, 70); roof.clear(); moving = [];
    const tint = c => grey(c, colour);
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
    city.visible = !['subway', 'harbour', 'factory', 'sky', 'highway'].includes(key);
    // decorations
    const D = (w, h, d, c, x, y, z, line = true) => block(w, h, d, tint(c), x, y, z, line);
    const rod = (r0, r1, h, c, x, y, z, n = 14) => { const m = mesh(roof, new T.CylinderGeometry(r1, r0, h, n), tint(c)); m.position.set(x, y, z); m.castShadow = false; return m; };
    const lamp = (r, c, x, y, z) => { const m = mesh(roof, new T.SphereGeometry(r, 12, 10), tint(c), tint(c), false); m.material = new T.MeshBasicMaterial({ color: tint(c) }); m.position.set(x, y, z); m.castShadow = false; return m; };
    const flat = (w, h, c, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: tint(c) })); m.position.set(x, y, z); m.rotation.x = -Math.PI / 2; roof.add(m); return m; };
    const back = -HALF_Z;
    if (key === 'home') {
      for (const [r, c, z, o] of [[5.5, 0xffb070, -30.2, .35], [4, 0xffd9a0, -30, 1]]) { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: tint(c), fog: false, transparent: o < 1, opacity: o })); m.position.set(1.5, -1.5, z); roof.add(m); }
      city.visible = false;
      for (let i = 0; i < 16; i++) { const w = 1.8 + rnd() * 2, h = 4 + rnd() * 5, x = -16 + i * 2.2, far = i % 2; D(w, h, 1, far ? 0x4a3670 : 0x2a2256, x, -11 + h / 2 + far * 1.5, -17 - far * 5, false);
        for (let k = 0; k < 6; k++) if (rnd() < .5) lamp(.09, 0xffd28a, x + (rnd() - .5) * w * .7, -11 + h + far * 1.5 - .5 - k * .6, -16.4 - far * 5); }
    }
    if (key === 'harbour') {
      flat(90, 50, 0x27547a, 0, -2, -28);
      for (let i = 0; i < 70; i++) moving.push({ g: flat(.8 + rnd() * 1.8, .08, i % 3 ? 0x5f93b8 : 0xffd9a0, -20 + rnd() * 40, -1.97, -6 - rnd() * 22), speed: .5 + rnd(), from: -20, to: 20 });
      [[0x2f7d8c, -6, 0], [0xd8872a, -6, 1], [0x4a6ab0, 6, 0]].forEach(([c, x, k]) => { D(2.4, 1.1, 1.2, c, x, .55 + k * 1.1, back - 1); for (let i = -2; i <= 2; i++) D(.07, .9, .03, 0x14182c, x + i * .4, .55 + k * 1.1, back - .38, false); });
      for (let x = -3; x <= 3; x += 2) rod(.22, .18, .55, 0x2b2b33, x, .27, back - .45);
      for (const x of [-6.6, -2.2, 2.2, 6.6]) D(.4, 2, .4, 0x3a2f28, x, -1.1, back - .6, false);
      for (const x of [3.2, 6.4]) D(.35, 9, .35, 0xd9a13a, x, 2, back - 7); D(5, .4, .4, 0xd9a13a, 4.8, 5.2, back - 7); D(9, .3, .3, 0xd9a13a, 1, 4.6, back - 7); D(.05, 2, .05, 0x222222, -2.6, 3.6, back - 7, false); D(1.8, .9, 1, 0x4a6ab0, -2.6, 2.2, back - 7);
      D(9, 1.6, 2.4, 0x2a2d48, -6, -1, back - 9); D(9.2, .4, 2.5, 0xe8e2d6, -6, 0, back - 9); [0x2f7d8c, 0xd8872a, 0x6a8a4a, 0x4a6ab0].forEach((c, i) => D(1.6, .9, 1.6, c, -8.6 + i * 1.75, .65, back - 9));
    }
    if (key === 'temple') {
      for (let x = -6.6; x <= 6.6; x += .66) { const t = rod(.11, .11, HALF_Z * 2, 0x3d7470, x, -.02, 0, 8); t.rotation.x = Math.PI / 2; t.scale.z = .35; }
      for (const s of [-1, 1]) for (const z of [-HALF_Z - .25, HALF_Z + .25]) { const tip = D(1.1, .2, .3, 0xc9962f, s * (HALF_X + .6), .42, z); tip.rotation.z = s * .6; }
      const pagoda = (px, pz, tiers) => { for (let i = 0; i < tiers; i++) { const w = 4.4 - i * .7, y = -5 + i * 2.2; D(w * .6, 1.6, w * .6, 0x8a4a4a, px, y + .8, pz, false); D(w * .45, .5, .1, 0xffd28a, px, y + .9, pz + w * .3 + .02, false); const r = mesh(roof, new T.ConeGeometry(w * .75, .85, 4), tint(0x2f5a5a)); r.position.set(px, y + 2, pz); r.rotation.y = Math.PI / 4; } rod(.06, .06, 1.4, 0xc9962f, px, -4.4 + tiers * 2.2, pz); };
      pagoda(5.4, back - 6, 4); pagoda(-5.8, back - 9, 4);
      for (let x = -6; x <= 6; x += 1.5) { const y = 2.7 - Math.cos(x / 6 * Math.PI / 2) * .6; D(1.52, .03, .03, 0x222222, x, y, back - .7, false); lamp(.2, 0xffb020, x, y - .28, back - .7); }
      for (const x of [-6.2, 6.2]) rod(.09, .09, 2.8, 0x3a2030, x, 1.3, back - .7);
      weather(140, tint(0xffc0d0), .12, .7, .8, .9);
    }
    if (key === 'subway') {
      D(22, 7, .4, 0xc7d2cc, 0, 1, back - 4.4); D(22, .5, .5, 0x2a9d8f, 0, 2.6, back - 4.1, false); D(22, .5, .5, 0x2a9d8f, 0, .3, back - 4.1, false);
      for (let x = -7; x <= 7; x += 4.6) { D(.6, 6, .6, 0x3a5a6a, x, 1.5, back - .9); D(.75, .2, .75, 0xf4b62a, x, 1.2, back - .9, false); }
      D(22, .12, .12, 0x8d877d, 0, -.35, back - 2); D(22, .12, .12, 0x8d877d, 0, -.35, back - 3);
      const train = new T.Group(); roof.add(train); train.position.set(-30, 0, back - 2.5);
      for (let c = 0; c < 3; c++) { const car = mesh(train, new T.BoxGeometry(6.6, 2.4, 1.2), tint(0xd8d4c8)); car.position.set(c * 6.9, 1, 0); const band = mesh(train, new T.BoxGeometry(6.62, .4, 1.22), tint(0x2f5fb0), 0, false); band.position.set(c * 6.9, .5, 0);
        for (let i = -2; i <= 2; i++) { const w = mesh(train, new T.BoxGeometry(.8, .7, .05), tint(0xffe2a0), .25, false); w.position.set(c * 6.9 + i * 1.2, 1.55, .63); } }
      moving.push({ g: train, speed: 15, from: -70, to: 45 });
      for (let x = -7.5; x <= 7.5; x += 3) lamp(.16, 0xeaf6ff, x, 3.6, back - .9);
    }
    if (key === 'highway') {
      flat(90, 40, 0x2c2f3c, 0, -.75, -26);
      for (let i = 0; i < 24; i++) moving.push({ g: flat(2, .18, 0xf4e8c0, -36 + i * 3, -.7, -7 - (i % 3) * 2.6), speed: 24, from: -36, to: 36 });
      for (let i = 0; i < 4; i++) { const g = new T.Group(); roof.add(g); g.position.set(-24 + i * 13, .35, back - 2.6 - (i % 2) * 3);
        const body = mesh(g, new T.BoxGeometry(3.4, 1.3, 1.6), tint([0xd8872a, 0x2f7d8c, 0x6a5ab0, 0xd9b13a][i])); body.position.y = .1; const cab = mesh(g, new T.BoxGeometry(1.1, 1, 1.5), tint(0xe8e2d6)); cab.position.set(2.3, -.05, 0);
        for (const x of [-1.2, .8, 2.4]) { const w = mesh(g, new T.CylinderGeometry(.4, .4, 1.8, 12), 0x14141c); w.rotation.x = Math.PI / 2; w.position.set(x, -.7, 0); } moving.push({ g, speed: 5 + i * 1.5, from: -30, to: 30 }); }
      for (let i = 0; i < 5; i++) { const g = new T.Group(); roof.add(g); g.position.set(-28 + i * 13, 0, back - 10); const p = mesh(g, new T.BoxGeometry(.25, 7, .25), tint(0x3a4058)); p.position.y = .8; const h = mesh(g, new T.BoxGeometry(1.4, .18, .25), tint(0x3a4058)); h.position.set(.6, 4.3, 0); moving.push({ g, speed: 22, from: -32, to: 34 }); }
    }
    if (key === 'factory') {
      D(24, 9, .5, 0x3a2e2c, 0, 1.5, back - 5.5); for (let x = -8; x <= 8; x += 4) { D(1.6, 2.2, .1, 0xffa03a, x, 2.2, back - 5.2, false); D(.1, 2.2, .12, 0x241c1c, x, 2.2, back - 5.14, false); D(1.6, .1, .12, 0x241c1c, x, 2.2, back - 5.14, false); }
      D(15, .35, 1.1, 0x2b2b33, 0, .5, back - 1.6); for (let x = -7; x <= 7; x += 3.5) D(.25, 1, .9, 0x6a6a74, x, 0, back - 1.6);
      for (let i = 0; i < 6; i++) { const b = D(.9, .7, .8, i % 2 ? 0xa06a3c : 0x8d877d, -8 + i * 3, 1.05, back - 1.6); moving.push({ g: b, speed: -2, from: -8, to: 8 }); }
      for (const x of [-5, 5]) { rod(1.1, .9, 3, 0x5a4a44, x, 1.4, back - 3.6); lamp(.55, 0xff8a20, x, 1.1, back - 2.6); rod(.3, .3, 4, 0x3a3a44, x, 4.6, back - 3.6); }
      for (const y of [3.4, 4.1]) { const p = rod(.2, .2, 20, 0x8a5a40, 0, y, back - 4.6); p.rotation.z = Math.PI / 2; }
      weather(70, 0xffa040, .09, -1.1, .4, .6);
    }
    if (key === 'snow') {
      for (const [x, z, s] of [[-6, back - 1.6, 1], [-4.4, back - 2.8, .8], [4.8, back - 2, 1.1], [6.6, back - 3.4, .8], [0, back - 4, .7]]) { rod(.14 * s, .12 * s, .8 * s, 0x5a3b30, x, .4 * s, z); for (let i = 0; i < 3; i++) { const c = mesh(roof, new T.ConeGeometry((1 - i * .25) * s, 1.1 * s, 9), tint(0x2f6a5a)); c.position.set(x, (1.1 + i * .65) * s, z); const cap = mesh(roof, new T.ConeGeometry((.55 - i * .12) * s, .5 * s, 9), tint(0xf4f8ff), 0, false); cap.position.set(x, (1.45 + i * .65) * s, z); } }
      D(3, 1.6, 1.6, 0x8a4a4a, -1.4, .8, back - 3); const r = mesh(roof, new T.ConeGeometry(2.4, 1.1, 4), tint(0xeef3ff)); r.position.set(-1.4, 2.1, back - 3); r.rotation.y = Math.PI / 4; D(.7, .5, .05, 0xffd28a, -1.4, .9, back - 2.17, false);
      for (let i = 0; i < 16; i++) { const m = mesh(roof, new T.SphereGeometry(.2 + rnd() * .3, 10, 8), tint(0xf4f8ff), 0, false); m.position.set(-7 + rnd() * 14, -.02, back - .1 - rnd() * .5); m.scale.y = .5; }
      weather(260, 0xffffff, .1, 1.1, .5, .7);
    }
    if (key === 'sky') {
      for (let i = 0; i < 26; i++) { const c = mesh(roof, new T.SphereGeometry(1 + rnd() * 1.6, 10, 8), tint(0xc8b0e8), .15, false); c.position.set(-24 + rnd() * 48, -1.2 + rnd() * 1.6, -9 - rnd() * 10); c.scale.y = .35; c.castShadow = false; moving.push({ g: c, speed: .4 + rnd() * .8, from: -26, to: 26 }); }
      for (const x of [-5.4, 5.4]) { rod(.12, .05, 6, 0x8a8fb8, x, 3, back - .8); lamp(.16, 0x6fd8ff, x, 6.1, back - .8); for (let y = 1; y < 5; y += 1.2) D(.8 - y * .1, .08, .08, 0x8a8fb8, x, y, back - .8, false); }
      const dish = mesh(roof, new T.SphereGeometry(1.1, 18, 8, 0, Math.PI * 2, 0, 1), tint(0xd8d8e8)); dish.position.set(2.8, 1.6, back - 1.6); dish.rotation.x = 2; rod(.15, .15, 1.2, 0x6a6a84, 2.8, .5, back - 1.6);
      D(3, 1.2, 1.4, 0x44466a, -2.8, .6, back - 1.4); for (let i = -1; i <= 1; i++) lamp(.08, 0x6fd8ff, -2.8 + i * .8, .8, back - .66);
      weather(90, 0xffd0a0, .08, -.25, 1.6, .4);
    }
    if (key === 'market' || (rain && key !== 'snow')) weather(rain ? 420 : 220, 0x9fc4ff, .07, rain ? 12 : 8, 1, 0);
    if (wet) for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.CircleGeometry(.5 + rnd() * .8, 24), new T.MeshBasicMaterial({ color: tint(0x8fb4e8), transparent: true, opacity: .22, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(-6 + rnd() * 12, .016 + i * .0007, -3.6 + rnd() * 7); m.scale.y = .6; roof.add(m); }
    if (api.ice) for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(.8 + rnd() * 2, .07), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = .5; m.position.set(-6 + rnd() * 12, .018, -3.6 + rnd() * 7); roof.add(m); }
    // neon: a bright frame with shapes inside, so no words to translate
    const neon = (x, y, z, c, shape) => { const bar = (w, h, dx, dy, a = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .06), new T.MeshBasicMaterial({ color: tint(c) })); m.position.set(x + dx, y + dy, z); m.rotation.z = a; roof.add(m); };
      D(1.6, 1.2, .1, 0x14142a, x, y, z - .1, false); for (const s of [-1, 1]) { bar(1.6, .07, 0, s * .6); bar(.07, 1.2, s * .8, 0); }
      if (shape === 0) { bar(.9, .12, 0, .2, .6); bar(.9, .12, 0, -.2, -.6); } if (shape === 1) { bar(.1, .8, -.3, 0); bar(.1, .6, 0, 0); bar(.1, .8, .3, 0); } if (shape === 2) { bar(.7, .12, 0, 0, .785); bar(.7, .12, 0, 0, -.785); } };
    if (key === 'market') { neon(-6.4, 3.7, -HALF_Z - 1.5, 0xff4fa0, 0); neon(6.3, 3.4, -HALF_Z - 1.5, 0x4ff0e0, 1); }
    if (key === 'roof') { neon(-4.6, 2, -HALF_Z - .78, 0x4ff0e0, 2);
      for (const y of [3.2, 3.6]) { const l = D(16, .025, .025, 0x11121e, 0, y, -HALF_Z - 1.1, false); l.rotation.z = (y - 3.4) * .12; }
      for (const x of [-7.4, 7.4]) D(.14, 3.8, .14, 0x2a2238, x, 1.9, -HALF_Z - 1.1); }
    if (key === 'sky') neon(-2.8, 1.9, -HALF_Z - 1.4, 0xb98aff, 0);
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
      for (let i = 0; i < 15; i++) { const l = mesh(roof, new T.SphereGeometry(.17, 12, 10), colors[i % 4], .55, false); l.position.set(-7 + i, 3.3 - Math.sin(i / 14 * Math.PI) * .5, -HALF_Z - .6); }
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
        const lamp = mesh(g, new T.SphereGeometry(.25, 10, 8), 0xffd28a, .5, false); lamp.position.y = 3.7;
        moving.push({ g, speed: 17, from: -30, to: 36 }); }
      for (let i = 0; i < 10; i++) { const b = block(3, .15, .25, 0x2b3a40, -30 + i * 7, -3.6, HALF_Z + 2, false); moving.push({ g: b, speed: 22, from: -35, to: 35 }); }
      for (const x of [-4.2, 0, 4.2]) block(1.6, .1, 1, 0x3a1a1c, x, .02, -2.8, false);
    }
  }
  function update(dt) {
    clock += dt;
    for (const o of moving) { const p = o.g.position; p.x -= o.speed * dt; if (p.x < o.from) p.x += o.to - o.from; else if (p.x > o.to) p.x -= o.to - o.from; }
    if (fall) { const a = fall.g.attributes.position;
      for (let i = 0; i < a.count; i++) { let y = a.getY(i) - fall.vy * dt, x = a.getX(i) - (fall.vx + Math.sin(clock * 1.7 + i) * fall.sway) * dt;
        if (y < 0) y += 9; else if (y > 9) y -= 9; if (x < -11) x += 22; else if (x > 11) x -= 22; a.setXY(i, x, y); }
      a.needsUpdate = true; }
  }
  const api = { set, update, sun, city, roof, ice: false, wet: false };
  set('roof');
  return api;
}
export function makeBarrel(scene, x, z) {
  const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  const b = mesh(g, new T.CylinderGeometry(.36, .36, .9, 18), 0xf4b62a); b.position.y = .45;
  for (const y of [.18, .72]) { const r = mesh(g, new T.CylinderGeometry(.38, .38, .08, 18), 0x22222c, 0, false); r.position.y = y; }
  const s = mesh(g, new T.BoxGeometry(.22, .22, .04), 0x22222c, 0, false); s.position.set(0, .45, .36); s.rotation.z = .785;
  return { g, pos: g.position, alive: true };
}
