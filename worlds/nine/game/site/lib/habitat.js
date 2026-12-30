// Habitat: what a plant finds where it grows, and what plants do to the place around them.
// Sunlight on a slope, the open sky between crowns, a forest in which every tree takes light from the others,
// and low plants that share the rain on a dry slope.
import { api, asks, field, reader, random, resolve, clamp, kindOf, stateOf, dot, unit, fail, arrangement, flat, nearest, hills, tileOf } from './core.js'
import { sampled } from './terrain.js'
import { hit } from './ground.js'

const DEGREE = Math.PI / 180
const fieldOf = f => field.from({ f })

// ---------------------------------------------------------------- the sun

// #region sunpath
// The way of the sun over a day. It rises on one side, stands highest at noon in the direction turn, and sets
// on the other side. share runs from 0 at sunrise to 1 at sunset. The result is a direction with a length of 1.
export const sunAt = (share, { turn = 180, height = 50 } = {}) => {
  const a = turn * DEGREE, h = height * DEGREE, noon = [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)]
  const side = [Math.cos(a), 0, Math.sin(a)], q = Math.PI * share
  return noon.map((v, i) => v * Math.sin(q) + side[i] * Math.cos(q))
}
// #endregion

// #region sunlight
// How much sun does a piece of ground get in a day? Nine times from morning to evening, take the direction of the sun.
// If a hill stands in between, this hour gives nothing. Otherwise it gives the dot product of two directions:
// the way to the sun, and the way the ground faces. Level ground without a shadow gets 1 for the whole day.
const HOURS = [.1, .2, .3, .4, .5, .6, .7, .8, .9]
function dayOn(floor, x, z, { turn, height, reach, top }) {
  const e = .1, east = (floor(x + e, z) - floor(x - e, z)) / (2 * e), south = (floor(x, z + e) - floor(x, z - e)) / (2 * e)
  const facing = unit([-east, 1, -south]), from = [x, floor(x, z) + .05, z]
  let got = 0, level = 0
  for (const share of HOURS) {
    const sun = sunAt(share, { turn, height })
    level += sun[1]                                            // what level ground gets: its direction is [0, 1, 0]
    const light = dot(sun, facing)
    const far = Math.min(reach, (top - from[1]) / sun[1])      // above the highest point of the land, nothing stands in the way
    if (light > 0 && !hit(floor, from, sun, { step: .5, grow: .08, reach: far, halvings: 0 })) got += light
  }
  return got / level
}
// #endregion
export const sunlight = asks('sunlight', { turn: 180, height: 50, reach: 30, size: null, cells: 72 }, (land, how) => {
  const s = kindOf(land) === 'terrain' ? stateOf(land) : null, size = how.size ?? s?.size ?? 40, at = s?.at ?? [0, 0], n = how.cells + 1, floor = reader(land)
  const everywhere = f => Float32Array.from({ length: n * n }, (_, q) => f(at[0] + ((q % n) / how.cells - .5) * size, at[1] + (Math.floor(q / n) / how.cells - .5) * size))
  let grid = null                                              // worked out once, on a grid of points, when somebody asks
  const work = () => { const top = everywhere(floor).reduce((a, b) => Math.max(a, b)); return sampled(everywhere((x, z) => dayOn(floor, x, z, { ...how, top })), { side: size, at }).at }
  return fieldOf((x, z) => (grid ??= work())(x, z))
})

// ---------------------------------------------------------------- the sky between the crowns

// #region look
// Look up from a point: straight up, and leaning to eight sides, half a meter sideways for each meter up.
// Every crown on the way takes four fifths of the light. What is left, on average over the nine looks, is the
// light of this point. east and south say to which side the looks are freer. own is a crown that is not counted.
export const LOOKS = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [.5 * Math.sin(k * 45 * DEGREE), .5 * Math.cos(k * 45 * DEGREE)])]
const THROUGH = .2
function look(crowns, x, y, z, own) {
  const above = crowns.near(x, y, z)                           // the crowns that a look from here can meet
  let light = 0, east = 0, south = 0
  for (const [a, b] of LOOKS) {
    let left = 1
    for (let i = 0; i < above.length; i++) {
      const c = above[i], up = c.top - y                       // how far above us this crown is
      const dx = x + a * up - c.x, dz = z + b * up - c.z       // from its middle to the point where the look meets its height
      if (dx * dx + dz * dz < c.radius * c.radius && c.id !== own) left *= THROUGH
    }
    light += left; east += 2 * a * left; south += 2 * b * left
  }
  return { light: light / LOOKS.length, east: east / LOOKS.length, south: south / LOOKS.length }
}
// #endregion

// Crowns, sorted so that a look finds those that matter quickly: by height into layers, and each layer into square cells.
// No crown of a layer can be met by a look from farther away than the reach of the layer.
function roofs(list) {
  const layers = new Map(), found = []
  for (const c of list) {
    const k = Math.ceil(Math.log2(Math.max(1, c.top - c.foot))), l = layers.get(k) ?? layers.set(k, { reach: 0, all: [], cells: null }).get(k)
    l.reach = Math.max(l.reach, .6 * 2 ** k + c.radius); l.all.push(c)
  }
  for (const l of layers.values()) if (l.all.length > 40) { l.cells = new Map(); for (const c of l.all) { const k = Math.floor(c.x / l.reach) * 4096 + Math.floor(c.z / l.reach), at = l.cells.get(k); at ? at.push(c) : l.cells.set(k, [c]) } }
  const some = [...layers.values()]
  const visit = (from, x, y, z) => { for (let i = 0; i < from.length; i++) { const c = from[i], up = c.top - y, far = .5 * up + c.radius, dx = c.x - x, dz = c.z - z; if (up > 0 && dx < far && dx > -far && dz < far && dz > -far) found.push(c) } }
  return {
    list,
    near(x, y, z) {
      found.length = 0
      for (const { reach, all, cells } of some) {
        if (!cells) { visit(all, x, y, z); continue }
        const i = Math.floor(x / reach), j = Math.floor(z / reach)
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cell = cells.get((i + a) * 4096 + j + b); if (cell) visit(cell, x, y, z) }
      }
      return found
    },
  }
}
// The light that is left under a list of round roofs, as a field that also depends on the height.
export const skylight = asks('skylight', { floor: 0 }, (list, { floor }) => {
  if (!Array.isArray(list)) fail('E195', `skylight() takes a list of crowns, not ${kindOf(list) === 'object' ? 'one of them' : `a ${kindOf(list)}`}`, 'For example skylight([{ at: [0, 6, 0], radius: 3 }]).')
  const f = reader(floor), crowns = roofs(list.map((c, i) => { if (!Array.isArray(c?.at) || !(c.radius > 0)) fail('E195', `crown ${i} of skylight() needs at: [x, y, z] and a radius`, 'For example { at: [0, 6, 0], radius: 3 }.'); return { id: i, x: c.at[0], top: c.at[1], z: c.at[2], radius: c.radius, foot: f(c.at[0], c.at[2]) } }))
  return fieldOf((x, z, y) => look(crowns, x, y ?? f(x, z) + .1, z).light)
})

// ---------------------------------------------------------------- a forest

const FOREST = { seeds: 400, later: 12, side: 40, seed: 1 }
const point = (s, x, z) => new Proxy({ x, z }, { get(at, name) {
  if (name in at || typeof name === 'symbol') return at[name]
  const f = s.about[name]
  if (f === undefined) { const names = ['x', 'z', ...Object.keys(s.about)], near = nearest(name, names); fail('E112', `a lambda of forest() reads at.${name}, but no field has that name`, near ? `Did you mean at.${near}?` : names.length > 2 ? `It has ${names.map(n => 'at.' + n).join(' ')}` : 'Give the forest some land first, with .in(land).') }
  return at[name] = reader(f)(x, z)
} })

// #region sow
// The seeds of one year. Each has an address, so another number of seeds does not disturb the others.
// A seed that falls where .where() does not allow it is lost.
function sow(s, year, n) {
  const seeds = []
  for (let i = 0; i < n; i++) {
    const id = `${year}-${i}`, rng = random(`${s.seed}/${id}`), x = rng(-.5, .5) * s.side, z = rng(-.5, .5) * s.side, at = point(s, x, z)
    if (s.only && !resolve(s.only, { at, rng })) continue
    const good = s.good ? clamp(resolve(s.good, { at, rng })) : 1, foot = s.floor(x, z)
    seeds.push({ id, x, z, foot, good, pace: rng(.7, .95), born: year, age: 0, height: .4, crown: .12, bare: .1, light: 1, lean: [0, 0], hunger: 0 })
  }
  return seeds
}
// #endregion

// #region year
// One year of one tree. It looks up from the top of its crown and reads the forest as it was last year.
// Below 0.3 of the light it goes hungry, and after five hungry years it dies. What it gets beyond that makes it grow,
// and a year adds less the taller it is, because water has to be lifted to every leaf. 32 meters is the end.
const NEED = .3, TALLEST = 32
function grown(s, tree, crowns, year) {
  const { light, east, south } = look(crowns, tree.x + tree.lean[0], tree.foot + tree.height, tree.z + tree.lean[1], tree.id)
  const spare = light * tree.good - NEED
  const hunger = spare < 0 ? tree.hunger + 1 : 0
  if (hunger > 5) return null
  const more = Math.max(0, tree.pace * spare * (1 - tree.height / TALLEST)), height = tree.height + more
  const crown = tree.crown + .3 * more * light                 // in the shade it grows up rather than out
  // The crown moves a little to the side where the light comes from, and never farther than a third of the height.
  const step = .15 * Math.min(1, height / 8)
  let lean = [tree.lean[0] + step * east, tree.lean[1] + step * south]
  const off = Math.hypot(...lean) / (height / 3)
  if (off > 1) lean = lean.map(v => v / off)
  // The lowest branches look up as well, every fourth year. Where they get less than half of the light, they fall, and never come back.
  const dark = (year - tree.born) % 4 === 0 && look(crowns, tree.x, tree.foot + tree.bare * height, tree.z, tree.id).light < .5
  const bare = dark ? Math.min(.7, tree.bare + .08) : tree.bare
  return { ...tree, age: year - tree.born, light, height, crown, lean, bare, hunger }
}
// #endregion

const crownsOf = trees => roofs(trees.map(t => ({ id: t.id, x: t.x + t.lean[0], z: t.z + t.lean[1], top: t.foot + t.height, foot: t.foot, radius: t.crown })))
// One year of the whole forest. A state is never changed, so a slider can go back to any year.
function next(s, { year, trees, fallen }) {
  const crowns = crownsOf(trees), now = year + 1, alive = [], logs = [...fallen]
  const cuts = s.cuts.filter(c => c.year === now)
  for (const tree of trees) {
    const t = grown(s, tree, crowns, now)
    if (!t) continue
    if (cuts.some(c => Math.hypot(t.x - c.at[0], t.z - c.at[1]) < c.radius)) continue
    // Now and then a storm takes one of the tall ones.
    const luck = s.storm && t.height > 14 ? random(`${s.seed}/${t.id}/storm ${now}`) : null
    if (luck && luck() < s.storm) { logs.push({ ...t, died: now, turn: luck(360) }); continue }
    alive.push(t)
  }
  return { year: now, trees: [...alive, ...sow(s, now, s.later)], fallen: logs }
}
const history = s => {
  const all = s.sim.years ??= [{ year: 0, trees: sow(s, 0, s.seeds), fallen: [] }]
  while (all.length <= s.years) all.push(next(s, all.at(-1)))
  return all
}
const now = s => history(s)[s.years]
const lifeOf = (s, t) => ({ id: t.id, age: s.years - t.born, height: t.height, crown: t.crown, light: t.light, bare: t.bare, lean: t.lean })
const again = change => ({ ...change, sim: {} })
// One spot for every tree. In a tile there are only the trees that stand on it, measured from its middle, so that every tree is made once.
const here = (c, trees, more) => {
  const tile = tileOf(c), [X, Z, half] = tile ? [tile.x, tile.z, tile.side / 2] : [0, 0, Infinity]
  return trees.filter(t => t.x >= X - half && t.x < X + half && t.z >= Z - half && t.z < Z + half).map(t => { const { turn, life } = more(t); return { ...flat(t.x - X, t.z - Z, turn), id: t.id, life } })
}
const aboutLand = land => {
  const kind = kindOf(land)
  if (kind === 'terrain') return { y: land.height, flow: land.flow, damp: land.damp, soil: land.soil, slope: land.slope }
  if (kind === 'ground') return { y: land.floor, slope: land.slope }
  if (kind === 'field') return { y: land, slope: land.slope }
  if (kind === 'object') return Object.fromEntries(Object.entries(land).map(([k, v]) => [k, kindOf(v) === 'terrain' ? v.height : v]))
  fail('E140', `.in() takes a terrain, a field, or a set of fields, not a ${kind}`, 'For example .in(land).')
}
const lambda = (who, value, example) => { if (!['function', 'field', 'number'].includes(kindOf(value))) fail('E146', `${who} takes a lambda or a field, not a ${kindOf(value)}`, `For example ${example}.`); return value }

const made = api('forest', {
  start: o => ({ ...o, years: 60, about: {}, floor: () => 0, only: null, good: null, storm: 0, cuts: [], sim: {} }),
  methods: {
    in:     (s, land) => { const about = { ...s.about, ...aboutLand(land) }; return again({ about, floor: about.y ? reader(about.y) : s.floor }) },
    fields: (s, list) => again({ about: { ...s.about, ...list } }),
    where:  (s, only) => again({ only: lambda('where()', only, '.where(({ at }) => at.flow < 0.6)') }),
    thrive: (s, good) => again({ good: lambda('thrive()', good, '.thrive(({ at }) => at.damp)') }),
    storm:  (s, chance) => again({ storm: chance }),
    cut:    (s, at, radius, year) => again({ cuts: [...s.cuts, { at, radius, year }] }),
    years:  (s, n) => { if (kindOf(n) !== 'number' || n !== n) fail('E197', `years() takes a number of years, not a ${kindOf(n) === 'param' ? 'slider' : kindOf(n)}`, "A slider has its value inside a lambda: .emit(({ p }) => part('woods').emit(tree, woods.years(p.years).trees))."); return { years: Math.max(0, Math.round(n)) } },
  },
  gives: {
    trees:  s => arrangement('forest', c => here(c, now(s).trees, t => ({ turn: random(`${s.seed}/${t.id}/turn`)(360), life: lifeOf(s, t) }))),
    fallen: s => arrangement('fallen', c => here(c, now(s).fallen, t => ({ turn: t.turn, life: { ...lifeOf(s, t), age: t.died - t.born, since: s.years - t.died } }))),
    light:  s => { let crowns = null, year = -1; return fieldOf((x, z, y, who) => { if (year !== s.years) { year = s.years; crowns = crownsOf(now(s).trees) } return look(crowns, x, y ?? s.floor(x, z) + .1, z, who?.id).light }) },
    list:   s => now(s).trees.map(t => ({ ...lifeOf(s, t), x: t.x, z: t.z })),
    past:   s => year => history({ ...s, years: Math.max(s.years, year) })[year],
  },
  docs: {
    fields: 'More fields that the lambdas can read by name, such as .fields({ sun })',
    $: 'A forest that makes itself: seeds fall, all of them grow year by year, and each tree takes light from the others', in: 'The land that the lambdas can read, as at.y, at.flow, at.damp and at.slope',
    where: 'Seeds sprout only where this is true', thrive: 'How well a tree does here, from 0 to 1. The light that it gets counts by this share', storm: 'The chance, for every tree above 14 meters and every year, that a storm takes it',
    cut: 'cut([x, z], radius, year): take all trees within this circle away in this year', years: 'How long the forest has been growing', trees: 'The living trees, as an arrangement. Each copy knows its life: age, height, crown, light, bare and lean. In a tile, only the trees that stand on it',
    fallen: 'The trees that a storm took, as an arrangement. life.since says how many years ago', light: 'The share of the sky that is open, from 0 to 1, as a field. It depends on the height as well', list: 'The living trees, as data', past: 'past(year): the whole state in an earlier year',
  },
})
export const forest = Object.assign(asks('forest', FOREST, o => made(o)), {})

// ---------------------------------------------------------------- low plants that share the rain

// #region shower
// One year on a dry slope. A shower falls on every cell. In bare ground a tenth of the water sinks in, because the sun has
// baked it hard. Where plants stand, roots keep it open, and up to four fifths sink in. The rest runs to the lower
// neighbors. order lists the cells from the highest to the lowest, so that water from above has always arrived already.
function shower({ n, order, lower, share, count, cover, water, next }, rain) {
  water.fill(rain)
  for (const q of order) {
    const sinks = water[q] * (.1 + .7 * cover[q]), runs = water[q] - sinks
    for (let k = 8 * q; k < 8 * q + count[q]; k++) water[lower[k]] += runs * share[k]
    // Plants grow by the water that sinks in, where some stand already and where there is room for more. A tenth dies.
    const more = .06 * sinks * cover[q] * (1 - cover[q]), die = .1 * cover[q]
    // Seeds reach the four cells beside it. And a few blow in from far away, so that nothing is lost for ever.
    const around = (cover[q - 1] + cover[q + 1] + cover[q - n] + cover[q + n]) / 4 - cover[q]
    next[q] = clamp(cover[q] + more - die + .16 * around, .004, 1)
  }
  cover.set(next)
}
// #endregion
const showers = new WeakMap()
export const scrub = asks('scrub', { rain: 1.8, years: 300, seed: 1, size: null, cells: 120 }, (land, { rain, years, seed, size: wide, cells }) => {
  const key = kindOf(land) === 'terrain' || kindOf(land) === 'field' || kindOf(land) === 'ground' ? stateOf(land) : null
  const s = kindOf(land) === 'terrain' ? key : null, size = wide ?? s?.size ?? 40, at = s?.at ?? [0, 0], height = reader(land), n = cells + 1
  let read = null
  const work = () => {
    const mine = showers.get(key ?? height) ?? showers.set(key ?? height, new Map()).get(key ?? height), id = [rain, seed, size, cells, ...at].join(), known = mine.get(id) ?? mine.set(id, { years: 0, b: null, states: new Map() }).get(id)
    if (!known.b) {
      const h = Float64Array.from({ length: n * n }, (_, q) => height(at[0] + (q % n / cells - .5) * size, at[1] + (Math.floor(q / n) / cells - .5) * size)), rng = random(`scrub ${seed}`)
      const order = [], lower = new Int32Array(8 * n * n), share = new Float64Array(8 * n * n), count = new Uint8Array(n * n), around = [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1], far = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142]
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; order.push(q); let sum = 0; around.forEach((d, k) => { const slope = (h[q] - h[q + d]) / far[k]; if (slope > 0) { lower[8 * q + count[q]] = q + d; sum += share[8 * q + count[q]++] = slope * slope } }); for (let k = 8 * q; k < 8 * q + count[q]; k++) share[k] /= sum }
      order.sort((a, b) => h[b] - h[a])
      known.b = { n, order, lower, share, count, cover: Float64Array.from({ length: n * n }, () => .5 * rng()), water: new Float64Array(n * n), next: new Float64Array(n * n) }; known.states.set(0, known.b.cover.slice())
    }
    const goal = Math.max(0, Math.round(years)); let from = 0; for (const y of known.states.keys()) if (y <= goal && y > from) from = y
    if (from !== goal) { known.b.cover.set(known.states.get(from)); for (let y = from + 1; y <= goal; y++) { shower(known.b, rain); if (y % 20 === 0 || y === goal) known.states.set(y, known.b.cover.slice()) } }
    return sampled(Float32Array.from(known.states.get(goal)), { side: size, at }).at
  }
  return fieldOf((x, z) => (read ??= work())(x, z))
})
