// The lift with which one arrives, and the gate in which it stands. It is as large as a room: six meters wide, seven deep. Somebody has waited in it for a very long time, and has counted.
// Its floor is at height 0, its open side looks along z.
//   cage({ lamp, gate, shake })   the cage alone, as a part that somebody can move: when one arrives, it comes down. lamp: how bright its light is (0…1), gate: how far the folding gate is closed (0 open, 1 closed), shake: how much the lamp swings. Each may be a number or a function of the moment { t }
//   gateway({ number })           the steel gate around it, 14 meters wide and 17 high, with the winch, and with the rails that go up into the dark
//   shaft({ high, seed })         what passes by outside while it comes down: a piece of the shaft, so high, that fits onto the next one
//   liftAt(w, world)              all of it, for the world (world-scene.js). When the visitor has gone some twenty steps, its light goes out, and stays out
import { part, asks, random, live, aloft } from './core.js'
import { orb } from './shapes.js'
import { Heap, here } from './heap.js'
import { cast } from './cast.js'
import * as kit from './kit.js'

const TAU = 2 * Math.PI, sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU), lerp = (a, b, t) => a + (b - a) * t, hold = v => Math.max(0, Math.min(1, v)), of = (v, c) => typeof v === 'function' ? v(c) : v
export const LIFT = { wide: 6, deep: 7, high: 4.5, inner: 9, gate: [14, 17], lamp: [.35, 3.05, .1], panel: [2.62, 1.5, 3.24], stool: [-2.05, .03, .5], steps: 20 }          // lamp: where its light hangs. steps: after so many steps it goes out
export const poured = (name, made, triangles) => part(name).shape(cast(made, { triangles }))

// #region tallies
// The number of the floor, counted out by hand: four strokes, and one across. Somebody has made one stroke for every floor that went by, on the wall x = 0, seen from +x, from z0 to z1. Around the first one is a ring. The first ones are large. From two hundred on they get small, and when the wall is full it is full.
const MOST = 2500
// kind: what they are made of. In the copy of the lift they are grooves in concrete (misprints.js).
export function tallies(h, n, z0, z1, top, seed = 1, kind = 'worn') {
  const rng = random('tallies' + seed), put = (z, y, dz, dy, w = .009) => { const l = Math.hypot(dz, dy) || 1, a = -dy / l * w / 2, b = dz / l * w / 2, x = .002; h.quad(kind, [x, y - b, z - a], [x, y + b, z + a], [x, y + dy + b, z + dz + a], [x, y + dy - b, z + dz - a]) }
  scratch(h, Array.from({ length: 13 }, (_, i) => [z0 + .052 * sin(31 * i) * (1 + .1 * Math.sin(i)), top - .085 + .125 * cos(31 * i)]), .010, kind)
  let z = z0, y = top, k = 0; const all = Math.min(n, MOST)
  while (k < all) {
    const old = hold(k / 200), small = k >= 200, size = small ? .072 : lerp(.17, .105, old), step = small ? .0165 : lerp(.034, .025, old), s = size * rng(.88, 1.1)
    for (let i = 0; i < 4 && k < all; i++, k++) put(z + i * step + rng(-.1, .1) * step, y + rng(-.05, .05) * size, rng(-.06, .06) * size - .1 * size * old, -s * rng(.9, 1.08), small ? .006 : .009); if (k < all) { k++; put(z - step * .8, y - s * rng(.72, .9), step * 4.8, s * rng(.55, .75), small ? .006 : .009) }
    z += step * 5.6 + rng(.3, 1.2) * step; if (z > z1 - step * 5) { z = z0 + rng(0, .06); y -= size * (small ? 1.42 : 1.36) }
  }
}
// A line that somebody has scratched into the wall x = 0, along some points [z, y].
function scratch(h, list, w = .011, kind = 'worn') { for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, p = -dy / l * w / 2, q = dz / l * w / 2; h.quad(kind, [.002, a[1] - q, a[0] - p], [.002, a[1] + q, a[0] + p], [.002, b[1] + q, b[0] + p], [.002, b[1] - q, b[0] - p]) } }
// Somebody small, no higher than a hand is long, at the height of a hip. One arm reaches up to the side, and nobody is at the end of it. No line of it is closed.
const child = (h, z, y) => { const put = (...list) => scratch(h, list.map(([a, b]) => [z + a, y + b]), .009); put([.012, .163], [-.006, .170], [-.026, .186], [-.022, .212], [.0, .224], [.022, .214], [.028, .190], [.020, .172]); put([.002, .160], [-.002, .115], [.0, .074]); put([.0, .074], [-.022, .036], [-.030, .0], [-.044, -.002]); put([.0, .074], [.020, .034], [.024, -.002], [.037, -.003]); put([.0, .140], [-.026, .110], [-.030, .082]); put([.0, .140], [.040, .165], [.082, .204]); put([-.12, -.012], [-.05, -.006], [.03, -.010], [.12, -.004]) }
// Something round and heavy has stood here, on the floor in a corner, and somebody has turned it before he lifted it up again: a circle as large as a plate, down to the bare iron.
const scraped = (h, x, z, r, rng) => {
  const y = .0268, P = (a, k) => [x + k * sin(a), y, z + k * cos(a)]; for (let i = 0; i < 24; i++) h.tri('bare', [x, y - .0004, z], P(15 * i, r), P(15 * i + 15, r))
  for (let i = 0; i < 46; i++) { const k = r * Math.sqrt(rng(.03, 1.02)), a = rng(360), l = rng(24, 130), w = rng(.0022, .005), n = Math.ceil(l / 14); for (let j = 0; j < n; j++) { const q = a + l * j / n, e = a + l * (j + 1) / n; h.quad('worn', P(q, k - w), P(q, k + w), P(e, k + w), P(e, k - w)) } }
  for (let i = 0; i < 9; i++) { const a = 200 + rng(-26, 26), k = rng(.9, 1.1) * r, l = rng(.1, .42), w = rng(.002, .005), s = sin(24), c = cos(24), [px, , pz] = P(a, k); h.quad('worn', [px - w * c, y, pz + w * s], [px + w * c, y, pz - w * s], [px + w * c - l * s, y, pz - w * s - l * c], [px - w * c - l * s, y, pz + w * s - l * c]) }
}
// #endregion

// #region cage
const HANG = 3.95          // from there the lamp hangs down
// The folding gate: bars that stand side by side, and slanted pairs between them. closed: 0 all of them are pushed to the left, 1 they reach from one post to the other.
const folding = closed => {
  const n = 14, far = c => { const k = hold(of(closed, c)); return (k * 5.35 + (1 - k) * .95) / (n - 1) }, x = (i, c) => -2.72 + i * far(c), rod = new Heap(), slat = new Heap(); rod.box('steel', [-.014, .06, -.02], [.014, 3.62, .02]); slat.beam('steel', [0, -.245, 0], [0, .245, 0], .026, .008, [0, 0, 1])
  const spots = [], where = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 6; j++) for (const s of [1, -1]) { spots.push([0, 0, 0]); where.push([i, j, s]) }
  const still = typeof closed !== 'function', tilt = c => Math.asin(Math.min(.99, far(c) / .49)) * 360 / TAU
  return part('folding').emit(rod.made('rods').follow(still ? ({ i }) => [x(i, {}), 0, 3.42] : live(c => [x(c.i, c), 0, 3.42])), aloft(Array.from({ length: n }, () => [0, 0, 0])))
    .emit(slat.made('slats').follow(still ? ({ i }) => { const [a, j] = where[i]; return [x(a + .5, {}), .42 + .58 * j, 3.42 + .012 * where[i][2]] } : live(c => { const [a, j, s] = where[c.i]; return [x(a + .5, c), .42 + .58 * j, 3.42 + .012 * s] })).roll(still ? ({ i }) => where[i][2] * tilt({}) : live(c => where[c.i][2] * tilt(c))), aloft(spots))
}
// What hands, feet and a nail have done to it: a surface of its own, because no stroke of it may be left out from nearby. days: how many strokes are on the wall, one for each floor.
const marksOf = (seed, days) => {
  const h = new Heap(), rng = random('marks' + seed); h.at({ at: [-3 + .052, 0, 0] }, h => { tallies(h, days, -3.0, 1.25, 2.2, seed); child(h, .72, .60) })
  scraped(h, -2.22, 2.5, .145, rng)
  // Along the back eighteen hooks at the height of a shoulder, and one at the height of a knee.
  const hook = (x, y, z, k = 1) => { h.pipe('worn', [[x, y + .03 * k, z], [x, y + .02 * k, z + .035 * k], [x, y - .035 * k, z + .055 * k], [x, y - .05 * k, z + .085 * k], [x, y - .015 * k, z + .108 * k]], .0085 * k, 4); h.box('worn', [x - .02 * k, y - .012, z - .003], [x + .02 * k, y + .06 * k, z + .006], 'b') }; for (let i = 0; i < 18; i++) hook(-3 + .43 + i * (6 - .86) / 17, 1.435, -3.5 + .143, 1.5); hook(3 - .72, .44, -3.5 + .053, 1.35)
  // The way from the opening to the stool, and to the panel: hundreds of short scuffs.
  const ways = [[[.3, 3.4], [.1, 2.2], [-.6, 1.3], [-1.75, .75]], [[1.2, 3.3], [2.1, 2.7]]]; for (let i = 0; i < 230; i++) { const way = ways[i % 5 ? 0 : 1], u = rng() * (way.length - 1), k = Math.floor(u), [p, q] = [way[k], way[k + 1]], f = u - k, a = Math.atan2(q[0] - p[0], q[1] - p[1]) + rng(-.35, .35), l = rng(.05, .34), w = rng(.003, .011), side = (rng() + rng() - 1) * .62, x = lerp(p[0], q[0], f) + side * Math.cos(a), z = lerp(p[1], q[1], f) - side * Math.sin(a), s = Math.sin(a), c = Math.cos(a); h.quad('worn', [x - w * c, .0262, z + w * s], [x + w * c, .0262, z - w * s], [x + w * c + l * s, .0262, z - w * s + l * c], [x - w * c + l * s, .0262, z + w * s + l * c]) }
  for (let i = 0; i < 9; i++) { const x = -.4 + .17 * i + rng(-.04, .04), l = rng(1.4, 4.6), o = rng(-.12, .12); h.pipe('worn', [[x + o, .024, 3.4 - l], [x + .5 * o, .025, 3.4 - l * .5], [x + rng(-.03, .06), .024, 3.44]], .005, 3, false) } return h.made('marks', { worn: { tint: 'stone', shade: 'slate' }, bare: { marks: 'iron', tint: 'stain', shade: 'far' } })
}
// The cage without what moves in it, so that it can be cast.
export const cagework = asks('lift.cagework', { seed: 7, number: '0007' }, ({ seed, number }) => {
  const h = new Heap(), rng = random('cage' + seed), W = 3, D = 3.5, H = 4.5
  // The floor: plates on a frame. The way from the opening to the stool is worn, and something heavy has once been dragged out.
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) h.box('plate', [-W + 2 * i + .012, -.03, -D + 1.75 * j + .012], [-W + 2 * i + 1.988, .02 + .004 * ((i + j) % 2), -D + 1.75 * j + 1.738], 'd'); h.box('black', [-W, -.05, -D], [W, -.004, D], 'dlrfb'); for (const z of [-D + .1, -1.2, 1.2, D - .1]) h.girder('dark', [-W, -.19, z], [W, -.19, z], .16, .28); for (const x of [-W + .1, 0, W - .1]) h.girder('dark', [x, -.19, -D], [x, -.19, D], .16, .28)
  const blob = (kind, cx, cz, rx, rz, y, turn, n = 18) => { const P = i => { const a = 360 * i / n, k = 1 + .10 * Math.sin(a / 57.3 * 2 + cx * 5) + .07 * Math.sin(a / 57.3 * 3 + cz), u = rx * k * sin(a), v = rz * k * cos(a); return [cx + u * cos(turn) + v * sin(turn), y, cz + v * cos(turn) - u * sin(turn)] }; for (let i = 0; i < n; i++) h.tri(kind, [cx, y, cz], P(i), P(i + 1)) }
  blob('stain', 1.6, -1.5, .5, .32, .0257, 30); blob('stain', -1.42, 1.16, .12, .08, .0258, 0)
  h.bolts('dark', [-W + .1, .022, -D + .12], [W - .1, .022, -D + .12], 9, [0, 1, 0], .026); for (const x of [-1, 1]) h.bolts('dark', [x + .06, .022, -D + .3], [x + .06, .022, D - .3], 9, [0, 1, 0], .022)
  h.box('steel', [-W, -.02, D - .2], [W, .05, D + .12]); h.stripes('print', [-W + .1, .0515, D + .08], [1, 0, 0], [0, 0, -1], 5.8, .22, .44)
  // Its frame.
  for (const x of [-1, 1]) for (const z of [-1, 1]) { h.girder('steel', [x * (W - .12), -.1, z * (D - .12)], [x * (W - .12), H, z * (D - .12)], .24, .24, [0, 0, 1]); h.bolts('dark', [x * (W - .24), .3, z * (D - .12)], [x * (W - .24), H - .5, z * (D - .12)], 9, [-x, 0, 0], .028) } for (const y of [.16, 2.92, 4.1]) { for (const x of [-1, 1]) h.beam('steel', [x * (W - .08), y, -D], [x * (W - .08), y, D], .1, .13); h.beam('steel', [-W, y, -D + .08], [W, y, -D + .08], .1, .13) }
  for (const x of [-1, 1]) for (const z of [-1.75, 0, 1.75]) h.girder('steel', [x * (W - .1), 0, z], [x * (W - .1), 4.2, z], .14, .16, [1, 0, 0])
  // Left: a closed wall. Somebody has sat in front of it. Right: a low wall, bars above it. Behind: wire.
  for (let i = 0; i < 4; i++) { const z = -D + .12 + 1.75 * i + (i ? 0 : .08); h.box('pale', [-W + .02, .22, z], [-W + .05, 2.86, z + (i ? 1.68 : 1.6)]); h.box('pale', [-W + .05, .3, z + .1], [-W + .07, .62, z + 1.5], 'l') } for (let i = 0; i <= 22; i++) { const z = -D + .26 + i * (2 * D - .52) / 22; h.beam('dark', [-W + .06, 2.98, z], [-W + .06, 4.05, z], .026) }
  for (let i = 0; i < 4; i++) { const z = -D + .14 + 1.75 * i; h.box('plate', [W - .05, .22, z], [W - .02, 1.02, z + 1.66]) } h.beam('worn', [W - .06, 1.06, -D + .1], [W - .06, 1.06, D - .1], .06, .05); for (let i = 0; i <= 34; i++) { const z = -D + .24 + i * (2 * D - .48) / 34; if (i === 11) { h.pipe('dark', [[W - .06, 1.06, z], [W - .1, 1.9, z + .05], [W + .16, 2.5, z + .16], [W - .06, 2.92, z]], .016, 4); continue } h.beam('dark', [W - .06, 1.06, z], [W - .06, 4.05, z], .026) } h.beam('steel', [W + .02, .3, -D + .2], [W + .02, 2.85, 0], .05); h.beam('steel', [W + .02, .3, D - .2], [W + .02, 2.85, 0], .05)
  h.box('plate', [-W + .1, .22, -D + .02], [W - .1, .66, -D + .05]); h.mesh('steel', [-W + .1, .66, -D + .06], [2 * W - .2, 0, 0], [0, 2.2, 0], .17, .012); h.mesh('steel', [-W + .1, 2.98, -D + .06], [2 * W - .2, 0, 0], [0, 1.08, 0], .17, .012); h.beam('steel', [0, .2, -D + .1], [0, 4.1, -D + .1], .09)
  // Along the back a board with eighteen hooks, at the height of a shoulder, and one at the height of a knee.
  h.box('wood', [-W + .28, 1.40, -D + .115], [W - .28, 1.50, -D + .14], 'b')
  // Above the opening, and the rail for the folding gate.
  h.box('plate', [-W, 3.72, D - .16], [W, 4.2, D - .02]); h.beam('dark', [-W, 3.66, D - .08], [W, 3.66, D - .08], .09, .07); h.box('black', [-.62, 3.82, D - .19], [.62, 4.12, D - .155]); h.digits('stain', '----', [.5, 3.88, D - .192], [-1, 0, 0], [0, 1, 0], .18); h.digits('print', number, [0, 3.8, D - .016], [1, 0, 0], [0, 1, 0], .32, true); h.box('dark', [W - .3, .05, D - .12], [W - .2, 3.7, D - .02])
  // The roof: beams, plates on one half, a grating on the other, and a hatch that somebody has pushed aside.
  for (const z of [-D + .1, -1.75, 0, 1.75, D - .1]) h.girder('steel', [-W, 4.3, z], [W, 4.3, z], .16, .22); h.girder('steel', [0, 4.3, -D], [0, 4.3, D], .16, .22); for (let i = 0; i < 3; i++) h.box('dark', [-W + 2 * i + .02, 4.42, -D], [-W + 2 * i + 1.98, 4.46, 0], 'u'); h.bars('steel', [-W + .1, 4.44, .1], [2 * W - .2, 0, 0], [0, 0, D - .2], .12, .03); h.bars('steel', [-W + .1, 4.43, .1], [0, 0, D - .2], [2 * W - .2, 0, 0], .75, .03); h.at({ at: [1.2, 4.47, -1.6], turn: 21 }, h => h.box('plate', [-.45, 0, -.45], [.45, .04, .45]))
  // What it hangs on.
  for (const z of [-.55, .55]) h.girder('steel', [-W - .1, 4.78, z], [W + .1, 4.78, z], .22, .5); for (const x of [-1, 1]) { h.box('dark', [x * (W + .1) - .14, 4.2, -.75], [x * (W + .1) + .14, 5.1, .75]); for (const y of [.5, 4.6]) h.box('dark', [x * (W + .22) - .1, y, -.16], [x * (W + .22) + .1, y + .3, .16]) } for (const x of [-.7, .7]) { h.lathe('dark', [x, 5.2, -.14], [0, 0, 1], [[0, .42], [.05, .36], [.23, .36], [.28, .42], [.28, .1], [0, .1]], 16); h.box('steel', [x - .1, 4.95, -.24], [x + .1, 5.35, -.16]); h.box('steel', [x - .1, 4.95, .16], [x + .1, 5.35, .24]) }
  // The panel. No button does anything any more. One is worn bright, and one is missing.
  const [px, py, pz] = LIFT.panel; h.at({ at: [px, 0, pz] }, h => { h.box('plate', [-.29, .82, -.12], [.27, 2.34, .06]); h.box('dark', [-.31, .8, -.02], [.29, 2.36, .08]); h.box('steel', [-.1, 0, -.02], [.06, .82, .08]); const f = -.121; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const x = .14 - .13 * j, y = 2.0 - .083 * i, c = [x, y, f]; if (i === 7 && j === 1) { h.lathe('black', c, [0, 0, -1], [[0, .026], [.001, 0]], 9); for (let q = 0; q < 3; q++) h.pipe('worn', [[x, y, f], [x + .03 * (q - 1), y - .03, f - .06], [x + .05 * (q - 1), y - .1 - .02 * q, f - .035]], .003, 3); continue } h.lathe(i === 11 && j === 0 ? 'worn' : 'dark', c, [0, 0, -1], [[0, .031], [.008, .031], [.008, .025], [.018, .023], [.018, 0]], 9); h.quad('worn', [x - .035, y - .012, f - .001], [x - .05, y - .012, f - .001], [x - .05, y + .012, f - .001], [x - .035, y + .012, f - .001]) }
    h.box('black', [-.2, 2.1, f - .004], [.18, 2.26, f]); for (let i = 0; i < 4; i++) h.quad('stain', [.15 - .09 * i, 2.12, f - .005], [.10 - .09 * i, 2.12, f - .005], [.10 - .09 * i, 2.24, f - .005], [.15 - .09 * i, 2.24, f - .005]); for (let i = 0; i < 6; i++) h.quad('black', [.17, .86 + .024 * i, f - .001], [-.19, .86 + .024 * i, f - .001], [-.19, .872 + .024 * i, f - .001], [.17, .872 + .024 * i, f - .001]); h.beam('worn', [-.24, 1.3, f - .02], [-.24, 1.52, f - .16], .025); h.lathe('worn', [-.24, 1.52, f - .16], [0, .8, -.6], [[-.01, .03], [.05, .035], [.07, 0]], 9) })
  h.pipe('dark', [[px - .12, 2.34, pz], [px - .12, 4.12, pz - .05], [px - .12, 4.16, 1.8], [.35, 4.16, 1.7], [.35, 4.16, .1]], .022, 5); h.pipe('dark', [[px, 2.34, pz], [px, 4.2, pz - .02], [2.4, 4.24, -3.3]], .03, 5)
  // Where somebody has sat: a stool, a cup, a nail, and a blanket.
  const [sx, sy, sz] = LIFT.stool; h.at({ at: [sx, sy - .004, sz], turn: 30 }, h => { for (let i = 0; i < 3; i++) h.pipe('steel', [[.2 * sin(120 * i + 30), 0, .2 * cos(120 * i + 30)], [.11 * sin(120 * i + 30), .45, .11 * cos(120 * i + 30)]], .016, 4); h.lathe('steel', [0, .2, 0], [0, 1, 0], [[0, .165], [.015, .165], [.015, .15], [0, .15]], 10); h.lathe('wood', [0, .44, 0], [0, 1, 0], [[0, .17], [.045, .18], [.05, 0]], 12); h.beam('worn', [-.03, .496, -.05], [.06, .497, .03], .008, .005) })
  h.at({ at: [-1.62, .024, .98], turn: 200 }, h => { h.lathe('worn', [0, 0, 0], [0, 1, 0], [[0, 0], [0, .035], [.09, .043], [.09, .038], [.02, .03], [.02, 0]], 10); h.pipe('worn', [[.04, .075, 0], [.075, .065, 0], [.072, .03, 0], [.037, .025, 0]], .006, 4) }); h.at({ at: [-2.5, .03, -2.35], turn: 4 }, h => { h.box('cloth', [-.36, 0, -.8], [.42, .07, .8]); h.box('cloth', [-.34, .07, -.78], [.40, .13, -.3]); h.at({ at: [.02, .13, -.55], turn: 9 }, h => h.box('cloth', [-.3, 0, -.17], [.3, .1, .17])) })
  return h.made('cage', { plate: { grain: 1.1 }, pale: { grain: .8, tint: 'wood' }, stain: { tint: 'slate', shade: 'stain' } })
})
// The lamp that hangs in it: a hood on a cord, and wire around the glass.
const hanging = (lamp, shake) => { const h = new Heap(); h.pipe('dark', [[0, 0, 0], [0, -.62, 0]], .012, 4); h.lathe('dark', [0, -.62, 0], [0, -1, 0], [[-.04, 0], [-.04, .05], [.05, .06], [.13, .24], [.15, .24], [.14, .21], [.06, .05]], 14); for (let i = 0; i < 6; i++) h.pipe('dark', [[.2 * sin(60 * i), -.77, .2 * cos(60 * i)], [.13 * sin(60 * i), -.96, .13 * cos(60 * i)], [0, -1.02, 0]], .005, 3, false); const s = c => .8 * Math.sin(c.t * 1.9) + 9 * of(shake, c) * Math.sin(c.t * 5.3)
  return part('hanging').tilt(live(s)).roll(live(c => .6 * Math.sin(c.t * 1.5 + 1) + 7 * of(shake, c) * Math.cos(c.t * 4.7))).emit(h.made('hood'), here).emit(part('lamp').shape(orb({ size: .2, squash: 1.3, detail: 1 })).tint('light').shade('light').glow(typeof lamp === 'function' ? live(lamp) : lamp), aloft([[0, -.92, 0]])) }
export const cage = asks('lift.cage', { lamp: 1, gate: 0, shake: 0, seed: 7, days: 7, number: '0007', life: true }, ({ lamp, gate, shake, seed, days, number, life }) => {
  const all = part('cage').emit(poured('cagework', cagework({ seed, number }), 14000), here).emit(marksOf(seed, days), here).emit(hanging(lamp, shake), aloft([[LIFT.lamp[0], HANG, LIFT.lamp[2]]])).emit(folding(gate), here)
  return life ? all.emit(kit.valve({ height: .2, count: 5, tint: 'mint' }), aloft([[2.45, .02, -3.05, 20]])).emit(kit.valve({ height: .12, count: 3, tint: 'mint' }), aloft([[-2.7, .02, 3.1, 80]])) : all          // in two corners something has begun to grow
})
// #endregion

// #region gate
// Two legs of steel, and what lies across them. up: how high its rails go on into the dark.
export const gateway = asks('lift.gateway', { number: '7', up: 78, seed: 7 }, ({ number, up, seed }) => {
  const h = new Heap(), rng = random('gateway' + seed), X0 = 4.5, X1 = 7, Z = 2.2, H = 17, bays = 5, y0 = 3.4
  for (const s of [-1, 1]) {
    const x = v => s * v; h.box('stone', [Math.min(x(X0 - .4), x(X1 + .4)), -.5, -Z - .5], [Math.max(x(X0 - .4), x(X1 + .4)), .3, Z + .5]); for (const px of [X0 + .2, X1 - .2]) for (const z of [-Z + .2, Z - .2]) { h.girder('steel', [x(px), .3, z], [x(px), H - 1.4, z], .4, .4, [0, 0, 1], .05); h.box('dark', [x(px) - .35, .3, z - .35], [x(px) + .35, .42, z + .35]) }
    // Below, plates have been put on, and stripes. Above, one looks through it.
    for (const z of [-Z, Z - .06]) h.box('plate', [Math.min(x(X0 + .1), x(X1 - .1)), .42, z], [Math.max(x(X0 + .1), x(X1 - .1)), y0, z + .06]); for (const px of [X0, X1 - .06]) h.box('plate', [Math.min(x(px), x(px + .06)), .42, -Z + .1], [Math.max(x(px), x(px + .06)), y0, Z - .1]); h.stripes('print', [Math.min(x(X0 + .1), x(X1 - .1)), .5, Z + .003], [1, 0, 0], [0, 1, 0], 2.3, .5, .9); h.quad('worn', [x(X0) - .003 * s, .9, s > 0 ? -1.3 : 1.2], [x(X0) - .003 * s, .9, s > 0 ? -.4 : .3], [x(X0) - .003 * s, 1.25, s > 0 ? -.5 : .4], [x(X0) - .003 * s, 1.2, s > 0 ? -1.2 : 1.1])
    for (let i = 0; i < bays; i++) { const a = y0 + (H - 2 - y0) * i / bays, b = y0 + (H - 2 - y0) * (i + 1) / bays, l = X0 + .2, r = X1 - .2, f = Z - .2; for (const z of [-f, f]) { h.beam('steel', [x(i % 2 ? l : r), a, z], [x(i % 2 ? r : l), b, z], .13); h.beam('steel', [x(l), b, z], [x(r), b, z], .16) } for (const px of [l, r]) { h.beam('steel', [x(px), a, i % 2 ? -f : f], [x(px), b, i % 2 ? f : -f], .13); h.beam('steel', [x(px), b, -f], [x(px), b, f], .16) } }
    // Pipes and cables run up along it, and a box sits on them.
    for (let i = 0; i < 4; i++) { const z = -1.2 + .22 * i, q = x(X0 + .42 + .06 * (i % 2)); h.pipe('dark', [[q, .3, z], [q, 6 + i * 1.7, z], [q + s * .3, 6.6 + i * 1.7, z + .4], [q + s * .3, H - 2, z + .4]], .05 - .008 * i, 5) } h.box('plate', [Math.min(x(X0 - .12), x(X0 - .4)), 1.3, .5], [Math.max(x(X0 - .12), x(X0 - .4)), 2.4, 1.3]); h.box('dark', [Math.min(x(X0 - .4), x(X0 - .44)), 1.7, .62], [Math.max(x(X0 - .4), x(X0 - .44)), 1.9, .7]); h.pipe('dark', [[x(X0 - .26), 2.4, .9], [x(X0 - .26), 5.5, .9], [x(X0 + .1), 6, .9]], .04, 5); h.pipe('dark', [[x(X0 - .26), 1.3, .8], [x(X0 - .26), .1, .8]], .05, 5)
    // The rail on which the cage slides.
    h.beam('steel', [x(3.42), -.3, 0], [x(3.42), H + up, 0], .16, .06, [0, 0, 1]); h.beam('worn', [x(3.34), -.3, 0], [x(3.34), H + up, 0], .05, .10, [0, 0, 1]); for (let y = 1.4; y < H - 2; y += 2.6) { h.beam('steel', [x(3.45), y, 0], [x(X0 + .2), y, .9], .1); h.beam('steel', [x(3.45), y, 0], [x(X0 + .2), y, -.9], .1) }
  }
  // Across: two trusses, plates between them, and the number of the floor, as high as a door.
  const T = H - 4.4; for (const z of [-1.7, 1.7]) { h.truss('steel', [-X1, T, z], [X1, T, z], 2.6, 10, { thick: .26, web: .13 }); } for (let i = 0; i <= 7; i++) { const x = -X1 + 2 * i; h.beam('steel', [x, T, -1.7], [x, T, 1.7], .16); h.beam('steel', [x, T + 2.6, -1.7], [x, T + 2.6, 1.7], .16) } h.box('plate', [-3.4, T - .75, 1.96], [3.4, T + 2.75, 2.04]); for (const y of [T - .7, T + 2.68]) h.beam('steel', [-3.45, y, 2.08], [3.45, y, 2.08], .12); for (const x of [-3.4, 3.4]) h.beam('steel', [x, T - .7, 2.08], [x, T + 2.7, 2.08], .12, .12, [1, 0, 0]); h.digits('print number', number, [0, T - .42, 2.05], [1, 0, 0], [0, 1, 0], 2.8, true); h.digits('print', number, [0, T + .2, -1.95], [-1, 0, 0], [0, 1, 0], 1.6, true); for (let i = 0; i < 6; i++) { const x = -2.9 + 1.15 * i + rng(-.3, .3); h.quad('stain', [x, T - .7, 2.052], [x + .06, T - .4 + rng(0, 1.2), 2.052], [x + .1, T + 2.6, 2.052], [x, T + 2.6, 2.052]) }
  // On top of it the winch, which has done its work, and a gangway for whoever once looked after it.
  h.box('dark', [-3.6, T + 2.7, -1.6], [3.6, T + 2.9, 1.6]); h.lathe('dark', [-1.5, T + 3.75, 0], [1, 0, 0], [[0, .95], [.12, .95], [.12, .62], [1.5, .62], [1.5, .66], [2.88, .62], [2.88, .95], [3, .95]], 18); for (const x of [-1.75, 1.6]) h.box('steel', [x, T + 2.9, -.5], [x + .15, T + 4.0, .5]); h.box('plate', [1.9, T + 2.9, -.7], [3.3, T + 4.1, .7]); h.lathe('plate', [-3.4, T + 3.6, 0], [1, 0, 0], [[0, 0], [0, .5], [1.4, .5], [1.5, .3], [1.7, .3]], 14); for (const x of [-5.4, 5.4]) h.lathe('dark', [x, T + 3.3, -.12], [0, 0, 1], [[0, .62], [.06, .52], [.18, .52], [.24, .62], [.24, .12], [0, .12]], 16)
  for (const z of [2.25]) { h.bars('steel', [-X1, T + 2.66, 1.8], [2 * X1, 0, 0], [0, 0, .9], .13, .03); for (let i = 0; i <= 7; i++) h.beam('steel', [-X1 + 2 * i, T + 2.66, z + .45], [-X1 + 2 * i, T + 3.7, z + .45], .05); for (const y of [3.7, 3.2]) h.beam('steel', [-X1, T + y, z + .45], [X1, T + y, z + .45], .045) }
  // A ladder leads up to it, on the outside of the right leg.
  h.at({ at: [X1 + .02, 0, .6], turn: 90 }, h => { for (const x of [-.24, .24]) h.beam('steel', [x, .3, .2], [x, T + 3.7, .2], .07, .07, [1, 0, 0]); for (let y = .6; y < T + 3.5; y += .32) h.beam('steel', [-.24, y, .2], [.24, y, .2], .025); for (let y = 2.6; y < T + 3; y += 1.3) { const c = [[-.24, .2], [-.42, .55], [-.2, .95], [.2, .95], [.42, .55], [.24, .2]]; for (let i = 1; i < c.length; i++) h.beam('steel', [c[i - 1][0], y, c[i - 1][1]], [c[i][0], y, c[i][1]], .06, .03) } for (const [x, z] of [[-.2, .95], [.2, .95]]) h.beam('steel', [x, 2.6, z], [x, T + 3, z], .035, .035, [1, 0, 0]) })
  // The weight that has gone up while the lift came down. It hangs there, and will stay there.
  h.box('stone', [-5.9, 8.6, -.75], [-4.7, 11.4, .75]); h.stripes('print', [-5.85, 8.7, .753], [1, 0, 0], [0, 1, 0], 1.1, .5, .5); h.box('dark', [-6, 11.4, -.4], [-4.6, 11.6, .4]); for (const z of [-.25, .25]) h.pipe('dark', [[-5.3, 11.6, z], [-5.3, T + 3.2, z]], .03, 4, false)
  // And above all this, the shaft goes on.
  for (const x of [-1, 1]) for (const z of [-1, 1]) h.beam('steel', [x * 3.6, H - 1.6, z * 3.8], [x * 3.6, H + up, z * 3.8], .2); for (let y = H + 4; y < H + up; y += 9) { for (const z of [-3.8, 3.8]) h.beam('steel', [-3.6, y, z], [3.6, y, z], .18); for (const x of [-3.6, 3.6]) { h.beam('steel', [x, y, -3.8], [x, y, 3.8], .18); h.beam('steel', [x, y, -3.8], [x, y + 9 > H + up ? H + up : y + 9, 3.8], .1) } } for (const [x, z] of [[-.7, -.12], [-.7, .12], [.7, -.12], [.7, .12]]) h.pipe('dark', [[x, 5.1, z], [x, H + up + 30, z]], .028, 3, false)
  return h.made('gateway', { plate: { grain: .8 }, steel: { grain: .5 }, 'print number': { glow: .34 } })
})
// The lamps of the gate: white, as all that belongs to the building. One of them has a bad contact.
export const gatelamps = (on = 1) => { const h = new Heap(), y = 11.4; for (const x of [-4.1, 4.1]) { h.beam('steel', [x, y + .9, 1.7], [x, y + .62, 3.3], .09); h.beam('steel', [x, y + .1, 1.9], [x, y + .66, 3.1], .05); h.lathe('dark', [x, y + .62, 3.3], [0, -1, 0], [[-.12, 0], [-.12, .16], [.08, .2], [.42, .62], [.46, .62], [.44, .57], [.12, .16]], 16) }
  const bad = ({ t }) => { const k = Math.floor(t * 7), s = Math.abs(Math.sin(k * 78.233) * 43758.5) % 1, asleep = Math.abs(Math.sin(Math.floor(t / 11) * 12.9) * 4375.8) % 1 < .45; return (asleep ? .03 : s < .18 ? .12 : .95) * of(on, { t }) }, lampOf = (x, glow) => part('light').emit(part('lamp').shape(orb({ size: .62, detail: 1 })).tint('sun').shade('sun').glow(glow), aloft([[x, y + .12, 3.3]])).emit(kit.beam({ length: 11, width: 2.6, strength: .16 }), aloft([[x, .1, 3.3]]))
  return part('gatelamps').emit(h.made('hoods'), here).emit(lampOf(4.1, on), here).emit(part('light').emit(part('lamp').shape(orb({ size: .62, detail: 1 })).tint('sun').shade('sun').glow(on === .9 ? .5 : live(bad)), aloft([[-4.1, y + .12, 3.3]])), here) }
// #endregion

// #region shaft
// A piece of the shaft: walls of plates and concrete seven and a half meters apart, with beams, pipes and brackets on them, now and then a closed door with its number, a lamp, or a ledge on which something grows. number: which floor it is, or null.
export const shaft = asks('lift.shaft', { high: 12, seed: 1, number: null, lamp: true, life: true }, ({ high: H, seed, number, lamp, life }) => {
  const h = new Heap(), rng = random('shaft' + seed), X = 3.75, Z = 4.3; for (const x of [-1, 1]) { h.box('stone', [x > 0 ? X : -X - .8, 0, -Z - .8], [x > 0 ? X + .8 : -X, H, Z + .8], 'ud'); for (let i = 0; i < 3; i++) { const z = -2.6 + 2.6 * i; h.box('dark', [x > 0 ? X - .14 : -X, 0, z - .14], [x > 0 ? X : -X + .14, H, z + .14], 'ud') } } for (const z of [-1, 1]) h.box('stone', [-X, 0, z > 0 ? Z : -Z - .8], [X, H, z > 0 ? Z + .8 : -Z], 'ud')
  for (const y of [0, H / 2]) { for (const z of [-Z + .12, Z - .12]) h.girder('steel', [-X, y + .4, z], [X, y + .4, z], .2, .3); for (const x of [-X + .12, X - .12]) h.girder('steel', [x, y + .4, -Z], [x, y + .4, Z], .2, .3) } for (const x of [-1, 1]) { h.beam('steel', [x * 3.42, 0, 0], [x * 3.42, H, 0], .16, .06, [0, 0, 1]); for (let y = 1.2; y < H; y += 2.4) h.box('dark', [x > 0 ? 3.44 : -X, y, -.12], [x > 0 ? X : -3.44, y + .18, .12]) }
  for (let i = 0; i < 6; i++) { const back = i % 3 ? -1 : 1, x = -3.2 + rng(0, 6.2); h.pipe(i % 2 ? 'dark' : 'steel', [[x, 0, back * (Z - .16)], [x, H, back * (Z - .16)]], rng(.04, .12), 6, false); h.box('dark', [x - .16, rng(1, H - 1), back > 0 ? Z - .34 : -Z], [x + .16, 0, back > 0 ? Z : -Z + .34].map((v, k) => k === 1 ? 0 : v), 'udlrfb') }
  for (let i = 0; i < 9; i++) { const y = rng(.5, H - 1.5), side = rng() < .5 ? -1 : 1, z = rng(-3.8, 3.2); h.box(rng() < .5 ? 'plate' : 'dark', [side > 0 ? X - .24 : -X, y, z], [side > 0 ? X : -X + .24, y + rng(.4, 1.1), z + rng(.4, .9)]) } for (let i = 0; i < 7; i++) { const x = rng(-3.4, 3.4), l = rng(1, 5); h.quad('stain', [x, H * .5 - l, Z - .004], [x - .12, H * .5 - l, Z - .004], [x - .2, H * .5 + .3, Z - .004], [x, H * .5 + .3, Z - .004]) }
  if (number !== null) { h.box('steel', [-1.7, 1.1, Z - .25], [1.7, 4.4, Z]); h.box('plate', [-1.45, 1.2, Z - .3], [-.02, 4.1, Z - .24]); h.box('plate', [.02, 1.2, Z - .3], [1.45, 4.1, Z - .24]); h.stripes('print', [1.6, 1.0, Z - .252], [-1, 0, 0], [0, 1, 0], 3.2, .16, .4); h.digits('print', String(number), [0, 4.9, Z - .006], [-1, 0, 0], [0, 1, 0], 1.5, true) }
  let all = part('shaft').emit(h.made('walls', { plate: { grain: 1.5 }, stone: { grain: .6 } }), here); if (lamp) { const y = H * .72, l = new Heap(); l.box('dark', [-.5, y - .1, Z - .16], [.5, y + .12, Z - .02]); all = all.emit(l.made('box'), here).emit(part('lamp').shape(orb({ size: .16, detail: 1 })).tint('sun').shade('sun').size([4, 1, 1]).glow(.9), aloft([[0, y, Z - .2]])) } if (life && seed % 2) all = all.emit(kit.valve({ height: .4, count: 6, tint: 'mint' }), aloft([[-2.9, H * .5 + .56, -Z + .3, 40], [3.1, H * .5 + .56, 2.6, 10]])); return all
})
// #endregion

// #region world
// In the world: the gate and the cage, each as one surface, and what moves. The light goes out when the visitor has gone twenty steps, with a short flutter, and it does not come on again.
const LEFT = new WeakMap()
export const lightOf = (w, world) => ({ t }) => {
  let s = LEFT.get(world); if (!s) LEFT.set(world, s = { out: null }); const { at, guest } = world.now ?? {}, p = at ?? guest, x = Array.isArray(p) ? p[0] : p?.x, z = Array.isArray(p) ? p.at(-1) : p?.z
  if (s.out === null && Number.isFinite(x) && Math.hypot(x - w.at[0], z - w.at[1]) > LIFT.steps * .72) s.out = t; const q = s.out === null ? -1 : t - s.out; if (q < 0) return .92 + .05 * Math.sin(t * 13) * Math.sin(t * 2.1); if (q > 1.5) return 0; return Math.sin(q * 47) * Math.sin(q * 19) > 0 ? .9 - .4 * q : .05
}
const known = new Map(), once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }
export const liftAt = (w, world) => { const seed = world.seed ?? 7, number = String(seed), lit = lightOf(w, world); return part('lift').emit(once('gate ' + seed, () => poured('gateway', gateway({ number, seed }), 12000)), here).emit(gatelamps(), here).emit(cage({ lamp: lit, seed, number: number.padStart(4, '0'), days: seed }), here) }
// For whoever is far away: nothing moves.
export const liftAfar = (w, world) => { const seed = world.seed ?? 7; return part('lift').emit(gateway({ number: String(seed), seed }), here).emit(gatelamps(.9), here).emit(cagework({ seed, number: String(seed).padStart(4, '0') }), here) }
// #endregion
