// Black trees without a leaf, drawn against a pale sky: an old one that bears faces as flowers, and one with a single red persimmon.
// Both of them grow by the same rule. A branch never goes straight on: at every node it turns a little, to the left and to the right in turn, as old plum trees do, and out of the nodes come the next ones, each of them two thirds as thick. So every branch has a place in a plan, and whatever sits on it, a flower, a fruit or somebody, asks the plan.
import { aloft, asks, clamp, mix, part, random } from './core.js'
import { plant, add, unit, cross, golden, TAU } from './undergrowth.js'

// bare: nobody draws a line around the wood, so at night it is gone, and one sees only what hangs in it. white: petals are white in every light (ninetynine.js).
const barked = p => p.marks('plain').tint('ink').shade('ink').tone('bare').sway(.08), white = p => p.marks('plain').tint('foam').shade('foam').tone('white').sway(.08), around = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), q = cross(k, v), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [0, 1, 2].map(i => v[i] * c + q[i] * s + k[i] * d) }

// #region grow
// A tree as a list of branches: { pts, r (at its root), end (at its tip), depth, on: which way it goes at its tip }. depth 0 is the trunk.
// zig: how sharply it turns at a node, up: how much it looks for light, droop: how much its thin ends hang down. fans: how many branches come out of one, for each depth.
export function branches(rng, { height = 9, girth = .42, zig = .42, up = .16, droop = 0, fans = [6, 6, 4], lean = .3, first = .30, spread = 1.05, reach = .62 } = {}) {
  const list = [], grow = (p, d, long, r, depth) => {
    const n = Math.max(2, Math.round(long / (depth ? mix(.62, .34, depth / 3) : .8))), pts = [p], ways = [d]; let side = unit(cross(d, unit([rng(-1, 1), .2, rng(-1, 1)]))); const end = r * (depth ? .30 : .40)
    for (let i = 0; i < n; i++) { const w = zig * rng(.5, 1.3) * (i % 2 ? 1 : -1) * (depth ? 1 : .55), l = long / n * rng(.8, 1.2); d = unit(add(add(d, side, w), [0, 1, 0], up * (depth ? 1 : .8) - droop * (i / n) * (depth > 1 ? 1.6 : .4))); p = add(p, d, l); pts.push(p); ways.push(d); if (rng() < .5) side = around(side, d, rng(.6, 1.6)) }
    list.push({ pts, r, end, depth, on: d }); if (depth >= fans.length) return
    // At its tip every branch parts in two, so that it never ends as a stump. The others come out of its nodes.
    const m = Math.max(1, Math.round(fans[depth] * rng(.75, 1.2))), a0 = rng(TAU); for (let q = -2; q < m; q++) { const t = q < 0 ? 1 : mix(depth ? .24 : first, .92, (q + rng(.1, .9)) / m), i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, at = pts[i].map((v, k) => mix(v, pts[i + 1][k], f)), w = ways[i + 1], x = unit(cross(w, Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), out = around(x, w, a0 + q * golden), a = q < 0 ? rng(.30, .62) : spread * rng(.8, 1.15); grow(at, unit(add(w.map(v => v * Math.cos(a)), out, Math.sin(a))), long * (depth ? reach : .78) * rng(.75, 1.15) * (1 - .30 * t), mix(r, end, t) * (q < 0 ? .92 + .12 * q : rng(.50, .64)), depth + 1) }
  }
  const a = rng(TAU); grow([0, -.12, 0], unit([lean * Math.sin(a), 1, lean * Math.cos(a)]), height * .58, girth, 0); return list
}
// Every branch is a tube with burls at its nodes. The trunk stands on roots that hold on to the ground like fingers.
function wood(bed, list, { roots = 6, girth = .42 } = {}) {
  const { rng, level } = bed, most = Math.max(...list.map(b => b.depth)); bed.dye('ink')
  for (const [k, b] of list.entries()) { if (level > 1 && b.depth === most && (level > 2 || k % 2)) continue; if (level > 2 && b.depth > 1 && k % 2) continue; const n = b.pts.length - 1, pts = level > 1 && b.depth ? [b.pts[0], b.pts[n >> 1], b.pts[n]] : b.pts, m = pts.length - 1, fat = level > 1 && b.depth ? 1.5 : 1; bed.stem(pts, u => fat * mix(b.r, b.end, u) * (1 + (b.depth ? .10 : .16) * Math.cos(u * m * TAU) * (level ? 0 : 1)) * (b.depth || u > .12 ? 1 : 1 + 2.6 * (.12 - u)), { sides: [7, 5, 3, 3][Math.min(3, b.depth)], along: [0, n * .5], cap: false }) }
  if (level < 3) for (let q = 0; q < roots; q++) { const a = (q + rng(-.3, .3)) / roots * TAU, l = girth * rng(2.4, 4.6), b = rng(-.5, .5), P = u => { const t = a + b * u + .25 * Math.sin(5 * u + q), d = girth * .7 + l * u; return [d * Math.sin(t), girth * (.95 * (1 - u) ** 2.4 + .16 * Math.sin(Math.PI * u) - .16 * u), d * Math.cos(t)] }; bed.stem(Array.from({ length: [9, 6, 4][level] }, (_, j) => P(j / ([9, 6, 4][level] - 1))), u => girth * .34 * (1 - .84 * u), { sides: 5, along: [0, 3] }) }
}
// #endregion

// #region faces
// In old books there is a country far in the west where the flowers of a tree are heads. They do not understand what one says to them. They laugh, and those that laugh too much fall.
// This tree gives the places: at the end of a branch opens a wreath of large white petals, and in it a neck may begin. at: where, up: along the neck, out: which way the face looks, size: how high a head is. seats(o, k) is what the maker of heads asks for.
const facial = new Map(), OLD = { fans: [5, 4, 2], zig: .50, up: .15, lean: .40, first: .36, spread: 1.10, reach: .66 }
export function seats(o, k) {
  const key = JSON.stringify(o) + k; if (facial.has(key)) return facial.get(key); const rng = random('faces ' + key), list = branches(rng, { ...OLD, height: o.height, girth: o.girth }), ends = list.filter(b => b.depth > 1).map(b => ({ p: b.pts.at(-1), d: b.on, r: b.end })).filter(e => e.p[1] > 1.9).sort((a, b) => a.p[1] - b.p[1]), open = [], buds = []
  // They want room: two heads are never nearer to each other than two heads and a half.
  for (const e of ends.sort(() => rng() - .5)) { const free = [...open, ...buds].every(q => Math.hypot(...q.at.map((v, i) => v - e.p[i])) > o.size * 2.5); if (!free) continue; const out = unit([e.p[0] + rng(-.8, .8), -.12 - .05 * e.p[1], e.p[2] + rng(-.8, .8)]), up = unit(add(add([0, 1, 0], e.d, .45), out, .22)), place = { at: add(e.p, up, .05), up, out, size: o.size * rng(.88, 1.12), luck: rng(), stem: e.p, r: e.r }; if (open.length < o.faces) open.push(place); else if (buds.length < o.buds) buds.push(place) }
  const plan = { list, open, buds, rng }; facial.set(key, plan); return plan
}
// The wreath stands around the face, a little behind it, as white petals stand around the heart of a daisy.
function wreath(bed, { at, up, out, size, luck }) {
  const n = [8, 7, 6, 4][bed.level], turn = luck * TAU, A = unit(add(out.map(v => v * .92), up, .22)), x = unit(cross(up, A)), y = cross(A, x), heart = add(add(at, up, .46 * size), A, -.20 * size); for (let q = 0; q < n; q++) {
    // One petal: broad and heavy, like that of a magnolia. It bends forward first, and its end turns over.
    const a = turn + q * TAU / n * (1 + .04 * Math.sin(q * 5)), e = add(x.map(v => v * Math.cos(a)), y, Math.sin(a)), s = cross(A, e), l = size * (q % 2 ? .98 : 1.18) * (.92 + .16 * Math.sin(q * 7 + turn)), w = size * .66, m = [6, 4, 3, 2][bed.level], c = bed.level > 1 ? 1 : 2, back = q % 2 ? .05 * size : 0; let was = null; bed.dye('foam')
    for (let j = 0; j <= m; j++) { const u = j / m, p = add(add(heart, e, .16 * size + l * (.96 * u - .10 * u ** 3)), A, l * (.34 * Math.sin(2.3 * u) - .30 * u * u) - back), h = w / 2 * (u < .62 ? mix(.40, 1, Math.sin(Math.PI / 2 * u / .62)) : Math.sqrt(Math.max(0, 1 - ((u - .62) / .40) ** 2))), row = Array.from({ length: c + 1 }, (_, i) => { const t = 2 * i / c - 1; return bed.vertex(add(add(p, s, h * t), A, .18 * h * t * t * (1 - u)), u, i / c) }); if (was) for (let i = 0; i < c; i++) bed.index.push(was[i], row[i], was[i + 1], was[i + 1], row[i], row[i + 1]); was = row }
  }
  if (bed.level < 2) { bed.dye('ink').stem([add(at, up, -.09), add(at, up, .015), add(heart, A, -.05 * size)], u => size * mix(.07, .20, u), { sides: 6 }) }
}
const bud = (bed, { at, up, size, luck }) => { const l = size * mix(.8, 1.15, luck), x = unit(cross(up, [.31, .2, .9])), y = cross(up, x), n = [7, 5, 4, 3][bed.level], rows = bed.level > 1 ? [[0, 0], [.17, .38], [0, 1]] : [[.05, 0], [.15, .16], [.185, .40], [.12, .74], [0, 1]], first = bed.along.length; bed.dye('foam'); rows.forEach(([r, h], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU + 1.3 * h; bed.vertex(add(add(add(at, up, h * l), x, r * l * Math.cos(a)), y, r * l * Math.sin(a)), h, i / n) } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) } if (bed.level < 2) bed.dye('ink').stem([add(at, up, -.06), add(at, up, l * .16)], u => l * mix(.05, .165, u), { sides: 6 }) }
// form: 0 or 1, one of two trees. The wood and the flowers are two surfaces with one plan.
export const facetree = asks('kit.facetree', { height: 9.5, girth: .46, faces: 24, buds: 14, size: .27, fallen: 9, form: 0 }, o => {
  const only = (name, write, look) => { const made = plant(name, 1, o, bed => { bed.steps([.040, .10, .26, .7]); write(bed, bed.level, seats(o, o.form)) }, look); return made }
  return part('facetree').emit(only('facetree wood', (bed, level, { list }) => wood(bed, list, { roots: 7, girth: o.girth }), barked), aloft([[0, 0, 0]])).emit(only('facetree flowers', (bed, level, { open, buds }) => {
    const { rng } = bed; for (const p of open) wreath(bed, p); for (const [q, p] of buds.entries()) if (level < 3 || q % 2) bud(bed, p)
    if (level < 3) for (let q = 0; q < o.fallen; q++) { const a = rng(TAU), r = rng(1.2, 4.6); bed.dye('foam').leaf([r * Math.sin(a), .03, r * Math.cos(a)], rng(TAU), .12, o.size * 1.1, o.size * .55, { bend: .4, fold: .3, belly: .6, blunt: .5, rows: 3 }) }
  }, white), aloft([[0, 0, 0]]))
})
// #endregion

// #region persimmon
// Its leaves have been gone for weeks. One fruit is left, always one: whoever picks the others leaves the last one for the birds, and the birds leave it as well. fruitOf(o, k): where it hangs.
const YARD = { fans: [5, 5, 4], zig: .36, up: .12, droop: .20, lean: .18, first: .34, spread: 1.0, reach: .60 }, yards = new Map()
export function fruitOf(o, k) { const key = JSON.stringify(o) + k; if (!yards.has(key)) { const rng = random('persimmon ' + key), list = branches(rng, { ...YARD, height: o.height, girth: o.girth }), low = list.filter(b => b.depth > 1).map(b => b.pts.at(-1)).filter(p => p[1] > .36 * o.height && p[1] < .62 * o.height).sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); yards.set(key, { list, at: low[Math.floor(low.length * .16)] ?? list.at(-1).pts.at(-1) }) } return yards.get(key) }
export const persimmon = asks('kit.persimmon', { height: 6.8, girth: .23, fruit: .060 }, o => plant('persimmon', 3, o, (bed, k) => {
  bed.steps([.030, .08, .22, .7]); const { list, at: [x, y, z] } = fruitOf(o, k), r = o.fruit * [1, 1, 1.4, 2][bed.level]; wood(bed, list, { roots: 5, girth: o.girth }); bed.dye('ink').stem([[x, y, z], [x, y - r * .8, z]], r * .10, { sides: 3 })
  bed.dye('red').spun([x, y - r * 2.45, z], [[0, 0], [.55, .05], [.95, .42], [1, .86], [.80, 1.32], [.35, 1.55], [0, 1.48]].map(([a, b]) => [a * r, b * r]), { sides: 10 }); if (bed.level < 2) for (let q = 0; q < 4; q++) bed.dye('ink').leaf([x, y - r * .90, z], q * TAU / 4 + .4, .25, r * .95, r * .75, { bend: 1.1, fold: .2, rows: 2 })
}, barked))
// #endregion
export const works = { facetree, persimmon }
