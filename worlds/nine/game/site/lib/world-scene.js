// The large world as something that can be shown: the land, the shell, the water, what the ways need, and the wonders at their places.
import { part, asks, points, aloft, one, stateOf, reader, random, live, over } from './core.js'
import { shape, patch, tube, stone, turned, orb } from './shapes.js'
import * as kit from './kit.js'
import * as landmarks from './landmarks.js'
import { tiles } from './tiles.js'
import { blend } from './palettes.js'
import { chart } from './chart.js'
import { cast } from './cast.js'
import { groundOf } from './soils.js'
import { place } from './stage.js'
import { ninetynine, printOf } from './ninetynine.js'
import { passing } from './dark.js'
import { onLedge, ledge, axis, angleOf } from './whorl.js'
import { heapstair } from './midden.js'
import { hillface } from './hillface.js'
import { landlord } from './landlord.js'
import { openedFor } from './farewell.js'
import { behindTheMountain, lasttrain } from './lasttrain.js'
import { stonesteps, gatesOver, stepsOf, ropebridge, trestle, plankway, railway } from './footways.js'
import { stepstones, cave, hollowlog, leaningtrunk, ropeway } from './wayside.js'
import { boards, rootway, pipeline, covered, chamber, stairway } from './spans.js'
import { planks, FIELD } from './planks.js'
import { stream, fall } from './torrent.js'
import { hold, lerp, soft, wavy, TAU } from './earth.js'
import { spotsFor } from './region.js'
import { growthOf } from './world-growth.js'
import { all as done, drawn } from './biotope.js'
import { CHAMBER, GATE } from './trails.js'
import { inhabitedSlowly } from './world-life.js'
import { foundIn, wispsOf } from './finds.js'
import { breathOf } from './breath.js'

const still = aloft([[0, 0, 0]]), here = (x, y, z, turn = 0) => aloft([[x, y, z, turn]])

// #region air
// Air that lies on the ground. A foot that is 160 meters away is half gone in it, and a crown 80 meters above it stands sharp in front of the sky. thin: 1 is usual, 0 is none.
// A region may have mist of its own (mist, usually hardly any), and it hides everything that is farther away than some trunks.
export const airOf = thin => ({ far, at, usual }) => far.minus(12).over(0).times(1 / 205).power(1.2).times(at.y.over(0).times(-.055).exp().times(.8).plus(.2)).times(-thin).exp().flip().over(usual)
// #endregion

// The colors of the land at a place, for a roof that lies in it.
const homeOf = (world, x, z) => world.places.find(p => p.key === (world.region(x, z) ?? 'throat')) ?? world.places.find(p => p.shell)          // whose land is it? What lies in the sea takes the colors of the gorge, or of the shell
const coat = (world, [x, , z]) => { const { soil, rock } = groundOf(homeOf(world, x, z).ground); return [soil.tint, soil.shade, rock.tint] }
// Whatever is made of points of the world is made around a middle of its own and put there. So everybody knows in which region it lies, and what colors it gets.
const around = list => { const [x, , z] = list[list.length >> 1]; return { put: here(x, 0, z), x, z, near: list.map(p => [p[0] - x, p[1], p[2] - z]), ask: f => (a, b) => f(a + x, b + z) } }

// #region built
// What the ways of the world stand on, where there is no land.
// Would a post at x, z stand in the way of somebody who comes from the side, at the nearer end of this bridge?
const inTheWay = (world, run, x, z) => { const [p, q] = [run[0], run.at(-1)], far = p => Math.hypot(p[0] - x, p[2] - z), y = far(p) < far(q) ? p[1] : q[1]; return stepsOf(world)(x, z).some(s => s.d < .62 && Math.abs(s.y - y) < 2.4) }
// Do these points of a pair of legs get in the way of somebody who goes along below the boards at the height y? He is two meters tall, and he needs some room at his sides.
const onTheWay = (world, points, y) => points.some(([x, h, z]) => stepsOf(world)(x, z).some(s => s.d < .72 && s.y < y - 1.2 && h > s.y - .2 && h < s.y + 2.2))
// Would a board of this stair end in somebody who passes on another way, between his knees and his head? What the stair itself does near this point does not count. (Near the top of the Heap the stair down comes along the wall and crosses the way up.)
const pushes = (world, run, [x, h, z]) => stepsOf(world)(x, z).some(s => s.d < .5 && h > s.y + .3 && h < s.y + 1.95 && !run.some(p => Math.hypot(p[0] - s.x, p[1] - s.y, p[2] - s.z) < .7))
const LONG = 26          // so many meters of boards are one piece
function spansOf(world) {
  const down = world.options.water, bare = (x, z) => Math.max(world.sketch.base(x, z).y - down, 0), floor = reader(world.land), leaves = (w, run) => { const [mx, mz] = middle(run); return gapsIn(world, w, run).map(([x, y, z, r]) => [x - mx, y, z - mz, r]) }; let all = part('spans'), n = 0
  // What is drawn for a point of a way. Inside of the shell there is room enough, and where the way goes over bark or bone, nothing is missing.
  const wordOf = (p, how) => ['trunk', 'planks', 'heapstair'].includes(p.bare) ? p.bare : p.bare || p.own === 'hall' && (!p.inside || how === 'stair') || p.how === 'cave' && (inHall(p) || Math.hypot(p.x - CHAMBER.at[0], p.z - CHAMBER.at[1]) < CHAMBER.wide - .1 && Math.abs(p.y - CHAMBER.y) < 3) ? 'nothing' : p.high === true && how === 'boards' || p.inside === 'hall' && how === 'boards' ? 'ropes' : how === 'stair' && p.deck && !p.inside ? 'hung' : how
  for (const [w, { points: P, how }] of world.ways.entries()) {
    const own = world.trails.all[w].points, words = own.map((p, i) => wordOf(p, how[i])), { kind, key } = world.trails.all[w]
    for (let i = 0; i < P.length;) {
      let j = i; while (j < P.length && words[j] === words[i]) j++
      const run = P.slice(i, Math.min(P.length, j + 1)), word = words[i], hangs = word === 'hung'; n++
      if (run.length > 2 || run.length > 1 && word === 'stones') {
        const { near, put, ask, x, z } = around(run)
        // A bridge of ropes over what is very deep, and one on legs over everything else.
        if (word === 'bridge') { const below = ask(floor), deep = Math.max(...near.map(([x, y, z]) => y - below(x, z))); if (deep > 16) all = all.emit(ropebridge(near, { seed: n, wide: Math.min(1.8, own[i].wide), blocks: (a, b) => inTheWay(world, run, a + x, b + z) }), put); else for (let a = 0; a < run.length - 1; a += 20) { const some = run.slice(a, a + 21), { near, put, ask, x, z } = around(some); if (near.length > 1) all = all.emit(trestle(near, ask(floor), { seed: 10 * n + a, wide: Math.min(1.8, own[i].wide), blocks: (points, y) => onTheWay(world, points.map(([a, h, b]) => [a + x, h, b + z]), y) }), put) } }
        else if (word === 'pipe') all = all.emit(pipeline(near, ask(floor), { open: leaves(w, run) }), put)
        else if (word === 'tunnel') all = all.emit(covered(near.slice(0, -1), ask(bare), { land: coat(world, run[2]), gaps: leaves(w, run) }), put)
        else if (word === 'boards' || hangs) for (let a = 0; a < run.length - 1; a += 20) { const some = run.slice(a, a + 21), { near, put, ask, x, z } = around(some); if (near.length > 1) all = all.emit((hangs ? trestle : plankway)(near, ask(floor), { seed: 10 * n + a, wide: hangs ? Math.min(1.8, own[i].wide) : Math.min(1.3, own[i].wide), ...hangs && { blocks: (points, y) => onTheWay(world, points.map(([a, h, b]) => [a + x, h, b + z]), y) } }), put) }
        else if (word === 'heapstair' || word === 'stair' && own[i].on === 'shell') for (let a = 0; a < run.length - 1; a += 12) { const some = run.slice(a, a + 13), { near, put, x, z } = around(some); if (near.length > 1) all = all.emit(heapstair(near, { wide: own[i].wide, seed: 10 * n + a, lift: word === 'stair' ? .09 : 0, blocks: ([a, h, b]) => pushes(world, run, [a + x, h, b + z]) }), put) }
        else if (word === 'planks') for (let a = 0; a < run.length - 1; a += FIELD) { const some = run.slice(a, a + FIELD + 1), { near, put } = around(some); if (near.length > 1) all = all.emit(planks(near, { wide: own[i].wide, seed: 10 * n + a, first: a === 0, open: leaves(w, some) }), put) }
        else if (word === 'ropes') all = all.emit(ropeway(near, { seed: n, wide: own[i].wide }), put)
        else if (word === 'stones') all = all.emit(stepstones(evenly(near, 1.15), { seed: n, pale: kind === 'hidden' }), put)
        else if (word === 'trunk') all = all.emit(leaningtrunk(evenly(near, 1.4), { seed: n }), put)
        else if (word === 'log') all = all.emit(hollowlog({ long: lengthOf(run) + 1.6, seed: n }).tilt(-Math.atan2(run.at(-1)[1] - run[0][1], lengthOf(run)) * 360 / TAU), lying(run))
        else if (word === 'cave' && (run.length > 6 || i > 0 && j < P.length)) { const { shade, tint } = caveOf(world, run[run.length >> 1]), mouth = ([x, y, z]) => floor(x, z) < y + 4; all = all.emit(cave(near.map(([x, y, z], k) => { const p = own[Math.min(i + k, own.length - 1)], q = p.round ? p : own[i]; return { x, y, z, round: q.round ?? 1.3, high: Math.min(q.high ?? 3, 6) } }), { seed: n, tint, shade, land: ask(floor), open: [i > 0 || mouth(run[0]), j < P.length || mouth(run.at(-1))] }), put) }
        else if (word === 'stair') { const fine = homeOf(world, ...middle(run)).steps === 'fine'; for (let a = 0; a < run.length - 1; a += 14) { const some = run.slice(a, a + 15), { near, put } = around(some); if (near.length > 1) all = all.emit(stonesteps(near, { seed: 10 * n + a, wide: Math.min(2.3, (own[i].wide ?? 2.4) * .92), fine }), put) } }
      }
      i = j
    }
  }
  return all
}
// Where another way leaves this one, there is a gap in its wall, or in its railing.
const middle = list => { const [x, , z] = list[list.length >> 1]; return [x, z] }
const gapsIn = (world, own, run) => world.ways.flatMap(({ points }, w) => {
  if (w === own || ![points[0], points.at(-1)].some(q => run.some(r => Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) < 1.3))) return []
  const p = points.find(q => { let far = Infinity; for (const r of run) far = Math.min(far, Math.hypot(r[0] - q[0], r[2] - q[2]) + (Math.abs(r[1] - q[1]) > 2 ? 9 : 0)); return far > 1.35 && far < 2.6 }); return p ? [[p[0], p[1] + .9, p[2], 1.35]] : []
})
const lengthOf = run => Math.hypot(run.at(-1)[0] - run[0][0], run.at(-1)[2] - run[0][2]), lying = run => { const [a, b] = [run[0], run.at(-1)]; return here(...a.map((v, i) => (v + b[i]) / 2), Math.atan2(b[0] - a[0], b[2] - a[2]) * 360 / TAU) }
// The same line with a point every so many meters.
const evenly = (P, step) => { const out = [], sum = [0]; for (let i = 1; i < P.length; i++) sum.push(sum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const n = Math.max(1, Math.round(sum.at(-1) / step)); for (let k = 0, i = 1; k <= n; k++) { const d = sum.at(-1) * k / n; while (i < P.length - 1 && sum[i] < d) i++; const t = hold((d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1)), [x, y, z] = P[i].map((v, q) => lerp(P[i - 1][q], v, t)); out.push({ x, y, z }) } return out }
const inHall = () => false
// A cave has the colors of the rock into which it goes.
const caveOf = (world, [x, , z]) => { const { rock } = groundOf(homeOf(world, x, z).ground); return { tint: blend(rock.tint ?? 'stone', 'dark', .35), shade: blend('ridge', 'dark', .55) } }
// What a stair is made of: in some districts of plates of steel, in others somebody has pushed crates into place, and everywhere else it is cast in concrete.
const STAIR_OF = { yard: 'steel', fen: 'steel', cap: 'steel', forest: 'steel', sands: 'crates', landing: 'crates', whorl: 'crates' }
// #endregion

// #region waters
function watersOf(world) {
  const { flows, options, places } = world, low = ([x, y, z]) => [x, y - options.water, z], high = reader(world.land); let all = part('waters')
  // A stream is cut where it comes into another region, because the water has another color there.
  for (const [k, { points, wide }] of flows.streams.entries()) {
    const P = points.map(low), of = P.map(([x, , z]) => world.region(x, z)); let after = 0
    for (let i = 0; i < P.length - 1;) { let j = i + 1; while (j < P.length - 1 && (of[j] === of[i] || j - i < 4)) j++; const { near, put } = around(P.slice(i, j + 1)); all = all.emit(stream(near, { wide, seed: k + 1, after }), put); for (let q = i; q < j; q++) after += Math.hypot(...P[q + 1].map((v, c) => v - P[q][c])); i = j }
  }
  for (const [i, f] of flows.falls.entries()) { if (f.hair) continue; const { near: [from, to], put } = around([low(f.from), low(f.to)]); all = all.emit(fall(from, to, { wide: f.wide, strokes: f.main ? 90 : f.key === 'lip' ? 26 : 9, seed: i + 1, mist: true }), put) }
  return all
}
// #endregion

// #region large
// The landmarks (landmarks.js): every key with what makes it.
export const MAKE = landmarks.MAKE
// Everything large is made tile by tile: whole and alive for whoever is near, and as a single surface from farther away, or always, if nothing on it moves.
// A cast is worked out once, and every world after that uses it again. The numbers: how many triangles its best form may have.
const casts = new Map(), castOf = (w, world) => { const { key } = w; if (!casts.has(key)) casts.set(key, part(key).shape(cast(landmarks.at(key, w, world, true), { triangles: 9000 }))); return casts.get(key) }
// A landmark that a region has brought along (region.js) is whatever part its program gives: whole and alive from nearby, and as one surface from farther away.
const broughtOf = world => new Map(world.places.flatMap(p => (p.wonders ?? []).filter(w => w.part).map(w => [w.key, w.part]))), surfaces = new WeakMap(), surfaceOf = (thing, key) => { const own = stateOf(thing); if (!surfaces.has(own)) surfaces.set(own, part(key).shape(cast(thing, { triangles: 9000 }))); return surfaces.get(own) }
function largeOf(world, about) {
  const side = 32, near = 420, all = new Map(), put = (x, z, thing) => { const key = `${Math.floor(x / side)},${Math.floor(z / side)}`; if (!all.has(key)) all.set(key, []); all.get(key).push({ x, z, ...thing }) }
  // A region can draw a wonder itself (own: true in its list). And it can have things that move: moves(place, world) => [{ key, at: [x, z], y: meters above the sea, turn, part, still }]. still stands there for whoever is far away, false: nothing does.
  const own = new Set(world.places.flatMap(p => (p.wonders ?? []).filter(w => w.own).map(w => w.key)))
  for (const p of world.places) for (const q of p.moves?.(p, world) ?? []) put(q.at[0], q.at[1], { ...q, y: q.y - world.options.water })
  const brought = broughtOf(world)
  // A landmark with a height of its own (y) hangs there, or stands on something that is no land. All others stand on the ground.
  for (const w of world.wonders) { const y = world.places.some(p => p.wonders?.some(q => q.key === w.key && (q.y !== undefined || q.shell))) ? w.y : null; if (brought.has(w.key)) put(w.at[0], w.at[1], { key: w.key, part: brought.get(w.key), still: surfaceOf(brought.get(w.key), w.key), turn: w.turn, y }); else if (MAKE[w.key] && !own.has(w.key)) put(w.at[0], w.at[1], { w, key: w.key, turn: w.turn, y }) }
  const group = c => {
    const here = all.get(`${c.tile.i},${c.tile.j}`) ?? []; let g = part('large')
    for (const q of here) { const made_ = q.part ? (c.tile.zone ? q.still ?? q.part : q.part) : c.tile.zone ? castOf(q.w, world) : landmarks.at(q.key, q.w, world).as(q.key), size = q.w?.size ?? 1, made = size === 1 || !made_ ? made_ : part(q.key).emit(made_, still).size(size); if (made) g = q.y === null || q.y === undefined ? g.emit(made, points([[q.x - c.at.x, q.z - c.at.z, q.turn]])) : g.emit(made, aloft([[q.x - c.at.x, q.y - c.at.y, q.z - c.at.z, q.turn]])) }
    return g
  }
  return part('all').emit(part('plot').emit(group), tiles({ side, near, zones: [52], about }))
}
// #endregion

// #region living
// Whoever lives in a region that somebody has written (region.js, .lives): [[part, [[x, y, z, turn], …]], …].
export function livingOf(world) {
  const height = world.tables.height.at, ways = world.ways.flatMap(w => w.points.filter((_, i) => i % 3 === 0)), out = []
  for (const p of world.places) for (const [k, q] of (p.living ?? []).entries()) { const spots = spotsFor(q, { rng: random(`living ${k} in ${p.key}, island ${world.seed}`), radius: p.radius / p.size, place: p.place, height, belongs: (x, z) => world.region(x, z) === p.key, ways }); if (spots.length) out.push([q.thing, spots]) }
  return out
}
// #endregion

// #region sky
// There is no sun here. Once in every shift, the great lamp passes on its rail under the ceiling, and at all other times it is dark (dark.js). The answer has the form of the course of a sun, for whoever asked for one before.
export const sunAt = hour => passing(hour)
// #endregion

// #region world
// Everything together. about: around whom the fine land is laid: a name, or a point.
export const sceneOf = (world, how) => done(sceneSlowly(world, how))
// The same in small steps, for a page that has to go on in between.
export function* sceneSlowly(world, { about = 'traveler', grows = null } = {}) {
  const { land, start, options } = world, down = -options.water, grown = grows ? growthOf(world, grows) : world.grown
  let all = part('world').emit(kit.traveler(), points([[start.at[0], start.at[1], start.turn]]))
  yield; all = all.emit(watersOf(world), still); yield; all = all.emit(spansOf(world), still).emit(railway(world), still).emit(lasttrain(world), still).emit(landlord(world), still); if (world.places.some(p => (p.like ?? p.key) === 'hollow')) all = all.emit(gatesOver(world), still); if (!world.chart) all = all.emit(hillface(world), still); yield; all = all.emit(largeOf(world, about)).emit(behindTheMountain(world), still); yield
  all = all.emit(foundIn([...world.finds, ...world.hideouts, ...world.relics, ...world.guests], Object.assign((x, z) => world.tables.height.at(x, z), { region: world.region, secrets: world.hideouts.map(h => h.at) }), { about, hour: () => world.now.hour, breath: breathOf(world), dark: () => world.now.dark, floorNo: world.seed ?? 7 }), still)
  for (const [thing, spots] of livingOf(world)) all = all.emit(thing, aloft(spots))
  // What a page that is laid over the island has put there. A few single things may move and act, and all others are drawn with the plants.
  for (const { line, list } of world.laid?.few ?? []) { const thing = [line.how.what].flat()[0].as(line.name), own = `${line.how.size}` !== '0.8,1.2'; all = all.emit(own ? thing.size(({ i }) => list[i].size) : thing, aloft(list.map(p => [p.x, world.tables.height.at(p.x, p.z), p.z, p.turn]))) }          // a size counts only if somebody has asked for one
  // Shafts of light that stand where somebody has chosen to.
  for (const p of world.places) if (p.shafts && (!grows || grows.includes(p.key))) all = all.emit(kit.beam({ length: 30, width: 2.6, strength: .5 }).size(({ i }) => [p.shafts[i][2], 1, p.shafts[i][2]]), points(p.shafts.map(([u, v]) => p.place(u, v))))
  if (grown.layers.some(l => l.loose)) all = drawn(grown, { only: l => l.loose })(all)          // shafts of light are copies like all others
  // Whoever lives here comes in at the end (world-life.js). options.lives: only these, such as ['kasa', 'heron'], or [] for a valley in which nobody is.
  yield; return yield* inhabitedSlowly(world, all, place('Ninety-Nine').ground(chart(land, { at: world.frame.at, tables: world.tables, holes: [...world.holes, ...world.now.car ? openedFor(world) : []], level: options.water, firm: [[0, 0, 62, 2]] })).regions(world.places.map(({ key, mist = .03, air }) => ({ ...printOf(key), mist, ...air && { air } }))).wind(hold(world.options.wind ?? 1, .2, 1.8), world.chart ? world.chart.plan.from - world.chart.turn : undefined, 0).day(() => world.now.hour, { sun: passing }).gloom(ninetynine({ seed: world.seed, dark: () => world.now.dark, ways: () => world.trails.all })).water(0).skyline(false).extent(60).lens(55).blocks(24).air(airOf(1)).strokes({ far: 1.6 }).shadows({ high: 120, tolerance: .08 }).veil().shine({ spread: .55, beams: .5 }).wisps([...wispsOf(world.finds, (x, z) => world.tables.height.at(x, z))]).grow({ ...grown, layers: grown.layers.filter(l => !l.loose) }), { grown, lives: world.options.lives ?? null })
}
// #endregion
export { GATE, onLedge, ledge, axis, angleOf, one, live, over, tube, turned, orb }
