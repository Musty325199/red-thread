// Road chases: bike against bikes, or bike against an armoured truck.
import * as T from '../vendor/three.module.min.js';
import { GUARD, V, mesh, Rig } from './rig.js';
import { input, take } from './input.js';
import { sfx } from './sfx.js';

const Z = 1.5, SPEED = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SIT = { ...GUARD, hip: [0, .82, -.14], lean: [0, .34], lh: [.24, 1.14, .5], rh: [-.24, 1.14, .5], lf: [.24, .3, .22], rf: [-.24, .3, .22] };
const HITR = { ...SIT, rh: [-.98, 1.22, .15], tw: .5 }, HITL = { ...SIT, lh: [.98, 1.22, .15], tw: -.5 };
function bike(colour) {
  const g = new T.Group();
  const b = (w, h, d, c, x, y, z) => { const m = mesh(g, new T.BoxGeometry(w, h, d), c); m.position.set(x, y, z); return m; };
  g.wheels = [-.72, .76].map(z => { const w = mesh(g, new T.TorusGeometry(.3, .11, 8, 18), 0x14141c); w.rotation.y = Math.PI / 2; w.position.set(0, .34, z); return w; });
  b(.3, .28, 1.05, colour, 0, .56, 0); b(.34, .22, .4, colour, 0, .72, .34); b(.26, .1, .55, 0x22222c, 0, .73, -.28); b(.1, .84, .1, 0x8d877d, 0, .72, .64).rotation.x = -.31; b(.3, .28, .2, colour, 0, .9, .6);
  b(.6, .06, .06, 0x22222c, 0, 1.1, .52); b(.14, .14, .06, 0xffe2a0, 0, .92, .73); b(.14, .14, .5, 0x8d877d, .2, .36, -.55);
  return g;
}
function rider(style, colour, outfit) {
  const root = new T.Group(), r = new Rig(style, outfit); r.apply(SIT); root.add(bike(colour), r.root); return { root, rig: r };
}
export class Ride {
  constructor(scene, fx, hooks, game, world) { Object.assign(this, { scene, fx, hooks, game, world }); this.group = null; }
  stop() { if (this.group) this.scene.remove(this.group); this.group = null; const h = this.game.hero.rig.root; if (this.mine) { this.scene.remove(this.mine); this.mine = null; } h.rotation.z = 0; }
  start(level, load) {
    this.stop(); const g = this.game; g.clear(); g.running = false; g.hazards.set(null); g.dress(load.outfit); this.world.set('highway', 1); this.world.roof.visible = false;
    this.group = new T.Group(); this.scene.add(this.group);
    const h = g.hero; h.pos.set(0, 0, Z); h.face = Math.PI; h.set('free'); h.rig.arm(null); h.rig.root.visible = true; Object.assign(h, { hp: load.hp, hpMax: load.hp, alive: true, safe: 0, rage: 0, grab: null });
    this.mine = bike(0xe52d3f); this.scene.add(this.mine);
    const truck = level.ride === 'truck', stage = level.stage;
    Object.assign(this, { truck, stage, dist: 0, clock: 0, over: false, shake: 0, hop: 0, act: 0, side: 1, cool: 0, items: [], riders: [], kos: 0, need: Math.min(14, 7 + stage), leader: null, lorry: null, doneT: 0, dA: 10, nextRider: 1.2, nextItem: 3, hp: truck ? 14 + stage * 2 : 5 + Math.floor(stage / 2), hitT: 0 });
    const box = (w, hh, d, c, x, y, z, parent = this.group) => { const m = mesh(parent, new T.BoxGeometry(w, hh, d), c); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; return m; };
    box(9, .4, 90, 0x2c2f3c, 0, -.2, -25); for (const x of [-4.4, 4.4]) { box(.2, .5, 90, 0x8d877d, x, .25, -25); box(.1, .06, 90, 0xf4b62a, x * .9, .02, -25); }
    this.scroll = [];
    const add = (o, base, span) => this.scroll.push({ o, base, span });
    for (let i = 0; i < 20; i++) for (const x of [-1.4, 1.4]) add(box(.12, .02, 1.8, 0xf4e8c0, x, .02, 0), i * 4, 80);
    for (let i = 0; i < 6; i++) { const l = new T.Group(); this.group.add(l); const s = i % 2 ? 1 : -1; box(.18, 4, .18, 0x3a4058, s * 5, 2, 0, l); box(1.2, .12, .18, 0x3a4058, s * 4.5, 4, 0, l); box(.4, .16, .3, 0xffe2a0, s * 4, 3.9, 0, l); add(l, i * 13, 78); }
    for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, w = 3 + (i * 7) % 4, hh = 5 + (i * 5) % 9, l = new T.Group(); this.group.add(l);
      box(w, hh, w, [0x2a2256, 0x3a2e60, 0x22264a][i % 3], s * (10 + (i % 4)), hh / 2 - 4, 0, l); for (let k = 0; k < 4; k++) box(.3, .4, .05, 0xffd28a, s * (10 + (i % 4)) + (k % 2 - .5) * w * .5, hh - 5 - k * .9, w / 2 + .03, l); add(l, i * 3.5, 84); }
    if (truck) {
      const t = this.lorry = new T.Group(); this.group.add(t);
      box(4.2, 2.6, 4.6, 0x3d4a63, 0, 1.85, -2.3, t); box(4.3, .3, 4.7, 0xc9962f, 0, 3.25, -2.3, t); box(3.2, 1.8, 1.6, 0x1d2233, 0, 1.45, -5.4, t);
      for (const x of [-1, 1]) box(1.7, 2, .12, 0x2b3550, x, 1.8, .06, t); for (const x of [-1.8, 1.8]) box(.35, .25, .1, 0xff3040, x, .75, .1, t);
      for (const x of [-1.9, 1.9]) for (const z of [-.8, -3.8, -5.6]) { const w = mesh(t, new T.CylinderGeometry(.55, .55, .5, 16), 0x14141c); w.rotation.z = Math.PI / 2; w.position.set(x, .55, z); }
    }
    this.place(0); g.scarf.reset(g.neckPoint());
  }
  objective() { if (this.truck) return `WRECK THE TRUCK ${Math.max(0, this.hp)}`; return this.leader ? `THE LEADER ${Math.max(0, this.hp)}` : `RIDERS ${this.kos}/${this.need}`; }
  gapAhead() { return null; }
  z(ahead) { return Z - ahead; }
  near() { const x = this.game.hero.pos.x; return this.riders.filter(r => !r.fly && r.a > -1.6 && r.a < 2.6 && Math.abs(r.x - x) < 2.7); }
  hint() {
    const x = this.game.hero.pos.x;
    if (this.items.some(i => !i.fly && i.a > 0 && i.a < 3 && Math.abs(i.x - x) < 1)) return this.truck ? 'attack' : 'dodge';
    if (this.near().length) return 'attack';
    if (this.cool <= 0 && (this.truck ? this.dA < 9 : this.riders.some(r => !r.fly && r.a > 1 && r.a < 10))) return 'scarf';
    return null;
  }
  stumble(dmg) {
    const h = this.game.hero; if (this.hitT > 0 || this.over) return;
    this.hitT = .9; h.hp = Math.max(0, h.hp - Math.round(dmg * this.game.load.diff.dmg)); this.shake = .35; sfx.hurt(); this.hooks.flash(); this.hooks.buzz(45);
    if (h.hp <= 0) this.end(false);
  }
  end(won) {
    if (this.over) return; this.over = true; const h = this.game.hero;
    this.hooks.over(won, { kos: this.kos, best: this.kos, hp: h.hp / h.hpMax * 100, time: this.clock });
  }
  knock(r) {
    if (r === this.leader) { if (r.safe > 0) return; r.safe = .7; this.hp--; sfx.heavy(); this.fx.sparks(V(r.x, 1.2, this.z(r.a)), 0xffc23a, 20, 9); this.shake = .2; if (this.hp > 0) return; }
    r.fly = 1; this.kos++; sfx.heavy(); sfx.grunt(1); this.fx.sparks(V(r.x, 1, this.z(r.a)), 0xffc23a, 18, 8); this.shake = .2;
    if (r === this.leader) { this.hooks.toast('LEADER DOWN'); this.doneT = 1.1; }
  }
  wreck(n) { if (this.hp <= 0) return; this.hp -= n; this.shake = .25; sfx.boom(); this.fx.sparks(V(this.lorry.position.x, 1.6, this.z(this.dA)), 0xffb020, 24, 10);
    if (this.hp <= 0) { this.hooks.toast('TRUCK STOPPED'); this.fx.ring(V(0, .1, this.z(this.dA)), 0xffc860, .5, 5, .6); this.doneT = 1.4; } }
  drop(a, x) {
    const barrel = this.truck, m = barrel ? mesh(this.group, new T.CylinderGeometry(.4, .4, 1, 14), 0xf4b62a) : mesh(this.group, new T.BoxGeometry(1.4, .6, .35), 0xd8872a);
    if (barrel) m.rotation.z = Math.PI / 2; this.items.push({ m, a, x, fly: 0, hit: false });
  }
  addRider(a) {
    const x = clamp(this.game.hero.pos.x + (Math.random() < .5 ? -1.8 : 1.8), -3.2, 3.2);
    const r = rider(Math.random() < .3 ? 'shadow' : 'grunt', 0x4a5070); this.group.add(r.root); Object.assign(r, { a, x: x > 0 ? 3.6 : -3.6, want: x, wait: 1.2, wind: 0, fly: 0, safe: 0 }); this.riders.push(r);
  }
  place(dt) {
    const g = this.game, h = g.hero;
    for (const s of this.scroll) s.o.position.z = Z + 8 - (((s.base - this.dist) % s.span) + s.span) % s.span;
    const y = this.hop > 0 ? Math.sin((1 - this.hop / .6) * Math.PI) * 1.2 : 0, lean = -input.x * .22;
    h.pos.y = y; this.mine.position.set(h.pos.x, y, Z); this.mine.rotation.set(0, Math.PI, -lean);
    h.animate(Math.max(dt, .016), this.act > 0 ? (this.side > 0 ? HITR : HITL) : SIT, dt ? 26 : 90); h.rig.root.rotation.z = lean;
    for (const w of this.mine.wheels) w.rotation.x += dt * 20;
    for (const r of this.riders) { r.root.position.x = r.x; r.root.position.z = this.z(r.a); r.root.rotation.y = Math.PI; }
    for (const i of this.items) i.m.position.set(i.x, i.y ?? (this.truck ? .4 : .3), this.z(i.a));
    if (this.lorry) { this.dA = this.hp > 0 ? 10.5 + Math.sin(this.clock * .5) * 4 : (this.dA ?? 10) - dt * 6; this.lorry.position.set(Math.sin(this.clock * .8) * 1.2, 0, this.z(this.dA)); this.lorry.rotation.y = this.hp > 0 ? 0 : (this.lorry.rotation.y + dt * .8); }
  }
  update(dt) {
    const g = this.game, h = g.hero; if (this.over) { g.fx.update(dt); return; }
    this.clock += dt; this.dist += SPEED * dt; this.hop -= dt; this.act -= dt; this.cool -= dt; this.hitT -= dt; this.shake = Math.max(0, this.shake - dt * 1.4); h.time += dt;
    if (this.doneT && (this.doneT -= dt) <= 0) return this.end(true);
    h.pos.x = clamp(h.pos.x + input.x * 7.5 * dt, -3.4, 3.4);
    if (take('dodge') && this.hop <= 0) { this.hop = .6; sfx.swish(); }
    if (take('attack', 300) && this.act <= -.1) {
      this.act = .3; sfx.swish(); const near = this.near(), item = this.truck && this.items.find(i => !i.fly && i.a > -.4 && i.a < 3 && Math.abs(i.x - h.pos.x) < 1.2);
      this.side = near[0] ? Math.sign(near[0].x - h.pos.x) || 1 : -this.side;
      near.forEach(r => this.knock(r)); if (item) { item.fly = 1; item.hit = true; sfx.heavy(); }
    }
    if (take('scarf') && this.cool <= 0) {
      this.cool = 1.3; const r = this.riders.filter(r => !r.fly && r.a > -1 && r.a < 10).sort((a, b) => a.a - b.a)[0];
      if (r) { sfx.whip(); const p = V(r.x, 1.2, this.z(r.a)); g.scarf.strike(() => p); this.knock(r); }
      else if (this.truck && this.dA < 9.5) { sfx.whip(); const t = this.lorry; g.scarf.strike(() => V(t.position.x, 1.8, t.position.z)); this.wreck(1); }
    }
    // riders come alongside and swing at you
    if (!this.leader && !this.doneT) {
      const alive = this.riders.filter(r => !r.fly).length;
      if (!this.truck && this.kos >= this.need && !alive) { const r = rider('boss', 0xc9962f, { body: 0xc9962f, joint: 0x4a3805, eye: 0xffffff, t: 1.5, size: 1.2 }); this.group.add(r.root); Object.assign(r, { a: 18, x: 0, want: 0, wait: 3, wind: 0, fly: 0, safe: 0 }); this.riders.push(r); this.leader = r; this.hooks.toast('THERE IS THE LEADER'); sfx.boom(); }
      else if ((this.nextRider -= dt) <= 0 && alive < (this.truck ? 1 : this.stage > 3 ? 3 : 2) && (this.truck || this.kos + alive < this.need)) { this.addRider(Math.random() < .5 ? -7 : 16); this.nextRider = this.truck ? 6 : 1.8; }
    }
    for (const r of this.riders) {
      if (r.fly) { r.fly -= dt * 1.4; r.a -= dt * 9; r.x += dt * (r.x >= h.pos.x ? 5 : -5); r.root.rotation.z += dt * 8; r.root.position.y += dt * 3; if (r.fly <= 0) { this.group.remove(r.root); r.gone = true; } continue; }
      r.safe -= dt; r.wait -= dt; for (const w of r.root.children[0].wheels) w.rotation.x += dt * 20;
      const boss = r === this.leader, want = boss ? (this.clock % 6 < 3.5 ? 6 : 1) : 0;
      r.a += clamp(want - r.a, -1, 1) * dt * (boss ? 5 : 6);
      if (r.wind <= 0) r.want = clamp(boss && want > 3 ? Math.sin(this.clock * 1.6) * 2.6 : h.pos.x + (r.x > h.pos.x ? 1.6 : -1.6), -3.6, 3.6);
      r.x += clamp(r.want - r.x, -1, 1) * dt * 3.2;
      if (boss && want > 3 && (r.drop = (r.drop ?? 1.6) - dt) <= 0) { r.drop = Math.max(1, 2 - this.stage * .1); this.drop(r.a - .8, r.x); }
      if (r.wind > 0) { r.wind -= dt; if (r.wind <= 0) { r.wait = 2; if (Math.abs(r.a) < 1.6 && Math.abs(r.x - h.pos.x) < 2.3 && this.hop <= 0) this.stumble(9); r.rig.apply(SIT); } }
      else if (r.wait <= 0 && Math.abs(r.a) < 1.1 && Math.abs(r.x - h.pos.x) < 2.2) { r.wind = .75; r.rig.apply({ ...SIT, [r.x > h.pos.x ? 'rh' : 'lh']: [r.x > h.pos.x ? -.6 : .6, 1.8, -.1] }); sfx.warn(); }
    }
    this.riders = this.riders.filter(r => !r.gone);
    // barrels from the truck, barriers on the road
    if ((this.nextItem -= dt) <= 0 && !this.doneT) {
      if (this.truck) { this.drop(this.dA - .5, clamp(h.pos.x + (Math.floor(Math.random() * 3) - 1) * 1.8, -3, 3)); this.nextItem = Math.max(.8, 1.7 - this.stage * .1); }
      else { this.drop(22, (Math.floor(Math.random() * 3) - 1) * 2.4); this.nextItem = Math.max(1.4, 3.2 - this.stage * .2); }
    }
    for (const i of this.items) {
      if (i.fly) { i.a += dt * 20; i.y = (i.y ?? .4) + dt * 4; i.m.rotation.x += dt * 12; if (i.hit && this.truck && i.a >= this.dA - .3) { this.wreck(2); i.gone = true; } if (i.a > 25) i.gone = true; continue; }
      i.a -= (this.truck ? 8 : SPEED * .75) * dt; if (this.truck) i.m.rotation.x += dt * 9;
      if (!i.hit && Math.abs(i.a) < .6 && Math.abs(i.x - h.pos.x) < .95 && this.hop <= .05) { i.hit = true; i.gone = true; this.fx.sparks(V(i.x, .6, Z), 0xffb020, 16, 7); this.stumble(12); }
      if (i.a < -8) i.gone = true;
    }
    this.items = this.items.filter(i => { if (i.gone) this.group.remove(i.m); return !i.gone; });
    this.place(dt);
    g.scarf.update(Math.min(dt, .033), g.neckPoint(), V(0, .1, 1), g.eye);
    g.fx.update(dt);
  }
}
