// Programs in WebAssembly. A program is written straight from the boxes of a graph: first the boxes that a box needs, then its own instruction,
// as in the compiler of forty lines in chapter 19. All instructions here work on four numbers of 32 bits at once.
import { inputsOf, resultOf, boxesOf, BOXES } from './kernel.js'

// ---------------------------------------------------------------- numbers as bytes

// A whole number takes as many bytes as it needs: seven bits in each, and the eighth says whether another one follows.
const whole = n => { const list = []; do { const low = n & 127; n >>>= 7; list.push(n ? low | 128 : low) } while (n); return list }
const signed = n => { const list = []; for (;;) { const low = n & 127; n >>= 7; if (n === 0 && !(low & 64) || n === -1 && low & 64) { list.push(low); return list } list.push(low | 128) } }
const part = (id, list) => [id, ...whole(list.length), ...list], listOf = items => [...whole(items.length), ...items.flat()], named = text => listOf([...text].map(c => [c.charCodeAt(0)]))
const F4 = v => [...new Uint8Array(new Float32Array([v, v, v, v]).buffer)], I4 = v => [...new Uint8Array(new Int32Array([v, v, v, v]).buffer)]

// ---------------------------------------------------------------- the words

// #region words
// Every instruction for four numbers begins with 0xfd, and then comes its own number.
const WORDS = { splat: 0x13, eq: 0x41, lt: 0x43, gt: 0x44, le: 0x45, not: 0x4d, and: 0x4e, or: 0x50, xor: 0x51, pick: 0x52, any: 0x53, floor: 0x68, near: 0x6a, shl: 0xab, shru: 0xad, iadd: 0xae, isub: 0xb1, imul: 0xb5,
  abs: 0xe0, neg: 0xe1, sqrt: 0xe3, add: 0xe4, sub: 0xe5, mul: 0xe6, div: 0xe7, min: 0xe8, max: 0xe9, whole: 0xf8, floatS: 0xfa, float: 0xfb }
// A word does not write anything yet. It returns a node, which knows its instruction and the nodes that it needs.
let born = 0
const node = (code, args = [], more = '') => ({ code, args, more, id: born++, uses: 0, local: -1, done: false })
const plain = name => (...args) => node([0xfd, ...whole(WORDS[name])], args), shift = name => (x, n) => node([0x41, ...signed(n), 0xfd, ...whole(WORDS[name])], [x])
const w = { ...Object.fromEntries(Object.keys(WORDS).map(name => [name, plain(name)])), shl: shift('shl'), shru: shift('shru'), pick: (q, x, y) => node([0xfd, 0x52], [x, y, q]), k: v => node([0xfd, 0x0c, ...F4(v)], [], 'fixed'), i: v => node([0xfd, 0x0c, ...I4(v)], [], 'fixed') }
// #endregion
// Longer words, made of the short ones.
{
  const poly = (x, ...c) => c.slice(1).reduce((p, k) => w.add(w.mul(p, x), w.k(k)), w.k(c[0]))
  // Sine: take away whole half turns, then a short sum of powers. Good to about a millionth.
  w.sin = x => { const n = w.near(w.mul(x, w.k(1 / Math.PI))), r = w.sub(w.sub(x, w.mul(n, w.k(3.140625))), w.mul(n, w.k(Math.PI - 3.140625))), q = w.mul(r, r); return w.xor(w.add(r, w.mul(w.mul(r, q), poly(q, 2.6083159809786593e-6, -1.9810690719e-4, 8.3330785855e-3, -1.6666659715e-1))), w.shl(w.whole(n), 31)) }
  w.cos = x => w.sin(w.sub(w.k(Math.PI / 2), w.abs(x)))
  // Powers of e: split into a whole power of 2, which is written straight into the bits, and a small rest.
  w.exp = x => { x = w.min(w.k(88), w.max(w.k(-87), x)); const n = w.near(w.mul(x, w.k(Math.LOG2E))), r = w.sub(w.sub(x, w.mul(n, w.k(.693359375))), w.mul(n, w.k(-2.12194440e-4))); return w.mul(poly(r, 1.9875691500e-4, 1.3981999507e-3, 8.3334519073e-3, 4.1665795894e-2, 1.6666665459e-1, .5, 1, 1), w.shl(w.iadd(w.whole(n), w.i(127)), 23)) }
  w.log = x => { x = w.max(x, w.k(1.17549435e-38)); const half = w.lt(w.or(w.and(x, w.i(0x807fffff | 0)), w.k(.5)), w.k(.707106781186547524)), m0 = w.or(w.and(x, w.i(0x807fffff | 0)), w.k(.5)), e0 = w.floatS(w.isub(w.shru(x, 23), w.i(126))), e = w.sub(e0, w.and(half, w.k(1))), m = w.sub(w.add(m0, w.and(half, m0)), w.k(1)), z = w.mul(m, m)
    const y = w.mul(w.mul(poly(m, 7.0376836292e-2, -1.1514610310e-1, 1.1676998740e-1, -1.2420140846e-1, 1.4249322787e-1, -1.6668057665e-1, 2.0000714765e-1, -2.4999993993e-1, 3.3333331174e-1), m), z); return w.add(w.add(m, w.sub(w.sub(y, w.mul(e, w.k(2.12194440e-4))), w.mul(z, w.k(.5)))), w.mul(e, w.k(.693359375))) }
  w.pow = (x, k) => w.pick(w.le(x, w.k(0)), w.pick(w.eq(k, w.k(0)), w.k(1), w.k(0)), w.exp(w.mul(k, w.log(x))))
  w.atan2 = (y, x) => { const ax = w.abs(x), ay = w.abs(y), low = w.min(ax, ay), high = w.max(w.max(ax, ay), w.k(1e-30)), wide = w.gt(low, w.mul(high, w.k(.4142135624))), t = w.pick(wide, w.div(w.sub(low, high), w.add(low, high)), w.div(low, high)), z = w.mul(t, t)
    let a = w.add(w.mul(w.mul(poly(z, 8.05374449538e-2, -1.38776856032e-1, 1.99777106478e-1, -3.33329491539e-1), z), t), t); a = w.add(a, w.and(wide, w.k(Math.PI / 4))); a = w.pick(w.gt(ay, ax), w.sub(w.k(Math.PI / 2), a), a); a = w.pick(w.lt(x, w.k(0)), w.sub(w.k(Math.PI), a), a); return w.xor(a, w.and(y, w.i(0x80000000 | 0))) }
  const mixed = (h, n, k) => w.imul(w.xor(h, w.shru(h, n)), w.i(k)), last = h => w.mul(w.float(w.xor(h, w.shru(h, 16))), w.k(1 / 4294967295))
  w.corner = (i, j) => last(mixed(w.xor(w.imul(w.whole(i), w.i(374761393)), w.imul(w.whole(j), w.i(668265263))), 13, 1274126177))
  w.spot = (i, j, k) => last(mixed(mixed(w.xor(w.xor(w.imul(w.whole(i), w.i(374761393)), w.imul(w.whole(j), w.i(668265263))), w.imul(w.whole(k), w.i(1440662683))), 13, 1274126177), 15, 1911520717))
  // The guesses for an oval go on until none of the four points moves any more, and at most 12 times.
  w.guess = (x, y, z, a, B, C) => {
    x = w.add(w.abs(x), w.k(1e-6)); y = w.add(w.abs(y), w.k(1e-6)); z = w.add(w.abs(z), w.k(1e-6))
    const aa = w.mul(a, a), bb = w.mul(B, B), cc = w.mul(C, C), ax = w.mul(a, x), by = w.mul(B, y), cz = w.mul(C, z), least = w.min(aa, w.min(bb, cc)), length = (p, q, r) => w.sqrt(w.add(w.add(w.mul(p, p), w.mul(q, q)), w.mul(r, r)))
    const t0 = w.max(w.max(w.sub(length(ax, by, cz), w.max(aa, w.max(bb, cc))), w.sub(ax, aa)), w.max(w.sub(by, bb), w.sub(cz, cc)))
    const t = node([], [], 'slot'), u = w.div(w.k(1), w.add(t, aa)), v = w.div(w.k(1), w.add(t, bb)), q = w.div(w.k(1), w.add(t, cc)), p1 = w.mul(ax, u), p2 = w.mul(by, v), p3 = w.mul(cz, q), P = w.mul(p1, p1), Q = w.mul(p2, p2), R = w.mul(p3, p3), s = w.add(w.add(P, Q), R)
    const more = w.div(w.mul(s, w.sub(w.sqrt(s), w.k(1))), w.add(w.add(w.mul(P, u), w.mul(Q, v)), w.mul(R, q))), next = w.add(t, more), busy = w.any(w.gt(more, w.mul(w.k(1e-5), w.add(next, least))))
    // What the loop needs from outside is worked out before it begins.
    const outside = new Set(), go = n => { if (n.id < t.id) { if (n.more !== 'fixed') outside.add(n) } else n.args.forEach(go) }; go(busy); go(next)
    return Object.assign(node([], [t0, ...outside], 'loop'), { t, next, busy })
  }
}

// ---------------------------------------------------------------- one program

// #region wasm
// One loop for each kernel: read four points, work out every box, write four results, go on. A program gets the number of bytes to
// work on, the place of the fixed numbers, the places of its results, and the places of the inputs that vary from point to point.
// lazy: skip what none of the four points needs. watch: boxes that must not be without an answer. If one of them is, for any of the four, then the result is no number either.
function programOf({ f, vary, lazy = false, watch = null }, boxes) {
  const inputs = inputsOf(f), fixed = inputs.filter(n => !vary.includes(n)), results = resultOf(f), outs = results.length, takes = 2 + outs + vary.length, I = takes, K = takes + 1; let locals = takes + 2
  const code = [], put = (...bytes) => { for (const b of bytes) code.push(b) }, get = n => put(0x20, ...whole(n)), set = n => put(0x21, ...whole(n)), address = p => { get(p); get(I); put(0x6a) }
  // The inputs. They are read at the beginning of a round, because the results may be written to the same place.
  const read = new Map(), local = () => { const n = node([], [], 'slot'); n.local = locals++; n.done = true; return n }; for (const n of inputs) read.set(n, local())
  // From the boxes to nodes. Then count how often each of them is used.
  const value = new Map(); for (const v of boxesOf(f)) value.set(v, v.kind === 'number' ? w.k(v.value) : v.kind === 'truth' ? w.i(v.value ? -1 : 0) : v.kind === 'input' ? read.get(v.called) : boxes[v.kind].four(w, ...v.args.map(a => value.get(a))))
  const ends = results.map(v => value.get(v)), count = n => { if (n.uses++) return; n.args.forEach(count); if (n.more === 'loop') { count(n.next); count(n.busy); count(n.next) } }; ends.forEach(count)
  // Write a node: first what it needs, then its instruction. What is used more than once is kept in a local, which is a place with a name.
  const write = n => {
    if (n.done) { get(n.local); return }
    if (n.more === 'loop') { round(n); get(n.local); return }
    if (parted.has(n)) skip(n, parted.get(n)); else { n.args.forEach(write); put(...n.code) }
    if (n.uses > 1 && n.more !== 'fixed') { n.local = locals++; n.done = true; put(0x22, ...whole(n.local)) }
    if (watched.has(n)) { get(n.local); get(n.local); put(0xfd, 0x42); if (needs !== null) { get(needs); put(0xfd, 0x4e) } get(lost); put(0xfd, 0x50); set(lost) }
  }
  // #region skip
  // A choice needs one of its two sides, and a question that is joined by “and” to another one needs its answer only where the other one says yes. So the side that costs more is put behind an if: if none of the four points needs it, the whole side is skipped.
  // It may only be skipped if nobody else needs it. So first we look for all boxes that lead to this side alone, and whatever they take from outside is worked out before.
  let needs = null; const parted = new Map(), watched = new Set(), lost = watch?.length ? locals++ : 0; if (watch) for (const v of watch) { const n = value.get(v); if (n.more !== 'fixed' && n.more !== 'slot') { watched.add(n); n.uses = Math.max(2, n.uses) } }
  if (lazy) {
    const users = new Map(), all = [], see = n => { if (users.has(n)) return; users.set(n, []); all.push(n); n.args.forEach(a => { see(a); users.get(a).push(n) }) }; ends.forEach(see)
    const alone = (top, by) => { const own = new Set(); if (ends.includes(top) || users.get(top).some(u => u !== by)) return own; own.add(top); for (const n of all.filter(n => n.id < top.id).sort((a, b) => b.id - a.id)) if (!ends.includes(n) && users.get(n).length && users.get(n).every(u => own.has(u))) own.add(n); return own }
    const cost = own => [...own].filter(n => n.more !== 'fixed' && n.more !== 'slot').length
    if (!all.some(n => n.more === 'loop')) for (const n of all) { const kind = n.code[0] === 0xfd && n.code.length === 2 ? n.code[1] : 0; if (kind !== 0x52 && kind !== 0x4e) continue; const sides = [0, 1].map(i => ({ i, own: alone(n.args[i], n) })).sort((a, b) => cost(b.own) - cost(a.own)); if (n.args[0] !== n.args[1] && cost(sides[0].own) >= 12) parted.set(n, { ...sides[0], pick: kind === 0x52 }) }
  }
  const skip = (n, { i, own, pick }) => {
    for (const m of own) for (const a of m.args) if (!own.has(a) && a.more !== 'fixed') keep(a)
    const now = locals++, other = n.args[1 - i]; write(other); set(now); const q = pick ? n.args[2] : null, ask = pick ? locals++ : now; if (pick) { write(q); set(ask) }
    // all of them say yes, so nobody needs the second side. Or none of them does, and nobody needs the first one
    get(ask); if (pick && i === 1) put(0xfd, 0xa3, 0x01, 0x45); else put(0xfd, 0x53); put(0x04, 0x40)
    const before = needs; if (lost && [...own].some(m => watched.has(m))) { const who = locals++; get(ask); if (pick && i === 1) put(0xfd, 0x4d); if (before !== null) { get(before); put(0xfd, 0x4e) } set(who); needs = who }          // who of the four needs this side? Only they may miss an answer
    if (pick) { if (i === 1) { get(now); write(n.args[1]) } else { write(n.args[0]); get(now) } get(ask); put(0xfd, 0x52) } else { get(now); write(n.args[i]); put(0xfd, 0x4e) }
    set(now); put(0x0b); get(now); needs = before
  }
  // #endregion
  const keep = n => { if (n.done) return; n.uses = Math.max(2, n.uses); if (n.more === 'loop') { round(n); return } write(n); put(0x1a) }
  // t begins with t0. Every round gives a better t, until nobody is busy any more.
  const round = n => {
    const [t0, ...outside] = n.args; outside.forEach(keep); write(t0); n.t.local = n.local = locals++; n.t.done = true; set(n.local); put(0x41, 0); set(K)
    put(0x03, 0x40); write(n.busy); get(K); put(0x41, 1, 0x6a, 0x22, ...whole(K)); put(0x41, 12, 0x49, 0x71); write(n.next); set(n.local); put(0x0d, 0, 0x0b); n.done = true
  }
  fixed.forEach((n, i) => { get(1); put(0x2a, 2, ...whole(4 * i), 0xfd, 0x13); set(read.get(n).local) })
  put(0x41, 0); set(I); put(0x02, 0x40, 0x03, 0x40); get(I); get(0); put(0x4f, 0x0d, 1)                 // a block with a loop in it: leave it when all bytes are done
  vary.forEach((n, i) => { if (!read.has(n)) return; address(2 + outs + i); put(0xfd, 0, 2, 0); set(read.get(n).local) })
  if (lost) { put(...w.i(0).code); set(lost) }
  ends.forEach((n, i) => { address(2 + i); if (lost) put(...w.k(NaN).code); write(n); if (lost) { get(lost); put(0xfd, 0x52) } put(0xfd, 0x0b, 2, 0) })
  get(I); put(0x41, 16, 0x6a); set(I); put(0x0c, 0, 0x0b, 0x0b, 0x0b)
  const own = [2, 2, 0x7f, ...whole(locals - takes - 2), 0x7b]                                           // two whole numbers, and the rest are places for four numbers
  return { takes, code: [...own, ...code] }
}
// What stands around the programs: their types, their names, the memory, and how long everything is. shared: they work in a memory that somebody else has made, and hands over as m.memory.
export function wasmOf(list, boxes, { pages = 4, shared = false } = {}) {
  const all = list.map(p => programOf(p, boxes)), types = [...new Set(all.map(p => p.takes))]
  return Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0, ...part(1, listOf(types.map(n => [0x60, ...listOf(Array.from({ length: n }, () => [0x7f])), 0]))), ...shared ? part(2, listOf([[...named('m'), ...named('memory'), 2, 0, ...whole(pages)]])) : [], ...part(3, listOf(all.map(p => whole(types.indexOf(p.takes))))), ...shared ? [] : part(5, [1, 1, ...whole(pages), ...whole(pages)]),
    ...part(7, listOf([...shared ? [] : [[...named('memory'), 2, 0]], ...list.map((p, i) => [...named(p.name), 0, ...whole(i)])])), ...part(10, listOf(all.map(p => [...whole(p.code.length), ...p.code])))])
}
// #endregion

// ---------------------------------------------------------------- programs for tables (tables.js)

// Whoever writes nodes down. What is needed more than once is kept in a local, and what a loop needs from outside is written before it.
class Writer {
  constructor(takes) { this.takes = takes; this.code = []; this.ints = 0; this.fours = 0; this.wide = [] }
  put(...bytes) { for (const b of bytes) this.code.push(b) }
  int() { return this.takes + this.ints++ }                                  // a place for a whole number. They have to be asked for before the first place for four
  four() { const n = this.takes + this.ints + this.fours++; return n }
  get(n) { this.put(0x20, ...whole(n)) } set(n) { this.put(0x21, ...whole(n)) }
  slot() { const n = node([], [], 'slot'); n.local = this.four(); n.done = true; return n }
  count(list) { const go = n => { if (n.uses++) return; n.args.forEach(go); if (n.more === 'loop') { go(n.next); go(n.busy); go(n.next) } }; list.forEach(go) }
  write(n) {
    if (n.done) { this.get(n.local); return }
    if (n.more === 'loop') { this.round(n); this.get(n.local); return }
    n.args.forEach(a => this.write(a)); this.put(...n.code)
    if (n.uses > 1 && n.more !== 'fixed') { n.local = this.four(); n.done = true; this.put(0x22, ...whole(n.local)) }
  }
  keep(n) { if (n.done || n.more === 'fixed') return; n.uses = Math.max(2, n.uses); if (n.more === 'loop') { this.round(n); return } this.write(n); this.put(0x1a) }
  round(n) {
    const [t0, ...outside] = n.args; outside.forEach(a => this.keep(a)); this.write(t0); n.t.local = n.local = this.four(); n.t.done = true; this.set(n.local); this.put(0x41, 0); this.set(this.K)
    this.put(0x03, 0x40); this.write(n.busy); this.get(this.K); this.put(0x41, 1, 0x6a, 0x22, ...whole(this.K)); this.put(0x41, 12, 0x49, 0x71); this.write(n.next); this.set(n.local); this.put(0x0d, 0, 0x0b); n.done = true
  }
  body() { return [2, ...whole(this.ints), 0x7f, ...whole(this.fours), 0x7b, ...this.code] }
}
// From boxes to nodes. read gives the node of an input.
const nodesOf = (f, read) => { const value = new Map(); for (const v of boxesOf(f)) value.set(v, v.kind === 'number' ? w.k(v.value) : v.kind === 'truth' ? w.i(v.value ? -1 : 0) : v.kind === 'input' ? read(v.called) : BOXES[v.kind].four(w, ...v.args.map(a => value.get(a)))); return value }
// Take four lanes from two times four: 0 to 3 are those of a, and 4 to 7 those of b.
const mixed4 = (a, b, ...lanes) => node([0xfd, 0x0d, ...lanes.flatMap(l => [4 * l, 4 * l + 1, 4 * l + 2, 4 * l + 3])], [a, b])
const LOAD = [0xfd, 0], STORE = [0xfd, 0x0b], SPLAT = [0xfd, 0x09]

// #region rows of four
// One loop over the rows, four at a time. at says where in the memory a column begins, and to where the results go.
// The program gets two numbers, from and to: on which rows it works, times four.
export function rowsOf4({ f, at, to, table = null }) {
  const W = new Writer(2), I = W.int(), R = W.int(); W.K = W.int()
  const read = new Map(), names = inputsOf(f); for (const n of names) if (!read.has(n)) read.set(n, W.slot())
  const value = nodesOf(f, n => read.get(n)), ends = resultOf(f).map(v => value.get(v)), out = []
  if (!table) ends.forEach((n, i) => out.push([n, to[i], 0]))
  // The card wants the four numbers of a row side by side, and here the same number of four rows stands side by side. So a square of 16 numbers is turned over.
  else for (const { from, at } of table) { if (from.length === 1) { out.push([ends[from[0]], at, 0]); continue } const [a, b, c, d] = from.map(i => ends[i]), p = mixed4(a, b, 0, 4, 1, 5), q = mixed4(c, d, 0, 4, 1, 5), r = mixed4(a, b, 2, 6, 3, 7), s = mixed4(c, d, 2, 6, 3, 7); [mixed4(p, q, 0, 1, 4, 5), mixed4(p, q, 2, 3, 6, 7), mixed4(r, s, 0, 1, 4, 5), mixed4(r, s, 2, 3, 6, 7)].forEach((n, k) => out.push([n, at + 16 * k, 1])) }
  W.count(out.map(o => o[0]))
  for (const n of names) if (!at(n).column) { W.put(0x41, 0); W.put(...SPLAT, 2, ...whole(at(n).address)); W.set(read.get(n).local) }                  // the same number for everybody, four times
  W.get(0); W.set(I); W.put(0x02, 0x40, 0x03, 0x40); W.get(I); W.get(1); W.put(0x4f, 0x0d, 1)
  for (const n of names) if (at(n).column) { W.get(I); W.put(...LOAD, 2, ...whole(at(n).address)); W.set(read.get(n).local) }
  if (table) { W.get(I); W.put(0x41, 2, 0x74); W.set(R) }
  for (const [n] of out) W.keep(n)                                                                                                                       // first everything is worked out, and then it is written, because a result may stand in the way of an input
  for (const [n, address, by16] of out) { W.get(by16 ? R : I); W.write(n); W.put(...STORE, 2, ...whole(address)) }
  W.get(I); W.put(0x41, 16, 0x6a); W.set(I); W.put(0x0c, 0, 0x0b, 0x0b, 0x0b)
  return { takes: 2, code: W.body() }
}
// #endregion

// #region four neighbors
// The search. For every row from k0 to k1: go through three pieces of the list of neighbors, four of them at a time, and add up. In the last
// round of a piece some of the four do not belong to it any more. They are worked out like the others, and a mask keeps them out of the sums.
export function sumsOf4({ f, rate, sums, at, order, three, own }) {
  const W = new Writer(2), K = W.int(), J = W.int(), E = W.int(), C = W.int(), ROW = W.int(); W.K = W.int()
  const read = new Map(), names = inputsOf(f); for (const n of names) if (!read.has(n)) read.set(n, W.slot())
  const value = nodesOf(f, n => read.get(n)), results = resultOf(f).map(v => value.get(v)), lanes = W.slot(), me = W.slot(), ok = W.slot(), parts = [], dists = new Map(); let k = 0
  for (const s of sums) {
    if (s.kind === 'nearest') { const [v, far, q] = results.slice(k, k += 3), key = far.id + ' ' + q.id; if (!dists.has(key)) dists.set(key, { far, q, best: W.slot(), closer: W.slot() }); parts.push({ s, v, d: dists.get(key), sum: W.slot() }) }
    else parts.push({ s, v: results[k++], sum: W.slot() })
  }
  const closer = [...dists.values()].map(d => [d, w.and(w.and(ok, d.q), w.lt(d.far, d.best)), w.pick(d.closer, d.far, d.best)])
  const next = parts.map(p => [p.sum, p.s.kind === 'sum' ? w.add(p.sum, w.and(ok, p.v)) : p.s.kind === 'largest' ? w.max(p.sum, w.pick(ok, p.v, w.k(-1e30))) : w.pick(p.d.closer, p.v, p.sum)])
  W.count([...closer.flatMap(c => [c[1], c[2]]), ...next.map(n => n[1])])
  const zero = v => { W.put(0xfd, 0x0c, ...F4(v)) }, fixed = names.filter(n => !at(n).column), mine = names.filter(n => at(n).column === 'self'), theirs = names.filter(n => at(n).column === 'other')
  for (const n of fixed) { W.put(0x41, 0); W.put(...SPLAT, 2, ...whole(at(n).address)); W.set(read.get(n).local) }
  W.get(0); W.set(K); W.put(0x02, 0x40, 0x03, 0x40); W.get(K); W.get(1); W.put(0x4e, 0x0d, 1)
  // The row itself. Each of its numbers is written four times side by side, so that it can meet four neighbors.
  if (own) { W.get(K); W.put(0x41, 2, 0x74, 0x28, 2, ...whole(order)) } else W.get(K); W.put(0x41, 2, 0x74); W.set(ROW)
  for (const n of mine) { W.get(ROW); W.put(...SPLAT, 2, ...whole(at(n).address)); W.set(read.get(n).local) }
  W.get(K); W.put(0xfd, 0x11); W.set(me.local)
  // What depends on the row only is worked out before its neighbors come.
  for (const v of boxesOf(f)) { const n = value.get(v); if (n.uses && rate.get(v) < 2 && v.kind !== 'number' && v.kind !== 'truth') W.keep(n) }
  for (const p of parts) { zero(p.s.kind === 'largest' ? -1e30 : 0); W.set(p.sum.local) } for (const d of dists.values()) { zero(1e30); W.set(d.best.local) }
  W.put(0x41, 0); W.set(C); W.put(0x03, 0x40); W.get(C); W.put(0x28, 2, ...whole(three)); W.set(J); W.get(C); W.put(0x28, 2, ...whole(three + 4)); W.set(E)
  W.put(0x02, 0x40, 0x03, 0x40); W.get(J); W.get(E); W.put(0x4e, 0x0d, 1)
  W.get(J); W.put(0xfd, 0x11, 0xfd, 0x0c, ...[0, 1, 2, 3].flatMap(i => [i, 0, 0, 0]), 0xfd, ...whole(0xae)); W.set(lanes.local)
  W.get(lanes.local); W.get(E); W.put(0xfd, 0x11, 0xfd, 0x39); if (own) { W.get(lanes.local); W.get(me.local); W.put(0xfd, 0x38, 0xfd, 0x4e) } W.set(ok.local)
  for (const n of theirs) { W.get(J); W.put(0x41, 2, 0x74); W.put(...LOAD, 2, ...whole(at(n).address)); W.set(read.get(n).local) }
  for (const [d, q, far] of closer) { W.write(q); W.set(d.closer.local); W.write(far); d.next = W.four(); W.set(d.next) }
  for (const [sum, v] of next) { W.write(v); W.set(sum.local) }
  for (const [d] of closer) { W.get(d.next); W.set(d.best.local) }
  W.get(J); W.put(0x41, 4, 0x6a); W.set(J); W.put(0x0c, 0, 0x0b, 0x0b); W.get(C); W.put(0x41, 8, 0x6a, 0x22, ...whole(C), 0x41, 0, 0x28, 2, ...whole(three + 72), 0x41, 2, 0x74, 0x49, 0x0d, 0, 0x0b)          // the last number of the list says how many there are
  // Four sums become one, and of the nearest of each lane the nearest is taken.
  const turned = (a, ...l) => mixed4(a, a, ...l)
  for (const l of [[2, 3, 0, 1], [1, 0, 3, 2]]) {
    for (const d of dists.values()) { W.write(w.lt(turned(d.best, ...l), d.best)); W.set(d.closer.local) }
    for (const p of parts) { W.write(p.s.kind === 'sum' ? w.add(p.sum, turned(p.sum, ...l)) : p.s.kind === 'largest' ? w.max(p.sum, turned(p.sum, ...l)) : w.pick(p.d.closer, turned(p.sum, ...l), p.sum)); W.set(p.sum.local) }
    for (const d of dists.values()) { W.write(w.min(d.best, turned(d.best, ...l))); W.set(d.best.local) }
  }
  for (const p of parts) { W.get(ROW); W.get(p.sum.local); W.put(0xfd, 0x5a, 2, ...whole(p.s.at), 0) }
  W.get(K); W.put(0x41, 1, 0x6a); W.set(K); W.put(0x0c, 0, 0x0b, 0x0b, 0x0b)
  return { takes: 2, code: W.body() }
}
// #endregion
// A module of such programs. They all work in one memory, which belongs to the tables.
export function moduleOf(list) {
  return Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0, ...part(1, listOf([[0x60, 2, 0x7f, 0x7f, 0]])), ...part(2, listOf([[...named('all'), ...named('memory'), 2, 0, 1]])), ...part(3, listOf(list.map(() => [0]))),
    ...part(7, listOf(list.map((p, i) => [...named(p.name), 0, ...whole(i)]))), ...part(10, listOf(list.map(p => [...whole(p.code.length), ...p.code])))])
}
