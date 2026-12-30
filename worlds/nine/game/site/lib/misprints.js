// Misprints: what the masons make of what they have seen. A machine that prints lays one layer on the other, and it knows a person only from a distance. So its people have no faces, its chairs come in every size, and its trees have right angles.
//   figure({ tall, hand, … })      somebody of concrete, in layers: a hand in the air, a lamp in the hand, sitting, or with a back on both sides
//   chair(size), door(…)           how large, in meters. rowOf(…) puts them side by side, from a thumb to a house
//   gridtree({ high })             a tree as somebody makes it who knows only right angles
//   coldlift({ number, share })    a print of the visitor's own lift, in its gate, so much of it as is finished
//   smallstem({ high })            the Stem, as a model, with windows no larger than a finger
//   printed(h, kind, field, …)     the layers of any body: field(x, y, z) says how deep inside a point lies
import { part, asks, random, live, aloft } from './core.js'
import { orb } from './shapes.js'
import { Heap, here } from './heap.js'
import { poured } from './giants.js'
import { hold, lerp, TAU } from './earth.js'
import { lump } from './lump.js'
import { tallies } from './lift.js'

const sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU), of = (v, c) => typeof v === 'function' ? v(c) : v

// ---------------------------------------------------------------- layers

// #region outline
// Where a field crosses zero on a level, as closed lines [[x, z], …] with the inside on the left. The field is asked at the corners of small squares, and every square knows from its four corners where the line goes through it.
function outlines(ask, [x0, z0], [x1, z1], cell) {
  const nx = Math.max(2, Math.ceil((x1 - x0) / cell)) + 1, nz = Math.max(2, Math.ceil((z1 - z0) / cell)) + 1, V = new Float32Array(nx * nz), next = new Map(), where = new Map()
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = i && j && i < nx - 1 && j < nz - 1 ? ask(x0 + i * cell, z0 + j * cell) : -1
  const cut = (a, b, edge) => { if (!where.has(edge)) { const p = V[a], q = V[b], t = p / (p - q), [ia, ja, ib, jb] = [a % nx, Math.floor(a / nx), b % nx, Math.floor(b / nx)]; where.set(edge, [x0 + cell * lerp(ia, ib, t), z0 + cell * lerp(ja, jb, t)]) } return edge }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = b + nx, d = a + nx, k = (V[a] > 0 ? 1 : 0) | (V[b] > 0 ? 2 : 0) | (V[c] > 0 ? 4 : 0) | (V[d] > 0 ? 8 : 0); if (!k || k === 15) continue
    const s = () => cut(a, b, 2 * a), e = () => cut(b, c, 2 * b + 1), n = () => cut(d, c, 2 * d), w = () => cut(a, d, 2 * a + 1), go = (p, q) => next.set(p, q)
    if (k === 1) go(s(), w()); else if (k === 2) go(e(), s()); else if (k === 3) go(e(), w()); else if (k === 4) go(n(), e()); else if (k === 5) { go(s(), w()); go(n(), e()) } else if (k === 6) go(n(), s()); else if (k === 7) go(n(), w()); else if (k === 8) go(w(), n()); else if (k === 9) go(s(), n()); else if (k === 10) { go(e(), s()); go(w(), n()) } else if (k === 11) go(e(), n()); else if (k === 12) go(w(), e()); else if (k === 13) go(s(), e()); else if (k === 14) go(w(), s())
  }
  const out = []; while (next.size) { const [first] = next.keys(), line = []; let p = first; while (next.has(p)) { const q = next.get(p); next.delete(p); line.push(where.get(p)); p = q } if (line.length > 2) out.push(line) } return out
}
// The same line with fewer corners: whichever lies nearly on the way between its neighbors is left out.
function simpler(line, most) { const L = [...line]; for (let go = true; go && L.length > 6;) { go = false; let best = -1, far = most; for (let i = 0; i < L.length; i++) { const a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-6, d = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l; if (d < far && l < .34) { far = d; best = i } } if (best >= 0) { L.splice(best, 1); go = true } } return L }
// A flat piece with this outline, as triangles: one ear after the other is cut off.
function ears(P) {
  const I = P.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let sum = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; sum += a[0] * b[1] - b[0] * a[1] } const s = Math.sign(sum) || 1
  for (let guard = 0; I.length > 3 && guard < 900; guard++) { let cut = false; for (let i = 0; i < I.length; i++) { const p = I[(i + I.length - 1) % I.length], q = I[i], r = I[(i + 1) % I.length], [a, b, c] = [P[p], P[q], P[r]]; if (s * area(a, b, c) <= 1e-9) continue; if (I.some(k => k !== p && k !== q && k !== r && s * area(a, b, P[k]) >= 0 && s * area(b, c, P[k]) >= 0 && s * area(c, a, P[k]) >= 0)) continue; out.push([p, q, r]); I.splice(i, 1); cut = true; break } if (!cut) break } if (I.length === 3) out.push([...I]); return s > 0 ? out : out.map(([a, b, c]) => [a, c, b])
}
// #endregion

// #region printed
// A body, laid down in layers. from, to: two corners of the space in which it lies. high: how thick a layer is. No layer lies exactly on the one below it, and a slip moves everything that comes after it: slips [[from which height on, x, z], …].
// upto: a print that is not finished ends here, and its last layer is not closed.
export function printed(h, kind, field, { from, to, high = .07, cell = .045, seed = 1, slips = [], loose = .005, upto = Infinity, fine = .006, only = null }) {
  const rng = random('print' + seed), n = Math.ceil((to[1] - from[1]) / high - 1e-6); let sx = 0, sz = 0
  for (let i = 0; i < n; i++) {
    const y0 = from[1] + i * high, y = y0 + high / 2, y1 = y0 + high; if (y > upto) break; const dx = rng(-loose, loose), dz = rng(-loose, loose), grow = rng(-.4, .6) * loose; for (const [at, a, b] of slips) if (y0 <= at && at < y1) { sx += a; sz += b } if (only && !only(i)) continue
    const ask = (x, z) => field(x - sx, y, z - sz) + grow, lines = outlines(ask, [from[0] - .1 + Math.min(0, sx), from[2] - .1 + Math.min(0, sz)], [to[0] + .1 + Math.max(0, sx), to[2] + .1 + Math.max(0, sz)], cell)
    for (const line of lines) { const L = simpler(line, fine).map(([a, b]) => [a + dx, b + dz]); layer(h, kind, L, y0, y1 - .10 * high, y1); for (const [a, b, c] of ears(L)) h.tri(kind, [L[a][0], y1, L[a][1]], [L[c][0], y1, L[c][1]], [L[b][0], y1, L[b][1]]) }
  } return h
}
// The side of a layer: one band that goes around, and a narrow slant at its upper edge, which catches the light.
function layer(h, kind, L, y0, ym, y1) {
  const s = h.of(kind), n = L.length, put = (y, k) => { const first = s.along.length; for (let i = 0; i <= n; i++) { const [a, b, c] = [L[(i + n - 1) % n], L[i % n], L[(i + 1) % n]], tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1; s.vertex(h.seen([b[0] - k * tz / l, y, b[1] + k * tx / l]), y / 12, i / n * .4) } return first }
  const lo = put(y0, 0), hi = put(ym, 0); (s.twins ??= []).push([lo, lo + n], [hi, hi + n]); for (let i = 0; i < n; i++) { s.index.push(lo + i, hi + i, lo + i + 1, lo + i + 1, hi + i, hi + i + 1) } void y1
}
// #endregion

// ---------------------------------------------------------------- people

// #region people
// A person, as the masons remember one: some twenty rounded bars that flow into each other, [from, to, how thick at both ends]. All for somebody of 1.8 meters.
// hand: 'up' (one hand in the air), 'lamp' (holds a lamp out before itself), 'both', 'out'. arm: how tall the one was whose arm this is. A figure that has grown for years has still the arm of a child.
const bars = ({ tall, hand, sit, backs, coat, arm }) => {
  const k = tall / 1.8, small = hold((1.45 - tall) / .5), head = lerp(1, 1.26, small), out = [], put = (a, b, r0, r1 = r0) => out.push([a.map(v => v * k), b.map(v => v * k), r0 * k, r1 * k]), hip = sit ? .52 : .94, up = hip - .94
  for (const s of [-1, 1]) if (sit) { put([.1 * s, .54, -.02], [.12 * s, .52, .44], .085, .066); put([.12 * s, .52, .44], [.12 * s, .09, .42], .062, .042); put([.12 * s, .045, .40], [.135 * s, .04, .57], .044, .036) } else if (coat) { put([.08 * s, .42, 0], [.09 * s, .08, -.01], .062, .048); put([.09 * s, .045, -.03], [.10 * s, .04, backs ? .03 : .14], .046, .038) } else { put([.095 * s, .92, 0], [.115 * s, .5, .025], .088, .060); put([.115 * s, .5, .025], [.12 * s, .09, -.02], .060, .040); put([.12 * s, .045, -.04], [.14 * s, .04, backs ? .03 : .15], .046, .036) }
  if (coat && !sit) for (const s of [-1, 1]) { put([.10 * s, .46, 0], [.055 * s, 1.12, 0], .125, .105); put([0, .47, .02 * s], [0, 1.0, .01 * s], .14, .11) }
  for (const s of [-1, 1]) { put([.07 * s, hip + .01, 0], [.05 * s, 1.16 + up, 0], .105, .092); put([.05 * s, 1.16 + up, 0], [.082 * s, 1.38 + up, -.01], .092, .108) } put([-.15, 1.44 + up, -.012], [.15, 1.44 + up, -.012], .066); put([0, 1.46 + up, -.01], [0, 1.60 + up, .012], .052, .046); put([0, 1.665 + up, .018], [0, 1.665 + .07 * head + up, .008], .080 * head, .092 * head)
  const a = (arm ?? tall) / tall, S = s => [.2 * s, 1.435 + up, -.01], limb = (s, e, w, f) => { const p = S(s), at = q => p.map((v, i) => v + (q[i] - v) * a), w0 = lerp(1, a, .6); put(p, at(e), .052 * w0, .040 * w0); put(at(e), at(w), .040 * w0, .030 * w0); put(at(w), at(f), .036 * w0, .040 * w0) }
  for (const s of [-1, 1]) if (hand === 'both' || hand === 'up' && s > 0) limb(s, [.33 * s, 1.67 + up, .02], [.29 * s, 1.95 + up, .05], [.285 * s, 2.06 + up, .07]); else if (hand === 'lamp' && s > 0) limb(s, [.27 * s, 1.17 + up, .04], [.21 * s, 1.24 + up, .32], [.20 * s, 1.26 + up, .41]); else if (hand === 'out') limb(s, [.44 * s, 1.32 + up, .05], [.68 * s, 1.24 + up, .13], [.78 * s, 1.22 + up, .16]); else if (sit) limb(s, [.26 * s, 1.14 + up, .02], [.19 * s, .97 + up, .26], [.16 * s, .95 + up, .36]); else limb(s, [.262 * s, 1.13 + up, -.03], [.275 * s, .87 + up, .03], [.27 * s, .77 + up, .05])
  return out
}
// How deep a point lies inside of a body of such bars. What touches grows together.
const bodyOf = list => { const soft = .035; return (x, y, z) => { let d = 9; for (const [a, b, r0, r1] of list) { const by = b[1] - a[1], lo = Math.min(a[1], b[1]) - Math.max(r0, r1) - .06, hi = Math.max(a[1], b[1]) + Math.max(r0, r1) + .06; if (y < lo || y > hi) continue; const bx = b[0] - a[0], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = hold((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-9)), e = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(r0, r1, t), q = hold(.5 + .5 * (d - e) / soft); d = lerp(d, e, q) - soft * q * (1 - q) } return -d } }
export const reachOf = ({ tall = 1.8, hand = null }) => tall * (hand === 'up' || hand === 'both' ? 1.17 : 1)          // how high such a figure is
const DAMP = { stone: { grain: .5 }, 'print damp': { marks: 'stone', tint: 'slate', shade: 'far', wear: .2 } }
// A finished one has a smooth skin. If something has slipped while it was printed, everything above that height stands a little to the side. upto: it ends there, and nobody has gone on.
function figureSkin({ tall = 1.8, seed = 1, slip = 0, upto = 1, base = true, ...how }) {
  const list = bars({ tall, ...how }), k = tall / 1.8, rng = random('figure' + seed), soft = .05 * k, top = Math.max(...list.map(([a, b, r, q]) => Math.max(a[1], b[1]) + Math.max(r, q))), foot = base ? .035 : 0, cell = Math.max(.03, .052 * k ** .7), body = (dx = 0, dz = 0) => list.map(([a, b, r, q]) => lump([[a[0] + dx, a[1] + foot, a[2] + dz], [b[0] + dx, b[1] + foot, b[2] + dz]], u => lerp(r, q, u))).reduce((p, q) => p.add(q, { soft })), half = (y, s) => lump(({ at }) => s * (y + foot - at.y)), cut = top * slip, dx = rng(.055, .085) * k * (seed % 2 ? 1 : -1)
  const whole = !slip ? body() : body().inside(half(cut, 1)).add(body(dx, rng(-.03, .03) * k).inside(half(cut, -1)), { soft: 0 }), made = (upto < 1 ? whole.inside(half(top * upto, 1)) : whole).cell(cell), all = part('figure').emit(part('stone').marks('stone').tint('stone').shade('slate').grain(.6).shape(made), here), h = new Heap()
  if (base) h.lathe('stone', [0, 0, 0], [0, 1, 0], [[0, .16 + .07 * k], [foot * .8, .16 + .07 * k], [foot, .15 + .07 * k], [foot, 0]], 18); if (how.hand === 'lamp') h.lathe('dark', [.20 * k, 1.29 * k + foot, .40 * k], [0, 0, 1], [[0, 0], [0, .03], [.09, .034], [.10, .05], [.15, .056], [.15, .045]], 10); return h.sheets.size ? all.emit(h.made('base'), here) : all
}
// slice: [which one, of how many]: only this piece of it, for whoever shows how it grows. Some pieces can be empty (bare), because the last one ends above the head.
export const bare = h => ![...h.sheets.values()].some(q => q.index.length)
export function figureHeap({ tall = 1.8, hand = null, sit = false, backs = false, coat = false, arm = null, damp = false, seed = 1, slip = 0, upto = 1, base = true, slice = null }) {
  const list = bars({ tall, hand, sit, backs, coat, arm }), top = Math.max(...list.map(([a, b, r, q]) => Math.max(a[1], b[1]) + Math.max(r, q))), wide = Math.max(...list.map(([a, b, r, q]) => Math.max(Math.abs(a[0]), Math.abs(b[0])) + Math.max(r, q))) + .03, deep = Math.max(...list.map(([a, b, r, q]) => Math.max(Math.abs(a[2]), Math.abs(b[2])) + Math.max(r, q))) + .03, k = tall / 1.8
  const h = new Heap(), rng = random('figure' + seed), high = Math.max(.05, .085 * Math.sqrt(k)), foot = base ? .035 : 0, field = bodyOf(list), kind = damp ? 'print damp' : 'stone', n = Math.ceil(top / high - 1e-6), only = slice && (i => Math.floor(i * slice[1] / n) === slice[0])
  h.at({ at: [0, foot, 0] }, h => printed(h, kind, field, { from: [-wide, 0, -deep], to: [wide, top, deep], high, cell: Math.max(.026, .042 * Math.sqrt(k)), seed, loose: .002 + .001 * k, upto: top * upto, only, slips: slip ? [[top * slip, rng(.05, .09) * k * (seed % 2 ? 1 : -1), rng(-.03, .03) * k]] : [] }))
  if (base && !(slice?.[0] > 0)) h.lathe(kind, [0, 0, 0], [0, 1, 0], [[0, .16 + .07 * k], [foot * .8, .16 + .07 * k], [foot, .15 + .07 * k], [foot, 0]], 18); if (hand === 'lamp' && !slice) h.at({ at: [.205 * k, 1.27 * k + foot, .47 * k] }, h => { h.lathe('dark', [0, .02, -.05], [0, 0, 1], [[0, 0], [0, .03], [.09, .034], [.10, .05], [.15, .056], [.15, .045]], 10) }); return h
}
// damp: it was printed a moment ago, so it is darker, and its last layers are darkest. slip: at which share of its height something has gone wrong. lit: how bright its lamp is, a number or a function of { t }. base: it stands on a plate.
export const figure = asks('misprints.figure', { tall: 1.8, hand: null, sit: false, backs: false, coat: false, arm: null, damp: false, seed: 1, slip: 0, upto: 1, lit: null, base: true }, ({ tall, hand, sit, backs, coat, arm, damp, seed, slip, upto, lit, base }) => {
  const key = ['figure', tall, hand, sit, backs, coat, arm, damp, seed, slip, upto, base].join(' '), k = tall / 1.8, made = poured(key, 3000, () => damp ? figureHeap({ tall, hand, sit, backs, coat, arm, damp, seed, slip, upto, base }).made('figure', DAMP) : figureSkin({ tall, hand, sit, backs, coat, arm, seed, slip, upto, base })), all = part('figure').emit(made, here)
  return hand === 'lamp' && lit !== null ? all.emit(part('lamp').shape(orb({ size: .085, detail: 1 })).tint('sun').shade('sun').glow(typeof lit === 'function' ? live(c => of(lit, c)) : lit), aloft([[.205 * k, 1.29 * k + .035, .575 * k]])) : all
})
// #endregion

// ---------------------------------------------------------------- things of every size

// #region sizes
// A chair whose seat is at 26% of the height of whoever shall sit on it. size: how high its back is, in meters. All its measures grow with it, but the blocks out of which it is made do not.
export const chair = asks('misprints.chair', { size: .9, seed: 1 }, ({ size: s, seed }) => poured(`chair ${s} ${seed}`, 1500, () => { const h = new Heap(); chairInto(h, s, seed); return h.made('chair', { stone: { grain: s > 4 ? 1 : .6 } }) }))
export function chairInto(h, s, seed = 1) {
  const w = .47 * s, d = .46 * s, seat = .5 * s, t = .055 * s, rng = random('chair' + seed), layers = Math.max(1, Math.min(9, Math.round(s / 1.1))), post = (x, z, y0, y1) => { for (let i = 0; i < layers; i++) { const a = lerp(y0, y1, i / layers), b = lerp(y0, y1, (i + 1) / layers), q = s > 2 ? rng(-.012, .012) * Math.min(3, s) : 0; h.box('stone', [x - t / 2 + q, a, z - t / 2 + q], [x + t / 2 + q, b, z + t / 2 + q], i ? 'd' : '') } }
  for (const x of [-1, 1]) { post(x * (w - t) / 2, (d - t) / 2, 0, seat - .06 * s); post(x * (w - t) / 2, -(d - t) / 2, 0, seat - .06 * s); post(x * (w - t) / 2, -(d - t) / 2, seat, s) }
  h.box('stone', [-w / 2, seat - .06 * s, -d / 2], [w / 2, seat, d / 2]); h.box('stone', [-w / 2 + t, .70 * s, -d / 2 + .1 * t], [w / 2 - t, .82 * s, -d / 2 + .8 * t]); h.box('stone', [-w / 2 + t, .88 * s, -d / 2 + .1 * t], [w / 2 - t, .98 * s, -d / 2 + .8 * t]); for (const x of [-1, 1]) h.box('stone', [x * (w - t) / 2 - .3 * t, .22 * s, -d / 2 + t], [x * (w - t) / 2 + .3 * t, .22 * s + .7 * t, d / 2 - t]); h.box('stone', [-w / 2 + t, .22 * s, -.3 * t], [w / 2 - t, .22 * s + .7 * t, .3 * t]); return h
}
// A door of concrete in its frame, so high. open: how far, in degrees. It has a handle at a third of its height, whoever is to reach it.
export const colddoor = asks('misprints.colddoor', { size: 2, open: 0, seed: 1 }, ({ size: s, open, seed }) => poured(`cold door ${s} ${open}`, 420, () => { const h = new Heap(); doorInto(h, s, open, seed); return h.made('door', { stone: { grain: .7 } }) }))
export function doorInto(h, s, open = 0) {
  const w = .46 * s, f = .06 * s, t = .05 * s; h.box('stone', [-w / 2 - f, 0, -t], [-w / 2, s, t]); h.box('stone', [w / 2, 0, -t], [w / 2 + f, s, t]); h.box('stone', [-w / 2 - f, s, -t], [w / 2 + f, s + f, t]); h.box('stone', [-w / 2 - f, -.03 * s, -t * 1.6], [w / 2 + f, .012 * s, t * 1.6])
  h.at({ at: [-w / 2, 0, 0], turn: -open }, h => { h.box('stone', [.01 * s, .015 * s, -.32 * t], [w - .01 * s, s * .99, .32 * t]); for (const [a, b] of [[.08, .44], [.52, .92]]) h.box('stone', [.17 * w, a * s, .32 * t], [.83 * w, b * s, .55 * t], 'b'); h.box('stone', [.86 * w, .46 * s, .32 * t], [.94 * w, .48 * s, .95 * t], 'b'); h.box('stone', [.74 * w, .463 * s, .75 * t], [.94 * w, .477 * s, .95 * t]) }); return h
}
// Things side by side, each one larger than the one before it: where they stand along x, for sizes from a to b. gone: which of them is missing. Whoever wants gaps of his own hands over gap(size).
export const rowOf = (n, a, b, { gap = s => .35 + .42 * s, gone = -1 } = {}) => { let x = 0; const out = []; for (let i = 0; i < n; i++) { const size = a * (b / a) ** (i / (n - 1)), half = gap(size); x += half; if (i !== gone) out.push({ i, size, x }); x += half } return out }
// #endregion

// #region gridtree
// A tree, from somebody who has seen one from far away and knows only right angles. Its branches turn by a quarter, and its leaves are plates.
export const gridtree = asks('misprints.gridtree', { high: 7, seed: 1 }, ({ high, seed }) => poured(`grid tree ${high} ${seed}`, 2600, () => {
  const h = new Heap(), rng = random('gridtree' + seed), leaf = (x, y, z, s) => { const a = Math.round(rng(.5, 1.3) * s * 4) / 8, b = Math.round(rng(.5, 1.2) * s * 4) / 8, t = .09; h.box('stone', [x - a, y, z - b], [x + a, y + t, z + b]); if (rng() < .5) h.box('stone', [x - a * .6, y + t, z - b * .6], [x + a * .7, y + 2 * t, z + b * .5], 'd') }
  const grow = (x, y, z, w, way, l, deep) => { const [dx, dy, dz] = way, n = Math.max(1, Math.round(l / .5)), X = x + dx * n * .5, Y = y + dy * n * .5, Z = z + dz * n * .5, q = w / 2; h.box('stone', [Math.min(x, X) - (dx ? 0 : q), Math.min(y, Y) - (dy ? 0 : q), Math.min(z, Z) - (dz ? 0 : q)].map((v, i) => v - ([dx, dy, dz][i] ? q : 0)), [Math.max(x, X) + (dx ? 0 : q), Math.max(y, Y) + (dy ? 0 : q), Math.max(z, Z) + (dz ? 0 : q)].map((v, i) => v + ([dx, dy, dz][i] ? q : 0)))
    if (deep <= 0 || w < .09) { leaf(X, Y + (dy ? .1 : .05), Z, 1.4); return } const ways = dy ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].sort(() => rng() - .5).slice(0, deep > 2 ? 3 : 2) : [[0, 1, 0], ...(rng() < .5 ? [[dz, 0, dx]] : [[-dz, 0, -dx]])]; for (const d of ways) grow(X, Y, Z, w * .68, d, l * rng(.42, .72), deep - 1); if (dy && deep > 1) grow(X, Y, Z, w * .74, [0, 1, 0], l * rng(.45, .7), deep - 1) }
  h.box('stone', [-.75, 0, -.75], [.75, .25, .75]); grow(0, .1, 0, .075 * high, [0, 1, 0], .42 * high, 4); return h.made('gridtree', { stone: { grain: .6 } })
}))
// #endregion

// ---------------------------------------------------------------- what they have made of the lift

// #region coldlift
// A stack of layers with a rectangular outline: [x0, z0, x1, z1] from y0 to y1. No layer lies exactly on the one below it.
const stack = (h, kind, [x0, z0, x1, z1], y0, y1, rng, step = .25, loose = .014) => { const n = Math.max(1, Math.round((y1 - y0) / step)); for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n), p = rng(-loose, loose), q = rng(-loose, loose); h.box(kind, [x0 + p, a, z0 + q], [x1 + p, b, z1 + q], i ? 'd' : '') } }
// The pylons of its gate: where they stand, and how high the finished part of them is.
export const COLD = { pylon: [4.5, -2.2, 7, 2.2], from: 5.2, step: .4, more: 9, figure: [.9, 0, -2.2] }
export const pylonlayer = side => { const h = new Heap(), [x0, z0, x1, z1] = COLD.pylon, s = side; h.box('print damp', [Math.min(s * x0, s * x1), 0, z0], [Math.max(s * x0, s * x1), COLD.step - .03, z1]); h.box('stain', [Math.min(s * x0, s * x1) + .05, COLD.step - .03, z0 + .05], [Math.max(s * x0, s * x1) - .05, COLD.step, z1 - .05], 'ud'); return h }
// The visitor's own lift, once more, out of concrete. Whoever made it has seen it from outside, and for a moment from inside. So everything is there and nothing moves: the gate that folds, the panel, a stool and a cup, and as many strokes as on the wall of the real one. number: the number of the floor.
export const coldlift = asks('misprints.coldlift', { number: '1', seed: 1 }, ({ number, seed }) => poured(`cold lift ${number}`, 7000, () => {
  const h = new Heap(), rng = random('coldlift' + seed), W = 3, D = 3.5, S = 'stone', P = 'print damp'; h.box(S, [-7.6, -.6, -5], [7.6, .02, 4.6]); h.box(S, [-W, .02, -D], [W, .12, D + .1]); h.at({ at: [0, .1, 0] }, h => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) stack(h, S, [x * 2.88 - .15, z * 3.38 - .15, x * 2.88 + .15, z * 3.38 + .15], 0, x < 0 ? 3.6 : 3.1, rng); for (const z of [-1.75, 0, 1.75]) for (const x of [-1, 1]) stack(h, S, [x * 2.92 - .1, z - .1, x * 2.92 + .1, z + .1], 0, 2.9, rng)
    stack(h, S, [-3, -3.4, -2.82, 3.4], 0, 2.75, rng); stack(h, S, [2.84, -3.4, 3, 3.4], 0, 1.05, rng); for (let i = 0; i < 15; i++) if (i !== 5) stack(h, S, [2.86, -3.05 + .43 * i, 2.98, -2.93 + .43 * i], 1.05, 2.9 - .2 * (i % 3), rng, .3, .02); stack(h, S, [-2.9, -3.5, 2.9, -3.34], 0, .7, rng); for (let i = 0; i < 12; i++) stack(h, S, [-2.65 + .47 * i, -3.48, -2.51 + .47 * i, -3.36], .7, 2.9 - .25 * (i % 2), rng, .3, .02); stack(h, P, [-3, -3.5, 3, -3.3], 2.9, 3.15, rng); stack(h, P, [-3.02, -3.3, -2.78, 3.4], 2.75, 3.25, rng)
    // The gate that folds has become a block with grooves, and the panel has all its buttons, also the one that is missing.
    for (let i = 0; i < 7; i++) stack(h, S, [-2.74 + .135 * i, 3.34 + .05 * (i % 2), -2.62 + .135 * i, 3.46 + .05 * (i % 2)], 0, 2.7, rng, .3, .008); stack(h, S, [2.35, 3.14, 2.89, 3.34], 0, 2.2, rng, .22, .006); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) h.box(S, [2.49 + .13 * j, 1.05 + .083 * i, 3.115], [2.55 + .13 * j, 1.10 + .083 * i, 3.145], 'f')
    // A stool with a seat that is as thick as it is high, a cup without a hollow, a blanket like a slab.
    h.lathe(S, [-2.05, 0, .5], [0, 1, 0], [[0, .15], [.3, .15], [.3, .19], [.5, .19], [.5, 0]], 12); h.lathe(S, [-1.62, 0, .98], [0, 1, 0], [[0, .045], [.1, .05], [.1, 0]], 9); h.box(S, [-1.57, .03, .96], [-1.53, .08, 1.0]); h.box(S, [-2.86, 0, -3.15], [-2.08, .14, -1.55]); for (let i = 0; i < 18; i++) h.box(S, [-2.6 + .302 * i, 1.4, -3.36], [-2.56 + .302 * i, 1.46, -3.26]); h.box(S, [2.26, .42, -3.36], [2.3, .48, -3.26])
    h.at({ at: [-2.80, 0, 0] }, h => tallies(h, Math.min(900, Number(number) || 1), -2.9, 1.2, 2.2, seed, 'stain'))
    h.lathe(S, [.35, 3.2, .1], [0, -1, 0], [[0, .05], [.35, .05], [.4, .22], [.52, .24], [.6, .12], [.68, 0]], 12); h.box(S, [-W, 3.1, -.1], [W, 3.3, .3]) })
  // The gate around it, as far as it is finished.
  const [x0, z0, x1, z1] = COLD.pylon; for (const s of [-1, 1]) { const at = (a, b, c, d) => s > 0 ? [a, b, c, d] : [-c, b, -a, d]; h.box(S, [s > 0 ? x0 - .4 : -x1 - .4, -.4, z0 - .5], [s > 0 ? x1 + .4 : -x0 + .4, .3, z1 + .5]); stack(h, S, at(x0, z0, x1, z1), .3, COLD.from, rng, .4, .03); for (let i = 0; i < 4; i++) { const y = .9 + 1.1 * i; h.box('stain', [Math.min(s * (x0 + .3), s * (x1 - .3)), y, z1 + .02], [Math.max(s * (x0 + .3), s * (x1 - .3)), y + .5, z1 + .045], 'b') } } h.digits('stain', number, [0, .4, 4.62], [1, 0, 0], [0, 1, 0], .01, true)
  return h.made('coldlift', { ...DAMP, stain: { tint: 'stain', shade: 'far' } })
}))
// #endregion

// #region smallstem
// The Stem, as somebody makes it who has looked at it every day. It is right, except that its street goes up on the wrong side.
export const smallstem = asks('misprints.smallstem', { high: 7, seed: 1 }, ({ high: H, seed }) => poured(`small stem ${H}`, 6000, () => {
  const h = new Heap(), rng = random('smallstem' + seed), n = Math.round(H / .19), R = .205 * H; h.box('stone', [-R * 1.7, -.4, -R * 1.7], [R * 1.7, .28, R * 1.7]); h.box('stone', [-R * 1.5, .28, -R * 1.5], [R * 1.5, .4, R * 1.5])
  for (let i = 0; i < n; i++) { const u = i / n, r = R * (1.22 - .5 * u + .06 * Math.sin(u * 9)), y = .4 + i * (H - .4) / n, d = (H - .4) / n, a = -34 * i, m = 16; h.lathe('stone', [0, y, 0], [0, 1, 0], [[0, r], [d * .82, r], [d * .82, r * 1.02], [d, r * 1.02], [d, 0]], m, { from: rng(0, 6) }); h.at({ turn: a }, h => h.box('stone', [-.2 * R, y + .2 * d, r * .9], [.2 * R, y + d * .9, r * 1.2])); for (let k = 0; k < m; k++) if (rng() < .5) { const q = 360 * (k + .5) / m + 3, s = r * Math.cos(Math.PI / m) + .004; h.at({ turn: q }, h => h.box('stain', [-.10 * R, y + .22 * d, s - .02], [.06 * R, y + .62 * d, s + .003], 'b')) } }
  return h.made('smallstem', { stone: { grain: .6 }, stain: { tint: 'under', shade: 'ink' } })
}))
// #endregion

// #region lonewindow
// A window that stands by itself, and what one sees in it is not here: a hill, a tree with round leaves, and something round that glows. All of it is only as deep as a hand, and drawn so that it looks far away.
export const lonewindow = asks('misprints.lonewindow', { seed: 1 }, ({ seed }) => {
  const W = .72, H0 = .86, H1 = 2.5, deep = .34, made = poured('lone window', 1600, () => {
    const h = new Heap(), rng = random('lonewindow' + seed), f = .16; h.box('stone', [-W - f - .25, 0, -.5], [W + f + .25, .12, .4]); h.box('stone', [-W - f, .12, -.42], [-W, H1 + f, .1]); h.box('stone', [W, .12, -.42], [W + f, H1 + f, .1]); h.box('stone', [-W, H1, -.42], [W, H1 + f, .1]); h.box('stone', [-W - .2, H0 - .13, -.42], [W + .2, H0, .26]); h.box('stone', [-W, .12, -.42], [W, H0 - .13, .04]); h.box('stone', [-W, H0, -.42], [W, H1, -deep], 'lrudb')
    for (const x of [0]) h.box('stone', [x - .025, H0, -.02], [x + .025, H1, .04]); h.box('stone', [-W, 1.86, -.02], [W, 1.91, .04])
    // Three hills, one behind the other, each a slice with a round edge. The farther away one is, the lighter it is, as nobody here has ever seen it.
    const hill = (kind, z, low, high, wave, off) => { const n = 18, y = x => low + high * (.5 + .5 * Math.sin(x * wave + off)); for (let i = 0; i < n; i++) { const a = lerp(-W, W, i / n), b = lerp(-W, W, (i + 1) / n); h.quad(kind, [a, H0, z], [b, H0, z], [b, y(b), z], [a, y(a), z]); h.quad(kind, [a, y(a), z], [b, y(b), z], [b, y(b) - .01, z - .06], [a, y(a) - .01, z - .06]) } }; hill('far', -.30, 1.36, .20, 3.1, .4); hill('mid', -.20, 1.16, .22, 2.4, 2.6); hill('near', -.10, .98, .20, 1.9, 5.2)
    h.beam('near', [.34, 1.02, -.12], [.35, 1.42, -.13], .022); for (let i = 0; i < 9; i++) { const a = i * 137.5, r = .13 * Math.sqrt(i / 9); h.lathe('mid', [.35 + r * sin(a), 1.50 + .8 * r * cos(a), -.135], [0, 0, 1], [[0, .05 * rng(.7, 1.2)], [.02, .03], [.025, 0]], 8) } for (let i = 0; i < 6; i++) h.lathe('worn', [-.5 + .2 * i + rng(-.04, .04), 2.0 + .16 * Math.sin(i * 2), -.325], [0, 0, 1], [[0, .10 * rng(.6, 1.1)], [.006, 0]], 9)
    return h.made('window', { stone: { grain: .7 }, far: { marks: 'plain', tint: 'stone', shade: 'slate' }, mid: { marks: 'plain', tint: 'wood', shade: 'stain' }, near: { marks: 'plain', tint: 'stain', shade: 'far' } })
  }), sun = poured('lone sun', 40, () => { const h = new Heap(); h.lathe('light', [-.26, 1.74, -.318], [0, 0, 1], [[0, .105], [.008, .095], [.01, 0]], 18); return h.made('sun', { light: { marks: 'plain', tint: 'sun', shade: 'sun', glow: .8 } }) }); return part('lonewindow').emit(made, here).emit(sun, here)
})
// #endregion
