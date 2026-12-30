// What the Heap is made of (whorl.js says how it rises and where the way goes): everything that was ever thrown away here, piled up.
// From far away it is only the hill itself, which is ordinary black land with a clean edge. Whoever comes nearer than a hundred meters sees that it consists of things.
//   piles()                  what lies on its sides, for the record of the district (regions/spire.js, stands): eight kinds of clusters, three meters wide, on a steep slope, and some very large things on their own
//   pile({ seed, steep })    one cluster: one large thing, a few of the size of a person, and small ones between them
//   thing(name)              one thing in its plainest form, so that a thousand of them cost little: some faces, black, and now and then a white one
//   heapstair(points)        the stair down: doors, drawers and boards, one step after the other
import { aloft, part } from './core.js'
import { hold, lerp, luck, soft, wavy, TAU } from './earth.js'
import { built, lineOf, random, UP, add } from './steel.js'
import { SPIRAL, ledge, onLedge, onSide, shapeAt, turnAt } from './whorl.js'

// Black, a dark gray that is black at night, a gray, and paper.
export const B = 'ink', D = 'dark', G = 'wood', W = 'sun'

// #region frame
// A place for a thing: where its foot stands, and its three directions, each as long as one meter is there.
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) }
export const frame = (at, up, ahead, size = 1) => { const u = unit(up), r = unit(cross(u, ahead)), a = cross(r, u); return { at, r: r.map(v => v * size), u: u.map(v => v * size), a: a.map(v => v * size) } }
const to = (f, [x, y, z]) => [0, 1, 2].map(i => f.at[i] + f.r[i] * x + f.u[i] * y + f.a[i] * z), turned = (f, [x, y, z]) => [0, 1, 2].map(i => f.r[i] * x + f.u[i] * y + f.a[i] * z)
// Only a part of what somebody draws: 'dark' leaves out what is white, 'white' draws nothing else, and 'black' draws it in a dark gray.
const NOTHING = { box() { return this }, quad() { return this }, beam() { return this } }
export class Only {
  constructor(k, only) { Object.assign(this, { k, only, now: NOTHING }) }
  in(t) { this.now = (t === W) === (this.only === 'white') ? this.k.in(t) : t === W && this.only === 'black' ? this.k.in(D) : NOTHING; return this }
  box(...a) { this.now.box(...a); return this } quad(...a) { this.now.quad(...a); return this } beam(...a) { this.now.beam(...a); return this }
}
// Draws in the measures of a thing: y goes up from its foot, z is its front. more: everything a hair's breadth larger, so that it lies in front of what is there already.
export class Hand {
  constructor(k, f, near, more = 0) { Object.assign(this, { k, f, near, more }) }
  box(tint, a, b) { const m = a.map((v, i) => (v + b[i]) / 2), h = b.map((v, i) => (v - a[i]) / 2 + this.more); this.k.in(tint).box(to(this.f, m), turned(this.f, [h[0], 0, 0]), turned(this.f, [0, h[1], 0]), turned(this.f, [0, 0, h[2]])); return this }
  face(tint, ...p) { let q = p.map(v => to(this.f, v)); if (this.more) { const u = q[1].map((v, i) => v - q[0][i]), w = q[2].map((v, i) => v - q[0][i]), n = unit(cross(u, w)); q = q.map(v => add(v, n, this.more)) } this.k.in(tint).quad(...q); return this }
  bar(tint, a, b, w, h = w) { this.k.in(tint).beam(to(this.f, a), to(this.f, b), w + this.more, h + this.more, { up: unit(this.f.a) }); return this }
  // A body turned around its own upright axis, or around an axis that lies along x or z: [[how far along, how thick], …]. tints: one name, or one for each ring.
  turn(tints, rings, { sides = 10, at = [0, 0, 0], along = 'y', from = 0 } = {}) {
    const P = (s, r, i) => { const a = (i + from) / sides * TAU, c = Math.cos(a) * r, d = Math.sin(a) * r; return to(this.f, (along === 'y' ? [d, s, c] : along === 'x' ? [s, c, d] : [c, d, s]).map((v, q) => v + at[q])) }, more = this.more
    for (let j = 1; j < rings.length; j++) { const k = this.k.in(Array.isArray(tints) ? tints[j - 1] : tints), [s0, r0] = rings[j - 1].map((v, q) => v + (q || along === 'z' ? more * (v > 0) : 0)), [s1, r1] = rings[j].map((v, q) => v + (q || along === 'z' ? more * (v > 0) : 0)); for (let i = 0; i < sides; i++) k.quad(P(s0, r0, i), P(s0, r0, i + 1), P(s1, r1, i + 1), P(s1, r1, i)) } return this
  }
  ring(tint, r, w, { sides = 12, at = [0, 0, 0] } = {}) { for (let i = 0; i < sides; i++) { const p = i / sides * TAU, q = (i + 1) / sides * TAU; this.bar(tint, [at[0] + r * Math.sin(p), at[1] + r * Math.cos(p), at[2]], [at[0] + r * Math.sin(q), at[1] + r * Math.cos(q), at[2]], w) } return this }
}
// #endregion

// #region things
// Each: [how wide, how high, how deep, whether it can be white, how it is drawn]. B is black, G a dark gray, W paper.
export const THINGS = {
  chest: [1.05, 1.15, .5, (h, rng) => { h.box(B, [-.52, 0, -.25], [.52, 1.15, .24]); if (!h.near) return; const white = rng() < .15, out = Math.floor(rng() * 4); h.box(D, [-.56, 1.12, -.28], [.56, 1.17, .28]); for (let i = 0; i < 4; i++) { const y = .06 + .265 * i, z = i === out ? .24 + .22 * rng() : .245; h.box(white ? W : D, [-.47, y, .2], [.47, y + .235, z]); for (const x of [-.24, .24]) h.box(white ? B : G, [x - .06, y + .10, z], [x + .06, y + .125, z + .02]) } }],
  paperdoor: [.95, 1.95, .06, (h, rng) => { h.box(B, [-.48, 0, -.03], [.48, 1.95, .02]); const torn = Math.floor(rng() * 12); if (!h.near) { h.face(W, [-.42, .5, .03], [.42, .5, .03], [.42, 1.88, .03], [-.42, 1.88, .03]); return } for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if (i + 3 * j !== torn) h.face(W, [-.42 + .285 * i, .5 + .35 * j, .03], [-.16 + .285 * i, .5 + .35 * j, .03], [-.16 + .285 * i, .82 + .35 * j, .03], [-.42 + .285 * i, .82 + .35 * j, .03]) }],
  door: [.9, 2, .06, (h, rng) => { h.box(D, [-.45, 0, -.03], [.45, 2, .03]); if (h.near) { for (const [y0, y1] of [[.15, .85], [1, 1.85]]) h.box(B, [-.34, y0, .03], [.34, y1, .045]); h.box(G, [.33, .9, .03], [.39, 1, .08]) } void rng }],
  umbrella: [1.05, .95, 1.05, (h, rng) => { const n = h.near ? 12 : 7, white = rng() < .16, r = .3 + .25 * rng(), y = .9, low = y - Math.sqrt(.36 - r * r * .9); h.turn(white ? [W, B, W] : [B, D, B], [[y, .01], [lerp(y, low, .5), r * .52], [lerp(y, low, .62), r * .64], [low, r]], { sides: n }); h.bar(D, [0, 0, 0], [0, y + .06, 0], .025) }],
  jar: [.6, .75, .6, (h, rng) => { const n = h.near ? 11 : 6, w = .22 + .08 * rng(); h.turn(rng() < .25 ? G : B, [[0, w * .6], [.28, w * 1.15], [.52, w], [.66, w * .5], [.72, w * .62]], { sides: n }); if (h.near) h.turn(D, [[.715, w * .62], [.70, w * .4], [.4, w * .3]], { sides: n }) }],
  tub: [.9, .62, .9, (h, rng) => { const n = h.near ? 13 : 7; h.turn(D, [[0, .36], [.6, .44]], { sides: n }); h.turn(B, [[.6, .44], [.6, .39], [.2, .36]], { sides: n }); if (h.near) for (const y of [.13, .44]) h.turn(rng() < .5 ? G : B, [[y, .372 + .13 * y], [y + .05, .38 + .13 * y]], { sides: n }) }],
  wheel: [1.3, 1.3, .1, (h, rng) => { const n = h.near ? 14 : 8, r = .62; h.ring(D, r, .075, { sides: n, at: [0, r, 0] }); h.ring(B, .1, .1, { sides: 6, at: [0, r, 0] }); const m = h.near ? 9 : 4; for (let i = 0; i < m; i++) { const a = (i + rng() * .1) / m * TAU; h.bar(G, [.1 * Math.sin(a), r + .1 * Math.cos(a), 0], [r * Math.sin(a), r + r * Math.cos(a), 0], .035) } }],
  lantern: [.4, .55, .4, (h, rng) => { const n = h.near ? 11 : 6, white = rng() < .5; h.turn([B, white ? W : D, white ? W : D, white ? W : D, B], [[0, .1], [.04, .11], [.16, .19], [.36, .19], [.48, .11], [.52, .1]], { sides: n }) }],
  clock: [.5, .8, .16, (h, rng) => { h.turn(B, [[-.07, 0], [-.07, .27], [.07, .27], [.07, .21]], { sides: 8, along: 'z', at: [0, .52, 0], from: .5 }); h.box(B, [-.15, 0, -.07], [.15, .3, .06]); h.turn(rng() < .7 ? W : G, [[.072, .21], [.072, 0]], { sides: h.near ? 12 : 8, along: 'z', at: [0, .52, 0], from: .5 }); if (h.near) { h.bar(B, [0, .52, .08], [.075, .60, .08], .022, .006); h.bar(B, [0, .52, .08], [.03, .68, .08], .016, .006) } }],
  ladder: [.5, 2.6, .06, (h, rng) => { for (const x of [-.2, .2]) h.bar(D, [x, 0, 0], [x * .86, 2.6, 0], .055); if (h.near) for (let y = .3, i = 0; y < 2.5; y += .32, i++) if (i !== 3 || rng() < .5) h.bar(G, [-.2, y, 0], [.2, y, 0], .04) }],
  table: [1.1, .4, .7, h => { h.box(D, [-.55, .34, -.35], [.55, .4, .35]); if (h.near) for (const x of [-.48, .48]) for (const z of [-.28, .28]) h.box(B, [x - .035, 0, z - .035], [x + .035, .34, z + .035]) }],
  case: [.75, .5, .22, (h, rng) => { h.box(rng() < .3 ? G : B, [-.37, 0, -.11], [.37, .5, .11]); if (h.near) { for (const x of [-.2, .2]) h.box(D, [x - .03, -.005, -.115], [x + .03, .505, .115]); h.box(D, [-.09, .5, -.02], [.09, .55, .02]) } }],
  drum: [.8, .8, .7, (h, rng) => { const n = h.near ? 14 : 8, at = [0, .38, 0]; h.turn(D, [[-.32, .33], [-.12, .39], [.12, .39], [.32, .33]], { sides: n, along: 'z', at }); h.turn(W, [[.32, .33], [.325, 0]], { sides: n, along: 'z', at }); if (h.near) h.turn(B, [[.327, .1], [.328, 0]], { sides: n, along: 'z', at }); void rng }],
  doll: [.2, .55, .2, (h, rng) => { const n = h.near ? 9 : 5, s = rng() < .6 ? W : G; h.turn([s, B, s, s], [[0, .075], [.16, .07], [.2, .07], [.3, .075], [.33, .03]], { sides: n }); h.turn([s, s, B, B], [[.31, .03], [.38, .1], [.47, .1], [.52, .06], [.54, 0]], { sides: n }) }],
  screen: [1.7, 1.5, .5, (h, rng) => { for (let i = 0; i < 3; i++) { const a = [-.8 + .55 * i, i % 2 ? .2 : -.1], b = [-.25 + .55 * i, i % 2 ? -.1 : .2], n = rng() < .3 ? W : D; h.face(n, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1.5, b[1]], [a[0], 1.5, a[1]]).face(B, [b[0], 0, b[1] - .02], [a[0], 0, a[1] - .02], [a[0], 1.5, a[1] - .02], [b[0], 1.5, b[1] - .02]); if (h.near) for (const y of [.02, 1.48]) h.bar(B, [a[0], y, a[1]], [b[0], y, b[1]], .05) } }],
  piano: [1.4, 1.25, .6, h => { h.box(B, [-.7, 0, -.28], [.7, 1.25, .1]); h.box(B, [-.7, .5, .1], [.7, .62, .34]); h.box(W, [-.6, .62, .12], [.6, .645, .30]); if (h.near) for (let i = 0; i < 17; i++) if (![2, 6, 9, 13, 16].includes(i)) h.box(B, [-.565 + .067 * i, .645, .12], [-.53 + .067 * i, .67, .23]); for (const x of [-.66, .66]) h.box(D, [x - .04, 0, .1], [x + .04, .5, .34]) }],
  bell: [.95, 1.2, .95, h => { const n = h.near ? 14 : 8; h.turn([D, B, B, D, B], [[0, .46], [.1, .45], [.5, .40], [.86, .36], [1.02, .24], [1.06, .06]], { sides: n }); if (h.near) h.ring(B, .1, .05, { sides: 7, at: [0, 1.12, 0] }) }],
  bicycle: [1.7, 1, .4, h => { const n = h.near ? 13 : 7; for (const x of [-.5, .5]) h.ring(D, .31, .035, { sides: n, at: [x, .32, 0] }); for (const [a, b] of [[[-.5, .32, 0], [-.12, .3, 0]], [[-.12, .3, 0], [.34, .72, 0]], [[-.12, .3, 0], [-.24, .78, 0]], [[-.24, .72, 0], [.34, .74, 0]], [[-.5, .32, 0], [-.22, .72, 0]], [[.5, .32, 0], [.32, .86, 0]], [[.32, .86, -.24], [.32, .86, .24]]]) h.bar(B, a, b, .035); h.box(B, [-.34, .78, -.07], [-.12, .83, .07]) }],
  cart: [1.8, .9, 1, (h, rng) => { h.box(D, [-.9, .5, -.42], [.9, .57, .42]); for (const z of [-.48, .48]) { h.ring(B, .42, .06, { sides: h.near ? 13 : 7, at: [0, .43, z] }); if (h.near) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rng(); h.bar(G, [0, .43, z], [.42 * Math.sin(a), .43 + .42 * Math.cos(a), z], .03) } h.bar(D, [-.9, .6, z * .8], [1.7, .7, z * .6], .06) } }],
  boards: [1.8, .3, .6, (h, rng) => { for (let i = 0; i < 4; i++) h.box(rng() < .4 ? G : D, [-.9 + .2 * rng(), .05 * i, -.28 + .14 * i + .05 * rng()], [.9 - .3 * rng(), .05 * i + .035, -.12 + .14 * i]) }],
  roll: [.9, .34, .34, (h, rng) => { h.turn(rng() < .3 ? W : G, [[-.45, .165], [.45, .165]], { sides: h.near ? 11 : 6, along: 'x', at: [0, .165, 0] }); for (const s of [-1, 1]) h.turn(D, s > 0 ? [[.45, .165], [.45, 0]] : [[-.45, 0], [-.45, .165]], { sides: h.near ? 11 : 6, along: 'x', at: [0, .165, 0] }) }],
  roof: [2.2, 1, 1.6, h => { h.face(B, [-1.1, 0, .8], [1.1, 0, .8], [1.1, 1, -.1], [-1.1, 1, -.1]).face(D, [1.1, 0, -1], [-1.1, 0, -1], [-1.1, 1, -.1], [1.1, 1, -.1]); if (h.near) for (let i = 0; i <= 9; i++) h.bar(D, [-1.08 + .24 * i, .03, .8], [-1.08 + .24 * i, 1.03, -.1], .07); h.bar(D, [-1.15, 1.04, -.1], [1.15, 1.04, -.1], .16) }],
}
// The very large ones, each on its own.
const LARGE = {
  boat: [7.4, 1.3, 1.9, h => { const n = 9, at = (i, s, y) => { const t = i / n * 2 - 1, w = .92 * (1 - Math.pow(Math.abs(t), 2.6)), lift = .75 * Math.pow(Math.abs(t), 2.4); return [3.7 * t, y < 0 ? .1 + lift : .85 + lift * .9, s * (y < 0 ? w * .45 : w)] }; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const q = [at(i, s, -1), at(i + 1, s, -1), at(i + 1, s, 1), at(i, s, 1)]; h.face(B, ...s > 0 ? q : [q[1], q[0], q[3], q[2]]); h.face(D, ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q).map(([x, y, z]) => [x, y, z * .93])); h.bar(G, at(i, s, 1), at(i + 1, s, 1), .09) } for (let i = 0; i < n; i++) h.face(B, at(i, -1, -1), at(i + 1, -1, -1), at(i + 1, 1, -1), at(i, 1, -1)); for (const x of [-1.6, 0, 1.6]) h.box(D, [x - .13, .72, -.8], [x + .13, .77, .8]) }],
  house: [5.4, 4.2, 4.2, h => { h.box(B, [-2.3, 0, -1.8], [2.3, 2.3, 1.7]); for (const [s, z] of [[1, 2.5], [-1, -2.6]]) { const q = [[-2.8, 2, z], [2.8, 2, z], [2.4, 4.1, .1 * s], [-2.4, 4.1, .1 * s]]; h.face(B, ...s > 0 ? q : [q[1], q[0], q[3], q[2]]) } for (const s of [-1, 1]) { const q = [[s * 2.8, 2, 2.5], [s * 2.8, 2, -2.6], [s * 2.4, 4.1, -.1], [s * 2.4, 4.1, .1]]; h.face(D, ...s > 0 ? q : [q[1], q[0], q[3], q[2]]) } h.bar(D, [-2.6, 4.15, 0], [2.6, 4.15, 0], .4); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) h.face(D, [-1.7 + .5 * i, .35 + .55 * j, 1.72], [-1.26 + .5 * i, .35 + .55 * j, 1.72], [-1.26 + .5 * i, .82 + .55 * j, 1.72], [-1.7 + .5 * i, .82 + .55 * j, 1.72]); h.box(D, [.7, 0, 1.7], [1.8, 1.9, 1.78]); h.bar(G, [-2.85, 1.98, 2.52], [2.85, 1.98, 2.52], .1) }],
  car: [12, 3, 2.7, h => { h.box(B, [-6, .5, -1.35], [6, 2.5, 1.35]); h.turn(B, [[-6, 0], [-6, 1.4], [6, 1.4], [6, 0]], { sides: 10, along: 'x', at: [0, 1.9, 0], from: .5 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = -5.1 + 1.27 * i, q = [[x - .4, 1.45, s * 1.37], [x + .4, 1.45, s * 1.37], [x + .4, 2.2, s * 1.37], [x - .4, 2.2, s * 1.37]]; h.face(i === 3 ? B : G, ...s > 0 ? q : [q[1], q[0], q[3], q[2]]) } for (const s of [-1, 1]) h.bar(D, [-6, 1.3, s * 1.38], [6, 1.3, s * 1.38], .06); for (const x of [-4, 4]) for (const s of [-1, 1]) h.ring(D, .42, .1, { sides: 10, at: [x, .45, s * 1.1] }) }],
  greatbell: [2, 2.6, 2, h => { h.turn([D, B, B, G, B, B], [[0, 1], [.2, .98], [1, .88], [1.1, .88], [1.8, .78], [2.2, .5], [2.3, .1]], { sides: 18 }); h.ring(B, .2, .1, { sides: 9, at: [0, 2.42, 0] }) }],
  gate: [4.6, 4.2, .6, h => { for (const x of [-1.6, 1.6]) h.turn(D, [[0, .2], [4, .17]], { sides: 9, at: [x, 0, 0] }); h.box(D, [-2.3, 3.75, -.2], [2.3, 4.1, .2]); h.box(B, [-2.4, 4.1, -.26], [2.4, 4.22, .26]); h.box(D, [-1.9, 2.95, -.1], [1.9, 3.2, .1]) }],
}
export const thing = (name, { seed = 1 } = {}) => { const [, , , draw] = THINGS[name] ?? LARGE[name]; return cast(name, (k, share) => draw(new Hand(k, frame([0, 0, 0], UP, [0, 0, 1]), share > .5), random(name + seed)), [[.3, 26], [.1, 60]]) }
// One thing as two surfaces: what is dark, and what is white. White is paper in every light, whether the moon looks at it or not (tone 'white', ninetynine.js), so a way can be seen in the darkest night. keep: it stays white far away as well. Without it, whatever is farther away than its first form is black altogether.
export const cast = (name, make, far, { keep = false } = {}) => {
  let white = false; make({ ...NOTHING, in(t) { white ||= t === W; return this } }, 1); const none = k => k.in(W).quad([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0])
  const dark = part('dark').shape(built(name, (k, share) => make(new Only(k, keep || share > .5 ? 'dark' : 'black'), share), [B, D, G], far)).marks('plain').tint('dark').shade('ink')
  return white ? part(name).emit(dark, once).emit(part('white').shape(built(`${name}, white`, (k, share) => keep || share > .5 ? make(new Only(k, 'white'), share) : none(k), [W], far)).marks('plain').tint(W).shade(W).tone('white'), once) : part(name).emit(dark, once)
}
const once = aloft([[0, 0, 0]])
// #endregion

// #region pile
// One cluster on a slope. Its middle lies at the origin, z goes out of the hill, and the slope goes up backwards by so many degrees. Things lie on each other as they were thrown: one large one, half in the hill, then others around it, and small ones on top, and all of them lean downwards.
const MANY = [['chest', 9], ['paperdoor', 4], ['door', 8], ['umbrella', 8], ['jar', 8], ['tub', 7], ['wheel', 6], ['lantern', 6], ['clock', 5], ['ladder', 4], ['table', 6], ['case', 8], ['drum', 3], ['doll', 5], ['screen', 2], ['piano', 1.4], ['bell', 2], ['bicycle', 3], ['cart', 2], ['boards', 9], ['roll', 6], ['roof', 2.4]]
// only: 'black' or 'white'. The white of a cluster is a thing of its own, because it ends nearer than the cluster does: from far away the hill stays one black shape.
export const pile = ({ seed = 1, steep = 58, wide = 3.6, high = 3.4, only = 'black' } = {}) => part('pile').shape(built(`pile, ${only}`, (k_, share) => {
  const k = new Only(k_, only), more = only === 'white' ? .006 : 0
  const rng = random('pile' + seed), near = share > .5, s = steep / 360 * TAU, out = [0, Math.cos(s), Math.sin(s)], up = [0, Math.sin(s), -Math.cos(s)], at = (x, y, o) => [x, up[1] * y + out[1] * o, up[2] * y + out[2] * o], total = MANY.reduce((n, q) => n + q[1], 0)
  const draw = () => { let l = rng() * total; for (const [name, w] of MANY) if ((l -= w) < 0) return name; return 'chest' }, lying = []
  const n = 17; for (let i = 0; i < n; i++) {
    const big = i < 2, name = big ? ['chest', 'piano', 'cart', 'roof', 'paperdoor', 'bell', 'boards'][Math.floor(rng() * 6.99)] : draw(), [w, h, , paint] = THINGS[name], r = Math.max(w, h) * .5
    let best = null, most = -1e9; for (let q = 0; q < 9; q++) { const x = (rng() - .5) * wide, y = (rng() - .5) * high, free = lying.reduce((m, [a, b, c]) => Math.min(m, Math.hypot(a - x, b - y) - c * .72 - r * .72), 1); if (free > most) { most = free; best = [x, y] } }
    const [x, y] = best, spin = rng() * TAU, lean = rng(), size = big ? 1.15 : .8 + .4 * rng(), own = [rng(), rng(), rng(), rng()]; lying.push([x, y, r]); if (!near && i > (share > .2 ? 9 : 3)) continue
    // Its own upright: between the way out of the slope and the way up, and turned a little by chance. Whatever is flat lies on the slope.
    const flat = /door|boards|ladder|screen|roll|table/.test(name), u = unit(add(add(add([0, 0, 0], out, flat ? .25 : .55 + .5 * lean), up, flat ? 1 : .35 + .6 * own[0]), [1, 0, 0], (own[1] - .5) * 1.3)), a = flat ? add(out, [Math.cos(spin), 0, 0], .25) : add(add(out, up, (own[2] - .5) * .9), [1, 0, 0], (own[3] - .5) * 1.8), sunk = flat ? .02 : h * size * (.18 + .3 * own[2]) * .6
    paint(new Hand(k, frame(add(at(x, y - h * size * .5 * (flat ? 1 : .35), .1), out, .16 * i / n - sunk + (flat ? .10 : 0)), u, a, size), near, more), random(`${seed} ${i} ${name}`))
  }
  k_.in(only === 'white' ? W : B).quad([0, 0, 0], [.002, 0, 0], [.002, 0, .002], [0, 0, .002])          // a grain: some piles have nothing white from afar
}, only === 'white' ? [W] : [B, D, G], [[.4, 24], [.14, 52]])).marks('plain').tint(only === 'white' ? W : 'dark').shade(only === 'white' ? W : 'ink').tone(only === 'white' ? 'white' : 'black')
// #endregion

// #region gaps
// What one sees in the gaps between the things: something black that goes on behind them. By light nothing is there. When it has been dark for a while, eyes open in it, one after the other, thousands of them, and all of them look at the one who has put out his lantern (marks 'eyes', ninetynine.js).
export const gaps = ({ steep = 58, wide = 3.9, high = 3.5, seed = 1 } = {}) => part('gaps').shape(built('gaps', (k, share) => {
  const s = steep / 360 * TAU, out = [0, Math.cos(s), Math.sin(s)], up = [0, Math.sin(s), -Math.cos(s)], n = share > .5 ? 7 : 3, at = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1, edge = soft(1, .55, Math.max(Math.abs(u), Math.abs(v))), o = -.16 + edge * (.24 + .20 * wavy(u * 1.7 + 9 * seed, v * 1.7, 1, 77)), x = u * wide / 2 * (1 - .1 * v * v), y = v * high / 2; return [x, up[1] * y + out[1] * o, up[2] * y + out[2] * o] }
  k.in(B); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
}, [B], [[.3, 30]])).marks('eyes').tint('ink').shade('ink').grain(.75)
// #endregion

// #region where
// Where they lie. Nothing lies on the way or on the stair, and a cluster that is close to the way stands above its wall or hangs below its edge. kept.keeps(x, y, z): this place belongs to somebody else (hillface.js).
const STEEPS = [56, 68], KINDS = 5
export const kept = { keeps: null }
// How far each kind of cluster reaches from its middle, in meters: to its left and its right, down and up the slope, and out of it. Measured, not guessed: some things stick out much farther than the patch on which they lie (checks/inside.mjs says when this is no longer true).
const REACH = [[-3.0, 2.8, -2.8, 2.0, 1.6], [-2.4, 2.9, -2.2, 2.7, 1.1], [-2.3, 2.2, -2.8, 2.6, 1.6], [-2.3, 2.6, -2.4, 2.8, 1.4], [-2.7, 2.6, -2.1, 2.2, 1.4], [-2.1, 2.6, -2.4, 2.5, 1.2], [-1.9, 3.2, -2.5, 3.0, 1.4], [-2.1, 2.3, -2.9, 2.8, 1.2], [-2.2, 2.5, -2.8, 2.4, 1.3], [-2.2, 2.7, -1.9, 2.3, 1.3]]
// Does a way go through it? Whoever walks there needs his own width, up to his eyes. In the fourth night one came down from the top right through a cart.
const across = (ways, at, turn, size, i, room = .28, highs = [.4, 1.1, 1.7]) => { const R = REACH[i], s = STEEPS[Math.floor(i / KINDS)] / 360 * TAU, c = Math.cos(turn), n = Math.sin(turn), own = room / size; return ways.some(p => { const dx = p.x - at[0], dy = p.y - at[1], dz = p.z - at[2]; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || Math.abs(dy) > 5) return false; const X = (dx * c - dz * n) / size, Z = (dx * n + dz * c) / size; if (X < R[0] - own || X > R[1] + own) return false; return highs.some(h => { const Y = (dy + h) / size, v = Y * Math.sin(s) - Z * Math.cos(s), o = Y * Math.cos(s) + Z * Math.sin(s); return v > R[2] - own && v < R[3] + own && o > -1.2 && o < R[4] + own }) }) }
const free = (ways, x, y, z, room) => !ways.some(p => Math.abs(p.x - x) < room && Math.abs(p.z - z) < room && p.y - y < 2.4 && y - p.y < 3.2 && Math.hypot(p.x - x, p.z - z) < room)
let laid = null
export function places(world) {
  if (laid?.world === world) return laid.out; const down = world.options.water, out = [], big = [], ways = (world.trails?.all ?? []).flatMap(w => w.points).filter(p => p.x * p.x + p.z * p.z < 4600), stairs = ways.filter(p => p.on !== 'shell'), high = world.tables.height.at
  const put = (d, y, name, size, sink = 0, turn = 0) => { const { at, out: n } = onSide(d, y, -sink); return [name, at[0], y, at[2], Math.atan2(n[0], n[2]) + turn, size, n] }
  // The large ones first, at places that somebody has chosen: their outlines stand on the left and on the right of whoever comes up from the fields, and above whoever goes up.
  for (const [name, d, y, sink, turn] of [['boat', 318, 30, .7, .5], ['house', 36, 24, 1.4, -.25], ['car', 96, 29, 1.2, .16], ['greatbell', 350, 47, .9, .4], ['boat', 140, 56, .6, -.7], ['house', 168, 27, 1.5, .3], ['gate', 60, 60, .5, .2], ['boat', 262, 62, .7, .9], ['greatbell', 190, 66, .8, 0], ['house', 285, 50, 1.6, .1]]) { const p = put(d, y, name, 1, sink, turn); if (free(ways, p[1], p[2], p[3], name === 'car' ? 6 : 4)) big.push(p) }
  for (let y = 4, row = 0; y < SPIRAL.top - 1.5; row++) {
    const r = shapeAt(0, y), n = Math.round(TAU * r / 3.5); for (let i = 0; i < n; i++) {
      const d = (i + .5 * (row % 2) + .3 * (luck(i, row, 3) - .5)) / n * 360, h = y + 1.1 * (luck(i, row, 4) - .5), t = turnAt(d); let gap = 99; for (let k = 0; k < 4; k++) if (t + k <= SPIRAL.turns) { const e = h - ledge(t + k); gap = Math.min(gap, e > 0 ? e - .4 : -e - 1.1) } if (gap < .75) continue
      // Dense beside the way and in some places between, and bare black slopes in the middle of all.
      const crowd = .62 * hold((5.5 - gap) / 4) + .55 * hold(.5 + 1.7 * wavy(d / 13, h / 9, 1, 91)); if (luck(i, row, 5) > .1 + crowd) continue; const { at, out: up } = onSide(d, h, 0); if (high(at[0], at[2]) + down < h - 2.5 || !free(stairs, at[0], h, at[2], 2.2) || big.some(q => Math.hypot(q[1] - at[0], q[2] - h, q[3] - at[2]) < (q[0] === 'car' ? 5.6 : 3.4)) || !world.chart && kept.keeps?.(at[0], h, at[2])) continue
      const slope = Math.acos(hold(up[1], 0, 1)) / TAU * 360, k = (slope < 62 ? 0 : 1) * KINDS + Math.floor(luck(i, row, 6) * KINDS), size = .86 + .3 * luck(i, row, 7), turn = Math.atan2(up[0], up[2]); if (across(stairs, [at[0], h, at[2]], turn, size, k) || across(ways, [at[0], h, at[2]], turn, size, k, 0, [1.6])) continue;          // beside the wide way up they may lie close, as long as they leave one's eyes free
      out.push([`pile ${k}`, at[0], h, at[2], turn, size, up])
    } y += 2.5
  }
  laid = { world, out: [...big, ...out] }; return laid.out
}
const row = name => (place, world) => places(world).filter(q => q[0] === name).map(q => q.slice(1, 6))
export const piles = () => [
  ...Array.from({ length: STEEPS.length * KINDS }, (_, i) => i).flatMap(i => [['black', 1500, 72], ['white', 500, 40]].map(([only, triangles, reach]) => [`pile ${i}, ${only}`, [pile({ seed: i + 1, steep: STEEPS[Math.floor(i / KINDS)], only })], 'rock', 0, row(`pile ${i}`), { triangles, reach, room: 0, why: 'Somebody has thrown it away in its ninety-ninth year.' }])),
  ...STEEPS.map((steep, k) => [`gaps ${k}`, [gaps({ steep, seed: k + 1 })], 'rock', 0, (place, world) => places(world).filter(q => q[0].startsWith('pile ') && Math.floor(+q[0].slice(5) / KINDS) === k).map(q => q.slice(1, 6)), { triangles: 110, reach: 46, room: 0, why: 'What lies between the things.' }]),
  ...[0, 1, 2].flatMap(kind => SLOPES.map((slope, i) => [`door on the way ${kind} ${i}`, [layndoor({ kind, slope })], 'rock', 0, doorsteps(kind, i), { triangles: 260, reach: 130, room: 0, why: 'Somebody has laid the way with doors.' }])),
  ...Object.keys(LARGE).map(name => [name, [thing(name)], 'rock', 0, row(name), { triangles: 700, reach: 150, room: 0, why: 'Somebody has thrown it away in its ninety-ninth year.' }]),
]
// #endregion

// #region doors
// The way up is laid with doors. They lie one behind the other, each a little askew, and whoever looks up from below sees a thin pale line that winds around the black hill. Here and there one is missing.
// slope: how many meters it goes up for every meter, because a door lies on the way and is not cut into it.
const SLOPES = [.12, .165, .21]
export const layndoor = ({ kind = 0, slope = .12 } = {}) => cast('layndoor', (k, share) => {
  const near = share > .5, a = [0, slope, 1], f = frame([0, .035, 0], [0, 1, -slope], a), h = { box: (t, p, q) => { const m = p.map((v, i) => (v + q[i]) / 2), s = q.map((v, i) => (v - p[i]) / 2); k.in(t).box(to(f, m), turned(f, [s[0], 0, 0]), turned(f, [0, s[1], 0]), turned(f, [0, 0, s[2]])) } }
  h.box(near && kind === 2 ? G : W, [-.45, -.02, -.94], [.45, .02, .94]); if (!near) return
  if (kind === 0) { for (const x of [-.45, .41]) h.box(B, [x, .012, -.94], [x + .04, .032, .94]); for (const z of [-.94, -.3, .9]) h.box(B, [-.45, .012, z], [.45, .032, z + .04]); for (const x of [-.13, .15]) h.box(B, [x, .012, -.28], [x + .015, .026, .9]); for (const z of [0, .3, .6]) h.box(B, [-.42, .012, z], [.42, .026, z + .015]) }
  else if (kind === 1) { for (const [z0, z1] of [[-.8, -.1], [.08, .8]]) for (const [p, q] of [[[-.33, .018, z0], [.33, .024, z0 + .025]], [[-.33, .018, z1 - .025], [.33, .024, z1]], [[-.33, .018, z0], [-.305, .024, z1]], [[.305, .018, z0], [.33, .024, z1]]]) h.box(B, p, q); h.box(B, [.34, .02, -.03], [.41, .06, .04]) }
  else for (const x of [-.24, 0, .23]) h.box(B, [x, .016, -.94], [x + .02, .024, .94])
}, [[.4, 34]], { keep: true })
const doorsteps = (kind, slope) => () => {
  const out = []; let [x, , z] = onLedge(.03, .52), n = 0; for (let t = .03; t < 2; t += .0008) {
    const p = onLedge(t, .5 + .09 * Math.sin(t * 9.3)), l = Math.hypot(p[0] - x, p[2] - z); if (l < 2.06) continue; const q = onLedge(t + .004, .5 + .09 * Math.sin((t + .004) * 9.3)), s = (q[1] - p[1]) / (Math.hypot(q[0] - p[0], q[2] - p[2]) || 1), k = SLOPES.reduce((b, v, i) => Math.abs(v - s) < Math.abs(SLOPES[b] - s) ? i : b, 0), i = n++; [x, z] = [p[0], p[2]]
    if (s > .235 || luck(i, 3, 31) > .9 || k !== slope || Math.floor(luck(i, 5, 31) * 2.999) !== kind) continue; out.push([p[0], p[1], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]) + .16 * (luck(i, 7, 31) - .5), 1])
  } return out
}
// #endregion

// #region heapstair
const FAR = [[.3, 40], [.1, 110]]
// Whatever was there, laid down as steps: the front of a drawer, a door cut in two, a board. No two are as wide as each other, none lies quite straight, and every ninth has gone. From far away it is one thin line down the hill.
// lift: so much higher than its line, where it lies on a slope and the ground must not cover half of each step.
// blocks(p): would the end of a board at this point push somebody who passes below on another way? Then the board is shorter on this side. A third of it always remains.
export const heapstair = (list, { wide = 1.6, seed = 1, lift = 0, blocks = null } = {}) => cast('heapstair', (k, share) => {
  const line = lineOf(list), L = line.long, rng = random('heapstair' + seed), near = share > .5, w = wide / 2, flat = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l] }
  if (share < .2) { const n = Math.max(1, Math.round(L / 6)); for (let i = 0; i < n; i++) { const a = line.frame(i / n * L), b = line.frame((i + 1) / n * L); k.in(G).quad(add(a.p, a.right, -w), add(b.p, b.right, -w), add(b.p, b.right, w), add(a.p, a.right, w)) } return }
  const high = list.slice(1).reduce((n, p, i) => n + Math.abs(p[1] - list[i][1]), 0), n = Math.max(2, Math.round(Math.max(high / .24, L / .62) / (near ? 1 : 2)))
  for (let i = 0; i < n; i++) {
    const f = line.frame((i + .5) / n * L), a = flat(f.ahead), l = [rng(), rng(), rng(), rng(), rng()]; if (near && i % 9 === 4 && l[4] < .5) continue
    let half = w * (.78 + .34 * l[0]), r, m; const deep = Math.min(.24, L / n / 2 * .98) * (near ? 1 : 1.5), t = (l[1] - .5) * .16, e = a.map((v, q) => (v - f.right[q] * t) * deep); r = [a[2] * -half, (l[2] - .5) * .05, a[0] * half].map((v, q) => v + a[q] * t * half); m = add(add(f.p, f.right, (l[3] - .5) * .2), UP, lift - .03)
    if (near && blocks) { const [lo, hi] = [-1, 1].map(s => { let q = .35; while (q < 1 && !blocks(add(m, r, s * Math.min(1, q + .13)))) q += .13; return Math.min(1, q) }), k = (lo + hi) / 2; if (k < 1) { m = add(m, r, (hi - lo) / 2); r = r.map(v => v * k); half *= k } }
    k.in(l[4] < .5 ? W : l[4] < .82 ? G : D).box(m, r, [0, .028, 0], e); if (!near) continue
    // The front of a drawer has a handle, and a door has panels.
    if (l[0] < .34) k.in(B).box(add(m, UP, .035), f.right.map(v => v * .09), [0, .012, 0], a.map(v => v * .012)); else if (l[0] > .8) for (const s of [-.5, .5]) k.in(B).box(add(add(m, f.right, s * half), UP, .029), f.right.map(v => v * half * .36), [0, .003, 0], a.map(v => v * deep * .6))
    // What it lies on: a crate, or two legs of a table.
    k.in(B); if (l[1] < .5) k.box(add(m, UP, -.24), r.map(v => v * .8), [0, .20, 0], e.map(v => v * .8)); else for (const s of [-1, 1]) k.beam(add(add(m, f.right, s * half * .8), UP, -.7), add(m, f.right, s * half * .8), .07, .07)
  }
}, FAR, { keep: true })
// #endregion
