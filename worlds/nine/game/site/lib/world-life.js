// Everybody who lives in the valley of Ninety-Nine, and where. world-scene.js asks for it once: inhabited(world, all, place) gives the scene back with all of them in it.
// There are few of them, and each has much room: one in an empty field, one neck in the whole village, one row of birds on one wire. Whoever comes sees them from far away first. Only the parade is many.
// What they are is told in files of their own: yokai.js (things and backs), heads.js, slide.js (long ones), birds.js, parade.js, and the laws for all of them in wake.js. All places are measured in the districts (regions/), so they are right in every night.
import { layOf } from './regions/hollow.js'
import { aloft, part, random, stateOf } from './core.js'
import { all as done } from './biotope.js'
import { laws } from './wake.js'
import { faceless, kasa, wall } from './yokai.js'
import { blossoms, flyers } from './heads.js'
import { planted } from './plantedhere.js'
import { errands } from './errands.js'
import { housed } from './housed.js'
import { beyond, lowfaces } from './lowfaces.js'
import { fieldface } from './fieldface.js'
import { FACE, WALL } from './paddies.js'
import { kindsOf } from './gaits.js'
import { sandals } from './wares.js'
import { neck, washer } from './slide.js'
import { crows, herons, wire, wireAt } from './birds.js'
import { flock, holders, owls } from './oddbirds.js'
import { tube } from './shapes.js'
import { hundredSlowly, parade } from './parade.js'
import { counting, countingBodies } from './counting.js'
import { axis } from './whorl.js'
import { nightsound } from './nightsound.js'
import { plots } from './regions/terraces.js'
import { housesOf as standing } from './village.js'
import { inGorge } from './regions/throat.js'
import { plan } from './houses.js'

const DEG = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, here = aloft([[0, 0, 0]]), lerp = (a, b, t) => a + (b - a) * t

// ---------------------------------------------------------------- what the valley has to offer

// #region ground
// Whoever looks for a place asks here: how high the land is, the points of all ways, and which of them is nearest.
const known = new WeakMap()
export function groundsOf(world) {
  if (known.has(world)) return known.get(world); const high = (x, z) => world.tables.height.at(x, z), dots = world.ways.filter(w => w.kind !== 'ride').flatMap(w => w.points.map(([x, y, z], i) => ({ x, y, z, how: w.how[i], w, i }))), place = key => world.places.find(p => p.key === key)
  const nearest = (x, z, most = 1e9) => { let best = null, far = most; for (const d of dots) { const q = Math.hypot(d.x - x, d.z - z); if (q < far) { far = q; best = d } } return best && { ...best, far } }
  // The pieces of all ways inside of a district on which it is level: lists of points.
  const level = (key, least = 12) => world.ways.filter(w => w.kind !== 'ride').flatMap(w => { const out = []; let run = []; const end = () => { if (run.length > least) out.push(run); run = [] }; w.points.forEach(([x, y, z], i) => { if (world.region(x, z) !== key || run.length && Math.abs(run.at(-1)[1] - y) > .06) end(); if (world.region(x, z) === key) run.push([x, y, z]) }); end(); return out }).sort((a, b) => b.length - a.length)
  const made = { high, dots, place, nearest, level }; known.set(world, made); return made
}
// #endregion

// #region houses
// The houses of the Village with their windows and doors, in meters of the world: [{ kind, how, k, x, y, z, turn, to, windows, … }]. to(p): a point of the house in the world. windows: [{ at, out, wide, high, lit, up }], up: it is on an upper floor. The one house that one can enter is not among them (lookout.js).
const homes = new WeakMap()
export function housesOf(world) {
  if (homes.has(world)) return homes.get(world); const p = world.places.find(q => q.key === 'terraces'), out = []; if (p) { const facing = Math.atan2(...p.out)
    for (const q of standing(plots, world)) { if (q.own === 'window') continue; const [x, z] = p.place(q.u, q.v), y = q.y - world.options.water, turn = facing + q.turn * DEG, c = Math.cos(turn), s = Math.sin(turn), to = ([a, b, d]) => [x + a * c + d * s, y + b, z - a * s + d * c], way = ([a, b, d]) => [a * c + d * s, b, -a * s + d * c], shape = plan(q.kind, q.how)
      out.push({ ...q, x, y, z, turn, to, way, shape, windows: shape.places.flat.filter(f => ['window', 'paper', 'bars'].includes(f.kind)).map(f => ({ at: to(f.at), out: way(f.out), wide: f.wide, high: f.high, lit: !!f.lit, up: f.at[1] > 3.2, front: f.out[2] > .7 })) }) } } homes.set(world, out); return out
}
// #endregion

// ---------------------------------------------------------------- who is there

// #region lives
// The way of the neck: out of an upper window, along the fronts of the next houses, down over the lane, and at its end once around, so that a face looks back at whoever comes.
function neckPath(world, house, window, reach = 6) {
  const { dots } = groundsOf(world), out = window.out, [x, y, z] = window.at, near = dots.reduce((b, d) => { const f = Math.hypot(d.x - x, d.z - z); return f < b.f && Math.abs(d.y - house.y) < 1 ? { f, d } : b }, { f: 1e9 }); if (near.f > reach) return null
  // Which way along the lane? The one that stays level for longer.
  const P = near.d.w.points, i = near.d.i, runs = [1, -1].map(s => { let n = 0; while (P[i + s * (n + 1)] && Math.abs(P[i + s * (n + 1)][1] - house.y) < .3 && n < 30) n++; return { s, n } }).sort((a, b) => b.n - a.n)[0], at = m => { let q = i, left = m; while (left > 0 && P[q + runs.s]) { const l = Math.hypot(P[q + runs.s][0] - P[q][0], P[q + runs.s][2] - P[q][2]); if (l >= left) return P[q].map((v, k) => v + (P[q + runs.s][k] - v) * left / l); left -= l; q += runs.s } return P[q] }; if (runs.n < 8) return null
  const long = Math.min(15, .9 * runs.n), side = m => { const a = at(m), b = at(m + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l], to = n[0] * (x - a[0]) + n[1] * (z - a[2]) + n[0] * -out[0] + n[1] * -out[2] < 0 ? -1 : 1; return { a, n: n.map(v => v * to), f: [(b[0] - a[0]) / l, (b[2] - a[2]) / l] } }
  const spot = (m, aside, up) => { const { a, n } = side(m); return [a[0] + n[0] * aside, house.y + up, a[2] + n[1] * aside] }, end = side(long), last = (f, aside, up) => [end.a[0] + end.f[0] * f + end.n[0] * aside, house.y + up, end.a[2] + end.f[1] * f + end.n[1] * aside]
  return { much: long + (near.d.w.key === 'ring' ? 20 : 0) - near.f, path: [[x - 1.6 * out[0], y - .3, z - 1.6 * out[2]], [x - .7 * out[0], y - .3, z - .7 * out[2]], [x + .5 * out[0], y - .35, z + .5 * out[2]], spot(1.8, .75, y - house.y - .75), spot(.42 * long, .85, 2.9), spot(.66 * long, .7, 2.35), spot(.86 * long, .35, 1.8), last(.1, .05, 1.52), last(.62, -.45, 1.48), last(.42, -1.0, 1.55), last(-.4, -.95, 1.66), last(-1.5, -.62, 1.68)] }
}
// The rest of the woman at the river lies along the edge of the water, where the bank comes out of it, and she kneels at its upper end. From there the way goes on into the river, for the moment in which she leaves.
function bank(world, { gone = 60, side = 1, long = 22 } = {}) {
  const { high } = groundsOf(world), spot = (g, s, up) => { const [x, z] = inGorge(g, side * s); return [x, up === null ? 0 : high(x, z) + up, z] }, wet = g => { let s = 2; while (s < 8 && spot(g, s, 0)[1] < .10) s += .05; return s }, P = []; if (wet(gone) > 7.5 || Math.abs(spot(gone, wet(gone) + 1.2, 0)[1] - 1.4) > .9) return null
  for (let k = 0; k <= 8; k++) { const g = gone + long * (1 - k / 8.6), s = wet(g) + .16 + .20 * Math.sin(1.9 * k); P.push(spot(g, s, k ? .20 : -.05)) } const w = wet(gone), at = spot(gone, w + .75, 0), [rx, rz] = inGorge(gone, 0), to = Math.atan2(rx - at[0], rz - at[2]), step = (f, up) => [at[0] + f * Math.sin(to), up, at[2] + f * Math.cos(to)], belt = [at[0], at[1] + .40, at[2]]
  P.push(step(-.22, at[1] + .22), belt, step(.30, at[1] + .48), step(1.2, at[1] + .05), step(2.4, -1.1)); for (let k = 1; k <= 5; k++) { const [x, z] = inGorge(gone - 6.4 * k, .6); P.push([x, -2.4, z]) } return { path: P, kneels: belt, to }
}
// For whoever wants to know what the rain falls on, and where a sound could come from. All answers are kept for squares of two meters.
export function soundsIn(world) {
  const { high, place } = groundsOf(world), asked = new Map(), keep = (k, x, z, make) => { const key = `${k} ${Math.round(x / 2)} ${Math.round(z / 2)}`; if (!asked.has(key)) { if (asked.size > 3000) asked.clear(); asked.set(key, make()) } return asked.get(key) }, wet = (x, z) => high(x, z) < -.12
  const water = (x, z) => keep('water', x, z, () => { if (wet(x, z)) return [x, .1, z]; for (let r = 1.5; r < 17; r += 1.5) for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * Math.PI + r, p = [x + r * Math.sin(a), z + r * Math.cos(a)]; if (wet(...p)) return [p[0], .1, p[1]] } return null })
  const roof = (x, z) => keep('roof', x, z, () => { let best = null, far = 19; for (const h of housesOf(world)) { const d = Math.hypot(h.x - x, h.z - z); if (d < far) { far = d; best = [h.x, h.y + 3, h.z] } } return best }), bell = world.wonders.find(w => w.key === 'bell'), village = place('terraces'), fen = place('fen')
  // The frogs sit at the edge of the fields, some way off. The cricket sits somewhere in the grass, and in every square of forty meters there is one.
  const frogs = (x, z) => { if (!fen || Math.hypot(fen.middle[0] - x, fen.middle[1] - z) > fen.radius + 55) return null; const rng = random(`frogs ${Math.round(x / 9)} ${Math.round(z / 9)}`); for (let k = 0; k < 40; k++) { const a = rng(2 * Math.PI), r = rng(17, 38), p = [x + r * Math.sin(a), z + r * Math.cos(a)]; if (wet(...p) && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([i, j]) => !wet(p[0] + i, p[1] + j))) return [p[0], .2, p[1]] } return null }
  const cricket = (x, z) => { const i = Math.round(x / 40), j = Math.round(z / 40), rng = random(`cricket ${i} ${j}`), p = [40 * i + rng(-13, 13), 40 * j + rng(-13, 13)]; return [p[0], high(...p) + .2, p[1]] }
  // For the one thing that is wrong in each district (onewrong.js): the houses around somebody, the nearest one first; the line under the gates, from the tallest to the smallest; the roof of the School; the loudspeaker of the Last Stop; and the middle of the gorge, never farther away than 26 meters.
  const roofs = (x, z) => housesOf(world).map(h => [h.x, h.y + 3, h.z, Math.hypot(h.x - x, h.z - z)]).filter(q => q[3] < 46).sort((p, q) => p[3] - q[3]), at = (key, u, v, up) => { const p = place(key); if (!p) return null; const [x, z] = p.place(u, v); return [x, high(x, z) + up, z] }, stop = world.wonders.find(w => w.key === 'waitroom')
  const lay = place('hollow') && layOf(place('hollow'), high), line = lay && (i => { const q = lay.at(i); return [q.x, q.y, q.z, q.size] }), gorge = place('throat'), throat = gorge && ((x, z) => { const [a, b] = gorge.middle, d = Math.hypot(a - x, b - z), k = Math.min(1, 26 / (d || 1)); return [x + (a - x) * k, high(x, z) + 4, z + (b - z) * k] })
  // The way uphill that begins nine meters behind him and leads past him: so many meters along it, there is this place. Null where nothing rises.
  const uphill = (x, z, y) => {
    const { nearest } = groundsOf(world), d = nearest(x, z, 6); if (!d || Math.abs(d.y - y) > 4) return null; const P = d.w.points, go = (i, s, far) => { let left = far; while (left > 0 && P[i + s]) { left -= Math.hypot(P[i + s][0] - P[i][0], P[i + s][2] - P[i][2]); i += s } return i }, up = P[go(d.i, 1, 16)][1] - P[go(d.i, -1, 16)][1]; if (Math.abs(up) < 3.5) return null
    const s = Math.sign(up), from = go(d.i, -s, 9), walk = [[0, ...P[from]]]; for (let i = from; P[i + s] && walk.at(-1)[0] < 40; i += s) walk.push([walk.at(-1)[0] + Math.hypot(P[i + s][0] - P[i][0], P[i + s][2] - P[i][2]), ...P[i + s]]); return m => { const k = walk.findIndex(q => q[0] >= m); if (k < 0) return null; if (!k) return walk[0].slice(1); const a = walk[k - 1], b = walk[k], u = (m - a[0]) / (b[0] - a[0] || 1); const l = Math.hypot(b[1] - a[1], b[3] - a[3]) || 1, side = .85; return [a[1] + (b[1] - a[1]) * u - side * (b[3] - a[3]) / l, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u + side * (b[1] - a[1]) / l] }
  }
  return { water, roof, frogs, cricket, high, roofs, uphill, line, throat, school: at('yard', -2, 21.5, 11), speaker: stop && [stop.at[0], (stop.y ?? high(...stop.at)) + 3.2, stop.at[1]], ...bell && { bell: [bell.at[0], (bell.y ?? high(...bell.at)) + 4, bell.at[1]] }, ...village && { village: [village.middle[0], high(...village.middle) + 6, village.middle[1]] } }
}
// Around which house do the heads fly? A way that goes once around it, just outside of its eaves, its windows, and places on its ridge where they sit by lantern.
function houseRound(world, h) {
  const { high } = groundsOf(world), [w, d] = h.shape.foot.map(v => v / 2 + .35), ring = [[-w, .7 * d], [-w, -.7 * d], [-.75 * w, -d], [0, -d], [.75 * w, -d], [w, -.7 * d], [w, .7 * d], [.75 * w, d], [0, d], [-.75 * w, d]].map(([a, b]) => { const [x, y, z] = h.to([a, 2.2, b]); return [x, Math.max(y, high(x, z) + 1.6), z] }), ends = h.shape.places.end.filter(e => e.at[1] > h.shape.high - 2).map(e => h.to(e.at)), [p, q] = [ends[0] ?? h.to([-2, h.shape.high - .5, 0]), ends[1] ?? h.to([2, h.shape.high - .5, 0])]
  return { round: ring, windows: h.windows.filter(v => !v.up).map(v => [...v.at, Math.atan2(-v.out[0], -v.out[2])]), perches: Array.from({ length: 5 }, (_, i) => [...p.map((v, k) => lerp(v, q[k], .22 + .14 * i) + (k === 1 ? .16 : 0)), h.turn]) }
}
// All of them for one night, as [name, part] pairs, one after the other, because some of them take a while to make. Whoever is still at work gives nothing for a moment.
export function* livesOf(world, grown = null) {
  const { high, place, level } = groundsOf(world), how = { world, seed: world.seed }, stands = (p, u, v, up = 0) => { const [x, z] = p.place(u, v); return [x, high(x, z) + up, z] }
  // The first one whom one sees, from the halt: somebody with an umbrella, far out in a field. There is nobody below it.
  if (place('fen')) yield ['kasa', kasa({ at: stands(place('fen'), -66.5, 19), turn: 2.6, tall: 1.85, wide: .55, range: 8, keep: 11, luck: 0, world })]
  // Birds. A heron has the northern field below the wall of stones to itself, and seven crows sit on a wire along the way from the halt.
  if (place('fen')) {
    yield ['heron', herons([{ at: stands(place('fen'), 30, -27), range: 9, keep: 8 }], { ...how, high })]; const line = { from: stands(place('fen'), 11, 39.5), to: stands(place('fen'), 35, 38.6), high: 6.6 }, w = wireAt(line)
    const rel = part('line').emit(wire({ from: [0, 0, 0], to: line.to.map((v, k) => v - line.from[k]), high: line.high }), aloft([line.from])); yield ['wire', rel]; yield ['crows', crows({ places: Array.from({ length: 11 }, (_, i) => [...w.at(.26 + .045 * i), w.turn]) }, how)]
  }
  // The Big Field is a face, for whoever stands on one place on top of the wall.
  if (place('fen')) { yield; const p = place('fen'), [x, z] = p.place(WALL.u + 1.6, FACE.at[1] + 2.5), [a, b] = p.place(...FACE.at); yield ['bigfield', fieldface({ from: [x, high(x, z) + 1.6, z], turn: Math.atan2(a - x, b - z), far: WALL.u + 1.6 - (FACE.at[0] - FACE.half[0]) - 3.5 }, how)] }
  // An owl on a post beside the stair in the wood, small ones on the ropes of the bridge, and very far away, over the end of the gorge, a flock. From the halt it is hidden behind the Heap: there nobody should see anything but the wall, the umbrella and the hill.
  { const w = world.ways.find(w => w.key === 'ring'), run = w?.points.map((p, i) => [...p, i]).filter(([x, , z, i]) => w.how[i] === 'stair' && world.region(x, z) === 'forest') ?? [], p = run[Math.floor(.62 * run.length)]; if (p) { const q = w.points[p[3] + 1] ?? w.points[p[3] - 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, x = p[0] - 2.3 * (q[2] - p[2]) / l, z = p[2] + 2.3 * (q[0] - p[0]) / l, g = high(x, z), post = part('owl post').emit(part('post').shape(tube([[0, -.4, 0], [.03, .7, .01], [0, 1.25, 0]], u => .085 - .012 * u).sides(9).steps(4)).tint('ink').shade('ink').tone('black'), here); yield ['post', part('beside the stair').emit(post, aloft([[x, g, z]]))]; yield ['owl', owls([{ at: [x, g + 1.25, z], turn: Math.atan2(p[0] - x, p[2] - z) }], how)] } }
  { const w = world.ways.find(w => w.key === 'ring'), runs = []; w?.points.forEach(([x, y, z], i) => { if (w.how[i] !== 'bridge') return; const last = runs.at(-1); if (last && last.i === i - 1) { last.push([x, y, z, last.at(-1)[3] + Math.hypot(x - last.at(-1)[0], z - last.at(-1)[2])]); last.i = i; last.deep = Math.max(last.deep, y - high(x, z)) } else runs.push(Object.assign([[x, y, z, 0]], { i, deep: 0, half: Math.min(1.8, world.trails?.all[world.ways.indexOf(w)]?.points[i].wide ?? 1.5) / 2 + .16 })) }); const best = runs.sort((a, b) => b.deep - a.deep)[0] ?? [], P = best.slice(3, -3), L = best.at(-1)?.[3] || 1; if (P.length > 8 && best.deep > 16) yield ['holders', holders([{ many: 5, places: P.flatMap(([x, y, z, d], i) => { const q = P[i + 1] ?? [2 * x - P[i - 1][0], 0, 2 * z - P[i - 1][2]], l = Math.hypot(q[0] - x, q[2] - z) || 1, s = i % 2 ? 1 : -1; return [[x - s * best.half * (q[2] - z) / l, y + 1.06 + .12 * Math.cos(2 * Math.PI * d / L), z + s * best.half * (q[0] - x) / l, Math.atan2(q[0] - x, q[2] - z)]] }) }], how)] }
  yield ['flock', flock({ at: [-8, 74, -236], wide: 30, large: 1.7 }, how)]
  // One window in the Village is open.
  { const from = (lit, reach) => housesOf(world).flatMap(h => h.windows.filter(w => w.lit === lit && w.up && w.front).map(w => neckPath(world, h, w, reach))).filter(Boolean).sort((a, b) => b.much - a.much)[0], best = from(true) ?? from(false) ?? from(true, 11) ?? from(false, 11); if (best) yield ['neck', neck({ path: best.path, stops: [6, 11] }, how)] }
  // Somebody washes her hair in the river of the Throat, on the side on which nobody walks.
  if (place('throat')) { const there = bank(world); if (there) { yield; yield ['washer', washer(there, how)] } }
  // Heads that have gone out for the night fly around one of the houses with straw on it. One looks down on it from the lane above all roofs.
  { const top = level('terraces', 24)[0], to = h => top ? Math.min(...top.map(([x, , z]) => Math.hypot(x - h.x, z - h.z))) : 0, h = housesOf(world).filter(h => h.kind === 'thatch').sort((a, b) => to(a) - to(b))[0]; if (h) yield ['flyers', flyers([{ ...houseRound(world, h), many: Math.min(9, 3 + Math.floor(world.seed / 12)) }], how)] }
  // A wall that was not there before, across a lane, and a pair of sandals that has an errand.
  { const lanes = level('terraces', 7), across = ([x, y, z], [a, , b]) => [x, y - .05, z, Math.atan2(a - x, b - z)], spots = lanes.flatMap(run => run.length > 16 ? [across(run[Math.floor(.5 * run.length)], run[Math.floor(.5 * run.length) + 1])] : []).slice(0, 5); if (spots.length) yield ['wall', wall({ places: spots, wide: 3.1, world })]
    const run = lanes[1] ?? lanes[0]; if (run) { yield; yield ['sandals', errands([{ way: run, luck: 0, pace: 1.7 }], { ...how, made: kindsOf([{ thing: sandals(), size: 1.12, gait: 'patter' }]) })] } }
  // Where one comes into the Village from the wood, a small house stands in the lane. It is not always the same place.
  { const first = r => { const d = groundsOf(world).nearest(r[0][0], r[0][2]); return (d.w.key === 'ring' ? 0 : 1e5) + d.i }, run = level('terraces', 7).filter(r => r.length > 14 && r.length < 34).sort((a, b) => first(a) - first(b))[0]; if (run) { yield; yield ['housed', housed([{ way: run, from: .55, seed: 3 }], how)] } }
  // On the lane above all roofs, somebody stands at the edge and looks down.
  { const run = level('terraces', 24)[0]; if (run) { const i = Math.floor(.68 * run.length), [x, y, z] = run[i], [a, , b] = run[i + 1], l = Math.hypot(a - x, b - z), s = [1, -1].map(q => ({ q, low: high(x - q * 9 * (b - z) / l, z + q * 9 * (a - x) / l) })).sort((p, q) => p.low - q.low)[0].q; yield ['faceless', faceless({ at: [x - s * .95 * (b - z) / l, y, z + s * .95 * (a - x) / l], world })] } }
  { if (world.faces?.length) { yield; yield ['blossoms', blossoms(world.faces, how)] } }
  // Whoever stands still in the dark finds a red lily there, later.
  yield ['lilies', planted({ world })]
  // In the fog above the Village there is a face, and behind the last ridge somebody comes up, a little at a time, while nobody looks.
  if (place('terraces')) { const [x, z] = place('terraces').middle; yield ['lowfaces', lowfaces([{ at: [x + 4, 84, z - 16], size: 84 }], how)] }
  yield ['beyond', beyond(world)]
  yield ['nightsound', nightsound({ world, seed: world.seed, places: soundsIn(world) })]
  // The Hundred come in the hour of the ox, along the ring.
  const ring = world.ways.find(w => w.key === 'ring'); if (ring) { const made = yield* hundredSlowly(); yield ['parade', parade(ring.points, { ...how, made })]; yield; const [x44, z44] = axis(44); countingBodies(); yield ['counting', counting({ base: [x44, 44, z44], hides: [x44 - 5, 60, z44 - 1], rises: [x44 - 15, 100, z44 - 2] }, how)] }
}
// #endregion

// ---------------------------------------------------------------- the scene

// #region inhabited
// all: the part that holds the whole world, and where: its place. Both come back, inhabited. grown: what grows here. lives: only these, such as ['kasa', 'neck'], for a picture of one of them.
export const inhabited = (...given) => done(inhabitedSlowly(...given))
// The same in small steps, for a page that has to go on in between. The laws come first: they say what he sees, how many are awake, and how much he should be afraid.
export function* inhabitedSlowly(world, all, where, { grown = null, lives = null } = {}) {
  let out = all.edit('traveler', t => stateOf(t).state ? t : t.state({ here: 1 })).emit(laws(world), here); yield
  for (const one of livesOf(world, grown)) { if (one && (!lives || lives.includes(one[0]))) out = out.emit(one[1].as(one[0]), here); yield }
  return [out, where]
}
// #endregion
export { hold, soft }
