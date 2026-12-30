// A world of several kilometers for two eyes. The library draws one compiled scene at a time. Here three things are added to it:
//   Scenery: plants and stones. Every kind is made a few times and welded into one surface each, when somebody comes near it or while nobody is waiting. After that they are only placed, which is
//            plain arithmetic, done a little at a time around the wearer. A tree is one copy and not 230.
//   Ground:  squares of land, fine nearby and coarse far away.
//   Places:  landmarks and animals, compiled by the library as usual, that sleep until somebody comes near.
// The sky, the light and the mist follow the wearer along the way (valley.js).
import * as T from '../vendor/three.module.min.js'
import { Stage, paces } from '../lib/stage.js'
import { MARKS } from '../lib/press.js'
import { TwoEyes } from './eyes.js'
import { compile, part, field, points } from '../lib/core.js'
import { sessionFor } from '../lib/tables.js'
import { palettes, color, shadowOf, glowOf, paletteBetween, NAMES } from '../lib/palettes.js'
import { CHAPTERS, CLEARINGS, MIDDLES, boardsAt, Heights, LENGTH, PONDS, POOLS, climbAt, landsAt, paintAt, paintOf, paintsIn, planned, printsAt, skyAt, toWay, trailAt, smooth, wayAt } from './valley.js'
import { Ridge } from './ridge.js'
import { DryWalls } from './drywall.js'
import { COMPOSED } from './compose.js'

const mix = (a, b, t) => a + (b - a) * t
/** Numbers by chance, but always the same ones for the same place. */
export function dice(...seed) { let h = 2166136261; for (const s of seed) { h = Math.imul(h ^ s, 16777619); h ^= h >>> 13 } return () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 13, 3266489909); return ((t ^ t >>> 16) >>> 0) / 4294967296 } }

// ---------------------------------------------------------------- one surface out of many

const VERTEX = [['position', 3], ['normal', 3], ['along', 1], ['across', 1], ['pace', 2], ['iData', 4], ['iSway', 2]], COLORS = [['iTint', 3], ['iShade', 3], ['iTip', 3]], EACH = [['iA', 4], ['iB', 4], ['iC', 4], ['iRise', 4]]
const sizeOf = m => Math.sqrt(Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2))

/** A ball around everything that grows in one square, and from how far away one still sees the last of it. */
const ballOver = own => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity, seen = 0; for (const o of own) { const r = o.radius * 1.75; x0 = Math.min(x0, o.x - r); x1 = Math.max(x1, o.x + r); y0 = Math.min(y0, o.y - r); y1 = Math.max(y1, o.y + r); z0 = Math.min(z0, o.z - r); z1 = Math.max(z1, o.z + r); seen = Math.max(seen, o.seen) } return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, seen } }
const trianglesOf = form => form.bodies.reduce((n, b) => n + b.triangles, 0)
const SOFT = .033                                             // the number that tells the pen so (INK in ../lib/stage.js)
/**
 * Welds everything that a part consists of. Gives one body for solid matter and one for each other material. For the forms that are seen from farther away:
 * least: pieces with a smaller radius, in meters, are too small to be seen. If there are many of them, such as leaves, a few larger ones cover as much as all did.
 * cell: corners of one piece that lie this close together, in meters, become one, because they would fall into the same dot of the display.
 * most: so many triangles at most, if that can be done without breaking the plant: its stem and branches always stay.
 */
function* weld(stage, thing, seed, { least = 0, most = 1e9, ground = 0, asleep = false, cell = 0, swap = null, soft = false } = {}) {
  const graph = compile(part('one').emit(thing, points([[0, 0]])), { seed, ground }), lights = [], roll = dice(seed, 77); let all = [], corners_ = 0; yield
  // It pauses after so many corners, since others want to do something in between: draw a picture, for example.
  const enough = n => (corners_ += n) > 2500 && !(corners_ = 0)
  // Preparing a piece notes down what it does. Nobody wants to know that here, so it is written into a stand-in, and the stage itself goes on with its own work.
  const aside = Object.create(stage, Object.fromEntries(Object.entries({ moving: [], acting: [], bright: new Set(), growing: false }).map(([k, value]) => [k, { value, writable: true }])))
  function* visit(node, on) {
    const shape = aside.prepare(node); let piece = on
    if (shape) {
      const own = shape.mesh(), data = swap && own.hue ? { ...own, hue: { list: own.hue.list.map(n => swap[n] ?? n), share: own.hue.share } } : own, m = node.matrix, scale = sizeOf(m), { position } = data, kind = node.paint.marks === 'beam' ? 'beam' : node.paint.marks === 'glass' ? 'glass' : 'surface'; let r = 0
      for (let i = 0; i < position.length; i += 3) r = Math.max(r, position[i] ** 2 + position[i + 1] ** 2 + position[i + 2] ** 2)
      all.push(piece = { node, data, scale, on, kind, r: Math.sqrt(r) * scale, shines: node.paint.glow > .3, frame: /stem|branch|limb|strand/.test(node.name) || node.lines.some(l => l.kids.some(k => k.name === node.name)), gone: false })
      if (piece.shines && !asleep) lights.push([m[12], m[13], m[14], node.paint.glow])
      if (enough(position.length / 9)) yield
    }
    for (const line of node.lines) for (const kid of line.kids) yield* visit(kid, piece)
  }
  yield* visit(graph.tree, null)
  // What sits on a piece that is gone goes with it.
  const there = o => !o.gone && (!o.on || there(o.on)), tidy = () => { all = all.filter(there) }, count = l => l.reduce((n, o) => n + o.data.index.length / 3, 0), raw = count(all)
  const fewer = (o, share) => { if (roll() >= share) { o.gone = true; return } const by = Math.min(2.6, 1 / Math.sqrt(share)); o.scale *= by; o.r *= by; o.node = Object.assign(Object.create(o.node), { matrix: o.node.matrix.map((v, i) => i % 4 < 3 && i < 12 ? v * by : v) }) }
  // The size of the plant, as far as its pieces reach from its foot. What is large beside it is part of its frame too.
  const reach = all.reduce((n, o) => { const m = o.node.matrix; return Math.max(n, Math.hypot(m[12], m[13], m[14]) + .5 * o.r) }, 0); for (const o of all) if (o.r > .3 * reach) o.frame = true
  if (least) {
    const many = new Map(); for (const o of all) many.set(o.node.name, (many.get(o.node.name) ?? 0) + 1)
    for (const o of all) { const need = (o.shines ? .4 * least : least) / o.r; if (need <= 1 || o.frame && need < 5) continue; if (need > 2.6 || o.frame) o.gone = true; else if (many.get(o.node.name) >= 8) fewer(o, 1 / need ** 2); else if (need > 1.8) o.gone = true }
    tidy()
  }
  const cut = new Map(all.map(o => [o, o.data])), coarser = function* (from, to) { for (let e = from * cell; e < 1.01 * to * cell && count(all) > most; e *= Math.SQRT2) for (const o of all) { o.data = merged(cut.get(o), e / o.scale); if (enough(cut.get(o).along.length)) yield } }
  if (cell) { for (const o of all) { o.data = merged(o.data, cell / o.scale); if (enough(cut.get(o).along.length)) yield } yield* coarser(Math.SQRT2, least ? 4 : 2) }
  if (count(all) > most) {
    const groups = new Map(), space = all.reduce((n, o) => n + (o.space = areaOf(o.data) * o.scale ** 2), 0)
    for (const o of all) if (!o.frame) { if (!groups.has(o.node.name)) groups.set(o.node.name, []); groups.get(o.node.name).push(o) }
    // First goes what covers hardly anything, such as thorns. Of the rest a part goes, and the others grow.
    for (const [, list] of [...groups].sort((a, b) => a[1].reduce((n, o) => n + o.space, 0) - b[1].reduce((n, o) => n + o.space, 0))) if (count(all) > most && !list[0].shines && list.reduce((n, o) => n + o.space, 0) < .05 * space) { for (const o of list) o.gone = true; tidy() }
    const some = all.filter(o => !o.frame && groups.get(o.node.name).length > 3), much = count(some), share = Math.max(.35, (most - count(all) + much) / Math.max(1, much))
    if (share < 1) { for (const o of some) fewer(o, o.shines ? Math.max(.5, share) : share); tidy() }
    if (cell && least) yield* coarser(4 * Math.SQRT2, 11)
    // What is thin keeps too many corners in this way. So at last every piece gets a few rows of them, as many as it needs to keep its shape.
    if (cell && least) for (const [rows, columns] of [[8, 4], [5, 3], [4, 2], [3, 2]]) { if (count(all) <= Math.max(LIGHT, 1.3 * most)) break; for (const o of all) { const less = gridded(cut.get(o), rows, columns); if (less.index.length < .8 * o.data.index.length) o.data = less; if (enough(cut.get(o).along.length)) yield } }
  }
  const bodies = new Map(); for (const o of all) { if (!o.data.index.length) continue; if (!bodies.has(o.kind)) bodies.set(o.kind, []); bodies.get(o.kind).push(o) }
  const made = []; for (const [kind, list] of bodies) {
    let corners = 0, sides = 0; for (const { data } of list) { corners += data.along.length; sides += data.index.length }
    const out = Object.fromEntries(VERTEX.map(([n, s]) => [n, new Float32Array(corners * s)])), index = corners > 65535 ? new Uint32Array(sides) : new Uint16Array(sides), from = []; let v = 0, k = 0, far = 0
    for (const { node, data, scale } of list) {
      const m = node.matrix, n = data.along.length, d = stage.dress(node), pace = data.pace_ ??= paces(data), s2 = [0, 4, 8].map(c => m[c] ** 2 + m[c + 1] ** 2 + m[c + 2] ** 2)
      for (let i = 0; i < n; i++) {
        const [x, y, z] = [data.position[3 * i], data.position[3 * i + 1], data.position[3 * i + 2]], a = data.normal[3 * i] / s2[0], b = data.normal[3 * i + 1] / s2[1], c = data.normal[3 * i + 2] / s2[2], o = 3 * (v + i)
        let l = 0; for (let q = 0; q < 3; q++) { out.position[o + q] = m[q] * x + m[4 + q] * y + m[8 + q] * z + m[12 + q]; l += (out.normal[o + q] = m[q] * a + m[4 + q] * b + m[8 + q] * c) ** 2 }
        l = Math.sqrt(l) || 1; for (let q = 0; q < 3; q++) out.normal[o + q] /= l
        far = Math.max(far, out.position[o] ** 2 + out.position[o + 2] ** 2)
        out.along[v + i] = data.along[i]; out.across[v + i] = data.across[i]; out.pace[2 * (v + i)] = pace[2 * i] / scale; out.pace[2 * (v + i) + 1] = pace[2 * i + 1] / scale
        const glow = glowAt(data.hue, i) ?? d.glow; out.iData.set([soft ? SOFT : d.id, d.grain, asleep && glow > .05 ? -glow : glow, d.look], 4 * (v + i)); out.iSway.set(d.sway, 2 * (v + i))
      }
      for (let i = 0; i < data.index.length; i++) index[k++] = data.index[i] + v
      if (enough(n)) yield
      // Only what the colors depend on is kept. The piece itself would hold the whole plan of the plant in memory, and every cleanup would have to go through it.
      const { tint, shade, fade } = node.paint, last = from.at(-1), same = last && last[0].paint.tint === tint && last[0].paint.shade === shade && last[0].paint.fade === fade && !last[3] && !data.hue
      if (same) last[2] += n; else from.push([{ paint: { tint, shade, fade }, key: 0, bend: 0, paintSway: 0 }, v, n, data.hue]); v += n
    }
    const g = new T.BufferGeometry(); for (const [n, s] of VERTEX) g.setAttribute(n, new T.BufferAttribute(out[n], s)); g.setIndex(new T.BufferAttribute(index, 1)); g.computeBoundingSphere()
    made.push({ kind, g, from, corners, triangles: sides / 3, inks: new Map() }); yield
  }
  return { lights, bodies: made, raw }          // raw: how many triangles it had before anything was joined
}
// A surface may have a color of its own at every corner, and such a color may glow (hue: { list, share }, chapter 12). It says so here, or nothing.
function glowAt(hue, i) {
  if (!hue) return; const { list, share } = hue, m = list.length; let best = -1, most = 0
  for (let j = 0; j < m; j++) if (share[i * m + j] > most) { most = share[i * m + j]; best = j } return best < 0 ? undefined : glowOf(list[best])
}
let areas = new WeakMap()
function areaOf(data) {
  if (areas.has(data)) return areas.get(data)
  const { position: p, index } = data; let sum = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [3 * index[i], 3 * index[i + 1], 3 * index[i + 2]], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
  }
  areas.set(data, sum); return sum
}
let simple = new WeakMap()
/** The same surface with fewer corners, see clustered(). A thin leaf or a thin twig would vanish between large cells, so there the cells become smaller until it stays. */
function merged(data, cell) {
  const kept = simple.get(data) ?? new Map(), key = Math.round(Math.log2(cell) * 2); if (!simple.has(data)) simple.set(data, kept)
  if (!kept.has(key)) { let k = key, small; do small = clustered(data, 2 ** (k-- / 2)); while (k > key - 9 && areaOf(small) < .6 * areaOf(data)); kept.set(key, small) }
  return kept.get(key)
}
/** Corners that share a cell of a grid, and look to the same side, become one corner. What has no area any more is left out. */
function clustered(data, e) {
  const { position: p, normal: n, along, across, index } = data, count = along.length, first = new Map(), to = new Uint32Array(count), take = [], pace = data.pace_ ??= paces(data)
  for (let i = 0; i < count; i++) {
    const x = Math.round(p[3 * i] / e) + 8192, y = Math.round(p[3 * i + 1] / e) + 8192, z = Math.round(p[3 * i + 2] / e) + 8192, side = (n[3 * i] > 0 ? 1 : 0) + (n[3 * i + 1] > 0 ? 2 : 0) + (n[3 * i + 2] > 0 ? 4 : 0), where = ((x * 16384 + y) * 16384 + z) * 8 + side; let at = first.get(where)
    if (at === undefined) { at = take.length; take.push(i); first.set(where, at) } to[i] = at
  }
  const out = [], seen = new Set(); for (let i = 0; i < index.length; i += 3) { const a = to[index[i]], b = to[index[i + 1]], c = to[index[i + 2]]; if (a === b || b === c || a === c) continue; const l = Math.min(a, b, c), h = Math.max(a, b, c), id = (l * 2097152 + (a + b + c - l - h)) * 4096 + h % 4096; if (seen.has(id)) continue; seen.add(id); out.push(a, b, c) }
  const pick = (from, s) => { const all = new Float32Array(take.length * s); take.forEach((i, k) => { for (let c = 0; c < s; c++) all[s * k + c] = from[s * i + c] }); return all }
  return { position: pick(p, 3), normal: pick(n, 3), along: pick(along, 1), across: pick(across, 1), pace_: pick(pace, 2), index: out, ...data.hue && { hue: { list: data.hue.list, share: pick(data.hue.share, data.hue.list.length) } } }
}
const ROUGH = [.03, .08, .2], LIGHT = 400
const grids = new WeakMap()
/** The same surface with a few rows of corners. Every corner knows where it lies on it, along and across, so a leaf stays a leaf, however thin it is. Pieces that do not hang together, such as the petals of a flower, are treated one by one. */
function gridded(data, rows, columns) {
  const known = grids.get(data) ?? new Map(), name = rows + 'x' + columns; if (!grids.has(data)) grids.set(data, known); if (known.has(name)) return known.get(name)
  const { position: p, normal: n, along, across, index } = data, count = along.length, root = new Uint32Array(count).map((_, i) => i), of = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }
  for (let i = 0; i < index.length; i += 3) { const a = of(index[i]), b = of(index[i + 1]), c = of(index[i + 2]), l = Math.min(a, b, c); root[a] = root[b] = root[c] = l }
  const range = new Map(); for (let i = 0; i < count; i++) { const k = of(i), r = range.get(k); if (!r) range.set(k, [along[i], along[i], across[i], across[i]]); else { r[0] = Math.min(r[0], along[i]); r[1] = Math.max(r[1], along[i]); r[2] = Math.min(r[2], across[i]); r[3] = Math.max(r[3], across[i]) } }
  const best = new Map(), cells = new Array(count); for (let i = 0; i < count; i++) {          // of all corners in a cell, the one nearest to its middle stays. So the ends stay ends
    const k = of(i), [a, b, c, d] = range.get(k), u = b > a ? (along[i] - a) / (b - a) * rows : 0, v = d > c ? (across[i] - c) / (d - c) * columns : 0, q = Math.hypot(u - Math.round(u), v - Math.round(v)), key = cells[i] = `${k},${Math.round(u)},${Math.round(v)}`, was = best.get(key); if (!was || q < was[1]) best.set(key, [i, q])
  }
  const take = [], first = new Map(), to = new Uint32Array(count); for (let i = 0; i < count; i++) { const [b] = best.get(cells[i]); if (!first.has(b)) { first.set(b, take.length); take.push(b) } to[i] = first.get(b) }
  const out = [], seen = new Set(); for (let i = 0; i < index.length; i += 3) { const a = to[index[i]], b = to[index[i + 1]], c = to[index[i + 2]]; if (a === b || b === c || a === c) continue; const l = Math.min(a, b, c), h = Math.max(a, b, c), id = (l * take.length + (a + b + c - l - h)) * take.length + h; if (seen.has(id)) continue; seen.add(id); out.push(a, b, c) }
  const pick = (from, s) => { const all = new Float32Array(take.length * s); take.forEach((i, k) => { for (let c = 0; c < s; c++) all[s * k + c] = from[s * i + c] }); return all }, pace = data.pace_ ??= paces(data)
  let less = { position: pick(p, 3), normal: pick(n, 3), along: pick(along, 1), across: pick(across, 1), pace_: pick(pace, 2), index: out, ...data.hue && { hue: { list: data.hue.list, share: pick(data.hue.share, data.hue.list.length) } } }
  if (areaOf(less) < .55 * areaOf(data)) less = data; known.set(name, less); return less
}
/** The triangles that are left if corners which share a cell of a grid become one. All of them stand between corners that are there already. */
function coarse(data, e) {
  const { position: p, normal: n, index } = data, count = p.length / 3, all = areaOf(data)
  for (let k = 0; k < 6; k++, e /= Math.SQRT2) {
    const first = new Map(), to = new Uint32Array(count), out = [], seen = new Set()
    for (let i = 0; i < count; i++) { const where = (((Math.round(p[3 * i] / e) + 8192) * 16384 + Math.round(p[3 * i + 1] / e) + 8192) * 16384 + Math.round(p[3 * i + 2] / e) + 8192) * 8 + (n[3 * i] > 0 ? 1 : 0) + (n[3 * i + 1] > 0 ? 2 : 0) + (n[3 * i + 2] > 0 ? 4 : 0); let at = first.get(where); if (at === undefined) first.set(where, at = i); to[i] = at }
    for (let i = 0; i < index.length; i += 3) { const a = to[index[i]], b = to[index[i + 1]], c = to[index[i + 2]]; if (a === b || b === c || a === c) continue; const l = Math.min(a, b, c), h = Math.max(a, b, c), id = (l * count + (a + b + c - l - h)) * count + h; if (seen.has(id)) continue; seen.add(id); out.push(a, b, c) }
    if (areaOf({ position: p, index: out }) > .6 * all) return out          // what is thin, such as a leaf or a twig, would vanish between large cells
  }
  return index
}
/** The colors of a welded body in one of the palettes. */
function inksOf(stage, body, name) {
  let inks = body.inks.get(name); if (inks) return inks
  const kept = stage.palette; stage.palette = palettes[name]; inks = Object.fromEntries(COLORS.map(([n]) => [n, new Uint16Array(body.corners * 3)]))
  for (const [node, v, n, hue] of body.from) { const d = stage.dress(node), three = [d.tint, d.shade, d.tip]; COLORS.forEach(([name], c) => { const [r, g, b] = three[c].map(q => Math.round(Math.min(1, Math.max(0, q)) * 65535)), a = inks[name]; for (let i = v; i < v + n; i++) { a[3 * i] = r; a[3 * i + 1] = g; a[3 * i + 2] = b } })
    if (!hue) continue
    const { list, share } = hue, m = list.length, C = list.map(c => color(c, stage.palette)), D = list.map(c => shadowOf(c, stage.palette))
    for (let i = 0; i < n; i++) {
      let sum = 0; for (let j = 0; j < m; j++) sum += share[i * m + j]; if (!(sum > 0)) continue
      const k = Math.min(1, sum); COLORS.forEach(([name], c) => { const from = c === 1 ? D : C, a = inks[name]; for (let q = 0; q < 3; q++) { let s = 0; for (let j = 0; j < m; j++) s += share[i * m + j] * from[j][q]; const at = 3 * (v + i) + q; a[at] = Math.round(mix(a[at], Math.min(1, Math.max(0, s / sum)) * 65535, k)) } })
    }
  }
  stage.palette = kept; inks = Object.fromEntries(COLORS.map(([n, s]) => [n, new T.BufferAttribute(inks[n], s, true)])); body.inks.set(name, inks); return inks
}

// ---------------------------------------------------------------- plants and stones

/** How far each layer is seen, and how large its squares are. What is small is only there when one is near. */
export const LAYERS = { small: { side: 16, far: 44 }, middle: { side: 32, far: 95 }, large: { side: 64, far: 190 } }

const WALL = .3
const NOTHING = { m: new Array(12).fill(0), rise: [0, 0, 0, 0] }
export class Scenery {
  /**
   * kinds: { name: { layer, make(i, detail), variants, solid, seed, swap } }. swap: other colors for some that the model has at its corners, such as { deep: 'stain' }. soft: from ten meters on, its ink fades, so that many thin blades become one mass. table: for each part of the way, by id: [[kind, how many on 1000 square meters, { size, off, wet, where, dice }]]. dice: a number of its own for this row. Without it, a new row above this one would throw everything here again.
   * clear(x, z): how far the next landmark is from here. Nothing grows inside of one.
   * fixed: single things: [{ kind, at: [x, z, turn], size, palette, seen, up, lean }]. up: meters above the ground. lean: degrees by which its right end is higher.
   */
  constructor(stage, { kinds, table, fixed = [], heights, clear = () => 1e9, growth = null, seed = 7 }) {
    Object.assign(this, { stage, kinds, table, fixed, heights, clear, growth, seed, cells: new Map(), making: new Map(), finished: new Set(), placed: new Set(), walls: new Set(), single: [], loose: [], looks: new Map(), queue: [], news: 0, work: null, count: 0 }); this.group = stage.copies; this.drawn_ = []          // the renderer looks at every child of this group, so there are no groups inside of it
    this.prepared = new Map(); this.cost = { corners: 0, triangles: 0 }
  }
  /** Prepares every kind. A step at a time, so that something can be shown meanwhile. */
  *prepare() { for (const name of Object.keys(this.kinds)) yield* this.finish(name); simple = new WeakMap(); areas = new WeakMap() }             // the simpler pieces are part of the plants now
  /** Makes the variants of a kind, in small steps. Several may want the same one at the same time. Then all of them work on it together, and it is made only once. */
  *need(name) { while (!this.prepared.has(name)) yield this.advance(name) }
  /** The same, and all its colors. */
  *finish(name) { while (!this.finished.has(name)) yield this.advance(name) }
  advance(name) { let run = this.making.get(name); if (!run) this.making.set(name, run = this.make(name)); const { done, value } = run.next(); if (done) { this.making.delete(name); this.finished.add(name) } return value }
  /** The variants of a kind, at once. */
  formsOf(name) { for (const _ of this.need(name)); return this.prepared.get(name) }
  /** Everything that nobody has needed so far, in the order in which somebody comes to it who stands at these meters and walks towards the sea. What lies behind comes last. */
  *rest(meters) {
    const ways = this.fixed.map(f => [f.kind, toWay(f.at[0], f.at[1]).meters]), far = name => {
      const k = this.kinds[name], from = (a, b) => a > meters ? a - meters : b < meters ? 2000 + meters - b : 0
      return Math.min(...CHAPTERS.map((c, i) => (k.lands ? k.lands.includes(c.id) : (this.table[c.id] ?? []).some(([n]) => n === name)) ? from(MIDDLES[i - 1] ?? 0, MIDDLES[i + 1] ?? 1e5) : 1e6), ...ways.filter(([n]) => n === name).map(([, m]) => from(m - 200, m + 200)))
    }
    for (const [name] of Object.keys(this.kinds).filter(n => !this.finished.has(n)).map(n => [n, far(n)]).sort((a, b) => a[1] - b[1])) yield* this.finish(name)
    simple = new WeakMap(); areas = new WeakMap()
  }
  *make(name) {
      const k = this.kinds[name], variants = []
      for (let i = 0; i < (k.variants ?? 2); i++) {
        const seed = k.seeds?.[i] ?? (k.seed ?? 11) + 7 * i
        // Some stay too heavy, whatever is joined in them, because they carry thousands of leaves. They are made again with fewer and larger ones, until they have at most `slack` times as many triangles as they may have. Below `light` triangles nothing happens: a small plant that loses leaves gets bare, and that saves nothing.
        const { stage } = this, fit = function* (d, slack, light, how) {
          let best = yield* weld(stage, k.make(i, d), seed, how), { raw } = best
          for (const q of [.5, .25, .12, .06]) {
            if (trianglesOf(best) <= Math.max(light, slack * how.most)) break
            const next = yield* weld(stage, k.make(i, d * q, { d, q }), seed, how); if (next.raw > .98 * raw) break; raw = next.raw          // it does not know what less detail means, and to ask again would change nothing
            if (next.bodies.length && trianglesOf(next) < .85 * trianglesOf(best)) best = next
          }
          return best
        }
        const { swap, soft, most } = k, ground = k.floats ? -1 : 0, asleep = !!k.asleep, big = k.layer === 'large', near = yield* fit(1, 2, 16000, { ground, asleep, swap, soft, most: most?.[0] ?? (big ? 34000 : 45000), cell: big ? .014 : 0 }); if (!near.bodies.length) throw new Error(`nothing is left of the kind '${name}'`)
        const radius = Math.max(...near.bodies.map(b => b.g.boundingSphere.radius + b.g.boundingSphere.center.length())), high = Math.max(...near.bodies.map(b => { b.g.computeBoundingBox(); return b.g.boundingBox.max.y }))
        const simple = near.bodies.reduce((n, b) => n + b.triangles, 0) < 90, large = k.layer === 'large' || k.layer === 'fixed'
        const far = simple ? near : yield* fit(.3, 1.4, 3500, { ground, asleep, swap, soft, least: radius * .03, most: most?.[1] ?? (large ? 9000 : 2600), cell: .0011 * (1.1 * radius + 7) }), distant = simple ? near : yield* fit(.12, 1.4, 1000, { ground, asleep, swap, soft, least: radius * .07, most: most?.[2] ?? (large ? 2600 : 700), cell: .0016 * (2.6 * radius + 18) }), forms = [near, far, distant].map((f, n, all) => f.bodies.length ? f : all[n - 1])
        variants.push({ forms, near, radius, high, name, i }); for (const f of new Set(forms)) for (const b of f.bodies) { this.cost.corners += b.corners; this.cost.triangles += b.triangles }
        yield name
      }
      this.prepared.set(name, variants); yield name
      // All its colors as well, so that nothing has to be prepared while somebody walks.
      const lands = CHAPTERS.filter(c => k.lands ? k.lands.includes(c.id) : (this.table[c.id] ?? []).some(([k]) => k === name)); for (const p of new Set([...lands.flatMap(c => paintsIn(c.id)), ...this.fixed.filter(f => f.kind === name).map(f => f.palette), ...k.palettes ?? []])) for (const v of variants) { const look = this.lookOf(v, p); for (const f of look.forms) for (const { b } of f) inksOf(this.stage, b, p); yield name }
  }
  /** Puts all single things in their places at once. For a visitor, look() does that with those that are near. */
  settle() { for (const f of this.fixed) for (const _ of this.place(f)); }
  *place(f) {
      yield* this.need(f.kind); if (this.placed.has(f)) return; this.placed.add(f)
      const { kind, at: [x, z, turn = 0], size, palette, seen, up = 0, lean = 0 } = f, v = this.prepared.get(kind)[0], a = turn * Math.PI / 180, s = Math.sin(a) * size, c = Math.cos(a) * size, k = Math.sin(lean * Math.PI / 180), q = Math.cos(lean * Math.PI / 180), y = this.heights.at(x, z) + up, m = [c * q, -c * k, s, x, k * size, q * size, 0, y, -s * q, s * k, c, z]
      const one = this.put(null, v, palette, m, v.radius * size, [0, 0, 0, 0], 0); one.seen = seen ?? Math.min(200, 50 + 12 * v.radius * size); one.fixed = f
      // Where it has a corner between the knee and the head, nobody can walk.
      if (this.kinds[kind].walls) for (const { kind: matter, g } of v.near.bodies) if (matter === 'surface') { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const X = m[0] * p[i] + m[2] * p[i + 2] + x, Z = m[8] * p[i] + m[10] * p[i + 2] + z, up = y + size * p[i + 1] - this.heights.at(X, Z); if (up > .45 && up < 1.8) this.walls.add(Math.floor(X / WALL) * 65536 + Math.floor(Z / WALL)) } }
      this.single.push(one)
  }
  lookOf(v, palette) { const key = v.name + v.i + palette; let look = this.looks.get(key); if (!look) this.looks.set(key, look = { v, palette, forms: v.forms.map(f => f.bodies.map(b => ({ b, meshes: {} }))), list: [] }); return look }
  /** Which squares should be there? Called when the wearer has moved. */
  look(x, z) {
    this.queue = []
    for (const [layer, { side, far }] of Object.entries(LAYERS)) {
      const i0 = Math.floor(x / side), j0 = Math.floor(z / side), n = Math.ceil(far / side)
      for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) {
        const d = Math.hypot(Math.max(i * side - x, 0, x - (i + 1) * side), Math.max(j * side - z, 0, z - (j + 1) * side)), key = layer + ',' + i + ',' + j
        if (d < far + 8 && !this.cells.has(key)) this.queue.push({ key, layer, i, j, d: d / far })
      }
    }
    for (const [key, c] of this.cells) { const { side, far } = LAYERS[c.layer], d = Math.hypot(Math.max(c.i * side - x, 0, x - (c.i + 1) * side), Math.max(c.j * side - z, 0, z - (c.j + 1) * side)); if (d > far + 8 + side) this.drop(key, c) }
    this.growth?.forget(x, z, 330)
    for (const f of this.fixed) if (!this.placed.has(f)) { const far = Math.hypot(f.at[0] - x, f.at[1] - z); if (far < (f.seen ?? 200) + 30) this.queue.push({ key: f, fixed: f, d: far / 200 }) }
    this.queue.sort((a, b) => b.d - a.d)                      // the nearest one is taken from the end
  }
  /** Plants for at most so many milliseconds. true: everything is there. */
  grow(ms) {
    const end = performance.now() + ms
    while (this.work || this.queue.length) {
      if (!this.work) { const c = this.queue.pop(); if (c.fixed ? this.placed.has(c.fixed) : this.cells.has(c.key)) continue; this.work = { c, run: c.fixed ? this.place(c.fixed) : this.plant(c) } }
      while (true) { if (this.work.run.next().done) { this.work = null; break } if (performance.now() > end) return false }
      if (performance.now() > end) return !this.queue.length
    }
    return true
  }
  *plant(c) {
    const { side, far } = LAYERS[c.layer], cell = { ...c, own: [] }, x0 = c.i * side, z0 = c.j * side, w = toWay(x0 + side / 2, z0 + side / 2), { a, b } = landsAt(w.part), lands = [...new Set([a, b])]; let n = 0
    for (let j = Math.floor(z0 / Heights.SIDE); j * Heights.SIDE < z0 + side; j++) for (let i = Math.floor(x0 / Heights.SIDE); i * Heights.SIDE < x0 + side; i++) yield* this.heights.fill(i, j)
    for (const land of lands) for (const [e, [name, many, { size = [.8, 1.2], off = 2.2, reach = 1e9, wet = null, where = null, sunk = 0, clump = 0, dice: own } = {}]] of (this.table[land.id] ?? []).entries()) {
      const kind = this.kinds[name]; if (!kind) throw new Error(`the table of '${land.id}' asks for '${name}', and there is no such kind`)
      if (kind.layer !== c.layer) continue
      const roll = dice(this.seed, CHAPTERS.indexOf(land), own ?? e, c.i, c.j), exact = many * side * side / 1000, count = Math.floor(exact) + (roll() < exact % 1 ? 1 : 0)
      for (let k = 0; k < count; k++) {
        if ((++n & 7) === 0) yield
        const x = x0 + roll() * side, z = z0 + roll() * side, chance = roll(), turn = roll() * Math.PI * 2, wish = mix(size[0], size[1], roll() ** 1.5), which = Math.floor(roll() * (kind.variants ?? 2)), thin = roll()
        let size_ = 1; const at = toWay(x, z), here = landsAt(at.part); if ((chance < here.t ? here.b : here.a) !== land) continue
        if (at.far < off + (kind.solid ?? 0) * wish || at.far > reach) continue
        if (clump && Math.sin(x * .13 + 3 * e) * Math.cos(z * .11 - e) + .35 * Math.sin(x * .41 - z * .37) < clump - .9 + .3 * thin) continue
        const y = this.heights.at(x, z); if (wet === null ? y < .12 : y < wet[0] || y > wet[1]) continue
        if (where) { const fits = where({ x, y, z, far: at.far, part: at.part, side: at.side }); if (!fits) continue; size_ = +fits }          // a number says how large it is at this place
        if (this.clear(x, z) < (kind.solid ?? .2) * wish + .4) continue
        if (!this.prepared.has(name)) yield* this.need(name)
        const large = wish * size_, v = this.prepared.get(name)[which], s = Math.sin(turn) * large, co = Math.cos(turn) * large
        this.put(cell, v, paintOf(at.part), [co, 0, s, x, 0, large, 0, (kind.floats ? Math.max(y, 0) : y) - sunk * large, -s, 0, co, z], v.radius * large, [x, z, far + 6, v.high * large + .3], (kind.solid ?? 0) * large)
      }
    }
    // What the biotopes of ecology.js have let grow here.
    if (this.growth) for (const { kind, palette, m, x, z, size, solid, reach, order } of yield* this.growth.of(c.layer, c.i, c.j, side)) { if ((++n & 31) === 0) yield; if (!this.prepared.has(kind)) yield* this.need(kind); const v = this.prepared.get(kind)[0]; this.put(cell, v, palette, m, v.radius * size, [x, z, Math.min(far, reach) + 6, v.high * size + .3], solid).order = order }
    this.cells.set(c.key, cell); this.news++
  }
  put(cell, v, palette, m, radius, rise, solid) {
    const look = this.lookOf(v, palette), one = { m, x: m[3], y: m[7], z: m[11], radius, rise, solid, look, seen: rise[2] + 6, slot: look.list.length }; look.list.push(one); (cell?.own ?? this.loose).push(one); this.count++; return one
  }
  drop(key, c) { for (const one of c.own) { const { list } = one.look, last = list.pop(); if (last !== one) { list[one.slot] = last; last.slot = one.slot } this.count-- } this.cells.delete(key); this.news++ }
  /** What cannot be seen is left out, and what looks small takes its simple form. One order for each kind, form and palette. */
  sift(camera, name, planes, spot) {
    const key = camera.projectionMatrix.elements.join() + camera.matrixWorldInverse.elements.join() + this.news + !!this.crowns, had = (this.had ??= {})[name]
    if (had?.key === key) { this.present(had.meshes); return had }          // the second eye sees what was found for the first one
    // In the water everything is drawn at half the size, and the waves blur it. So small plants are left out there, and the others take a simpler form.
    const sun = name === 'sun', below = name === 'mirror', meshes = [], first = !(this.warmed ??= new Set()).has(name); let sent = 0, orders = 0; this.warmed.add(name)          // the first picture contains everything once, with the size 0. After that all of it is on the graphics chip
    // Which copies does one see? Whole squares are left out first, if they are too far away or not in the view. Then every copy in the others is asked. What stands in no square, such as a single thing, is always asked.
    const found = new Map(), ask = list => {
      for (const one of list) {
        const { look } = one, lists = found.get(look) ?? (found.set(look, look.lists_ ??= [[], [], []]), look.lists_.forEach(l => { l.length = 0 }), look.lists_)
        if (below && this.kinds[look.v.name]?.layer === 'small' || sun && (look.shade_ ??= this.kinds[look.v.name]?.shadow !== false) === false) continue          // also in the first picture, or the first map of shadows would hold the shade of every blade
        if (sun && this.crowns && one.rise[3] > 5) continue          // below crowns, their shade comes from canopySun() in stage.js. Here are only the shadows of low things
        const { x, z, radius: r } = one, y = one.y + r * .5, dx = x - spot.x, dz = z - spot.z, d = Math.sqrt(dx * dx + dz * dz); if (d > one.seen) continue
        let out = false; for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r * 1.25) { out = true; break }
        if (!out) lists[sun || below ? d < (below ? 1.6 * r + 9 : r + 4) ? 1 : 2 : d < (look.v.name === 'elder' ? .8 : 1.1) * r + 7 ? 0 : d < 2.6 * r + 18 ? 1 : 2].push(one)
      }
    }
    ask(this.loose); for (const c of this.cells.values()) {
      if (!c.own.length || below && c.layer === 'small') continue; const b = c.ball ??= ballOver(c.own), dx = b.x - spot.x, dz = b.z - spot.z; if (Math.sqrt(dx * dx + dz * dz) - b.r > b.seen) continue
      let out = false; for (const p of planes) if (p[0] * b.x + p[1] * b.y + p[2] * b.z + p[3] < -b.r - 1) { out = true; break } if (!out) ask(c.own)
    }
    for (const look of first ? this.looks.values() : found.keys()) {
      if (below && this.kinds[look.v.name]?.layer === 'small' || sun && this.kinds[look.v.name]?.shadow === false) continue
      const lists = found.get(look) ?? [[], [], []]
      if (first) for (const list of lists) if (!list.length) list.push(NOTHING)
      lists.forEach((list, f) => { if (list.length) for (const { b, meshes: made } of look.forms[f]) {
        if (sun && (b.kind !== 'surface' || look.v.name === 'spark' || look.v.name === 'hill')) continue
        let mesh = made[name]
        if (!mesh || mesh.room < list.length) {
          const g = new T.InstancedBufferGeometry(), room = Math.max(24, Math.ceil(list.length * 1.6)); g.setIndex(b.g.index); for (const [n] of VERTEX) g.setAttribute(n, b.g.attributes[n]); for (const [n, at] of Object.entries(inksOf(this.stage, b, look.palette))) g.setAttribute(n, at)
          for (const [n, s] of EACH) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(room * s), s).setUsage(T.DynamicDrawUsage))
          if (mesh) { this.group.remove(mesh); this.drawn_.splice(this.drawn_.indexOf(mesh), 1); for (const [n] of EACH) mesh.geometry.deleteAttribute(n) }
          const s = this.stage; mesh = made[name] = new T.Mesh(g, b.kind === 'beam' ? s.beam : b.kind === 'glass' ? [s.rim, s.glass] : s.surface); mesh.frustumCulled = false; mesh.room = room; mesh.plant = true; if (b.kind === 'glass') [0, 1].forEach(i => g.addGroup(0, g.index.count, i)); this.group.add(mesh); this.drawn_.push(mesh)
        }
        // Plants with a rise distance and fixed landmarks never change their rows. The swarm and the hill move in place, even when the list is the same.
        if (list.length !== mesh.placed?.length || list.some((one, i) => one !== mesh.placed[i] || !one.rise[2] && !one.fixed)) {
          mesh.placed = list.slice()
          const { iA, iB, iC, iRise } = mesh.geometry.attributes
          list.forEach(({ m, rise }, i) => { for (let c = 0; c < 4; c++) { iA.array[4 * i + c] = m[c]; iB.array[4 * i + c] = m[4 + c]; iC.array[4 * i + c] = m[8 + c]; iRise.array[4 * i + c] = rise[c] } })
          for (const q of [iA, iB, iC, iRise]) { q.clearUpdateRanges(); q.addUpdateRange(0, 4 * list.length); q.needsUpdate = true }
          mesh.geometry.instanceCount = list.length
        }
        meshes.push(mesh); sent += list.length * b.triangles; orders++
      } })
    }
    this.present(meshes); return this.had[name] = { key, meshes, sent, orders }
  }
  /** Only what is drawn now stays a child of the group. The renderer asks every child, several times for each picture, and so does everybody who looks for light and glass. There are thousands of plants that one does not see. */
  present(meshes) { const { children } = this.group, others = children.filter(m => !m.plant); children.length = 0; for (const m of others) children.push(m); for (const m of meshes) { m.visible = true; children.push(m) } }
  /** Lights that plants carry, near a place: [x, y, z, strength]. */
  *lights(x, z, within) { for (const look of this.looks.values()) { const { lights } = look.v.near; if (!lights.length) continue; for (const { m, x: a, z: b } of look.list) { if (Math.hypot(a - x, b - z) > within) continue; const [p, q, r, s] = lights[0]; yield [m[0] * p + m[2] * r + m[3], m[5] * q + m[7], m[8] * p + m[10] * r + m[11], s] } } }
  /** What one cannot walk through, near a place: [x, z, radius]. */
  *solid(x, z) {
    const a = Math.floor(x / WALL), b = Math.floor(z / WALL); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) if (this.walls?.has(i * 65536 + j)) yield [(i + .5) * WALL, (j + .5) * WALL, .42]
    for (const layer of ['middle', 'large']) { const { side } = LAYERS[layer], i0 = Math.floor(x / side), j0 = Math.floor(z / side); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) for (const o of this.cells.get(layer + ',' + i + ',' + j)?.own ?? []) if (o.solid && Math.abs(o.x - x) < 6 && Math.abs(o.z - z) < 6) yield [o.x, o.z, o.solid] }
  }
  /** What stands near a place: [name, the copy]. Small things only when they are very near. */
  *named(x, z) {
    for (const [layer, reach] of [['small', 5], ['middle', 16], ['large', 45]]) { const { side } = LAYERS[layer]; for (let j = Math.floor((z - reach) / side); j * side < z + reach; j++) for (let i = Math.floor((x - reach) / side); i * side < x + reach; i++) for (const o of this.cells.get(layer + ',' + i + ',' + j)?.own ?? []) if (Math.abs(o.x - x) < reach && Math.abs(o.z - z) < reach) yield [this.kinds[o.look.v.name]?.called ?? o.look.v.name, o] }
    for (const o of this.single ?? []) if (Math.hypot(o.x - x, o.z - z) < o.seen) yield [o.fixed.kind, o]
  }
}

// ---------------------------------------------------------------- the thousand, and the hill

/** Where the nine hundred small ones live: a good third of them around the place where they rise, `from` meters along the way, and the others from there to the sea. clear: how much room there is. */
export function lampsOf(from, clear) {
  const homes = []; let k = 7
  const roll = () => { k = Math.imul(k ^ k >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const v = Math.imul(k ^ k >>> 12, 0x297a2d39); return ((v ^ v >>> 15) >>> 0) / 4294967296 }
  for (let i = 0; i < 900; i++) {
    const close = i < 330, m = close ? from - 4 + 46 * roll() : from + 30 + (LENGTH - 40 - from - 30) * roll() ** 1.25, w = wayAt(m), off = (roll() < .5 ? -1 : 1) * (2.4 + (close ? 15 : 24) * roll() ** 1.4), x = w.x + off * Math.cos(w.turn), z = w.z - off * Math.sin(w.turn), { a, b, t } = skyAt(w.part), palette = t < .5 ? a : b
    if (clear(x, z) > 0) homes.push({ x, z, palette: ['Night Bloom', 'Lantern Marsh', 'Coral Sky'].includes(palette) ? palette : 'Night Bloom' })
  }
  return homes
}

/** Many small lights in the air. Each sleeps in the grass until the wearer comes, then rises, and drifts around its place. */
export class Swarm {          // where they live: lampsOf()
  /** homes: [{ x, z, palette }]. */
  constructor(scenery, kind, homes) {
    this.scenery = scenery; const v = scenery.prepared.get(kind)[0]
    this.all = homes.map(({ x, z, palette }, i) => { const roll = dice(91, i), y = scenery.heights.at(x, z), one = scenery.put(null, v, palette, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], v.radius, [0, 0, 0, 0], 0); one.seen = -1; return { one, x, z, y: Math.max(y, 0), up: 0, high: .9 + 4.2 * roll() ** 1.6, wide: .8 + 2.2 * roll(), quick: .5 + .8 * roll(), at: roll() * 60, late: roll() * 3, size: .8 + .7 * roll() } })
  }
  /** Puts all of them back to sleep. */
  reset() { this.all.forEach((s, i) => { s.up = 0; s.called = false; s.late = dice(17, i)() * 3; s.one.seen = -1 }); this.scenery.news++ }
  /** calls: they may wake up. leave: from 0 to 1, they rise into the morning. */
  step(t, dt, x, z, calls, leave = 0) {
    this.awake = 0
    for (const s of this.all) {
      const d = Math.hypot(s.x - x, s.z - z); if (d > 95) { s.one.seen = -1; continue }
      if (calls && d < 24) s.called = true
      if (s.called) { s.late -= dt; if (s.late < 0) s.up = Math.min(1, s.up + dt / 5) }
      if (s.up <= 0) { s.one.seen = -1; continue }
      const k = smooth(0, 1, s.up), a = (t + s.at) * s.quick, { m } = s.one, X = s.x + k * s.wide * (Math.sin(a * .7) + .4 * Math.sin(a * 1.9 + 2)), Z = s.z + k * s.wide * (Math.cos(a * .6 + s.at) + .4 * Math.sin(a * 1.7)), turn = a * .7 + s.at, size = s.size * (.35 + .65 * k) * (.92 + .08 * Math.sin(a * 9)), sin = Math.sin(turn) * size, cos = Math.cos(turn) * size
      const y = s.y + .12 + k * s.high * (1 + .16 * Math.sin(a * 1.3)) + leave * leave * (14 + 30 * s.quick)
      m[0] = cos; m[2] = sin; m[3] = X; m[5] = size; m[7] = y; m[8] = -sin; m[10] = cos; m[11] = Z; Object.assign(s.one, { x: X, y, z: Z, seen: 100 }); this.awake++
    }
    this.scenery.news++
  }
}

/**
 * The giant by the sea, as one sees it from everywhere else: a round hill on the horizon, always in its true direction. Far away it looks larger than it would, as the moon does.
 * At `real` meters the two sizes are the same, and from there on the true one is drawn.
 */
export class Hill {
  constructor(scenery, kind, [x, z, turn], { size = 1.5, palette, real = 128 }) {
    const v = scenery.prepared.get(kind)[0]; Object.assign(this, { scenery, x, z, a: turn * Math.PI / 180, size, real, v }); this.one = scenery.put(null, v, palette, new Array(12).fill(0), 1, [0, 0, 0, 0], 0)
  }
  step(x, y, z) {
    const dx = this.x - x, dz = this.z - z, d = Math.hypot(dx, dz), { one } = this; this.far = d
    if (d < this.real) { one.seen = -1; return }
    const at = Math.min(d, 370), size = this.size * at / this.real, s = Math.sin(this.a) * size, c = Math.cos(this.a) * size, X = x + dx / d * at, Z = z + dz / d * at, low = d < 370 ? this.scenery.heights.at(this.x, this.z) : y - 3.5
    one.m.splice(0, 12, c, 0, s, X, 0, size, 0, low, -s, 0, c, Z); Object.assign(one, { x: X, y: low, z: Z, radius: this.v.radius * size, seen: 420 })
  }
}

// ---------------------------------------------------------------- the ground

const RINGS = [{ side: 32, cell: 1, far: 62 }, { side: 128, cell: 4, far: 250 }]
export class Ground {
  /** floor(x, z, high, way, away): other colors of the ground at a place, [[name, share], …], or nothing. away: 1 for the coarse ground, which is only seen from more than 60 meters away. */
  constructor(stage, heights, floor = null) { Object.assign(this, { stage, heights, floor, tiles: new Map(), queue: [], work: null, group: stage.land }) }
  look(x, z) {
    const wanted = new Set(); this.queue = []
    RINGS.forEach(({ side, far }, ring) => {
      const i0 = Math.floor(x / side), j0 = Math.floor(z / side), n = Math.ceil(far / side)
      for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) {
        const d = Math.hypot(Math.max(i * side - x, 0, x - (i + 1) * side), Math.max(j * side - z, 0, z - (j + 1) * side)), key = ring + ',' + i + ',' + j; if (d > far) continue
        wanted.add(key); if (!this.tiles.has(key)) this.queue.push({ key, ring, i, j, d })
      }
    })
    for (const [key, m] of this.tiles) if (!wanted.has(key) && Math.hypot(m.mid[0] - x, m.mid[1] - z) > RINGS[m.ring].far + RINGS[m.ring].side * 1.6) { this.group.remove(m); m.geometry.dispose(); this.tiles.delete(key) }
    this.queue.sort((a, b) => b.d - a.d); this.show()
  }
  // A coarse square is drawn only where no fine ones cover it, and one cell farther, so that no crack shows. It lies a little lower. Under the fine ground it has to be cut away: at the foot of a wall, its large triangles would stick out of it.
  show() {
    const fine = (i, j) => this.tiles.has(`0,${i},${j}`)
    for (const m of this.tiles.values()) {
      if (m.ring === 0) continue
      let mask = ''; for (let v = -1; v < 5; v++) for (let u = -1; u < 5; u++) mask += fine(m.i * 4 + u, m.j * 4 + v) ? 1 : 0; if (mask === m.mask) continue; m.mask = mask
      const has = (u, v) => mask[(v + 1) * 6 + u + 1] === '1', { index } = m.geometry, all = m.whole ??= index.array.slice(), n = Math.sqrt(all.length / 6), k = (n - 2) / 4; let used = 0
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
        const [u0, u1, v0, v1] = [u - 2, u, v - 2, v].map(c => Math.floor(c / k)); if (has(u0, v0) && has(u1, v0) && has(u0, v1) && has(u1, v1)) continue          // the first cell is the edge that hangs down
        const from = 6 * (v * n + u); for (let i = 0; i < 6; i++) index.array[used++] = all[from + i]
      }
      m.geometry.setDrawRange(0, used); index.needsUpdate = true; m.visible = used > 0
    }
  }
  grow(ms) {
    const end = performance.now() + ms
    while (this.work || this.queue.length) { this.work ??= this.lay(this.queue.pop()); while (true) { if (this.work.next().done) { this.work = null; this.show(); break } if (performance.now() > end) return false } if (performance.now() > end) return !this.queue.length }
    return true
  }
  *lay({ key, ring, i, j }) {
    if (this.tiles.has(key)) return
    const { side, cell } = RINGS[ring], n = side / cell, N = n + 3, count = N * N, pos = new Float32Array(3 * count), nor = new Float32Array(3 * count), along = new Float32Array(count), across = new Float32Array(count), pace = new Float32Array(2 * count), inks = COLORS.map(() => new Uint16Array(3 * count)), H = new Float32Array(count), low = ring ? .5 : 0; let most = -1e9, least = 1e9
    for (let v = 0; v < N; v++) { for (let u = 0; u < N; u++) H[v * N + u] = this.heights.plan(i * side + (u - 1) * cell, j * side + (v - 1) * cell); yield }      // one more row on each side, for the slope at the edge
    for (let v = 0; v < N; v++) {
      for (let u = 0; u < N; u++) {
        // The outermost rows hang down at the edge, so that no crack opens between a fine and a coarse square.
        const skirt = u === 0 || v === 0 || u === N - 1 || v === N - 1, U = Math.min(n, Math.max(0, u - 1)), V = Math.min(n, Math.max(0, v - 1)), x = i * side + U * cell, z = j * side + V * cell, k = v * N + u, m = (V + 1) * N + U + 1, y = H[m], e = cell, a = H[m + 1] - H[m - 1], b = H[m + N] - H[m - N], l = Math.hypot(a, 2 * e, b)
        pos.set([x, y - low - (skirt ? 1.6 * cell : 0), z], 3 * k); nor.set([-a / l, 2 * e / l, -b / l], 3 * k); most = Math.max(most, y); least = Math.min(least, y)
        const w = toWay(x, z), { a: p, b: q, t } = paintAt(w.part), P = this.inks(p), Q = this.inks(q), patches = this.floor?.(x, z, y, w, ring ? 1 : 0)
        { const ends = w.meters <= 0 || w.meters >= LENGTH, boards = boardsAt(w.meters); along[k] = (boards ? 1100 : 100) + w.side * w.far; across[k] = ends ? 9 : -trailAt(w.part) * (1 + .3 * Math.sin(w.meters * .35) + .2 * Math.sin(w.meters * .83)); if (w.far > 3 && !ends) { const [composed, climb] = climbAt(x, z); pace[2 * k] = composed; pace[2 * k + 1] = 10 + climb } else { pace[2 * k] = w.meters; pace[2 * k + 1] = ends ? 0 : boards || printsAt(w.part) } }
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) inks[c][3 * k + r] = 65535 * Math.min(1, mix(P[c][r], Q[c][r], t))
        // Patches of moss, straw or leaves, as the biotope here wants them.
        if (patches) for (const [name, share] of patches) { const A = this.ink(name, p), B = this.ink(name, q); for (let r = 0; r < 3; r++) inks[0][3 * k + r] = mix(inks[0][3 * k + r], 65535 * Math.min(1, mix(A[r], B[r], t)), share) }
      }
      yield
    }
    const index = new Uint16Array(6 * (N - 1) * (N - 1)); let k = 0; for (let v = 0; v < N - 1; v++) for (let u = 0; u < N - 1; u++) { const a = v * N + u, b = a + 1, c = a + N, d = c + 1; index[k++] = a; index[k++] = c; index[k++] = b; index[k++] = b; index[k++] = c; index[k++] = d }
    const g = new T.InstancedBufferGeometry(); g.instanceCount = 1; g.setIndex(new T.BufferAttribute(index, 1)); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('along', new T.BufferAttribute(along, 1)); g.setAttribute('across', new T.BufferAttribute(across, 1)); g.setAttribute('pace', new T.BufferAttribute(pace, 2))
    COLORS.forEach(([name], c) => g.setAttribute(name, new T.BufferAttribute(inks[c], 3, true)))
    for (const [name, list] of [['iA', [1, 0, 0, 0]], ['iB', [0, 1, 0, 0]], ['iC', [0, 0, 1, 0]], ['iData', [.021, 1, 0, MARKS.land]], ['iSway', [0, 0]], ['iRise', [0, 0, 0, 0]]]) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(list), list.length))
    const mid = [(i + .5) * side, (j + .5) * side]; g.boundingSphere = new T.Sphere(new T.Vector3(mid[0], (most + least) / 2, mid[1]), Math.hypot(side * .72, (most - least) / 2 + 2 * cell))
    const mesh = new T.Mesh(g, this.stage.surface); Object.assign(mesh, { ring, i, j, mid }); this.tiles.set(key, mesh); this.group.add(mesh)
  }
  ink(color_, name) { this.dyes ??= new Map(); const key = color_ + name; let c = this.dyes.get(key); if (!c) this.dyes.set(key, c = color(color_, palettes[name])); return c }
  inks(name) { this.known ??= new Map(); let p = this.known.get(name); if (!p) this.known.set(name, p = ['lawn', 'under', 'stone'].map(n => color(n, palettes[name]))); return p }
}

// ---------------------------------------------------------------- the stage

const SKIES = [23, 41, 7]                                     // the shape of the horizon. It changes in the forest and in the dark, where nobody sees it
const HAZE = .42                                              // one sees farther here than in a scene of the library, or the walls of the valley would be paler than the horizon behind them
const NEAR = 90, SEE = 270                                    // a place wakes up at this distance from its edge, and is drawn from that one, in meters
const HAS_WALLS = Object.values(COMPOSED).some(c => c.walls)          // walls of dry stone (drywall.js)
// Where somebody steps into water, rings run outwards, and what is mirrored there trembles. rings: where, how many seconds ago, and how strong.
const RIPPLES = `
  float ring_=0.;for(int i=0;i<10;i++){vec4 q=rings[i];if(q.w<=0.)continue;vec2 d=w-q.xy;float l=length(d),wide=.055+.022*q.z,k=(l-.10-.50*q.z)/wide;if(abs(k)>3.2)continue;
    float s=q.w*exp(-.42*k*k)*(1.-smoothstep(.6,5.2,q.z));bend+=d/max(l,.01)*s*sin(2.7*k)*1.5;ring_=max(ring_,s*smoothstep(.62,.98,cos(2.7*k)));}`
const MIRRORS = new Set(['mirror']), PLAIN = new Set(), m4 = new T.Matrix4(), seen = new T.Frustum(), ball = new T.Sphere()
export class Vast extends TwoEyes {
  constructor(where, { kinds, table, fixed, clear, growth, heights = new Heights() }) {
    super(where); this.waterU.mirroring = { value: 0 }; this.waterU.calm = { value: 0 }; this.waterU.rings = { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)) }; CLEARINGS.forEach(([x, z, r], i) => this.U.clearings.value[i].set(x, z, r, 1)); this.heights = heights; this.places = new Map(); this.sky = null; this.meshes = new Map(); this.moving = []; this.acting = []; this.bright = new Set()
    PONDS.forEach(([ax, az, bx, bz, r], i) => { this.U.pond.value[2 * i].set(ax, az, bx, bz); this.U.pond.value[2 * i + 1].x = r })
    this.graph = this.view_ = { roaming: { size: 1 }, values: {}, each() {}, find: () => [] }
    this.floor = field(({ at: { x, z } }) => heights.at(x, z)); this.camera.far = 460; this.water.scale.setScalar(4)
    this.scenery = new Scenery(this, { kinds, table, fixed, heights, clear, growth: growth?.(heights) }); this.soil = new Ground(this, heights, this.scenery.growth?.floor); this.dry = HAS_WALLS ? new DryWalls(this, heights) : null; this.spot = [NaN, NaN]; this.lampsAt = 0
  }
  // The water of the walk has one color and mirrors nothing, since a mirror means that everything is drawn twice. In a composed chapter it may do so, while still water is in view.
  tailor(text) {
    text = super.tailor(text); if (!/sampler2D reflection/.test(text)) return text; if (!/uniform float landSize,hasLand;/.test(text) || !/\/\/OWN/.test(text) || !/vec2 bend=vec2\([^;]*;/.test(text) || !/float streak=[^;]*;/.test(text)) throw new Error('the program of the water has changed')
    return text.replace('uniform float landSize,hasLand;', 'uniform float landSize,hasLand,mirroring,calm;uniform vec4 rings[10];').replace('//OWN', 'vec3 whole=c;\n  //OWN\n  c=mix(c,whole,mirroring);').replace(/vec2 bend=vec2\([^;]*;/, '$&bend*=1.-STILL*mirroring;bend*=1.-calm;' + RIPPLES).replace(/float streak=[^;]*;/, '$&streak*=1.-STILL*mirroring;streak*=1.-calm;streak=max(streak,.9*ring_);')
      // still water: nobody has ever touched it. No ripple, no foam along its edge, and one sees more of the sky in it, also right below
      .replace('.85*foam*hasLand', '.85*foam*hasLand*(1.-calm)').replace('clamp(.22+.72*f,0.,.9)', 'clamp(.22+.72*f+.42*calm*(1.-f),0.,.9)').replaceAll('STILL', '.8')          // in the first light, the water lies nearly still
  }
  draw(canvas, w, h) {
    const share = (this.sky?.air.mirror ?? 0) && this.sky.air.mirror * this.poolInView(); this.waterU.mirroring.value = share; this.waterU.calm.value = this.sky?.air.still ?? 0; if (this.rings_) this.waterU.rings.value.forEach((v, i) => { const r = this.rings_[i], age = r ? this.time - r.at : -1; age >= 0 && age < 5.2 ? v.set(r.x, r.z, age, r.strong) : v.set(0, 0, 0, 0) }); if (this.mine.water) this.mine.water.asks = share > .01 ? MIRRORS : PLAIN
    return super.draw(canvas, w, h)
  }
  /** 1 while still water is in view, less if it is more than 20 meters away, and 0 from 30 meters on. There one hardly sees what it mirrors. */
  poolInView() { const c = this.both; let most = 0; m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); seen.setFromProjectionMatrix(m4); for (const [x, z, r] of POOLS) { const near = 1 - T.MathUtils.smoothstep(Math.hypot(x - c.position.x, z - c.position.z) - r, 20, 30); if (near <= most) continue; ball.center.set(x, 0, z); ball.radius = r; if (seen.intersectsSphere(ball)) most = near } return most }
  /**
   * Large built things are made as if one touched every part of them, and most of the time one sees them from afar. So each surface gets three more lists of triangles, coarser and coarser, between the same corners.
   * All lists stand in one row, and sift() in ../lib/stage.js says which part of it is drawn. That costs nothing while somebody walks.
   */
  roughly(data, nodes) {
    if (!this.adding || data.index.length < 600) return null
    const size = Math.max(...nodes.map(n => sizeOf(n.matrix))), levels = [{ from: 0, count: data.index.length, cell: 0 }], lists = [data.index]; let end = data.index.length
    for (const cell of ROUGH) { const less = coarse(data, cell / size); if (less.length > .75 * lists.at(-1).length) continue; levels.push({ from: end, count: less.length, cell }); lists.push(less); end += less.length }
    if (levels.length < 2) return null; const index = new Uint32Array(end); let at = 0; for (const l of lists) { index.set(l, at); at += l.length } return { index, levels }
  }
  /** Compiles a place and puts it to sleep. at: its middle. radius: how far it reaches. always: it never sleeps. */
  add(name, thing, { at, radius = 20, palette, seed = 1, always = false, see = SEE }) {
    const graph = compile(thing, { seed, ground: this.floor }), kept = this.open({ graph, meshes: new Map(), moving: [], acting: [], bright: new Set(), running: null, growing: false, fresh: true }), colors = this.palette; this.adding = this.palette = palettes[palette]
    const session = this.session = sessionFor(null, graph, { height: this.heights.at, land: this.floor, water: 0 }); session.warm(.5); super.show(graph); this.camera.far = 460; this.water.scale.setScalar(4)
    const place = { ...this.pack(), name, at, radius, always, see, palette, awake: true, seen: true }; this.places.set(name, place); this.open(kept); this.adding = null; this.palette = colors; this.setSeen(place, false); place.awake = false; return place
  }
  pack() { const { graph, meshes, moving, acting, bright, running, growing, fresh } = this; return { graph, meshes, moving, acting, bright, running, growing, fresh } }
  open(place) { const before = this.pack(); const { graph, meshes, moving, acting, bright, running, growing, fresh } = place; Object.assign(this, { graph, meshes, moving, acting, bright, running, growing, fresh }); return before }
  setSeen(place, on) { if (place.seen === on) return; place.seen = on; for (const mesh of place.meshes.values()) on ? this.copies.add(mesh) : this.copies.remove(mesh) }
  /** The light of this moment comes from the way, and not from a list. sky: what skyAt() gives. */
  weather(when) {
    if (this.adding) return                                    // a place is being built, in colors of its own
    if (when === 'soon' || !this.sky) return super.weather('soon')
    const { a, b, t, sun, mist, hills, growths, prints } = this.sky, U = this.U, key = a + b + t.toFixed(3); 
    // The world breathes, once in eleven seconds. Wind, mist and light all follow the same breath, and so does the sound.
    const wave = Math.sin(this.time * Math.PI * 2 / 11), breath = this.breath = .5 + .5 * wave * (1 - .25 * wave * wave) / .75; U.mist.value = mist * HAZE * (1 + .1 * breath); U.wind.value = .45 + 1.25 * breath
    const [turn, high] = sun.map(d => d * Math.PI / 180), now = [turn, high, sun[2]].map(v => v.toFixed(4)).join(); if (now !== this.sunKey) { this.sunKey = now; U.sunDir.value.set(Math.sin(turn) * Math.cos(high), Math.sin(high), -Math.cos(turn) * Math.cos(high)).normalize(); this.dirtyShadow = true }
    U.sunPower.value = sun[2] * (.96 + .08 * breath); U.rise.value = hills; U.skyline.value = growths; U.tread.value = prints > .3 ? prints : 0; U.skySeed.value = SKIES[(this.sky.part > 3) + (this.sky.part > 8)]
    const { air } = this.sky; U.sunHue.value.set(...air.sunHue); U.shadeHue.value.set(...air.shadeHue); U.dusk.value.set(...air.dusk); U.halo.value.set(...air.halo); U.leafy.value = air.leafy; U.canopy.value = air.canopy; U.lowmist.value = air.lowmist; this.scenery.crowns = air.canopy >= .5; U.clouds.value = air.clouds; U.starry.value = air.starry; this.overHills(turn, high, air.hills)
    if (key !== this.shown) { this.shown = key; this.palette = t <= 0 ? palettes[a] : t >= 1 ? palettes[b] : paletteBetween(palettes[a], palettes[b], t); for (const n of NAMES) U['c_' + n].value.set(...color(n, this.palette)) }
  }
  /** Hills that stand in the way of a low sun, also far away. share: how much they count here. */
  overHills(turn, high, share) {
    const { U } = this, { x, z } = U.focus.value; U.ridgeAt.value.w = share; if (share <= 0) return
    if (!this.ridge) { const r = this.ridge = new Ridge(planned), exact = Stage.card.extensions.get('OES_texture_float_linear'); this.ridgeMap = new T.DataTexture(exact ? r.data : new Uint16Array(r.data.length), r.n, r.n, T.RGFormat, exact ? T.FloatType : T.HalfFloatType); this.ridgeMap.minFilter = this.ridgeMap.magFilter = T.LinearFilter; U.ridge.value = this.ridgeMap }
    if (!this.ridge.look(x, z, turn, high)) return
    const { ridge: r, ridgeMap: map } = this, { data } = map.image; if (data !== r.data) for (let i = 0; i < data.length; i++) data[i] = T.DataUtils.toHalfFloat(r.data[i])
    map.needsUpdate = true; const [a, b] = r.from; U.ridgeAt.value.set(a - r.cell / 2, b - r.cell / 2, r.size, share)          // a number of the map stands for the middle of its cell
  }
  // Nothing in this world moves by the matrix of its mesh: plants, ground and animals have their places in the data of their copies. So three.js need not ask
  // every one of them for its place before each picture. Only the sky, the water and the motes go along with the wearer.
  aim() { super.aim(); const { scene } = this; scene.matrixWorldAutoUpdate = false; for (const o of scene.children) if (o !== this.copies && o !== this.land) o.updateMatrixWorld() }
  /** One step of time, for whoever is awake. */
  tick(t, dt, pointer) {
    this.steps = (this.steps ?? 0) + 1; const eye = this.held_?.position, was = this.pack(); this.turning = false; this.busy = true
    for (const place of this.places.values()) {
      if (place.hidden) { this.setSeen(place, false); place.awake = false; continue }
      const d = eye ? Math.hypot(place.at[0] - eye.x, place.at[1] - eye.z) - place.radius : 0; place.awake = place.always || d < NEAR; this.setSeen(place, place.always || d < place.see)
      if (!place.awake && !place.fresh) continue
      this.open(place); Stage.prototype.tick.call(this, t, dt, pointer); Object.assign(place, this.pack())
    }
    this.open(was); this.busy = false; this.time = t; this.U.time.value = t; this.weather(); this.settle(dt); this.shine()
    this.meshes = new Map(); for (const place of this.places.values()) if (place.seen) for (const [s, m] of place.meshes) this.meshes.set(s, m)
  }
  settle(dt) {
    if (this.busy) return
    const look = this.seen?.look; if (look) this.U.focus.value.set(look[0], look[1] - 1, look[2])
    this.survey(); if (performance.now() - this.lampsAt > 250) { this.lampsAt = performance.now(); this.light() }
  }
  // The twelve nearest lights shine on what is around them.
  light() {
    if (this.busy) return
    const f = this.U.focus.value, all = []
    for (const place of this.places.values()) if (place.awake) for (const n of place.bright) if (n.paint.glow > .02) { const m = n.matrix, d = Math.hypot(m[12] - f.x, m[14] - f.z) / Math.sqrt(n.paint.reach ?? 1); if (d < 26) all.push({ d, node: n }) }          // one sees a fire from farther away than a lamp
    for (const [x, y, z, glow] of this.scenery.lights(f.x, f.z, 26)) { const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; all.push({ d: Math.hypot(x - f.x, z - f.z), node: { matrix: m, paint: { glow, tint: 'light' } } }) }
    const dark = smooth(7.5, 7.8, this.sky?.part ?? 0) * (1 - smooth(8.5, 8.75, this.sky?.part ?? 0)); if (dark > .02) for (const s of (this.trail_ ?? []).slice(0, 5)) { const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, s.x, this.heights.at(s.x, s.z) + .25, s.z, 1]; all.push({ d: Math.hypot(s.x - f.x, s.z - f.z), node: { matrix: m, paint: { glow: .55 * dark, tint: 'light' } } }) }
    all.sort((a, b) => a.d - b.d); const chosen = []
    for (const o of all) { if (chosen.length === 12) break; const m = o.node.matrix; if (!chosen.some(({ node: { matrix: q } }) => Math.hypot(q[12] - m[12], q[13] - m[13], q[14] - m[14]) < .9)) chosen.push(o) }
    this.lit = chosen.map(({ d, node }) => ({ node, strength: Math.min(1.6, chosen.length ? 1.1 : 1) * (1 - smooth(16, 26, d)) })); this.U.lamps.value.forEach((v, i) => { if (i >= this.lit.length) v.set(0, 0, 0, 0) }); 
    // All lamps share one color, the one of this place. But the small one brings its own light along, and the closer it is, the more of it one sees on the ground.
    const usual = color('light', this.palette), [first] = this.lit, own = typeof first?.node.paint.tint === 'string' && first.node.paint.tint[0] === '#' ? color(first.node.paint.tint, this.palette) : null, share = own ? first.strength / this.lit.reduce((s, l) => s + l.strength, 0) : 0
    this.U.lampColor.value.set(...usual.map((v, i) => own ? v + (own[i] - v) * share : v)); this.shine()
  }
  /** The ground remembers for a while where somebody has stepped. */
  step(x, z, now) {
    const list = this.trail_ ??= [], last = list[0]; if (!last || Math.hypot(last.mx - x, last.mz - z) > .74) {
      // The left foot, then the right one.
      const foot = last ? -last.foot : 1, l = last ? Math.hypot(x - last.mx, z - last.mz) : 1, a = last ? (z - last.mz) / l : 0, b = last ? -(x - last.mx) / l : 0; list.unshift({ x: x + .1 * foot * a, z: z + .1 * foot * b, mx: x, mz: z, foot, at: now }); if (list.length > 24) list.pop()
    } else if (last) last.at = now
    this.U.steps.value.forEach((v, i) => { const s = list[i]; s ? v.set(s.x, s.z, 1 - smooth(6, 26, now - s.at)) : v.set(0, 0, 0) })
  }
  /** Rings on the water: somebody has stepped here. strong: 1 for the wearer, less for small feet. */
  wade(x, z, now, strong = 1) {
    const list = this.rings_ ??= [], last = list.find(r => r.strong === strong); if (last && now >= last.at && Math.hypot(last.x - x, last.z - z) < .66) return
    list.unshift({ x, z, at: now, strong }); if (list.length > 10) list.pop()
  }
  /** Ground and plants around the wearer, for at most so many milliseconds. true: all is there. */
  /** How many pieces of land and squares of plants are still missing around the wearer. */
  get waiting() { return this.soil.queue.length + 2 * this.scenery.queue.length + 3 * (this.dry?.queue.length ?? 0) }
  grow(ms, x, z) {
    if (!(Math.hypot(x - this.spot[0], z - this.spot[1]) < 4)) { this.spot = [x, z]; this.soil.look(x, z); this.scenery.look(x, z); this.dry?.look(x, z) }
    const start = performance.now(); if (!this.dry?.built) { const done = this.soil.grow(ms); return this.scenery.grow(Math.max(.2, ms - (performance.now() - start))) && done }
    const done = this.soil.grow(Math.max(.2, ms * .45)), plants = this.scenery.grow(Math.max(.2, ms * .35 - (performance.now() - start))), walls = this.dry.grow(Math.max(.2, ms - (performance.now() - start)))
    return done && plants && walls
  }
  sift(camera, name) {
    [camera, name] = this.closer(camera, name); super.sift(camera, name)
    const v = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, planes = [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]].map(([k, r]) => { const q = [0, 1, 2, 3].map(c => v[4 * c + 3] + k * v[4 * c + r]), l = Math.hypot(q[0], q[1], q[2]); return q.map(n => n / l) })
    const { sent, orders } = this.scenery.sift(camera, name, planes, this.held_?.position ?? camera.position); this.sent += sent; this.orders += orders
  }
}
