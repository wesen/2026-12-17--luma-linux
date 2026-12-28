// 8. Rust Garden: they wanted to catch it. A yard of machines that once had one task between them, and whoever looks long enough can work it out.
// The dish listened for the breath of the shell. The ball on the mast fell when it came. A pipe on arches brought the drift into the tank, and the nets took what the wind had carried past. The crane put the stones onto the ropes that hold the nets up.
// It did not last. The nets are the oldest part of it, and the farther one goes under them, the older they get: iron, then poles, then trunks, and at the end a small net on a stick.
import { biotope } from '../biotope.js'
import { by, plants as P, edged, kit } from './shared.js'
import { bump, hold, lerp, luck, rough, soft, spread, wavy, TAU } from '../earth.js'
import { part, aloft } from '../core.js'
import { machine } from '../works.js'
import { breathOf } from '../breath.js'
import * as Y from '../yardworks.js'

// #region plan
// What has been built is straight, and lies at an angle to the ring. a goes along the long wall, away from the gorge and towards the moor. b goes across it, from the shell towards the sea.
const COS = Math.cos(24.8 / 360 * TAU), SIN = Math.sin(24.8 / 360 * TAU), LONG = -24.8          // LONG: the turn, in degrees, of whatever looks along b
export const plan = (a, b) => [a * COS - b * SIN, a * SIN + b * COS]
const across = (u, v) => [u * COS + v * SIN, v * COS - u * SIN]
// Three levels: the terrace before the shell, the floor of the yard, and the dock that is cut into it, all in meters above the sea.
export const LEVEL = { terrace: 13.3, floor: 9.2, dock: 6.1 }
const WALL = -7, GAP = 21.85, DOCK = { from: -47, to: -11.5, wide: 6.2 }          // at which b the terrace ends, at which a its wall has a gate, and where the dock lies
// Level ground, exactly so high, for what somebody has built there: [u, v, radius, height, how soft its edge is]. HOLLOW: in which direction the first hollow of the crane lies, in degrees.
const MASTFOOT = plan(-8, 15), CRANE = [-42, .5], HOLLOW = 80, TANK = [-18, -37], DISH = [23, -23], PACER = [-6.8, 28.2]
// Four anchors hold the mast, and one of them has not held. Its block has been dragged towards the mast, and the hole where it was is full of water.
const HOLE = [-21.5, 27], DRAG = (() => { const u = MASTFOOT[0] - HOLE[0], v = MASTFOOT[1] - HOLE[1], l = Math.hypot(u, v); return { along: [u / l, v / l], to: [HOLE[0] + 3.7 * u / l, HOLE[1] + 3.7 * v / l], turn: Math.atan2(u, v) / TAU * 360 } })()
const ANCHORS = [[...plan(20, 13.4), 'floor'], [14, -6.5, 'terrace'], [...DRAG.to, 'floor'], [-29, 17.5, 'floor']]
const PADS = [[...MASTFOOT, 4.5, 'floor', 3], [...CRANE, 5, 'floor', 3], [...TANK, 8.4, 'terrace', 3], [...DISH, 8, 'terrace', 4], [...PACER, 13, 'floor', 4], ...ANCHORS.map(([u, v, level]) => [u, v, 1.6, level, 2])]
// The short cut into the Hollow (trails.js) begins here, as a pipe that goes into a hill: where, and in which direction.
const PIPE = { from: [6, -45], along: [-.788, -.616] }
// #endregion

// ---------------------------------------------------------------- where things stand

const facing = place => Math.atan2(...place.out), turned = (place, degrees) => facing(place) + degrees / 360 * TAU
// Something at a place of the plan, exactly so high: a row for stands. up: a level, or meters above the sea.
const put = (place, [u, v], up, degrees = 0, scale = 1) => { const [x, z] = place.place(u, v); return [x, typeof up === 'string' ? LEVEL[up] : up, z, turned(place, degrees), scale] }
const onGround = (place, world, [u, v], degrees = 0, scale = 1, sink = 0) => { const [x, z] = aside(world, place.place(u, v), .9); return [x, world.tables.height.at(x, z) + world.options.water - sink, z, turned(place, degrees), scale] }
// In every world the ways run a little differently. Whatever would stand in one of them, or nearer than so many meters beside it, moves aside.
function aside(world, [x, z], room) {
  for (let k = 0; k < 5; k++) { let near = null, far = room + 1.2; for (const w of world.trails.all) for (const p of w.points) { if (Math.abs(p.x - x) > far || p.how === 'cave' || p.how === 'ride' || p.high && p.y > world.tables.height.at(p.x, p.z) + world.options.water + 2.4) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; near = p } } if (!near) break; const l = far || 1, more = room + 1.25 - far; x += (x - near.x) / l * more; z += (z - near.z) / l * more }
  return [x, z]
}
// Somebody can let two regions change their places. Then this one gets larger or smaller (place.size), and its machines do not. What belongs to a machine stays beside it: so many meters to its side, and ahead of it.
const beside = (place, [u, v], [du, dv]) => [u + du / place.size, v + dv / place.size]
const clear = (room, spots) => (place, world) => spots(place, world).map(([x, y, z, ...more]) => { const [X, Z] = aside(world, [x, z], room); return [X, y, Z, ...more] })

// #region avenue
// The nets stand over the way, wherever it runs: from the point of the ring nearest to AVENUE[0] to the one nearest to AVENUE[1], all equally far from each other. The first one is the last that was built.
export const AVENUE = [plan(-1, 0), plan(45, -.5)]
export const NETS = [
  { high: 18.5, built: 'girder', mesh: 16, torn: .12, full: .8, stone: 9, twist: 16, seed: 1 }, { high: 17.6, built: 'girder', mesh: 15, torn: .34, full: .7, stone: 2.4, twist: 9, seed: 2, pitch: 3 },
  { high: 16.6, built: 'girder', mesh: 14, torn: .2, full: .75, stone: 3.4, twist: 14, seed: 5, pitch: -3 }, { high: 15.7, built: 'stayed', mesh: 13, torn: .46, full: .6, stone: 0, twist: 5, seed: 4, pitch: 9, hem: .5 },
  { high: 14.8, built: 'stayed', mesh: 12, torn: .22, full: .7, stone: 5, twist: -9, seed: 9, pitch: -2 }, { high: 13.8, built: 'stayed', mesh: 11, torn: .36, full: .6, stone: 2.6, twist: 7, seed: 6, pitch: 5 },
  { high: 12.8, built: 'trunk', mesh: 10, torn: .28, full: .62, stone: 3.6, twist: 13, seed: 7, pitch: -4 }, { high: 11.8, built: 'trunk', mesh: 8, torn: .42, full: .55, stone: 0, twist: 4, seed: 8, pitch: 7 },
]
// What the years have done to them: at first they are whole and full, and after 400 years hardly more than their frames is left, and creepers. NETS says how they are after 160 years.
const worn = (years, first, now, last) => years < 160 ? lerp(first, now, years / 160) : lerp(now, last, (years - 160) / 240)
const netsAt = years => NETS.map(({ twist, torn, full, stone, ...how }, k) => Y.catcher({ ...how, torn: worn(years, .03, torn, .9), full: worn(years, .96, full, .2), stone: years < 90 ? stone || 2.6 : years > 300 && k % 3 === 0 ? 0 : stone, vines: years / 160 }))
// Machines that listen, grown by the rules of chapter 7. Every joint has its year, and what hangs on it falls.
const listenersAt = years => [2, 6].map(seed => machine(['hearing', 'light'], { seed }).age(years))
const tankAt = years => Y.keeper({ high: 13, hole: [184.6, 7.4, 3.1], gone: worn(years, 0, .3, .55) })
// Something that depends on the age of the machines. It is made once for each age.
const aged = make => { const known = new Map(); return ({ options: { years } }) => { if (!known.has(years)) known.set(years, make(years)); return known.get(years) } }
const pointsOf = (world, [from, to], n, place) => {
  const ring = world.trails.ring, near = ([u, v]) => { const [x, z] = place.place(u, v); let k = 0, far = Infinity; ring.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; k = i } }); return k }, [i0, i1] = [near(from), near(to)]
  return Array.from({ length: n }, (_, k) => { const i = Math.round(lerp(i0, i1, k / (n - 1))), p = ring[i], b = ring[Math.max(0, i - 4)], c = ring[Math.min(ring.length - 1, i + 4)]; return { x: p.x, y: p.y, z: p.z, ahead: Math.atan2(c.x - b.x, c.z - b.z) } })
}
// Whoever goes along looks at the front of each net, and the stones hang at the right, before the sea.
const avenue = (place, world) => pointsOf(world, AVENUE, NETS.length, place).map(({ x, z, ahead }, k) => { const { high, twist } = NETS[k], a = ahead + Math.PI + twist / 360 * TAU, off = .065 * high; return [x + off * Math.cos(a), Math.max(LEVEL.floor - 1.5, world.tables.height.at(x, z) + world.options.water), z - off * Math.sin(a), a, 1] })
const feet = (place, world) => avenue(place, world).flatMap(([x, , z, a], k) => [-.40, .27].map(q => { const d = q * NETS[k].high, X = x + d * Math.cos(a), Z = z - d * Math.sin(a); return [X, world.tables.height.at(X, Z) + world.options.water, Z, a + k, k > 5 ? .8 : 1] })).filter(([x, , z]) => world.trails.all.every(w => w.points.every(p => p.high || Math.hypot(p.x - x, p.z - z) > 1.45)))          // and none of them in a way
// #endregion

// The iron wall along the foot of the terrace. It is higher in the dock.
const wall = (place, world) => Array.from({ length: 17 }, (_, i) => -46.4 + 5.25 * i).filter((_, i) => ![0, 9, 13].includes(i)).map((a, i) => { const low = a < DOCK.to; return put(place, plan(a, WALL + (low ? 1.5 : 1.35) + .25 * Math.sin(i * 2.3)), low ? LEVEL.dock - .1 : LEVEL.floor - .1, LONG + 3 * Math.sin(i * 1.7), (low ? 1.56 : 1.02) * place.size) })
  // No piece of it stands across a way, also not in a world where the ways run a little differently.
  .filter(([x, , z, turn, scale]) => { const half = 2.8 * scale, dx = Math.cos(turn), dz = -Math.sin(turn); return world.trails.all.every(w => w.points.every(p => { if (p.high || p.how === 'cave' || Math.abs(p.x - x) > 7) return true; const s = hold((p.x - x) * dx + (p.z - z) * dz, -half, half); return Math.hypot(p.x - x - s * dx, p.z - z - s * dz) > 1.2 })) })
const mastAnchors = ANCHORS.map(([u, v, level]) => [u - MASTFOOT[0], LEVEL[level] - LEVEL.floor + .7, v - MASTFOOT[1]]), [windward, inner, , lee] = mastAnchors, pulled = [0, 1, 2].map(k => k === 1 ? Y.PULLED.ring[1] : ANCHORS[2][k / 2] - MASTFOOT[k / 2] + DRAG.along[k / 2] * Y.PULLED.ring[2])
const mast = Y.mast({ anchors: [{ from: 22, to: windward }, { from: 36.4, to: windward }, { from: 36.4, to: inner }, { from: 22, to: inner }, { kind: 'slack', from: 22, to: pulled }, { kind: 'snapped', from: 36.4, to: lee }] })
const once = fn => (place, world) => [fn(place, world)]
// A cable leads from the foot of the dish around it, and then along a trail to the moor. It is one piece after the other, and none of them lies on a way that everybody takes.
const cable = (place, world) => {
  const trail = (world.trails.all.find(w => w.key === 'cable' && w.region === place.key)?.points ?? []).filter((_, i) => i > 4 && i % 4 === 0), line = [...[[24.6, -14.2], [18, -15.2], [13.8, -20.5], [12.4, -28.5], [12.8, -36.5]].map(p => place.place(...p)), ...trail.map((p, i) => { const q = trail[i + 1] ?? p, a = trail[i - 1] ?? p, l = Math.hypot(q.x - a.x, q.z - a.z) || 1, side = 1.1 * Math.cos(i * .9); return [p.x + (q.z - a.z) / l * side, p.z - (q.x - a.x) / l * side] })]
  const out = [], trodden = world.trails.all.filter(w => w.kind === 'trodden').flatMap(w => w.points), free = (x, z) => trodden.every(p => Math.hypot(p.x - x, p.z - z) > 2.4), step = 2.55; let left = step / 2
  for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az); for (; left < l; left += step) { const x = lerp(ax, bx, left / l), z = lerp(az, bz, left / l); out.push([x, world.tables.height.at(x, z) + world.options.water, z, Math.atan2(bx - ax, bz - az), 1]) } left -= l }
  return out.filter(([x, , z]) => free(x, z))
}
// The place of a point of a machine: where the machine stands, how far it is turned, and [to its side, up, ahead of it] from its foot.
const at = (place, spot, degrees, [x, , z]) => { const t = degrees / 360 * TAU, c = Math.cos(t), s = Math.sin(t); return beside(place, spot, [x * c + z * s, z * c - x * s]) }
const fromMast = ([u, v]) => [u - MASTFOOT[0], v - MASTFOOT[1]]

// ---------------------------------------------------------------- what moves

// The rails run beside the nets, around the pile of stones and one leg of the pacer, and come back. A bush has grown over them in one place.
const ROUND = [[-1, 9.4], [6, 7.9], [14, 7.3], [22, 6.9], [29, 7.4], [35, 9], [39, 12.4], [37, 16.6], [31, 19], [23, 19.9], [14, 20.4], [6, 19.6], [0, 17.4], [-3, 13.4]]
const curved = (list, closer = 1) => { const n = list.length, out = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => list[(k + n) % n]), m = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / closer); for (let k = 0; k < m; k++) { const t = k / m; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) } } return out }
const curvedLine = (list, closer) => { const all = curved([...list, ...list.slice(1, -1).reverse()], closer), end = list.at(-1); let k = 0, far = Infinity; all.forEach((p, i) => { const d = Math.hypot(p[0] - end[0], p[1] - end[1]); if (d < far) { far = d; k = i } }); return all.slice(0, k + 1) }
const here0 = aloft([[0, 0, 0]]), BURROW = plan(-27.5, 4.3), HEAP = plan(-5.6, 9.4), CARRY = [[19, 4.7], [12.5, 4.4], [6, 4.5], [.5, 4.2], [-3.4, 5.6], [-5.3, 8.2]]          // where the gleaners go, from the nets to their heap
export const TRACK = curved(ROUND).map(([a, b]) => plan(a, b)).map(([u, v]) => [u, 0, v])          // in the measures of the yard, on level ground
export const CARS = [0, .46].map(late => ({ stops: [.09, .2, .31, .62], late }))          // two cars, nearly half a round apart
// The posts that wake one after the other, from the edge of the yard to the last net.
const WATCH = [[14.4, -38.4], [-9, -20.5], [-34.5, -29], [-48.8, -16.2], plan(-16.2, 8.4), plan(12, -8.4), plan(30, 11.8), plan(47, 4.5)]

export const yard = {
  key: 'yard', title: 'Rust Garden', radius: 58, slot: 'northwest',
  says: 'Machines as large as houses, which once caught the drift. Creepers hold them now, and some still work.',
  shape: 'a leaning mast, a row of slanting yards with nets, and a machine with one leg in the air', palette: 'Pollen Noon', night: 'Lantern Marsh', paint: ['#a8733f', '#8f9150'],
  ground: { soil: 'plates', patch: { kind: 'gravel', tint: 'stain', light: 'petal', shade: 'bark' }, share: .34, size: 8, rock: { kind: 'earth', tint: 'stain', light: 'wood', shade: 'bark', stain: 'moss' }, way: 'wood' },
  rock: .5, shore: 7, wild: .6,
  grows: ['berrybush', 'treefern', 'vine', 'reed', 'fan'], lives: ['porter', 'gleaner', 'cart', 'snuffer', 'lodger', 'moth'],
  wonders: [
    { key: 'mast', title: 'The Leaning Mast', at: MASTFOOT, turn: 0, high: 38, near: 30, keep: 5.5, room: 0, free: 5, own: true, chapter: 5, says: 'It stands on a single point, and only its cables hold it. The ball on it falls whenever the shell breathes.' },
    { key: 'tank', title: 'The Tank', at: TANK, turn: 175, high: 15, near: 24, keep: 8.4, room: 0, free: 8, own: true, chapter: 6, says: 'It kept what the pipe had brought. Its lid leans beside it, and through its round hole one sees the shell.' },
    { key: 'pacer', title: 'The Pacer', at: PACER, turn: 138, high: 21, near: 34, keep: 0, room: 0, free: 7, chapter: 3, says: 'It once measured this land by walking over it, and stopped in the middle of a step.' },
    { key: 'dish', title: 'The Dish', at: DISH, turn: 189, high: 16, near: 26, keep: 10, room: 0, free: 8, own: true, chapter: 7, says: 'It listened for the breath of the shell. Now it catches rain, and a tree stands in it.' },
    { key: 'crane', title: 'The Crane', at: CRANE, turn: 0, high: 20, near: 26, keep: 12.6, room: 0, free: 6, own: true, chapter: 7, says: 'It lifts a stone, turns, and puts it down again, day and night. Nobody has told it to stop.' },
  ],
  views: [
    { key: 'yard', title: 'They wanted to catch it', from: [8.6, -45.5], look: { at: [1, 6], up: 9 }, lens: 66, wide: 34, shape: 'a mast on its cables, nets in a row, and a crane that turns', frame: 'the dish with its tree, and a post', calm: [-2, -28] },
    { key: 'lines', title: 'Slanting lines', from: [-6, -30.6], look: { at: [12, 5], up: 8 }, lens: 62, wide: 30, shape: 'dark lines before the evening: yards, one behind the other, and cables', frame: 'the edge of the dish, and the foot of the mast', calm: [2, -18] },
    { key: 'hole', title: 'The lid is gone', from: [-20.4, -29.4], look: { at: [-17.4, -43.4], up: 6.4 }, lens: 66, wide: 12, shape: 'the shell, in a round hole', frame: 'the torn wall of a tank', calm: [-17, -33] },
    { key: 'mouth', title: 'As high as a door', from: [10.4, -41.6], look: { at: [6, -45], up: 1.7 }, lens: 62, wide: 30, shape: 'a pipe that goes into a hill', frame: 'its lid, on one hinge', calm: [7, -45] },
    { key: 'crane', title: 'Nobody has told it to stop', from: [-41.4, -25.2], look: { wonder: 'crane', up: 7 }, lens: 66, wide: 30, shape: 'a crane that lifts a stone, turns, and puts it down again', frame: 'the edge of the dock, and a post', calm: [-41, -14] },
    { key: 'dock', title: 'Somebody has moved in', from: [-41.6, -19.2], look: { at: [-24, -6], up: 4 }, lens: 66, wide: 26, shape: 'a light in a boiler, below a net that has come down', frame: 'the wall of iron', calm: plan(-36, 0) },
    { key: 'pacer', title: 'One leg in the air', from: plan(-8, 0), look: { wonder: 'pacer', up: 9 }, lens: 64, shape: 'the pacer against the low sun', frame: 'the first net, and the foot of the mast', calm: [-6, 12] },
    { key: 'nets', title: 'The avenue of nets', from: plan(-7, 0), look: { at: plan(24, 1), up: 6.4 }, lens: 60, wide: 22, shape: 'yards with torn nets, one behind the other', frame: 'the first of them', calm: plan(14, 1) },
    { key: 'portal', title: 'Down through the wall', from: plan(GAP - .2, -15.6), look: { at: plan(20, 6), up: 4.6 }, lens: 62, wide: 20, shape: 'nets full of light, in a gate of iron', frame: 'a gate that hangs askew', calm: plan(GAP, -5) },
  ],
  route: [[8, -44], [1, -35.5], [-12, -28], [-21.5, -27.2], [-31, -25.2], [-41, -25], plan(-46, 0), plan(-38, .6), plan(-24, -.8), plan(-13, 0), plan(-4, 0), plan(8, 1.4), plan(21, 2.4), plan(34, 1.4), plan(45, -1), [50, 11], [53, 3]],
  // Around the anchor that has not held, and in the ring that the stone of the crane has worn, nothing grows.
  glades: [...Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [CRANE[0] + 11.6 * Math.sin(a), CRANE[1] + 11.6 * Math.cos(a), 1.5] }), [...HOLE, 3.4], [DRAG.to[0] - 2.6, DRAG.to[1] + .6, 3], [...DRAG.to, 3]],
  // [name, who, size, how thick, spots, more], as world-growth.js reads it. Spots as a function: [x, height above the sea, z, turn, scale]. who is null where it depends on the years. Then aged says it, and nobody makes such a machine as long as no island asks for it.
  stands: [
    ['net', null, 'giant', 0, avenue, { triangles: 3400, room: 5, why: 'Nets over the way, each of them older than the one before.', aged: aged(netsAt) }],
    ['footing', Y.footing(), 'rock', .95, feet, { top: .7, triangles: 200, room: 1, reach: 110 }],
    ['mast', mast, 'giant', 0, once(p => put(p, MASTFOOT, 'floor')), { top: 2.2, triangles: 9500, room: 6, why: 'It stands on a single point, and only its cables hold it.' }],
    // Nobody walks through its foot. But the stair winds around the mast above it, so this lies so deep in the ground that only two meters of it count (whatever stands is 20 meters high for the feet, if nobody says otherwise).
    ['mast foot', Y.footing({ size: .4 }), 'rock', 1.6, once(p => put(p, MASTFOOT, LEVEL.floor - 17.8)), { triangles: 40, room: 0, reach: 3 }],
    ['anchor', Y.anchorblock(), 'rock', 1.1, clear(1.1, p => ANCHORS.filter((_, i) => i !== 2).map(([u, v, level], i) => put(p, beside(p, MASTFOOT, fromMast([u, v])), level, 40 * i, 1))), { top: 1, triangles: 300, room: 1.5 }],
    ['pulled anchor', Y.pulled(), 'rock', 1.1, clear(1.1, once(p => put(p, beside(p, MASTFOOT, fromMast(DRAG.to)), LEVEL.floor - .1, DRAG.turn))), { top: 1.6, reach: 90, triangles: 780, room: 1.8, why: 'It has not held, so the mast leans.' }],
    ['pond in a hole', Y.puddle({ size: 1.75, seed: 3 }), 'rock', 0, once(p => put(p, HOLE, LEVEL.floor - .62)), { triangles: 60, room: 2.2, reach: 45 }],
    ['cable', [Y.cord({ clamp: true }), Y.cord({ seed: 2 })], 'rock', 0, cable, { triangles: 130, room: 0, reach: 70, why: 'It once told the moor what the dish had heard.' }],
    ['tank', null, 'giant', 0, once(p => put(p, TANK, 'terrace', -10)), { triangles: 7000, room: 8, why: 'It kept what the pipe brought.', aged: aged(tankAt) }],
    ['lid', Y.lid(), 'rock', 1.6, clear(1.6, once(p => put(p, at(p, TANK, -82, [0, 0, 8.3]), 'terrace', -62))), { top: 5, reach: 130, triangles: 1100, room: 2.6, why: 'It once closed the tank.' }],
    ['pipes that sing', Y.pipes(), 'rock', .9, clear(0.9, once(p => put(p, plan(-20.6, 9.2), 'floor', LONG + 200))), { top: 4, reach: 70, triangles: 700, room: 1.4, why: 'Four tones, once every minute.' }],
    ['tank foot', Y.footing({ size: .55 }), 'rock', 1.32, p => Array.from({ length: 13 }, (_, i) => 32 + i * 22.6).map((d, i) => put(p, at(p, TANK, -10 + d, [0, 0, 6.6]), LEVEL.terrace - .1, 40 * i, 1)), { top: 12, triangles: 90, room: 0, reach: 90 }],
    ['dish', Y.ear(), 'giant', 2.2, once(p => put(p, DISH, 'terrace', 189)), { top: 7, triangles: 7000, room: 9, why: 'It listened to the shell.' }],
    ['mouth', Y.mouth(), 'rock', 0, (p, w) => { const way = w.trails.all.find(q => q.key === 'culvert')?.points, k = way?.findIndex(q => q.how === 'tunnel') ?? -1; if (k < 0) return [onGround(p, w, PIPE.from, 90)]; const a = way[k], b = way[k + 3]; return [[a.x, a.y - .1, a.z, Math.atan2(a.x - b.x, a.z - b.z), 1]] }, { triangles: 2150, room: 3, reach: 160, why: 'The largest pipe. One can walk through it.' }],
    ['pipe on arches', Y.aqueduct({ from: [8.3, 7.3, -3.6], to: [38, 17, -94] }), 'giant', 0, once(p => put(p, TANK, 'terrace')), { triangles: 9000, room: 0, reach: 500, why: 'It brought the drift down from the shell.' }],
    ['iron wall', [1, 2].map(seed => Y.piles({ seed })), 'rock', 0, wall, { triangles: 700, room: 1.5, why: 'It holds the terrace back.' }],
    ['portal', Y.portal(), 'tree', 0, once(p => put(p, plan(GAP, WALL + 1.1), 'floor', LONG, p.size)), { triangles: 2750, room: 4, why: 'Somebody has lifted it, and then a chain broke.' }],
    ['boiler', [Y.boiler({ seed: 3 })], 'rock', 1.5, clear(1.7, p => [put(p, plan(-34, 9.4), 'floor', LONG + 188), put(p, plan(-29.6, 9.8), 'floor', LONG + 174), put(p, plan(-19, 4.2), 'dock', LONG + 90, .9), put(p, [35, -30], 'terrace', 60)]), { top: 3.2, triangles: 1500, room: 3.4 }],
    ['fallen net', Y.fallen(), 'giant', 0, once(p => put(p, plan(-20.5, .4), LEVEL.floor + 3.6, LONG + 180 - 12, p.size)), { triangles: 4200, room: 2, why: 'One of the nets has come down over the dock.' }],
    ['rails', Y.rails(TRACK, { gone: [[.70, .735], [.86, .885]] }), 'rock', 0, once(p => put(p, [0, 0], 'floor', 0, p.size)), { triangles: 3600, room: 0, reach: 170, why: 'Two cars still go around on it.' }],
    ['listener', null, 'giant', .7, (p, w) => [[14.5, 36.5, 200, 1.05], [40, -13, 150, 1.25], [-57.5, -15, 60, 1], [-20.5, 35.5, 170, 1.15]].map(([u, v, turn, size]) => onGround(p, w, [u, v], turn, size, .1)), { top: 3, triangles: 2600, room: 4, why: 'It grew by rules, and then everybody left. Whatever breaks, falls.', aged: aged(listenersAt) }],
    ['drum', Y.spool({ size: 1.9 }), 'rock', 1.1, clear(1.1, p => [put(p, [2.4, -19.8], 'terrace', 62)]), { top: 3.6, reach: 110, triangles: 760, room: 2.4 }],
    ['watch post', Y.watchpost(), 'tree', .5, (p, w) => WATCH.map(([u, v], i) => onGround(p, w, [u, v], 50 * i)), { top: 8, triangles: 900, room: 1.6, why: 'One wakes the next.' }],
    ['lever', Y.lever(), 'rock', .7, clear(0.8, once(p => put(p, [CRANE[0] + 7.4, CRANE[1] - 1.5], 'floor', -100))), { top: 1.6, reach: 60, triangles: 1300, room: 1.4, why: 'Somebody drove the crane from here.' }],
    ['tally', Y.tally(), 'rock', .5, clear(0.5, once(p => put(p, plan(40.5, -6), 'floor', LONG + 70))), { top: 1.8, triangles: 1600, room: 1.5, reach: 70, why: 'Somebody has counted the breaths.' }],
    ['first net', Y.handnet(), 'rock', 0, once(p => put(p, plan(47.8, 2.6), 'floor', LONG - 70)), { triangles: 1500, room: 1.2, reach: 90, why: 'The first of all nets.' }],
    ['heap', Y.heap({ size: 1.25 }), 'rock', .6, clear(0.7, p => [put(p, HEAP, 'floor')]), { top: 0.6, triangles: 1800, room: 1.6, reach: 60, why: 'What gleaners have carried together.' }],
    ['tree in iron', P.greattree, 'giant', 1.2, p => [put(p, beside(p, TANK, [-3.4, -1.2]), 'terrace', 40, .62), put(p, at(p, DISH, 189, Y.EAR.pool), LEVEL.terrace + Y.EAR.pool[1] + .9, 100, .40)], { triangles: 4200, room: 2, why: 'A seed fell into a machine that held water.' }],
    ['burrow', Y.boiler({ nest: true, seed: 5 }), 'rock', 1.4, clear(1.5, once(p => put(p, BURROW, 'dock', 222))), { top: 3.2, triangles: 2200, room: 3.4, why: 'Somebody has moved in.' }],
  ],
  // What moves here. y: meters above the sea, turn: degrees, still: what stands there for whoever is far away. Without it, the thing itself.
  moves: (place, world) => {
    const spot = ([u, v], level, degrees = 0) => ({ at: place.place(u, v), y: LEVEL[level], turn: facing(place) / TAU * 360 + degrees })
    return [
      { key: 'crane', ...spot(CRANE, 'floor', HOLLOW), part: part('working').size(place.size).emit(Y.crane(), here0).emit(Y.craneSounds(), here0).emit(Y.hum(), here0) },
      { key: 'ball', ...spot(MASTFOOT, 'floor'), part: Y.ball(breathOf(world).out) },
      { key: 'trams', ...spot([0, 0], 'floor'), part: part('trams').size(place.size).emit(Y.tram(TRACK, CARS[0]), aloft([[0, 0, 0]])).emit(Y.tram(TRACK, CARS[1]), aloft([[0, 0, 0]])) },
      { key: 'burrower', ...spot(BURROW, 'dock', 222), at: aside(world, place.place(...BURROW), 1.5), part: part('dweller').emit(Y.burrower(), aloft([[0, .12, 2.5]])).emit(Y.songs(), aloft([[3, 3, -2]])).emit(Y.relay(), aloft([[-3, 3, 2]])), still: false },
      { key: 'gleaners', ...spot([0, 0], 'floor'), part: Y.gleaners(curvedLine(CARRY, 1).map(([a, b]) => { const [u, v] = plan(a, b), [x, z] = place.place(u, v); return [u * place.size, world.tables.height.at(x, z) + world.options.water - LEVEL.floor, v * place.size] })), still: false },
      { key: 'light', ...spot(TANK, 'terrace'), part: part('light').emit(kit.beam({ length: 10, width: 1.5, strength: .42 }), aloft([[2.2, 0, -1.6], [-1.2, 0, 2.2]])), still: false },          // it falls through the roof of the tank, where plates are missing
      { key: 'watch', ...spot([0, 0], 'floor'), part: Y.watchers(WATCH.map(spot => { const [x, y, z] = onGround(place, world, spot), [u, v] = place.local(x, z); return [u * place.size, y - LEVEL.floor, v * place.size] })) },
    ]
  },
  // Whatever finds a crack comes up in it. Nothing else in the world has this red.
  rhythm: [.8, .5],
  grow: here => {
    // Below the nets, and how near is a place to the way that one takes under them?
    const under = ({ x, z }) => { const [a, b] = across(...here.local(x, z)); return a > -6 && a < 50 ? soft(8, 3, Math.abs(b - 1.6)) : 0 }, level = ({ slope }) => slope < .16 ? 1 : 0, high = ({ height }) => height > 11.5
    return edged(biotope('Yard')
      .floor({ stain: ({ noise }) => .85 * soft(.45, .6, noise(7)), moss: ({ foot, noise }) => .8 * Math.max(by(foot, 3), soft(.56, .68, noise(9, 2))) }))
      .giants(P.greattree, { apart: 27, dense: ({ way, at }) => way > 8 && !under(at) ? .5 : 0, size: [.45, .7], triangles: 4200, variants: 2 })
      .rocks([Y.cog({ seed: 1 }), Y.plates(), Y.knee(), Y.spool({ lies: true, seed: 2 })], { apart: 5.6, patches: 15, share: .55, dense: s => under(s.at) ? 0 : .35 + .5 * by(s.foot, 6), size: [.68, 1.2], clear: .9, triangles: 760, reach: 170, name: 'scrap', why: 'What has been taken apart lies in heaps, at the foot of walls most of all.' })
      .trees(P.umbrella, { apart: 7.5, patches: 15, share: .36, dense: ({ at, foot }) => under(at) ? 0 : .5 + .4 * by(foot, 6), size: [.6, 1.05], triangles: 1500, variants: 2 })
      .trees(P.fernpalm, { apart: 4, patches: 11, share: .34, dense: ({ foot, at }) => under(at) ? 0 : .35 + .65 * by(foot, 5), size: [.55, .95], triangles: 900, variants: 2 })
      .bushes(P.bramble, { apart: 2.5, patches: 8, share: .44, dense: ({ at, foot }) => .75 + .25 * by(foot, 4) - .55 * under(at), variants: 2 })
      .bushes(P.fernlet, { apart: 1.3, patches: 5, share: .42, reach: 40, variants: 2 })
      .hanging(P.creeperRed, { apart: 1.8, on: 'rim', dense: .95, reach: 90, name: 'red creeper', variants: 1 })
      .herbs([Y.clutter(), Y.clutter({ seed: 2 })], { apart: 3.4, patches: 9, share: .42, dense: ({ at }) => .85 - .4 * under(at), clear: .5, size: [.75, 1.15], triangles: 640, reach: 52, name: 'small scrap', why: 'Screws, chains and springs lie where something has come apart.' })
      .herbs(Y.puddle({ size: 1.8 }), { apart: 6.5, patches: 12, share: .5, dense: s => level(s) * (high(s) ? .3 : .85), clear: .25, lean: 1, size: [.7, 1.3], triangles: 60, reach: 60, name: 'puddle', why: 'Water stands on iron, and gets a skin of rust.' })
      .herbs(P.oats, { apart: 1.15, patches: 8, share: .36, reach: 38, triangles: 230, variants: 1, dense: ({ at }) => .9 - .35 * under(at) })
      .herbs(P.blooms, { apart: .95, patches: 6, share: .16, triangles: 230, variants: 2 })
      .cover(Y.shards(), { apart: 1.7, dense: ({ at }) => .9 * under(at), reach: 34, clear: -.5, triangles: 40, name: 'shards', why: 'What the wind breaks out of the nets lies below them.' })
      .cover(P.tussock, { apart: .78, patches: 5, share: .5, reach: 15, triangles: 90 })
  },
  land({ seed }) {
    return (u, v, x, z) => {
      const [a, b] = across(u, v), wear = wavy(x, z, 9, seed) + .5 * wavy(x, z, 4, seed + 1)
      const terrace = soft(1.7, 0, b + .4 * wear - WALL), dock = soft(DOCK.from - 4, DOCK.from, a) * soft(DOCK.to + 2.5, DOCK.to, a) * soft(DOCK.wide + .9, DOCK.wide - .3, b + .3 * wear) * (1 - terrace)
      // Where the way climbs to the moor, the terrace comes down to it.
      const ramp = soft(43, 56, a) * soft(-26, -4, b)
      let y = lerp(LEVEL.floor, LEVEL.terrace, Math.max(terrace, ramp)) - (LEVEL.floor - LEVEL.dock) * dock
      // Heaps of what has been taken apart, grown over. None of them lies where something stands, or where one goes.
      let heap = 0; spread(x, z, 21, 400 + seed, (far, i, j) => { const r = luck(i, j, 80 + seed); if (r < .6) heap += (1.2 + 3.2 * r) * bump(far, 6 + 6 * r) })
      const lane = (1 - soft(14, 10, Math.abs(b - 1)) * soft(-56, -52, a) * soft(52, 48, a)) * (1 - soft(28, 23, b) * soft(-14, -9, b) * soft(-13, -8, a) * soft(49, 44, a)), room = lane * soft(6, 11, Math.hypot(u - 8, v + 44)) * (1 - soft(11, 6, Math.abs(b + 18 + .1 * a)) * soft(6, 0, a))
      y += heap * .8 * room + soft(38, 56, Math.hypot(u, v)) * 1.6 * rough(x, z, 17, seed + 3) + .12 * wear
      // The hill over the pipe. It is as high as the pipe needs it, and the pipe goes down slowly.
      { const [du, dv] = PIPE.along, s = (u - PIPE.from[0]) * du + (v - PIPE.from[1]) * dv, d = Math.abs((u - PIPE.from[0]) * dv - (v - PIPE.from[1]) * du); if (s > 0 && s < 42 && d < 10) y += (4.4 - .11 * s) * soft(.35, 1.5, s) * soft(41, 30, s) * soft(8.6 + wear, 3, d) }
      for (const [pu, pv, r, level, edge] of PADS) { const d = Math.hypot(u - pu, v - pv); if (d < r + edge) y = lerp(y, LEVEL[level], soft(r + edge, r, d)) }
      // The hole of the anchor that has not held, and the furrow that it has left.
      { const d = Math.hypot(u - HOLE[0], v - HOLE[1]), [du, dv] = DRAG.along, s = hold((u - HOLE[0]) * du + (v - HOLE[1]) * dv, 0, 3), f = Math.hypot(u - HOLE[0] - du * s, v - HOLE[1] - dv * s); if (f < 5) y += .34 * bump(Math.abs(f - 2.7), 1.2) - 1.3 * soft(2.3, .8, d) - .5 * soft(1.5, .5, f) * soft(.8, 2.2, d) }
      // The ring that the stone of the crane has worn into the ground, and the three hollows into which it is put.
      { const d = Math.hypot(u - CRANE[0], v - CRANE[1]), t = Math.atan2(u - CRANE[0], v - CRANE[1]) - HOLLOW / 360 * TAU, deep = Math.abs(d - 11.6); if (deep < 3) { y = lerp(y, LEVEL.floor, soft(3, 1.8, deep)); y -= .32 * soft(1.8, 1, deep) + .42 * soft(1.9, 1.3, Math.hypot(deep, 11.6 * Math.abs(((t / TAU * 3 + 9.5) % 1) - .5) / 3 * TAU)) } }
      return y
    }
  },
}
export { hold, kit }
