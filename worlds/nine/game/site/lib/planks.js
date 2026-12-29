// The way of planks: boards across, on drums, from the gate of the lift straight over the black water to the stair below the Stem. Lamps stand beside it, and their arms reach over its edge.
//   planks(points, { wide, seed, open })    one field of it, about eight meters long, along points [x, y, z]. y is where the feet are. Whoever is far away sees fewer boards (world-scene.js)
//   lamplane(place, world)                  where the lamps stand: beside every way that is made of planks, eight meters apart (regions/landing.js)
//   floatlamp({ dead, seed })               one of these lamps, on a float of its own. It looks along +z, to the planks
// Feet know it as a deck with its full width (atlas.js, floorsOf). So nothing that is drawn lies more than a hand beside the straight line.
import { part, aloft } from './core.js'
import { Steel, built, lineOf, framesOf, cable, random, UP, add } from './steel.js'
import { Heap, here } from './heap.js'
import { lamppost } from './props.js'

const once = aloft([[0, 0, 0]]), FIELD = 8, FAR = [[.3, 24], [.1, 58]]
void Steel; void once

// #region planks
// A board is as wide as a hand is long, and no two of them have the same length. In every field one is missing or has been replaced with whatever was there. Along both sides runs a pale edge as high as a foot: the lamps find it first, and from the lift it is two lines that lead to the stair.
export const planks = (list, { wide = 3, seed = 1, open = [], first = false } = {}) => part('planks').shape(built('planks', (k, share) => {
  const line = lineOf(list), L = line.long, w = wide / 2, rng = random('planks' + seed), near = share > .5, side = (f, s, up = 0, on = 0) => add(add(add(f.p, f.right, s), UP, up), f.ahead, on), free = (p, r = 0) => open.some(([x, , z, q]) => Math.hypot(p[0] - x, p[2] - z) < q + r)
  // Each field has drifted by a finger to one side, and lies a little askew.
  const drift = rng(-.05, .05), roll = rng(-.011, .011)
  if (near) {
    const step = .285, n = Math.max(2, Math.round(L / step)), gone = first ? 9 : 4 + Math.floor(rng() * (n - 8)), split = first ? 4 : (gone + 7) % n
    for (let i = 0; i < n; i++) {
      if (i === gone) continue; const f = line.frame((i + .5) / n * L), l = rng(), at = drift + rng(-.05, .05), half = w + rng(-.05, .05), tint = i === (gone + 3) % n ? 'dark' : l < .34 ? 'foam' : l < .82 ? 'stone' : 'slate', a = f.ahead.map(v => v * (L / n / 2 - rng(.008, .02))), tip = rng(-.006, .006)
      // One has broken in the middle, and both halves hang down to the water.
      if (i === split) { for (const s of [-1, 1]) { const r = f.right.map(v => v * half * .43); r[1] = s * .10; k.in('foam').box(side(f, s * half * .56, -.11), r, [0, .022, 0], a) } continue }
      const r = f.right.map(v => v * half); r[1] += half * (roll + tip); k.in(tint).box(side(f, at, -.024), r, [0, .024, 0], a)
      // Two nails at each end.
      if (l < .6) for (const s of [-1, 1]) k.in('dark').box(side(f, at + s * (half - .22), .001 + s * half * (roll + tip) * .85), f.right.map(v => v * .022), [0, .003, 0], f.ahead.map(v => v * .022), { open: true })
    }
  } else { const n = Math.max(1, Math.round(L / (share < .2 ? 4 : 1.15))); for (let i = 0; i < n; i++) { const f = line.frame((i + .5) / n * L), l = rng(); k.in(l < .4 ? 'foam' : 'stone').box(side(f, drift, -.026), f.right.map(v => v * w), [0, .026, 0], f.ahead.map(v => v * (L / n / 2 - (share < .2 ? .03 : .045)))) } }
  // The edge on both sides, with a gap where one can go off, and where the next field begins.
  const F = framesOf(line, 1), run = (s, a, b) => { if (b - a > .5) k.in('foam').strip(framesOf(line, 2, { from: a, to: b }), drift + s * (w - .07), .055, .11, .11) }
  for (const s of [-1, 1]) { let from = .14; for (let d = .14; d <= L - .14; d += .25) if (free(side(line.frame(d), s * w), .1)) { run(s, from, d); from = d + .25 } run(s, from, L - .14) }
  // Three beams below the boards, and the drums that carry them. The water stands in the middle of a drum.
  for (const s of near ? [-1, 0, 1] : [-1, 1]) k.in(s ? 'slate' : 'dark').strip(near ? F : [F[0], F.at(-1)], drift + s * (w - .16), -.17, .13, .22)
  const drums = near ? 3 : share < .2 ? 0 : 2; for (let q = 0; q < drums; q++) {
    const f = line.frame((q + .5) / drums * L), R = .40, y = -.68, N = near ? 10 : 6, ring = s => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return side(f, s, y + R * Math.cos(a), R * Math.sin(a)) }), A = ring(-w + .1), B = ring(w - .1); k.in(q === 1 ? 'stone' : 'slate')
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; k.quad(A[i], A[j], B[j], B[i]) } for (const [C, s] of [[A, -1], [B, 1]]) { const m = side(f, s * (w - .1), y); for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = [m, C[i], C[j]].map(p => k.corner(p, .4, .5)); s < 0 ? k.s.index.push(q[0], q[2], q[1]) : k.s.index.push(q[0], q[1], q[2]) } }
    if (near) for (const s of [-.62, .62]) k.in('dark').box(side(f, s * w, y), f.right.map(v => v * .03), [0, R + .02, 0], f.ahead.map(v => v * .10), { open: true })
  }
  // Where two fields meet lies a plate of iron, with a chain on each side of it.
  if (near) { const f = line.frame(0); k.in('slate').box(side(f, 0, .012), f.right.map(v => v * (w - .32)), [0, .012, 0], f.ahead.map(v => v * .24)); k.in('foam'); for (const s of [-1, 0, 1]) for (const e of [-1, 1]) k.box(side(f, s * (w - .5), .026, e * .17), f.right.map(v => v * .03), [0, .006, 0], f.ahead.map(v => v * .03), { open: true }); k.in('stone'); for (const s of [-1, 1]) cable(k, side(f, s * (w - .07), .09, -.18), side(f, s * (w - .07), .09, .18), .07, .016, { pieces: 4 }) }
  // The cable of the lamps lies along the left side, from clip to clip.
  if (share > .2) { k.in('dark').strip(near ? F : [F[0], F.at(-1)], drift - w - .05, -.10, .05, .05); if (near) for (let d = 1; d < L; d += 2) k.in('stone').box(side(line.frame(d), drift - w - .04, -.10), line.frame(d).right.map(v => v * .035), [0, .045, 0], line.frame(d).ahead.map(v => v * .02)) }
}, undefined, FAR)).marks('steel').tint('slate').shade('dark')
// #endregion

// #region lamps
// A pole on a float that is tied to the planks. Its lamp hangs just outside of the edge, lower than the eyes of whoever walks there, so it lights the boards and nobody's face.
export const floatlamp = ({ dead = false, seed = 1 } = {}) => {
  const h = new Heap(), rng = random('float' + seed); h.lathe('steel', [0, -.62, 0], [0, 1, 0], [[0, 0], [0, .30], [.62, .32], [.70, .27], [.70, 0]], 10); for (const y of [-.30, -.06]) h.lathe('dark', [0, y, 0], [0, 1, 0], [[-.02, .31], [-.02, .335], [.03, .335], [.03, .31]], 10)
  for (const x of [-.16, .16]) { h.beam('dark', [x, .02, 0], [x, .02, .6], .05, .07); h.box('worn', [x - .04, -.03, .54], [x + .04, .09, .6]) } if (rng() < .5) h.pipe('dark', [[.2, .08, 0], [.32, -.1, .2], [.18, .02, .55]], .02, 5)
  return part('floatlamp').emit(h.made('float'), here).emit(lamppost({ high: 2.2, arm: .4, dead, seed }), aloft([[0, .08, 0]]))
}
// Beside every way of planks: [name, u, v, turn, { y }], in the measures of the district. The first pair stands at its beginning, and where somebody can go off to the side, there is none.
// Of those on floor 1 three no longer burn.
export const EVERY = 8, DEAD = [[2, -1], [4, 1], [6, -1]]
export function lamplane(place, world) {
  const out = [], turn0 = Math.atan2(...place.out) * 180 / Math.PI
  for (const { points } of world.trails?.all ?? []) for (let i = 0; i < points.length;) {
    if (points[i].bare !== 'planks') { i++; continue } let j = i; while (j + 1 < points.length && points[j + 1].bare === 'planks') j++
    const own = points.slice(i, j + 1); i = j + 1; let gone = 0, next = .4, nth = 0; for (let k = 1; k < own.length; k++) {
      const a = own[k - 1], b = own[k], l = Math.hypot(b.x - a.x, b.z - a.z); if (!l) continue; while (next <= gone + l) {
        const t = (next - gone) / l, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, ax = (b.x - a.x) / l, az = (b.z - a.z) / l, w = (a.wide ?? 3) / 2 + .6
        for (const s of [-1, 1]) { const X = x - s * az * w, Z = z + s * ax * w; const dead = DEAD.some(([n, q]) => n === nth && q === s), face = Math.atan2(x - X, z - Z) * 180 / Math.PI - turn0; if (world.tables.height.at(X, Z) + world.options.water < -.3 || nth === 0) out.push([dead ? 'dead lamp at the planks' : 'lamp at the planks', ...place.local(X, Z), face, { y: Math.max(0, world.tables.height.at(X, Z) + world.options.water) }]) }
        nth++; next += EVERY
      } gone += l
    }
  }
  return out
}
// #endregion
export { FIELD }
