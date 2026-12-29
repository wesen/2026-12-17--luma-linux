// Biotope: what grows where. A biotope is a list of layers, from giants down to what covers the ground. Each layer says who grows there, how far apart, and how dense:
// as a number, or as a lambda that is told facts about the spot. How steep is it? How far is it to the next wall, to the water, to the way, to the next trunk? How much shade is there?
// The large ones take their room first. The small ones fill what is left, or seek the large ones. This file draws nothing: what has grown is one list of numbers for each layer.
import { api, asks, part, field, compile, reader, kindOf, stateOf, fail, nearest, noise, clamp, mix, ease, arrangement, hash } from './core.js'
import { shape, Sheet } from './shapes.js'
import { along, walkOf, chased } from './ways.js'
import { groundOf } from './soils.js'
import { chart, chartOf } from './chart.js'

const FAR = 99, TAU = 2 * Math.PI
// Growing takes long. So it is written as a function* that pauses again and again. Whoever cannot wait does all steps at once, and the page does a few of them in every picture (lab.js).
export const all = steps => { for (;;) { const s = steps.next(); if (s.done) return s.value } }
// Three whole numbers become one random number from 0 to 1. The same three always give the same one, so it does not matter in which order the spots are visited.
const dice = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967296 }

// ---------------------------------------------------------------- a biotope

// #region sizes
// What is usual for each size. apart: meters from one to the next. clear: how far they stay away from the edge of the way. steep: the steepest slope on which they stand. wet: how deep the water may be. reach: from how far away it is worth drawing them.
// thick: how much they follow the rhythm of thick and open. lean: how much they lean with the ground, from 0 to 1.
const SIZES = {
  giant: { apart: 17, clear: 2.6, steep: .65, wet: 0, reach: 500, thick: 1, lean: 0, variants: 3 }, rock: { apart: 6, clear: .5, steep: .95, wet: 1.2, reach: 220, thick: .6, lean: .3, variants: 3 }, tree: { apart: 5.5, clear: 1.2, steep: .8, wet: 0, reach: 170, thick: 1, lean: .1, variants: 3 },
  bush: { apart: 1.8, clear: .45, steep: 1.05, wet: 0, reach: 75, thick: .85, lean: .35, variants: 3 }, herb: { apart: 1, clear: .02, steep: 1.1, wet: 0, reach: 42, thick: .3, lean: .6, variants: 2 }, hanging: { apart: 1.9, clear: -1, steep: 99, wet: 0, reach: 110, thick: 0, lean: 0, variants: 3 },
  cover: { apart: .62, clear: -.3, steep: 1.1, wet: 0, reach: 25, thick: 0, lean: .8, variants: 2 },
}
const ORDER = Object.keys(SIZES)
// So many triangles may the finest form of one of them have on the card (thicket.js).
const BUDGET = { giant: 4200, rock: 240, tree: 1400, bush: 560, herb: 380, hanging: 480, cover: 160 }
// #endregion
const OPTIONS = { name: null, apart: null, dense: 1, patches: 0, share: .42, size: [.75, 1.25], lean: null, around: null, within: 1.6, on: null, clear: null, steep: null, wet: null, solid: null, shade: null, thick: null, reach: null, sway: null, shadow: null, variants: null, turn: null, sink: 0, triangles: null, flat: false, why: null }
const nameOf = p => { const s = stateOf(p); return s.alias ?? s.name }
const layer = (size, word) => { const read = asks('.' + word, OPTIONS, (s, who, how) => {
  const list = [who].flat(); for (const p of list) if (kindOf(p) !== 'part') fail('E540', `.${word}() of a biotope takes a part, or a list of parts, not a ${kindOf(p)}`, `For example .${word}(kit.${{ giant: 'elder', rock: 'crag', tree: 'umbrella', bush: 'broadleaf', herb: 'fernlet', hanging: 'climber', cover: 'tussock' }[size]}()).`)
  const usual = SIZES[size], own = Object.fromEntries(Object.keys(usual).map(k => [k, how[k] ?? usual[k]])), name = how.name ?? nameOf(list[0])
  return { layers: [...s.layers, { ...how, ...own, name, size, size_: how.size, who: list, on: how.on ?? (size === 'hanging' ? 'rim' : 'ground') }] }
}); return (s, who, how) => read(s, who, renamed(how)) }
// The size of a patch had another name for a while.
const renamed = how => { if (!how || !('drifts' in how)) return how; const { drifts, ...rest } = how; return { patches: drifts, ...rest } }

// #region biotope
export const biotope = api('biotope', {
  start: title => { if (typeof title !== 'string' || !title.trim()) fail('E541', 'biotope() takes a name', "For example biotope('Old wood')."); return { title, layers: [], floor: {}, soil: null } },
  methods: {
    giants: layer('giant', 'giants'), rocks: layer('rock', 'rocks'), trees: layer('tree', 'trees'), bushes: layer('bush', 'bushes'), herbs: layer('herb', 'herbs'), hanging: layer('hanging', 'hanging'), cover: layer('cover', 'cover'),
    // The ground takes other colors in places: a share from 0 to 1 for each name of the palette, as a number or as a lambda that gets facts about the spot.
    floor: (s, shares) => kindOf(shares) === 'object' ? { floor: { ...s.floor, ...shares } } : fail('E548', `.floor() takes a share for each color, not a ${kindOf(shares)}`, 'For example .floor({ moss: ({ shade }) => shade, straw: 0.2 }).'),
    // The soil on which it grows, in the words of soils.js: { soil: 'litter', patch: 'moss', share: 0.4, size: 7, rock: 'beds', way: 'wood' }.
    ground: (s, soil) => { groundOf(soil); return { soil: kindOf(soil) === 'string' ? { soil } : soil } },
    // Everything of another biotope as well.
    with: (s, other) => ({ layers: [...s.layers, ...stateOf(other).layers], floor: { ...s.floor, ...stateOf(other).floor }, soil: s.soil ?? stateOf(other).soil }),
    // Whatever grew only around those that are left out goes with them.
    without: (s, ...names) => { names.forEach(n => mustHave(s, n, '.without()')); const had = s.layers.map(l => l.name); let layers = s.layers.filter(l => !names.includes(l.name)); for (let was = -1; was !== layers.length;) { was = layers.length; const there = layers.map(l => l.name); layers = layers.filter(l => { const hosts = [l.around ?? []].flat(); return !hosts.length || hosts.some(n => there.includes(n)) || !hosts.some(n => had.includes(n)) }) } return { layers } },
    // Other values for one layer.
    change: (s, name, given) => { const how = renamed(given); mustHave(s, name, '.change()'); for (const k in how) if (!(k in OPTIONS)) fail('E141', `.change() has no option called '${k}'`, near(k, Object.keys(OPTIONS))); return { layers: s.layers.map(l => l.name === name ? { ...l, ...how, size: l.size, size_: how.size ?? l.size_ } : l) } },
  },
  gives: { title: s => s.title, layers: s => s.layers, names: s => s.layers.map(l => l.name), on: s => (land, how = {}) => growing(biotope.from(s), land, how) },
  docs: {
    $: 'What grows where, in layers from large to small', giants: 'What stands above everything else. .giants(kit.elder(), { apart: 17, dense: 0.8 }). dense is a share from 0 to 1, or a lambda that gets facts about the spot', rocks: 'Stones and crags', trees: 'What is as high as a house', bushes: 'What is as high as somebody who walks by',
    herbs: 'What is as high as a knee', cover: 'What covers the ground', hanging: 'What hangs down over an edge', floor: "Other colors for the ground, as a share for each name: .floor({ moss: ({ shade }) => shade })", ground: "The soil on which it grows: .ground({ soil: 'litter', patch: 'moss', share: 0.4, size: 7 }). patch is a second soil that covers a share of the land, in patches of so many meters. rock is what shows where it is steep, and way the color of a trodden way", with: 'All layers of another biotope as well', without: 'Leave out layers, by name', change: "Other values for one layer: .change('fernlet', { apart: 2 })", title: 'Its name', layers: 'The layers, as they were written', names: 'The names of all layers', on: 'on(land, { way, water, … }): what grows on this land, as numbers',
  },
})
// #endregion
const near = (name, names) => { const n = nearest(String(name), names); return n ? `Did you mean '${n}'?` : `There are ${names.slice(0, 12).join(', ')}.` }
const mustHave = (s, name, who) => { if (!s.layers.some(l => l.name === name)) fail('E542', `${who} speaks of '${name}', and no layer has this name`, near(name, s.layers.map(l => l.name))) }

// #region vista
// A composed view. from: where one stands, as a second of the walk, as ['gorge', 4], or as a point. to: what one looks at, [x, y, z]. In between, nothing grows into the view.
// frame: a part, or two, that stands dark and near at its left and right side. calm: so many meters around the middle, and in front of it, where nothing but the cover of the ground grows. Behind the goal there are no trees, so that its outline stands against the sky. who: somebody small beside what one looks at, to show how large it is.
export const vista = asks('vista', { wide: 36, frame: null, side: 'both', near: 5.5, size: 1, calm: 0, who: null, eyes: 1.6, title: null }, (from, to, how) => {
  if (!Array.isArray(to) || to.length !== 3) fail('E543', 'a vista looks at a point [x, y, z]', "For example vista(['lake', 8], [0, 12, -70])."); if (!['left', 'right', 'both'].includes(how.side)) fail('E543', `a frame stands at the left, the right or both sides, not at '${how.side}'`, near(how.side, ['left', 'right', 'both']))
  return { kind: 'vista', from, to, ...how, frame: how.frame ? [how.frame].flat() : null }
})
// #endregion

// ---------------------------------------------------------------- facts of a spot

// #region nearest
// For every cell of a grid, the nearest cell that is marked. Two sweeps over the grid are enough: each cell asks its neighbors which one they have found.
const closest = (n, m, marked) => all(sweeps(n, m, marked))
function* sweeps(n, m, marked) {
  const at = new Int32Array(n * m).fill(-1), far = new Float32Array(n * m).fill(1e9); for (let q = 0; q < n * m; q++) if (marked[q]) { at[q] = q; far[q] = 0 }
  const ask = (q, i, j, r) => { const s = at[r]; if (s < 0) return; const dx = s % n - i, dz = (s / n | 0) - j, d = dx * dx + dz * dz; if (d < far[q]) { far[q] = d; at[q] = s } }
  for (let turn = 0; turn < 2; turn++) {
    for (let j = 0; j < m; j++) { if (j % 16 === 0) yield; for (let i = 0; i < n; i++) { const q = j * n + i; if (i) ask(q, i, j, q - 1); if (j) { ask(q, i, j, q - n); if (i) ask(q, i, j, q - n - 1); if (i < n - 1) ask(q, i, j, q - n + 1) } } for (let i = n - 2; i >= 0; i--) { const q = j * n + i; ask(q, i, j, q + 1) } }
    for (let j = m - 1; j >= 0; j--) { if (j % 16 === 0) yield; for (let i = n - 1; i >= 0; i--) { const q = j * n + i; if (i < n - 1) ask(q, i, j, q + 1); if (j < m - 1) { ask(q, i, j, q + n); if (i) ask(q, i, j, q + n - 1); if (i < n - 1) ask(q, i, j, q + n + 1) } } for (let i = 1; i < n; i++) { const q = j * n + i; ask(q, i, j, q - 1) } }
  }
  return at
}
// #endregion

// #region ground
// What is known about the ground, in a grid: its height, its slope, and how far it is to a wall, to the water and to the way.
const WALL = 1.15          // a slope of 49 degrees. Nobody walks up there
class Ground {
  *work(land, { ways, water, box, side, wide, wind, strip = null, inner = -1, cells = 62000, narrow = null }) {
    const f = this.f = reader(land), [x0, z0, x1, z1] = box, cell = this.cell = Math.max(.5, Math.sqrt((x1 - x0) * (z1 - z0) / cells)), n = this.n = Math.ceil((x1 - x0) / cell) + 1, m = this.m = Math.ceil((z1 - z0) / cell) + 1, N = n * m
    Object.assign(this, { x0, z0, water, wide, inner }); const H = this.H = new Float32Array(N), S = this.S = new Float32Array(N), GX = this.GX = new Float32Array(N), GZ = this.GZ = new Float32Array(N), use = this.use = new Uint8Array(N), way = this.way = new Float32Array(N).fill(FAR), T = this.T = new Float32Array(N).fill(-1); this.which = new Uint8Array(N); this.level = new Float32Array(N).fill(FAR)
    // The way: its points mark the cells in which they lie, and every other cell asks for the nearest one.
    if (ways.length) {
      const on = new Uint8Array(N), of = new Int32Array(N).fill(-1), P = []; ways.forEach((w, k) => { const { X, Y, Z, n: many, high } = w.line; for (let i = 0; i <= many; i++) { const a = Math.round((X[i] - x0) / cell), b = Math.round((Z[i] - z0) / cell); if (a < 0 || b < 0 || a >= n || b >= m) continue; const q = b * n + a; on[q] = 1; of[q] = P.push([X[i], Z[i], i / many * w.seconds, k, high ? Y[i] : f(X[i], Z[i])]) - 1 } })
      const at = yield* sweeps(n, m, on); for (let j = 0, q = 0; j < m; j++, yield) for (let i = 0; i < n; i++, q++) { if (at[q] < 0) continue; const x = x0 + i * cell, z = z0 + j * cell; let best = FAR, who = of[at[q]]; for (let k = Math.max(0, who - 2); k <= Math.min(P.length - 1, who + 2); k++) { const d = Math.hypot(P[k][0] - x, P[k][1] - z); if (d < best) { best = d; who = k } } way[q] = best + (narrow?.[P[who][3]] ?? 0); T[q] = P[who][2]; this.which[q] = P[who][3]; this.level[q] = P[who][4]; use[q] = best <= side && best > inner ? 1 : 0 }
    } else use.fill(1)
    for (let j = 0, q = 0; j < m; j++, yield) for (let i = 0; i < n; i++, q++) H[q] = use[q] || q % n && use[q - 1] || q >= n && use[q - n] || use[q + 1] || use[q + n] ? f(x0 + i * cell, z0 + j * cell) : NaN
    const steep = new Uint8Array(N), wet = new Uint8Array(N), dry = new Uint8Array(N); let anyWall = false, anyWet = false
    for (let j = 0, q = 0; j < m; j++, yield) for (let i = 0; i < n; i++, q++) {
      if (Number.isNaN(H[q])) continue; const h = H[q], pick = r => Number.isNaN(H[r]) ? h : H[r], l = i ? pick(q - 1) : h, r = i < n - 1 ? pick(q + 1) : h, u = j ? pick(q - n) : h, d = j < m - 1 ? pick(q + n) : h
      // The steeper one of both sides, so that the edge of a wall belongs to the wall.
      const gx = Math.abs(r - h) > Math.abs(h - l) ? r - h : h - l, gz = Math.abs(d - h) > Math.abs(h - u) ? d - h : h - u; GX[q] = gx / cell; GZ[q] = gz / cell; S[q] = Math.hypot(r - l, d - u) / (2 * cell); if (Math.hypot(GX[q], GZ[q]) > WALL) { steep[q] = 1; anyWall = true } if (water !== null) { if (h < water) { wet[q] = 1; anyWet = true } else dry[q] = 1 }
    }
    this.walls = []; for (let q = 0; q < N; q++) if (steep[q]) this.walls.push(q); this.steep = steep; this.wall = anyWall ? yield* sweeps(n, m, steep) : null; this.shore = anyWet ? yield* sweeps(n, m, wet) : null; this.trunk = new Float32Array(N).fill(FAR); this.shade = new Float32Array(N); this.thick = new Float32Array(N).fill(1); this.region = new Int8Array(N)
    // How far is it to the line between the camera and whoever goes along? strip: pairs of points.
    this.line = null; if (strip) { const on = new Uint8Array(N); for (const [a, b] of strip) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.ceil(long / cell); for (let k = 0; k <= many; k++) { const i = Math.round((mix(a[0], b[0], k / many) - x0) / cell), j = Math.round((mix(a[1], b[1], k / many) - z0) / cell); if (i >= 0 && j >= 0 && i < n && j < m) on[j * n + i] = 1 } } const at = yield* sweeps(n, m, on); this.line = new Float32Array(N); for (let q = 0; q < N; q++) this.line[q] = at[q] < 0 ? FAR : Math.hypot(at[q] % n - q % n, (at[q] / n | 0) - (q / n | 0)) * cell }
    // In the lee: is something higher in the direction from which the wind comes?
    this.lee = new Float32Array(N); const [wx, wz] = wind; for (let q = 0; q < N; q++) { if (q % 4096 === 0) yield; if (Number.isNaN(H[q])) continue; let up = 0; for (let k = 1; k <= 4; k++) { const i = q % n + Math.round(wx * k * 4 / cell), j = (q / n | 0) + Math.round(wz * k * 4 / cell); if (i < 0 || j < 0 || i >= n || j >= m) break; const h = H[j * n + i]; if (h - H[q] - k > up) up = h - H[q] - k } this.lee[q] = clamp(up / 3) } return this
  }
  cellOf(x, z) { const i = Math.round((x - this.x0) / this.cell), j = Math.round((z - this.z0) / this.cell); return i < 0 || j < 0 || i >= this.n || j >= this.m ? -1 : j * this.n + i }
  // Between four cells.
  smooth(list, x, z) { const { n, m, cell } = this, u = clamp((x - this.x0) / cell, 0, n - 1.001), v = clamp((z - this.z0) / cell, 0, m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * n + i; return (list[q] * (1 - a) + list[q + 1] * a) * (1 - b) + (list[q + n] * (1 - a) + list[q + n + 1] * a) * b }
  // How much the ground rises here in both directions, from the four cells around.
  rise(x, z, out) { const { n, m, cell, H } = this, u = clamp((x - this.x0) / cell, 0, n - 1.001), v = clamp((z - this.z0) / cell, 0, m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * n + i, h0 = H[q], h1 = H[q + 1], h2 = H[q + n], h3 = H[q + n + 1]; out[0] = ((h1 - h0) * (1 - b) + (h3 - h2) * b) / cell || 0; out[1] = ((h2 - h0) * (1 - a) + (h3 - h1) * a) / cell || 0; return out }
  // Two answers that hold for a whole cell: how thick it is there, and which of several biotopes grows. They are asked once, before anything grows.
  *settle(spot, rhythm, where) {
    const { n, N = n * this.m, x0, z0, cell } = this; if (!rhythm && !where) return this; this.boxes = where ? [] : null
    for (let q = 0; q < N; q++) { if (q % 512 === 0) yield; if (!this.use[q] || !spot.read(this, x0 + q % n * cell, z0 + (q / n | 0) * cell)) continue; if (rhythm) this.thick[q] = spot.thick = rhythm(spot); if (where) { const r = this.region[q] = where(spot), i = q % n, j = q / n | 0, b = this.boxes[r] ??= [i, j, i, j]; if (i < b[0]) b[0] = i; if (i > b[2]) b[2] = i; if (j > b[3]) b[3] = j } } return this
  }
  middle(q) { return [this.x0 + q % this.n * this.cell, this.z0 + (q / this.n | 0) * this.cell] }
}
// #endregion

// #region spot
// The facts about one spot, as every lambda gets them. One of these is filled again and again, so nobody should keep it.
class Spot {
  at = { x: 0, z: 0 }; height = 0; slope = 0; wall = FAR; foot = FAR; rim = FAR; water = FAR; deep = -FAR; high = 0; way = FAR; second = -1; trunk = FAR; shade = 0; lee = 0; thick = 1; patch = 1; uphill = [0, 0]; q = -1
  constructor(whereOf) { this.whereOf = whereOf }
  get where() { return this.whereOf ? this.whereOf(this.second) : null }
  noise = (size = 8, own = 0) => noise(this.at.x / size + own * 17.3 + 40, this.at.z / size + own * 9.1 + 40)          // the rules take it out of here by name
  read(g, x, z) {
    const q = this.q = g.cellOf(x, z), { n, cell, x0, z0 } = g; if (q < 0 || !g.use[q]) return false; this.at.x = x; this.at.z = z; this.height = g.H[q]; this.slope = g.S[q]; this.wall = this.foot = this.rim = FAR
    if (g.wall && g.wall[q] >= 0) { const s = g.wall[q], dx = x - x0 - s % n * cell, dz = z - z0 - (s / n | 0) * cell, d = Math.sqrt(dx * dx + dz * dz), up = g.GX[s], over = g.GZ[s]; this.wall = g.steep[q] ? 0 : d; this.uphill[0] = up; this.uphill[1] = over; if (dx * up + dz * over < 0) this.foot = d; else this.rim = d }
    this.high = g.water === null ? this.height : this.height - g.water; this.deep = g.water === null ? -FAR : -this.high; if (!g.shore) this.water = FAR; else if (this.deep > 0) this.water = 0; else { const s = g.shore[q], dx = x - x0 - s % n * cell, dz = z - z0 - (s / n | 0) * cell; this.water = Math.sqrt(dx * dx + dz * dz) }
    this.way = g.smooth(g.way, x, z); this.second = g.T[q]; this.trunk = g.trunk[q]; this.shade = g.shade[q]; this.lee = g.lee[q]; this.thick = g.thick[q]; return true
  }
}
// #endregion

// ---------------------------------------------------------------- how large is it?

// #region measured
// The size of a thing at scale 1: how high it is, how far its crown reaches, and how thick it is where somebody would run into it.
const sizes = new WeakMap()
const lookOf = (thing, seed) => { const list = []; compile(part('one').emit(thing), { seed, ground: () => 0 }).each(c => c.shape && list.push(c)); return list }
function measured(thing) {
  let was = sizes.get(stateOf(thing)); if (was) return was; let top = 0, crown = 0, low = 0; const slice = [], foot = [], all = [], fine = typeof stateOf(thing).set.shape === 'function' && stateOf(thing).set.shape.variants || stateOf(thing).set.shape?.label === 'bed'
  for (const c of lookOf(thing.detail(fine ? .5 : .08), 1)) { const { position: p } = c.shape.mesh(), m = c.matrix; for (let i = 0; i < p.length; i += 3) { const x = m[0] * p[i] + m[4] * p[i + 1] + m[8] * p[i + 2] + m[12], y = m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13], z = m[2] * p[i] + m[6] * p[i + 1] + m[10] * p[i + 2] + m[14], r = Math.hypot(x, z); all.push(x, y, z); if (y > top) top = y; if (y < low) low = y; if (r > crown) crown = r; if (y > .5 && y < 1.9) slice.push(r); if (y < .5) foot.push(r) } }
  const at = (list, k) => list.length ? list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(k * list.length))] : 0
  // Its top: where the middle of it lies, and how wide it is. Something else may stand on it.
  let X = 0, Z = 0, n = 0, wide = 0; for (let i = 0; i < all.length; i += 3) if (all[i + 1] > .9 * top) { X += all[i]; Z += all[i + 2]; n++ } X /= n || 1; Z /= n || 1; for (let i = 0; i < all.length; i += 3) if (all[i + 1] > .9 * top) wide = Math.max(wide, Math.hypot(all[i] - X, all[i + 2] - Z))
  sizes.set(stateOf(thing), was = { top, low, crown, thick: at(slice, .6), foot: at(foot, .7), flat: [X, Z, wide] }); return was
}
// The forms of a layer: a part whose shape comes in variants gives one form for each of them. Everything else is made with several seeds.
const shelf = new WeakMap()
function variantsIn(p, n) {
  const s = stateOf(p); let mine = shelf.get(s); if (!mine) shelf.set(s, mine = new Map()); if (mine.has(n)) return mine.get(n)
  const own = typeof s.set.shape === 'function' ? s.set.shape.variants : null, list = own ? own.slice(0, Math.max(n, Math.min(own.length, 2))).map(v => ({ part: p.shape(v), seed: 1 })) : Array.from({ length: Math.min(n, 2) }, (_, k) => ({ part: p, seed: k + 1 })); mine.set(n, list); return list
}
function* variantsOf(p, n) { const list = variantsIn(p, n); for (const f of list) if (f.top === undefined) { yield; Object.assign(f, measured(f.part)) } return list }
const manyOf = ({ who, variants }) => Math.max(1, Math.round(variants / who.length))
export const formsFor = (who, variants = 1) => all(formsOf({ who: [who].flat(), variants }))          // for whoever makes a layer himself (pages.js)
function* formsOf({ who, variants }) { const list = []; for (const [kind, p] of who.entries()) for (const f of yield* variantsOf(p, manyOf({ who, variants }))) list.push({ ...f, kind }); return list }
// #endregion

// ---------------------------------------------------------------- growing

// #region growing
// Let a biotope grow on a land. The result: { kind: 'grown', layers }, and each layer has forms (what can stand there) and rows with ten numbers for each copy:
// x, y, z, turn (in radians, around the up axis), leanX and leanZ (where up points to: [leanX, √(1 − leanX² − leanZ²), leanZ]), scale, the number of its form, tone (from -1 to 1), and its region.
// biotopes: one, or a list with where: a lambda that says for a spot which of them grows there. way: one walk or several. side: how far from the way it grows, in meters. wide: half of the width of the trodden way.
// narrow: one number for each walk, if some of them are only trails: so many meters farther away everything believes to be, so it stands closer to the trail.
export const STEP = 10
// among: layers that stand there already, such as trees that somebody else has put there. Everything grows between them, in their shade, and may ask for them by name.
const GROWING = { among: [], way: null, water: null, at: [0, 0], side: 42, beyond: 0, wide: 1, seed: 1, rhythm: null, opening: 26, views: [], where: null, wind: [-1, 0], keep: [], regions: true, strip: null, narrow: null }
export const growing = asks('growing', GROWING, (what, land, how) => all(steps(what, land, how)))
// The same in small steps, for whoever wants to do something else in between: const work = growingSlowly(…); work.next() does one of them.
export const growingSlowly = asks('growing', GROWING, (what, land, how) => steps(what, land, how))
// The ground, the composed views, and all rules in the order in which they will be asked.
function* prepared(what, land, how) {
  const biotopes = [what].flat(), { water, side, wide, views } = how, ways = (how.way ? [how.way].flat() : []).map(w => walkOf('growing()', w)); for (const b of biotopes) if (kindOf(b) !== 'biotope') fail('E544', `growing() takes a biotope, or a list of them, not a ${kindOf(b)}`, "Make one with biotope('Wood').trees(kit.umbrella()).")
  let box = [how.at[0] - side, how.at[1] - side, how.at[0] + side, how.at[1] + side]; const wider = (b, k) => [b[0] - k, b[1] - k, b[2] + k, b[3] + k]
  if (ways.length) { const all = ways.flatMap(w => [Array.from(w.line.X), Array.from(w.line.Z)]), least = k => Math.min(...all.filter((_, i) => i % 2 === k).map(l => Math.min(...l))), most = k => Math.max(...all.filter((_, i) => i % 2 === k).map(l => Math.max(...l))); box = [least(0) - side, least(1) - side, most(0) + side, most(1) + side] }
  const g = yield* new Ground().work(land, { ways, water, box, side, wide, wind: how.wind, strip: how.strip, narrow: how.narrow }), way = ways[0]
  // The rhythm is felt near the way. Farther out than the opening, an open place ends, and the thick begins again.
  const thickBy = beats => { const beat = along('rhythm', beats, way); return s => { const v = clamp(beat(s.second) ?? 1); return mix(v, 1, ease(how.opening * .7, how.opening * 1.25, s.way) * .85) } }, rhythm = how.rhythm === null || !way ? null : thickBy(how.rhythm), whereOf = way?.stretches.length ? t => way.where(t) : null, spot = new Spot(whereOf); yield* g.settle(spot, rhythm, how.where)
  const windows = views.map(v => window_(v, way, g)), rules = rulesIn(biotopes)
  // Farther away only the large things grow. A coarser grid is enough for them. They are made of few triangles, and one sees them behind all others.
  const out = ways.length && how.beyond > side ? yield* new Ground().work(land, { ways, water, box: wider(box, how.beyond - side), side: how.beyond, inner: side, wide, wind: how.wind, cells: 12000, narrow: how.narrow }) : null; if (out) yield* out.settle(spot, rhythm, how.where)
  return { biotopes, ways, g, out, spot, windows, rules, thickBy }
}
// All rules of these biotopes, in the order in which they are asked: the largest things come first.
export const rulesIn = biotopes => biotopes.flatMap((b, region) => b.layers.map((l, k) => ({ ...l, region, k }))).sort((a, b) => ORDER.indexOf(a.size) - ORDER.indexOf(b.size) || a.region - b.region || a.k - b.k).map((l, order) => ({ ...l, order }))
const seedOf = (seed, l) => hash(`${seed} ${l.region} ${l.k} ${l.name}`)
function* steps(what, land, how) {
  const { side, wide, seed, keep } = how, { biotopes, ways, g, out, spot, windows, rules } = yield* prepared(what, land, how), layers = [], things = new Room(), frames = []
  // First the frames of the composed views, so that everything else grows around them.
  windows.forEach(w => { for (const f of w.stands) frames.push(f) }); if (frames.length) layers.push(framed(frames, things, g))
  for (const l of how.among) { const takes = f => l.size === 'rock' ? f.foot * .8 : l.size === 'tree' || l.size === 'giant' ? f.thick : 0; layers.push(l); for (let i = 0; i < l.rows.length; i += STEP) { const r = Math.max(.25, takes(l.looks[l.rows[i + 7]])) * l.rows[i + 6]; things.put(l.rows[i], l.rows[i + 2], r, l.rows[i + 1]) } stand(g, l.rows, l.looks, takes, l) }
  for (const l of rules) {
    const how_ = { spot, seed: seedOf(seed, l), windows, things, layers, wide, keep, ways: ways.length, regions: how.regions, narrow: how.narrow }, made = yield* grow(l, { ...how_, g })
    if (out && l.reach > side && ['giant', 'tree', 'rock'].includes(l.size)) { const more = yield* grow(l, { ...how_, g: out }); made.from = joinedFrom(made, more); made.rows = joinedRows(made.rows, more.rows); made.off = joinedRows(made.off, more.off) } layers.push(made)
  }
  return grownOf(merged(layers.filter(l => !how.among.includes(l))), g, yield* floorOf(biotopes, g, spot), soilsOf(biotopes, g))
}
// #region square
// One square of a land that has no end (../luma/ecology.js). It grows with a margin around it. Every spot has random numbers of its own, so two neighbors find the same plants in their common margin, and nobody has to know more of the land.
// Along a way without an end, the rules know three more facts about a spot: meters after the beginning, aside: meters to the right of the way, and group: how deep it lies in a group of plants, from 0 to 1.
class Here extends Spot { meters = 0; aside = 0; group = 0; constructor() { super(null) } read(g, x, z) { if (!super.read(g, x, z)) return false; this.meters = this.second; this.aside = g.aside[this.q]; this.group = g.group[this.q]; return true } }
// box: [x0, z0, x1, z1]. measure(x, z): how far the way is from there, how high it lies, and then these three, as an array. where(spot): which of the biotopes grows there, as its number, or -1 for none. rhythm(spot): how thick it is, from 0 to 1.
// Each step gives the layer that is complete, or nothing if it only needs a pause. The large ones come first. So whoever needs only the trees of a far square stops after them, and goes on when somebody comes nearer.
export function* squareOf(biotopes, land, { box: [x0, z0, x1, z1], margin = 18, measure, where, rhythm = null, seed = 1, water = 0, wide = 1, keep = [], windows = [], wind = [-1, 0] }) {
  const box = [x0 - margin, z0 - margin, x1 + margin, z1 + margin], cells = (box[2] - box[0]) * (box[3] - box[1]), g = yield* new Ground().work(land, { ways: [], water, box, side: 0, wide, wind, cells }), spot = new Here(), things = new Room(), layers = []; g.aside = new Float32Array(g.n * g.m); g.group = new Float32Array(g.n * g.m)
  for (let q = 0; q < g.n * g.m; q++) { if (q % 1024 === 0) yield; const [far, high, meters, aside, group] = measure(...g.middle(q)); g.way[q] = far; g.level[q] = high; g.T[q] = meters; g.aside[q] = aside; g.group[q] = group }
  yield* g.settle(spot, rhythm, where); for (let q = 0; q < g.n * g.m; q++) if (g.region[q] < 0) g.use[q] = 0
  // The dice of a layer belong to its name. So another layer above it changes nothing, and another name throws only this one again.
  const often = {}
  for (const l of rulesIn(biotopes)) {
    if (!g.boxes[l.region]) continue
    const key = l.region + l.name, nth = often[key] = (often[key] ?? 0) + 1, made = yield* grow(l, { g, spot, seed: hash(`${seed} ${l.region} ${l.name} ${nth}`), windows, things, layers, wide, keep, ways: 1, regions: true }); layers.push(made); yield Object.assign(made, { order: l.order })
  }
}
// #endregion
// Which soil lies where? One for each biotope, and for every point the number of its biotope. Beyond the grid, the nearest one goes on.
function soilsOf(biotopes, g) {
  const list = biotopes.map(b => stateOf(b).soil); if (!list.some(Boolean)) return null; let near = null
  return { list: list.map(ground => ({ ground: ground ?? {} })), at: (x, z) => { near ??= closest(g.n, g.m, g.use); const q = Math.round(clamp((z - g.z0) / g.cell, 0, g.m - 1)) * g.n + Math.round(clamp((x - g.x0) / g.cell, 0, g.n - 1)); return Math.max(0, g.region[near[q] < 0 ? q : near[q]]) } }
}
// Which color has the ground where? One share for each name and each cell of the grid.
function* floorOf(biotopes, g, spot) {
  const rules = biotopes.map(b => Object.entries(stateOf(b).floor)), list = [...new Set(rules.flatMap(r => r.map(([name]) => name)))], m = list.length, N = g.n * g.m; if (!m) return null; const share = new Float32Array(N * m)
  for (let q = 0; q < N; q++) { if (q % 512 === 0) yield; const [x, z] = g.middle(q); if (!g.use[q] || !spot.read(g, x, z)) continue; const mine = rules[g.region[q]]; if (!mine) continue; const flat = ease(.95, .55, spot.slope) * ease(.2, 1.4, spot.wall); let sum = 0; for (const [name, rule] of mine) { const v = flat * clamp((typeof rule === 'function' ? rule(spot) : rule) || 0); share[q * m + list.indexOf(name)] = v; sum += v } if (sum > 1) for (let k = 0; k < m; k++) share[q * m + k] /= sum }
  const { n, m: rows, cell, x0, z0 } = g
  return { list, share, at: (x, z, out, o) => { const u = clamp((x - x0) / cell, 0, n - 1.001), v = clamp((z - z0) / cell, 0, rows - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (j * n + i) * m, r = q + n * m; for (let k = 0; k < m; k++) out[o + k] = (share[q + k] * (1 - a) + share[q + m + k] * a) * (1 - b) + (share[r + k] * (1 - a) + share[r + m + k] * a) * b } }
}
// The same rule in two biotopes, such as the cliffs of a shore and of a gorge, is one layer in the end. So the card gets one order for both.
function merged(layers) {
  const all = new Map(); for (const l of layers) { const key = [l.name, l.reach, l.sway, l.shadow, l.triangles, ...l.forms.map(f => idOf(stateOf(f)))].join(), was = all.get(key); if (!was) all.set(key, l); else { if (was.from && l.from) was.from = joinedFrom(was, l); was.rows = joinedRows(was.rows, l.rows); was.off = joinedRows(was.off, l.off); was.biotope = Math.min(was.biotope, l.biotope) } }
  return [...all.values()]
}
const ids = new WeakMap(); let known = 0
const idOf = s => ids.get(s) ?? (ids.set(s, ++known), known)
const joinedFrom = (a, b) => [...a.from, ...b.from.map(f => ({ ...f, to: f.to + a.rows.length }))]
const joinedRows = (a, b) => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c }
// #endregion

// #region room
// Who has taken which place already? Things are kept in squares of 4 meters.
class Room {
  cells = new Map()
  put(x, z, r, y = 0) { const c = [x, z, r, y]; for (let i = Math.floor((x - r) / 4); i <= (x + r) / 4; i++) for (let j = Math.floor((z - r) / 4); j <= (z + r) / 4; j++) { const k = i * 65536 + j; (this.cells.get(k) ?? this.cells.set(k, []).get(k)).push(c) } }
  free(x, z, r, y = 0) { for (let i = Math.floor((x - r) / 4); i <= (x + r) / 4; i++) for (let j = Math.floor((z - r) / 4); j <= (z + r) / 4; j++) { const list = this.cells.get(i * 65536 + j); if (list) for (const [a, b, q, h] of list) if ((a - x) ** 2 + (b - z) ** 2 + (h - y) ** 2 < (q + r) ** 2) return false } return true }
}
// #endregion

// What a rule asks about a spot, before anybody looks at who stands there already: how much does it want to be here, from 0 to 1, and can one stand here at all?
function asker(l, seed) {
  const dense = typeof l.dense === 'function' ? l.dense : () => l.dense, wide_ = l.patches, shift = [seed % 997, seed % 613]
  // In which patch does this point lie? 1 inside of one, 0 between them, and something in between at its edge.
  const patchy = (x, z) => { if (!wide_) return 1; const v = .7 * noise(x / wide_ + shift[0], z / wide_ + shift[1]) + .3 * noise(x / wide_ * 2.7 + shift[1], z / wide_ * 2.7 + shift[0]), edge = mix(.68, .32, l.share); return clamp((v - edge + .07) / .14) }
  const wish = (f, dense_ = dense) => {
    const patch = f.patch = patchy(f.at.x, f.at.z); if (!patch) return 0; const p = dense_(f) * patch; if (typeof p !== 'number' || Number.isNaN(p)) fail('E546', `dense of '${l.name}' has to give a number, not ${typeof p === 'number' ? 'NaN' : `a ${typeof p}`}`, 'From 0, nothing grows here, to 1, as much as fits.')
    return p * (1 - l.thick * (1 - f.thick))
  }
  return { wish, stands: f => l.on === 'water' ? f.deep > 0 : f.deep <= l.wet && f.slope <= l.steep && !(f.wall === 0 && l.steep < 2) }
}
const NEARER = { giant: .5, tree: .5, rock: 1.25 }          // beside a trail trunks may stand closer, and rocks may not, because one would stumble over them
// #region grow
// One layer. Somebody proposes spots for it, and each spot is asked a few questions. Its random numbers belong to the spot, so it does not matter who was asked before.
function* grow(l, { g, spot, seed, windows, things, layers, wide, keep, ways, regions, narrow = null }) {
  const forms = yield* formsOf(l), rows = [], off = [], own = l.size === 'cover' ? null : new Room(), sizeOf = typeof l.size_ === 'function' ? l.size_ : null, [least, most] = Array.isArray(l.size_) ? l.size_ : [.75, 1.25]
  const up = Math.min(l.apart * .5, 2.4), wall = l.on === 'wall', slant = [0, 0], { wish, stands: stands_ } = asker(l, seed)
  // How much room does one of them take? The way keeps a distance, others keep theirs, and whoever walks bumps into what is solid.
  const takes = f => l.solid ?? (l.size === 'rock' ? Math.max(.12, f.foot * .8) : l.size === 'giant' || l.size === 'tree' ? Math.max(.12, f.thick) : 0), room = f => ({ giant: f.thick * 1.15, rock: f.foot * .8, tree: Math.max(.6, f.thick * 1.3), bush: Math.min(.8, f.foot * .5 + .2), herb: .16 })[l.size] ?? 0, aside = f => ({ giant: f.thick * 1.5, rock: f.foot * .75, tree: f.thick, bush: Math.min(1.2, f.crown * .45) })[l.size] ?? 0
  // a and b are the address of the spot. at: its height and its turn, if whoever proposes it knows them.
  const consider = (x, z, a, b, at = null) => {
    const roll = k => dice(a, b, seed + k), cell = g.cellOf(x, z); if (cell < 0 || !g.use[cell] || g.region[cell] !== l.region || !spot.read(g, x, z)) return
    if (at ? l.on !== 'water' && !at.on && spot.deep > l.wet : !stands_(spot)) return
    if (roll(1) >= wish(spot)) return; const patch = spot.patch
    const k = Math.min(forms.length - 1, Math.floor(roll(2) * forms.length)), f = forms[k], scale = (sizeOf ? sizeOf(spot, roll(3)) : mix(least, most, roll(3))) * mix(.78, 1.06, patch), r = room(f) * scale, y = at?.y ?? (l.on === 'water' ? g.water : g.f(x, z)); if (Number.isNaN(y)) return
    // Not on the way, not in a trunk, not where somebody wants to have room, and not in a view that somebody has composed.
    // What sits on a wall may reach out over the way, if it is higher than two people, and whatever ends below the feet is in nobody's way.
    const over = at && y - g.level[cell] > 3.6, under = at && y + f.top * scale < g.level[cell] + .2; if (ways && spot.way < wide + l.clear + aside(f) * scale * (narrow?.[g.which[cell]] ? NEARER[l.size] ?? .6 : 1) && !over && !under) return
    // Between the camera and whoever goes along there is room for a view: nothing that is higher than a meter stands nearer than two meters to this line. In a gorge it may come a little closer, or hang above.
    if (g.line && !under && f.top * scale > 1 && y - g.level[cell] < 5.5 && g.line[cell] < (wall || at?.on ? 1.2 : 2) + Math.max(takes(f), l.size === 'tree' ? f.crown * .62 : 0) * scale) return
    if (l.size === 'cover' ? !at && spot.trunk < .06 : !(at?.on || things.free(x, z, r, y)) || own && !own.free(x, z, up, y)) return
    for (const q of keep) if (Math.hypot(q[0] - x, q[1] - z) < (l.size === 'giant' ? q[5] ?? q[2] : q[2]) + (l.size === 'cover' ? 0 : r)) return
    for (const w of windows) if (w.shuts(x, y, z, y + f.top * scale, f.crown * scale, l.size)) return
    // It leans with the ground, or away from the wall on which it sits. What stands on a slope goes a little deeper into it.
    let lx = 0, lz = 0, turn = at?.turn !== undefined ? at.turn + (roll(4) - .5) * (wall ? .7 : .4) : l.turn === null ? roll(4) * TAU : (typeof l.turn === 'function' ? l.turn(spot, roll(4)) : l.turn) * Math.PI / 180, low = 0
    // Whatever hangs there, or is flat, lies on the wall: its up axis runs along the slope.
    if ((wall || l.on === 'rim') && (l.size === 'hanging' || l.flat)) { const c = 1 / Math.hypot(1, Math.min(9, at.steep)); lx = -Math.sin(at.turn) * c; lz = -Math.cos(at.turn) * c }
    else if (wall) { const a = l.lean * 1.05; lx = Math.sin(at.turn) * Math.sin(a); lz = Math.cos(at.turn) * Math.sin(a); if (l.size === 'rock') { const into = f.foot * .4 * scale; x -= Math.sin(at.turn) * into; z -= Math.cos(at.turn) * into } }
    else if (!at) { if (l.lean > 0) { const [sx, sz] = g.rise(x, z, slant), m = l.lean / Math.hypot(1, sx * l.lean, sz * l.lean); lx = -sx * m; lz = -sz * m; const h = Math.hypot(lx, lz); if (h > .7) { lx *= .7 / h; lz *= .7 / h } } low = l.on === 'water' ? 0 : l.size === 'rock' ? Math.min(.5, spot.slope * .4) * f.foot * scale : Math.min(.3, spot.slope * .25) * Math.min(1, f.foot) * scale }
    rows.push(x, y - low - l.sink * scale, z, turn, lx, lz, scale, k, clamp(2.4 * (.65 * noise(x / 9 + 5, z / 9 + 5) + .35 * roll(5) - .5), -1, 1), regions ? l.region : 0); off.push(spot.way); if (r && !at?.on) things.put(x, z, r, y); own?.put(x, z, up, y)
  }
  yield* propose(l, g, layers, seed, ways ? l.reach : Infinity, consider)
  const list = Float32Array.from(rows); if (!wall && ['giant', 'tree', 'rock'].includes(l.size)) stand(g, list, forms, takes, l)
  return { name: l.name, size: l.size, forms: forms.map(f => f.part), seeds: forms.map(f => f.seed), kinds: forms.map(f => f.kind), looks: forms.map(({ top, crown, thick, foot, flat }) => ({ top, crown, thick, foot, flat })), rows: list, off: Float32Array.from(off), solid: Math.max(0, ...forms.map(takes)), solids: forms.map(takes), sway: l.sway ?? stateOf(forms[0].part).set.sway ?? 0, shadow: l.shadow ?? !['cover', 'herb'].includes(l.size), reach: l.reach, triangles: l.triangles ?? BUDGET[l.size], why: l.why ?? whyOf(l), biotope: l.region, loose: loose(forms[0].part), wish: f => l.around || l.on === 'wall' || l.on === 'rim' ? null : stands_(f) ? clamp(wish(f)) : 0,
    // For whoever asks the rule again (askedAgain): which rows come from which rule, how much it wants to be somewhere, whether one can stand there at all, and how far from the way each of its forms stays.
    from: [{ to: list.length, near: g.inner < 0, rule: { ...l, seed, wants: wish, can: stands_, aside: forms.map(aside) } }] }
}
// A layer that has grown somewhere else (elsewhere.js) comes without its parts and without its rules, because functions cannot be sent. The number of each rule tells them, and here they stand on the same page.
export const bared = ({ wish, forms, from, ...l }) => ({ ...l, from: from.map(({ to, near, rule: { order, aside } }) => ({ to, near, order, aside })) })
export const formed = (l, rules) => { const { who, variants } = rules[l.from[0].order], n = manyOf({ who, variants }); return { ...l, forms: who.flatMap(p => variantsIn(p, n).map(f => f.part)) } }
// Shafts of light are no surface that could be cast in one piece, so they stay copies like all others.
const loose = p => stateOf(p).set.marks === 'beam'
// #endregion

// #region propose
// Who proposes the spots? Around others, on top of others, on the face of a wall, along its edge, or everywhere.
function* propose(l, g, layers, seed, reach, consider) {
  const { n, x0, z0, cell, H } = g, inside = q => q >= 0 && g.use[q] && g.region[q] === l.region && !(reach < 60 && g.way[q] > reach + 4), where = (q, k) => [x0 + (q % n + dice(q, k, seed + 7) - .5) * cell, z0 + ((q / n | 0) + dice(q, k, seed + 8) - .5) * cell]
  if (l.around) {
    const names = [l.around].flat(), hosts = layers.filter(q => names.includes(q.name)); if (!hosts.length) fail('E545', `'${l.name}' grows around '${names[0]}', and nothing of that name has grown before it`, near(names[0], layers.map(q => q.name)))
    for (const [k, h] of hosts.entries()) for (let i = 0; i < h.rows.length; i += STEP) {
      if (i % (32 * STEP) === 0) yield
      const [x, y, z, turn, , , scale, form] = h.rows.subarray(i, i + 8), look = h.looks[form]
      if (l.on === 'top' || l.on === 'front') {          // on its flat top, or at the front edge of it
        const [a, b, wide] = look.flat, r = wide * scale, X = x + scale * (a * Math.cos(turn) + b * Math.sin(turn)), Z = z + scale * (b * Math.cos(turn) - a * Math.sin(turn)), Y = y + look.top * scale - .03 * r, many = l.on === 'top' ? Math.max(1, Math.round(2.4 * (r / l.apart) ** 2)) : Math.max(1, Math.round(1.6 * r / l.apart))
        for (let j = 0; j < many; j++) { const t = l.on === 'top' ? dice(i, j, seed + 11 + k) * TAU : turn + (dice(i, j, seed + 11 + k) - .5) * 2.2, q = l.on === 'top' ? r * .78 * Math.sqrt(dice(i, j, seed + 12)) : r * .9; consider(X + q * Math.sin(t), Z + q * Math.cos(t), i * 131 + j, k, { y: Y, on: true, ...l.on === 'front' && { turn: t } }) } continue
      }
      const r0 = Math.max(.15, (look.thick || look.foot) * scale), many = Math.max(1, Math.round(TAU * (r0 + l.within / 2) * l.within / l.apart ** 2)); for (let j = 0; j < many; j++) { const a = dice(i, j, seed + 11 + k) * TAU, r = r0 + .1 + l.within * dice(i, j, seed + 12) ** 1.4; consider(x + r * Math.sin(a), z + r * Math.cos(a), i * 131 + j, k) }
    }
  } else if (l.on === 'wall' || l.on === 'rim') for (const [k, q] of g.walls.entries()) {
    if (k % 256 === 0) yield; if (!inside(q)) continue; const gx = g.GX[q], gz = g.GZ[q], up = Math.hypot(gx, gz), turn = Math.atan2(-gx, -gz)
    // A wall has more surface than the map shows: this many times as much.
    if (l.on === 'wall') { const many = cell * cell * Math.hypot(1, up) / l.apart ** 2 * 1.7, sure = Math.floor(many); for (let k = 0; k <= sure; k++) if (k < sure || dice(q, k, seed + 6) < many - sure) { const [x, z] = where(q, k), at = { turn, steep: up }
      // On an upright wall, a point of the map says nothing about the height. It lies anywhere between the foot and the edge.
      if (up > 5) { const near = [q, q - 1, q + 1, q - n, q + n].map(r => H[r]).filter(Number.isFinite), low = Math.max(Math.min(...near), (g.water ?? -Infinity) - l.wet), high = Math.max(...near); if (high <= low) continue; at.y = mix(low, high, dice(q, k, seed + 9)) } consider(x, z, q, k, at) } }
    else { const i = Math.round(q % n + 1.3 * gx / up), j = Math.round((q / n | 0) + 1.3 * gz / up), r = j * n + i; if (i < 0 || j < 0 || i >= n || j >= g.m || g.steep[r] || !(H[r] >= H[q]) || dice(q, 0, seed + 6) > 1.6 * cell / l.apart) continue; consider(x0 + (i - .8 * gx / up) * cell, z0 + (j - .8 * gz / up) * cell, q, 0, { turn, steep: up, y: H[r] - .04 }) }
  } else {
    // The ground is cut into squares as wide as the layer is apart, and each of them gets one chance, at a random point inside.
    const s = l.apart, [i0, j0, i1, j1] = g.boxes ? g.boxes[l.region] ?? [0, 0, -1, -1] : [0, 0, n, g.m], a0 = Math.floor((x0 + i0 * cell) / s) - 1, b0 = Math.floor((z0 + j0 * cell) / s) - 1, a1 = Math.ceil((x0 + (i1 + 1) * cell) / s) + 1, b1 = Math.ceil((z0 + (j1 + 1) * cell) / s) + 1
    for (let b = b0; b < b1; b++, yield) for (let a = a0; a < a1; a++) { const x = (a + .5 + .92 * (dice(a, b, seed + 7) - .5)) * s, z = (b + .5 + .92 * (dice(a, b, seed + 8) - .5)) * s; if (inside(g.cellOf(x, z))) consider(x, z, a, b) }
  }
}
// #endregion

// Whoever stands there now throws shade, and is a trunk for all who come later.
function stand(g, rows, forms, takes, l) {
  for (let i = 0; i < rows.length; i += STEP) {
    const x = rows[i], z = rows[i + 2], f = forms[rows[i + 7]], s = rows[i + 6], solid = takes(f) * s, crown = l.shade ?? (l.size === 'rock' ? 0 : f.crown * s * .85), R = Math.max(solid + 7, crown), n = Math.ceil(R / g.cell), a = Math.round((x - g.x0) / g.cell), b = Math.round((z - g.z0) / g.cell)
    for (let j = Math.max(0, b - n); j <= Math.min(g.m - 1, b + n); j++) for (let k = Math.max(0, a - n); k <= Math.min(g.n - 1, a + n); k++) { const q = j * g.n + k, d = Math.hypot(k - a, j - b) * g.cell; if (d - solid < g.trunk[q]) g.trunk[q] = Math.max(0, d - solid); if (d < crown) g.shade[q] = 1 - (1 - g.shade[q]) * (1 - .8 * ease(crown, crown * .5, d)) }
  }
}
// #endregion

// The rule of a layer in words, for whoever asks.
export const whyOf = l => `${l.around ? `Grows around ${[l.around].flat().join(' and ')}, not farther than ${l.within} m away` : l.on === 'rim' ? 'Hangs over every edge' : l.on === 'wall' ? 'Sits on steep places' : l.on === 'top' ? `Grows on top of ${[l.around].flat().join(' and ')}` : l.on === 'front' ? `Hangs over the edge of ${[l.around].flat().join(' and ')}` : l.on === 'water' ? 'Lies on the water' : `At least ${l.apart} m from one to the next`}${l.patches ? `, in patches of about ${l.patches} m` : ''}.${typeof l.dense === 'function' ? ` How dense: ${String(l.dense).replace(/\s+/g, ' ')}` : ''}`

// ---------------------------------------------------------------- asking again

// #region again
// Everything has grown. Would this one still be here if one thing were different? Its rule can be asked again, because the facts are known: the ground is measured once more in the same way, and a trunk counts only if it was there before.
// layers: what has grown on this ground, in the order in which it has grown. The answers speak of row i of a layer, which is its place in the list times STEP.
//   origin(layer, i)          where its random numbers come from: { rule, luck, x, z, host }. host: the one around whom it grows
//   facts(layer, i)           the facts of its spot, as its rule has got them
//   stays(layer, i, facts)    would it be here with these facts? wants: another density than that of the rule
//   spread(name)              the values that a fact has in the whole region, from the smallest to the largest, in 24 steps of equal shares
export const askedAgain = asks('growing', GROWING, (what, land, how) => layers => {
  const { g, out, spot, thickBy, rules } = all(prepared(what, land, how)), { wide, narrow } = how, fromOf = (layer, i) => layer.from.find(f => i / STEP < f.to), standing_ = l => ['giant', 'tree', 'rock'].includes(l.rule.size) && l.rule.on !== 'wall'; let shown = null
  for (const { from = [] } of layers) for (const f of from) if (!f.rule) { const l = rules[f.order], seed = seedOf(how.seed, l), { wish, stands } = asker(l, seed); f.rule = { ...l, seed, wants: wish, can: stands, aside: f.aside } }          // it has grown somewhere else
  const pieces = layers.flatMap(layer => { let first = 0; return (layer.from ?? []).map(f => { const p = { ...f, first, layer }; first = f.to; return p }) }), many = layers.filter(l => l.from)
  // Trunks and shade as they were before a rule was asked.
  const before = ({ rule: { order }, near }) => {
    const on = near ? g : out, key = `${order} ${near}`; if (shown === key) return on; shown = key; on.trunk.fill(FAR); on.shade.fill(0)
    for (const p of pieces.filter(p => p.near === near && p.rule.order < order && standing_(p)).sort((a, b) => a.rule.order - b.rule.order)) stand(on, p.layer.rows.subarray(p.first * STEP, p.to * STEP), p.layer.looks, f => p.layer.solids[p.layer.looks.indexOf(f)], p.rule); return on
  }
  const origins = new WeakMap(), origin = (layer, i) => { let known = origins.get(layer); if (!known) origins.set(layer, known = new Map()); if (!known.has(i)) known.set(i, found(layer, i)); return known.get(i) }
  function found(layer, i) {
    const from = fromOf(layer, i), { rule: l, near } = from, { seed } = l, on = near ? g : out, { n, x0, z0, cell, H } = on, [X, , Z, , , , scale, form] = layer.rows.subarray(i, i + STEP), same = (x, z) => Math.abs(x - X) < 1e-3 && Math.abs(z - Z) < 1e-3, is = (x, z, a, b, more) => ({ rule: l, near, form, scale, x, z, luck: dice(a, b, seed + 1), host: null, ...more })
    if (l.around) {
      const names = [l.around].flat(), hosts = rules.filter(q => names.includes(q.name) && q.order < l.order).map(q => many.find(h => h.name === q.name))          // a rule by which nothing has grown counts as well
      for (const [k, h] of hosts.entries()) if (h) for (let q = 0; q < h.rows.length; q += STEP) {
        const x = h.rows[q], z = h.rows[q + 2]; if (Math.abs(x - X) > 16 || Math.abs(z - Z) > 16) continue; const turn = h.rows[q + 3], s = h.rows[q + 6], look = h.looks[h.rows[q + 7]], host = { layer: h, i: q }
        if (l.on === 'top' || l.on === 'front') { const [a, b, broad] = look.flat; if (Math.hypot(x + s * (a * Math.cos(turn) + b * Math.sin(turn)) - X, z + s * (b * Math.cos(turn) - a * Math.sin(turn)) - Z) < broad * s) return { ...is(X, Z, 0, 0, { host }), luck: null }; continue }
        const r0 = Math.max(.15, (look.thick || look.foot) * s), some = Math.max(1, Math.round(TAU * (r0 + l.within / 2) * l.within / l.apart ** 2)); for (let j = 0; j < some; j++) { const a = dice(q, j, seed + 11 + k) * TAU, r = r0 + .1 + l.within * dice(q, j, seed + 12) ** 1.4, u = x + r * Math.sin(a), v = z + r * Math.cos(a); if (same(u, v)) return is(u, v, q * 131 + j, k, { host }) }
      } return null
    }
    if (l.on === 'wall' || l.on === 'rim') {
      for (const q of on.walls) {
        if (Math.abs(x0 + q % n * cell - X) > 4 || Math.abs(z0 + (q / n | 0) * cell - Z) > 4) continue; const gx = on.GX[q], gz = on.GZ[q], up = Math.hypot(gx, gz), turn = Math.atan2(-gx, -gz)
        if (l.on === 'rim') { const u = x0 + (Math.round(q % n + 1.3 * gx / up) - .8 * gx / up) * cell, v = z0 + (Math.round((q / n | 0) + 1.3 * gz / up) - .8 * gz / up) * cell; if (same(u, v)) return is(u, v, q, 0, { wall: q }); continue }
        const into = l.size === 'rock' ? layer.looks[form].foot * .4 * scale : 0, some = Math.floor(cell * cell * Math.hypot(1, up) / l.apart ** 2 * 1.7); for (let k = 0; k <= some; k++) { const u = x0 + (q % n + dice(q, k, seed + 7) - .5) * cell, v = z0 + ((q / n | 0) + dice(q, k, seed + 8) - .5) * cell; if (same(u - Math.sin(turn) * into, v - Math.cos(turn) * into)) return is(u, v, q, k, { wall: q }) }
      } return null
    }
    const s = l.apart, a = Math.floor(X / s), b = Math.floor(Z / s), x = (a + .5 + .92 * (dice(a, b, seed + 7) - .5)) * s, z = (b + .5 + .92 * (dice(a, b, seed + 8) - .5)) * s; return same(x, z) ? is(x, z, a, b) : null
  }
  const facts = (layer, i) => { const o = origin(layer, i); return o && spot.read(before(fromOf(layer, i)), o.x, o.z) ? spot : null }
  const stays = (layer, i, f, wants = undefined) => {
    const { rule: l, near, luck, form, scale, wall } = origin(layer, i), on = near ? g : out, at = wall !== undefined || !!l.around && (l.on === 'top' || l.on === 'front')
    if (at ? l.on !== 'water' && l.on !== 'top' && l.on !== 'front' && f.deep > l.wet : !l.can(f)) return false; if (luck !== null && luck >= l.wants(f, typeof wants === 'number' ? () => wants : wants)) return false
    return at || f.way >= wide + l.clear + l.aside[form] * scale * (narrow?.[on.which[f.q]] ? NEARER[l.size] ?? .6 : 1)
  }
  const spreads = {}, spread = name => spreads[name] ??= (() => {
    before({ rule: { order: 1e9 }, near: true }); const list = []; for (let q = 0, all = g.n * g.m; q < all; q += 3) if (g.use[q] && !g.region[q] && spot.read(g, ...g.middle(q))) { const v = spot[name]; if (typeof v === 'number') list.push(v) }
    list.sort((a, b) => a - b); return Array.from({ length: 25 }, (_, k) => list[Math.round(k / 24 * (list.length - 1))])
  })()
  return { origin, facts, stays, spread, thickBy, ground: near => near ? g : out }
})
// #endregion

// ---------------------------------------------------------------- composed views

// #region window
// A view as numbers: where the eye is, how wide the window is, and what would shut it.
function window_(v, way, g) {
  const second = typeof v.from === 'number' ? v.from : Array.isArray(v.from) && typeof v.from[0] === 'string' ? (way ?? fail('E543', 'this vista begins at a stretch, and there is no walk', 'Give it a point [x, z].')).when(v.from[0]) + (v.from[1] ?? 0) : null
  const eye = second !== null ? (([x, z]) => [x, (way.high(second) ?? g.f(x, z)) + v.eyes, z])(way.at(second)) : v.from.length === 3 ? v.from : [v.from[0], g.f(...v.from) + v.eyes, v.from[1]]
  const [tx, ty, tz] = v.to, dx = tx - eye[0], dz = tz - eye[2], D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D, half = v.wide / 2 * Math.PI / 180, base = Math.min(ty, g.f(tx, tz) + .6), slant = (Number.isNaN(base) ? ty * .3 : base - eye[1]) / D, mx = eye[0] + dx * .55, mz = eye[2] + dz * .55, stands = []
  if (v.frame) for (const s of { left: [1], right: [-1], both: [1, -1] }[v.side]) { const f = v.frame[s > 0 ? 0 : v.frame.length - 1], { crown, foot } = measured(f), a = half * .86, d = v.near * (s > 0 ? 1 : 1.18), out = Math.tan(a) * d + Math.max(foot, crown * .74) * v.size, x = eye[0] + ux * d + s * uz * out, z = eye[2] + uz * d - s * ux * out, y = g.f(x, z); if (Number.isFinite(y)) stands.push({ part: f, x, y, z, turn: Math.atan2(eye[0] - x, eye[2] - z) + s * .4, scale: v.size, title: v.title }) }
  if (v.who) { const x = tx - ux * 5 + uz * 3, z = tz - uz * 5 - ux * 3, y = g.f(x, z); if (Number.isFinite(y)) stands.push({ part: v.who, x, y, z, turn: Math.atan2(eye[0] - x, eye[2] - z), scale: 1, who: true }) }
  const w = stands.find(q => q.who), small = w && { x: w.x - eye[0], y: w.y, z: w.z - eye[2], d: Math.hypot(w.x - eye[0], w.z - eye[2]) }
  return { eye, to: v.to, wide: v.wide, stands, shuts(x, y, z, top, crown, size) {
    if (size === 'cover') return false; const ax = x - eye[0], az = z - eye[2], d = ax * ux + az * uz, off = Math.abs(ax * uz - az * ux) - crown * .8, inside = d > .5 && off < Math.tan(half) * d
    // Nothing stands in the calm area, and nothing higher than a knee in front of it.
    if (v.calm && (Math.hypot(x - mx, z - mz) < v.calm + (size === 'giant' ? crown : 0) || inside && d < D * .55 && top - y > .7)) return true
    // Somebody small has to be seen from head to foot, and not among things of the same size.
    if (small && Math.hypot(x - w.x, z - w.z) < 2.6 + crown * .5) return true; if (small) { const p = ax * small.x / small.d + az * small.z / small.d, q = Math.abs(ax * small.z - az * small.x) / small.d - crown * .8; if (p > .5 && p < small.d + 1.5 && q < 1.2 && top > eye[1] + (small.y - eye[1]) * p / small.d + .05) return true }
    // Behind the goal no tree may take its outline away, and before it nothing may rise above the line from the eye to its foot.
    if (d > D - 1) return inside && (size === 'giant' || size === 'tree') && off < Math.tan(half) * D * 1.1; return inside && top > eye[1] + slant * d + .1 - .01 * d
  } }
}
function framed(frames, things, g) {
  const parts = [...new Set(frames.map(f => f.part))], forms = parts.map(p => ({ part: p, seed: 1, ...measured(p) })), rows = Float32Array.from(frames.flatMap(f => [f.x, f.y, f.z, f.turn, 0, 0, f.scale, parts.indexOf(f.part), -.6, 0])), takes = f => f.thick; frames.forEach(f => things.put(f.x, f.z, Math.max(.3, measured(f.part).foot * .5 * f.scale)))
  stand(g, rows, forms, takes, { size: 'tree' }); return { name: 'frame', size: 'bush', forms: parts, seeds: parts.map(() => 1), looks: forms.map(({ top, crown, thick, foot, flat }) => ({ top, crown, thick, foot, flat })), rows, off: new Float32Array(frames.length), solid: 0, solids: forms.map(() => 0), sway: 0, shadow: true, reach: 500, why: 'Stands at the side of a composed view, dark and near.', biotope: 0 }          // there are only a few of them, and whoever stands beside the goal has to be seen from far away, also on a slow computer (thicket.js)
}
// #endregion

// ---------------------------------------------------------------- what has grown

// #region grown
// The rows of all layers, and two questions: how many are there, and who is near?
export function grownOf(layers, ground = null, floor = null, soils = null) {
  const find = new Map(), shelf = name => { let s = find.get(name); if (!s) { s = new Map(); for (const l of layers) if (l.name === name) for (let i = 0; i < l.rows.length; i += STEP) { const k = Math.floor(l.rows[i] / 8) * 65536 + Math.floor(l.rows[i + 2] / 8); (s.get(k) ?? s.set(k, []).get(k)).push([l, i]) } find.set(name, s) } return s }
  return {
    kind: 'grown', layers, ground, floor, soils,
    // The facts of a spot, as the rules get them, and what every rule wants there: { facts, wishes: [[name, 0.4], …] }, or null outside of the land. null for a wish: this rule asks others for a place, or a wall.
    spot: (x, z) => { if (!ground) return null; const f = new Spot(null); return f.read(ground, x, z) ? { facts: f, wishes: layers.map(l => [l.name, l.wish ? l.wish(f) : null]) } : null }, count: name => layers.reduce((n, l) => n + (name === undefined || l.name === name ? l.rows.length / STEP : 0), 0),
    near: (name, x, z, within = 8) => { const s = shelf(name), out = []; for (let a = Math.floor((x - within) / 8); a <= (x + within) / 8; a++) for (let b = Math.floor((z - within) / 8); b <= (z + within) / 8; b++) for (const [l, i] of s.get(a * 65536 + b) ?? []) { const far = Math.hypot(l.rows[i] - x, l.rows[i + 2] - z); if (far <= within) out.push({ name, x: l.rows[i], y: l.rows[i + 1], z: l.rows[i + 2], scale: l.rows[i + 6], solid: l.solids[l.rows[i + 7]] * l.rows[i + 6], far }) } return out.sort((p, q) => p.far - q.far) },
  }
}
// #endregion

// #region grownIn
// What grows in a place, by its .grow(). The place knows the land, the water and the walk. It is made once, however many ask for it.
const remembered = new WeakMap()
export const grownIn = s => all(growsIn(s))
export function* growsIn(s) {
  // The same rules on the same land have been asked before. Whoever goes along a walk is followed by a camera, 6 meters behind, if the program says nothing else.
  // Two who need the same wood at the same time work on it together: each of them does the next step.
  let shelf = remembered.get(s.grows); if (!shelf) remembered.set(s.grows, shelf = []); const middle = s.walk ? '' : `${s.look?.[0]} ${s.look?.[2]}`
  let was = shelf.find(q => q.middle === middle && ['walk', 'base', 'ground', 'water', 'follow'].every(k => q.s[k] === s[k] || k === 'follow' && !(q.s[k] && s[k]))); if (!was) shelf.push(was = { s, middle, made: null, work: grownFor(s) })
  while (!was.made) { let step; try { step = was.work.next() } catch (e) { shelf.splice(shelf.indexOf(was), 1); throw e } if (step.done) { was.made = step.value ?? was.made; was.work = null } else yield } return was.made
}
function* grownFor(s) {
  const follow = s.follow ?? (s.walk ? { behind: 6, side: 1 } : null), { what, how } = s.grows, given = how.land ?? s.base ?? s.ground ?? 0, own = kindOf(given) === 'field' ? stateOf(given) : null, land = own?.decks ? field.from({ f: own.land, made: { how: 'lambda', lambda: ({ at }) => own.land(at.x, at.z) } }) : given
  let list = what, where = how.where; const more = how.way ? [how.way].flat() : [], way = s.walk ?? more[0] ?? null, ways = s.walk ? [way, ...more.filter(w => w !== way)] : more
  // One biotope for each stretch: at the border of two stretches they run into each other, for as far as some seconds of the walk.
  if (kindOf(what) === 'object') {
    if (!way) fail('E544', '.grow() has a biotope for each stretch, and this place has no walk', 'Give it a walk first, or a single biotope.'); const names = Object.keys(what), kinds = [...new Set(names.map(n => what[n]).filter(Boolean))], of = way.stretches.map(q => what[q.name] ? kinds.indexOf(what[q.name]) : -1); for (const n of names) if (!way.stretches.some(q => q.name === n)) fail('E504', `.grow() speaks of '${n}', and the walk has no such stretch`, `Its stretches are ${way.stretches.map(q => q.name).join(', ')}.`)
    const ends = way.stretches.map(q => q.to); list = kinds; where = f => { const t = f.second + 5 * (f.noise(7, 3) - .5) + 1.6 * (f.noise(1.7, 5) - .5); let k = 0; while (k < ends.length - 1 && t >= ends[k]) k++; return of[k] }
  }
  // Where nothing grows: [x, z, radius], or a spot of the walk, as in ['wood', 19, -3.1, radius].
  const free = how.keep.map(k => { if (typeof k[0] !== 'string' && k.length < 4) return k; if (!way) fail('E544', '.grow() keeps a spot of the walk free, and this place has no walk', 'Give it as [x, z, radius].'); const { m } = stateOf(way.spots([k.slice(0, -1)])).frames({})[0]; return [m[12], m[14], k.at(-1)] })
  const { seed, rhythm, opening, views, side, beyond, wide, wind } = how, keep = free, made = yield* growingSlowly(list, land, { way: ways.length ? ways : null, water: s.water ?? null, at: [s.look?.[0] ?? 0, s.look?.[2] ?? 0], seed, rhythm, opening, views, side, beyond, wide, keep, wind, where, regions: false, strip: way && follow ? chased(way, follow).map(q => [q.eye, q.who]) : null }); return made
}
// #endregion

// ---------------------------------------------------------------- drawing it, as long as nobody does it better

// #region drawn
// A thing of many pieces as a few surfaces: all pieces with the same marks are joined, and every corner keeps its color. share: how many of its triangles are kept.
const joined = new Map()
function surfaces(form, seed, share) {
  const s = stateOf(form), key = `${seed} ${share}`; let mine = joined.get(s); if (!mine) joined.set(s, mine = new Map()); if (mine.has(key)) return mine.get(key)
  const all = lookOf(share < 1 ? form.detail(share) : form, seed); let list
  if (all.length === 1 && all[0].matrix.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-6)) list = [{ shape: all[0].shape, paint: all[0].paint }]
  else {
    const groups = new Map(); for (const c of all) { const p = c.paint, shine = (p.glow ?? 0) > .3 ? 1 : 0, k = `${p.marks ?? 'plain'} ${p.tone ?? ''} ${shine}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(c) }
    list = [...groups.values()].map(cs => { const paint = cs.reduce((a, b) => b.shape.mesh().index.length > a.shape.mesh().index.length ? b : a).paint; return { paint, shape: shape('joined', () => { const t = new Sheet(), names = [...new Set(cs.map(c => typeof c.paint.tint === 'string' ? c.paint.tint : 'stone'))], of = []; for (const c of cs) { const { position: p, along: u, across: v, index, hue } = c.shape.mesh(), m = c.matrix, first = t.along.length; for (let i = 0; i < u.length; i++) { const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; t.vertex([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]], u[i], v[i]); let n = typeof c.paint.tint === 'string' ? c.paint.tint : 'stone'; if (hue) { const w = hue.list.length; let best = 0; for (let k = 1; k < w; k++) if (hue.share[i * w + k] > hue.share[i * w + best]) best = k; n = hue.list[best]; if (!names.includes(n)) names.push(n) } of.push(names.indexOf(n)) } for (const i of index) t.index.push(first + i) } if (names.length > 1) { const share = new Float32Array(of.length * names.length); of.forEach((n, i) => { share[i * names.length + n] = 1 }); t.hue = { list: names, share } } return t }) } })
  }
  mine.set(key, list); return list
}
export const matrixOf = (r, i) => { const x = r[i + 4], z = r[i + 5], y = Math.sqrt(Math.max(0, 1 - x * x - z * z)), s = r[i + 6], c = Math.cos(r[i + 3]), q = Math.sin(r[i + 3]); let fx = q - x * (q * x + c * z), fy = -y * (q * x + c * z), fz = c - z * (q * x + c * z); const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; return [(y * fz - z * fy) * s, (z * fx - x * fz) * s, (x * fy - y * fx) * s, 0, x * s, y * s, z * s, 0, fx * s, fy * s, fz * s, 0, r[i], r[i + 1], r[i + 2], 1] }
// How many triangles may one of them have, if the way passes nearer than so many meters? [meters, triangles], for each size.
const LEVELS = {
  giant: [[12, 4600], [30, 800], [Infinity, 300]], tree: [[5, 5600], [11, 1800], [28, 420], [Infinity, 140]], rock: [[6, 340], [16, 220], [Infinity, 90]], bush: [[2.8, 900], [6.5, 400], [15, 165], [Infinity, 50]],
  herb: [[2, 1000], [4.5, 320], [Infinity, 100]], hanging: [[7, 1600], [18, 400], [Infinity, 40]], cover: [[1.8, 360], [4, 130], [Infinity, 50]],
}
const SHARES = [.02, .06, .12, .25, .5, 1], picked = new Map()
// The finest look of a form that keeps within this number.
function within(form, seed, most) {
  const s = stateOf(form); let mine = picked.get(s); if (!mine) picked.set(s, mine = new Map()); const key = `${seed} ${most}`; if (mine.has(key)) return mine.get(key); let best = null
  for (const share of SHARES) { const now = surfaces(form, seed, share), n = now.reduce((sum, q) => sum + q.shape.mesh().index.length / 3, 0); if (best && n > most) break; best = now }
  mine.set(key, best); return best
}
const DRESS = ['marks', 'tone', 'wear', 'grain', 'tint', 'shade', 'fade', 'glow']
// Everything that has grown, as usual copies. Whoever stands far from the way for good is made of fewer triangles. This is the one place that knows how grown things are drawn.
export const drawn = (grown, { without = [], only = null } = {}) => whole => {
  return grown.layers.reduce((all, l) => {
    if (without.includes(l.size) || only && !only(l)) return all
    const levels = LEVELS[l.size], piles = new Map()
    for (let i = 0; i < l.rows.length; i += STEP) { const o = l.off?.[i / STEP] ?? 0, d = o === FAR ? 0 : o; if (d > l.reach) continue; const k = levels.findIndex(([to]) => d < to), key = `${l.rows[i + 7]} ${k}`; (piles.get(key) ?? piles.set(key, []).get(key)).push({ m: matrixOf(l.rows, i) }) }
    // A handful of copies is not worth an order of its own, so they are drawn like their nearer relatives.
    for (const [key, spots] of [...piles].sort((a, b) => a[0] < b[0] ? 1 : -1)) { const [k, level] = key.split(' ').map(Number), nearer = `${k} ${level - 1}`; if (level && spots.length < 4 && piles.has(nearer)) { piles.get(nearer).push(...spots); piles.delete(key) } }
    for (const [key, spots] of piles) { const [k, level] = key.split(' ').map(Number); within(l.forms[k], l.seeds[k], levels[level][1]).forEach(({ shape: s, paint }, j) => { let p = part(j ? `${l.name} ${j + 1}` : l.name).shape(s); for (const w of DRESS) if (paint[w] !== undefined) p = p[w](paint[w]); if (l.sway) p = p.sway(typeof l.sway === 'number' ? l.sway : .5); all = all.emit(p, arrangement('grown', () => spots)) }) }
    return all
  }, whole)
}
// #endregion

// A part together with everything that grows in its place, as usual copies: for whoever asks questions about a scene without a card, or draws it with something else than the stage.
const whole = new WeakMap()
export function withGrowth(p, s, how) { const grown = s.grown ?? (s.grows ? grownIn(s) : null); if (!grown) return p; let mine = whole.get(grown); if (!mine) whole.set(grown, mine = new Map()); if (!mine.has(p)) mine.set(p, drawn(grown, how)(p)); return mine.get(p) }

// #region written
// The land of a place, written down as a chart, so that the card can draw it in one piece with the soils of its biotopes. Near the way every half meter is asked for its height, farther away every second one, and a trodden way only needs to be asked about where it is.
// It is worked out when somebody looks at the first picture. reach: how far beyond the walk the land goes on.
const charts = new WeakMap()
export function written(land, grown, { walk: way = null, trail = null, wet = 0, reach = 90, base = null } = {}) {
  if (chartOf(land)) return land; let shelf = charts.get(grown); if (!shelf) charts.set(grown, shelf = []); const was = shelf.find(q => q.land === land && q.trail === trail && q.base === base); if (was) return was.made
  const X = way ? way.line.X : [0], Z = way ? way.line.Z : [0], [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], side = Math.max(x1 - x0, z1 - z0) + 2 * reach, cell = Math.max(.5, side / 720), n = Math.round(side / cell / 8) * 8 + 1, at = way ? [(x0 + x1) / 2, (z0 + z1) / 2] : [0, 0], a0 = at[0] - (n - 1) * cell / 2, b0 = at[1] - (n - 1) * cell / 2, B = 8, m = (n - 1) / B
  // Squares of eight cells: is the way near?
  let close = null; const squares = () => { if (close) return close; close = new Uint8Array(m * m); const r = Math.ceil((way ? 21 : 30) / (B * cell)); for (let i = 0; i < X.length; i += 4) { const a = Math.floor((X[i] - a0) / (B * cell)), b = Math.floor((Z[i] - b0) / (B * cell)); for (let q = Math.max(0, b - r); q <= Math.min(m - 1, b + r); q++) for (let p = Math.max(0, a - r); p <= Math.min(m - 1, a + r); p++) close[q * m + p] = 1 } return close }
  // Ask for every corner in the close squares, and for every step-th one elsewhere. What lies between those is a mixture of its neighbors.
  const table = (what, step) => { let made = null; return { cell, n, get v() { return made ?? all(this.fill()) }, *fill() {
    if (made) return made; const f = reader(what), C = squares(), v = new Float32Array(n * n), done = new Uint8Array(n * n), ask = (i, j) => { const q = j * n + i; if (!done[q]) { done[q] = 1; v[q] = f(a0 + i * cell, b0 + j * cell) } return v[q] }
    for (let q = 0; q < m * m; q++) if (C[q]) { const a = q % m, b = q / m | 0; for (let j = b * B; j <= b * B + B; j++) for (let i = a * B; i <= a * B + B; i++) ask(i, j); if (q % 4 === 0) yield }
    for (let w = 0; w < m * m; w++) if (!C[w]) { const a = w % m, b = w / m | 0; for (let j = b * B; j < b * B + B; j += step) for (let i = a * B; i < a * B + B; i += step) {
      const p = ask(i, j), q = ask(i + step, j), r = ask(i, j + step), s = ask(i + step, j + step); for (let y = 0; y <= step; y++) for (let x = 0; x <= step; x++) { const k = (j + y) * n + i + x; if (!done[k]) { const u = x / step, w = y / step; v[k] = (p * (1 - u) + q * u) * (1 - w) + (r * (1 - u) + s * u) * w } } } if (w % 8 === 0) yield }
    return made = v } } }
  const zones = { cell, n, get v() { const v = new Uint8Array(n * n), one = grown.soils.list.length < 2; if (!one) for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const r = grown.soils.at(a0 + i * cell, b0 + j * cell); for (let q = j; q < Math.min(n, j + 2); q++) for (let p = i; p < Math.min(n, i + 2); p++) v[q * n + p] = r } Object.defineProperty(this, 'v', { value: v }); return v } }
  const table_ = chart(land, { at, tables: { height: table(land, 2), ...(trail !== null ? { trail: table(trail, 4) } : {}), ...(wet !== 0 && wet !== null ? { wet: table(wet, 2) } : {}), region: zones } })
  // If somebody stands on another land than the one that is drawn, such as one with a bridge, its floors belong to the chart, too.
  const own = kindOf(base) === 'field' ? stateOf(base) : null, made = own?.decks ? field.from({ ...stateOf(table_), f: own.f, decks: own.decks, above: true }) : table_; shelf.push({ land, trail, base, made }); return made
}
// #endregion
