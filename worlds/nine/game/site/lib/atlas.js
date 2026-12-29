// The steps by which the large island is made: where its regions lie, how high the land is, how a way finds its line, and what one can stand on. Nothing in here draws.
// In which order they are done, and what has to be done again after a change, stands nowhere in this file. In island.js each of them is a line of a page, and a line says in its brackets what it has to know.
import './samemath.js'
import { fail, nearest } from './core.js'
import { hold, lerp, soft, wavy, REACH, TAU, squared } from './earth.js'
import { valleyOf, slopes, rimOf, damOf, RIM, OUT } from './valley.js'
import { REGIONS } from './regions/index.js'
import { cutBeds } from './streams.js'
import { CHAMBER } from './trails.js'
import { groundsOf } from './finds.js'
import { roofOf, doorTurn } from './watertower.js'
import { relieved } from './relief.js'
import { ISLES } from './net.js'
import { onLedge, hallRim } from './whorl.js'
import { placesOf } from './settled.js'

// ---------------------------------------------------------------- where the regions lie

// #region slots
// Seven places around the Whorl, and which region lies there. Three regions have a place of their own, because the spring runs through them.
export const SLOTS = {
  south: { at: [2, 168], radius: 36 }, southeast: { at: [50, 104], radius: 70 }, east: { at: [150, 5], radius: 72 }, northeast: { at: [95, -115], radius: 58 },
  northwest: { at: [-115, -110], radius: 58 }, west: { at: [-155, 0], radius: 62 }, southwest: { at: [-100, 125], radius: 58 },
}
const HOME = Object.fromEntries(REGIONS.filter(r => r.slot).map(r => [r.key, r.slot]))
// #endregion

// Which way is out to the sea at a place, and which way does the ring go? Seen from above, with north at the top, one goes against the clock: from the south to the east.
// It is always one of the four directions of the grid, so what a district has built lies along x and z.
const frameAt = at => { const out = squared(at); return { out, along: [out[1], -out[0]] } }

// #region laid
// Every region at its place, with a function that gives its height at a point of the world.
// chart: the plan of another island (seated.js). Without one, this is the island that we have laid out by hand.
export function layOut(options) {
  const { seed, regions: given, chart = null } = options; if (chart) return Object.assign(placesOf(swapped(chart, given), { seed }), { chart }); const slotOf = { ...HOME }
  for (const [who, whom] of Object.entries(given ?? {})) {
    if (!(who in HOME) || !(whom in HOME)) fail('E601', `atlas({ regions }) cannot put '${who}' into the place of '${whom}'`, `These can change places: ${Object.keys(HOME).join(', ')}.`)
    slotOf[who] = HOME[whom]
  }
  if (new Set(Object.values(slotOf)).size < Object.keys(HOME).length) fail('E601', 'atlas({ regions }) puts two regions into one place', "Write it both ways: { moor: 'sands', sands: 'moor' }.")
  return REGIONS.map((r, i) => {
    const slot = SLOTS[slotOf[r.key]], middle = slot?.at ?? r.middle, { out, along } = frameAt(middle), size = slot ? slot.radius / r.radius : 1, make = r.land({ seed, size })
    const local = (x, z) => { const dx = (x - middle[0]) / size, dz = (z - middle[1]) / size; return [dx * along[0] + dz * along[1], dx * out[0] + dz * out[1]] }
    return {
      ...r, index: i, home: r.slot ?? null, middle, radius: slot?.radius ?? r.radius, slot: slotOf[r.key] ?? null, out, along, size, local, ...typeof r.posts === 'function' && { posts: r.posts(seed) },
      place: (u, v) => [middle[0] + size * (u * along[0] + v * out[0]), middle[1] + size * (u * along[1] + v * out[1])],          // from the measures of the region to those of the world
      measure: slot ? (x, z) => Math.hypot(x - middle[0], z - middle[1]) - slot.radius : r.measure.bind(r),
      height: slot ? (x, z) => { const dx = (x - middle[0]) / size, dz = (z - middle[1]) / size; return make(dx * along[0] + dz * along[1], dx * out[0] + dz * out[1], x, z, x, z) } : make,
    }
  })
}
// #endregion

// On another island, two regions can change places as well.
function swapped(chart, given) {
  const pairs = Object.entries(given ?? {}); if (!pairs.length) return chart; const free = chart.places.filter(p => p.kind === 'slot'), of = key => free.find(p => p.key === key) ?? fail('E601', `island({ regions }) speaks of '${key}', and this island has no such region`, `These can change places: ${free.map(p => p.key).join(', ')}.`)
  const spots = Object.fromEntries(pairs.map(([who, whom]) => { of(who); const { at, out, flow, radius, part } = of(whom); return [who, { at, out, flow, radius, part }] })); if (new Set(pairs.map(([, whom]) => whom)).size < pairs.length || pairs.some(([, whom]) => !(whom in spots))) fail('E601', 'island({ regions }) puts two regions into one place', "Write it both ways: { moor: 'sands', sands: 'moor' }.")
  return { ...chart, places: chart.places.map(p => p.key in spots ? { ...p, ...spots[p.key], size: spots[p.key].radius / (p.radius / p.size) } : p) }
}

// The points of net.js lie on the map of the usual island. If a region has another place, its ways turn along with it.
export const mover = place => { if (place.here) return ([x, z]) => place.here(x, z); if (!place.slot) return ([x, z]) => [x, z]; const [mx, mz] = SLOTS[place.home].at, { out, along } = frameAt([mx, mz]); return ([x, z]) => { const dx = x - mx, dz = z - mz; return place.place(dx * along[0] + dz * along[1], dx * out[0] + dz * out[1]) } }

// ---------------------------------------------------------------- the land before anybody has walked on it

// #region coast
// How far from the middle does the valley end, in this direction? Its bays are side valleys, and they stand in valley.js (RIM, OUT). On other nights a shore lies there.
const SOFT = 16
export const coastline = seed => {
  const n = 720, table = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), d = i / 2; let r = RIM + 6 * wavy(s * 1.7, c * 1.7, 1, seed + 40) + 4 * wavy(s * 4.4, c * 4.4, 1, seed + 41); for (const [at, wide, by] of OUT) { const q = ((d - at) % 360 + 540) % 360 - 180; r += by * Math.exp(-(q / wide) * (q / wide)) } table[i] = r }
  return (x, z) => { const a = Math.atan2(x, z) / TAU * n, q = a < 0 ? a + n : a, i = Math.min(n - 1, Math.floor(q)); return lerp(table[i], table[i + 1], q - i) + 2.6 * wavy(x, z, 9, seed + 46) }
}
// #endregion

// #region base
// The height of the land at a point, before water has run over it and before somebody has made a way. It is a mixture of the districts around this point, so nothing ends at a border.
// On the first night the slopes of the valley, the river, its dry arm and the railway are added (valley.js). On other nights the same slopes stand around the outline of the plan, and water lies between the districts.
// raise: so many meters more, if somebody wants a hill there (island.js).
// The answer is written into one object: y, the region that counts most (first), the next one (second), how much the second one counts (share, from 0 to 0.5), and rock: 1 where it is a wall of stone, and less where it is earth.
export function groundwork(places, { seed, raise = null }) {
  const n = places.length, far = new Float64Array(n), out = { y: 0, first: 0, second: 0, share: 0, rock: 0, r: 0 }, { chart = null } = places, edgeOf = chart ? null : coastline(seed), valley = chart ? null : valleyOf(seed), rim = chart ? rimOf(chart) : null, around = chart ? slopes(seed) : null, halt = chart && places.find(p => (p.like ?? p.key) === 'landing'), dam = halt ? damOf(halt) : null
  const isles = places.flatMap(p => (ISLES[p.key] ?? []).map(([x, z, r, high]) => [...mover(p)([x, z]), r, high]))
  const moved = (p, f) => p.usual ? (x, z) => f(...p.usual(x, z)) : f, raises = places.filter(p => p.raise).map(p => moved(p, p.raise({ seed }))), carves = places.filter(p => p.carve).map(p => [p.index, moved(p, p.carve({ seed }))]); if (chart) raises.push(heap(seed)); const bank = chart ? banks(chart.necks, seed) : null
  return (x, z) => {
    const r = Math.sqrt(x * x + z * z)
    // The borders are not straight: the point that is asked is moved a little first.
    const wx = x + 9 * wavy(x, z, 46, seed + 42) + 3 * wavy(x, z, 15, seed + 43), wz = z + 9 * wavy(x, z, 46, seed + 44) + 3 * wavy(x, z, 15, seed + 45)
    let first = 0, second = 1; for (let i = 0; i < n; i++) far[i] = places[i].measure(wx, wz)
    if (far[1] < far[0]) { first = 1; second = 0 } for (let i = 2; i < n; i++) if (far[i] < far[first]) { second = first; first = i } else if (far[i] < far[second]) second = i
    let sum = 0, y = 0, rock = 0, shore = 0
    for (let i = 0; i < n; i++) { const k = 1 - (far[i] - far[first]) / SOFT; if (k <= 0) continue; const w = k * k, p = places[i]; sum += w; y += w * p.height(x, z); rock += w * p.rock; shore += w * p.shore }
    y /= sum; if (raise) y += raise(x, z); out.first = first; out.second = second; out.share = .5 * hold(1 - (far[second] - far[first]) / SOFT); out.rock = rock / sum; out.r = r
    for (const f of raises) y = Math.max(y, f(x, z))
    if (valley) y = valley(y, x, z, edgeOf(x, z) - r)
    else {
      // The shore of a lake on another night: mud where the land is low, a bank where it is high. Where the slopes begin, the land has no shore.
      const inside = chart.edge(x, z), width = shore / sum, far = rim(x, z); if (inside < width) { const deep = -2.6 - 3.5 * soft(0, 60, -inside), wet = lerp(Math.min(y, deep), y, soft(0, 1, inside / width)); y = lerp(wet, y, soft(44, 16, far) * soft(-16, -3, inside)) } y = around(y, x, z, far)
    }
    for (const [a, b, wide, high] of isles) { const d = Math.sqrt((x - a) * (x - a) + (z - b) * (z - b)) + 1.6 * wavy(x, z, 7, seed + 47); if (d < 1.5 * wide) y = Math.max(y, lerp(-5, high, soft(1.5 * wide, .55 * wide, d))) }
    if (bank) y = Math.max(y, bank(x, z)); if (dam) y = Math.max(y, dam(x, z))
    for (const [i, f] of carves) { const c = f(x, z); if (c < y) { y = c; if (out.first !== i) { out.second = out.first; out.first = i } out.share = 0; out.rock = Math.max(out.rock, .9) } }
    out.y = y; return out
  }
}
// #endregion

// #region heap
// The ledge of the Stem begins fourteen meters above the water. On the first floor a stair leads there from the Nave. On all others lies a heap of plates, one on the other, and one goes up over it.
export const FOOT = { at: [-23.5, -47.5], high: 14.4, flat: 6.5, long: 50 }
const heap = seed => (x, z) => { const dx = x - FOOT.at[0], dz = z - FOOT.at[1], d = Math.sqrt(dx * dx + dz * dz); if (d > FOOT.long + 6) return -99; const e = d + (2.4 * wavy(x, z, 13, seed + 60) + .8 * wavy(x, z, 5, seed + 61)) * soft(FOOT.flat, FOOT.flat + 8, d); return FOOT.high - (FOOT.high + 1.5) * soft(FOOT.flat - 4, FOOT.long, e) - .4 * soft(FOOT.flat, FOOT.flat + 5, d) }
// #endregion

// #region banks
// Where the plan joins two pieces of land by a shallow neck, a row of plates lies about half a meter below the water, from shore to shore. When the water stands a meter lower, one walks over it.
const banks = (necks, seed) => {
  const all = necks.filter(e => e.kind === 'shallow').map(({ line: [a, b], width }) => ({ a, v: [b[0] - a[0], b[1] - a[1]], long: Math.hypot(b[0] - a[0], b[1] - a[1]), half: width / 2 })); if (!all.length) return null
  return (x, z) => { let y = -99; for (const { a, v, long, half } of all) { const t = hold(((x - a[0]) * v[0] + (z - a[1]) * v[1]) / (long * long), -14 / long, 1 + 14 / long), d = Math.hypot(x - a[0] - t * v[0], z - a[1] - t * v[1]) + 2.5 * wavy(x, z, 17, seed + 62); if (d < 3 * half) y = Math.max(y, -.6 + .2 * wavy(x, z, 9, seed + 63) - 3.4 * soft(.6 * half, 2.4 * half, d)) } return y }
}
// #endregion

// ---------------------------------------------------------------- tables

// #region grid
// A square table of numbers over the land. at(x, z) reads it, smoothly between four of its corners, and beyond the edge it holds the last value.
// middle: where the middle of the square lies. On the first island it is the middle of all coordinates.
export const grid = (cell, make = Float32Array, middle = [0, 0], reach = REACH) => { const n = Math.round(2 * reach / cell) + 1; return reading({ cell, n, v: new make(n * n), middle }) }
export const tableOf = (cell, v, middle = [0, 0]) => reading({ cell, n: Math.round(Math.sqrt(v.length)), v, middle })
const reading = ({ cell, n, v, middle = [0, 0] }) => {
  const half = (n - 1) * cell / 2, [x0, z0] = middle.map(m => m - half)
  const at = (x, z) => {
    let a = (x - x0) / cell, b = (z - z0) / cell; a = a < 0 ? 0 : a > n - 1.001 ? n - 1.001 : a; b = b < 0 ? 0 : b > n - 1.001 ? n - 1.001 : b
    const i = a | 0, j = b | 0, p = a - i, q = b - j, k = j * n + i
    return (v[k] * (1 - p) + v[k + 1] * p) * (1 - q) + (v[k + n] * (1 - p) + v[k + n + 1] * p) * q
  }
  const near = (x, z) => v[hold(Math.round((z - z0) / cell), 0, n - 1) * n + hold(Math.round((x - x0) / cell), 0, n - 1)]
  // col and row: at which place of the table does a point lie? x and z lead back.
  return { cell, n, v, at, near, middle, reach: half, x: i => i * cell + x0, z: j => j * cell + z0, col: x => (x - x0) / cell, row: z => (z - z0) / cell }
}
// #endregion

// #region rough
// The square of the tables holds all land of the island: [its middle, how far it reaches to each side].
export const frameOf = places => places.chart ? [places.chart.at, places.chart.reach] : [[0, 0], REACH]
// The land in a rough table, two meters from corner to corner. The map is drawn from it, and all ways are found on it.
export function* roughLand(places, seed, raise = null) {
  const m = frameOf(places), H = grid(2, Float32Array, ...m), F = grid(2, Uint8Array, ...m), S = grid(2, Uint8Array, ...m), K = grid(2, Float32Array, ...m), R = grid(2, Float32Array, ...m), rules = roughRules(places, seed, raise), { base, shell, whorl } = rules
  for (let j = 0, q = 0; j < H.n; j++, yield) for (let i = 0; i < H.n; i++, q++) { const x = H.x(i), z = H.z(j), b = base(x, z), y = x * x + z * z < 3400 ? shell(x, z) : null; H.v[q] = y ?? b.y; F.v[q] = y === null ? b.first : whorl; S.v[q] = b.second; K.v[q] = y === null ? b.share : 0; R.v[q] = b.rock }
  return { ...rules, height: H, first: F, second: S, share: K, rock: R }
}
// What belongs to it besides the tables: the rules from which they come. Whoever is only told the tables (elsewhere.js) makes these again himself.
const roughRules = (places, seed, raise) => { const { shell, index: whorl } = places.find(p => p.shell); return { places, base: groundwork(places, { seed, raise }), shell, whorl, frame: frameOf(places) } }
export const roughTold = ({ height, first, second, share, rock }) => ({ height: height.v, first: first.v, second: second.v, share: share.v, rock: rock.v })
export const roughHeard = (places, seed, raise, told) => ({ ...roughRules(places, seed, raise), ...Object.fromEntries(Object.entries(told).map(([k, v]) => [k, tableOf(2, v, frameOf(places)[0])])) })
// #endregion

// ---------------------------------------------------------------- lines over the land

// #region search
// The cheapest line over the rough table from one point to another (chapter 3): cells that wait in a pile, the cheapest first. cost(q, rise) is the price of a meter into cell q.
function cheapest(H, from, to, cost, margin = 46) {
  const { n, cell, v } = H, cellOf = ([x, z]) => [hold(Math.round(H.col(x)), 1, n - 2), hold(Math.round(H.row(z)), 1, n - 2)], [ai, aj] = cellOf(from), [bi, bj] = cellOf(to), m = Math.ceil(margin / cell)
  const i0 = Math.max(1, Math.min(ai, bi) - m), i1 = Math.min(n - 2, Math.max(ai, bi) + m), j0 = Math.max(1, Math.min(aj, bj) - m), j1 = Math.min(n - 2, Math.max(aj, bj) + m), w = i1 - i0 + 1, h = j1 - j0 + 1
  const price = new Float32Array(w * h).fill(Infinity), before = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), heap = [], rank = [], goal = (bj - j0) * w + bi - i0, start = (aj - j0) * w + ai - i0
  const push = (q, r) => { let i = heap.push(q) - 1; rank.push(r); while (i) { const up = (i - 1) >> 1; if (rank[up] <= r) break; heap[i] = heap[up]; rank[i] = rank[up]; i = up } heap[i] = q; rank[i] = r }
  const pop = () => { const top = heap[0], q = heap.pop(), r = rank.pop(), l = heap.length; if (l) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= l) break; if (k + 1 < l && rank[k + 1] < rank[k]) k++; if (rank[k] >= r) break; heap[i] = heap[k]; rank[i] = rank[k]; i = k } heap[i] = q; rank[i] = r } return top }
  price[start] = 0; push(start, 0)
  while (heap.length) {
    const p = pop(); if (done[p]) continue; done[p] = 1; if (p === goal) break
    const i = p % w, j = (p - i) / w, a = (j + j0) * n + i + i0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const u = i + di, k = j + dj; if (!di && !dj || u < 0 || k < 0 || u >= w || k >= h) continue
      const q = k * w + u; if (done[q]) continue
      const b = (k + j0) * n + u + i0, long = (di && dj ? 1.4142 : 1) * cell, offer = price[p] + long * cost(b, (v[b] - v[a]) / long)
      if (offer < price[q]) { price[q] = offer; before[q] = p; push(q, offer + Math.hypot(u - bi + i0, k - bj + j0) * cell) }
    }
  }
  const line = []; for (let q = goal; q >= 0; q = before[q]) line.unshift([H.x(q % w + i0), H.z(Math.floor(q / w) + j0)])
  line[0] = [...from]; line[line.length - 1] = [...to]
  return line
}
// Corners become curves: again and again, every point moves towards the middle between its neighbors.
const calm = (line, rounds) => { let a = line; for (let k = 0; k < rounds; k++) a = a.map((p, i) => i === 0 || i === a.length - 1 ? p : p.map((v, d) => (a[i - 1][d] + 2 * v + a[i + 1][d]) / 4)); return a }
// The same line as points that are all equally far from the next one.
export function evenly(line, step) {
  const sum = [0]; for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + Math.hypot(...line[i].map((v, d) => v - line[i - 1][d])))
  const long = sum.at(-1), n = Math.max(1, Math.round(long / step)), out = []
  for (let k = 0, i = 1; k <= n; k++) { const g = k / n * long; while (i < line.length - 1 && sum[i] < g) i++; const t = (g - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]); out.push(line[i].map((v, d) => lerp(line[i - 1][d], v, hold(t)))) }
  return out
}
// #endregion


// ---------------------------------------------------------------- the fine land

// #region fine
// The land that somebody walks on: half a meter from corner to corner. First the mixture of the regions, before anybody has touched it. This takes longest, and it hangs only on the plan, so it is a step of its own.
// Both of them can be done in pieces: every call of the generator does a few rows.
// No row of it needs another one, so several helpers can share them. rows: from which one to which one.
export function* bedrock({ base, shell, whorl, frame }, [from, to] = [0, Infinity]) {
  const { n, x: X, z: Z } = grid(.5, Uint8Array, ...frame), end = Math.min(n, to), many = (end - from) * n, high = new Float64Array(many), first = new Uint8Array(many), rocky = new Uint8Array(many), shelly = new Uint8Array(many)
  for (let j = from, q = 0; j < end; j++) {
    const z = Z(j)
    for (let i = 0; i < n; i++, q++) { const x = X(i), y = x * x + z * z < 3400 ? shell(x, z) : null; if (y !== null) { high[q] = y; first[q] = whorl; shelly[q] = 1 } else { const b = base(x, z); high[q] = b.y; first[q] = b.first; rocky[q] = 255 * b.rock } }
    if (j % 12 === 0) yield
  }
  return { high, first, rocky, shelly }
}
// How high is this rock at x, z? The nearest corner answers.
export const rockAt = ({ frame }, { high }) => { const { n, x: X, z: Z } = grid(.5, Uint8Array, ...frame), x0 = X(0), z0 = Z(0); return (x, z) => { const i = Math.round((x - x0) * 2), j = Math.round((z - z0) * 2); return i < 0 || j < 0 || i >= n || j >= n ? -99 : high[j * n + i] } }
// The rows as so many strips, and the strips as one piece again.
export const stripsOf = ({ frame }, many) => { const { n } = grid(.5, Uint8Array, ...frame), high = Math.ceil(n / many); return Array.from({ length: Math.ceil(n / high) }, (_, k) => [k * high, Math.min(n, (k + 1) * high)]) }
export const oneOf = strips => Object.fromEntries(Object.keys(strips[0]).map(k => { const all = new strips[0][k].constructor(strips.reduce((n, s) => n + s[k].length, 0)); let at = 0; for (const s of strips) { all.set(s[k], at); at += s[k].length } return [k, all] }))
// Then level ground for whatever is large, dunes and heaps where a district is bent, the beds of the streams, and at last the ways.
export function* fineLand({ rock, sketch, waters: running, trails, options, wonders = [], hideouts = [] }) {
  const { seed } = options, { rocky, shelly } = rock, { frame } = sketch, H = grid(.5, Float32Array, ...frame), W = grid(.5, Float32Array, ...frame), T = grid(.5, Float32Array, ...frame), { n, v, cell } = H, K = reading({ cell, n, v: rock.first, middle: frame[0] }); v.set(rock.high); yield
  const done = new Uint8Array(n * n); for (const q of sketch.levels) { const m = q.r + q.soft; for (let j = Math.max(0, Math.floor(H.row(q.z - m))); j <= Math.min(n - 1, H.row(q.z + m)); j++) for (let i = Math.max(0, Math.floor(H.col(q.x - m))); i <= Math.min(n - 1, H.col(q.x + m)); i++) { const k = j * n + i; if (!done[k] && !shelly[k]) { done[k] = 1; v[k] = sketch.level(H.x(i), H.z(j), rock.high[k]) } } }
  yield; yield* relieved(H, shelly, { sketch, trails, waters: running, options, rooms: [...sketch.levels ?? [], ...hideouts.map(s => ({ x: s.at[0], z: s.at[1], r: s.room + 1, soft: 2 }))], wonders })
  cutBeds(H, W, running.streams); yield
  for (const { x, z, r, soft: edge, lift = 0 } of groundsOf([...trails.finds, ...hideouts])) levelled(H, shelly, x, z, r, edge, lift, rocky[Math.round(H.row(z)) * n + Math.round(H.col(x))] > 200)
  yield* cutWays(H, T, trails.all, rocky, seed, shelly, !!sketch.places?.chart); yield; if (sketch.places?.chart) yield* noHoles(H, options.water, q => sketch.places[K.v[q]].whole)
  // The banks of the sea and of the pools are wet as well.
  for (let q = 0; q < v.length; q++) { v[q] -= options.water; if (v[q] < .5) W.v[q] = Math.max(W.v[q], .56 * soft(.55, .02, v[q])) }
  return { height: H, wet: W, trail: T, region: K }
}
// Where plates of two districts meet, a gap can remain that is as small as a room and deeper than somebody can jump. Nobody would come out of it, so it is filled up to the lowest place of its rim. asDrawn(q): somebody has composed this place whole, and it stays as it is.
// First every meter asks in eight directions whether a wall stands within four meters. Only where all of them say yes, somebody walks from there to every corner that he can reach, and if there are fewer than 160 of them, he is in a hole.
const CLIMB = 1.3, SMALL = 160
function* noHoles(H, water, asDrawn) {
  const { n, v } = H, WAYS = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1], known = new Uint8Array(n * n), shut = q => WAYS.every(d => { for (let s = 1; s <= 8; s++) if (v[q + s * d] - v[q + (s - 1) * d] > CLIMB) return true; return false })
  for (let j = 10; j < n - 10; j += 2) { for (let i = 10; i < n - 10; i += 2) {
    const q = j * n + i; if (known[q] || v[q] < water + .3 || asDrawn(q) || !shut(q)) continue; const all = [q], own = new Set(all); let rim = Infinity, open = false
    for (let k = 0; k < all.length && !open; k++) for (const d of WAYS.slice(0, 4)) { const p = all[k] + d; if (own.has(p)) continue; if (v[p] - v[all[k]] > CLIMB) { rim = Math.min(rim, v[p]); continue } if (known[p] === 2 || all.length > SMALL || v[p] < water) { open = true; break } own.add(p); all.push(p) }
    for (const p of all) { known[p] = open ? 2 : 1; if (!open && rim < Infinity) v[p] = Math.max(v[p], rim) }
  } if (j % 64 === 10) yield }
}
// A small place where the land is as high everywhere as it was in the middle: a slab with straight edges. In soft ground it goes over into the old land within some meters.
// A small place at the foot of the Stem leaves the street above it alone (shelly).
function levelled(H, shelly, x, z, r, edge, lift, hard) {
  const { n, cell, v } = H, own = shelly[Math.round(H.row(z)) * n + Math.round(H.col(x))], y = H.at(x, z) + lift, all = hard ? r : r + edge, low = q => Math.max(0, Math.floor(q)), top = q => Math.min(n - 1, Math.ceil(q))
  for (let j = low(H.row(z - all)); j <= top(H.row(z + all)); j++) for (let i = low(H.col(x - all)); i <= top(H.col(x + all)); i++) { const q = j * n + i; if (shelly[q] && !own) continue; if (hard) { v[q] = y; continue } const d = Math.hypot(H.x(i) - x, H.z(j) - z); if (d < all) v[q] = lerp(v[q], y, soft(all, r, d)) }
}
// Along a way the land is level. Where it was higher, a bank rises beside the way, and where it was lower, a dam falls away. How steep both are depends on the rock.
// A trail is only half as wide, changes the land as little as it can, and fades out in places. Of a hidden way nothing is to be seen on the ground.
// Nobody digs into the shell: what goes below it is a cave with a floor of its own. And where nobody has built anything (bare, trails.js), one walks over the land as it is.
function* cutWays(H, T, ways, rocky, seed, shelly, elsewhere = false) {
  // All ways as points that are half a meter apart, each with what it does to the land beside it.
  const { n, v } = H, { fround, hypot } = Math, X = Float64Array.from({ length: n }, (_, i) => H.x(i)), Z = Float64Array.from({ length: n }, (_, j) => H.z(j)), P = [null]
  for (const { points, kind } of ways) { let gone = 0; for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k], long = hypot(b.x - a.x, b.z - a.z); gone += long; const over = b.deck && b.cut === undefined, from = over ? a : b; if (over && (a.deck || a.on === 'shell')) continue          // where boards begin, only the last point on the land counts
    const steps = over ? 1 : Math.max(1, Math.ceil(long / .5)), worn = fround(from.bare ? 0 : kind === 'trodden' ? 1 : kind === 'trail' && !from.dug ? .37 * soft(-.62, -.2, wavy(gone, 0, 13, seed + points.length)) : 0), w = from.wide / 2, sheer = !!from.sheer, faint = kind === 'trodden' || sheer ? 0 : 1, ledge = from.on === 'shell'
    for (let m = 0; m < steps; m++) { const t = m / steps; P.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: fround(lerp(a.cut ?? a.y, b.cut ?? b.y, t)), w: fround(w), reach: w + 7, worn, sheer, faint, ledge, bare: !!from.bare }) }
  } }
  // Which of them lies nearest to a corner of the land? The squares of the distances tell it, because a square root takes long. Only where two of them are as good as equal, the distances themselves are compared.
  const which = new Uint16Array(n * n), least = new Float64Array(n * n).fill(Infinity), far = (p, i, j) => fround(hypot(X[i] - p.x, Z[j] - p.z)), MORE = 1 + 1e-6, LESS = 1 - 1e-6
  const claim = k => {
    const p = P[k], { x, z, reach, ledge } = p, most = reach * reach, i0 = Math.max(0, Math.floor(H.col(x - reach))), i1 = Math.min(n - 1, Math.ceil(H.col(x + reach))), j0 = Math.max(0, Math.floor(H.row(z - reach))), j1 = Math.min(n - 1, Math.ceil(H.row(z + reach)))
    for (let j = j0; j <= j1; j++) { const dz = Z[j] - z, row = dz * dz; for (let i = i0, q = j * n + i0; i <= i1; i++, q++) {
      const dx = X[i] - x, d = dx * dx + row, was = least[q]; if (d > was * MORE || d > most * MORE || !ledge && shelly[q]) continue
      if (d > was * LESS && !(hypot(dx, dz) < far(P[which[q]], i, j)) || d > most * LESS && !(hypot(dx, dz) < reach)) continue; least[q] = d; which[q] = k
    } }
  }
  for (let k = 1; k < P.length; k++) { claim(k); if (k % 2000 === 0) yield }
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) if (which[q]) {
    const p = P[which[q]], { w, y, worn, sheer, faint } = p, d = far(p, i, j), hard = sheer || rocky[q] > 200, e = d - (hard ? Math.max(w, 1.1) : elsewhere && w < .9 && v[q] < y - 2.4 ? .9 : w); T.v[q] = Math.max(T.v[q], worn * soft(w * .95 + .25 * faint, w * .35, d)); if (p.ledge && !rocky[q] || p.bare && Math.abs(H.at(p.x, p.z) - y) < .5) continue          // Bare ground stays as it is, unless the way comes up so steeply there that it has to go through it. The ledge of the shell is level already. And where a narrow trail lies on a high dam, the dam is a little wider, or the squares of the land would tear it. Between blocks every way is at least two meters wide, like a flight of steps that somebody has built.
    const steep = hard ? 11 : .75 + 3.2 * rocky[q] / 255 + 1.2 * faint
    if (e <= 0) v[q] = y; else { v[q] = Math.min(v[q], y + .04 + e * steep); if (e < 5) v[q] = Math.max(v[q], y - .04 - e * (v[q] < y - 3 || hard ? 7 : 1.05 + .7 * faint)) }
  }
  yield
  // Below boards the land gives way, so that nowhere a hump of it stands higher than the feet.
  for (const { points } of ways) for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k], whole = a.deck && b.deck; if (!whole && !(elsewhere && (a.deck || b.deck)) || a.under || b.under || a.how === 'ride' || (whole ? a : a.deck ? a : b).how === 'stones') continue; const long = Math.hypot(b.x - a.x, b.z - a.z), n2 = Math.max(1, Math.ceil(long / .5)), ux = (b.x - a.x) / (long || 1), uz = (b.z - a.z) / (long || 1)
    // Where a steep stair comes from the land onto boards, the land in front of them stays as it is. Between the last board and the land, every place gives way only as far as the step above it.
    const steep = Math.abs(b.y - a.y) > .3 * long, first = steep && !points[k - 2]?.deck, last = steep && !points[k + 1]?.deck
    // This holds for the first and the last meters behind such a stair, too: whatever lies in front of its first step stays, although the next steps, or the boards behind them, are near enough to lower it.
    let front = null, back = null; { let s = k - 1, e = k; while (k - s < 5 && points[s - 1]?.deck) s--; while (e - k < 4 && points[e + 1]?.deck) e++; const edge = (p, q) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return Math.abs(q.y - p.y) > .3 * l ? [p.x, p.z, (q.x - p.x) / l, (q.z - p.z) / l] : null }; if (!points[s - 1]?.deck) front = edge(points[s], points[s + 1]); if (!points[e + 1]?.deck) back = edge(points[e], points[e - 1]) }
    const outside = (g, x, z) => g && (x - g[0]) * g[2] + (z - g[1]) * g[3] < 0
    for (let m = 0; m <= n2; m++) { const t = m / n2, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t) - .12, z = lerp(a.z, b.z, t), w = a.wide / 2 + .1, r = w + 1.6; for (let j = Math.max(0, Math.floor(H.row(z - r))); j <= Math.min(n - 1, H.row(z + r)); j++) for (let i = Math.max(0, Math.floor(H.col(x - r))); i <= Math.min(n - 1, H.col(x + r)); i++) { const q = j * n + i; if (shelly[q]) continue; const dx = H.x(i) - x, dz = H.z(j) - z, d = Math.hypot(dx, dz), along = dx * ux + dz * uz + t * long; if (first && along < 0 || last && along > long || !whole && (along < 0 || along > long || Math.abs(dx * ux + dz * uz) > .3) || outside(front, H.x(i), H.z(j)) || outside(back, H.x(i), H.z(j))) continue; if (d < r) v[q] = Math.min(v[q], y + 1.15 * Math.max(0, d - w)) } }
  }
}
// #endregion

// ---------------------------------------------------------------- what stands where

// #region places
// A region says where its things are in its own measures, [u, v]. Whatever belongs to a fixed place says { world: [x, z] }, and whatever is on the shell { shell: [turn, how far out, how high] }.
export const spotIn = place => spec => Array.isArray(spec) ? place.place(...spec) : spec.world ? placed(place, spec.world) : spec.at !== undefined ? spec.at ? place.place(...spec.at) : [0, 0] : null
// A point that is written in coordinates of the first island, [x, z] or [x, y, z]: where is it, if this region lies somewhere else?
export const placed = (place, w) => !place.here || place.shell ? w : w.length === 3 ? (([x, z]) => [x, w[1], z])(place.here(w[0], w[2])) : place.here(...w)
export const shellSpot = ([t, far, up = 0]) => onLedge(t, far, up)

// The wonders of all regions. The reader can move one, { harp: [30, 140] }, or take it away, { ship: false }.
// By how many degrees has a district been turned, on a night where it lies somewhere else?
const bearing = (place, [x, z]) => { const [a, b] = place.here(x, z), [c, d] = place.here(x, z + 1); return place.shell ? 0 : Math.atan2(c - a, d - b) / TAU * 360 }
export function wondersOf(places, given) {
  const all = places.flatMap(place => (place.wonders ?? []).map(w => {
    const p = w.shell ? shellSpot(w.shell) : w.world ? (([x, z]) => [x, null, z])(placed(place, w.world)) : (([x, z]) => [x, null, z])(place.place(...w.at)), own = given[w.key], turned = (w.turn ?? 0) + (w.shell || w.world && !place.here ? 0 : w.world ? bearing(place, w.world) : Math.atan2(...place.out) / TAU * 360)          // 0: it looks out to the sea
    // On our island the wreck lies so that one sees the shell through its open end. On another one the shell stands on another side of the landing, so the wreck turns to it. swing: by how many degrees, and whatever leads through it turns with it.
    const at = Array.isArray(own) ? own : [p[0], p[2]], swing = places.chart && w.turns === 'shell' ? ((Math.atan2(-at[0], -at[1]) / TAU * 360 - turned) % 360 + 540) % 360 - 180 : 0
    // scales: it has been composed with its district, so it is as large as the district is on this floor. size tells whoever draws it.
    const k = w.scales ? place.size ?? 1 : 1, own_ = k === 1 ? w : { ...w, size: k, high: k * w.high, near: k * w.near, ...w.room && { room: k * w.room }, ...w.keep && { keep: k * w.keep }, ...w.free && { free: k * w.free } }
    return own === false ? null : { ...own_, region: place.key, at: Array.isArray(own) ? [...own] : [p[0], p[2]], y: p[1] ?? w.y ?? null, fixed: !!(w.world || w.shell), moved: Array.isArray(own), turn: turned + swing, ...swing && { swing }, keep: Array.isArray(own) ? own_.near * .7 : own_.keep ?? own_.near * .72 }
  }).filter(Boolean))
  for (const key in given) if (!places.some(p => p.wonders?.some(w => w.key === key))) { const near = nearest(key, places.flatMap(p => p.wonders?.map(w => w.key) ?? [])); fail('E604', `atlas({ wonders }) knows nothing called '${key}'`, near ? `Did you mean '${near}'?` : `There are ${places.flatMap(p => p.wonders?.map(w => w.key) ?? []).join(', ')}.`) }
  return all
}
// Whatever is large gets level ground of its own (chapter 8). The land around it stays what it was.
export function withRooms(sketch, wonders) {
  const rooms = wonders.filter(w => w.room && !(w.shell && !w.moved)).map(w => ({ x: w.at[0], z: w.at[1], r: w.room, soft: Math.max(5, w.room * .8), y: w.moved || w.y === null ? null : w.y }))
  for (const p of sketch.places) for (const [u, v, r, edge = 6] of p.levels ?? []) { const [x, z] = p.place(u, v); rooms.push({ x, z, r, soft: edge, y: null }) }          // level ground for something that stands over the way
  rooms.push({ x: CHAMBER.at[0], z: CHAMBER.at[1], r: CHAMBER.wide + .4, soft: .9, y: CHAMBER.y, round: true })
  for (const q of rooms) q.y ??= Math.max(.4, sketch.base(q.x, q.z).y)
  // A court with straight sides. Only what is round by itself, such as a room in a wall, stays round.
  const flat = (x, z, y) => { for (const q of rooms) { if (q.round) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + q.soft) y = lerp(y, q.y, soft(q.r + q.soft, q.r, d)) } else if (Math.max(Math.abs(x - q.x), Math.abs(z - q.z)) < q.r) y = q.y } return y }, { height: H } = sketch, height = { cell: 2, n: H.n, v: H.v.slice(), middle: H.middle }
  for (const q of rooms) { const m = q.r + q.soft; for (let j = Math.max(0, Math.floor(H.row(q.z - m))); j <= Math.min(H.n - 1, H.row(q.z + m)); j++) for (let i = Math.max(0, Math.floor(H.col(q.x - m))); i <= Math.min(H.n - 1, H.col(q.x + m)); i++) { const k = j * H.n + i; if (sketch.first.v[k] !== sketch.whorl) height.v[k] = flat(H.x(i), H.z(j), height.v[k]) } }
  const base = (x, z) => { const b = sketch.base(x, z); b.y = flat(x, z, b.y); return b }
  // posts: feet, pillars and whatever else of a district is solid, [u, v, how far a way keeps away]. On the first floor its ways have been laid by hand between them, so only on other floors somebody has to look out for them.
  const posts = sketch.places.chart ? sketch.places.flatMap(p => (p.posts ?? []).map(([u, v, r]) => ({ at: p.place(u, v), keep: r * (p.size ?? 1), cost: 14 }))) : []
  return { ...sketch, base, level: flat, height: reading(height), rooms: [...wonders.filter(w => w.keep > 0).map(w => ({ at: w.at, keep: w.keep })), ...posts], levels: rooms }
}
// #endregion

// ---------------------------------------------------------------- what one can stand on

// #region floors
// The floors that hang over the land, as strips for whoever walks (ways.js): up to three meters long, from [x, y, z] to [x, y, z]. At a corner lies a landing, the steeper the stair the shorter, or its edge would be a step that is too high.
export function floorsOf(ways) {
  const out = [], strays = (P, i, j) => { const a = P[i], b = P[j], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; let most = 0; for (let k = i + 1; k < j; k++) most = Math.max(most, Math.abs((P[k].x - a.x) * (b.z - a.z) - (P[k].z - a.z) * (b.x - a.x)) / l, .6 * Math.abs(P[k].y - lerp(a.y, b.y, Math.hypot(P[k].x - a.x, P[k].z - a.z) / l))); return most }          // to the side, and in height
  for (const P of ways) for (let i = 0; i < P.length - 1;) {
    if (!P[i].deck) { i++; continue }
    let j = i + 1; while (j < P.length - 1 && P[j].deck && j - i < 3 && strays(P, i, j + 1) < .16) j++
    const strip = (a, b, m) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l * .3, dz = (b.z - a.z) / l * .3; out.push({ from: [a.x - dx, a.y, a.z - dz], to: [b.x + dx, b.y, b.z + dz], wide: m.wide, on: m.under && !m.inside || m.how === 'stones' ? 'stone' : 'wood', how: m.how, ...m.under && { under: true } }); return [dx, dz] }
    if (i > 0 && !P[i - 1].deck && !P[i].under) { strip(P[i - 1], P[i], P[i]); if (P[i].lid && P[i - 2] && !P[i - 2].deck) strip(P[i - 2], P[i - 1], P[i - 1]) }          // it begins at the last place that is still on the land
    const a = P[i], b = P[j], [dx, dz] = strip(a, b, a); if (a.lid && !b.deck && P[j + 1] && !P[j + 1].deck) strip(b, P[j + 1], b)          // beside a lid the land falls away into the passage, so both of its ends reach a step farther
    const c = P[j + 1]; if (c && P[j].deck) { const m = Math.hypot(c.x - b.x, c.z - b.z) || 1, turn = (dx * (c.x - b.x) + dz * (c.z - b.z)) / .3 / m; const flat = Math.min(2.6, 1.1 / Math.max(.1, Math.abs(b.y - a.y) / Math.max(.3, Math.hypot(b.x - a.x, b.z - a.z)))); if (turn < .75) out.push({ from: [b.x - dx * flat, b.y, b.z - dz * flat], to: [b.x + dx * flat, b.y, b.z + dz * flat], wide: Math.max(a.wide, 1.6), on: 'wood', how: 'landing', ...a.under && { under: true } }) }
    i = j
  }
  return out
}
// #endregion

// #region hallfloor
// The roof of the great hollow cap. One gets there by its stair.
export const capFloor = world => { const p = world.trails.all.find(w => w.key === 'cap')?.points.find(p => p.mid); if (!p) return []; const [x, z] = p.mid; return roofOf([x, world.tables.height.at(x, z), z], doorTurn(p)) }
// The floor inside of the shell: 24 strips like the slices of a cake, from the column in its middle to the wall.
export const hallFloor = y => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = hallRim(a), c = Math.sin(a), d = Math.cos(a); return { from: [4.4 * c, y, 4.4 * d], to: [r * c, y, r * d], wide: 1.06 * TAU * r / 24, on: 'stone', how: 'cave', under: true } })
// #endregion

// The large island itself is a page of lines that read each other (island.js). Its steps stand in this file.
export { island, atlas, ranges } from './island.js'
export { cheapest, calm }
