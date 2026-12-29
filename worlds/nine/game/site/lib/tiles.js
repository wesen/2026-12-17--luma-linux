// Tiles: a world without an edge. Its copies are made near somebody who moves, and forgotten far away.
// tiles() is an arrangement like the others, except that its spots come and go while the world runs.
import { arrangement, asks, field, flat, fail, hash, reader, kindOf, tileOf, walk } from './core.js'
import { isMade } from './cast.js'
import { helpers } from './helpers.js'

// ---------------------------------------------------------------- squares of the plane

// #region owner
// The tile that holds x. The plane is cut at every multiple of side, and Math.floor rounds down, also below zero.
// One thing that cannot be made is left out, and named once. The tile around it comes all the same.
const lost = new Set(), sound_ = (n, run) => { if (globalThis.process?.versions?.node) return run(); try { return run() } catch (e) { n.shape = null; const who = `${n.name}: ${String(e.message).split('\n')[0]}`; if (!lost.has(who)) { lost.add(who); console.warn(`left out: ${who}`) } } }
// A cast that helpers can make is not made here. The stage asks them for it, and shows it as soon as it has come (stage.js, later).
const later = shape => shape.label === 'cast' && helpers.many > 0 && !helpers.broken && !isMade(shape)
export const tileAt = (x, side) => Math.floor(x / side)

// How far is x from the stretch that tile i covers? 0 if it lies inside.
const outside = (i, side, x) => Math.max(i * side - x, 0, x - (i + 1) * side)
// How far is the point x, z from the nearest point of the tile i, j?
export const toTile = (i, j, side, x, z) => Math.hypot(outside(i, side, x), outside(j, side, z))
// #endregion

// #region wanted
// All tiles that come nearer to the point than this distance, the nearest first.
export function tilesNear(x, z, side, near) {
  const list = [], reach = Math.ceil(near / side), i0 = tileAt(x, side), j0 = tileAt(z, side)
  for (let j = j0 - reach; j <= j0 + reach; j++) for (let i = i0 - reach; i <= i0 + reach; i++) {
    const far = toTile(i, j, side, x, z)
    if (far < near) list.push({ i, j, far })
  }
  return list.sort((a, b) => a.far - b.far)
}
// #endregion

// ---------------------------------------------------------------- the arrangement

// Around whom? The name of a part, a point [x, z], or a lambda that gives one.
const eyeOf = about => c => {
  const at = typeof about === 'function' ? about(c) : about
  if (typeof at !== 'string') { if (!Array.isArray(at) || !at.every(Number.isFinite)) fail('E137', `tiles({ about }) takes a name or a point, not ${JSON.stringify(at)}`, "For example about: 'traveler', or about: [0, 0]."); return at }
  const [node] = c.find(at, null, 'tiles')
  if (!node) return null
  return node.self ? [node.self.at.x, node.self.at.z] : [node.matrix[12], node.matrix[14]]
}

// In which zone is a tile at this distance? A tile that moves outwards keeps its zone a little longer.
const zoneOf = (far, zones, slack = 0, now = 0) => {
  const inner = zones.filter(z => far > z).length, outer = zones.filter(z => far > z + slack).length
  return now > inner ? inner : now < outer ? outer : now
}

// #region tiles
export const tiles = asks('tiles', { side: 16, near: 40, far: null, about: 'traveler', zones: [], emerge: 0, before: null }, ({ side, near, far, about, zones, emerge, before }) => {
  far ??= near + side / 2
  if (far < near) fail('E138', `tiles({ near: ${near}, far: ${far} }) would forget a tile as soon as it is made`, `Give far a larger value than near, such as ${near + side / 2}.`)
  if (Math.PI * (near / side + .7) ** 2 > 4000) fail('E139', `tiles({ side: ${side}, near: ${near} }) asks for more than 4000 tiles`, 'Make the tiles larger, or the distance shorter.')
  const tile = (i, j, zone) => ({ i, j, zone, side, x: (i + .5) * side, z: (j + .5) * side, near, emerge })
  // The one spot of a tile is its middle. Everything that is emitted there is measured from it.
  const spot = c => [flat(c.tile.x, c.tile.z)]
  const wanted = (x, z) => tilesNear(x, z, side, near).map(t => tile(t.i, t.j, zoneOf(t.far, zones)))
  return arrangement('tiles', spot, typeof about === 'string' ? [about] : [], { side, near, far, zones, eye: eyeOf(about), wanted, tile, before })          // before: a lambda that says whether everything is there that a tile needs. Until then, it is not made
})
// #endregion

// ---------------------------------------------------------------- making and forgetting

const GONE = 'gone'

// The part of the running world that makes tiles and forgets them.
export class Tiler {
  constructor(session) { Object.assign(this, { session, queue: [], work: null, late: 0, made: 0, forgotten: 0, spent: 0, young: true }) }
  get waiting() { return this.queue.length + this.late + (this.work ? 1 : 0) }
  get count() { let n = 0; for (const line of this.session.graph.roaming) n += line.tiles.size; return n }

  // #region roll
  // Once for every picture: look at what exists and at what is wanted, then work until the time is used up.
  // line is a line of the program with tiles(…), and line.tiles are its tiles that exist. this.work is a tile that is half finished.
  step(budget = 4) {
    const start = performance.now(); let queue = []
    for (const line of this.session.graph.roaming) {
      const eye = this.session.visitor ?? line.eye(this.session.now), { side, near, far, zones, tile, wanted } = line.roams          // eye: where the traveler is, or a reader who walks around (theater.js)
      if (!eye) continue
      for (const [key, { tile: t }] of line.tiles) {
        const away = toTile(t.i, t.j, side, ...eye), zone = zoneOf(away, zones, far - near, t.zone)
        if (away > far) this.forget(line, key)                                                          // far away: let it go
        else if (zone !== t.zone) queue.push({ line, key, tile: tile(t.i, t.j, zone), urgent: away / near })   // the same tile, with other details
      }
      for (const t of wanted(...eye)) {
        const key = `${t.i},${t.j}`
        if (!line.tiles.has(key)) queue.push({ line, key, tile: t, urgent: toTile(t.i, t.j, side, ...eye) / near })
      }
    }
    queue.sort((a, b) => a.urgent - b.urgent)                                                           // the nearest first
    const all = queue.length; queue = this.queue = queue.filter(q => !q.line.roams.before || q.line.roams.before(q.tile)); this.late = all - queue.length          // what a worker still works on has to wait
    this.settle(queue)                                                                                  // is the half finished tile still wanted?
    if (!this.work && !queue.length) this.young = false
    if (this.young && budget) budget = Math.max(budget, 14)                                             // a world that has just begun may take a little more
    while ((this.work || queue.length) && performance.now() - start < budget) this.advance(queue)       // one small piece of work
    this.spent = performance.now() - start
  }
  // #endregion

  // A tile that was begun may have been left behind in the meantime.
  settle(queue) {
    if (!this.work) return
    const { line, key } = this.work, at = queue.findIndex(q => q.line === line && q.key === key && q.tile.zone === this.work.tile.zone)
    if (at >= 0) queue.splice(at, 1); else { this.session.graph.remove(...this.work.kids); this.work = null }
  }

  // #region advance
  // The smallest piece of work is one emit line of one tile, or one copy of a line whose copies emit more.
  // The tile joins the world when everything is done.
  advance(queue) {
    if (!this.work) { const next = queue.shift(), { kids } = next.line.make(next.tile, true); this.work = { ...next, kids, todo: kids.flatMap(k => k.todo) } }
    const { line, key, tile, kids, todo } = this.work
    const more = todo.shift()?.run(true)
    if (more) todo.unshift(...more)
    if (!todo.length && !this.work.ready) { this.work.ready = true; for (const kid of kids) walk(kid, n => n.shape && sound_(n, () => todo.push(...n.shape.ahead.map(run => ({ run: () => { sound_(n, run) } }))))) }
    if (todo.length) return
    this.work = null
    for (const kid of kids) walk(kid, n => n.shape && !later(n.shape) && sound_(n, () => n.shape.mesh()))
    this.enter(line, key, tile, kids)
  }
  // #endregion

  enter(line, key, tile, kids) {
    const old = line.tiles.get(key), lives = new Map()
    if (old) { for (const kid of old.kids) walk(kid, n => n.self && lives.set(n.path, n.self)); this.leave(old.kids) } else this.made++
    line.kids.push(...kids); if (line.site) line.site.copies += kids.length
    line.tiles.set(key, { tile, kids })
    this.session.enter(kids, lives)
  }
  forget(line, key) { this.leave(line.tiles.get(key).kids, true); line.tiles.delete(key); this.forgotten++ }
  leave(kids, write) { this.session.leave(kids, write); this.session.graph.remove(...kids) }
}

// ---------------------------------------------------------------- a field that is worked out tile by tile

// #region tiled
// Some fields cannot be asked for a single point, such as land after rain. Work them out one tile at a time,
// and keep the last ones. make receives the tile, and gives a field that holds inside of it.
export const tiled = asks('tiled', { side: 32, keep: 160 }, (make, { side, keep }) => {
  const kept = new Map(), gone = new Set()
  const of = (i, j) => {
    const key = i + ',' + j
    if (kept.has(key)) return kept.get(key)
    if (gone.has(key)) { keep = Math.min(2 * keep, 1000); gone.clear() }      // made for the second time: the store was too small
    const f = reader(make({ i, j, side, x: (i + .5) * side, z: (j + .5) * side }))
    kept.set(key, f)
    if (kept.size > keep) { const [oldest] = kept.keys(); kept.delete(oldest); gone.add(oldest) }
    return f
  }
  return field.from({ f: (x, z) => of(tileAt(x, side), tileAt(z, side))(x, z) })
})
// #endregion

// ---------------------------------------------------------------- comparing

// #region fingerprint
// One short text for everything in a copy: where each piece stands, how it is turned and how it looks.
// If anything is different, even by a hair, the text is another one.
export const fingerprint = (...nodes) => {
  const seen = []
  for (const node of nodes) walk(node, n => seen.push(n.path, n.matrix.map(v => Math.round(v * 1e6)).join(), JSON.stringify(n.paint)))      // in thousandths of a millimeter
  return hash(seen.join('|')).toString(16).padStart(8, '0')
}
// #endregion

export { GONE }
