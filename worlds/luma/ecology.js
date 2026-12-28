// What grows where along the whole way. Every part of it has a biotope: a list of layers, from giants down to moss (../lib/biotope.js, chapter 9 of the book).
// The large ones take their room first. The small ones seek them, or fill what is left: mushrooms at the foot of old trees, ferns on ledges, reeds with their feet in the water.
// Three things are composed and do not follow from the biotope: how thick it is along the way (beat), what one can see from where (views), and the rooms of the landmarks, in which nothing grows.
import { STEP, biotope, formsFor, matrixOf, rulesIn, squareOf } from '../lib/biotope.js'
import { biotopes as book } from '../lib/biotopes.js'
import { ease, field, noise, stateOf } from '../lib/core.js'
import { kit, flora } from '../lib/reverie.js'
import { CHAPTERS, Heights, composedAt, landsAt, paintAt, toWay, wayAt } from './valley.js'
import { grove, limit, openAt } from './planting.js'
import { COMPOSED } from './compose.js'

const by = (far, reach) => ease(reach, 0, far)                // 1 right at it, and 0 so many meters away
const elder = kit.elder({ height: 20, leaves: 5 }), giantLeaf = kit.broadleaf({ height: 1.35 }), cup = kit.cupflower({ height: .75 }), grass = kit.grass({ length: .62 })
/** Small things that somebody finds beside the trail, one every thirty steps or so. Each part of the way has its own. */
const finds = (...who) => [who, { apart: 30, dense: ({ way }) => way > 2.4 && way < 9 ? .95 : 0, size: [.9, 1.25], lean: .15, thick: 0, clear: .8, reach: 90, variants: who.length, triangles: 5000, name: 'find' }]
// Leaves as large as somebody who walks by, right beside the trail. One looks past them, so what is behind them seems far away.
const front = (more = {}) => [giantLeaf, { apart: 2.1, size: [.9, 1.8], patches: 9, share: .38, clear: .1, name: 'giant leaf', ...more }]

/**
 * Swaths lie across the pasture, as the wind has sown them: gold where this is near 1, red where it is near 0, and green between them. Plants ask it close by, and the color of the ground asks it far away, where no small plants are drawn.
 * So one can stand on the crest and look over it, and nobody sees where the plants end.
 */
const swath = ({ at: { x, z }, noise }) => .5 + .5 * Math.sin((x * .5 - z * .86) / 7 + 5 * noise(52, 2)), gold = f => ease(.6, .78, swath(f)), poppies = f => ease(.36, .2, swath(f)), climb = ({ meters }) => ease(306, 322, meters) * ease(386, 376, meters)

// ---------------------------------------------------------------- the biotopes

/**
 * One for each part of the way, by its id. A part without one keeps the rows of cast.js or planting.js.
 * Every part has a grass of its own that covers most of it. What one meets everywhere, nobody sees any more.
 */
export const BIOTOPES = {
  // One is small here. Leaves as large as roofs, curls higher than a head, and a few lights near the ground.
  hollow: book.night.without('spire', 'tubes')
    .trees(kit.parasol({ height: 3.6 }), { apart: 4.4, size: [.7, 1.5], dense: .8, clear: 1, name: 'parasol' })
    .trees(kit.fiddlehead({ height: 2.4 }), { apart: 2.6, size: [.6, 1.5], patches: 10, share: .42, name: 'curl' })
    .bushes(...front()).herbs(kit.toadstool({ height: .5 }), { apart: 1.7, size: [.6, 1.7], patches: 8, share: .34, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nest(), kit.stump(), kit.napper({ size: .8 }), kit.shell({ size: .8 }))).with(book.cliffs),
  // The groups, the meadow and the reeds of First Light are written in planting.js. This is what grows between them, beside the trail, and on the rock.
  // On the rock there are a few lush places, and much calm between them, since the light needs large surfaces. The flowers are pale: coral belongs to the tree and to the one who lives there.
  gorge: biotope('Gorge')
    .rocks(kit.crag({ size: 3, layers: 5, lean: .15 }), { apart: 3.2, on: 'wall', patches: 15, share: .2, size: [.5, 1], clear: .4, lean: 0, thick: 0, reach: 95, name: 'step' })
    .rocks(kit.crack(), { apart: 12, on: 'wall', dense: .3, size: [1, 1.8], clear: -1, flat: true, solid: 0, thick: 0, shadow: false, reach: 60, name: 'crack' })
    .bushes(kit.fernlet(), { apart: 1.5, on: 'wall', patches: 13, share: .16, lean: .8, size: [.6, 1.2], thick: 0, reach: 60, triangles: 320, name: 'wall fern' })
    .bushes(kit.fernlet(), { around: 'step', on: 'top', apart: 1.1, size: [.6, 1.1], dense: .8, thick: 0, reach: 70, name: 'step fern' })
    .hanging(kit.climber({ long: 2.4, wide: 1.6 }), { around: 'step', on: 'front', apart: 1.4, dense: .6, reach: 80, name: 'step climber' })
    .bushes(...front({ size: [.7, 1.35], patches: 7, share: .34, dense: ({ way }) => .5 + .5 * by(way, 5) }))
    .bushes(kit.broadleaf({ height: .85 }), { apart: 1.3, patches: 6, share: .36, name: 'broadleaf' }).bushes(kit.fernlet(), { apart: 1.05, patches: 5, share: .42, dense: ({ foot }) => .5 + .5 * by(foot, 4), name: 'fernlet' })
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: .75, patches: 8, share: .2, reach: 45, name: 'pale blooms' }).herbs(kit.mosscushion(), { apart: 1.2, dense: ({ foot }) => .1 + .5 * by(foot, 2), name: 'mosscushion' })
    .cover(kit.tussock(), { apart: .7, patches: 5, share: .52, reach: 30, name: 'tussock' }).cover(kit.shingle(), { apart: .8, size: [.5, .8], dense: ({ way }) => way > .8 && way < 1.9 ? .5 : 0, reach: 18, clear: -.2, name: 'pebbles', triangles: 420 }),
  // Low grass, and farther away high grass in waves. One should see everything at once here: flowers in patches, single trees, and whoever is already up.
  pasture: book.meadow.without('oats', 'spire', 'blooms', 'pale blooms').change('umbrella', { apart: 8, patches: 42, share: .24 }).change('high tussock', { dense: .2 })
    .floor({ straw: f => (.7 + .3 * f.away) * gold(f), flower: f => (.3 + .55 * f.away) * poppies(f), moss: ({ noise }) => .35 * ease(.52, .66, noise(10, 4)) })
    .trees(flora.balloon, { apart: 15, size: [.8, 1.6], dense: .35, name: 'balloon' })
    .bushes(kit.feathergrass({ height: .95, stalks: 10 }), { apart: .85, size: [.7, 1.2], dense: f => gold(f) * ease(1.2, 3.4, f.way), thick: 0, name: 'waves' })
    .bushes(...front({ dense: f => climb(f) })).bushes(kit.fernlet(), { apart: 1.1, patches: 6, share: .45, dense: f => climb(f), thick: 0, name: 'fernlet' })          // on the way up, leaves stand close. On the crest there is only short turf
    .bushes(kit.broadleaf({ height: .85 }), { apart: 1.4, patches: 7, share: .36, dense: f => 1 - .85 * gold(f), thick: .2, name: 'broadleaf' })
    .herbs(kit.blooms(), { apart: .7, dense: f => poppies(f), thick: 0, reach: 60, name: 'blooms' }).herbs(cup, { apart: 1.15, dense: f => .75 * poppies(f), thick: 0, reach: 60, name: 'cup' })
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: .75, patches: 9, share: .4, dense: f => (1 - gold(f)) * (1 - poppies(f)), thick: 0, reach: 60, name: 'pale blooms' })
    .herbs(grass, { apart: .8, patches: 6, share: .6, dense: f => (1 - gold(f)) * (1 - .6 * poppies(f)), thick: 0, name: 'grass' })
    .rocks(...finds(kit.stump(), kit.cart(), kit.jug(), kit.ringstone(), kit.nest())),
  // Old trees, as thick as houses, and everything small at their feet.
  cathedral: biotope('Cathedral').giants(elder, { apart: 15.5, size: [.85, 1.35], dense: .85, clear: 1.6, triangles: 20000, name: 'elder' })
    .with(book.forest.without('oldest tree').change('greattree', { apart: 17, dense: .7 }))
    .bushes(kit.fiddlehead({ height: 1.7 }), { apart: 2.2, size: [.6, 1.5], patches: 9, share: .3, name: 'curl' }).bushes(...front({ dense: ({ shade }) => .3 + .7 * shade }))
    .herbs(kit.toadstool({ height: .5 }), { around: 'elder', within: 3.4, apart: 1.5, size: [.6, 1.7], dense: .7, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nurselog({ length: 5 }), kit.stump({ high: 1.4, wide: 1.3 }), kit.offering(), kit.oldbell({ size: .9 }), kit.shell())),
  // Somebody has planted this, in beds, and then let go.
  gardens: book.meadow.without('oats', 'spire', 'high tussock').change('greattree', { dense: .4 })
    .trees(flora.balloon, { apart: 9, size: [.8, 1.5], dense: .5, name: 'balloon' })
    .trees(kit.pagoda({ height: 4 }), { apart: 5, size: [.7, 1.4], patches: 17, share: .3, name: 'pagoda' })
    .bushes(...front()).bushes(flora.candles, { apart: 1.8, patches: 11, share: .3, name: 'candles' }).bushes(flora.chimes, { apart: 1.8, patches: 12, share: .29, name: 'chimes' })
    .bushes(flora.jugs, { apart: 1.8, patches: 13, share: .27, name: 'jugs' }).bushes(flora.umbel, { apart: 1.7, patches: 12, share: .29, name: 'umbel' })
    .bushes(flora.posy, { apart: 1.6, patches: 10, share: .28, name: 'posy' }).bushes(flora.rosette, { apart: 1.6, patches: 9, share: .28, name: 'rosette' })
    .rocks(...finds(kit.jug(), kit.jar({ height: 2 }), kit.cart(), kit.oldlamp(), kit.dripper())),
  // Half of it is water. What grows, grows at the shore or lies on the water.
  shallows: book.shore.without('oats').change('reedbed', { patches: 12, share: .62 })
    .trees(kit.fan(), { apart: 5, size: [.8, 1.4], patches: 14, share: .3, name: 'fan' }).bushes(flora.chimes, { apart: 2.6, patches: 12, share: .24, name: 'chimes' })
    .cover(kit.lily(), { on: 'water', apart: 1.7, size: [.7, 1.5], patches: 11, share: .42, reach: 60, name: 'lily pad' })
    .herbs(grass, { apart: .85, patches: 7, share: .5, dense: ({ water }) => ease(1, 3, water), name: 'grass' })
    .rocks(...finds(kit.shell({ size: 1.2 }), kit.jar({ height: 1.8 }), kit.boat())),
  // Nearly nothing, on purpose. One line, one thing.
  white: biotope('The Long White')
    .giants(kit.elder({ height: 13, leaves: 0 }), { apart: 46, dense: .5, clear: 14, name: 'bare tree' })
    .rocks(kit.mossrock(), { apart: 17, size: [.8, 1.8], dense: .25, name: 'mossrock' }).rocks(kit.monolith({ height: 2.6 }), { apart: 60, dense: ({ way }) => way < 26 ? .8 : 0, clear: 5, reach: 190, name: 'monolith' }),
  // Dry land. Thorns keep everybody away, and rocks stand about like furniture.
  basin: book.steppe.without('oats').change('bramble', { patches: 13, share: .4 }).change('bottletree', { apart: 11 })
    .trees(kit.trumpet({ height: 3.2 }), { apart: 5, size: [.7, 1.4], patches: 16, share: .32, name: 'trumpet' }).bushes(flora.rosette, { apart: 2.6, patches: 12, share: .26, name: 'rosette' })
    .rocks(...finds(kit.skull({ size: 1.2 }), kit.jug(), kit.monolith({ height: 1.8 }), kit.shell())),
  // The gorge once more, without a sun. Only what needs no light, and nothing that shines.
  dark: biotope('The Dark')
    .rocks(kit.crag({ size: 3.6, layers: 6, lean: .1 }), { apart: 4.6, size: [.6, 1.4], dense: ({ foot }) => .75 * by(foot, 5), name: 'crag' })
    .rocks(kit.mossrock(), { apart: 2.6, size: [.7, 1.4], dense: ({ foot }) => .08 + .5 * by(foot, 4), name: 'mossrock' })
    .hanging(kit.hangroot({ long: 3 }), { apart: 2.4, on: 'rim', dense: .5, name: 'roots' })
    .trees(kit.fiddlehead({ height: 2.6 }), { apart: 3.4, size: [.6, 1.4], patches: 12, share: .36, clear: .5, name: 'curl' })
    .bushes(kit.fernlet({ height: .9 }), { apart: 1.2, size: [.8, 1.6], patches: 8, share: .42, clear: .1, thick: 0, name: 'black fern' })
    .bushes(kit.broadleaf({ height: 1.3 }), { apart: 2.6, size: [.8, 1.5], patches: 10, share: .3, clear: .1, thick: 0, name: 'black leaf' }),
  // A garden for the night. Its light comes from the ground.
  bloom: book.night.with(book.marsh.without('lamp fungi', 'tussock', 'mosscushion', 'mossrock')).change('stilttree', { apart: 19, dense: .6 })
    .bushes(...front()).rocks(...finds(kit.shell({ size: 1.2 }), kit.ringstone(), kit.jar({ height: 1.8 }))),
  // Wet ground under a wide sky.
  ladder: book.moor.change('reedbed', { dense: ({ water }) => .9 * by(water, 1.2) })
    .trees(kit.pagoda({ height: 4.4 }), { apart: 6, size: [.7, 1.4], patches: 18, share: .3, name: 'pagoda' }).trees(kit.treefern(), { apart: 7, size: [.8, 1.2], patches: 20, share: .3, name: 'treefern' })
    .rocks(...finds(kit.ringstone(), kit.waymark({ high: 3 }), kit.oldlamp(), kit.stump())),
  // The only place besides First Light where oats grow. They hold the sand.
  shore: book.shore.floor({ straw: ({ noise }) => .28 * ease(.4, .6, noise(8)), moss: 0 }).herbs(cup, { apart: 1, patches: 8, share: .24, dense: ({ water }) => ease(4, 8, water), name: 'cup' })
    .rocks(...finds(kit.shell({ size: 1.3 }), kit.boat(), kit.bone({ thick: .09, end: .8 }))),
}
/** What some of them need in this walk: soft: many thin blades, whose ink fades from ten meters on. swap: other colors. floats: it only exists on water. */
const DRESS = { oats: { soft: true, swap: { stain: 'wood', lawn: 'straw' } }, feathergrass: { soft: true }, reedbed: { soft: true }, grass: { soft: true }, lily: { floats: true } }

// ---------------------------------------------------------------- how thick, and how open

/** How thick it is near the way, from 0 to 1: thick places and open ones take turns, every thirty steps or so. */
const beat = m => .5 + .5 * Math.sin(m / 9.5 + 1.3 * Math.sin(m / 23))
/** The land right beside a landmark, and before it, lies open. */
const opening = (m, marks) => { let open = 0; for (const { meters, radius } of marks) open = Math.max(open, ease(radius + 26, radius + 6, Math.abs(m - meters + 8))); return open }

// ---------------------------------------------------------------- growing

/** From where on which size is drawn (LAYERS in vast.js), and how many triangles its three forms have: near, farther away, and far. */
const drawn = reach => reach <= 44 ? 'small' : reach <= 95 ? 'middle' : 'large'
const FORMS = { giant: [9000, 3400, 900], tree: [2600, 900, 240], rock: [700, 260, 90], bush: [900, 300, 80], hanging: [800, 300, 90], herb: [420, 140, 40], cover: [260, 80, 26] }
const IDS = CHAPTERS.map(c => c.id), nothing = biotope('Nothing'), ALL = IDS.map(id => BIOTOPES[id] ?? nothing), RULES = rulesIn(ALL)
const LAST = Object.fromEntries(['small', 'middle', 'large'].map(l => [l, Math.max(...RULES.filter(r => drawn(r.reach) === l).map(r => r.order))]))

// Every form of every plant gets a name, for the kinds of the scenery. The same plant in two biotopes has the same forms, so it has one name.
const NAMED = new Map(), nameOf = (part, seed) => NAMED.get(part)?.get(seed)
/** What the scenery has to know about everything that grows here: { name: kind }, in the form of KINDS in cast.js. */
export function kinds() {
  const all = {}
  for (const l of RULES) for (const f of formsFor(l.who, l.variants)) {
    const known = nameOf(f.part, f.seed); if (known) { if (!all[known].lands.includes(IDS[l.region])) all[known].lands.push(IDS[l.region]); continue }
    const s = stateOf(f.part), called = s.alias ?? s.name, name = `${called} ${Object.keys(all).length}`; if (!NAMED.has(f.part)) NAMED.set(f.part, new Map()); NAMED.get(f.part).set(f.seed, name)
    all[name] = { called, ...DRESS[called], lands: [IDS[l.region]], layer: drawn(l.reach), variants: 1, seeds: [f.seed], most: l.triangles ? [l.triangles, l.triangles / 3, l.triangles / 9].map((n, i) => Math.round(Math.max(n, FORMS[l.size][i] * .6))) : FORMS[l.size], shadow: l.shadow ?? !['cover', 'herb'].includes(l.size), make: (i, d) => f.part.detail ? f.part.detail(d >= 1 ? 1 : d >= .3 ? .6 : .3) : f.part }
  }
  return all
}

const GROWS = Object.values(COMPOSED).flatMap(c => c.grows ? [c.grows] : [])      // where somebody has said what grows (compose.js)
/** At the border of two parts, both grow into each other in patches. */
const patchy = (x, z, t) => t + .8 * (noise(x / 13 + 7, z / 13 - 4) - .5) > .5, landOf = (x, z, w) => {
  for (const l of GROWS) if (w.meters > l[0][0] && w.meters < l.at(-1)[0]) { const i = l.findIndex(([m]) => m >= w.meters), [m0, a] = l[i - 1], [m1, b] = l[i]; return a === b || !patchy(x, z, (w.meters - m0) / (m1 - m0)) ? a : b }
  const { a, b, t } = landsAt(w.part); return (patchy(x, z, t) ? b : a).id
}
const paint = (x, z) => { const { a, b, t } = paintAt(toWay(x, z).part); return a === b || !patchy(x, z, t) ? a : b }

const SIDE = 64, MARGIN = 18, NONE = [], FLOORS = Object.fromEntries(IDS.map(id => [id, BIOTOPES[id] ? Object.entries(stateOf(BIOTOPES[id]).floor) : []]))
export class Growth {
  /** rooms: [x, z, radius] of everything that must stay free. marks: { meters, at: [x, z], radius } of everything that one should see from afar. */
  constructor({ heights, rooms = [], marks = [], seed = 5 }) { Object.assign(this, { heights, rooms, marks, seed, squares: new Map(), land: field(({ at: { x, z } }) => heights.at(x, z)) }) }
  /**
   * Patches of other colors on the ground: [[name of a color, share], …], as the biotope wants them (.floor() in ../lib/biotope.js), or null. The ground is laid before anything grows on it, so nobody knows yet where trees stand.
   * Their shade is guessed, in patches of the same size. away: 1 where the ground is only seen from more than 60 meters away. No small plants are drawn there, so it can carry their colors.
   */
  floor = (x, z, y, w, away = 0) => {
    const rules = FLOORS[landOf(x, z, w)]; if (!rules.length || y < -.4) return null
    const say = (size = 8, own = 0) => noise(x / size + own * 17.3 + 40, z / size + own * 9.1 + 40), facts = { at: { x, z }, noise: say, shade: ease(.3, .7, say(15, 5)), trunk: 14 * say(9, 6), foot: 99, rim: 99, wall: 99, water: 4 * Math.max(0, y), deep: -y, high: y, way: w.far, slope: 0, lee: 0, thick: 1, meters: w.meters, aside: -w.side * w.far, away }, out = []; let sum = 0
    for (const [name, rule] of rules) { const v = Math.min(1, Math.max(0, typeof rule === 'function' ? rule(facts) : rule)) || 0; if (v > .02) { out.push([name, v]); sum += v } }
    if (sum > 1) for (const o of out) o[1] /= sum; return out.length ? out : null
  }
  /** What stands in one square of the scenery: a function* with pauses, that returns [{ kind, palette, m, x, z, size, solid, reach }]. */
  *of(layer, i, j, side) {
    const per = SIDE / side, a = Math.floor(i / per), b = Math.floor(j / per), key = a + ',' + b; let s = this.squares.get(key); if (!s) this.squares.set(key, s = { a, b, run: this.square(a, b), cells: new Map(), to: -1 })
    while (s.to < LAST[layer]) { const { done, value } = s.run.next(); if (done) { s.to = Infinity; s.run = null } else if (value) { this.take(s, value); s.to = value.order } yield }
    return s.cells.get(layer + ',' + i + ',' + j) ?? NONE
  }
  *square(a, b) {
    const box = [a * SIDE, b * SIDE, (a + 1) * SIDE, (b + 1) * SIDE], [x0, z0, x1, z1] = [box[0] - MARGIN, box[1] - MARGIN, box[2] + MARGIN, box[3] + MARGIN], N = Heights.SIDE, near = (x, z, r) => x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1
    for (let j = Math.floor(z0 / N); j * N <= z1; j++) for (let i = Math.floor(x0 / N); i * N <= x1; i++) yield* this.heights.fill(i, j)
    const marks = this.marks.filter(m => near(...m.at, 150)), windows = [...marks.flatMap(m => this.windows(m, near)), { shuts: (x, y, z, top, crown, size) => size !== 'cover' && top - y > Math.min(limit(x, z), openAt(x, z, size === 'giant' ? 0 : .5 * crown)) }], keep = this.rooms.filter(([x, z, r]) => near(x, z, r + 8)); yield
    yield* squareOf(ALL, this.land, {
      box, margin: MARGIN, seed: this.seed, keep, windows, wide: 1,
      measure: (x, z) => { const w = toWay(x, z); return [w.far, 1.2, w.meters, -w.side * w.far, grove(x, z)] },
      where: s => { const w = toWay(s.at.x, s.at.z), id = landOf(s.at.x, s.at.z, w); return BIOTOPES[id] ? IDS.indexOf(id) : -1 },
      // Thick and open are felt near the way. Farther away than thirty meters, it is always thick. Where somebody has composed the land, it is thick in the groups, and thinner between them.
      rhythm: s => { if (composedAt(s.second)) return .3 + .7 * s.group; const v = Math.max(.15, .3 + .7 * beat(s.second)) * (1 - .8 * opening(s.second, marks)); return v + (1 - v) * ease(18, 32, s.way) * .85 },
    })
  }
  /** Views to a landmark, from three places before it. Nothing that grows there rises above the line from the eye to a little over its foot. */
  windows({ meters, at: [tx, tz], radius }, near) {
    const ty = Math.max(0, this.heights.at(tx, tz)) + .35 * radius
    return [92, 58, 30].flatMap(back => {
      const m = meters - back; if (m < 0) return []; const { x: ex, z: ez } = wayAt(m), D = Math.hypot(tx - ex, tz - ez); if (!near((ex + tx) / 2, (ez + tz) / 2, D / 2)) return []
      const ey = Math.max(0, this.heights.at(ex, ez)) + 1.65, u = (tx - ex) / D, v = (tz - ez) / D
      return [{ shuts(x, y, z, top, crown, size) { if (size === 'cover') return false; const a = x - ex, b = z - ez, d = a * u + b * v; if (d < 1 || d > D) return false; return Math.abs(a * v - b * u) - .7 * crown < .3 + .8 * radius * d / D && top > ey + (ty - ey) * d / D - .15 } }]
    })
  }
  /** Sorts what has grown into the squares of the scenery. */
  take(s, { rows, forms, seeds, solids, reach, size }) {
    const layer = drawn(reach), side = { small: 16, middle: 32, large: 64 }[layer], x0 = s.a * SIDE, z0 = s.b * SIDE
    for (let i = 0; i < rows.length; i += STEP) {
      const x = rows[i], z = rows[i + 2]; if (x < x0 || z < z0 || x >= x0 + SIDE || z >= z0 + SIDE) continue
      const k = rows[i + 7], q = matrixOf(rows, i), key = layer + ',' + Math.floor(x / side) + ',' + Math.floor(z / side), list = s.cells.get(key) ?? []; if (!list.length) s.cells.set(key, list)
      list.push({ kind: nameOf(forms[k], seeds[k]), palette: paint(x, z), m: [q[0], q[4], q[8], q[12], q[1], q[5], q[9], q[13], q[2], q[6], q[10], q[14]], x, z, size: rows[i + 6], solid: ['giant', 'tree', 'rock'].includes(size) ? solids[k] * rows[i + 6] : 0, reach })
    }
  }
  /** Forgets squares that are far away. What stands there is in the scenery, or grows again in the same way. */
  forget(x, z, far) { for (const [key, { a, b }] of this.squares) if (Math.hypot((a + .5) * SIDE - x, (b + .5) * SIDE - z) > far) this.squares.delete(key) }
}
