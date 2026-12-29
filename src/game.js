// The fight: hero, enemies, hits, waves.
import { Rig, CLIPS, GUARD, mix, sample, idle, run, V } from './rig.js';
import { HALF_X, HALF_Z, walled, makeBarrel } from './world.js';
import { Scarf } from './fx.js';
import { sfx } from './sfx.js';
import { input, take } from './input.js';
import { Hazards } from './hazards.js';

const KINDS = {
  grunt:  { hp: 75,  speed: 2.7, reach: 1.45, dmg: 11, windup: .56, rest: 1.05, weapon: 'bat' },
  shadow: { hp: 55,  speed: 4.1, reach: 1.3,  dmg: 10, windup: .34, rest: .7, weapon: 'blade', evade: .3 },
  brute:  { hp: 260, speed: 1.9, reach: 1.9,  dmg: 28, windup: .85, rest: 1.2, weapon: 'hammer', heavy: true },
  boss:   { hp: 620, speed: 2.4, reach: 2.2,  dmg: 30, windup: .72, rest: .85, weapon: 'hammer', heavy: true },
};
const POWER = { bat: 1, blade: 1.25, hammer: 1.6 };
const NO_LEVEL = { waves: [], barrels: 0 };
const BARRELS = [[-4.6, -2.4], [4.8, -1.8], [-3.8, 2.8], [3.6, 2.6], [-1.6, -3.4], [2.2, -3.2]];
const ATTACKS = {
  jab:    { dur: .26, at: .42, range: 1.45, arc: .2,  dmg: 8,  push: 2.2, next: 'cross' },
  cross:  { dur: .3,  at: .45, range: 1.5,  arc: .2,  dmg: 10, push: 2.8, next: 'kick' },
  kick:   { dur: .5,  at: .45, range: 1.75, arc: .1,  dmg: 17, push: 10,  down: true },
  swingA: { dur: .36, at: .52, range: 2.0,  arc: -.3, dmg: 17, push: 3.5, next: 'swingB', armed: true },
  swingB: { dur: .36, at: .52, range: 2.0,  arc: -.3, dmg: 17, push: 3.5, next: 'smash', armed: true },
  smash:  { dur: .62, at: .56, range: 2.1,  arc: -.1, dmg: 30, push: 9,   down: true, armed: true },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

class Actor {
  constructor(scene, style, x, z) {
    this.rig = new Rig(style); this.pos = this.rig.root.position; this.pos.set(x, 0, z); scene.add(this.rig.root);
    this.vel = V(); this.face = 0; this.pose = { ...GUARD }; this.state = 'free'; this.t = 0; this.dur = 0; this.phase = Math.random() * 6; this.time = Math.random() * 9;
    this.radius = style === 'brute' ? .7 : style === 'boss' ? .9 : .42; this.alive = true;
  }
  set(state, dur = 0) { this.state = state; this.t = 0; this.dur = dur; this.done = false; }
  get u() { return this.dur ? clamp(this.t / this.dur, 0, 1) : 0; }
  dirTo(o) { return Math.atan2(o.x - this.pos.x, o.z - this.pos.z); }
  dist(o) { return Math.hypot(o.x - this.pos.x, o.z - this.pos.z); }
  animate(dt, target, rate) {
    mix(this.pose, target, 1 - Math.exp(-dt * rate), this.pose);
    // rolls and spins are full turns: take them straight, never unwind backwards
    this.pose.roll = target.roll; this.pose.spin = target.spin;
    this.rig.apply(this.pose); this.rig.root.rotation.y = this.face;
  }
}

export class Game {
  constructor(scene, fx, hooks) {
    this.scene = scene; this.fx = fx; this.hooks = hooks; this.enemies = []; this.barrels = []; this.scarf = new Scarf(scene);
    this.hero = new Actor(scene, 'hero', 0, 1.2); this.hazards = new Hazards(scene, fx); this.mv = V(); this.look = null;
    this.load = { hp: 100, power: 1, cool: .9, weapon: null }; this.level = NO_LEVEL;
  }
  dress(outfit) {
    if (this.look === outfit.id) return; this.look = outfit.id;
    const h = this.hero, pos = h.pos.clone(); this.scene.remove(h.rig.root);
    h.rig = new Rig('hero', outfit); h.pos = h.rig.root.position; h.pos.copy(pos); this.scene.add(h.rig.root);
  }
  // level = null shows the hero alone for the home screen
  reset(level, load) {
    this.load = load; this.level = level || NO_LEVEL; this.dress(load.outfit);
    const start = !!level;
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    for (const b of this.barrels) this.scene.remove(b.g);
    this.enemies = []; this.fx.clear();
    this.barrels = BARRELS.slice(0, this.level.barrels).map(([x, z]) => makeBarrel(this.scene, x, z));
    this.hazards.set(this.level); this.mv.set(0, 0, 0);
    const h = this.hero; h.pos.set(0, 0, 1.2); h.face = Math.PI; h.vel.set(0, 0, 0); h.set('free'); h.rig.arm(null);
    h.hpMax = load.hp; h.hp = load.hp; h.safe = 0; h.cool = 0; h.dcool = 0; h.durability = 0; h.grab = null;
    if (start && load.weapon) { h.rig.arm(load.weapon); h.durability = load.weapon === 'hammer' ? 10 : 14; } h.alive = true; h.queued = false; Object.assign(h.pose, GUARD);
    this.wave = 0; this.combo = 0; this.comboT = 0; this.best = 0; this.kos = 0; this.stop = 0; this.slow = 0; this.shake = 0; this.over = null; this.wait = 1;
    this.running = start; input.pressed = {}; this.clock = 0; this.ringouts = 0; this.next = 0; this.summoned = false;
    if (!start) { h.face = 0; h.pos.set(0, 0, 0); }
    h.animate(1, idle(0), 30); this.scarf.reset(this.neckPoint());
    if (start) this.spawn(0);
  }
  spawn(i) {
    this.wave = i; const list = this.level.waves[i % this.level.waves.length];
    list.forEach((k, n) => {
      const x = (n - (list.length - 1) / 2) * 2.3, e = new Actor(this.scene, k, x, k === 'boss' ? -2.6 : -3.2);
      e.kind = k; const tough = 1 + (this.level.index || 0) * .1; e.k = { ...KINDS[k], hp: Math.round(KINDS[k].hp * tough), dmg: Math.round(KINDS[k].dmg * (tough + .15)), rest: KINDS[k].rest / tough, windup: KINDS[k].windup * (1 - (this.level.index || 0) * .025) }; e.hp = e.k.hp; e.rest = .8 + n * .5; e.armed = true; e.rig.arm(e.k.weapon); e.set('drop', .55 + n * .12);
      e.pos.y = 5 + n; e.animate(1, idle(0, true), 30); this.enemies.push(e);
    });
  }
  neckPoint() { const h = this.hero; h.rig.root.updateMatrixWorld(true); return h.rig.body.localToWorld(h.rig.neck.clone().add(V(0, .02, -.08))); }
  nearest(from, max, face, minDot = -1, skip) {
    let best = null, score = 1e9;
    for (const e of this.enemies) {
      if (!e.alive || e === skip || e.state === 'falling' || e.state === 'drop') continue;
      const d = from.dist(e.pos); if (d > max) continue;
      const a = from.dirTo(e.pos), dot = face === undefined ? 1 : Math.cos(a - face);
      if (dot < minDot) continue;
      const s = d - dot * 1.2 + (e.state === 'down' ? 3 : 0); if (s < score) { score = s; best = e; }
    }
    return best;
  }
  stickAngle() { return Math.hypot(input.x, input.y) > .3 ? Math.atan2(input.x, input.y) : undefined; }

  // ---- hero actions
  startAttack(name) {
    const h = this.hero, A = ATTACKS[name], aim = this.stickAngle();
    const t = this.nearest(h, A.range + 1.6, aim ?? h.face, aim === undefined ? -1 : .2);
    if (t) h.face = h.dirTo(t.pos); else if (aim !== undefined) h.face = aim;
    h.atk = name; h.set('attack', A.dur); h.queued = false; h.target = t;
    if (t) { const gap = h.dist(t.pos) - (A.range - .45); if (gap > 0) h.vel.set(Math.sin(h.face), 0, Math.cos(h.face)).multiplyScalar(Math.min(gap, 1.4) * 11); }
    sfx.swish();
  }
  startScarf() {
    const h = this.hero;
    if (h.grab && h.grab.alive && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2) {
      const other = this.nearest(h, 9, undefined, -1, h.grab);
      h.throwAt = other ? h.dirTo(other.pos) : this.stickAngle() ?? h.face; h.face = h.throwAt; h.set('throw', .55); sfx.swish(); return;
    }
    if (h.cool > 0) return;
    this.buzz(12);
    const aim = this.stickAngle() ?? h.face;
    let t = this.nearest(h, 6.5, aim, this.stickAngle() === undefined ? -1 : .3);
    const barrel = this.barrels.filter(b => b.alive && h.dist(b.pos) < 6.5 && Math.cos(h.dirTo(b.pos) - aim) > .7).sort((a, b) => h.dist(a.pos) - h.dist(b.pos))[0];
    if (barrel && (!t || (this.stickAngle() !== undefined && h.dist(barrel.pos) < h.dist(t.pos)))) t = null;
    const point = t ? t.pos : barrel ? barrel.pos : null;
    h.face = point ? h.dirTo(point) : aim;
    h.set('whip', .42); h.cool = this.load.cool; h.whipT = t; h.whipB = t ? null : barrel; sfx.whip();
    const fixed = point ? null : V(h.pos.x + Math.sin(h.face) * 3.2, 1.1, h.pos.z + Math.cos(h.face) * 3.2);
    this.scarf.strike(() => point ? V(point.x, t ? 1.15 : .5, point.z) : fixed);
  }
  scarfHit() {
    const h = this.hero, e = h.whipT;
    if (h.whipB?.alive) return this.explode(h.whipB);
    if (!e || !e.alive || e.state === 'falling') return;
    const p = V(e.pos.x, 1.2, e.pos.z);
    if (e.armed && !h.rig.heldKind) {                       // snatch the weapon
      e.armed = false; h.rig.arm(e.rig.heldKind); h.durability = e.kind === 'brute' ? 6 : 8; e.rig.arm(null);
      this.damage(e, 4, h.face, 0); if (e.alive && e.state !== 'down') e.set('stun', 1); sfx.snatch(); this.fx.sparks(p, 0xff5566, 14); this.hooks.toast('SNATCHED!'); return;
    }
    if (e.k.heavy) { this.damage(e, 9, h.face, 0); if (e.alive) e.set('stun', .8); this.hooks.toast('TOO HEAVY TO PULL'); return; }
    this.damage(e, 5, h.face, 0); if (!e.alive) return;
    e.set('pulled', .26); e.from = e.pos.clone(); h.grab = e; this.fx.sparks(p, 0xff5566, 8);
  }
  throwRelease() {
    const h = this.hero, e = h.grab; h.grab = null;
    if (!e || !e.alive) return;
    e.set('thrown', .6); e.vel.set(Math.sin(h.throwAt), 0, Math.cos(h.throwAt)).multiplyScalar(13); e.hitList = new Set([e]); sfx.heavy();
    this.shake = .2; this.hooks.toast('THROW!');
  }
  strikeHero(name) {
    const h = this.hero, A = ATTACKS[name]; let landed = false;
    for (const e of this.enemies) {
      if (!e.alive || ['falling', 'drop', 'down', 'evade'].includes(e.state)) continue;
      const d = h.dist(e.pos) - (e.radius - .42); if (d > A.range || Math.cos(h.dirTo(e.pos) - h.face) < A.arc) continue;
      if (e.k.evade && e.state === 'free' && Math.random() < e.k.evade) { e.set('evade', .34); e.vel.set(-Math.sin(h.face), 0, -Math.cos(h.face)).multiplyScalar(8); this.hooks.toast('DODGED'); continue; }
      landed = true; this.damage(e, Math.round(A.dmg * (A.armed ? POWER[h.rig.heldKind] || 1 : 1) * this.load.power), h.face, A.push, A.down);
    }
    for (const b of this.barrels) if (b.alive && h.dist(b.pos) < A.range + .2 && Math.cos(h.dirTo(b.pos) - h.face) > .3) { this.explode(b); landed = true; }
    if (landed && A.armed && --h.durability <= 0) { h.rig.arm(null); this.fx.sparks(V(h.pos.x, 1.3, h.pos.z), 0xc08442, 16); this.hooks.toast('WEAPON BROKE'); }
  }
  damage(e, dmg, dir, push, down) {
    if (!e.alive) return;
    e.hp -= dmg; this.combo++; this.comboT = 2.2; this.best = Math.max(this.best, this.combo);
    const p = V(e.pos.x - Math.sin(dir) * .2, 1.25, e.pos.z - Math.cos(dir) * .2), big = dmg >= 16;
    this.fx.sparks(p, big ? 0xffc23a : 0xffffff, big ? 16 : 8, big ? 8 : 5); this.fx.ring(p, 0xffffff, .1, big ? 1.1 : .6, .18, false);
    this.hooks.number(p, dmg, big);
    if (dmg > 4) { big ? sfx.heavy() : sfx.hit(); this.stop = big ? .09 : .045; this.shake = Math.max(this.shake, big ? .22 : .08); }
    e.beat = e.time - (e.hitAt ?? -9) < 1 ? e.beat + 1 : 1; e.hitAt = e.time;
    const k = e.k.heavy ? .35 : 1;
    e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(push * k);
    if (e.hp <= 0) return this.kill(e, dir);
    if (e.kind === 'boss' && !this.summoned && e.hp < e.k.hp / 2) { this.summoned = true; this.hooks.toast('HE CALLS HELP'); this.addEnemies(['grunt', 'shadow']); }
    if (!down && !e.k.heavy && e.beat >= 3 && !['held', 'stun', 'thrown', 'down'].includes(e.state)) {
      e.beat = 0; e.face = dir + Math.PI; e.set('evade', .34); e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(7); e.rest = 0; return;
    }
    if (e.k.heavy) { if (down && e.state !== 'strike') e.set('hurt', .35); else if (e.state === 'free') e.set('hurt', .2); }
    else if (down) e.set('down', 1.35);
    else if (e.state !== 'held' && e.state !== 'stun') e.set('hurt', .3);
    e.face = dir + Math.PI;
  }
  kill(e, dir) {
    e.alive = false; this.kos++; e.set('dead', 1.6); e.face = dir + Math.PI;
    if (e.armed) e.rig.arm(null); e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(e.k.heavy ? 3 : 7);
    if (this.lastOne()) { this.slow = 1.3; this.hooks.toast('FINISH!'); }
  }
  explode(b) {
    if (!b.alive) return; b.alive = false; this.scene.remove(b.g);
    const p = V(b.pos.x, .6, b.pos.z); sfx.boom(); this.shake = .5; this.stop = .08;
    this.fx.sparks(p, 0xffb020, 40, 12); this.fx.sparks(p, 0xff6a20, 25, 8); this.fx.ring(V(p.x, .05, p.z), 0xffc860, .3, 3.2, .45); this.fx.ring(p, 0xffffff, .3, 2.2, .25, false);
    for (const e of this.enemies) if (e.alive && e.state !== 'falling' && e.dist(b.pos) < 3) this.damage(e, 40, Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z), 9, true);
    if (this.hero.dist(b.pos) < 2) this.hurtHero(15, Math.atan2(this.hero.pos.x - b.pos.x, this.hero.pos.z - b.pos.z));
    for (const o of this.barrels) if (o.alive && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 3) setTimeout(() => this.running && this.explode(o), 130);
  }
  hurtHero(dmg, dir) {
    const h = this.hero; if (h.safe > 0 || !h.alive) return;
    h.hp = Math.max(0, h.hp - dmg); this.combo = 0; h.safe = .75; h.grab = null; sfx.hurt(); this.buzz(45); this.shake = .25; this.stop = .06;
    this.fx.sparks(V(h.pos.x, 1.25, h.pos.z), 0xff4455, 14); this.hooks.flash();
    h.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(dmg > 18 ? 7 : 3.5); h.face = dir + Math.PI;
    if (h.hp <= 0) { h.alive = false; h.set('dead', 1); this.end(false); }
    else h.set('hurt', .32);
  }
  end(won) {
    if (this.over !== null) return;
    this.over = won; this.hooks.over(won, { kos: this.kos, best: this.best, hp: this.hero.hp / this.hero.hpMax });
  }
  buzz(ms) { this.hooks.buzz?.(ms); }
  crowd() { return (this.level.index || 0) >= 3 ? 3 : 2; }
  lastOne() { const L = this.level; return !L.survive && !L.ringout && this.wave >= L.waves.length - 1 && !this.enemies.some(e => e.alive); }
  addEnemies(list) { const w = this.level.waves; this.level = { ...this.level, waves: [list] }; const i = this.wave; this.spawn(0); this.wave = i; this.level.waves = w; }
  win() { this.hero.set('win', .5); for (const e of this.enemies) if (e.alive && this.level.survive) this.damage(e, 999, this.hero.dirTo(e.pos), 6, true); this.end(true); }
  objective() {
    const L = this.level;
    if (L.survive) return `SURVIVE ${Math.max(0, Math.ceil(L.survive - this.clock))}s`;
    if (L.ringout) return `OFF THE ROOF ${Math.min(this.ringouts, L.ringout)}/${L.ringout}`;
    return `WAVE ${this.wave + 1}/${L.waves.length}`;
  }
  flow(dt) {
    const L = this.level, alive = this.enemies.filter(e => e.alive).length;
    if (L.survive) { this.clock += dt; if (this.clock >= L.survive) return this.win();
      this.wait -= dt; if (alive === 0 || (alive < 3 && this.wait <= -5)) { this.spawn(++this.next); this.wait = 1; } return; }
    if (L.ringout) { if (this.ringouts >= L.ringout) { this.slow = .8; return this.win(); } if (alive > 1) return; }
    else if (alive) return;
    this.wait -= dt; if (this.wait > 0) return;
    if (!L.ringout && this.wave >= L.waves.length - 1) return this.win();
    const h = this.hero; h.hp = Math.min(h.hpMax, h.hp + 15); this.spawn(++this.next); this.wait = 1.1;
    if (!L.ringout) this.hooks.toast(this.next === L.waves.length - 1 ? (L.waves[this.next][0] === 'boss' ? 'THE DRAINER' : 'FINAL WAVE') : 'WAVE ' + (this.next + 1));
  }

  // ---- per frame
  update(dt) {
    if (this.stop > 0) { this.stop -= dt; this.fx.update(dt * .25); return; }
    if (this.slow > 0) { this.slow -= dt; dt *= .3; }
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.updateHero(dt);
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.separate();
    if (this.running && this.over === null) this.hazards.update(dt, this);
    this.fx.update(dt);
    const h = this.hero;
    this.scarf.update(Math.min(dt, .033), this.neckPoint(), this.running ? V(-Math.sin(h.face), 0, -Math.cos(h.face)) : V(.95, 0, -.3), this.eye);
    if (!this.running) return;
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.enemies = this.enemies.filter(e => { if (e.gone) this.scene.remove(e.rig.root); return !e.gone; });
    if (this.over === null) this.flow(dt);
  }
  updateHero(dt) {
    const h = this.hero; h.t += dt; h.time += dt; h.safe -= dt; h.cool -= dt; h.dcool -= dt;
    const mag = Math.min(1, Math.hypot(input.x, input.y)), live = this.running && h.alive && this.over === null;
    let target, rate = 16;
    if (live) {
      const canCancel = h.state === 'free' || (h.state === 'attack' && h.u > .62) || (h.state === 'whip' && h.u > .5) || (h.state === 'throw' && h.u > .8);
      if (h.state !== 'dodge' && h.state !== 'dead' && h.dcool <= 0 && (h.state !== 'hurt' || h.u > .6) && take('dodge')) {
        h.dcool = .55;
        const a = this.stickAngle() ?? h.face + Math.PI; h.face = a; h.set('dodge', .42); h.safe = .36; h.vel.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(11.5); sfx.swish();
      } else if (canCancel && take('scarf')) this.startScarf();
      else if (canCancel && (take('attack', 400) || input.held.attack)) {
        const armed = !!h.rig.heldKind, prev = h.state === 'attack' ? ATTACKS[h.atk].next : null;
        this.startAttack(prev && !!ATTACKS[prev].armed === armed ? prev : armed ? 'swingA' : 'jab');
      }
    }
    switch (h.state) {
      case 'attack': { const A = ATTACKS[h.atk]; if (!h.done && h.u >= A.at) { h.done = true; this.strikeHero(h.atk); }
        target = sample(CLIPS[h.atk], h.u); rate = 40; if (h.u >= 1) h.set('free'); break; }
      case 'whip': if (!h.done && h.u >= .34) { h.done = true; this.scarfHit(); } target = sample(CLIPS.whip, h.u); rate = 35; if (h.u >= 1) h.set('free'); break;
      case 'throw': { const e = h.grab; if (e && !h.done) { const a = h.face + sample(CLIPS.throw, h.u).spin; e.pos.set(h.pos.x + Math.sin(a) * 1.15, .5 * Math.min(1, h.u * 3), h.pos.z + Math.cos(a) * 1.15); }
        if (!h.done && h.u >= .62) { h.done = true; this.throwRelease(); } target = sample(CLIPS.throw, h.u); rate = 40; if (h.u >= 1) h.set('free'); break; }
      case 'dodge': target = sample(CLIPS.dodge, h.u); rate = 30; if (h.u >= 1) h.set('free'); break;
      case 'hurt': target = sample(CLIPS.hurt, h.u); rate = 30; if (h.u >= 1) h.set('free'); break;
      case 'dead': target = sample(CLIPS.fall, h.u); break;
      case 'win': target = sample(CLIPS.win, h.u); rate = 9; break;
      default: {
        const want = live && mag > .12 ? V(input.x / mag, 0, input.y / mag).multiplyScalar(5 * Math.max(.4, mag)) : V();
        this.mv.lerp(want, 1 - Math.exp(-dt * (want.lengthSq() ? 14 : 20)));
        const sp = this.mv.length();
        if (sp > .6) { h.face = turn(h.face, Math.atan2(this.mv.x, this.mv.z), 1 - Math.exp(-dt * 16)); h.pos.addScaledVector(this.mv, dt); h.phase += sp * dt * 2.35; target = run(h.phase, !!h.rig.heldKind); rate = 20; }
        else { target = idle(h.time, !!h.rig.heldKind); rate = 12; }
      }
    }
    if (h.state !== 'free') this.mv.multiplyScalar(Math.exp(-dt * 12));
    h.pos.x += h.vel.x * dt; h.pos.z += h.vel.z * dt; h.vel.multiplyScalar(Math.exp(-dt * (h.state === 'dodge' ? 4.5 : 10)));
    h.pos.x = clamp(h.pos.x, -HALF_X + .35, HALF_X - .35); h.pos.z = clamp(h.pos.z, -HALF_Z + .35, HALF_Z - .35);
    h.animate(dt, target, rate);
  }
  updateEnemy(e, dt) {
    e.t += dt; e.time += dt;
    const h = this.hero, d = e.dist(h.pos); let target, rate = 14;
    switch (e.state) {
      case 'drop': { const y0 = e.pos.y; e.pos.y = Math.max(0, e.pos.y - dt * 14); target = idle(e.time, true); e.face = e.dirTo(h.pos);
        if (y0 > 0 && e.pos.y === 0) { this.fx.ring(V(e.pos.x, .04, e.pos.z), 0xcfd4ff, .3, 1.3, .35); sfx.hit(); }
        if (e.pos.y === 0 && e.t > e.dur) e.set('free'); break; }
      case 'free': {
        e.rest -= dt; e.face = turn(e.face, e.dirTo(h.pos), 1 - Math.exp(-dt * 9));
        const busy = this.enemies.filter(o => o !== e && o.alive && (o.state === 'windup' || o.state === 'strike')).length;
        const want = e.rest <= 0 && busy < this.crowd() ? e.k.reach * .8 : 2.3;
        let move = d > want + .15 ? 1 : d < want - .5 ? -.55 : 0;
        if (!this.running || !h.alive || this.over !== null) move = 0;
        const sp = e.k.speed * move;
        e.pos.x += Math.sin(e.face) * sp * dt; e.pos.z += Math.cos(e.face) * sp * dt;
        if (move) { e.phase += Math.abs(sp) * dt * 2.6; target = run(move > 0 ? e.phase : -e.phase, e.armed); } else target = idle(e.time, e.armed);
        if (this.running && h.alive && this.over === null && e.rest <= 0 && busy < this.crowd() && d <= e.k.reach) { e.set('windup', e.k.windup); sfx.warn(); this.fx.ring(V(e.pos.x, .05, e.pos.z), 0xffdd33, e.k.reach, .4, e.k.windup); }
        break; }
      case 'windup': target = sample(CLIPS.windup, e.u); if (e.u < .7) e.face = turn(e.face, e.dirTo(h.pos), 1 - Math.exp(-dt * 8));
        if (e.u >= 1) { e.set('strike', .42); sfx.swish(); if (!e.k.heavy) e.vel.set(Math.sin(e.face), 0, Math.cos(e.face)).multiplyScalar(3); } break;
      case 'strike': target = sample(CLIPS.strike, e.u); rate = 45;
        if (!e.done && e.u >= .3) { e.done = true;
          const reach = e.armed ? e.k.reach + .25 : e.k.reach, dmg = e.armed ? e.k.dmg : Math.round(e.k.dmg * .5);
          if (e.k.heavy) { this.fx.ring(V(e.pos.x + Math.sin(e.face) * 1.2, .05, e.pos.z + Math.cos(e.face) * 1.2), 0xffffff, .2, 1.9, .35); this.shake = .3; sfx.heavy(); }
          if (d <= reach && Math.cos(e.dirTo(h.pos) - e.face) > (e.k.heavy ? -.1 : .35)) this.hurtHero(dmg, e.face); }
        if (e.u >= 1) { e.rest = e.k.rest * (.8 + Math.random() * .6); e.set('free'); } break;
      case 'hurt': target = sample(CLIPS.hurt, e.u); rate = 30; if (e.u >= 1) { e.rest = Math.max(e.rest, .35); e.set('free'); } break;
      case 'evade': target = sample(CLIPS.dodge, e.u); target = { ...target, roll: -target.roll }; rate = 30; if (e.u >= 1) e.set('free'); break;
      case 'stun': target = sample(CLIPS.hurt, .45 + Math.sin(e.time * 7) * .12); if (e.t > e.dur) e.set('free'); break;
      case 'pulled': { const to = V(h.pos.x + Math.sin(h.face) * 1.15, 0, h.pos.z + Math.cos(h.face) * 1.15);
        e.pos.lerpVectors(e.from, to, e.u); e.pos.y = Math.sin(e.u * Math.PI) * .4; e.face = e.dirTo(h.pos); target = sample(CLIPS.hurt, .4);
        if (e.u >= 1) e.set('held', 1.25); break; }
      case 'held': target = sample(CLIPS.hurt, .45 + Math.sin(e.time * 9) * .1); if (e.t > e.dur) { e.set('free'); e.rest = .6; if (h.grab === e) h.grab = null; } break;
      case 'thrown': {
        e.pos.y = Math.sin(e.u * Math.PI) * .7; e.face += dt * 17; target = sample(CLIPS.fall, .55); rate = 40;
        for (const o of this.enemies) if (o.alive && !e.hitList.has(o) && o.state !== 'falling' && e.dist(o.pos) < o.radius + .6) {
          e.hitList.add(o); this.damage(o, 22, Math.atan2(e.vel.x, e.vel.z), 7, true); this.damage(e, 8, Math.atan2(-e.vel.x, -e.vel.z), 0); if (!e.alive || e.state !== 'thrown') break; }
        for (const b of this.barrels) if (b.alive && e.dist(b.pos) < .9) this.explode(b);
        if (e.state === 'thrown' && e.u >= 1) { e.pos.y = 0; this.damage(e, 14, e.face + Math.PI, 2, true); } break; }
      case 'down': target = e.t < e.dur - .35 ? sample(CLIPS.fall, e.t / .4) : sample(CLIPS.fall, (e.dur - e.t) / .35); if (e.t > e.dur) { e.set('free'); e.rest = .25; } break;
      case 'dead': target = sample(CLIPS.fall, e.t / .45); if (e.t > e.dur) { e.pos.y -= dt * 1.2; if (e.t > e.dur + .7) e.gone = true; } break;
      case 'falling': e.fallV -= dt * 18; e.pos.y += e.fallV * dt; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
        target = sample(CLIPS.fall, .3); e.rig.body.rotation.z += dt; if (e.pos.y < -14) e.gone = true; break;
    }
    if (e.state !== 'falling') {
      if (!['thrown', 'pulled'].includes(e.state) && e.pos.y > 0 && e.state !== 'drop' && e.state !== 'held') e.pos.y = Math.max(0, e.pos.y - dt * 6);
      e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; if (e.state !== 'thrown') e.vel.multiplyScalar(Math.exp(-dt * 6));
      this.edge(e);
    }
    e.animate(dt, target, rate);
    if (e.state === 'falling') e.rig.body.rotation.x = -e.t * 4;
  }
  edge(e) {
    const m = .3, sides = [['right', e.pos.x - (HALF_X - m), e.pos.z, 'x', 1], ['left', -e.pos.x - (HALF_X - m), e.pos.z, 'x', -1],
      ['front', e.pos.z - (HALF_Z - m), e.pos.x, 'z', 1], ['back', -e.pos.z - (HALF_Z - m), e.pos.x, 'z', -1]];
    for (const [side, over, along, axis, sign] of sides) {
      if (over <= 0 || e.state === 'drop') continue;
      const speed = e.vel[axis] * sign;
      if (!walled(side, along) && speed > 2.2 && !(e.k.heavy && e.alive)) {
        if (e.alive) { e.alive = false; this.kos++; this.ringouts++; this.hooks.toast('OFF THE ROOF!'); this.combo++; this.comboT = 2.2; if (this.lastOne()) this.slow = 1; }
        if (this.hero.grab === e) this.hero.grab = null;
        e.set('falling'); e.fallV = 3; e.vel[axis] = sign * Math.max(speed, 5); sfx.swish(); return;
      }
      e.pos[axis] = sign * ((axis === 'x' ? HALF_X : HALF_Z) - m);
      if (speed > 6 && walled(side, along) && e.alive) { e.vel[axis] = -e.vel[axis] * .2; this.damage(e, 10, Math.atan2(e.vel.x, e.vel.z), 0, true); this.hooks.toast('WALL SLAM'); }
      else e.vel[axis] = 0;
    }
  }
  separate() {
    const list = [this.hero, ...this.enemies.filter(e => e.alive && !['pulled', 'held', 'thrown', 'drop'].includes(e.state))];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01, min = a.radius + b.radius;
      if (d >= min || (a === this.hero && this.hero.state === 'dodge')) continue;
      const push = (min - d) / d / 2; if (a !== this.hero) { a.pos.x -= dx * push; a.pos.z -= dz * push; }
      const k = a === this.hero ? 2 : 1; b.pos.x += dx * push * k; b.pos.z += dz * push * k;
    }
  }
}
