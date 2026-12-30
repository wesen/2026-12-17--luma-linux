// What grows where along the whole way. Every part of it has a biotope: a list of layers, from giants down to moss (../lib/biotope.js, chapter 9 of the book).
// The large ones take their room first. The small ones seek them, or fill what is left: mushrooms at the foot of old trees, ferns on ledges, reeds with their feet in the water.
// Three things are composed and do not follow from the biotope: how thick it is along the way (beat), what one can see from where (views), and the rooms of the landmarks, in which nothing grows.
import { STEP, biotope, formsFor, matrixOf, rulesIn, squareOf } from '../lib/biotope.js'
import { biotopes as book } from '../lib/biotopes.js'
import { ease, field, noise, stateOf } from '../lib/core.js'
import { kit, flora } from '../lib/reverie.js'
import { CHAPTERS, Heights, composedAt, landsAt, paintAt, thickAt, toWay, wallEdge, wallField, wayAt } from './valley.js'
import { grove, limit, openAt } from './planting.js'
import { COMPOSED } from './compose.js'
import { places } from './places/index.js'

const by = (far, reach) => ease(reach, 0, far)                // 1 right at it, and 0 so many meters away
const elder = kit.elder({ height: 20, leaves: 5 }), giantLeaf = kit.broadleaf({ height: 1.35 }), cup = kit.cupflower({ height: .75 }), grass = kit.grass({ length: .62 })
/** Small things that somebody finds beside the trail, one every thirty steps or so. Each part of the way has its own. */
const finds = (...who) => [who, { apart: 30, dense: ({ way }) => way > 2.4 && way < 9 ? .95 : 0, size: [.9, 1.25], lean: .15, thick: 0, clear: .8, reach: 90, variants: who.length, triangles: 5000, name: 'find' }]
// Leaves as large as somebody who walks by, right beside the trail. One looks past them, so what is behind them seems far away.
const front = (more = {}) => [giantLeaf, { apart: 2.1, size: [.9, 1.8], patches: 9, share: .38, clear: .1, name: 'giant leaf', ...more }]

/** Everything that the file of a part may ask for in `plants`. book: the biotopes of the book. by(far, reach): 1 right at something, and 0 so many meters away. ease(a, b, x): from 0 at a to 1 at b. elder, giantLeaf, cup and grass are models that several parts share. */
const WORDS = { book, biotope, kit, flora, by, ease, front, finds, elder, giantLeaf, cup, grass }
/** What grows in each part of the way, by its id. It stands in places/. A part without plants keeps the rows of cast.js. */
// A land with walls has no rock faces for plants: what grows on them would stand out of the dry stone. What hangs over a rim (.hanging()) comes to the front of the wall, see take(). The steps keep everything else.
const noWall = b => { const gone = stateOf(b).layers.filter(l => l.on === 'wall' || l.on === 'rim' && l.size !== 'hanging').map(l => l.name); return gone.length ? b.without(...gone) : b }
export const BIOTOPES = Object.fromEntries(Object.entries(places).filter(([, p]) => p.plants).map(([id, p]) => { const b = p.plants(WORDS); return [id, COMPOSED[id]?.walls ? noWall(b) : b] }))
/** What some models need in this walk, by the name of the model. A part can add to it (`dress`). soft: many thin blades, whose ink fades from ten meters on. swap: other colors. floats: it only exists on water. */
const DRESS = { oats: { soft: true, swap: { stain: 'wood', lawn: 'straw' } }, feathergrass: { soft: true }, reedbed: { soft: true }, grass: { soft: true }, lily: { floats: true }, ...Object.assign({}, ...Object.values(places).map(p => p.dress ?? {})) }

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

/** Which line of which file has let this plant grow? order: the number that every copy carries. { name, kind, part }, and part is the id of the chapter, or null. For studio/what.mjs. */
export const layerOf = order => { const r = RULES.find(r => r.order === order); return r ? { name: r.name, kind: r.size, part: IDS[r.region] } : null }

// Every form of every plant gets a name, for the kinds of the scenery. The same plant in two biotopes has the same forms, so it has one name.
const NAMED = new Map(), nameOf = (part, seed) => NAMED.get(part)?.get(seed)
/** What the scenery has to know about everything that grows here: { name: kind }, in the form of KINDS in cast.js. */
export function kinds() {
  const all = {}
  for (const l of RULES) for (const f of formsFor(l.who, l.variants)) {
    const known = nameOf(f.part, f.seed); if (known) { if (!all[known].lands.includes(IDS[l.region])) all[known].lands.push(IDS[l.region]); continue }
    const s = stateOf(f.part), called = s.alias ?? s.name, name = `${called} ${Object.keys(all).length}`; if (!NAMED.has(f.part)) NAMED.set(f.part, new Map()); NAMED.get(f.part).set(f.seed, name)
    all[name] = { called, ...DRESS[called], lands: [IDS[l.region]], layer: drawn(l.reach), variants: 1, seeds: [f.seed], most: l.triangles ? [l.triangles, l.triangles / 3, l.triangles / 9].map((n, i) => Math.round(Math.max(n, FORMS[l.size][i] * .6))) : FORMS[l.size], shadow: l.shadow ?? !['cover', 'herb'].includes(l.size), make: (i, d, less = { d, q: 1 }) => f.part.detail ? f.part.detail((less.d >= 1 ? 1 : less.d >= .3 ? .6 : .3) * less.q) : f.part }
  }
  return all
}

const GROWS = Object.values(COMPOSED).flatMap(c => c.grows ? [c.grows] : [])      // where somebody has said what grows (places/)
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
      rhythm: s => { if (composedAt(s.second)) { const k = thickAt(s.second); return k + (1 - k) * s.group } const v = Math.max(.15, .3 + .7 * beat(s.second)) * (1 - .8 * opening(s.second, marks)); return v + (1 - v) * ease(18, 32, s.way) * .85 },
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
  take(s, { rows, forms, seeds, solids, reach, size, order }) {
    const hangs = size === 'hanging' && RULES.find(r => r.order === order)?.on === 'rim'
    const layer = drawn(reach), side = { small: 16, middle: 32, large: 64 }[layer], x0 = s.a * SIDE, z0 = s.b * SIDE
    for (let i = 0; i < rows.length; i += STEP) {
      // Over a wall of dry stone it hangs straight down, in front of the top stones
      if (hangs && wallField(rows[i], rows[i + 2])) { const q = wallEdge(rows[i], rows[i + 2]); if (!q) continue; rows[i] = q[0]; rows[i + 1] = q[1]; rows[i + 2] = q[2]; rows[i + 3] = q[3] + .3 * (rows[i + 3] - q[3]); rows[i + 4] = -.06 * Math.sin(q[3]); rows[i + 5] = -.06 * Math.cos(q[3]) }
      const x = rows[i], z = rows[i + 2]; if (x < x0 || z < z0 || x >= x0 + SIDE || z >= z0 + SIDE) continue
      const k = rows[i + 7], q = matrixOf(rows, i), key = layer + ',' + Math.floor(x / side) + ',' + Math.floor(z / side), list = s.cells.get(key) ?? []; if (!list.length) s.cells.set(key, list)
      list.push({ kind: nameOf(forms[k], seeds[k]), palette: paint(x, z), m: [q[0], q[4], q[8], q[12], q[1], q[5], q[9], q[13], q[2], q[6], q[10], q[14]], x, z, size: rows[i + 6], solid: ['giant', 'tree', 'rock'].includes(size) ? solids[k] * rows[i + 6] : 0, reach, order })
    }
  }
  /** Forgets squares that are far away. What stands there is in the scenery, or grows again in the same way. */
  forget(x, z, far) { for (const [key, { a, b }] of this.squares) if (Math.hypot((a + .5) * SIDE - x, (b + .5) * SIDE - z) > far) this.squares.delete(key) }
}
