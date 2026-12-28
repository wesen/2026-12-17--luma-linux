// Everything that lives on the island and moves. world-scene.js asks for it once: inhabited(world, all, place, { … }) gives the scene back, with the breath of the shell, whoever answers to it, and the giants on their rounds.
// Where somebody is follows from the time of the world, so everybody who looks sees the same, and whoever is far away costs nothing.
import { part, aloft, arrangement, identity, live, stateOf } from './core.js'
import { breathOf, NEVER } from './breath.js'
import { Plume } from './plume.js'
import { cups, eyeOf, medusas } from './answers.js'
import { clockOf, coiler, coneback, drowser, garland, gourdmother, raincarrier } from './giants.js'
import { loop } from './stride.js'
import { bypass, Crowds, march, midgesOf, strand } from './swarms.js'
import { lifeOn, sharesOf } from './islandlife.js'
import { hunt } from './sands.js'
import { cloudsIn, flock, pondOf } from './flock.js'
import { folk } from './folk.js'
import { mouths } from './cries.js'
import { garden } from './nursery.js'
import { encountersOf } from './encounters.js'
import { pastureOf } from './herd.js'
import { orb } from './shapes.js'
import { all as done } from './biotope.js'
import { fitted, ROUNDS } from './rounds.js'
import { mover } from './atlas.js'
import { nearestTo, TAU } from './earth.js'

// ---------------------------------------------------------------- where the giants walk

// #region rounds
// A round (rounds.js) as a line for somebody who walks. null: its region is missing on this island.
export { ROUNDS }
const lineOf = (world, key, how, grown = null) => { const points = roundOf(world, key, grown); return points && loop(points, how) }
// Its points, [x, z, how high]. On the island that we have laid out by hand they stand where they were planned. On any other one each of them goes to the nearest place that suits whoever goes there (fitted).
const WALKS = { carriers: 'wades', small: 'wades', mother: 'wades', cow: 'walks', calf: 'walks', coiler: 'swims' }
export function roundOf(world, key, grown = null) {
  const [home, list] = ROUNDS[key], name = home?.world ?? home, place = name && world.places.find(p => p.key === name); if (name && !place) return null
  const to = !home || home.world && !world.chart ? p => p : home.world ? mover(place) : p => place.place(p[0], p[1]), points = list.map(p => { const [x, z] = to([p[0], p[1]]); return [x, z, p[2] ?? 0] }); if (!world.chart || !home) return points
  if (!home.world) return fitted(points, suits(world, WALKS[key], name, grown))
  // In the air nothing stands in the way but the crowns of the trees, and the wonders: there it goes higher.
  const way = loop(points, { soft: 8 }), n = Math.round(way.long / 6), spot = { x: 0, y: 0, z: 0, turn: 0 }, tall = tallOf(world, grown), P = Array.from({ length: n }, (_, i) => { way.at(way.long * i / n, spot); return [spot.x, spot.z, spot.y] }), need = P.map(([x, z, y]) => Math.max(y, tall(x, z) + 7, world.tables.height.at(x, z) + 8)), at = i => need[((i % n) + n) % n], high = P.map((_, i) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map(d => at(i + d)))); return P.map(([x, z], i) => [x, z, [-3, -2, -1, 0, 1, 2, 3].reduce((q, d) => q + high[(((i + d) % n) + n) % n], 0) / 7])
}
// How wrong is a place? 0: it suits. Whoever wades wants water that is not too deep, whoever walks wants a dry and level wood, and whoever swims through sand wants nothing but sand.
function suits(world, does, key, grown) {
  const H = (x, z) => world.tables.height.at(x, z), { near } = clearing(world, grown, { boards: false }), trodden = nearestTo(world.ways.filter(w => w.kind === 'trodden' || w.kind === 'trail').flatMap(w => w.points.map(p => [p[0], p[2]])), 12), boards = nearestTo(world.ways.flatMap(w => w.points.filter((_, i) => ['boards', 'bridge', 'stair', 'pipe'].includes(w.how[i])).map(p => [p[0], p[2]])), 9), sheer = (x, z, r, over) => { const h = H(x, z); return Math.max(0, Math.abs(H(x + r, z) - h) - over, Math.abs(H(x - r, z) - h) - over, Math.abs(H(x, z + r) - h) - over, Math.abs(H(x, z - r) - h) - over) }, solid = (x, z) => Math.min(3, near(x, z, 1.4).filter(q => q[2] > .8).length)
  if (does === 'wades') return (x, z) => { const h = H(x, z); return .5 * Math.max(0, -h - 3) + .6 * Math.max(0, h - .9) + .3 * sheer(x, z, 4, 3) + (world.region(x, z) === 'whorl' ? 1 : 0) + .25 * solid(x, z) + (boards(x, z) < 3 ? .3 : 0) }
  if (does === 'walks') return (x, z) => (H(x, z) < .5 ? 1 : 0) + .4 * sheer(x, z, 4, 2.4) + (world.region(x, z) === key ? 0 : .7) + .3 * solid(x, z) + (trodden(x, z) < 1.6 ? .3 : 0)
  return (x, z) => (world.region(x, z) === key ? 0 : 1) + .5 * sheer(x, z, 4, 1.6) + (H(x, z) < .1 ? .6 : 0) + (trodden(x, z) < 5 ? .3 : 0) + .3 * solid(x, z)
}
// #endregion

// #region clear
// Nobody steps on a trunk, on a rock, or on the boards of a way. room: how wide the foot is. A print that would come down there is moved to the side, before the walk begins.
// Several of them ask for the same one, so it is made once for what grows in a world, with boards and without.
const cleared = new WeakMap()
export function clearing(world, grown, { boards = true } = {}) {
  const old = cleared.get(world), mine = old?.grown === grown ? old : { grown }; if (mine[boards]) return mine[boards]; cleared.set(world, mine)
  const cells = new Map(), side = 4, at = (i, j) => i * 4096 + j, put = (x, z, r) => { const key = at(Math.floor(x / side), Math.floor(z / side)); if (!cells.has(key)) cells.set(key, []); cells.get(key).push([x, z, r]) }
  for (const l of grown?.layers ?? []) if (l.solid > .12 || l.solids?.some(r => r > .12)) for (let i = 0; i < l.rows.length; i += 10) { const r = (l.solids?.[l.rows[i + 7]] ?? l.solid ?? 0) * l.rows[i + 6]; if (r > .12) put(l.rows[i], l.rows[i + 2], r) }
  if (boards) for (const w of world.ways) w.points.forEach(([x, , z], i) => { if (['boards', 'bridge', 'stair', 'pipe'].includes(w.how[i])) put(x, z, 1.25) })
  const free = room => (x, z) => {
    for (let n = 0; n < 4; n++) { let most = 0, px = 0, pz = 0; for (let j = Math.floor(z / side) - 2; j <= Math.floor(z / side) + 2; j++) for (let i = Math.floor(x / side) - 2; i <= Math.floor(x / side) + 2; i++) for (const [a, b, r] of cells.get(at(i, j)) ?? []) { const d = Math.hypot(x - a, z - b), over = r + room - d; if (over > most) { most = over; px = d > .01 ? (x - a) / d : 1; pz = d > .01 ? (z - b) / d : 0 } } if (!most) return [x, z]; x += px * (most + .02); z += pz * (most + .02) }
    // Between two things that stand close together it would go to and fro. Then the nearest free place around it is taken.
    const over = (a, b) => { for (let j = Math.floor(b / side) - 2; j <= Math.floor(b / side) + 2; j++) for (let i = Math.floor(a / side) - 2; i <= Math.floor(a / side) + 2; i++) for (const [c, d, r] of cells.get(at(i, j)) ?? []) if (Math.hypot(a - c, b - d) < r + room) return true; return false }
    if (over(x, z)) for (let r = .5; r < 6; r += .5) for (let k = 0; k < 12; k++) { const a = x + r * Math.sin(k * TAU / 12), b = z + r * Math.cos(k * TAU / 12); if (!over(a, b)) return [a, b] } return [x, z]
  }
  // Everything solid that reaches into a circle.
  const near = (x, z, reach) => { const out = [], n = Math.ceil((reach + 4) / side), a = Math.floor(x / side), b = Math.floor(z / side); for (let j = b - n; j <= b + n; j++) for (let i = a - n; i <= a + n; i++) for (const t of cells.get(at(i, j)) ?? []) if (Math.hypot(t[0] - x, t[1] - z) < reach + t[2]) out.push(t); return out }
  return mine[boards] = Object.assign(free, { near })
}
// #endregion

// #region tall
// How high does something stand at a point? Trees, rocks and wonders, in meters above the sea, for whoever flies. Read from squares of four meters.
const talls = new WeakMap()
export function tallOf(world, grown) {
  const old = talls.get(world); if (old?.grown === grown) return old.at; const at = tallIn(world, grown); talls.set(world, { grown, at }); return at
}
function tallIn(world, grown) {
  const side = 4, cells = new Map(), put = (x, z, wide, foot, top) => { const r = Math.max(.5, wide); if (!(top >= 0 && r < 99)) return; for (let j = Math.floor((z - r) / side); j <= Math.floor((z + r) / side); j++) for (let i = Math.floor((x - r) / side); i <= Math.floor((x + r) / side); i++) { const d = Math.max(0, Math.hypot((i + .5) * side - x, (j + .5) * side - z) - side / 2) / r; if (d > 1) continue; const k = i + ',' + j, y = foot + top * (1 - .4 * d * d); if (!(cells.get(k) >= y)) cells.set(k, y) } }          // crowns are round
  for (const l of grown?.layers ?? []) if (l.size === 'giant' || l.size === 'tree' || l.size === 'rock') for (let i = 0; i < l.rows.length; i += 10) { const look = l.looks?.[l.rows[i + 7]], s = l.rows[i + 6], top = (look?.top ?? 0) * s; if (top > 3) put(l.rows[i], l.rows[i + 2], Math.max(1, (look.crown ?? 1) * s), l.rows[i + 1], top) }
  for (const w of world.wonders) put(w.at[0], w.at[1], Math.min(w.free ?? 6, .5 * (w.high ?? 6) + 2), Math.max(0, world.tables.height.at(...w.at)), w.high ?? 6); return (x, z) => cells.get(Math.floor(x / side) + ',' + Math.floor(z / side)) ?? -99
}
// Is this a good place for midges to dance? Open water, no reeds in it, and boards in sight of it, from which somebody can watch.
export function openWater(world, grown, key) {
  const { middle: [cx, cz], radius } = world.places.find(p => p.key === key) ?? { middle: [0, 0], radius: 0 }, inside = (x, z) => Math.hypot(x - cx, z - cz) < radius + 12, reeds = [], boards = world.ways.flatMap(w => w.points.filter((p, i) => w.how[i] === 'boards' && i % 2 === 0 && inside(p[0], p[2])))
  for (const l of grown?.layers ?? []) if (l.size === 'bush' || l.size === 'tree' || l.size === 'giant') for (let i = 0; i < l.rows.length; i += 10) if (inside(l.rows[i], l.rows[i + 2]) && (l.looks?.[l.rows[i + 7]]?.top ?? 0) * l.rows[i + 6] > 1.5) reeds.push([l.rows[i], l.rows[i + 2]])
  // On other islands trees may stand close to the water. Whoever wants to dive through a cloud needs an open sky around it.
  const tall = world.chart ? tallOf(world, grown) : null, roof = (x, z) => { let top = 0; for (let k = 0; k < 8; k++) for (const r of [6, 13, 20]) top = Math.max(top, tall(x + r * Math.sin(k * TAU / 8), z + r * Math.cos(k * TAU / 8)) - .5 * r); return top }
  return (x, z) => { let thick = 0, way = 99; for (const [a, b] of reeds) if (Math.abs(a - x) < 3.4 && Math.hypot(a - x, b - z) < 3.4) thick++; for (const [a, , b] of boards) way = Math.min(way, Math.hypot(a - x, b - z)); return (world.tables.height.at(x, z) < -.25 ? 0 : -4) - (tall ? .1 * Math.max(0, roof(x, z) - 6) : 0) - .35 * Math.min(12, thick) - (way < 3.6 ? 4 : 0) - .06 * Math.max(0, way - 12) }
}
// How many there are of everybody, compared with the usual island: { flock: 1, moorling: 0.8, stalker: 0 … }. It follows from what grows, from the drift and from who eats whom (islandlife.js). An island that knows its own life says it itself, and for any other one the ten rows of numbers do.
const numbers = new WeakMap()
export function sharesIn(world) { if (!numbers.has(world)) numbers.set(world, sharesOf(world.lines?.lines?.life ? world.get('life') : lifeOn({}, world.options))); return numbers.get(world) }
// Where the herd of the moor has been, the grass is short. Worked out once for a world.
const pastures = new WeakMap(), herdOf = world => Math.round(44 * Math.min(1.6, sharesIn(world).moorling))
export function grazedIn(world) { if (!world.places.some(p => p.key === 'moor') || herdOf(world) < 1) return null; if (!pastures.has(world)) pastures.set(world, pastureOf(world, { many: herdOf(world), seed: world.seed })); return pastures.get(world) }
// The ways of the flock are worked out once for a world.
const flocks = new WeakMap()
export function flockOf(world, grown) { if (!flocks.has(world)) flocks.set(world, flock(world, { tall: tallOf(world, grown), clouds: cloudsOf(world, grown) })); return flocks.get(world) }
// The clouds of midges are there even if no gorge gives the flock a place to sleep.
const clouds = new WeakMap()
export function cloudsOf(world, grown) { if (!clouds.has(world)) clouds.set(world, cloudsIn(world, openWater(world, grown, pondOf(world)?.key))); return clouds.get(world) }
// #endregion

// ---------------------------------------------------------------- who is there

// #region giants
// All giants of a world. from: how many giants one has to want (the option giants, from 0 to 2) for this one to come.
// Everybody of a kind goes along the same line, a part of a round apart, so nobody ever meets the other. moment(t, run) writes where somebody is into run.at, for any moment, also for one in an hour.
export function giantsOf(world, { breath = breathOf(world), grown = null, sleeper = false } = {}) {
  const many = world.options.giants ?? 1, height = (x, z) => world.tables.height.at(x, z), free = clearing(world, grown), shares = sharesIn(world), list = [], lived = new Set(world.places.map(p => p.key)), want = (from, key, region, make) => { if (many >= from && lived.has(region) && shares[key.split(' ')[0]] !== 0) list.push({ key, region, ...make() }) }          // whoever finds too little on this island is not there, and nobody whose region is missing
  // One of the rain carriers has lain down in the fen, many years ago (lastcarrier.js). The living ones come by on their round, and stand still behind it for a while.
  const round = lineOf(world, 'carriers', undefined, grown), dead = world.hideouts?.find(q => q.key === 'lastcarrier'), beside = dead && round ? round.points.reduce((best, [x, z], k) => { const d = Math.hypot(x - dead.at[0], z - dead.at[1]); return d < best[1] ? [k / round.points.length, d] : best }, [0, 1e9])[0] : 0, rests = dead && round ? [[.08, 14], [beside, 24]].filter(([s], i) => i || Math.abs(s - beside) > .05) : [[.08, 14], [.6, 10]], waits = rests.reduce((s, [, w]) => s + w, 0)
  const wade = (size, late, way = round, behind = 0) => raincarrier({ size, late, behind, way, speed: .85 * way.long / round.long, height, breath, rests, honors: dead?.at, clear: free(.32 * size) })
  want(.2, 'carrier', 'fen', () => wade(1.75, 0))
  want(.3, 'garland', 'whorl', () => garland({ size: 1.5, way: lineOf(world, 'garland', { soft: 8 }), speed: 1.6 }))
  want(.4, 'coneback', 'forest', () => graze(world, { height, breath, free, grown }, 'cow', 1.25, 0))
  if (list.some(g => g.key === 'coneback')) want(.4, 'calf', 'forest', () => graze(world, { height, breath, free, grown }, 'calf', .45, 1))
  want(.5, 'gourdmother', 'landing', () => gourdmother({ size: .9, way: lineOf(world, 'mother', undefined, grown), speed: .6, height, breath, rests: [[.3, 22], [.75, 16]], clear: free(.7) }))
  want(.6, 'coiler', 'sands', () => { const swim = preyOf(world, grown); return coiler({ size: 1.35, height, ...swim ? { swim } : { way: lineOf(world, 'coiler', { soft: 6 }, grown) } }) })
  want(.8, 'carrier 2', 'fen', () => wade(1.3, .5 * (round.long / .85 + waits)))
  want(.9, 'garland 2', 'landing', () => garland({ size: 1.15, floats: 11, way: lineOf(world, 'coast', { soft: 8 }, grown), speed: 1.4, late: 60 }))
  want(1, 'carrier 3', 'fen', () => wade(.62, 0, lineOf(world, 'small', undefined, grown), 15))
  const bed = sleeper && world.wonders.find(w => w.key === 'sleeper'); if (bed) want(0, 'drowser', bed.region, () => drowser({ x: bed.at[0], y: height(...bed.at), z: bed.at[1], turn: bed.turn * TAU / 360, breath }))          // it is one of the wonders, so it is there even if somebody wants no giants
  want(1.4, 'garland 3', 'forest', () => garland({ size: 1.7, floats: 15, way: lineOf(world, 'high', { soft: 8 }, grown), speed: 1.5, late: 20 }))
  want(1.7, 'carrier 4', 'fen', () => wade(1.05, .75 * (round.long / .85 + waits)))
  return list
}
// The cow and her calf need the same time for a round, although the way of the calf is longer. It stands where she stands, a few meters behind her.
function graze(world, { height, breath, free, grown }, key, size, young) {
  const way = lineOf(world, key, { soft: 2.5 }, grown), cow = young ? lineOf(world, 'cow', { soft: 2.5 }, grown) : way
  return coneback({ size, young, way, height, breath, speed: .5 * way.long / cow.long, rests: [[.12, 24], [.45, 18], [.78, 20]], behind: young ? 7.5 : 0, clear: free(.22 * size) })
}
// #endregion

// #region prey
// The long animal lives on the marchers. Its way is worked out once for a world, because the marchers have to know it as well. null: there is no straight dry place on their lane, or nobody wants giants, and then it stays in its dunes.
const prey = new WeakMap()
export function preyOf(world, grown) {
  if ((world.options.giants ?? 1) < .6 || (world.options.swarms ?? 1) <= 0 || !world.places.some(p => p.key === 'sands')) return null; if (prey.has(world)) return prey.get(world)
  const { near } = clearing(world, grown, { boards: false }), place = world.places.find(p => p.key === 'sands'), { long, list } = march(world, { near }), made = hunt(world, list, long, near, roundOf(world, 'coiler', grown), { size: 1.35, height: (x, z) => world.tables.height.at(x, z) }); prey.set(world, made); return made
}
// #endregion

// #region homes
// Where the medusas hang: a place in a region [u, v], how high they rise, and how large they are.
const HOMES = [['fen', -8, 4, 13, 2.2], ['fen', 14, -16, 10, 1.5], ['fen', -30, 20, 15, 1.9], ['terraces', -6, 8, 11, 1.8], ['terraces', 20, -10, 16, 2.4], ['terraces', 6, -22, 9, 1.4], ['landing', -28, -44, 13, 2], ['landing', -18, -52, 9, 1.4], ['forest', 13, 12, 14, 1.7], ['hollow', 2, 3, 9, 1.5]]
const homesOf = world => HOMES.filter(([key]) => world.places.some(q => q.key === key)).map(([key, u, v, rise, size]) => { const p = world.places.find(q => q.key === key), [x, z] = p.place ? p.place(u, v) : [p.middle[0] + u, p.middle[1] + v]; return [x, z, rise, size, key] })
// #endregion

// ---------------------------------------------------------------- the scene

// The plume of a stage. It belongs to the picture and not to the parts, so it is made when the first picture asks for it. The ways of its specks are worked out once for a world.
const plumes = new WeakMap()
function plumeOf(stage, breath, how) {
  const old = plumes.get(stage); if (old?.graph === stage.graph) return old
  old?.dispose(); const made = new Plume(stage, breath, how); made.graph = stage.graph; plumes.set(stage, made); return made
}
// The same for the crowds.
const crowds = new WeakMap()
function crowdsOf(stage, how) {
  const old = crowds.get(stage); if (old?.graph === stage.graph) return old
  old?.dispose(); const made = new Crowds(stage, how); crowds.set(stage, made); return made
}
// What a stage draws of all this, for whoever wants to count it.
export const livingIn = stage => ({ plume: plumes.get(stage) ?? null, crowds: crowds.get(stage) ?? null })
const nightAt = hour => { const h = ((hour % 24) + 24) % 24; return h < 7 || h > 18.2 }

// #region carried
// The lights that somebody carries are drawn by the card, but whatever is around them has to be lit as well. So there are a few real lamps, as small as a pea, and they go where the crowds say.
const LAMPS = 6
function carried(world) {
  const frames = Array.from({ length: LAMPS }, () => { const m = identity(); m[13] = -500; return m }), pea = part('pea').shape(orb({ size: .05, detail: 0 })).tint('light').fade('sun').glow(live(({ i }) => world.now.lights?.[i]?.[3] ?? 0)); let odd = 1
  return part('carried').state({}).act(({ self }) => { const list = world.now.lights ?? []; if (!list.length && !self.on) return; self.on = list.length > 0; frames.forEach((m, i) => { const l = list[i]; m[12] = l ? l[0] : 0; m[13] = l ? l[1] : -500; m[14] = l ? l[2] : 0 }); odd = -odd; self.at.y = odd * 3e-6 })
    .emit(part('peas'), arrangement.from({ label: 'peas', refs: [], roams: null, makes: ['pea'], frames: () => frames.map((m, i) => ({ m, i, n: LAMPS, id: i, part: pea, pose: () => m })) }))
}
// The two holes between which the small ones with the lanterns go: low, dark, and round above.
function doorsOf(meets, height) {
  const e = meets.find(m => m.key === 'lanterns'), ends = e ? [[e.list[0], e.list[6]], [e.list.at(-1), e.list.at(-7)]] : [], hole = part('hole').shape(orb({ size: 1, detail: 2 })).size([.74, 1.05, .24]).tint('ink').shade('ink').tone('black')
  return part('holes').emit(hole, aloft(ends.map(([[x, z], [a, b]]) => [x, height(a, b) + .16, z, Math.atan2(a - x, b - z) * 360 / TAU])))
}
// #endregion

// #region feeders
// What the giants eat, how high above their feet, and when. Rain carriers strain the water while they wade. The coneback stands still for a leaf, and garlands open in the plume. world.now.meals lists it for whoever wants to show who eats whom: { from, to, at }, with the names of islandlife.js.
const FEEDERS = [['carrier', 'reeds', 1, run => !(run.at.still > .5)], ['coneback', 'leaves', 3, run => run.at.still > .6], ['gourdmother', 'reeds', 1, run => run.at.still > .6], ['garland', 'dust', 0, (run, t, breath) => breath.out(t) > 6 && breath.out(t) < 40]]
// Mushrooms eat, too, only slowly: these are the ones that stand on a log, beside a stump or on a fallen branch. [x, y, z] of each.
export const rotting = grown => { const caps = [], wood = []; for (const l of grown?.layers ?? []) { const list = /toadring|caps|toadstool|lamp fungi/.test(l.name) ? caps : /nurse log|fallenbranch|stump/.test(l.name) ? wood : null; if (list) for (let i = 0; i < l.rows.length; i += 10) list.push([l.rows[i], l.rows[i + 1], l.rows[i + 2]]) } return caps.filter(([x, , z]) => wood.some(w => Math.hypot(w[0] - x, w[2] - z) < 2)) }
// #endregion

// #region inhabited
// all: the part that holds the whole world, and where: its place. Both come back, inhabited. grown: what grows here, because nobody steps on a trunk. sleeper: the drowser on the terraces breathes and opens its eyes. Whoever says so leaves it out of the wonders. lives: only these, such as ['plume', 'giants'].
export const inhabited = (...given) => done(inhabitedSlowly(...given))
// The same in small steps, for a page that has to go on in between.
export function* inhabitedSlowly(world, all, where, { grown = null, lives = null, sleeper = false } = {}) {
  const breath = breathOf(world), height = (x, z) => world.tables.height.at(x, z), has = who => !lives || lives.includes(who), here = aloft([[0, 0, 0]]); let out = all.edit('traveler', t => stateOf(t).state ? t : t.state({ here: 1 }))
  // Somebody has to breathe out. It also says how strongly the breath is felt where the visitor is, for everybody who wants to show it.
  const birds = has('crowds') && (world.options.swarms ?? 1) > 0 ? flockOf(world, grown) : null; yield; const eye = [0, 0, 0], how = { seed: world.seed, level: world.options.water, height }, { near } = clearing(world, grown, { boards: false }), meets = has('encounters') ? encountersOf(world, { grown, breath, strand, bypass, near, share: sharesIn(world) }) : []
  const meadow = has('answers') ? cups({ breath, height, trail: world.tables.trail.at, region: world.region, keep: [...world.vistas.map(v => [v.from[0], v.from[2], 7]), ...[...world.hideouts, ...world.relics].map(s => [...s.at, s.room])] }) : null
  // The giants are made first, because others follow from where they walk.
  yield; if (has('giants')) preyOf(world, grown); yield; const large = has('giants') ? giantsOf(world, { breath, grown, sleeper }) : []; yield; const cow = large.find(g => g.key === 'coneback'), young = cow && has('crowds') ? garden(world, cow, { free: clearing(world, grown)(.7), seed: world.seed }) : null, people = has('crowds') ? folk(world, breath, { seed: world.seed }) : null; yield
  // The medusas live on the drift: without it, none of them is there. One of them, who hangs over the water of the fen, has a cloud of midges around her. Without a fen it is one over the lagoon.
  const homes = homesOf(world), afloat = has('answers') ? Math.round(homes.length * Math.min(1, sharesIn(world).medusa)) : 0, drifters = afloat ? medusas({ breath, height, homes: homes.slice(0, afloat) }) : [], over = key => homes.findIndex(([x, z, , , home], i) => i < afloat && home === key && height(x, z) < -.2), wet = over('fen') < 0 ? over('landing') : over('fen'), hangs = wet < 0 ? null : drifters[wet].moment, caps = rotting(grown)
  out = out.emit(part('breath').state({ out: NEVER }).act(({ self, world: session, t: own }) => {
    const stage = session.audience, t = clockOf(session, own); if (t === self.last) return; self.last = t; const [x, , z] = eyeOf(session, eye); self.out = breath.out(t); world.now.breath = breath.strength(...world.now.at ?? [x, z], t)
    if (!stage?.graph || !stage.scene) return; if (has('plume')) plumeOf(stage, breath, how).tend(t, nightAt(world.now.hour))
    const lights = world.now.lights = [], heard = world.now.heard = {}, meals = world.now.meals = []; if (has('crowds')) crowdsOf(stage, { world, seed: world.seed, share: { ...sharesIn(world), all: world.options.swarms ?? 1 }, herd: herdOf(world), region: key => world.places.findIndex(p => p.key === key), meets, near, flock: birds, prey: has('giants') ? preyOf(world, grown) : null, meadow, garden: young, pasture: grazedIn(world), people, hangs, clouds: has('crowds') && (world.options.swarms ?? 1) > 0 ? cloudsOf(world, grown) : [] }).tend({ t, gone: self.out, hour: world.now.hour, eye, lights, heard, meals, guest: world.now.at ? [world.now.at[0], eye[1] - 1.6, world.now.at[1]] : null })
    let few = 0; for (const [x, y, z] of caps) if (few < 5 && Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 7) { few++; meals.push({ from: 'litter', to: 'mushroom', at: [x, y + .12, z] }) }
    for (const [who, food, high, does] of FEEDERS) for (const g of large) if (g.key.startsWith(who)) { const { x, y, z } = g.run.at; if (does(g.run, t, breath) && Math.hypot(x - eye[0], z - eye[2]) < 80) meals.push({ from: food, to: who, at: [x, y + high, z] }) }
  }), here)
  yield; if (has('voices')) out = out.emit(mouths(world, breath), here); yield
  if (meets.length) out = out.emit(carried(world), here); if (meets.some(m => m.key === 'lanterns')) out = out.emit(doorsOf(meets, height), here)
  for (const g of large) out = out.emit(g.part.as(g.key.split(' ')[0]), g.at)
  if (has('answers')) {
    out = out.emit(meadow.part, here)
    for (const m of drifters) out = out.emit(m.part, m.at)
  }
  if (where && has('crowds') && (world.options.swarms ?? 1) > 0) { where = where.wisps(midgesOf(world, height)); const grass = grazedIn(world), grown_ = stateOf(where).grown; if (grass && grown_?.layers) where = where.grow({ ...grown_, grazed: grass }) }
  return [out, where]
}
// #endregion
