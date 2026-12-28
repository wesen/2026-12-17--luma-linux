// Circuits: what an animal feels, what it does, what it wants, and where all of this takes it.
// A circuit is a value. It goes into .act(), it can be added to another one, and it can be run without any animal.
import { makerOf, api, asks, fail, nearest, kindOf, stateOf, resolve, reader, clamp, told } from './core.js'

const DEGREE = Math.PI / 180
// These names mean something else on self. A sense writes its value there, so it needs another one.
const TAKEN = 'name at velocity heading node speed up drag nimble quick shift goal feet clock called going turning faced stood home mind visited'.split(' ')
const suggest = (name, names, none) => { const near = nearest(name, names); return near ? `Did you mean '${near}'?` : names.length ? `There are ${names.join(', ')}.` : none }

// ---------------------------------------------------------------- one step of an animal

// #region feel
// From what the lambda of a sense gives to what the animal feels. now is new, and before is what it felt in the step before, or at the start what .state() says.
// true counts as 1, and false or nothing as 0.
function felt(sense, given, before, mind, c) {
  let now = typeof given === 'boolean' ? +given : given ?? 0
  if (!Number.isFinite(now)) fail('E281', `the sense '${sense.name}' gives ${typeof given === 'number' ? given : `a ${kindOf(given)}`}`, kindOf(given) === 'list' ? 'It has to be a number. How many are in the list? That is its .length.' : 'It has to be a number, mostly from 0 to 1. true counts as 1.')
  const { from, until } = sense, memory = resolve(sense.memory, c), soft = resolve(sense.soft, c)
  // A switch with two limits: it goes on at from, and off when the value has fallen below until.
  if (from !== null) now = +(mind.on[sense.name] = now >= (mind.on[sense.name] ? until ?? from : from))
  // It rises at once and forgets slowly: after memory seconds, half of it is left.
  if (memory) now = Math.max(now, before * 0.5 ** (c.dt / memory))
  // It goes slowly in both directions: after soft seconds, half of the way is done.
  if (soft) now = now + (before - now) * 0.5 ** (c.dt / soft)
  return now
}
// #endregion

// #region want
// One urge: an arrow. Its direction comes from where, and its length from how much. Below zero it points the other way.
function urged({ name, where, size }, feel, flies) {
  const much = +resolve(size, feel)
  if (!Number.isFinite(much)) fail('E282', `the urge '${name}' has the size ${much}`, 'The third value of .wants() is a number, a slider, or a lambda that returns a number.')
  if (!much) return { name, size: 0, x: 0, y: 0, z: 0 }
  const way = where(feel)
  if (!way) return { name, size: 0, x: 0, y: 0, z: 0, lost: true }                    // there is nothing to go to
  const [x, y, z] = Array.isArray(way) ? way.length > 2 ? way : [way[0], 0, way[1]] : [way.x ?? 0, way.y ?? 0, way.z ?? 0]
  const far = Math.hypot(x, flies ? y : 0, z), k = much / Math.max(1, far)            // an arrow longer than 1 is cut to 1, and then it is as long as size says
  return { name, size: k * far, x: k * x, y: flies ? k * y : 0, z: k * z }
}
// #endregion

// #region decide
// One step of a circuit: feel, do, want, and add the urges up. The result is a force, like every other lambda in .act().
function decide(s, c) {
  const { self } = c, mind = mindOf(s, self), feel = feelingOf(s, c, mind)
  self.home ??= { ...self.at }                                                       // where it began, for home()
  for (const q of s.senses) self[q.name] = mind.now[q.name] = felt(q, q.lambda(feel), mind.now[q.name] ?? self[q.name] ?? 0, mind, feel)
  for (const q of s.deeds) mind.does[q.name] = +(q.lambda(feel) || 0)
  mind.urges = s.urges.map(q => urged(q, feel, s.flies))

  // Add the arrows. A sum of 1 means: as fast as it can. More than that is not possible.
  const sum = mind.urges.reduce((a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), { x: 0, y: 0, z: 0 })
  const far = Math.hypot(sum.x, sum.y, sum.z), v = self.velocity, air = self.drag ?? 1.5
  mind.sum = { ...sum, size: Math.min(1, far) }
  // Whoever walks turns first: at a right angle to where it looks, it goes at this share of its speed.
  const turned = s.flies || !far ? 1 : Math.max(s.aside, Math.cos(Math.atan2(sum.x, sum.z) - self.heading) ** 3)
  const speed = resolve(s.speed, feel) * turned / Math.max(1, far)
  mind.wants = { x: speed * sum.x, y: speed * sum.y, z: speed * sum.z }
  const push = k => s.firm * (mind.wants[k] - v[k]) + air * v[k]                      // as in seek: the speed that is missing
  return { x: push('x'), y: s.flies ? push('y') : 0, z: push('z') }
}
// #endregion

// What an animal keeps for a circuit: plain data on self, so that it goes along when its tile is made again.
const mindOf = (s, self) => (self.mind ??= {})[s.id] ??= { now: {}, on: {}, does: {}, urges: [], sum: { x: 0, y: 0, z: 0, size: 0 }, wants: { x: 0, y: 0, z: 0 } }

// What the lambdas of a circuit receive: everything that a lambda in .act() receives, and every sense by its name.
// at is the place where the animal is now, with all the fields of the place.
const known = new WeakMap()
function feelingOf(s, c, mind) {
  const old = known.get(c)
  if (old?.mind === mind) return old.feel
  const here = new Proxy({}, { get: (_, name) => name === 'x' || name === 'y' || name === 'z' ? c.self.at[name] : c.host.read(c.self.at.x, c.self.at.y, c.self.at.z, 'a circuit')[name] })
  const names = s.senses.map(q => q.name)
  const feel = new Proxy(mind.now, {
    get(now, name) {
      if (name === 'at') return here
      if (name in now) return now[name]
      if (typeof name === 'symbol' || name in c) return c[name]
      if (names.includes(name)) return 0                                              // a sense that comes later has felt nothing yet
      fail('E283', `a lambda of this circuit reads '${name}', and nothing has that name`, suggest(name, [...names, 'self', 'near', 'at', 't', 'dt', 'rng', 'heard'], ''))
    },
    has: (now, name) => name in now || name in c,
  })
  known.set(c, { mind, feel })
  return feel
}

// ---------------------------------------------------------------- the value

const how = asks('circuit', { speed: 1.5, firm: 4, flies: false, aside: .15 }, given => given)
const usual = asks('feels', { memory: 0, soft: 0, from: null, until: null }, given => given)
const steps = new WeakMap()                      // the lambda for .act(), one for each circuit
let count = 0
const fresh = change => ({ ...change, id: ++count })
const DEEDS = ['seek', 'stroll', 'pilgrim', 'rolling']          // these move an animal by themselves. As an urge they would say nothing, and it would stand still
const named = (kind, name, lambda) => {
  if (kind === 'wants' && DEEDS.includes(makerOf(lambda))) fail('E298', `.wants('${name}') needs a direction, and ${makerOf(lambda)}() gives none`, `${makerOf(lambda)}() belongs into .act(). For an urge take wander() to look around, onward() to go on, or toward('…') with a name.`)
  if (typeof name !== 'string' || !name) fail('E280', `.${kind}() takes a name first`, `For example .${kind}('hunger', …).`)
  if (typeof lambda !== 'function') fail('E280', `.${kind}('${name}') takes a lambda, not a ${kindOf(lambda)}`, kind === 'wants' ? "Its second value says where to: toward('blossom'), or a lambda that returns { x, z }." : `For example .${kind}('${name}', ({ self }) => …).`)
}
// Every name says one thing. Otherwise .without() and .trace() would not know which is meant.
const alone = (kind, name, ...lists) => { for (const [list, what] of lists) if (list.some(q => q.name === name)) fail('E279', `this circuit has ${what} called '${name}' already`, kind === 'wants' ? "Give the urge a name of its own. A sense says what the animal feels ('hunger'), and an urge says what it is after ('food')." : 'Give it a name of its own.') }
const put = (list, item) => { const k = list.findIndex(q => q.name === item.name); return k < 0 ? [...list, item] : list.map((q, i) => i === k ? item : q) }

// #region circuit
export const circuit = api('circuit', {
  start: (given = {}) => fresh({ ...how(given), given, senses: [], urges: [], deeds: [] }),
  methods: {
    feels(s, name, lambda, given = {}) {
      named('feels', name, lambda)
      if (TAKEN.includes(name)) fail('E284', `a sense cannot be called '${name}'`, `self.${name} means something else already. Take another word.`)
      alone('feels', name, [s.urges, 'an urge'], [s.deeds, 'a deed'])
      return fresh({ senses: put(s.senses, { name, lambda, ...usual(given) }) })
    },
    wants(s, name, where, size = 1) { named('wants', name, where); alone('wants', name, [s.senses, 'a sense'], [s.deeds, 'a deed']); return fresh({ urges: put(s.urges, { name, where, size }) }) },
    does(s, name, lambda) { named('does', name, lambda); alone('does', name, [s.senses, 'a sense'], [s.urges, 'an urge']); return fresh({ deeds: put(s.deeds, { name, lambda }) }) },
    // Two circuits in one animal: all lines of both. If both have a line with the same name, or the same option, the second one has the last word.
    plus(s, other) {
      if (kindOf(other) !== 'circuit') fail('E285', `.plus() takes another circuit, not a ${kindOf(other)}`, 'For example grazing.plus(shy).')
      const o = stateOf(other), join = key => o[key].reduce(put, s[key])
      return fresh({ ...o.given, given: { ...s.given, ...o.given }, senses: join('senses'), urges: join('urges'), deeds: join('deeds') })
    },
    without(s, ...names) {
      for (const name of names) if (![...s.senses, ...s.urges, ...s.deeds].some(q => q.name === name)) fail('E286', `this circuit has nothing called '${name}'`, suggest(name, [...s.senses, ...s.urges, ...s.deeds].map(q => q.name), ''))
      const rest = list => list.filter(q => !names.includes(q.name))
      return fresh({ senses: rest(s.senses), urges: rest(s.urges), deeds: rest(s.deeds) })
    },
  },
  gives: {
    act: s => { if (!steps.has(s)) steps.set(s, Object.assign(c => decide(s, c), { circuit: s })); return steps.get(s) },
    names: s => ({ feels: s.senses.map(q => q.name), wants: s.urges.map(q => q.name), does: s.deeds.map(q => q.name) }),
    why: s => who => reasons(s, who?.self ?? who),
    trace: s => runAlone(s),
  },
  docs: {
    $: 'What an animal feels, does and wants. For .act()',
    feels: 'A sense: a name and a lambda that gives a number, mostly from 0 to 1. memory: it rises at once, and after so many seconds half of it is left. soft: it goes slowly both ways. from and until: a switch, on at from and off below until',
    wants: 'An urge: a name, where to, and how much. A size of 1 is as fast as it can, and below 0 it is away from there',
    does: 'Something it does in every step besides going somewhere, such as eating. What the lambda returns says how much it is doing it',
    plus: 'Add another circuit: all lines of both. If both have a line with the same name, or the same option, the second one has the last word', without: 'The same circuit without a sense, an urge or a deed',
    act: 'The lambda for .act(). .act(circuit) takes it by itself', names: 'All names in it', why: 'All urges of an animal at this moment, the largest first: .why(self)',
    trace: 'Run it alone, with made-up senses: .trace({ hunger: t => t / 10 }, { seconds: 10 })',
  },
})
// #endregion

// #region why
// Why does it go where it goes? All urges of this moment, the largest first, each with its size and its direction in degrees.
function reasons(s, self) {
  const mind = self?.mind?.[s.id]
  if (!mind) fail('E287', '.why() takes an animal that lives by this circuit', 'Pass its self, while the world runs.')
  return mind.urges.map(({ name, size, x, z }) => ({ name, size, x, z, turn: Math.atan2(x, z) / DEGREE })).sort((a, b) => Math.abs(b.size) - Math.abs(a.size))
}
// #endregion

// The circuits by which an animal lives, and what it feels, does and wants right now.
export const mindsOf = node => node?.self ? node.part.acts.filter(a => a.circuit).map(({ circuit: s }) => ({ circuit: s, mind: node.self.mind?.[s.id] })).filter(m => m.mind) : []

// #region trace
// The same steps without a world. Some senses are made up: each is a lambda of the time in seconds. The others are asked in an empty
// place, where nobody is near. Only the sizes of the urges can be known, because there is nowhere to go.
const runAlone = s => asks('trace', { seconds: 10, self: {} }, (given, { seconds, self: start }) => {
  const names = s.senses.map(q => q.name), dt = 1 / 30, rows = []
  for (const name in given) if (!names.includes(name)) fail('E288', `this circuit has no sense called '${name}'`, suggest(name, names, 'It has no senses.'))
  const self = { at: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, heading: 0, ...structuredClone(start) }, mind = mindOf(s, self)
  for (let k = 0; k * dt <= seconds + 1e-9; k++) {
    const t = k * dt, c = { self, t, dt: k ? dt : 0, i: 0, n: 1, k: 0, p: {}, near: () => [], heard: () => 0, send() {}, rng: () => .5, host: { read: () => ({}) } }, feel = feelingOf(s, c, mind)
    for (const q of s.senses) {
      let value
      try { value = given[q.name] ? given[q.name](t) : q.lambda(feel) } catch { value = NaN }
      if (Number.isNaN(value)) fail('E289', `trace() needs a made-up '${q.name}'`, `Without a world nobody knows it. Write trace({ ${q.name}: t => … }).`)
      self[q.name] = mind.now[q.name] = felt(q, value, mind.now[q.name] ?? self[q.name] ?? 0, mind, feel)
    }
    rows.push({ t, ...mind.now, ...Object.fromEntries(s.urges.map(q => [q.name, +resolve(q.size, feel)])) })
  }
  return traced(rows, seconds)
})
const traced = api('trace', {
  start: (rows, seconds) => ({ rows, seconds }),
  gives: {
    seconds: s => s.seconds, names: s => Object.keys(s.rows[0]).filter(n => n !== 't'),
    at: s => t => s.rows[clamp(Math.round(t * 30), 0, s.rows.length - 1)], of: s => name => s.rows.map(r => r[name]),
  },
  docs: { $: 'What a circuit has felt and wanted while it ran alone', names: 'The senses, then the urges', at: 'All values at a time in seconds', of: 'One sense or urge over the whole time, thirty values for each second' },
})
// #endregion

// ---------------------------------------------------------------- where to

// Everybody with this name who is nearer than within, as (x, y, z) from here. near() has them sorted, the nearest first.
const others = ({ near }, name, within) => near(name, within)

// #region ways
// The way of the others: the average of the directions in which the neighbors move. If all of them go the same way, the arrow has a length of 1.
export const wayOf = asks('wayOf', { within: 3 }, (name, { within }) => told(c => {
  const all = others(c, name, within).filter(o => o.self)
  let x = 0, y = 0, z = 0
  for (const { self: { velocity: v } } of all) { const far = Math.hypot(v.x, v.y, v.z); if (far > .05) { x += v.x / far; y += v.y / far; z += v.z / far } }
  return all.length ? { x: x / all.length, y: y / all.length, z: z / all.length } : null
}, { others, name, within }))
// The middle of the others: from here to the average of their positions. The farther away it is, the longer the arrow.
export const middleOf = asks('middleOf', { within: 3 }, (name, { within }) => told(c => {
  const all = others(c, name, within), n = all.length * within
  let x = 0, y = 0, z = 0
  for (const { to, far } of all) { x += to.x * far; y += to.y * far; z += to.z * far }
  return n ? { x: x / n, y: y / n, z: z / n } : null
}, { others, name, within }))
// Around the nearest of them: to the side, as long as it lies ahead. It goes on the side on which the way already leads past it.
export const past = asks('past', { within: 4 }, (name, { within }) => told(c => {
  const [o] = others(c, name, within)
  if (!o) return null
  const fx = Math.sin(c.self.heading), fz = Math.cos(c.self.heading), wide = Math.hypot(o.to.x, o.to.z) || 1, x = o.to.x / wide, z = o.to.z / wide
  const ahead = x * fx + z * fz, side = x * fz - z * fx > 0 ? -1 : 1, k = clamp(ahead) * (1 - o.far / within)          // the nearer, and the straighter ahead, the longer
  return { x: side * z * k, y: 0, z: -side * x * k }
}, { others, name, within }))
// #endregion

// #region sniff
// Read a field x and z meters away from here. It is given as a value, or by the name that it has in the place.
const sniff = field => {
  if (typeof field === 'string') return ({ self: { at }, host }, x, z) => host.read(at.x + x, at.y, at.z + z, 'a circuit')[field]
  const f = reader(field)
  return told(({ self: { at } }, x, z) => f(at.x + x, at.z + z, at.y), { f: field })
}
// Where does this field grow? Read it on both sides, to the right and to the left, towards us and away from us.
export const uphill = asks('uphill', { step: .5, full: .2 }, (field, { step, full }) => {
  const smell = sniff(field)
  return told(c => {
    const x = smell(c, step, 0) - smell(c, -step, 0), z = smell(c, 0, step) - smell(c, 0, -step), far = Math.hypot(x, z)
    return far > 1e-6 ? { x: x / Math.max(far, full), z: z / Math.max(far, full) } : null                // a difference of full makes an arrow of length 1
  }, { smell, step, full })
})
// Three feelers: ahead, to the left and to the right. Go where the field is highest. Between equals it goes on ahead. Where nothing is, there is no urge.
export const feelers = asks('feelers', { ahead: .7, turn: 35 }, (field, { ahead, turn }) => {
  const smell = sniff(field)
  return told(c => {
    let best = null
    for (const k of [0, 1, -1]) {
      const a = c.self.heading + k * turn * DEGREE, x = Math.sin(a), z = Math.cos(a), much = smell(c, ahead * x, ahead * z)
      if (much > (best?.much ?? .01) + 1e-6) best = { x, z, much }
    }
    return best
  }, { smell, ahead, turn, DEGREE })
})
// #endregion

// To where it began. The arrow grows with the distance, and at range meters it has a length of 1.
export const home = asks('home', { range: 5 }, ({ range }) => told(({ self }) => {
  self.home ??= { ...self.at }
  const h = self.home
  return { x: (h.x - self.at.x) / range, y: (h.y - self.at.y) / range, z: (h.z - self.at.z) / range }
}, { range }))
// On, the way that it faces.
export const onward = () => ({ self }) => ({ x: Math.sin(self.heading), z: Math.cos(self.heading) })
// Turn around on the spot, and go back the way it came. For deeds.
export const turnBack = self => { const v = self.velocity; self.heading += Math.PI; v.x = -v.x; v.z = -v.z }
// Up or down, to this height above the ground, for those that fly. In the last soft meters the arrow becomes shorter.
export const hover = asks('hover', { soft: 1 }, (high, { soft }) => {
  const level = typeof high === 'function' ? high : told(() => high, { high })
  return told(c => ({ x: 0, y: (c.world.height(c.self.at.x, c.self.at.z) + level(c) - c.self.at.y) / soft, z: 0 }), { level, soft })
})

// ---------------------------------------------------------------- two wheels

// #region rolling
// The way that a cart takes on two wheels. self.left and self.right are their speeds in meters per second, and width is the distance between them.
// The middle goes at the average of both. Their difference turns the cart: the faster wheel is on the outer side of the bend.
export const rolling = asks('rolling', { width: 1.2 }, ({ width }) => ({ self, dt }) => {
  const { left = 0, right = 0, velocity: v } = self, air = self.drag ?? 1.5, speed = (left + right) / 2
  self.heading += (right - left) / width * dt
  v.x = speed * Math.sin(self.heading); v.z = speed * Math.cos(self.heading)
  return { x: air * v.x, z: air * v.z }                                              // what the air takes away
})
// #endregion
