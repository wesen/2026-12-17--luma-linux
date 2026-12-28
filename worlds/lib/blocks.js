// Blocks. A world has thousands of things that never move: steps, boards, trunks that lie on the ground, a shell as large as a hill. Each of their shapes would take an order of its own, with all of its triangles, however far away it is.
// So the land is divided into squares, and everything that stands still in one of them is poured into one surface, with simpler forms for far away (cast.js). Whatever moves, acts or glows by a lambda stays as it is, and so do tiles, light and glass.
// Sixteen squares together are a large one with a surface of its own, for whoever is so far away that nobody could tell. place(…).blocks(24): a square is 24 meters wide. This file says who belongs to which block. No drawing.
import { bends, tileOf } from './core.js'
import { surfacesFrom } from './pieces.js'
import { blockOf, isMade, parcelOf, adopt, paints, FINE } from './cast.js'
import { help } from './helpers.js'

// #region still
// Does this copy stand still? Nothing in it, and nobody who carries it, may have live settings, a self, act, or wait for a click, and it may not be the visitor (walkers holds his name). The stage asks for every copy, and hosts come before those whom they carry.
const APART = new Set(['beam', 'glass', 'land'])                  // these are drawn in a way of their own
const some = o => { for (const k in o) return true; return false }
export function still(node, walkers = []) {
  const { up, part, shape } = node; node.free = !!(up?.free || up?.stirs || node.live.length || node.pose || node.self || part.state || part.acts.length || part.keeps.length || some(part.ons) || walkers.includes(node.name))
  return !node.free && !!shape && shape.label !== 'patch' && shape.label !== 'cast' && !bends(shape) && !APART.has(node.paint.marks) && !node.paint.hidden && !tileOf(node.context)
}
// #endregion

// #region squares
// Which copies belong together? Those whose middles lie in the same square. A thing that is nearly as wide as a square gets a block of its own, so that the others stay small.
export const MANY = 4                                             // a large square is so many small ones wide
export function blocksOf(nodes, side) {
  const small = new Map(), large = new Map()
  const into = (all, key, node, box) => { let b = all.get(key); if (!b) all.set(key, b = { key, nodes: [], low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], done: false }); b.nodes.push(node); for (let k = 0; k < 3; k++) { b.low[k] = Math.min(b.low[k], box[k] - box[3]); b.high[k] = Math.max(b.high[k], box[k] + box[3]) } return b }
  for (const node of nodes) {
    const m = node.matrix, b = ballOf(node.shape), at = k => m[k] * b.x + m[4 + k] * b.y + m[8 + k] * b.z + m[12 + k], r = b.r * Math.sqrt(Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2)), box = [at(0), at(1), at(2), r], square = s => `${Math.floor(box[0] / s)} ${Math.floor(box[2] / s)}`
    into(small, r > side * .42 ? `alone ${node.path}` : square(side), node, box).within = into(large, `large ${square(side * MANY)}`, node, box)
  }
  return [[...small.values()], [...large.values()]]
}
// A ball around a shape: its middle and its radius.
const balls = new WeakMap()
function ballOf(shape) {
  let b = balls.get(shape); if (b) return b; const { position: P } = shape.mesh(), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < low[k]) low[k] = P[i]; if (P[i] > high[k]) high[k] = P[i] }
  const [x, y, z] = low.map((v, k) => (v + high[k]) / 2); let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2); balls.set(shape, b = { x, y, z, r: Math.sqrt(r) }); return b
}
// The surface of a block, around a point on the ground in its middle. near: from which distance on it may get simpler.
export function poured(block, near = 1) {
  const at = block.at = [0, 1, 2].map(k => k === 1 ? block.low[1] : (block.low[k] + block.high[k]) / 2)
  return block.shape = blockOf(surfacesFrom(block.nodes, at), near)
}
// How far is the nearest thing of a block from this eye, along the ground?
export const awayFrom = ({ at, shape }, x, z) => Math.max(0, Math.hypot(x - at[0], z - at[2]) - shape.wide)
// #endregion

// #region keeper
// The blocks of one stage. A block is made by a helper, on another core. Until it is there, its copies are drawn as usual, so nobody has to wait. Without helpers there are no blocks.
// A corner of a block says which look it has, and in which region its thing stands: the number of the look, and 4,096 for each region. And every thing in a block has a number of its own, so that a pixel can say whom it shows.
export const LOOKS = 4096
export class Blocks {
  constructor(side, ready) { Object.assign(this, { side, ready, small: new Map(), large: new Map(), numbers: 0, known: [] }) }
  // These copies stand still now. Gives those that have to be drawn one by one for the time being, and the blocks that are there. A block stays as it is while it holds the same copies.
  set(nodes, regionAt) {
    const [small, large] = blocksOf(nodes, this.side), keep = (list, was) => new Map(list.map(b => { const old = was.get(b.key); if (old && old.nodes.length === b.nodes.length && old.nodes.every((n, i) => n === b.nodes[i])) return [b.key, old]; b.fresh = true; return [b.key, b] }))
    const old = [this.small, this.large], many = b => b.nodes.reduce((n, q) => n + q.shape.mesh().index.length, 0); this.regionAt = regionAt; this.large = keep(large, this.large); this.small = keep(small, this.small); for (const [i, was] of old.entries()) for (const [key, b] of was) if ([this.small, this.large][i].get(key) !== b) b.gone = true
    for (const b of this.large.values()) b.holds = []; for (const b of this.small.values()) { b.within = this.large.get(b.within.key); b.within.holds.push(b); for (const n of b.nodes) n.block = b }
    const fresh = [...this.small.values(), ...this.large.values()].filter(b => b.fresh); fresh.forEach(b => { b.fresh = false; b.worth = many(b) }); fresh.sort((a, b) => !!a.holds - !!b.holds || b.worth - a.worth).forEach(b => this.ask(b))
    const singles = [], done = []; for (const b of this.small.values()) if (b.done) done.push(b); else singles.push(...b.nodes); for (const b of this.large.values()) if (b.done) done.push(b)
    return [singles, done]
  }
  ask(b) {
    help(() => b.gone || paints.length >= LOOKS ? null : parcelOf(poured(b, b.holds ? this.far : 1)), made => { if (b.gone || !made) return; adopt(b.shape, made); this.number(b); b.done = true; this.ready(b) }, null, false)
  }
  // From here on, a large square is as good as its small ones.
  get far() { return 2 * this.side }
  // Give every thing of a block its number, and every corner its region.
  number(b) {
    const regions = b.nodes.map(n => LOOKS * this.regionAt(n.matrix[12], n.matrix[14])); b.first = this.numbers; this.numbers += b.nodes.length; this.known.push(b); for (const { form: { who } } of b.shape.levels) for (let i = 0; i < who.length; i += 2) who[i] += regions[who[i + 1]]
    const [x, y, z] = b.at; b.node = { block: b, name: 'block', path: `/block ${b.key}`, shape: b.shape, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], paint: {}, live: [], part: { name: 'block', acts: [], keeps: [], ons: {} }, up: null, u: 0, bend: 0, paintSway: 0 }
  }
  // Who has this number?
  whose(number) { const b = this.known.findLast(b => b.first <= number); return b?.nodes[number - b.first] ?? null }
  // Before a picture: which large squares are far enough away to stand for their small ones? ratio: how much more of a meter a pixel shows than in the usual picture.
  choose(x, z, ratio) { for (const b of this.large.values()) { const yes = b.done && b.holds.every(s => s.done) && awayFrom(b, x, z) * ratio >= this.far; b.off = !yes; for (const s of b.holds) s.off = yes } }
  // One of its copies has left: the others stand for themselves again. Gives the surfaces that have to go.
  open(b) { const all = [b, b.within].filter(q => q && !q.gone); for (const q of all) { q.gone = true; (q.holds ? this.large : this.small).delete(q.key) } for (const s of b.within?.holds ?? []) s.off = false; for (const n of b.nodes) n.block = null; return all.filter(q => q.done) }
  close() { for (const all of [this.small, this.large]) for (const b of all.values()) b.gone = true }
  get waiting() { let n = 0; for (const all of [this.small, this.large]) for (const b of all.values()) if (!b.done) n++; return n }
}
// #endregion
