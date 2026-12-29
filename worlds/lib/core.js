// Reverie core: seeds, fields, parts, arrangements and the graph that joins them.
// This file knows nothing about drawing. It turns a description into a list of
// placed copies, and it can say which copies depend on which slider.
import { watch, lap } from './watch.js'

// ---------------------------------------------------------------- mistakes

export class Hint extends Error {
  constructor(code, message, hint = '') {
    super(message)
    this.code = code
    this.hint = hint
  }
}
const fail = (code, message, hint) => { throw new Hint(code, message, hint) }

// #region nearest
// How many slips of the keyboard separate two names?
// A slip is a letter added, dropped, replaced, or swapped with the next one.
function slips(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const same = a[i - 1] === b[j - 1] ? 0 : 1
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + same)
    const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
    if (swapped) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}

export function nearest(name, names) {
  const ranked = names.map(n => [slips(name, n), n]).sort((a, b) => a[0] - b[0])
  const allowed = name.length < 5 ? 1 : Math.max(2, name.length / 3)      // short words are easily alike
  return ranked[0]?.[0] <= allowed ? ranked[0][1] : null
}
// #endregion

const suggest = (name, names, prefix = '.') => {
  const near = nearest(name, names)
  return near ? `Did you mean ${prefix}${near}?` : `It has ${names.slice(0, 14).map(n => prefix + n).join(' ')}`
}

const known = (who, given, names) => { for (const name in given) if (!names.includes(name)) fail('E141', `${who}() has no option called '${name}'`, suggest(name, names, '')) }
// #region asks
// A function whose last argument holds named options, such as ring(9, { radius: 3 }).
// A name that does not exist is refused. Without this, a misspelled option would be ignored in silence.
// Whoever gets a lambda from here can ask makerOf() where it comes from.
const makers = new WeakMap()
export const makerOf = lambda => makers.get(lambda)
// While a program runs, somebody may want to know how each value has come about: which function has made it, and from what. from is this pair (same.js compares two programs with it).
export const origins = { on: false, of: new WeakMap() }
export const noted = (made, from) => { if (origins.on && from && made !== null && (typeof made === 'object' || typeof made === 'function')) origins.of.set(stateOf(made) ?? made, from); return made }
export const asks = (who, defaults, make) => {
  const last = make.length - 1
  const call = (...args) => {
    const given = args[last] ?? {}
    if (kindOf(given) !== 'object') fail('E142', `${who}() takes its options in braces`, `For example { ${Object.keys(defaults)[0]}: … }.`)
    known(who, given, Object.keys(defaults))
    args[last] = Object.defineProperty({ ...defaults, ...given }, 'given', { value: given })      // given: only what the caller wrote
    const made = noted(make(...args), [who, args]); if (kindOf(made) === 'function') makers.set(made, who)
    if (kindOf(made) === 'part' && who.startsWith('kit.')) stateOf(made).maker = who          // a part of the kit is one thing, whatever it is made of (outlook.js)
    return made
  }
  call.options = defaults
  call.source = make                       // the field guide prints it
  return call
}
// #endregion

// ---------------------------------------------------------------- api()

const STATE = Symbol('state'), KIND = Symbol('kind')
export const stateOf = value => value?.[STATE]
export const kindOf = value => value?.[KIND] ?? (Array.isArray(value) ? 'list' : value === null ? 'null' : typeof value)
export const registry = {}      // every declared kind, for docs and autocomplete
const extensions = {}           // every fragment, by the kind it extends

// Somebody can listen while a program is read, and write down which of its lines has said what (meaning.js). For every method of a part, hear receives the word
// and the state so far, and whatever it returns is kept with the new state.
let hear = null
export function listen(to, work) { const before = hear; hear = to; try { return work() } finally { hear = before } }

// #region api
// as: this kind can stand wherever that other kind is expected.
// plain: what happens when JavaScript wants a plain number or a text of it, as in value - 1 or Math.max(value, 0).
// born: called with every new value of this kind. What it returns takes the place of the value.
export function api(kind, { takes = [], start, methods = {}, gives = {}, docs = {}, as = kind, plain, born = value => value }) {
  registry[kind] = { kind, methods: Object.keys(methods), gives: Object.keys(gives), docs }

  const shared = {
    doc: (state, text) => ({ docs: [...(state.docs ?? []), text] }),
    use: (state, ...fragments) => ({ uses: [...(state.uses ?? []), ...fragments.map(f => stateOf(f) ?? f)] }),
  }

  // from: which method has made this value, and from what. Whoever compares two programs wants to know it.
  const make = (state, from) => noted(born(new Proxy({ [STATE]: state, [KIND]: as }, {
    get(target, name, self) {
      if (name === Symbol.toPrimitive && plain) return wanted => plain(state, wanted)
      if (typeof name === 'symbol' || name === 'then' || name === 'toJSON') return target[name]
      const change = methods[name] ?? shared[name]
      if (change) return (...args) => make({ ...state, ...change(state, ...args), ...hear && as === 'part' && hear(name, state) }, [name, [state, ...args]])
      if (name in gives) return gives[name](state, self)
      if (name === 'describe') return describe(kind, state)
      const fragment = (state.uses ?? []).find(f => name in f.methods)
      if (fragment) return (...args) => fragment.methods[name](self, ...args)
      const elsewhere = (extensions[kind] ?? []).find(f => name in f.methods)
      if (elsewhere) fail('E106', `${kind}() has no .${name}`, `.${name}() comes from the fragment '${elsewhere.name}'. Add .use(${elsewhere.name}) first.`)
      if (registry.field && 'height' in gives && [...registry.field.methods, 'at'].includes(name)) fail('E104', `${kind}() has no .${name}`, `Use .height.${name}(…).`)
      fail('E104', `${kind}() has no .${name}`, suggest(name, [...Object.keys(methods), ...Object.keys(gives), 'doc', 'use']))
    },
  })), from)

  const create = (...args) => {
    takes.forEach((wanted, i) => {
      const kinds = [wanted].flat(), got = kindOf(args[i])
      if (!kinds.includes(got)) fail('E140', `${kind}() takes a ${kinds.join(' or a ')}, not a ${got}`, `Pass something that gives a ${kinds[0]}.`)
    })
    return make(start(...args), [kind, args])
  }
  create.from = make          // rebuild a value from a state that was kept
  Object.assign(create, { methods, gives })          // for a kind that extends this one
  return create
}
// #endregion

function describe(kind, state) {
  const own = Object.assign({}, ...(state.docs ?? []).map(d => typeof d === 'function' ? d(state) : d))
  return { kind, ...registry[kind].docs.$ && { about: registry[kind].docs.$ }, ...own }
}

// ---------------------------------------------------------------- seeds

// #region hash
// Turn any address into a well-mixed 32-bit integer.
export function hash(address) {
  let h = 2166136261
  for (let i = 0; i < address.length; i++) h = Math.imul(h ^ address.charCodeAt(i), 16777619)
  h = Math.imul(h ^ h >>> 15, 2246822507)
  h = Math.imul(h ^ h >>> 13, 3266489909)
  return (h ^ h >>> 16) >>> 0
}

// A random function that belongs to one address and to nothing else.
export function random(address) {
  let state = hash(address)
  const next = () => {
    state = state + 0x6D2B79F5 | 0
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  const rng = (a = 1, b) => b === undefined ? next() * a : a + next() * (b - a)
  rng.int = (a, b) => a + Math.floor(next() * (b - a + 1))
  rng.pick = list => list[Math.floor(next() * list.length)]
  rng.chance = p => next() < p
  return rng
}
// #endregion

export const seed = api('seed', {
  start: n => ({ path: String(n) }),
  methods: { fork: (s, name) => ({ path: s.path + '/' + name }) },
  gives: {
    at: s => (...keys) => random(s.path + '@' + keys.join(',')),
    rng: s => random(s.path),
  },
  docs: { $: 'A number that every random draw starts from', fork: 'A separate stream, by name', at: 'A random function for one place' },
})

// ---------------------------------------------------------------- noise and fields

const lattice = (i, j) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263)
  h = Math.imul(h ^ h >>> 13, 1274126177)
  return ((h ^ h >>> 16) >>> 0) / 4294967295
}
// #region noise
// Random heights at whole numbers, blended smoothly in between. Runs from 0 to 1.
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z)
  let u = x - i, v = z - j
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const a = lattice(i, j), b = lattice(i + 1, j), c = lattice(i, j + 1), d = lattice(i + 1, j + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
// #endregion
// The same in space, for a third number: random values at the corners of cubes (chapter 12).
const inSpace = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967295 }
function spaced(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w)
  const row = (b, c) => { const a = inSpace(i, b, c); return a + (inSpace(i + 1, b, c) - a) * u }, a = row(j, k), b = row(j + 1, k), c = row(j, k + 1), d = row(j + 1, k + 1)
  return (a + (b - a) * v) * (1 - w) + (c + (d - c) * v) * w
}
const either = (x, z, more) => more === undefined ? noise(x, z) : spaced(x, z, more)

const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x
const smooth = (lo, hi, x) => { const t = clamp((x - lo) / (hi - lo)); return t * t * (3 - 2 * t) }
export const ease = smooth
const TURN = Math.PI / 180

// The time of the scene that is being worked on, in seconds. A lambda for a ground that moves reads it as t.
// walked: how much of a walk somebody has done, from 0 to 1 (ways.js).
export const instant = { t: 0, walked: 0 }
// Whatever is given (a number, a lambda or a field), return a plain (x, z) => number.
export function reader(value) {
  const kind = kindOf(value)
  if (kind === 'field') return stateOf(value).f
  if (kind === 'terrain') return reader(value.height)          // land gives its height wherever a field is expected
  if (kind === 'ground') return reader(value.floor)
  if (typeof value === 'function') { const at = { x: 0, z: 0 }, c = { at, noise: either, get t() { return instant.t } }; return (x, z) => { at.x = x; at.z = z; return value(c) } }
  return () => value
}
// y is the height of the point, for the few fields that depend on it, and who is the one who asks.
// made says how a field came about, for a compiler that cannot look into a function (world.js).
const combine = op => (s, other) => { const a = s.f, b = reader(other); return { f: (x, z, y, who) => op(a(x, z, y, who), b(x, z, y, who)), made: { how: 'both', op, a: s, b: other } } }
const shapeOf = op => (s, ...k) => { const a = s.f; return { f: (x, z, y, who) => op(a(x, z, y, who), ...k), made: { how: 'each', op, a: s, k } } }

// #region field
export const field = api('field', {
  start: lambda => ({ f: reader(lambda), made: { how: 'lambda', lambda } }),
  methods: {
    plus:    combine((a, b) => a + b),
    minus:   combine((a, b) => a - b),
    times:   combine((a, b) => a * b),
    over:    combine((a, b) => Math.max(a, b)),
    under:   combine((a, b) => Math.min(a, b)),
    // #region operators
    fold:    shapeOf((v, k = 0) => k - Math.abs(v)),
    terrace: shapeOf((v, step = 1, flat = 0.8) => { const n = v / step, i = Math.floor(n), k = Math.min(flat, .999) / 2; return step * (i + smooth(k, 1 - k, n - i)) }),
    clamp:   shapeOf(clamp),
    band:    shapeOf((v, lo, hi) => smooth(lo, hi, v)),
    map:     (s, fn) => ({ f: (x, z, y, who) => fn(s.f(x, z, y, who)), made: { how: 'each', op: fn, a: s, k: [] } }),
    around:  (s, [x, z]) => ({ f: (a, b) => s.f(a + x, b + z), made: { how: 'around', a: s, x, z } }),
    mix:     (s, other, share) => { const a = s.f, b = reader(other), t = reader(share); return { f: (x, z, y, who) => { const k = clamp(t(x, z, y, who)); return k === 0 ? a(x, z, y, who) : k === 1 ? b(x, z, y, who) : mix(a(x, z, y, who), b(x, z, y, who), k) }, made: { how: 'mix', a: s, b: other, share } } },
    warp:    (s, by, reach = 1) => { const b = reader(by); return { f: (x, z) => s.f(x + reach * b(x, z), z + reach * b(x + 31.7, z - 17.3)), made: { how: 'warp', a: s, by, reach } } },
    // #endregion
  },
  gives: {
    at: s => s.f,
    uphill: s => (x, z) => Math.atan2(s.f(x + .1, z) - s.f(x - .1, z), s.f(x, z + .1) - s.f(x, z - .1)) / TURN,
    slope: s => field(({ at: { x, z } }) => Math.hypot(s.f(x + .1, z) - s.f(x - .1, z), s.f(x, z + .1) - s.f(x, z - .1)) / .2),
  },
  docs: {
    $: 'One value for every place on the ground',
    plus: 'Add another field, or a number', minus: 'Subtract another field, or a number', times: 'Multiply by another field, or a number',
    over: 'The larger of the two values', under: 'The smaller of the two values',
    fold: 'Turn every distance from zero into a fall: where the values crossed zero, a sharp ridge is left', terrace: 'Flatten the values into steps: the height of a step, then the share of it that is flat',
    clamp: 'Keep values between two limits', band: 'Rise smoothly from 0 to 1 between two values', map: 'Pass every value through a function',
    around: 'The same field, seen from another point', warp: 'Move the place that is read, by another field', mix: 'Go over to another field, by a share from 0 to 1 that a third one gives', at: 'Read the value at x, z', uphill: 'The direction in which the values rise fastest at x, z, as degrees for .turn()', slope: 'How steep the values are, as another field',
  },
})
// #endregion

export const wave = asks('wave', { length: 10, turn: 0, height: 1, phase: 0 }, ({ length, turn, height, phase }) => {
  const k = 2 * Math.PI / length, c = Math.cos(turn * TURN), s = Math.sin(turn * TURN)
  return field(told(({ at }) => height * Math.sin(k * (at.x * c + at.z * s) + phase), { height, k, c, s, phase }))
})
// Several layers of noise. Each layer is half as wide and half as tall as the one before.
export const hills = asks('hills', { size: 12, height: 1, layers: 4, seed: 1 }, ({ size, height, layers, seed: n }) =>
  field(told(({ at }) => {
    let sum = 0, tall = 0.5, s = size
    for (let l = 0; l < layers; l++) { sum += tall * (noise(at.x / s + n * 7.31 + l * 19.1, at.z / s - n * 3.77) * 2 - 1); tall /= 2; s /= 2.03 }
    return height * sum
  }, { size, height, layers, n })))
// #region mound
// A smooth bump: its full height in the middle, about a third of it at the radius, and almost nothing at twice the radius.
export const mound = asks('mound', { at: [0, 0], height: 1, radius: 3 }, ({ at: [x, z], height, radius }) =>
  field(told(({ at }) => height * Math.exp(-((at.x - x) ** 2 + (at.z - z) ** 2) / radius ** 2), { x, z, height, radius })))
// #endregion

// A long hollow that winds across the land: zero far from its middle line, and minus its depth on it.
export const trough = asks('trough', { width: 10, depth: 3, bend: 0, turn: 0, at: 0 }, ({ width, depth, bend, turn, at: shift }) => {
  const c = Math.cos(turn * TURN), s = Math.sin(turn * TURN)
  return field(told(({ at }) => { const along = at.z * c - at.x * s, across = at.x * c + at.z * s - shift - bend * Math.sin(along * .16); return depth * (Math.min(1, (across / width) ** 2) - 1) }, { width, depth, bend, c, s, shift }))
})

// ---------------------------------------------------------------- params and live values

export const param = api('param', {
  start: (name, o = {}) => (known('param', o, ['min', 'max', 'value', 'step', 'options', 'play']), { name, min: 0, max: 1, value: o.options ? o.options[0] : ((o.min ?? 0) + (o.max ?? 1)) / 2, factor: 1, ...o }),
  methods: { times: (s, k) => ({ factor: s.factor * k }) },
  gives: { name: s => s.name, value: s => s.value },
  // Options: min, max, value, step, options (a list to choose from), and play (seconds to run from min to max).
  docs: { $: 'A value that the reader can change with a slider', times: 'Scale the value before it is used' },
})
export const live = api('live', {
  takes: ['function'],
  start: lambda => ({ lambda }),
  docs: { $: 'A lambda that runs on every frame, and never causes a rebuild' },
})

// The text of a lambda does not say what a name from outside of it stands for. told() writes it down beside the lambda, for whoever reads the text (kernel.js, world.js).
const OUTSIDE = Symbol('outside')
export const told = (lambda, outside) => Object.assign(lambda, { [OUTSIDE]: outside }), outsideOf = lambda => lambda[OUTSIDE]

// #region called
// The first call of every lambda is watched. If it asks for a name that nobody has, and one that exists is nearly the same, it gets an answer.
// Without this, ({ lvel }) => lvel would be undefined, and nobody would notice. Later calls are not watched, so this costs nothing.
const COPY = Symbol('copy'), met = new WeakSet(), LATER = ['self', 'dt', 'since', 'send', 'heard', 'world', 'from', 'others', 'player', 'wear']          // these names come only when the world runs
const namesOf = c => { const all = new Set(LATER); for (let o = c; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const n of Object.getOwnPropertyNames(o)) all.add(n); return all }
export function called(lambda, c) {
  if (!c?.[COPY] || met.has(lambda)) return lambda(c)
  met.add(lambda)
  return lambda(new Proxy(c, { get(c, name) {
    const value = c[name]          // a circuit answers for its own senses
    if (value !== undefined || typeof name === 'symbol' || name in c) return value
    const names = [...namesOf(c)], near = names.includes(name) ? null : nearest(name, names)
    if (near) fail('E124', `a lambda asks for '${name}', and a copy has nothing of that name`, `Did you mean ${near}?`)
  } }))
}
// #endregion
// #region resolve
// A setting can hold a constant, a lambda, a field, a param or a live lambda.
// This is the only function that needs to know the difference.
export function resolve(value, c) {
  switch (kindOf(value)) {
    case 'function': return resolve(called(value, c), c)
    case 'field':    return stateOf(value).f(c.at.x, c.at.z)
    case 'param':    { const s = stateOf(value), v = c.p[s.name]; return typeof v === 'number' ? v * s.factor : v }
    case 'live':     return called(stateOf(value).lambda, c)
    default:         return value
  }
}
// #endregion

// ---------------------------------------------------------------- frames (4 x 4 matrices, column by column)

export const identity = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
export function multiply(a, b) {
  const m = new Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    m[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]
  return m
}
export const point = (m, [x, y, z]) => [m[0]*x + m[4]*y + m[8]*z + m[12], m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14]]
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + (a.length > 2 ? a[2]*b[2] : 0)          // two numbers or three, as with unit
// A frame at p whose y axis points along up, and whose z axis points as near to front as it can.
export function frame(p, up = [0, 1, 0], front = [0, 0, 1]) {
  const y = unit(up)
  let z = front.map((v, i) => v - y[i] * dot(front, y))
  if (Math.hypot(...z) < 1e-4) z = Math.abs(y[0]) > .9 ? cross(y, [0, 1, 0]) : cross([1, 0, 0], y)
  z = unit(z)
  const x = cross(y, z)
  return [...x, 0, ...y, 0, ...z, 0, ...p, 1]
}
// #region compose
// Turn about the parent's up axis, then tilt forwards, then roll, then scale.
export function compose(at, turn, tilt, roll, lift, push, size) {
  const ct = Math.cos(turn * TURN), st = Math.sin(turn * TURN), ci = Math.cos(tilt * TURN), si = Math.sin(tilt * TURN), cr = Math.cos(roll * TURN), sr = Math.sin(roll * TURN)
  const [sx, sy, sz] = typeof size === 'number' ? [size, size, size] : size
  const spin = [
    (ct*cr + st*si*sr) * sx, ci*sr * sx, (ct*si*sr - st*cr) * sx, 0,
    (st*si*cr - ct*sr) * sy, ci*cr * sy, (st*sr + ct*si*cr) * sy, 0,
    st*ci * sz, -si * sz, ct*ci * sz, 0,
    push * st, lift, push * ct, 1]
  return multiply(at, spin)
}
// #endregion

// ---------------------------------------------------------------- arrangements

const flat = (x, z, turn = 0) => ({ m: compose([1,0,0,0, 0,1,0,0, 0,0,1,0, x,0,z,1], turn, 0, 0, 0, 0, 1), ground: true })
const count = (n, c) => typeof n === 'number' ? Math.max(0, Math.round(n)) : Math.max(0, Math.round(resolve(n, c)))
// The context for spot number k of an arrangement that repeats another one. Its random numbers have names of their own, so no two groups draw the same ones.
const group = (c, k) => { let draw; return { __proto__: c, stream: name => c.stream(`${k}.${name}`), get rng() { return draw ??= this.stream('count') } } }
const arrangement = api('arrangement', {
  start: (label, frames, refs = [], roams = null) => ({ label, frames, refs, roams }),      // roams: its spots come and go, see tiles.js
  methods: {
    thin:   (s, keep) => ({ frames: c => s.frames(c).map((f, i) => ({ id: i, ...f })).filter((_, i) => c.stream('thin' + i)() < resolve(keep, c)) }),          // whoever is left keeps its number, and so its random numbers
    jitter: (s, reach) => ({ frames: c => s.frames(c).map((f, i) => { const r = c.stream('jitter' + i); return { ...f, m: multiply(f.m, compose(identity(), r(-1, 1) * reach * 60, 0, 0, 0, r(reach), 1)) } }) }),
    each:   (s, inner) => ({ refs: [...s.refs, ...stateOf(inner).refs], frames: c => s.frames(c).flatMap((f, k) => stateOf(inner).frames(group(c, k)).map((g, j) => ({ ...f, ...g, id: j ? `${k}.${j}` : k, m: multiply(f.m, g.m) }))) }),
    lean:   (s, land, share = 1) => ({ frames: c => s.frames(c).map(f => ({ ...f, lean: [land, share] })) }),
    move:   (s, x, y, z) => ({ frames: c => s.frames(c).map(f => ({ ...f, m: multiply([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1], f.m) })) }),
  },
  docs: { $: 'A list of spots for copies', thin: 'Keep only this share of the spots', jitter: 'Nudge every spot a little', each: 'Repeat another arrangement at every spot', move: 'Shift the whole arrangement: sideways, up, forwards', lean: 'Tilt every spot the way the ground faces there' },
})

// #region ring
export const ring = asks('ring', { radius: 3, arc: 360, from: 0 }, (n, { radius, arc, from }) =>
  arrangement('ring', c => {
    const k = count(n, c), r = resolve(radius, c), step = arc === 360 ? 360 / k : arc / Math.max(1, k - 1)
    return Array.from({ length: k }, (_, i) => {
      const turn = from + i * step
      return flat(r * Math.sin(turn * TURN), r * Math.cos(turn * TURN), turn)
    })
  }))
// #endregion

// With a length, copies share it evenly. With a gap, each copy stands that far from the last.
export const line = asks('line', { length: 8, gap: 0, along: 'x' }, (n, { length, gap, along }) =>
  arrangement('line', c => {
    const k = count(n, c), l = resolve(length, c)
    return Array.from({ length: k }, (_, i) => {
      const d = gap ? i * gap : k > 1 ? l * (i / (k - 1) - .5) : 0
      return along === 'x' ? flat(d, 0) : flat(0, d)
    })
  }))

export const grid = asks('grid', { gap: 1 }, (columns, rows, { gap }) =>
  arrangement('grid', c => {
    const a = count(columns, c), b = count(rows ?? columns, c)
    return Array.from({ length: a * b }, (_, i) => flat((i % a - (a - 1) / 2) * gap, (Math.floor(i / a) - (b - 1) / 2) * gap))
  }))

// #region scatter
// Throw darts at a disc. A dart that lands too near an earlier one is thrown again.
// With side, only the darts inside a square of that size count.
export const scatter = asks('scatter', { radius: 6, inner: 0, apart: 0, side: 0 }, (n, { radius, inner, apart, side }) =>
  arrangement('scatter', c => {
    const spots = [], k = count(n, c), R = side ? side * .7071 : resolve(radius, c)
    for (let i = 0; i < k; i++) {
      const rng = c.stream('scatter' + i)
      for (let tries = 0; tries < 12; tries++) {
        const r = Math.sqrt(rng(inner * inner, R * R)), a = rng(2 * Math.PI)
        const x = r * Math.cos(a), z = r * Math.sin(a)
        if (side && Math.max(Math.abs(x), Math.abs(z)) > side / 2) continue
        if (apart && spots.some(p => Math.hypot(p.x - x, p.z - z) < apart)) continue
        spots.push({ x, z, turn: rng(360) })
        break
      }
    }
    return spots.map(p => flat(p.x, p.z, p.turn))
  }))
// #endregion

// Each copy turns 137.5 degrees from the last, a little further out. This is how sunflower seeds are packed.
export const spiral = asks('spiral', { radius: 2, turn: 137.508, tilt: 0 }, (n, { radius, turn, tilt }) =>
  arrangement('spiral', c => {
    const k = count(n, c)
    return Array.from({ length: k }, (_, i) => {
      const t = Math.sqrt((i + .5) / k), a = i * turn, r = resolve(radius, c) * t
      const f = flat(r * Math.sin(a * TURN), r * Math.cos(a * TURN), a)
      return { m: multiply(f.m, compose(identity(), 0, tilt * t, 0, 0, 0, 1)), ground: !tilt }
    })
  }))

// Along the parent's own spine: leaves up a stem, or ribs along a beam.
export const climb = asks('climb', { from: 0.1, to: 1, turn: 137.508, sides: 1 }, (n, { from, to, turn, sides }) =>
  arrangement('climb', c => {
    const k = count(n, c), straight = u => ({ p: [0, u, 0], d: [0, 1, 0], x: [1, 0, 0] })
    return Array.from({ length: k * sides }, (_, j) => {
      const i = Math.floor(j / sides), u = k > 1 ? mix(from, to, i / (k - 1)) : to
      const spot = () => { const { p, d, x } = (c.host?.spine ?? straight)(u); return multiply(frame(p, d, cross(x, d)), compose(identity(), i * turn + j % sides * 360 / sides, 0, 0, 0, 0, 1)) }
      return { m: spot(), u, pose: c.host?.moves ? spot : undefined }          // on a line that moves, the spots move along
    })
  }))
export const tip = asks('tip', { spread: 0 }, (n, { spread }) =>
  arrangement('tip', c => {
    const { p, d, x } = c.host?.spine?.(1) ?? { p: [0, 1, 0], d: [0, 1, 0], x: [1, 0, 0] }, k = count(n ?? 1, c)
    return Array.from({ length: k }, (_, i) => ({ m: multiply(frame(p, d, cross(x, d)), compose(identity(), i * 360 / k, resolve(spread, c), 0, 0, 0, 1)), u: 1 }))
  }))
export const points = list => noted(arrangement('points', () => list.map(p => Array.isArray(p) ? p : [p.x, p.z, p.turn]).map(([x, z, turn = 0]) => flat(x, z, turn))), ['points', [list]])
// Spots with a height of their own, [x, y, z, turn]. They do not look for the ground: below a bridge that lies far away.
export const aloft = list => noted(arrangement('aloft', () => list.map(([x, y, z, turn = 0]) => ({ m: compose([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1], turn, 0, 0, 0, 0, 1) }))), ['aloft', [list]])
export const one = () => arrangement('one', () => [{ m: identity(), same: true }])

const lastOf = name => String(name).split('/').at(-1)          // 'islet/land' waits for whatever is called land
const holds = (s, name, deep = 6) => deep > 0 && s.emits.some(({ child }) => { const k = kindOf(child) === 'part' && stateOf(child); return k && (k.name === name || k.alias === name || holds(k, name, deep - 1)) })          // does it emit one of this name, further inside?
// #region over
// On the surface of another part. Triangles are drawn by area, so large faces get more copies.
// inside: true, and the surfaces of everything in it count as well, for a part that is made of several pieces.
export const over = asks('over', { face: 'up', grow: null, above: -Infinity, below: Infinity, inside: false }, (name, n, { face, grow, above, below, inside }) => {
  grow ??= face === 'down' ? 'down' : 'out'
  const origin = new Error().stack          // remember who asked, for the error message
  return arrangement('over', c => {
    const hosts = inside ? c.find(name, origin).flatMap(surfacesIn) : c.find(name, origin).filter(h => h.shape)
    const faces = hosts.flatMap((h, i) => surface(h, face, i)).filter(f => f.low >= above && f.low <= below)
    let total = 0
    const sums = faces.map(f => total += f.area)
    return Array.from({ length: faces.length ? count(n, c) : 0 }, (_, i) => {
      const rng = c.stream('over' + i), goal = rng(total), f = faces[sums.findIndex(s => s >= goal)]
      let u = rng(), v = rng()
      if (u + v > 1) { u = 1 - u; v = 1 - v }
      const p = [0, 1, 2].map(k => f.p[0][k] + u * (f.p[1][k] - f.p[0][k]) + v * (f.p[2][k] - f.p[0][k]))
      const up = grow === 'down' ? [0, -1, 0] : grow === 'up' ? [0, 1, 0] : f.normal
      return { m: multiply(frame(p, up), compose(identity(), rng(360), 0, 0, 0, 0, 1)), host: hosts[f.i], world: true }
    })
  }, [lastOf(name)])
})
// #endregion

// A copy and everything in it, as far as it has a surface.
const surfacesIn = node => { const all = []; walk(node, n => n.shape && all.push(n)); return all }
// A triangle on the surface of copy number i: its area, and the height of its first corner. Its corners p and its normal are worked out when somebody asks.
class Face {
  constructor(node, t, i, area, low) { this.node = node; this.t = t; this.i = i; this.area = area; this.low = low }
  get p() { const { position: q, index } = this.node.shape.mesh(); return [0, 1, 2].map(k => { const v = 3 * index[this.t + k]; return point(this.node.matrix, [q[v], q[v + 1], q[v + 2]]) }) }
  get normal() { const p = this.p, n = cross(p[1].map((v, k) => v - p[0][k]), p[2].map((v, k) => v - p[1][k])), l = Math.hypot(...n); return n.map(v => v / l) }
}
// Several lines often ask for the same surface, one after the other, so the last one is kept.
let lately = new WeakMap()
function surface(node, face, i) {
  const { position: q, index } = node.shape.mesh(), m = node.matrix, key = `${face} ${i} ${m.join()}`, kept = lately.get(node)
  if (kept?.key === key && kept.index === index) return kept.faces
  const n = q.length, w = new Float64Array(n), faces = []
  for (let k = 0; k < n; k += 3) for (let r = 0; r < 3; r++) w[k + r] = m[r] * q[k] + m[r + 4] * q[k + 1] + m[r + 8] * q[k + 2] + m[r + 12]
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * index[t], b = 3 * index[t + 1], c = 3 * index[t + 2]
    const ex = w[b] - w[a], ey = w[b + 1] - w[a + 1], ez = w[b + 2] - w[a + 2], fx = w[c] - w[b], fy = w[c + 1] - w[b + 1], fz = w[c + 2] - w[b + 2]
    const x = ey * fz - ez * fy, y = ez * fx - ex * fz, l = Math.hypot(x, y, ex * fy - ey * fx)
    if (l < 1e-9) continue
    const up = y / l
    if (face === 'up' ? up < .35 : face === 'down' ? up > -.35 : face === 'side' ? Math.abs(up) > .5 : false) continue
    faces.push(new Face(node, t, i, l / 2, w[a + 1]))
  }
  lately = new WeakMap([[node, { key, index, faces }]])
  return faces
}

// ---------------------------------------------------------------- shapes that change

// Does the mesh of this shape change while it is on the stage?
export const bends = shape => !!stateOf(shape)?.bends
// A shape with a live lambda. The stage works it out again for every picture, puts it into the paint of its copy, and asks for its mesh.
const molten = api('molten', { as: 'shape', start: node => ({ node, bends: true }), gives: {
  mesh: s => () => s.node.paint.shape.mesh(), spine: s => s.node.paint.shape.spine, detail: (s, self) => () => self, label: () => 'lump', plain: () => false, bounds: () => undefined, ahead: () => [],
} })

// Whoever sits on a skin that bends goes along with it. Which triangle is the nearest? From then on, the place on it stays the same.
function riding(host, m, emitter) {
  if (!host || !bends(host.shape)) return undefined
  const { mesh } = host.shape, { position: P, index } = mesh(), [x, y, z] = seen(host.matrix, m).slice(12), minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  let near = Infinity, own = null
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], d = (P[a] + P[b] + P[c] - 3 * x) ** 2 + (P[a + 1] + P[b + 1] + P[c + 1] - 3 * y) ** 2 + (P[a + 2] + P[b + 2] + P[c + 2] - 3 * z) ** 2
    if (d < near) { near = d; own = [a, b, c] }
  }
  const seat = () => { const { position: q } = mesh(), [a, b, c] = own.map(i => point(host.matrix, [q[i], q[i + 1], q[i + 2]])), e = minus(b, a), y = unit(cross(e, minus(c, a))), x = unit(e); return [...x, 0, ...y, 0, ...cross(x, y), 0, ...[0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3), 1] }
  const held = seen(seat(), m)
  return () => seen(emitter.matrix, multiply(seat(), held))
}
// A frame, as it is seen from another one.
export function seen(a, b) {
  const d = [b[12] - a[12], b[13] - a[13], b[14] - a[14]], m = identity()
  for (let r = 0; r < 3; r++) { const [x, y, z] = [a[4 * r], a[4 * r + 1], a[4 * r + 2]], l = x * x + y * y + z * z || 1; for (let c = 0; c < 4; c++) m[4 * c + r] = (c < 3 ? x * b[4 * c] + y * b[4 * c + 1] + z * b[4 * c + 2] : x * d[0] + y * d[1] + z * d[2]) / l }
  return m
}

// ---------------------------------------------------------------- parts

const SETTINGS = {
  shape: 'The surface to draw', size: 'Scale, as one number or as [x, y, z]', turn: 'Degrees around the up axis',
  tilt: 'Degrees of leaning forwards', roll: 'Degrees of leaning sideways', lift: 'Meters upwards', push: 'Meters forwards', follow: 'A point [x, y, z] to sit at, measured from the parent, or a whole frame, such as rail.frame(u)', line: 'A rail that its children can climb. A live one carries them along',
  tint: 'Color in the light', shade: 'Color in the shadow', fade: 'The color it fades into towards its far end', marks: "Marks on the surface: 'stone', 'bark', 'leaf', 'skin', 'cap', 'agate', 'opal', 'film', 'metal', 'iron', 'veil', 'mossy', 'crown', 'beam' or 'plain'",
  tone: "How its shadows are drawn when the scene is printed: 'dots', 'lines', 'rings', 'strokes', 'cross', 'specks', 'black' or 'white'", darker: 'How much darker it is printed, from -1 to 1',
  matter: "What it is made of, for pictures of true light: 'matte', 'leaf', 'metal', 'pane', 'glass', 'wax' or 'lacquer'. Usually its marks decide",
  grain: 'Scale of the marks on the surface', sway: 'How much the wind moves it', glow: 'How much light it gives off', reach: 'How far its light goes on what is around it, next to other lights: 1 is four meters. More than 1 is a fire, and flickers', wear: 'How much time has worked on metal: 0 is new, 1 is rusted, bleached and mossy', where: 'Keep the copy only when this is true',
  detail: 'The share of the triangles that is kept, from 0 to 1, for this part and all that it emits',
}
const setter = name => (s, value) => {
  if (value === undefined) fail('E120', `part('${s.name}').${name}() needs a value`, 'Pass a constant, a lambda, a field or a param.')
  return { set: { ...s.set, [name]: value } }
}

const noSpots = (s, where) => fail('E123', `the second value of part('${s.name}').emit() is a ${kindOf(where) === 'list' ? 'plain list' : kindOf(where)}, not an arrangement`, kindOf(where) === 'function' ? "Spots cannot read a slider. Let a lambda make the whole line: .emit(({ p }) => part('group').emit(tree, woods.years(p.years).trees))." : 'For example ring(9, { radius: 4 }), scatter(40) or points([[0, 0]]).')
// #region part
export const part = api('part', {
  start: name => ({ name, set: {}, emits: [], params: {}, fields: {}, state: null, acts: [], keeps: [], ons: {} }),
  methods: {
    ...Object.fromEntries(Object.keys(SETTINGS).map(name => [name, setter(name)])),
    emit: (s, child, where = one(), configure) => { if (kindOf(where) !== 'arrangement') noSpots(s, where); return { emits: [...s.emits, { child, where, configure }] } },
    as: (s, alias) => ({ alias }),
    params: (s, ...list) => ({ params: { ...s.params, ...Object.fromEntries(list.map(p => [p.name, p])) } }),
    fields: (s, list) => { for (const n of ['x', 'y', 'z']) if (n in list) fail('E116', `a field cannot be called '${n}'`, `at.${n} is where a copy stands, so nobody could read this field. Give it another name.`); return { fields: { ...s.fields, ...list } } },
    limit: (s, levels) => ({ limit: levels }),
    without: (s, ...numbers) => ({ skips: [...s.skips ?? [], ...numbers] }),
    printed: asks('printed', { tone: null, darker: 0 }, (s, how) => ({ printed: { ...s.printed, ...how } })),
    edit: (s, name, change) => ({ emits: s.emits.map(e => ({ ...e, child: rename(e.child, name, change) })) }),
    state: (s, values) => ({ state: { ...s.state, ...values } }),
    remember: (s, ...names) => { for (const n of names) if (n !== 'at' && !(n in (s.state ?? {}))) fail('E117', `part('${s.name}').remember('${n}'), but its state has no '${n}'`, `Give it a start first: .state({ ${n}: … }).`); return { remembers: [...(s.remembers ?? []), ...names] } },
    act: (s, ...behaviors) => ({ acts: [...s.acts, ...behaviors.map((b, i) => acting(s, b, i ? behaviors[i - 1] : null))] }),
    keep: (s, ...rules) => ({ keeps: [...s.keeps, ...rules] }),
    on: (s, event, lambda) => ({ ons: { ...s.ons, [event]: lambda } }),
    voice: (s, ...what) => ({ voices: { ...s.voices, ...spoken(s, ...what) } }),
  },
  gives: { name: s => s.name },
  docs: {
    $: 'A thing in the world, which can emit other things', ...SETTINGS,
    emit: 'Place copies of another part inside this one', as: 'A name for these copies, so that others can refer to them',
    params: 'Sliders that this part and its children can read', fields: 'Fields that lambdas can read as at.name',
    printed: 'How this whole thing is printed, with everything in it, whatever its pieces say. Options: tone, and darker from -1 to 1',
    limit: 'How many levels deep a part may emit itself', without: 'Leave out the copies with these numbers. All others stay as they are', edit: 'Change a nested part from outside, by name',
    state: 'Values each copy keeps while the world runs', remember: 'Names of values in the state that are kept when the tile of the copy is forgotten. The name at keeps its position', act: 'A lambda that runs at every step and can return a force, or a circuit',
    keep: 'A lambda that runs after each step and returns the position it allows',
    on: 'A lambda that runs when something happens, such as a click',
    voice: 'What one hears of it. With a sound alone, it sounds all the time, or every so many seconds. With a word before it, it sounds when this copy sends this signal, or on tread (a foot comes down) and on hit (somebody clicks on it). A lambda can choose the sound for each copy',
  },
})
// #endregion

// What .voice() takes: a sound, or a word and a sound, or a word and a lambda that returns one for each copy. every: say it now and then, after about so many seconds.
function spoken(s, word, thing, how) {
  if (typeof word !== 'string') { how = thing; thing = word; word = how?.every ? 'now and then' : 'always' }
  if (kindOf(thing) !== 'sound' && typeof thing !== 'function') fail('E118', `part('${s.name}').voice() takes a sound, not a ${kindOf(thing)}`, "For example .voice(voices.brook()), or .voice('call', voices.call({ long: 0.3 })).")
  known('voice', how ?? {}, ['every']); return { [word]: { sound: thing, every: how?.every ?? null } }
}

// What .act() takes: a lambda, or a circuit, which gives one. An animal has one circuit, because two of them would each want the whole speed.
function acting(s, b, before) {
  const act = kindOf(b) === 'circuit' ? b.act : b
  if (typeof act !== 'function') fail('E270', `part('${s.name}').act() takes a lambda or a circuit, not a ${kindOf(b)}`, 'For example .act(wander(1)), or .act(circuit().wants(…)).')
  if (act.circuit && (s.acts.some(a => a.circuit) || kindOf(before) === 'circuit')) fail('E271', `part('${s.name}') has a circuit already`, 'Add the two before you pass them: .act(one.plus(other)).')
  return act
}

function rename(child, name, change) {
  if (kindOf(child) !== 'part') return child
  const s = stateOf(child)
  return s.name === name || s.alias === name ? change(child) : child.edit(name, change)
}

export const fragment = name => {
  if (typeof name !== 'string') fail('E143', 'fragment() takes a name', "Write fragment('name').method('key', (self, …) => …).")
  const make = s => ({
    [STATE]: s, [KIND]: 'fragment',
    for: kind => make({ ...s, target: kind }),
    method: (key, fn) => { const f = { ...s, target: s.target ?? 'part', methods: { ...s.methods, [key]: fn } }; extensions[f.target] = [...(extensions[f.target] ?? []).filter(e => e.name !== name), f]; return make(f) },
  })
  return make({ name, methods: {} })
}
// Choose one of several values for each copy.
export const pick = (...options) => ({ rng }) => rng.pick(options)
// Build a few versions of something once, then give each copy one of them.
export const variety = (n, build) => { const made = Array.from({ length: n }, (_, i) => build(i)); return ({ rng }) => rng.pick(made) }

// Turn a frame so that its up is the way the ground faces.
function leaning(m, [land, share]) {
  const x = m[12], z = m[14], up = kindOf(land) === 'ground' ? land.facing(x, z) : (f => { const e = .05; return [(f(x - e, z) - f(x + e, z)) / (2 * e), 1, (f(x, z - e) - f(x, z + e)) / (2 * e)] })(reader(kindOf(land) === 'terrain' ? land.height : land))
  return frame([x, m[13], z], [up[0] * share, up[1], up[2] * share], [m[8], m[9], m[10]])
}

// ---------------------------------------------------------------- compile

const NOWHERE = { at: { x: 99, y: 0, z: 99 }, on: false }
// Reading tile.i outside of a tile gets an answer.
export const NO_TILE = new Proxy({}, { get(_, name) { if (typeof name === 'symbol') return undefined; fail('E115', `a lambda reads tile.${name}, but its part is not in a tile`, 'Emit the part with tiles({ side: 16, near: 40 }), or put it into a part that is emitted so.') } })
export const tileOf = c => c?.tile && c.tile !== NO_TILE ? c.tile : null
const DEFAULTS = { turn: 0, tilt: 0, roll: 0, lift: 0, push: 0, size: 1, follow: null }

// first: how many milliseconds each line with tiles may spend at the start. What is left over is made while the world runs.
// only: a set of names. Lines that cannot lead to a copy with one of these names are left out. The others make the same copies as always, because random numbers belong to addresses.
export function compile(root, { seed: seedNumber = 1, ground = null, habitat = {}, values = {}, budget = 60000, first = Infinity, only = null } = {}) {
  const params = collect(root), current = {}; instant.t = 0
  for (const name in params) current[name] = values[name] ?? stateOf(params[name]).value

  const sites = new Map()       // one entry per .emit() line: what it reads, and its copies
  const named = new Map()       // alias -> placed copies
  let total = 0, site = null
  const top = { reads: new Set(), refs: new Set(), live: new Set() }          // what the root itself reads. It has no line that could run again

  const p = new Proxy(current, { get(_, name) {
    if (typeof name === 'symbol') return undefined
    if (!(name in current)) fail('E113', `a lambda reads p.${name}, but no param has that name`, Object.keys(current).length ? suggest(name, Object.keys(current), 'p.') : `Give it to a part with .params(param('${name}')). It has to be a part that is there from the beginning, not one that a lambda makes.`)
    site?.reads.add(name)
    return current[name]
  } })
  const height = ground ? reader(ground) : null

  // #region context
  // What a lambda receives. Everything in it is about one copy. Its place and its random numbers are made when somebody reads them.
  class Context {
    constructor(path, i, n, m, up, fields, state) {
      Object.assign(this, state)                     // level, u, wide, hand, clock, dice, tile, piece and the name of the part
      this.piece ??= up?.piece ?? null
      this.life ??= up?.life ?? null                 // what a forest knows about the tree that this copy belongs to
      this.i = i; this.n = n; this.up = up; this.host = null; this.t = 0
      this.path = path; this.m = m; this.known = fields; this.key = ''; this.place = this.draw = null
    }
    get k() { return this.n > 1 ? this.i / (this.n - 1) : 0 }
    get walked() { return instant.walked }
    get hour() { const c = this.clock; return c ? ((this.t / 60 / c.minutes + c.at) % 1 + 1) % 1 : 0 }          // the hand of a landmark's clock: from 0 to 1 in one round
    get at() { return this.place ??= placeOf(this.m, this.known, () => `part('${this.name}').${this.key}()`, this.life) }
    get rng() { if (!this.draw) { const address = `${seedNumber}${this.dice ?? this.path}:${this.key}`; this.draw = lazy(() => random(address)) } return this.draw }
    get find() { return (name, origin, who = 'find') => { site?.refs.add(lastOf(name)); return find(name, origin, who, this.path) } }          // whoever looks for others depends on them
    set setting(name) { this.key = name; this.draw = null }
  }
  Object.assign(Context.prototype, { [COPY]: true, p, noise: either, pointer: NOWHERE, near: () => [] })        // nobody is near before the world runs
  // #endregion

  const placeOf = (m, fields, who, life) => new Proxy({ x: m[12], y: m[13], z: m[14] }, { get(at, name) {
    if (name in at || typeof name === 'symbol') return at[name]
    const f = fields[name] ?? habitat[name]
    if (f === undefined) fail('E112', `${typeof who === 'function' ? who() : who} reads at.${name}, but no field has that name`, suggest(name, ['x', 'y', 'z', ...Object.keys(fields), ...Object.keys(habitat)], 'at.'))
    return reader(f)(at.x, at.z, at.y, life)          // most fields need x and z only. Light also depends on the height, and a tree does not count its own crown
  } })

  // #region find
  // Everybody with this name who stands there already.
  // With a longer name, such as 'islet/land', the search begins at the nearest islet around the one who asks, and only what is in it counts. from is the address of that one.
  const find = (name, origin, who = 'over', from = '') => {
    if (typeof name === 'string' && name.includes('/')) {
      const [first, ...rest] = name.split('/'), inside = (n, group) => n.path.startsWith(group.path + '/')
      let group = null
      for (const n of named.get(first) ?? []) if (`${from}/`.startsWith(n.path + '/') && n.path.length > (group?.path.length ?? 0)) group = n
      if (!group) throw Object.assign(new Hint('E134', `${who}('${name}') looks for '${first}' around ${from}, and there is none`, `The first name is a part that this line stands in. These are ${from.split('/').slice(1).map(w => w.replace(/[#~].*/, '')).join(', ')}.`), { origin })
      return rest.reduce((groups, word) => find(word, origin, who).filter(n => groups.some(g => inside(n, g))), [group])
    }
    if (named.has(name)) return named.get(name)
    const near = nearest(name, [...named.keys()])
    throw Object.assign(new Hint('E134', `${who}('${name}') matches no part`, near ? `Did you mean '${near}'?` : `The parts placed so far are ${[...named.keys()].join(', ')}.`), { origin })
  }
  // #endregion

  // #region expand
  // Place one copy, then everything that it emits.
  function expand(s, m, path, i, n, up, scope, extra = {}) {
    if (!s.quiet && ++total > budget) fail('E150', `this description makes more than ${budget} copies`, 'Lower a count, or give a part that emits itself a .limit().')          // quiet: a group that the library adds for itself
    const level = extra.level ?? 0, fields = Object.keys(s.fields).length ? { ...scope, ...s.fields } : scope
    const c = new Context(path, i, n, m, up?.context ?? null, fields, { level, u: extra.u, wide: extra.wide, hand: extra.hand ?? up?.context.hand ?? 0, clock: s.clock ?? up?.context.clock ?? null, dice: extra.dice, tile: extra.tile ?? up?.context.tile ?? NO_TILE, piece: extra.piece, life: extra.life, name: s.name })
    if (s.state || s.acts.length) c.self = { at: { x: m[12], y: m[13], z: m[14] }, velocity: { x: 0, y: 0, z: 0 }, ...s.state }          // before the world runs, a live setting reads the state at the start
    // A live setting is asked again for every picture, so nobody has to run this line again when a slider that it reads moves.
    const read = name => { c.setting = name; const here = site; if (kindOf(s.set[name]) === 'live') site = null; const value = resolve(s.set[name], c); site = here; return value }
    if (s.skips?.includes(i) || 'where' in s.set && !read('where')) { if (!s.quiet) total--; return null }

    const node = { name: s.name, alias: s.alias ?? s.name, i, path, up, from: m, u: extra.u ?? 0, context: c, part: s, lines: [], live: [], move: {}, paint: {}, base: extra.base ?? null, pose: extra.pose ?? null, key: extra.key }
    node.keep = (up?.keep ?? 1) * ('detail' in s.set ? read('detail') : 1)          // the share of the triangles that is kept
    for (const name in s.set) {
      if (name === 'where' || name === 'detail') continue
      if (kindOf(s.set[name]) === 'live') node.live.push(name)
      const value = read(name)
      if (name === 'shape' && node.live.includes('shape')) { node.paint.shape = value; node.shape = molten(node); continue }
      if (name === 'shape') node.shape = node.keep < 1 && value ? value.detail(node.keep) : value; else (name in DEFAULTS ? node.move : node.paint)[name] = value
    }
    if (node.paint.wear === undefined && up?.paint.wear !== undefined) node.paint.wear = up.paint.wear          // who says nothing about it is as worn as what carries it
    if (node.paint.matter === undefined && up?.paint.matter !== undefined) node.paint.matter = up.paint.matter        // and made of the same, for pictures of true light (trace.js)
    // .tone() speaks about one surface, and .printed() about a whole thing. Whoever stands further outside has the last word.
    if (node.paint.tone !== undefined && !s.set.shape) fail('E122', `part('${s.name}') has no surface of its own, so .tone() says nothing`, `For everything in it, write .printed({ tone: '${node.paint.tone}' }).`)
    node.wish = s.printed ? { tone: up?.wish?.tone ?? s.printed.tone, darker: (up?.wish?.darker ?? 0) + s.printed.darker } : up?.wish
    c.wear = node.paint.wear ?? .5
    node.matrix = settle(node)
    node.site = site === top ? null : site
    c.host = { get spine() { return node.paint.line?.spine ?? node.shape?.spine }, shape: node.shape, moves: node.live.includes('line'), get matrix() { return node.matrix }, floor: (x, z) => height ? height(x, z) : node.base ?? 0, read: (x, y, z, who) => placeOf([, , , , , , , , , , , , x, y, z], fields, who, c.life) }
    remember(node)
    emitAll(s, node, c, fields, level, extra.later)
    return node
  }
  // #endregion

  // A module lies with its plug where it is emitted: its seat is the frame of the plug, taken back.
  const settle = node => {
    const { turn = 0, tilt = 0, roll = 0, lift = 0, push = 0, size = 1, follow = null } = node.move, { seat } = node.part
    const m = compose(follow ? multiply(node.from, follow.length === 16 ? follow : [1,0,0,0, 0,1,0,0, 0,0,1,0, ...follow, 1]) : node.from, turn, tilt, roll, lift, push, size)
    return seat ? multiply(m, seat) : m
  }
  const remember = node => { list(node.alias, node); if (node.name !== node.alias) list(node.name, node) }
  const announce = line => { for (const name of line.names) if (!named.has(name)) named.set(name, []) }          // a line may put down nobody. Its name is known all the same, and over() finds an empty list
  const list = (key, node) => { const all = named.get(key); if (all) all.push(node); else named.set(key, [node]) }

  function emitAll(s, node, c, fields, level, later) {
    const seen = {}
    // Work out which part a line emits. A lambda may read sliders here, and those reads belong to the line.
    const childOf = (e, j) => {
      let child = typeof e.child === 'string' ? ancestor(node, e.child) : e.child
      if (kindOf(child) === 'function') { c.setting = 'child' + j; child = called(child, c) }
      if (kindOf(child) === 'asset') child = child()          // it stands for the part that it gives (kits.js)
      if (kindOf(child) !== 'part') fail('E121', `part('${s.name}').emit() takes a part, not a ${kindOf(child)}`, 'Pass part(…), a function that returns one, or the name of a part above.')
      return stateOf(e.configure ? e.configure(child, c) : child)
    }
    const jobs = s.emits.map((e, j) => {
      const outer = site, probe = site = { reads: new Set(), refs: new Set() }, cs = childOf(e, j), alias = cs.alias ?? cs.name
      site = outer
      seen[alias] = (seen[alias] ?? 0) + 1
      return { e, j, cs, reads: probe.reads, asks: probe.refs, again: () => childOf(e, j), own: typeof e.child === 'string', alias, key: alias + (seen[alias] > 1 ? '~' + seen[alias] : ''), refs: stateOf(e.where)?.refs ?? [] }
    })
    node.lines = inOrder(only ? needed(jobs, only) : jobs, s.name).filter(job => !job.own || level + 1 <= resolve(job.cs.limit ?? 5, c)).map(job => {
      const id = node.path.replace(/#\d+/g, '') + '/' + job.key
      if (!sites.has(id)) sites.set(id, { id, name: job.key, up: site?.id ?? null, reads: new Set(), refs: new Set(job.refs), makes: stateOf(job.e.where)?.makes ?? [], copies: 0, live: new Set() })
      job.reads.forEach(name => sites.get(id).reads.add(name)); job.asks.forEach(name => sites.get(id).refs.add(name))
      return {
        site: sites.get(id), nth: job.j, kids: [], get names() { return [job.alias, job.cs.name] },
        // A lambda may give another part now. Has it still the name of the first one? The name belongs to the addresses of all copies.
        look() { const outer = site; site = this.site; job.cs = job.again(); site = outer; this.looked = true; return (job.cs.alias ?? job.cs.name) === job.alias },
        run(slowly) { if (this.ran && !this.looked) this.look(); this.ran = true; this.looked = false; if (!watch.clock) return runLine(this, job, slowly); const was = lap('line ' + job.key); try { return runLine(this, job, slowly) } finally { lap(was) } },
      }
    })
    if (later) node.todo = [...node.lines]; else for (const l of node.lines) l.run()

    // #region line
    // Run one .emit() line: ask the arrangement for spots, and put a copy at each.
    // slowly: only ask for the spots, and give back the work of placing each copy, to be done bit by bit.
    function runLine(line, job, slowly) {
      const outer = site, arrangement = stateOf(job.e.where)
      site = line.site
      announce(line)
      const stream = key => random(`${seedNumber}${node.path}/${job.key}:${key}`)
      // A part that names itself means this copy only. A plant or a machine that names one of its pieces means its own pieces.
      const own = (name, origin, who) => {
        if (name === node.name || name === node.alias) return [node]
        const makers = (node.lines ?? []).filter(l => l !== line && l.site?.makes.length), mine = makers.flatMap(l => l.kids).filter(k => k.alias === name || k.name === name)
        if (mine.length || makers.some(l => l.site.makes.includes(name))) return mine
        if (node.part.sockets) { const inside = []; for (const l of node.lines ?? []) if (l !== line) l.kids.forEach(k => walk(k, n => (n.alias === name || n.name === name) && inside.push(n))); if (inside.length) return inside }
        site?.refs.add(lastOf(name))
        try { return find(name, origin, who, node.path) } catch (e) {
          // The lines are sorted by their own names only. Is there one of this name inside of a line that has not run yet?
          const later = e.code === 'E134' && jobs.find(j => j !== job && holds(j.cs, name)); if (later) e.hint = `There is one inside of '${later.alias}'. So the line with '${later.alias}' has to stand above this one.`
          throw e
        }
      }
      const here = more => { let draw; return Object.assign({ __proto__: c, find: own, stream, world: seedNumber, get rng() { return draw ??= this.stream('count') } }, more) }, ask = more => arrangement.frames(here(more))
      const made = []
      const put = (f, i, n, more) => {
        let m = f.world ? f.m : multiply(node.matrix, f.m), base = f.same && !node.shape ? node.base : null
        // A part without a shape is a group, and the copies in a group follow the ground.
        if (height && f.ground && node.base !== null && !node.shape) {
          base = height(m[12], m[14])
          m[13] += base - node.base
        }
        if (f.lean) m = leaning(m, f.lean)
        const deeper = f.level ?? (job.own ? level + 1 : job.cs.limit ? 0 : level)
        // A spot may bring its own part (part), and sit on the copy that an earlier spot received (on). Grown plants use both.
        const kid = made[i] = expand(f.part ? stateOf(f.part) : job.cs, m, `${node.path}/${job.key}#${f.id ?? i}`, f.i ?? i, f.n ?? n, f.host ?? made[f.on] ?? node, fields, { level: deeper, u: f.u, wide: f.wide, hand: f.hand, dice: f.alike === undefined ? undefined : `${node.path}/${job.key}#${f.alike}`, piece: f.piece, life: f.life, pose: f.pose ?? riding(f.host, m, node), key: f.key, base, ...more })          // on a skin that bends, a copy rides along
        if (kid) kid.line = line
        return kid
      }
      if (arrangement.roams) {
        if (tileOf(c)) fail('E136', `part('${s.name}') emits tiles() inside a tile`, 'Emit both from the same part, each with its own distance.')
        line.kids = roam(line, arrangement.roams, `${node.path}/${job.key}`, here, ask, put)
      } else {
        const frames = ask()
        if (slowly && job.cs.emits.length) {
          site = outer; line.kids = []
          return frames.map((f, i) => ({ run() { const before = site; site = line.site; const kid = put(f, i, frames.length); if (kid) { line.kids.push(kid); site.copies++; if (site.makes.length && !site.makes.includes(kid.name)) site.makes = [...site.makes, kid.name]; kid.live.forEach(name => site.live.add(name)) } site = before } }))
        }
        line.kids = frames.map((f, i) => put(f, i, frames.length)).filter(Boolean)
      }
      site.copies += line.kids.length
      if (site.makes.length) site.makes = [...new Set([...site.makes, ...line.kids.map(k => k.name)])]
      for (const kid of line.kids) kid.live.forEach(name => site.live.add(name))
      site = outer
    }
    // #endregion
  }

  // #region roam
  // An arrangement whose spots come and go. It is asked for one tile at a time, always in the same way,
  // so that a tile gets the same random numbers whenever it is made. At first, every tile that is wanted is made.
  const roaming = new Set()
  function roam(line, roams, path, here, ask, put) {
    roaming.add(line)
    Object.assign(line, { roams, tiles: new Map(), eye: t => roams.eye(here({ t })) })
    line.make = (tile, later) => {
      const outer = site, key = `${tile.i},${tile.j}`
      site = line.site
      const stream = name => random(`${seedNumber}${path}#${key}:${name}`)
      const kids = ask({ tile, stream }).map((f, k) => put({ ...f, id: k ? `${key}.${k}` : key }, 0, 1, { tile, later })).filter(Boolean)
      site = outer
      return { tile, kids }
    }
    const start = performance.now()
    for (const tile of roams.wanted(...line.eye(0))) { if (roams.before && !roams.before(tile)) continue; line.tiles.set(`${tile.i},${tile.j}`, line.make(tile)); if (performance.now() - start > first) break }
    return [...line.tiles.values()].flatMap(made => made.kids)
  }
  // #endregion

  function ancestor(node, name) {
    for (let a = node; a; a = a.up) if (a.name === name || a.alias === name) return part.from(a.part)
    fail('E133', `.emit('${name}') names no part above this one`, 'A string emits an ancestor again, for a part that repeats itself.')
  }

  const rootState = stateOf(root)
  const grow = () => {
    site = top; let all
    try { all = expand(rootState, identity(), '/' + rootState.name, 0, 1, null, {}, { base: 0 }) } catch (e) {
      if (/call stack|too much recursion/.test(e.message)) fail('E150', 'this description does not end: a part in it emits itself again and again', "Emit it by its name, .emit('branch', …), and say with .limit(5) how often.")
      throw e
    }
    site = null; return all
  }
  let tree = grow()
  const counted = total

  // #region update
  // Move some sliders. Lines that did not read them keep their copies.
  // Everybody is called up again, in the order of a new build. So a line that looks for others finds exactly those whom it would find in a new build,
  // and it runs again if one of them has changed: others holds their names.
  function update(changes) {
    const names = Object.keys(changes).filter(name => current[name] !== changes[name])
    Object.assign(current, changes)
    const stale = new Set(dirty([...sites.values()], names)), others = new Set()
    let anew = !tree || names.some(name => top.reads.has(name))
    total = 0
    named.clear()
    const forget = node => { others.add(node.name).add(node.alias); node.lines.forEach(l => { roaming.delete(l); if (l.site) l.site.copies -= l.kids.length; l.kids.forEach(forget) }) }
    const misses = line => [...line.site.refs].some(name => others.has(name))
    const visit = node => {
      remember(node)
      for (const line of node.lines) {
        if (anew) return
        if (!line.site) { line.kids.forEach(visit); continue }
        if (!stale.has(line.site) && !misses(line)) {
          announce(line); line.kids.forEach(visit)
          if (misses(line)) anew = true          // one of its copies has looked for something inside of another one
          continue
        }
        stale.add(line.site)
        if (line.ran && !line.look()) { anew = true; return }
        line.kids.forEach(forget)
        line.site.copies -= line.kids.length
        line.run()
        for (const kid of line.kids) walk(kid, n => others.add(n.name).add(n.alias))
      }
    }
    if (!anew) visit(tree)
    if (anew) {          // the root has changed, or a line emits a part with another name now, and then other copies have other addresses
      const guests = tree?.lines.find(l => l.spawned)
      total = 0; sites.clear(); named.clear(); roaming.clear(); tree = grow()
      if (!tree) return { rebuilt: 0, total: 0, stale: [] }
      for (const s of sites.values()) stale.add(s)
      if (guests) { tree.lines.push(guests); guests.kids.forEach(kid => walk(kid, remember)) }
    }
    const rebuilt = total
    total = 0
    walk(tree, n => { if (!n.part.quiet) total++ })
    return { rebuilt, total, stale: [...new Set([...stale].map(s => s.name))] }
  }
  // #endregion

  // Add a part to the running world, or take copies out of it, with everything that they emitted.
  let born = 0
  function spawn(child, m, id = born++) {
    const s = stateOf(child)
    const node = expand(s, m, `/${rootState.name}/${s.alias ?? s.name}+${id}`, 0, 1, tree, {}, {})
    if (!node) return null
    node.line = tree.lines.find(l => l.spawned) ?? tree.lines[tree.lines.push({ spawned: true, site: null, kids: [], run() {} }) - 1]
    node.line.kids.push(node)
    return node
  }
  // The answer undoes it: everybody is back, and at the same place in every list.
  function remove(...nodes) {
    const gone = new Set(), names = new Set(), undo = []
    for (const node of nodes) {
      const { line } = node, at = line?.kids.indexOf(node) ?? -1
      if (at >= 0) { line.kids.splice(at, 1); undo.push(() => line.kids.splice(at, 0, node)) }
      walk(node, n => { gone.add(n); names.add(n.name).add(n.alias); if (n.site) n.site.copies--; n.lines.forEach(l => roaming.delete(l)) })
    }
    for (const name of names) { const list = named.get(name) ?? [], was = list.slice(); let kept = 0; for (const n of list) if (!gone.has(n)) list[kept++] = n; list.length = kept; undo.push(() => was.forEach((n, i) => { list[i] = n })) }
    total -= gone.size
    return () => { undo.reverse().forEach(f => f()); total += gone.size; for (const n of gone) if (n.site) n.site.copies++ }
  }
  // Bring back a copy that was taken out, as it was, with everything on it.
  function adopt(node) {
    node.line.kids.push(node)
    walk(node, n => { remember(n); if (n.site) n.site.copies++; total++ })
  }

  return {
    params, values: current, p, spawn, remove, adopt, roaming, get sites() { return [...sites.values()] }, update, settle,
    get tree() { return tree }, get total() { return total || counted },
    each: visit => walk(tree, visit),
    find: name => named.get(name) ?? [],
    count: name => (named.get(name) ?? []).length,
    dirty: names => dirty([...sites.values()], names).map(s => s.name),
  }
}
export function walk(node, visit) { visit(node); for (const line of node.lines) for (const kid of line.kids) walk(kid, visit) }
const lazy = make => { let r; const get = () => r ??= make(); const f = (...a) => get()(...a); f.int = (...a) => get().int(...a); f.pick = l => get().pick(l); f.chance = q => get().chance(q); return f }

// Which lines can lead to a copy with one of these names? A lambda may emit anything, so its line is always needed, and so is every line that a needed one stands on.
function needed(jobs, names) {
  const brings = where => !!stateOf(where)?.makes?.length          // grown plants, machines and legs: their spots bring parts of their own
  const leads = (s, seen) => names.has(s.name) || names.has(s.alias) || (s.emits ?? []).some(e => {
    if (e.configure || typeof e.child === 'function' || brings(e.where)) return true
    const child = kindOf(e.child) === 'part' ? stateOf(e.child) : null
    return !!child && !seen.has(child) && leads(child, seen.add(child))
  })
  const kept = new Set(jobs.filter(j => j.own || brings(j.e.where) || leads(j.cs, new Set())))
  for (let grew = true; grew;) { grew = false; for (const j of jobs) if (!kept.has(j) && [...kept].some(k => k.refs.includes(j.alias))) { kept.add(j); grew = true } }
  return jobs.filter(j => kept.has(j))
}

// #region order
// A line that refers to another part has to run after it. Take whichever line is ready next.
function inOrder(jobs, owner) {
  const waiting = [...jobs], done = [], names = new Set(jobs.map(j => j.alias))
  while (waiting.length) {
    const next = waiting.findIndex(j => j.refs.every(r => !names.has(r) || done.some(d => d.alias === r) && !waiting.some(w => w.alias === r)))
    if (next < 0) fail('E135', `in part('${owner}'), ${waiting.map(j => `'${j.alias}'`).join(' and ')} wait for each other`, 'One of them has to be placed without the other.')
    done.push(waiting.splice(next, 1)[0])
  }
  return done
}
// #endregion

// #region dirty
// Which lines must run again when these sliders change?
function dirty(sites, changed) {
  const stale = new Set(sites.filter(s => changed.some(name => s.reads.has(name))))
  for (let grew = true; grew;) {
    grew = false
    for (const s of sites) {
      if (stale.has(s)) continue
      const inside = [...stale].some(d => d.id === s.up)
      const standsOn = [...stale].some(d => s.refs.has(d.name) || d.makes.some(n => s.refs.has(n)))
      if (inside || standsOn) { stale.add(s); grew = true }
    }
  }
  return [...stale]
}
// #endregion

function collect(root, found = {}, seen = new Set()) {
  const s = stateOf(root)
  if (!s || seen.has(s)) return found
  seen.add(s)
  for (const name in s.params) {
    const { [name]: one } = found, other = s.params[name]
    if (one && one !== other && JSON.stringify(stateOf(one)) !== JSON.stringify(stateOf(other))) fail('E119', `two different sliders are called '${name}'`, 'All parts of a scene share their sliders, so one of the two would never be seen. Give it another name.')
    found[name] = other
  }
  for (const e of s.emits ?? []) if (kindOf(e.child) === 'part') collect(e.child, found, seen)
  return found
}

export { mix, clamp, fail, unit, cross, dot, arrangement, flat, either as noise }
