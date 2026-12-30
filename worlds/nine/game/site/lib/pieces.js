// A part, taken apart: all of its surfaces, the pieces that each of them is made of, and the crowds that these pieces form, such as the leaves of a tree. cast.js pours them together again.
// No drawing.
import { compile, multiply, identity, stateOf, bends } from './core.js'
import { simpler } from './simpler.js'
import { paces } from './shapes.js'

const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---------------------------------------------------------------- paints

// #region paints
// What a piece looks like: its colors as names, so that every region of a world can print them in its own palette, and everything else that the printer wants to know.
// Each look is written down once, for all casts together, and a corner of a cast only holds its number. The stage keeps the list as a small picture on the card (stage.js).
// dim: how much of its shadow color is already in the light one. It is for what lies deep inside of a crown.
const LOOKS = ['tint', 'shade', 'fade', 'marks', 'tone', 'darker', 'wear', 'grain', 'glow', 'matter', 'dim'], numbers = new Map()
export const paints = []
export function paintNumber(paint, wish) {
  const own = {}; for (const k of LOOKS) if (paint[k] !== undefined) own[k] = paint[k]
  if (wish?.tone) own.tone = wish.tone; if (wish?.darker) own.darker = (own.darker ?? 0) + wish.darker
  const key = JSON.stringify(own); if (!numbers.has(key)) { numbers.set(key, paints.length); paints.push(own) }
  return numbers.get(key)
}
// #endregion

// ---------------------------------------------------------------- surfaces

// All surfaces of a part, each with its frame, its look, and how much the wind moves whatever it grows on. A surface that was itself joined from many (melt, in forms.js) is taken apart again.
const NONE = new Set(['beam', 'glass'])                        // light and glass are drawn in a way of their own, and stay out
// Something in it can be a cast already, because somebody has poured a piece of it before. Then it is opened again, and what was poured counts, not the casting: base says where it lies, and who counts all surfaces.
export function surfacesOf(made, seed, base = null, list = [], count = { who: 0 }) {
  const graph = compile(made, { seed }), swing = new Map(), at = new Map()
  if (!graph.tree) return list
  graph.each(node => {
    const host = node.up, h = swing.get(host), own = { bend: h ? h.bend + h.sway * (node.u ?? 0) ** 1.5 : 0, sway: node.paint.sway ?? 0 }; swing.set(node, own)
    if (!node.shape || NONE.has(node.paint.marks) || node.paint.hidden) return; const m = base ? multiply(base, node.matrix) : node.matrix
    if (node.shape.label === 'cast' && stateOf(node.shape).made) { surfacesOf(stateOf(node.shape).made, stateOf(node.shape).seed ?? seed, m, list, count); return }
    carried(at, node, apart(node.shape, m, node.paint, { ...own, wish: node.wish, id: count.who, group: count.who++, crowd: nameOf(node) }, list))
  })
  return list
}
export function surfacesFrom(nodes, [x, y, z]) {
  const list = [], at = new Map()
  nodes.forEach((node, id) => { const m = Array.from(node.matrix); m[12] -= x; m[13] -= y; m[14] -= z; carried(at, node, apart(node.shape, m, node.paint, { bend: node.bend ?? 0, sway: node.paintSway ?? 0, wish: node.wish, id, group: id, crowd: nameOf(node), whole_: true }, list)) })
  return list
}
// Two parts are the same if they have the same surfaces at the same places in the same looks. The answer is a short text.
const names_ = new WeakMap(); let named = 0
export function sameAs(made, seed) {
  let a = 0x811c9dc5, b = 0x9e3779b9, n = 0; const add = v => { a = Math.imul(a ^ v, 16777619); b = Math.imul(b ^ v, 0x5bd1e995); b ^= b >>> 15 }, text = t => { for (let i = 0; i < t.length; i++) add(t.charCodeAt(i)) }
  compile(made, { seed }).each(node => { if (!node.shape) return; n++; if (!names_.has(node.shape)) names_.set(node.shape, ++named); add(names_.get(node.shape)); for (let k = 0; k < 16; k++) add(Math.round(node.matrix[k] * 4096)); text(nameOf(node)); text(paintText(node.paint)); if (node.wish) text(JSON.stringify(node.wish)) })
  return `${n}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`
}
const paintText = p => { let t = ''; for (const k in p) if (typeof p[k] !== 'function' && k !== 'line') t += `${k}:${typeof p[k] === 'object' ? JSON.stringify(p[k]) : p[k]};`; return t }
// The way back out of a frame.
const undone = m => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C || 1e-20), r = [k * A, k * (c * h - b * i), k * (b * f - c * e), 0, k * B, k * (a * i - c * g), k * (c * d - a * f), 0, k * C, k * (b * g - a * h), k * (a * e - b * d), 0]; return [...r, -(r[0] * x + r[4] * y + r[8] * z), -(r[1] * x + r[5] * y + r[9] * z), -(r[2] * x + r[6] * y + r[10] * z), 1] }
const plainMesh = ({ position, normal, along, across, index, nets, hue, fine, far }) => ({ position, normal, along, across, index, nets, hue, ...fine && { fine }, ...far && { far: far.map(plainMesh) } })
// #region parcel
// Surfaces as plain data, for a worker: lists of numbers and names, and every mesh, frame and whole only once. opened() makes surfaces of them again.
export function parcel(surfaces) {
  const once = () => { const all = new Map(), list = []; return [list, (o, make) => { if (o === undefined || o === null) return -1; if (!all.has(o)) { all.set(o, list.length); list.push(make(o)) } return all.get(o) }] }, [meshes, mesh] = once(), [frames, frame] = once(), [wholes, whole] = once(), plain = p => Object.fromEntries(LOOKS.filter(k => p[k] !== undefined && typeof p[k] !== 'function').map(k => [k, p[k]]))
  const list = surfaces.map(s => ({ mesh: mesh(s.mesh, plainMesh), matrix: Array.from(s.matrix), frame: frame(s.frame, Array.from), whole: whole(s.whole, () => 0), melted: whole(s.melted, () => 0), label: s.label, soft: s.soft, dyed: plain(s.dyed), wish: s.wish ? { tone: s.wish.tone, darker: s.wish.darker } : null, id: s.id, group: s.group, crowd: s.crowd, bend: s.bend, sway: s.sway, carries: !!s.carries }))
  return { list, meshes, frames, wholes: wholes.length }
}
export function opened({ list, meshes, frames, wholes }) { const own = Array.from({ length: wholes }, () => ({})); return list.map(s => ({ ...s, mesh: meshes[s.mesh], frame: frames[s.frame], whole: own[s.whole], melted: own[s.melted], paint: paintNumber(s.dyed, s.wish) })) }
// #endregion
const det = m => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5])
const nameOf = node => `${node.up?.name ?? ''}/${node.name}`
// Whoever carries others is no member of a crowd. Without the branch, its leaves would hang in the air.
const carried = (at, node, mine) => { at.set(node, mine); for (let up = node.up; up; up = up.up) if (at.has(up)) { for (const s of at.get(up)) s.carries = true; break } }
function apart(shape, matrix, paint, more, list, deep = 0) {
  const from = stateOf(shape)?.melted
  if (!from || deep > 4) { const s = { mesh: more.whole_ ? shape.mesh() : meshOf(shape), whole: more.melted ?? shape, label: (more.melted ?? shape).label, soft: bends(shape), matrix, paint: paintNumber(paint, more.wish), ...more, dyed: paint }; list.push(s); return [s] }
  const share = stateOf(shape).options.share ?? 1, graph = compile(share < 1 ? from.made.detail(share) : from.made, { seed: from.seed }), at = new Map(), all = []; if (!graph.tree) return []
  graph.each(n => { if (!n.shape) return; const mine = apart(n.shape, multiply(matrix, n.matrix), from.colors ? { ...paint, tint: n.paint.tint ?? 'stone', shade: undefined, fade: undefined } : paint, { ...more, crowd: `${more.crowd}/${n.name}`, melted: shape, frame: matrix }, list, deep + 1); carried(at, n, mine); all.push(...mine) })
  return all
}

// A surface with more than about a thousand triangles is measured on a coarser one, if it can make one of itself.
const MANY = { orb: 400, stone: 1400 }, roughly = new WeakMap()
function meshOf(shape) {
  if (bends(shape)) return shape.mesh()
  if (roughly.has(shape)) return roughly.get(shape)
  let mesh = shape.mesh(); const n = mesh.index.length / 3, most = MANY[shape.label] ?? 6000
  if (n > most && !mesh.nets && !mesh.hue) mesh = shape.detail(most / n).mesh()
  roughly.set(shape, mesh); return mesh
}

// ---------------------------------------------------------------- pieces and crowds

// The numbers 0, 1, 2 … spread evenly between 0 and 1, wherever one stops: 1/2, 1/4, 3/4, 1/8 … (van der Corput). So whoever is left out first is missed everywhere a little, and nowhere much.
const spread = i => { let r = 0, f = .5; for (i++; i; i >>= 1, f /= 2) if (i & 1) r += f; return r }
// A number that is nearly the same for places that lie near each other: the bits of the three directions, one after the other (Morton).
const woven = (x, y, z) => { let r = 0; for (let k = 6; k >= 0; k--) r = r * 8 + ((x >> k & 1) << 2 | (y >> k & 1) << 1 | z >> k & 1); return r }
const middle = list => list.map(p => p.long).sort((a, b) => a - b)[list.length >> 1]

// Take a surface apart into pieces that hang together, and find out for each: how wide it is, how long, and around which line it would grow wider.
function measured(s, mild = false) {
  const { mesh, matrix: m } = s, hue = mesh.hue ? majority(mesh.hue) : null, tinge = mild && mesh.hue ? mesh.tinge ??= tinges(mesh.hue) : null, pace = mesh.pace ??= mesh.position.length > 3e5 ? new Float32Array(2 * mesh.along.length) : paces(mesh)
  // How much larger is everything here? Along the piece and across it may be two different numbers.
  const X = len(m[0], m[1], m[2]), Y = len(m[4], m[5], m[6]), Z = len(m[8], m[9], m[10]); if (!(X + Y + Z > 1e-9)) return []
  return simpler(mesh, { hue }).map(part => {
    const line = part.line ??= middleOf(mesh, part), d = line.way, along = len(m[0] * d[0] + m[4] * d[1] + m[8] * d[2], m[1] * d[0] + m[5] * d[1] + m[9] * d[2], m[2] * d[0] + m[6] * d[1] + m[10] * d[2]), aside = Math.sqrt(Math.max(1e-30, X * Y * Z / Math.max(along, 1e-9)))
    const long = line.long * along, wide = line.wide * aside, c = part.middle
    return { ...s, mesh, part, hue, tinge, pace, long: Math.max(long, wide), wide, slim: long > 2.2 * wide, scale: Math.min(aside, along), x: m[0] * c[0] + m[4] * c[1] + m[8] * c[2] + m[12], y: m[1] * c[0] + m[5] * c[1] + m[9] * c[2] + m[13], z: m[2] * c[0] + m[6] * c[1] + m[10] * c[2] + m[14], area: part.area * X * Y * Z / Math.max(1e-9, Math.min(X, Y, Z)) }
  })
}
// #region pieces
// Many pieces of one kind are a crowd. A crowd may lose members. rank says when: the lower it is, the longer a piece stays.
// Where a crowd is so thick that one hardly looks through it, a body is put into its middle: its heart. Then nobody has to grow when others leave, because behind them there is something of their color.
export const piecesOf = (made, seed) => piecesFrom(surfacesOf(made, seed))
// mild: a surface with colors of its own may also have a little of them. This takes more looks, and is for what one may stand in front of (blocks.js).
export function piecesFrom(surfaces, mild = false) {
  const hearts = [], inner = new Map(), hearty = s => {
    const h = heartOf(s, surfaces); if (!h) return null; const matrix = s.frame ?? s.matrix, leaf = h.leaf * Math.cbrt(Math.abs(det(matrix)))
    // The skin of a heart is painted with leaves (planted.js). grain says how many of them have room on a meter. A few sizes are enough, so that a thousand hearts do not need a thousand looks.
    hearts.push({ ...s, matrix, mesh: h.mesh, grow: h.grow, leaf, dyed: h.sheet ? { ...s.dyed, dim: .12 } : { ...s.dyed, marks: 'crown', tone: s.dyed.tone ?? 'dots', dim: .10, grain: 2 ** (Math.round(2 * Math.log2(.62 / leaf)) / 2) }, heart: true, sway: s.sway * .6 }); return { out: h.out, n: 0 }
  }
  const seen = new Map(); for (const s of surfaces) { const key = s.melted ? s.group : s; if (!seen.has(key)) seen.set(key, hearty(s)); if (seen.get(key)) inner.set(s, seen.get(key)) }
  const all = surfaces.flatMap(s => { const h = inner.get(s); return measured(s, mild).map(p => { p.hearty = !!h; p.out = h?.out ? h.out[h.n++] ?? 1 : 1; return p }) })
  for (const s of surfaces) if (s.dyed.marks === 'crown') all.push(...fringe(s))
  crowded(all)
  for (const h of hearts) all.push(...measured({ ...h, paint: paintNumber(h.dyed, h.wish) }))
  // Some plants bring simpler surfaces of themselves along (undergrowth.js), and the crown of a tree gets some here. They take turns: one goes when its small leaves, or its bodies, are too small in the picture, and the next one comes. fine: how large these are in each of them, in meters.
  const taking = (own, s, fine, far, foot, clumps) => {
    const turns = { fine, foot, clumps }; for (const p of own) Object.assign(p, { turns, turn: 0 })
    far.forEach((mesh, k) => { const list = measured({ ...s, mesh }, mild).map(p => Object.assign(p, { turns, turn: k + 1, out: 1, ...clumps && { within: fine.at(-1) } })); if (!clumps) together(list); all.push(...list) })          // no cloud leaves alone: all of them together are the crown
  }
  for (const s of surfaces) {
    const clumps = !s.mesh.far && s.dyed.marks === 'crown' ? clumpsOf(s.mesh) : null, list = clumps ?? (s.mesh.far ? [s.mesh, ...s.mesh.far] : null); if (!list) continue
    const scale = Math.cbrt(Math.abs(det(s.matrix))); taking(all.filter(p => p.id === s.id && p.mesh === s.mesh), s, list.map(m => m.fine * scale), list.slice(1), s.matrix[13], !!clumps)
  }
  if (!mild) {
    const crowds = new Map(); for (const p of all) if (p.many && !p.hearty && !p.turns) { if (!crowds.has(p.crowd)) crowds.set(p.crowd, []); crowds.get(p.crowd).push(p) }
    for (const own of crowds.values()) { const clumps = own.length > 11 && median(own.map(p => p.long / p.wide)) < 5 ? skinOf(own) : null; if (!clumps) continue; const looks = new Map(); for (const p of own) looks.set(p.paint, (looks.get(p.paint) ?? 0) + 1); const [usual] = [...looks].reduce((a, b) => b[1] > a[1] ? b : a), { many, rank, where, lost, front, part, ...s } = own.find(p => p.paint === usual); taking(own, { ...s, matrix: identity(), frame: undefined }, clumps.map(m => m.fine), clumps.slice(1), median(own.map(p => p.y)), true) }
  }
  return all
}
// No color of a plant goes before the others. A petal is much smaller than its stem, so it would be gone long before it, and from far away a red flower would be a black stroke.
function together(list) {
  const colors = new Map(); for (const p of list) { const c = colorOf(p); if (!colors.has(c)) colors.set(c, []); colors.get(c).push(p) }
  if (colors.size < 2) return; const long = Math.max(...[...colors.values()].map(middle)); for (const own of colors.values()) if (middle(own) < .5 * long) for (const p of own) p.within = long
}
// Whoever grows in the place of others has to have their color. Petals and stems are one surface, and still they are two crowds: otherwise a black stem would grow when a red petal leaves.
const colorOf = p => p.hue ? p.hue[p.part.corners[0]] : -1
function crowded(all) {
  const crowds = new Map(); for (const p of all) { if (p.carries) continue; const key = p.hue ? `${p.crowd} ${colorOf(p)}` : p.crowd; if (!crowds.has(key)) crowds.set(key, []); crowds.get(key).push(p) }
  const low = [Infinity, Infinity, Infinity]; let size = 1e-6; for (const p of all) { if (p.x < low[0]) low[0] = p.x; if (p.y < low[1]) low[1] = p.y; if (p.z < low[2]) low[2] = p.z } for (const p of all) size = Math.max(size, p.x - low[0], p.y - low[1], p.z - low[2])
  const longest = all.reduce((l, p) => Math.max(l, p.long), 1e-9)
  for (let list of crowds.values()) {
    if (list.length < 6) continue; const usual = middle(list); list = list.filter(p => p.long < 2.6 * usual); if (list.length < 6 || usual > .5 * Math.max(size, longest)) continue
    // A few large ones, such as the caps along a stalk, are no crowd either. One would miss each of them.
    if (list.length < 16 && usual > .12 * size) continue
    for (const p of list) p.where = woven((p.x - low[0]) / size * 127, (p.y - low[1]) / size * 127, (p.z - low[2]) / size * 127); list.sort((a, b) => a.where - b.where).forEach((p, i) => { p.many = true; p.rank = spread(i) })
  }
  const kinds = new Map(); for (const p of all) if (!p.many) { if (!kinds.has(p.crowd)) kinds.set(p.crowd, []); kinds.get(p.crowd).push(p) } for (const list of kinds.values()) chained(list)
  if (all.length > 300) unseen(all, low, size)
}
// Pieces of one kind that touch each other are one thing, such as the links of a neck. Each of them alone may be too small to be seen from far away, and still nobody may leave out the neck. within: how long the whole chain is.
function chained(own) {
  if (own.length < 4 || own.length > 400) return; const up = own.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let i = 0; i < own.length; i++) for (let j = 0; j < i; j++) { const a = own[i], b = own[j]; if (len(a.x - b.x, a.y - b.y, a.z - b.z) < .55 * (a.long + b.long)) up[root(i)] = root(j) }
  const chains = new Map(); own.forEach((p, i) => { const r = root(i); if (!chains.has(r)) chains.set(r, []); chains.get(r).push(p) })
  for (const c of chains.values()) { if (c.length < 4) continue; const span = k => Math.max(...c.map(p => p[k])) - Math.min(...c.map(p => p[k])), long = len(span('x'), span('y'), span('z')); for (const p of c) if (long > 2.5 * p.long && !p.slim) p.within = long }
}
// #endregion

// #region fringe
// Somebody has made the crown of a tree out of smooth bodies, and lets the card paint leaves on them. Then a few real leaves are planted on these bodies, so that their edges are not smooth in front of the sky.
// They belong to a crowd with a heart, so they are gone where they would be too small to be seen.
const fringes = new WeakMap()
function fringe(s) {
  const X = len(s.matrix[0], s.matrix[1], s.matrix[2]) || 1, grain = (s.dyed.grain ?? 1) * X, body = s.mesh; let known = fringes.get(body); if (!known) fringes.set(body, known = new Map()); if (!known.has(grain)) known.set(grain, leafy(body, 1.25 / grain))
  const mesh = known.get(grain); if (!mesh) return []; const dyed = { ...s.dyed, marks: 'leaf', grain: undefined }; return measured({ ...s, mesh, crowd: `${s.crowd}/fringe`, dyed, paint: paintNumber(dyed, s.wish), carries: false }).map(p => Object.assign(p, { hearty: true, out: 1 }))
}
// Leaves of this length on a body: one for every so many square meters, each of them four corners. It takes the color of the place where it grows.
function leafy({ position: P, index: I, hue }, long) {
  const position = [], normal = [], along = [], across = [], index = [], from = [], dice = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }; let all = 0; for (let t = 0; t < I.length; t += 3) all += len(...crossed(P, 3 * I[t], 3 * I[t + 1], 3 * I[t + 2])) / 2
  const room = Math.max(1.15 * long * long, all / 3600); let owed = .5 * room, n = 0          // a very large crown gets 3,600 of them
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], q = crossed(P, a, b, c), l = len(...q); if (l < 1e-9) continue; owed += l / 2; const N = q.map(v => v / l)
    for (; owed > room; owed -= room, n++) {
      let u = dice(3 * n), v = dice(3 * n + 1); if (u + v > 1) { u = 1 - u; v = 1 - v } const w = dice(3 * n + 2), foot = [0, 1, 2].map(k => P[a + k] + u * (P[b + k] - P[a + k]) + v * (P[c + k] - P[a + k])), turn = 6.2832 * w, size = long * (.7 + .6 * dice(n + .5))
      let way = [N[0] * .75 + .55 * Math.sin(turn), N[1] * .75 - .38 + .3 * (v - .5), N[2] * .75 + .55 * Math.cos(turn)], k = len(...way); way = way.map(x => x / k)
      let side = [way[1] * N[2] - way[2] * N[1] + .3 * (u - .5), way[2] * N[0] - way[0] * N[2] + .3 * (w - .5), way[0] * N[1] - way[1] * N[0]]; const d = side[0] * way[0] + side[1] * way[1] + side[2] * way[2]; side = side.map((x, i) => x - d * way[i]); k = len(...side) || 1; side = side.map(x => x / k); const up = [side[1] * way[2] - side[2] * way[1], side[2] * way[0] - side[0] * way[2], side[0] * way[1] - side[1] * way[0]], o = position.length / 3
      for (const [g, h, y] of [[-.12, 0, 0], [.42, -.27, .06], [.42, .27, .06], [1, 0, -.10]]) { position.push(...foot.map((x, i) => x + size * (g * way[i] + h * side[i] + y * up[i]))); normal.push(...up.map((x, i) => x + h * .9 * side[i])); along.push(Math.max(0, g)); across.push(.5 + 1.8 * h); from.push(I[t]) }
      index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2)
    }
  }
  if (!n) return null; const m = hue?.list.length
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index), ...hue && { hue: { list: hue.list, share: Float32Array.from({ length: from.length * m }, (_, i) => hue.share[from[Math.floor(i / m)] * m + i % m]) } } }
}
// #endregion

// #region clumps
// The crown of a tree is made of many round bodies, and they form clouds at the ends of its branches. Far away, every cloud becomes one body, then a few clouds together, and at last the whole crown. So the tree keeps its outline when its bodies are smaller than what one can see.
// Bodies that lie near each other belong together. The clouds of a tree are flat and lie above each other, so a meter upwards counts twice. We begin with one of them, and take the one that is farthest from all others that we have, until nobody is farther away than half the width of a cloud.
const crowns = new WeakMap()
function clumpsOf(mesh) {
  if (crowns.has(mesh)) return crowns.get(mesh); const parts = simpler(mesh, { hue: mesh.hue ? majority(mesh.hue) : null }), large = Math.max(...parts.map(p => p.area)), bodies = parts.filter(p => p.area > .04 * large && p.triangles.length > 3)
  const made = bodies.length < 12 ? null : cloudsOf(mesh, bodies.map(p => ({ middle: p.middle, area: p.area, wide: (p.line ??= middleOf(mesh, p)).wide, corners: p.corners }))); crowns.set(mesh, made); return made
}
// bodies: [{ middle, area, wide, corners }], and corners are numbers of corners of this mesh. The answer: a list of surfaces, each simpler than the one before. The first one stands for the bodies themselves. fine: how large the things in it are, in meters.
function cloudsOf(mesh, bodies) {
  const at = bodies.map(p => p.middle), low = [0, 1, 2].map(k => Math.min(...at.map(q => q[k]))), high = [0, 1, 2].map(k => Math.max(...at.map(q => q[k]))), usual = median(bodies.map(p => p.wide)), far = (a, b) => len(a[0] - b[0], 2 * (a[1] - b[1]), a[2] - b[2]), span = far(high, low) + usual, out = [{ fine: usual }]
  for (const [share, seen] of [[.2, .11], [.45, .45], [.8, .8], [2, 1]]) {
    const wide = share * span; if (wide < 1.8 * usual) continue; const mids = [at.reduce((a, q) => q[1] > a[1] ? q : a)]; for (;;) { let most = 0, next = null; for (const q of at) { const d = Math.min(...mids.map(m => far(m, q))); if (d > most) { most = d; next = q } } if (most < wide / 2) break; mids.push(next) }
    let of = null; for (let round = 0; round < 3; round++) { of = at.map(q => mids.reduce((b, m, i) => far(m, q) < far(mids[b], q) ? i : b, 0)); mids.forEach((_, i) => { let n = 0; const sum = [0, 0, 0]; at.forEach((q, k) => { if (of[k] !== i) return; n += bodies[k].area; for (let c = 0; c < 3; c++) sum[c] += bodies[k].area * q[c] }); if (n) mids[i] = sum.map(v => v / n) }) }
    out.push(Object.assign(joined(mids.flatMap((_, i) => { const own = bodies.filter((_, k) => of[k] === i); return own.length ? [clump(mesh, own)] : [] })), { fine: seen * span }))
  }
  return out.length > 1 ? out : null
}
// One body around some others: we stand in their middle and look in 42 directions, and in each of them the skin lies where the bodies end. Every corner takes the color of the nearest corner of theirs.
function clump({ position: P, hue }, bodies) {
  const corners = bodies.flatMap(p => p.corners), n = corners.length, c = [0, 1, 2].map(k => corners.reduce((sum, v) => sum + P[3 * v + k], 0) / n), wide = [0, 1, 2].map(k => Math.max(1e-6, Math.sqrt(corners.reduce((sum, v) => sum + (P[3 * v + k] - c[k]) ** 2, 0) / n))), { v, f } = directions(), m = hue?.list.length
  const seen = corners.map(q => { const x = (P[3 * q] - c[0]) / wide[0], y = (P[3 * q + 1] - c[1]) / wide[1], z = (P[3 * q + 2] - c[2]) / wide[2], l = len(x, y, z) || 1e-9; return [x / l, y / l, z / l, l] }), around = v.map(() => []); for (const [a, b, d] of f) { around[a].push(b, d); around[b].push(a, d); around[d].push(a, b) }
  let r = v.map(([a, b, d]) => { const near = seen.filter(q => q[0] * a + q[1] * b + q[2] * d > .8).map(q => q[3] * (q[0] * a + q[1] * b + q[2] * d)).sort((x, y) => y - x); return near.length ? near[Math.floor(near.length * .12)] : 0 }); r = r.map((q, i) => q || .8 * around[i].reduce((s, j) => s + r[j], 0) / around[i].length); r = r.map((q, i) => .7 * q + .3 * around[i].reduce((s, j) => s + r[j], 0) / around[i].length)
  const position = v.flatMap((d, i) => d.map((x, k) => c[k] + x * r[i] * wide[k])), ys = v.map((_, i) => position[3 * i + 1]), low = Math.min(...ys), high = Math.max(...ys)
  const share = hue && v.flatMap((_, i) => { let best = 0, d = Infinity; for (const q of corners) { const e = (P[3 * q] - position[3 * i]) ** 2 + (P[3 * q + 1] - position[3 * i + 1]) ** 2 + (P[3 * q + 2] - position[3 * i + 2]) ** 2; if (e < d) { d = e; best = q } } return Array.from(hue.share.subarray(m * best, m * best + m)) })
  return { position, index: f.flat(), along: ys.map(y => smooth(0, 1, (y - low) / Math.max(1e-6, high - low))), across: v.map(d => Math.atan2(d[2], d[0]) / (2 * Math.PI) + .5), ...hue && { hue: { list: hue.list, share } } }
}
// A crowd of copies, such as the plates of an animal, can cover what lies under it like a skin. Then it gets clouds as well, or two last plates would grow until they are larger than the animal. null: it does not cover that much, as grass on a hill. Threads and blades are no skin either.
function skinOf(crowd) {
  const position = [], bodies = crowd.map(p => { const list = cornersOf(p), first = position.length / 3; for (const q of list) position.push(q[0], q[1], q[2]); return { middle: [p.x, p.y, p.z], area: p.area, wide: p.wide, corners: list.map((_, i) => first + i) } }), mesh = { position }
  const { position: P, index: I } = joined([clump(mesh, bodies)]); let area = 0; for (let t = 0; t < I.length; t += 3) area += len(...crossed(P, 3 * I[t], 3 * I[t + 1], 3 * I[t + 2])) / 2; return bodies.reduce((sum, b) => sum + b.area, 0) / 2 < .45 * area ? null : cloudsOf(mesh, bodies)
}
// Several surfaces as one, with its normals.
function joined(list) {
  let first = 0; const position = list.flatMap(q => q.position), index = list.flatMap(q => { const I = q.index.map(i => i + first); first += q.position.length / 3; return I }), mesh = shaded(Float32Array.from(position), Uint32Array.from(index), list.flatMap(q => q.along), list.flatMap(q => q.across)); if (list[0].hue) mesh.hue = { list: list[0].hue.list, share: Float32Array.from(list.flatMap(q => q.hue.share)) }; return mesh
}
// #endregion

// #region unseen
// In a thick crown, most leaves are hidden by others from every side. They are the first to go. We look at the crown from fourteen directions, and hold a grid of small squares in front of it.
// Every piece covers some squares. Whoever has others in front of itself in all of its squares, seen from everywhere, is not seen.
const LOOKS_FROM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, -1, 1], [-1, -1, 1], [1, -1, -1], [-1, -1, -1], [1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1]]
function unseen(all, low, size) {
  const n = Math.min(90, Math.ceil(2 * Math.sqrt(all.length))), cells = new Float32Array(n * n), cell = 1.75 * size / n, mid = low.map(v => v + size / 2)
  for (const p of all) p.front = Infinity
  const N = all.length, far = new Float32Array(N), order = new Uint32Array(N), x_ = new Float32Array(N), y_ = new Float32Array(N), z_ = new Float32Array(N), r_ = new Float32Array(N), add_ = new Float32Array(N)
  for (let i = 0; i < N; i++) { const p = all[i]; x_[i] = p.x - mid[0]; y_[i] = p.y - mid[1]; z_[i] = p.z - mid[2]; r_[i] = Math.min(4, Math.sqrt(p.long * p.wide) / 2 / cell); add_[i] = p.long * p.wide * .3 / (cell * cell) }
  for (const d of LOOKS_FROM) {
    const l = len(...d), [a, b, c] = d.map(v => v / l), h = Math.abs(b) > .9 ? [1, 0, 0] : [0, 1, 0], u = [h[1] * c - h[2] * b, h[2] * a - h[0] * c, h[0] * b - h[1] * a], k = len(...u); u.forEach((v, i) => { u[i] = v / k }); const w = [b * u[2] - c * u[1], c * u[0] - a * u[2], a * u[1] - b * u[0]]
    // Who stands nearest comes first. 2,000 steps of depth are exact enough, so we do not have to compare them with each other.
    cells.fill(0); const many = new Uint32Array(2050); for (let i = 0; i < N; i++) { const q = (1000 - (x_[i] * a + y_[i] * b + z_[i] * c) / size * 990) | 0; far[i] = q < 0 ? 0 : q > 2047 ? 2047 : q; many[far[i] + 1]++ } for (let i = 1; i < 2050; i++) many[i] += many[i - 1]; for (let i = 0; i < N; i++) order[many[far[i]]++] = i
    for (let o = 0; o < N; o++) {
      const e = order[o], x = (x_[e] * u[0] + y_[e] * u[1] + z_[e] * u[2]) / cell + n / 2, y = (x_[e] * w[0] + y_[e] * w[1] + z_[e] * w[2]) / cell + n / 2, r = r_[e], i0 = Math.max(0, Math.round(x - r)), i1 = Math.min(n - 1, Math.round(x + r)), j0 = Math.max(0, Math.round(y - r)), j1 = Math.min(n - 1, Math.round(y + r)), add = add_[e] / Math.max(1, (i1 - i0 + 1) * (j1 - j0 + 1))
      let least = Infinity; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * n + i; if (cells[q] < least) least = cells[q]; cells[q] += add }
      if (least < all[e].front) all[e].front = least
    }
  }
  for (const p of all) if (p.many && p.front > 2) p.lost = true
}
// #endregion

// ---------------------------------------------------------------- hearts

const known = new WeakMap(), COS = .84
const median = list => list.sort((a, b) => a - b)[list.length >> 1]
// The heart of a surface that is made of many leaves, measured in its own frame, so that every copy of it can use the same one. null: it has none.
function heartOf(s, surfaces) {
  const { whole } = s; if (known.has(whole)) return known.get(whole); if (s.label === 'bed' || s.mesh.fine) { known.set(whole, null); return null }          // plants that are written leaf by leaf (undergrowth.js) have gaps where they want them. And whatever is built (steel.js) brings its own simpler surfaces along: a heart in a stair is a lump in the middle of the way, as long as a house
  let pieces = null
  if (s.melted) { const back = undone(s.frame); pieces = surfaces.filter(q => q.group === s.group && q.melted === s.melted && q.frame === s.frame).flatMap(q => measured({ ...q, matrix: multiply(back, q.matrix) })) } else if (!s.soft && s.mesh.position.length < 2e5 && simpler(s.mesh).length > 11) pieces = measured({ ...s, matrix: identity(), crowd: 'one' })
  let h = null; if (pieces?.length > 11) { crowded(pieces); h = feather(pieces) ?? cushion(pieces) }
  known.set(whole, h); return h
}
// Some corners of a piece, where they stand. The fourth number says how far along the piece they are.
const cornersOf = (p, most = 10) => { const { mesh: { position: P, along }, matrix: m, part: { corners } } = p, out = [], step = Math.max(1, corners.length / most); for (let k = 0; k < corners.length; k += step) { const v = corners[k | 0], c = 3 * v; out.push([m[0] * P[c] + m[4] * P[c + 1] + m[8] * P[c + 2] + m[12], m[1] * P[c] + m[5] * P[c + 1] + m[9] * P[c + 2] + m[13], m[2] * P[c] + m[6] * P[c + 1] + m[10] * P[c + 2] + m[14], along[v]]) } return out }

// #region cushion
// The heart of a bush: we stand in its middle and look in 42 directions. In each of them the leaves end somewhere, and a little before that lies the skin of the heart.
let ways = null
const directions = () => ways ??= (() => { const t = (1 + Math.sqrt(5)) / 2, unit = v => { const l = len(...v); return v.map(x => x / l) }, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], seen = {}, mid = (a, b) => seen[Math.min(a, b) + '_' + Math.max(a, b)] ??= v.push(unit(v[a].map((x, k) => x + v[b][k]))) - 1; return { v, f: f.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]] }) } })()
function cushion(pieces) {
  const leaves = pieces.filter(p => p.many), rest = pieces.filter(p => !p.many); if (leaves.length < 14) return null
  // A flat bush is pulled up to the height that it would have as a ball, and pressed flat again afterwards. Otherwise its edge would also be seen by whoever looks up.
  // The heart lies where the leaves begin, because there they cover each other. Their tips stick out of it.
  const all = leaves.flatMap(p => cornersOf(p, 14)), points = all.filter(p => p[3] < .6), n = points.length, c = [0, 1, 2].map(k => points.reduce((sum, p) => sum + p[k], 0) / n), wide = [0, 1, 2].map(k => Math.max(1e-6, Math.sqrt(points.reduce((sum, p) => sum + (p[k] - c[k]) ** 2, 0) / n))), size = 4 * Math.max(...wide)
  if (rest.some(p => !p.slim && p.long > .5 * size)) return null          // it has one already
  const { v, f } = directions(), seenFrom = list => list.map(p => { const x = (p[0] - c[0]) / wide[0], y = (p[1] - c[1]) / wide[1], z = (p[2] - c[2]) / wide[2], l = len(x, y, z) || 1e-9; return [x / l, y / l, z / l, l] })
  // Two answers for each direction: how far the leaves reach, and where the middle of them is. The heart has the size of the second, and grows to the first.
  const around = v.map(() => []), mean = list => list.reduce((a, b) => a + b, 0) / list.length; for (const [a, b, d] of f) { around[a].push(b, d); around[b].push(a, d); around[d].push(a, b) }
  const reach = (from, share) => { let r = v.map(([a, b, d]) => { const near = from.filter(q => q[0] * a + q[1] * b + q[2] * d > COS).map(q => q[3] * (q[0] * a + q[1] * b + q[2] * d)).sort((x, y) => y - x); return near.length ? near[Math.floor(near.length * share)] : 0 }); r = r.map((q, i) => q || .5 * mean(around[i].map(j => r[j])) || .3 * mean(r)); return r.map((q, i) => .7 * q + .3 * mean(around[i].map(j => r[j]))) }
  const outside = reach(seenFrom(all), .15), r = reach(seenFrom(points), .3), grow = Math.min(2, Math.max(1.12, mean(outside) / mean(r)))
  const position = new Float32Array(3 * v.length), index = Uint32Array.from(f.flat()), high = Math.max(...v.map((d, i) => d[1] * r[i])), low = Math.min(...v.map((d, i) => d[1] * r[i])); v.forEach((d, i) => { for (let k = 0; k < 3; k++) position[3 * i + k] = c[k] + d[k] * r[i] * wide[k] * .96 })
  // Is the crowd thick enough? All leaves together have to cover the skin of the heart.
  const mesh = shaded(position, index, v.map((d, i) => smooth(0, 1, (d[1] * r[i] - low) / Math.max(1e-6, high - low))), v.map(d => Math.atan2(d[2], d[0]) / (2 * Math.PI) + .5)); let skin = 0; for (let t = 0; t < index.length; t += 3) skin += len(...crossed(position, 3 * index[t], 3 * index[t + 1], 3 * index[t + 2])) / 2
  if (leaves.reduce((sum, p) => sum + p.area, 0) / 2 < .42 * skin) return null
  // How far does each piece stick out of the heart, as a share of its length? Those that lie on it are not missed when they leave.
  const out = Float32Array.from(pieces, p => { let most = 0; for (const [a, b, d, l] of seenFrom(cornersOf(p, 8))) { let k = 0, best = -2; for (let i = 0; i < v.length; i++) { const q = v[i][0] * a + v[i][1] * b + v[i][2] * d; if (q > best) { best = q; k = i } } most = Math.max(most, (l - r[k] * .96) * len(a * wide[0], b * wide[1], d * wide[2])) } return most / p.long })
  return { mesh, grow, out, leaf: median(leaves.map(p => p.wide)) }
}
// #endregion
const crossed = (P, a, b, c) => { const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; return [y * w - z * v, z * u - x * w, x * v - y * u] }
function shaded(position, index, along, across, nets) {
  const normal = new Float32Array(position.length); for (let t = 0; t < index.length; t += 3) { const q = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], n = crossed(position, ...q); for (const i of q) for (let k = 0; k < 3; k++) normal[i + k] += n[k] }
  for (let i = 0; i < normal.length; i += 3) { const l = len(normal[i], normal[i + 1], normal[i + 2]) || 1; normal[i] /= l; normal[i + 1] /= l; normal[i + 2] /= l }
  return { position, normal, along: Float32Array.from(along), across: Float32Array.from(across), index, ...nets && { nets } }
}

// #region feather
// The heart of a feather: leaflets on both sides of a rib. It is one leaf, from the tips on the one side over the rib to the tips on the other side. Its veins run as the leaflets do.
function feather(pieces) {
  const leaves = pieces.filter(p => p.many), ribs = pieces.filter(p => !p.many && p.slim).sort((a, b) => b.long - a.long); if (leaves.length < 10 || !ribs.length) return null
  const [rib] = ribs, n = 24, { matrix: m, part, mesh: { along } } = rib, line = part.line, corners = part.corners, lo = corners.reduce((l, c) => Math.min(l, along[c]), Infinity), hi = corners.reduce((l, c) => Math.max(l, along[c]), -Infinity), sorted = [...corners].sort((a, b) => along[a] - along[b]), points = []
  for (let k = 0; k <= n; k++) { const u = lo + (hi - lo) * k / n; let best = sorted[0]; for (const c of sorted) if (Math.abs(along[c] - u) < Math.abs(along[best] - u)) best = c; const [x, y, z] = line.at(best), q = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; if (!points.length || len(...q.map((v, i) => v - points.at(-1)[i])) > 1e-6) points.push(q) }
  if (points.length < 3) return null
  const parts = Math.ceil(24 / points.length); for (let i = points.length - 2; i >= 0; i--) { const a = points[i], b = points[i + 1]; points.splice(i + 1, 0, ...Array.from({ length: parts - 1 }, (_, k) => a.map((v, q) => v + (b[q] - v) * (k + 1) / parts))) }          // the same line in smaller steps
  // Where does a point lie, as seen from the rib? u is the nearest place on it, way the direction from there, and aside the same without what it leans forwards.
  const seen = p => {
    let u = 0, d = Infinity; points.forEach((q, i) => { const e = len(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (e < d) { d = e; u = i } })
    const q = points[u], way = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], a = points[Math.max(0, u - 1)], b = points[Math.min(points.length - 1, u + 1)], e = b.map((v, k) => v - a[k]), l = len(...e) || 1e-9, lean = (way[0] * e[0] + way[1] * e[1] + way[2] * e[2]) / l; return { u, way, aside: way.map((v, k) => v - lean * e[k] / l), far: d }
  }
  // For every leaflet: where does it leave the rib, and where is its tip, seen from there? One leaflet may reach to both sides.
  const list = leaves.map(p => cornersOf(p, 24).map(seen)), foot = list.map(q => q.reduce((a, b) => b.far < a.far ? b : a)); if (foot.filter((f, i) => f.far < .3 * leaves[i].long).length < .7 * leaves.length) return null
  // Do they all lie in two directions, left and right?
  const side = list.flat().reduce((best, t) => len(...t.aside) > len(...best) ? t.aside : best, [0, 0, 0]), l = len(...side); if (l < 1e-9) return null
  const X = side.map(v => v / l), dot = w => w[0] * X[0] + w[1] * X[1] + w[2] * X[2]; let inside = 0, all = 0; for (const t of list.flat()) { const q = dot(t.aside); inside += q * q; all += len(...t.aside) ** 2 } if (inside < .7 * all) return null
  const left = [], right = []; list.forEach((q, i) => { for (const [to, sign] of [[left, -1], [right, 1]]) { const t = q.reduce((a, b) => sign * dot(b.aside) > sign * dot(a.aside) ? b : a); if (sign * dot(t.aside) > .25 * leaves[i].long) to.push({ u: foot[i].u, way: points[foot[i].u].map((v, k) => points[t.u][k] + t.way[k] - v) }) } }); if (left.length < 4 || right.length < 4) return null
  const rows = 9, position = [], u_ = [], v_ = [], index = [], reach = (list, u) => { let sum = 0; const way = [0, 0, 0]; for (const t of list) { const w = Math.exp(-(((t.u / (points.length - 1) - u) * rows * .9) ** 2)); sum += w; for (let k = 0; k < 3; k++) way[k] += w * t.way[k] } return way.map(v => .42 * v / (sum || 1)) }, first = Math.min(...foot.map(t => t.u)) / (points.length - 1)
  for (let j = 0; j < rows; j++) { const u = first + (1 - first) * j / (rows - 1), q = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q)), p = points[i].map((v, k) => v + (points[i + 1][k] - v) * (q - i)), end = j === 0 ? .3 : j === rows - 1 ? .35 : 1; for (const [w, a] of [[reach(left, u), 0], [[0, 0, 0], .5], [reach(right, u), 1]]) { position.push(...p.map((v, k) => v + end * w[k])); u_.push(u); v_.push(a) } }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < 2; i++) { const a = 3 * j + i; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
  return { mesh: shaded(Float32Array.from(position), Uint32Array.from(index), u_, v_, [[0, rows, 3, false]]), sheet: true, grow: 2.15, leaf: median(leaves.map(p => p.wide)) }
}
// #endregion

// ---------------------------------------------------------------- one piece

// Which of its colors does a corner have most of? A surface with colors of its own is made of patches then.
// Which mixture of its own colors does a corner have, in steps of a fifth? -1: none of them. The list holds every mixture that occurs, as pairs of a color and its share.
const tinges = ({ list, share }) => {
  const m = list.length, n = share.length / m, out = new Int32Array(n).fill(-1), number = new Map(), all = []
  for (let i = 0; i < n; i++) { let sum = 0; for (let j = 0; j < m; j++) sum += share[i * m + j]; const k = 5 / Math.max(1, sum); let key = 0; for (let j = 0; j < m; j++) key = key * 6 + Math.round(share[i * m + j] * k); if (!key) continue; if (!number.has(key)) { number.set(key, all.length); all.push(list.map((c, j) => [c, Math.round(share[i * m + j] * k) / 5]).filter(q => q[1])) } out[i] = number.get(key) }
  out.list = all; return out
}
const majority = ({ list, share }) => { const m = list.length, n = share.length / m, out = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { let most = .5; for (let j = 0; j < m; j++) if (share[i * m + j] >= most) { most = share[i * m + j]; out[i] = j } } out.list = list; return out }

// The middle line of a piece: for something long, such as a blade or a branch, the middles of its rows. For something round, one point. Whoever has to grow wider does it around this line,
// so a long leaf does not get any longer.
function middleOf({ position: P, along }, part) {
  const { corners, middle } = part; let lo = Infinity, hi = -Infinity; for (const c of corners) { if (along[c] < lo) lo = along[c]; if (along[c] > hi) hi = along[c] }
  const n = hi - lo > 1e-3 ? 9 : 1, sum = new Float64Array(4 * n), bin = c => n === 1 ? 0 : Math.min(n - 1, Math.round((along[c] - lo) / (hi - lo) * (n - 1)))
  for (const c of corners) { const k = 4 * bin(c); sum[k] += P[3 * c]; sum[k + 1] += P[3 * c + 1]; sum[k + 2] += P[3 * c + 2]; sum[k + 3]++ }
  const points = [], shares = []; for (let k = 0; k < n; k++) if (sum[4 * k + 3]) { points.push([sum[4 * k] / sum[4 * k + 3], sum[4 * k + 1] / sum[4 * k + 3], sum[4 * k + 2] / sum[4 * k + 3]]); shares.push(n === 1 ? 0 : k / (n - 1)) }
  // How far do the corners stand beside the line, and how long is it?
  const at = c => { const u = n === 1 ? 0 : (along[c] - lo) / (hi - lo); let k = 0; while (k < points.length - 2 && u > shares[k + 1]) k++; const a = points[k], b = points[Math.min(k + 1, points.length - 1)], s = shares[Math.min(k + 1, points.length - 1)] - shares[k], t = s > 0 ? Math.min(1, Math.max(0, (u - shares[k]) / s)) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
  let long = 0; for (let k = 1; k < points.length; k++) long += len(...points[k].map((v, i) => v - points[k - 1][i]))
  const beside = []; for (const c of corners) { const q = at(c); beside.push(len(P[3 * c] - q[0], P[3 * c + 1] - q[1], P[3 * c + 2] - q[2])) } beside.sort((a, b) => a - b); const wide = 2 * beside[Math.floor(.93 * (beside.length - 1))]
  const a = points[0], b = points.at(-1), l = len(...b.map((v, k) => v - a[k])), way = l > 1e-9 ? b.map((v, k) => (v - a[k]) / l) : [0, 1, 0]
  // Something whose rows do not follow each other along a line, such as a ball, is as long as it is wide.
  if (long < 1.6 * wide) { const size = part.size * .62; return { long: size, wide: size, way: [0, 1, 0], at: () => middle } }
  return { long, wide: Math.max(wide, 1e-4 * long), way, at }
}
