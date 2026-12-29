// Who lives where. The plants of every part of the way, its landmark, its animals, and what others have left behind.
import { part, points, scatter, live, pair, kit, flora, wonders, blade, orb, turned, graze, stay, shy, sitOn, sail, afloat, seek, onLand, wander, match, away, roam, outOf } from '../lib/reverie.js'
import { cablegate, cablelog } from '../lib/cablewood.js'
import { CHAPTERS, LENGTH, MIDDLES, composedAt, paintOf, planned, spotOf, toWay, wayAt } from './valley.js'
import { PLANTINGS } from './planting.js'
import { places } from './places/index.js'
import { doors } from './doors.js'
import { BIOTOPES, Growth, kinds as growing } from './ecology.js'

const fine = (thing, d) => thing.detail ? thing.detail(d) : thing
// ---------------------------------------------------------------- kinds of plants and stones

// The cable trees of First Light are seen against the sun. Their usual colors are as light as the sky behind them.
const LEAFY = .31                                             // with fewer details than this, ivy loses its leaves, and its stalks become flat strips
const OLDWOOD = { slate: 'ridge', ridge: 'dark', stone: 'stain', stain: 'bark', far: 'stain', foam: 'slate' }

/** layer: from how far it is seen. solid: the radius that nobody can walk through. d is 1 for the form that is seen from near, and less for the one far away. */
export const KINDS = {
  grass: { layer: 'small', variants: 4, make: (i, d) => fine(kit.grass({ length: .7 + .12 * i }), d) },
  tuft: { layer: 'small', variants: 3, make: (i, d) => fine(kit.grass({ length: .42 + .06 * i, leaves: [4, 6] }), d) },
  reed: { layer: 'small', variants: 3, make: (i, d) => fine(kit.reed({ height: 1.4 + .25 * i }), d) },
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
  // From the undergrowth of the book. They stand in First Light (planting.js).
  tussock: { layer: 'small', variants: 3, make: (i, d) => fine(kit.tussock({ height: .45 + .1 * i, heads: i }), d) },
  fernlet: { layer: 'small', variants: 3, make: (i, d) => fine(kit.fernlet({ height: .6 + .15 * i }), .8 * d) },
  blooms: { layer: 'small', variants: 2, make: (i, d) => fine(kit.blooms({ height: .5 + .15 * i }), .8 * d) },
  goldgrass: { layer: 'small', variants: 3, soft: true, make: (i, d) => fine(kit.feathergrass({ height: .9 + .12 * i, stalks: 9 }), .7 * d) },
  oats: { layer: 'small', variants: 2, soft: true, swap: { stain: 'wood', lawn: 'straw' }, make: (i, d) => fine(kit.oats({ stalks: 11 }), .7 * d) },
  mosscushion: { layer: 'small', variants: 2, make: (i, d) => fine(kit.mosscushion(), .7 * d) },
  broadleaf: { layer: 'middle', variants: 3, make: (i, d) => fine(kit.broadleaf({ height: .8 + .2 * i }), .8 * d) },
  thicket: { layer: 'middle', variants: 3, solid: .5, make: (i, d) => fine(kit.thicket(), .8 * d) },
  reedbed: { layer: 'middle', variants: 3, make: (i, d) => fine(kit.reedbed({ height: 1.6 + .3 * i }), .8 * d) },
  mossrock: { layer: 'middle', variants: 3, solid: .5, make: (i, d) => fine(kit.mossrock(), .8 * d) },
  ledgerock: { layer: 'large', variants: 3, solid: 1.5, make: (i, d) => fine(kit.crag({ layers: 3 + i }), .8 * d) },
  fernpalm: { layer: 'large', variants: 3, solid: .3, make: (i, d) => fine(kit.fernpalm({ height: 3.4 + .7 * i }), .8 * d) },
  treefern: { layer: 'large', variants: 3, solid: .35, make: (i, d) => fine(kit.treefern(), .3 * d) },
  elder: { layer: 'large', variants: 3, solid: 1.5, make: (i, d) => fine(kit.elder({ height: 18 + 3 * i, leaves: 5 }), .3 * d) },
  bare: { layer: 'large', variants: 2, solid: 1.1, make: (i, d) => fine(kit.elder({ height: 12 + 4 * i, leaves: 0 }), .28 * d) },
  oldtree: { layer: 'large', variants: 1, solid: 1.6, make: (i, d) => fine(flora.oldtree.seed(6).order('largest').budget(500).size(.62), .4 * d) },
  canopy: { layer: 'large', variants: 2, solid: .4, make: (i, d) => fine(kit.canopy(), .25 * d) },
  balloon: { layer: 'large', variants: 2, solid: .3, make: (i, d) => fine(flora.balloon, .25 * d) },
  cistern: { layer: 'large', variants: 2, solid: 1, make: (i, d) => fine(kit.cistern({ height: 7 + 2 * i }), .4 * d) },
  crag: { layer: 'large', variants: 3, solid: 3, make: (i, d) => fine(kit.boulder({ size: 3.4 }), .3 * d) },
  // Single things. They stand where FIXED puts them. walls: one walks around them, and into them, as they are built.
  ...Object.fromEntries(Object.entries({
    nest: () => kit.nest(), cairn: () => kit.cairn({ stones: 5, size: .62 }), offering: () => kit.offering(), rootspan: () => kit.rootspan({ span: 21, height: 7.5 }), dish: () => kit.dish(), print: () => kit.print({ size: 1.1 }),
    husk: () => kit.husk(), nurselog: () => kit.nurselog(), shaft: () => kit.beam({ length: 24, width: 1.7, strength: .4 }), napper: () => kit.napper({ size: .8 }), jar: () => kit.jar({ height: 2.6 }),
    mast: () => kit.mast({ vines: 24 }), pacer: () => kit.pacer(), capsule: () => kit.capsule(), hull: () => kit.hull({ plates: .4 }), ribs: () => kit.ribs({ length: 24, height: 8 }), fewribs: () => kit.ribs({ length: 13, height: 4.4, skin: .2 }), pipes: () => kit.pipes({ length: 17 }), oldlamp: () => kit.oldlamp(),
    stilthouse: () => kit.stilthouse(), jetty: () => kit.jetty(), spring: () => kit.spring(), bench: () => kit.bench(),
  }).map(([name, make]) => [name, { layer: 'fixed', variants: 1, walls: !['shaft', 'print'].includes(name), make: (i, d) => fine(make(), .55 * d) }])),
  // The giant, as it looks from very far away.
  hill: { layer: 'fixed', variants: 1, make: (i, d) => fine(kit.drowser({ trees: 5 }), .3 * d) },
  // From the Understorey of the book. With less than half of its details its trees lose their crowns, so welding alone makes it simpler.
  cablegate: { layer: 'fixed', variants: 1, walls: true, swap: OLDWOOD, make: (i, d) => cablegate().detail(Math.max(.5, d)) },
  // The tree at the pond in First Light. It comes from a jungle, where the lower side of every cloud of leaves is nearly black. Here it stands in the first sun.
  greattree: { layer: 'fixed', variants: 1, walls: true, seed: 15, swap: { deep: 'flower', moss: 'petal', turf: 'light' }, make: (i, d) => fine(kit.greattree({ height: 21, wide: 3.2, limbs: 8, tint: 'light' }), .55 * d) },
  // Another tree of the gate, which has fallen across the narrow part. Roots and ivy hang down from it.
  crossing: { layer: 'fixed', variants: 1, swap: OLDWOOD, make: (i, d) => part('crossing').emit(fine(cablelog({ long: 26, thick: 1.15 }), Math.max(.5, d)))
    .emit(fine(kit.hangroot({ long: 3.4, strands: 7 }), d).lift(.5), points([[-5.2, .3, 20], [-1.1, -.3, 100], [1.9, .3, 250], [5.6, 0, 170], [8.3, .2, 60]]))
    .emit(fine(kit.climber({ wide: 3.2, long: 3.4 }), Math.max(LEAFY, .7 * d)).lift(1.3), points([[-6.6, 1.1, 8], [-3.2, 1, 0], [3.4, -1, 180], [7.6, 1, 0]])) },
  // A curtain of ivy that hangs over an edge.
  ivy: { layer: 'fixed', variants: 1, make: (i, d) => fine(kit.climber({ wide: 5.4, long: 7, strands: 24 }), Math.max(LEAFY, .62 * d)) },
  // One of the thousand: a flame, a small dark body, and two wings.
  spark: { layer: 'fixed', variants: 1, palettes: ['Night Bloom', 'Lantern Marsh', 'Coral Sky'], make: () => part('spark')
    .emit(part('flame').shape(turned([[.0, -.13], [.05, -.1], [.075, -.02], [.06, .05], [.02, .1], [0, .11]]).sides(9)).tint('light').fade('light').shade('sun').glow(1.3))
    .emit(part('body').shape(orb({ size: .075, squash: .8, detail: 1 })).tint('slate').shade('dark').follow([0, .1, .05]))
    .emit(part('wing').shape(blade({ length: .2, width: .09, curl: .2, belly: .4 }).steps(3)).tint('petal').shade('stain').fade('light'), pair([.03, .12, .03], 62)) },
}

// Models that an artist has added for single things: a function, or { make, swap, walls, detail }.
for (const p of Object.values(places)) for (const [name, m] of Object.entries(p.models ?? {})) { const { make, detail = .55, ...how } = typeof m === 'function' ? { make: m } : m; KINDS[name] = { layer: 'fixed', variants: 1, walls: true, ...how, make: (i, d) => fine(make({ kit, flora, part, points }), detail * d) } }

const WET = [-.5, .1], SWIM = [-1.4, -.25]
/** What grows where: [kind, how many on 1000 square meters, how]. The empty places are empty on purpose. */
export const TABLE = {
  hollow: [['tuft', 150], ['curl', 26, { off: 2.4 }], ['parasol', 16, { off: 3 }], ['toadstool', 22, { off: 1.8 }], ['fern', 8, { off: 4 }], ['treefern', 3, { off: 6 }], ['pebble', 20, { off: 1.6 }], ['boulder', 6, { off: 5, size: [.6, 1.6] }]],
  pasture: [['grass', 260, { off: 1.7 }], ['tuft', 60, { off: 1.5 }], ['parasol', 1.8, { off: 5 }], ['boulder', 1.3, { off: 5, size: [.5, 1.5] }], ['posy', 3.5, { off: 3, clump: .8 }], ['cup', 16, { off: 1.8, clump: .7 }], ['balloon', .5, { off: 14, size: [1, 1.7] }], ['oldtree', .06, { off: 30 }]],
  cathedral: [['grass', 110, { off: 2 }], ['tuft', 70], ['curl', 14, { off: 2.4 }], ['treefern', 3.6, { off: 5 }], ['elder', 1.9, { off: 6.5, size: [.85, 1.3] }], ['fern', 9, { off: 3 }], ['toadstool', 14, { clump: .7 }], ['parasol', 5, { off: 3 }], ['boulder', 2, { off: 4 }], ['fungus', 6]],
  gardens: [['grass', 150], ['herb', 22, { clump: .6 }], ['cup', 26, { clump: .65 }], ['candles', 5, { off: 3 }], ['chimes', 6, { off: 3 }], ['jugs', 5, { off: 3 }], ['posy', 7, { off: 2.6 }], ['umbel', 4, { off: 3 }], ['rosette', 6, { off: 3 }], ['pagoda', 4, { off: 4 }], ['balloon', 1.8, { off: 7 }], ['cistern', .7, { off: 10 }], ['fan', 4, { off: 3.4 }]],
  shallows: [['reed', 150, { wet: WET, off: 1.4 }], ['lily', 26, { wet: SWIM }], ['grass', 130, { off: 1.6 }], ['parasol', 3, { off: 3 }], ['fan', 1.6, { off: 4 }], ['chimes', 1.6, { off: 4 }], ['pagoda', .8, { off: 6 }], ['medusa', .7, { off: 6, wet: [-2, 2] }]],
  white: [['tuft', 16, { clump: .9 }], ['boulder', .7, { off: 8, size: [.6, 1.7] }], ['bare', .09, { off: 26 }], ['pebble', 5]],
  basin: [['tuft', 60, { clump: .75 }], ['boulder', 3.4, { off: 4, size: [.5, 2.2] }], ['trumpet', 2.6, { off: 4 }], ['rosette', 2, { off: 4 }], ['pebble', 18], ['crag', .16, { off: 24, size: [.7, 1.5] }], ['jugs', .8, { off: 5 }]],
  dark: [['sleeper', 170, { off: .25, reach: 7, where: at => at.part > 8.02 }], ['pebble', 40, { off: 1.4 }], ['boulder', 10, { off: 3.4, size: [.6, 1.7] }], ['crag', 3, { off: 10.5, size: [.9, 1.7] }]],
  bloom: [['tuft', 120], ['sleeper', 150, { off: .3, reach: 24 }], ['ember', 70, { off: 1.2 }], ['lampflower', 5, { off: 2.6 }], ['nightgrass', 0], ['curl', 7, { off: 2.4 }], ['candles', 3, { off: 4 }], ['medusa', 2.2, { off: 3 }], ['reed', 90, { wet: WET }], ['lily', 20, { wet: SWIM }], ['oldtree', .22, { off: 16 }], ['treefern', 1.4, { off: 6 }], ['parasol', 4, { off: 3 }]],
  ladder: [['tuft', 110], ['fern', 8, { off: 3 }], ['pagoda', 4, { off: 4 }], ['treefern', 2, { off: 6 }], ['boulder', 6, { off: 4, size: [.5, 1.8] }], ['canopy', 1.2, { off: 8 }], ['curl', 8, { off: 3 }]],
  shore: [['grass', 170, { off: 1.6 }], ['reed', 60, { wet: WET }], ['posy', 3, { off: 3, clump: .7 }], ['cup', 14, { clump: .7 }], ['balloon', .5, { off: 14 }], ['lily', 8, { wet: SWIM }], ['pebble', 8]],
}
// Most of what grows comes from the biotopes of ecology.js. Of the rows above, only these stay beside them: what is asleep until somebody comes, what glows, and what floats.
const STAY = ['sleeper', 'ember', 'lampflower', 'medusa', 'lily', 'nightgrass']
for (const id of Object.keys(TABLE)) if (BIOTOPES[id]) TABLE[id] = TABLE[id].filter(([kind]) => STAY.includes(kind))
// Where somebody composes the land, the rules of planting.js hold, and the rows above end there.
for (const [id, rows] of Object.entries(PLANTINGS)) TABLE[id] = [...(TABLE[id] ?? []).map(([kind, many, how = {}]) => [kind, many, { ...how, where: at => composedAt(toWay(at.x, at.z).meters) ? 0 : how.where ? how.where(at) : 1 }]), ...rows]
for (const list of Object.values(TABLE)) for (let i = list.length; i--;) if (!list[i][1]) list.splice(i, 1)

// ---------------------------------------------------------------- where things stand

/** A place beside the way: so many meters after the beginning, and off meters to the right. turn: 0 looks back along the way, to whoever comes. */
const beside = (meters, off, turn = 0) => { const w = wayAt(meters), a = w.turn; return [w.x + off * Math.cos(a), w.z - off * Math.sin(a), turn + a * 180 / Math.PI] }
/** The same, with its face to the way. */
const facing = (meters, off, more = 0) => beside(meters, off, (off > 0 ? -90 : 90) + more)
const M = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, MIDDLES[i]])), chapterOf = meters => CHAPTERS.reduce((best, c, i) => Math.abs(MIDDLES[i] - meters) < Math.abs(MIDDLES[CHAPTERS.indexOf(best)] - meters) ? c : best)
const around = ([x, z], list) => list.map(([a, b, t = 0]) => [x + a, z + b, t]), sum = text => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
/** n places in water at least so deep, around some place. */
function pools([x, z], n, reach, deep) {
  const out = []; for (let k = 0; k < 900 && out.length < n; k++) { const a = k * 2.399963, r = reach * Math.sqrt((k + .5) / 900 * 2.2 % 1), p = [x + r * Math.cos(a), z + r * Math.sin(a), 0]; if (planned(p[0], p[1]) < -deep && out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 4.5)) out.push(p) }
  return out
}

/**
 * What those who went ahead have left behind. There are three of them, and one writes. Each note lies under a small pile of stones beside the way.
 * They are the thread of the whole journey: whoever reads none of them still sees the footprints.
 */
export const NOTES = Object.values(places).flatMap(p => p.notes ?? []).map(([meters, off, text]) => ({ meters, at: facing(meters, off), text }))

// The giant lies at the edge of the water, ahead of whoever comes to the shore and a little to the right, beside the rising sun. It looks at the way.
const giant = (() => { const w = wayAt(LENGTH - 52), s = Math.sin(w.turn), c = Math.cos(w.turn), x = w.x - 62 * s + 24 * c, z = w.z - 62 * c - 24 * s, to = wayAt(LENGTH - 30); return [x, z, Math.atan2(to.x - x, to.z - z) * 180 / Math.PI] })(), HEARTH = facing(LENGTH - 40, 9, 15)
/** Their camp. Its fire lights the ground around it, up to so many times four meters. */
const campfire = () => kit.camp().edit('flame', f => f.reach(2))
/** Where its fire burns. Four blankets lie around it, and in three of them somebody has slept. */
const FIRE = (([x, z, turn]) => { const s = Math.sin(turn * Math.PI / 180), c = Math.cos(turn * Math.PI / 180); return [x + .9 * c + 3.1 * s, z - .9 * s + 3.1 * c, turn] })(HEARTH)
/** Where the way ends in the sea, and which way one looks there. Those who went ahead stand in a row in the shallow water. Between the second and the third there is room for one more. */
const END = (() => { const a = wayAt(LENGTH - 3), b = wayAt(LENGTH), h = Math.atan2(b.x - a.x, -(b.z - a.z)), s = Math.sin(h), c = Math.cos(h); return (right, ahead) => [b.x + right * c + ahead * s, b.z + right * s - ahead * c, 180 - h * 180 / Math.PI] })()
/** Single things that do not move: { kind, at: [x, z, turn], size, palette, seen, meters }. */
/** Where the wall of the gorge has an edge that something can hang over: the first one above `high` meters, on the left (-1) or on the right (1). It turns to the way. */
function rim(m, side, high) {
  const here = off => { const p = spotOf(m, side * off); return planned(...p) }; let off = 2; while (off < 40 && !(here(off) > high && here(off + .5) - here(off) < .45 && here(off) - here(off - .5) > .45)) off += .1
  const [x, z] = spotOf(m, side * off), w = wayAt(m), to = spotOf(m, 0); return { at: [x, z, Math.atan2(to[0] - x, to[1] - z) * 180 / Math.PI], up: .1, off, y: planned(x, z), w }
}
export const FIXED = [
  ...NOTES.map(n => ['cairn', n.meters, n.at, { seen: 55, room: .8 }]),
  // What artists have placed: [kind, [meters, aside, turn], how]. faces: 'way': it looks at the trail. rim: it hangs over the first edge of the rock that is higher than so many meters, on that side.
  ...Object.values(places).flatMap(p => p.things ?? []).map(([kind, [m, off, turn = 0], { faces, rim: over, ...how } = {}]) => { if (over !== undefined) { const r = rim(m, Math.sign(off) || 1, over); return [kind, m, r.at, { up: r.up, ...how }] } return [kind, m, faces === 'way' ? facing(m, off, turn) : beside(m, off, turn), how] }),
  ['offering', LENGTH - 14, facing(LENGTH - 14, 9.5), { room: 1.5 }],                  // for the hill. It lies at the edge of the water, as close to it as one gets with dry feet
].map(([kind, meters, at, { size = 1, seen, room = 0, up, lean } = {}]) => ({ kind, meters, at, size, seen, room, up, lean, palette: paintOf(wayAt(meters).part) }))

// ---------------------------------------------------------------- who lives there

const sleepy = (thing, d = .5) => thing.detail ? thing.detail(d) : thing, WATCHER = part('traveler').act(() => null)          // the animals look out for a traveler. The page puts it where the wearer is
const calf = size => kit.coneback({ size, plates: 44, young: 1 }).as('calf').act(stay('coneback', { within: 4.6 })).keep(outOf('coneback', 2.8))
const giants = act => kit.coneback().as('coneback').act(act, away('coneback', 2, 6))
/** Whoever flies here never stops: this keeps the speed. */
const cruise = speed => ({ self: { velocity: v } }) => { const l = Math.hypot(v.x, v.y, v.z) || 1e-6, k = 3 * (speed - l) / l + 1.5; return { x: v.x * k, y: 0, z: v.z * k } }
const flock = ([x, z], high, radius, n) => part('darts place').emit(kit.dart({ size: .8 }).lift(({ rng }) => high + rng(-2, 2)).act(cruise(7.5), roam([x, planned(x, z) + high, z], { radius, strength: 6, firm: .5 }), match('dart', 1.2, 7), away('dart', 9, 2.6), wander(5)), scatter(n, { radius: 9, apart: 1.2 }).move(x, 0, z))

/**
 * Everything that moves: { name, title, at, radius, palette, build, tells }. It sleeps until somebody comes near. tells: what the wearer reads about somebody here, in place of the usual page.
 * walks: it goes along the way, from so many meters to so many.
 */
export const PLACES = (() => {
  const list = [], add = (name, meters, at, radius, build, more = {}) => list.push({ name, meters, at: [at[0], at[1]], radius, palette: paintOf(wayAt(meters).part), build, room: [], seed: 1 + sum(name) % 97, see: Math.min(280, 70 + 9 * radius), ...more })
  // An artist may put a landmark somewhere else, turn it or make it larger: landmarks: { village: { at: [530, -32], turn: 20, size: 1.45 } }
  const moved = Object.assign({}, ...Object.values(places).map(p => p.landmarks ?? {}))
  const wonder = (name, meters, thing, at, how = {}) => { const { at: to, turn = 0, ...more } = { ...how, ...moved[name] }; to ? wonder_(name, to[0], thing, beside(to[0], to[1], turn), more) : wonder_(name, meters, thing, at, more) }
  const wonder_ = (name, meters, thing, at, { size = 1, ...more } = {}) => add(name, meters, at, thing.space.radius * size, () => part(name + ' place').emit(size === 1 ? thing : thing.size(size), points([at])).emit(WATCHER, points([[0, 0]])), { title: thing.title, room: [[at[0], at[1], thing.space.radius * size * .92]], ...more })
  const live_ = (name, meters, at, radius, thing, more) => add(name, meters, at, radius, () => thing().emit(WATCHER, points([[0, 0]])), more)
  // Falling water, from one place to another, both as [meters, to the right]. It begins on the ground, for example on a ledge, and ends on the ground or in a pool. The thing stands on the ground of the point 0, 0, so its heights are counted from there.
  const fall = (name, from, to, options) => { const zero = planned(0, 0), on = ([m, off]) => { const [x, z] = spotOf(m, off), y = planned(x, z); return [x, (y < 0 ? .02 : y - .06) - zero, z] }; live_(name, to[0], beside(...to), 8, () => part(name + ' place').emit(kit.fall(on(from), on(to), options), points([[0, 0]])), { see: 150 }) }
  // A place is built late, when somebody comes near. So each of them needs a `const` of its own: a variable that is used again would then hold the spot of the last one.
  // The hollow. Something small is awake, and some that hide.
  { const at = beside(66, -6); live_('delvers', 66, at, 4, () => part('delvers place').emit(kit.delver({ height: 1 }), points(around(at, [[0, 0], [1.1, .9], [-.9, 1.3], [.4, -1.4], [-1.5, -.4]]))), { room: [[at[0], at[1], 2.6]] }) }
  // The gorge: roots across it, a garland in the strip of sky, and a light on the rim that nobody needs any more.
  { const at = beside(268, 0); live_('garland', 268, at, 16, () => part('garland place').emit(sleepy(kit.garland({ floats: 13 }), .6).lift(9), points([at])), { see: 200 }) }
  { const at = beside(277, 22); live_('beacon', 277, at, 3, () => part('beacon place').emit(sleepy(kit.beacon(), .6), points([at])), { see: 200 }) }
  // Water comes down on the shaded side, from one ledge to the next, and into a small pool.
  fall('upper fall', [183, -19.3], [183.2, -15.7], { wide: 1.1, strokes: 14, seed: 3, mist: false }); fall('lower fall', [183.6, -14.8], [183.8, -12.2], { wide: 1.6, strokes: 20, seed: 5 })
  // Somebody stands at the end of the jetty and looks at the sun. The jetty is as high as the bank that it begins on.
  { const bank = beside(195, 23), c = beside(195, 19.6), high = planned(...bank) + .44 - planned(...c); live_('early one', 195, c, 3, () => part('early one place').emit(kit.neighbor({ tint: 'flower' }).as('early one').size(1.35).lift(high), points([[c[0], c[1], 198]])), { see: 140, tells: { 'early one': { title: 'The early one', group: 'Neighbours', lives: 'In the house on stilts.', text: 'They are up before everybody else, every day, and stand here until the light has reached the tree. Then they go in and put the kettle on. They have not noticed you, or they are too polite to say so.' } } }) }
  { const c = beside(300, 0); live_('swifts', 300, c, 26, () => flock(c, 17, 20, 12), { see: 190 }) }
  // The pasture: loud.
  wonder('village', M.pasture + 34, wonders.village(), beside(M.pasture + 34, -21, 20))
  { const c = beside(M.pasture - 40, 24); live_('herd', M.pasture - 40, c, 34, () => part('herd place').emit(giants(graze({ range: 9, eat: [10, 24] })), points(around(c, [[0, 0, 52], [12, -9, 236], [-13, 10, 120], [22, 8, 10], [-6, -20, 80]])))
    .emit(calf(.42), points(around(c, [[3, 4, 40], [14, -4, 215], [-10, 13, 0]]))).emit(kit.picker().act(sitOn('plate', { rest: [4, 12] })), points(around(c, [[1, 2], [4, -3], [-3, 5], [9, 0], [-8, 8], [13, -7], [16, 4], [-12, -4]])))) }
  // On the crest, where one comes over the hill: long legs, long necks, and nobody takes them for stones. They eat, and when somebody comes too close, their ears open like petals.
  { const c = beside(415, -14), family = (size, how) => kit.fanneck({ size }).as('fanneck').act(shy('traveler', { within: 9 }), graze({ range: 5, eat: [6, 15], ...how }), away('fanneck', 1.7, 4))
    live_('early herd', 415, c, 13, () => part('early herd place').emit(family(1.55), points(around(c, [[0, 0, 70]]))).emit(kit.fanneck({ size: 1.6 }).as('fanneck').act(shy('traveler', { within: 9 })), points(around(c, [[8, 2, 30]])))          // one of them keeps watch while the others eat
     .emit(family(1.25), points(around(c, [[-4.5, 4, 120], [2.5, -5, 20]]))).emit(family(.8, { range: 3, eat: [3, 7] }), points(around(c, [[1.6, 1.8, 90], [-2.8, 2, 300]]))), { see: 190 }) }
  { const c = beside(M.pasture + 74, 47); live_('raincarriers', M.pasture + 74, c, 26, () => part('raincarriers place').emit(sleepy(kit.raincarrier(), .55).act(graze({ speed: .8, range: 14 })), points(around(c, [[0, 0, 60], [17, 14, 200]])))) }
  { const c = beside(M.pasture + 10, 4); live_('darts', M.pasture + 10, c, 34, () => flock(c, 13, 30, 22)) }
  { const c = beside(588, -17); live_('whirls', 588, c, 9, () => part('whirls place').emit(kit.whirl({ size: .8 }).lift(live(({ t, i }) => 1.4 + (i * .5 + .16 * t) % 6 + .3 * Math.sin(.6 * t + 2 * i))), scatter(16, { radius: 8, apart: 1.1 }).move(c[0], 0, c[1])), { see: 120 }) }
  // The forest. Somebody comes the other way.
  wonder('ship', M.cathedral + 30, wonders.ship(), beside(M.cathedral + 30, -21, 30))
  { const c = beside(M.cathedral + 55, 13); live_('lodgers', M.cathedral + 55, c, 8, () => part('lodgers place').emit(kit.lodger({ size: .9, home: 'shell' }).act(graze({ speed: .4, range: 3 }), shy('traveler', { within: 2.6 })), points(around(c, [[0, 0, 80], [5, 3, 150], [-4, 6, 20], [2, -6, 0]])))) }
  { const c = beside(964, -1.7); live_('porter', 964, c, 4, () => part('porter place').emit(kit.porter({ size: 1.05 }).act(seek({ speed: .95 })), points([c])).emit(kit.porter({ size: .5, load: false }).as('small porter').act(seek({ speed: 1 })), points([beside(970, -1.2)])), { walks: { from: 964, to: 712, side: -1.75 } }) }
  // The gardens.
  wonder('garden', M.gardens + 26, wonders.garden(), beside(M.gardens + 26, 20, 0))
  { const c = beside(1094, 17); live_('granary', 1094, c, 8, () => part('granary place').emit(kit.granary({ size: 1.3 }), points([facing(1094, 17)])).emit(kit.gleaner({ size: 1.2 }).act(graze({ speed: .8, range: 7, eat: [2, 6] }), away('gleaner', 2, 1.4)), points(around(c, [[-4, 1], [-5, -3], [-3, 5], [-7, 2], [2, 5], [3, -4], [-6, -6]]))), { room: [[c[0], c[1], 3.4]] }) }
  { const c = beside(1132, -7); live_('moths', 1132, c, 5, () => part('moths place').emit(kit.moth({ size: 1.5 }).lift(1.6).act(roam([c[0], planned(c[0], c[1]) + 1.7, c[1]], { radius: 2.4, strength: 1.6 }), wander(2.2, 1.6), away('moth', 3, 1.4)), points(around(c, [[0, 0], [1.6, 1], [-1.3, 1.5], [.6, -1.8], [-2, -.8], [2.6, -.6]])))) }
  { const c = facing(M.gardens + 94, -24); live_('gourdmother', M.gardens + 94, c, 12, () => part('gourdmother place').emit(sleepy(kit.gourdmother(), .55), points([c])), { room: [[c[0], c[1], 8]] }) }
  // The shallows. An old machine still gets up for guests.
  { const c = beside(1412, 27); live_('tidewalkers', 1412, c, 16, () => part('tidewalkers place').emit(kit.tidewalker().act(graze({ speed: .7, range: 11, eat: [3, 9] }), away('tidewalker', 3, 4)), points(around(c, [[0, 0, 40], [6, 5, 100], [-7, 4, 200], [3, -8, 300], [-4, -5, 0]])))) }
  { const c = beside(M.shallows - 50, -42); live_('waders', M.shallows - 50, c, 30, () => part('waders place').emit(sleepy(kit.raincarrier(), .5).act(graze({ speed: .7, range: 12 })), points(around(c, [[0, 0, 215], [24, 14, 30], [-18, 22, 120]])))) }
  { const c = facing(1486, -14); live_('ferry', 1486, c, 8, () => part('ferry place').emit(sleepy(kit.ferry({ within: 15, seconds: 12 }), .6), points([c])), { room: [[c[0], c[1], 8]] }) }
  wonder('choir', M.shallows + 38, wonders.choir(), beside(M.shallows + 38, 26, 90))
  { const c = beside(1606, -38), all = pools(c, 9, 34, .3); if (all.length) live_('sailers', 1606, c, 34, () => part('sailers place').emit(kit.sailer({ size: 1.5 }).act(sail({ reach: 2.5 })).keep(afloat()), points(all))) }
  // The white: one sound.
  wonder('note', M.white + 40, wonders.note(), beside(M.white + 40, 17, -30))
  // The basin: what was large. A fire burns under the ribs, and nobody sits at it.
  { const c = beside(2290, -18, 118); live_('camp', 2290, c, 5, () => part('camp place').emit(sleepy(campfire(), .7), points([c])), { tells: { camp: { title: 'A camp', group: 'Remains', lives: 'Under the ribs.', text: 'The fire is still burning, and the pot is hot. Three blankets are rolled up beside a fourth that nobody has used. They cannot be far.' } } }) }
  { const c = beside(M.basin + 6, 19, 200); live_('old one', M.basin + 6, c, 5, () => part('old one place').emit(kit.coneback({ size: 1.25 }).as('coneback'), points([c])), { room: [[c[0], c[1], 4.6]], tells: { coneback: { title: 'The last one that came', group: 'Giants', lives: 'With the others.', text: 'It is not ill. It is old, and it has walked for a long time, and now it has found the place. If you stand still you can hear it breathe. It does not mind.' } } }) }
  wonder('eye', M.basin + 70, wonders.eye(), beside(M.basin + 70, -17, 30))
  // The dark.
  { const c = beside(M.dark - 26, 1.9); add('tall', M.dark - 26, c, 10, () => part('tall place').emit(kit.snuffer({ size: 1.15, within: 9, coat: true }), points([c])).emit(part('wick').act(() => null), points([[0, 0]])), { see: 70 }) }
  // The bloom.
  wonder('flower', M.bloom + 34, wonders.flower(), beside(M.bloom + 34, 16, 10), { see: 280 })          // one sees it from the sill at the end of the Dark
  // The doors, and two who lie there.
  wonder('doors', M.ladder + 8, doors(), beside(M.ladder + 8, -15, 0)); wonder('two', M.ladder + 84, wonders.two(), beside(M.ladder + 84, 22, 0))
  // The shore: the sea, the others, and the hill that wakes.
  add('sleeper', LENGTH - 30, giant, 16, () => part('sleeper place').emit(sleepy(kit.drowser({ trees: 5 }), .5).size(1.5), points([giant])).emit(WATCHER, points([[0, 0]])), { room: [[giant[0], giant[1], 14.5]], see: 130 })
  live_('hearth', LENGTH - 50, HEARTH, 6, () => part('hearth place').emit(sleepy(campfire(), .8), points([HEARTH])).emit(kit.blankets({ beside: -.7, handle: 270 }), points([FIRE])), { room: [[HEARTH[0], HEARTH[1], 4.4]], see: 170, tells: { camp: { title: 'The camp by the sea', group: 'By the sea', lives: 'Never on a round hill.', text: 'Four blankets lie around the fire. Three of them have been slept in.' } } })
  add('others', LENGTH - 2, END(0, 1.5), 6, () => part('others place').emit(kit.traveler().as('wanderer').size(({ i }) => [1.55, 1, 1.45][i]).act(() => null), points([END(-2.7, 1.2), END(-1.45, 2.1), END(1.8, 1.5)])), { see: 170 })
  { const c = beside(LENGTH - 26, -28); live_('shore herd', LENGTH - 26, c, 26, () => part('shore herd place').emit(giants(graze({ range: 8, eat: [10, 24] })), points(around(c, [[0, 0, 0], [13, -8, 40], [-12, 6, 330]]))).emit(calf(.42), points(around(c, [[4, 5, 0], [15, -3, 0]])))) }
  { const c = [beside(LENGTH, -8)[0] - 7, beside(LENGTH, -8)[1] - 20]; live_('surf', LENGTH - 6, c, 14, () => part('surf place').emit(kit.tidewalker({ size: .9 }).act(graze({ speed: .8, range: 9, eat: [2, 7] }), away('tidewalker', 3, 4)), points(around(c, [[0, 0, 0], [8, 3, 90], [-6, 2, 180], [14, 6, 40]])))) }
  { const c = beside(LENGTH - 12, 0); live_('morning', LENGTH - 12, c, 34, () => flock(c, 15, 30, 18)) }
  { const c = [beside(LENGTH, 0)[0] + 26, beside(LENGTH, 0)[1] - 52, 60]; live_('far garland', LENGTH, c, 20, () => part('far garland place').emit(sleepy(kit.garland({ floats: 15 }), .5).lift(12), points([c]))) }
  // Somebody whom an artist has put somewhere, and who is alive: living: { 'the reader': { at: [1478, 9], faces: 'way', make: ({ kit }) => kit.neighbor() } }. What the library knows about moving comes along: ({ kit, graze, shy }) => …
  for (const p of Object.values(places)) for (const [name, { at: [m, off, turn = 0], faces, make, radius = 5, room = 0, hush, ...more }] of Object.entries(p.living ?? {})) {
    const c = faces === 'way' ? facing(m, off, turn) : beside(m, off, turn); if (list.some(q => q.name === name)) throw new Error(`living: there is somebody called '${name}' already`)
    live_(name, m, c, radius, () => part(name + ' place').emit(make({ kit, flora, part, points, live, around, graze, shy, seek, roam, wander, away, stay }), points([c])), { ...more, room: room ? [[c[0], c[1], room]] : [] })
  }
  return list
})()
export const GIANT = giant
/** The small one that comes along. Its lamp is warm everywhere, also in the snow, where all other lights are blue. */
export const friend = () => kit.wick({ size: 1.5, tint: '#ffcf4d', tip: '#fff0a6' }).act(() => null)
const ROOMS = [...PLACES.flatMap(p => p.room), ...FIXED.filter(f => f.room).map(f => [f.at[0], f.at[1], f.room * f.size])]
Object.assign(KINDS, growing())
/** What grows by itself. The landmarks keep their rooms, and stay in view. */
export const growth = heights => new Growth({ heights, rooms: ROOMS, marks: [...PLACES.filter(p => p.title || p.radius >= 12 && p.name !== 'surf').map(({ meters, at, radius }) => ({ meters, at, radius: Math.min(radius, 16) })), ...FIXED.filter(f => ['hull', 'ribs', 'mast', 'dish', 'husk'].includes(f.kind)).map(f => ({ meters: f.meters, at: f.at.slice(0, 2), radius: 9 }))] })
/** How far the edge of the next landmark is. */
export const clear = (x, z) => { let d = 1e9; for (const [a, b, r] of ROOMS) d = Math.min(d, Math.hypot(x - a, z - b) - r); return d }
