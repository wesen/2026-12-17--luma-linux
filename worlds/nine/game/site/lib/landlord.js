// In the red hour somebody gets up out of the Heap. He is made of what lies there: boats, a railway car, ladders, a bell in his chest, and a house for a head. First two hands come out of the slope, then a back, and at last he stands on the way, as tall as the hill, with one hand on its top.
// Then he turns his head. There is light in two windows, and somebody steps up to each of them and looks out.
//   landlord(world)          for the scene (world-scene.js). It happens once in a night, far away, at the side of the hill where the visitor sees it best
//   bodies(), poseOf(T, S)   what he is made of, and how he stands so many seconds after three o'clock. Other giants can use the bones: bone(), orient(), curve()
import { aloft, live, part } from './core.js'
import { hold, lerp, luck, soft, wavy, TAU } from './earth.js'
import { built, random, UP } from './steel.js'
import { B, D, G, W, Hand, THINGS, frame } from './midden.js'
import { SPIRAL, axis, ledge, onLedge, shapeAt, turnAt } from './whorl.js'
import { OX, looks, looms, shared, shows, visitor, writes } from './wake.js'

const once = aloft([[0, 0, 0]]), add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = v => Math.hypot(...v), unit = v => { const l = long(v) || 1; return v.map(q => q / l) }, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))

// #region bones
// So long is everything, before he is made as large as the place allows. From the sole to the ridge of the roof he measures ALL.
const THIGH = 15, SHIN = 15, UPPER = 15.2, FORE = 15.6, BELLY = 6.5, CHEST = 10.4, NECK = 4.4, HIP = 2.7, SHOULDER = 5.4, SOLE = 1.6, ALL = 60.5
// Three directions from two: along is where a limb goes, front is where it looks, as nearly as possible.
export const orient = (along, front) => { const y = unit(along), z = unit(add(front, y, -dot(front, y))), x = cross(y, z); return [x, y, z] }
export const place = ([x, y, z], p, s = 1) => [x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1]
const at = (axes, p, [a, b, c]) => p.map((v, i) => v + axes[0][i] * a + axes[1][i] * b + axes[2][i] * c)
// Two bones between two points. pole: to which side the joint between them sticks out. Gives the joint, and the end, which is nearer than it should be if the bones are too short.
export function bone(from, to, l1, l2, pole) {
  const d = sub(to, from), far = Math.min(long(d), l1 + l2 - .04), u = unit(d), a = (l1 * l1 - l2 * l2 + far * far) / (2 * far || 1), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), n = unit(add(pole, u, -dot(pole, u))); return { joint: add(add(from, u, a), n, h), end: add(from, u, far) }
}
// A number over time, through given points, soft in each of them, and it never goes farther than they do.
export const curve = points => t => { if (t <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i++) if (t < points[i][0]) { const [a, v] = points[i - 1], [b, w] = points[i], u = (t - a) / (b - a), slope = k => { const p = points[k - 1], q = points[k], r = points[k + 1]; if (!p || !r) return 0; const s = (q[1] - p[1]) / (q[0] - p[0]), e = (r[1] - q[1]) / (r[0] - q[0]); return s * e <= 0 ? 0 : 2 * s * e / (s + e) }, m0 = slope(i - 1) * (b - a), m1 = slope(i) * (b - a), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * w + (u3 - u2) * m1 } return points.at(-1)[1] }
// #endregion

// #region body
// Everything goes up along y from its joint, and looks to z. All of it is black, and only its outline counts: whatever can be seen through it is worth more than what it is.
const dim = (k, near = true) => new Hand({ in: t => k.in(t === W ? D : t) }, frame([0, 0, 0], UP, [0, 0, 1]), near)
const black = (name, make) => part(name).shape(built(`landlord, ${name}`, k => make(dim(k), random('landlord ' + name)), [B, D, G])).marks('plain').tint('dark').shade('ink').tone('black')
// The joints are wheels. The axle lies along x.
const spoked = (h, [x, y, z], r, m = 8) => { const n = 16, p = i => { const a = i / n * TAU; return [x, y + r * Math.cos(a), z + r * Math.sin(a)] }; for (let i = 0; i < n; i++) h.bar(B, p(i), p(i + 1), .34, .26); for (let i = 0; i < m; i++) { const a = i / m * TAU + .2; h.bar(B, [x, y, z], [x, y + r * Math.cos(a), z + r * Math.sin(a)], .17) } h.turn(B, [[-.55, 0], [-.55, .4], [.55, .4], [.55, 0]], { sides: 8, along: 'x', at: [x, y, z] }) }
// A boat, pointed at both ends, is as good as a muscle.
const hull = (h, long_, r) => { h.turn(B, [[0, .14], [.07, .52], [.22, .88], [.42, 1], [.64, .88], [.84, .52], [.95, .24], [1, .08]].map(([t, k]) => [.3 + t * (long_ - .5), k * r]), { sides: 10 }); for (let i = 0; i < 6; i++) h.bar(B, [0, lerp(.22, .78, i / 5) * long_, r * .8], [0, lerp(.22, .78, i / 5) * long_ + .15, r * 1.28], .16) }
const heapOf = (h, rng, high, { wide = 1.6, deep = 1.5, each = 1.5, lean = .22 } = {}) => { for (let y = 0; y < high - .2;) { const e = Math.min(high - y, each * (.75 + .5 * rng())), w = wide / 2 * (.8 + .35 * rng()), d = deep / 2 * (.8 + .35 * rng()), x = lean * (rng() - .5) * 2, z = lean * (rng() - .5) * 2; h.box(B, [x - w, y, z - d], [x + w, y + e - .07, z + d]); if (rng() < .6) { const q = y + e * (.2 + .4 * rng()), s = rng() < .5 ? -1 : 1, o = .3 + .6 * rng(); h.box(D, [x - w * .8, q, z + s * d], [x + w * .8, q + e * .26, z + s * (d + o)].map((v, i) => i === 2 ? v : v)) } y += e } }
const ladder = (h, y0, y1, w, z = 0, r = .13, step = .75) => { for (const s of [-1, 1]) h.bar(B, [s * w, y0, z], [s * w, y1, z], r * 2); for (let y = y0 + step * .6; y < y1 - .1; y += step) h.bar(B, [-w, y, z], [w, y, z], r * 1.5) }
const hand = side => black(`hand ${side}`, h => { h.box(B, [-1.15, .2, -.3], [1.15, 2.7, .32]); h.bar(B, [-1.5, 2.7, 0], [1.5, 2.7, 0], .5); for (let i = 0; i < 4; i++) h.bar(B, [-1.2 + .8 * i, 2.6, 0], [-1.55 + 1.03 * i, 5.0, .25], .40, .34); h.bar(B, [side * -1.1, .7, .1], [side * -2.4, 2.4, .8], .42, .36); h.bar(B, [side * -2.4, 2.4, .8], [side * -2.75, 4.1, 1.5], .30, .28) })
// The rest of the fingers bends all at once around the row of their knuckles.
const fingers = () => black('fingers', h => { const L = [.88, 1.06, 1, .8]; for (let i = 0; i < 4; i++) { const x = -1.55 + 1.03 * i, l = L[i], a = [x, 0, 0], b = [x * 1.08, 2.3 * l, .55], c = [x * 1.12, 4.2 * l, 1.75]; h.bar(B, a, b, .34, .30); h.bar(B, b, c, .24, .22); for (const [p, r] of [[a, .32], [b, .27]]) h.turn(B, [[-r, 0], [-r * .5, r], [r * .5, r], [r, 0]], { sides: 7, at: p }) } })
let made = null
export function bodies() {
  if (made) return made; const all = {}
  all.pelvis = black('pelvis', (h, rng) => {
    h.box(B, [-2.3, -1.3, -1.3], [2.3, 1.5, 1.2]); h.box(B, [-1.5, 1.2, -1.6], [1.3, 2.3, .8]); h.box(D, [-2.9, -.2, -.9], [2.9, .5, .7])
    // The hem of his coat is what is left of a fence.
    for (const z of [-1.9, 1.8]) for (let i = 0; i < 8; i++) { const x = -2.7 + .77 * i, y = -2.2 - 2.6 * rng(); h.bar(B, [x, 1.0, z * .72], [x * 1.12 + .3 * (rng() - .5), y, z * (1.15 + .15 * rng())], .60, .10) }
  })
  all.belly = black('belly', (h, rng) => { heapOf(h, rng, BELLY + .4, { wide: 2.7, deep: 2.1, each: 1.65, lean: .3 }) })
  all.chest = black('chest', (h, rng) => {
    // A backbone of boxes, the ribs of a boat around the bell, and on his shoulders the beam of a gate.
    for (let i = 0; i < 8; i++) h.box(B, [-.55 + .16 * (rng() - .5), 1.3 * i, -2.9 + .2 * (rng() - .5)], [.55, 1.3 * i + 1.05, -1.75])
    const w = [2.5, 3.1, 3.6, 3.95, 4.15, 4.15, 3.8]; for (let j = 0; j < 7; j++) for (const s of [-1, 1]) { const p = i => { const a = i / 8 * 2.75; return [s * w[j] * Math.sin(a), .9 + 1.3 * j + .5 * Math.sin(a) - .85 * (1 - Math.cos(a)), -2.3 + 2.5 * (1 - Math.cos(a))] }; for (let i = 0; i < 8; i++) h.bar(B, p(i), p(i + 1), .34, .30) }
    h.box(B, [-6.3, 9.5, -.75], [6.3, 10.3, .75]); h.box(B, [-5.6, 8.3, -.45], [5.6, 8.85, .45]); for (const s of [-1, 1]) { h.bar(B, [s * 6.1, 9.95, 0], [s * 7.5, 10.75, 0], 1.1, .8); h.bar(B, [s * 2.2, 8, -2.0], [s * 4.8, 9.9, -.2], .5) }
    // Whatever lay on him when he got up still sticks to his back.
    for (const [x, y, a, b, c, l, r] of [[-.9, 2.4, -.2, .5, -1, 3.0, .15], [.7, 4.1, .3, .75, -1, 4.4, .19], [-1.6, 6.0, -.25, .35, -1, 2.6, .15], [1.1, 7.2, .15, 1.1, -1, 5.2, .17], [-.4, 8.7, -.1, 1.7, -1, 3.8, .15], [.2, .9, .1, -.1, -1, 2.2, .17]]) { const d = unit([a, b, c]), p = [x, y, -2.5]; h.bar(B, p, add(p, d, l), r * 2); if (l > 4.3) h.bar(B, add(p, d, l * .72), add(p, d, l), .95, .95); else if (l > 3.5) { const q = add(p, d, l); h.bar(B, add(q, [0, .9, .5]), add(q, [0, -.9, -.5]), .22) } }
    h.box(B, [-1.5, 5.4, -3.9], [.6, 7.0, -2.7]); h.turn(B, [[0, .8], [1.5, .95]], { sides: 9, at: [1.3, 2.4, -3.3] })
  })
  all.bell = black('bell', h => { h.bar(B, [0, 0, 0], [0, -1.6, 0], .16); h.turn(B, [[-1.5, .15], [-1.7, .75], [-2.2, 1.08], [-3.4, 1.28], [-5.1, 1.46], [-5.3, 1.56], [-5.3, 0]], { sides: 16 }) })
  all.neck = black('neck', h => { ladder(h, -1.0, NECK + .7, .55, 0, .14, .72); for (const s of [-1, 1]) for (const [x, z, X] of [[2.6, .5, 1.9], [1.6, -.9, 1.2]]) h.bar(B, [s * x, -.7, z], [s * X, NECK + .7, z * .6], .13) })
  all.head = black('head', (h, rng) => {
    // A house without the ground below it. Its posts hang down, some of them long, some of them short.
    h.box(B, [-3.3, .7, -2.5], [3.3, 3.95, 2.5]); h.box(B, [-3.5, .35, -2.7], [3.5, .75, 3.9]); for (const z of [-2.2, 0, 2.2, 3.5]) for (let i = 0; i < 5; i++) { const x = -3.1 + 1.55 * i; h.bar(B, [x, .5, z], [x + .1 * (rng() - .5), .1 - 2.0 * rng() * (z > 2 ? 1 : .8), z], .30) }
    // The roof comes far out over its windows, and it is a little hollow.
    const R = [[4.75, 3.95, 3.45], [4.1, 2.6, 4.6], [3.35, 1.25, 6.15], [2.95, .2, 7.35]]; for (let i = 0; i < 3; i++) { const [a, b, c] = R[i], [d, e, f] = R[i + 1]; for (const s of [-1, 1]) { h.face(B, ...s > 0 ? [[-a, c, b], [a, c, b], [d, f, e], [-d, f, e]] : [[a, c, -b], [-a, c, -b], [-d, f, -e], [d, f, -e]]); h.face(B, ...s > 0 ? [[a, c, b], [a, c, -b], [d, f, -e], [d, f, e]] : [[-a, c, -b], [-a, c, b], [-d, f, e], [-d, f, -e]]) } }
    for (const [a, b] of [[[-4.75, 3.95], [4.75, 3.95]], [[4.75, 3.95], [4.75, -3.95]], [[4.75, -3.95], [-4.75, -3.95]], [[-4.75, -3.95], [-4.75, 3.95]]]) h.bar(B, [a[0], 3.42, a[1]], [b[0], 3.42, b[1]], .28); h.face(B, [-4.75, 3.4, -3.95], [4.75, 3.4, -3.95], [4.75, 3.4, 3.95], [-4.75, 3.4, 3.95])
    h.box(B, [-3.3, 7.2, -.35], [3.3, 7.75, .35]); for (const s of [-1, 1]) h.bar(B, [s * 3.2, 7.5, 0], [s * 3.95, 8.25, 0], .42)
    for (const [a, b] of [[[3.2, 2.4, -.9], [4.4, 2.4, -.9]], [[4.4, 2.3, -.9], [4.4, 5.9, -.9]], [[4.15, 5.95, -.9], [4.65, 5.95, -.9]]]) h.bar(B, a, b, .34)
  })
  all.thigh = black('thigh', h => { hull(h, THIGH, 1.62); spoked(h, [0, 0, 0], 1.9) }); all.upper = black('upper', h => { hull(h, UPPER, 1.18); spoked(h, [0, 0, 0], 1.65); h.bar(B, [.5, 2.5, -1.2], [.2, 12.5, -1.75], .2); h.bar(B, [.2, 11.4, -1.72], [.2, 13.3, -1.85], .62, .10) })
  all.shin1 = black('shin1', (h, rng) => { spoked(h, [0, 0, 0], 1.55); heapOf(h, rng, SHIN - .6, { wide: 1.5, deep: 1.35, each: 1.6, lean: .2 }) }); all.shin2 = black('shin2', h => { spoked(h, [0, 0, 0], 1.55); ladder(h, .5, SHIN - .2, .55, .5); h.turn(B, [[0, .34], [SHIN, .27]], { sides: 7, at: [0, 0, -.3] }); h.bar(B, [.3, 0, -.5], [-.3, SHIN - .5, .1], .36); for (const y of [3.4, 8.2, 12]) h.bar(B, [0, y, -.9], [0, y + .1, .9], 1.5, .32) })
  // One lower arm is a car of the railway. One sees through its windows.
  all.fore1 = black('fore1', h => { spoked(h, [0, 0, 0], 1.45, 7); h.box(B, [-1.15, 1.0, -1.35], [1.15, 14.3, -.1]); h.box(B, [-1.2, .9, .82], [1.2, 14.4, 1.42]); for (let i = 0; i <= 10; i++) h.box(B, [-1.1, 1.0 + 1.3 * i, -.2], [1.1, 1.0 + 1.3 * i + .30, .9]); for (const y of [2.6, 3.9, 11.4, 12.7]) for (const x of [-.8, .8]) h.turn(B, [[-.12, 0], [-.12, .52], [.12, .52], [.12, 0]], { sides: 9, along: 'x', at: [x, y, -1.55] }); h.bar(B, [0, 0, 0], [0, FORE, 0], .5); for (const y of [4, 7, 10]) h.box(B, [-.4, y - .4, 1.4], [.4, y + .4, 1.75]) })
  // The other one is three poles with their arms and knobs.
  all.fore2 = black('fore2', h => { spoked(h, [0, 0, 0], 1.45, 7); for (const [x, z, X, Z] of [[-.35, .2, .2, .1], [.35, .15, -.15, -.1], [0, -.35, 0, .2]]) h.turn(B, [[0, .24], [FORE, .2]], { sides: 7, at: [(x + X) / 2, 0, (z + Z) / 2] }); for (const [y, l] of [[2.4, 2.5], [3.9, 2.1]]) { h.bar(B, [0, y, -l], [0, y + .25, l], .30); for (const k of [-.92, -.5, .5, .92]) h.bar(B, [0, y + .1, l * k], [0, y - .55, l * k], .24) } for (const y of [6.5, 9.4, 12.2]) h.bar(B, [0, y, -.75], [0, y + .1, .75], .95, .24) })
  for (const s of [-1, 1]) all[`palm${s}`] = hand(s); all.fingers = fingers()
  all.foot = black('foot', h => { h.box(B, [-1.1, -.35, -1.7], [1.1, 0, 3.5]); for (const z of [-.5, 2.0]) h.box(B, [-1.05, -SOLE, z - .22], [1.05, -.3, z + .22]); h.box(B, [-.75, -.1, -1.2], [.75, .95, 1.4]); h.box(B, [-.7, -.1, 1.2], [.7, .5, 2.9]) })
  // What hangs from him hangs on ropes: [how long the rope is, what hangs on it].
  for (const [i, [l, ...things]] of [[4.6, 'lantern', 'jar'], [6.2, 'umbrella'], [3.4, 'wheel'], [5.4, 'tub', 'case'], [2.6, 'lantern']].entries()) all[`rope${i}`] = black(`rope${i}`, (h, rng) => { h.bar(B, [0, 0, 0], [0, -l, 0], .13); things.forEach((name, k) => { const [w, high, , paint] = THINGS[name], s = name === 'umbrella' ? 2.4 : 1.7, y = -l * (1 - .42 * k) - high * s; paint(new Hand({ in: h.k.in }, frame([.25 * k * s * w, y, 0], UP, [Math.sin(1.7 * i), 0, Math.cos(1.7 * i)], s), true), rng) }) })
  // The light in his windows, and who stands there. A window is as high as a door: x from .7 to 2.9, y from .85 to 3.25.
  all.light = part('light').shape(built('landlord, light', k => { k.in(W); for (const s of [-1, 1]) k.quad([s * 1.8 - 1.1, -1.2, 0], [s * 1.8 + 1.1, -1.2, 0], [s * 1.8 + 1.1, 1.2, 0], [s * 1.8 - 1.1, 1.2, 0]) }, [W])).marks('plain').tint(W).shade(W).tone('white')
  all.lattice = black('lattice', h => { for (const s of [-1, 1]) { h.box(B, [s * 1.8 - .02, .85, 0], [s * 1.8 + .02, 3.25, .02]); for (const y of [1.45, 2.95]) h.box(B, [s * 1.8 - 1.1, y - .015, 0], [s * 1.8 + 1.1, y + .015, .02]) } })
  for (const n of [0, 1]) all[`who${n}`] = black(`who${n}`, h => { const P = n ? [[0, .29], [.5, .33], [1.0, .27], [1.28, .24], [1.42, .10], [1.50, .09], [1.56, .14], [1.68, .165], [1.82, .15], [1.92, .07], [1.97, .02]] : [[0, .26], [.6, .27], [1.1, .25], [1.38, .27], [1.54, .12], [1.62, .09], [1.70, .14], [1.84, .15], [1.98, .12], [2.04, .02]], lean = n ? .06 : -.03; for (let i = 1; i < P.length; i++) { const [y, w] = P[i - 1], [Y, X] = P[i], a = lean * y * y, b = lean * Y * Y; h.face(B, [a - w, y, 0], [a + w, y, 0], [b + X, Y, 0], [b - X, Y, 0]) } if (n) h.face(B, [.12, 1.86, 0], [.30, 1.86, 0], [.28, 2.06, 0], [.14, 2.06, 0]) })
  return made = all
}
// #endregion

// #region pose
// How he moves, in seconds after three. Everything is told by a few numbers: where his hips are (z: how far out of the slope, y: how high above the way), how far his back, his neck and his head are bent forward, in degrees.
const HIPZ = curve([[0, -39], [3, -33], [6.5, -20], [9.5, -11], [12.5, -5], [16, -1.2], [21, .4], [52, .6], [56, -1.5], [60, -8], [64, -24], [68, -39]]), HIPY = curve([[0, 3], [5, 3], [9, 4.5], [12, 7], [15, 14.5], [18.5, 26], [22, 30], [51, 30], [54.5, 25], [58.5, 11], [62, 5], [66, 3]])
const LOW = curve([[0, 4], [5, 12], [9, 55], [12, 84], [15.5, 100], [18, 92], [22.5, 14], [26, 3], [51, 4], [55, 60], [59, 88], [63, 45], [67, 4]]), HIGH = curve([[0, 6], [5, 20], [9, 78], [12.5, 104], [16.5, 116], [19.5, 104], [24, 26], [27.5, 13], [50.5, 13], [55, 82], [59, 112], [63, 60], [67, 6]])
const NAPE = curve([[0, 8], [5, 30], [9, 95], [13, 128], [18, 140], [21, 122], [25.5, 44], [29, 32], [49.5, 32], [54, 104], [59, 126], [64, 50], [68, 6]]), CROWN = curve([[0, 5], [5, 35], [9, 105], [13, 140], [18, 158], [22, 140], [26.5, 48], [30, 0], [49, 0], [53.5, 112], [59, 140], [64, 50], [68, 4]])
// How far he looks at the visitor, how far his windows are open, and how far the two have come to them.
export const TURNS = curve([[0, 0], [26.8, 0], [31, 1], [48.6, 1], [52.4, 0]]), LIGHT = curve([[0, 0], [29.6, 0], [30.5, 1], [41.4, 1], [41.55, .02], [41.75, .02], [41.95, 1], [48.0, 1], [48.7, 0]]), COME = curve([[0, 0], [32.4, 0], [34.2, 1], [45.9, 1], [47.3, 0]])
// S: at (where he stands), side, up and out (three directions of the world), size, wall(y): how far out the slope is at this height, rest: where one of his hands lies, hand: which one, yaw: by how many degrees the visitor stands beside where he looks, nod: how far below him. All lengths in his own measure.
export function poseOf(T, S) {
  const t = T + .30 * wavy(T, 3, 2.3, 7), idle = soft(26, 31, T) * soft(52, 47, T), sway = Math.sin(T * .52) * idle, DEG = TAU / 360, M = {}, X = [1, 0, 0], bent = (p, q = 0) => { const a = p * DEG, c = Math.cos(a), s = Math.sin(a), up = [Math.sin(q * DEG) * c, Math.cos(q * DEG) * c, s]; return orient(up, [0, -s, c]) }
  const hips = [.5 * sway, HIPY(t) + SOLE - .9 + .12 * Math.sin(T * .9) * idle, HIPZ(t)], low = LOW(t), high = HIGH(t) + .8 * Math.sin(T * .9) * idle, P = bent(.45 * low, -1.2 * sway), Q = bent(low, .8 * sway), C = bent(high, 1.6 * sway); M.pelvis = place(P, hips)
  const waist = at(P, hips, [0, 1.6, 0]), back = at(Q, waist, [0, BELLY, 0]); M.belly = place(Q, waist); M.chest = place(C, back)
  const nape = at(C, back, [0, CHEST - .1, -.5]), N = bent(NAPE(t) + 1.4 * Math.sin(T * .7) * idle, 2 * sway), skull = at(N, nape, [0, NECK, 0]); M.neck = place(N, nape)
  // The head turns around the neck first, and then bends towards whoever stands below.
  const turn = S.yaw * TURNS(T) * DEG, nod = CROWN(t) * DEG + .8 * S.nod * DEG * TURNS(T), about = v => { const c = Math.cos(turn), s = Math.sin(turn); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c] }, K = orient(about([0, Math.cos(nod), Math.sin(nod)]), about([0, -Math.sin(nod), Math.cos(nod)])); M.head = place(K, skull)
  M.light = place([K[0], K[1].map(v => v * Math.max(.004, LIGHT(T))), K[2]], at(K, skull, [0, 2.05, 2.54])); M.lattice = place(K, at(K, skull, [0, 0, 2.60])); const come = COME(T), peer = hold(S.peer ?? 0, -1, 1) * .22 * come
  for (const n of [0, 1]) { const s = n ? 1 : -1; M[`who${n}`] = LIGHT(T) > .5 && come > .01 ? place(K, at(K, skull, [s * 1.8 + s * lerp(.86, .02, come) + peer, .87, 2.57])) : null }
  // Legs. The feet stay in the hill for as long as they can, and then step out onto the way, one after the other.
  for (const s of [-1, 1]) {
    const hip = at(P, hips, [s * HIP, 0, 0]), out = s < 0 ? curve([[7, -19], [9.6, 1.5], [57.5, 1.5], [61, -19]])(T) : curve([[9.4, -19], [12, -1.5], [60, -1.5], [63, -19]])(T), lifts = s < 0 ? soft(7, 8.3, T) * soft(9.7, 8.6, T) : soft(9.4, 10.6, T) * soft(12.1, 11, T), foot = [s * 3.3, SOLE + 1.6 * lifts, out], { joint, end } = bone(hip, foot, THIGH, SHIN, [s * .28, hips[1] < 14 ? 1 : .25, 1]), front = [s * .12, 0, 1]
    M[`thigh${s}`] = place(orient(sub(joint, hip), front), hip); M[`shin${s}`] = place(orient(sub(end, joint), front), joint); M[`foot${s}`] = place(orient([0, 1, 0], [s * .16, 0, 1]), end)
  }
  // Arms. First both hands hold on to the slope. Then they hang, and one of them is laid on the top of the hill.
  for (const s of [-1, 1]) {
    const joint0 = at(C, back, [s * SHOULDER, 9.6, .1]), own = s === S.hand, late = own ? 0 : .7, grips = [s * 8.8, 7.5, S.wall(7.5) + .9], within = [s * 6.5, 10, S.wall(10) - 6], hangs = add(joint0, [s * 1.3 + .6 * Math.sin(T * .8 + s) * soft(15, 20, T), -29.8 + 1.1 * idle, .8 + 5.2 * soft(20, 27, T) * soft(56, 50, T) + 1.6 * Math.sin(T * .62 + 2 * s) * soft(14, 18, T) * lerp(1, .35, idle)])
    const come_ = soft(1.2 + late, 4.6 + late, T) * soft(66.5, 62.5, T), drop = soft(12 + late, 17.5 + late, T) * soft(62, 57.5, T), rest = own ? soft(21, 27, T) * soft(57, 52, T) : 0
    let to = mix(mix(within, grips, come_), hangs, drop), dir = mix(unit([s * .15, -.8, .55]), [0, -1, .12], drop), pole = mix([s * .55, 1, -.15], [s * .45, .05, -1], drop); if (rest) { const over = Math.sin(Math.PI * rest); to = add(mix(to, S.rest, rest), [s * 9 * over, 2 * over, 0]); dir = mix(dir, S.palm, rest); pole = mix(pole, [s * .9, -.75, .5], rest) }
    const { joint, end } = bone(joint0, to, UPPER, FORE, pole), arm = orient(sub(joint, joint0), [0, .2, 1]), fore = orient(sub(end, joint), mix([0, .2, 1], [0, 1, .1], rest)), wrist = orient(add(unit(sub(end, joint)), unit(dir), 1.1), add([0, .25, 1], [0, 1, 0], 1.6 * rest)); M[`upper${s}`] = place(arm, joint0); M[`fore${s}`] = place(fore, joint); M[`palm${s}`] = place(wrist, end)
    const curl = lerp(lerp(12, 58, come_ * (1 - drop)), 24, drop) + 20 * rest + 5 * Math.sin(T * .7 + 2 * s) * drop, c = Math.cos(curl * DEG), n = Math.sin(curl * DEG); M[`fingers${s}`] = place([wrist[0], add(wrist[1].map(v => v * c), wrist[2], n), add(wrist[2].map(v => v * c), wrist[1], -n)], at(wrist, end, [0, 5.0, .25]))
  }
  // What hangs on him hangs straight down and swings, most of all while he moves.
  const stirs = soft(8, 12, T) * lerp(1, .28, idle), hang = (name, p, i) => { const a = (9 * Math.sin(T * (1.25 - .09 * i) + i) * stirs) * DEG, b = 4 * Math.sin(T * 1.05 + 2 * i) * stirs * DEG; M[name] = place(orient([Math.sin(b), 1, Math.sin(a)], [0, 0, 1]), p) }, of = name => { const m = M[name]; return ([a, b, c]) => [0, 1, 2].map(i => m[i] * a + m[4 + i] * b + m[8 + i] * c + m[12 + i]) }
  hang('bell', of('chest')([0, 8.4, .2]), .6); hang('rope0', of('fore-1')([0, .4, -1.2]), 1); hang('rope1', of('pelvis')([1.9, .2, -1.4]), 2); hang('rope2', of('chest')([-3.6, 5.8, 1.6]), 3); hang('rope3', of('fore1')([0, 2.6, 2.2]), 4); hang('rope4', of('head')([-4.6, 3.3, 3.8]), 5)
  return M
}
// #endregion

// #region falls
// What lay on him rolls down the slope: [what, when it comes loose, how high, how far to the side, how fast].
const FALLS = [['wheel', 4.2, 15, -5, 9], ['case', 6.4, 13, 3, 7], ['chest', 7.8, 18, 6, 8], ['jar', 9.0, 12, -2, 8], ['umbrella', 10.2, 20, 1, 5], ['tub', 11.6, 16, -7, 9], ['cart', 13.4, 22, 4, 8], ['boards', 15.5, 24, -3, 7], ['lantern', 20.5, 34, 2, 6], ['wheel', 64.5, 12, 2, 6]]
const fallen = FALLS.map(([name], i) => black(`falls ${i} ${name}`, (h, rng) => THINGS[name][3](new Hand(h.k, frame([0, -.5 * THINGS[name][1] * 1.7, 0], UP, [0, 0, 1], 1.7), true), rng)))
export const fallsOf = (T, S) => FALLS.map(([, from, high, aside, fast], i) => {
  const t = T - from; if (t < 0) return null; const hop = .32 + .5 * luck(i, 1, 83), gone = fast * (.35 * Math.min(t, 1.4) ** 2 + Math.max(0, t - 1.4)), y = high - gone * .84; if (y < S.floor) return null; const b = Math.abs(Math.sin(t / hop * 1.7)) * 2.6 * hop, a = t * fast * .42 * (i % 2 ? 1 : .8), c = Math.cos(a), s = Math.sin(a), q = .5 * Math.sin(3 * i)
  return place([[Math.cos(q), 0, Math.sin(q)], [-Math.sin(q) * s, c, Math.cos(q) * s], [-Math.sin(q) * c, -s, Math.cos(q) * c]], [aside + .25 * t, y + .5 * b + .8, S.wall(y) + .7 * b + 1.0])
})
// #endregion

// #region where
// Beside the hill, as it is seen from there: about 80 degrees around it, on the side to which the visitor looks. He stands at its foot, and is as tall as the hill.
const FOOTING = 54.5
export function standFor(world, eye, look) {
  const down = -(world?.options?.water ?? 0), from = Math.atan2(eye[0], eye[2]) / TAU * 360, near = Math.hypot(eye[0], eye[2]), sideways = Math.sin(from / 360 * TAU) * look[2] - Math.cos(from / 360 * TAU) * look[0], s = sideways > 0 ? -1 : 1, deg = ((from + s * (near < 84 ? 122 : 82)) % 360 + 360) % 360, a = deg / 360 * TAU, out = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)]
  const x = FOOTING * out[0], z = FOOTING * out[2], y0 = Math.max(-1.2, world?.tables?.height?.at?.(x, z) ?? 4) - down, size = (SPIRAL.top - 2 - y0) / ALL
  const wall = y => { const h = Math.max(1, y0 + y * size), [p, q] = axis(h); return ((p - x) * out[0] + (q - z) * out[2] + shapeAt(deg, h)) / size }, own = p => { const d = [p[0] - x, p[1] - y0, p[2] - z]; return [dot(d, side) / size, d[1] / size, dot(d, out) / size] }
  // Where can a hand lie? As high as an arm reaches.
  let rest = null, hand = 1; for (let h = SPIRAL.top - .5; h > y0 + 20 && !rest; h -= 2) { let best = 1e9; for (let d = -100; d <= 100; d += 5) { const e = deg + d, [p, q] = axis(h), r = shapeAt(e, h), b = e / 360 * TAU, o = own([p + r * Math.sin(b), h, q + r * Math.cos(b)]), n = Math.sign(o[0]) || 1, far = Math.hypot(o[0] - n * SHOULDER, o[1] - 47, o[2] - 1.8); if (far < best && far < 29.6) { best = far; rest = [o[0], o[1] + .9, o[2] + .5]; hand = n } } }
  if (!rest) { let best = 1e9; for (let y = 20; y < 46; y++) { const far = Math.hypot(47.4 - y, wall(y) - 1.8); if (far < best) { best = far; rest = [-SHOULDER - 2, y + .8, wall(y) + .8]; hand = -1 } } } const palm = unit([-.12 * hand, -.22, -1]); return { deg, at: [x, y0 + down, z], out, side, size, wall, rest, hand, palm, own: p => own([p[0], p[1] - down, p[2]]), floor: (4 - y0) / size, yaw: 0, nod: 0, peer: 0 }
}
// Is there no land between two points?
const clear = (world, a, b) => { const h = world.tables?.height?.at; if (!h) return true; for (let k = 1; k < 26; k++) { const t = k / 26, x = lerp(a[0], b[0], t), z = lerp(a[2], b[2], t); if (h(x, z) > lerp(a[1], b[1], t)) return false } return true }
const world_ = (S, m) => { const { side: a, out: c, size: s, at: p } = S, o = new Array(16); for (let k = 0; k < 4; k++) { const [x, y, z] = [m[4 * k], m[4 * k + 1], m[4 * k + 2]], w = k === 3; o[4 * k] = s * (a[0] * x + c[0] * z) + (w ? p[0] : 0); o[4 * k + 1] = s * y + (w ? p[1] : 0); o[4 * k + 2] = s * (a[2] * x + c[2] * z) + (w ? p[2] : 0); o[4 * k + 3] = w ? 1 : 0 } return o }
export { world_ as inWorld }
// #endregion

// #region together
const AWAY = [1e-3, 0, 0, 0, 0, 1e-3, 0, 0, 0, 0, 1e-3, 0, 0, -4000, 0, 1], TWICE = { thigh: 'thigh', upper: 'upper', foot: 'foot', fingers: 'fingers' }
// Which body belongs to which place in the pose.
export const PARTS = () => { const b = bodies(), out = []; for (const name of Object.keys(b)) if (TWICE[name]) out.push([`${name}-1`, b[name]], [`${name}1`, b[name]]); else if (/^(shin|fore)\d$/.test(name)) out.push([name.replace(/\d$/, name.endsWith('1') ? '-1' : '1'), b[name]]); else out.push([name, b[name]]); return out }
// What one hears of him, and sees written: [when, which sound (nightsound.js), where, how high the letters of the word are that stands in the picture, in meters, how long].
const HEARD = [[3.2, 'push', 'pelvis', 11, 2.8], [7.4, 'clatter', 'pelvis'], [12.4, 'push', 'pelvis'], [18, 'settle', 'chest'], [27.0, 'hinge', 'head', 8, 2.0], [29.7, 'slide', 'head'], [48.1, 'slide', 'head'], [57, 'push', 'pelvis'], [64, 'settle', 'pelvis']]
export function landlord(world) {
  const S = { on: false, M: {}, F: [], stand: null, yaw: 0, said: 0, last: null }, get = name => live(() => S.M[name] ?? AWAY), night = world.landlord_ ??= { met: 0, over: false }
  let all = part('landlord').act(({ dt, world: session }) => {
    // Once in a night. If the visitor has not seen him, because he was between houses or in the gorge, he gets up again in the next red hour.
    const h = (((world.now?.hour ?? shared.hour ?? 0) % 24) + 24) % 24, T = (h - OX[0]) * 35, on = T > 0 && T < 69 && !night.over; if (!on) { if (S.on) { Object.assign(S, { on: false, M: {}, F: [], stand: null, last: null }); night.over = night.met > 6 } return } const g = session?.guest?.at; if (!g) return; const dark = shared.dark ?? world.now?.dark
    if (!S.stand) { S.stand = standFor(world, [g.x, g.y, g.z], visitor().look); S.yaw = 0; S.said = HEARD.filter(q => q[0] < T - 1).length; S.on = true }
    const { stand } = S, him = stand.own([g.x, g.y + 1.5, g.z]), to = Math.atan2(him[0], him[2]) / TAU * 360, want = hold(to, -128, 128), first = S.last === null || Math.abs(T - S.last) > 3; S.last = T; S.yaw = first ? want : S.yaw + hold(want - S.yaw, -26 * dt, 26 * dt); stand.yaw = S.yaw; stand.nod = hold(Math.atan2(48 - him[1], Math.max(20, Math.hypot(him[0], him[2]))) / TAU * 360, -10, 42); stand.peer = (to - S.yaw) / 12
    const M = poseOf(T, stand); S.M = {}; for (const k in M) S.M[k] = M[k] ? world_(stand, M[k]) : AWAY; S.F = fallsOf(T, stand).map(m => m ? world_(stand, m) : AWAY)
    if (!dark) return; const m = S.M.head, face = [m[12] + 2 * m[4] + 2.6 * m[8], m[13] + 2 * m[5] + 2.6 * m[9], m[14] + 2 * m[6] + 2.6 * m[10]], v = visitor(), d = face.map((q, i) => q - v.at[i]), far = Math.hypot(...d), sees = (d[0] * v.look[0] + d[1] * v.look[1] + d[2] * v.look[2]) / far > .72 && clear(world, v.at, face); if (sees && T > 12) night.met += dt
    // He is far away, and one hears him all the same.
    while (S.said < HEARD.length && T > HEARD[S.said][0]) { const [, word, where, large, last] = HEARD[S.said++], p = S.M[where].slice(12, 15), k = Math.min(1, 24 / far); session.audience?.saysNow?.push([word, ...p.map((q, i) => v.at[i] + (q - v.at[i]) * k)]); if (large) writes(dark, word, p, { loud: 1, long: last, size: large }) }
    if (sees && T > 16 && T < 54) { looms(dark, .6 * soft(16, 26, T)); if (COME(T) > .3) { looks(dark, 2); shows(dark, 'landlord', face, { r: 3.4 * stand.size, shape: 'strip', reach: 400 }) } }
  })
  for (const [name, body] of PARTS()) all = all.emit(body.follow(get(name)), once); fallen.forEach((body, i) => { all = all.emit(body.follow(live(() => S.F[i] ?? AWAY)), once) }); return all
}
// #endregion
export { ALL, G }
