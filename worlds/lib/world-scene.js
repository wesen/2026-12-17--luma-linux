// The large world as something that can be shown: the land, the shell, the water, what the ways need, and the wonders at their places.
import { part, asks, points, aloft, one, stateOf, reader, random, live, over } from './core.js'
import { shape, patch, tube, stone, turned, orb } from './shapes.js'
import * as kit from './kit.js'
import * as marks from './wonders.js'
import { tiles } from './tiles.js'
import { blend } from './palettes.js'
import { chart } from './chart.js'
import { cast } from './cast.js'
import { groundOf } from './soils.js'
import { wreck } from './large.js'
import { place } from './stage.js'
import { shell, onLedge, ledge, axis, angleOf, wallIn, SPIRAL, CUT } from './whorl.js'
import { hall } from './inside.js'
import { stepstones, cave, hollowlog, leaningtrunk, ropeway } from './wayside.js'
import { boards, rootway, pipeline, covered, rootroof, chamber } from './spans.js'
import { stream, fall, poolsOf } from './torrent.js'
import { hold, lerp, soft, wavy, TAU } from './earth.js'
import { spotsFor } from './region.js'
import { growthOf } from './world-growth.js'
import { all as done, drawn } from './biotope.js'
import { PIT } from './regions/hollow.js'
import { CHAMBER, GATE } from './trails.js'
import { STEP } from './regions/terraces.js'
import { inhabitedSlowly } from './world-life.js'
import { foundIn, wispsOf } from './finds.js'
import { hiddenOf, wispsAlong } from './hidden.js'
import { breathOf } from './breath.js'
import { plantedIn } from './orchard.js'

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
const LONG = 26          // so many meters of boards are one piece
function spansOf(world) {
  const down = world.options.water, bare = (x, z) => Math.max(world.sketch.base(x, z).y - down, 0), floor = reader(world.land); let all = part('spans'), n = 0
  // What is drawn for a point of a way. Inside of the shell there is room enough, and where the way goes over bark or bone, nothing is missing.
  const wordOf = (p, how) => p.bare === 'trunk' ? 'trunk' : p.bare || p.own === 'hall' && (!p.inside || how === 'stair') || p.how === 'cave' && (inHall(p) || Math.hypot(p.x - CHAMBER.at[0], p.z - CHAMBER.at[1]) < CHAMBER.wide - .1 && Math.abs(p.y - CHAMBER.y) < 3) ? 'nothing' : p.high === true && how === 'boards' || p.inside === 'hall' && how === 'boards' ? 'ropes' : how === 'stair' && p.deck && !p.inside ? 'hung' : how
  for (const [w, { points: P, how }] of world.ways.entries()) {
    const own = world.trails.all[w].points, words = own.map((p, i) => wordOf(p, how[i])), { kind, key } = world.trails.all[w]
    for (let i = 0; i < P.length;) {
      let j = i; while (j < P.length && words[j] === words[i]) j++
      const run = P.slice(i, Math.min(P.length, j + 1)), word = words[i], hangs = word === 'hung'; n++
      if (run.length > 2 || run.length > 1 && word === 'stones') {
        const { near, put, ask } = around(run)
        if (word === 'bridge') all = all.emit(rootway(near), put)
        else if (word === 'pipe') all = all.emit(pipeline(near, ask(floor)), put)
        else if (word === 'tunnel') { const [mx, mz] = middle(run); all = all.emit(covered(near.slice(0, -1), ask(bare), { land: coat(world, run[2]), gaps: gapsIn(world, w, run).map(([x, y, z, r]) => [x - mx, y, z - mz, r]) }), put) }
        else if (word === 'boards' || hangs) for (let a = 0; a < run.length - 1; a += LONG) { const { near, put } = around(run.slice(a, a + LONG + 1)); if (near.length > 1) all = all.emit(boards(near, { seed: 10 * n + a, stair: hangs, foot: hangs ? .5 : 2.2, wide: hangs ? 1.5 : 2.2, rail: hangs ? -1 : a / LONG % 2 ? 1 : -1 }), put) }
        else if (word === 'ropes') all = all.emit(ropeway(near, { seed: n, wide: own[i].wide }), put)
        else if (word === 'stones') all = all.emit(stepstones(evenly(near, 1.15), { seed: n, pale: kind === 'hidden' }), put)
        else if (word === 'trunk') all = all.emit(leaningtrunk(evenly(near, 1.4), { seed: n }), put)
        else if (word === 'log') all = all.emit(hollowlog({ long: lengthOf(run) + 1.6, seed: n }).tilt(-Math.atan2(run.at(-1)[1] - run[0][1], lengthOf(run)) * 360 / TAU), lying(run))
        else if (word === 'cave' && (run.length > 6 || i > 0 && j < P.length)) { const { shade, tint } = caveOf(world, run[run.length >> 1]), mouth = ([x, y, z]) => floor(x, z) < y + 4; all = all.emit(cave(near.map(([x, y, z], k) => { const p = own[Math.min(i + k, own.length - 1)], q = p.round ? p : own[i]; return { x, y, z, round: q.round ?? 1.3, high: Math.min(q.high ?? 3, 6) } }), { seed: n, tint, shade, land: ask(floor), open: [i > 0 || mouth(run[0]), j < P.length || mouth(run.at(-1))] }), put) }
        else if (word === 'stair') all = all.emit(steps(run, { seed: n, of: own[i].inside === 'cap' ? 'cap' : world.region(run[1][0], run[1][2]), wide: own[i].wide }), still)
      }
      i = j
    }
  }
  return all
}
// Where another way leaves a covered one, there is a gap in its wall.
const middle = list => { const [x, , z] = list[list.length >> 1]; return [x, z] }
const gapsIn = (world, own, run) => world.ways.flatMap(({ points }, w) => { if (w === own) return []; const p = points.find(q => { const far = Math.min(...run.map(r => Math.hypot(r[0] - q[0], r[2] - q[2]) + (Math.abs(r[1] - q[1]) > 2 ? 9 : 0))); return far > 1.35 && far < 2.6 }), at = points[0], end = points.at(-1), touches = [at, end].some(q => run.some(r => Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) < 1.3)); return p && touches ? [[p[0], p[1] + .9, p[2], 1.35]] : [] })
const lengthOf = run => Math.hypot(run.at(-1)[0] - run[0][0], run.at(-1)[2] - run[0][2]), lying = run => { const [a, b] = [run[0], run.at(-1)]; return here(...a.map((v, i) => (v + b[i]) / 2), Math.atan2(b[0] - a[0], b[2] - a[2]) * 360 / TAU) }
// The same line with a point every so many meters.
const evenly = (P, step) => { const out = [], sum = [0]; for (let i = 1; i < P.length; i++) sum.push(sum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const n = Math.max(1, Math.round(sum.at(-1) / step)); for (let k = 0, i = 1; k <= n; k++) { const d = sum.at(-1) * k / n; while (i < P.length - 1 && sum[i] < d) i++; const t = hold((d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1)), [x, y, z] = P[i].map((v, q) => lerp(P[i - 1][q], v, t)); out.push({ x, y, z }) } return out }
const inHall = ({ x, y, z }) => { const [ax, az] = axis(y), a = Math.atan2(x - ax, z - az), t = ((a / TAU - SPIRAL.from / 360) % 1 + 1) % 1; return Math.hypot(x - ax, z - az) < wallIn(t) - .2 && y < ledge(t) }
// A cave has the colors of the rock into which it goes.
const caveOf = (world, [x, , z]) => { const { rock } = groundOf(homeOf(world, x, z).ground); return { tint: blend(rock.tint ?? 'stone', 'dark', .35), shade: blend('ridge', 'dark', .55) } }
// A stair in the ground: a flat piece for every step, of whatever lies around there. On sand it is driftwood, in the yard plates of iron, on the terraces pale stone.
const STEP_OF = { landing: ['bark', 'wood', 'stain', 1.7], sands: ['bark', 'foam', 'stain', 1.6], yard: ['iron', 'slate', 'ridge', 1.8], terraces: ['stone', 'foam', 'petal', 1.9], forest: ['mossy', 'barkHi', 'dark', 2], fen: ['bark', 'wood', 'stain', 1.8], cap: ['bark', 'foam', 'barkHi', 1.2] }
const steps = asks('steps', { seed: 1, of: null, wide: 2.4 }, (list, { seed, of, wide: room }) => {
  const rng = random('steps' + seed), spots = [], [marks, tint, shade, broad] = STEP_OF[of] ?? ['stone', 'stone', 'slate', 1.9], wide = Math.min(broad, room * .85)
  for (let i = 0; i < list.length - 1; i++) { const [a, b] = [list[i], list[i + 1]], turn = Math.atan2(b[0] - a[0], b[2] - a[2]); for (const t of [.2, .7]) { if (rng() < .07) continue; const off = rng(-.22, .22); spots.push([lerp(a[0], b[0], t) + off * Math.cos(turn), lerp(a[1], b[1], t) - .05, lerp(a[2], b[2], t) - off * Math.sin(turn), turn * 360 / TAU + rng(-9, 9)]) } }
  return part('steps').emit(part('step').shape(({ i }) => STEPS[i % STEPS.length].detail(.5)).size(({ rng }) => [wide * rng(.8, 1.1), 1, rng(.8, 1.15)]).marks(marks).tint(tint).shade(shade), aloft(spots))
})
const STEPS = Array.from({ length: 5 }, (_, i) => stone({ width: 1.15, height: .2, depth: .5, cuts: 7, block: 6, soft: .04, seed: 300 + i }).steps(1))
// #endregion

// #region waters
function watersOf(world) {
  const { flows, options, places } = world, low = ([x, y, z]) => [x, y - options.water, z], high = reader(world.land); let all = part('waters')
  // A stream is cut where it comes into another region, because the water has another color there.
  for (const [k, { points, wide }] of flows.streams.entries()) {
    const P = points.map(low), of = P.map(([x, , z]) => world.region(x, z)); let after = 0
    for (let i = 0; i < P.length - 1;) { let j = i + 1; while (j < P.length - 1 && (of[j] === of[i] || j - i < 4)) j++; const { near, put } = around(P.slice(i, j + 1)); all = all.emit(stream(near, { wide, seed: k + 1, after }), put); for (let q = i; q < j; q++) after += Math.hypot(...P[q + 1].map((v, c) => v - P[q][c])); i = j }
  }
  for (const [i, f] of flows.falls.entries()) { const { near: [from, to], put } = around([low(f.from), low(f.to)]); all = all.emit(fall(from, to, { wide: f.wide, strokes: f.main ? 90 : f.key === 'lip' ? 26 : 9, seed: i + 1, mist: true }), put) }
  const pink = places.find(p => p.key === 'terraces'); if (!pink) return all; const [x, z] = pink.middle, r = pink.radius + 22, index = pink.index, { first } = world.sketch
  const level = (a, b, y) => { if (first.near(a + x, b + z) !== index) return null; const n = (y + options.water - .4) / STEP, i = Math.floor(n + .3), l = .4 + STEP * i - .1; return y + options.water < l && y + options.water > l - .62 ? l - options.water : null }
  return all.emit(part('pools').shape(poolsOf((a, b) => high(a + x, b + z), { from: [-r, -r], to: [r, r], level })).marks('land').tint('mint').shade('water').fade('foam'), here(x, 0, z))
}
// #endregion

// #region large
// The wonders, each from the part of the book that makes it. at: where it stands. Some of them stand on the land, and some have a height of their own.
export const MAKE = {
  // The hull lies over the dune. Seen from the first view, one ring is around the Whorl, one is cut by the edge of the picture, and the plates that are left make a dark corner.
  hull: (w, world) => { const land = reader(world.land), a = w.turn / 360 * TAU, y = land(...w.at); return wreck({ radius: 10.3, last: 5, arcs: { 0: [[-141, 10]], 2: [[-60, 141]], 4: [[-141, 36], [92, 141]], 6: [[-141, -82], [104, 141]], 7: [[-141, -108]] }, plates: [[4, 60, 66], [3, 70, 40], [4, -128, 26], [1, -118, 66]], weed: [[5, 62, 3], [5, 78, 2], [4, -70, 4], [5, -88, 2.4]], ground: z => land(w.at[0] + z * Math.sin(a), w.at[1] + z * Math.cos(a)) - y }) },
  ship: () => marks.ship(), harp: () => marks.note(),
  village: () => marks.village(), choir: () => marks.choir(), flower: () => marks.flower(), garden: () => marks.garden(),          // the sleeper on the steps is alive, so he belongs to the giants (world-life.js)
  two: () => marks.two(), doors: () => marks.doors(), eye: () => marks.eye(), needle: () => kit.needle({ height: 30 }), pacer: () => kit.pacer().size(2.7), dish: () => kit.dish({ size: 1.6 }),
  ribs: () => kit.ribs({ length: 56, height: 20, width: 11, pairs: 13, skin: .28 }), skull: () => kit.skull().size(2.9),
}
// Everything large is made tile by tile: whole and alive for whoever is near, and as a single surface from farther away, or always, if nothing on it moves.
// A cast is worked out once, and every world after that uses it again. The numbers: how many triangles its best form may have.
const STILL = { hull: 16000, needle: 11000, pacer: 16000, dish: 11000, ribs: 14000, skull: 8000, two: 16000 }, LIVELY = { village: .16, eye: .16, garden: .2 }
const casts = new Map(), castOf = (w, world) => { const key = w.key === 'hull' ? `hull ${world.seed} ${world.options.water} ${w.at} ${w.turn} ${world.places.map(p => p.key)}` : w.key; if (!casts.has(key)) casts.set(key, part(w.key).shape(cast(MAKE[w.key](w, world), { triangles: STILL[w.key] ?? 9000 }))); return casts.get(key) }
// A landmark that a region has brought along (region.js) is whatever part its program gives: whole and alive from nearby, and as one surface from farther away.
const broughtOf = world => new Map(world.places.flatMap(p => (p.wonders ?? []).filter(w => w.part).map(w => [w.key, w.part]))), surfaces = new WeakMap(), surfaceOf = (thing, key) => { const own = stateOf(thing); if (!surfaces.has(own)) surfaces.set(own, part(key).shape(cast(thing, { triangles: 9000 }))); return surfaces.get(own) }
function largeOf(world, about) {
  const side = 32, near = 420, all = new Map(), put = (x, z, thing) => { const key = `${Math.floor(x / side)},${Math.floor(z / side)}`; if (!all.has(key)) all.set(key, []); all.get(key).push({ x, z, ...thing }) }
  // A region can draw a wonder itself (own: true in its list). And it can have things that move: moves(place, world) => [{ key, at: [x, z], y: meters above the sea, turn, part, still }]. still stands there for whoever is far away, false: nothing does.
  const own = new Set(world.places.flatMap(p => (p.wonders ?? []).filter(w => w.own).map(w => w.key)))
  for (const p of world.places) for (const q of p.moves?.(p, world) ?? []) put(q.at[0], q.at[1], { ...q, y: q.y - world.options.water })
  const brought = broughtOf(world); for (const w of world.wonders) if (brought.has(w.key)) put(w.at[0], w.at[1], { key: w.key, part: brought.get(w.key), still: surfaceOf(brought.get(w.key), w.key), turn: w.turn, y: null }); else if (MAKE[w.key] && !own.has(w.key)) put(w.at[0], w.at[1], { w, key: w.key, turn: w.turn, y: w.key === 'eye' ? w.y - .3 : null })
  const group = c => {
    const here = all.get(`${c.tile.i},${c.tile.j}`) ?? []; let g = part('large')
    for (const q of here) { const made = q.part ? (c.tile.zone ? q.still ?? q.part : q.part) : c.tile.zone || STILL[q.key] ? castOf(q.w, world) : MAKE[q.key](q.w, world).as(q.key).detail(LIVELY[q.key] ?? .3); if (made) g = q.y === null ? g.emit(made, points([[q.x - c.at.x, q.z - c.at.z, q.turn]])) : g.emit(made, aloft([[q.x - c.at.x, q.y - c.at.y, q.z - c.at.z, q.turn]])) }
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
// The course of a day here. The sun rises in the northeast, stands in the north before noon, so that whatever one looks at from the beach stands against the light, and sets behind the Sands in the west.
// turn: an island that has been turned against its map (seated.js) has the sun where its map has it, so there as well it rises in the northeast.
export const sunAt = (hour, turn = 0) => {
  const h = ((hour % 24) + 24) % 24, up = (h - 5.6) / 13.6
  if (up > -.06 && up < 1.06) { const height = 47 * Math.sin(Math.PI * hold(up)) ** 1.45; return [58 - 164 * up - turn, Math.max(1.5, height), soft(-1, 5, height)] }
  const k = ((h - 19.6 + 24) % 24) / 9.6; return [66 - 130 * k - turn, 8 + 32 * Math.sin(Math.PI * hold(k)), .42]          // the moon
}
// #endregion

// #region world
// Everything together. about: around whom the fine land is laid: a name, or a point.
export const sceneOf = (world, how) => done(sceneSlowly(world, how))
// The same in small steps, for a page that has to go on in between.
export function* sceneSlowly(world, { about = 'traveler', grows = null } = {}) {
  const { land, start, options } = world, down = -options.water, grown = grows ? growthOf(world, grows) : world.grown
  const [cx, cz] = CHAMBER.at, room = chamber([0, CHAMBER.y + down, 0], { doors: [[153, 2, 4.2], [318, 2.1, 4.4], [41.5, 1.35, 3.5]], windows: [[234, 3.3, 2.2], [265, 5.6, 1.5], [203, 6, 1.3]] })
  let all = part('world').emit(kit.traveler(), points([[start.at[0], start.at[1], start.turn]]))
    .emit(shell(), here(0, down, 0)).emit(hall({ sun: () => sunAt(world.now.hour, world.chart?.turn) }), here(0, down, 0)).emit(room, here(cx, 0, cz)); if (world.places.some(p => p.key === 'hollow')) all = all.emit(rootroof([0, 0], { y: 29.4 + down, wide: 27, ground: around([[PIT.at[0], 0, PIT.at[1]]]).ask(reader(land)) }), here(PIT.at[0], 0, PIT.at[1]))
  yield; all = all.emit(watersOf(world), still); yield; all = all.emit(spansOf(world), still); yield; all = all.emit(largeOf(world, about)); yield; all = all.emit(hiddenOf(world), still); yield
  all = all.emit(foundIn([...world.finds, ...world.hideouts, ...world.relics, ...world.guests], Object.assign((x, z) => world.tables.height.at(x, z), { region: world.region, secrets: world.hideouts.map(h => h.at) }), { about, hour: () => world.now.hour, breath: breathOf(world) }), still)
  if (options.trees?.length) all = all.emit(plantedIn(world), still)          // trees that somebody has planted
  for (const [thing, spots] of livingOf(world)) all = all.emit(thing, aloft(spots))
  // What a page that is laid over the island has put there. A few single things may move and act, and all others are drawn with the plants.
  for (const { line, list } of world.laid?.few ?? []) { const thing = [line.how.what].flat()[0].as(line.name), own = `${line.how.size}` !== '0.8,1.2'; all = all.emit(own ? thing.size(({ i }) => list[i].size) : thing, aloft(list.map(p => [p.x, world.tables.height.at(p.x, p.z), p.z, p.turn]))) }          // a size counts only if somebody has asked for one
  // Shafts of light that stand where somebody has chosen to.
  for (const p of world.places) if (p.shafts && (!grows || grows.includes(p.key))) all = all.emit(kit.beam({ length: 30, width: 2.6, strength: .5 }).size(({ i }) => [p.shafts[i][2], 1, p.shafts[i][2]]), points(p.shafts.map(([u, v]) => p.place(u, v))))
  if (grown.layers.some(l => l.loose)) all = drawn(grown, { only: l => l.loose })(all)          // shafts of light are copies like all others
  yield; return yield* inhabitedSlowly(world, all, place('Opal Shallows').ground(chart(land, { at: world.frame.at, tables: world.tables, holes: world.holes, cut: CUT, level: options.water, firm: [[0, 0, 62, 2]] })).regions(world.places.map(({ palette, night, ground, mist = .03, air }) => ({ palette, night, ground, mist, ...air && { air } }))).wind(hold(world.options.wind ?? 1, .2, 1.8), world.chart ? world.chart.plan.from - world.chart.turn : undefined, 0).day(() => world.now.hour, { sun: hour => sunAt(hour, world.chart?.turn) }).water(0).skyline(false).extent(60).lens(55).blocks(24).air(airOf(1)).strokes({ far: 1.6 }).shadows({ high: 120, tolerance: .08 }).veil().shine({ spread: .55, beams: .5 }).wisps([...wispsOf(world.finds, (x, z) => world.tables.height.at(x, z)), ...wispsAlong(world)]).grow({ ...grown, layers: grown.layers.filter(l => !l.loose) }), { grown, sleeper: true })
}
// #endregion
export { GATE, onLedge, ledge, axis, angleOf, one, live, over, tube, turned, orb }
