// The rules of a whole crowd as one program. The lambdas of one kind of animal are read as text, like a kernel (kernel.js), but here
// they may also ask about the world: self is a row of a table, near() is a loop over other rows, and world.height() is the kernel of the ground.
// What comes out is one graph for each kind. Its inputs say where a number comes from:
//   self.at.x           a column of the row itself
//   other.dart.at.x     the same column, in the row of a neighbor
//   dt, t, p.room       a number that is the same for everybody
import { fail, kindOf, stateOf, outsideOf } from './core.js'
import { read } from './read.js'
import { Walk, fresh, fromOutside, copied, returns, isBox, isTruth, kernelOf, boxesOf, resultOf, SAYS, MEANINGS } from './kernel.js'
import { MOVE, TURN, shortWay } from './session.js'

const AXES = ['x', 'y', 'z'], NOTHING = undefined
const nothing = v => v === undefined || v === null
const LAST = 'In a crowd nobody is the first or the last. A loop may add up, count, look for the largest, and remember that somebody was there.'
// What a lambda may ask for in its brackets and that only the ordinary world can answer.
const ONLY_THERE = { rng: 'new random numbers. noise gives random numbers that depend on the place and the time', send: 'signals', heard: 'signals', find: 'a search through the whole scene', host: 'the thing that it sits on', up: 'whoever carries it', clock: 'the clock of a landmark' }

// ---------------------------------------------------------------- reading a rule

// #region rule
// A walk through the text of a rule. self is kept as a list of names and boxes, the heap: 'at.x' stands for the newest value of self.at.x.
export class Rule extends Walk {
  constructor(b, c, world) { super(b, ''); this.c = c; this.world = world; this.asked = new Map(); this.heap = new Map(); this.top = { has: new Map(), up: null }; this.outside = {}; this.count = 0 }
  // A number from outside, by its name.
  input(name) { if (!this.asked.has(name)) { this.b.loc?.(null); this.asked.set(name, this.b.input(this.c, name)) } return this.asked.get(name) }
  // At the start, every column of the table is an input.
  open(columns) { for (const { path, truth } of columns) this.heap.set(path, truth ? this.b.not(this.b.same(this.input('self.' + path), this.number(0))) : this.input('self.' + path)); this.first = new Map(this.heap) }
  // #endregion

  stranger(t) { this.fail(t, `nobody says what '${t.name}' is`, `The text of a lambda does not tell what a name from outside of it stands for. Write it down beside it: told(…, { ${t.name} }).`) }

  // ---- self, and what is in it
  // #region self
  field(path, t, from = this.heap) {
    if (from.has(path)) return from.get(path)
    const inside = [...from.keys()].filter(k => k.startsWith(path + '.')); if (!inside.length) return NOTHING
    return this.world.lists.has(path) ? inside.map(k => from.get(k)) : { heap: from, path }
  }
  write(path, v, t) {
    if (v?.heap) v = this.whole(v)
    if (v?.maybe !== undefined || v?.there) this.fail(t, `self.${path} would sometimes be a number and sometimes nothing`, 'Say what it is otherwise: … ?? 0.')
    if (Array.isArray(v)) { v.forEach((q, i) => this.write(`${path}.${i}`, q, t)); return }
    if (v?.of) { for (const k in v.of) this.write(`${path}.${k}`, v.of[k], t); return }
    if (nothing(v)) this.fail(t, `self.${path} is taken away here`, 'In a table every row has all columns.')
    if (typeof v === 'string') this.fail(t, `self.${path} is a text`, 'A table keeps numbers only.')
    if (!this.heap.has(path)) this.fail(t, `self.${path} does not exist at the start`, `Give it a value with .state({ ${path.split('.')[0]}: 0 }).`)
    this.heap.set(path, isTruth(v) || typeof v === 'boolean' ? this.truth(v, t) : this.num(v, t))
  }
  put(into, v, env) {
    if (into.is === 'part' || into.is === 'which') {
      const o = this.value(into.of, env), name = into.is === 'part' ? into.name : this.key(into.which, env)
      if (o?.heap) { if (o.heap !== this.heap && !o.live) this.fail(into, 'only self can be changed, not the others', 'Everybody looks at the same moment.'); this.write(o.path ? `${o.path}.${name}` : name, v, into); return }
      if (o?.of && into.of.is === 'name') { super.put(into.of, { ...o, of: { ...o.of, [name]: v } }, env); return }
    }
    super.put(into, v, env)
  }
  key(t, env) { const v = this.value(t, env); return typeof v === 'string' ? v : this.known(v) ?? this.fail(t, 'one has to know before it runs which name is meant') }
  // An object of self as an ordinary object.
  whole(o) { if (!o?.heap) return o; const of = {}, front = o.path ? o.path + '.' : ''; for (const k of (o.live ? this.heap : o.heap).keys()) if (k.startsWith(front)) { const name = k.slice(front.length).split('.')[0]; if (!(name in of)) { const v = this.part(o, name); of[name] = v?.heap ? this.whole(v) : v } } return { of } }
  pieces(o, t) { return nothing(o) ? {} : this.whole(o).of ?? super.pieces(o, t) }
  // #endregion

  part(o, name, t) {
    if (o?.heap) { const from = o.live ? this.heap : o.heap, v = this.field(o.path ? `${o.path}.${name}` : name, t, from); if (v?.heap) v.live = o.live; return v }
    if (o?.crowd) return name === 'length' ? this.many(o) : { word: '~' + name, of: o }
    if (Array.isArray(o) && !o.length && (name === 'find' || name === 'forEach')) return { word: '~nobody' }          // there is none of them in this world
    if (o?.takes) return o.takes(name, t)
    if (nothing(o)) this.fail(t, `there is nothing here that could have a .${name}`)
    if (o?.of && !(name in o.of)) return NOTHING
    return super.part(o, name, t)
  }
  value(t, env) {
    if (t.is === 'which') { const o = this.value(t.of, env); if (o?.crowd) { const i = this.known(this.value(t.which, env)); if (i !== 0) this.fail(t, 'of a crowd only the nearest can be taken, [0]', 'Taking the second nearest would need all of them in order.'); return this.nearest(o, t) } if (o?.heap || o?.of || o?.takes) return this.part(o, this.key(t.which, env), t); return super.value({ ...t, of: { is: 'given', v: o } }, env) }
    if (t.is === 'two' && (t.sign === '??' || t.sign === '&&' || t.sign === '||')) {
      const x = this.value(t.a, env)
      if (t.sign === '??') return x?.maybe !== undefined ? this.b.choose(x.there, x.maybe, this.num(this.value(t.b, env), t)) : nothing(x) ? this.value(t.b, env) : x
      const k = this.sure(x); if (k !== undefined) return k === (t.sign === '||') ? x : this.value(t.b, env)
      return super.two({ ...t, a: { is: 'given', v: x } }, env)
    }
    if (t.is === 'part' && t.perhaps) { const o = this.value(t.of, env); if (nothing(o)) return NOTHING; const v = this.part(o, t.name, t); return !o.there || nothing(v) ? v : isBox(v) || typeof v === 'number' ? { maybe: this.num(v), there: o.there } : { ...v, there: o.there } }
    return super.value(t, env)
  }
  // Is this true or false whatever happens? undefined: nobody knows yet.
  sure(x) { if (nothing(x)) return false; if (x?.there) return undefined; if (isBox(x) || typeof x === 'number' || typeof x === 'boolean') { const k = this.known(x); return k === undefined ? undefined : !!k } return typeof x === 'string' ? !!x : true }
  truth(v, t) { if (v?.there) return v.there; const k = isTruth(v) ? undefined : this.sure(v); return k !== undefined ? this.b.truth(k) : super.truth(v, t) }

  // #region fork
  // Two ways, and nobody knows which one a row will take. Both are walked with a copy of everything on self, and then one value is chosen for every name.
  both(q, yes, no, t) {
    const before = this.heap
    this.heap = new Map(before); const x = yes(), A = this.heap; this.heap = new Map(before); const y = no(), B = this.heap
    this.heap = before; for (const k of before.keys()) if (A.get(k) !== B.get(k)) before.set(k, this.merge(q, A.get(k), B.get(k), t)); else before.set(k, A.get(k))
    return this.merge(q, x, y, t)
  }
  // Here one of the two may be nothing at all: a rule can return no force, and nobody may be near. there says when the value exists.
  merge(q, x, y, t) {
    if (x === y) return x
    const thing = v => !!(v?.of || v?.takes || v?.heap || Array.isArray(v)), gone = (v, other, when) => nothing(v) || thing(other) && !thing(v) && this.sure(v) === false || !!v?.there && when(v.there)
    const X = gone(x, y, d => q.kind === 'not' && q.arg(0) === d), Y = gone(y, x, d => q === d)
    if (X && Y) return NOTHING
    if (X || Y) {
      const v = this.whole(X ? y : x), here = X ? this.b.not(q) : q, there = v?.there ? this.b.and(here, v.there) : here
      if (isTruth(v)) return this.b.and(here, v)
      return v?.takes ? { ...v, there } : v?.of ? { of: v.of, there } : Array.isArray(v) ? { of: { x: v[0], y: v.length > 2 ? v[1] : this.number(0), z: v[v.length > 2 ? 2 : 1] }, there } : v?.maybe !== undefined ? { maybe: v.maybe, there } : { maybe: this.num(v, t), there }
    }
    x = this.whole(x); y = this.whole(y)
    if (x?.of && y?.of) { const there = x.there || y.there ? this.merge(q, x.there ?? this.b.truth(true), y.there ?? this.b.truth(true), t) : undefined; return { of: Object.fromEntries([...new Set([...Object.keys(x.of), ...Object.keys(y.of)])].map(k => [k, this.merge(q, x.of[k], y.of[k], t)])), ...there && { there } } }
    if (x?.maybe !== undefined || y?.maybe !== undefined) { const yes = this.b.truth(true); return { maybe: this.b.choose(q, x?.maybe ?? this.num(x, t), y?.maybe ?? this.num(y, t)), there: this.merge(q, x?.there ?? yes, y?.there ?? yes, t) } }
    return super.merge(q, x, y, t)
  }
  // #endregion

  // ---- the others
  // #region crowd
  // near('dart', 3): not a list, but a promise of one. Its rows are looked at when it is known what is asked of them.
  crowd([name, within], t, flat = false) {
    if (typeof name !== 'string') this.fail(t, 'near() needs the name of the others')
    const far = within === undefined ? Infinity : this.known(within); if (far === undefined) this.fail(t, 'near() has to know before it runs how far to look', 'The table is sorted into cells of this size.')
    const target = this.world.target(name); if (target.why) this.fail(t, target.why)
    if (!target.n) return []
    const key = `${name} ${far}`; if (!this.world.crowds.has(key)) this.world.crowds.set(key, { name, within: far })
    return { crowd: key, target, within: far, how: [] }
  }
  // One of them, as the lambda sees it. row: which one, for a target with a few rows only. Then nothing has to be searched.
  one(o, row) {
    const { b } = this, { target, within } = o, get = path => target.row(this, row, path), at = AXES.map(k => get('at.' + k)), here = AXES.map(k => this.heap.get('at.' + k)), way = at.map((v, i) => b.minus(v, here[i]))
    const far = b.over(b.hypot(...way), this.number(1e-6)), self = target.columns.length ? { takes: name => this.inside(get, target, name) } : NOTHING
    let item = { takes: (name, t) => name === 'far' ? far : name === 'to' ? { of: Object.fromEntries(AXES.map((k, i) => [k, b.per(way[i], far)])) } : name === 'self' ? self : name === 'node' ? { takes: (n, t) => n === 'name' ? target.name : this.fail(t, 'the node of a neighbor cannot be read in a table') } : this.fail(t, `a neighbor has no .${name}`, 'It has self, far and to.') }
    let q = within < Infinity ? b.less(far, this.number(within)) : b.truth(true)
    for (const { filter, map } of o.how) if (filter) q = this.known(q) === true ? this.truth(this.run(filter, [item])) : b.and(q, this.truth(this.run(filter, [item]))); else item = this.run(map, [item])
    return { item, q, far }
  }
  inside(get, target, path) {
    if (target.columns.some(c => c.path === path)) { const c = target.columns.find(c => c.path === path), v = get(path); return c.truth ? this.b.not(this.b.same(v, this.number(0))) : v }
    if (target.columns.some(c => c.path.startsWith(path + '.'))) { const all = target.columns.filter(c => c.path.startsWith(path + '.')); return target.lists.has(path) ? all.map(c => get(c.path)) : { takes: name => this.inside(get, target, `${path}.${name}`) } }
    return NOTHING
  }
  // A number, added up over all of them. f gives the number for one.
  total(o, f) {
    const { b } = this, zero = this.number(0), add = r => { const { item, q } = this.one(o, r), v = f(item); return this.known(q) === true ? v : b.choose(q, v, zero) }
    return o.target.few ? Array.from({ length: o.target.n }, (_, r) => add(r)).reduce((p, q) => b.plus(p, q)) : b.sum(add(null), o.crowd)
  }
  many(o) { return o.many ??= this.total(o, () => this.number(1)) }
  anybody(o) { return o.anybody ??= o.target.few ? Array.from({ length: o.target.n }, (_, r) => this.one(o, r).q).reduce((p, q) => this.b.or(p, q)) : this.b.less(this.number(0), this.many(o)) }
  // The nearest of them. Everything that is asked of it is one more number that the search has to bring along.
  nearest(o, t) {
    const { b } = this, there = this.anybody(o)
    if (o.target.few) { let best = null; for (let r = 0; r < o.target.n; r++) { const n = this.one(o, r); best = best ? { ...best, q: b.or(best.q, n.q), closer: b.and(n.q, b.or(b.not(best.q), b.less(n.far, best.far))), a: n, b_: best } : n; if (best.closer) best.far = b.choose(best.closer, n.far, best.b_.far) }
      const get = (n, f) => n.closer ? this.merge(n.closer, f(n.a.item), get(n.b_, f)) : f(n.item), wrap = f => { const v = f; return v }
      return { there, takes: (name, t) => this.lazily(f => get(best, f), item => this.part(item, name, t)) } }
    const { item, q, far } = this.one(o, null), brought = f => { const v = f(item), go = v => isBox(v) || typeof v === 'number' ? b.nearest(this.num(v), far, q, o.crowd) : v?.of ? { of: Object.fromEntries(Object.entries(v.of).map(([k, w]) => [k, go(w)])) } : Array.isArray(v) ? v.map(go) : v; return go(v) }
    return { there, takes: (name, t) => this.lazily(brought, item => this.part(item, name, t)) }
  }
  // self.velocity of the nearest is not a number yet. Wait until somebody asks for one.
  lazily(get, f) { const v = get(f); return v?.takes ? { takes: (name, t) => this.lazily(get, item => this.part(f(item), name, t)) } : v }
  // #endregion

  // #region gather
  // for (const n of near(…)) { x -= n.to.x * k }: a loop whose rounds are not known. It may add up, count, and look for the largest.
  // Every name that it changes is replaced by a box 'so far', the body is walked once, and what it has added to 'so far' is the sum.
  loop(t, env, rest) {
    if (t.is !== 'each') return super.loop(t, env, rest)
    const l = this.value(t.of, env)
    if (!l?.crowd) return t.keys && l?.heap ? super.loop({ ...t, of: { is: 'given', v: this.whole(l) } }, env, rest) : super.loop({ ...t, of: { is: 'given', v: l } }, env, rest)
    if (returns(t.body)) this.fail(t, 'a loop over neighbors cannot be left with return')
    const body = (item, into) => { const inner = { has: new Map(), up: into }; this.bind(t.into, item, inner); this.orders([t.body], inner) }
    if (l.target.few) { for (let r = 0; r < l.target.n; r++) { const { item, q } = this.one(l, r); this.fork(q, env, a => body(item, a), () => {}, t) } return }
    const { item, q } = this.one(l, null), old = copied(env), heap = new Map(this.heap), marks = new Map(), mark = v => { if (isBox(v) || typeof v === 'number' || typeof v === 'boolean') { const m = this.b.input(this.c, `so far ${marks.size}`); marks.set(m, this.num(v)); return isTruth(v) || typeof v === 'boolean' ? this.b.not(this.b.same(m, this.number(0))) : m } if (v?.of) return { ...v, of: Object.fromEntries(Object.entries(v.of).map(([k, w]) => [k, mark(w)])) }; if (Array.isArray(v)) return v.map(mark); return v }
    for (const name of changedIn(t.body)) for (let e = env; e; e = e.up) if (e.has.has(name)) { e.has.set(name, mark(e.has.get(name))); break }
    for (const path of changedOnSelf(t.body)) if (this.heap.has(path)) this.heap.set(path, mark(this.heap.get(path)))
    body(item, env)
    const settle = v => isBox(v) ? this.settled(v, marks, q, l.crowd, t) : v?.of ? { ...v, of: Object.fromEntries(Object.entries(v.of).map(([k, w]) => [k, settle(w)])) } : Array.isArray(v) ? v.map(settle) : v
    for (let e = env, o = old; e; e = e.up, o = o.up) for (const name of e.has.keys()) if (e.has.get(name) !== o.has.get(name)) e.has.set(name, settle(e.has.get(name)))
    for (const path of this.heap.keys()) if (this.heap.get(path) !== heap.get(path)) this.heap.set(path, settle(this.heap.get(path)))
  }
  settled(v, marks, q, crowd, t) {
    const { b } = this, has = new Map(), holds = (x, m) => { const k = m.id + ' ' + x.id; if (!has.has(k)) has.set(k, x === m || x.args.some(a => a.kind !== 'param' && holds(a, m))); return has.get(k) }, zero = this.number(0), one = this.number(1)
    const mine = [...marks.keys()].filter(m => holds(v, m)); if (!mine.length) this.fail(t, 'this loop keeps something of the last neighbor', LAST); if (mine.length > 1) this.fail(t, 'in this loop one sum depends on another one')
    const [m] = mine, first = marks.get(m); if (v === m) return first
    const anybody = when => b.less(zero, b.sum(b.choose(this.known(q) === true ? when : b.and(q, when), one, zero), crowd))          // is there one for whom this is true?
    if (isTruth(v)) {                                                             // seen = seen || …: what comes out if it was true before, and what if it was false?
      const on = this.supposing(v, m, 1, holds), off = this.supposing(v, m, 0, holds), before = b.not(b.same(first, zero)), box = x => isBox(x) ? x : b.truth(!!x), sure = x => isBox(x) ? this.known(x) : x
      if (sure(on) === true) return b.or(before, anybody(box(off)))
      if (sure(off) === false) return b.and(before, b.not(anybody(b.not(box(on)))))
      this.fail(t, 'what this loop keeps depends on the order of the neighbors', LAST)
    }
    const only = this.known(q) === true ? x => x : x => b.choose(q, x, zero)
    const added = x => { if (x === m) return null; const [p, r, s] = x.args
      if (x.kind === 'plus') { const [mineToo, other] = holds(p, m) ? [p, r] : [r, p]; if (!holds(other, m)) { const a = added(mineToo); return a ? b.plus(a, other) : other } }
      if (x.kind === 'minus' && !holds(r, m)) { const a = added(p); return a ? b.minus(a, r) : b.flip(r) }
      if (x.kind === 'choose' && !holds(p, m)) return b.choose(p, holds(r, m) ? added(r) ?? zero : this.fail(t, 'this loop replaces a sum'), holds(s, m) ? added(s) ?? zero : this.fail(t, 'this loop replaces a sum'))
      this.fail(t, 'this loop does more with its neighbors than adding up, counting and comparing') }
    const top = this.record(v, m, holds); if (top) { const { up, x, when } = top, there = when ? b.and(q, when) : q, most = b.largest(b.choose(there, up ? x : b.flip(x), this.number(-1e30)), crowd); return up ? b.over(first, most) : b.under(first, b.flip(most)) }
    const flag = this.flag(v, m, holds, t); if (flag) return b.choose(anybody(flag.when), flag.value, first)
    const more = b.sum(only(added(v)), crowd); return this.known(first) === 0 ? more : b.plus(first, more)
  }
  // The largest or the smallest number so far: best = Math.max(best, x), or if (x > best) best = x, and both only under a condition.
  record(v, m, holds) {
    const { b } = this, alike = (p, q) => p === q || p.kind === q.kind && p.args.length === q.args.length && ['value', 'called', 'crowd'].every(k => p[k] === q[k]) && p.args.length > 0 && p.args.every((a, i) => a.kind === 'param' ? a === q.args[i] : alike(a, q.args[i])), and = (p, q) => p && q ? b.and(p, q) : p ?? q
    if (v.kind === 'over' || v.kind === 'under') { const x = v.arg(0) === m ? v.arg(1) : v.arg(1) === m ? v.arg(0) : null; return x && !holds(x, m) ? { up: v.kind === 'over', x, when: null } : null }
    if (v.kind !== 'choose') return null
    const [test, yes, no] = v.args, asks = t => { if (t.kind === 'and') { const [p, q] = t.args, mine = holds(p, m) ? p : q, other = mine === p ? q : p, r = holds(other, m) ? null : asks(mine); return r && { ...r, when: and(other, r.when) } } if (t.kind !== 'less' && t.kind !== 'most') return null; const [p, q] = t.args; return p === m && !holds(q, m) ? { up: true, x: q } : q === m && !holds(p, m) ? { up: false, x: p } : null }
    if (holds(test, m)) { const r = no === m && asks(test); return r && !holds(yes, m) && alike(yes, r.x) ? { up: r.up, x: yes, when: r.when ?? null } : null }
    if (no === m) { const r = yes !== m && this.record(yes, m, holds); return r ? { ...r, when: and(test, r.when) } : null }
    if (yes === m) { const r = this.record(no, m, holds); return r ? { ...r, when: and(b.not(test), r.when) } : null }
    return null
  }
  // if (…) found = 1: a loop may keep a number that is the same for all neighbors. When does it do so, and which one is it?
  flag(v, m, holds, t) {
    const { b } = this, asks = x => x.kind === 'input' ? x.called.startsWith('other.') : x.args.some(a => a.kind !== 'param' && asks(a))
    const kept = x => { if (x === m) return { when: null }; if (!holds(x, m)) return { when: b.truth(true), value: x }; if (x.kind !== 'choose' || holds(x.arg(0), m)) return null
      const [p, r, s] = x.args, yes = kept(r), no = kept(s); if (!yes || !no) return null; if (yes.value && no.value && yes.value !== no.value) this.fail(t, 'this loop keeps something of the last neighbor', LAST)
      const parts = [yes.when && b.and(p, yes.when), no.when && b.and(b.not(p), no.when)].filter(Boolean); return { when: parts.length ? parts.reduce((p, q) => b.or(p, q)) : null, value: yes.value ?? no.value } }
    const k = kept(v); if (!k?.value) return null
    if (asks(k.value)) this.fail(t, 'this loop keeps something of the last neighbor', LAST)
    return k
  }
  // The same boxes once more, with a known number in place of m. What follows from it at once is worked out.
  supposing(v, m, number, holds) {
    const { b } = this, done = new Map(), sure = x => isBox(x) ? this.known(x) : x, box = x => isBox(x) ? x : typeof x === 'boolean' ? b.truth(x) : this.number(x)
    const bare = x => { if (x.kind !== 'and' && x.kind !== 'or') return x; const [p, q] = x.args, idle = x.kind === 'and'; return sure(p) === idle ? bare(q) : sure(q) === idle ? bare(p) : x }          // q and true is q
    const go = x => { if (x === m) return number; if (!holds(x, m)) return bare(x); if (!done.has(x)) done.set(x, work(x)); return done.get(x) }, work = x => {
      const a = x.args.map(go), k = a.map(sure), against = (p, q) => isBox(q) && q.kind === 'not' && q.arg(0) === p
      if (x.kind === 'and') return k.includes(false) ? false : k[0] === true ? a[1] : k[1] === true ? a[0] : b.and(...a.map(box))
      if (x.kind === 'or') return k.includes(true) || against(a[0], a[1]) || against(a[1], a[0]) ? true : k[0] === false ? a[1] : k[1] === false ? a[0] : b.or(...a.map(box))
      if (x.kind === 'choose' && k[0] !== undefined) return a[k[0] ? 1 : 2]
      return k.every(q => q !== undefined) ? x.spec.eval(k, {}) : b[x.kind](...a.map(box)) }
    return go(v)
  }
  // The other methods that a list has.
  asked_of(o, name, given, t) {
    const with_ = more => ({ ...o, how: [...o.how, more], many: undefined, anybody: undefined }), [f] = given
    if (name === 'filter') return with_({ filter: f }); if (name === 'map') return with_({ map: f })
    if (name === 'find') return this.nearest(with_({ filter: f }), t)
    if (name === 'some') return this.anybody(with_({ filter: f }))
    if (name === 'every') return this.b.not(this.anybody(with_({ filter: { lambda: read('(n) => !f(n)'), env: { has: new Map([['f', f]]), up: null }, text: '(n) => !f(n)' } })))
    if (name === 'reduce') { const env = { has: new Map([['sum', given[1]], ['f', f], ['all', o]]), up: null }, tree = read('(all) => { for (const n of all) sum = f(sum, n); return sum }'); return this.orders(tree.body.of, env) }
    if (name === 'slice' && given.length === 0) return o
    if (name === 'forEach' && f.lambda) { const { takes: [into], body } = f.lambda; this.loop({ ...t, is: 'each', into, of: { is: 'given', v: o }, body: body.is === 'block' ? body : { is: 'do', value: body, from: body.from, to: body.to } }, { has: new Map(), up: f.env }, []); return NOTHING }
    this.fail(t, `.${name}() of a crowd cannot be done in a table`, 'It can filter, map, find, count, reduce, and take the nearest.')
  }
  // #endregion

  run(f, given, t) {
    const w = f?.word
    if (w === 'near') return this.crowd(given, t)
    if (w === 'others') { const o = this.crowd(given, t); if (!o.crowd) return o; if (o.target.table || o.target.n > 4) this.fail(t, `the rule goes around all of its neighbors several times, and '${o.target.name}' are ${o.target.n}`, 'Then every round needs the result of the one before.'); return Array.from({ length: o.target.n }, (_, r) => ({ of: Object.fromEntries(AXES.map(k => [k, o.target.single(this, r, 'at.' + k)])) })) }
    if (w === 'field') return this.land(f.field, this.num(given[0], t), given[2] ? this.num(given[2], t) : this.heap.get('at.y'), this.num(given[1], t), t)
    if (w === 'height') return this.land(this.world.land, this.num(given[0], t), this.heap.get('at.y'), this.num(given[1], t), t)
    if (w?.[0] === '!') this.fail(t, `it asks for ${ONLY_THERE[w.slice(1)]}`)
    if (w === '~nobody') return NOTHING
    if (w?.[0] === '~') return this.asked_of(f.of, w.slice(1), given, t)
    return super.run(f, given, t)
  }
  bind(into, v, env) {
    if (into.is === 'takelist' && v?.crowd) { into.of.forEach((to, i) => { if (to) i ? this.fail(into, 'of a crowd only the nearest can be taken') : this.bind(to, this.nearest(v, into), env) }); return }
    if (into.is === 'takeapart' && !v?.takes) { if (nothing(v)) this.fail(into, 'there is nothing here that could be taken apart'); for (const [name, to] of into.of) if (name !== '...') this.bind(to, this.part(v, name, to), env); return }
    super.bind(into, v, env)
  }

  // ---- the land
  // #region land
  // The height of the ground at a place. A field knows how it came about, so its boxes can be built in here.
  land(v, x, y, z, t) {
    const kind = kindOf(v), say = (lambda, given) => this.num(this.run(this.outer(lambda), given, t), t), { b } = this
    if (kind === 'number') return this.number(v)
    if (kernelOf(v)) return this.num(this.run(fromOutside(v, this, 'the ground'), [this.spot(x, y, z)], t), t)
    if (kind === 'function') return say(v, [this.spot(x, y, z)])
    if (kind === 'param') return this.setting(v)
    if (kind !== 'field' && !v?.f) this.fail(t, `the height of ${kind === 'terrain' ? 'a land that rain has worked on' : 'this ground'} is kept in a grid`, 'A table can only build in what a lambda says.')
    const { made } = kind === 'field' ? stateOf(v) : v; if (!made) this.fail(t, 'nobody knows how this ground was made')
    const at = s => this.land(s, x, y, z, t)
    switch (made.how) {
      case 'lambda': return this.land(made.lambda, x, y, z, t)
      case 'both': return say(made.op, [at(made.a), at(made.b)])
      case 'each': return say(made.op, [at(made.a), ...made.k.map(k => fromOutside(k, this, 'k'))])
      case 'around': return this.land(made.a, b.plus(x, this.number(made.x)), y, b.plus(z, this.number(made.z)), t)
      case 'mix': { const k = this.say('clamp', [at(made.share)], t); return this.say('mix', [at(made.a), at(made.b), k], t) }
      case 'warp': { const r = this.number(made.reach), off = (dx, dz) => this.land(made.by, dx ? b.plus(x, this.number(dx)) : x, y, dz ? b.plus(z, this.number(dz)) : z, t); return this.land(made.a, b.plus(x, b.times(r, off(0, 0))), y, b.plus(z, b.times(r, off(31.7, -17.3))), t) }
    }
  }
  spot(x, y, z) { return { takes: (n, t, usual) => n === 'at' ? { of: { x, y, z } } : n === 't' ? this.input('t') : n === 'p' ? this.sliders : n in SAYS && !n.startsWith('Math.') || n in MEANINGS ? { word: n } : usual ? NOTHING : this.fail(t, `the ground asks for ${n}`) } }
  // #endregion

  // ---- what a lambda receives
  outer(lambda) { return fromOutside(lambda, this, 'a lambda') }
  get lenient() { return true }          // a word from outside that says undefined, such as a setting that somebody has left out, is nothing
  special(v) { if (kindOf(v) === 'param' || kindOf(v) === 'live') return { late: v }; if (kindOf(v) === 'field') return { word: 'field', field: v }; if (nothing(v)) return v; return undefined }
  get sliders() { return { takes: name => this.input('p.' + name) } }
  // A setting can be a number, a slider, or a lambda.
  setting(v, c, t) { const kind = kindOf(v); if (kind === 'param') { const s = stateOf(v), k = this.input('p.' + s.name); return s.factor === 1 ? k : this.b.times(k, this.number(s.factor)) } if (kind === 'live') return this.run(this.outer(stateOf(v).lambda), [c], t); if (kind === 'function') return this.setting(this.run(this.outer(v), [c], t), c, t); if (kind === 'list') return v.map(q => this.setting(q, c, t)); return kind === 'number' ? this.number(v) : v?.late ? this.setting(v.late, c, t) : v }
  // #region receives
  receives(more = {}) {
    const self = { heap: this.heap, path: '', live: true }
    return { takes: (n, t, usual) => {
      if (n in more) return more[n]
      switch (n) {
        case 'self': return self
        case 'dt': case 't': return this.input(n)
        case 'i': case 'n': case 'k': return this.input('self.#' + n)
        case 'p': return this.sliders
        case 'near': return { word: 'near' }
        case 'at': return { takes: (k, t) => AXES.includes(k) ? this.input('self.#at.' + k) : this.fail(t, `at.${k} is a field of the place`, 'Only at.x, at.y and at.z can be read in a table.') }
        case 'world': return { takes: (k, t) => k === 'height' ? { word: 'height' } : k === 'water' ? this.number(Math.max(-1e30, this.world.water)) : this.fail(t, `world.${k} cannot be read in a table`) }
        case 'pointer': return { takes: k => k === 'at' ? { takes: a => this.input('pointer.at.' + a) } : k === 'on' ? this.b.not(this.b.same(this.input('pointer.on'), this.number(0))) : NOTHING }
      }
      if (n in ONLY_THERE) return { word: '!' + n }                                 // it may be asked for, as long as nobody uses it
      if (n in SAYS && !n.startsWith('Math.') || n in MEANINGS) return { word: n }
      return usual ? NOTHING : this.fail(t, `nobody can say what '${n}' is`)
    } }
  }
  // #endregion

  // ---- a circuit (chapter 15), with the same steps as in circuit.js
  // #region circuit
  circuit(s) {
    const { b } = this, zero = this.number(0), one = this.number(1), names = s.senses.map(q => q.name), base = this.receives({ at: undefined }), dt = this.input('dt')
    const feel = { takes: (n, t, usual) => names.includes(n) ? this.heap.get(n) ?? zero : base.takes(n, t, usual) }
    const half = seconds => b.power(this.number(.5), b.per(dt, seconds))                                         // what is left of a memory after this step
    for (const q of s.senses) {
      const given = this.run(this.outer(q.lambda), [feel]), before = this.heap.get(q.name) ?? zero; let now = isTruth(given) ? b.choose(given, one, zero) : given?.maybe !== undefined ? b.choose(given.there, given.maybe, zero) : nothing(given) ? zero : this.num(given)
      if (q.from !== null) { const on = `mind.${s.id}.on.${q.name}`, limit = q.until === null ? this.number(q.from) : b.choose(this.truth(this.heap.get(on) ?? b.truth(false)), this.number(q.until), this.number(q.from)), yes = b.most(limit, now); if (this.heap.has(on)) this.heap.set(on, yes); now = b.choose(yes, one, zero) }
      if (this.sure(q.memory) !== false) now = b.over(now, b.times(before, half(this.num(this.setting(q.memory, feel)))))
      if (this.sure(q.soft) !== false) now = b.plus(now, b.times(b.minus(before, now), half(this.num(this.setting(q.soft, feel)))))
      this.write(q.name, now)
    }
    for (const q of s.deeds) this.run(this.outer(q.lambda), [feel])
    // One urge: an arrow. Its direction comes from where, and its length from how much.
    const arrows = s.urges.map(({ where, size }) => {
      const much = this.num(this.setting(size, feel)), way = this.run(this.outer(where), [feel]); if (nothing(way) || this.sure(way) === false) return null
      const w = Array.isArray(way) ? { x: way[0], y: way.length > 2 ? way[1] : zero, z: way.at(way.length > 2 ? 2 : 1) } : this.whole(way).of ?? Object.fromEntries(AXES.map(k => [k, this.part(way, k)])), [x, y, z] = AXES.map(k => w[k]?.maybe !== undefined ? b.choose(w[k].there, w[k].maybe, zero) : nothing(w[k]) ? zero : this.num(w[k])).map(v => way.there ? b.choose(way.there, v, zero) : v)          // whoever finds nobody has an arrow of zeros. Without this, 0 / 0 would spread into everything
      const far = b.hypot(x, s.flies ? y : zero, z), k = b.per(much, b.over(one, far))
      return [b.times(k, x), s.flies ? b.times(k, y) : zero, b.times(k, z)]
    }).filter(Boolean)
    const sum = [0, 1, 2].map(i => arrows.map(a => a[i]).reduce((p, q) => b.plus(p, q), zero)), far = b.hypot(...sum), v = AXES.map(k => this.heap.get('velocity.' + k)), air = this.heap.get('drag') ?? this.number(1.5)
    const turned = s.flies ? one : b.choose(b.same(far, zero), one, b.over(this.number(s.aside), b.power(b.cos(b.minus(b.angle(sum[0], sum[2]), this.heap.get('heading'))), this.number(3))))
    const speed = b.per(b.times(this.num(this.setting(s.speed, feel)), turned), b.over(one, far)), firm = this.number(s.firm), push = i => b.plus(b.times(firm, b.minus(b.times(speed, sum[i]), v[i])), b.times(air, v[i]))
    return { of: { x: push(0), y: s.flies ? push(1) : zero, z: push(2) } }
  }
  // #endregion
}

// Which names, and which columns of self, does this body change?
const each = (t, f) => { if (!t || typeof t !== 'object') return; if (Array.isArray(t)) { t.forEach(q => each(q, f)); return } if (t.is) f(t); for (const k in t) if (k !== 'from' && k !== 'to') each(t[k], f) }
const changedIn = body => { const all = new Set(); each(body, t => { if (t.is === 'set') for (const into of t.into.is === 'takelist' ? t.into.of : [t.into]) { let o = into; while (o?.is === 'part' || o?.is === 'which') o = o.of; if (o?.is === 'name') all.add(o.name) } }); return all }
const changedOnSelf = body => { const all = new Set(); each(body, t => { if (t.is === 'set' && t.into.is === 'part') { const names = []; let o = t.into; while (o.is === 'part') { names.unshift(o.name); o = o.of } if (o.is === 'name' && o.name === 'self') all.add(names.join('.')) } }); return all }

// ---------------------------------------------------------------- one step of one kind

// #region step
// Everything that one row does in one step: add up the forces, move, obey the constraints, turn. The lambdas MOVE and TURN are those of session.js.
// The result is a graph with one value for every column that has changed.
export function stepOf(kind, world) {
  let writes = null
  const f = fresh(kind.name, (b, c) => {
    const r = new Rule(b, c, world), zero = r.number(0), say = (lambda, more) => r.run(r.outer(lambda), [r.receives(more)]); r.open(kind.columns)
    const number = v => v?.maybe !== undefined ? b.choose(v.there, v.maybe, zero) : nothing(v) ? zero : r.num(v)
    const start = Object.fromEntries(AXES.map(k => [k, r.heap.get('at.' + k)])), force = { x: zero, y: zero, z: zero }
    for (const act of kind.acts) { const got = act.circuit ? r.circuit(act.circuit) : say(act); if (nothing(got) || r.sure(got) === false) continue; const o = r.whole(got).of ?? r.fail(null, 'this lambda returns something that is not a force'); for (const k of AXES) { const v = number(o[k]); force[k] = b.plus(force[k], got.there ? b.choose(got.there, v, zero) : v) } }
    say(MOVE, force)
    if (kind.keeps.length) {
      for (const keep of kind.keeps) { const o = r.whole(say(keep, { from: { of: start }, others: { word: 'others' } }))?.of ?? r.fail(null, 'a constraint has to return where the body is now'); const { up, ...at } = o; for (const k in at) if (!nothing(at[k])) r.write('at.' + k, at[k]); if (up !== undefined && r.sure(up) !== false) { const share = b.minus(r.number(1), b.exp(b.times(b.flip(r.input('dt')), r.number(6)))), old = r.field('up'); if (!Array.isArray(old)) r.fail(null, 'the up of this body has no columns yet'); r.write('up', old.map((v, i) => b.plus(v, b.times(b.minus(r.num(up[i]), v), share)))) } }
      for (const k of AXES) r.heap.set('velocity.' + k, b.per(b.minus(r.heap.get('at.' + k), start[k]), r.input('dt')))
    }
    say(TURN)
    writes = [...r.heap].filter(([path, v]) => v !== r.first.get(path)).map(([path]) => path)
    b.loc?.(null); b.give(...writes.map(path => r.num(r.heap.get(path))))
  })
  return { f, writes }
}
// #endregion

// ---------------------------------------------------------------- where every piece of a body is drawn

// #region picture
// A body consists of pieces, and each piece sits on another one. For the card, the place of a piece is a matrix of 12 numbers.
// chain is the way from the animal to one piece. still: a matrix that never changes, as 12 columns. Otherwise the piece has live settings.
export function pictureOf(kind, leaves, world) {
  const f = fresh(kind.name + '.picture', (b, c) => {
    const r = new Rule(b, c, world); r.open(kind.columns)
    const zero = r.number(0), one = r.number(1), DEGREE = r.number(Math.PI / 180), h = r.heap.get('heading'), at = AXES.map(k => { const lean = r.heap.get('shift.' + k), v = r.heap.get('at.' + k); return lean ? b.plus(v, lean) : v })
    // The frame of the animal: up, and as near to the front as it can.
    const unit = v => { const l = b.hypot(...v); return v.map(x => b.per(x, l)) }, cross = (p, q) => [b.minus(b.times(p[1], q[2]), b.times(p[2], q[1])), b.minus(b.times(p[2], q[0]), b.times(p[0], q[2])), b.minus(b.times(p[0], q[1]), b.times(p[1], q[0]))]
    const up = r.field('up'), front = [b.sin(h), zero, b.cos(h)]; let first
    if (Array.isArray(up)) { const y = unit(up), k = b.plus(b.times(front[0], y[0]), b.times(front[2], y[2])), z = unit(front.map((v, i) => b.minus(v, b.times(y[i], k)))); first = [...cross(y, z), ...y, ...z, ...at] }
    else first = [front[2], zero, b.flip(front[0]), zero, one, zero, front[0], zero, front[2], ...at]          // it stands upright
    // Two matrices, one after the other. The columns stand one behind the other, three numbers each.
    const after = (p, q) => [0, 1, 2, 3].flatMap(i => [0, 1, 2].map(k => { const s = b.plus(b.plus(b.times(p[k], q[3 * i]), b.times(p[k + 3], q[3 * i + 1])), b.times(p[k + 6], q[3 * i + 2])); return i === 3 ? b.plus(s, p[k + 9]) : s }))
    // Turn, tilt, roll, size, lift and push, as in compose() of core.js.
    const settled = (turn, tilt, roll, lift, push, size) => {
      const [t, i, o] = [turn, tilt, roll].map(v => b.times(v, DEGREE)), ct = b.cos(t), st = b.sin(t), ci = b.cos(i), si = b.sin(i), cr = b.cos(o), sr = b.sin(o), [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size], X = (p, q) => b.times(p, q), P = (p, q) => b.plus(p, q), M = (p, q) => b.minus(p, q)
      return [X(P(X(ct, cr), X(X(st, si), sr)), sx), X(X(ci, sr), sx), X(M(X(X(ct, si), sr), X(st, cr)), sx), X(M(X(X(st, si), cr), X(ct, sr)), sy), X(X(ci, cr), sy), X(P(X(st, sr), X(X(ct, si), cr)), sy), X(X(st, ci), sz), b.flip(X(si, sz)), X(X(ct, ci), sz), X(push, st), lift, X(push, ct)]
    }
    const done = new Map(), numbers = path => Array.from({ length: 12 }, (_, i) => r.input(`self.${path}.${i}`)), box = v => v?.maybe !== undefined ? v.maybe : r.num(v)
    // What a live setting receives: the time, which copy it is, and up, the piece on which this one sits.
    const seat = node => ({ takes: (n, t, usual) => {
      if (n === 'self') return node === kind.model ? { heap: r.heap, path: '', live: true } : undefined
      if (n === 'up') return node === kind.model ? r.fail(t, 'it asks who carries the animal') : seat(node.up)
      if (n === 't') return r.input('time'); if (n === 'p') return r.sliders
      if (n === 'i' && node === kind.model) return r.input('self.#i'); if (['i', 'n', 'k', 'hand', 'u', 'wide', 'level'].includes(n) && typeof node.context[n] === 'number') return r.number(node.context[n])
      if (n in SAYS && !n.startsWith('Math.') || n in MEANINGS) return { word: n }
      return usual ? undefined : r.fail(t, `a live setting asks for ${n}`)
    } })
    b.give(...leaves.flatMap(leaf => {
      let m = first
      for (const step of leaf.chain) {
        const known = done.get(step.key); if (known) { m = known; continue }
        if (step.still) m = after(m, numbers(step.still)); else { const s = step.live, get = (name, usual) => { const v = s.settings[name]; return v === undefined ? r.number(usual) : typeof v === 'string' ? r.input('self.' + v) : Array.isArray(v) ? v.map(q => r.input('self.' + q)) : (g => Array.isArray(g) ? g.map(box) : g?.of ? AXES.map(k => box(g.of[k])) : box(g))(r.setting(v, seat(s.node))) }; m = after(m, settled(get('turn', 0), get('tilt', 0), get('roll', 0), get('lift', 0), get('push', 0), get('size', 1))) }
        done.set(step.key, m)
      }
      // The card wants its rows: x, y and z of the picture, each from four numbers.
      return [...[0, 1, 2].flatMap(k => [m[k], m[k + 3], m[k + 6], m[k + 9]]), ...leaf.glow ? [r.num(r.setting(leaf.glow, seat(leaf.node)))] : []]
    }))
  })
  return f
}
// #endregion
