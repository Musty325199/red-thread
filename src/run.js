// Rooftop runs: swing over gaps, roll under bars, smash what is in the way.
import * as T from '../vendor/three.module.min.js';
import { CLIPS, sample, idle, run, V, mesh, Rig } from './rig.js';
import { input, take } from './input.js';
import { sfx } from './sfx.js';

const Z = 1.5, GAP = 4.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Run {
  constructor(scene, fx, hooks, game, world) { Object.assign(this, { scene, fx, hooks, game, world }); this.group = null; this.thief = null; }
  stop() { if (this.group) this.scene.remove(this.group); if (this.thief) this.scene.remove(this.thief.root); this.group = this.thief = null; }
  start(level, load) {
    this.stop(); const g = this.game; g.clear(); g.running = false; g.hazards.set(null); g.dress(load.outfit); this.world.set(level.place, g.colour ?? 1); this.world.roof.visible = false;
    this.group = new T.Group(); this.scene.add(this.group);
    const h = g.hero; h.pos.set(0, 0, Z); h.face = Math.PI; h.set('free'); h.rig.arm(null); h.rig.root.visible = true; Object.assign(h, { hp: load.hp, hpMax: load.hp, alive: true, safe: 0, rage: 0, grab: null });
    Object.assign(this, { dist: 0, falls: 0, over: false, slow: 0, roll: 0, act: 0, swing: null, falling: 0, items: [], gaps: [], clock: 0, shake: 0, lead: 7, chase: !!level.run.chase });
    const box = (w, hh, d, c, x, y, s) => { const m = mesh(this.group, new T.BoxGeometry(w, hh, d), c); m.position.set(x, y, Z - s); m.castShadow = false; m.receiveShadow = true; return m; };
    let s = -8, seed = level.n * 97 + 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < level.run.length; i++) {
      const len = i === 0 ? 24 : 12 + rnd() * 6, end = s + len;
      box(7, 1, len, i % 2 ? 0x3b4061 : 0x454a70, 0, -.5, s + len / 2); box(6.6, 12, len - .4, 0x1d2142, 0, -7, s + len / 2);
      for (const e of [s + .15, end - .15]) box(7, .03, .3, 0xf4b62a, 0, .015, e);
      if (i > 0 && i < level.run.length - 1) {
        const n = len > 14 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const at = s + len * (k + 1) / (n + 1) + (rnd() - .5) * 2, kind = ['bar', 'crate', 'guy'][Math.floor(rnd() * 3)], x = (Math.floor(rnd() * 3) - 1) * 2;
          if (kind === 'bar') { box(7, .3, .3, 0xd8872a, 0, 1.45, at); for (const px of [-3.3, 3.3]) box(.2, 1.5, .2, 0x8d877d, px, .75, at); this.items.push({ kind, s: at, x: 0 }); }
          else if (kind === 'crate') this.items.push({ kind, s: at, x, m: box(2.2, 1.2, .8, 0xa06a3c, x, .6, at) });
          else { const r = new Rig('grunt'); r.root.position.set(x, 0, Z - at); r.apply(idle(0, false)); this.group.add(r.root); this.items.push({ kind, s: at, x, m: r.root }); }
        }
      }
      if (i < level.run.length - 1) {
        this.gaps.push({ s: end, e: end + GAP });
        box(.3, 6, .3, 0x8d877d, -3.9, 2, end + GAP / 2); box(4.2, .25, .25, 0xf4b62a, -1.9, 5, end + GAP / 2); box(.3, .3, .3, 0xf4b62a, 0, 4.8, end + GAP / 2);
      }
      s = end + GAP;
    }
    this.total = s - GAP - 6;
    if (this.chase) { this.thief = new Rig('shadow'); this.thief.root.position.set(0, 0, Z - 7); this.scene.add(this.thief.root); }
    h.animate(1, idle(0), 30); g.scarf.reset(g.neckPoint());
  }
  objective() { return `${this.chase ? 'CATCH THE THIEF' : 'ROOFTOPS'} ${clamp(Math.floor(this.dist / this.total * 100), 0, 100)}%`; }
  gapAhead(range) { return this.gaps.find(g => this.dist < g.s && g.s - this.dist < range); }
  // what the player should press right now
  hint() {
    if (this.swing || this.falling > 0) return null;
    if (this.gapAhead(3.8)) return 'scarf';
    const it = this.items.find(i => !i.done && i.s - this.dist > 0 && i.s - this.dist < 3.6 && (i.kind === 'bar' || Math.abs(this.game.hero.pos.x - i.x) < 1.4));
    return it ? (it.kind === 'bar' ? 'dodge' : 'attack') : null;
  }
  stumble(dmg) {
    const h = this.game.hero; h.hp = Math.max(0, h.hp - dmg); this.slow = .9; this.shake = .3; this.lead += 1.2; sfx.hurt(); this.hooks.flash(); this.hooks.buzz(45);
    if (h.hp <= 0) { this.over = true; this.hooks.over(false, { kos: 0, best: 0, hp: 0, time: this.clock }); }
  }
  update(dt) {
    const g = this.game, h = g.hero; if (this.over) { g.fx.update(dt); return; }
    this.clock += dt; this.slow -= dt; this.roll -= dt; this.act -= dt; this.shake = Math.max(0, this.shake - dt * 1.4); h.time += dt;
    let y = 0, pose = null;
    if (this.falling > 0) {
      this.falling -= dt; y = -(1 - this.falling / .8) * 6; pose = sample(CLIPS.fall, .3);
      if (this.falling <= 0) { this.dist = this.fallTo + .6; y = 0; this.stumble(18); if (this.over) return; }
    } else {
      this.dist += (this.slow > 0 ? 4.5 : 8) * dt;
      h.pos.x = clamp(h.pos.x + input.x * 8 * dt, -2.6, 2.6);
      if (take('dodge') && !this.swing) { this.roll = .55; sfx.swish(); }
      if (take('attack', 300) && !this.swing) { this.act = .34; sfx.swish(); }
      if (take('scarf') && !this.swing) {
        const gap = this.gapAhead(5);
        if (gap) { this.swing = { from: this.dist, to: gap.e + 1, mid: (gap.s + gap.e) / 2 }; sfx.whip();
          g.scarf.strike(() => V(0, 4.8, Z - (this.swing ? this.swing.mid - this.dist : -6))); }
        else { const it = this.items.find(i => !i.done && i.kind === 'guy' && i.s - this.dist > 0 && i.s - this.dist < 7); if (it) { it.done = true; it.fly = 1; sfx.whip(); const p = V(it.x, 1.1, Z - (it.s - this.dist)); g.scarf.strike(() => p); } }
      }
      if (this.swing) {
        const u = (this.dist - this.swing.from) / (this.swing.to - this.swing.from); y = Math.sin(clamp(u, 0, 1) * Math.PI) * 2.3; pose = sample(CLIPS.whip, .42);
        if (u >= 1) { this.swing = null; y = 0; this.shake = .15; sfx.hit(); }
      } else {
        const gap = this.gaps.find(o => this.dist > o.s + .25 && this.dist < o.e - .25);
        if (gap) { this.falling = .8; this.fallTo = gap.e; this.falls++; this.hooks.toast('USE THE SCARF!'); }
      }
      for (const it of this.items) {
        if (it.done) continue; const ahead = it.s - this.dist, lane = it.kind === 'bar' || Math.abs(h.pos.x - it.x) < 1.35;
        if (this.act > 0 && it.kind !== 'bar' && lane && ahead > -.2 && ahead < 2.8) { it.done = true; it.fly = 1; sfx.heavy(); this.fx.sparks(V(it.x, 1, Z - ahead), 0xffc23a, 16, 8); this.shake = .15; }
        else if (ahead < .5) { it.done = true; if (lane && !this.swing && !(it.kind === 'bar' && this.roll > 0)) this.stumble(12); if (this.over) return; }
      }
      if (!pose) pose = this.roll > 0 ? sample(CLIPS.dodge, 1 - this.roll / .55) : this.act > 0 ? sample(CLIPS.kick, 1 - this.act / .34) : run(this.dist * 2.1, false);
    }
    for (const it of this.items) if (it.fly > 0) { it.fly -= dt * 1.6; it.m.position.y += dt * 9; it.m.position.x += dt * (it.x >= 0 ? 9 : -9); it.m.rotation.z += dt * 9; if (it.fly <= 0) it.m.visible = false; }
    this.group.position.z = this.dist;
    h.pos.y = y; h.animate(dt, pose, 24);
    g.scarf.update(Math.min(dt, .033), g.neckPoint(), V(0, .15, 1), g.eye);
    if (this.thief) { const s = this.dist + this.lead, gap = this.gaps.find(o => s > o.s - .5 && s < o.e + .5), r = this.thief.root;
      r.position.set(Math.sin(this.clock * 1.4) * 1.6, gap ? Math.sin(clamp((s - gap.s + .5) / (GAP + 1), 0, 1) * Math.PI) * 2 : 0, Z - this.lead); r.rotation.y = Math.PI; this.thief.apply(run(this.clock * 17, false)); }
    g.fx.update(dt);
    if (this.dist >= this.total) { this.over = true; h.pos.y = 0; this.hooks.runDone({ falls: this.falls, hp: h.hp / h.hpMax, time: this.clock }); }
  }
}
