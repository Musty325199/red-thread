// The fight: hero, enemies, bosses, hits, throws, moves and the level goals.
import * as T from '../vendor/three.module.min.js';
import { Rig, CLIPS, GUARD, mix, sample, idle, run, V, mesh } from './rig.js';
import { HALF_X, HALF_Z, walled, makeBarrel } from './world.js';
import { Scarf } from './fx.js';
import { sfx } from './sfx.js';
import { input, take } from './input.js';
import { Hazards } from './hazards.js';
import { KINDS, BOSSES, DIFF, HP_MUL, DMG_MUL } from './data.js';
import { moves } from './moves.js';
import { DogRig, DroneRig } from './foes.js';
import { STYLES } from './rig.js';
import { makeCrate } from './world.js';
import { SECRETS, PAGE_AT } from './data.js';

const POWER = { bat: 1, blade: 1.25, hammer: 1.6, spear: 1.15, sticks: .85, chain: 1, bow: 1, knives: 1 };
const FIRST = { spear: 'poke', sticks: 'tick', chain: 'lash', bow: 'shoot', knives: 'toss' };
const BARRELS = [[-4.6, -2.4], [4.8, -1.8], [-3.8, 2.8], [3.6, 2.6], [-1.6, -3.4], [2.2, -3.2]];
const ATTACKS = {
  jab:    { dur: .26, at: .42, range: 1.45, arc: .2,  dmg: 8,  push: 2.2, next: 'cross' },
  cross:  { dur: .3,  at: .45, range: 1.5,  arc: .2,  dmg: 10, push: 2.8, next: 'kick' },
  kick:   { dur: .5,  at: .45, range: 1.75, arc: .1,  dmg: 17, push: 10,  down: true },
  swingA: { dur: .36, at: .52, range: 2.0,  arc: -.3, dmg: 17, push: 3.5, next: 'swingB', armed: true, clip: 'swingA' },
  swingB: { dur: .36, at: .52, range: 2.0,  arc: -.3, dmg: 17, push: 3.5, next: 'smash', armed: true },
  smash:  { dur: .62, at: .56, range: 2.1,  arc: -.1, dmg: 30, push: 9,   down: true, armed: true },
  counter:{ dur: .34, at: .4,  range: 2.2,  arc: -.2, dmg: 36, push: 12,  down: true, clip: 'cross' },
  slam:   { dur: .66, at: .55, range: 2.4,  arc: -1,  dmg: 26, push: 6,   down: true, clip: 'smash', ground: true },
  heavy:  { dur: .52, at: .46, range: 2.3,  arc: -.1, dmg: 36, push: 13,  down: true },
  slide:  { dur: .5,  at: .25, range: 1.7,  arc: 0,   dmg: 16, push: 3,   down: true },
  poke:   { dur: .34, at: .5,  range: 3.1,  arc: .72, dmg: 17, push: 4,   armed: true, clip: 'thrust', next: 'poke2' },
  poke2:  { dur: .34, at: .5,  range: 3.1,  arc: .72, dmg: 19, push: 5,   armed: true, clip: 'thrust', next: 'sweep' },
  sweep:  { dur: .5,  at: .5,  range: 2.7,  arc: -.5, dmg: 24, push: 9,   down: true, armed: true, clip: 'swingB' },
  tick:   { dur: .2,  at: .45, range: 1.8,  arc: -.1, dmg: 11, push: 1.5, armed: true, clip: 'swingA', next: 'tock' },
  tock:   { dur: .2,  at: .45, range: 1.8,  arc: -.1, dmg: 11, push: 1.5, armed: true, clip: 'swingB', next: 'crack' },
  crack:  { dur: .42, at: .5,  range: 1.9,  arc: -.1, dmg: 24, push: 8,   down: true, armed: true, clip: 'smash' },
  lash:   { dur: .5,  at: .52, range: 3.3,  arc: -.2, dmg: 17, push: 4,   armed: true, clip: 'swingA', next: 'lash2' },
  lash2:  { dur: .5,  at: .52, range: 3.3,  arc: -.4, dmg: 21, push: 9,   down: true, armed: true, clip: 'swingB' },
  shoot:  { dur: .46, at: .66, range: 8,    arc: .5,  dmg: 26, push: 0,   armed: true, ranged: 'arrow' },
  toss:   { dur: .34, at: .48, range: 7,    arc: .5,  dmg: 14, push: 0,   armed: true, ranged: 'knife' },
  rage:   { dur: .7,  at: .4,  range: 4.6,  arc: -1,  dmg: 45, push: 13,  down: true, clip: 'throw', ground: true },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const HURTABLE = e => e.alive && !['falling', 'drop', 'evade', 'blink'].includes(e.state);

class Actor {
  constructor(scene, style, x, z, look, body) {
    this.rig = body === 'dog' ? new DogRig(STYLES.dog) : body === 'drone' ? new DroneRig(STYLES.drone) : new Rig(style, look); this.pos = this.rig.root.position; this.pos.set(x, 0, z); scene.add(this.rig.root);
    this.vel = V(); this.face = 0; this.pose = { ...GUARD }; this.state = 'free'; this.t = 0; this.dur = 0; this.phase = Math.random() * 6; this.time = Math.random() * 9;
    this.radius = .42 * Math.max(1, this.rig.style.size * this.rig.style.t * .85); this.alive = true;
  }
  set(state, dur = 0) { this.state = state; this.t = 0; this.dur = dur; this.done = false; }
  get u() { return this.dur ? clamp(this.t / this.dur, 0, 1) : 0; }
  dirTo(o) { return Math.atan2(o.x - this.pos.x, o.z - this.pos.z); }
  dist(o) { return Math.hypot(o.x - this.pos.x, o.z - this.pos.z); }
  animate(dt, target, rate) {
    mix(this.pose, target, 1 - Math.exp(-dt * rate), this.pose);
    this.pose.roll = target.roll; this.pose.spin = target.spin;   // full turns never unwind backwards
    this.rig.apply(this.pose); this.rig.root.rotation.y = this.face;
  }
}

export class Game {
  constructor(scene, fx, hooks, world) {
    this.scene = scene; this.fx = fx; this.hooks = hooks; this.world = world; this.enemies = []; this.barrels = []; this.shots = []; this.orbs = []; this.scarf = new Scarf(scene);
    this.hero = new Actor(scene, 'hero', 0, 1.2); this.hazards = new Hazards(scene, fx); this.mv = V(); this.look = null; this.friend = null;
    this.load = { hp: 110, power: 1, cool: .9, weapon: null, moves: [], diff: DIFF.normal }; this.level = null;
  }
  dress(outfit) {
    if (this.look === outfit.id) return; this.look = outfit.id;
    const h = this.hero, pos = h.pos.clone(); this.scene.remove(h.rig.root);
    h.rig = new Rig('hero', outfit); h.pos = h.rig.root.position; h.pos.copy(pos); this.scene.add(h.rig.root);
  }
  clear() {
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    for (const o of [...(this.crates || []).map(c => c.g), ...(this.lasers || []), ...this.barrels.map(b => b.g), ...this.shots.map(s => s.m), ...this.orbs.map(o => o.m)]) this.scene.remove(o);
    if (this.friend) { this.scene.remove(this.friend.rig.root); this.friend = null; }
    this.enemies = []; this.barrels = []; this.shots = []; this.orbs = []; this.fx.clear();
  }
  // level = null shows the hero alone for the home screen
  reset(level, load) {
    this.clear(); this.load = load; this.dress(load.outfit); this.level = level;
    const start = !!level, L = level || { foes: {}, barrels: 0, place: 'roof' };
    this.world.set(level ? L.place : 'home', level ? this.colour ?? 1 : 1, L.chapter === 1);
    this.barrels = BARRELS.slice(0, L.barrels || 0).map(([x, z]) => makeBarrel(this.scene, x, z));
    this.hazards.set(L); this.mv.set(0, 0, 0); this.lasers = []; this.captain = false;
    this.crates = [[-5.6, .4], [5.5, 1.2], [-2.6, -3.7]].slice(0, L.crates || 0).map(([x, z], i) => makeCrate(this.scene, x, z, i));
    this.secretFound = false; this.alarm = false; this.secretCrate = this.lootCrate = null; this.pageHere = false;
    if (L.n !== undefined && L.crates) {
      this.pageHere = PAGE_AT.indexOf(L.n) >= 0;
      if (SECRETS[L.n] !== undefined) { this.secretCrate = makeCrate(this.scene, 0, -4, 4); this.crates.push(this.secretCrate); }
      else if (L.n % 5 === 3) { this.lootCrate = makeCrate(this.scene, 5.9, -3.6, 3); this.crates.push(this.lootCrate); }
    }
    const h = this.hero; h.pos.set(0, 0, 1.2); h.face = Math.PI; h.vel.set(0, 0, 0); h.set('free'); h.rig.arm(null); h.rig.root.visible = true; h.rig.root.rotation.set(0, 0, 0);
    Object.assign(h, { hpMax: load.hp, hp: load.hp, safe: 0, cool: 0, dcool: 0, durability: 0, grab: null, alive: true, rage: 0, counterT: 0 }); Object.assign(h.pose, GUARD);
    if (start && load.weapon) { h.rig.arm(load.weapon); h.durability = ({ hammer: 12, bow: 24, knives: 30, sticks: 30 }[load.weapon] || 16) + load.wlevel * 2; }
    this.timers = []; this.setupExtras(level);
    Object.assign(this, { combo: 0, comboT: 0, best: 0, kos: 0, barrelKos: 0, ringouts: 0, returned: 0, bossKos: 0, stop: 0, slow: 0, shake: 0, over: null, wait: .8, clock: 0, running: start, bossOut: false, bossActor: null, made: 0, nextOrb: 4 });
    input.pressed = {};
    this.queue = []; this.total = 0;
    if (start) {
      // weakest first, then mixed, so each level builds up
      const list = []; for (const [k, n] of Object.entries(L.foes)) for (let i = 0; i < n; i++) list.push({ k, order: (i + .5) / n + Object.keys(L.foes).indexOf(k) * .13 });
      this.queue = list.sort((a, b) => a.order - b.order).map(o => o.k);
      this.hasBoss = L.boss !== undefined && L.type !== 'ringout';
      this.rush = L.type === 'rush' ? [...L.bosses] : null; if (this.rush) { L.boss = this.rush.shift(); this.hasBoss = true; }
      this.total = this.queue.length + (this.hasBoss ? 1 : 0);
      if (L.type === 'rescue') { this.friend = new Actor(this.scene, 'friend', 0, -.6); this.friend.hp = this.friend.hpMax = KINDS.friend.hp; }
      this.feed(true);
      if (L.type === 'stealth') this.post(L.posts);
    }
    if (!start) { h.face = 0; h.pos.set(0, 0, 0); }
    h.animate(1, idle(0), 30); this.scarf.reset(this.neckPoint());
  }

  // ---- who is on the roof
  spawn(kind, x, z, delay = 0) {
    const D = this.load.diff, up = this.level.index || 0, k = kind === 'boss' ? BOSSES[this.level.boss] : KINDS[kind];
    const ch = this.level.chapter || 0, ramp = this.level.type === 'endless' ? 1 + this.clock / 200 : 1, hpMul = ramp * D.hp * HP_MUL[ch] * (k.boss ? 1 : 1 + up * .035), dmgMul = ramp * D.dmg * DMG_MUL[ch] * (ch === 0 && this.level.index < 6 ? .55 + this.level.index * .075 : 1) * (k.boss ? 1 : 1 + up * .025);
    const e = new Actor(this.scene, k.style, x, z, k.look, k.body);
    e.kind = kind; e.k = { ...k, hp: Math.round(k.hp * hpMul), dmg: Math.round((k.dmg || 0) * dmgMul), rest: k.rest * D.rest };
    e.plates = k.plates || 1; e.fade = 3 + Math.random() * 3; if (k.body === 'dog') e.radius = .5;
    e.hp = e.k.hp; e.rest = .9 + delay * 2 + Math.random(); e.armed = !!k.weapon; if (k.weapon) e.rig.arm(k.weapon); e.set('drop', .5 + delay);
    e.slot = (this.made++ * 2.4) % 6.283; e.pos.y = 6 + delay * 5; e.shield = !!(k.shield || k.moves?.includes('shield')); e.special = 3; e.target = this.friend && this.made % 3 === 0 ? 'friend' : 'hero';
    if (e.shield) this.giveShield(e);
    e.animate(1, idle(0, true), 30); this.enemies.push(e); return e;
  }
  // ---- silent nights: guards walk their posts until one of them sees you
  post(posts) {
    this.hero.pos.set(0, 0, 4);
    posts.forEach(([x, z, x2, z2], i) => {
      const e = this.spawn(i % 3 === 2 ? 'shadow' : 'grunt', x, z); e.set('free'); e.pos.y = 0; e.unaware = true; e.route = [V(x, 0, z), V(x2, 0, z2)]; e.leg = 1; e.pause = i * .4; e.face = e.dirTo(e.route[1]);
      const c = e.cone = new T.Group(), m = new T.Mesh(new T.CircleGeometry(3.4, 24, -Math.PI / 2 - .6, 1.2), new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .2, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = .03; c.add(m); this.scene.add(c); this.lasers.push(c); c.position.copy(e.pos); c.rotation.y = e.face; e.animate(1, idle(0, true), 30);
    });
    this.total = posts.length;
  }
  calm(e) { e.unaware = false; if (e.cone) this.scene.remove(e.cone); e.cone = null; }
  raise() {
    if (this.alarm) return; this.alarm = true; for (const e of this.enemies) if (e.unaware) { this.calm(e); e.rest = .8 + Math.random(); }
    this.queue.push('grunt', 'shadow'); this.total += 2; this.wait = 2; this.hooks.toast('SEEN! HERE THEY COME'); sfx.warn(); sfx.boom(); this.shake = .3;
  }
  patrol(e, dt) {
    e.t += dt; e.time += dt; let pose = idle(e.time, true);
    const to = e.route[e.leg];
    if ((e.pause -= dt) <= 0) {
      if (e.dist(to) < .15) { e.leg = 1 - e.leg; e.pause = 1.4; }
      else { e.face = turn(e.face, e.dirTo(to), 1 - Math.exp(-dt * 5)); e.pos.x += Math.sin(e.face) * 1.15 * dt; e.pos.z += Math.cos(e.face) * 1.15 * dt; e.phase = (e.phase || 0) + dt * 5; pose = run(e.phase, true); }
    } else if (e.pause < .9) e.face = turn(e.face, e.dirTo(to), 1 - Math.exp(-dt * 4));
    e.cone.position.copy(e.pos); e.cone.rotation.y = e.face; e.animate(dt, pose, 12);
    const h = this.hero, d = e.dist(h.pos);
    if (this.running && h.alive && this.over === null && d < 3.4 && (d < .65 || Math.cos(e.dirTo(h.pos) - e.face) > Math.cos(.6))) this.raise();
  }
  makeFriend(x, z) { const a = new Actor(this.scene, 'friend', x, z); a.hits = 0; a.animate(1, idle(0), 30); return a; }
  giveShield(e) {
    const g = e.shieldMesh = mesh(e.rig.body, new T.BoxGeometry(.74, .95, .09), 0x8d9ab5); g.position.set(0, 1.05, .52);
    const boss = mesh(g, new T.SphereGeometry(.13, 12, 10), 0xf4b62a); boss.position.z = .07;
  }
  dropShield(e) { if (!e.shieldMesh) return;
    if (e.plates > 1) { e.plates--; e.shieldMesh.scale.set(.85, .8, 1); this.fx.sparks(V(e.pos.x, 1.2, e.pos.z), 0x8d9ab5, 12, 6); this.hooks.toast('CRACKED. HIT IT AGAIN'); return; }
    e.rig.body.remove(e.shieldMesh); e.shieldMesh = null; e.shield = false; this.fx.sparks(V(e.pos.x, 1.2, e.pos.z), 0x8d9ab5, 20, 8); }
  feed(first) {
    const L = this.level, alive = this.enemies.filter(e => e.alive).length;
    const room = (L.cap || 4) - alive;
    if (L.type === 'endless' && this.queue.length < 4) {
      const pool = ['grunt', 'shadow', 'shield', 'thrower', 'dog', 'bomber', 'archer', 'ninja', 'brute', 'gunner', 'drone', 'guard'], tier = Math.min(pool.length, 1 + Math.floor(this.clock / 22));
      for (let i = 0; i < 4; i++) this.queue.push(pool[Math.floor(Math.random() * tier)]);
    }
    if (room < (first ? 1 : 2) && alive > 1) return;
    const n = Math.min(room, this.queue.length);
    for (let i = 0; i < n; i++) this.spawn(this.queue.shift(), (i - (n - 1) / 2) * 2.4 + (Math.random() - .5), -3 + (i % 2) * .9 - (first ? .2 : 0), i * .15);
    if (!first && n && L.type !== 'endless') this.hooks.toast('MORE COMING');
    // ringout levels keep sending people until you have pushed enough off
    if (L.type === 'ringout' && !this.queue.length) this.queue.push('grunt', 'grunt', 'shadow');
    if (L.type === 'survive' && !this.queue.length) this.queue.push('grunt', 'shadow', 'thrower', 'grunt');
  }
  callBoss() {
    this.bossOut = true; const e = this.bossActor = this.spawn('boss', 0, -2.6, .2);
    this.hooks.toast(e.k.name); this.shake = .4; sfx.boom(); this.cine = { t: 1.6, at: e.pos, zoom: .85 }; this.slow = 1.1; e.pos.y = 2.2; e.dur = .5; this.hero.safe = 1.4; e.rest = 2.2; e.special = 4;
  }
  get remaining() { return this.queue.length + this.enemies.filter(e => e.alive).length + (this.hasBoss && !this.bossOut ? 1 : 0) + (this.rush?.length || 0); }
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
  chooseAttack() {
    const h = this.hero, M = this.load.moves, armed = !!h.rig.heldKind;
    if (h.counterT > 0) { h.counterT = 0; this.hooks.toast('COUNTER!'); return 'counter'; }
    if (M.includes('slam') && this.enemies.some(e => e.alive && e.state === 'down' && e.t < e.dur - .5 && h.dist(e.pos) < 1.7)) return 'slam';
    const prev = h.state === 'attack' ? ATTACKS[h.atk].next : null;
    return prev && !!ATTACKS[prev].armed === armed ? prev : armed ? FIRST[h.rig.heldKind] || 'swingA' : 'jab';
  }
  startAttack(name) {
    const h = this.hero, A = ATTACKS[name], aim = this.stickAngle();
    const t = this.nearest(h, A.ranged ? A.range : Math.min(A.range, 2.2) + 1.6, aim ?? h.face, aim === undefined ? -1 : .2);
    if (t) h.face = h.dirTo(t.pos); else if (aim !== undefined) h.face = aim;
    h.atk = name; h.set('attack', A.dur);
    if (t && !A.ground && !A.ranged) { const gap = h.dist(t.pos) - (A.range - .45); if (gap > 0) h.vel.set(Math.sin(h.face), 0, Math.cos(h.face)).multiplyScalar(Math.min(gap, 1.4) * 11); }
    if (name === 'slam' || name === 'rage') h.safe = A.dur * .8;
    sfx.swish();
  }
  catchable() { const h = this.hero; return this.shots.find(s => !s.friendly && s.kind !== 'arrow' && Math.hypot(s.pos.x - h.pos.x, s.pos.z - h.pos.z) < 4); }
  sendBack(s) {
    const h = this.hero, to = s.owner?.alive ? s.owner : this.nearest(h, 20);
    const dir = to ? Math.atan2(to.pos.x - s.pos.x, to.pos.z - s.pos.z) : h.face;
    s.friendly = true; s.vel.set(Math.sin(dir) * 15, 2.5, Math.cos(dir) * 15); s.life = 2; h.face = dir; this.returned++; this.hooks.toast('SENT BACK!'); sfx.snatch();
  }
  startScarf() {
    const h = this.hero;
    if (h.grab && h.grab.alive && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2) {
      const other = this.nearest(h, 9, undefined, -1, h.grab);
      h.throwAt = other ? h.dirTo(other.pos) : this.stickAngle() ?? h.face; h.face = h.throwAt; h.set('throw', .55); sfx.swish(); return;
    }
    const shot = this.catchable();
    if (shot) { h.set('whip', .34); h.whipT = h.whipB = null; this.sendBack(shot); const p = shot.pos; this.scarf.strike(() => p); return; }
    if (h.cool > 0) return;
    this.hooks.buzz(12);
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
    if (h.whipB?.alive) return this.explode(h.whipB, true);
    if (!e || !e.alive || !HURTABLE(e)) return;
    const p = V(e.pos.x, 1.2, e.pos.z);
    if (e.shield) { this.dropShield(e); e.set('stun', e.k.boss ? .9 : 1.3); this.hooks.toast('SHIELD OFF!'); sfx.snatch(); return; }
    if (e.armed && !e.k.body && !h.rig.heldKind && e.rig.heldKind !== 'bow') {
      e.armed = !!e.k.boss; h.rig.arm(e.rig.heldKind); h.durability = e.kind === 'brute' || e.k.boss ? 6 : 8; if (!e.k.boss) e.rig.arm(null);
      this.damage(e, 4, h.face, 0); if (e.alive && e.state !== 'down') e.set('stun', 1); sfx.snatch(); this.fx.sparks(p, 0xff5566, 14); this.hooks.toast('SNATCHED!'); return;
    }
    if (e.k.fly) { this.damage(e, 12, h.face, 0); if (e.alive) { e.set('stun', 2.4); this.hooks.toast('PULLED DOWN'); } return; }
    if (e.k.heavy) { this.damage(e, 9, h.face, 0); if (e.alive) e.set('stun', e.k.boss ? .45 : .8); if (!e.k.boss) this.hooks.toast('TOO HEAVY TO PULL'); return; }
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
    this.used.add(name === 'kick' ? 'kick' : A.armed ? 'weapon' : A.ground ? 'ground' : 'punch');
    if (A.ranged) {
      const dmg = A.dmg * (h.rig.heldKind === this.load.weapon ? 1 + this.load.wlevel * .1 : 1);
      if (A.ranged === 'knife') for (const k of [-.16, 0, .16]) this.fire('knife', h.face + k, dmg * .6); else this.fire('arrow', h.face, dmg);
      if (--h.durability <= 0) { h.rig.arm(null); this.hooks.toast('OUT OF AMMO'); }
      return;
    }
    if (A.ground) { this.fx.ring(V(h.pos.x, .05, h.pos.z), name === 'rage' ? 0xff2740 : 0xffffff, .3, A.range, .4); this.shake = .35; this.stop = .08; sfx.boom(); }
    const base = A.dmg * (A.armed ? (POWER[h.rig.heldKind] || 1) * (h.rig.heldKind === this.load.weapon ? 1 + this.load.wlevel * .1 : 1) : 1) * this.load.power;
    for (const e of [...this.enemies]) {
      if (!HURTABLE(e) || (e.state === 'down' && !A.ground) || (e.k.fly && e.pos.y > 1.1)) continue;
      const d = h.dist(e.pos) - (e.radius - .42); if (d > A.range || Math.cos(h.dirTo(e.pos) - h.face) < A.arc) continue;
      if (e.shield && !A.ground && name !== 'counter' && name !== 'slide' && Math.cos(e.dirTo(h.pos) - e.face) > .25) {
        if (name === 'kick' || name === 'heavy' || h.rig.heldKind === 'hammer') { this.dropShield(e); e.set('stun', .7); this.hooks.toast('SHIELD BROKEN'); }
        else { this.fx.sparks(V(e.pos.x, 1.2, e.pos.z), 0xaec4ff, 8); sfx.warn(); this.hooks.toast('PULL THE SHIELD'); }
        continue;
      }
      if (e.k.evade && e.state === 'free' && Math.random() < e.k.evade && !A.ground) { e.set('evade', .34); e.vel.set(-Math.sin(h.face), 0, -Math.cos(h.face)).multiplyScalar(8); this.hooks.toast('DODGED'); continue; }
      const juggled = e.state === 'juggle';
      landed = true; this.damage(e, Math.round(base * (juggled ? 1.5 : 1)), A.ground ? h.dirTo(e.pos) : h.face, juggled ? 1 : A.push, A.down && !juggled);
      if (name === 'kick' && this.load.moves.includes('juggle') && e.alive && !e.k.heavy) { e.set('juggle', 1); e.vel.multiplyScalar(.12); }
    }
    for (const s of this.shots) if (!s.friendly && s.kind !== 'arrow' && Math.hypot(s.pos.x - h.pos.x, s.pos.z - h.pos.z) < A.range) this.sendBack(s);
    for (const c of this.crates) if (c.alive && h.dist(c.pos) < A.range + .3 && Math.cos(h.dirTo(c.pos) - h.face) > .2) this.smash(c);
    for (const b of this.barrels) if (b.alive && h.dist(b.pos) < A.range + .2 && Math.cos(h.dirTo(b.pos) - h.face) > .3) { this.explode(b, true); landed = true; }
    if (landed && A.armed && --h.durability <= 0) { h.rig.arm(null); this.fx.sparks(V(h.pos.x, 1.3, h.pos.z), 0xc08442, 16); this.hooks.toast('WEAPON BROKE'); }
    if (landed && name !== 'rage') h.rage = Math.min(100, h.rage + (A.down ? 9 : 5));
  }
  damage(e, dmg, dir, push, down) {
    if (!e.alive) return;
    if (e.unaware) {
      const behind = this.hero.dist(e.pos) < 2.4 && Math.cos(e.dirTo(this.hero.pos) - e.face) < .35;
      if (behind) { dmg = 9999; this.hooks.toast('TAKEDOWN'); this.calm(e); } else this.raise();
    }
    e.hp -= dmg; this.combo++; this.comboT = 2.4; this.best = Math.max(this.best, this.combo);
    const p = V(e.pos.x - Math.sin(dir) * .2, 1.25, e.pos.z - Math.cos(dir) * .2), big = dmg >= 16;
    this.fx.sparks(p, big ? 0xffc23a : 0xffffff, big ? 16 : 8, big ? 8 : 5); this.fx.ring(p, 0xffffff, .1, big ? 1.1 : .6, .18, false);
    if (dmg < 9999) this.hooks.number(p, dmg, big);
    if (dmg > 4 && Math.random() < .5) sfx.grunt(e.rig.style.size > 1.1 ? .7 : e.k.body === 'dog' ? 1.7 : 1);
    if (dmg > 4) { big ? sfx.heavy() : sfx.hit(); this.stop = big ? .08 : .04; this.shake = Math.max(this.shake, big ? .22 : .08); }
    e.beat = e.time - (e.hitAt ?? -9) < 1 ? (e.beat || 0) + 1 : 1; e.hitAt = e.time;
    if (big) this.punch = Math.max(this.punch, .07);
    const k = e.k.boss ? .18 : e.k.heavy ? .35 : 1;
    e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(push * k);
    if (e.hp <= 0) return this.kill(e, dir);
    if (!down && !e.k.heavy && e.beat >= 4 && !['held', 'stun', 'thrown', 'down', 'juggle'].includes(e.state)) {
      e.beat = 0; e.face = dir + Math.PI; e.set('evade', .34); e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(7); e.rest = 0; return;
    }
    if (e.k.boss) {                                    // bosses shrug off most hits
      const was = e.stage; this.stages(e); if (e.stage !== was && was) return;
      if (e.beat >= 6 && e.state !== 'stun') { e.beat = 0; e.set('windup', .5); e.move = 'slam'; this.warn(e, 2.6, .5); }
      else if (down && e.state === 'free') e.set('hurt', .25);
      return;
    }
    if (e.state === 'juggle') { e.t = Math.min(e.t, .4); return; }
    if (!down && (e.state === 'windup' || e.state === 'strike') && ((this.level.index || 0) >= 4 || this.level.chapter > 0 || this.load.diff === DIFF.hard)) return;
    if (e.k.heavy) { if (down && e.state !== 'strike') e.set('hurt', .35); else if (e.state === 'free') e.set('hurt', .2); }
    else if (down) e.set('down', 1.35);
    else if (!['held', 'stun', 'down'].includes(e.state)) e.set('hurt', .3);
    e.face = dir + Math.PI;
  }
  kill(e, dir) {
    e.alive = false; this.kos++; e.set('dead', 1.6); e.face = dir + Math.PI; this.dropLaser(e); e.plates = 1; if (e.k.fly) { this.fx.sparks(V(e.pos.x, e.pos.y, e.pos.z), 0x57f0ff, 24, 8); e.gone = true; }
    if (e.armed) e.rig.arm(null); this.dropShield(e); e.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(e.k.heavy ? 3 : 7);
    this.counted(e);
  }
  counted(e) {
    if (--this.nextOrb <= 0 || e.k.boss) { this.nextOrb = 6; this.dropHealth(e.pos); }
    if (--this.nextItem <= 0) { this.nextItem = 9; this.dropItem(e.pos); }
    if (e.k.boss) { this.bossKos++; this.wait = 1.2; this.slow = 1.2; this.shake = .5; this.hooks.toast(`${e.k.name} IS DOWN`); }
    if (this.finished()) { this.slow = 1.5; this.cine = { t: 1.3, at: e.pos.clone() }; this.hooks.toast('FINISH!'); }
  }
  finished() { const L = this.level; return !['survive', 'ringout', 'endless'].includes(L.type) && this.remaining === 0; }
  dropHealth(at) {
    const m = mesh(this.scene, new T.SphereGeometry(.2, 14, 10), 0x3ee07a, 0x1a7a3c); m.position.set(clamp(at.x, -6.4, 6.4), .5, clamp(at.z, -4, 4));
    this.orbs.push({ m, t: 0 });
  }
  smash(c) {
    c.alive = false; this.scene.remove(c.g); sfx.crack(); this.shake = Math.max(this.shake, .2);
    const p = V(c.pos.x, .6, c.pos.z); this.fx.sparks(p, c.colour, 26, 8); this.fx.sparks(p, 0xffffff, 8, 5); this.fx.ring(V(p.x, .05, p.z), c.colour, .3, 1.3, .3);
    if (c === this.secretCrate) { this.secretFound = true; this.hooks.toast('YOU FOUND A SECRET ROOM'); return; }
    if (c === this.lootCrate) { this.hooks.loot(); return; }
    if (this.pageHere) { this.pageHere = false; this.hooks.page(); }
    if (c.n % 2) this.dropItem(c.pos); else this.dropHealth(c.pos);
  }
  explode(b, mine) {
    if (!b.alive) return; b.alive = false; this.scene.remove(b.g);
    this.blast(b.pos, 3, 45, mine, true);
    for (const o of this.barrels) if (o.alive && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 3) setTimeout(() => this.running && this.explode(o, mine), 130);
  }
  blast(at, radius, dmg, mine, barrel) {
    const p = V(at.x, .6, at.z); sfx.boom(); this.shake = .5; this.stop = .08;
    this.fx.sparks(p, 0xffb020, 34, 12); this.fx.sparks(p, 0xff6a20, 20, 8); this.fx.ring(V(p.x, .05, p.z), 0xffc860, .3, radius, .45); this.fx.ring(p, 0xffffff, .3, radius * .7, .25, false);
    for (const e of [...this.enemies]) if (HURTABLE(e) && e.dist(at) < radius) { this.damage(e, dmg, Math.atan2(e.pos.x - at.x, e.pos.z - at.z), 9, true); if (barrel && mine && !e.alive) this.barrelKos++; }
    if (this.hero.dist(at) < radius * .65) this.hurtHero(Math.round(14 * this.load.diff.dmg), Math.atan2(this.hero.pos.x - at.x, this.hero.pos.z - at.z));
  }
  warn(e, r, dur, color = 0xffdd33) { sfx.warn(); this.fx.ring(V(e.pos.x, .05, e.pos.z), color, r, .4, dur); }
  hurtHero(dmg, dir, by) {
    const h = this.hero; if (!h.alive || this.over !== null) return;
    if (h.state === 'block' && h.safe <= 0 && Math.cos(h.face - dir - Math.PI) > -.1) {
      const p = V(h.pos.x + Math.sin(h.face) * .5, 1.25, h.pos.z + Math.cos(h.face) * .5);
      if (h.parryT > 0) { h.safe = .5; this.used.add('parry'); this.fx.sparks(p, 0xffd45a, 24, 9); this.fx.ring(p, 0xffd45a, .2, 1.4, .25, false); this.slow = .4; this.punch = .1; h.rage = Math.min(100, h.rage + 18);
        if (by?.alive) { by.set('stun', by.k.boss ? 1 : 1.6); } this.hooks.toast('PARRY!'); sfx.snatch(); return; }
      this.fx.sparks(p, 0xaec4ff, 10); sfx.hit(); this.stop = .04; h.safe = .35; h.vel.set(Math.sin(dir) * 3, 0, Math.cos(dir) * 3);
      h.hp = Math.max(1, h.hp - Math.round(dmg * .2)); this.hurtTaken += dmg * .2; return;
    }
    if (h.safe > 0) {                                   // dodged at the last moment
      if (h.state === 'dodge' && this.load.moves.includes('counter') && h.counterT <= 0) { h.counterT = .9; this.slow = .35; this.hooks.toast('HIT NOW!'); }
      return;
    }
    h.hp = Math.max(0, h.hp - dmg); this.hurtTaken += dmg; this.combo = 0; h.safe = .8; h.grab = null; sfx.hurt(); this.hooks.buzz(45); this.shake = .25; this.stop = .06;
    this.fx.sparks(V(h.pos.x, 1.25, h.pos.z), 0xff4455, 14); this.hooks.flash();
    h.vel.set(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(dmg > 18 ? 7 : 3.5); h.face = dir + Math.PI;
    if (h.hp <= 0) { h.alive = false; h.set('dead', 1); this.end(false); }
    else h.set('hurt', .3);
  }
  hurtFriend(dmg) {
    const f = this.friend; if (!f || this.over !== null || f.safe > 0) return;
    f.hp = Math.max(0, f.hp - Math.round(dmg * .6)); f.safe = .8; f.set('hurt', .35); this.fx.sparks(V(f.pos.x, 1.2, f.pos.z), 0x57a0ff, 10);
    if (f.hp <= 0) { f.set('dead', 1); this.hooks.toast('YOUR FRIEND FELL'); this.end(false); }
  }
  end(won) {
    if (this.over !== null) return;
    this.over = won;
    this.hooks.over(won, { kos: this.kos, best: this.best, hp: this.hero.hp / this.hero.hpMax * 100, barrel: this.barrelKos, ringout: this.ringouts, back: this.returned, boss: this.bossKos,
      falls: 0, silent: !this.alarm, secret: this.secretFound, style: this.style(), friend: this.friend ? this.friend.hp / this.friend.hpMax * 100 : 0, time: this.clock });
  }
  win() { this.hero.set('win', .5); for (const e of [...this.enemies]) if (e.alive) this.damage(e, 9999, this.hero.dirTo(e.pos), 6, true); this.end(true); }
  objective() {
    const L = this.level;
    if (L.type === 'stealth') return `${this.alarm ? 'YOU WERE SEEN' : 'UNSEEN'} · ${this.remaining} LEFT`;
    if (L.type === 'survive') return `SURVIVE ${Math.max(0, Math.ceil(L.survive - this.clock))}s`;
    if (L.type === 'ringout') return `OFF THE ROOF ${Math.min(this.ringouts, L.ringout)}/${L.ringout}`;
    if (L.type === 'endless') return `TIME ${Math.floor(this.clock)}s · KO ${this.kos}`;
    return `ENEMIES LEFT ${this.remaining}`;
  }
  flow(dt) {
    const L = this.level, alive = this.enemies.filter(e => e.alive).length;
    this.clock += dt;
    if (L.type === 'stealth') { this.wait -= dt; if (this.queue.length && this.wait <= 0) { this.feed(); this.wait = 2; } if (!this.remaining) { this.wait = Math.min(this.wait, 1); if (this.wait <= 0) this.win(); } return; }
    if (L.type === 'survive') {
      if (this.clock >= L.survive - 20 && !this.bossOut && this.hasBoss) this.callBoss();
      if (this.clock >= L.survive) return this.win();
    }
    if (L.type === 'ringout' && this.ringouts >= L.ringout) { this.slow = .8; return this.win(); }
    this.wait -= dt;
    if (!this.captain && (L.type === 'fight') && this.total >= 18 && this.queue.length && this.queue.length <= this.total * .5 && alive < (L.cap || 4)) {
      this.captain = true; this.total++; const e = this.spawn(L.index >= 9 ? 'guard' : L.index % 2 ? 'shadow' : 'brute', 0, -3, .2);
      e.k = { ...e.k, hp: Math.round(e.k.hp * 2.6), name: 'CAPTAIN' }; e.hp = e.k.hp; e.rig.root.scale.setScalar(e.rig.style.size * 1.25); e.rig.style = { ...e.rig.style, size: e.rig.style.size * 1.25 }; e.radius *= 1.25; this.hooks.toast('A CAPTAIN JOINS'); sfx.boom(); }
    if (this.wait <= 0 && (this.queue.length || L.type === 'endless') && alive < (L.cap || 4) - 1) { this.feed(); this.wait = 1.6; }
    if (this.hasBoss && !this.bossOut && L.type !== 'survive' && !this.queue.length && alive <= 1 && this.wait <= .6) this.callBoss();
    if (L.type === 'endless' && Math.floor(this.clock / 45) > (this.bossCount || 0)) { this.bossCount = Math.floor(this.clock / 45); L.boss = (this.bossCount - 1) % BOSSES.length; this.bossActor = this.spawn('boss', 0, -2.6, .2); this.hooks.toast(this.bossActor.k.name); }
    if (this.rush?.length && this.bossOut && !this.bossActor.alive && this.wait <= 0) { L.boss = this.rush.shift(); this.bossOut = false; this.hero.hp = Math.min(this.hero.hpMax, this.hero.hp + 45); this.hooks.toast('NEXT'); this.wait = 1.6; }
    if (this.finished()) { this.wait = Math.min(this.wait, 1); if (this.wait <= 0) this.win(); }
  }

  // ---- per frame
  update(dt) {
    this.world.update(dt);
    if (this.stop > 0) { this.stop -= dt; this.fx.update(dt * .25); return; }
    if (this.slow > 0) { this.slow -= dt; dt *= .3; }
    this.shake = Math.max(0, this.shake - dt * 1.4); this.punch = Math.max(0, this.punch - dt * .45);
    if (this.cine && (this.cine.t -= dt / (this.slow > 0 ? .3 : 1)) <= 0) this.cine = null;
    this.updateHero(dt);
    for (const e of [...this.enemies]) this.updateEnemy(e, dt);
    this.updateShots(dt); this.updateOrbs(dt); this.updateFriend(dt); this.updateExtras(dt);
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
    const h = this.hero; h.t += dt; h.time += dt; h.safe -= dt; h.cool -= dt; h.dcool -= dt; h.counterT -= dt;
    const mag = Math.min(1, Math.hypot(input.x, input.y)), live = this.running && h.alive && this.over === null;
    let target, rate = 16;
    if (live) {
      const canCancel = h.state === 'free' || (h.state === 'attack' && h.u > .62) || (h.state === 'whip' && h.u > .5) || (h.state === 'throw' && h.u > .8);
      if (!['dodge', 'dead', 'wall', 'dive', 'lift', 'dash', 'flurry'].includes(h.state) && h.dcool <= 0 && (h.state !== 'hurt' || h.u > .6) && take('dodge')) {
        h.dcool = .55;
        const a = this.stickAngle() ?? h.face + Math.PI; h.face = a; h.set('dodge', .42); h.safe = .36; h.vel.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(11.5); sfx.swish();
      } else if (h.rage >= 100 && !['dead', 'wall', 'dive'].includes(h.state) && take('rage', 400)) { h.rage = 0; this.special(); }
      else if (h.state !== 'dead' && h.state !== 'hurt' && this.extraInput(h, canCancel, dt)) {}
      else if ((canCancel || this.catchable()) && !['dead', 'wall', 'dive'].includes(h.state) && take('scarf')) this.startScarf();
      else if ((canCancel || (h.counterT > 0 && h.state === 'dodge')) && take('attack', 400)) this.startAttack(this.chooseAttack());
      this.tryWall(h);
    } else if (['block', 'charge'].includes(h.state)) h.set('free');
    switch (h.state) {
      case 'attack': { const A = ATTACKS[h.atk]; if (!h.done && h.u >= A.at) { h.done = true; this.strikeHero(h.atk); }
        target = sample(CLIPS[A.clip || h.atk], h.u); rate = 40; if (h.u >= 1) h.set('free'); break; }
      case 'whip': if (!h.done && h.u >= .34) { h.done = true; this.scarfHit(); } target = sample(CLIPS.whip, h.u); rate = 35; if (h.u >= 1) h.set('free'); break;
      case 'throw': { const e = h.grab; if (e && !h.done) { const a = h.face + sample(CLIPS.throw, h.u).spin; e.pos.set(h.pos.x + Math.sin(a) * 1.15, .5 * Math.min(1, h.u * 3), h.pos.z + Math.cos(a) * 1.15); }
        if (!h.done && h.u >= .62) { h.done = true; this.throwRelease(); } target = sample(CLIPS.throw, h.u); rate = 40; if (h.u >= 1) h.set('free'); break; }
      case 'dodge': target = sample(CLIPS.dodge, h.u); rate = 30; if (h.u >= 1) h.set('free'); break;
      case 'hurt': target = sample(CLIPS.hurt, h.u); rate = 30; if (h.u >= 1) h.set('free'); break;
      case 'dead': target = sample(CLIPS.fall, h.u); break;
      case 'win': target = sample(CLIPS.win, h.u); rate = 9; break;
      default: {
        const extra = this.extraState(h, dt); if (extra) { [target, rate] = extra; break; }
        const want = live && mag > .12 ? V(input.x / mag, 0, input.y / mag).multiplyScalar(5 * Math.max(.4, mag)) : V();
        const ice = this.world.ice; this.mv.lerp(want, 1 - Math.exp(-dt * (ice ? 3.2 : want.lengthSq() ? 14 : 20)));
        if (this.world.wet && this.mv.lengthSq() > 9 && Math.random() < dt * 9) this.fx.sparks(V(h.pos.x, .08, h.pos.z), 0xaecbff, 4, 2.5);
        const sp = this.mv.length();
        if (sp > .6) { h.face = turn(h.face, Math.atan2(this.mv.x, this.mv.z), 1 - Math.exp(-dt * 16)); h.pos.addScaledVector(this.mv, dt); h.phase += sp * dt * 2.35; target = run(h.phase, !!h.rig.heldKind); rate = 20; }
        else { target = idle(h.time, !!h.rig.heldKind); rate = 12; }
      }
    }
    if (!['wall', 'dive'].includes(h.state) && h.pos.y > 0) h.pos.y = Math.max(0, h.pos.y - dt * 8);
    if (h.state !== 'free') this.mv.multiplyScalar(Math.exp(-dt * 12));
    h.pos.x += h.vel.x * dt; h.pos.z += h.vel.z * dt; h.vel.multiplyScalar(Math.exp(-dt * (h.state === 'dodge' ? 4.5 : 10)));
    h.pos.x = clamp(h.pos.x, -HALF_X + .35, HALF_X - .35); h.pos.z = clamp(h.pos.z, -HALF_Z + .35, HALF_Z - .35);
    h.animate(dt, target, rate);
  }
  updateEnemy(e, dt) {
    if (e.unaware && e.alive) return this.patrol(e, dt);
    e.t += dt; e.time += dt;
    const h = this.hero, f = this.friend, prey = e.target === 'friend' && f && f.hp > 0 ? f : h, d = e.dist(prey.pos), live = this.running && h.alive && this.over === null;
    let target, rate = 14;
    switch (e.state) {
      case 'drop': { const y0 = e.pos.y; e.pos.y = Math.max(0, e.pos.y - dt * 14); target = idle(e.time, true); e.face = e.dirTo(prey.pos);
        if (y0 > 0 && e.pos.y === 0) { this.fx.ring(V(e.pos.x, .04, e.pos.z), 0xcfd4ff, .3, e.k.boss ? 3 : 1.3, .35); sfx.hit(); if (e.k.boss) this.shake = .5; }
        if (e.pos.y === 0 && e.t > e.dur) e.set('free'); break; }
      case 'free': {
        e.rest -= dt; e.special -= dt; e.face = turn(e.face, e.dirTo(prey.pos), 1 - Math.exp(-dt * 9));
        const busy = this.enemies.filter(o => o !== e && o.alive && !o.k.ranged && (o.state === 'windup' || o.state === 'strike')).length;
        const crowd = this.load.diff === DIFF.easy ? 2 : (this.level?.index || 0) >= 10 || this.level?.chapter > 0 ? 4 : (this.level?.index || 0) >= 4 ? 3 : 2;
        let tx = prey.pos.x, tz = prey.pos.z, move = 0, sp = e.k.speed;
        const ready = e.rest <= 0 && (e.k.boss || e.k.ranged || e.k.bomb || busy < crowd);
        if (e.k.ranged) {                                // keep a distance and throw or shoot
          move = d > e.k.keep + .6 ? 1 : d < e.k.keep - 1.2 ? -.7 : 0;
        } else if (!ready && !e.k.boss && !e.k.bomb) {   // the rest of the gang closes a circle around you
          tx += Math.sin(e.slot) * 2.6; tz += Math.cos(e.slot) * 2.6; tx = clamp(tx, -6, 6); tz = clamp(tz, -3.9, 3.9);
          move = Math.hypot(tx - e.pos.x, tz - e.pos.z) > .35 ? .8 : 0; e.slot += dt * .25;
        } else move = d > e.k.reach * .8 ? 1 : 0;
        if (!live) move = 0;
        const dir = e.k.ranged ? e.dirTo(prey.pos) : Math.atan2(tx - e.pos.x, tz - e.pos.z);
        if (move) { e.pos.x += Math.sin(dir) * sp * move * dt; e.pos.z += Math.cos(dir) * sp * move * dt; e.phase += sp * Math.abs(move) * dt * 2.6; target = run(move > 0 ? e.phase : -e.phase, e.armed); }
        else target = idle(e.time, e.armed);
        if (!live) break;
        if (e.k.vanish && (e.fade -= dt) <= 0 && d < 9) { e.fade = 6; e.set('blink', .9); this.fx.sparks(V(e.pos.x, 1.1, e.pos.z), 0x3ee0c0, 14); break; }
        if (e.k.boss && e.special <= 0 && d < 11) this.bossMove(e, d);
        else if (ready && d <= e.k.reach) {
          e.move = e.k.bomb ? 'bomb' : e.k.lunge ? 'dash' : e.k.ranged || 'hit'; e.set('windup', e.k.windup);
          if (e.move === 'hit') this.warn(e, e.k.reach, e.k.windup);
          else if (e.move === 'bomb') this.warn(e, 2.4, e.k.windup, 0xff5522);
          else if (e.move === 'laser') this.aimLaser(e);
          else this.warn(e, 1, e.k.windup, 0x66ffee);
        }
        break; }
      case 'windup': target = sample(CLIPS.windup, e.u); if (e.u < .7) e.face = turn(e.face, e.dirTo(prey.pos), 1 - Math.exp(-dt * 8));
        if (e.move === 'bomb') { e.rig.root.scale.setScalar(e.rig.style.size * (1 + Math.abs(Math.sin(e.t * 18)) * .12)); }
        if (e.move === 'laser') this.trackLaser(e, prey);
        if (e.u >= 1) this.release(e, prey); break;
      case 'strike': target = sample(CLIPS.strike, e.u); rate = 45;
        if (!e.done && e.u >= .3) { e.done = true;
          const reach = e.armed ? e.k.reach + .25 : e.k.reach, dmg = e.armed || e.k.boss ? e.k.dmg : Math.round(e.k.dmg * .5);
          if (e.k.heavy) { this.fx.ring(V(e.pos.x + Math.sin(e.face) * 1.2, .05, e.pos.z + Math.cos(e.face) * 1.2), 0xffffff, .2, 1.9, .35); this.shake = .3; sfx.heavy(); }
          if (e.dist(prey.pos) <= reach && Math.cos(e.dirTo(prey.pos) - e.face) > (e.k.heavy ? -.1 : .35)) prey === h ? this.hurtHero(dmg, e.face, e) : this.hurtFriend(dmg); }
        if (e.u >= 1) { e.rest = e.k.rest * (.8 + Math.random() * .6); e.set('free'); } break;
      case 'charge': target = run(e.phase += dt * 22, e.armed); rate = 30; e.pos.x += Math.sin(e.face) * 10 * dt; e.pos.z += Math.cos(e.face) * 10 * dt;
        if (!e.done && e.dist(h.pos) < e.radius + .6) { e.done = true; this.hurtHero(e.k.dmg, e.face, e); }
        if (e.u >= 1 || Math.abs(e.pos.x) > HALF_X - .6 || Math.abs(e.pos.z) > HALF_Z - .6) { this.shake = .3; e.set('stun', 1.1); } break;
      case 'spin': target = sample(CLIPS.throw, (e.t % .5) / .5); rate = 45; e.face += dt * 3; e.pos.x += Math.sin(e.dirTo(h.pos)) * 2.4 * dt; e.pos.z += Math.cos(e.dirTo(h.pos)) * 2.4 * dt;
        if (Math.floor(e.t / .5) !== e.beatN) { e.beatN = Math.floor(e.t / .5); this.fx.ring(V(e.pos.x, .8, e.pos.z), 0xffffff, .4, 2.4, .25); sfx.swish(); if (e.dist(h.pos) < 2.3) this.hurtHero(Math.round(e.k.dmg * .7), e.dirTo(h.pos)); }
        if (e.u >= 1) e.set('stun', 1.2); break;
      case 'blink': target = sample(CLIPS.dodge, e.u); e.rig.root.visible = e.u < .25 || e.u > .75;
        if (!e.done && e.u >= .5) { e.done = true; const a = h.face + Math.PI; e.pos.set(clamp(h.pos.x + Math.sin(a) * 1.7, -6.4, 6.4), 0, clamp(h.pos.z + Math.cos(a) * 1.7, -4, 4)); this.fx.ring(V(e.pos.x, .05, e.pos.z), 0xc9a0ff, 1.6, .3, .3); }
        if (e.u >= 1) { e.rig.root.visible = true; e.face = e.dirTo(h.pos); e.move = 'hit'; e.set('windup', .55); this.warn(e, e.k.reach, .55); } break;
      case 'juggle': e.pos.y = Math.sin(Math.min(1, e.t / e.dur) * Math.PI) * 1.5; target = sample(CLIPS.fall, .4); if (e.u >= 1) { e.pos.y = 0; e.set('down', 1); } break;
      case 'hurt': target = sample(CLIPS.hurt, e.u); rate = 30; if (e.u >= 1) { e.rest = Math.max(e.rest, .35); e.set('free'); } break;
      case 'evade': target = sample(CLIPS.dodge, e.u); target = { ...target, roll: -target.roll }; rate = 30; if (e.u >= 1) e.set('free'); break;
      case 'stun': target = sample(CLIPS.hurt, .45 + Math.sin(e.time * 7) * .12); if (e.t > e.dur) e.set('free'); break;
      case 'pulled': { const to = V(h.pos.x + Math.sin(h.face) * 1.15, 0, h.pos.z + Math.cos(h.face) * 1.15);
        e.pos.lerpVectors(e.from, to, e.u); e.pos.y = Math.sin(e.u * Math.PI) * .4; e.face = e.dirTo(h.pos); target = sample(CLIPS.hurt, .4);
        if (e.u >= 1) e.set('held', 1.25); break; }
      case 'held': target = sample(CLIPS.hurt, .45 + Math.sin(e.time * 9) * .1); if (e.t > e.dur) { e.set('free'); e.rest = .6; if (h.grab === e) h.grab = null; } break;
      case 'thrown': {
        e.pos.y = Math.sin(e.u * Math.PI) * .7; e.face += dt * 17; target = sample(CLIPS.fall, .55); rate = 40;
        for (const o of [...this.enemies]) if (HURTABLE(o) && !e.hitList.has(o) && e.dist(o.pos) < o.radius + .6) {
          e.hitList.add(o); if (o.shield) this.dropShield(o); this.damage(o, 22, Math.atan2(e.vel.x, e.vel.z), 7, true); this.damage(e, 8, Math.atan2(-e.vel.x, -e.vel.z), 0); if (!e.alive || e.state !== 'thrown') break; }
        for (const b of this.barrels) if (b.alive && e.dist(b.pos) < .9) this.explode(b, true);
        for (const c of this.crates) if (c.alive && e.dist(c.pos) < .9) { this.smash(c); this.damage(e, 12, e.face, 0); }
        if (e.alive && e.k.bomb && (e.hitList.size > 1 || e.u >= .9)) { this.kill(e, e.face); e.gone = true; this.blast(e.pos, 2.8, 40, true); return; }
        if (e.state === 'thrown' && e.u >= 1) { e.pos.y = 0; this.damage(e, 14, e.face + Math.PI, 2, true); } break; }
      case 'down': target = e.t < e.dur - .35 ? sample(CLIPS.fall, e.t / .4) : sample(CLIPS.fall, (e.dur - e.t) / .35); if (e.t > e.dur) { e.set('free'); e.rest = .25; } break;
      case 'dead': target = sample(CLIPS.fall, e.t / .45); if (e.t > e.dur) { e.pos.y -= dt * 1.2; if (e.t > e.dur + .7) e.gone = true; } break;
      case 'falling': e.fallV -= dt * 18; e.pos.y += e.fallV * dt; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
        target = sample(CLIPS.fall, .3); if (e.pos.y < -14) e.gone = true; break;
    }
    if (e.state !== 'falling') {
      if (!['thrown', 'pulled', 'drop', 'held', 'juggle'].includes(e.state) && e.pos.y > 0 && !(e.k.fly && e.alive)) e.pos.y = Math.max(0, e.pos.y - dt * 6);
      e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; if (e.state !== 'thrown') e.vel.multiplyScalar(Math.exp(-dt * (this.world.ice ? 2.6 : 6)));
      this.edge(e);
    }
    if (e.laser && e.state !== 'windup' && e.laser.scale.x < 2) this.dropLaser(e);
    if (e.k.fly && e.alive && !['drop', 'thrown', 'pulled', 'held', 'falling'].includes(e.state)) {
      const want = ['stun', 'down', 'hurt'].includes(e.state) ? 0 : 1.7 + Math.sin(e.time * 3) * .15; e.pos.y += (want - e.pos.y) * Math.min(1, dt * 5); }
    e.animate(dt, target, rate);
    e.rig.body.rotation.x = e.state === 'falling' ? -e.t * 4 : e.rig.body.rotation.x;
  }
  // the moment a windup ends
  release(e, prey) {
    const h = this.hero; e.rig.root.scale.setScalar(e.rig.style.size);
    const rest = () => { e.rest = e.k.rest * (.8 + Math.random() * .6); e.set('hurt', .25); };
    switch (e.move) {
      case 'bomb': { const p = e.pos.clone(); this.kill(e, e.face); e.gone = true; this.blast(p, 2.6, 40, false); if (this.friend && this.friend.pos.distanceTo(p) < 2.6) this.hurtFriend(20); return; }
      case 'bottle': this.shoot('bottle', e, prey.pos, e.k.dmg); return rest();
      case 'arrow': this.shoot('arrow', e, prey.pos, e.k.dmg); return rest();
      case 'bolt': this.shoot('arrow', e, prey.pos, e.k.dmg); return rest();
      case 'laser': { const L = e.laser; if (L) { const dx = Math.sin(e.face), dz = Math.cos(e.face), rx = h.pos.x - e.pos.x, rz = h.pos.z - e.pos.z, along = rx * dx + rz * dz;
          L.material.color.set(0xffffff); L.material.opacity = 1; L.scale.x = 5; this.later(.12, () => this.dropLaser(e)); sfx.zap();
          if (along > 0 && Math.abs(rx * dz - rz * dx) < .55) this.hurtHero(e.k.dmg, e.face, e); } return rest(); }
      case 'lob': for (let i = -1; i <= 1; i++) this.shoot('bomb', e, V(h.pos.x + i * 2.2, 0, h.pos.z + Math.abs(i) * .8), e.k.dmg); return rest();
      case 'bottles': for (let i = -1; i <= 1; i++) this.shoot('bottle', e, V(h.pos.x + i * 1.6, 0, h.pos.z), e.k.dmg * .7); return rest();
      case 'arrows': for (let i = -1; i <= 1; i++) this.shoot('arrow', e, V(h.pos.x + i * 1.8, 0, h.pos.z), e.k.dmg * .7); return rest();
      case 'slam': { this.fx.ring(V(e.pos.x, .06, e.pos.z), 0xffffff, .4, 3.4, .4); this.fx.ring(V(e.pos.x, .06, e.pos.z), 0xffc860, .2, 3, .5); this.shake = .5; sfx.boom();
        if (e.dist(h.pos) < 3.2) this.hurtHero(e.k.dmg, e.dirTo(h.pos)); e.rest = e.k.rest; return e.set('strike', .42), void (e.done = true); }
      case 'charge': return e.set('charge', .8);
      case 'spin': e.beatN = -1; return e.set('spin', 2);
      case 'blink': return e.set('blink', .7);
      case 'dash': e.vel.set(Math.sin(e.face), 0, Math.cos(e.face)).multiplyScalar(e.k.lunge ? 13 : 16); e.set('strike', .42); return;
      case 'call': this.total += 3; for (let i = 0; i < 3; i++) this.spawn(i === 2 ? 'shadow' : 'grunt', -3 + i * 3, -3.4, i * .15); this.hooks.toast('HE CALLS HELP'); return rest();
      case 'shield': if (!e.shield) { e.shield = true; this.giveShield(e); } return rest();
      default: e.set('strike', .42); sfx.swish(); if (!e.k.heavy) e.vel.set(Math.sin(e.face), 0, Math.cos(e.face)).multiplyScalar(3);
    }
  }
  bossMove(e, d) {
    const moves = e.k.moves.filter(m => !(m === 'call' && this.enemies.filter(o => o.alive).length > 2) && !(m === 'shield' && e.shield) && !(['slam', 'spin'].includes(m) && d > 4));
    e.special = 3.6 * this.load.diff.rest;
    if (!moves.length) return;
    e.move = moves[(e.turnN = (e.turnN ?? -1) + 1) % moves.length];
    const dur = e.move === 'call' ? 1 : e.move === 'dash' ? .5 : .9; e.set('windup', dur);
    this.warn(e, e.move === 'slam' ? 3.2 : e.move === 'spin' ? 2.3 : 1.6, dur, 0xff8a20);
  }
  // ---- the gunner's red line
  aimLaser(e) {
    this.dropLaser(e); sfx.warn();
    const m = e.laser = new T.Mesh(new T.BoxGeometry(.06, .02, 14), new T.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: .6, depthWrite: false }));
    this.scene.add(m); this.lasers.push(m);
  }
  trackLaser(e, prey) {
    const L = e.laser; if (!L) return; if (e.u < .65) e.face = e.dirTo(prey.pos);
    L.position.set(e.pos.x + Math.sin(e.face) * 7, .9, e.pos.z + Math.cos(e.face) * 7); L.rotation.y = e.face; L.material.opacity = e.u < .65 ? .45 : .5 + Math.sin(e.t * 40) * .5;
  }
  dropLaser(e) { if (!e.laser) return; this.scene.remove(e.laser); e.laser = null; }
  // ---- things that fly
  shoot(kind, owner, at, dmg) {
    const m = kind === 'arrow' ? mesh(this.scene, new T.BoxGeometry(.06, .06, .7), 0xf4f6fb) : kind === 'bomb' ? mesh(this.scene, new T.SphereGeometry(.22, 12, 10), 0x15151b) : mesh(this.scene, new T.CylinderGeometry(.09, .11, .42, 10), 0x3ee0a0, 0x0d4a30);
    const pos = m.position; pos.set(owner.pos.x, 1.4, owner.pos.z);
    const dx = at.x - pos.x, dz = at.z - pos.z, dist = Math.hypot(dx, dz) || 1, speed = kind === 'arrow' ? 15 : 8, time = dist / speed, g = kind === 'arrow' ? 0 : 12;
    const vel = V(dx / time, kind === 'arrow' ? (1 - pos.y) / time : (.4 - pos.y) / time + g * time / 2, dz / time);
    this.shots.push({ m, pos, vel, g, kind, owner, dmg: Math.round(dmg), friendly: false, life: kind === 'arrow' ? 1.4 : 3 }); sfx.swish();
  }
  updateShots(dt) {
    const h = this.hero;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.life -= dt; s.vel.y -= s.g * dt * (s.friendly ? .2 : 1); s.pos.addScaledVector(s.vel, dt);
      if (s.kind === 'arrow') s.m.lookAt(s.pos.x + s.vel.x, s.pos.y + s.vel.y, s.pos.z + s.vel.z); else s.m.rotation.x += dt * 12;
      let done = s.life <= 0 || Math.abs(s.pos.x) > 11 || Math.abs(s.pos.z) > 8;
      if (!s.friendly && h.state === 'block' && s.pos.y < 2 && Math.hypot(h.pos.x - s.pos.x, h.pos.z - s.pos.z) < 1) {
        if (h.parryT > 0) { this.used.add('parry'); this.sendBack(s); continue; }
        this.fx.sparks(s.pos, 0xaec4ff, 12); sfx.hit(); this.scene.remove(s.m); this.shots.splice(i, 1); continue; }
      if (s.friendly) { const e = this.enemies.find(o => HURTABLE(o) && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < o.radius + .35);
        if (e) { if (e.shield) this.dropShield(e); if (s.kind === 'bomb') this.blast(s.pos, 2.4, 45, true); else this.damage(e, s.mine ? s.dmg : 34, Math.atan2(s.vel.x, s.vel.z), s.mine ? 3 : 6, !s.mine); done = true; } }
      else if (s.pos.y < 2 && Math.hypot(h.pos.x - s.pos.x, h.pos.z - s.pos.z) < .55) {
        if (h.safe > 0) this.hurtHero(0, 0); else { this.hurtHero(s.dmg, Math.atan2(s.vel.x, s.vel.z)); done = true; } }
      else if (this.friend && s.pos.y < 1.8 && this.friend.pos.distanceTo(V(s.pos.x, 0, s.pos.z)) < .5) { this.hurtFriend(s.dmg); done = true; }
      if (!done && s.pos.y <= .15) { if (s.kind === 'bomb') this.blast(s.pos, 1.8, 30, s.friendly); else this.fx.sparks(s.pos, 0x3ee0a0, 12); done = true; }
      if (done) { this.scene.remove(s.m); this.shots.splice(i, 1); }
    }
  }
  updateOrbs(dt) {
    const h = this.hero;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]; o.t += dt; o.m.position.y = .5 + Math.sin(o.t * 5) * .1;
      const d = Math.hypot(h.pos.x - o.m.position.x, h.pos.z - o.m.position.z);
      if (d < 1.8 && h.hp < h.hpMax) { o.m.position.x += (h.pos.x - o.m.position.x) * dt * 8; o.m.position.z += (h.pos.z - o.m.position.z) * dt * 8; }
      const got = d < .6 && h.hp < h.hpMax;
      if (got) { h.hp = Math.min(h.hpMax, h.hp + 20); this.hooks.toast('+20 HEALTH'); sfx.buy(); }
      if (got || o.t > 14) { this.scene.remove(o.m); this.orbs.splice(i, 1); }
    }
  }
  updateFriend(dt) {
    const f = this.friend; if (!f) return; f.t += dt; f.time += dt; f.safe = (f.safe || 0) - dt;
    let pose = idle(f.time, false);
    if (f.state === 'hurt') { pose = sample(CLIPS.hurt, f.u); if (f.u >= 1) f.set('free'); }
    if (f.state === 'dead') pose = sample(CLIPS.fall, f.t / .45);
    const e = this.nearest(f, 9); if (e && f.state === 'free') f.face = turn(f.face, f.dirTo(e.pos), 1 - Math.exp(-dt * 6));
    f.animate(dt, pose, 14);
  }
  edge(e) {
    const m = .3, sides = [['right', e.pos.x - (HALF_X - m), e.pos.z, 'x', 1], ['left', -e.pos.x - (HALF_X - m), e.pos.z, 'x', -1],
      ['front', e.pos.z - (HALF_Z - m), e.pos.x, 'z', 1], ['back', -e.pos.z - (HALF_Z - m), e.pos.x, 'z', -1]];
    for (const [side, over, along, axis, sign] of sides) {
      if (over <= 0 || e.state === 'drop') continue;
      const speed = e.vel[axis] * sign;
      if (!walled(side, along) && speed > 2.2 && !(e.k.heavy && e.alive)) {
        if (e.alive) { e.alive = false; this.kos++; this.ringouts++; this.hooks.toast('OFF THE ROOF!'); this.combo++; this.comboT = 2.4; this.counted(e); }
        if (this.hero.grab === e) this.hero.grab = null;
        e.set('falling'); e.fallV = 3; e.vel[axis] = sign * Math.max(speed, 5); sfx.swish(); return;
      }
      e.pos[axis] = sign * ((axis === 'x' ? HALF_X : HALF_Z) - m);
      if (speed > 6 && walled(side, along) && e.alive) { e.vel[axis] = -e.vel[axis] * .2; this.damage(e, 10, Math.atan2(e.vel.x, e.vel.z), 0, true); this.hooks.toast('WALL SLAM'); }
      else e.vel[axis] = 0;
    }
  }
  separate() {
    const list = [this.hero, ...(this.friend ? [this.friend] : []), ...this.enemies.filter(e => e.alive && !['pulled', 'held', 'thrown', 'drop', 'juggle', 'charge', 'blink'].includes(e.state))];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01, min = (a.radius || .42) + (b.radius || .42);
      if (d >= min || (a === this.hero && this.hero.state === 'dodge')) continue;
      const push = (min - d) / d / 2; if (a !== this.hero) { a.pos.x -= dx * push; a.pos.z -= dz * push; }
      const k = a === this.hero ? 2 : 1; if (b !== this.friend) { b.pos.x += dx * push * k; b.pos.z += dz * push * k; }
    }
  }
}
Object.assign(Game.prototype, moves);
