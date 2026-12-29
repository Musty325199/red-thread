// Things on the roof that hurt everyone: the swinging beam and the fire vents.
import * as T from '../vendor/three.module.min.js';
import { V, mesh } from './rig.js';
import { sfx } from './sfx.js';

export class Hazards {
  constructor(scene, fx) {
    this.fx = fx; this.beam = new T.Group(); scene.add(this.beam);
    const log = mesh(this.beam, new T.BoxGeometry(.7, .55, 3), 0xf4b62a);
    for (const z of [-.9, 0, .9]) mesh(this.beam, new T.BoxGeometry(.74, .59, .28), 0x22222c, 0, false).position.z = z;
    for (const z of [-1.2, 1.2]) mesh(this.beam, new T.BoxGeometry(.05, 7, .05), 0x22222c, 0, false).position.set(0, 3.7, z);
    log.receiveShadow = true;
    this.mark = new T.Mesh(new T.PlaneGeometry(14, 3), new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .1, depthWrite: false }));
    this.mark.rotation.x = -Math.PI / 2; this.mark.position.set(0, .02, -.6); scene.add(this.mark);
    this.vents = [[-3.4, .6], [3.4, .6], [0, -1.8]].map(([x, z]) => {
      const m = new T.Mesh(new T.CircleGeometry(1.1, 32), new T.MeshBasicMaterial({ color: 0x141428, transparent: true, opacity: .8, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, .025, z); scene.add(m); return { m, pos: m.position };
    });
    this.set({});
  }
  set(level) {
    this.hasBeam = !!level?.beam; this.hasVents = !!level?.vents; this.t = 0; this.hit = new Set();
    this.beam.visible = this.mark.visible = this.hasBeam; this.beam.position.set(-9, 4, -.6);
    for (const v of this.vents) { v.m.visible = this.hasVents; v.m.material.color.set(0x141428); v.fired = -1; }
  }
  update(dt, game) {
    this.t += dt;
    const everyone = () => [game.hero, ...game.enemies.filter(e => e.alive && e.state !== 'drop' && e.state !== 'falling')];
    const strike = (a, dmg, dir) => a === game.hero ? game.hurtHero(dmg, dir) : game.damage(a, dmg * 2, dir, 10, true);
    if (this.hasBeam) {
      const s = Math.sin(this.t * 1.15), x = s * 9.5; this.beam.position.set(x, .95 + s * s * 3, -.6);
      this.mark.material.opacity = .07 + .2 * Math.max(0, 1 - Math.abs(x) / 9);
      if (Math.abs(x) > 8) { if (this.hit.size) this.hit.clear(); }
      else for (const a of everyone()) if (!this.hit.has(a) && Math.abs(a.pos.x - x) < .65 && Math.abs(a.pos.z + .6) < 1.7 && this.beam.position.y < 2.2) {
        this.hit.add(a); strike(a, 16, Math.cos(this.t * 1.15) > 0 ? Math.PI / 2 : -Math.PI / 2); sfx.heavy(); }
    }
    if (this.hasVents) this.vents.forEach((v, i) => {
      const cycle = 4.5, p = (this.t + i * 1.5) % cycle, round = Math.floor((this.t + i * 1.5) / cycle);
      v.m.material.color.set(p > 3.9 ? 0xff5a1f : p > 2.6 ? 0x8a3a20 : 0x141428);
      if (p > 3.9 && v.fired !== round) { v.fired = round; this.fx.sparks(V(v.pos.x, .3, v.pos.z), 0xff8a20, 30, 10); this.fx.ring(V(v.pos.x, .06, v.pos.z), 0xffc050, .3, 1.5, .35); sfx.boom();
        for (const a of everyone()) if (Math.hypot(a.pos.x - v.pos.x, a.pos.z - v.pos.z) < 1.15) strike(a, 14, Math.atan2(a.pos.x - v.pos.x, a.pos.z - v.pos.z)); }
    });
  }
}
