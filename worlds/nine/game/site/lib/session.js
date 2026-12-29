// A running world. Copies with an .act() feel forces, step by step.
import { frame, walk, tileOf, nearest, fail, called, told } from './core.js'
import { Tiler, GONE } from './tiles.js'
import { Hand } from './hand.js'
import { watch, lap, tally } from './watch.js'

// What time is it, and in which world? Whatever is written into the ground reads it, because many worlds can run on one page.
export const clock = { now: 0, world: null }

// Two rules that every body obeys. They stand here by themselves, because a compiler reads them as well (world.js).
// #region move
// x, y and z are the sum of all forces. They change the speed, and the speed changes the position.
export const MOVE = ({ self, dt, x, y, z }) => {
  const v = self.velocity, keep = Math.exp(-dt * (self.drag ?? 1.5))      // the air takes away a share of the speed
  v.x = (v.x + x * dt) * keep; v.y = (v.y + y * dt) * keep; v.z = (v.z + z * dt) * keep
  self.at.x += v.x * dt; self.at.y += v.y * dt; self.at.z += v.z * dt
}
// #endregion
// #region turn
// Turn towards where it is going, but not at once. Legs set quick: how fast their feet can follow.
// An angle is brought between half a turn to the left and half a turn to the right.
export const shortWay = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
export const TURN = told(({ self, dt }) => {
  const v = self.velocity, speed = Math.hypot(v.x, v.z)
  self.speed = speed
  if (speed > .02) {
    const turn = shortWay(Math.atan2(v.x, v.z) - self.heading) * (1 - Math.exp(-dt * (self.nimble ?? 5))), most = self.quick ? dt * self.quick : Infinity
    self.heading += Math.max(-most, Math.min(most, turn))
  }
}, { shortWay })
// #endregion

// #region session
const NOBODY = { at: { x: 99, y: 0, z: 99 }, on: false }          // the pointer, while nobody is there
export class Session {
  // diary: what has changed since the start, by address. budget: milliseconds for new tiles in each step.
  constructor(graph, { height = () => 0, water = -Infinity, onChange = () => {}, onSlip = null, diary = new Map(), budget = 4 } = {}) {
    Object.assign(this, { graph, height, water, onChange, onSlip, diary, budget, now: 0, timers: [], audience: null })
    this.agents = []; this.said = []; this.saying = []
    graph.each(node => this.join(node))
    this.tiler = graph.roaming?.size ? new Tiler(this) : null
  }

  // Each copy that acts gets a self: where it is, how fast it moves, which way it faces, and its own state.
  // was is the self that it had before its tile was made again with other details.
  join(node, was) {
    if (!node.part.acts.length && !node.part.keeps.length && !node.part.state) return
    const { state } = node.part, m = node.part.acts.length || node.part.keeps.length ? node.matrix : node.from          // whoever only has a state stays where it has been put, and its own .lift() comes on top of that
    node.born ??= { x: m[12], y: m[13], z: m[14] }          // where the rule has put it
    node.self = { name: node.name, at: { x: m[12], y: m[13], z: m[14] }, velocity: { x: 0, y: 0, z: 0 }, heading: Math.atan2(node.from[8], node.from[10]), ...structuredClone(state ?? {}), ...structuredClone(this.diary.get(node.path)), ...was, node }
    this.agents.push(node)
  }
  get calm() { return Session.calm ?? false }          // for readers who asked for less motion, nobody sets out without being asked
  get hand() { return this.ownHand ??= new Hand(this) }          // changes that somebody makes while the world runs, see hand.js

  // #region diary
  // A tile joins the world. What was changed here earlier is put back. kids are the parts on it, and walk visits everything on them.
  enter(kids, lives = new Map()) {
    const gone = []
    for (const kid of kids) walk(kid, n => { if (this.diary.get(n.path) === GONE) gone.push(n); else this.join(n, lives.get(n.path)) })
    if (gone.length) this.graph.remove(...gone)
    this.cells = this.crowds = this.last = null            // the lists of neighbors are out of date now
    this.rolled = (this.rolled ?? 0) + 1                   // and so is the list of those who can be heard (listen.js)
    this.audience?.enter(kids)                             // the stage draws the new copies
  }
  // A tile leaves the world. Only what is different from the start is written down. agents are all copies that act.
  leave(kids, write) {
    const left = new Set()
    for (const kid of kids) walk(kid, n => { if (!n.self) return; left.add(n); if (write) this.note(n) })
    if (left.size) this.agents = this.agents.filter(n => !left.has(n))
    this.cells = this.crowds = this.last = null
    this.audience?.leave(kids)
  }
  note(node) {
    const { remembers, state } = node.part, self = node.self
    if (!remembers) return
    const start = { ...state, at: node.born }, moved = Math.hypot(self.at.x - node.born.x, self.at.z - node.born.z) > .01
    const changed = remembers.some(name => name === 'at' ? moved : JSON.stringify(self[name]) !== JSON.stringify(start[name]))
    if (changed) this.diary.set(node.path, structuredClone(Object.fromEntries(remembers.map(name => [name, self[name]]))))
    else this.diary.delete(node.path)
  }
  // #endregion

  tick(dt, pointer) { dt = this.begin(dt); this.everybody(dt, pointer); this.end() }
  begin(dt) {
    dt = Math.min(dt, .05)
    this.now += dt
    clock.now = this.now; clock.world = this
    this.said = this.saying; this.saying = []              // what was sent in the last step is heard in this one, by everybody
    this.crowds = this.last = null                         // since then, everybody has moved
    for (const timer of this.timers.filter(t => t.at <= this.now)) this.remove(timer.node)
    return dt
  }
  end() { if (this.tiler) { lap('tiles'); this.tiler.step(this.budget) } }
  everybody(dt, pointer) { for (const _ of this.oneByOne(dt, pointer)) void _ }
  *oneByOne(dt, pointer) {
    let who = null
    for (const node of [...this.agents]) {
      yield node
      const { self } = node, c = node.context, guest = this.guest?.node === node ? this.guest : null          // the visitor of the large view goes in the place of this copy, and nobody sees it (theater.js)
      if (guest?.at) { const { x, y, z } = self.at, v = self.velocity; Object.assign(self.at, guest.at); if (dt > 0) Object.assign(v, { x: (self.at.x - x) / dt, y: (self.at.y - y) / dt, z: (self.at.z - z) / dt }); self.heading = guest.heading; self.goal = null; node.still = false; node.placed = null; node.from = frame([self.at.x, self.at.y - 900, self.at.z]); continue }
      if (watch.clock && node.name !== who) lap('step ' + (who = node.name))
      Object.assign(c, { self, dt, t: this.now, pointer: this.hands ? this.hands(node) : pointer, world: this, near: (name, within) => this.near(self, name, within), send: signal => this.send(self, signal), heard: (signal, within) => this.heard(self, signal, within) })
      c.setting = 'act' + Math.floor(this.now * 4)
      let x = 0, y = 0, z = 0
      const before = { ...self.at }, v = self.velocity
      // Add up the forces.
      for (const act of node.part.acts) { const force = called(act, c); if (force) { x += force.x ?? 0; y += force.y ?? 0; z += force.z ?? 0 } }
      MOVE({ self, dt, x, y, z })
      if (this.aside && node.part.acts.length && node.part.keeps.length) { const [x, z] = this.aside(self.at.x, self.at.z, .3, self.at.y); self.at.x = x; self.at.z = z }          // nobody walks through a trunk that has grown there (thicket.js)
      // #region keeps
      // Constraints may correct the new position. The speed is then the one that the body really had.
      if (node.part.keeps.length) {
        c.from = before; c.others = (name, within) => this.around(name, self, within)
        for (const keep of node.part.keeps) { const { up, ...at } = keep(c); Object.assign(self.at, at); if (up) self.up = towards(self.up, up, dt) }
        if (dt > 0) { v.x = (self.at.x - before.x) / dt; v.y = (self.at.y - before.y) / dt; v.z = (self.at.z - before.z) / dt }
      }
      // #endregion
      TURN({ self, dt })
      if (self.frame) { node.still = false; node.from = self.frame; continue }          // a body that turns in all directions brings its own frame (movers.js)
      const h = self.heading, { x: sx = 0, y: sy = 0, z: sz = 0 } = self.shift ?? {}          // shift: how far the body leans over to the feet that carry it
      const now = [self.at.x + sx, self.at.y + sy - (guest ? 900 : 0), self.at.z + sz, h, ...self.up ?? [0, 1, 0]]
      node.still = node.placed?.every((v, i) => Math.abs(v - now[i]) < 1e-6) ?? false          // whoever has not moved does not have to be placed again
      if (node.still) continue
      node.placed = now
      node.from = frame(now.slice(0, 3), self.up, [Math.sin(h), 0, Math.cos(h)])
    }
  }

  // Let some time pass before anyone looks, so that a world does not start frozen.
  warm(seconds) { for (let t = 0; t < seconds; t += 1 / 30) this.tick(1 / 30, NOBODY); return this }
  // The same in small steps, for a page that has to go on in between: whoever lives for the first time makes all that he needs, and that takes a while.
  *warms(seconds) { if (this.tick !== Session.prototype.tick) { this.warm(seconds); return } for (let t = 0; t < seconds; t += 1 / 30) { const dt = this.begin(1 / 30); yield* this.oneByOne(dt, NOBODY); this.end(); yield } }

  // How the others see somebody: as it is at this moment. tables.js has a session in which they see it as it was when the step began.
  shown(node) { return node.self }
  // Where is something that has no self? Where the last picture has shown it.
  spotOf({ matrix: m }) { return { x: m[12], y: m[13], z: m[14] } }
  // Others with this name, nearest first. to is the direction from here to there.
  near(self, name, within = Infinity) {
    const last = this.last, { x, y, z } = self.at
    if (last?.self === self && last.name === name && last.within === within && last.x === x && last.y === y && last.z === z) return last.found.slice()       // the same question twice in one step
    const all = this.graph.find(name); if (!all.length) this.nobody(name)
    const found = (within < Infinity && all.length > 40 ? this.crowd(name, within, self) : all).filter(n => n.self !== self).map(n => {
      const s = this.shown(n), p = s?.at ?? this.spotOf(n)
      const d = { x: p.x - self.at.x, y: p.y - self.at.y, z: p.z - self.at.z }, far = Math.hypot(d.x, d.y, d.z) || 1e-6
      return { node: n, self: s, far, to: { x: d.x / far, y: d.y / far, z: d.z / far } }
    }).filter(n => n.far < within).sort((a, b) => a.far - b.far)
    if (self.node) this.last = { self, name, within, x, y, z, found: found.slice() }
    if (watch.clock) { tally('searches'); tally('neighbors', found.length) }
    return found
  }
  // #region nobody
  // Somebody asks for a name that nobody has. That alone is no mistake, because whoever is meant may still come. But if somebody else has nearly the same name, it is a slip of the pen, and the page says so.
  nobody(name) {
    if (!this.onSlip || (this.missed ??= new Set()).has(name)) return; this.missed.add(name)
    const like = nearest(String(name), [...new Set((this.graph.sites ?? []).map(s => s.name.split('~')[0]))]); if (like && like !== name) this.onSlip(name, like)
  }
  // #endregion

  // #region crowd
  // In a crowd, asking everybody takes too long. Once in each step, all copies with this name are sorted into square cells that are a little
  // wider than the distance asked for. Whoever is near then stands in one of nine cells. The extra half meter is for those who have moved since.
  crowd(name, within, { at }) {
    const key = name + within, side = within + .5, place = (x, z) => Math.floor(x / side) * 65536 + Math.floor(z / side)
    let cells = (this.crowds ??= {})[key]
    if (!cells) {
      cells = this.crowds[key] = new Map()
      for (const n of this.graph.find(name)) { const p = this.shown(n)?.at ?? this.spotOf(n), k = place(p.x, p.z), list = cells.get(k); if (list) list.push(n); else cells.set(k, [n]) }
    }
    const found = []
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const list = cells.get(place(at.x + i * side, at.z + j * side)); if (list) found.push(...list) }
    return found
  }
  // #endregion

  // #region signals
  // A signal is a word, sent from the place where somebody stands. It is heard once, in the next step, by all who are near enough.
  // ear: somebody at a loudspeaker who wants to hear it, too (listen.js).
  send(self, signal) { this.saying.push({ signal, self, x: self.at.x, y: self.at.y, z: self.at.z }); this.ear?.(self.node, signal, self.at) }
  // How many of the others have sent this signal in the last step, from nearer than within?
  heard(self, signal, within = Infinity) {
    let n = 0
    for (const s of this.said) if (s.signal === signal && s.self !== self && Math.hypot(s.x - self.at.x, s.y - self.at.y, s.z - self.at.z) < within) n++
    return n
  }
  // #endregion

  // #region around
  // Everyone with this name who stands near self, found without looking at the rest.
  // Those who do not act never move, so they are sorted into cells once. A cell is as wide as the distance asked for.
  around(name, self, within) {
    const list = this.graph.find(name), key = name + within, old = this.cells?.[key]; if (!list.length) this.nobody(name)
    let cells = old?.n === list.length ? old : null
    if (!cells) {
      cells = { n: list.length, map: new Map(), loose: [] }
      for (const n of list) {
        const { x, z } = this.spotOf(n), p = { x, z, node: n }, k = Math.floor(p.x / within) + ' ' + Math.floor(p.z / within)
        if (n.self) cells.loose.push(n.self); else cells.map.has(k) ? cells.map.get(k).push(p) : cells.map.set(k, [p])
      }
      (this.cells ??= {})[key] = cells
    }
    const i = Math.floor(self.at.x / within), j = Math.floor(self.at.z / within), found = cells.loose.filter(o => o !== self).map(o => o.at)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) found.push(...cells.map.get((i + a) + ' ' + (j + b)) ?? [])
    return found
  }
  // #endregion

  // #region back
  // Everything that this world knows at this moment, and the way back to it. Whoever shares a world over a wire goes back when news arrives late (share.js).
  // Every object that somebody holds is written down with its content. On the way back, the content is put into the same object again, so whoever holds it still holds the right one.
  save() { return { now: this.now, agents: [...this.agents], said: this.said, saying: this.saying, timers: this.timers, ...this.more?.(), kept: contents([this.said, this.saying, this.timers, this.sheets, ...this.agents.map(n => n.self)]) } }
  back({ kept, ...was }) { Object.assign(this, was, { agents: [...was.agents] }); kept.forEach(put); this.crowds = this.cells = this.last = null }
  // #endregion

  spawn(part, { at = { x: 0, y: 0, z: 0 }, seconds } = {}) {
    const node = this.graph.spawn(part, frame([at.x, at.y ?? 0, at.z]))
    if (!node) return null
    walk(node, n => this.join(n)); this.crowds = this.last = null          // whoever comes along on it acts as well
    if (seconds) this.timers.push({ at: this.now + seconds, node })
    this.onChange()
    return node
  }

  remove(node) {
    if (tileOf(node.context)) this.diary.set(node.path, GONE)            // what was taken from a tile stays away
    const gone = new Set(); walk(node, n => gone.add(n))                    // with everything on it
    this.agents = this.agents.filter(n => !gone.has(n)); this.crowds = this.last = null
    this.timers = this.timers.filter(t => t.node !== node)
    const undo = this.graph.remove(node); this.onChange()
    return undo
  }
}
// #endregion

// The content of all objects that can be reached from here. A copy of the scene is not looked into: it belongs to the graph.
const contents = roots => {
  const all = new Map(), visit = v => {
    if (v === null || typeof v !== 'object' || all.has(v) || v.lines && v.part) return
    if (ArrayBuffer.isView(v)) { all.set(v, v.slice()); return }
    if (Array.isArray(v)) { all.set(v, v.slice()); v.forEach(visit) } else if (v instanceof Map || v instanceof Set) { all.set(v, [...v]); v.forEach(visit) } else { all.set(v, { ...v }); for (const k in v) visit(v[k]) }
  }
  roots.forEach(visit); return all
}
const put = (was, v) => {
  if (ArrayBuffer.isView(v)) v.set(was); else if (Array.isArray(v)) { v.length = was.length; for (let i = 0; i < was.length; i++) v[i] = was[i] }
  else if (v instanceof Map) { v.clear(); for (const [k, w] of was) v.set(k, w) } else if (v instanceof Set) { v.clear(); for (const w of was) v.add(w) } else { for (const k in v) if (!(k in was)) delete v[k]; Object.assign(v, was) }
}

const towards = (old, up, dt) => old ? old.map((v, i) => v + (up[i] - v) * (1 - Math.exp(-dt * 6))) : up

// Behaviors to pass to .act(). Each one is a function that returns a lambda. The gain and the distance can also be given by name: away('wisp', { within: 4 }).
// where picks some of them, by what they have on self: toward('nightcup', { where: cup => cup.ripe }). stop: how near it comes. In the last 30 centimeters before that, the arrow becomes shorter.
// until is its older form: there the arrow becomes shorter in the last meter. Chapter 18 still counts on that.
const CHOICES = ['gain', 'within', 'where', 'stop']
const given = (who, gain, within) => {
  if (typeof gain !== 'object' || gain === null) return [gain ?? 1, within, () => true, 0]
  for (const name in gain) if (!CHOICES.includes(name) && name !== 'until') fail('E141', `${who}() has no option called '${name}'`, nearest(name, CHOICES) ? `Did you mean ${nearest(name, CHOICES)}?` : `It has ${CHOICES.join(', ')}.`)
  const { where } = gain
  return [gain.gain ?? 1, gain.within ?? within, where ? told(o => where(o.self ?? {}), { where }) : () => true, gain.stop ?? gain.until ?? 0, gain.until ? 1 : 0.3]
}
export const toward = (name, how = 1, far = Infinity) => {
  const [gain, within, where, stop, soft] = given('toward', how, far)
  return told(({ near }) => {
    const n = near(name, within).find(where); if (!n) return n
    const k = stop ? gain * Math.min(1, Math.max(0, n.far - stop) / soft) : gain
    return { x: n.to.x * k, y: n.to.y * k, z: n.to.z * k }
  }, { name, within, where, stop, gain, soft })
}
export const away = (name, how = 1, far = 1.5) => {
  const [gain, within, where] = given('away', how, far)
  return told(({ near }) => {
    let x = 0, y = 0, z = 0
    for (const n of near(name, within)) { if (!where(n)) continue; const k = gain * (1 - n.far / within); x -= n.to.x * k; y -= n.to.y * k; z -= n.to.z * k }
    return { x, y, z }
  }, { name, within, where, gain })
}
// Steer towards the average speed of the neighbors. Without this rule a crowd never becomes a flock.
export const match = (name, how = 1, far = 3) => {
  const [gain, within] = given('match', how, far)
  return told(({ self, near }) => {
    const others = near(name, within).filter(n => n.self), v = { x: 0, y: 0, z: 0 }
    if (!others.length) return
    for (const n of others) for (const k of ['x', 'y', 'z']) v[k] += n.self.velocity[k] / others.length
    return { x: gain * (v.x - self.velocity.x), y: gain * (v.y - self.velocity.y), z: gain * (v.z - self.velocity.z) }
  }, { name, within, gain })
}
export const wander = (gain = 1, calm = 1) => told(({ t, i, noise }) => {
  const a = noise(t * .35 / calm + i * 9.1, i * 3.3) * Math.PI * 4
  return { x: gain * Math.sin(a), y: 0, z: gain * Math.cos(a) }
}, { gain, calm })
