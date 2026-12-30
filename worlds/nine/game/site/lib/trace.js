// Pictures that take their time. This file turns a scene into lists that a ray can search, and puts boxes around everything in them.
// It knows nothing about the graphics card: paths.js says what a path of light does, and lightbox.js runs it on the card.
import { api, asks, kindOf, reader, fail, nearest, clamp, bends } from './core.js'
import { palettes, color, shadowOf } from './palettes.js'
import { MARKS } from './press.js'
import { Stage, paces } from './stage.js'
import { scene } from './judge.js'
import { chartOf } from './chart.js'
import { groundOf as soilsFor } from './soils.js'
import { lookOf } from './planted.js'
import { exactly, between, oneOf, known } from './shrink.js'

// ---------------------------------------------------------------- boxes

// #region boxes
// Put n things into boxes inside of boxes. bounds has six numbers for each thing: its smallest x, y and z, and its largest.
// A box is cut where the cost is lowest: the area of each half, times the number of things in it. A ray that comes from anywhere
// meets a box in proportion to its area. work: some things cost more than others, and open is what it costs to ask two boxes.
export function boxes(bounds, { leaf = 4, cuts = 12, work = null, open = 1 } = {}) {
  const n = bounds.length / 6, order = new Uint32Array(n), nodes = [], mid = new Float32Array(3 * n), sum = new Float32Array(6)
  for (let i = 0; i < n; i++) { order[i] = i; for (let k = 0; k < 3; k++) mid[3 * i + k] = (bounds[6 * i + k] + bounds[6 * i + 3 + k]) / 2 }
  // Six numbers for a box, somewhere in a list of numbers: made empty, made larger, and measured.
  const empty = (b, o = 0) => { b[o] = b[o + 1] = b[o + 2] = Infinity; b[o + 3] = b[o + 4] = b[o + 5] = -Infinity }
  const area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x }
  // Where to cut? Try eleven places along each of the three directions. First every thing goes into one of twelve bins, by its middle.
  const bins = new Float32Array(6 * cuts), many = new Float64Array(cuts), right = new Float32Array(cuts)
  const best = (from, to, all) => {
    let least = Infinity, axis = -1, at = 0
    for (let k = 0; k < 3; k++) {
      let lo = Infinity, hi = -Infinity
      for (let q = from; q < to; q++) { const v = mid[3 * order[q] + k]; if (v < lo) lo = v; if (v > hi) hi = v }
      if (hi - lo < 1e-9) continue
      const scale = cuts / (hi - lo); many.fill(0); for (let c = 0; c < cuts; c++) empty(bins, 6 * c)
      for (let q = from; q < to; q++) { const i = order[q], c = Math.min(cuts - 1, Math.floor((mid[3 * i + k] - lo) * scale)); many[c] += work ? work[i] : 1; grow(bins, 6 * c, bounds, 6 * i) }
      let count = 0; empty(sum)
      for (let c = cuts - 1; c > 0; c--) { grow(sum, 0, bins, 6 * c); count += many[c]; right[c] = area(sum) * count }
      count = 0; empty(sum)
      for (let c = 1; c < cuts; c++) { grow(sum, 0, bins, 6 * (c - 1)); count += many[c - 1]; const cost = area(sum) * count + right[c]; if (count > 0 && count < all && cost < least) { least = cost; axis = k; at = lo + c / scale } }
    }
    return { axis, at, least }
  }
  // Every node holds the boxes of its two halves. A half is a node of its own, or a leaf with a few things.
  const half = (from, to, slot, node) => {
    const b = new Float32Array(6), count = to - from; let all = 0; empty(b); for (let q = from; q < to; q++) { grow(b, 0, bounds, 6 * order[q]); all += work ? work[order[q]] : 1 }
    const cut = count > 1 ? best(from, to, all) : null, row = nodes[node]; row.set([b[0], b[1], b[2], from, b[3], b[4], b[5], count], 8 * slot)
    if (count <= 1 || count <= leaf && !(cut.axis >= 0 && cut.least + open * area(b) < area(b) * all)) return
    let m = from
    if (cut.axis >= 0) for (let q = from; q < to; q++) if (mid[3 * order[q] + cut.axis] < cut.at) { const t = order[q]; order[q] = order[m]; order[m++] = t }
    if (m === from || m === to) { if (count <= leaf) return; m = (from + to) >> 1 }
    row[8 * slot + 3] = nodes.length; row[8 * slot + 7] = 0
    const id = nodes.length; nodes.push(new Float32Array(16)); half(from, m, 0, id); half(m, to, 1, id)
  }
  nodes.push(Float32Array.of(1, 1, 1, 0, -1, -1, -1, -1, 1, 1, 1, 0, -1, -1, -1, -1))              // the second half of the first node stays empty: it is only an entrance
  if (n) half(0, n, 0, 0)
  const flat = new Float32Array(16 * nodes.length); nodes.forEach((r, i) => flat.set(r, 16 * i))
  return { nodes: flat, order }
}
const grow = (b, o, a, i) => { for (let k = 0; k < 3; k++) { if (a[i + k] < b[o + k]) b[o + k] = a[i + k]; if (a[i + 3 + k] > b[o + 3 + k]) b[o + 3 + k] = a[i + 3 + k] } }
// #endregion
// #region jumps
// The same boxes as a list, for the card. A ray walks through it from the first line to the last. Every line has a box, and says how many of the lines that follow lie
// inside of it. A ray that misses the box jumps over them. So a ray has to remember a single number, the line where it is.
// Of two boxes the nearer one should come first, and that depends on where the ray goes. So there are eight lists: for left and right, up and down, forwards and back.
// Some boxes save less than they cost. They are left out, and what lies in them stands in the list without them. work: how much a leaf costs, where one line costs 1.
export function jumps(nodes, work = (from, many) => 3 * many) {
  const area = s => { const x = nodes[s + 4] - nodes[s], y = nodes[s + 5] - nodes[s + 1], z = nodes[s + 6] - nodes[s + 2]; return Math.max(x * y + y * z + z * x, 1e-30) }
  const leaf = s => nodes[s + 7] > 0, kids = s => 16 * nodes[s + 3], all = nodes.length / 8, cost = new Float64Array(all), keep = new Uint8Array(all), turn = new Uint8Array(all)
  // What does a ray still have to do, once it is inside of a box?
  const inside = s => {
    if (leaf(s)) return cost[s / 8] = work(nodes[s + 3], nodes[s + 7])
    const a = kids(s), b = a + 8, A = area(s); let gap = -Infinity
    for (let k = 0; k < 3; k++) { const free = Math.max(nodes[b + k] - nodes[a + 4 + k], nodes[a + k] - nodes[b + 4 + k]); if (free > gap) { gap = free; turn[s / 8] = 2 * k + (nodes[a + k] + nodes[a + 4 + k] > nodes[b + k] + nodes[b + 4 + k] ? 1 : 0) } }      // along which direction do the two lie apart, and which one is on the lower side?
    return cost[s / 8] = 2 + inside(a) * Math.min(1, area(a) / A) + inside(b) * Math.min(1, area(b) / A)
  }
  if (nodes[7] < 0) return { count: 0, slots: new Uint32Array(0), over: new Uint32Array(0), inside: 0 }          // nothing is there
  let count = 0; inside(0)
  const choose = (s, around) => { const a = area(s); if (keep[s / 8] = leaf(s) || (1 - a / around) * cost[s / 8] > 1 ? 1 : 0) { count++; around = a } if (!leaf(s)) { choose(kids(s), around); choose(kids(s) + 8, around) } }
  choose(0, Infinity)
  const slots = new Uint32Array(8 * count), over = new Uint32Array(8 * count); let at = 0
  for (let way = 0; way < 8; way++) {
    const lay = s => {
      const me = at, listed = keep[s / 8]; if (listed) slots[at++] = s; if (leaf(s)) return
      const q = turn[s / 8], other = (q & 1) ^ (way >> (q >> 1) & 1); lay(kids(s) + 8 * other); lay(kids(s) + 8 - 8 * other); if (listed) over[me] = at - me - 1
    }
    lay(0)
  }
  return { count, slots, over, inside: cost[0] }
}
// A line is four whole numbers of 32 bits. Six numbers of 16 bits are enough for the box, because they count steps of a grid that is laid around the whole tree:
// 65,531 steps from one side to the other, and two more on every side. First comes the corner where the ray enters, then the one where it leaves. The last number says how many
// lines to jump over. In a leaf its highest bit is set, and it says which things are in there, and how many.
const gridAround = b => { const most = Math.max(b[4] - b[0], b[5] - b[1], b[6] - b[2], 1e-6); return { from: [b[0], b[1], b[2]], to: [0, 1, 2].map(k => 65531 / Math.max(b[4 + k] - b[k], 1e-4 * most)) } }
function linesOf({ count, slots, over }, nodes, grid) {
  const out = new Uint32Array(32 * count), side = new Uint32Array(6)
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i], way = Math.floor(i / count), many = nodes[s + 7]
    for (let k = 0; k < 3; k++) { const lo = Math.max(0, Math.floor((nodes[s + k] - grid.from[k]) * grid.to[k] + 2) - 1), hi = Math.min(65535, Math.ceil((nodes[s + 4 + k] - grid.from[k]) * grid.to[k] + 2) + 1), back = way >> k & 1; side[k] = back ? hi : lo; side[3 + k] = back ? lo : hi }
    out[4 * i] = side[0] | side[1] << 16; out[4 * i + 1] = side[2] | side[3] << 16; out[4 * i + 2] = side[4] | side[5] << 16; out[4 * i + 3] = many > 0 ? 0x80000000 | many << 28 | nodes[s + 3] : over[i]
  }
  return out
}
// #endregion

// ---------------------------------------------------------------- a scene as lists

// What a surface is made of. The marks decide it, as they decide how a shadow is drawn (chapter 17). .matter(…) of a part has the last word.
export const MATTERS = { matte: 0, leaf: 1, metal: 2, pane: 3, glass: 4, wax: 5, lacquer: 6 }
export const MADE = { plain: 'matte', stone: 'matte', bark: 'matte', leaf: 'leaf', skin: 'matte', crown: 'matte', cap: 'wax', land: 'matte', opal: 'lacquer', agate: 'lacquer', film: 'pane', metal: 'metal', veil: 'leaf', mossy: 'matte', iron: 'metal', glass: 'pane' }
const matterOf = (paint, table) => {
  const name = paint.matter ?? table[paint.marks ?? 'plain'] ?? 'matte'
  return MATTERS[name] ?? fail('E300', `there is no matter called '${name}'`, `Did you mean '${nearest(String(name), Object.keys(MATTERS)) ?? 'matte'}'? There are ${Object.keys(MATTERS).join(', ')}.`)
}

const undo = m => {                                            // the way back from a frame
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C || 1e-20)
  const r = [k * A, k * (c * h - b * i), k * (b * f - c * e), 0, k * B, k * (a * i - c * g), k * (c * d - a * f), 0, k * C, k * (b * g - a * h), k * (a * e - b * d), 0]
  return [...r, -(r[0] * x + r[4] * y + r[8] * z), -(r[1] * x + r[5] * y + r[9] * z), -(r[2] * x + r[6] * y + r[10] * z), 1]
}
const rows = m => [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]]

// #region lists
// Turn a scene into lists. Every shape is stored once, however many copies use it.
//   tris     12 numbers for each triangle: a corner and the two sides that begin there. Behind each of them stands the number of a corner
//   corners  12 for each corner: which way the surface faces, along, across, how fast these two grow, and a color of its own
//   copies   44 for each copy: the way back into its shape, its frame, its colors, its marks, its matter, and how brightly it shines
//   lamps     8 for each lamp: a ball around it, its color, and the number of its copy
// And for the search:
//   lines    the boxes as lists with jumps, first those around the copies, then those of every shape
//   doors    16 for each copy: the way from the world into the grid of its shape, where its lists begin, how many lines they have, whether light may come through it, and its first triangle
//   sides    12 for each triangle: a corner and two sides once more, in steps of the grid
// s is the place at this moment, and graph the compiled part. The boxes of each shape are kept, because shapes do not change.
const kept = new WeakMap()
// The boxes of one shape. Whoever has to share his time makes them beforehand, one shape after the other (walls.js).
export function inBoxes(data) { const known = !data.version && kept.get(data); if (known) return known; const { position: P, index: I } = data, made = boxes(boundsOf(P, I), { open: 1.2 }); made.list = jumps(made.nodes); made.grid = gridAround(made.nodes); made.lines = linesOf(made.list, made.nodes, made.grid); data.pace ??= paces(data); kept.set(data, made); return made }
// others: the throngs of the stage. grown: what has grown in the place (a Thicket). Its near() gives whatever the drawn picture shows from the eye, in the same forms. regions: the palette of each region, and a function that says which one holds at a point.
export function lists(graph, s, { made = MADE, lamps: strength = 1, boxed = true, coarse = false, grown = null, others = null, eye = [0, 0, 0], regions = null } = {}) {
  const palette = typeof s.palette === 'string' ? palettes[s.palette] ?? palettes['Spore Reach'] : s.palette, table = { ...MADE, ...made }
  const shapes = new Map(), things = []
  const meshOf = (key, data, own) => { if (!shapes.has(key)) shapes.set(key, { data, own }); return shapes.get(key) }
  const chart = s.ground === null ? null : chartOf(s.ground), soil = chart && soilsFor(s.regions?.list[regions?.at(eye[0], eye[2]) ?? 0]?.ground), tints = soil ? [soil.soil.tint, soil.soil.shade, soil.rock.tint] : s.tint, printed = p => regions?.palettes[Math.min(p, regions.palettes.length - 1)] ?? palette
  if (s.ground !== null) things.push({ mesh: meshOf(s.ground, chart ? landOf(chart, eye) : groundOf(s, coarse)), row: { m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], tint: color(tints[0], printed(regions?.at(eye[0], eye[2]) ?? 0)), shade: color(tints[1], printed(regions?.at(eye[0], eye[2]) ?? 0)), tip: color(tints[2], printed(regions?.at(eye[0], eye[2]) ?? 0)), id: .021, glow: 0, grain: 1, look: MARKS.land }, paint: { marks: 'land' } })
  const dress = Stage.prototype.dress
  graph.each(node => {
    if (!node.shape || node.paint.marks === 'beam' || node.paint.hidden) return
    const m = node.matrix; if (!(Math.abs(m[0]) + Math.abs(m[1]) + Math.abs(m[2]) > 1e-9)) return          // no size, or a place that nobody knows
    things.push({ mesh: meshOf(node.shape, node.shape.mesh(), node.shape), row: dress.call({ palette }, node), paint: node.paint, node })
  })
  for (const { parts, region, number, m } of grown?.near([eye[0], eye[2]]) ?? []) for (const { paint, mesh } of parts) {
    const P = printed(region), tint = paint.tint ?? 'stone'; things.push({ mesh: meshOf(mesh, mesh), paint, row: { m, tint: color(tint, P), shade: paint.shade !== undefined ? color(paint.shade, P) : shadowOf(tint, P), tip: color(paint.fade ?? tint, P), id: .05 + .9 * (number * .6180339887 % 1), glow: paint.glow ?? 0, grain: paint.grain ?? 1, look: lookOf(paint) } })
  }
  // Whoever is no copy brings his triangles himself, such as a throng, for which the card writes down where everybody is (throng.js).
  for (const o of others ?? []) for (const { mesh, paint, row } of o.solids(eye)) things.push({ mesh: meshOf(mesh, mesh), paint, row })
  // The shapes, one behind the other.
  let nt = 0, nc = 0
  for (const q of shapes.values()) { q.tri = nt; q.corner = nc; nt += q.data.index.length / 3; nc += q.data.position.length / 3 }
  const tris = new Float32Array(12 * nt), corners = new Float32Array(12 * nc)
  for (const q of shapes.values()) {
    const { position: P, normal: N, along, across, index: I } = q.data, n = P.length / 3, own = q.own ? stained(q.own, palette) : null, pace = q.data.pace ??= paces(q.data)
    for (let i = 0, j = 12 * q.corner; i < n; i++, j += 12) {
      corners[j] = N[3 * i]; corners[j + 1] = N[3 * i + 1]; corners[j + 2] = N[3 * i + 2]; corners[j + 3] = along[i]; corners[j + 4] = across[i]; corners[j + 5] = pace[2 * i]; corners[j + 6] = pace[2 * i + 1]
      if (own) { corners[j + 8] = own[3 * i]; corners[j + 9] = own[3 * i + 1]; corners[j + 10] = own[3 * i + 2] }
    }
    let made = boxed && !q.data.version ? kept.get(q.data) : null
    if (boxed && !made) made = inBoxes(q.data)
    const order = made?.order; q.made = made
    for (let t = 0; t < I.length / 3; t++) {
      const o = 3 * (order ? order[t] : t), j = 12 * (q.tri + t), a = 3 * I[o]
      for (let k = 0; k < 3; k++) { tris[j + k] = P[a + k]; tris[j + 4 + k] = P[3 * I[o + 1] + k] - P[a + k]; tris[j + 8 + k] = P[3 * I[o + 2] + k] - P[a + k]; tris[j + 4 * k + 3] = q.corner + I[o + k] }
    }
    q.ball = ballOf(P)
  }
  // The copies. The boxes around them are made anew for every moment, because copies move.
  const around = new Float32Array(6 * things.length)
  for (const { mesh } of things) mesh.many = (mesh.many ?? 0) + 1
  things.forEach(({ mesh, row }, i) => mesh.many * mesh.data.position.length < 9e5 ? boxOf(mesh.data.position, row.m, around, 6 * i) : turnBox(mesh.box ??= boxAround(mesh.data.position), row.m, around, 6 * i))
  // Into a copy it is five reads, and then the ray has to look around in there.
  const top = boxed ? boxes(around, { leaf: 1, work: Float32Array.from(things, t => 5 + t.mesh.made.list.inside), open: 2 }) : { nodes: new Float32Array(0), order: Uint32Array.from(things.keys()) }, copies = new Float32Array(44 * things.length), lamps = []
  const place = Array(things.length), shining = []
  top.order.forEach((i, k) => {
    const { mesh, row, paint, node } = things[i], m = row.m, matter = matterOf(paint, table), big = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10]))
    const [bx, by, bz, br] = mesh.ball, r = br * big, at = [m[0] * bx + m[4] * by + m[8] * bz + m[12], m[1] * bx + m[5] * by + m[9] * bz + m[13], m[2] * bx + m[6] * by + m[10] * bz + m[14]]
    place[i] = k
    // .glow() says how much light a thing gives, however large it is. So a small lamp has to be brighter than a large one.
    const shines = row.glow > .001 ? clamp(1.1 / Math.max(r * r, 1e-6), 2.5, 90) * strength : 0
    let lamp = -1
    if (shines > 0 && row.glow * shines * r * r > .012 * strength) { lamp = 0; const c = row.tip.map((v, j) => (v + row.tint[j]) / 2 * shines * row.glow); shining[i] = [...at, r * 1.0001, ...c, k] }
    copies.set([...rows(undo(m)), ...rows(m), ...row.tint, row.id, ...row.shade, row.grain ?? 1, ...row.tip, row.glow, row.look, matter, 0, mesh.tri, shines, lamp, mesh.data.index.length / 3, matter === 3 || mesh.torn || (mesh.torn = tears(mesh.data)) ? 1 : 0], 44 * k)
    if (node) node.copy = k
  })
  shining.forEach(l => { copies[44 * l[7] + 41] = lamps.length / 8; lamps.push(...l) })          // in the order of the scene, so that chance asks the same lamps when the boxes change
  const search = boxed ? searchOf({ shapes: [...shapes.values()], things, top, tris, copies }) : {}
  return { tris, corners, copies, ...search, lamps: Float32Array.from(lamps), count: { tris: nt, corners: nc, copies: things.length, lines: (search.lines?.length ?? 0) / 32, lamps: lamps.length / 8, drawn: things.reduce((n, t) => n + t.mesh.data.index.length / 3, 0) }, palette, around, place }
}
// #endregion
// The lists for the search.
function searchOf({ shapes, things, top, tris, copies }) {
  const cost = Float64Array.from(top.order, i => 5 + things[i].mesh.made.list.inside), world = { list: jumps(top.nodes, k => cost[k]), grid: gridAround(top.nodes) }; let n = 8 * world.list.count
  for (const q of shapes) { q.root = n; n += 8 * q.made.list.count }
  const lines = new Uint32Array(4 * n), doors = new Float32Array(16 * things.length), sides = new Float32Array(tris.length); lines.set(linesOf(world.list, top.nodes, world.grid))
  for (const q of shapes) {
    const { made: { grid: { from, to } }, data } = q; lines.set(q.made.lines, 4 * q.root)
    for (let j = 12 * q.tri, end = j + 4 * data.index.length; j < end; j += 4) for (let k = 0; k < 3; k++) sides[j + k] = j % 12 ? tris[j + k] * to[k] : (tris[j + k] - from[k]) * to[k] + 2
  }
  top.order.forEach((i, k) => {
    const { mesh: { root, tri, made: { list, grid: { from, to } } } } = things[i], a = 44 * k, b = 16 * k
    for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) doors[b + 4 * r + c] = copies[a + 4 * r + c] * to[r]; doors[b + 4 * r + 3] = (copies[a + 4 * r + 3] - from[r]) * to[r] + 2 }
    doors[b + 12] = root; doors[b + 13] = list.count; doors[b + 14] = copies[a + 43]; doors[b + 15] = tri
  })
  return { lines, doors, sides, grid: { ...world.grid, lines: world.list.count } }
}
// A surface with a color of its own at every corner: its light and its dark color, each packed into one number, and how much of them it takes (stage.js, stain).
function stained(shape, palette) {
  const hue = shape.label === 'lump' || !bends(shape) ? shape.mesh().hue : null
  if (!hue) return null
  const { list, share } = hue, m = list.length, n = share.length / m, out = new Float32Array(3 * n), C = list.map(c => color(c, palette)), D = list.map(c => shadowOf(c, palette)), step = v => Math.round(255 * Math.sqrt(clamp(v)))
  const mixed = (colors, i, sum) => { let all = 0; for (let k = 0; k < 3; k++) { let v = 0; for (let j = 0; j < m; j++) v += share[i * m + j] * colors[j][k]; all = 256 * all + step(v / sum) } return all }
  for (let i = 0; i < n; i++) { let sum = 0; for (let j = 0; j < m; j++) sum += share[i * m + j]; if (sum > 0) { out[3 * i] = mixed(C, i, sum); out[3 * i + 1] = mixed(D, i, sum); out[3 * i + 2] = Math.min(1, sum) } }
  return out
}
const boundsOf = (P, I) => { const b = new Float32Array(2 * I.length); for (let t = 0; t < I.length / 3; t++) for (let k = 0; k < 3; k++) { const p = P[3 * I[3 * t] + k], q = P[3 * I[3 * t + 1] + k], r = P[3 * I[3 * t + 2] + k]; b[6 * t + k] = Math.min(p, q, r); b[6 * t + 3 + k] = Math.max(p, q, r) } return b }
const boxAround = P => { const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < b[k]) b[k] = P[i + k]; if (P[i + k] > b[3 + k]) b[3 + k] = P[i + k] } return b }
const ballOf = P => { const b = boxAround(P), c = [0, 1, 2].map(k => (b[k] + b[3 + k]) / 2); let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, (P[i] - c[0]) ** 2 + (P[i + 1] - c[1]) ** 2 + (P[i + 2] - c[2]) ** 2); return [...c, Math.sqrt(r)] }
// The box around all corners of a shape, where the copy stands.
function boxOf(P, m, out, at) { for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < P.length; i += 3) { const v = m[k] * P[i] + m[4 + k] * P[i + 1] + m[8 + k] * P[i + 2]; if (v < lo) lo = v; if (v > hi) hi = v } lo += m[12 + k]; hi += m[12 + k]; const pad = 1e-6 * (Math.abs(lo) + Math.abs(hi)) + 1e-6; out[at + k] = lo - pad; out[at + 3 + k] = hi + pad } }
// The box around a box that has been turned. It is larger, but it takes less time for a shape with many corners.
function turnBox(b, m, out, at) { for (let k = 0; k < 3; k++) { let lo = m[12 + k], hi = lo; for (let j = 0; j < 3; j++) { const p = m[4 * j + k] * b[j], q = m[4 * j + k] * b[3 + j]; lo += Math.min(p, q); hi += Math.max(p, q) } const pad = 1e-5 * (Math.abs(lo) + Math.abs(hi)) + 1e-6; out[at + k] = lo - pad; out[at + 3 + k] = hi + pad } }
const tears = ({ across }) => { for (let i = 0; i < across.length; i++) if (across[i] > 5) return true; return false }

// The ground with the triangles of the drawn picture (stage.js, layLand). It is kept, with its boxes, as long as it is the same at every twentieth of its corners. A ground can move, if a slider or the time moves it.
// coarse: a sixth of the triangles, which is enough for the ways of a sound (walls.js).
const grounds = [new WeakMap(), new WeakMap()], levels = [new Map(), new Map()]
// A land from tables, around the eye: rings that stand closer together near the middle, as far as 90 meters.
function landOf(chart, [ex, , ez]) {
  const rings = 130, n = 200, position = [], index = [], along = [], across = [], f = chart.finish().at, read = v => (x, z) => { const i = Math.min(chart.n - 1, Math.max(0, Math.round((x - chart.x0) / chart.cell))), j = Math.min(chart.n - 1, Math.max(0, Math.round((z - chart.z0) / chart.cell))); return v ? v[j * chart.n + i] : 0 }, trail = read(chart.trail), wet = read(chart.wet)
  for (let j = 0; j <= rings; j++) { const u = j / rings, r = 24 * u + 66 * u ** 3; for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * Math.PI * 2, x = ex + r * Math.cos(a), z = ez + r * Math.sin(a); position.push(x, f(x, z), z); along.push(1 + clamp(trail(x, z))); across.push(wet(x, z)) } }
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; index.push(a, b, c, b, d, c) }
  const normal = []; for (let i = 0; i < position.length; i += 3) { const x = position[i], z = position[i + 2], a = f(x - .3, z) - f(x + .3, z), b = f(x, z - .3) - f(x, z + .3), l = Math.hypot(a, .6, b); normal.push(a / l, .6 / l, b / l) }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) }
}
function groundOf(s, coarse = false) {
  const level = levels[+coarse]
  const f = reader(s.ground), wet = reader(s.wet ?? 0), trail = reader(s.trail ?? 0), sheet = kindOf(s.ground) === 'ground' ? s.ground.sheet : null, rings = coarse ? 60 : 150, n = coarse ? 90 : 220, shelf = Object(s.ground) === s.ground ? grounds[+coarse] : level, old = shelf.get(s.ground)
  const fades = (x, z) => 1 - .85 * clamp((Math.hypot(x, z) - 26) / 30)
  if (old) { let same = true; const { position: P, along, across } = old; for (let i = 0; i < along.length && same; i += 19) { const x = P[3 * i], z = P[3 * i + 2]; same = Math.abs(along[i] - 1 - clamp(trail(x, z))) < 1e-5 && Math.abs(across[i] - wet(x, z)) < 1e-5 && (!!sheet || Math.abs(P[3 * i + 1] - f(x, z) * fades(x, z)) < 1e-4) } if (same) return old }
  const position = sheet ? sheet.position : [], index = sheet ? sheet.index : [], along = [], across = []
  if (!sheet) {
    for (let j = 0; j <= rings; j++) { const u = j / rings, r = 26 * u * .75 + 70 * u ** 5; for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a); position.push(x, f(x, z) * fades(x, z), z) } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; index.push(a, b, c, b, d, c) }
  }
  for (let i = 0; i < position.length; i += 3) { along.push(1 + clamp(trail(position[i], position[i + 2]))); across.push(wet(position[i], position[i + 2])) }
  const normal = new Float32Array(position.length)
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], x = position[b] - position[a], y = position[b + 1] - position[a + 1], z = position[b + 2] - position[a + 2], X = position[c] - position[a], Y = position[c + 1] - position[a + 1], Z = position[c + 2] - position[a + 2]
    const N = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) normal[q + k] += N[k]
  }
  for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l }
  const made = { position: Float32Array.from(position), normal, along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index), pace: new Float32Array(2 * along.length) }
  if (level.size > 3) level.clear()
  shelf.set(s.ground, made); return made
}

// ---------------------------------------------------------------- the search, in JavaScript

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
// #region meets
// Does the ray from o in the direction d meet the triangle with the corner a and the sides b and c? The answer has three numbers: how far away
// the point is, and how far it lies along the two sides, as shares of them (u and v). null means no.
// The point is o + far * d, and it is also a + u * b + v * c. These are three equations, one for each direction in space, for the three numbers.
// cross(x, y) is a direction at a right angle to x and to y. Its dot product with either of them is 0, and so each line below gets rid of two of the three.
export function meets(o, d, a, b, c) {
  const p = cross(d, c), all = dot(b, p)
  if (all === 0) return null                                   // the ray runs along the triangle
  const from = o.map((v, k) => v - a[k]), u = dot(from, p) / all
  if (u < 0 || u > 1) return null
  const q = cross(from, b), v = dot(d, q) / all
  return v < 0 || u + v > 1 ? null : { far: dot(c, q) / all, u, v }
}
// #endregion
// The first triangle on the way, found in the lists, as the card does it (lightbox.js). with boxes: false, every triangle of every copy is asked. count notes how many boxes and triangles were tested.
export function first(world, o, d, { reach = 1e4, boxes: use = true, count = { boxes: 0, triangles: 0 } } = {}) {
  const { sides: T, doors: C, lines: L, copies, grid } = world, best = { far: reach, tri: -1, copy: -1, u: 0, v: 0 }, ways = d => (d[0] < 0 ? 1 : 0) + (d[1] < 0 ? 2 : 0) + (d[2] < 0 ? 4 : 0)
  const into = (k, p, w) => [0, 1, 2].map(r => C[16 * k + 4 * r] * p[0] + C[16 * k + 4 * r + 1] * p[1] + C[16 * k + 4 * r + 2] * p[2] + w * C[16 * k + 4 * r + 3])
  const ask = (t, k, O, D) => { count.triangles++; const i = 12 * t, m = meets(O, D, [T[i], T[i + 1], T[i + 2]], [T[i + 4], T[i + 5], T[i + 6]], [T[i + 8], T[i + 9], T[i + 10]]); if (m && m.far > 2e-5 && m.far < best.far) Object.assign(best, m, { tri: t, copy: k }) }
  if (!use) { for (let k = 0; k < C.length / 16; k++) { const O = into(k, o, 1), D = into(k, d, 0), from = copies[44 * k + 39], n = copies[44 * k + 42]; for (let t = from; t < from + n; t++) ask(t, k, O, D) } return best.tri < 0 ? null : best }
  // Walk through a list. Whoever misses a box jumps over what lies in it.
  const walk = (at, many, O, D, leaf) => {
    const I = D.map(v => 1 / (Math.abs(v) < 1e-12 ? 1e-12 : v)), half = (w, high) => high ? w >>> 16 : w & 65535
    for (const end = at + many; at < end;) {
      const q = 4 * at++, a = L[q], b = L[q + 1], c = L[q + 2], w = L[q + 3], near = [half(a), half(a, 1), half(b)], far = [half(b, 1), half(c), half(c, 1)]; count.boxes++; let x = 0, y = best.far
      for (let k = 0; k < 3; k++) { x = Math.max(x, (near[k] - O[k]) * I[k]); y = Math.min(y, (far[k] - O[k]) * I[k]) }
      if (x > y * 1.0000004) { if (w < 0x80000000) at += w } else if (w >= 0x80000000) leaf(w & 0xfffffff, w >>> 28 & 7)
    }
  }
  const O = o.map((v, k) => (v - grid.from[k]) * grid.to[k] + 2), D = d.map((v, k) => v * grid.to[k])
  walk(ways(D) * grid.lines, grid.lines, O, D, k => { const O = into(k, o, 1), D = into(k, d, 0), root = C[16 * k + 12], n = C[16 * k + 13], tri = C[16 * k + 15]; walk(root + ways(D) * n, n, O, D, (from, n) => { for (let t = tri + from; t < tri + from + n; t++) ask(t, k, O, D) }) })
  return best.tri < 0 ? null : best
}

// #region dice
// Two numbers from 0 to 1. path says which path this is, address is the number of the pixel, and use says what the numbers are for. The same three numbers
// always give the same two. Seen over many paths, the pairs of one address and use fill the square evenly (Sobol 1967, Owen 1995, Burley 2020).
const mixed = v => { v = Math.imul(v, 747796405) + 2891336453 >>> 0; v = Math.imul((v >>> (v >>> 28) + 4 ^ v) >>> 0, 277803737) >>> 0; return (v >>> 22 ^ v) >>> 0 }
const mirrored = v => { let r = 0; for (let i = 0; i < 32; i++) { r = r << 1 | v & 1; v >>>= 1 } return r >>> 0 }                       // the 32 bits of a number, back to front
const shaken = (v, s) => { v = v + s >>> 0; for (const k of [0x6c50b47c, 0xb82f1e52, 0xc7afe638, 0x8d22f6e6]) v = (v ^ Math.imul(v, k)) >>> 0; return v }        // every bit depends on those below it
const woven = v => { for (const [m, k] of [[0xffffffff, 16], [0x00ff00ff, 8], [0x0f0f0f0f, 4], [0x33333333, 2], [0x55555555, 1]]) v = (v ^ v >>> k & m) >>> 0; return v }
export function dice(path, address, use = 0) {
  const s = mixed(address + Math.imul(use, 0x9e3779b9) >>> 0), i = mirrored(shaken(mirrored(path), s))
  return [i, woven(i)].map((v, k) => (mirrored(shaken(v, mixed(s + k + 1 >>> 0))) >>> 8) / 16777216)
}
// #endregion

// ---------------------------------------------------------------- what is the same for all paths

const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const toward = (turn, height) => { const a = turn * Math.PI / 180, h = height * Math.PI / 180; return [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)] }
// Sun, sky, air and water in numbers, for paths.js. how: what .light({ … }) of an exposure says, 1 is as usual.
export function weather(s, palette, how = {}) {
  const off = k => s.without?.includes(k), C = n => color(n, palette), power = off('shadows') && 0 || (s.sun[2] ?? 1), sun = C('sun'), hot = sun.map(v => v / Math.max(lum(sun), 1e-3)), dir = toward(...s.sun), { sun: a = 1, sky: b = 1, air: c = 1, wide = 1 } = how
  const tone = mix([1, 1, 1], hot, .5), moon = .6 + .4 * smooth(.015, .16, lum(C('sky')))            // under a dark sky, the sun is a moon
  const haze = C('haze'), water = C('water'), top = Math.max(...water, 1e-3), far = s.far ? 1 : 0
  const least = c => { const m = Math.max(...c, .99); return c.map(v => .99 * v / m) }                                           // a drop sends on at most what it gets
  return {
    sunDir: dir, sunPower: power, sunLight: tone.map(v => 1.02 * v * power * a * moon), sunWide: 1 - Math.cos(.075 * wide), skyLight: .92 * b,
    airing: [.011 * s.mist * c * far, .45, 5, .3], airTint: least(haze.map((v, k) => v / (.27 * tone[k] * Math.min(power * a, 1.2) * moon + .5 * v + .12 * C('sky')[k] + .02))).concat(18), wetting: [...water.map(v => .12 + .80 * v / Math.max(top, .25)), .55],
    planet: s.planet ? [...toward(s.planet[0], s.planet[1]), s.planet[2]] : [0, 0, 0, 0], ringed: s.planet?.[3] ?? 1, far, waterY: s.water ?? -99, mist: s.mist, skyline: s.skyline ? 1 : 0, rise: s.hills, rivers: s.wet ? 1 : 0,
  }
}
// #region known
// What does a scene know about its light before the first path sets out? shrink.js makes a shorter program from it. v: the numbers of the picture, as they go to the card.
// The camera, the hour and most sliders change these numbers, but seldom what is said here. So a picture that turns keeps its program, and scenes of the same kind share one.
export function factsOf(L, v) {
  const { copies: C, corners: K } = L, codes = new Set(), matters = new Set(), more = n => between(1e-9, n), some = (x, most = 1e6) => x > 0 ? more(most) : exactly(0), unit = between(0, 1), unit3 = [unit, unit, unit], facing = between(-1.000001, 1.000001)
  let glow = false, own = false, across = 0, sheer = false
  for (let i = 0; i < C.length; i += 44) { codes.add(Math.floor(C[i + 36] + .0005)); matters.add(C[i + 37]); if (C[i + 35] > 0) glow = true; if (C[i + 43] > 0) sheer = true }
  for (let i = 0; i < K.length; i += 12) { if (K[i + 10] > 0) own = true; if (K[i + 4] > across) across = K[i + 4] }
  const n = v.lampCount, lamps = n < 2 ? exactly(n) : n <= 8 ? between(2, 8) : between(9, 1e6), sun = v.sunLight.some(x => x > 0), marks = [...new Set([...codes].map(c => c % 32))].sort((a, b) => a - b), water = v.waterY > -90, name = (table, k) => Object.keys(table).find(q => table[q] === k)
  const given = {
    uniforms: {
      lampCount: lamps, turnsMost: exactly(v.turnsMost), waterY: water ? between(-89, 1e5) : exactly(-99), far: exactly(v.far), skyline: exactly(v.skyline), rivers: exactly(v.rivers), rise: v.rise > 0 ? more(1e3) : v.rise === 0 ? exactly(0) : undefined,
      planet: [facing, facing, facing, some(v.planet[3])], ringed: between(0, 1e3), airing: [some(v.airing[0]), ...v.airing.slice(1).map(exactly)], airTint: [...unit3, exactly(v.airTint[3])], wetting: [...unit3, exactly(v.wetting[3])],
      lensing: [some(v.lensing[0]), more(1e6)], sunLight: sun ? v.sunLight.map(x => some(x)) : [exactly(0), exactly(0), exactly(0)], sunDir: [facing, facing, facing], sunWide: between(0, 2), skyLight: between(0, 1e6), cut: more(1e6), time: between(0, 1e7), ...Object.fromEntries(Object.keys(v).filter(k => k.startsWith('c_')).map(k => [k, unit3])),
    },
    // Facts about the lists. The words stand in paths.js, behind //@.
    facts: { marks: known([...codes].map(c => [c, c + .5])), matter: oneOf(matters), glow: glow ? between(0, 1e6) : exactly(0), shines: glow ? between(0, 1e6) : exactly(0), dyed: own ? unit : exactly(0), sheer: sheer ? oneOf([0, 1]) : exactly(0), across: across < 2.5 ? between(-.001, 2.5) : undefined },
  }
  const says = {
    marks: marks.map(k => name(MARKS, k)).join(', '), matter: [...matters].sort((a, b) => a - b).map(k => name(MATTERS, k)).join(', '), lamps: n === 0 ? 'none' : n === 1 ? 'one' : n <= 8 ? 'two to eight' : 'more than eight', sun: sun ? 'yes' : 'no', mist: v.airing[0] > 0 ? 'yes' : 'no', water: water ? v.rivers ? 'yes, and rivers' : 'yes' : v.rivers ? 'rivers' : 'no',
    holes: across < 2.5 ? 'no' : 'yes', 'colors of their own': own ? 'yes' : 'no', planet: v.planet[3] > 0 ? 'yes' : 'no', lens: v.lensing[0] > 0 ? 'open' : 'closed', bounces: String(v.turnsMost),
  }
  return { given, says, key: JSON.stringify(given) }
}
// #endregion
// #region gain
// How long is the paper exposed? The mean of the light that comes from surfaces is brought closer to the tone that the palette asks for: a night has a dark sky, and
// stays darker than a day. A dark room is made lighter, so its window turns white. But a picture with much sky in it keeps the color of the sky.
export const keyOf = palette => .25 + .3 * smooth(.03, .42, lum(color('sky', palette)))
export const gainOf = (mean, key, sky = 0) => Math.min(12 - 9.7 * smooth(.04, .28, sky), Math.max(.4, (key / mean) ** .6))
// #endregion

// ---------------------------------------------------------------- what a program says about it

const amount = (who, v, least, most, what) => typeof v === 'number' && v >= least && v <= most ? v : fail('E301', `${who} takes ${what}`, `It got ${kindOf(v) === 'number' ? v : `a ${kindOf(v)}`}.`)
const sceneOf = (who, thing, where) => kindOf(thing) === 'scene' ? thing : kindOf(thing) === 'exposure' ? thing.scene : kindOf(thing) === 'part' ? scene(thing, where) : fail('E302', `${who}() takes a scene, or a part and a place`, `It got a ${kindOf(thing)}.`)
// #region expose
// A picture of true light. It is a value like any other: every method returns a new one, and show() lets the card work on it.
export const expose = api('exposure', {
  start: (thing, where) => ({ scene: sceneOf('expose', thing, where), paths: 256, bounces: 6, lens: { open: 0, focus: null }, light: { sun: 1, sky: 1, lamps: 1, air: 1, wide: 1 }, made: {}, stops: 0, filter: 1, every: 2, press: null, cut: 12 }),
  methods: {
    paths: (s, n) => ({ paths: Math.round(amount('.paths()', n, 1, 1e6, 'the number of paths for each pixel, from 1 on')) }),
    bounces: (s, n) => ({ bounces: Math.round(amount('.bounces()', n, 0, 60, 'how often the light may change its direction, from 0 on')) }),
    lens: asks('lens', { open: .02, focus: null }, (s, { open, focus }) => ({ lens: { open: amount('open of .lens()', open, 0, 10, 'the width of the opening in meters'), focus } })),
    light: asks('light', { sun: 1, sky: 1, lamps: 1, air: 1, wide: 1 }, (s, how) => ({ light: how })),
    made: (s, table) => { for (const k in table) { if (!(k in MARKS)) fail('E303', `.made() knows no marks called '${k}'`, `Did you mean '${nearest(k, Object.keys(MARKS)) ?? 'stone'}'? The marks are ${Object.keys(MARKS).join(', ')}.`); matterOf({ matter: table[k] }, {}) } return { made: { ...s.made, ...table } } },
    brighter: (s, stops) => ({ stops: amount('.brighter()', stops, -12, 12, 'a number of doublings, below 0 for darker') }),
    filter: (s, k) => ({ filter: amount('.filter()', k, 0, 8, 'the strength of the filter: 0 for none, 1 as usual') }),
    every: (s, n) => ({ every: amount('.every()', n, 1, 8, 'a number from 1 to 8: 1 follows the light for every pixel, 2 for one square of 2 by 2 pixels') }),
    print: (s, press) => ({ press: kindOf(press) === 'press' ? press : fail('E304', `.print() of an exposure takes a press, not a ${kindOf(press)}`, 'For example prints.ink, or a press of your own.') }),
  },
  gives: { scene: s => s.scene, state: s => s },
  docs: {
    $: 'A scene as a picture of true light, which gets better while one looks at it', paths: 'How many paths of light are followed for each pixel. Four times as many halve the noise', bounces: 'How often a path may change its direction. With 0 one sees only what shines itself, and with 1 what sun, sky and lamps reach straight away',
    lens: 'open: how wide the opening of the lens is, in meters. focus: how far away everything is sharp, in meters or as the name of a part. What is nearer or farther gets blurred',
    light: 'How strong the sun, the sky, the lamps and the mist are, and how wide the sun is. All of them are usually 1', made: "What surfaces with these marks are made of: { stone: 'lacquer' }", brighter: 'Expose it longer: 1 is twice as light, -1 half as light',
    filter: 'How strong the filter is that takes the last noise away: 0 for none', every: 'For how many pixels light is followed: 2 for one of 2 by 2, and 1 for each. The lines and colors are always as fine as the print', print: 'Print it with this press, whatever the buttons of the page say', scene: 'The scene, as it was',
  },
})
// #endregion

// #region film
// A film is one exposure for each of its pictures. camera says where the camera stands at the time t, and k runs from 0 to 1 over the whole film.
export const film = api('film', {
  start: (thing, where) => ({ exposure: kindOf(thing) === 'exposure' ? thing : expose(sceneOf('film', thing, where)), seconds: 6, rate: 12, from: 0, camera: null }),
  methods: {
    seconds: (s, n) => ({ seconds: amount('.seconds()', n, .01, 3600, 'the length of the film in seconds') }),
    rate: (s, n) => ({ rate: amount('.rate()', n, 1, 120, 'the number of pictures for each second') }),
    from: (s, t) => ({ from: amount('.from()', t, 0, 1e6, 'the time in the world at which the film begins, in seconds') }),
    camera: (s, f) => ({ camera: typeof f === 'function' ? f : fail('E305', '.camera() takes a lambda', 'It receives the time t and k, which runs from 0 to 1, and returns { from, look, lens }.') }),
  },
  gives: {
    count: s => Math.round(s.seconds * s.rate), exposure: s => s.exposure, state: s => s,
    // Picture number i: the time in the world, and the camera at this time.
    picture: s => i => { const n = Math.round(s.seconds * s.rate), t = s.from + i / s.rate, own = s.exposure.scene.place.state; return { t, view: { from: own.from, look: own.look, lens: own.lens, ...s.camera?.({ t, k: n > 1 ? i / (n - 1) : 0 }) } } },
  },
  docs: {
    $: 'A film of a scene in true light', seconds: 'How long the film is', rate: 'How many pictures there are for each second. A drawn film has 12, and each of them is shown twice', from: 'When the film begins, in seconds of the world',
    camera: 'Where the camera is: a lambda that receives t, the time in seconds, and k, which runs from 0 to 1 over the film, and returns { from, look, lens }', count: 'How many pictures the film has',
    exposure: 'What each picture is exposed with', picture: 'The moment and the camera of picture number i',
  },
})
// #endregion
