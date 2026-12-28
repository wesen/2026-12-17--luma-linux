// A world whose animals are rows of tables. Every kind of animal gets a table, with one column for each number on its self, and all rules of
// a kind run as one program over these columns. world.js reads the rules, this file keeps the numbers and runs the programs, and four.js writes
// them for four rows at a time. Whoever cannot be read stays an object and lives in the same session as before.
import { api, fail, kindOf, stateOf, reader, compile, identity, walk } from './core.js'
import { partAndPlace } from './judge.js'
import { place } from './stage.js'
import { Session, TURN } from './session.js'
import { stepOf, pictureOf } from './world.js'
import { fresh, compilerReady, copyOf, passes as steps, neededOf, boxesOf, resultOf, inputsOf, runnable, jsBox, safe, HERE, isTruth, SIGNS } from './kernel.js'
import { rowsOf4, sumsOf4, moduleOf } from './four.js'
import { watch, lap, tally } from './watch.js'

const AXES = ['x', 'y', 'z'], MOVES = ['turn', 'tilt', 'roll', 'lift', 'push', 'size', 'follow'], LEAST = 5
export const SUMS = { sum: 1, largest: 1, nearest: 3 }

// ---------------------------------------------------------------- how often?

// #region rates
// How often does a box have to be worked out? 0: once in each step, for everybody. 1: once for each row. 2: once for each pair of neighbors.
// The name of an input tells it. Every other box is worked out as often as the busiest of its arguments, and a sum takes a pair back to a row.
export function ratesOf(f) {
  const rate = new Map(), is = (v, ...names) => names.some(n => v.called.startsWith(n))
  for (const v of boxesOf(f)) {
    if (v.kind in SUMS) rate.set(v, 1)                                                      // sum, largest, nearest
    else if (v.kind === 'input') rate.set(v, is(v, 'other.') ? 2 : is(v, 'self.', 'sum.') ? 1 : 0)
    else rate.set(v, Math.max(0, ...v.args.map(a => rate.get(a))))
  }
  return rate
}
// #endregion

// #region cut
// Take a piece out of a graph: everything that these boxes need. Where the piece ends, a box of another piece becomes an input with a name.
const cut = (name, wants, ends) => fresh(name, (b, c) => {
  const needed = new Set(), go = v => { if (needed.has(v)) return; needed.add(v); if (!ends.has(v)) for (const a of v.args) if (a.kind !== 'param') go(a) }, made = new Map(), names = new Map()
  wants.forEach(go)
  const input = n => { if (!names.has(n)) names.set(n, b.input(c, n)); return names.get(n) }
  for (const v of boxesOf(wants[0]?.fn ?? { entry: { values: () => [] } })) if (needed.has(v)) made.set(v, ends.has(v) ? input(ends.get(v)) : v.kind === 'input' ? input(v.called) : v.kind === 'number' ? b.number(v.value) : v.kind === 'truth' ? b.truth(v.value) : b[v.kind](...v.args.map(a => made.get(a))))
  b.give(...wants.map(v => made.get(v)))
})
// The graph of a kind, cut into the pieces that run one after another: once, then a search with its sums, and then the step of every row.
// only: some of its results, if not all are wanted.
export function piecesOf(f, name, { hoist = true, only = resultOf(f) } = {}) {
  const rate = ratesOf(f), wanted = new Set(), want = v => { if (wanted.has(v)) return; wanted.add(v); for (const a of v.args) if (a.kind !== 'param') want(a) }; only.forEach(want)
  const needed = neededOf(f).filter(v => wanted.has(v)), ends = new Map(), turn = new Map(), rounds = []
  const once = hoist ? needed.filter(v => rate.get(v) === 0 && !['number', 'truth', 'input'].includes(v.kind) && (only.includes(v) || needed.some(u => rate.get(u) > 0 && u.args.includes(v)))) : []
  once.forEach((v, i) => ends.set(v, 'once.' + i))
  // A sum whose number depends on another sum has to wait for it, so it belongs to a later round.
  for (const v of needed) { const before = Math.max(0, ...v.args.map(a => turn.get(a) ?? 0)); turn.set(v, v.kind in SUMS ? before + 1 : before) }
  let sums = 0
  for (const v of needed) if (v.kind in SUMS) { const round = rounds.find(r => r.turn === turn.get(v) && r.crowd === v.crowd) ?? (rounds.push({ turn: turn.get(v), crowd: v.crowd, sums: [] }), rounds.at(-1)); round.sums.push({ v, kind: v.kind, to: sums++ }) }
  rounds.sort((a, b) => a.turn - b.turn)
  for (const r of rounds) { r.f = cut(`${name}.near`, r.sums.flatMap(s => s.v.args), ends); for (const s of r.sums) ends.set(s.v, 'sum.' + s.to) }
  return { once: once.length ? cut(`${name}.once`, once, new Map()) : null, rounds, step: cut(`${name}.step`, only, ends), sums }
}
// #endregion

// ---------------------------------------------------------------- cells

const outside = (x, z) => x > 5000 || x < -5000 || z > 5000 || z < -5000
// #region cells
// Everybody is sorted into cells: squares on the ground, or cubes if the crowd is high as well. Whoever is nearer than side stands in the same cell
// or in one that touches it. Three cells in a row lie one behind the other in the list, so a search is 3 pieces of the list, or 9 with cubes.
// Whoever is more than five kilometers from the middle of the world stands in a last cell where nobody looks, and is alone.
export class Cells {
  constructor(n, order = new Int32Array(n + 4), pieces = new Int32Array(19)) { this.order = order; this.pieces = pieces; this.of = new Int32Array(n); this.first = new Int32Array(1024) }
  sort(x, y, z, n, side) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity, e = Infinity, f = -Infinity
    for (let i = 0; i < n; i++) { const p = x[i], q = z[i], r = y[i]; if (outside(p, q)) continue; if (p < a) a = p; if (p > b) b = p; if (q < c) c = q; if (q > d) d = q; if (r < e) e = r; if (r > f) f = r }
    if (a > b) a = b = c = d = e = f = 0
    side = Math.max(side, Math.cbrt((b - a) * (d - c) * Math.max(side, f - e) / 4e6))                                                  // whoever flies far away must not cost the memory of a million empty cells
    const cell = v => Math.floor(v / side), x0 = cell(a), z0 = cell(c), wide = cell(b) - x0 + 1, deep = cell(d) - z0 + 1, y0 = f - e > 1.5 * side ? cell(e) : null, high = y0 === null ? 1 : cell(f) - y0 + 1, all = wide * high * deep
    Object.assign(this, { side, x0, y0, z0, wide, high, deep, n, all })
    if (this.first.length < all + 3) this.first = new Int32Array(2 * all + 3)
    const { first, of, order } = this; first.fill(0, 0, all + 3)
    for (let i = 0; i < n; i++) first[(of[i] = outside(x[i], z[i]) ? all : ((cell(x[i]) - x0) * high + (y0 === null ? 0 : cell(y[i]) - y0)) * deep + cell(z[i]) - z0) + 2]++          // how many stand in each cell
    for (let k = 2; k < all + 3; k++) first[k] += first[k - 1]                                                                          // so where does each cell begin?
    for (let i = 0; i < n; i++) order[first[of[i] + 1]++] = i
    return this
  }
  // The pieces of the list around a place, each as from and to. The last number says how many numbers these are.
  around(x, y, z) { const { side } = this; return this.beside(Math.floor(x / side) - this.x0, this.y0 === null ? 0 : Math.floor(y / side) - this.y0, Math.floor(z / side) - this.z0) }
  beside(i, h, j) {
    const { first, pieces, wide, high, deep, y0 } = this, lo = Math.max(0, j - 1), hi = Math.min(deep - 1, j + 1), up = y0 === null ? 0 : 1; let k = 0
    if (lo <= hi) for (let a = Math.max(0, i - 1); a <= Math.min(wide - 1, i + 1); a++) for (let b = Math.max(0, h - up); b <= Math.min(high - 1, h + up); b++) { const c = (a * high + b) * deep, from = first[c + lo], to = first[c + hi + 1]; if (from < to) { pieces[k++] = from; pieces[k++] = to } }
    pieces[18] = k; return pieces
  }
}
// #endregion

// ---------------------------------------------------------------- the same programs as text of JavaScript, with numbers of 64 bits

const HELPERS = `const{${Object.keys(HERE)}}=M;`
// The boxes of a piece as lines. A line stands as far outside as it can: before the loops, for each row, or for each neighbor.
function linesOf(f, say, direct = false) {
  const rate = ratesOf(f), needed = new Set(neededOf(f)), boxes = boxesOf(f).filter(v => needed.has(v)), reads = new Map(), inner = new Set(), text = new Map(), out = [[], [], []]; let n = 0
  for (const v of [...boxes, f.entry.terminator]) for (const a of v.args) { reads.set(a, (reads.get(a) ?? 0) + 1); if (v !== f.entry.terminator && rate.get(a) < rate.get(v)) inner.add(a) }
  for (const v of boxes) {
    const t = v.kind === 'input' ? say(v.called) : jsBox(v, v.args.map(a => text.get(a)))
    if (v.kind === 'number' || v.kind === 'truth' || v.kind === 'input' && (direct || /^\w+$/.test(t)) || reads.get(v) < 2 && !inner.has(v) && t.length < 90) { text.set(v, t); continue }
    const own = v.kind === 'input' ? safe(v.called.replace(/^(self|other)\./, m => m === 'self.' ? '' : 'its_')).replace(/^(\d)/, '_$1') + (v.called.startsWith('other.') ? '' : '') : 'v' + n++
    out[rate.get(v)].push(`const ${own} = ${t}`); text.set(v, own)
  }
  return { out, result: resultOf(f).map(v => text.get(v)) }
}
const idle = leaf => leaf.still
const block = (lines, deep) => lines.map(l => '  '.repeat(deep) + l + '\n').join('')
const KEYS = f => inputsOf(f).filter(n => !/^(self|other|sum|once)\./.test(n))
const rowName = n => n.startsWith('self.') ? `T[${JSON.stringify(n.slice(5))}][i]` : n.startsWith('sum.') ? `S[${n.slice(4)}][i]` : n.startsWith('once.') ? `once_${n.slice(5)}` : safe(n)
const before = f => { const once = inputsOf(f).filter(n => n.startsWith('once.')), names = KEYS(f); return (once.length ? `  const ${once.map(n => `once_${n.slice(5)} = O[${n.slice(5)}]`).join(', ')}\n` : '') + (names.length ? `  const ${names.map(n => `${safe(n)} = I[${JSON.stringify(n)}]`).join(', ')}\n` : '') }
// #region near text
// One search: for each row, the sums over all its neighbors. T: the columns, N: the columns of the neighbors in the order of the cells, S: the sums.
export function nearText(r, { own }) {
  const said = n => n.startsWith('other.') ? `N[${JSON.stringify(n.split('.').slice(2).join('.'))}][j]` : rowName(n), { out, result } = linesOf(r.f, said); let k = 0
  const start = [], add = [], end = []
  for (const s of r.sums) {
    const [v, far, q] = result.slice(k, k += SUMS[s.kind]), name = 's' + s.to
    if (s.kind === 'sum') { start.push(`let ${name} = 0`); add.push(`${name} += ${v}`) }
    if (s.kind === 'largest') { start.push(`let ${name} = -1e30`); add.push(`if ((${v}) > ${name}) ${name} = ${v}`) }
    if (s.kind === 'nearest') { start.push(`let ${name} = 0, d${s.to} = Infinity`); add.push(`if ((${q}) && (${far}) < d${s.to}) { d${s.to} = ${far}; ${name} = ${v} }`) }
    end.push(`S[${s.to}][i] = ${name}`)
  }
  return `function near(T, N, S, O, I, cells, n) {
${before(r.f)}${block(out[0], 1)}  for (let i = 0; i < n; i++) {
${block(out[1], 2)}${block(start, 2)}    const c = cells.around(T['at.x'][i], T['at.y'][i], T['at.z'][i]), most = c[18]
    for (let k = 0; k < most; k += 2) for (let j = c[k]; j < c[k + 1]; j++) {
${own ? '      if (cells.order[j] === i) continue\n' : ''}${block(out[2], 3)}${block(add, 3)}    }
${block(end, 2)}  }
}`
}
// #endregion
// #region step text
// The step of every row. All sums are there already, so nobody looks at anybody any more.
export function stepText(f, name, targets) {
  const { out, result } = linesOf(f, rowName)
  return `function ${safe(name)}(T, S, O, I, n) {
${before(f)}${block(out[0], 1)}  for (let i = 0; i < n; i++) {
${block(out[1], 2)}${result.map((_, k) => `    const r${k} = ${result[k]}\n`).join('')}${result.map((_, k) => `    ${targets(k)} = r${k}\n`).join('')}  }
}`
}
// #endregion
const programmed = text => new Function('M', `${HELPERS}return ${text}`)(HERE)

// ---------------------------------------------------------------- one table

// Matrices of 16 numbers whose last row is 0 0 0 1. Which matrix leads from a to b?
const between = (a, b) => {
  const [p, q, r, , s, t, u, , v, w, x] = a, A = t * x - w * u, B = w * r - q * x, C = q * u - t * r, D = 1 / (p * A + s * B + v * C)
  const i = [A * D, B * D, C * D, (v * u - s * x) * D, (p * x - v * r) * D, (s * r - p * u) * D, (s * w - v * t) * D, (v * q - p * w) * D, (p * t - s * q) * D], out = []
  for (let c = 0; c < 4; c++) { const X = b[4 * c] - (c === 3 ? a[12] : 0), Y = b[4 * c + 1] - (c === 3 ? a[13] : 0), Z = b[4 * c + 2] - (c === 3 ? a[14] : 0); for (let k = 0; k < 3; k++) out.push(i[k] * X + i[k + 3] * Y + i[k + 6] * Z) }
  return out
}
const wide = m => [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, m[9], m[10], m[11], 1]
const times = (a, b) => { const m = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[4 * c + r] = a[r] * b[4 * c] + a[r + 4] * b[4 * c + 1] + a[r + 8] * b[4 * c + 2] + a[r + 12] * b[4 * c + 3]; return m }

// Go through everything on self that is a number. Texts and other things are told as odd.
const plainThing = v => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null }
const flat = (self, number, list, odd, front = '') => { for (const k in self) {
  if (!front && (k === 'node' || k === 'name' || k === 'mind') || k[0] === '_') continue
  const v = self[k], path = front + k
  if (typeof v === 'number' || typeof v === 'boolean') number(path, v); else if (Array.isArray(v) && v.length < 40) { list(path); flat(v, number, list, odd, path + '.') } else if (v && typeof v === 'object' && plainThing(v) && front.split('.').length < 4) flat(v, number, list, odd, path + '.'); else odd(path, v === null || v === undefined ? 'nothing' : `a ${kindOf(v)}`)
} }

// Is this list one number all the way? Then here it is.
const same = (a, close = 0) => { if (!a) return undefined; const v = a[0]; for (let r = 1; r < a.length; r++) if (Math.abs(a[r] - v) > close) return undefined; return Math.abs(v) < close ? 0 : close ? +v.toFixed(9) : v }
// #region table
export class Table {
  constructor(name, nodes, settle) {
    const n = nodes.length, { part } = nodes[0]
    Object.assign(this, { name, nodes, n, settle, acts: part.acts, keeps: part.keeps, model: nodes[0], columns: [], data: {}, lists: new Set(), odd: new Map(), own: new Set() })
    const put = (path, r, v) => { let c = this.data[path]; if (!c) { if (r) return this.odd.set(path, 'not there in every row'); c = this.data[path] = new Float64Array(n); this.columns.push({ path, truth: typeof v === 'boolean', filled: 0 }) } c[r] = +v; this.columns.find(q => q.path === path).filled++ }
    nodes.forEach(({ self, context }, r) => {
      flat(self, (path, v) => put(path, r, v), path => this.lists.add(path), (path, what) => this.odd.set(path, what))
      for (const act of part.acts) if (act.circuit) for (const q of act.circuit.senses) if (q.from !== null) put(`mind.${act.circuit.id}.on.${q.name}`, r, !!self.mind?.[act.circuit.id]?.on[q.name])
    })
    this.columns = this.columns.filter(c => c.filled === n || (this.odd.set(c.path, 'not there in every row'), delete this.data[c.path], false))
    // What a lambda can ask about the copy itself: its number, and where it was put at the start.
    const born = { '#i': c => c.i, '#n': c => c.n, '#k': c => c.k, '#at.x': c => c.m[12], '#at.y': c => c.m[13], '#at.z': c => c.m[14] }
    for (const path in born) { this.data[path] = Float64Array.from(nodes, q => born[path](q.context)); this.own.add(path) }
    this.leaves = this.bodies()
  }
  // #endregion
  // #region bodies
  // The pieces of a body that are drawn, and for each of them the way from the animal to it. Whatever never moves becomes one matrix.
  bodies() {
    const { nodes, n } = this, leaves = [], numbers = (path, f) => { const all = Array.from({ length: 12 }, () => new Float64Array(n)); for (let r = 0; r < n; r++) f(r).forEach((v, i) => { all[i][r] = v }); all.forEach((a, i) => { this.data[`${path}.${i}`] = a; this.own.add(`${path}.${i}`) }) }
    const single = (path, f) => { this.data[path] = Float64Array.from({ length: n }, (_, r) => f(r)); this.own.add(path); return path }
    let count = 0
    // all: this piece in every row. chain: how one comes here. from: the last frame that is settled already, in every row.
    const visit = (all, chain, from, key) => {
      const [node] = all, moving = node.live.filter(k => MOVES.includes(k)), other = node.live.filter(k => !MOVES.includes(k) && k !== 'glow')
      if (node !== nodes[0] && (node.part.acts.length || node.part.keeps.length)) this.cannot(`'${node.name}' sits on it and acts by itself`)
      if (other.length) this.cannot(`.${other[0]}() of '${node.name}' is a live setting, and a table can only move things and let them glow`)
      if (node.pose || all.some(a => a.pose)) this.cannot('it grows')
      let steps = chain, start = from
      if (node === nodes[0] && !moving.length) { const k = count++; numbers(`leaf.${k}`, r => { const m = this.settle(Object.assign(Object.create(nodes[r]), { from: identity() })); return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]] }); steps = [{ key, still: `leaf.${k}` }]; start = nodes.map(a => a.matrix) }
      if (moving.length) {
        if (moving.includes('follow') || node.part.seat) this.cannot(`'${node.name}' follows a live lambda`)
        const { follow } = node.move, k = count++
        if (node !== nodes[0]) numbers(`leaf.${k}`, r => between(from[r], follow ? times(all[r].from, follow.length === 16 ? follow : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...follow, 1]) : all[r].from))
        const settings = {}; for (const m of MOVES) { if (m === 'follow') continue; if (moving.includes(m)) settings[m] = node.part.set[m]; else if (node.move[m] !== undefined) settings[m] = Array.isArray(node.move[m]) ? node.move[m].map((_, i) => single(`leaf.${k}.${m}.${i}`, r => all[r].move[m][i])) : single(`leaf.${k}.${m}`, r => all[r].move[m]) }
        steps = [...chain, ...node === nodes[0] ? [] : [{ key: key + ' at', still: `leaf.${k}` }], { key: key + ' moves', live: { node, settings } }]; start = all.map(a => a.matrix)
      }
      const place = () => { if (node === nodes[0] || moving.length) return steps; const k = count++; numbers(`leaf.${k}`, r => between(start[r], all[r].matrix)); return [...steps, { key: key + ' still', still: `leaf.${k}` }] }
      if (node.shape) leaves.push({ name: node.name, node, all, glow: node.live.includes('glow') ? node.part.set.glow : null, chain: place() })
      node.lines.forEach((line, i) => line.kids.forEach((_, j) => visit(all.map(a => a.lines[i].kids[j]), steps, start, `${key}/${i}.${j}`)))
    }
    visit(nodes, [], null, this.name)
    return leaves
  }
  cannot(why) { throw Object.assign(new Error(why), { code: 'E330' }) }
  // #endregion

  // ---- reading the rules, and making the programs smaller
  read(world) {
    if (this.odd.size) for (const path of ['at.x', 'frame']) if (this.odd.has(path)) this.cannot(`self.${path} is ${this.odd.get(path)}`)
    if ('frame.0' in this.data) this.cannot('it turns in all directions, with a frame of its own')
    this.crowds = new Map(); const mine = { ...world, lists: this.lists, crowds: this.crowds }
    const { f, writes } = stepOf(this, mine); this.raw = f; this.writes = writes; this.drawn = pictureOf(this, this.leaves, mine)
  }
  // Is this column the same in all rows? Then here is its number.
  same(path) { return same(this.data[path], path.startsWith('leaf.') ? 1e-7 : 0) }

  // #region passes
  // Everything that can be done to a program before it runs. without: the names of passes that shall be left out.
  smaller(without = []) {
    const f = copyOf(this.raw), g = copyOf(this.drawn), told = [], P = steps(), run = (name, work, says = name) => { if (without.includes(name)) return; const was = neededOf(f).length + neededOf(g).length; work(); told.push({ name: says, before: was, after: neededOf(f).length + neededOf(g).length }) }
    const mine = `other.${this.name}.`, fill = (h, known, others = () => undefined) => { for (const v of boxesOf(h)) if (v.kind === 'input') { const { called } = v, k = called.startsWith('self.') ? known(called.slice(5)) : called.startsWith(mine) && !called.slice(mine.length).includes('#') ? known(called.slice(mine.length)) : called.startsWith('other.') ? others(called) : undefined; if (k !== undefined) v.replaceWith(b => b.number(k)) } }
    for (const h of [f, g]) h.apply(P.drop)
    // A column that nobody writes and that is the same in every row is a number, in my own row and in that of a neighbor.
    const others = called => { const who = [...this.world.session.targets.keys()].find(n => called.startsWith(`other.${n}.`)), path = called.slice(7 + (who?.length ?? 0)), t = this.world.session.targets.get(who); return !t || (t.table ? t.table.writes.includes(path) : t.moves) ? undefined : same(t.data[path]) }
    run('known columns', () => { for (const h of [f, g]) fill(h, path => this.writes.includes(path) ? undefined : this.same(path), others) })
    // Some columns are written in every step, and still never change: whoever has no speed and no force stays where it is. Assume this of every column that is
    // the same in all rows, put its number in, and look what the step makes of it. Where another number comes out, the assumption was wrong, and all is tried again without it.
    this.changes = [...this.writes]
    // #region standing
    // A column that is the same in every row and is written all the same: does a step leave it as it is? Assume it for all of them at once, and make the graph smaller.
    // Wherever another number than the assumed one comes out, the assumption was wrong. Then go on without this column, until all assumptions that are left are right.
    run('what stands still', () => {
      const guess = new Map(this.writes.map(path => [path, this.same(path)]).filter(([, k]) => k !== undefined)); let out
      for (;;) {
        const h = copyOf(f); fill(h, path => guess.get(path)); h.apply(P.both); out = resultOf(h)
        const wrong = this.writes.filter((path, i) => guess.has(path) && !(out[i].kind === 'number' && out[i].value === guess.get(path)))
        if (!wrong.length) break
        wrong.forEach(path => guess.delete(path))
      }
      for (const h of [f, g]) fill(h, path => guess.get(path))
      // What is left to write: the columns that nobody has assumed, except for those that get back the number that they had.
      const left = this.writes.map((path, i) => [path, i]).filter(([path, i]) => !guess.has(path) && !(out[i].kind === 'input' && out[i].called === 'self.' + path))
      const all = resultOf(f).slice(); f.entry.terminator.erase(); f.builder().give(...left.map(([, i]) => all[i])); f.apply(P.drop); this.changes = left.map(([path]) => path)
    })
    // #endregion
    // near('dart', 1.5) and near('dart', 3) ask for the same animals. Whoever is within 1.5 meters is also within 3, and every sum tests the distance by itself.
    run('one search', () => { const far = new Map(); for (const { name, within } of this.crowds.values()) far.set(name, Math.max(far.get(name) ?? 0, within)); for (const v of boxesOf(f)) if (v.kind in SUMS) { const { name } = this.crowds.get(v.crowd), key = `${name} ${far.get(name)}`; if (key !== v.crowd) v.replaceWith(b => b[v.kind](...v.args, key)) } })
    run('smaller', () => { for (const h of [f, g]) h.apply(P.both) })
    for (const h of [f, g]) h.apply(P.open())                                                     // noise, distances and so on become boxes too. This is no choice: the programs know only boxes
    run('smaller', () => { for (const h of [f, g]) h.apply(P.both) }, 'smaller, once more')
    run('share', () => { for (const h of [f, g]) h.apply(P.share) })
    for (const h of [f, g]) h.apply(P.drop)
    // Some pieces never move, or only their glow changes. Then their matrix is worked out once, and never again.
    const moves = new Map(), alive = v => { if (!moves.has(v)) moves.set(v, v.kind === 'input' ? !v.called.startsWith('self.') || this.changes.includes(v.called.slice(5)) : v.args.some(a => a.kind !== 'param' && alive(a))); return moves.get(v) }, every = resultOf(g), idle = !without.includes('what stands still'); let at = 0
    this.leaves.forEach(leaf => { const own = every.slice(at, at + 12); leaf.at = at; leaf.still = idle && !own.some(alive); at += leaf.glow ? 13 : 12 })
    this.f = f; this.g = g; this.told = told; this.without = without
    this.pieces = piecesOf(f, this.name, { hoist: !without.includes('once') }); this.poses = piecesOf(g, this.name + '.picture', { hoist: !without.includes('once'), only: this.leaves.flatMap(leaf => { const r = every.slice(leaf.at, leaf.at + (leaf.glow ? 13 : 12)); return leaf.still ? r.slice(12) : r }) })
    this.once_ = this.leaves.some(l => l.still) ? piecesOf(g, this.name + '.still', { only: this.leaves.flatMap(l => l.still ? every.slice(l.at, l.at + 12) : []) }) : null
    return this
  }
  // #endregion

  // ---- running
  // #region start
  // The programs, and memory for everything that they read and write. Here they are written in JavaScript, and count with 64 bits.
  start() {
    const { n, pieces, poses } = this
    this.once = pieces.once && runnable(pieces.once); this.sums = Array.from({ length: pieces.sums }, () => new Float64Array(n + 4))
    for (const r of pieces.rounds) r.run = programmed(nearText(r, { own: this.targetOf(r).table === this }))
    this.step = programmed(stepText(pieces.step, this.name, k => `T[${JSON.stringify(this.changes[k])}][i]`))
    this.posed = poses.once && runnable(poses.once); 
    this.pose = this.posing(poses.step, leaf => !leaf.still)
    this.rows = this.leaves.map(leaf => ({ iA: new Float32Array(4 * n), iB: new Float32Array(4 * n), iC: new Float32Array(4 * n), glow: leaf.glow && new Float32Array(n) }))
  }
  // The program that writes the rows of all pieces, or of some of them.
  posing(f, which) { const places = this.leaves.flatMap((leaf, l) => [...which(leaf) ? ['iA', 'iB', 'iC'].flatMap(a => [0, 1, 2, 3].map(i => `P[${l}].${a}[4 * i + ${i}]`)) : [], ...leaf.glow && which !== idle ? [`P[${l}].glow[i]`] : []]); return programmed(stepText(f, this.name + '_picture', k => places[k]).replace('(T, S,', '(T, P,')) }
  // What never moves is written now.
  settled() { if (!this.once_) return; const { once, step } = this.once_, O = once ? [runnable(once)()].flat() : []; this.posing(step, idle)(this.data, this.rows, O, {}, this.n) }
  // #region start four
  // The same for four rows at a time, with 32 bits. First everything gets a place in the memory, and then the programs are written, because the places stand in them.
  plan(room) {
    const { n, pieces, poses } = this, columns = new Map(), column = path => { if (!columns.has(path)) columns.set(path, room.take(n)); return columns.get(path) }, all = [...pieces.rounds.map(r => r.f), pieces.step, poses.step]
    for (const f of all) for (const name of inputsOf(f)) if (name.startsWith('self.')) column(name.slice(5)); for (const path of this.changes) column(path)
    const sums = Array.from({ length: pieces.sums }, () => room.take(n)), fixed = new Map(), number = (name, from) => { const key = from + name; if (!fixed.has(key)) fixed.set(key, room.take(1)); return fixed.get(key) }
    const rows = this.leaves.map(leaf => ({ iA: room.take(4 * n), iB: room.take(4 * n), iC: room.take(4 * n), glow: leaf.glow && room.take(n) }))
    const at = from => name => name.startsWith('self.') ? { column: 'self', address: column(name.slice(5)) } : name.startsWith('sum.') ? { column: 'self', address: sums[+name.slice(4)] } : { column: false, address: number(name, from) }
    this.places = { columns, sums, fixed, rows, at }
  }
  start4(room) {
    const { n, pieces, poses, places } = this, list = [], own = r => this.targetOf(r).table === this
    pieces.rounds.forEach((r, i) => { const t = this.targetOf(r), k = t.kept.get(+r.crowd.split(' ').at(-1)), at = places.at(''); list.push({ name: 'near' + i, ...sumsOf4({ f: r.f, rate: ratesOf(r.f), sums: r.sums.map(s => ({ kind: s.kind, at: places.sums[s.to] })), at: name => name.startsWith('other.') ? { column: 'other', address: k.places[name.slice(7 + t.name.length)] } : at(name), order: k.orderAt, three: k.threeAt, own: own(r) }) }) })
    list.push({ name: 'step', ...rowsOf4({ f: pieces.step, at: places.at(''), to: this.changes.map(path => places.columns.get(path)) }) })
    let k = 0; const table = places.rows.flatMap((p, l) => [...this.leaves[l].still ? [] : ['iA', 'iB', 'iC'].map(a => ({ from: [k++, k++, k++, k++], at: p[a] })), ...p.glow ? [{ from: [k++], at: p.glow }] : []]); list.push({ name: 'pose', ...rowsOf4({ f: poses.step, at: places.at('picture '), table }) })
    this.bytes = moduleOf(list); const made = new WebAssembly.Instance(new WebAssembly.Module(this.bytes), { all: { memory: room.memory } }).exports, end = 4 * n + 15 & ~15
    for (const [path, at] of places.columns) { const a = room.floats(at, n); a.set(this.data[path]); this.data[path] = a }
    this.sums = places.sums.map(at => room.floats(at, n)); this.rows = places.rows.map(p => Object.fromEntries(Object.entries(p).map(([a, at]) => [a, at && room.floats(at, a === 'glow' ? n : 4 * n)])))
    // The numbers that are the same for everybody stand in the memory, too.
    const tell = (from, f, I, O) => { for (const [key, at] of places.fixed) if (from ? key.startsWith(from) : !key.startsWith('picture ')) { const name = key.slice(from.length); room.all[at / 4] = name.startsWith('once.') ? O[+name.slice(5)] : I[name] ?? fail('E331', `nobody says what ${name} is`) } }
    this.once = pieces.once && runnable(pieces.once); this.posed = poses.once && runnable(poses.once)
    pieces.rounds.forEach((r, i) => { const near = made['near' + i], mine = own(r); r.run = (data, seen, sums, O, I, cells) => {
      if (mine) { const { first, wide, high, deep } = cells; for (let a = 0, c = 0; a < wide; a++) for (let h = 0; h < high; h++) for (let b = 0; b < deep; b++, c++) if (first[c] < first[c + 1]) { cells.beside(a, h, b); near(first[c], first[c + 1]) } if (first[cells.all] < first[cells.all + 1]) { cells.pieces[18] = 0; near(first[cells.all], first[cells.all + 1]) } }          // all rows of one cell have the same neighbors
      else if (cells.all <= 9) { cells.pieces[0] = 0; cells.pieces[1] = cells.n; cells.pieces[18] = 2; near(0, n) }
      else { const x = data['at.x'], y = data['at.y'], z = data['at.z']; for (let i = 0; i < n; i++) { cells.around(x[i], y[i], z[i]); if (cells.pieces[18]) near(i, i + 1); else for (const s of r.sums) this.sums[s.to][i] = s.kind === 'largest' ? -1e30 : 0 } }
    } })
    this.tell = tell; this.step = (T, S, O, I) => made.step(0, end); this.pose = (T, P, O, I) => { tell('picture ', null, I, O); made.pose(0, end) }
  }
  // #endregion
  targetOf(r) { return this.world.target(this.crowds.get(r.crowd)?.name ?? r.crowd.replace(/ [^ ]*$/, '')) }
  values(f, I) { const names = inputsOf(f); return names.map(n => I[n] ?? fail('E331', `nobody says what ${n} is`)) }
  // Everybody looks around. Nothing is changed yet, except for the sums.
  look(I) {
    const { pieces } = this; this.O = this.once ? [this.once(...this.values(pieces.once, I))].flat() : []; this.tell?.('', null, I, this.O)
    for (const r of pieces.rounds) { const target = this.targetOf(r), { cells, seen } = target.sorted(+r.crowd.split(' ').at(-1)); r.run(this.data, seen, this.sums, this.O, I, cells, this.n) }
  }
  // Everybody moves.
  move(I) { this.step(this.data, this.sums, this.O, I, this.n); this.moves++ }
  // #endregion
}

// #region target
// Whoever a rule asks about: another table, or some copies that live outside of all tables. Their places are written into columns, too.
class Target {
  constructor(name, { table = null, nodes = table.nodes, few = false }) {
    Object.assign(this, { name, table, nodes, n: nodes.length, few }); this.kept = new Map()
    if (table) { this.columns = table.columns; this.lists = table.lists; this.data = table.data; return }
    this.moves = nodes.some(q => q.self); this.lists = new Set(); this.data = {}; const put = (path, r, v) => { (this.data[path] ??= new Float64Array(this.n))[r] = +v }
    this.gather = () => nodes.forEach((q, r) => { if (q.self) flat(q.self, (path, v) => put(path, r, v), path => this.lists.add(path), () => {}); else { put('at.x', r, q.matrix[12]); put('at.y', r, q.matrix[13]); put('at.z', r, q.matrix[14]) } })
    this.gather(); this.columns = this.moves ? Object.keys(this.data).map(path => ({ path, truth: false })) : []
  }
  // One number of one of them, as a box. A few that never move are numbers of the program itself.
  single(rule, r, path) { return this.moves ? rule.input(`only.${this.name}.${r}.${path}`) : rule.number(this.data[path][r]) }
  row(rule, r, path) { return this.few ? this.single(rule, r, path) : rule.input(`other.${this.name}.${path}`) }
  tell(I) { if (this.table || this.n > 4 || !this.moves) return; for (const path in this.data) for (let r = 0; r < this.n; r++) I[`only.${this.name}.${r}.${path}`] = this.data[path][r] }
  // A place in the memory for the list of neighbors, and for every column that somebody asks about.
  plan(side, room) { if (!this.kept.has(side)) this.kept.set(side, { cells: null, seen: {}, at: -1, orderAt: room.take(this.n), threeAt: room.take(19), places: Object.fromEntries([...this.asked].map(path => [path, room.take(this.n)])) }) }
  // Sorted into cells of this size, with the columns in the order of the cells.
  sorted(side) {
    const now = this.world.steps; let k = this.kept.get(side); if (!k) this.kept.set(side, k = { cells: new Cells(this.n), seen: {}, at: -1 })
    if (k.places && !k.cells) { const { room } = this.world; k.cells = new Cells(this.n, room.ints(k.orderAt, this.n), room.ints(k.threeAt, 19)); for (const path in k.places) k.seen[path] = room.floats(k.places[path], this.n) }
    const changes = path => !this.table ? this.moves : this.table.changes.includes(path), first = k.at < 0
    if (k.at === now) return k
    if (first || AXES.some(a => changes('at.' + a))) { k.cells.sort(this.data['at.x'], this.data['at.y'], this.data['at.z'], this.n, side === Infinity ? 1e9 : side); k.sorts = (k.sorts ?? 0) + 1 } else if (!this.asked.some(changes)) { k.at = now; return k }
    const again = first || AXES.some(a => changes('at.' + a)); k.at = now
    for (const path of this.asked) { if (!again && !changes(path)) continue; const from = this.data[path], to = k.seen[path] ??= new Float64Array(this.n + 4), { order } = k.cells; for (let j = 0; j < this.n; j++) to[j] = from[order[j]] }
    return k
  }
}
// #endregion

// One memory for all programs. Everything gets its place first, and then the memory is made as large as it has to be. Three numbers behind each column are free,
// because a program always works on four.
class Room {
  size = 16
  take(n) { const at = this.size; this.size += 4 * (n + 7 & ~3); return at }
  open() { this.memory = new WebAssembly.Memory({ initial: Math.ceil(this.size / 65536) }); this.all = new Float32Array(this.memory.buffer) }
  floats(at, n) { return new Float32Array(this.memory.buffer, at, n) }
  ints(at, n) { return new Int32Array(this.memory.buffer, at, n) }
}

// ---------------------------------------------------------------- the session

const ids = new WeakMap(); let born = 0
const idOf = o => { if (!ids.has(o)) ids.set(o, ++born); return ids.get(o) }
// Two animals share a table if they have the same rules and the same pieces.
const likeness = node => { const out = []; const go = n => { out.push(idOf(n.part)); n.lines.forEach((l, i) => { out.push('(' + i); l.kids.forEach(go); out.push(')') }) }; go(node); return out.join(' ') }

// #region together
// The same rules as in session.js, with one difference: everybody sees the others as they were when the step began.
export class Together extends Session {
  shown(node) { return node.then ?? node.self }
  begin(dt) { for (const n of this.agents) { const { at, velocity } = n.self; n.then = Object.assign(Object.create(n.self), { at: { ...at }, velocity: { ...velocity }, ...Object.fromEntries(Object.entries(n.self).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean')) }) } return super.begin(dt) }
}
// #endregion

// #region tables
export class Tables extends Together {
  constructor(graph, options = {}) { super(graph, options); this.land = options.land ?? 0; this.choices = options.choices ?? {}; this.tables = []; this.left = []; this.steps = 0; this.ready = false }
  // For the way back, the columns that change are enough. After it, everybody has to be sorted anew.
  more() { return { steps: this.steps, columns: this.tables.map(T => T.changes.map(path => T.data[path].slice())) } }
  back({ columns, ...was }) { super.back(was); this.tables.forEach((T, i) => T.changes.forEach((path, k) => T.data[path].set(columns[i][k]))); for (const t of this.targets?.values() ?? []) for (const k of t.kept.values()) k.at = -1 }
  tick(dt, pointer = { at: { x: 99, y: 0, z: 99 }, on: false }) {
    if (this.recount || this.tables.some(T => T.stale)) this.release()                   // somebody has written into a column that the programs take for granted, or has come or gone. They have to be made anew
    if (!this.ready) this.settleIn(pointer)
    dt = this.begin(dt); this.steps++
    const I = this.I = { dt, t: this.now, 'pointer.at.x': pointer.at.x, 'pointer.at.y': pointer.at.y ?? 0, 'pointer.at.z': pointer.at.z, 'pointer.on': +!!pointer.on }
    for (const k in this.graph.values) I['p.' + k] = +this.graph.values[k]
    for (const t of this.targets.values()) { if (t.moves) t.gather(); t.tell?.(I) }
    const moving = dt > 0 ? this.tables : []                                         // in the first picture of a page no time has passed. Nobody moves, and a speed would be a division by zero
    for (const T of moving) { lap('look ' + T.name); T.look(I) }
    this.everybody(dt, pointer)                                                     // whoever is not in a table still sees all rows as they were
    for (const T of moving) { lap('step ' + T.name); T.move(I) }
    this.end()
  }
  // #endregion
  // Before the first step, every rule runs once while no time passes and nobody is near. Nothing moves, and no number changes, but whatever a rule keeps on self
  // is there afterwards, and with it all columns of the table.
  silent(nodes, pointer, alone = true) {
    // Some rules take for granted that somebody is near. Those get an honest answer, which takes longer.
    if (alone) try { return this.silent(nodes, pointer, false) } catch { return this.silent(nodes, pointer, null) }
    for (const node of nodes) { const { self } = node, c = node.context, was = []; flat(self, (path, v) => was.push([path, v]), () => {}, () => {}); Object.assign(c, { self, dt: 0, t: this.now, pointer, world: this, near: (name, within) => alone === null ? this.near(self, name, within) : [], others: (name, within) => alone === null ? this.around(name, self, within) : [], from: { ...self.at }, send() {}, heard: () => 0 }); c.setting = 'act' + Math.floor(this.now * 4); for (const act of node.part.acts) act(c); for (const keep of node.part.keeps) { const { up } = keep(c); if (up) self.up = [...up] } TURN({ self, dt: 0 })
      for (const [path, v] of was) { const names = path.split('.'), last = names.pop(), o = names.reduce((o, k) => o?.[k], self); if (o && typeof o === 'object' && last in o) o[last] = v } }          // nothing has happened yet: whatever was there before keeps its number
  }
  // Sort all animals into tables, read their rules, and make the programs.
  settleIn(pointer) {
    this.ready = true; if (!compilerReady()) { this.left = [{ name: 'everybody', n: this.agents.length, why: 'the compiler has not been loaded' }]; return }
    const groups = new Map(), without = this.choices.without ?? []
    for (const node of this.agents) { const key = `${node.alias} ${likeness(node)}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(node) }
    const least = this.choices.least ?? LEAST; for (const g of groups.values()) if (g.length < least) this.left.push({ name: g[0].alias, n: g.length, why: `there ${g.length === 1 ? 'is only one' : `are only ${g.length}`}, and a table is made from ${least} on` })
    let kinds = [...groups.values()].filter(g => g.length >= least).map(g => { try { this.silent(g, pointer); return new Table(g[0].alias, g, this.graph.settle) } catch (e) { if (!e.code) throw e; this.leave(g, e) } }).filter(Boolean)
    // One kind asks about another. If the other turns out to be unreadable, everything is read once more, because it is an object then.
    for (;;) {
      this.targets = new Map(); const out = []
      const world = this.world = { land: this.land, water: this.water, target: name => this.targetFor(name, kinds), session: this }
      for (const T of kinds) try { T.world = world; T.read(world) } catch (e) { if (!e.code) throw e; out.push(T); this.leave(T.nodes, e) }
      if (!out.length) break
      kinds = kinds.filter(T => !out.includes(T))
    }
    this.tables = kinds; const within = new Set(kinds.flatMap(T => T.nodes))
    for (const T of kinds) T.smaller(without)
    for (const t of this.targets.values()) { t.world = this; t.asked = [...new Set(kinds.flatMap(T => T.pieces.rounds.flatMap(r => inputsOf(r.f).filter(n => n.startsWith(`other.${t.name}.`)).map(n => n.slice(7 + t.name.length)))))] }
    if (without.includes('four at once')) for (const T of kinds) T.start()
    else {
      const room = this.room = new Room(); for (const T of kinds) { T.plan(room); for (const r of T.pieces.rounds) T.targetOf(r).plan(+r.crowd.split(' ').at(-1), room) }
      room.open(); for (const T of kinds) T.start4(room); for (const t of this.targets.values()) if (t.table) t.data = t.table.data
    }
    for (const T of kinds) { T.settled(); T.moves = 0; T.nodes.forEach((node, r) => { node.row = r; node.table = T; node.then = null; node.self = dressed(T, r, node) }) }
    this.agents = this.agents.filter(n => !within.has(n))
  }
  // Somebody comes or goes. If a rule of a table asks about this kind, it has to learn about it. If that happens all the time, whoever asks stays an object.
  spawn(child, how) { const node = super.spawn(child, how); if (node) this.counted(node); return node }
  remove(node) { const undo = super.remove(node); this.counted(node); return () => { undo(); this.counted(node) } }
  counted({ name, alias }) {
    const asked = [name, alias].find(n => this.targets?.has(n) || this.tables.some(T => T.name === n)); if (!asked || this.given) return
    this.recount = true; const list = this.recounts ??= []; list.push([asked, this.now]); while (list[0][1] < this.now - 20) list.shift(); if (list.filter(([n]) => n === asked).length > 4) (this.restless ??= new Set()).add(asked)
  }
  leave(nodes, e) { this.left.push({ name: nodes[0].alias, n: nodes.length, why: [e.message, e.hint].filter(Boolean).join('. ') }) }
  targetFor(name, kinds) {
    if (this.targets.has(name)) return this.targets.get(name)
    const said = why => { this.targets.set(name, { why }); return this.targets.get(name) }
    if (this.restless?.has(name)) return said(`the number of '${name}' changes all the time`)
    if (this.given && Object.entries(this.given.things).some(([k, p]) => k === name || stateOf(p).name === name)) return said(`somebody can put down another '${name}' at any time`)          // a shared world (share.js) has to be able to go back
    const nodes = this.graph.find(name), table = kinds.find(T => T.nodes[0].alias === name || T.nodes[0].name === name), few = !table && nodes.length <= 4 && !(this.choices.without ?? []).includes('a few')
    const t = !nodes.length ? { n: 0 } : table && table.n !== nodes.length ? { why: `there are several kinds of '${name}', and a search can only look into one table` } : new Target(name, table ? { table } : { nodes, few })
    this.targets.set(name, t); return t
  }
  // Take everybody out of the tables again. The next step begins with objects, and sorts them anew.
  release() {
    for (const T of this.tables) T.nodes.forEach((node, r) => { const self = { name: node.name, node }; for (const { path, truth } of T.columns) { const names = path.split('.'); let o = self; names.slice(0, -1).forEach((k, i) => { o = o[k] ??= /^\d+$/.test(names[i + 1]) ? [] : {} }); o[names.at(-1)] = truth ? !!T.data[path][r] : T.data[path][r] } node.self = self; node.table = null; this.agents.push(node) })
    this.tables = []; this.left = []; this.ready = this.recount = false; this.sifted = null
  }
  // #region draw
  // The stage lists all copies that act or have live settings, and goes through them one by one. Whoever lives in a table is taken off these lists.
  adopt(stage) {
    if (stage.acting === this.sifted || !this.tables.length) return
    const carried = new Set(); for (const T of this.tables) { for (const node of T.nodes) walk(node, n => { if (n.live.length) carried.add(n) }); T.slots = null }
    stage.moving = stage.moving.filter(n => !carried.has(n)); stage.acting = this.sifted = stage.acting.filter(n => !n.table)
  }
  // The rows of a table go straight into the lists that the card gets.
  draw(stage, time) {
    if (!this.tables.length || !this.I) return
    this.poses(time)
    for (const T of this.tables) {
      T.slots ??= T.leaves.map(({ all }) => { const mesh = stage.meshes.get(all[0].slot[0]), first = all[0].slot[1], step = all.length > 1 ? all[1].slot[1] - first : 1; return { mesh, first, step, even: all.every((n, r) => n.slot[1] === first + step * r), all } })
      T.slots.forEach((slot, l) => {
        const { mesh, first, step, even, all } = slot, a = mesh.geometry.attributes, P = T.rows[l], { still } = T.leaves[l]
        if (still && slot.written) { } else if (even && step === 1) { a.iA.array.set(P.iA, 4 * first); a.iB.array.set(P.iB, 4 * first); a.iC.array.set(P.iC, 4 * first) }
        else for (const k of ['iA', 'iB', 'iC']) { const to = a[k].array, from = P[k]; for (let r = 0; r < T.n; r++) { const o = 4 * (even ? first + step * r : all[r].slot[1]); to[o] = from[4 * r]; to[o + 1] = from[4 * r + 1]; to[o + 2] = from[4 * r + 2]; to[o + 3] = from[4 * r + 3] } }
        if (P.glow) { const to = a.iData.array; for (let r = 0; r < T.n; r++) to[4 * all[r].slot[1] + 2] = P.glow[r] }
        if (!(still && slot.written) || P.glow) stage.changed(mesh, first, first + step * (T.n - 1), [...still && slot.written ? [] : ['iA', 'iB', 'iC'], ...P.glow ? ['iData'] : []]); slot.written = true
      })
    }
    // A few of them carry a lamp that lights what is around it. For those, the stage wants the matrix itself.
    for (const { node } of stage.lit ?? []) { const slot = node.slot, mesh = slot && stage.meshes.get(slot[0]); if (!mesh) continue; let a = node; while (a && !a.table) a = a.up; if (!a) continue; const { iA, iB, iC, iData } = mesh.geometry.attributes, o = 4 * slot[1]; [iA, iB, iC].forEach((q, k) => { for (let c = 0; c < 4; c++) node.matrix[4 * c + k] = q.array[o + c] }); node.paint.glow = iData.array[o + 2] }
  }
  // #endregion
  // Everybody whom the tables carry, for the stage: the rows of its pieces, as they are drawn now.
  poses(time) { const I = { ...this.I, time }; for (const T of this.tables) { lap('pose ' + T.name); const O = T.posed ? [T.posed(...T.values(T.poses.once, I))].flat() : []; T.pose(T.data, T.rows, O, I, T.n) } }
}

// #region dressed
// A row that looks like an object. Whoever holds a self can go on reading self.at.x and even write to it, and the number is in the column.
function dressed(T, r, node) {
  T.dress ??= (() => {
    const kinds = new Map(), kindFor = front => { if (!kinds.has(front)) { const Row = function (r) { Object.defineProperty(this, '_r', { value: r }) }; kinds.set(front, Row); const seen = new Set()
      for (const { path, truth } of T.columns) if (path.startsWith(front)) { const rest = path.slice(front.length), name = rest.split('.')[0]; if (seen.has(name)) continue; seen.add(name)
        const inner = rest.includes('.'), Inner = inner && kindFor(`${front}${name}.`), list = T.lists.has(front + name), count = list && T.columns.filter(c => c.path.startsWith(`${front}${name}.`)).length
        Object.defineProperty(Row.prototype, name, { enumerable: true, configurable: true, get() { if (list) return Array.from({ length: count }, (_, i) => T.data[`${path.slice(0, path.length - rest.length)}${name}.${i}`][this._r]); if (inner) return new Inner(this._r); const v = T.data[path][this._r]; return truth ? !!v : v }, set(v) { if (inner) Object.assign(new Inner(this._r), v); else { T.data[path][this._r] = +v; if (!T.changes.includes(path)) T.stale = true } } }) } } return kinds.get(front) }
    return kindFor('')
  })()
  const self = new T.dress(r); Object.defineProperty(self, 'node', { value: node }); Object.defineProperty(self, 'name', { value: node.name }); return self
}
// #endregion

// ---------------------------------------------------------------- the function

// #region session for
// Whoever runs a scene asks here for its session: tables, if the scene wants them, or objects as before.
export const sessionFor = (shown, graph, options) => { if (!shown?.tables) return new Session(graph, options); if (kindOf(shown.tables) === 'share') return shown.tables.open(graph, options); const s = stateOf(shown.tables); return s.memo.run = new Tables(graph, { ...options, choices: { without: s.without, least: s.least } }) }
// #endregion
const PASSES = ['known columns', 'what stands still', 'one search', 'a few', 'smaller', 'share', 'once', 'four at once']
// A world without a picture, for whoever only wants to know something about it. If the world is shown, it is the one that runs there.
const running = (s, self) => {
  if (!s.memo.run) { const w = s.where.state, land = w.ground ?? w.base ?? 0; sessionFor({ tables: self }, compile(s.part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, budget: 1e6 }), { height: reader(land), land, water: w.water ?? -Infinity }) }
  const { run } = s.memo; if (!run.ready) run.tick(1 / 60); return run
}
const tableIn = (run, name) => run.tables.find(T => T.name === name) ?? fail('E332', `there is no table for '${name}'`, run.left.length ? `These stayed objects: ${run.left.map(l => `'${l.name}' (${l.why})`).join('; ')}` : `There are ${run.tables.map(T => T.name).join(', ') || 'none'}.`)
// A row as an object: self.at.x stands in the column at.x.
function rowOf(T, i) { const o = {}; for (const { path, truth } of T.columns) { const names = path.split('.'), last = names.pop(), v = T.data[path][i]; names.reduce((q, k) => q[k] ??= {}, o)[last] = truth ? !!v : v } return o }
// #region tables text
// The program of a table for people: what is worked out once, what for every pair of neighbors, and what for every row.
const PLACE = { 0: '.wide', 4: '.high', 8: '.deep', 9: '.x', 10: '.y', 11: '.z' }          // of the 12 numbers that say how a piece sits on its animal, these are the ones that one meets
const saying = (n, T) => n.startsWith('other.') ? 'other.' + n.split('.').slice(2).join('.') : n.replace(/^self\.#?/, '').replace(/^(sum|once)\.(\d+)$/, '$1$2').replace(/^leaf\.(\d+)\.(\d+)$/, (_, i, k) => `${T.leaves[i].name}${PLACE[k] ?? `[${k}]`}`).replace(/^only\.(\w+)\.0\./, '$1.')
const WORDS = { over: 'max', under: 'min', root: 'sqrt', whole: 'floor', angle: 'atan2' }, LEVEL = { or: 1, and: 2, less: 3, most: 3, same: 3, plus: 4, minus: 4, times: 5, per: 5 }
// Every box as people would write it: brackets only where they are needed, and a name for whatever is read more than once.
function sentences(f, T) {
  const rate = ratesOf(f), needed = new Set(neededOf(f)), boxes = boxesOf(f).filter(v => needed.has(v)), reads = new Map(), inner = new Set(), text = new Map(), out = [[], [], []], taken = new Set(), end = f.entry.terminator; let n = 0
  for (const v of [...boxes, end]) for (const a of v.args) { reads.set(a, (reads.get(a) ?? 0) + 1); if (v !== end && rate.get(a) < rate.get(v)) inner.add(a) }
  const number = x => String(+x.toPrecision(6)), put = (v, least = 0) => { const [t, level] = text.get(v); return level < least ? `(${t})` : t }
  const say = v => { const [a, b, c] = v.args, k = LEVEL[v.kind], less = b?.kind === 'number' && b.value < 0
    if (v.kind === 'number') return [number(v.value), v.value < 0 ? 6 : 9]; if (v.kind === 'truth') return [String(v.value), 9]; if (v.kind === 'input') return [saying(v.called, T), 9]
    if (v.kind === 'choose') return [`${put(a, 1)} ? ${put(b, 1)} : ${put(c)}`, 0]; if (v.kind === 'flip') return ['-' + put(a, 6), 6]; if (v.kind === 'not') return ['!' + put(a, 6), 6]; if (v.kind === 'power') return [`${put(a, 8)} ** ${put(b, 8)}`, 7]
    if (v.kind === 'plus' && less) return [`${put(a, k)} - ${number(-b.value)}`, k]; if (v.kind === 'minus' && less) return [`${put(a, k)} + ${number(-b.value)}`, k]
    return k ? [`${put(a, k)} ${SIGNS[v.kind]} ${put(b, k + 1)}`, k] : [`${WORDS[v.kind] ?? v.kind}(${v.args.map(q => put(q)).join(', ')})`, 9] }
  // The names that a lambda uses for a neighbor: how far it is, and the arrow to it.
  const called = v => { const [a, b] = v.args, m = v.kind === 'minus' && b.kind === 'input' && b.called.match(/^self\.at\.([xyz])$/)
    const name = m && (a.kind === 'number' || a.kind === 'input' && !a.called.startsWith('self.')) ? 'd' + m[1] : v.kind === 'root' && /\bd[xyz]\b/.test(text.get(a)[0]) ? 'dist' : v.kind === 'over' && v.args.some(q => q.kind === 'root') ? 'far' : v.kind === 'per' && /^d[xyz]$/.test(text.get(a)[0]) && text.get(b)[0] === 'far' ? 'to.' + text.get(a)[0][1] : null
    if (!name || taken.has(name)) return 'v' + n++; taken.add(name); return name }
  for (const v of boxes) { const t = say(v); if (v.kind === 'number' || v.kind === 'truth' || v.kind === 'input' || isTruth(v) && t[0].length < 20 || reads.get(v) < 2 && !inner.has(v) && t[0].length < 90) { text.set(v, t); continue } const own = called(v); out[rate.get(v)].push(`${own} = ${t[0]}`); text.set(v, [own, 9]) }
  // What is added only under a condition can be written with an if.
  const signed = v => v.kind === 'flip' && text.get(v)[1] === 6 ? [put(v.args[0], 4), '-'] : [put(v), '+'], result = resultOf(f), when = v => v.kind === 'choose' && text.get(v)[1] === 0 && v.args[2].kind === 'number' && v.args[2].value === 0 ? [put(v.args[0]), ...signed(v.args[1])] : [null, ...signed(v)]
  return { out, result: result.map(v => put(v)), when: result.map(when) }
}
export function worldText(T) {
  const { pieces, poses } = T, out = [], put = (head, lines) => { if (lines.length) out.push('', head, ...lines.map(l => '  ' + l)) }, name = T.name, many = pieces.rounds.reduce((k, r) => k + r.sums.length, 0), sum = k => many === 1 ? 'sum' : 'sum' + k
  const lines = (f, ends) => { const s = sentences(f, T); return [...s.out.flat(), ...ends(s.result, s.when)].map(l => many === 1 ? l.replace(/\bsum0\b/g, 'sum') : l) }
  const changing = T.columns.filter(c => T.changes.includes(c.path)), fixed = T.columns.filter(c => !T.changes.includes(c.path)), same = fixed.filter(c => T.same(c.path) !== undefined)
  out.push(`table ${name}, ${T.n} rows`, `  change: ${changing.map(c => c.path).join(', ')}`); const stay = fixed.filter(c => !same.includes(c)); if (stay.length) out.push(`  stay as they are: ${stay.map(c => c.path).join(', ')}`); if (same.length) out.push(`  the same in every row: ${same.map(c => `${c.path} = ${+T.same(c.path).toPrecision(6)}`).join(', ')}`)
  if (pieces.once) put('once in every step', lines(pieces.once, r => r.map((v, i) => `once${i} = ${v}`)))
  // Sums that are only made under one and the same condition stand together below one if.
  const adding = (r, res, when) => { let k = 0, last = null; return r.sums.flatMap(s => { const at = k, [v, d, q] = res.slice(k, k += SUMS[s.kind]), [only, x, sign] = s.kind === 'nearest' ? [q === 'true' ? null : q, v] : s.kind === 'sum' ? when[at] : [null, v], t = s.kind === 'sum' ? `${sum(s.to)} ${sign}= ${x}` : s.kind === 'largest' ? `${sum(s.to)} = max(${sum(s.to)}, ${x})` : `${sum(s.to)} = ${x}, from the one with the smallest ${d}`, head = only && only !== last ? [`if (${only})`] : []; last = only; return [...head, only ? '  ' + t : t] }) }
  for (const r of pieces.rounds) { const [who, far] = [r.crowd.slice(0, r.crowd.lastIndexOf(' ')), r.crowd.slice(r.crowd.lastIndexOf(' ') + 1)]; put(`for every ${name}, and every ${who === name ? 'other ' : ''}${who}${far === 'Infinity' ? '' : ` nearer than ${far} m`}`, lines(r.f, (res, when) => adding(r, res, when))) }
  put(`for every ${name}`, lines(pieces.step, r => r.length < 2 ? r.map((v, i) => `${T.changes[i]} = ${v}`) : ['write, all at the same moment', ...r.map((v, i) => `  ${T.changes[i]} = ${v}`)]))
  if (T.leaves.length) { if (poses.once) put('once in every picture', lines(poses.once, r => r.map((v, i) => `once${i} = ${v}`))); let k = 0; put(`for every ${name}, the picture`, lines(poses.step, r => T.leaves.flatMap(l => { const of = l.still ? null : r.slice(k, k += 12), g = l.glow ? r[k++] : null; return [...of ? [`${l.name}: ${of.join(', ')}`] : [], ...g ? [`${l.name} glows: ${g}`] : []] })))
    const never = T.leaves.filter(l => l.still); if (never.length) out.push('', `placed once and never again: ${never.map(l => l.name).join(', ')}`) }
  return out.join('\n')
}
// #endregion

// #region function
// tables(part, place) is the same world as before, but its animals live in tables. show() takes it like a part.
export const tables = api('tables', {
  start: (thing, where = place()) => { const { part, where: w } = partAndPlace(thing, where); return { part, where: w, without: [], least: LEAST, memo: {} } },
  methods: {
    without: (s, ...names) => { for (const n of names) if (!PASSES.includes(n)) fail('E333', `there is no pass called '${n}'`, `The passes are ${PASSES.join(', ')}.`); return { without: [...new Set([...s.without, ...names])], memo: {} } },
    least: (s, n) => ({ least: n, memo: {} }),
  },
  gives: {
    part: s => s.part, place: s => s.where,
    names: (s, self) => running(s, self).tables.map(T => T.name),
    running: (s, self) => running(s, self),
    left: (s, self) => running(s, self).left,
    // One table, to be read: how many rows, the names of its columns, one column, or one row.
    table: (s, self) => name => { const run = running(s, self), T = tableIn(run, name); return { rows: T.n, columns: T.columns.map(c => c.path), changes: T.changes, column: path => T.data[path] ?? fail('E334', `the table '${name}' has no column ${path}`, `It has ${T.columns.map(c => c.path).join(', ')}.`), row: i => rowOf(T, i) } },
    passes: (s, self) => running(s, self).tables.flatMap(T => T.told.map(p => ({ table: T.name, ...p }))),
    text: (s, self) => (kind = 'world', name) => { const run = running(s, self), all = (name ? [tableIn(run, name)] : run.tables); return all.map(T => kind === 'world' ? worldText(T) : kind === 'boxes' ? String(T.f) : kind === 'js' ? [...T.pieces.rounds.map(r => nearText(r, { own: T.targetOf(r).table === T })), stepText(T.pieces.step, T.name, k => `T[${JSON.stringify(T.changes[k])}][i]`)].join('\n') : fail('E335', `a table cannot be written as '${kind}'`, "It can be written as 'world', 'boxes' and 'js'.")).join('\n\n') },
    // Let it run without a picture: some steps, or as many as fit into a time, to know how long one of them takes.
    run: (s, self) => (n = 1) => { const run = running(s, self); for (let k = 0; k < n; k++) run.tick(1 / 60); return self },
    time: (s, self) => (within = 60) => { const run = running(s, self), t0 = performance.now(); let n = 0, t = t0; do { run.tick(1 / 60); n++; t = performance.now() } while (t - t0 < within); return (t - t0) / n },
  },
  docs: {
    $: 'A world whose animals are rows of tables. All rules of a kind run as one program over its columns', without: 'Leave out a pass of the compiler, to see what it is worth', least: 'A kind with fewer animals than this stays a set of objects',
    names: 'The kinds that have a table', running: 'The session that runs it, for instruments', left: 'The kinds that stayed objects, and why', table: 'One table: .rows, .columns, .column(name) and .row(number)', passes: 'What every pass has done: how many boxes there were before and after',
    text: "The program: 'world' for people, 'boxes' as the compiler sees it, 'js' as JavaScript", run: 'Let some steps pass', time: 'How many milliseconds one step takes here',
  },
})
// #endregion
