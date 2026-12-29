import { Walk, BOXES, MEANINGS, inputsOf, resultOf, boxesOf, jsOf, cardOf, wasmOf, HERE, isBox, isTruth } from './kernel.js'
import { read } from './read.js'
import { powers } from './exact.js'
import { fail, outsideOf } from './core.js'
import { fromOutside } from './kernel.js'
import { helpers, help } from './helpers.js'
import { Table, ALWAYS, past, movedBy, candidatesOf, idOf, makers, orderOf, downhill, areas, tells } from './systems.js'


const NONE_ = [], SURE = new Set(['number', 'truth']), EITHER_WAY = new Set(['plus', 'times', 'over', 'under', 'same', 'and', 'or']), NONE = {}
const isOne = v => a => a.kind === 'number' && a.value === v, zero = isOne(0), unit = isOne(1), minus = isOne(-1), yes = a => a.kind === 'truth' && a.value, no = a => a.kind === 'truth' && !a.value, half = a => a.kind === 'number' && a.value !== 0 && Number.isInteger(Math.log2(Math.abs(a.value)))
const CHEAPER = {
  plus: (b, x, y) => zero(x) ? y : zero(y) ? x : y.kind === 'flip' ? b.minus(x, y.args[0]) : x.kind === 'flip' ? b.minus(y, x.args[0]) : null,
  minus: (b, x, y) => zero(y) ? x : zero(x) ? b.flip(y) : y.kind === 'flip' ? b.plus(x, y.args[0]) : null,
  times: (b, x, y) => zero(x) || zero(y) ? b.number(0) : unit(x) ? y : unit(y) ? x : minus(x) ? b.flip(y) : minus(y) ? b.flip(x) : null,
  per: (b, x, y) => unit(y) ? x : half(y) ? b.times(x, b.number(1 / y.value)) : null,          // x / 4 is x * 0.25. For x / 3 the last digit would change
  power: (b, x, y) => { if (y.kind !== 'number') return null; const k = y.value, s = () => b.times(x, x); return k === 1 ? x : k === 2 ? s() : k === 3 ? b.times(s(), x) : k === 4 ? b.times(s(), s()) : k === .5 ? b.root(x) : k === -1 ? b.per(b.number(1), x) : null },
  flip: (b, x) => x.kind === 'flip' ? x.args[0] : null, abs: (b, x) => x.kind === 'abs' ? x : x.kind === 'flip' ? b.abs(x.args[0]) : null, over: (b, x, y) => x === y ? x : null, under: (b, x, y) => x === y ? x : null,
  not: (b, q) => q.kind === 'not' ? q.args[0] : null, less: (b, x, y) => x === y ? b.truth(false) : null,
  and: (b, p, q) => yes(p) || no(q) ? q : yes(q) || no(p) ? p : follows(p, q) ? p : follows(q, p) ? q : null, or: (b, p, q) => no(p) || yes(q) ? q : no(q) || yes(p) ? p : follows(p, q) ? q : follows(q, p) ? p : null,
  choose: (b, q, x, y) => yes(q) ? x : no(q) ? y : x === y ? x : q.kind === 'not' ? b.choose(q.args[0], y, x) : x.kind === 'choose' && x.args[0] === q ? b.choose(q, x.args[1], y) : y.kind === 'choose' && y.args[0] === q ? b.choose(q, x, y.args[2])
    : y.kind === 'choose' && y.args[2] === x ? b.choose(b.and(b.not(q), y.args[0]), y.args[1], x) : q.kind === 'same' && !zero(x) && q.args.includes(x) && q.args.some(zero) ? b.choose(q, b.number(0), y) : null,
}
const follows = (p, q) => { if (p === q || p.kind === 'and' && p.args.some(a => follows(a, q))) return true; const a = bound(p), b = bound(q); return !!a && !!b && a.box === b.box && a.way === b.way && (a.way < 0 ? a.at <= b.at : a.at >= b.at) }
const bound = q => { const not = q.kind === 'not', l = not ? q.args[0] : q; if (l.kind !== 'less') return null; const [x, y] = l.args; return y.kind === 'number' ? { box: x, at: y.value, way: not ? 2 : -1 } : x.kind === 'number' ? { box: y, at: x.value, way: not ? -2 : 1 } : null }
class Boxes {
  constructor() { this.known = new Map(); this.list = []; this.whose = null }
  box(kind, args, more = NONE, mark = '') {
    let ids = args.map(a => a.id); if (EITHER_WAY.has(kind)) ids.sort((a, b) => a - b); const key = `${kind} ${ids} ${mark}`, old = this.known.get(key); if (old) return old
    const v = { kind, args, spec: NONE, id: this.list.length, whose: this.whose, arg: i => args[i], ...more }; this.list.push(v); this.known.set(key, v); return v
  }
  number(value) { return this.box('number', [], { value }, Object.is(value, -0) ? '-0' : value) }
  truth(value) { return this.box('truth', [], { value }, value) }
  input(called) { return this.box('input', [], { called }, called) }
  graph(results) { const all = new Set(), go = v => { if (!all.has(v)) { all.add(v); v.args.forEach(go) } }; results.forEach(go); const list = this.list.filter(v => all.has(v)); return { entry: { values: () => list, terminator: { args: results, spec: { terminator: true } } } } }
}
for (const [kind, { truth, here }] of Object.entries(BOXES)) Boxes.prototype[kind] = function (...args) {
  if (kind !== 'still' && args.every(a => SURE.has(a.kind))) { const v = here(...args.map(a => a.value)); return truth || typeof v === 'boolean' ? this.truth(!!v) : this.number(v) }
  return CHEAPER[kind]?.(this, ...args) ?? this.box(kind, args)
}
for (const kind of Object.keys(MEANINGS)) Boxes.prototype[kind] = function (...args) { return args.every(a => a.kind === 'number') ? this.number(MEANINGS[kind].here(...args.map(a => a.value))) : this.box(kind, args) }


const SPOTS = `(a, b, i, j) => {
  const softly = (u, v, i, j) => {
    const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q)
    const k = corner(a + i, b + j), l = corner(a + i + 1, b + j), m = corner(a + i, b + j + 1), n = corner(a + i + 1, b + j + 1)
    return k + (l - k) * s + (m - k) * t + (k - l - m + n) * s * t
  }
  return clamp((.62 * softly(a + .37, b + .71, i, j) + .26 * softly(2.1 * a + .13, 2.1 * b + .59, i + 5, j) + .12 * softly(4.3 * a + .83, 4.3 * b + .29, i, j + 9) - .5) * 1.5 + .5)
}`
const spotsTree = read(SPOTS)

class Word { constructor(box) { this.box = box } }

class PageWalk extends Walk {
  constructor(b, how) { super(b, ''); Object.assign(this, how); this.top = { has: new Map(), up: null }; this.older = null; this.lines = new Map(); this.melted = []; this.sure = []; this.open = [] }
  input(name) { return this.b.input(name) }
  bind(into, v, env) { if (this.shown && into.is === 'name' && isBox(v) && v.args.length) v.named ??= into.name; super.bind(into, v, env) }
  numbered(k) { return this.shown ? this.b.box('number', NONE_, { value: k, word: this.words[k] }, `word ${k}`) : this.number(k) }
  stranger(t) { this.fail(t, `nobody says what '${t.name}' is`, `The text of a rule does not tell what a name from outside of it stands for. Write it down beside it: told(rule, { ${t.name} }).`) }

  line(name, t) {
    if (this.lines.has(name)) return this.lines.get(name); const own = this.page[name] ?? this.fail(t, `no line is called '${name}'`), { kind, rule } = own; let v
    if (kind === 'param' || kind === 'once') v = this.ready(name, this.typeOf(name), t)
    else if (kind === 'things') v = { asks: name }
    else if (typeof rule !== 'function' || this.load(name)) v = this.ready(name, this.typeOf(name), t)
    else { this.open.push(name); v = this.said(own); this.open.pop(); this.melted.push(name); if (this.shown && isBox(v) && v.args.length) v.named = name }
    this.lines.set(name, v); return v
  }
  ready(name, type, t) { if (type === 'word') return new Word(this.input(name)); if (type === 'number') return this.input(name); this.fail(t, `'${name}' is neither a number nor a word`, 'A program works with numbers.') }
  said(own) { const v = this.rule(own); if (typeof v === 'string' || v instanceof Word) return this.word(v); const k = this.num(v); if (k.kind === 'number') return this.round ? this.number(Math.fround(k.value)) : k; const n = this.round ? this.b.still(k) : k; this.sure.push(n); return n }
  rule({ name, rule }) {
    const { whose } = this.b, { older } = this, said = rule.last ?? rule; this.older = rule.old ? { name, rule: rule.old } : null; this.b.whose = name; const text = String(said), tree = read(text), known = outsideOf(said), env = { has: new Map(), up: this.top }, was = this.text; this.text = text
    for (const n in known) env.has.set(n, fromOutside(known[n], this, n)); if (tree.takes.length > 1) this.fail(tree.takes[1], `the rule of '${name}' takes more than one thing`)
    if (tree.takes[0]) this.bind(tree.takes[0], this.around, env); const v = tree.body.is === 'block' ? this.orders(tree.body.of, env) : this.value(tree.body, env); if (v === undefined) this.fail(tree.body, `the rule of '${name}' gives nothing back`); this.text = was; this.b.whose = whose; this.older = older; return v
  }
  get around() {
    return { takes: (n, t) => {
      if (n === 'x' || n === 'z' || n === 'size' || n === 'seed') return this.input(n)
      if (n === 'noise') return { word: 'spots' }
      if (n === 'before') return { takes: (k, t) => this.ready(`before.${k}`, this.typeOf(`before.${k}`), t) }
      if (n === 'rng') this.fail(t, 'this rule draws random numbers of its own', 'How many it draws may depend on the place, so they have to be drawn one after the other.')
      const o = this.older; if (o?.name === n) { const v = this.rule(o), own = this.page[n]; this.older = o; return typeof v === 'string' || v instanceof Word ? this.word(v) : own?.kind === 'things' ? v : this.num(v) }
      return this.line(n, t)
    } }
  }

  is(box, k) {
    const { b } = this; if (box.kind === 'number') return b.truth(box.value === k); if (box.kind !== 'choose') return b.same(box, this.numbered(k))
    const [q, x, y] = box.args, yes = this.is(x, k), no = this.is(y, k), sure = v => v.kind === 'truth' ? v.value : undefined, p = sure(yes), r = sure(no)
    if (p === r && p !== undefined) return yes
    return p === true ? r === false ? q : b.or(q, no) : p === false ? r === true ? b.not(q) : b.and(b.not(q), no) : r === true ? b.or(b.not(q), yes) : r === false ? b.and(q, yes) : b.or(b.and(q, yes), b.and(b.not(q), no))
  }
  numberOf(word) { let k = this.words.indexOf(word); if (k < 0) k = this.words.push(word) - 1; return k }
  word(v) { return typeof v === 'string' ? new Word(this.numbered(this.numberOf(v))) : v }
  equal(x, y, t) { if (typeof x === 'string' && typeof y === 'string') return this.b.truth(x === y); if (typeof x === 'string') return this.equal(y, x, t); if (!(x instanceof Word)) return this.b.truth(false); if (typeof y === 'string') return this.is(x.box, this.numberOf(y)); return y instanceof Word ? this.b.same(x.box, y.box) : this.b.truth(false) }
  two(t, env) {
    if (t.sign !== '===' && t.sign !== '!==') return super.two(t, env)
    const x = this.value(t.a, env), y = this.value(t.b, env); if (![x, y].some(v => typeof v === 'string' || v instanceof Word)) return super.two({ ...t, a: { is: 'given', v: x }, b: { is: 'given', v: y } }, env)
    const q = this.equal(x, y, t); return t.sign === '===' ? q : this.b.not(q)
  }
  merge(q, x, y, t) { const some = v => typeof v === 'string' || v instanceof Word; if (some(x) && some(y)) return x === y ? x : new Word(this.b.choose(q, this.word(x).box, this.word(y).box)); if (some(x) || some(y)) this.fail(t, 'this is a word on one way and a number on the other'); return super.merge(q, x, y, t) }
  num(v, t) { if (v instanceof Word || typeof v === 'string') this.fail(t, 'a number is needed here, and this is a word'); return super.num(v, t) }
  truth(v, t) { if (isBox(v) && !isTruth(v)) { const from = v.kind === 'still' ? v.arg(0) : v; if (from.kind === 'choose') return this.b.not(this.is(from, 0)) } return super.truth(v, t) }

  value(t, env) {
    if (t.is === 'which') { const o = this.value(t.of, env), k = this.value(t.which, env); if (k instanceof Word && o?.of) return Object.entries(o.of).reduceRight((rest, [name, v]) => rest === null ? v : this.merge(this.is(k.box, this.numberOf(name)), v, rest, t), null); return super.value({ ...t, of: { is: 'given', v: o }, which: { is: 'given', v: k } }, env) }
    return super.value(t, env)
  }
  part(o, name, t) {
    if (o?.asks) { if (name === 'near') return { word: 'near', list: o.asks }; if (name === 'far') return this.input(`${o.asks}.far`); this.fail(t, `the list '${o.asks}' is asked for .${name}`, 'A program can ask a list for .near(meters) and .far.') }
    if (Array.isArray(o) && name === 'includes') return { word: 'includes', list: o }
    return super.part(o, name, t)
  }
  run(f, given, t) {
    if (f?.word === 'near') { const r = given.length ? this.known(given[0]) : 3; if (r === undefined) this.fail(t, `how near '${f.list}' may be depends on the place`, 'The list is asked before the program runs, so the distance has to be a number.'); return this.input(`${f.list}.near(${r})`) }
    if (f?.word === 'includes') return f.list.map(v => typeof v === 'string' || v instanceof Word || given[0] instanceof Word ? this.equal(given[0], v, t) : this.b.same(this.num(given[0], t), this.num(v, t))).reduce((p, q) => this.b.or(p, q))
    if (f?.word === 'spots') {
      const { b } = this, size = given[0] === undefined ? this.number(10) : this.num(given[0], t), which = given[1] === undefined ? this.number(0) : this.num(given[1], t), known = [size, which].map(v => this.known(v))
      if (this.shown) { if (known.includes(undefined)) this.fail(t, 'this noise cannot be shown'); return this.input(`noise(${known[0]}${known[1] ? `, ${known[1]}` : ''})`) }
      return this.inline({ lambda: spotsTree, env: null, text: SPOTS }, [b.per(this.input('x'), size), b.per(this.input('z'), size), b.plus(this.input('moved.i'), b.times(this.number(17), which)), b.minus(this.input('moved.j'), b.times(this.number(29), which))], t)
    }
    return super.run(f, given, t)
  }
}


const meanings = {}, meant = word => meanings[word] ??= read(MEANINGS[word].means)
const CHUNK = 2048, ENV = { ...HERE, still: Math.fround }          // still marks the number of a line that was melted in. A table would have rounded it to seven digits, so it is rounded here as well
const wordsIn = (box, all = new Set()) => { if (box.kind === 'number') all.add(box.value); else if (box.kind === 'choose') { wordsIn(box.arg(1), all); wordsIn(box.arg(2), all) } else all.other = true; return all }

let space = null
const pagesFor = wide => Math.ceil((4 * CHUNK * (wide + 1) + 4096) / 65536)
const readied = (bytes, wide) => { const pages = pagesFor(wide); space ??= new WebAssembly.Memory({ initial: Math.max(4, pages) }); const more = pages - space.buffer.byteLength / 65536; if (more > 0) space.grow(more); return new WebAssembly.Instance(new WebAssembly.Module(bytes), { m: { memory: space } }).exports.run }
function fourAtATime(run, n, columns, fixed) {
  const memory = new Float32Array(space.buffer), out = new Float32Array(n), at = i => 1024 + CHUNK * i, places = [0, ...columns.map((_, i) => i + 1)].map(i => 4 * at(i)); memory.set(fixed, 0)
  for (let from = 0; from < n; from += CHUNK) { const m = Math.min(CHUNK, n - from); columns.forEach((c, i) => memory.set(m === n && c.length === n ? c : c.subarray(from, from + m), at(i + 1))); run(4 * m, 0, ...places); out.set(memory.subarray(at(0), at(0) + m), from) }
  return out
}

function open(graph, watch = []) {
  const list = boxesOf(graph); if (!list.some(v => v.kind in MEANINGS)) return { graph, watch: watch.filter(v => list.includes(v)) }; const b = new Boxes(), walk = new Walk(b, ''), to = new Map()
  for (const v of list) { b.whose = v.whose; to.set(v, v.kind === 'number' ? b.number(v.value) : v.kind === 'truth' ? b.truth(v.value) : v.kind === 'input' ? b.input(v.called) : v.kind in MEANINGS ? walk.inline({ lambda: meant(v.kind), env: null, text: MEANINGS[v.kind].means }, v.args.map(a => to.get(a)), {}) : b[v.kind](...v.args.map(a => to.get(a)))) }
  return { graph: b.graph(resultOf(graph).map(v => to.get(v))), watch: watch.map(v => to.get(v)).filter(Boolean) }
}

export class Program {
  constructor(plan, own, where, typeOf) {
    this.name = own.name; this.where = where; this.words = []
    const load = n => plan.loads(n, where === 'shown' ? own.kind === 'map' ? 'grid' : 'points' : where), write = () => { const b = new Boxes(), walk = new PageWalk(b, { page: plan.page, typeOf, load, words: this.words, shown: where === 'shown', round: where === 'grid' }), bare = this.result(walk, own); return { bare: b.graph([bare]), f: b.graph([this.careful(walk, bare)]), walk } }
    let { f, bare, walk } = write(); if (walk.wordy && where !== 'alone') { const says = wordsIn(walk.wordy), list = [...says].map(k => this.words[k]); this.says = says.other ? null : list; if (list.some((w, k) => this.words[k] !== w)) { this.words = [...list, ...this.words.filter(w => !list.includes(w))]; ({ f, bare, walk } = write()) } }
    this.wordy = !!walk.wordy; this.melted = walk.melted; this.graph = f; this.bare = bare; this.watch = walk.sure; this.inputs = inputsOf(this.graph)
  }
  result(walk, own) {
    const v = walk.rule(own); if (typeof v !== 'string' && !(v instanceof Word)) return walk.num(v)
    if (own.kind === 'things') walk.fail(null, `the rule of '${own.name}' gives a word`, 'Yes or no, or a number from 0 to 1.'); return walk.wordy = walk.word(v).box
  }
  careful(walk, v) {
    if (this.where === 'card' || this.where === 'shown' || !walk.sure.length) return v; const { b } = walk
    return b.choose(walk.sure.map(n => b.not(b.same(b.minus(n, n), walk.number(0)))).reduce((p, q) => b.or(p, q)), walk.number(NaN), v)
  }
  numberOf(word) { let k = this.words.indexOf(word); if (k < 0) k = this.words.push(word) - 1; return k }
  get opened() { return this.opened_ ??= open(this.graph).graph }
  get quick() { return this.quick_ ??= open(this.bare, this.watch) }
  get size() { return boxesOf(this.opened).length }

  js(n, columns, fixed) {
    const names = inputsOf(this.graph), vary = names.map(k => k in columns)
    const key = vary.join(); this.loop ??= {}; const go = this.loop[key] ??= new Function(...Object.keys(ENV), `${powers(jsOf(this.graph, 'one'))}\nreturn (n, out, ${names.map((_, i) => 'a' + i)}) => { for (let q = 0; q < n; q++) out[q] = one(${names.map((_, i) => vary[i] ? `a${i}[q]` : 'a' + i)}); return out }`)(...Object.values(ENV))
    return go(n, new Float64Array(n), ...names.map(k => columns[k] ?? fixed[k]))
  }
  bytes(columns) {
    const { graph, watch } = this.quick, names = inputsOf(graph), vary = names.filter(k => k in columns), key = vary.join(), all = new Set(boxesOf(graph)); this.fast ??= {}
    return this.fast[key] ??= { bytes: wasmOf([{ name: 'run', f: graph, vary, lazy: true, watch: watch.filter(v => all.has(v)) }], { pages: pagesFor(vary.length), shared: true }), vary, rest: names.filter(k => !vary.includes(k)) }
  }
  four(n, columns, fixed) {
    const b = this.bytes(columns); try { b.ready ??= readied(b.bytes, b.vary.length) } catch (e) { if (!(e instanceof RangeError)) throw e; return Float32Array.from(this.js(n, columns, fixed)) }
    return fourAtATime(b.ready, n, b.vary.map(k => columns[k]), b.rest.map(k => fixed[k]))
  }
  card(name, ask) { return cardOf(this.opened, name, { values: Object.fromEntries(inputsOf(this.opened).map(k => [k, ask(k)])) }) }
}


export const machine = { now: 'four' }

export class Plan {
  constructor(page) {
    this.page = page; this.written = {}; this.programs = new Map(); this.keep = new Set(); this.words = new Set(); this.looked = {}; const lambda = l => typeof l?.rule === 'function' && (l.kind === 'map' || l.kind === 'things'), seen = new Set()
    for (const n in page) try { orderOf(page, [n]) } catch (e) { this.written[n] = { why: e.message, hint: e.hint }; seen.add(n) }
    const examine = l => { if (!lambda(l) || seen.has(l.name)) return; seen.add(l.name); l.reads.forEach(r => examine(page[past(r) ?? r])); try { if (new Program(this, l, 'alone', n => this.guess(n)).wordy) this.words.add(l.name) } catch (e) { if (!/^E3\d\d$/.test(e.code)) throw e; this.written[l.name] = { why: e.message, hint: e.hint } } }
    Object.values(page).forEach(examine)
    for (const l of Object.values(page)) if (l.kind === 'once' || tells(l.rule, 'make') || this.written[l.name]) for (const r of l.reads) if (page[r]?.kind === 'map') { this.keep.add(r); (this.looked[r] ??= []).push(l.name) }
    this.lines = {}; for (const l of Object.values(page)) this.lines[l.name] = lambda(l) && !this.written[l.name] ? this.entry(l) : l
  }
  readable(name) { return typeof this.page[name]?.rule === 'function' && !this.written[name] }
  loads(name, where) { return where === 'alone' || !this.readable(name) || where === 'grid' && this.keep.has(name) || where === 'card' && this.keep.has(name) && !this.words.has(name) }
  entry(own) {
    const needs = new Set(), melts = [], where = own.kind === 'map' ? 'grid' : 'points', go = l => { for (const r of l.reads) { if (ALWAYS.includes(r) || past(r) || this.page[r]?.kind !== 'map' || this.loads(r, where)) needs.add(r); else if (!melts.includes(r)) { melts.push(r); go(this.page[r]) } } }; go(own)
    return { ...own, reads: [...needs], melts, where, id: [own.name, ...melts].map(n => `${n}:${idOf(this.page[n].rule)}`).join() }
  }
  guess(name) { const n = past(name) ?? name, own = this.page[n] ?? fail('E312', `no line is called '${n}'`), v = own.rule; return own.kind === 'things' ? 'list' : own.kind === 'param' ? typeof v === 'string' ? 'word' : ['number', 'boolean'].includes(typeof v) ? 'number' : 'other' : tells(own.rule, 'words') || this.words.has(n) ? 'word' : 'number' }
  program(own, where, typeOf) {
    const key = `${idOf(own.rule)}|${where}`, all = this.programs.get(key) ?? []; this.programs.set(key, all); for (const p of all) if (p.needs.every(([n, t]) => typeOf(n) === t)) return p
    const seen = {}, p = new Program(this, own, where, n => seen[n] = typeOf(n)); p.needs = Object.entries(seen); all.push(p); return p
  }
}

const plans = new WeakMap()
export const planOf = page => { if (!plans.has(page)) plans.set(page, new Plan(page)); return plans.get(page) }


export const typeIn = world => name => { const v = valueIn(world, name); return Array.isArray(v) ? 'list' : v instanceof Table ? v.words ? 'word' : 'number' : typeof v === 'string' ? 'word' : ['number', 'boolean'].includes(typeof v) ? 'number' : 'other' }
const valueIn = (world, name) => past(name) ? world.last.get(past(name)) : world.get(name)

function near(list, r, n, X, Z) {
  const out = new Float32Array(n), P = list.filter(p => p.x !== undefined); if (!P.length || !n) return out; let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity; for (const p of P) { a0 = Math.min(a0, p.x); a1 = Math.max(a1, p.x); b0 = Math.min(b0, p.z); b1 = Math.max(b1, p.z) }
  const side = Math.max(r, .7 * Math.sqrt((a1 - a0) * (b1 - b0) / P.length), 1e-3)          // so there are hardly more squares than things
  const wide = Math.floor((a1 - a0) / side) + 1, high = Math.floor((b1 - b0) / side) + 1, square = (x, z) => Math.floor((z - b0) / side) * wide + Math.floor((x - a0) / side), first = new Int32Array(wide * high + 1), px = new Float64Array(P.length), pz = new Float64Array(P.length)
  for (const p of P) first[square(p.x, p.z) + 1]++; for (let k = 0; k < wide * high; k++) first[k + 1] += first[k]; const at = first.slice(); for (const p of P) { const k = at[square(p.x, p.z)]++; px[k] = p.x; pz[k] = p.z }
  for (let q = 0; q < n; q++) { const x = X[q], z = Z[q], a = Math.floor((x - a0) / side), b = Math.floor((z - b0) / side); let many = 0; for (let j = Math.max(0, b - 1); j <= b + 1 && j < high; j++) { const from = Math.max(0, a - 1), to = Math.min(wide - 1, a + 1); if (from > to) continue; for (let k = first[j * wide + from], end = first[j * wide + to + 1]; k < end; k++) if (Math.hypot(px[k] - x, pz[k] - z) <= r) many++ } out[q] = many } return out
}
function far(list, n, X, Z) { const out = new Float64Array(n), P = list.filter(p => p.x !== undefined), x = Float64Array.from(P, p => p.x), z = Float64Array.from(P, p => p.z); if (!x.length) return out.fill(1e9); for (let q = 0; q < n; q++) { let d = Infinity, k = 0; for (let i = 0; i < x.length; i++) { const e = (x[i] - X[q]) ** 2 + (z[i] - Z[q]) ** 2; if (e < d) { d = e; k = i } } out[q] = Math.hypot(x[k] - X[q], z[k] - Z[q]) } return out }

const corners = new Map()
const cornersOf = (size, n) => { const key = `${size} ${n}`; if (!corners.has(key)) { const X = new Float64Array(n * n), Z = new Float64Array(n * n), cell = size / (n - 1); for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { X[q] = i * cell - size / 2; Z[q] = j * cell - size / 2 } corners.set(key, { X, Z }); if (corners.size > 4) corners.delete(corners.keys().next().value) } return corners.get(key) }

function inputsFor(world, program, inputs, n, { X, Z }, grid) {
  const columns = {}, fixed = {}, [i, j] = movedBy(world.seed), numbers = words => Uint8Array.from(words, w => program.numberOf(w))
  for (const k of inputs) {
    if (k === 'x') { columns.x = X; continue } if (k === 'z') { columns.z = Z; continue } if (k === 'size' || k === 'seed') { fixed[k] = world[k]; continue } if (k === 'moved.i') { fixed[k] = i; continue } if (k === 'moved.j') { fixed[k] = j; continue }
    const ask = k.match(/^(.*)\.(?:near\((.*)\)|far)$/); if (ask) { const list = valueIn(world, ask[1]); columns[k] = ask[2] !== undefined ? near(list, +ask[2], n, X, Z) : far(list, n, X, Z); continue }
    const v = valueIn(world, k), own = world.lines[k]
    if (!(v instanceof Table)) { fixed[k] = typeof v === 'string' ? program.numberOf(v) : +v; continue }
    if (grid && v.n === world.fine) { if (!v.words) { columns[k] = v.v; continue } const to = numbers(v.words), c = columns[k] = new Float32Array(n); for (let q = 0; q < n; q++) c[q] = to[v.v[q]]; continue }
    const c = columns[k] = new Float64Array(n), rule = own?.kind === 'map' && typeof own.rule === 'function'; for (let q = 0; q < n; q++) { const w = rule ? world.exact(k, X[q], Z[q]) : v.at(X[q], Z[q]); c[q] = typeof w === 'string' ? program.numberOf(w) : w }
  }
  return [columns, fixed]
}
const go = (world, program, n, places, grid) => { const how = world.by ?? machine.now, [columns, fixed] = inputsFor(world, program, how === 'four' ? inputsOf(program.quick.graph) : program.inputs, n, places, grid); return program[how](n, columns, fixed) }

function tableOf({ size, fine }, program, out) { for (let q = 0; q < out.length; q++) if (!(Math.abs(out[q]) < Infinity)) return undefined; const table = new Table(size, fine, program.wordy ? program.says ?? program.words : null); table.v.set(out); return table }
function made(world, own) {
  const { plan } = world; let program; try { program = plan.program(own, own.where, typeIn(world)) } catch (e) { if (!/^E3\d\d$/.test(e.code)) throw e; return undefined }
  if (own.kind === 'map') {
    const { size, fine } = world; return tableOf(world, program, go(world, program, fine * fine, cornersOf(size, fine), true))
  }
  const all = candidatesOf(world, own), out = go(world, program, all.n, all, false); for (let q = 0; q < all.n; q++) if (Number.isNaN(out[q])) return undefined
  return world.stand(own, all, out)
}


export class Card {
  constructor(world, name, moving = {}) {
    for (const k in moving) if (world.lines[k]?.kind !== 'param' || typeof moving[k] !== 'function') fail('E715', `.card('${name}') cannot move '${k}'`, 'Only a param can change with time, and a lambda says how: { wind: ({ t }) => 6 * t }.')
    this.moving = Object.entries(moving).map(([k, f]) => [uniformOf(k), f]); this.name = name; this.version = 0; this.text = null; this.why = null; const own = world.lines[name]; if (own?.kind !== 'map') fail('E715', `.card('${name}') needs a map, and '${name}' is ${own ? `made by .${own.kind}()` : 'no line of this page'}`, 'Only a map has a value for every place.')
    const { plan } = world; if (!plan?.readable(name)) this.why = plan?.written[name]?.why ?? 'this map is not made by a rule for one place'; else try {
      const p = this.program = plan.program(own, 'card', typeIn(world)), inputs = inputsOf(p.opened), list = inputs.find(k => /\.(near\(.*\)|far)$/.test(k)); if (list) throw Object.assign(new Error(`'${name}' asks the list '${list.split('.')[0]}', and lists stay with the processor`), { code: 'E312' })
      this.from = inputs.filter(k => !['x', 'z', 'moved.i', 'moved.j', 'size', 'seed'].includes(k) && valueIn(world, k) instanceof Table); const word = this.from.find(k => valueIn(world, k).words); if (word) throw Object.assign(new Error(`'${word}' says words, and between two squares of a table there is no mixture of words`), { code: 'E312' })
      if (this.from.length > 4) throw Object.assign(new Error(`'${name}' reads ${this.from.length} tables, and the card gets four numbers at a time`), { code: 'E312' })
      this.fixed = inputs.filter(k => k !== 'x' && k !== 'z' && !this.from.includes(k)); this.text = p.card('page_', k => k === 'x' ? 'page_at.x' : k === 'z' ? 'page_at.y' : this.from.includes(k) ? `page_row.${'xyzw'[this.from.indexOf(k)]}` : uniformOf(k))
    } catch (e) { if (!/^E3\d\d$/.test(e.code)) throw e; this.why = e.message }
    this.words = this.program?.says ?? null; this.follow(world)
  }
  follow(world) {
    this.world = world; this.version++; if (!this.text) return this; const [, fixed] = inputsFor(world, this.program, this.fixed, 0, NOWHERE, false); this.numbers = Object.fromEntries(this.fixed.map(k => [uniformOf(k), fixed[k]])); this.tables = this.from.map(k => valueIn(world, k)); return this
  }
  get table() { return this.world.get(this.name) }
  get n() { return this.table.n } get cell() { return this.table.cell } get v() { return this.table.v }
}
const uniformOf = k => 'page_' + k.replace(/\W/g, '_'), NOWHERE = { X: [], Z: [] }


const LARGE = 100000, send = job => new Promise(done => help(() => job, done, null, true, null, 'page'))
async function later(world, own) {
  const { plan, size, fine } = world, n = fine * fine; if (!plan || !helpers.many || helpers.broken || n < LARGE || own.kind === 'things') return undefined
  const away = tells(own.rule, 'away'); if (away) { const tables = Object.fromEntries(own.reads.map(r => [r, valueIn(world, r)])); if (!Object.values(tables).every(t => t instanceof Table)) return undefined; const got = await send({ away, tables: Object.fromEntries(Object.entries(tables).map(([k, t]) => [k, plain(t)])) }); return got ? back(got) : undefined }
  if (own.kind !== 'map' || own.where !== 'grid' || (world.by ?? machine.now) !== 'four') return undefined
  let program; try { program = plan.program(own, 'grid', typeIn(world)) } catch { return undefined }
  const [columns, fixed] = inputsFor(world, program, inputsOf(program.quick.graph), n, cornersOf(size, fine), true), { bytes, vary, rest } = program.bytes(columns), many = 2 * helpers.many, high = Math.ceil(fine / many), out = new Float32Array(n), jobs = []
  for (let j = 0; j < fine; j += high) { const from = j * fine, to = Math.min(fine, j + high) * fine; jobs.push(send({ bytes, n: to - from, columns: vary.map(k => new Float32Array(columns[k].subarray(from, to))), fixed: rest.map(k => fixed[k]) }).then(got => { if (got) out.set(got.out, from); return !!got })) }
  if (!(await Promise.all(jobs)).every(Boolean)) return undefined; return tableOf(world, program, out)
}
export function doneElsewhere(job) {
  if (job.away) { const { called, given } = job.away, all = Object.fromEntries(Object.entries(job.tables).map(([k, t]) => [k, back(t)])), [first] = Object.values(all); return plain({ downhill, areas }[called](...given).make(all, { size: first.size, fine: first.n })) }
  return { out: fourAtATime(readied(job.bytes, job.columns.length), job.n, job.columns, job.fixed) }
}
const plain = v => v instanceof Table ? { size: v.size, n: v.n, words: v.words, v: v.v, to: v.to ?? null } : { list: [...v], ids: v.ids, n: v.n }
const back = q => q.list ? Object.assign(q.list, { ids: q.ids, n: q.n }) : Object.assign(new Table(q.size, 2, q.words), { n: q.n, cell: q.size / (q.n - 1), v: q.v }, q.to ? { to: q.to } : {})
export const buffersOf = made => [made.out, made.v, made.to, made.ids].filter(ArrayBuffer.isView).map(a => a.buffer)

makers.plan = page => machine.now === 'written' ? null : planOf(page)
makers.make = made
makers.later = later
makers.card = (world, name, moving) => new Card(world, name, moving)
