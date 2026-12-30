// The dog and the drone have their own bodies; the rest are stickmen with new tricks.
import * as T from '../vendor/three.module.min.js';
import { V, mesh } from './rig.js';

class Body {
  constructor(o) { this.style = o; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body); this.root.scale.setScalar(o.size); this.neck = V(0, 1, 0); this.heldKind = null; }
  arm() {}
}
export class DogRig extends Body {
  constructor(o) {
    super(o); const B = this.body, c = o.body, j = o.joint;
    const bx = (w, h, d, col, x, y, z, p = B) => { const m = mesh(p, new T.BoxGeometry(w, h, d), col); m.position.set(x, y, z); return m; };
    this.trunk = new T.Group(); B.add(this.trunk);
    bx(.34, .34, .82, c, 0, .62, 0, this.trunk); this.head = bx(.3, .3, .3, c, 0, .86, .5, this.trunk); bx(.17, .14, .2, j, 0, .8, .72, this.trunk);
    for (const s of [-1, 1]) { bx(.08, .16, .08, j, s * .11, 1.06, .46, this.trunk); const e = bx(.06, .04, .03, o.eye, s * .08, .9, .66, this.trunk); e.material = e.material.clone(); e.material.emissive.set(o.eye); e.material.emissiveIntensity = 1; }
    bx(.37, .08, .1, 0xe0b22c, 0, .72, .34, this.trunk); bx(.08, .08, .34, j, 0, .8, -.55, this.trunk).rotation.x = .6;
    this.legs = [[.13, .3], [-.13, .3], [.13, -.3], [-.13, -.3]].map(([x, z]) => { const g = new T.Group(); g.position.set(x, .52, z); B.add(g); bx(.11, .5, .11, j, 0, -.25, 0, g); return g; });
  }
  apply(p) {
    const a = p.lf[2] - .22, b = p.rf[2] + .2;
    [a, b, b, a].forEach((v, i) => this.legs[i].rotation.x = -v * 1.5);
    this.trunk.position.y = p.hip[1] - .9;
    this.body.rotation.set(0, p.spin, p.fall * 1.45); this.body.position.y = p.fall * .2;
  }
}
export class DroneRig extends Body {
  constructor(o) {
    super(o); const B = this.body;
    const core = mesh(B, new T.SphereGeometry(.3, 16, 12), o.body); core.scale.y = .7;
    const eye = mesh(B, new T.SphereGeometry(.1, 10, 8), o.eye, 1); eye.position.set(0, -.02, .28);
    this.rotors = [[.42, .42], [-.42, .42], [.42, -.42], [-.42, -.42]].map(([x, z]) => {
      const arm = mesh(B, new T.BoxGeometry(.06, .05, .6), o.joint, 0, false); arm.position.set(x / 2, .08, z / 2); arm.rotation.y = Math.atan2(x, z);
      const r = mesh(B, new T.BoxGeometry(.5, .02, .06), 0xdfe8f5, 0, false); r.position.set(x, .18, z); return r; });
    this.t = 0;
  }
  apply(p) { this.t += .5; this.rotors.forEach(r => r.rotation.y = this.t); this.body.rotation.set(p.fall * 1.2, p.spin, p.fall * .6); }
}
