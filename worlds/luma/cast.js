// Who lives where. The plants of every part of the way, its landmark, its animals, and what others have left behind.
import { part, points, scatter, over, live, kit, flora, wonders, tube, orb, graze, stay, shy, sitOn, wander, match, away, roam, outOf } from '../lib/reverie.js'
import { CHAPTERS, MIDDLES, wayAt } from './valley.js'

const fine = (thing, d) => thing.detail ? thing.detail(d) : thing
// ---------------------------------------------------------------- kinds of plants and stones

/** layer: from how far it is seen. solid: the radius that nobody can walk through. d is 1 for the form that is seen from near, and less for the one far away. */
export const KINDS = {
  grass: { layer: 'small', variants: 4, make: i => kit.grass({ length: .7 + .12 * i }) },
  tuft: { layer: 'small', variants: 3, make: i => kit.grass({ length: .42 + .06 * i, leaves: [4, 6] }) },
  reed: { layer: 'small', variants: 3, make: i => kit.reed({ height: 1.4 + .25 * i }) },
  lily: { layer: 'small', variants: 2, floats: true, make: () => kit.lily() },
  toadstool: { layer: 'small', variants: 3, make: (i, d) => fine(kit.toadstool({ height: .3 + .16 * i }), .5 * d) },
  fungus: { layer: 'small', variants: 2, make: (i, d) => fine(kit.fungus(), .5 * d) },
  cup: { layer: 'small', variants: 2, make: (i, d) => fine(kit.cupflower({ height: .6 + .3 * i }), .5 * d) },
  herb: { layer: 'small', variants: 2, make: (i, d) => fine(kit.herb({ height: .7 + .3 * i }), .5 * d) },
  tuber: { layer: 'small', variants: 2, make: (i, d) => fine(kit.tuber({ size: .9 }), .4 * d) },
  pebble: { layer: 'small', variants: 3, make: (i, d) => fine(kit.boulder({ size: .28 }), .15 * d) },
  ember: { layer: 'small', variants: 2, make: (i, d) => fine(part('ember').emit(kit.nightcup()), .5 * d) },
  sleeper: { layer: 'small', variants: 3, asleep: true, make: (i, d) => fine(part('ember').emit(kit.nightcup({ height: .28 + .12 * i })), .5 * d) },
  curl: { layer: 'middle', variants: 3, make: (i, d) => fine(kit.fiddlehead({ height: 1.3 + .6 * i }), .4 * d) },
  parasol: { layer: 'middle', variants: 3, solid: .12, make: (i, d) => fine(kit.parasol({ height: 1.6 + .7 * i }), .6 * d) },
  trumpet: { layer: 'middle', variants: 3, solid: .2, make: (i, d) => fine(kit.trumpet({ height: 2.6 + .8 * i }), .45 * d) },
  fan: { layer: 'middle', variants: 2, solid: .2, make: (i, d) => fine(kit.fan(), .4 * d) },
  pagoda: { layer: 'middle', variants: 3, solid: .25, make: (i, d) => fine(kit.pagoda({ height: 3 + 1.3 * i }), .3 * d) },
  candles: { layer: 'middle', variants: 2, solid: .25, make: (i, d) => fine(flora.candles, .45 * d) },
  chimes: { layer: 'middle', variants: 2, solid: .15, make: (i, d) => fine(flora.chimes, .5 * d) },
  jugs: { layer: 'middle', variants: 2, solid: .15, make: (i, d) => fine(flora.jugs, .5 * d) },
  posy: { layer: 'middle', variants: 2, solid: .15, make: (i, d) => fine(flora.posy, .5 * d) },
  umbel: { layer: 'middle', variants: 2, solid: .15, make: (i, d) => fine(flora.umbel, .5 * d) },
  rosette: { layer: 'middle', variants: 2, solid: .5, make: (i, d) => fine(flora.rosette, .4 * d) },
  fern: { layer: 'middle', variants: 2, make: (i, d) => fine(flora.fern, .5 * d) },
  boulder: { layer: 'middle', variants: 4, solid: .85, make: (i, d) => fine(kit.boulder({ size: 1 }), .28 * d) },
  cushion: { layer: 'middle', variants: 2, solid: .5, make: (i, d) => fine(kit.cushion({ size: 1.3 }), .35 * d) },
  lampflower: { layer: 'middle', variants: 2, solid: .15, make: (i, d) => fine(kit.lampflower({ height: 1.7 + .7 * i }), .5 * d) },
  lamp: { layer: 'middle', variants: 1, solid: .12, make: (i, d) => fine(kit.lamp({ height: 1.7 }), .5 * d) },
  medusa: { layer: 'middle', variants: 2, make: (i, d) => fine(part('hover').emit(kit.medusa({ size: .9 }), points([[0, 0]]), m => m.lift(3.4 + 1.8 * i)), .4 * d) },
  treefern: { layer: 'large', variants: 3, solid: .35, make: (i, d) => fine(kit.treefern(), .3 * d) },
  elder: { layer: 'large', variants: 3, solid: 1.5, make: (i, d) => fine(kit.elder({ height: 18 + 3 * i, leaves: 5 }), .3 * d) },
  bare: { layer: 'large', variants: 2, solid: 1.1, make: (i, d) => fine(kit.elder({ height: 12 + 4 * i, leaves: 0 }), .28 * d) },
  oldtree: { layer: 'large', variants: 1, solid: 1.6, make: (i, d) => fine(flora.oldtree.seed(6).order('largest').budget(500).size(.62), .4 * d) },
  canopy: { layer: 'large', variants: 2, solid: .4, make: (i, d) => fine(kit.canopy(), .25 * d) },
  balloon: { layer: 'large', variants: 2, solid: .3, make: (i, d) => fine(flora.balloon, .25 * d) },
  cistern: { layer: 'large', variants: 2, solid: 1, make: (i, d) => fine(kit.cistern({ height: 7 + 2 * i }), .4 * d) },
  crag: { layer: 'large', variants: 3, solid: 3, make: (i, d) => fine(kit.boulder({ size: 3.4 }), .3 * d) },
}

const WET = [-.5, .1], SWIM = [-1.4, -.25]
/** What grows where: [kind, how many on 1000 square meters, how]. The empty places are empty on purpose. */
export const TABLE = {
  hollow: [['tuft', 150], ['curl', 26, { off: 2.4 }], ['parasol', 16, { off: 3 }], ['toadstool', 22, { off: 1.8 }], ['fern', 8, { off: 4 }], ['treefern', 3, { off: 6 }], ['pebble', 20, { off: 1.6 }], ['boulder', 6, { off: 5, size: [.6, 1.6] }]],
  gorge: [['tuft', 130, { off: 1.9 }], ['pebble', 60, { off: 1.4 }], ['boulder', 14, { off: 3.6, size: [.5, 1.8] }], ['fern', 9, { off: 3 }], ['umbel', 5, { off: 4 }], ['crag', 2.4, { off: 11, size: [.8, 1.6] }], ['cushion', 5, { off: 3 }]],
  pasture: [['grass', 260, { off: 1.7 }], ['tuft', 60, { off: 1.5 }], ['parasol', 1.8, { off: 5 }], ['boulder', 1.3, { off: 5, size: [.5, 1.5] }], ['posy', 3.5, { off: 3, clump: .8 }], ['cup', 16, { off: 1.8, clump: .7 }], ['balloon', .5, { off: 14, size: [1, 1.7] }], ['oldtree', .06, { off: 30 }]],
  cathedral: [['grass', 110, { off: 2 }], ['tuft', 70], ['curl', 14, { off: 2.4 }], ['treefern', 3.6, { off: 5 }], ['elder', 1.9, { off: 6.5, size: [.85, 1.3] }], ['fern', 9, { off: 3 }], ['toadstool', 14, { clump: .7 }], ['parasol', 5, { off: 3 }], ['boulder', 2, { off: 4 }], ['fungus', 6]],
  gardens: [['grass', 150], ['herb', 22, { clump: .6 }], ['cup', 26, { clump: .65 }], ['candles', 5, { off: 3 }], ['chimes', 6, { off: 3 }], ['jugs', 5, { off: 3 }], ['posy', 7, { off: 2.6 }], ['umbel', 4, { off: 3 }], ['rosette', 6, { off: 3 }], ['pagoda', 4, { off: 4 }], ['balloon', 1.8, { off: 7 }], ['cistern', .7, { off: 10 }], ['fan', 4, { off: 3.4 }]],
  shallows: [['reed', 150, { wet: WET, off: 1.4 }], ['lily', 26, { wet: SWIM }], ['grass', 130, { off: 1.6 }], ['parasol', 3, { off: 3 }], ['fan', 1.6, { off: 4 }], ['chimes', 1.6, { off: 4 }], ['pagoda', .8, { off: 6 }], ['medusa', .7, { off: 6, wet: [-2, 2] }]],
  white: [['tuft', 16, { clump: .9 }], ['boulder', .7, { off: 8, size: [.6, 1.7] }], ['bare', .09, { off: 26 }], ['pebble', 5]],
  basin: [['tuft', 60, { clump: .75 }], ['boulder', 3.4, { off: 4, size: [.5, 2.2] }], ['trumpet', 2.6, { off: 4 }], ['rosette', 2, { off: 4 }], ['pebble', 18], ['crag', .16, { off: 24, size: [.7, 1.5] }], ['jugs', .8, { off: 5 }]],
  dark: [['sleeper', 170, { off: .25, reach: 7, where: at => at.part > 8.02 }], ['pebble', 40, { off: 1.4 }], ['boulder', 10, { off: 3.4, size: [.6, 1.7] }], ['crag', 3, { off: 10.5, size: [.9, 1.7] }]],
  bloom: [['tuft', 120], ['sleeper', 150, { off: .3, reach: 24 }], ['ember', 70, { off: 1.2 }], ['lampflower', 5, { off: 2.6 }], ['nightgrass', 0], ['curl', 7, { off: 2.4 }], ['candles', 3, { off: 4 }], ['medusa', 2.2, { off: 3 }], ['reed', 90, { wet: WET }], ['lily', 20, { wet: SWIM }], ['oldtree', .22, { off: 16 }], ['treefern', 1.4, { off: 6 }], ['parasol', 4, { off: 3 }]],
  ladder: [['tuft', 110], ['fern', 8, { off: 3 }], ['lamp', .8, { off: 2.6, reach: 5 }], ['pagoda', 4, { off: 4 }], ['treefern', 2, { off: 6 }], ['boulder', 6, { off: 4, size: [.5, 1.8] }], ['canopy', 1.2, { off: 8 }], ['curl', 8, { off: 3 }]],
  shore: [['grass', 170, { off: 1.6 }], ['reed', 60, { wet: WET }], ['posy', 3, { off: 3, clump: .7 }], ['cup', 14, { clump: .7 }], ['balloon', .5, { off: 14 }], ['lily', 8, { wet: SWIM }], ['pebble', 8]],
}
for (const list of Object.values(TABLE)) for (let i = list.length; i--;) if (!list[i][1]) list.splice(i, 1)

// ---------------------------------------------------------------- landmarks and animals

const beside = (meters, off, turn = 0) => { const w = wayAt(meters), a = w.turn; return [w.x + off * Math.cos(a), w.z - off * Math.sin(a), turn + a * 180 / Math.PI] }
const M = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, MIDDLES[i]]))
const herd = (size = 1) => kit.coneback({ size }).as('coneback'), sleepy = (thing, d = .5) => thing.detail ? thing.detail(d) : thing
const calf = size => kit.coneback({ size, plates: 44, young: 1 }).as('calf').act(stay('coneback', { within: 4.6 })).keep(outOf('coneback', 2.8))
const around = ([x, z], list) => list.map(([a, b, t = 0]) => [x + a, z + b, t]), here = at => [at[0], at[1]]
const giants = act => herd().act(act, away('coneback', 2, 6)), WATCHER = part('traveler').act(() => null)          // the animals look out for a traveler. The page puts it where the wearer is

/** Every place that sleeps until somebody comes near: { name, title, at, radius, palette, part, wonder }. room: nothing grows inside of this circle. */
export const PLACES = (() => {
  const list = [], add = (name, chapter, at, radius, build, more = {}) => list.push({ name, chapter, at: here(at), radius, palette: CHAPTERS.find(c => c.id === chapter).palette, build, room: [], ...more })
  const wonder = (name, chapter, thing, at) => add(name, chapter, at, thing.space.radius, () => part(name + ' place').emit(thing, points([at])).emit(WATCHER, points([[0, 0]])), { title: thing.title, room: [[at[0], at[1], thing.space.radius * .92]] })
  // the hollow: where it begins
  const nest = beside(M.hollow + 8, 5); add('nest', 'hollow', nest, 5, () => part('nest place').emit(kit.nest(), points([nest])), { room: [[nest[0], nest[1], 2.6]] })
  // the pasture: loud
  const wheel = beside(M.pasture + 34, -21, 20); wonder('village', 'pasture', wonders.village(), wheel)
  const meadow = beside(M.pasture - 40, 24); add('herd', 'pasture', meadow, 34, () => part('herd place').emit(giants(graze({ range: 9, eat: [10, 24] })), points(around(meadow, [[0, 0, 52], [12, -9, 236], [-13, 10, 120], [22, 8, 10], [-6, -20, 80]])))
    .emit(calf(.42), points(around(meadow, [[3, 4, 40], [14, -4, 215], [-10, 13, 0]]))).emit(kit.picker().act(sitOn('plate', { rest: [4, 12] })), points(around(meadow, [[1, 2], [4, -3], [-3, 5], [9, 0], [-8, 8], [13, -7], [16, 4], [-12, -4]]))).emit(WATCHER, points([[0, 0]])))
  const far = beside(M.pasture + 70, 46); add('raincarriers', 'pasture', far, 26, () => part('raincarriers place').emit(sleepy(kit.raincarrier(), .55).act(graze({ speed: .8, range: 14 })), points(around(far, [[0, 0, 60], [17, 14, 200]]))))
  // the cathedral
  wonder('ship', 'cathedral', wonders.ship(), beside(M.cathedral + 30, -21, 30))
  const den = beside(M.cathedral + 55, 13); add('lodgers', 'cathedral', den, 12, () => part('lodgers place').emit(kit.lodger({ size: .9, home: 'shell' }).act(graze({ speed: .4, range: 3 }), shy('traveler', { within: 2.6 })), points(around(den, [[0, 0, 80], [5, 3, 150], [-4, 6, 20], [2, -6, 0]]))).emit(WATCHER, points([[0, 0]])))
  const log = beside(M.cathedral - 48, 9, 60); add('nurselog', 'cathedral', log, 8, () => part('nurselog place').emit(sleepy(kit.nurselog(), .6), points([log])), { room: [[log[0], log[1], 5]] })
  // the gardens
  wonder('garden', 'gardens', wonders.garden(), beside(M.gardens + 26, 20, 0))
  const mother = beside(M.gardens + 92, -24); add('gourdmother', 'gardens', mother, 18, () => part('gourdmother place').emit(sleepy(kit.gourdmother(), .5), points([mother])), { room: [[mother[0], mother[1], 9]] })
  // the shallows
  wonder('choir', 'shallows', wonders.choir(), beside(M.shallows + 38, 26, 90))
  const wade = beside(M.shallows - 55, -40); add('waders', 'shallows', wade, 34, () => part('waders place').emit(sleepy(kit.raincarrier(), .5).act(graze({ speed: .7, range: 12 })), points(around(wade, [[0, 0, 215], [24, 14, 30], [-18, 22, 120]]))))
  // the white: one sound
  wonder('note', 'white', wonders.note(), beside(M.white + 40, 17, -30))
  // the basin: what was large
  const bones = beside(M.basin - 38, -19, 28), small = beside(M.basin + 40, 22, 110), old = beside(M.basin + 6, 20, 200); add('bones', 'basin', bones, 16, () => part('bones place').emit(sleepy(kit.ribs({ length: 24, height: 8 }), .6), points([bones])), { room: [[bones[0], bones[1], 4]] })
  add('small bones', 'basin', small, 9, () => part('small bones place').emit(sleepy(kit.ribs({ length: 13, height: 4.4, skin: .2 }), .6), points([small])))
  wonder('eye', 'basin', wonders.eye(), beside(M.basin + 70, -17, 30))
  add('old one', 'basin', old, 7, () => part('old one place').emit(kit.coneback({ size: 1.25 }).as('old one').tilt(0), points([old])), { room: [[old[0], old[1], 5]] })
  // the bloom
  wonder('flower', 'bloom', wonders.flower(), beside(M.bloom + 34, 16, 10))
  // the doors, and the way down to the sea
  wonder('doors', 'ladder', wonders.doors(), beside(M.ladder + 8, -15, 0)); wonder('two', 'ladder', wonders.two(), beside(M.ladder + 78, 0, 0))
  // the shore: the hill that wakes
  const sleeper = beside(M.shore - 34, 62, -70); add('sleeper', 'shore', sleeper, 16, () => part('sleeper place').emit(sleepy(kit.drowser({ trees: 5 }), .4).size(1.5), points([sleeper])), { room: [[sleeper[0], sleeper[1], 15]], see: 420 })
  const beach = beside(M.shore - 22, -30); add('shore herd', 'shore', beach, 34, () => part('shore herd place').emit(giants(graze({ range: 8, eat: [10, 24] })), points(around(beach, [[0, 0, 0], [13, -8, 40], [-12, 6, 330]]))).emit(calf(.42), points(around(beach, [[4, 5, 0], [15, -3, 0]]))).emit(WATCHER, points([[0, 0]])))
  return list
})()
const ROOMS = PLACES.flatMap(p => p.room)
/** How far the edge of the next landmark is. */
export const clear = (x, z) => { let d = 1e9; for (const [a, b, r] of ROOMS) d = Math.min(d, Math.hypot(x - a, z - b) - r); return d }
