// The way that somebody has gone, as prints on the ground. Whoever has crushed valve in his pocket (gifts.js) draws it with every step, and in the dark one can read it for four minutes.
// After a while there is a second row beside it: small, with four fingers, always a few steps behind, and only where no lamp shines. Nobody says so anywhere.
//   const steps = stepsOf(world);  steps.walk(x, y, z, turn, t)
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'

export const STEPS = { many: 640, lasts: 240, long: .74, wide: .105, behind: 13, from: 46 }
const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pad = (x, z, r, l, n = 7) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, b = (i + 1) / n * TAU; return [[x, 0, z], [x + r * Math.sin(a), 0, z + l * Math.cos(a)], [x + r * Math.sin(b), 0, z + l * Math.cos(b)]] })

// #region Steps
export class Steps {
  constructor(seed = 1) { const n = STEPS.many; Object.assign(this, { a: new Float32Array(4 * n), b: new Float32Array(4 * n), born: new Float64Array(n).fill(-1e9), kind: new Uint8Array(n), next: 0, all: 0, last: null, side: 1, far: 0, own: [], behind: null, rng: random('steps ' + seed) }) }
  put(kind, x, y, z, turn, side, t) { const i = this.next; this.next = (i + 1) % STEPS.many; this.a.set([x, y + .014, z, turn], 4 * i); this.b.set([0, side, .9 + .2 * this.rng(), this.rng()], 4 * i); this.born[i] = t; this.kind[i] = kind; this.all++; return i }
  // Somebody has gone a little farther. dark(x, y, z): how much of a lamp shines there.
  walk(x, y, z, t, dark = () => 0) {
    const p = this.last ?? (this.last = { x, y, z }), d = Math.hypot(x - p.x, z - p.z); if (d > 4) { this.last = { x, y, z }; this.own.length = 0; this.behind = null; return } if (d < STEPS.long) return
    const turn = Math.atan2(x - p.x, z - p.z), s = this.side = -this.side, X = x + s * STEPS.wide * Math.cos(turn), Z = z - s * STEPS.wide * Math.sin(turn); this.last = { x, y, z }; this.put(0, X, y, Z, turn + .10 * s, s, t); this.own.push([x, y, z, turn]); if (this.own.length > 60) this.own.shift(); this.far++
    // Whoever walks behind him begins somewhere, stops for a while when a lamp shines on the place, and loses the way now and then.
    if (this.far < STEPS.from) return; const q = this.own.at(-1 - STEPS.behind); if (!q) return; if (!this.behind) { if (this.rng() > .03) return; this.behind = { left: 16 + Math.floor(this.rng() * 40), side: this.rng() < .5 ? -1 : 1, off: .42 } } const b = this.behind
    if (dark(...q) > .06) { this.behind = null; this.far = STEPS.from - 20; return } b.off += (this.rng() - .5) * .12; b.off = hold(b.off, .3, .62); const e = this.rng() - .5; for (const k of [0, 1]) this.put(1, q[0] + b.side * (b.off + .07 * k) * Math.cos(q[3]) - (.30 * k + .1 * e) * Math.sin(q[3]), q[1], q[2] - b.side * (b.off + .07 * k) * Math.sin(q[3]) - (.30 * k + .1 * e) * Math.cos(q[3]), q[3] + .3 * e + (k ? -.2 : .15), k ? 1 : -1, t); if (--b.left <= 0) { this.behind = null; this.far = 0 }
  }
}
export const stepsOf = world => world.steps ??= new Steps(world.seed ?? 1)
// #endregion

// #region prints
const BOOT = [...pad(0, -.085, .034, .038), ...pad(0, .045, .045, .083, 9)], HAND = [...pad(0, -.01, .030, .026, 6), ...[-28, -8, 13, 40].flatMap((a, i) => { const s = Math.sin(a / 57.3), c = Math.cos(a / 57.3), l = [.058, .072, .068, .046][i], w = .0065; return [[[.02 * s - w * c, 0, .02 * c + w * s], [l * s, 0, l * c], [.02 * s + w * c, 0, .02 * c - w * s]], ...pad(l * s, l * c, .009, .011, 4)] })]
const PAINT = { tint: 'mint', shade: 'mint', tone: 'white', glow: [0, 1] }, BODIES = () => [bodyOf([{ shape: { triangles: BOOT, along: () => .5 } }].map(p => ({ ...p, dye: 0 })), [PAINT]), bodyOf([{ shape: { triangles: HAND, along: () => .5 } }].map(p => ({ ...p, dye: 0 })), [{ ...PAINT, tint: 'petal', shade: 'petal' }])]
// rowA: x, y, z, turn. rowB: how much of its time has passed, left or right, size, luck. A step shines when it is made, and then gets weaker.
const MOTION = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.at=rowA.xyz;b.size=rowB.z;b.show=step(rowB.x,.999);face(b,vec3(sin(rowA.w),0.,cos(rowA.w)),vec3(0.,1.,0.));b.x*=rowB.y;
b.glow=(.34+.6*exp(-rowB.x*90.)+.2*exp(-rowB.x*6.))*(1.-smoothstep(.55,1.,rowB.x))*(.8+.2*rowB.w);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export const prints = world => keeper('steps', stage => {
  const S = stepsOf(world), t = new Throng(stage, { name: 'steps', bodies: BODIES(), many: STEPS.many, motion: MOTION, rows: 2, casts: false })
  return [{ t, tend(_, { eye }) { const now = S.now ?? 0; if (!S.all || now - S.born[(S.next + STEPS.many - 1) % STEPS.many] > STEPS.lasts) return { on: false }; for (let i = 0; i < STEPS.many; i++) S.b[4 * i] = hold((now - S.born[i]) / STEPS.lasts); t.put([S.a, S.b], i => S.b[4 * i] >= 1 || Math.hypot(S.a[4 * i] - eye[0], S.a[4 * i + 2] - eye[2]) > 90 ? -1 : S.kind[i]); return {} } }]
}, world)
// #endregion
