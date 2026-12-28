// What stands on the islet of chapter 27: a chimney that breathes, a hut under a roof like a hat, a spring, and a landing with a boat.
// Each of them stands on the ground at height 0 and looks along z. Whatever keeps still is poured into one surface, and what moves or shines is a part of its own.
import { part, asks, random, aloft, noise, live, ease, clamp } from './core.js'
import { shape, Sheet, tube, orb } from './shapes.js'
import { lathe, box, weld, band } from './forge.js'
import { cast } from './cast.js'
import { blend } from './palettes.js'
import { lerp, hold, soft, TAU } from './earth.js'

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }, here = aloft([[0, 0, 0]])
const poured = (name, made, triangles) => part(name).shape(cast(made, { triangles }))
// A smooth line through some values that stand at given places: [[0, 2.6], [.3, .95], …].
const through = list => u => { let i = 1; while (i < list.length - 1 && list[i][0] < u) i++; const [a, p] = list[i - 1], [b, q] = list[i], t = hold((u - a) / (b - a)), k = t * t * (3 - 2 * t); return p + (q - p) * k }

// ---------------------------------------------------------------- the chimney

// #region breathe
// It breathes in for eleven seconds and out for seven. lungs: 0 is empty, 1 is full. blows: how strongly it comes out, from 0 to 1.
export const EVERY = 18, OUT = 7
const beat = t => ((t % EVERY) + EVERY) % EVERY, lungs = t => { const s = beat(t); return s < OUT ? 1 - ease(0, OUT, s) : ease(OUT, EVERY, s) }, blows = t => { const s = beat(t); return ease(0, .8, s) * (1 - ease(OUT - 1.5, OUT + 1, s)) }
// #endregion

// #region horn
// A horn that has grown out of the rock. Its line bends over near the top, so that its mouth looks to the side, and its skin has folds that turn around it and end in the lobes of its lip.
//   folds: how many, turns: how far they go around, mouth: how wide it opens, bend: how far it bends over
function hornOf({ high = 10, wide = 1, folds = 7, turns = .42, mouth = 1, bend = 1, seed = 1 }) {
  const k = high / 10, rng = random('horn' + seed), lean = rng(-.5, .5)
  const P = [[0, -1.3, .1], [0, 0, 0], [lean * .4, 1.8, -.35], [lean, 3.7, -.75], [lean * .8, 5.5, -.85], [lean * .3, 7.2, -.5], [0, 8.6, .35 * bend], [0, 9.55, 1.55 * bend]].map(p => p.map(v => v * k))
  const line = u => { const q = clamp(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), t = q - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(j => P[Math.max(0, Math.min(P.length - 1, j))]); return [0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) }
  const radius = through([[0, 3.1], [.12, 2.25], [.29, 1.08], [.40, .98], [.60, 1.5], [.76, 1.02], [.87, .96], [.95, 1.45 * mouth], [1, 2.0 * mouth]]), M = 200, F = []
  { let x = [1, 0, 0]; for (let i = 0; i <= M; i++) { const u = i / M, d = unit(add(line(Math.min(1, u + .01)), line(Math.max(0, u - .01)), -1)); x = unit(add(x, d, -(x[0] * d[0] + x[1] * d[1] + x[2] * d[2]))); F.push({ p: line(u), d, x, y: cross(x, d) }) } }
  // A point of the skin: u along the line, from 1 to 2 over the lip and back, v around it from 0 to 1, out: so many meters above the skin.
  const fold = (u, v) => { const a = (v + Math.min(u, 1) * turns) * folds * TAU, c = .5 + .5 * Math.cos(a); return c ** 2.2 }, at = (u, v, out = 0) => {
    const f = F[Math.round(Math.min(1, u) * M)], a = v * TAU, w = Math.max(0, u - 1), root = (1 - soft(.0, .27, u)) * fold(u, v), bump = .2 * soft(.04, .3, u) + .12
    let r = radius(Math.min(u, 1)) * (1 + bump * (fold(u, v) - .4) + .62 * root) + .06 * (noise(v * 9 + seed, u * 14) - .5) * Math.min(1, 8 * (1 - Math.min(1, u))), back = 0
    if (w > 0) { const l = .5 + .5 * Math.cos((v + turns) * folds * TAU), wave = Math.cos((v + turns) * TAU * (3 * folds) + seed); r += (1.05 * Math.sin(w * Math.PI * .5) * (.74 + .34 * Math.sqrt(l)) + .05 * wave * w) * mouth; back = (.5 * Math.sin(w * Math.PI * .72) - .8 * w ** 2.4 * (1.15 - .55 * l) + .07 * wave * w * w) * mouth }
    r = (r + out) * wide * k; return add(add(add(f.p, f.x, Math.cos(a) * r), f.y, Math.sin(a) * r), f.d, back * k)
  }
  return { at, k, folds, turns, line, F }
}
const horn = asks('horn', { high: 10, wide: 1, folds: 7, turns: .42, mouth: 1, bend: 1, seed: 1, rows: 58, sides: 84 }, ({ rows, sides, ...how }) => shape('horn', o => {
  const s = new Sheet(), { at, F, k } = hornOf(how), f = Math.sqrt(o.share ?? 1), R = Math.max(14, Math.round(rows * f)), n = Math.max(how.folds * 3, Math.round(sides * f)), L = Math.max(2, Math.round(6 * f))
  const us = [...Array.from({ length: R + 1 }, (_, j) => j / R), ...Array.from({ length: L }, (_, j) => 1 + (j + 1) / L)]; us.forEach((u, j) => { for (let i = 0; i <= n; i++) s.vertex(at(u, (i % n) / n), Math.min(u, 1), i / n); s.twins.push([j * (n + 1), j * (n + 1) + n]) }); s.weave(0, us.length, n + 1, false)
  // The inner side, from the edge of the lip down into the throat.
  let before = (us.length - 1) * (n + 1); const join = next => { for (let i = 0; i < n; i++) s.index.push(before + i, next + i, before + i + 1, before + i + 1, next + i, next + i + 1); before = next }
  for (const u of [2, 1.66, 1.33, 1, .965, .93, .88, .82]) { const next = s.along.length; for (let i = 0; i <= n; i++) s.vertex(at(u, (i % n) / n, u > .9 ? -.09 : -.3), 1.05, i / n); join(next) }
  const last = s.vertex(add(F[160].p, F[160].d, -.2 * k), 1.1, .5); for (let i = 0; i < n; i++) s.index.push(before + i, last, before + i + 1); return s
}))
// A dark thread runs along the ridge of each fold, from the root to the edge of the lip.
const threads = asks('threads', { high: 10, wide: 1, folds: 7, turns: .42, mouth: 1, bend: 1, seed: 1, thick: .05, steps: 40 }, ({ thick, steps, ...how }) => shape('threads', o => {
  const s = new Sheet(), { at, folds, turns, k } = hornOf(how), n = Math.max(8, Math.round(steps * Math.sqrt(o.share ?? 1)))
  for (let f = 0; f < folds; f++) { const first = s.along.length; for (let j = 0; j <= n; j++) { const u = .05 + 1.9 * j / n, v = f / folds - Math.min(u, 1) * turns, w = thick / k * (.4 + Math.sin(Math.PI * Math.min(1, (j + 1) / (n + 1)))) / (u < .2 ? 2.4 : 1.4) * .16; for (const [q, out] of [[-w, -.02], [0, thick], [w, -.02]]) s.vertex(at(u, v + q, out), Math.min(1, u), .5 + q) } s.weave(first, n + 1, 3, false) }
  return s
}))
// #endregion

// #region chimney
// The chimney of the islet, a distant relative of the great shell. It turns its mouth away from the wind, so that no rain falls into it, and what it breathes out goes with the wind.
export const chimney = asks('kit.chimney', { height: 10 }, ({ height: high }) => {
  const k = high / 10, skin = (name, how) => part(name).marks('skin').grain(.9).tint(blend('foam', 'straw', .2)).fade(blend('petal', 'flower', .3)).shade(blend('wine', 'petal', .45)).shape(horn(how))
  const thread = how => part('thread').marks('plain').tint(blend('wine', 'stain', .3)).fade('red').shade('ink').shape(threads(how))
  const sisters = [[-2.9, .1, -1.0, 4.4, -28, 2, 5], [2.7, 0, .7, 3.0, 34, 3, 6], [-1.7, 0, 2.3, 1.9, -8, 4, 5], [3.1, 0, -1.5, 1.6, 70, 5, 5], [.6, 0, 2.9, 1.15, 10, 6, 5]]
  const cup = part('cup').marks('skin').tint('foam').fade('light').shade('petal').shape(lathe([[.02, 0], [.30, .05], [.24, .30], [.34, .52], [.29, .50], [.17, .28], [.02, .22]], { sides: 12 })), { at } = hornOf({ high })
  const cups = Array.from({ length: 13 }, (_, i) => { const u = .155 + .028 * (i % 5) + .012 * Math.sin(5 * i), v = .06 + .19 * Math.floor(i / 3) + .034 * (i % 3), p = at(u, v, -.06), q = at(u, v, .6), d = unit(add(q, p, -1)); return { p, turn: Math.atan2(d[0], d[2]) * 360 / TAU, tilt: 90 - Math.asin(d[1]) * 360 / TAU } })
  let made = part('made').emit(skin('horn', { high, seed: 1 }), here).emit(thread({ high, seed: 1 }), here)
  for (const [x, y, z, h, turn, seed, folds] of sisters) { const how = { high: h * k, wide: 1.3, seed, folds, mouth: 1.2, bend: .75 }; made = made.emit(skin('sister', { ...how, rows: 30, sides: 45 }), aloft([[x * k, y * k, z * k, turn]])).emit(thread({ ...how, thick: .035, steps: 20 }), aloft([[x * k, y * k, z * k, turn]])) }
  for (const [i, { p, turn, tilt }] of cups.entries()) made = made.emit(cup.tilt(tilt).size(k * (.95 - .22 * (i % 3))), aloft([[...p, turn]]))
  const [, my, mz] = hornOf({ high }).line(.93)
  return part('chimney').emit(poured('body', made, 12000).size(live(({ t }) => { const v = lungs(t); return [1 + .035 * v, 1 + .014 * v, 1 + .035 * v] })), here)
    .emit(part('throat').shape(orb({ size: .95 * k, squash: .4 })).tint('light').shade('flower').glow(live(({ t }) => .25 + .75 * blows(t))).tilt(52), aloft([[0, my, mz]]))
})
// #endregion

// ---------------------------------------------------------------- the hut

// #region thatch
// A roof like an old straw hat: reeds from the brook, in layers, tied at the top. Its tip has gone over a little to one side, and its brim is wavy.
const HAT = through([[0, .03], [.07, .2], [.2, .42], [.45, .86], [.7, 1.45], [.86, 2.25], [1, 3.0]]), RISE = through([[0, 5.15], [.07, 4.85], [.2, 4.2], [.45, 3.25], [.7, 2.62], [.86, 2.3], [1, 2.02]])
const hatAt = (u, v, out = 0) => { const a = v * TAU, lean = Math.max(0, 1 - u) ** 2.4, r = HAT(u) * (1 + .035 * Math.cos(3 * a + 1) + .05 * u ** 3 * Math.cos(5 * a)) + out, y = RISE(u) + u ** 4 * (.13 * Math.cos(2 * a + .6) + .07 * Math.cos(5 * a + 2)); return [Math.sin(a) * r + .62 * lean, y + out * .5, Math.cos(a) * r - .35 * lean] }
const LAYERS = 6
const hat = shape('hat', o => {
  const s = new Sheet(), f = Math.sqrt(o.share ?? 1), n = Math.max(18, Math.round(66 * f)), rng = random('hat')
  // Every layer ends in a ragged edge that stands out over the next one.
  for (let l = 0; l < LAYERS; l++) { const a = l / LAYERS, b = Math.min(1, (l + 1) / LAYERS + .035), first = s.along.length, rag = Array.from({ length: n }, () => rng(-.5, .5)); for (const [q, out] of [[a, -.02], [(a + b) / 2, .035], [b, .085], [b - .01, -.05]]) for (let i = 0; i <= n; i++) s.vertex(hatAt(Math.min(1.02, q + (q === b || q === b - .01 ? .035 * rag[i % n] : 0)), (i % n) / n, out), q, i / n); s.weave(first, 4, n + 1, false) }
  return s
})
const below = shape('below', o => { const s = new Sheet(), n = Math.max(12, Math.round(36 * Math.sqrt(o.share ?? 1))); for (const u of [1.0, .8, .62]) for (let i = 0; i <= n; i++) s.vertex(hatAt(u, 1 - (i % n) / n, -.09), u, i / n); s.weave(0, 3, n + 1, false); return s })
// #endregion

// #region hut
// Somebody lives below this hat. A round wall of clay on a ring of stones, a door that stands open, a window on each side, and a stovepipe that has been too long once.
const rod = (list, r) => tube(list, r).sides(6).steps(Math.max(2, 3 * list.length - 3)), wood = (name, tint = 'wood') => part(name).marks('bark').grain(1.2).tint(tint).fade('straw').shade('bark')
export const hut = asks('kit.hut', { lit: true }, ({ lit }) => {
  const R = 1.72, high = 2.35, rng = random('hut'), arc = (from, to, r, y0, y1) => shape('wall', o => { const s = new Sheet(), n = Math.max(3, Math.round((to - from) / 360 * 34 * Math.sqrt(o.share ?? 1))), rows = [y0, (y0 + y1) / 2, y1]; for (const y of rows) for (let i = 0; i <= n; i++) { const a = (from + (to - from) * i / n) / 360 * TAU, q = r + .05 * Math.sin(3 * a + y) - .05 * (y - y0) / (y1 - y0); s.vertex([Math.sin(a) * q, y, Math.cos(a) * q], (y - y0) / (y1 - y0), i / n) } s.weave(0, 3, n + 1, false); return s })
  const clay = name => part(name).marks('stone').grain(1.3).tint('foam').fade(blend('foam', 'straw', .4)).shade(blend('petal', 'wine', .4)), door = 24, on = (deg, r, y) => { const a = deg / 360 * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r, deg] }
  const stones = Array.from({ length: 13 }, (_, i) => on(door + 14 + i * (332 / 12), R + .1, .02 + rng(-.05, .05))), posts = [38, -38, 78, -78, 122, -122, 180].map(d => { const p = on(d, 2.5, 0); return rod([[p[0], -.5, p[2]], [p[0] * .985, 1.1, p[2] * .985], [p[0] * .96, 2.2, p[2] * .96]], .055) })
  const pipe = weld(rod([[-.78, 2.7, -.55], [-.86, 3.7, -.62], [-.80, 4.35, -.6], [-1.02, 4.9, -.66]], .1), rod([[-1.02, 4.9, -.66], [-1.06, 5.06, -.68]], .15))
  let made = part('made').emit(part('thatch').marks('bark').grain(2.6).tint(blend('straw', 'sun', .25)).fade('straw').shade(blend('bark', 'wood', .35)).shape(hat), here)
    .emit(part('under').marks('bark').grain(2).tint('bark').shade('ink').shape(below), here)
    .emit(clay('wall').shape(weld(arc(door, 360 - door, R, -.4, high), arc(-door, door, R, 1.95, high))), here)
    .emit(part('stone').marks('stone').tint('stone').fade('moss').shade('slate').shape(({ i }) => orb({ size: .3 + .09 * Math.sin(i * 2.3), squash: .75, bumps: .2, detail: 2, seed: i + 1 })), aloft(stones))
    .emit(wood('post').shape(weld(...posts)), here).emit(wood('jamb', 'bark').shape(weld(...[-door, door].map(d => { const p = on(d, R + .02, 0); return rod([[p[0], 0, p[2]], [p[0] * .98, 1.95, p[2] * .98]], .075) }), rod([on(-door, R + .03, 1.96).slice(0, 3), on(0, R + .08, 2.03).slice(0, 3), on(door, R + .03, 1.96).slice(0, 3)], .085))), here)
    .emit(part('pipe').marks('iron').tint('slate').fade('stain').shade('ink').shape(pipe), here)
    .emit(part('floor').marks('plain').tint(blend('sun', 'wood', .4)).shade('wood').glow(lit ? .45 : 0).shape(lathe([[0, .06], [R - .1, .06], [R - .05, 0]], { sides: 20 })), here)
    // On the bench beside the door somebody has left a pot, and a bundle of reeds leans at the wall.
    .emit(wood('bench').shape(weld(box({ width: 1.15, height: .07, depth: .36 }), rod([[-.45, -.45, 0], [-.45, 0, 0]], .05), rod([[.45, -.45, 0], [.45, 0, 0]], .05))), aloft([[...on(58, 2.02, .45).slice(0, 3), 58]]))
    .emit(part('pot').marks('skin').tint('red').fade('flower').shade('wine').shape(lathe([[0, 0], [.1, 0], [.15, .12], [.11, .24], [.13, .28]], { sides: 12 })), aloft([[...on(49, 2.05, .49).slice(0, 3), 0]]))
    .emit(wood('bundle', 'straw').shape(weld(...Array.from({ length: 7 }, (_, i) => rod([[.05 * Math.cos(i * 2.4), 0, .05 * Math.sin(i * 2.4)], [.09 * Math.cos(i * 2.4), .9, -.2 + .07 * Math.sin(i * 2.4)], [.2 * Math.cos(i * 2.4), 1.9 + .1 * Math.sin(i * 5), -.42 + .15 * Math.sin(i * 2.4)]], .022)))), aloft([[...on(-60, 2.2, 0).slice(0, 3), -60]]))
  // The windows, and what one sees of the room through the door: only its light.
  const round = d => part('window').emit(part('pane').marks('plain').tint(blend('sun', 'flower', .3)).fade('sun').shade('red').glow(lit ? .6 : .08).shape(lathe([[0, .02], [.31, .02], [.33, -.03]], { sides: 18 })).tilt(90), here).emit(wood('frame', 'bark').shape(weld(band(.35, .05), rod([[-.33, .03, 0], [.33, .03, 0]], .025), rod([[0, .03, -.33], [0, .03, .33]], .025))).tilt(90), here), back = lit ? [part('room').marks('plain').tint(blend('sun', 'flower', .45)).fade('sun').shade('red').glow(.42).shape(arc(150, 210, R - .22, .1, 1.95)).turn(0)] : []
  let all = part('hut').emit(poured('house', made, 9000), here); for (const d of [84, -74, 158]) all = all.emit(round(d), aloft([on(d, R + .02, 1.42)])); for (const b of back) all = all.emit(b, here)
  // A lamp on a string swings in front of the door.
  return all.emit(part('string').marks('plain').tint('bark').shade('ink').shape(rod([[0, 0, 0], [0, -.42, 0]], .012)).tilt(live(({ t }) => 7 * Math.sin(1.7 * t))).roll(live(({ t }) => 5 * Math.sin(1.3 * t + 1)))
    .emit(part('lantern').marks('plain').tint('light').fade('sun').shade('flower').glow(lit ? 1 : 0).shape(orb({ size: .15, squash: 1.2 })), aloft([[0, -.55, 0]])).emit(part('cap').marks('iron').tint('slate').shade('ink').shape(lathe([[0, .1], [.05, .08], [.17, 0], [.15, -.02]], { sides: 10 })), aloft([[0, -.42, 0]])), aloft([[.95, 2.12, 2.55]]))
})
// #endregion

// ---------------------------------------------------------------- the landing and the spring

// #region jetty
// Boards on posts that go out over the water, and a boat with a patched sail that waits at the end of them. Whoever looks along z looks out to the sea.
const hullAt = (u, v, grow = 1) => { const x = 2 * u - 1, side = 2 * v - 1, end = Math.abs(x), wide = (.72 * (1 - end ** 2.4) + .02) * grow, deep = .52 * (1 - end ** 5) * grow, up = .42 * end ** 2.6; return [wide * Math.sin(side * 1.35) / Math.sin(1.35), .34 + up - deep * Math.cos(side * 1.45) ** .8, x * 2.05] }
export const jetty = asks('kit.jetty', { long: 6.4, high: .42, boat: true, lamp: true }, ({ long, high, boat: there, lamp: lit }) => {
  const rng = random('jetty'), n = Math.round(long / .3), boards = Array.from({ length: n }, (_, i) => [rng(-.05, .05), high + rng(-.015, .015), -1.0 + i * .3, rng(-3.5, 3.5)]).filter((_, i) => i !== n - 5), posts = []
  for (let z = -.4, k = 0; z < long - 1; z += 1.45, k++) for (const x of [-.62, .62]) posts.push(rod([[x * 1.08, -2.4, z], [x, high - .1, z], [x * .98, high + (k % 2 === (x > 0 ? 1 : 0) ? .62 : .06), z + .02]], .07))
  const deck = part('made').emit(wood('board').shape(({ i }) => box({ width: 1.36 + .12 * Math.sin(i * 7.7), height: .06, depth: .25, edge: .012 })), aloft(boards)).emit(wood('beam', 'bark').shape(weld(...[-.5, .5].map(x => rod([[x, high - .1, -1], [x, high - .13, long / 2], [x, high - .1, long - 1]], .06)))), here).emit(wood('post', 'bark').shape(weld(...posts)), here)
    .emit(part('rope').marks('bark').tint('straw').shade('bark').shape(weld(...[.12, .17, .22].map((r, i) => tube(u => [r * Math.cos(u * TAU), high + .06 + .03 * i, .4 + r * Math.sin(u * TAU)], .022).sides(5).steps(14)))), here)
  const lamp = part('mast').marks('bark').tint('bark').shade('ink').shape(rod([[0, -.6, 0], [.02, 1.2, 0], [0, 2.1, .08], [0, 2.38, .34], [0, 2.3, .58]], .038)).emit(part('lantern').marks('plain').tint('light').fade('sun').shade('flower').glow(1).shape(orb({ size: .13, squash: 1.2 })), aloft([[0, 2.08, .58]]))
  // The boat: a hull, two seats, a mast, and a sail that has been mended with whatever there was.
  const skin = grow => shape('hull', o => { const f = Math.sqrt(o.share ?? 1), s = new Sheet(), a = Math.max(8, Math.round(24 * f)), b = Math.max(6, Math.round(12 * f)); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) s.vertex(hullAt(i / a, grow < 1 ? 1 - j / b : j / b, grow), i / a, j / b); s.weave(0, a + 1, b + 1, false); return s }), rail = side => tube(u => { const p = hullAt(u, side); return [p[0], p[1] + .02, p[2]] }, .04).sides(6).steps(20)
  const sailAt = (u, v) => { const y = .75 + 2.35 * v, z = .28 - (1.75 * (1 - v) + .3 * v) * u, w = Math.sin(Math.PI * u) * Math.sin(Math.PI * (.15 + .75 * v)); return [.42 * w, y - .35 * u * v, z] }, cloth = (a, b, c, d, out) => shape('cloth', () => { const s = new Sheet(), m = 9; for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const p = sailAt(a + (b - a) * i / m, c + (d - c) * j / m); s.vertex([p[0] + out, p[1], p[2]], j / m, i / m) } s.weave(0, m + 1, m + 1, false); return s })
  const sail = (name, tint, fade, sheet) => part(name).marks('plain').tint(tint).fade(fade).shade(blend(tint, 'ink', .5)).shape(sheet)
  const boat = part('made').emit(part('hull').marks('bark').grain(1.4).tint('stain').fade('foam').shade('bark').shape(skin(1)), here).emit(wood('inside').shape(skin(.94)), here).emit(wood('rail', 'straw').shape(weld(rail(0), rail(1))), here)
    .emit(wood('seat').shape(box({ width: 1.12, height: .05, depth: .26, edge: .015 })), aloft([[0, .34, .75], [0, .34, -.85]])).emit(wood('spar', 'bark').shape(weld(rod([[0, 0, .3], [0, 1.6, .32], [.02, 3.4, .22]], .045), rod([[0, .72, .32], [.02, .76, -1.55]], .03))), here)
    .emit(sail('sail', blend('red', 'flower', .35), 'flower', cloth(0, 1, 0, 1, 0)), here).emit(sail('patch', 'straw', 'foam', cloth(.52, .82, .1, .38, .015)), here).emit(sail('patch', 'mint', 'lawn', cloth(.18, .4, .52, .7, .015)), here)
  const bare = part('jetty').emit(poured('deck', deck, 4200), here), empty = lit ? bare.emit(lamp, aloft([[.66, high, long - 1.35, 0]])) : bare; if (!there) return empty
  return empty.emit(poured('boat', boat, 4200).lift(live(({ t }) => .03 * Math.sin(1.1 * t))).roll(live(({ t }) => 2.6 * Math.sin(.9 * t))).tilt(live(({ t }) => 1.4 * Math.sin(1.25 * t + 1))), aloft([[-1.65, -.42, long - 2.1, 9]]))
})
// #endregion

// #region spring
// Water comes out between stones. Somebody has laid a ring around it, so that it stays clear, and hung up a cup for everybody.
export const spring = asks('kit.spring', { wide: .85 }, ({ wide: r }) => {
  const rng = random('spring'), ring = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU; return [Math.sin(a) * r, -.02 + rng(-.04, .04), Math.cos(a) * r, a * 360 / TAU + rng(-14, 14)] }).filter((_, i) => i !== 0), high = [[-.5, 0, -r - .15, 12, .95], [.1, 0, -r - .3, -8, 1.35], [.62, 0, -r - .05, 24, .8]]
  const made = part('made').emit(part('stone').marks('stone').tint('stone').fade('moss').shade('slate').shape(({ i }) => orb({ size: .24 + .05 * Math.sin(i * 2.7), squash: .7, bumps: .22, detail: 2, seed: i + 3 })), aloft(ring))
    .emit(part('back').marks('mossy').tint('stone').fade('mint').shade('slate').shape(({ i }) => orb({ size: .34 * high[i][4], squash: 1.3, bumps: .24, detail: 2, seed: i + 20 })), aloft(high.map(([x, y, z, t]) => [x, y + .08, z, t])))
    .emit(wood('spout').shape(rod([[.08, .62, -r - .25], [.06, .56, -r + .05], [.05, .5, -r + .34]], .06)), here).emit(wood('post').shape(rod([[r + .28, -.3, .1], [r + .3, 1.15, .1]], .045)), here)
    .emit(part('cup').marks('skin').tint('red').fade('flower').shade('wine').shape(lathe([[0, 0], [.07, 0], [.085, .13], [.075, .13], [.06, .02]], { sides: 10 })), aloft([[r + .3, .82, .2]]))
  return part('spring').emit(poured('stones', made, 2600), here).emit(part('water').marks('film').tint('water').fade('foam').shade('deep').glow(.1).shape(lathe([[0, .09], [r * .92, .09]], { sides: 22 })), here)
    .emit(part('jet').marks('plain').tint('foam').fade('light').shade('water').shape(tube(u => [.05, .5 - .42 * u * u, -r + .34 + .3 * u], u => .03 - .008 * u).sides(6).steps(8)), here)
})
// #endregion

// ---------------------------------------------------------------- for other worlds

// #region stilthouse
// A house on posts above the water. Its roof is as curved as a boat, a ladder goes down to the water, and on the platform somebody has hung up the washing.
export const stilthouse = asks('kit.stilthouse', { seed: 1, deck: 1.55 }, ({ seed, deck }) => {
  const rng = random('stilts' + seed), W = 1.35 + rng(-.1, .12), D = 1.7 + rng(-.12, .16), wall = 1.75, cloths = ['red', 'mint', 'flower', 'straw', 'petal'], beams = [], posts = []
  for (const x of [-1.75, 0, 1.75]) for (const z of [-2.1, 0, 2.1]) posts.push(rod([[x * 1.06 + rng(-.06, .06), -3.2, z * 1.05], [x, deck, z], [x, deck + (x && z ? .75 : -.1), z]], .085))
  for (const z of [-2.1, 0, 2.1]) beams.push(rod([[-2.0, deck - .12, z], [2.0, deck - .12, z]], .07)); for (const s of [-1, 1]) beams.push(rod([[-1.8 * s, -.9, -2.1], [1.8 * s, deck - .3, -2.1]], .04))
  for (const [a, b] of [[[-1.75, deck + .6, -2.1], [-1.75, deck + .6, 2.1]], [[1.75, deck + .6, -2.1], [1.75, deck + .6, .6]]]) beams.push(rod([a, b], .035))
  // The ridge goes up at both ends, and so do the eaves, but less.
  const roofAt = (u, v, out = 0) => { const z = (2 * u - 1) * (D + .75), e = Math.abs(2 * u - 1) ** 2.2, side = 2 * v - 1, x = side * (W + .55 - .12 * e), y = deck + wall + .82 + .62 * e - Math.abs(side) ** 1.25 * (1.3 + .28 * e); return [x, y + out, z] }
  const roof = shape('roof', o => { const s = new Sheet(), f = Math.sqrt(o.share ?? 1), m = Math.max(6, Math.round(16 * f)), rows = 5; for (const flip of [false, true]) for (let l = 0; l < rows; l++) { const first = s.along.length, a = .5 - .5 * (rows - l) / rows, b = Math.max(0, a - 0), c = .5 - .5 * (rows - l - 1) / rows; void b; for (const [v, out] of [[a - (l ? .02 : 0), .085], [c, .0]]) for (let i = 0; i <= m; i++) s.vertex(roofAt(i / m, flip ? 1 - v : v, out), 1 - 2 * v, i / m); s.weave(first, 2, m + 1, false) } return s })
  const inside = shape('under', o => { const s = new Sheet(), m = Math.max(5, Math.round(12 * Math.sqrt(o.share ?? 1))); for (let j = 0; j <= 6; j++) for (let i = 0; i <= m; i++) s.vertex(roofAt(1 - i / m, j / 6, -.06), j / 6, i / m); s.weave(0, 7, m + 1, false); return s })
  const mat = (name, tint) => part(name).marks('bark').grain(.8).tint(tint).fade('straw').shade('bark'), walls = [[0, D, W, 0], [0, -D, W, 0], [W, 0, D, 90], [-W, 0, D, 90]].map(([x, z, w, t]) => [box({ width: 2 * w, height: wall, depth: .07, edge: .01 }), { at: [x, deck, z], turn: t }])
  let made = part('made').emit(mat('posts', 'bark').shape(weld(...posts, ...beams)), here).emit(mat('floor', 'wood').shape(weld(...Array.from({ length: 12 }, (_, i) => [box({ width: .33, height: .06, depth: 4.6, edge: .01 }), { at: [-1.98 + i * .36, deck, rng(-.05, .05)] }]))), here)
    .emit(mat('walls', blend('straw', 'foam', .35)).shape(weld(...walls)), here).emit(part('thatch').marks('bark').grain(2.2).tint(blend('straw', cloths[seed % 5], .28)).fade('straw').shade(blend('bark', 'wood', .3)).shape(roof), here).emit(part('under').marks('bark').tint('bark').shade('ink').shape(inside), here)
    .emit(mat('ladder', 'wood').shape(weld(...[-.2, .2].map(x => rod([[1.98 + .55, -1.4, 1.3 + x], [1.98, deck + .5, 1.3 + x]], .035)), ...Array.from({ length: 6 }, (_, i) => { const u = i / 6, x = 2.53 - .55 * (u * 2.9) / 3.45, y = -1.2 + u * 2.7; return rod([[x, y, 1.1], [x, y, 1.5]], .025) }))), here)
    .emit(part('door').marks('plain').tint(blend('sun', 'flower', .5)).fade('sun').shade('red').glow(.5).shape(box({ width: .72, height: 1.4, depth: .04, edge: .01 })), aloft([[.35, deck + .06, D + .04]])).emit(part('pane').marks('plain').tint(blend('sun', 'flower', .3)).fade('sun').shade('red').glow(.6).shape(box({ width: .5, height: .5, depth: .04, edge: .01 })), aloft([[-.62, deck + .8, D + .04], [W + .04, deck + .8, -.5, 90], [-W - .04, deck + .8, .3, 90]]))
  const line = Array.from({ length: 4 }, (_, i) => [1.75, deck + 1.18 - .08 * Math.sin(Math.PI * (i + .5) / 4), -1.8 + i * .62, 90])
  made = made.emit(part('string').marks('plain').tint('bark').shade('ink').shape(rod([[1.75, deck + 1.35, -2.1], [1.75, deck + 1.2, -.9], [1.75, deck + 1.35, .5]], .012)), here).emit(mat('poles', 'bark').shape(weld(rod([[1.75, deck, -2.1], [1.75, deck + 1.4, -2.1]], .035), rod([[1.75, deck, .5], [1.75, deck + 1.4, .5]], .035))), here)
  for (const [i, [x, y, z, t]] of line.entries()) made = made.emit(part('cloth').marks('plain').tint(cloths[(seed + i) % 5]).shade(blend(cloths[(seed + i) % 5], 'ink', .45)).sway(.3).shape(box({ width: .42, height: .5 + .1 * (i % 2), depth: .015, edge: .003 })), aloft([[x, y - .4, z, t]]))
  return part('stilthouse').emit(poured('house', made, 5200), here)
})
// #endregion

// #region mill
// A mill of wickerwork. Its sails are old cloths, sewn together, and it looks into the wind.
export const mill = asks('kit.mill', { high: 7.4, sails: 5 }, ({ high, sails }) => {
  const wide = y => 1.9 - 1.15 * (y / high) ** .8 + .12 * Math.sin(3 * y), rng = random('mill'), skin = shape('trunk', o => { const s = new Sheet(), f = Math.sqrt(o.share ?? 1), R = Math.max(8, Math.round(22 * f)), n = Math.max(9, Math.round(26 * f)); for (let j = 0; j <= R; j++) { const y = -.5 + (high + .5) * j / R; for (let i = 0; i <= n; i++) { const a = (i % n) / n * TAU, r = wide(Math.max(0, y)) * (1 + .035 * Math.cos(8 * a + 1.4 * y)) + .05 * (j % 2); s.vertex([Math.sin(a) * r, y, Math.cos(a) * r], j / R, i / n) } } s.weave(0, R + 1, n + 1, false); return s })
  const on = (deg, y, out = .02) => { const a = deg / 360 * TAU, r = wide(y) + out; return [Math.sin(a) * r, y, Math.cos(a) * r, deg] }, hub = [0, high + .35, 1.35], cloths = ['red', 'straw', 'mint', 'flower', 'petal']
  const cap = lathe([[.02, 1.55], [.35, 1.25], [.85, .55], [1.2, .02], [1.12, -.1]], { sides: 22 })
  const made = part('made').emit(part('trunk').marks('bark').grain(1.6).tint(blend('straw', 'foam', .3)).fade('wood').shade(blend('bark', 'wine', .3)).shape(skin), here).emit(part('cap').marks('bark').grain(2).tint(blend('red', 'wood', .4)).fade('flower').shade('wine').shape(cap), aloft([[0, high - .1, 0]]))
    .emit(wood('hoops', 'bark').shape(weld(...[.6, 2.2, 3.8, 5.4].map(y => band(wide(y) + .05, .055, { at: y })), rod([[0, high + .35, -.4], [0, high + .35, 1.45]], .12))), here)
    .emit(part('door').marks('plain').tint(blend('sun', 'flower', .5)).fade('sun').shade('red').glow(.4).shape(box({ width: .8, height: 1.5, depth: .06, edge: .02 })), aloft([on(26, .04, -.02)])).emit(part('pane').marks('plain').tint(blend('sun', 'flower', .3)).fade('sun').shade('red').glow(.6).shape(box({ width: .4, height: .46, depth: .05, edge: .02 })), aloft([on(-34, 3, 0), on(58, 4.6, 0), on(150, 3.3, 0)]))
    .emit(wood('sack', 'straw').shape(({ i }) => orb({ size: .34 + .05 * (i % 2), squash: 1.15, bumps: .12, detail: 2, seed: i + 5 })), aloft([[1.9, .28, 1.5], [2.3, .26, 1.1], [2.05, .8, 1.3]]))
  const arm = part('arm').emit(wood('spar', 'bark').shape(rod([[0, 0, 0], [0, 4.3, .12]], .06)), here), cloth = i => shape('sail', () => { const s = new Sheet(), m = 6; for (let j = 0; j <= m; j++) for (let k = 0; k <= 3; k++) { const y = .75 + 3.3 * j / m, w = (.95 - .12 * j / m) * k / 3; s.vertex([w, y, .1 + .2 * Math.sin(Math.PI * k / 3) * (.6 + .4 * Math.sin(Math.PI * j / m))], j / m, k / 3) } s.weave(0, m + 1, 4, false); return s }), tint = i => cloths[i % 5]
  let wheel = part('made').emit(part('hub').marks('iron').tint('slate').shade('ink').shape(orb({ size: .3, detail: 2 })), here); for (let i = 0; i < sails; i++) wheel = wheel.emit(arm.roll(360 / sails * i).emit(part('sail').marks('plain').tint(blend(tint(i), 'foam', .25)).fade(tint(i)).shade(blend(tint(i), 'ink', .45)).shape(cloth(i)), here), here); void rng
  return part('mill').emit(poured('body', made, 6000), here).emit(poured('wheel', wheel, 2600).roll(live(({ t }) => -t * 26)), aloft([hub]))
})
// #endregion

// #region capling
// A toadstool as high as a tree. Its cap hangs down at the rim, and what falls out from between its gills shines a little.
export const capling = asks('kit.capling', { high: 5.4, wide: 2.5, seed: 1, tint: 'wine', spots: 'petal' }, ({ high, wide, seed, tint, spots: pale }) => {
  const rng = random('cap' + seed), lx = rng(-.5, .5), lz = rng(-.5, .5), top = [lx, high * .8, lz], stem = tube([[0, -.4, 0], [lx * .1, high * .25, lz * .2], [lx * .7, high * .55, lz * .6], top], u => wide * (.2 - .09 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + .1 * (1 - u) ** 6)).sides(12).steps(16), waves = 4 + seed % 3
  const at = (u, a, out = 0) => { const r = wide * Math.sin(u * 1.62) / Math.sin(1.62) + out, rim = u ** 5, y = high * .8 + high * .23 * (1 - u ** 2.3) - rim * wide * (.20 + .09 * Math.cos(waves * a + seed)) + .1 * wide * Math.exp(-((u / .16) ** 2)); return [top[0] + Math.sin(a) * r, y, top[2] + Math.cos(a) * r] }
  const dome = shape('dome', o => { const s = new Sheet(), f = Math.sqrt(o.share ?? 1), R = Math.max(5, Math.round(11 * f)), n = Math.max(10, Math.round(30 * f)); for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) s.vertex(at(j / R, (i % n) / n * TAU), j / R, i / n); s.weave(0, R + 1, n + 1, false); return s })
  const gills = shape('gills', o => { const s = new Sheet(), n = Math.max(16, 2 * Math.round(22 * Math.sqrt(o.share ?? 1))); for (const [u, drop, fold] of [[1, 0, 0], [.8, .16, .06], [.45, .08, .05], [.14, .02, 0]]) for (let i = 0; i <= n; i++) { const p = at(u, -(i % n) / n * TAU); s.vertex([p[0], u === 1 ? p[1] : high * .8 + drop * wide * .2 - (i % 2 ? fold * wide : 0), p[2]], u, i / n) } s.weave(0, 4, n + 1, false); return s })
  const spots = Array.from({ length: 9 }, () => { const u = rng(.2, .85), a = rng() * TAU, p = at(u, a), q = at(u + .04, a); return { p, tilt: Math.atan2(p[1] - q[1], Math.hypot(q[0] - p[0], q[2] - p[2])) * 360 / TAU, turn: a * 360 / TAU, size: rng(.12, .3) * wide * .45 } })
  let made = part('made').emit(part('stem').marks('skin').grain(1.2).tint(blend('foam', 'straw', .3)).fade('petal').shade(blend('petal', 'wine', .4)).shape(stem), here).emit(part('dome').marks('cap').grain(1.2).tint(tint).fade(blend(tint, 'flower', .4)).shade(blend(tint, 'ink', .4)).shape(dome), here)
    .emit(part('gills').marks('plain').tint(blend('petal', 'light', .5)).fade('light').shade('flower').glow(.35).shape(gills), here).emit(part('skirt').marks('skin').tint('foam').fade('light').shade('petal').shape(lathe([[wide * .13, .2 * wide * .5], [wide * .3, -.04], [wide * .26, -.07]], { sides: 16 })), aloft([[lx * .82, high * .62, lz * .75]]))
  for (const { p, tilt, turn, size } of spots) made = made.emit(part('spot').marks('plain').tint(pale).shade(blend(pale, 'wine', .4)).shape(lathe([[0, .05 * size], [size * .8, .03 * size], [size, -.05]], { sides: 9 })).tilt(tilt), aloft([[...p, turn]]))
  return part('capling').shape(cast(made, { triangles: 2200 }))
})
// #endregion
