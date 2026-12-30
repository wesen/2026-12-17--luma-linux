// Kernels. A kernel is made from a lambda that computes with numbers. The lambda is read as text (read.js), turned into a graph of
// boxes, made smaller, and written down again for four machines: JavaScript, WebAssembly with four numbers at a time, the graphics
// card, and a calculator that works with ranges in place of numbers. It can also say how fast its result changes.
//
// The graph lives in the compiler toolkit ctk (site/vendor/ctk.min.js). It is loaded the first time that somebody needs it.
// Until then a kernel is what it was made from: an ordinary lambda that runs as always.
import { fail, kindOf, stateOf, noise as noiseHere, asks, outsideOf } from './core.js'
import { read } from './read.js'
import { wasmOf as written } from './four.js'
import { powers } from './exact.js'

let tk = null, ctk = null, loading = null
// The toolkit, when it has arrived. Awaited by the lab before it runs a program that makes kernels.
export const compiler = () => loading ??= import('../vendor/ctk.min.js').then(m => { ctk = m; tk = m.tk; declare(); return m })
export const compilerReady = () => !!tk

// ---------------------------------------------------------------- what a box can be

const clamp = (x, lo, hi) => x < lo ? lo : x > hi ? hi : x
const lattice = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295 }
const inSpace = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967295 }
// The number t of an oval (chapter 12): found by guesses, and every guess is much better than the last.
export function guess(x, y, z, a, b, c) {
  x = Math.abs(x) + 1e-9; y = Math.abs(y) + 1e-9; z = Math.abs(z) + 1e-9
  const A = a * a, B = b * b, C = c * c, ax = a * x, by = b * y, cz = c * z, least = Math.min(A, B, C)
  let t = Math.max(Math.sqrt(ax * ax + by * by + cz * cz) - Math.max(A, B, C), ax - A, by - B, cz - C)
  for (let k = 0; k < 12; k++) {
    const u = 1 / (t + A), v = 1 / (t + B), w = 1 / (t + C), p = ax * u, q = by * v, r = cz * w, P = p * p, Q = q * q, R = r * r
    const s = P + Q + R, more = s * (Math.sqrt(s) - 1) / (P * u + Q * v + R * w)
    t += more
    if (more < 1e-5 * (t + least)) break
  }
  return t
}

const FREE = [-Infinity, Infinity], EITHER = [0, 1], one = r => r[0] === r[1]
const product = ([a, b], [c, d]) => { const l = [a * c, a * d, b * c, b * d].map(v => v === v ? v : 0); return [Math.min(...l), Math.max(...l)] }
// Does a wave reach its top somewhere between a and b? The tops lie at top, top + 2π, …
const reaches = ([a, b], top) => Math.ceil((a - top) / (2 * Math.PI)) * 2 * Math.PI + top <= b
const rising = f => r => [f(r[0]), f(r[1])]

// #region boxes
// Everything that a box can do. Each line says the same thing five times:
//   here    in JavaScript, for one point
//   card    as text for the graphics card
//   four    in WebAssembly, for four points at once
//   range   for all points of a block at once: from the smallest and largest value of each argument to those of the result
//   slope   how fast the result changes, if da and db say how fast the arguments do. g makes boxes, and v is the box itself
export const BOXES = {
  plus:  { here: (a, b) => a + b, card: (a, b) => `${a}+${b}`, four: (w, a, b) => w.add(a, b), range: (a, b) => [a[0] + b[0], a[1] + b[1]], slope: (g, v, a, b, da, db) => g.plus(da, db) },
  minus: { here: (a, b) => a - b, card: (a, b) => `${a}-${b}`, four: (w, a, b) => w.sub(a, b), range: (a, b) => [a[0] - b[1], a[1] - b[0]], slope: (g, v, a, b, da, db) => g.minus(da, db) },
  times: { here: (a, b) => a * b, card: (a, b) => `${a}*${b}`, four: (w, a, b) => w.mul(a, b), range: product, slope: (g, v, a, b, da, db) => a === b ? g.times(g.plus(a, a), da) : g.plus(g.times(da, b), g.times(a, db)) },
  per:   { here: (a, b) => a / b, card: (a, b) => `${a}/${b}`, four: (w, a, b) => w.div(a, b), range: (a, b) => b[0] <= 0 && b[1] >= 0 ? FREE : product(a, [1 / b[1], 1 / b[0]]), slope: (g, v, a, b, da, db) => g.per(g.minus(da, g.times(v, db)), b) },
  over:  { here: (a, b) => a > b ? a : b, card: (a, b) => `max(${a},${b})`, four: (w, a, b) => w.max(a, b), range: (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1])], slope: (g, v, a, b, da, db) => g.choose(g.less(b, a), da, db) },
  under: { here: (a, b) => a < b ? a : b, card: (a, b) => `min(${a},${b})`, four: (w, a, b) => w.min(a, b), range: (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1])], slope: (g, v, a, b, da, db) => g.choose(g.less(a, b), da, db) },
  flip:  { here: a => -a, card: a => `-${a}`, four: (w, a) => w.neg(a), range: a => [-a[1], -a[0]], slope: (g, v, a, da) => g.flip(da) },
  abs:   { here: Math.abs, card: a => `abs(${a})`, four: (w, a) => w.abs(a), range: a => a[0] >= 0 ? a : a[1] <= 0 ? [-a[1], -a[0]] : [0, Math.max(-a[0], a[1])], slope: (g, v, a, da) => g.choose(g.less(a, g.number(0)), g.flip(da), da) },
  root:  { here: Math.sqrt, card: a => `sqrt(${a})`, four: (w, a) => w.sqrt(a), range: a => [Math.sqrt(Math.max(0, a[0])), Math.sqrt(Math.max(0, a[1]))], slope: (g, v, a, da) => g.per(da, g.over(g.plus(v, v), g.number(1e-9))) },
  whole: { here: Math.floor, card: a => `floor(${a})`, four: (w, a) => w.floor(a), range: rising(Math.floor), slope: () => null },
  sin:   { here: a => Math.sin(a), card: a => `sin(${a})`, four: (w, a) => w.sin(a), range: r => [reaches(r, -Math.PI / 2) ? -1 : Math.min(Math.sin(r[0]), Math.sin(r[1])), reaches(r, Math.PI / 2) ? 1 : Math.max(Math.sin(r[0]), Math.sin(r[1]))], slope: (g, v, a, da) => g.times(g.cos(a), da) },
  cos:   { here: a => Math.cos(a), card: a => `cos(${a})`, four: (w, a) => w.cos(a), range: r => [reaches(r, Math.PI) ? -1 : Math.min(Math.cos(r[0]), Math.cos(r[1])), reaches(r, 0) ? 1 : Math.max(Math.cos(r[0]), Math.cos(r[1]))], slope: (g, v, a, da) => g.flip(g.times(g.sin(a), da)) },
  exp:   { here: a => Math.exp(a), card: a => `exp(${a})`, four: (w, a) => w.exp(a), range: rising(a => Math.exp(a)), slope: (g, v, a, da) => g.times(v, da) },
  log:   { here: a => Math.log(a), card: a => `log(${a})`, four: (w, a) => w.log(a), range: a => [Math.log(Math.max(0, a[0])), Math.log(Math.max(0, a[1]))], slope: (g, v, a, da) => g.per(da, a) },
  power: { here: (a, b) => Math.pow(a, b), card: (a, b) => `pow(${a},${b})`, four: (w, a, b) => w.pow(a, b), range: (a, b) => a[0] >= 0 && one(b) ? b[0] >= 0 ? [a[0] ** b[0], a[1] ** b[0]] : [a[1] ** b[0], a[0] ** b[0]] : FREE, slope: (g, v, a, b, da, db) => g.plus(g.times(g.times(b, g.power(a, g.minus(b, g.number(1)))), da), db && g.times(g.times(v, g.log(a)), db)) },
  angle: { here: (a, b) => Math.atan2(a, b), card: (a, b) => `atan(${a},${b})`, four: (w, a, b) => w.atan2(a, b), range: (a, b) => { if (b[0] < 0 && a[0] <= 0 && a[1] >= 0) return [-Math.PI, Math.PI]; const l = [[a[0], b[0]], [a[0], b[1]], [a[1], b[0]], [a[1], b[1]]].map(([y, x]) => Math.atan2(y, x)); return [Math.min(...l), Math.max(...l)] }, slope: (g, v, a, b, da, db) => g.per(g.minus(g.times(b, da), g.times(a, db)), g.over(g.plus(g.times(a, a), g.times(b, b)), g.number(1e-12))) },
  // Questions. Their answer is yes or no, and a range can also say: it depends on the point.
  less:  { truth: true, here: (a, b) => a < b, card: (a, b) => `${a}<${b}`, four: (w, a, b) => w.lt(a, b), range: (a, b) => a[1] < b[0] ? [1, 1] : a[0] >= b[1] ? [0, 0] : EITHER },
  most:  { truth: true, here: (a, b) => a <= b, card: (a, b) => `${a}<=${b}`, four: (w, a, b) => w.le(a, b), range: (a, b) => a[1] <= b[0] ? [1, 1] : a[0] > b[1] ? [0, 0] : EITHER },
  same:  { truth: true, here: (a, b) => a === b, card: (a, b) => `${a}==${b}`, four: (w, a, b) => w.eq(a, b), range: (a, b) => one(a) && one(b) && a[0] === b[0] ? [1, 1] : a[1] < b[0] || a[0] > b[1] ? [0, 0] : EITHER },
  and:   { truth: true, here: (a, b) => a && b, card: (a, b) => `${a}&&${b}`, four: (w, a, b) => w.and(a, b), range: (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1])] },
  or:    { truth: true, here: (a, b) => a || b, card: (a, b) => `${a}||${b}`, four: (w, a, b) => w.or(a, b), range: (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1])] },
  not:   { truth: true, here: a => !a, card: a => `!${a}`, four: (w, a) => w.not(a), range: a => [1 - a[1], 1 - a[0]] },
  // Both values are there already. choose takes one of them.
  choose: { here: (q, a, b) => q ? a : b, card: (q, a, b) => `${q}?${a}:${b}`, four: (w, q, a, b) => w.pick(q, a, b), range: (q, a, b) => q[0] ? a : !q[1] ? b : [Math.min(a[0], b[0]), Math.max(a[1], b[1])], slope: (g, v, q, a, b, dq, da, db) => g.choose(q, da, db) },
  // The random numbers from which noise is made: one for every corner of a grid of squares, or of cubes.
  corner: { here: lattice, card: (a, b) => `corner(${a},${b})`, four: (w, a, b) => w.corner(a, b), range: (a, b) => one(a) && one(b) ? [lattice(a[0], b[0]), lattice(a[0], b[0])] : EITHER, slope: () => null },
  spot:   { here: inSpace, card: (a, b, c) => `spot(${a},${b},${c})`, four: (w, a, b, c) => w.spot(a, b, c), range: () => EITHER, slope: () => null },
  still:  { here: a => a, card: a => `${a}`, four: (w, a) => a, range: a => a, slope: () => null },          // the number itself, but its slope is not asked: whoever writes it knows that it does not matter
  guess:  { here: guess, card: (...v) => `guess(${v})`, four: (w, ...v) => w.guess(...v), range: () => FREE, slope: () => null },
}
// #endregion

// #region meanings
// Longer words. Each is a lambda itself, so it needs no line for every machine: it is opened, and its boxes take its place.
// Two things may be said about it, because the word knows more than its boxes: its range, and its slope.
const near = (f, [x, y, z], ...sizes) => { const v = f((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2, ...sizes.map(s => s[0])), h = Math.hypot(x[1] - x[0], y[1] - y[0], z[1] - z[0]) / 2; return [v - h, v + h] }      // a distance changes by one meter for every meter
export const MEANINGS = {
  noise: { means: `(x, z) => {
    const i = Math.floor(x), j = Math.floor(z), p = x - i, q = z - j, u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q)
    const a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }`, here: noiseHere,
    range: (x, z) => {
      const i = Math.floor(x[0]), j = Math.floor(z[0]), I = Math.floor(x[1]), J = Math.floor(z[1]); if ((I - i + 1) * (J - j + 1) > 9) return EITHER
      // Inside of one square, noise is largest and smallest at corners of the block.
      let lo = 1, hi = 0; for (let a = i; a <= I; a++) for (let b = j; b <= J; b++) for (const u of [Math.max(x[0], a), Math.min(x[1], a + 1 - 1e-12)]) for (const v of [Math.max(z[0], b), Math.min(z[1], b + 1 - 1e-12)]) { const n = noiseHere(u, v); if (n < lo) lo = n; if (n > hi) hi = n } return [lo - 1e-9, hi + 1e-9] } },
  space: { means: `(x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), p = x - i, q = y - j, r = z - k, u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q), w = r * r * (3 - 2 * r)
    const row = (b, c) => { const a = spot(i, b, c); return a + (spot(i + 1, b, c) - a) * u }, a = row(j, k), b = row(j + 1, k), c = row(j, k + 1), d = row(j + 1, k + 1)
    return (a + (b - a) * v) * (1 - w) + (c + (d - c) * v) * w }`, here: noiseHere, range: () => EITHER },
  hypot: { means: '(x, y, z) => Math.sqrt(x * x + y * y + z * z)', here: (x, y, z) => Math.sqrt(x * x + y * y + z * z), range: (x, y, z) => { const q = v => { const a = BOXES.abs.range(v); return [a[0] * a[0], a[1] * a[1]] }, a = q(x), b = q(y), c = q(z); return [Math.sqrt(a[0] + b[0] + c[0]), Math.sqrt(a[1] + b[1] + c[1])] } },
  oval: { means: '(x, y, z, a, b, c) => { const t = guess(x, y, z, a, b, c), p = x / (t + a * a), q = y / (t + b * b), r = z / (t + c * c); return -t * Math.sqrt(p * p + q * q + r * r) }',
    slope: '(x, y, z, a, b, c, dx, dy, dz, da, db, dc) => { const t = guess(x, y, z, a, b, c), p = x / (t + a * a), q = y / (t + b * b), r = z / (t + c * c), l = Math.max(1e-9, Math.sqrt(p * p + q * q + r * r)); return (a * p * p * da + b * q * q * db + c * r * r * dc - p * dx - q * dy - r * dz) / l }',
    here: (x, y, z, a, b, c) => { const t = guess(x, y, z, a, b, c), p = x / (t + a * a), q = y / (t + b * b), r = z / (t + c * c); return -t * Math.sqrt(p * p + q * q + r * r) },
    range: (x, y, z, a, b, c) => one(a) && one(b) && one(c) ? near(MEANINGS.oval.here, [x, y, z], a, b, c) : FREE },
  ease: { means: '(lo, hi, x) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t) }', here: (lo, hi, x) => { const t = clamp((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t) } , range: (lo, hi, x) => { if (!one(lo) || !one(hi)) return EITHER; const f = v => MEANINGS.ease.here(lo[0], hi[0], v), a = f(x[0]), b = f(x[1]); return a < b ? [a, b] : [b, a] } },
  // Two depths become one, as in chapter 12.
  together: { means: '(a, b, soft) => { const close = Math.max(0, 1 - Math.abs(a - b) / Math.max(soft, 1e-6)); return Math.max(a, b) + soft / 4 * close * close }', here: (a, b, soft) => { const close = Math.max(0, 1 - Math.abs(a - b) / Math.max(soft, 1e-6)); return Math.max(a, b) + soft / 4 * close * close },
    range: (a, b, s) => { const f = MEANINGS.together.here; return one(s) ? [f(a[0], b[0], s[0]), f(a[1], b[1], s[0])] : FREE } },          // more of either is never less of both
}
// #endregion
// What other words of JavaScript and of the library mean, said with those that a kernel knows.
export const SAYS = {
  'Math.hypot': 'hypot', mix: '(a, b, t) => a + (b - a) * t', clamp: '(x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))',
  'Math.ceil': 'x => -Math.floor(-x)', 'Math.round': 'x => Math.floor(x + 0.5)', 'Math.trunc': 'x => x < 0 ? -Math.floor(-x) : Math.floor(x)', 'Math.sign': 'x => x > 0 ? 1 : x < 0 ? -1 : 0',
  'Math.tan': 'x => Math.sin(x) / Math.cos(x)', 'Math.asin': 'x => Math.atan2(x, Math.sqrt(Math.max(0, 1 - x * x)))', 'Math.acos': 'x => Math.atan2(Math.sqrt(Math.max(0, 1 - x * x)), x)', 'Math.atan': 'x => Math.atan2(x, 1)',
  'Math.tanh': 'x => { const e = Math.exp(2 * Math.min(9, Math.max(-9, x))); return (e - 1) / (e + 1) }', 'Math.cbrt': 'x => (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), 1 / 3)', 'Math.log2': 'x => Math.log(x) * 1.4426950408889634', 'Math.log10': 'x => Math.log(x) * 0.4342944819032518',
}
const DIRECT = { still: 'still', 'Math.abs': 'abs', 'Math.sqrt': 'root', 'Math.floor': 'whole', 'Math.sin': 'sin', 'Math.cos': 'cos', 'Math.exp': 'exp', 'Math.log': 'log', 'Math.pow': 'power', 'Math.atan2': 'angle', corner: 'corner', spot: 'spot', guess: 'guess', oval: 'oval', hypot: 'hypot', ease: 'ease', together: 'together', space: 'space' }
const CONSTANTS = { PI: Math.PI, E: Math.E, SQRT2: Math.SQRT2, SQRT1_2: Math.SQRT1_2, LN2: Math.LN2, LN10: Math.LN10 }

let IR = null, OPEN = null
function declare() {
  IR = tk.ir('kernel').use(tk.frag.cfg)
    .op('number', { attrs: { value: 'num' }, constant: true, eval: (_, { value }) => value, format: v => `number ${short(v.value)}` })
    .op('truth', { attrs: { value: 'bool' }, eval: (_, { value }) => value })
    .op('input', { args: 1, attrs: { called: 'str' }, eval: ([c], { called }) => c[called], format: v => `input ${v.called}` })          // its number arrives with every point
    .op('give', { args: '*', terminator: true, control: args => ({ ret: args }) })
  for (const [name, b] of Object.entries(BOXES)) IR.op(name, { args: b.here.length || 1, eval: args => b.here(...args) })
  // What a rule for a crowd asks of all its neighbors at once (world.js): the sum of a number, the largest, and the number of whoever stands nearest.
  IR.op('sum', { args: 1, attrs: { crowd: 'str' }, format: v => `sum ${v.arg(0).ref} over ${v.crowd}` }).op('largest', { args: 1, attrs: { crowd: 'str' }, format: v => `largest ${v.arg(0).ref} over ${v.crowd}` })
    .op('nearest', { args: 3, attrs: { crowd: 'str' }, format: v => `nearest ${v.arg(0).ref} by ${v.arg(1).ref} if ${v.arg(2).ref} over ${v.crowd}` })
  for (const [name, m] of Object.entries(MEANINGS)) IR.op(name, { args: read(m.means).takes.length, eval: args => m.here(...args) })
  OPEN = makePasses()
}
const short = v => String(+v.toPrecision(6))

// ---------------------------------------------------------------- from the tree to the graph

export const isBox = v => !!v?.spec, isTruth = v => isBox(v) && (v.kind === 'truth' || BOXES[v.kind]?.truth || v.kind === 'choose' && isTruth(v.arg(1)))
const MOST_BOXES = 40000, MOST_ROUNDS = 5000

// Walk through the tree of a lambda and build its boxes. While walking, a name stands for a box, a list, an object or a lambda.
// Numbers that are known are really computed, so that a loop knows when to stop. Everything else is only written down.
export class Walk {
  constructor(b, text, inputs) { this.b = b; this.text = text; this.inputs = inputs; this.rounds = 0; this.kept = new Map() }
  fail(t, what, hint) { const e = (() => { try { fail('E312', what, hint) } catch (e) { return e } })(); if (t) { e.from = t.from; e.to = t.to; e.hint = `${hint ?? ''}${hint ? ' ' : ''}It stands here: ${this.text.slice(t.from, t.to).replace(/\s+/g, ' ').slice(0, 60)}` } throw e }
  number(v) { let k = this.kept.get(v); if (!k || k.erased) this.kept.set(v, k = this.b.number(v)); return k }
  // The number that a box always has, if there is one.
  known(v) { if (!isBox(v)) return typeof v === 'number' || typeof v === 'boolean' ? v : undefined; if (v.kind === 'number' || v.kind === 'truth') return v.value; if (this.facts?.has(v)) return this.facts.get(v); let r; if (v.spec.eval && v.args.length && !v.spec.terminator) { const a = v.args.map(q => this.known(q)); if (a.every(q => q !== undefined)) r = v.spec.eval(a, {}) } (this.facts ??= new Map()).set(v, r); return r }
  // A value as a box with a number in it.
  num(v, t) { if (typeof v === 'number') return this.number(v); if (isTruth(v)) { const k = this.known(v); return k !== undefined ? this.number(+k) : this.b.choose(v, this.number(1), this.number(0)) } if (isBox(v)) return v; this.fail(t, `a kernel needs a number here, and this is ${v === undefined ? 'nothing' : Array.isArray(v) ? 'a list' : v?.lambda || v?.word ? 'a lambda' : typeof v === 'string' ? 'a text' : 'an object'}`) }
  truth(v, t) { return isTruth(v) ? v : typeof v === 'boolean' ? this.b.truth(v) : this.b.not(this.b.same(this.num(v, t), this.number(0))) }

  // ---- values
  value(t, env) {
    if (this.b.current && this.count++ > MOST_BOXES) this.fail(t, `this kernel would have more than ${MOST_BOXES} boxes`, 'Every round of a loop is written out, so long loops make long programs.')
    this.b.loc?.(`${t.from}-${t.to}`, this.text.slice(t.from, t.to))
    switch (t.is) {
      case 'number': return this.number(t.value)
      case 'truth': return this.b.truth(t.value)
      case 'text': return t.value
      case 'name': return this.look(t, env)
      case 'two': return this.two(t, env)
      case 'one': { const a = this.value(t.a, env); return t.sign === '!' ? this.b.not(this.truth(a, t.a)) : t.sign === '-' ? this.b.flip(this.num(a, t.a)) : this.num(a, t.a) }
      case 'choice': { const q = this.truth(this.value(t.test, env), t.test), k = this.known(q); if (k !== undefined) return this.value(k ? t.yes : t.no, env); return this.both(q, () => this.value(t.yes, env), () => this.value(t.no, env), t) }
      case 'part': { const o = this.value(t.of, env); return t.perhaps && (o === undefined || o === null) ? undefined : this.part(o, t.name, t) }
      case 'which': { const l = this.value(t.of, env), i = this.known(this.value(t.which, env)); if (!Array.isArray(l)) this.fail(t, 'only a list has numbered places'); if (i === undefined) this.fail(t.which, 'a kernel has to know before it runs which place of a list is meant', 'Every program that comes out of it reads fixed places.'); if (!(i in l)) this.fail(t, `this list has no place ${i}`, `It has ${l.length} places, and the first is 0.`); return l[i] }
      case 'assign': this.order(t.set, env); return this.value(t.set.into, env)
      case 'list': return t.of.flatMap(o => o.is === 'rest' ? this.value(o.of, env) : [this.value(o, env)])
      case 'record': { const of = {}; for (const [k, v] of Object.entries(t.of)) if (v.is === 'rest') Object.assign(of, this.pieces(this.value(v.of, env), v)); else of[k] = this.value(v, env); return { of } }
      case 'lambda': return { lambda: t, env, text: this.text }
      case 'call': return this.call(t, env)
    }
    this.fail(t, `a kernel cannot do this`)
  }
  look(t, env) {
    if (t.name === 'undefined') return undefined
    if (t.name === 'null') return null
    for (let e = env; e; e = e.up) if (e.has.has(t.name)) return e.has.get(t.name)
    if (t.name === 'Math') return { math: true }
    if (t.name === 'Infinity') return this.number(1e30)
    if (t.name in MEANINGS || t.name in BOXES && t.name in DIRECT || t.name in SAYS || t.name in DIRECT) return { word: t.name }
    this.stranger(t)
  }
  stranger(t) { this.fail(t, `a kernel does not know '${t.name}'`, `The text of a lambda does not say what a name from outside of it stands for. Hand it over: kernel(…, { ${t.name} }).`) }
  part(o, name, t) {
    if (o?.math) { if (name in CONSTANTS) return this.number(CONSTANTS[name]); const word = 'Math.' + name; if (word in DIRECT || word in SAYS || word === 'Math.max' || word === 'Math.min') return { word }; this.fail(t, `a kernel cannot do ${word}`, word === 'Math.random' ? 'It has to give the same answer for the same point. Take noise.' : undefined) }
    if (o?.takes) return o.takes(name, t)
    if (Array.isArray(o)) { if (name === 'length') return this.number(o.length); if (['map', 'reduce', 'some', 'every', 'filter', 'slice', 'concat', 'reverse'].includes(name)) return { word: '.' + name, list: o } }
    if (o?.of && name in o.of) return o.of[name]
    this.fail(t, `there is no .${name} here`, o?.of ? `It has ${Object.keys(o.of).join(', ') || 'nothing'}.` : undefined)
  }
  two(t, env) {
    const { b } = this, x = this.value(t.a, env)
    if (t.sign === '??') return x === undefined || x === null ? this.value(t.b, env) : x
    if (t.sign === '&&' || t.sign === '||') { const k = this.known(isTruth(x) ? x : undefined); if (k !== undefined) return k === (t.sign === '||') ? x : this.value(t.b, env); const y = this.value(t.b, env); if (isTruth(x) && isTruth(y)) return t.sign === '&&' ? b.and(x, y) : b.or(x, y); const q = this.truth(x, t.a); return t.sign === '&&' ? this.merge(q, y, x, t) : this.merge(q, x, y, t) }
    const y = this.value(t.b, env)
    if ((t.sign === '===' || t.sign === '!==') && typeof x === 'string' && typeof y === 'string') return b.truth((x === y) === (t.sign === '==='))
    const p = this.num(x, t.a), q = this.num(y, t.b)
    switch (t.sign) {
      case '+': return b.plus(p, q); case '-': return b.minus(p, q); case '*': return b.times(p, q); case '/': return b.per(p, q); case '**': return b.power(p, q)
      case '%': return b.minus(p, b.times(this.say('Math.trunc', [b.per(p, q)], t), q))
      case '<': return b.less(p, q); case '>': return b.less(q, p); case '<=': return b.most(p, q); case '>=': return b.most(q, p); case '===': return b.same(p, q); case '!==': return b.not(b.same(p, q))
    }
  }
  // Both ways are walked, and what comes of them is merged.
  both(q, yes, no, t) { const x = yes(), y = no(); return this.merge(q, x, y, t) }
  keysOf(o, t) { return Array.isArray(o) ? o.map((_, i) => this.number(i)) : Object.keys(this.pieces(o, t)) }
  pieces(o, t) { return o?.of ?? this.fail(t, 'only an object can be spread out here') }
  // One of two values. Lists and objects are merged piece by piece.
  merge(q, x, y, t) {
    if (x === y) return x
    if (isTruth(x) && isTruth(y)) return this.b.or(this.b.and(q, x), this.b.and(this.b.not(q), y))
    if (Array.isArray(x) && Array.isArray(y) && x.length === y.length) return x.map((v, i) => this.merge(q, v, y[i], t))
    if (x?.of && y?.of) return { of: Object.fromEntries(Object.keys(x.of).map(k => [k, this.merge(q, x.of[k], y.of[k], t)])) }
    return this.b.choose(q, this.num(x, t), this.num(y, t))
  }
  call(t, env) {
    const f = this.value(t.what, env), given = t.given.flatMap(o => o.is === 'rest' ? this.value(o.of, env) : [this.value(o, env)])
    return this.run(f, given, t)
  }
  run(f, given, t) {
    if (f?.lambda) return this.inline(f, given, t)
    if (!f?.word) this.fail(t.what ?? t, 'only a lambda can be called')
    const w = f.word, { b } = this
    if (w[0] === '.') { const l = f.list, go = given[0], ask = (...v) => this.run(go, v.map(q => typeof q === 'number' ? this.number(q) : q), t), sure = v => { const k = this.known(v); if (k === undefined) this.fail(t, `a kernel has to know before it runs which pieces of a list are left`); return k }
      return { map: () => l.map((v, i) => ask(v, i)), reduce: () => l.reduce((s, v, i) => ask(s, v, i), given[1]), some: () => l.map((v, i) => this.truth(ask(v, i), t)).reduce((p, q) => b.or(p, q)), every: () => l.map((v, i) => this.truth(ask(v, i), t)).reduce((p, q) => b.and(p, q)), filter: () => l.filter((v, i) => sure(ask(v, i))), slice: () => l.slice(...given.map(sure)), concat: () => l.concat(...given), reverse: () => [...l].reverse() }[w.slice(1)]() }
    if (w === 'Math.max' || w === 'Math.min') { if (!given.length) this.fail(t, `${w}() needs at least one number`); return given.map(v => this.num(v, t)).reduce((p, q) => w === 'Math.max' ? b.over(p, q) : b.under(p, q)) }
    if (w === 'noise') return given.length > 2 ? b.space(...given.slice(0, 3).map(v => this.num(v, t))) : b.noise(...given.map(v => this.num(v, t)))
    if (w === 'Math.hypot' || w === 'hypot') { const v = given.map(q => this.num(q, t)); if (v.length <= 3) return b.hypot(...v, ...Array(3 - v.length).fill(0).map(() => this.number(0))); return b.root(v.map(q => b.times(q, q)).reduce((p, q) => b.plus(p, q))) }
    if (w in DIRECT) { const op = DIRECT[w], n = takesOf(op); if (given.length < n) this.fail(t, `${w}() needs ${n} numbers, and got ${given.length}`); return b[op](...given.slice(0, n).map(v => this.num(v, t))) }
    return this.say(w, given, t)
  }
  // A word that is explained by other words.
  say(w, given, t) { const text = SAYS[w], before = [this.text, t]; const r = this.inline({ lambda: said(text), env: null, text }, given, t); this.text = before[0]; return r }
  inline(f, given, t) {
    if (++this.rounds > MOST_ROUNDS) this.fail(t, 'this kernel never comes to an end', 'A lambda that calls itself would be written out for ever.')
    const env = { has: new Map(), up: f.env }, text = this.text; this.text = f.text ?? text
    f.lambda.takes.forEach((into, i) => this.bind(into, given[i], env))
    const r = f.lambda.body.is === 'block' ? this.orders(f.lambda.body.of, env) : this.value(f.lambda.body, env)
    this.text = text; return r
  }
  // let { x, z } = at: give names to the pieces of a value.
  bind(into, v, env) {
    if (into.is === 'usual') return this.bind(into.into, v === undefined ? this.value(into.value, env) : v, env)
    if (into.is === 'name') { env.has.set(into.name, typeof v === 'number' ? this.number(v) : v); return }
    if (into.is === 'takeapart') { for (const [name, to] of into.of) this.bind(to, v?.takes ? v.takes(name, to, to.is === 'usual') : v?.of ? v.of[name] : this.fail(into, `there is no .${name} here`), env); return }
    if (into.is === 'takelist') { into.of.forEach((to, i) => to && this.bind(to, Array.isArray(v) ? v[i] : this.fail(into, 'only a list can be taken apart like this'), env)); return }
    this.fail(into, 'a kernel cannot give a name to this')
  }

  // ---- what is done one after another. The result is what the lambda returns, or undefined
  // #region orders
  orders(list, env) {
    for (let i = 0; i < list.length; i++) {
      const t = list[i], rest = list.slice(i + 1)
      if (t.is === 'return') return t.value ? this.value(t.value, env) : undefined
      if (t.is === 'if') {
        const q = this.truth(this.value(t.test, env), t.test), known = this.known(q), way = s => !s ? [] : s.is === 'block' ? [{ ...s, open: true }] : [s]
        if (known !== undefined) return known && skips(t.yes) ? undefined : this.orders([...way(known ? t.yes : t.no), ...rest], env)
        // Nobody knows which way it goes. If one of them leads to a return, both are walked to the very end, and the end chooses.
        if (returns(t.yes) || returns(t.no)) return this.both(q, () => this.orders([...way(t.yes), ...rest], copied(env)), () => this.orders([...way(t.no), ...rest], copied(env)), t)
        // Otherwise both ways are walked with a copy of all names, and where they left different values, one is chosen.
        // Whoever says continue leaves out the rest of this round.
        if (skips(t.yes)) return this.orders([{ ...t, test: { is: 'one', sign: '!', a: t.test, from: t.test.from, to: t.test.to }, yes: { is: 'block', of: rest, from: t.from, to: t.to }, no: null }], env)
        this.fork(q, env, a => this.orders(way(t.yes), a), b => this.orders(way(t.no), b), t)
        continue
      }
      if (t.is === 'block') { const inner = { has: new Map(), up: env }; if (returns(t)) { const r = this.orders([...t.of, ...rest], inner); return r } this.orders(t.of, inner); continue }
      if (t.is === 'for' || t.is === 'each') { const r = this.loop(t, env, rest); if (r) return r.gives; continue }
      this.order(t, env)
    }
  }
  // #endregion
  // Two ways that may give new values to names: each is walked with a copy of all of them.
  fork(q, env, yes, no, t) {
    const a = copied(env), b = copied(env); this.both(q, () => { yes(a) }, () => { no(b) }, t)
    for (let e = env, p = a, r = b; e; e = e.up, p = p.up, r = r.up) for (const name of e.has.keys()) if (p.has.get(name) !== r.has.get(name)) e.has.set(name, this.merge(q, p.has.get(name), r.has.get(name), t)); else e.has.set(name, p.has.get(name))
  }
  order(t, env) {
    if (t.is === 'let') { for (const { into, value } of t.of) this.bind(into, value ? this.value(value, env) : undefined, env); return }
    if (t.is === 'set') {
      if (t.sign === '??') { const old = this.value(t.into, env); if (old !== undefined && old !== null) return }
      let v = this.value(t.value, env); if (t.sign && t.sign !== '??') v = this.two({ sign: t.sign, a: { is: 'given', v: this.value(t.into, env) }, b: { is: 'given', v } }, env)
      if (t.into.is === 'takelist') { t.into.of.forEach((to, i) => this.put(to, v[i], env)); return }
      this.put(t.into, v, env); return
    }
    if (t.is === 'do') { this.value(t.value, env); return }
    this.fail(t, 'a kernel cannot do this')
  }
  put(into, v, env) {
    if (into.is === 'name') { for (let e = env; e; e = e.up) if (e.has.has(into.name)) { e.has.set(into.name, v); return } this.fail(into, `there is no '${into.name}' to change`) }
    if (into.is === 'part' && into.of.is === 'name') { const o = this.look(into.of, env); if (o?.of) { this.put(into.of, { of: { ...o.of, [into.name]: v } }, env); return } }
    if (into.is === 'which' && into.of.is === 'name') { const l = this.look(into.of, env), i = this.known(this.value(into.which, env)); if (Array.isArray(l) && i !== undefined) { this.put(into.of, Object.assign([...l], { [i]: v }), env); return } }
    this.fail(into, 'a kernel can only change names, and places of a list or an object of its own')
  }
  // A loop is written out: every round once more, with the number of the round built in.
  // #region loop
  loop(t, env, rest) {
    if (returns(t.body)) this.fail(t, 'a kernel cannot leave a loop with return', 'Keep the result in a name, and return it after the loop.')
    if (t.is === 'each') { let l = this.value(t.of, env); if (t.keys) l = this.keysOf(l, t); if (!Array.isArray(l)) this.fail(t.of, 'for … of needs a list'); for (const v of l) { const inner = { has: new Map(), up: env }; this.bind(t.into, v, inner); this.orders([t.body], inner) } return }
    const own = { has: new Map(), up: env }; for (const { into, value } of t.first) this.bind(into, value ? this.value(value, env) : undefined, own)
    for (;;) {
      const go = this.known(this.truth(this.value(t.test, own), t.test))
      if (go === undefined) this.fail(t.test, 'a kernel has to know before it runs how often a loop goes round', 'The test may only use numbers that are known, not the point.')
      if (!go) return
      if (++this.rounds > MOST_ROUNDS) this.fail(t, `this loop goes round more than ${MOST_ROUNDS} times`, 'Every round is written out.')
      this.orders([t.body], own)
      for (const s of t.steps) this.order(s, own)
    }
  }
  // #endregion
}
// How many numbers does a box take?
const takesOf = op => BOXES[op] ? BOXES[op].here.length || 1 : said(op).takes.length
const plainValue = Walk.prototype.value; Walk.prototype.value = function (t, env) { return t.is === 'given' ? t.v : plainValue.call(this, t, env) }
const kept = new Map(), said = text => { if (!kept.has(text)) kept.set(text, text.includes('=>') ? read(text) : read(MEANINGS[text].means)); return kept.get(text) }
export const copied = env => env && { has: new Map(env.has), up: copied(env.up) }
const skips = t => t?.is === 'again' || t?.is === 'block' && t.of.length === 1 && t.of[0].is === 'again'
export const returns = t => !t ? false : t.is === 'return' ? true : t.is === 'block' ? t.of.some(returns) : t.is === 'if' ? returns(t.yes) || returns(t.no) : t.is === 'for' || t.is === 'each' ? returns(t.body) : false

// What comes from outside: numbers are built in, lists and objects are taken apart, and lambdas are read like the first one.
export function fromOutside(v, w, name) {
  const own = w.special?.(v, name); if (own !== undefined) return own; if (w.lenient && (v === undefined || v === null)) return v
  const kind = kindOf(v)
  if (kind === 'number' || kind === 'boolean') return kind === 'number' ? w.number(v) : w.b.truth(v)
  if (kind === 'list' || ArrayBuffer.isView(v)) return [...v].map((q, i) => fromOutside(q, w, `${name}[${i}]`))
  if (kernelOf(v)) { const k = kernelOf(v), env = { has: new Map(), up: null }; for (const n in k.outside) env.has.set(n, fromOutside(k.outside[n], w, n)); return { lambda: k.tree, env, text: k.text } }
  if (kind === 'function') { const text = String(v), known = outsideOf(v); if (!known) return { lambda: read(text), env: w.top, text }; const env = { has: new Map(), up: w.top }; for (const n in known) env.has.set(n, fromOutside(known[n], w, n)); return { lambda: read(text), env, text } }
  if (kind === 'text' || kind === 'string') return v
  if (kind === 'object') return { of: Object.fromEntries(Object.entries(v).map(([k, q]) => [k, fromOutside(q, w, `${name}.${k}`)])) }
  fail('E313', `a kernel cannot take ${name}, which is ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}`, 'It takes numbers, lists and objects of numbers, and lambdas.')
}

// An empty graph, to be filled by make(builder, point).
export const fresh = (name, make) => { if (!tk) fail('E314', 'the compiler has not been loaded yet', 'Write await compiler() before the first program that has to be compiled.'); return IR.module().fn(name, ['c'], make) }
// #region graph
// The graph of a lambda. Its result is one number, or a list of them.
export function graphOf(text, tree, outside = {}, name = 'kernel') {
  if (!tk) fail('E314', 'the compiler has not been loaded yet', 'Write await compiler() before the first kernel that has to be compiled.')
  const inputs = new Map()
  return IR.module().fn(name, ['c'], (b, c) => {
    const walk = new Walk(b, text), top = walk.top = { has: new Map(), up: null }; walk.outside = outside
    const input = n => { if (!inputs.has(n)) { b.loc(null); inputs.set(n, b.input(c, n)) } return inputs.get(n) }
    // What the brackets of the lambda ask for: the point, the words of the library, and everything else as a number that comes with the call.
    const inside = (front, names) => ({ takes: (k, t) => !names || names.includes(k) ? input(front + k) : walk.fail(t, `there is no .${k} here`, `It has ${names.join(', ')}.`) })
    const around = { takes: (n, t, hasUsual) => n === 'at' ? inside('at.', ['x', 'y', 'z']) : n === 'p' ? inside('p.') : n in SAYS && !n.startsWith('Math.') || n in MEANINGS ? { word: n } : hasUsual ? undefined : input(n) }
    for (const n in outside) top.has.set(n, fromOutside(outside[n], walk, n))
    const env = { has: new Map(), up: top }, takes = tree.takes
    if (takes.length === 1 && (takes[0].is === 'takeapart' || takes[0].is === 'name' && asksFor(tree.body, takes[0].name))) walk.bind(takes[0], around, env)
    else for (const into of takes) { const n = into.is === 'usual' ? into.into : into; if (n.is !== 'name') walk.fail(into, 'a kernel with several arguments takes plain numbers', 'For example (x, y, z) => …, or ({ at, noise }) => ….'); env.has.set(n.name, input(n.name)) }
    const r = tree.body.is === 'block' ? walk.orders(tree.body.of, env) : walk.value(tree.body, env)
    if (r === undefined) walk.fail(tree.body, 'this kernel returns nothing', 'A lambda with braces needs the word return.')
    b.loc(null); b.give(...(Array.isArray(r) ? r : [r]).map(v => walk.num(v, tree.body)))
  })
}
// #endregion
// Does a lambda such as c => c.at.x read pieces of what it takes?
const asksFor = (t, name) => !!t && typeof t === 'object' && (t.is === 'part' && t.of.is === 'name' && t.of.name === name || Object.values(t).some(v => Array.isArray(v) ? v.some(q => asksFor(q, name)) : asksFor(v, name)))
export const boxesOf = f => f.entry.values().filter(v => !v.spec.terminator)
export const resultOf = f => f.entry.terminator.args
// Only the boxes that the result needs, directly or by way of others.
export const neededOf = f => { const all = new Set(), go = v => { if (all.has(v) || v.kind === 'param') return; all.add(v); v.args.forEach(go) }; resultOf(f).forEach(go); return boxesOf(f).filter(v => all.has(v)) }
export const inputsOf = f => boxesOf(f).filter(v => v.kind === 'input').map(v => v.called)
export const copyOf = f => f.module.clone().fn(f.name)

// ---------------------------------------------------------------- making it smaller

// a + b and b + a are the same number.
const EITHER_WAY = new Set(['plus', 'times', 'over', 'under', 'same', 'and', 'or'])
function makePasses() {
  // A box whose arguments are all numbers is a number, and it is worked out now. A question between numbers has its answer now.
  const sure = v => v.kind === 'number' || v.kind === 'truth'
  const early = tk.seq(tk.std.fold, tk.pass('answers').run(f => { for (const v of boxesOf(f)) if (BOXES[v.kind]?.truth && v.args.every(sure)) v.replaceWith(b => b.truth(!!BOXES[v.kind].here(...v.args.map(a => a.value)))) }))
  // #region simpler
  const none = q => q.is('truth', { value: false }), all = q => q.is('truth', { value: true })
  const half = k => k !== 0 && Number.isInteger(Math.log2(Math.abs(k)))          // 2, 4, 8 …, and 0.5, 0.25 …
  const rules = tk.rules('simpler', IR)
    .rule('a + 0').match('plus(a, number 0)').to(({ a }) => a)
    .rule('0 + a').match('plus(number 0, a)').to(({ a }) => a)
    .rule('a - 0').match('minus(a, number 0)').to(({ a }) => a)
    .rule('0 - a').match('minus(number 0, a)').to(({ a }, b) => b.flip(a))
    .rule('a * 1').match('times(a, number 1)').to(({ a }) => a)
    .rule('1 * a').match('times(number 1, a)').to(({ a }) => a)
    .rule('-1 * a').match('times(number -1, a)').to(({ a }, b) => b.flip(a))
    .rule('a * -1').match('times(a, number -1)').to(({ a }, b) => b.flip(a))
    .rule('a * 0').match('times(a, number 0)').to((_, b) => b.number(0))
    .rule('0 * a').match('times(number 0, a)').to((_, b) => b.number(0))
    .rule('a / 1').match('per(a, number 1)').to(({ a }) => a)
    .rule('a / 4').match('per(a, number k)').when(({ k }) => half(k)).to(({ a, k }, b) => b.times(a, b.number(1 / k)))          // a * 0.25. For a / 3, the last bit would change
    .rule('a ** 1').match('power(a, number 1)').to(({ a }) => a)
    .rule('a ** 2').match('power(a, number 2)').to(({ a }, b) => b.times(a, a))
    .rule('a ** 3').match('power(a, number 3)').to(({ a }, b) => b.times(b.times(a, a), a))
    .rule('a ** 4').match('power(a, number 4)').to(({ a }, b) => { const s = b.times(a, a); return b.times(s, s) })
    .rule('a ** 0.5').match('power(a, number k)').when(({ k }) => k === .5).to(({ a }, b) => b.root(a))
    .rule('a ** -1').match('power(a, number -1)').to(({ a }, b) => b.per(b.number(1), a))
    .rule('- -a').match('flip(flip(a))').to(({ a }) => a)
    .rule('a + -c').match('plus(a, flip(c))').to(({ a, c }, b) => b.minus(a, c))
    .rule('-a + c').match('plus(flip(a), c)').to(({ a, c }, b) => b.minus(c, a))
    .rule('a - -c').match('minus(a, flip(c))').to(({ a, c }, b) => b.plus(a, c))
    .rule('abs of abs').match('abs(abs(a))').to(({ a }, b) => b.abs(a))
    .rule('abs of -a').match('abs(flip(a))').to(({ a }, b) => b.abs(a))
    .rule('root of a * a').match('root(times(a, a))').to(({ a }, b) => b.abs(a))
    .rule('max(a, a)').match('over(a, a)').to(({ a }) => a)
    .rule('min(a, a)').match('under(a, a)').to(({ a }) => a)
    .rule('min(a, Infinity)').match('under(number k, a)').when(({ k }) => k >= 1e30).to(({ a }) => a)          // 1e30 stands for Infinity
    .rule('max(a, -Infinity)').match('over(number k, a)').when(({ k }) => k <= -1e30).to(({ a }) => a)
    .rule('max(a, 1) < 2').match('less(over(a, number m), number k)').when(({ m, k }) => m < k).to(({ a, k }, b) => b.less(a, b.number(k)))
    .rule('!!q').match('not(not(q))').to(({ q }) => q)
    .rule('!q ? a : c').match('choose(not(q), a, c)').to(({ q, a, c }, b) => b.choose(q, c, a))
    .rule('q ? a : a').match('choose(q, a, a)').to(({ a }) => a)
    .rule('true ? a : c').match('choose(q, a, c)').when(({ q }) => all(q)).to(({ a }) => a)
    .rule('false ? a : c').match('choose(q, a, c)').when(({ q }) => none(q)).to(({ c }) => c)
    .rule('q && true').match('and(p, q)').when(({ p, q }) => p.is('truth') || q.is('truth')).to(({ p, q }) => none(p) || all(q) ? p : q)
    .rule('q || false').match('or(p, q)').when(({ p, q }) => p.is('truth') || q.is('truth')).to(({ p, q }) => all(p) || none(q) ? p : q)
    .rule('!true').match('not(q)').when(({ q }) => q.is('truth')).to(({ q }, b) => b.truth(!q.value))
    .rule('a < a').match('less(a, a)').to((_, b) => b.truth(false))
    .rule('a sum of zeros').match('sum(a)').when(({ a }) => a.is('number', { value: 0 })).to((_, b) => b.number(0))
  const simpler = tk.pass('simpler').rules(rules)
  // #endregion
  // #region share
  const share = tk.pass('share').run(f => {
    const seen = new Map()
    for (const v of boxesOf(f)) {
      const args = v.args.map(a => a.ref); if (EITHER_WAY.has(v.kind)) args.sort()
      const name = [v.kind, ...args, ...Object.values(v.attrs ?? {})].join(' '), first = seen.get(name)
      if (first) v.replaceUses(first); else seen.set(name, v)
    }
  })
  // #endregion
  const drop = tk.std.dce                                      // a box that nobody reads is taken out
  const open = keep => tk.pass('open words').run(f => { for (const v of boxesOf(f)) if (v.kind in MEANINGS && !keep?.includes(v.kind)) v.replaceWith(b => new Walk(b, '').inline({ lambda: said(v.kind), env: null, text: MEANINGS[v.kind].means }, [...v.args], {})) })
  const both = tk.fixpoint(tk.seq(early, simpler), { max: 8 })          // the two, again and again, until nothing changes any more
  return { early, simpler, share, drop, open, both, rules }
}
// The usual order. Every step gets the graph that the one before it left.
export const STEPS = [['early', 'numbers that are known already are worked out now'], ['simpler', 'a box is replaced by a cheaper one that means the same'], ['share', 'boxes that are equal become one'], ['drop', 'boxes that nobody reads are taken out']]
export const passes = () => OPEN
export function smaller(f, { opened = false, keep, told, without = [] } = {}) {
  const run = name => { if (without.includes(name)) return; const before = told && neededOf(f).length; f.apply(name === 'open' ? OPEN.open(keep) : OPEN[name]); told?.push({ name, before, after: neededOf(f).length }) }
  for (const [name] of STEPS) run(name)
  if (opened && boxesOf(f).some(v => v.kind in MEANINGS && !keep?.includes(v.kind))) { run('open'); for (const [name] of STEPS) run(name) }
  return f
}

// ---------------------------------------------------------------- how fast does it change?

// #region slopes
// Every box is asked how fast its number changes if one of the inputs grows. The answer is a rule for each kind of box, and it reads
// only the boxes before it, so one walk from the first box to the last is enough. null stands for: it does not change at all.
// given names the inputs that are results of another kernel, and which inputs bring their slopes.
export function withSlopes(f, names, given = {}) {
  smaller(f, { opened: true, keep: ['oval'] })                                    // an oval has a rule of its own
  const [value] = resultOf(f); f.entry.terminator.erase()
  const b = f.builder(), k = new Map(), fast = names.map(() => new Map()), number = v => { if (!k.has(v)) k.set(v, b.number(v)); return k.get(v) }
  const g = {
    number, plus: (x, y) => !x ? y : !y ? x : b.plus(x, y), minus: (x, y) => !y ? x : !x ? b.flip(y) : b.minus(x, y), times: (x, y) => x && y ? b.times(x, y) : null, per: (x, y) => x ? b.per(x, y) : null, flip: x => x && b.flip(x),
    choose: (q, x, y) => x || y ? b.choose(q, x ?? number(0), y ?? number(0)) : null, less: (x, y) => b.less(x, y), over: (x, y) => b.over(x, y), power: (x, y) => b.power(x, y), log: x => b.log(x), sin: x => b.sin(x), cos: x => b.cos(x),
  }
  for (const v of boxesOf(f)) names.forEach((name, i) => {
    if (v.kind === 'input') { if (v.called === name) fast[i].set(v, number(1)); else if (given[v.called]) fast[i].set(v, b.input(f.params[0], given[v.called][i])); return }
    const d = v.args.map(a => fast[i].get(a) ?? null); if (!d.some(Boolean)) return
    const own = MEANINGS[v.kind]?.slope
    const r = own ? new Walk(b, '').inline({ lambda: said(own), env: null, text: own }, [...v.args, ...d.map(q => q ?? number(0))], {}) : BOXES[v.kind].slope?.(g, v, ...v.args, ...d)
    if (r) fast[i].set(v, r)
  })
  b.give(value, ...names.map((_, i) => fast[i].get(value) ?? number(0)))
  return smaller(f, { opened: true })
}
// #endregion

// ---------------------------------------------------------------- whole blocks

// #region ranges
// The same graph, with ranges in place of numbers. inputs says from where to where each input goes. The result holds the range of every box.
export function rangesOf(f, inputs) {
  const all = new Map(), R = v => all.get(v)
  for (const v of boxesOf(f)) all.set(v, v.kind === 'input' ? inputs[v.called] ?? fail('E315', `this kernel needs to know from where to where ${v.called} goes`) : v.kind === 'number' ? [v.value, v.value] : v.kind === 'truth' ? [+v.value, +v.value]
    : v.kind === 'times' && v.arg(0) === v.arg(1) ? squared(R(v.arg(0))) : (BOXES[v.kind] ?? MEANINGS[v.kind]).range(...v.args.map(R)))
  return all
}
const squared = r => { const a = BOXES.abs.range(r); return [a[0] * a[0], a[1] * a[1]] }          // a number times itself is never below zero
// The same as a program: a function that takes the ends of all inputs, and gives the ends of the result. It is asked once for every cube of a search.
const ENDS = {
  plus: ([a, b], [c, d]) => [`${a}+${c}`, `${b}+${d}`], minus: ([a, b], [c, d]) => [`${a}-${d}`, `${b}-${c}`], flip: ([a, b]) => [`-${b}`, `-${a}`], over: ([a, b], [c, d]) => [`Math.max(${a},${c})`, `Math.max(${b},${d})`], under: ([a, b], [c, d]) => [`Math.min(${a},${c})`, `Math.min(${b},${d})`],
  abs: ([a, b]) => [`${a}>0?${a}:${b}<0?-${b}:0`, `Math.max(-${a},${b})`], root: ([a, b]) => [`Math.sqrt(Math.max(0,${a}))`, `Math.sqrt(Math.max(0,${b}))`], whole: ([a, b]) => [`Math.floor(${a})`, `Math.floor(${b})`], choose: ([p, q], [a, b], [c, d]) => [`${p}?${a}:${q}?Math.min(${a},${c}):${c}`, `${p}?${b}:${q}?Math.max(${b},${d}):${d}`],
  less: ([a, b], [c, d]) => [`${b}<${c}?1:0`, `${a}<${d}?1:0`], most: ([a, b], [c, d]) => [`${b}<=${c}?1:0`, `${a}<=${d}?1:0`], and: ([a, b], [c, d]) => [`${a}*${c}`, `${b}*${d}`], or: ([a, b], [c, d]) => [`Math.max(${a},${c})`, `Math.max(${b},${d})`], not: ([a, b]) => [`1-${b}`, `1-${a}`],
}
export function rangeProgram(f) {
  const inputs = inputsOf(f), ends = new Map(), lines = [], rules = { squared }, literal = v => v < 0 ? `(${v})` : String(v); let n = 0
  for (const v of boxesOf(f)) {
    if (v.kind === 'number' || v.kind === 'truth') { const k = literal(+v.value); ends.set(v, [k, k]); continue }
    if (v.kind === 'input') { const i = inputs.indexOf(v.called); ends.set(v, [`i${2 * i}`, `i${2 * i + 1}`]); continue }
    const a = v.args.map(q => ends.get(q)), own = [`l${n}`, `h${n++}`], fixed = v.args.findIndex(q => q.kind === 'number'); ends.set(v, own)
    let two = ENDS[v.kind]?.(...a)
    if (v.kind === 'times' && v.arg(0) !== v.arg(1) && fixed >= 0) { const k = v.arg(fixed).value, [p, q] = a[1 - fixed]; two = k >= 0 ? [`${p}*${k}`, `${q}*${k}`] : [`${q}*${literal(k)}`, `${p}*${literal(k)}`] }
    if (v.kind === 'per' && fixed === 1) { const k = 1 / v.arg(1).value; two = k >= 0 ? [`${a[0][0]}*${k}`, `${a[0][1]}*${k}`] : [`${a[0][1]}*${literal(k)}`, `${a[0][0]}*${literal(k)}`] }
    if (two) { lines.push(`const ${own[0]}=${two[0]},${own[1]}=${two[1]};`); continue }
    const rule = v.kind === 'times' && v.arg(0) === v.arg(1) ? 'squared' : v.kind; rules[rule] ??= (BOXES[v.kind] ?? MEANINGS[v.kind]).range
    lines.push(`const r${n}=$.${rule}(${(rule === 'squared' ? a.slice(0, 1) : a).map(q => `[${q}]`)}),${own[0]}=r${n}[0],${own[1]}=r${n}[1];`)
  }
  return new Function('$', `return (${inputs.flatMap((_, i) => [`i${2 * i}`, `i${2 * i + 1}`])})=>{${lines.join('')}return[${ends.get(resultOf(f)[0])}]}`)(rules)
}
// What can be left out if the inputs stay inside of these ranges? Where one side of a max is always larger, the other is not needed.
export function narrowed(f, inputs) {
  const all = rangesOf(f, inputs), R = v => all.get(v)
  for (const v of boxesOf(f)) {
    if (v.kind === 'number' || v.kind === 'truth') continue
    const r = R(v), [a, b, c] = v.args; let to = null
    if (r[0] === r[1] && Number.isFinite(r[0])) to = q => isTruth(v) ? q.truth(!!r[0]) : q.number(r[0])
    else if (v.kind === 'over') to = R(a)[0] >= R(b)[1] ? a : R(b)[0] >= R(a)[1] ? b : null
    else if (v.kind === 'under') to = R(a)[1] <= R(b)[0] ? a : R(b)[1] <= R(a)[0] ? b : null
    else if (v.kind === 'abs') to = R(a)[0] >= 0 ? a : R(a)[1] <= 0 ? q => q.flip(a) : null
    else if (v.kind === 'choose') to = R(a)[0] ? b : !R(a)[1] ? c : null
    else if (v.kind === 'together') to = R(a)[0] - R(b)[1] > R(c)[1] ? a : R(b)[0] - R(a)[1] > R(c)[1] ? b : null
    if (to) { const n = v.replaceWith(to); if (!all.has(n)) all.set(n, r) }
  }
  return smaller(f)
}
// #endregion

// ---------------------------------------------------------------- written down for JavaScript and for the card

export const SIGNS = { plus: '+', minus: '-', times: '*', per: '/', power: '**', less: '<', most: '<=', same: '===', and: '&&', or: '||' }, CALLED = { over: 'Math.max', under: 'Math.min', abs: 'Math.abs', root: 'Math.sqrt', whole: 'Math.floor', sin: 'Math.sin', cos: 'Math.cos', exp: 'Math.exp', log: 'Math.log', angle: 'Math.atan2', hypot: 'Math.hypot' }
export const safe = n => n.replace(/\W/g, '_')
// Which boxes are worth a line of their own? Those that are read more than once. The others stand inside of the line that reads them.
const lines = (f, name, write, line) => { const text = new Map(), out = [], reads = new Map(); for (const v of [...boxesOf(f), f.entry.terminator]) for (const a of v.args) reads.set(a, (reads.get(a) ?? 0) + 1); let n = 0
  for (const v of boxesOf(f)) { if (!reads.get(v)) continue; const t = write(v, v.args.map(a => text.get(a))); if (v.kind === 'number' || v.kind === 'truth' || v.kind === 'input' || reads.get(v) < 2 && t.length < 90) { text.set(v, t); continue } const own = name(n++); out.push(line(own, t, v)); text.set(v, own) }
  return { out, result: resultOf(f).map(v => text.get(v)) } }
// Does a text need brackets if it is to stand beside a sign? A name does not, and neither does a call.
const plain = t => { const at = t.match(/^[\w.]*/)[0].length; if (at === t.length) return t; if (t[at] === '(') { let deep = 0; for (let i = at; i < t.length; i++) { if (t[i] === '(') deep++; if (t[i] === ')' && !--deep) return i === t.length - 1 ? t : `(${t})` } } return `(${t})` }

// #region js
// One box as a text. a holds the texts of its arguments.
export const jsBox = (v, a) => v.kind === 'number' ? v.value < 0 ? `(${v.value})` : String(v.value) : v.kind === 'truth' ? String(v.value) : v.kind === 'input' ? safe(v.called) : v.kind === 'choose' ? `${plain(a[0])} ? ${plain(a[1])} : ${plain(a[2])}` : v.kind === 'flip' ? `-${plain(a[0])}` : v.kind === 'not' ? `!${plain(a[0])}` : SIGNS[v.kind] ? `${plain(a[0])} ${SIGNS[v.kind]} ${plain(a[1])}` : `${CALLED[v.kind] ?? v.kind}(${(v.kind === 'hypot' && v.args[2].kind === 'number' && v.args[2].value === 0 ? a.slice(0, 2) : a).join(', ')})`
export function jsOf(f, name = 'kernel') {
  const takes = inputsOf(f).map(safe)
  const { out, result } = lines(f, n => 'v' + n, jsBox, (own, t) => `  const ${own} = ${t}`)
  return `function ${safe(name)}(${takes.join(', ')}) {\n${out.map(l => l + '\n').join('')}  return ${result.length > 1 ? `[${result.join(', ')}]` : result[0]}\n}`
}
// #endregion
// #region card
// The helpers that the text for the card needs. They compute with whole numbers of 32 bits, so noise is the same on the card as here.
export const CARD = `
float corner(float i,float j){uint h=uint(int(i))*374761393u^uint(int(j))*668265263u;h=(h^h>>13)*1274126177u;return float(h^h>>16)/4294967295.;}
float spot(float i,float j,float k){uint h=uint(int(i))*374761393u^uint(int(j))*668265263u^uint(int(k))*1440662683u;h=(h^h>>13)*1274126177u;h=(h^h>>15)*1911520717u;return float(h^h>>16)/4294967295.;}
float guess(float x,float y,float z,float a,float b,float c){vec3 r=vec3(a,b,c),R=r*r,q=r*(abs(vec3(x,y,z))+1e-6);float t=max(length(q)-max(R.x,max(R.y,R.z)),max(q.x-R.x,max(q.y-R.y,q.z-R.z)));
  for(int k=0;k<12;k++){vec3 u=1./(t+R),p=q*u;p*=p;float s=p.x+p.y+p.z,more=s*(sqrt(s)-1.)/dot(p,u);t+=more;if(more<1e-5*(t+min(R.x,min(R.y,R.z))))break;}return t;}`
const real = v => { const s = String(Math.fround(v) === v ? v : +v.toPrecision(9)); return /[.e]/.test(s) ? s : s + '.' }
export function cardOf(f, name = 'kernel', { values = {} } = {}) {
  const takes = inputsOf(f).filter(n => !(n in values)), at = takes.some(n => n.startsWith('at.')), rest = takes.filter(n => !n.startsWith('at.')), many = resultOf(f).length, type = many > 1 ? `vec${many}` : 'float'
  const { out, result } = lines(f, n => 'v' + n, (v, a) => v.kind === 'number' ? v.value < 0 ? `(${real(v.value)})` : real(v.value) : v.kind === 'truth' ? String(v.value) : v.kind === 'input' ? values[v.called] ?? (v.called.startsWith('at.') ? v.called : safe(v.called)) : BOXES[v.kind].card(...a.map(plain)), (own, t, v) => `  ${isTruth(v) ? 'bool' : 'float'} ${own}=${t};`)
  return `${type} ${safe(name)}(${[at && 'vec3 at', ...rest.map(n => 'float ' + safe(n))].filter(Boolean).join(',')}){\n${out.map(l => l + '\n').join('')}  return ${many > 1 ? `${type}(${result.join(',')})` : result[0]};\n}`
}
// #endregion

// ---------------------------------------------------------------- written down for the processor

// Its bytes, for a list of kernels: four.js writes them.
export const wasmOf = (list, options) => written(list, BOXES, options)

// ---------------------------------------------------------------- the kernel itself

const KERNEL = Symbol('kernel'), POINT = ['at.x', 'at.y', 'at.z'], CHUNK = 2048
export const kernelOf = v => typeof v === 'function' ? v[KERNEL] : undefined
export const HERE = { corner: lattice, spot: inSpace, guess, ...Object.fromEntries(Object.entries(MEANINGS).map(([k, m]) => [k, m.here])) }
export const runnable = f => new Function(...Object.keys(HERE), `return ${powers(jsOf(f))}`)(...Object.values(HERE))
const WORDS = { noise: noiseHere, ease: HERE.ease, mix: (a, b, t) => a + (b - a) * t, clamp: (x, lo = 0, hi = 1) => clamp(x, lo, hi) }
const boxOfBlock = b => Array.isArray(b) && b.length === 6 ? b : b?.from && b?.to ? [...b.from, ...b.to] : fail('E317', 'a block is given by its two corners', 'As six numbers [left, low, back, right, high, front], or as { from: [x, y, z], to: [x, y, z] }.')

// #region kernel
// A kernel is a function, so it fits wherever a lambda fits. bark(1, 2, 0) runs the lambda as it was written. Everything else works
// with its graph, which is built when it is needed for the first time.
export function kernel(lambda, outside = {}) {
  if (kindOf(lambda) !== 'function') fail('E316', `kernel() takes a lambda, not a ${kindOf(lambda)}`, 'For example kernel(({ at }) => 2 - Math.hypot(at.x, at.y, at.z)).')
  return made(lambda, String(lambda), outside)
}
// #endregion
// A kernel as plain data, for a worker: functions cannot be sent there, but their texts can. packed() writes it, and unpacked() makes a kernel of it again.
export const packed = k => { const { text, outside } = kernelOf(k), go = v => typeof v === 'function' ? { lambda: String(kernelOf(v)?.text ?? v), outside: kernelOf(v) ? all(kernelOf(v).outside) : null } : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' && !ArrayBuffer.isView(v) ? all(v) : v, all = o => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, go(v)])); return { lambda: text, outside: all(outside) } }
export function unpacked({ lambda: text, outside }) {
  const go = v => v?.lambda ? v.outside ? unpacked(v) : new Function(`return ${v.lambda}`)() : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' && !ArrayBuffer.isView(v) ? Object.fromEntries(Object.entries(v).map(([n, q]) => [n, go(q)])) : v
  return made(null, text, go(outside ?? {}))
}
function made(lambda, text, outside) {
  const tree = read(text), whole = tree.takes.length === 1 && (tree.takes[0].is === 'takeapart' || tree.takes[0].is === 'name' && asksFor(tree.body, tree.takes[0].name))
  const vary = whole ? POINT : tree.takes.map(t => (t.is === 'usual' ? t.into : t).name)
  return finished({ lambda, text, tree, outside, whole, vary, made: () => graphOf(text, tree, outside) })
}
function finished(me) {
  const { whole, vary } = me, told = []
  const small = () => me.small ??= smaller(me.made(), { told }), fast = () => me.fast ??= withSlopes(copyOf(small()), vary)
  const opened = () => me.opened ??= smaller(copyOf(small()), { opened: true })
  let made_ = null; const one = me.lambda ?? ((...given) => (made_ ??= (() => { const f = runnable(small()), names = inputsOf(small()); return (c, ...more) => f(...names.map(n => whole ? n.startsWith('at.') ? c.at[n[3]] : n.startsWith('p.') ? c.p[n.slice(2)] : c[n] : [c, ...more][vary.indexOf(n)])) })())(...given))
  // A lambda may ask for ease, mix or clamp in its brackets. Whoever calls it with an object of its own does not have to know them.
  const wants = !whole || me.tree.takes[0].is !== 'takeapart' ? [] : me.tree.takes[0].of.map(([n]) => n).filter(n => n in WORDS), whom = c => wants.every(n => n in c) ? c : Object.assign(Object.fromEntries(wants.map(n => [n, WORDS[n]])), c)
  const k = (...given) => !whole ? one(...given) : typeof given[0] === 'object' ? one(whom(given[0])) : one({ ...WORDS, ...given[3], at: { x: given[0], y: given[1], z: given[2] } })
  // The numbers that do not vary from point to point, in the order in which the program reads them.
  const fixedOf = (f, values) => inputsOf(f).filter(n => !vary.includes(n)).map(n => { const v = n.startsWith('p.') ? values.p?.[n.slice(2)] : values[n]; return typeof v === 'number' ? v : fail('E318', `this kernel needs a number for ${n}`, `Hand it over behind the points: .many(points, { ${n}: 1 }).`) })
  // #region many
  // Many points at once. They are copied into the memory of the program in pieces that fit into the fastest part of it.
  // place says where in the memory the results stand, and behind them the inputs.
  const program = me.program = slopes => me[slopes ? 'quick' : 'plain'] ??= (() => {
    const f = slopes ? fast() : opened(), wide = vary.length, outs = slopes ? 1 + wide : 1, pages = Math.ceil((4 * CHUNK * (wide + outs) + 4096) / 65536), bytes = wasmOf([{ name: 'run', f, vary }], { pages }), { run, memory } = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
    return { run, bytes, f, outs, memory: new Float32Array(memory.buffer), place: Array.from({ length: outs + wide }, (_, i) => 1024 + CHUNK * i) }
  })()
  me.range = () => me.ranges ??= rangeProgram(small()); me.needs = () => inputsOf(small())
  const many = (points, values = {}, slopes = false) => {
    const { run, memory, place, outs, f } = program(slopes), wide = vary.length, small = Array.isArray(points[0]), n = small ? points.length : Math.floor(points.length / wide), out = new Float32Array(n * outs); memory.set(fixedOf(f, values), 0)
    for (let from = 0; from < n; from += CHUNK) {
      const m = Math.min(CHUNK, n - from)
      for (let i = 0; i < wide; i++) { const to = place[outs + i]; if (small) for (let q = 0; q < m; q++) memory[to + q] = points[from + q][i]; else for (let q = 0; q < m; q++) memory[to + q] = points[(from + q) * wide + i] }
      run(4 * m, 0, ...place.map(p => 4 * p))
      for (let i = 0; i < outs; i++) { const at = place[i]; for (let q = 0; q < m; q++) out[(from + q) * outs + i] = memory[at + q] }
    }
    return out
  }
  // #endregion
  const block = (b, values = {}) => { const q = boxOfBlock(b), r = {}; vary.forEach((n, i) => { const k = whole ? i : i; r[n] = [q[k], q[k + 3]] }); for (const n of inputsOf(small())) if (!(n in r)) { const v = n.startsWith('p.') ? values.p?.[n.slice(2)] : values[n]; r[n] = Array.isArray(v) ? v : typeof v === 'number' ? [v, v] : fail('E318', `this kernel needs a number for ${n}`, `Hand it over behind the block: .range(block, { ${n}: 1 }), or { ${n}: [0, 1] } for everything between.`) } return r }
  const ranged = whole || vary.length <= 3 ? block : () => fail('E317', 'ranges are for kernels with a point')
  const says = {
    many: (points, values) => many(points, values), slopes: (points, values) => many(points, values, true),
    range: (b, values) => { const f = small(), r = rangesOf(f, ranged(b, values)).get(resultOf(f)[0]), wide = 1e-7 * Math.max(Math.abs(r[0]), Math.abs(r[1])); return Number.isFinite(wide) ? [r[0] - wide, r[1] + wide] : [...r] },
    within: (b, values) => { const f = narrowed(copyOf(small()), ranged(b, values)); return finished({ ...me, lambda: null, made: () => f, small: f, fast: null, opened: null, plain: null, quick: null, ranges: null, slow: null }) },
    slope: (...given) => { const f = me.slow ??= runnable(fast()), names = inputsOf(fast()), values = whole ? { 'at.x': given[0], 'at.y': given[1], 'at.z': given[2], ...given[3] } : Object.fromEntries(vary.map((n, i) => [n, given[i]])), [value, ...rest] = f(...names.map(n => values[n])); return { value, ...Object.fromEntries(vary.map((n, i) => [n.replace('at.', ''), rest[i]])) } },
    text: kind => kind === 'card' ? cardOf(opened()) : kind === 'js' || kind === undefined ? jsOf(small()) : kind === 'boxes' ? String(small()) : kind === 'lambda' ? me.text : kind === 'slopes' ? cardOf(fast()) : fail('E319', `a kernel cannot be written for '${kind}'`, "It can be written as 'js', 'card', 'slopes' and 'boxes'."),
    bytes: slopes => program(slopes).bytes,
    get graph() { return small() }, get opened() { return opened() }, get slopesGraph() { return fast() }, get passes() { small(); return told }, get boxes() { return boxesOf(small()).length }, get inputs() { return inputsOf(small()) },
  }
  const known = [...Object.keys(says), 'call', 'apply', 'bind', 'name', 'length', 'prototype', 'then', 'toJSON', 'constructor']
  return new Proxy(k, { get(f, name) { if (name === KERNEL) return me; if (typeof name === 'string' && name in says) return says[name]; if (typeof name === 'string' && !known.includes(name) && !(name in f)) fail('E121', `a kernel has no .${name}`, `It has ${Object.keys(says).slice(0, 7).map(n => '.' + n + '()').join(', ')}.`); return f[name] } })
}
