// Block, parry, heavy hits, slams, wall kicks, weapon specials, your ally and pickups.
import * as T from '../vendor/three.module.min.js';
import { CLIPS, GUARD, sample, idle, run, V, mesh } from './rig.js';
import { HALF_X, HALF_Z, walled } from './world.js';
import { sfx } from './sfx.js';
import { input, take } from './input.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const P = o => ({ ...GUARD, ...o });
Object.assign(CLIPS, {
  block:  [[0, P({ lh: [.08, 1.45, .42], rh: [-.08, 1.3, .45], hip: [0, .82, -.02], lean: [0, .12], wd: [.9, .35, .2], lf: [.28, .07, .2], rf: [-.3, .07, -.22] })]],
  charge: [[0, P({ rh: [-.5, 1.3, -.4], lh: [.3, 1.3, .45], tw: -.8, hip: [0, .76, -.08], lean: [0, .08], wd: [-.2, .2, -.9], lf: [.3, .07, .36], rf: [-.32, .07, -.3] })]],
  heavy:  [[0, P({ rh: [-.5, 1.3, -.4], tw: -.8, hip: [0, .76, -.08] })], [.45, P({ rh: [0, 1.3, 1], lh: [.3, 1.1, -.1], tw: .9, lean: [0, .32], hip: [0, .8, .18], lf: [.24, .07, .55], wd: [0, 0, 1] })], [.75, P({ rh: [.2, 1.25, .9], tw: 1, lean: [0, .3], hip: [0, .8, .18], lf: [.24, .07, .55], wd: [.5, 0, .8] })], [1, GUARD]],
  thrust: [[0, GUARD], [.25, P({ rh: [-.36, 1.2, -.2], lh: [.1, 1.2, .3], tw: -.4, wd: [0, 0, 1] })], [.5, P({ rh: [-.08, 1.25, .92], lh: [.08, 1.2, .5], tw: .35, lean: [0, .24], hip: [0, .82, .14], lf: [.22, .07, .48], wd: [0, 0, 1] })], [.72, P({ rh: [-.1, 1.25, .85], lh: [.08, 1.2, .5], tw: .3, lean: [0, .2], hip: [0, .82, .14], lf: [.22, .07, .48], wd: [0, 0, 1] })], [1, GUARD]],
  shoot:  [[0, GUARD], [.45, P({ lh: [.08, 1.45, .85], rh: [-.2, 1.45, .02], tw: -.5, wd: [0, 1, .05] })], [.7, P({ lh: [.08, 1.45, .85], rh: [-.45, 1.45, -.2], tw: -.55, wd: [0, 1, .05] })], [1, GUARD]],
  toss:   [[0, GUARD], [.3, P({ rh: [-.4, 1.65, -.3], tw: -.6, lean: [0, -.08] })], [.5, P({ rh: [-.05, 1.35, .9], tw: .5, lean: [0, .2], lf: [.22, .07, .42] })], [1, GUARD]],
  slide:  [[0, GUARD], [.18, P({ hip: [0, .36, .05], lean: [0, -.36], lf: [.14, .2, .95], rf: [-.3, .1, -.1], lh: [.5, .5, -.3], rh: [-.55, .9, .1], nod: .35 })], [.75, P({ hip: [0, .36, .05], lean: [0, -.36], lf: [.14, .2, .95], rf: [-.3, .1, -.1], lh: [.5, .5, -.3], rh: [-.55, .9, .1], nod: .35 })], [1, GUARD]],
  flykick:[[0, P({ hip: [0, .95, 0], lf: [.2, .5, -.2], rf: [-.08, .95, .95], lean: [0, -.22], lh: [.55, 1.4, -.1], rh: [-.55, 1.2, -.2] })]],
  dive:   [[0, P({ hip: [0, .9, 0], rh: [-.1, 1.85, -.1], lh: [.15, 1.8, 0], lf: [.25, .45, -.25], rf: [-.25, .35, .15], lean: [0, -.15], wd: [0, .5, -.8] })], [1, P({ hip: [0, .66, .12], rh: [-.08, .6, .7], lh: [.12, .65, .6], lf: [.35, .07, .4], rf: [-.35, .07, -.3], lean: [0, .34], nod: .25, wd: [0, -.4, .9] })]],
  lift:   [[0, P({ lh: [.14, 1.2, .6], rh: [-.14, 1.2, .6], hip: [0, .76, 0] })], [.4, P({ lh: [.16, 1.95, .2], rh: [-.16, 1.95, .2], hip: [0, .95, 0], lean: [0, -.16], nod: -.3 })], [.65, P({ lh: [.16, .6, .75], rh: [-.16, .6, .75], hip: [0, .66, .12], lean: [0, .34], lf: [.3, .07, .42], nod: .25 })], [1, GUARD]],
});
export const SPECIAL = { fists: 'RAGE', bat: 'HOME RUN', blade: 'DASH CUT', hammer: 'QUAKE', spear: 'PIERCE', sticks: 'FLURRY', chain: 'WHIRL', bow: 'RAIN', knives: 'FAN' };

export const moves = {
  setupExtras(level) {
    if (this.ally) { this.scene.remove(this.ally.rig.root); this.ally = null; }
    for (const p of this.pickups || []) this.scene.remove(p.m);
    this.pickups = []; this.item = level && (level.index || 0) >= 2 ? 'grenade' : null; this.allyUsed = !level; this.cine = null; this.punch = 0;
    this.used = new Set(); this.hurtTaken = 0; this.holdT = 0; this.nextItem = 8; this.itemTurn = 0; this.flurry = null;
  },
  // buttons that belong to the new moves; true when one of them was used
  extraInput(h, canCancel, dt) {
    if (take('item') && this.item) { this.useItem(); return true; }
    if (take('ally') && !this.allyUsed) { this.callAlly(); return true; }
    this.holdT = input.held.attack ? this.holdT + dt : 0;
    if (h.state === 'charge') {
      if (!input.held.attack || h.t > 1.6) { this.holdT = 0; this.used.add('heavy'); this.startAttack('heavy'); sfx.heavy(); }
      return true;
    }
    if (this.holdT > .38 && h.state === 'free') { h.set('charge', 9); this.fx.ring(V(h.pos.x, .05, h.pos.z), 0xffd45a, 1.6, .4, .4); return true; }
    if (input.held.block && (canCancel || h.state === 'block')) {
      if (h.state !== 'block') { h.set('block', 9); h.parryT = .26; this.mv.set(0, 0, 0); const e = this.nearest(h, 3.5); if (e) h.face = h.dirTo(e.pos); }
      return true;
    }
    if (h.state === 'block' && !input.held.block) h.set('free');
    if (h.state === 'dodge' && h.counterT <= 0 && h.u > .12 && h.u < .8 && take('attack')) { this.used.add('slide'); this.startAttack('slide'); h.safe = .3; h.vel.set(Math.sin(h.face), 0, Math.cos(h.face)).multiplyScalar(12); return true; }
    if (h.state === 'wall' && h.u > .4 && take('attack', 400)) { this.used.add('dive'); h.set('dive', .42); h.from = h.pos.clone(); sfx.swish(); return true; }
    if (h.grab && h.grab.alive && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2 && canCancel && take('attack', 400)) {
      this.used.add('slam'); h.face = h.dirTo(h.grab.pos); h.set('lift', .62); sfx.swish(); return true; }
    return false;
  },
  // dodging into a wall turns into a run along it and a kick off it
  tryWall(h) {
    if (h.state !== 'dodge' || h.u < .1) return;
    const vx = h.vel.x, vz = h.vel.z, m = .5;
    const side = h.pos.x > HALF_X - m && vx > 2 ? ['right', h.pos.z, -1, 0] : h.pos.x < -HALF_X + m && vx < -2 ? ['left', h.pos.z, 1, 0]
      : h.pos.z > HALF_Z - m && vz > 2 ? ['front', h.pos.x, 0, -1] : h.pos.z < -HALF_Z + m && vz < -2 ? ['back', h.pos.x, 0, 1] : null;
    if (!side || !walled(side[0], side[1])) return;
    const [, , nx, nz] = side; let tx = -nz, tz = nx; if (tx * vx + tz * vz < 0) { tx = -tx; tz = -tz; }
    h.set('wall', .85); h.wall = { tx, tz, nx, nz }; h.safe = .8; h.vel.set(0, 0, 0); h.hitList = new Set(); this.used.add('wall'); this.hooks.toast('WALL RUN'); sfx.swish();
  },
  extraState(h, dt) {
    switch (h.state) {
      case 'block': h.parryT -= dt; return [sample(CLIPS.block, 0), 30];
      case 'charge': return [sample(CLIPS.charge, 0), 18];
      case 'wall': {
        const w = h.wall;
        if (h.u < .45) { h.pos.x += w.tx * 7 * dt; h.pos.z += w.tz * 7 * dt; h.pos.y = Math.min(1.1, h.pos.y + dt * 5); h.face = Math.atan2(w.tx, w.tz); h.phase += dt * 20; return [run(h.phase), 30]; }
        if (!w.go) { const e = this.nearest(h, 12); w.go = e ? h.dirTo(e.pos) : Math.atan2(w.nx, w.nz); h.face = w.go; sfx.swish(); }
        const k = (h.u - .45) / .55; h.pos.x += Math.sin(w.go) * 9.5 * dt; h.pos.z += Math.cos(w.go) * 9.5 * dt; h.pos.y = 1.1 * (1 - k) + Math.sin(k * Math.PI) * .5;
        this.sweep(h, 1.2, 22, 9);
        if (h.u >= 1) { h.pos.y = 0; h.set('free'); } return [sample(CLIPS.flykick, 0), 35];
      }
      case 'dive': {
        const e = this.nearest(h, 4.5); if (e && h.u < .6) { h.face = h.dirTo(e.pos); h.pos.x += (e.pos.x - h.pos.x) * dt * 6; h.pos.z += (e.pos.z - h.pos.z) * dt * 6; }
        h.pos.y = h.from.y * (1 - h.u) + Math.sin(h.u * Math.PI) * 1.4; h.safe = .2;
        const t = sample(CLIPS.dive, h.u); if (h.u >= 1) { h.pos.y = 0; h.set('free'); this.burst(h.pos, 2.6, 30, 0xffffff); } return [t, 40];
      }
      case 'lift': {
        const e = h.grab, up = h.u < .4 ? h.u / .4 : Math.max(0, 1 - (h.u - .4) / .25);
        if (e && !h.done) { e.pos.set(h.pos.x + Math.sin(h.face) * (1 - up * .55), up * 1.9, h.pos.z + Math.cos(h.face) * (1 - up * .55));
          if (h.u >= .65) { h.done = true; h.grab = null; e.pos.y = 0; this.damage(e, 34 * this.load.power, h.face, 1, true); this.burst(e.pos, 2.4, 16, 0xffc860, e); this.hooks.toast('SLAM!'); } }
        const t = sample(CLIPS.lift, h.u); if (h.u >= 1) h.set('free'); return [t, 40];
      }
      case 'flurry': {
        h.face += dt * 16; h.safe = .1; const n = Math.floor(h.t / .2);
        if (n !== this.flurry) { this.flurry = n; this.fx.ring(V(h.pos.x, .9, h.pos.z), 0xff5566, .5, 2.6, .2); sfx.swish(); this.sweep(h, 2.5, 15, 3, true); }
        const t = sample(CLIPS.swingA, (h.t % .2) / .2); if (h.u >= 1) h.set('free'); return [t, 45];
      }
      case 'dash': {
        h.safe = .2; h.pos.x = clamp(h.pos.x + Math.sin(h.face) * 17 * dt, -HALF_X + .4, HALF_X - .4); h.pos.z = clamp(h.pos.z + Math.cos(h.face) * 17 * dt, -HALF_Z + .4, HALF_Z - .4);
        this.fx.sparks(V(h.pos.x, 1.1, h.pos.z), h.dashColour, 3, 3); this.sweep(h, 1.5, h.dashDmg, 9);
        if (h.u >= 1) h.set('free'); return [sample(CLIPS[h.dashClip], .6), 45];
      }
    }
    return null;
  },
  // hit everything close by, once each per move
  sweep(h, range, dmg, push, again) {
    for (const e of [...this.enemies]) {
      if (!e.alive || ['falling', 'drop', 'evade', 'blink'].includes(e.state) || (!again && h.hitList.has(e)) || h.dist(e.pos) > range + e.radius - .42) continue;
      h.hitList.add(e); if (e.shield) this.dropShield(e); this.damage(e, Math.round(dmg * this.load.power), h.dirTo(e.pos), push, push > 5);
    }
  },
  burst(at, radius, dmg, colour, skip) {
    this.fx.ring(V(at.x, .05, at.z), colour, .3, radius, .4); this.shake = .4; this.stop = .08; this.punch = .12; sfx.boom();
    for (const e of [...this.enemies]) if (e !== skip && e.alive && !['falling', 'drop'].includes(e.state) && e.dist(at) < radius) {
      if (e.shield) this.dropShield(e); this.damage(e, Math.round(dmg * this.load.power), Math.atan2(e.pos.x - at.x, e.pos.z - at.z), 8, true); }
  },
  // the full meter: every weapon has its own
  special() {
    const h = this.hero, kind = h.rig.heldKind || 'fists', aim = this.stickAngle() ?? (this.nearest(h, 12) ? h.dirTo(this.nearest(h, 12).pos) : h.face);
    this.used.add('special'); this.hooks.toast(SPECIAL[kind] + '!'); h.face = aim; h.hitList = new Set(); this.punch = .15;
    const dash = (dur, dmg, clip, colour) => { h.set('dash', dur); h.dashDmg = dmg; h.dashClip = clip; h.dashColour = colour; sfx.whip(); };
    if (kind === 'blade') return dash(.4, 48, 'swingA', 0x57f0ff);
    if (kind === 'spear') return dash(.55, 40, 'thrust', 0xffd45a);
    if (kind === 'sticks') { h.set('flurry', 1.3); this.flurry = -1; return; }
    if (kind === 'fists') { this.startAttack('rage'); return this.scarf.strike(() => V(h.pos.x + Math.sin(h.t * 22) * 4, 1, h.pos.z + Math.cos(h.t * 22) * 4)); }
    this.startAttack('rage');
    if (kind === 'bat') this.sweep(h, 3.4, 55, 22);
    if (kind === 'hammer') { this.burst(h.pos, 6.5, 30, 0xffc860); for (const e of this.enemies) if (e.alive && !e.k.boss) e.set('stun', 2); }
    if (kind === 'chain') { for (const e of this.enemies) if (e.alive && h.dist(e.pos) < 8 && !e.k.boss) { const a = h.dirTo(e.pos); e.pos.x = h.pos.x + Math.sin(a) * 2; e.pos.z = h.pos.z + Math.cos(a) * 2; } this.burst(h.pos, 3.2, 34, 0xff2740); }
    if (kind === 'bow') { const list = this.enemies.filter(e => e.alive); list.slice(0, 7).forEach((e, i) => this.later(.15 + i * .1, () => e.alive && this.burst(e.pos, 1.5, 34, 0xf4f6fb))); }
    if (kind === 'knives') for (let i = 0; i < 12; i++) this.fire('knife', i / 12 * 6.283, 26);
  },
  later(t, fn) { this.timers.push({ t, fn }); },
  // arrows and knives thrown by you
  fire(kind, dir, dmg) {
    const h = this.hero, m = mesh(this.scene, new T.BoxGeometry(.06, .06, kind === 'arrow' ? .75 : .34), kind === 'arrow' ? 0xf4f6fb : 0x57f0ff, .5);
    m.position.set(h.pos.x, 1.3, h.pos.z);
    this.shots.push({ m, pos: m.position, vel: V(Math.sin(dir) * 17, 0, Math.cos(dir) * 17), g: 0, kind: 'arrow', dmg: Math.round(dmg * this.load.power), friendly: true, mine: true, life: .9 }); sfx.swish();
  },
  callAlly() {
    const h = this.hero; this.allyUsed = true; this.used.add('ally');
    const a = this.ally = this.makeFriend(clamp(h.pos.x - 1.5, -5.5, 5.5), h.pos.z); a.life = 15; a.rest = .5; a.pos.y = 5; a.set('free');
    this.hooks.toast('BLUE IS HERE'); sfx.win();
  },
  updateAlly(dt) {
    const a = this.ally; if (!a) return; a.t += dt; a.time += dt; a.life -= dt; a.rest -= dt; a.pos.y = Math.max(0, a.pos.y - dt * 14);
    const e = this.nearest(a, 20); let pose = idle(a.time);
    if (a.state === 'strike') { pose = sample(CLIPS.cross, a.u);
      if (!a.done && a.u >= .45) { a.done = true; if (e && a.dist(e.pos) < 2 + e.radius) this.damage(e, Math.round(16 * this.load.power * (1 + (this.level.chapter || 0) * .2)), a.face, 4, a.hits++ % 3 === 2); }
      if (a.u >= 1) a.set('free'); }
    else if (e) { a.face = a.dirTo(e.pos);
      if (a.dist(e.pos) > 1.2 + e.radius - .42) { a.pos.x += Math.sin(a.face) * 4.6 * dt; a.pos.z += Math.cos(a.face) * 4.6 * dt; a.phase += dt * 11; pose = run(a.phase); }
      else if (a.rest <= 0) { a.rest = .75; a.set('strike', .34); } }
    a.animate(dt, pose, 22);
    if (a.life <= 0) { this.fx.sparks(V(a.pos.x, 1, a.pos.z), 0x57a0ff, 24, 7); this.scene.remove(a.rig.root); this.ally = null; }
  },
  // grenades and smoke bombs
  dropItem(at) {
    const kind = this.itemTurn++ % 2 ? 'smoke' : 'grenade';
    const m = mesh(this.scene, new T.SphereGeometry(.2, 14, 10), kind === 'smoke' ? 0xcfd4e8 : 0x4c7a3a, .25); m.position.set(clamp(at.x, -6, 6), .45, clamp(at.z, -3.8, 3.8));
    mesh(m, new T.CylinderGeometry(.06, .06, .12, 8), 0xffd45a).position.y = .22;
    this.pickups.push({ m, kind, t: 0 });
  },
  useItem() {
    const h = this.hero, kind = this.item; this.item = null; this.used.add('item');
    if (kind === 'smoke') { for (let i = 0; i < 5; i++) this.later(i * .06, () => this.fx.ring(V(h.pos.x, .4 + i * .25, h.pos.z), 0xcfd4e8, .5, 5.5, .8, true));
      this.fx.sparks(V(h.pos.x, 1, h.pos.z), 0xcfd4e8, 60, 9); h.safe = 1.6; for (const e of this.enemies) if (e.alive && e.state !== 'drop') e.set('stun', e.k.boss ? 1.2 : 3); this.hooks.toast('SMOKE!'); sfx.boom(); return; }
    const e = this.nearest(h, 9, this.stickAngle() ?? h.face, this.stickAngle() === undefined ? -1 : .4);
    const at = e ? e.pos.clone() : V(h.pos.x + Math.sin(h.face) * 4, 0, h.pos.z + Math.cos(h.face) * 4);
    h.face = h.dirTo(at); this.shoot('bomb', h, at, 0); const s = this.shots[this.shots.length - 1]; s.friendly = true; s.vel.y *= .25; s.g = 3;
  },
  updateExtras(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    const h = this.hero;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.t += dt; p.m.position.y = .45 + Math.sin(p.t * 5) * .1; p.m.rotation.y += dt * 3;
      const got = !this.item && Math.hypot(h.pos.x - p.m.position.x, h.pos.z - p.m.position.z) < .8;
      if (got) { this.item = p.kind; this.hooks.toast(p.kind === 'smoke' ? 'SMOKE BOMB' : 'GRENADE'); sfx.buy(); }
      if (got || p.t > 16) { this.scene.remove(p.m); this.pickups.splice(i, 1); }
    }
    this.updateAlly(dt);
  },
  // a boss gets angrier as it loses health
  stages(e) {
    if (!e.stages) { e.stages = this.level.boss >= 6 ? 3 : 2; e.stage = 1; e.maxHp = e.k.hp; }
    if (e.stage >= e.stages || e.hp > e.maxHp * (1 - e.stage / e.stages) || e.hp <= 0) return;
    e.stage++; e.k = { ...e.k, speed: e.k.speed * 1.16, rest: e.k.rest * .8, moves: [...new Set([...e.k.moves, ['charge', 'slam', 'spin'][(this.level.boss + e.stage) % 3]])] };
    e.set('stun', 1); e.special = 1.4; this.slow = .7; this.cine = { t: 1.1, at: e.pos }; this.shake = .5; sfx.boom();
    this.fx.ring(V(e.pos.x, .05, e.pos.z), 0xff2740, .4, 4.5, .5); this.hooks.toast(`${e.k.name}: STAGE ${e.stage}`);
    const h = this.hero; if (h.dist(e.pos) < 3) { const a = e.dirTo(h.pos); h.vel.set(Math.sin(a) * 9, 0, Math.cos(a) * 9); }
    if (e.stage === 3) for (let i = 0; i < 2; i++) { this.spawn('shadow', -3 + i * 6, -3.2, i * .2); this.total++; }
  },
  style() {
    const score = Math.min(40, this.best * 2) + Math.max(0, 35 - this.hurtTaken / this.hero.hpMax * 35) + Math.min(25, this.used.size * 5);
    return score >= 78 ? 'S' : score >= 58 ? 'A' : score >= 38 ? 'B' : 'C';
  },
};
