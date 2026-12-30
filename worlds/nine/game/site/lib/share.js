// Two people in one world. Every computer works the world out by itself, and only what the visitors do goes over the wire.
// A world is a function of its seed. A shared world is a function of its seed and of its diary: the list of everything that the visitors have done, each with
// the number of the step in which it happened. Whoever has the same diary has the same world.
import { api, asks, fail, kindOf, stateOf, part, points, frame, random, reader, compile, walk, called } from './core.js'
import { Session } from './session.js'
import { Tables } from './tables.js'
import { place } from './stage.js'
import { partAndPlace } from './judge.js'
import { seek } from './ground.js'
import { onLand } from './habits.js'
import { traveler } from './kit.js'
import { isExact } from './exact.js'
import { wire, several } from './wires.js'
import { doubtsOf } from './doubts.js'

export const RATE = 60, STEP = 1 / RATE                                   // so many steps make a second, on every computer
const AWAY = 1e4, NOBODY = { at: { x: 99, y: 0, z: 99 }, on: false }      // an empty seat stands ten kilometers away
const KEEP = 12, KEPT = 30, CHECK = 30, SURE = 90                         // steps from one copy of the world to the next, how many copies are kept, how often a print is made, and how old it has to be before anybody relies on it
const tenth = t => Math.round(t * 10) / 10                                // times are sent in milliseconds, and a tenth of one is exact enough
export const HUES = ['#ff5f7e', '#ffc04a', '#4fd0b8', '#5aa0ff', '#b58cff', '#ff8a3c', '#8fd14f', '#f4f0e6']                 // every seat has a color of its own: red, yellow, turquoise, blue, violet, orange, green and white
const warned = new Set()
const name6 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('')

// ---------------------------------------------------------------- the fingerprint of a world

// #region fingerprint
// A world as one number. Everything that anybody holds is mixed in, to the last bit. Two worlds with the same fingerprint are the same, as good as certainly:
// by chance it happens once in four billion times.
const F = new Float64Array(1), U = new Uint32Array(F.buffer)
const mix = (h, v) => { F[0] = v; h = Math.imul(h ^ U[0], 16777619); h = Math.imul(h ^ U[1] ^ h >>> 15, 16777619); return h }
export function fingerprintOf(world) {
  let h = 2166136261; const seen = new Set()
  const look = v => {
    if (typeof v === 'number') h = mix(h, v); else if (typeof v === 'boolean') h = mix(h, +v); else if (typeof v === 'string') for (let i = 0; i < v.length; i++) h = mix(h, v.charCodeAt(i))
    else if (v && typeof v === 'object' && !seen.has(v) && !(v.lines && v.part)) { seen.add(v); if (ArrayBuffer.isView(v)) for (let i = 0; i < v.length; i++) h = mix(h, v[i]); else if (Array.isArray(v)) v.forEach(look); else if (v instanceof Map || v instanceof Set) [...v].forEach(look); else for (const k of Object.keys(v).sort()) if (k !== 'node') look(v[k]) }
  }
  for (const n of world.agents) { look(n.path); look(n.self) } for (const T of world.tables ?? []) for (const path of T.changes) look(T.data[path]); h = mix(h, world.graph.total)
  return h >>> 0
}
// #endregion

// ---------------------------------------------------------------- the world

const sharing = Base => class Shared extends Base {
  constructor(graph, options, given) {
    super(graph, options); if (graph.roaming?.size) fail('E345', 'a world without end cannot be shared', 'Every computer builds only the tiles around its own camera, so the animals would not be the same. Take a part without .roam().')
    const born = { at: Date.now() + (given.older ?? 0), id: given.me ?? name6() }
    Object.assign(this, { given, id: born.id, born, clock: given.clock ?? given.over.clock ?? (() => performance.now()), skew: 0, begun: null, made: 0, deeds: new Map(), known: {}, plan: new Map(), mine: 0, own: new Map(), odd: new Set(), people: new Map(), kept: [], log: [], prints: new Map(), late: Infinity, lates: [], lost: false, asked: [], wanted: null, quiet: false, fresh: 0, added: new Map(), gone: new Set(), told: [], missed: new Set(), redo: [], redone: new Set(), stats: { back: 0, again: 0, repairs: 0, refused: 0, late: 0 } })
    this.name = given.name ?? ''; const change = this.onChange; this.onChange = () => { if (this.quiet) this.changed = true; else change() }
    graph.each(n => { n.start = { from: n.from, matrix: n.matrix } }); const group = graph.find('visitors')[0]; this.seats = group ? group.lines.flatMap(l => l.kids) : []
    this.homes = this.seats.map(n => Object.fromEntries(Object.keys(n.self).filter(k => k !== 'node' && plain(n.self[k])).map(k => [k, structuredClone(n.self[k])]))); this.seats.forEach(n => { n.seat = true; this.empty(n) })
    this.doubtful = doubtsOf(graph, given.can); for (const d of this.doubtful) if (!warned.has(d)) { warned.add(d); console.warn(`share(): ${d}. So the worlds will not stay the same.`) }          // a rule that asks its computer, and not the world (doubts.js)
  }
  get calm() { return false }                                              // everybody has to see the same world, also those who asked for less motion
  hands(node) { return node.seat && node.self.steer ? { ...NOBODY, steer: node.self.steer } : NOBODY }          // a pointer belongs to one computer. What is shared is what somebody has done with it
  // Whoever comes next begins as a new visitor, without the goals and the fruit of the last one.
  empty({ self }) {
    const home = this.homes[this.seats.findIndex(n => n.self === self)]; for (const k of Object.keys(self)) if (k !== 'node' && !(k in home) && plain(self[k])) self[k] = null
    for (const k in home) if (home[k] && typeof home[k] === 'object') Object.assign(self[k], structuredClone(home[k])); else self[k] = home[k]
    Object.assign(self.at, { x: AWAY, z: AWAY }); self.taken = ''; self.goal = null; self.steer = null
  }
  get seat() { return this.seats.find(n => n.self.taken === this.id) ?? null }                  // where I sit
  get here() { return this.seats.filter(n => n.self.taken) }

  // Every computer draws its pictures at other moments, so no rule may ask where something was in the last one. What an animal carries is where its frame says, as it was put on in the beginning.
  spotOf(n) {
    let who = n.up; while (who && !who.self) who = who.up; if (!who) return super.spotOf(n)
    const f = who.from, [a, b, c] = n.worn ??= within(who.start.from, n.start.matrix); return { x: f[0] * a + f[4] * b + f[8] * c + f[12], y: f[1] * a + f[5] * b + f[9] * c + f[13], z: f[2] * a + f[6] * b + f[10] * c + f[14] }
  }
  // Remember where everything was in the beginning, before the first picture.
  begins(node) { walk(node, n => { n.start = { from: n.from, matrix: n.matrix } }) }
  warm(seconds) { for (let t = 0; t < seconds; t += 1 / 30) super.tick(1 / 30, NOBODY); return this }

  // ---- time
  // #region time
  // The clock that all of them share: my own clock, and how far it is behind. skew is 0 for whoever began the world.
  time() { return this.clock() + this.skew }
  // Which step should the world have reached by now?
  due() { return Math.floor((this.time() - this.begun) / 1000 * RATE) }
  // I asked the eldest at t what time it is. The answer came just now. It was on its way for half of the time that has passed.
  heardTime(m) {
    if (m.id !== this.eldest?.id) return; if (m.id !== this.teller) { this.teller = m.id; this.asked = [] }          // every clock is another one, so answers of two of them cannot be compared
    const now = this.clock(), round = now - m.t; if (!(round >= 0 && round < 5000) || !Number.isFinite(m.now)) return
    this.asked = [...this.asked, { round, skew: m.now + round / 2 - now }].slice(-12)
    const best = this.asked.reduce((a, b) => b.round < a.round ? b : a); this.round = best.round; this.wanted = best.skew          // the quickest answer is the most certain one
  }
  // #endregion

  // ---- one step
  // #region step
  tick(dt) {
    if (!this.line) this.connect()
    const now = performance.now(), gap = now - (this.ticked ?? now), stood = new Map(this.agents.map(n => [n, n.placed])); this.ticked = now; this.line.pass?.(dt); this.line.look?.(); this.talk(); this.sow(); for (const f of this.friends ?? []) f.tick(dt)
    if (!this.lost && this.wanted !== null && this.skew !== this.wanted) this.skew += Math.max(-2, Math.min(2, this.wanted - this.skew))          // no jumps: at most two milliseconds in every picture
    const was = this.went; if (this.late < this.made) this.again(this.late)
    this.slide(dt, this.went !== was || this.arrived ? stood : null); this.arrived = false
    if (this.due() - this.made > 10 * RATE && (gap > 5000 || this.falling(now))) this.sleep()
    const due = this.due(), until = performance.now() + (due - this.made > 40 ? 24 : 9); while (this.made < due) { this.one(); if (performance.now() > until) break }
    this.behind = Math.max(0, due - this.made); for (const n of this.agents) if (n.placed !== stood.get(n) || n.slip) n.still = false          // several steps in one picture: whoever has moved in any of them has to be drawn anew
  }
  // #region slide
  // Whoever goes back finds somebody at another place than where the last picture has shown him. The world is right at once. Only the picture takes about a fifth of a second for the way: slip says how far beside his place he is still drawn.
  slide(dt, stood) {
    const less = Math.exp(-dt / .07)
    for (const n of this.agents) {
      let s = n.slip ?? null; if (s) { s = s.map(v => v * less); if (Math.hypot(...s) < .001) s = null }
      const a = stood?.get(n), b = n.placed; if (a && b && a !== b) { s = [0, 1, 2].map(k => a[k] - b[k] + (s?.[k] ?? 0)); const far = Math.hypot(...s); if (far < .001 || far > 2.5) s = null }
      n.slip = s
    }
  }
  // #endregion
  // Does this computer fall behind more and more, although it works all the time? Then it is too slow for this world.
  falling(now) { const far = this.due() - this.made, was = this.wasFar; if (was && now - was.now < 3000) return false; this.wasFar = { now, far }; return !!was && now - was.now < 6000 && far > was.far }
  // The world is more than ten seconds behind. If somebody else is here, it is quicker to ask for a copy. Whoever is alone goes on from here.
  sleep() { if (this.people.size) this.lost = true; else if (!this.lost) this.begun = tenth(this.begun + (this.due() - this.made) * 1000 / RATE) }
  // First everything that was done in this step, in the same order everywhere. Then the world takes its step.
  one() {
    if (this.made % KEEP === 0 && this.kept.at(-1)?.made !== this.made) { this.kept.push({ made: this.made, was: this.save(), added: new Map(this.added), gone: new Set(this.gone) }); if (this.kept.length > KEPT) this.kept.shift() }
    this.fresh = 0; this.doing = null; const deeds = this.plan.get(this.made); if (deeds) for (const d of [...deeds].sort(inOrder)) this.run(d)
    this.doing = null; super.tick(STEP, NOBODY); this.made++
    if (this.made % CHECK === 0) { this.prints.set(this.made, fingerprintOf(this)); if (this.prints.size > 80) this.prints.delete(this.prints.keys().next().value) }
  }
  // #endregion
  // #region again
  // News from the past: something was done in a step that is over. Go back to the last copy of the world before it, and take all steps since then once more.
  again(step) {
    const lates = this.lates; this.late = Infinity; this.lates = []; const i = this.kept.findLastIndex(k => k.made <= step)
    if (i < 0) {                                                                      // it is older than all copies. The eldest does not believe it any more, and everybody else asks the eldest
      this.stats.late++; if (this.eldest) { this.lost = true; return }
      const from = this.kept[0]?.made ?? 0; for (const d of lates) if (d.step < from) { this.plan.set(d.step, this.plan.get(d.step).filter(q => q !== d)); this.miss(d) } const rest = lates.filter(d => d.step >= from); if (!rest.length) return; step = Math.min(...rest.map(d => d.step)); return this.again(step)
    }
    const { made, was, added, gone } = this.kept[i], until = this.made
    while (this.log.length && this.log.at(-1).made >= made) { this.log.pop().undo(); this.changed = true }
    this.back(was); this.added = new Map(added); this.gone = new Set(gone); this.made = made; this.kept.length = i + 1; for (const m of this.prints.keys()) if (m > made) this.prints.delete(m)
    this.quiet = true; while (this.made < until) this.one(); this.quiet = false; if (this.changed) { this.changed = false; this.onChange() }
    this.stats.back++; this.stats.again += until - made; this.went = { to: step, from: until, copy: made, at: this.clock() }
  }
  // #endregion

  // ---- what the visitors do
  // #region deeds
  // Something is done here. It happens a few steps from now, so that most of the others hear about it in time.
  // It is written down as it will arrive at the others. A text knows no -0, for example, so nobody may keep one.
  // What the others would not believe is not done here either.
  do(what, data = {}) { const d = JSON.parse(JSON.stringify({ step: Math.max(this.made, this.due()) + this.given.later, id: this.id, n: this.mine + 1, what, data })); if (!this.fits(d)) return null; this.mine++; this.write(d); this.own.set(d.n, d); if (this.own.size > 400) this.own.delete(this.own.keys().next().value); this.stirred = performance.now(); this.told = [...this.told, d].slice(-4); this.say({ k: 'do', world: this.born.id, deeds: this.told }); return d }
  // Write it into the diary, unless it is there already. Whether it was heard once or three times makes no difference, and neither does the order.
  write(d) {
    const key = `${d.id}.${d.n}`; if (this.deeds.has(key) || d.n <= (this.known[d.id] ?? 0)) return false
    this.deeds.set(key, d); if (!this.plan.has(d.step)) this.plan.set(d.step, []); this.plan.get(d.step).push(d); if (d.step < this.made) { this.late = Math.min(this.late, d.step); this.lates.push(d) } return true
  }
  run(d) {
    this.doing = d; const who = this.seats.find(n => n.self.taken === d.id), c = { ...d.data, world: this, who: who?.self ?? null, id: d.id, rng: random(`deed ${d.id}.${d.n}`) }
    if (d.what === 'sit') { if (who) return; const free = this.seats.findIndex(n => !n.self.taken); if (free < 0) return; const { self } = this.seats[free]; Object.assign(self.at, this.homes[free].at); self.taken = d.id; return }
    if (d.what === 'leave') { const gone = this.seats.find(n => n.self.taken === d.data.id); if (gone) this.empty(gone); return }
    if (!who) return void (d.what === 'put' && this.miss(d))               // whoever has no seat only watches. If he has one again, he can still plant what he wanted to plant
    if (d.what === 'steer') { who.steer = null; who.self.steer = d.data.x || d.data.z ? { x: d.data.x, z: d.data.z } : null; return }
    if (d.what === 'click') { const say = n => { if (!n.seat || n === who) n.part.ons.click?.({ __proto__: n.context, at: { ...d.data.at }, world: this, self: n.self, who: who.self }) }; this.graph.each(n => { if (n.part.ons.click) say(n) }); return }
    // Somebody has struck a bell. Whoever listens hears it, wherever he is, and nobody hears it twice if the world has to go back (listen.js).
    if (d.what === 'hit') { let hit = null; this.graph.each(n => { if (n.path === d.data.path) hit = n }); if (hit) { hit.part.ons.hit?.({ __proto__: hit.context, at: { ...d.data.at }, world: this, self: hit.self, who: who.self, t: this.now }); this.ear?.(hit, 'hit', d.data.at) } return }
    if (d.what === 'put') {                                                // at most eight things in five seconds, and 200 in all. That is a rule of the world: it follows from the diary, so all computers agree on it
      const lately = (who.self.lately ?? []).filter(m => this.made - m < 5 * RATE); if (lately.length >= 8 || this.added.size >= 200) return; who.self.lately = [...lately, this.made]
      return void this.add(d.data.thing, d.data.at, { turn: Number.isFinite(d.data.turn) ? d.data.turn : 0 })
    }
    this.given.can[d.what]?.(c)
  }
  // #endregion
  // #region missed
  // Something was planted, and the others have heard of it too late: its step is older than all copies. So it is in nobody's world.
  // The eldest keeps the number and sends it along with the copy of the world, and then its author does the same thing again, now. One thing in 45 steps, and each of them only once.
  miss(d) { if (d.id === this.id) this.plant(d); else if (this.missed.size < 400) this.missed.add(`${d.id}.${d.n}`) }
  plant(d) { if (d?.what === 'put' && !this.redone.has(d.n) && this.redo.length < 40) { this.redone.add(d.n); this.redo.push(d.data) } }
  sow() { if (!this.redo.length || this.lost || !this.seat || this.made < (this.sown ?? 0)) return; this.sown = this.made + 45; const d = this.do('put', this.redo.shift()); if (d) this.stats.redone = (this.stats.redone ?? 0) + 1 }
  // #endregion
  // Put down one of the things that this world knows by name. Its address says who did it, and when.
  add(thing, at, { turn = 0, seconds } = {}) {
    const child = this.given.things[thing]; if (!child) return null
    const id = this.doing ? `${this.doing.id}.${this.doing.n}${this.fresh ? '.' + this.fresh : ''}` : `${this.made}.${this.fresh}`; this.fresh++
    const y = at.y ?? this.height(at.x, at.z), node = this.graph.spawn(child, turned([at.x, y, at.z], turn), id); if (!node) return null
    this.begins(node); this.join(node); this.crowds = this.last = this.cells = null; if (seconds) this.timers.push({ at: this.now + seconds, node })
    const made = this.made, row = { thing, id, x: at.x, y, z: at.z, turn, path: node.path }; this.added.set(node.path, row); this.log.push({ made, undo: () => this.graph.remove(node) }); this.show(node, true); return node
  }
  spawn(child, { at = { x: 0, y: 0, z: 0 }, seconds } = {}) {
    const thing = Object.keys(this.given.things).find(k => this.given.things[k] === child); if (thing) return this.add(thing, at, { seconds })
    this.unnamed = true; const node = this.graph.spawn(child, turned([at.x, at.y ?? 0, at.z], 0), `${this.doing ? `${this.doing.id}.${this.doing.n}` : this.made}.${this.fresh++}`); if (!node) return null
    this.begins(node); this.join(node); this.crowds = this.last = null; if (seconds) this.timers.push({ at: this.now + seconds, node }); this.log.push({ made: this.made, undo: () => this.graph.remove(node) }); this.onChange(); return node
  }
  remove(node) { const undo = super.remove(node); if (!this.added.delete(node.path)) this.gone.add(node.path); this.log.push({ made: this.made, undo }); return undo }
  show(node, comes) { if (this.quiet || !this.audience) { this.changed = true; if (!this.quiet && !this.audience) this.onChange() } else if (comes) this.audience.enter([node]); else this.audience.leave([node]) }

  // ---- talking to the others
  // #region talk
  connect() {
    this.line = this.given.over.join(this.id); this.line.hear = m => { try { this.hear(m) } catch (e) { this.stats.refused++; this.trouble = e.message } }
    this.begun = tenth(this.time()); this.first = this.prints.get(0) ?? fingerprintOf(this); this.prints.set(0, this.first); this.root = this.save(); this.since = this.begun; this.say({ k: 'here', ...this.beat() }); this.do('sit')
    this.friends = (this.given.friends ?? []).map(make => make(this))
    if (typeof document === 'undefined' || this.line.pass) return                    // over a real wire, the world goes on when nobody looks at it, and whoever closes the page says so
    this.pulse = setInterval(() => { if (performance.now() - this.ticked > 400) this.tick(0) }, 500); addEventListener('pagehide', this.bye = () => this.stop())
  }
  say(message) { this.line.send({ ...message, id: this.id }) }
  // Twice in a second everybody says: I am here, my world is so old, I have done so many things, and this is a print of it.
  beat() { const m = Math.floor((this.made - SURE) / CHECK) * CHECK; return { name: this.name, born: this.born, begun: this.begun, first: this.first, since: this.since, made: this.made, n: this.mine, print: this.prints.has(m) ? [m, this.prints.get(m)] : null } }
  talk() {
    const now = this.clock(); if (now - (this.beaten ?? -1e9) > 500) { this.beaten = now; this.say({ k: 'here', ...this.beat() }); this.look(now) }
    this.line.mend?.(now); if (this.line.bits !== this.came) { this.came = this.line.bits; this.cameAt = now }          // pieces of a long message are arriving
    const { eldest } = this; if (eldest && now - (this.asking ?? -1e9) > (this.teller === eldest.id && this.asked.length > 5 ? 2000 : 120)) { this.asking = now; this.say({ k: 'ask', to: eldest.id, t: tenth(now) }) }
    if (this.lost && eldest && this.teller === eldest.id && this.asked.length > 2 && now - (this.wishing ?? -1e9) > 2500 && now - (this.cameAt ?? -1e9) > 2500) { this.wishing = now; this.say({ k: 'whole', to: eldest.id }) }
  }
  // Who has been in this world the longest? They answer the newcomers, and their clock counts. null: I am the eldest myself.
  get eldest() { let best = null; for (const p of this.people.values()) if (p.since < (best?.since ?? this.since) || p.since === (best?.since ?? this.since) && p.id < (best?.id ?? this.id)) best = p; return best }
  // Whoever has not been heard for five seconds has gone. The eldest writes it into the diary, so that the seat becomes free for everybody in the same step.
  look(now) {
    for (const p of this.people.values()) if (now - p.last > 5000) this.people.delete(p.id)
    if (!this.eldest) for (const n of this.here) { const { taken } = n.self; if (taken !== this.id && !this.people.has(taken) && now - (this.left?.[taken] ?? -1e9) > 3000) { (this.left ??= {})[taken] = now; this.do('leave', { id: taken }) } }
    if (!this.seat && this.made > this.given.later + 30 && now - (this.sat ?? -1e9) > 2000) { this.sat = now; this.do('sit') }
  }
  hear(m) {
    if (typeof m.id !== 'string' || m.id.length > 24 || m.to && m.to !== this.id) return
    if (m.k === 'here') return this.heardOf(m)
    if (m.k === 'ask') return this.say({ k: 'tell', to: m.id, t: m.t, now: tenth(this.time()) })
    if (m.k === 'tell') return this.heardTime(m)
    if ((m.k === 'do' || m.k === 'want') && m.world !== this.born.id) return          // that happened in another world
    if (m.k === 'do') { for (const d of [].concat(m.deeds).slice(0, 200)) if (this.fits(d, m.id)) this.write(d); else if (d?.id === m.id && this.odd.size < 5000) this.odd.add(`${d.id}.${d.n}`); return }          // whatever is not believed is not asked for again
    if (m.k === 'want') { const list = [].concat(m.list).slice(0, 60).map(n => this.own.get(n)).filter(Boolean); if (list.length) this.say({ k: 'do', world: this.born.id, deeds: list }); return }
    if (m.k === 'whole') return this.say({ k: 'world', to: m.id, ...this.pack(m.id) })
    if (m.k === 'world') return this.unpack(m)
    if (m.k === 'bye') { this.people.delete(m.id); if (!this.eldest) this.do('leave', { id: m.id }) }
  }
  heardOf(m) {
    if (m.first !== this.first) { this.stranger = text(m.name); return }          // another program, or another version of it. These two worlds cannot become one
    const older = m.born.at < this.born.at || m.born.at === this.born.at && m.born.id < this.born.id, same = m.born.at === this.born.at && m.born.id === this.born.id, now = this.clock()
    if (older) { if (!this.lost) { this.lost = true; this.asked = [] } this.people.set(m.id, { id: m.id, name: text(m.name), since: -1e15 + (+m.since || 0), last: now }); return }          // there is an older world than mine: I want to go there
    if (!same) return                                                                                             // the other one will come to mine
    if (m.begun !== this.begun && +m.made > this.made + RATE && !this.lost) { this.lost = true; this.asked = [] }          // my world has slept, and theirs has gone on
    let p = this.people.get(m.id); if (!p) this.people.set(m.id, p = { id: m.id }); Object.assign(p, { last: now, name: text(m.name), made: +m.made, since: +m.since || 0 })
    const missing = []; for (let n = Math.max(this.known[m.id] ?? 0, m.n - 200, 0) + 1; n <= m.n && missing.length < 60; n++) if (!this.deeds.has(`${m.id}.${n}`) && !this.odd.has(`${m.id}.${n}`)) missing.push(n); p.missing = missing.length; if (missing.length && this.clock() - (p.wanted ?? -1e9) > 300) { p.wanted = this.clock(); this.say({ k: 'want', world: this.born.id, to: m.id, list: missing }) }
    if (m.print && this.prints.has(m.print[0]) && this.made - m.print[0] >= SURE) { p.same = this.prints.get(m.print[0]) === m.print[1]; p.wrong = p.same ? 0 : (p.wrong ?? 0) + 1; if (this.eldest?.id === p.id && p.wrong > ([...this.people.values()].some(q => q.missing) ? 9 : 3)) { p.wrong = 0; this.stats.repairs++; this.lost = true } }          // two seconds long another world than the eldest: ask for a copy. As long as a deed is missing, that may be the reason, so wait a little longer
  }
  // #endregion
  // #region trust
  // Whatever comes over the wire was written by somebody else. A deed is only believed if it looks like one that this world knows. Otherwise the answer says why not.
  // Every computer has to refuse the same deeds, so nothing here may depend on who asks, or when.
  doubts(d, from) {
    if (!d || typeof d !== 'object' || !plain(d)) return 'this is no deed'
    if (d.id !== from) return 'somebody else says so'
    if (typeof d.id !== 'string' || d.id.length > 24) return 'nobody has done it'
    if (!Number.isInteger(d.n) || d.n < 1 || d.n > 1e6) return 'its number is none'
    if (!Number.isInteger(d.step) || d.step < 0 || d.step > Math.max(this.made, this.due()) + 40 * RATE) return 'it happens in no step that is near'
    if (!KNOWN.has(d.what) && !Object.hasOwn(this.given.can, d.what)) return 'this world does not know what that is'
    if (!d.data || typeof d.data !== 'object' || JSON.stringify(d.data).length > 600) return 'it is too long'
    if (d.what === 'put' && !Object.hasOwn(this.given.things, d.data.thing)) return 'this world has no such thing'
    if ((d.what === 'put' || d.what === 'click' || d.what === 'hit') && !this.inside(d.data.at)) return 'that is outside of this world'
    if (d.what === 'hit' && typeof d.data.path !== 'string') return 'nobody has been hit'
    if (d.what === 'steer' && !(Math.abs(d.data.x) <= 2 && Math.abs(d.data.z) <= 2)) return 'nobody walks like that'
    return null
  }
  fits(d, from = d?.id) { const why = this.doubts(d, from); if (why) { this.stats.refused++; this.doubted = { why, at: this.clock() } } return !why }
  inside(at) { return at && Number.isFinite(at.x) && Number.isFinite(at.z) && (at.y === undefined || Number.isFinite(at.y) && Math.abs(at.y) < 500) && Math.hypot(at.x, at.z) < 500 }
  // #endregion

  // ---- for a latecomer
  // #region whole
  // The whole world as text: what is different from the beginning. The last copy that is old enough to be certain is taken, and with it everything in the diary since then.
  pack(id) {
    if (this.late < this.made) this.again(this.late)                         // news from the past has come together with this question: first put the own world right
    const known = { ...this.known }; for (const { id } of this.deeds.values()) { let n = known[id] ?? 0; while (this.deeds.has(`${id}.${n + 1}`)) n++; known[id] = n }          // of each visitor, everything up to this number is in the copy or in the list
    const head = { born: this.born, begun: this.begun, first: this.first, known, missed: [...this.missed].filter(k => k.startsWith(id + '.')).map(k => +k.slice(id.length + 1)).slice(-40) }
    const k = this.unnamed ? null : this.kept.findLast(k => k.made <= this.made - 40) ?? this.kept[0]; if (!k) return { ...head, deeds: [...this.deeds.values()] }
    return { ...head, made: k.made, whole: written(this, k), deeds: [...this.deeds.values()].filter(d => d.step >= k.made) }
  }
  unpack(m) {
    if (!this.lost || m.first !== this.first || m.id !== this.eldest?.id || m.id !== this.teller || !this.asked.length) return          // without a clock, nobody would know which step it is now
    // My own deeds have numbers, and nobody may give a number twice. So in the same world I go on counting, and whoever has missed one of my deeds can still ask me for it.
    const same = m.born.id === this.born.id && m.born.at === this.born.at, mine = same ? this.mine : 0
    // What nobody has heard of in time is planted again: in the same world whatever the eldest names, and in another world what I have put down there in the last ten seconds.
    const lately = same ? [].concat(m.missed ?? []).map(n => this.own.get(n)) : [...this.own.values()].filter(d => d.step > this.made - 10 * RATE); if (!same) { this.own = new Map(); this.redone = new Set(); this.redo = []; this.missed = new Set() } lately.forEach(d => this.plant(d)); if (!same) this.redone = new Set()
    this.quiet = true; while (this.log.length) this.log.pop().undo(); this.back(this.root)
    Object.assign(this, { born: m.born, begun: m.begun, skew: this.wanted, made: 0, deeds: new Map(), plan: new Map(), kept: [], prints: new Map([[0, this.first]]), added: new Map(), gone: new Set(), late: Infinity, lates: [], told: [], odd: new Set(), lost: false, wishing: -1e9 }); this.since = this.time()
    if (m.whole) { readBack(this, m.whole); this.made = m.made } this.known = {}; for (const d of [].concat(m.deeds)) if (this.fits(d)) this.write(d); this.known = Object.fromEntries(Object.entries(m.known ?? {}).filter(([, n]) => Number.isInteger(n))); this.mine = Math.max(mine, this.known[this.id] ?? 0); for (const d of this.own.values()) this.write(d)
    for (const p of this.people.values()) p.since += p.since < -1e14 ? 1e15 : 0
    this.quiet = false; this.changed = false; this.arrived = true; this.onChange(); if (!this.seat) { this.sat = this.clock(); this.do('sit') }
  }
  // #endregion
  // The arrow keys and the camera belong to one computer. What is sent is the direction, and only when it has changed.
  steer(way) {
    const x = +(way?.x ?? 0).toFixed(1), z = +(way?.z ?? 0).toFixed(1), was = this.steered ?? { x: 0, z: 0 }, now = this.clock(); if (x === was.x && z === was.z || (x || z) && now - (was.at ?? -1e9) < 90) return
    this.steered = { x, z, at: now }; this.do('steer', { x, z })
  }
  // Readers who asked for less motion see a made-up shared world move only for a few seconds after they have done something. Over a real wire it always goes on.
  get stirring() { return !this.line?.pass || performance.now() - (this.stirred ?? -1e9) < 6000 }
  // A camera that follows a traveler follows the own one.
  led(name) { const { seat } = this; return seat && (seat.name === name || seat.alias === name) ? seat : null }
  stop() { if (!this.line || this.over) return; this.over = true; clearInterval(this.pulse); if (this.bye) removeEventListener('pagehide', this.bye); this.friends?.forEach(f => f.stop()); this.say({ k: 'bye' }); this.line.close() }
  // How well does it go? For whoever wants to show it.
  get news() { return { people: [...this.people.values()], bytes: this.line?.bytes ?? 0, gotBytes: this.line?.gotBytes ?? 0, round: this.round, behind: this.behind ?? 0, same: [...this.people.values()].every(p => p.same !== false), checked: [...this.people.values()].some(p => p.same), ...this.stats } }
}
// #region written
// One copy of the world as text. Every object gets a number, and whoever holds it holds this number. So things that are the same stay the same.
const LETTERS = { Float64Array, Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array }, bytes = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }
const unbytes = (kind, text) => new LETTERS[kind](Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer), ODD = { '-0': -0, NaN, Infinity, '-Infinity': -Infinity, undefined }
function written(world, { was, added, gone }) {
  const index = new Map(), heap = [], value = v => {
    if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : { $: Object.is(v, -0) ? '-0' : String(v) }; if (v === undefined) return { $: 'undefined' }; if (v === null || typeof v !== 'object') return typeof v === 'function' ? null : v
    if (v.lines && v.part) return { n: v.path }; if (index.has(v)) return { o: index.get(v) }
    const i = heap.length, c = was.kept.get(v); index.set(v, i); heap.push(null)
    heap[i] = ArrayBuffer.isView(v) ? ['b', v.constructor.name, bytes(c)] : Array.isArray(v) ? ['a', c.map(value)] : v instanceof Map ? ['m', c.map(e => e.map(value))] : v instanceof Set ? ['s', c.map(value)] : ['o', Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'node').map(([k, w]) => [k, value(w)]))]; return { o: i }
  }
  return { who: was.agents.map(n => [n.path, value(n.self).o]), lists: [was.said, was.saying, was.timers].map(value), now: was.now, steps: was.steps, columns: was.columns?.map(T => T.map(c => [c.constructor.name, bytes(c)])), heap, added: [...added.values()], gone: [...gone] }
}
// And back. The world stands at its beginning. First come those who have been put down since then, then those go who have been taken away, and then everybody remembers.
function readBack(world, { who, lists, now, steps, columns, heap, added, gone }) {
  for (const row of added) { const { thing, id, x, y, z, turn } = row, node = world.graph.spawn(world.given.things[thing] ?? fail('E341', `this world has nothing called '${thing}'`, ''), turned([x, y, z], turn), id); world.begins(node); world.join(node); world.added.set(node.path, row); world.log.push({ made: 0, undo: () => world.graph.remove(node) }) }
  const at = new Map(); world.graph.each(n => at.set(n.path, n)); for (const path of gone) if (at.has(path)) { world.remove(at.get(path)); at.delete(path) }
  const own = new Map(who.map(([path, i]) => [i, at.get(path)?.self])), made = heap.map(([kind, a, b], i) => own.get(i) ?? (kind === 'b' ? unbytes(a, b) : kind === 'a' ? [] : kind === 'm' ? new Map() : kind === 's' ? new Set() : {}))
  const value = v => v === null || typeof v !== 'object' ? v : '$' in v ? ODD[v.$] : 'n' in v ? at.get(v.n) ?? null : made[v.o]
  heap.forEach(([kind, a], i) => { const v = made[i]; if (kind === 'a') a.forEach(w => v.push(value(w))); else if (kind === 'm') a.forEach(([k, w]) => v.set(value(k), value(w))); else if (kind === 's') a.forEach(w => v.add(value(w))); else if (kind === 'o') { for (const k in v) if (k !== 'node' && !(k in a)) delete v[k]; for (const k in a) if (k !== '__proto__') v[k] = value(a[k]) } })
  const [said, saying, timers] = lists.map(value); Object.assign(world, { now, said, saying, timers, agents: who.map(([path]) => at.get(path)).filter(Boolean), crowds: null, cells: null, last: null }); if (columns) { world.back({ ...world.save(), steps, columns: columns.map(T => T.map(([kind, t]) => unbytes(kind, t))) }) }
}
// #endregion
// The place of m in the frame f: how far to the right, up and ahead.
const within = (f, m) => [0, 4, 8].map(k => ((m[12] - f[12]) * f[k] + (m[13] - f[13]) * f[k + 1] + (m[14] - f[14]) * f[k + 2]) / (f[k] ** 2 + f[k + 1] ** 2 + f[k + 2] ** 2))
const inOrder = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.n - b.n
const KNOWN = new Set(['sit', 'leave', 'steer', 'click', 'hit', 'put']), text = v => String(v ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 24)
// Numbers, texts, yes and no, and lists and plain objects of them. Nothing else can be sent, so nothing else is believed.
const plain = v => v === null || typeof v === 'boolean' || typeof v === 'string' || typeof v === 'number' && Number.isFinite(v) || (Array.isArray(v) ? v.every(plain) : typeof v === 'object' && Object.entries(v).every(([k, w]) => k !== '__proto__' && plain(w)))
const turned = (at, turn) => frame(at, [0, 1, 0], [Math.sin(turn * Math.PI / 180), 0, Math.cos(turn * Math.PI / 180)])
const KINDS = new Map(), kindFor = Base => { if (!KINDS.has(Base)) KINDS.set(Base, sharing(Base)); return KINDS.get(Base) }

// ---------------------------------------------------------------- the function

// The usual visitor: a traveler who walks to wherever its own person clicks, or as the arrow keys say.
const usual = ({ color }) => traveler().edit('cloak', c => c.tint(color)).edit('lamp', l => l.tint(color)).act(seek({ speed: 2.6 })).keep(onLand()).on('click', ({ at, self }) => { self.goal = at })
// #region share
// share(part, place) is a scene for several people. show() takes it like any other.
export const share = api('share', {
  start: (thing, where = place()) => { if (!isExact()) fail('E344', 'share() needs a page that computes in the same way on every computer', 'Write exact() as the first line of your program, before anything else is made.'); const { part: inner, where: w, tables } = partAndPlace(thing, where); return { inner, where: w, tabled: tables ? stateOf(tables) : null, seats: 4, make: usual, spots: null, things: {}, can: {}, later: 6, over: null, friends: [], memo: {} } },
  methods: {
    visitors: (s, n, make = s.make, spots = s.spots) => ({ seats: n, make, spots, memo: {} }), things: (s, list) => { for (const [k, v] of Object.entries(list)) if (kindOf(v) !== 'part') fail('E342', `.things({ ${k} }) takes parts, not a ${kindOf(v)}`, 'For example .things({ flower: kit.trumpet() }).'); return { things: { ...s.things, ...list }, memo: {} } },
    can: (s, name, run) => { if (KNOWN.has(name)) fail('E343', `'${name}' has a meaning already`, 'Take another word for what the visitors can do.'); return { can: { ...s.can, [name]: run }, memo: {} } }, later: (s, steps) => ({ later: Math.max(0, Math.round(steps)), memo: {} }), over: (s, ...wires) => ({ over: wires.length > 1 ? several(wires) : wires[0], memo: {} }), with: (s, ...friends) => ({ friends: [...s.friends, ...friends], memo: {} }),
  },
  gives: {
    part: s => s.memo.part ??= s.inner.emit(Array.from({ length: s.seats }, (_, i) => i).reduce((all, i) => all.emit(s.make({ seat: i, color: HUES[i % HUES.length] }), points([s.spots?.[i] ?? [(i - (s.seats - 1) / 2) * 1.2, 1.8 + .3 * (i % 2), 180]])), part('visitors'))), place: s => s.where,
    open: s => (graph, options) => { const world = new (kindFor(s.tabled ? Tables : Session))(graph, { ...options, choices: s.tabled ? { without: s.tabled.without, least: s.tabled.least } : undefined }, { ...s, over: s.over ?? wire(), hue: HUES, options }); s.memo.world = world; return world },
    world: s => s.memo.world ?? null, do: s => (what, data) => s.memo.world?.do(what, data), agrees: s => () => s.memo.world?.news.same ?? true,
  },
  docs: {
    $: 'A scene for several people at once. Every computer works out the whole world, and only what the visitors do is sent', visitors: 'How many may come, what each of them looks like, and where they begin, as [x, z, turn]', things: 'What the visitors can put down, by name', can: 'Something else that a visitor can do: a name, and a lambda that every computer runs in the same step',
    later: 'After how many steps something happens that a visitor does. 6 steps are a tenth of a second', over: 'What connects them: wire(), tabs(name), room(name) or server(address), or several of them at once', with: 'Made-up friends, to try it out alone: friend()',
    part: 'The scene with the visitors in it', place: 'Its surroundings', open: 'Begin the world, for whoever shows it', world: 'The running world', do: 'Do something in it', agrees: 'Do all computers have the same world?',
  },
})
// #endregion

// #region friend
// Somebody who does not exist. It has a world of its own on this computer, which knows ours only through the wire, and in it, it walks around and puts things down.
// does: what it does when it does something. act('put', { … }) and act('click', { … }) are the same deeds as those of a real visitor.
const strolls = ({ self, others, world, rng, act, near, likes }) => {
  const { at } = others.length ? rng.pick(others) : self, turn = rng(2 * Math.PI), far = rng(.3, 1) * near, x = at.x + far * Math.sin(turn), z = at.z + far * Math.cos(turn)
  if (likes.length && rng() < .45) act('put', { thing: rng.pick(likes), at: { x: self.at.x + rng(-.9, .9), z: self.at.z + rng(-.9, .9) }, turn: Math.floor(rng(360)) }); else act('click', { at: { x, y: world.height(x, z), z } })
}
export const friend = asks('friend', { name: 'Mira', every: 3.5, near: 4, likes: null, does: strolls, since: 0, seed: 1 }, ({ name, every, near, likes, does, since, seed }) => main => {
  const s = main.given, w = stateOf(s.where), rng = random(`friend ${name} ${seed}`), graph = compile(share.from(s).part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat })
  const own = new main.constructor(graph, { ...s.options, onChange: () => {}, choices: main.choices }, { ...s, friends: [], me: `friend-${name.toLowerCase()}`, name, older: since ? -1e6 - seed : 60000 + seed, clock: () => main.clock() + 7654321 * (seed + 1) }); own.warm(5)
  // Somebody who has been here for a while: the world has a past, and whoever comes now is the latecomer.
  if (since) { own.connect(); own.begun -= 1000 * since; own.since = own.begun; for (let t = 3; t < since; t += every * rng(.5, 1.5)) { const step = Math.floor(t * RATE), turn = rng(2 * Math.PI), far = near * rng(.2, 1), home = own.homes[0].at, at = { x: home.x + far * Math.sin(turn), z: home.z + far * Math.cos(turn) }, list = likes ?? Object.keys(s.things); own.write({ step, id: own.id, n: ++own.mine, what: 'click', data: { at: { ...at, y: 0 } } }); if (list.length) own.write({ step: step + 2 * RATE, id: own.id, n: ++own.mine, what: 'put', data: { thing: rng.pick(list), at: { x: at.x + rng(-.9, .9), z: at.z + rng(-.9, .9) }, turn: Math.floor(rng(360)) } }) } }
  const step = own.tick.bind(own); let next = 1.5; own.tick = dt => {
    step(dt); if ((next -= dt) > 0 || !own.seat || own.idle) return; next = every * rng(.5, 1.5)
    does({ self: own.seat.self, others: own.here.filter(n => n !== own.seat).map(n => n.self), world: own, rng, act: (what, data) => own.do(what, data), near, likes: likes ?? Object.keys(s.things) })
  }
  return own
})
// #endregion
export { sharing }
