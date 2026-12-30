// Fighter models and their poses. Characters face +z; their left side is +x.
import * as T from '../vendor/three.module.min.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const ramp = new T.DataTexture(new Uint8Array([95,95,95,255, 175,175,175,255, 255,255,255,255]), 3, 1);
ramp.needsUpdate = true; ramp.minFilter = ramp.magFilter = T.NearestFilter;
const mats = new Map();
export function toon(c, e = 0) {
  const k = c + '/' + e;
  if (!mats.has(k)) mats.set(k, new T.MeshToonMaterial({ color: c, gradientMap: ramp, emissive: c, emissiveIntensity: e }));
  return mats.get(k);
}
const outline = new T.ShaderMaterial({ side: T.BackSide,
  vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.017,1.);}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.02,.02,.05,1.);}' });
const geos = new Map();
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
export function mesh(p, g, c, e = 0, line = true) {
  const m = new T.Mesh(g, toon(c, e)); m.castShadow = true;
  if (line) m.add(new T.Mesh(g, outline));
  p.add(m); return m;
}
const ball = (p, r, c) => mesh(p, geo('s' + r, () => new T.SphereGeometry(r, 18, 14)), c);
const tube = (p, ra, rb, len, c) => mesh(p, geo(`c${ra},${rb},${len}`, () => new T.CylinderGeometry(rb, ra, len, 14, 1, true)), c);
const cone = (p, r, h, c) => mesh(p, geo(`k${r},${h}`, () => new T.ConeGeometry(r, h, 10)), c);
const box = (p, w, h, d, c, e = 0, line = true) => mesh(p, geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), c, e, line);

export function weapon(kind) {
  const G = new T.Group();
  const cyl = (y0, y1, r0, r1, c) => { const m = tube(G, r0, r1, y1 - y0, c); m.position.y = (y0 + y1) / 2; return m; };
  if (kind === 'bow') {
    const arc = mesh(G, new T.TorusGeometry(.42, .028, 8, 24, Math.PI), 0x8a5a2a); arc.rotation.z = -Math.PI / 2;
    cyl(-.42, .42, .006, .006, 0xf4f6fb);
  } else if (kind === 'bat') {
    cyl(-.16, .2, .034, .038, 0x22222a); cyl(.2, .8, .038, .095, 0xc08442);
    ball(G, .095, 0xc08442).position.y = .8;
    for (let i = 0; i < 6; i++) { const a = i * 2.4, n = cone(G, .022, .12, 0xcfd6e0);
      n.position.set(Math.cos(a) * .12, .55 + (i % 3) * .1, Math.sin(a) * .12);
      n.quaternion.setFromUnitVectors(Y, V(Math.cos(a), 0, Math.sin(a))); }
  } else if (kind === 'hammer') {
    cyl(-.25, .75, .042, .042, 0x6b3f1d);
    box(G, .6, .34, .34, 0x596072).position.y = .9;
    for (const s of [-1, 1]) box(G, .07, .4, .4, 0xe8b030).position.set(s * .32, .9, 0);
  } else if (kind === 'spear') {
    cyl(-.55, 1.05, .032, .032, 0x6b3f1d); cone(G, .08, .34, 0xdfe8f5).position.y = 1.22; cyl(.98, 1.08, .055, .055, 0xe52d3f);
  } else if (kind === 'sticks') {
    cyl(-.12, .56, .04, .034, 0x8a5a2a); for (const y of [-.02, .46]) cyl(y, y + .06, .048, .048, 0x22222a);
  } else if (kind === 'chain') {
    cyl(-.1, .1, .036, .036, 0x22222a);
    for (let i = 0; i < 9; i++) { const l = mesh(G, new T.TorusGeometry(.055, .018, 6, 10), 0xaab2c4); l.position.y = .17 + i * .095; l.rotation.y = i % 2 ? Math.PI / 2 : 0; }
    ball(G, .11, 0x596072).position.y = 1.08;
  } else if (kind === 'knives') {
    cyl(-.08, .06, .03, .03, 0x22222a); const b = cone(G, .05, .3, 0xdfe8f5); b.position.y = .21; b.scale.z = .35;
  } else if (kind === 'blade') {
    cyl(-.1, .08, .032, .032, 0x1a1a22);
    const b = cone(G, .07, .55, 0x57f0ff); b.material = toon(0x57f0ff, .8); b.position.y = .38; b.scale.z = .35;
  }
  return G;
}

export const STYLES = {
  hero:   { body: 0xf4f6fb, joint: 0xe52d3f, eye: 0x18e0ff, t: 1, size: 1 },
  grunt:  { body: 0x6d7488, joint: 0x2a2e3c, eye: 0xffffff, t: 1, size: 1 },
  shadow: { body: 0x7a3cf0, joint: 0x1d0f45, eye: 0x57f0ff, t: .86, size: .94 },
  brute:  { body: 0x2f9e57, joint: 0x0f3b22, eye: 0xffd21f, t: 1.7, size: 1.22, pads: true },
  shield:  { body: 0xc98a4a, joint: 0x3a2410, eye: 0xffffff, t: 1.15, size: 1.03 },
  thrower: { body: 0x2a9d8f, joint: 0x0c3a35, eye: 0xffffff, t: .95, size: .96 },
  bomber:  { body: 0x2b2b33, joint: 0xf4b62a, eye: 0xffd21f, t: 1.2, size: .95 },
  archer:  { body: 0x7a8f3a, joint: 0x2a3312, eye: 0xffffff, t: .9, size: 1 },
  friend:  { body: 0x57a0ff, joint: 0x17386b, eye: 0xffffff, t: 1, size: .95 },
  ninja:   { body: 0x1a1c28, joint: 0x3ee0c0, eye: 0x3ee0c0, t: .84, size: .98 },
  guard:   { body: 0x3a4f7a, joint: 0x141c30, eye: 0xffd21f, t: 1.45, size: 1.12 },
  gunner:  { body: 0x8a2f5a, joint: 0x2e0e1e, eye: 0xffffff, t: 1, size: 1 },
  dog:     { body: 0x4a3a30, joint: 0x231a14, eye: 0xffd21f, t: 1, size: 1 },
  drone:   { body: 0x5a6272, joint: 0x22262e, eye: 0x57f0ff, t: 1, size: 1 },
};

const solve = (() => {
  const d = V(), s = V();
  return (a, b, l1, l2, hint, mid, end) => {           // two-bone IK: elbow/knee always bends toward hint
    d.subVectors(b, a); let L = d.length(); d.normalize();
    L = Math.max(Math.abs(l1 - l2) + .02, Math.min(L, l1 + l2 - .002));
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    s.copy(hint).addScaledVector(d, -hint.dot(d)).normalize();
    mid.copy(a).addScaledVector(d, x).addScaledVector(s, h);
    end.copy(a).addScaledVector(d, L);
  };
})();
const seg = (() => { const d = V(); return (m, a, b, len) => {
  d.subVectors(b, a); const L = d.length();
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.y = L / len; }; })();

export class Rig {
  constructor(name, look) {
    const o = this.style = { ...STYLES[name], ...look }, t = o.t, c = o.body;
    this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body);
    this.root.scale.setScalar(o.size);
    const B = this.body;
    this.spine = tube(B, .085 * t, .14 * t, .52, c);
    this.neckM = tube(B, .08 * t, .06 * t, .17, c);
    this.pelvis = ball(B, +(.095 * t).toFixed(3), c); this.chestM = ball(B, +(.14 * t).toFixed(3), c);
    const head = this.head = new T.Group(); B.add(head);
    const hr = o.pads ? .21 : .23; ball(head, hr, c);
    for (const s of [-1, 1]) { const e = box(head, .085, .034, .03, o.eye, 1, false);
      e.position.set(s * .082, .015, hr * .97); e.rotation.set(0, s * .36, s * .32); }
    this.arms = [1, -1].map(s => ({ s,
      clav: tube(B, .1 * t, .09 * t, .22 * t, c), sh: ball(B, +(.09 * t).toFixed(3), c),
      up: tube(B, .085 * t, .066 * t, .36, c), el: ball(B, +(.066 * t).toFixed(3), c),
      lo: tube(B, .066 * t, .052 * t, .35, c), hand: this.fist(B, s, t, o),
      P: V(), M: V(), E: V() }));
    this.legs = [1, -1].map(s => ({ s,
      hp: ball(B, +(.105 * t).toFixed(3), c), up: tube(B, .105 * t, .078 * t, .5, c),
      kn: ball(B, +(.078 * t).toFixed(3), c), lo: tube(B, .078 * t, .058 * t, .49, c),
      foot: this.shoe(B, s, t, o), P: V(), M: V(), E: V() }));
    this.extras(name, B, head, hr);
    this.hip = V(); this.chest = V(); this.neck = V(); this.headP = V(); this._h = V(); this._x = V();
    this.held = null; this.heldKind = null;
  }
  fist(B, s, t, o) { const g = new T.Group(); B.add(g);
    ball(g, +(.085 * t).toFixed(3), o.joint);
    ball(g, +(.038 * t).toFixed(3), o.joint).position.set(-s * .055 * t, .04 * t, .045 * t); return g; }
  shoe(B, s, t, o) { const g = new T.Group(); B.add(g);
    const m = tube(g, .075 * t, .062 * t, .17, o.joint); m.rotation.x = Math.PI / 2; m.position.z = .06;
    ball(g, +(.075 * t).toFixed(3), o.joint).position.z = -.025;
    ball(g, +(.062 * t).toFixed(3), o.joint).position.z = .145; return g; }
  extras(name, B, head, hr) {
    const ring = (p, r, tu, c) => { const m = mesh(p, geo(`t${r},${tu}`, () => new T.TorusGeometry(r, tu, 8, 24)), c); m.rotation.x = Math.PI / 2; return m; };
    const o = this.style;
    if (name === 'hero') {
      if (o.hat === 'band') ring(head, +(hr * .99).toFixed(3), .028, 0xe52d3f).position.y = .085;
      if (o.hat === 'hood') { const h = mesh(head, new T.SphereGeometry(hr * 1.14, 20, 14, 0, Math.PI * 2, 0, 1.12), 0x14161f); h.rotation.x = -.32;
        mesh(head, new T.SphereGeometry(hr * 1.07, 20, 8, 0, Math.PI * 2, 1.75, 1), 0x14161f); }
      if (o.hat === 'straw') { const h = mesh(head, new T.ConeGeometry(.42, .19, 24), 0xc9a45c); h.position.y = .21; ring(head, .2, .022, 0xe52d3f).position.y = .14; }
      if (o.hat === 'mask') mesh(head, new T.SphereGeometry(hr * 1.04, 20, 8, -.2, Math.PI + .4, 1.72, .75), 0x1c2340);
      this.belt = ring(B, .1, .035, 0xe52d3f); this.wrap = ring(B, .105, .05, 0xe52d3f); }
    if (name === 'thrower') { const h = mesh(head, new T.ConeGeometry(.2, .22, 16), 0x12564f); h.position.y = .25; }
    if (name === 'archer') { const h = mesh(head, new T.ConeGeometry(.3, .24, 16), 0x3f4d1c); h.position.y = .2; h.rotation.x = -.25; }
    if (name === 'guard') { const h = mesh(head, new T.SphereGeometry(hr * 1.14, 20, 10, 0, Math.PI * 2, 0, 1.4), 0x1e2c4a); h.position.y = .02; box(head, .34, .09, .05, 0x8fd0ff, .4, false).position.set(0, .03, hr); }
    if (name === 'ninja') { ring(head, +(hr * .99).toFixed(3), .036, 0x3ee0c0).position.y = .09; box(B, .05, .7, .05, 0xdfe8f5, 0, false).position.set(.12, 1.3, -.18); }
    if (name === 'gunner') { const h = mesh(head, new T.CylinderGeometry(hr * .9, hr * 1.05, .14, 16), 0x2e0e1e); h.position.y = .2; box(head, .16, .06, .06, 0xff3040, 1, false).position.set(.08, .03, hr); }
    if (name === 'bomber') { const b = ball(B, .2, 0x15151b); b.position.set(0, 1.25, -.22); const f = ball(B, .045, 0xff8a20); f.position.set(.02, 1.49, -.24); }
    if (name === 'friend') ring(head, +(hr * .99).toFixed(3), .03, 0xffffff).position.y = .09;
    if (name === 'grunt') ring(head, +(hr * .99).toFixed(3), .034, 0x1b1d28).position.y = .09;
    if (name === 'shadow') { const h = mesh(head, new T.SphereGeometry(hr * 1.13, 20, 14, 0, Math.PI * 2, 0, 1.15), 0x231252); h.rotation.x = -.3;
      mesh(head, new T.SphereGeometry(hr * 1.06, 20, 8, 0, Math.PI * 2, 1.75, 1), 0x231252); }
    if (o.horns) for (const s of [-1, 1]) { const k = cone(head, .06, .26, 0xc9a0ff); k.position.set(s * .15, .2, 0); k.rotation.z = -s * .6; }
    if (o.pads) this.pads = [1, -1].map(s => { const g = new T.Group(); B.add(g);
      ball(g, .19, 0x596072).scale.set(1, .75, 1); const k = cone(g, .06, .18, 0xdfe8f5); k.position.set(s * .05, .17, 0); k.rotation.z = -s * .35; return { g, s }; });
  }
  arm(kind) {
    if (this.held) this.arms[1].hand.remove(this.held);
    if (this.off) this.arms[0].hand.remove(this.off);
    this.held = this.off = null; this.heldKind = kind;
    if (kind) { this.held = weapon(kind); this.arms[1].hand.add(this.held); }
    if (kind === 'sticks') { this.off = weapon(kind); this.arms[0].hand.add(this.off); }
  }
  apply(p) {
    const t = this.style.t, hip = this.hip.fromArray(p.hip), chest = this.chest.set(p.lean[0], .52, p.lean[1]).add(hip);
    const neck = this.neck.set(p.lean[0] * .25, .17, .02 + p.lean[1] * .25).add(chest);
    const head = this.headP.set(p.lean[0] * .2, .25, .02 + p.lean[1] * .2).add(neck);
    seg(this.spine, hip, chest, .52); seg(this.neckM, chest, neck, .17);
    this.pelvis.position.copy(hip); this.chestM.position.copy(chest);
    this.head.position.copy(head); this.head.rotation.set(p.nod, p.tw * .25, 0);
    if (this.belt) { this.belt.position.copy(hip).y += .08; this.wrap.position.copy(neck).y += .02; }
    const c = Math.cos(p.tw), s_ = Math.sin(p.tw);
    for (const a of this.arms) {
      const sx = a.s * .21 * t;
      a.P.set(chest.x + sx * c, chest.y + .06, chest.z - sx * s_);
      const target = this._x.fromArray(a.s > 0 ? p.lh : p.rh);
      this._h.set(a.s * .7 * c - .8 * s_, -.5, -.8 * c - a.s * .7 * s_);
      solve(a.P, target, .36, .35, this._h, a.M, a.E);
      seg(a.clav, chest, a.P, .22 * t); a.sh.position.copy(a.P);
      seg(a.up, a.P, a.M, .36); a.el.position.copy(a.M); seg(a.lo, a.M, a.E, .35);
      a.hand.position.copy(a.E);
    }
    for (const l of this.legs) {
      l.P.set(hip.x + l.s * .11 * t, hip.y - .02, hip.z);
      this._x.fromArray(l.s > 0 ? p.lf : p.rf); this._h.set(l.s * .18, .35, 1);
      solve(l.P, this._x, .5, .49, this._h, l.M, l.E);
      l.hp.position.copy(l.P); seg(l.up, l.P, l.M, .5); l.kn.position.copy(l.M); seg(l.lo, l.M, l.E, .49);
      l.foot.position.copy(l.E); l.foot.position.y -= .02;
      l.foot.rotation.set(Math.max(-1.1, Math.min(.5, -(l.E.z - l.M.z) * 1.6)) * (l.E.y > .2 ? 1 : 0), l.s * .22, 0);
    }
    if (this.pads) for (const q of this.pads) q.g.position.set(chest.x + q.s * .44 * c, chest.y + .14, chest.z - q.s * .44 * s_);
    if (this.held) this.held.quaternion.setFromUnitVectors(Y, this._x.fromArray(p.wd).normalize());
    if (this.off) this.off.quaternion.setFromUnitVectors(Y, this._x.set(.2, .9, .4).normalize());
    // whole-body turn for rolls and falls, pivoting about the hips / feet
    const B = this.body; B.rotation.set(0, p.spin, 0); B.position.set(0, 0, 0);
    if (p.roll) { B.rotation.x = p.roll; B.position.set(0, .55 - .55 * Math.cos(p.roll), -.55 * Math.sin(p.roll)); }
    if (p.fall) { B.rotation.x = -p.fall * 1.5; B.position.y = p.fall * .16; }
  }
}

// ---- poses and animation clips
export const GUARD = { hip:[0,.9,0], lean:[0,.08], tw:0, nod:0, lh:[.26,1.3,.38], rh:[-.3,1.2,.24], lf:[.22,.07,.22], rf:[-.26,.07,-.2], wd:[-.15,.9,.35], roll:0, fall:0, spin:0 };
const P = o => ({ ...GUARD, ...o });
export function mix(a, b, k, out = {}) {
  for (const key in GUARD) { const x = a[key], y = b[key];
    out[key] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * k) : x + (y - x) * k; }
  return out;
}
const smooth = k => k * k * (3 - 2 * k);
export function sample(clip, u) {
  if (u <= clip[0][0]) return clip[0][1];
  for (let i = 1; i < clip.length; i++) if (u <= clip[i][0]) {
    const [a, pa] = clip[i - 1], [b, pb] = clip[i];
    return mix(pa, pb, smooth((u - a) / (b - a)));
  }
  return clip[clip.length - 1][1];
}
// clip time is normalised 0..1
export const CLIPS = {
  jab:   [[0,GUARD],[.18,P({lh:[.3,1.32,.2],tw:.1})],[.42,P({lh:[.06,1.38,.95],tw:-.45,lean:[0,.18],lf:[.2,.07,.34]})],[.62,P({lh:[.06,1.38,.9],tw:-.4,lean:[0,.16],lf:[.2,.07,.34]})],[1,GUARD]],
  cross: [[0,GUARD],[.2,P({rh:[-.34,1.28,.04],tw:-.35})],[.45,P({rh:[-.02,1.37,.96],lh:[.25,1.3,.2],tw:.65,lean:[0,.2],hip:[0,.86,.12],lf:[.22,.07,.42]})],[.65,P({rh:[-.02,1.36,.9],tw:.55,lean:[0,.18],hip:[0,.86,.12],lf:[.22,.07,.42]})],[1,GUARD]],
  kick:  [[0,GUARD],[.22,P({rf:[-.18,.55,.1],hip:[0,.94,-.02],lean:[0,-.04],tw:.2})],[.45,P({rf:[-.08,1.12,1.02],hip:[0,.95,.05],lean:[0,-.26],tw:.5,lh:[.45,1.25,.2],rh:[-.45,1.05,-.2]})],[.68,P({rf:[-.08,1.08,.98],hip:[0,.95,.05],lean:[0,-.24],tw:.45,lh:[.45,1.25,.2],rh:[-.45,1.05,-.2]})],[1,GUARD]],
  swingA:[[0,GUARD],[.3,P({rh:[-.55,1.55,-.1],wd:[-.7,.5,-.5],tw:-.7,lean:[0,.05]})],[.52,P({rh:[.05,1.22,.7],wd:[.5,0,.85],tw:.5,lean:[0,.2],lf:[.24,.07,.42],hip:[0,.85,.1]})],[.72,P({rh:[.4,1.05,.4],wd:[.95,-.1,.1],tw:.8,lean:[0,.18],hip:[0,.85,.1]})],[1,GUARD]],
  swingB:[[0,GUARD],[.3,P({rh:[.3,1.5,.1],wd:[.7,.5,-.5],tw:.7})],[.52,P({rh:[-.15,1.2,.72],wd:[-.4,0,.9],tw:-.3,lean:[0,.2],lf:[.24,.07,.42],hip:[0,.85,.1]})],[.72,P({rh:[-.6,1.1,.25],wd:[-.95,-.1,.1],tw:-.75,hip:[0,.85,.1]})],[1,GUARD]],
  smash: [[0,GUARD],[.38,P({rh:[-.2,1.85,-.15],lh:[.12,1.75,-.05],wd:[0,.4,-.9],lean:[0,-.18],hip:[0,.95,0]})],[.56,P({rh:[-.08,.78,.72],lh:[.12,.85,.6],wd:[0,-.35,.95],lean:[0,.34],hip:[0,.7,.14],lf:[.3,.07,.46],nod:.25})],[.8,P({rh:[-.08,.76,.72],lh:[.12,.83,.6],wd:[0,-.4,.9],lean:[0,.34],hip:[0,.7,.14],lf:[.3,.07,.46],nod:.25})],[1,GUARD]],
  whip:  [[0,GUARD],[.2,P({lh:[.4,1.45,-.25],tw:.5})],[.42,P({lh:[.02,1.35,.92],rh:[-.45,1.05,-.15],tw:-.55,lean:[0,.2],lf:[.22,.07,.45],hip:[0,.84,.1]})],[.75,P({lh:[.22,1.2,.35],tw:.1,lean:[0,.02]})],[1,GUARD]],
  throw: [[0,P({lh:[.12,1.2,.6],rh:[-.12,1.2,.6],hip:[0,.8,0]})],[.3,P({lh:[.1,1.35,.55],rh:[-.3,1.3,.5],spin:2.1,hip:[0,.8,0],lf:[.35,.07,.2],rf:[-.35,.07,-.2]})],[.62,P({lh:[.06,1.4,.85],rh:[-.2,1.35,.85],spin:6.283,lean:[0,.22],hip:[0,.82,.1],lf:[.25,.07,.45]})],[1,P({spin:6.283})]],
  dodge: [[0,GUARD],[.15,P({hip:[0,.6,0],lean:[0,.3],lh:[.2,.8,.4],rh:[-.2,.8,.4],lf:[.2,.2,.3],rf:[-.2,.2,.05],nod:.5})],[.5,P({hip:[0,.55,0],lean:[0,.32],lh:[.18,.75,.42],rh:[-.18,.75,.42],lf:[.18,.35,.35],rf:[-.18,.35,.25],nod:.6,roll:3.14})],[.82,P({hip:[0,.6,0],lean:[0,.25],lf:[.22,.12,.25],rf:[-.22,.12,-.1],roll:6.283})],[1,P({roll:6.283})]],
  hurt:  [[0,GUARD],[.25,P({hip:[0,.86,-.14],lean:[0,-.26],nod:-.4,lh:[.55,1.15,.05],rh:[-.55,1.2,0],tw:.25})],[.6,P({hip:[0,.87,-.1],lean:[0,-.16],nod:-.2,lh:[.45,1.15,.2],rh:[-.45,1.15,.1]})],[1,GUARD]],
  fall:  [[0,GUARD],[.3,P({hip:[0,.95,0],lean:[0,-.2],lh:[.6,1.55,0],rh:[-.6,1.55,0],lf:[.2,.35,.35],rf:[-.2,.2,.1],fall:.55,nod:-.3})],[1,P({hip:[0,.9,0],lean:[0,0],lh:[.7,1.25,-.05],rh:[-.7,1.25,-.05],lf:[.25,.1,.12],rf:[-.28,.07,-.05],fall:1,wd:[-1,.1,0]})]],
  windup:[[0,GUARD],[1,P({rh:[-.45,1.7,-.2],wd:[-.3,.6,-.7],lh:[.35,1.25,.45],tw:-.45,lean:[0,-.1],hip:[0,.84,-.05],lf:[.28,.07,.26]})]],
  strike:[[0,P({rh:[-.45,1.7,-.2],wd:[-.3,.6,-.7],tw:-.45,lean:[0,-.1]})],[.3,P({rh:[-.05,.95,.8],wd:[.1,-.2,1],tw:.45,lean:[0,.28],hip:[0,.78,.12],lf:[.26,.07,.46]})],[.7,P({rh:[-.02,.9,.76],wd:[.2,-.3,.9],tw:.5,lean:[0,.26],hip:[0,.78,.12],lf:[.26,.07,.46]})],[1,GUARD]],
  win:   [[0,GUARD],[1,P({rh:[-.35,1.95,.15],lh:[.45,.95,.15],wd:[-.1,1,0],lean:[0,-.05],nod:-.2,hip:[0,.95,0]})]],
};
export function idle(t, armed) {
  const b = Math.sin(t * 3.2) * .018;
  return P({ hip:[0,.9 + b,0], lh:[.26,1.3 + b * 1.6,.38], rh: armed ? [-.36,1.15 + b,.3] : [-.3,1.2 + b * 1.4,.24], wd:[-.1,.85,.45] });
}
export function run(ph, armed) {
  const s = Math.sin(ph), c = Math.cos(ph);
  const foot = (x, a) => [x, .07 + Math.max(0, Math.cos(a)) * .34, Math.sin(a) * .46];
  return P({ hip:[0,.9 + Math.abs(c) * .06,0], lean:[0,.2], tw: s * .22,
    lf: foot(.14, ph), rf: foot(-.14, ph + Math.PI),
    lh:[.3, 1.05 + Math.max(0,-s) * .2, .05 - s * .42], rh: armed ? [-.42,1.05,.15 + s * .15] : [-.3, 1.05 + Math.max(0,s) * .2, .05 + s * .42],
    wd: [-.3,.5,-.8] });
}
