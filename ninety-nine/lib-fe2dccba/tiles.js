import { arrangement, asks, field, flat, fail, hash, reader, kindOf, tileOf, walk } from './core.js'
import { isMade } from './cast.js'
import { helpers } from './helpers.js'


const lost = new Set(), sound_ = (n, run) => { if (globalThis.process?.versions?.node) return run(); try { return run() } catch (e) { n.shape = null; const who = `${n.name}: ${String(e.message).split('\n')[0]}`; if (!lost.has(who)) { lost.add(who); console.warn(`left out: ${who}`) } } }
const later = shape => shape.label === 'cast' && helpers.many > 0 && !helpers.broken && !isMade(shape)
export const tileAt = (x, side) => Math.floor(x / side)

const outside = (i, side, x) => Math.max(i * side - x, 0, x - (i + 1) * side)
export const toTile = (i, j, side, x, z) => Math.hypot(outside(i, side, x), outside(j, side, z))

export function tilesNear(x, z, side, near) {
  const list = [], reach = Math.ceil(near / side), i0 = tileAt(x, side), j0 = tileAt(z, side)
  for (let j = j0 - reach; j <= j0 + reach; j++) for (let i = i0 - reach; i <= i0 + reach; i++) {
    const far = toTile(i, j, side, x, z)
    if (far < near) list.push({ i, j, far })
  }
  return list.sort((a, b) => a.far - b.far)
}


const eyeOf = about => c => {
  const at = typeof about === 'function' ? about(c) : about
  if (typeof at !== 'string') { if (!Array.isArray(at) || !at.every(Number.isFinite)) fail('E137', `tiles({ about }) takes a name or a point, not ${JSON.stringify(at)}`, "For example about: 'traveler', or about: [0, 0]."); return at }
  const [node] = c.find(at, null, 'tiles')
  if (!node) return null
  return node.self ? [node.self.at.x, node.self.at.z] : [node.matrix[12], node.matrix[14]]
}

const zoneOf = (far, zones, slack = 0, now = 0) => {
  const inner = zones.filter(z => far > z).length, outer = zones.filter(z => far > z + slack).length
  return now > inner ? inner : now < outer ? outer : now
}

export const tiles = asks('tiles', { side: 16, near: 40, far: null, about: 'traveler', zones: [], emerge: 0, before: null }, ({ side, near, far, about, zones, emerge, before }) => {
  far ??= near + side / 2
  if (far < near) fail('E138', `tiles({ near: ${near}, far: ${far} }) would forget a tile as soon as it is made`, `Give far a larger value than near, such as ${near + side / 2}.`)
  if (Math.PI * (near / side + .7) ** 2 > 4000) fail('E139', `tiles({ side: ${side}, near: ${near} }) asks for more than 4000 tiles`, 'Make the tiles larger, or the distance shorter.')
  const tile = (i, j, zone) => ({ i, j, zone, side, x: (i + .5) * side, z: (j + .5) * side, near, emerge })
  const spot = c => [flat(c.tile.x, c.tile.z)]
  const wanted = (x, z) => tilesNear(x, z, side, near).map(t => tile(t.i, t.j, zoneOf(t.far, zones)))
  return arrangement('tiles', spot, typeof about === 'string' ? [about] : [], { side, near, far, zones, eye: eyeOf(about), wanted, tile, before })          // before: a lambda that says whether everything is there that a tile needs. Until then, it is not made
})


const GONE = 'gone'

export class Tiler {
  constructor(session) { Object.assign(this, { session, queue: [], work: null, late: 0, made: 0, forgotten: 0, spent: 0, young: true }) }
  get waiting() { return this.queue.length + this.late + (this.work ? 1 : 0) }
  get count() { let n = 0; for (const line of this.session.graph.roaming) n += line.tiles.size; return n }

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

  settle(queue) {
    if (!this.work) return
    const { line, key } = this.work, at = queue.findIndex(q => q.line === line && q.key === key && q.tile.zone === this.work.tile.zone)
    if (at >= 0) queue.splice(at, 1); else { this.session.graph.remove(...this.work.kids); this.work = null }
  }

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


export const fingerprint = (...nodes) => {
  const seen = []
  for (const node of nodes) walk(node, n => seen.push(n.path, n.matrix.map(v => Math.round(v * 1e6)).join(), JSON.stringify(n.paint)))      // in thousandths of a millimeter
  return hash(seen.join('|')).toString(16).padStart(8, '0')
}

export { GONE }
