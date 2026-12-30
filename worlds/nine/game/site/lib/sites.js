// Sites: points spread over a plane that has no edge, with territories and paths between them.
// No list of all sites exists. Every answer follows from the position that is asked about,
// and what is remembered here could be thrown away and worked out again.
import { api, asks, field, reader, resolve, random, clamp, kindOf, stateOf, nearest as closest, fail, arrangement, flat, tileOf } from './core.js'

const key = (i, j) => (i + 1048576) * 2097152 + (j + 1048576)
const fieldOf = f => field.from({ f })
const lookup = (map, k, make, most = 20000) => { let v = map.get(k); if (v === undefined) { if (map.size > most) map.clear(); map.set(k, v = make()) } return v }
const memory = () => ({ first: new Map(), kept: new Map(), links: new Map(), paths: new Map(), near: new Map(), rivals: new Map(), turns: new Map() })

// ---------------------------------------------------------------- what a lambda can read about a point

// A terrain gives flow, soil and slope. A plain field gives slope. The height is at.y, as everywhere.
const surroundings = land => {
  const kind = kindOf(land)
  if (kind === 'terrain') return { y: land.height, flow: land.flow, damp: land.damp, soil: land.soil, slope: land.slope }
  if (kind === 'field') return { y: land, slope: land.slope }
  if (kind === 'ground') return { y: land.floor, slope: land.slope }
  if (kind === 'object') return Object.fromEntries(Object.entries(land).map(([k, v]) => [k, kindOf(v) === 'terrain' ? v.height : v]))
  fail('E140', `.in() takes a terrain, a field, or a set of fields, not a ${kind}`, 'For example .in(land).')
}
const reading = (s, x, z, who) => new Proxy({ x, z }, { get(at, name) {
  if (name in at || typeof name === 'symbol') return at[name]
  const f = s.about[name]
  if (f === undefined) { const names = ['x', 'z', ...Object.keys(s.about)], near = closest(name, names); fail('E112', `${who} reads at.${name}, but no field has that name`, near ? `Did you mean at.${near}?` : names.length > 2 ? `It has ${names.map(n => 'at.' + n).join(' ')}` : 'Give the sites some land first, with .in(land).') }
  return at[name] = reader(f)(x, z)
} })
// A lambda of this file knows about a point, and nothing about copies.
const about = (who, given) => new Proxy(given, { get(c, name) {
  if (name in c || typeof name === 'symbol') return c[name]
  fail('E114', `${who} has no ${String(name)} for its lambda`, `It gives ${Object.keys(given).join(' and ')}.`)
} })
const rule = (who, value, example) => { if (!['function', 'field'].includes(kindOf(value))) fail('E146', `${who} takes a lambda or a field, not a ${kindOf(value)}`, `For example ${example}.`); return value }
const number = (who, value, least = 0) => {
  if (kindOf(value) === 'param') fail('E147', `${who} takes a number, not a param`, `Read the slider in a lambda that returns a part: ({ p }) => part('homes').emit(…), with p.${stateOf(value).name} as the number.`)
  if (typeof value !== 'number' || !(value >= least)) fail('E145', `${who} takes a number${least > 0 ? ' above 0' : ''}, not ${kindOf(value) === 'number' ? value : `a ${kindOf(value)}`}`, least > 0 ? 'It is a length in meters.' : '')
  return value
}
const spotOf = (who, at) => { if (!Array.isArray(at) || at.length < 2 || !at.every(Number.isFinite)) fail('E149', `${who} takes a point as [x, z]`, 'For example [12, -5].'); return at }

// ---------------------------------------------------------------- one candidate for each cell

// #region candidate
// The points that cell i, j tries. Everything about them follows from the address of the cell.
// s holds the settings of the sites. s.only is the lambda of .where, and s.score the lambda of .prefer.
function tries(s, i, j) {
  const rng = random(`${s.seed}/${i},${j}`)
  return Array.from({ length: s.score ? s.tries : 1 }, () => {
    const x = (i + .5 + s.loose * (rng() - .5)) * s.spacing
    const z = (j + .5 + s.loose * (rng() - .5)) * s.spacing
    const luck = rng(), given = about('sites()', { at: reading(s, x, z, 'sites()') })      // what the lambdas may read
    const allowed = !s.only || !!resolve(s.only, given)
    const score = allowed && s.score ? resolve(s.score, given) : luck
    return { x, z, i, j, luck, score, allowed, id: `${i},${j}` }
  })
}
// The best of them is the candidate of the cell. If none is allowed, the cell stays empty.
const candidate = (s, i, j) => tries(s, i, j)
  .reduce((best, t) => t.allowed && (!best || t.score > best.score) ? t : best, null)
// #endregion

const first = (s, i, j) => lookup(s.known.first, key(i, j), () => candidate(s, i, j))

// #region rivals
// Which of two rivals wins? The better score, and between equals the one with more luck.
const beats = (a, b) => a.score !== b.score ? a.score > b.score : a.luck > b.luck

// A candidate stays if it beats every rival that is too close. first(s, i, j) is the candidate of a cell.
// The rule reads only the neighborhood, so the order of asking does not matter.
function stays(s, a) {
  const reach = Math.ceil(s.apart / s.spacing)
  for (let j = a.j - reach; j <= a.j + reach; j++) for (let i = a.i - reach; i <= a.i + reach; i++) {
    const b = first(s, i, j)
    if (b && b !== a && Math.hypot(a.x - b.x, a.z - b.z) < s.apart && beats(b, a)) return false
  }
  return true
}
// #endregion

// The site of a cell, or null if its candidate had to go.
const siteOf = (s, i, j) => lookup(s.known.kept, key(i, j), () => { const a = first(s, i, j); return a && (!s.apart || stays(s, a)) ? a : null })

// ---------------------------------------------------------------- nearest, second nearest, borders

// #region nearest
// The sites around a point, nearest first. Look at the cell of the point, then at one ring of cells
// after another, until nothing in the cells that are left could be nearer than what is wanted.
// In an empty country the search gives up after 40 rings.
function around(s, x, z, enough, most = 40) {
  const size = s.spacing, i = Math.floor(x / size), j = Math.floor(z / size), found = []
  const edge = Math.min(x - i * size, (i + 1) * size - x, z - j * size, (j + 1) * size - z)
  for (let ring = 0; ring < most; ring++) {
    for (let v = -ring; v <= ring; v++) for (let u = -ring; u <= ring; u++) {
      if (Math.max(Math.abs(u), Math.abs(v)) !== ring) continue          // only the outermost cells are new
      const a = siteOf(s, i + u, j + v)
      if (a) found.push({ site: a, far: Math.hypot(a.x - x, a.z - z) })
    }
    found.sort((p, q) => p.far - q.far)
    const free = edge + ring * size + (1 - s.loose) / 2 * size            // no cell further out holds anything closer than this
    if (enough(found, free)) break
  }
  return found
}
const nearest = (s, x, z, n = 1) => around(s, x, z, (found, free) => found.length >= n && found[n - 1].far <= free).slice(0, n)
// #endregion

// #region border
// How far is it to the edge of this territory? The border towards another site is the line halfway between the two.
function toBorder(s, x, z) {
  let best = Infinity
  around(s, x, z, (found, free) => {
    const [a, ...others] = found
    if (!a) return false
    best = Infinity
    for (const b of others) {
      const long = Math.hypot(a.site.x - b.site.x, a.site.z - b.site.z)
      best = Math.min(best, (b.far ** 2 - a.far ** 2) / (2 * long))
    }
    return best <= (free - a.far) / 2            // sites further out cannot bring a border closer than this
  })
  return best
}
// #endregion

// The same distance, found faster when many points are asked. For each small square of land, only the sites are kept
// that can matter somewhere inside it: those that may be the nearest, and those that may own the other side of the nearest edge.
function quickBorder(s, x, z) {
  const side = s.spacing / 6, i = Math.floor(x / side), j = Math.floor(z / side)
  const rivals = lookup(s.known.rivals, key(i, j), () => {
    const cx = (i + .5) * side, cz = (j + .5) * side, reach = 2 * toBorder(s, cx, cz) + 4 * side * .7072
    return around(s, cx, cz, (found, free) => found.length > 1 && free > reach + found[0].far).filter((q, _, all) => q.far <= reach + all[0].far).map(q => q.site)
  })
  let a = null, least = Infinity, best = Infinity
  for (const b of rivals) { const far = Math.hypot(b.x - x, b.z - z); if (far < least) { least = far; a = b } }
  for (const b of rivals) if (b !== a) best = Math.min(best, (Math.hypot(b.x - x, b.z - z) ** 2 - least ** 2) / (2 * Math.hypot(a.x - b.x, a.z - b.z)))
  return best
}
// A field that is asked twice for the same point answers from memory the second time.
const twice = f => { let x0 = NaN, z0 = NaN, v = 0; return (x, z) => x === x0 && z === z0 ? v : (x0 = x, z0 = z, v = f(x, z)) }

// ---------------------------------------------------------------- paths

// #region segment
// How far is a point from the stretch between a and b, and how far along that stretch is the closest point?
export function toSegment(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az
  const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
  return { far: Math.hypot(x - ax - k * dx, z - az - k * dz), k }
}
// #endregion

// The n nearest sites of a site. The limit keeps the question local.
const partners = (s, a) => lookup(s.known.links, a.id, () => around(s, a.x, a.z, (found, free) => found[s.links]?.far <= free || free > s.longest, s.longest / s.spacing + 2)
  .filter(q => q.site !== a && q.far <= s.longest).slice(0, s.links).map(q => q.site))

// One path, as a list of points. Both ends must agree on it, so its address is made of both.
function pathBetween(s, a, b) {
  if (a.id > b.id) [a, b] = [b, a]
  const id = a.id + '|' + b.id
  return lookup(s.known.paths, id, () => {
    const rng = random(`${s.seed}/${id}`), from = gateOf(s, a), to = gateOf(s, b)
    let list
    if (s.cost) list = route(from, to, { cost: s.cost, about: s.about, cell: s.cell })
    else {
      const [x0, z0] = from, dx = to[0] - x0, dz = to[1] - z0, long = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(long / .8)), side = [-dz / long, dx / long], bow = rng(-1, 1) * s.bend, wiggle = rng(-.3, .3) * s.bend
      list = Array.from({ length: n + 1 }, (_, k) => { const u = k / n, off = bow * Math.sin(Math.PI * u) + wiggle * Math.sin(3 * Math.PI * u); return [x0 + dx * u + side[0] * off, z0 + dz * u + side[1] * off] })
    }
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, z] of list) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z) }
    return { id, from: a, to: b, list, box }
  }, 4000)
}

// Can the path between a and b come this near to a point? A search looks at a box around both ends, and a bent path leaves the straight line by a known amount.
const mayPass = (s, a, b, x, z, far) => {
  const wide = far + s.gate + (s.cost ? .3 * Math.hypot(a.x - b.x, a.z - b.z) + 5 * s.cell : 1.4 * s.bend + 1)
  return x > Math.min(a.x, b.x) - wide && x < Math.max(a.x, b.x) + wide && z > Math.min(a.z, b.z) - wide && z < Math.max(a.z, b.z) + wide
}
// Every path that comes within a distance of a point.
function pathsNear(s, x, z, far) {
  if (!s.links) return []
  const out = new Map(), reach = Math.ceil((far + s.longest * 1.35) / s.spacing), i = Math.floor(x / s.spacing), j = Math.floor(z / s.spacing)
  for (let v = -reach; v <= reach; v++) for (let u = -reach; u <= reach; u++) {
    const a = siteOf(s, i + u, j + v)
    if (a) for (const b of partners(s, a)) { if (!mayPass(s, a, b, x, z, far)) continue; const r = pathBetween(s, a, b); if (r.box[0] < x + far && r.box[2] > x - far && r.box[1] < z + far && r.box[3] > z - far) out.set(r.id, r) }
  }
  return [...out.values()].sort((p, q) => p.id < q.id ? -1 : 1)
}

// The distance to the nearest path. For each small square of land, only the stretches that can matter are kept.
function toPath(s, x, z) {
  const side = s.spacing / 4, i = Math.floor(x / side), j = Math.floor(z / side), most = s.spacing
  const stretches = lookup(s.known.near, key(i, j), () => {
    const cx = (i + .5) * side, cz = (j + .5) * side, half = side * .7072, all = []
    for (const r of pathsNear(s, cx, cz, most + half)) for (let k = 1; k < r.list.length; k++) all.push([toSegment(cx, cz, r.list[k - 1], r.list[k]).far, r.list[k - 1], r.list[k]])
    const least = all.reduce((m, q) => Math.min(m, q[0]), Infinity), kept = all.filter(q => q[0] <= least + 2 * half)
    // The same numbers in a row, start and direction of each stretch, so that the loop below is fast.
    return { kept, row: Float64Array.from(kept.flatMap(([, a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1]; return [a[0], a[1], dx, dz, 1 / (dx * dx + dz * dz || 1)] })) }
  })
  const { row, kept } = stretches
  let least = Infinity, at = -1
  for (let q = 0; q < row.length; q += 5) {
    const ex = x - row[q], ez = z - row[q + 1], dx = row[q + 2], dz = row[q + 3]
    let k = (ex * dx + ez * dz) * row[q + 4]; k = k < 0 ? 0 : k > 1 ? 1 : k
    const fx = ex - k * dx, fz = ez - k * dz, d = fx * fx + fz * fz
    if (d < least) { least = d; at = q / 5 }
  }
  return at < 0 ? most : Math.min(most, toSegment(x, z, kept[at][1], kept[at][2]).far)
}

// ---------------------------------------------------------------- the cheapest way

// #region search
// Explore outwards from the start, always from the cell that is cheapest to reach so far.
// guess(p) is the least that the rest of the path can cost. It lets the cells towards the goal go first.
// heap() is a pile that always gives back the entry with the smallest number.
export function explore({ start, goal, count, around, move, guess = () => 0 }) {
  const cost = new Float64Array(count).fill(Infinity), before = new Int32Array(count).fill(-1)
  const done = new Uint8Array(count), order = [], waiting = heap()
  cost[start] = 0; waiting.push(start, guess(start))
  while (waiting.size) {
    const q = waiting.pop()
    if (done[q]) continue                        // it waited twice, and its cheaper offer has been taken
    done[q] = 1; order.push(q)
    if (q === goal) break
    for (const p of around(q)) {
      const offer = cost[q] + move(q, p)
      if (!done[p] && offer < cost[p]) { cost[p] = offer; before[p] = q; waiting.push(p, offer + guess(p)) }
    }
  }
  return { cost, before, order }
}
// #endregion

// The same search on a piece of land: a grid of cells around both ends, wider by a share of their distance.
export const search = asks('search', { land: null, cost: () => 1, about: null, cell: .5, margin: .3, aim: true }, (from, to, { land, cost, about: fields, cell, margin, aim }) => {
  spotOf('search()', from); spotOf('search()', to); rule('cost', cost, '({ at, rise }) => 1 + 8 * rise'); number('cell', cell, 1e-3)
  fields ??= land ? surroundings(land) : {}
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), wide = margin * long + 3 * cell
  const x0 = Math.min(from[0], to[0]) - wide, z0 = Math.min(from[1], to[1]) - wide
  const nx = Math.ceil((Math.abs(to[0] - from[0]) + 2 * wide) / cell) + 1, nz = Math.ceil((Math.abs(to[1] - from[1]) + 2 * wide) / cell) + 1
  const spot = q => [x0 + (q % nx) * cell, z0 + Math.floor(q / nx) * cell], at = ([x, z]) => Math.round((z - z0) / cell) * nx + Math.round((x - x0) / cell)
  const height = fields.y ? reader(fields.y) : () => 0, tall = new Float64Array(nx * nz).fill(NaN), y = q => Number.isNaN(tall[q]) ? tall[q] = height(...spot(q)) : tall[q]
  const start = at(from), goal = at(to), s = { about: fields }, given = { at: null, rise: 0 }, lambda = about('the cost of a path', given)
  const around = q => { const i = q % nx, j = Math.floor(q / nx), out = []; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if ((u || v) && i + u >= 0 && j + v >= 0 && i + u < nx && j + v < nz) out.push(q + v * nx + u); return out }
  const apart = (p, q) => Math.hypot(p % nx - q % nx, Math.floor(p / nx) - Math.floor(q / nx)) * cell
  const seen = [], move = (q, p) => { const far = apart(p, q); given.at = seen[p] ??= reading(s, ...spot(p), 'the cost of a path'); given.rise = Math.abs(y(p) - y(q)) / far; return far * Math.max(1, resolve(cost, lambda)) }
  const { cost: price, before, order } = explore({ start, goal, count: nx * nz, around, move, guess: aim ? q => apart(q, goal) : () => 0 })
  const way = []
  for (let q = goal; q >= 0; q = before[q]) way.unshift(q)
  return { way, order, price, before, start, goal, nx, nz, spot, total: price[goal] }
})

// #region route
// The cheapest path between two points, as a list of points. The search gives a chain of cells, and a chain has corners.
// Six times, every point moves halfway towards the middle between its two neighbors. Both ends stay where they are.
export const route = asks('route', search.options, (from, to, options) => {
  const { way, spot } = search(from, to, options)
  let list = way.map(spot)
  list[0] = from; list[list.length - 1] = to
  const rounded = ([ax, az], [x, z], [bx, bz]) => [(ax + 2 * x + bx) / 4, (az + 2 * z + bz) / 4]
  for (let k = 0; k < 6; k++)
    list = list.map((p, i) => i === 0 || i === list.length - 1 ? p : rounded(list[i - 1], p, list[i + 1]))
  return list
})
// #endregion

// How far is it to the nearest point of a line, given as a list of points?
export const distanceTo = list => { if (!Array.isArray(list) || list.length < 2) fail('E149', 'distanceTo() takes a list of at least two points', 'For example distanceTo(route([0, 0], [8, 6], { land })).'); list.forEach(p => spotOf('distanceTo()', p)); return fieldOf((x, z) => { let best = Infinity; for (let k = 1; k < list.length; k++) best = Math.min(best, toSegment(x, z, list[k - 1], list[k]).far); return best }) }

// A pile that always gives back the entry with the smallest number.
function heap() {
  const v = [], w = []
  const swap = (a, b) => { [v[a], v[b]] = [v[b], v[a]]; [w[a], w[b]] = [w[b], w[a]] }
  return {
    get size() { return v.length },
    push(value, weight) { let i = v.push(value) - 1; w.push(weight); while (i) { const up = (i - 1) >> 1; if (w[up] <= w[i]) break; swap(i, up); i = up } },
    pop() { const out = v[0], a = v.pop(), b = w.pop(); if (v.length) { v[0] = a; w[0] = b; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < v.length && w[l] < w[m]) m = l; if (r < v.length && w[r] < w[m]) m = r; if (m === i) break; swap(i, m); i = m } } return out },
  }
}

// ---------------------------------------------------------------- arrangements

// Every spot carries the address of its site, so that a copy keeps its random numbers wherever you look from.
const inWindow = (s, radius) => circle(s, s.eye[0], s.eye[1], radius).map(q => q.site)
function circle(s, x, z, radius) {
  const rings = radius / s.spacing + 2
  if (rings > 250) fail('E148', `a radius of ${radius} m looks into more than 200,000 cells`, 'Raise the spacing, or lower the radius.')
  return around(s, x, z, (_, free) => free > radius, rings).filter(q => q.far <= radius)
}
const relative = (s, [x, z]) => [x - s.eye[0], z - s.eye[1]]
// Inside a tile, and without a radius, an arrangement gives the spots that lie in the square of the tile. Its left and
// far edges belong to it, and the other two belong to its neighbors, so that no spot is made twice.
const inSquare = (t, x, z) => x >= t.x - t.side / 2 && x < t.x + t.side / 2 && z >= t.z - t.side / 2 && z < t.z + t.side / 2
const region = (s, radius, c, usual) => {
  const t = radius === null ? tileOf(c) : null
  if (!t) { if (radius === null && usual === null) fail('E118', 'within() needs a radius here', 'Pass the meters, such as within(30). Without a radius it gives the sites of a tile, and this part is not in a tile.'); const r = radius ?? usual; return { s, reach: r, holds: ([x, z]) => Math.hypot(x - s.eye[0], z - s.eye[1]) <= r } }
  return { s: { ...s, eye: [t.x, t.z] }, reach: t.side * .7072, holds: ([x, z]) => inSquare(t, x, z) }
}
const spotAt = (s, p, turn, more) => ({ ...flat(...relative(s, p), turn), ...more })
// The direction in which a site looks. Without .face() it is random. next is the direction of the nearest other site.
const turnOf = (s, a) => lookup(s.known.turns, a.id, () => looksTo(s, a))
const looksTo = (s, a) => s.face ? resolve(s.face, about('face()', { at: reading(s, a.x, a.z, 'face()'), get next() { const [, b] = nearest(s, a.x, a.z, 2); return b ? Math.atan2(b.site.x - a.x, b.site.z - a.z) * 180 / Math.PI : 0 } })) : random(`${s.seed}/${a.id}/turn`)(360)
// Where the paths of a site begin: in its middle, or some meters in front of it.
const gateOf = (s, a) => { if (!s.gate) return [a.x, a.z]; const turn = turnOf(s, a) * Math.PI / 180; return [a.x + s.gate * Math.sin(turn), a.z + s.gate * Math.cos(turn)] }
// Walk along a list of points, and stop every so many meters.
function pace(list, gap, start = gap / 2) {
  const out = []; let left = start, gone = 0
  for (let k = 1; k < list.length; k++) {
    const [a, b] = [list[k - 1], list[k]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI
    while (left <= long) { const u = left / long; out.push({ at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], turn, gone: gone + left }); left += gap }
    left -= long; gone += long
  }
  return out
}
const reset = (s, change) => ({ ...change, known: memory() })

export { toBorder }
export const sites = Object.assign((options = {}) => made(options), {})
const made = api('sites', {
  start: o => { const { spacing, seed, loose } = opened(o); return { spacing, seed, loose, about: {}, score: null, only: null, tries: 8, apart: 0, links: 0, longest: 0, bend: 0, cost: null, cell: .5, gate: 0, face: null, eye: [0, 0], known: memory() } },
  methods: {
    in:     (s, land) => reset(s, { about: { ...s.about, ...surroundings(land) } }),
    prefer: (s, score, tries = 8) => reset(s, { score: rule('prefer()', score, '.prefer(({ at }) => -at.slope)'), tries: number('The second value of prefer()', tries, 1) }),
    where:  (s, only) => reset(s, { only: rule('where()', only, '.where(({ at }) => at.flow < 0.4)') }),
    apart:  (s, meters) => number('apart()', meters) >= 0 && reset(s, { apart: meters, ...s.links && { longest: s.reach ?? 3 * Math.max(s.spacing, meters) } }),
    link:   (s, n, more) => { const o = linked(n, more); return reset(s, { links: o.n, bend: o.bend, cost: o.cost, cell: o.cell, gate: o.gate, reach: o.longest, longest: o.longest ?? 3 * Math.max(s.spacing, s.apart) }) },
    around: (s, eye) => ({ eye: spotOf('around()', eye) }),
    face:   (s, turn) => reset(s, { face: rule('face()', turn, '.face(({ next }) => next)') }),
  },
  gives: {
    distance: s => fieldOf(twice((x, z) => nearest(s, x + s.eye[0], z + s.eye[1])[0]?.far ?? 40 * s.spacing)),
    second:   s => fieldOf((x, z) => nearest(s, x + s.eye[0], z + s.eye[1], 2)[1]?.far ?? 40 * s.spacing),
    edge:     s => fieldOf((x, z) => { const u = ((x + s.eye[0]) / s.spacing % 1 + 1) % 1, v = ((z + s.eye[1]) / s.spacing % 1 + 1) % 1; return s.spacing * Math.min(u, 1 - u, v, 1 - v) }),
    border:   s => fieldOf(twice((x, z) => quickBorder(s, x + s.eye[0], z + s.eye[1]))),
    path:     s => fieldOf(twice((x, z) => toPath(s, x + s.eye[0], z + s.eye[1]))),
    // One number for each territory: the lambda receives the random numbers of the site that owns the point.
    each:     s => lambda => { const known = new Map(); return fieldOf((x, z) => { const a = nearest(s, x + s.eye[0], z + s.eye[1])[0]?.site; return a ? lookup(known, key(a.i, a.j), () => lambda({ rng: random(`${s.seed}/${a.id}/each`), at: reading(s, a.x, a.z, 'each()') })) : 0 }) },
    near:     s => ([x, z] = [0, 0], radius = 2 * s.spacing) => circle(s, x + s.eye[0], z + s.eye[1], number('the radius', radius)).map(({ site: a, far }) => ({ id: a.id, x: a.x - s.eye[0], z: a.z - s.eye[1], far, ...s.score && { score: a.score } })),
    closest:  s => ([x, z] = [0, 0]) => { const [q] = nearest(s, x + s.eye[0], z + s.eye[1]); return q ? { id: q.site.id, i: q.site.i, j: q.site.j, x: q.site.x - s.eye[0], z: q.site.z - s.eye[1], turn: turnOf(s, q.site), far: q.far } : null },
    paths:    s => ([x, z] = [0, 0], radius = 2 * s.spacing) => pathsNear(s, x + s.eye[0], z + s.eye[1], radius).map(r => ({ id: r.id, list: r.list.map(p => relative(s, p)) })),
    tries:    s => (i, j) => tries(s, i, j).map(t => ({ ...t, x: t.x - s.eye[0], z: t.z - s.eye[1] })),
    candidates: s => ([x, z] = [0, 0], radius = 2 * s.spacing) => { const out = [], r = Math.ceil(radius / s.spacing), i = Math.floor((x + s.eye[0]) / s.spacing), j = Math.floor((z + s.eye[1]) / s.spacing); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const a = first(s, i + u, j + v); if (a) out.push({ ...a, x: a.x - s.eye[0], z: a.z - s.eye[1], stays: siteOf(s, i + u, j + v) === a }) } return out },
    within:   s => (radius = null) => (radius === null || number('within()', radius, 1e-3)) && arrangement('sites', c => { const q = region(s, radius, c, null); return inWindow(q.s, q.reach).filter(a => q.holds([a.x, a.z])).map(a => spotAt(q.s, [a.x, a.z], turnOf(s, a), { id: a.id })) }),
    along:    s => alongPaths(s),
    fence:    s => fences(s),
    crossing: s => crossings(s),
  },
  docs: {
    $: 'Points spread over a plane without an edge', in: 'The land that the lambdas can read, as at.y, at.flow and at.slope', prefer: 'A score for a point. The higher the score, the better the site',
    where: 'Allow only points for which this is true', apart: 'The smallest distance between two sites. The better one stays', link: 'Join each site to its nearest neighbors. Options: bend, cost, longest, cell, and gate: how many meters in front of a site its paths end',
    around: 'Look at the same plane from another point', face: 'In which direction every site looks, in degrees. Without it the direction is random. The lambda receives at, and next: the direction of the nearest other site', distance: 'How far it is to the nearest site', closest: 'The site that is nearest to a point: its place as x and z, its cell as i and j, how far it is, and the turn in which it looks', second: 'How far it is to the second nearest site', edge: 'How far it is to the edge of the grid cell', border: 'How far it is to the edge of the territory',
    path: 'How far it is to the nearest path, up to one spacing', each: 'A field with one number for each territory', near: 'The sites within a radius of a point, nearest first', paths: 'The paths near a point, as lists of points',
    tries: 'The points that the cell in column i and row j has tried, each with its score', candidates: 'All candidates near a point, and whether they stay', within: 'The sites within a radius, as an arrangement', along: 'along(gap, { radius, beside }): spots along the paths', fence: 'fence(gap, { radius }): spots along the borders', crossing: 'crossing(field, { above, radius }): spots where a path runs through high values of a field',
  },
})
const opened = asks('sites', { spacing: 10, seed: 1, loose: .65 }, o => { number('spacing', o.spacing, 1e-3); number('loose', o.loose); return o })
const linked = asks('link', { bend: 0, cost: null, longest: null, cell: .5, gate: 0 }, (n, o) => { number('link()', n); number('bend', o.bend); if (o.cost) rule('cost', o.cost, '({ at, rise }) => 1 + 8 * rise'); return { n, ...o } })

// Spots along every path, each facing the way the path runs. With beside, they stand next to it, left and right in turn.
const alongPaths = s => asks('along', { radius: 20, beside: 0, from: null }, (gap, { given, beside, from }) => arrangement('along', c => { const w = region(s, given.radius ?? null, c, 20); return pathsNear(s, ...w.s.eye, w.reach + Math.abs(beside)).flatMap(r => pace(r.list, gap, from ?? gap / 2).map((p, k) => {
  const a = p.turn * Math.PI / 180, off = beside * (k % 2 ? 1 : -1), at = [p.at[0] + off * Math.cos(a), p.at[1] - off * Math.sin(a)]
  return w.holds(at) && spotAt(w.s, at, p.turn + (off > 0 ? -90 : off < 0 ? 90 : 0), { id: r.id + ':' + k })
}).filter(Boolean)) }))

// #region fence
// The border between a and b lies on the line halfway between them. Its points are middle + t * way, with t in meters.
// Every other site c takes the part of this line that is nearer to c than to a. What is left runs from one t to another.
function borderBetween(a, b, all) {
  const long = Math.hypot(b.x - a.x, b.z - a.z)
  const middle = [(a.x + b.x) / 2, (a.z + b.z) / 2], way = [(a.z - b.z) / long, (b.x - a.x) / long]
  let from = -Infinity, to = Infinity
  for (const c of all) {
    if (c === a || c === b) continue
    const x = c.x - a.x, z = c.z - a.z, speed = way[0] * x + way[1] * z          // how fast we come nearer to c
    const room = (x * x + z * z) / 2 - (middle[0] - a.x) * x - (middle[1] - a.z) * z       // how far c still is from winning
    if (speed > 0) to = Math.min(to, room / speed)
    else if (speed < 0) from = Math.max(from, room / speed)
    else if (room < 0) return null
  }
  return { middle, way, from, to }
}
// #endregion
// Spots along every border, in even steps from the middle between the two sites. Each faces the way the border runs.
const fences = s => asks('fence', { radius: 20 }, (gap, { given }) => number('fence()', gap, 1e-3) && arrangement('fence', c => {
  const w = region(s, given.radius ?? null, c, 20), least = 3 * Math.max(s.spacing, s.apart), all = circle(w.s, ...w.s.eye, w.reach + least).map(q => q.site), out = []
  for (const a of all) for (const b of all) {
    if (a.id >= b.id || Math.hypot(a.x - b.x, a.z - b.z) > 2 * least) continue              // every pair once
    const line = borderBetween(a, b, all); if (!line) continue
    const { middle, way } = line, most = w.reach + Math.hypot(...relative(w.s, middle)), turn = Math.atan2(way[0], way[1]) * 180 / Math.PI
    for (let k = Math.ceil(Math.max(line.from, -most) / gap); k * gap <= Math.min(line.to, most); k++) {
      const p = middle.map((m, d) => m + k * gap * way[d])
      if (w.holds(p)) out.push(spotAt(w.s, p, turn, { id: `${a.id}|${b.id}:${k}` }))
    }
  }
  return out
}))

// Where does a path run through high values, such as water? One spot in the middle of each such stretch,
// at the height of its two banks. Its copy can read `wide`, the length of the stretch.
const crossings = s => asks('crossing', { above: .6, radius: 20 }, (value, { above, given }) => arrangement('crossing', c => {
  const f = reader(value), w = region(s, given.radius ?? null, c, 20)
  return pathsNear(s, ...w.s.eye, w.reach).flatMap(r => {
    const out = []; let run = [], count = 0
    const close = () => { if (run.length) { const a = run[0], b = run.at(-1), m = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2], name = r.id + '~' + count++; if (w.holds(m)) { const q = spotAt(w.s, m, a === b ? a.turn : Math.atan2(b.at[0] - a.at[0], b.at[1] - a.at[1]) * 180 / Math.PI, { id: name, wide: b.gone - a.gone + .2 }); if (s.about.y) { const y = reader(s.about.y); q.m[13] = (y(...a.at) + y(...b.at)) / 2 - (c.at?.y ?? 0); q.ground = false } out.push(q) } } run = [] }
    for (const p of pace(r.list, .1, 0)) f(...relative(s, p.at)) > above ? run.push(p) : close()
    close()
    return out
  })
}))
