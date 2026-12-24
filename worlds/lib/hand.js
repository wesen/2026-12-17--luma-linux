// The hand: changes that somebody makes while the world runs. Each one can be taken back, and all of them together can be written as lines of the program.
import { walk, fail, kindOf, stateOf } from './core.js'

// #region hand
// Every change is a value with two functions: what it does, and how it is taken back.
// done is the list of all changes so far. Whoever takes one back moves it to the list undone.
export class Hand {
  constructor(world) { Object.assign(this, { world, done: [], undone: [] }) }

  change(what) { what.run(); this.done.push(what); this.undone = []; this.world.onChange(); return what }
  undo() { const last = this.done.pop(); if (last) { last.back(); this.undone.push(last); this.world.onChange() } return last ?? null }
  redo() { const next = this.undone.pop(); if (next) { next.run(); this.done.push(next); this.world.onChange() } return next ?? null }

  // Put a new copy of a part somewhere. words is how the program would write the part, such as 'kit.wick()'.
  put(part, at, { words } = {}) {
    if (kindOf(part) !== 'part') fail('E273', `hand.put() takes a part, not a ${kindOf(part)}`, 'For example world.hand.put(kit.wick(), { x: 3, z: 1 }).')
    const spot = spotOf(this.world, at), name = stateOf(part).alias ?? part.name
    let node = null
    const what = { does: 'put', name, words: words ?? name, at: spot, run: () => { if (node) putBack(this.world, node); else node = this.world.spawn(part, { at: spot }) }, back: () => takeOut(this.world, node), get node() { return node } }
    return this.change(what).node
  }
  // Take a copy out. It is kept, with everything that it remembers, so that it can come back.
  take(node) { copy(this, node, 'take'); this.change({ does: 'take', name: node.alias, node, run: () => takeOut(this.world, node), back: () => putBack(this.world, node) }); return node }
  // Set a copy down somewhere else. It stays the same copy, and from then on it is at home there.
  move(node, at) {
    copy(this, node, 'move')
    const from = { ...placeOf(node) }, to = spotOf(this.world, at)
    this.change({ does: 'move', name: node.alias, node, at: to, run: () => set(node, to), back: () => set(node, from) })
    return node
  }

  // #region print
  // The changes as lines of a program. Only the result counts: who was put down and taken away again needs no line.
  print() {
    const now = new Map(), lines = []
    for (const c of this.done) { const last = now.get(c.node); now.set(c.node, { name: c.name, ...last, ...c.does === 'put' && { words: c.words, fresh: true }, ...c.does === 'take' ? { gone: true } : { at: c.at, moved: true } }) }
    const puts = new Map(), takes = new Map(), list = (map, key, value) => map.has(key) ? map.get(key).push(value) : map.set(key, [value]), round = v => +v.toFixed(1)
    for (const [node, { name, words = name, fresh, gone, at }] of now) {
      if (!fresh) list(takes, name, node.i)                                             // it was made by a rule, so the rule has to leave it out
      if (!gone) list(puts, words, `[${round(at.x)}, ${round(at.z)}]`)
    }
    for (const [name, numbers] of takes) lines.push(`.edit('${name}', p => p.without(${numbers.sort((a, b) => a - b).join(', ')}))${this.twins(name, numbers, now) ? '   // several copies have this number' : ''}`)
    for (const [words, spots] of puts) lines.push(`.emit(${words}, points([${spots.join(', ')}]))`)
    return lines.join('\n')
  }
  // #endregion
  // Is there anybody else with this name and this number? Then the line would leave out both.
  twins(name, numbers, known) { return this.world.graph.find(name).some(n => numbers.includes(n.i) && n.line?.site && !known.has(n)) }
}
// #endregion

const copy = ({ world }, node, does) => { if (!node?.part || !node.line) fail('E274', `hand.${does}() takes a copy that is in the world`, `For example world.hand.${does}(near('wick')[0].node).`) }
const placeOf = node => node.self?.at ?? { x: node.matrix[12], y: node.matrix[13], z: node.matrix[14] }
const spotOf = (world, at) => { if (!Number.isFinite(at?.x) || !Number.isFinite(at?.z)) fail('E275', 'a change by hand needs a position', 'For example { x: 3, z: 1 }.'); return { x: at.x, y: at.y ?? world.height(at.x, at.z), z: at.z } }
const takeOut = (world, node) => { world.graph.remove(node); const gone = new Set(); walk(node, n => gone.add(n)); world.agents = world.agents.filter(n => !gone.has(n)); world.cells = world.crowds = world.last = null }
const putBack = (world, node) => { world.graph.adopt(node); walk(node, n => { if (n.self) world.agents.push(n) }); world.cells = world.crowds = world.last = null }
// Everything on it comes along, by the same distance.
function set(node, at) {
  const from = placeOf(node), d = [at.x - from.x, at.y - from.y, at.z - from.z]
  walk(node, n => {
    for (const m of [n.matrix, n.from]) for (let k = 0; k < 3; k++) m[12 + k] += d[k]
    if (!n.self) return
    n.self.at.x += d[0]; n.self.at.y += d[1]; n.self.at.z += d[2]; n.placed = null
    Object.assign(n.self.velocity, { x: 0, y: 0, z: 0 }); n.self.goal = n.self.home = n.self.feet = undefined          // it starts anew from here
  })
}
