// Systems: a world as a page of lines. Each line makes a map of the world, a list of things in it, or one answer about all of it.
// Its rule is a lambda, and what the rule has to know stands in its brackets: ({ wind, height }) => … reads two names, and other lines write them.
// So nobody writes down in which order the lines are worked out, what has to be made again after a change, or why something is where it is. All three answers are the same graph, read in three ways:
// forwards (made), from one name on (change), and backwards (why). This file draws nothing. pages.js makes a scene of a world.
import { api, asks, fail, kindOf, stateOf, nearest, clamp, told, registry } from './core.js'

// ---------------------------------------------------------------- what a rule reads

// #region brackets
// What stands between the first brackets of a lambda: ({ wind, height: h, noise }) => … gives wind, height and noise. A lambda with one name in its brackets, c => c.wind, is searched for this name and a dot, or for { wind } = c.
// If such a rule hands c on as a whole, nobody can see what it reads. who: whose rule it is, for the message, or null if nobody minds.
export function readsOf(rule, who = null) {
  if (rule.reads) return rule.reads                    // a ready-made map says it itself
  const text = String(rule), open = text.search(/[({=]/), list = []
  if (text[open] !== '(' || !/^\(\s*\{/.test(text.slice(open))) {
    const one = (text.match(/^\s*(?:async\s*)?\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>/) ?? [])[1]; if (!one) return []
    const own = `(?<![\\w$]|[^.]\\.)${one.replace(/\$/g, '\\$')}`, taken = new RegExp(`\\{([^{}]*)\\}\\s*=\\s*${own}(?![\\w$]|\\s*[.([])`, 'g'), dotted = new RegExp(`${own}\\s*(?:\\?\\.|\\.)\\s*([A-Za-z_$][\\w$]*)`, 'g')
    for (const [, names] of text.matchAll(taken)) for (const n of names.split(',')) { const name = n.trim().match(/^[A-Za-z_$][\w$]*/); if (name) list.push(name[0]) } for (const m of text.matchAll(dotted)) list.push(m[1])
    // What is left without these two, without comments and texts, and without the brackets of other lambdas?
    const rest = text.slice(text.indexOf('=>') + 2).replace(/\/\/[^\n]*|\/\*[^]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, ' ').replace(taken, ' ').replace(dotted, ' '); if (who && new RegExp(`${own}(?![\\w$]|\\s*(?:=>|:)|[^()]*\\)\\s*=>)`).test(rest)) fail('E701', `${who} hands '${one}' on as a whole, so the page cannot see what it reads`, `Take out of the brackets what the rule needs: ({ height, wind }) => …. Or say it beside the rule: { reads: ['height'] }.`)
    return [...new Set(list)]
  }
  let deep = 0, word = '', at = text.indexOf('{', open)
  const put = () => {
    const w = word.trim(), name = w.match(/^[A-Za-z_$][\w$]*/); word = ''
    if (w.startsWith('...')) fail('E701', `${who ?? 'a rule'} takes '${w}' out of its brackets`, 'Write down one by one what the rule reads. This is how the lines find each other.')
    // before: { grass } reads what the line 'grass' said in the year before.
    if (name?.[0] === 'before') { const inner = w.match(/^before\s*:\s*\{([^}]*)\}/); if (!inner) fail('E701', `${who ?? 'a rule'} reads 'before' as a whole`, 'Name what it wants to know of the year before: ({ before: { grass } }) => …'); for (const q of inner[1].split(',')) { const n = q.trim().match(/^[A-Za-z_$][\w$]*/); if (n) list.push('before.' + n[0]) } }
    else if (name) list.push(name[0])
  }
  for (; at < text.length; at++) {
    const c = text[at]; if ('{[('.includes(c)) { if (deep++ > 0) word += c; continue }
    if ('}])'.includes(c)) { if (--deep === 0) { put(); break } word += c; continue }
    if (c === ',' && deep === 1) put(); else word += c
  }
  return [...new Set(list)]
}
// #endregion

// These names are always there. here: the point itself. noise(12): a soft pattern of spots about 12 meters wide, from 0 to 1. noise(12, 1) is another one of the same kind. rng: random numbers that belong to one thing.
export const ALWAYS = ['x', 'z', 'noise', 'rng', 'seed', 'size']
const LUCK = ['noise', 'rng', 'seed']                   // whoever reads one of these gets something else in every world
export const past = r => r.startsWith('before.') ? r.slice(7) : null, free = r => ALWAYS.includes(r) || past(r) !== null          // free: nobody has to wait for it in this year
const near = (name, names, else_) => { const n = nearest(String(name), names); return n ? `Did you mean '${n}'?` : else_ ?? (names.length ? `There are ${names.slice(0, 14).join(', ')}.` : 'There are no lines yet.') }

// #region spots
// The pattern behind noise(12), from 0 to 1: soft spots in three sizes on top of each other. a and b are the place, counted in spots, and i and j move the pattern.
// They move it by whole squares only, so that also a graphics card, which keeps seven digits of a number, finds the same pattern in world 1 and in world 9,999.
const corner = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295 }
const softly = (u, v, i, j) => { const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q), k = corner(a + i, b + j), l = corner(a + i + 1, b + j), m = corner(a + i, b + j + 1), n = corner(a + i + 1, b + j + 1); return k + (l - k) * s + (m - k) * t + (k - l - m + n) * s * t }
const spots = (a, b, i, j) => clamp((.62 * softly(a + .37, b + .71, i, j) + .26 * softly(2.1 * a + .13, 2.1 * b + .59, i + 5, j) + .12 * softly(4.3 * a + .83, 4.3 * b + .29, i, j + 9) - .5) * 1.5 + .5)
// By how many squares does the number of a world move its patterns?
export const movedBy = seed => [37 * seed, 91 * seed].map(v => ((Math.floor(v) % 65536) + 65536) % 65536)
// #endregion

// ---------------------------------------------------------------- the page

// #region atlas
const line = (s, name, kind, rule, how) => {
  if (typeof name !== 'string' || !/^[A-Za-z_$][\w$]*$/.test(name)) fail('E702', `.${kind}() takes a name first, and '${String(name)}' cannot stand in the brackets of a lambda`, "One word, such as 'height'.")
  if (ALWAYS.includes(name)) fail('E702', `.${kind}('${name}') takes a name that is always there`, `These have a meaning already: ${ALWAYS.join(', ')}.`)
  const reads = kind === 'param' ? [] : [...new Set([...byHand(rule) ? [] : readsOf(rule, how.reads ? null : `.${kind}('${name}')`), ...how.reads ?? []])]
  const { [name]: gone, ...changes } = s.changes ?? {}; void gone          // whoever writes a line anew does not mean the changes of the old one
  return { lines: { ...s.lines, [name]: { name, kind, rule, how, reads, was: s.lines[name]?.was ?? Object.keys(s.lines).length } }, changes }
}
// A line with another rule on top of its own. Under the name of the line, the new rule finds in its brackets what the old one says at the same place. old and last are the two rules, for whoever reads their texts (melt.js, ruleof.js).
const onTop = (own, rule) => {
  const { name, kind } = own; if (kind === 'param') fail('E716', `.change('${name}') is about a param`, `Somebody has chosen it, so choose another value: .make({ ${name}: … }).`)
  if (typeof own.rule !== 'function' || slow(own.rule)) fail('E716', `.change('${name}') cannot go on from this line`, byHand(own.rule) ? 'Somebody has put these things there by hand, so there is no rule that could say something else.' : `'${name}' is made as a whole and not place by place. Write a new line that reads it.`)
  const reads = [...new Set([...own.reads, ...readsOf(rule, `.change('${name}')`).filter(r => r !== name)])], both = c => { const all = Object.create(c), v = own.rule(c); all[name] = kind === 'map' && typeof v === 'boolean' ? +v : v; return rule(all) }
  return { ...own, rule: Object.assign(both, { reads, old: own.rule, last: rule }), reads, base: own.base ?? own }
}
// The changes of a page, laid on the lines that it has by now. A change waits until its line is there, and it stays if another page brings this line anew.
const laidOn = (lines, changes, names) => { const out = { ...lines }; for (const n of names) if (out[n]) out[n] = changes[n].reduce(onTop, out[n].base ?? out[n]); return out }
export const byHand = rule => Array.isArray(rule) && rule.length > 0 && rule.every(p => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite))
// What a ready-made rule tells about itself, such as its text, or which words its map has. A community or a layout complains about every word that it does not know, so whoever is not sure asks like this.
export const tells = (rule, word) => { const known = stateOf(rule) && registry[kindOf(rule)]; return known && !known.methods.includes(word) && !known.gives.includes(word) ? undefined : rule?.[word] }
const lambda = (who, rule) => { if (typeof rule !== 'function' && !rule?.reads) fail('E703', `${who} takes a rule, not a ${kindOf(rule)}`, "A lambda with the names that it reads in its brackets, such as ({ height }) => height > 0.") }
export const atlas = api('atlas', {
  start: (title = 'A world') => ({ title, seed: 1, size: 60, fine: 96, sized: false, lines: {}, changes: {} }),
  methods: {
    // A param: a number, or a word, that somebody has chosen. Everything else follows from these.
    param: asks('param', { min: null, max: null, step: null, options: null, says: null }, (s, name, value, how) => line(s, name, 'param', value, how)),
    // One value for every place: a number, or a word. first: what it is in the first year, for a rule that looks at the year before.
    map: asks('map', { first: null, says: null, reads: null }, (s, name, rule, how) => { lambda(`.map('${name}')`, rule); return line(s, name, 'map', rule, how) }),
    // Things that stand in the world. The rule says for a place whether one of them stands there: yes or no, or how likely it is, from 0 to 1. best: only so many, at the places with the largest answers.
    // turn: to which side they look, in degrees, as a rule of its own. Or the name of a map that was made by farFrom(), or of a list: then they look at whatever this map measures the way to, or at the nearest thing of the list. Without it, chance decides.
    // Instead of a rule, there may be a list of points, [[0, 0]]. Then somebody has put them there by hand.
    things: asks('things', { apart: 3, best: null, size: [.8, 1.2], turn: null, air: null, room: null, says: null, reads: null }, (s, name, what, rule, how) => {
      if (!byHand(rule)) lambda(`.things('${name}')`, rule); const { turn } = how, more = turn === null || typeof turn === 'number' ? [] : typeof turn === 'string' ? [turn] : readsOf(turn, `turn of '${name}'`)
      return line(s, name, 'things', rule, { ...how, what, reads: [...how.reads ?? [], ...more] })
    }),
    // One answer about the whole world. Its rule gets whole maps and whole lists. For large answers: print gives a short text that is another one whenever the answer is, keep says how many of them are remembered, and why(world, at, deep) gives the reasons as a list.
    // A rule that takes long can be a function* and pause with yield (World.steps). elsewhere: true if a helper can work it out, or how (elsewhere.js).
    once: asks('once', { first: null, says: null, reads: null, print: null, keep: null, why: null, elsewhere: null }, (s, name, rule, how) => { lambda(`.once('${name}')`, rule); return line(s, name, 'once', rule, how) }),
    // Another rule for a line that is there already, or that comes with another page. In its brackets, the name of the line is what it has said so far: .change('drift', ({ drift, breath }) => drift * breath).
    // So something new can reach whatever hangs on this line, and nobody has to know of it.
    change: (s, name, rule) => { lambda(`.change('${name}')`, rule); if (typeof rule !== 'function') fail('E703', `.change('${name}') takes a lambda`, `For example .change('${name}', ({ ${name} }) => 2 * ${name}).`); if (ALWAYS.includes(name)) fail('E702', `.change('${name}') takes a name that is always there`, `These have a meaning already: ${ALWAYS.join(', ')}.`); const changes = { ...s.changes, [name]: [...s.changes[name] ?? [], rule] }; return { changes, lines: laidOn(s.lines, changes, [name]) } },
    // The lines of another page. Where both have a line of the same name, the one of the other page counts. What this page has changed about it stays changed.
    // How wide the world is comes from the first page that says it.
    with: (s, other) => { if (kindOf(other) !== 'atlas') fail('E704', `.with() takes an atlas, not a ${kindOf(other)}`, 'For example .with(atlas().map(…)).'); const o = stateOf(other), names = [...new Set([...Object.keys(s.changes), ...Object.keys(o.changes)])], changes = Object.fromEntries(names.map(n => [n, [...s.changes[n] ?? [], ...o.changes[n] ?? []]])); return { changes, lines: laidOn({ ...s.lines, ...o.lines }, changes, names), ...o.sized && !s.sized ? { size: o.size, fine: o.fine, sized: true } : {} } },
    without: (s, ...names) => { const lines = { ...s.lines }; for (const n of names) { if (!(n in lines)) fail('E705', `.without() speaks of '${n}', and no line has this name`, near(n, Object.keys(lines))); delete lines[n] } return { lines } },
    only: (s, ...names) => { for (const n of names) if (!(n in s.lines)) fail('E705', `.only() speaks of '${n}', and no line has this name`, near(n, Object.keys(s.lines))); return { lines: Object.fromEntries(Object.entries(s.lines).filter(([n]) => names.includes(n))), changes: Object.fromEntries(Object.entries(s.changes).filter(([n]) => names.includes(n))) } },
    seed: (s, seed) => ({ seed }),
    // How wide the world is, in meters, and how many squares its maps have in a row.
    size: (s, size, fine = s.fine) => ({ size, fine, sized: true }),
  },
  gives: {
    title: s => s.title,
    lines: s => Object.values(s.lines),
    // Work it out. chosen: other values for some of the params. by: who does the work (melt.js). 'written' runs every rule as it is written, one line after the other.
    make: s => (chosen = {}, { by = null } = {}) => { for (const n in s.changes) if (!s.lines[n]) fail('E705', `.change() speaks of '${n}', and no line of this page has this name`, near(n, Object.keys(s.lines))); return new World(s, chosen, null, null, by) },
  },
  docs: {
    $: 'A world as a page of lines that read each other', param: "A value that somebody has chosen: .param('wind', 250, { min: 0, max: 360 })", map: "One value for every place: .map('wood', ({ drift, height }) => drift > .5 && height > 0)",
    things: "Things that stand where a rule says yes: .things('trees', kit.umbrella(), ({ wood }) => wood, { apart: 3 }). best: 1 takes only the best place", once: 'One answer about the whole world. Its rule gets whole maps and lists', change: "Another rule for a line that is there already. Its own name in the brackets is what it has said so far: .change('drift', ({ drift, breath }) => drift * breath)", with: 'Add the lines of another page', without: 'Leave lines out',
    only: 'Keep only these lines', seed: 'The number of the world', size: 'How wide it is in meters, and how many squares its maps have in a row', lines: 'All lines', make: 'Work it out: .make(), or .make({ wind: 90 })',
  },
})
// #endregion

// ---------------------------------------------------------------- maps as tables

// #region table
// A map that has been worked out: one value for every corner of a grid. Words are kept as numbers, with a list that says what each of them means.
export class Table {
  constructor(size, n, words = null) { this.size = size; this.n = n; this.cell = size / (n - 1); this.words = words; this.v = words ? new Uint8Array(n * n) : new Float32Array(n * n) }
  value(q) { return this.words ? this.words[this.v[q]] : this.v[q] }
  get inShort() { const { n, words, v } = this; if (words) return `a map of ${n} × ${n} words: ${words.slice(0, 4).join(', ')}${words.length > 4 ? ' …' : ''}`; let a = Infinity, b = -Infinity; for (const x of v) { if (x < a) a = x; if (x > b) b = x } return `a map of ${n} × ${n} numbers from ${+a.toPrecision(3)} to ${+b.toPrecision(3)}` }
  put(q, value) { if (!this.words) { this.v[q] = value; return } let k = this.words.indexOf(value); if (k < 0) k = this.words.push(value) - 1; this.v[q] = k }
  cellAt(x, z) { const { n, cell, size } = this, i = Math.round((x + size / 2) / cell), j = Math.round((z + size / 2) / cell); return clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1) }
  // Between the corners of the grid, a number is a mixture of the four around it. A word is the one of the nearest corner.
  at(x, z) {
    if (this.words) return this.value(this.cellAt(x, z)); const { n, cell, size, v } = this, a = clamp((x + size / 2) / cell, 0, n - 1.001), b = clamp((z + size / 2) / cell, 0, n - 1.001), i = a | 0, j = b | 0, p = a - i, q = b - j, k = j * n + i
    return (v[k] * (1 - p) + v[k + 1] * p) * (1 - q) + (v[k + n] * (1 - p) + v[k + n + 1] * p) * q
  }
  point(q) { return [q % this.n * this.cell - this.size / 2, (q / this.n | 0) * this.cell - this.size / 2] }
  // How much of the world is like this, from 0 to 1? For words the word, for numbers a lambda.
  share(what) { const is = typeof what === 'function' ? what : v => v === what; let k = 0; for (let q = 0; q < this.v.length; q++) if (is(this.value(q))) k++; return k / this.v.length }
  mean() { let sum = 0; for (const v of this.v) sum += v; return sum / this.v.length }
  // From the smallest to the largest value, in so many steps of equal shares.
  spread(k = 16) { return this.steps ??= (() => { const l = Float32Array.from(this.v).sort(); return Array.from({ length: k + 1 }, (_, i) => l[Math.round(i / k * (l.length - 1))]) })() }
}
// #endregion

// A short number for everything that can be the result of a line. Two results with the same number are taken for the same.
const mix = (h, k) => { h = Math.imul(h ^ k, 0x5bd1e995); return h ^ h >>> 15 }
const bytesOf = v => new Uint32Array(v.buffer, v.byteOffset, v.byteLength >> 2)
const shorts = new WeakMap()          // some results know their short number already
export function printOf(value) {
  if (shorts.has(value)) return shorts.get(value); let h = 0x2f0b4c47 | 0; if (value instanceof Table) { if (value.v.byteLength % 4) for (const k of value.v) h = mix(h, k); else for (const k of bytesOf(value.v)) h = mix(h, k); for (const w of value.words ?? []) for (const c of w) h = mix(h, c.charCodeAt(0)); return `t${h >>> 0}` }
  let text; try { text = JSON.stringify(value, (k, v) => k === 'part' || typeof v === 'function' ? undefined : v) } catch { return null } if (text === undefined) return null; for (let i = 0; i < text.length; i++) h = mix(h, text.charCodeAt(i)); return `v${h >>> 0}.${text.length}`
}
const ids = new WeakMap(); let count = 0
export const idOf = rule => { if (typeof rule !== 'object' && typeof rule !== 'function') return JSON.stringify(rule); if (!ids.has(rule)) ids.set(rule, ++count); return ids.get(rule) }

// ---------------------------------------------------------------- a world

// #region order
// In which order? A line can be worked out as soon as everything that it reads is there. Whoever is asked for asks first for what it reads itself. If it comes back to itself on the way, nobody can begin.
export function orderOf(lines, wanted = Object.keys(lines)) {
  const done = [], open = [], state = {}
  const visit = (name, by) => {
    if (ALWAYS.includes(name) || state[name] === 2) return; if (past(name)) { if (!lines[past(name)]) fail('E706', `'${by}' reads '${past(name)}' of the year before, and no line of this page writes it`, near(past(name), Object.keys(lines))); return } const own = lines[name]
    if (!own) fail('E706', `'${by}' reads '${name}', and no line of this page writes it`, near(name, [...Object.keys(lines), ...ALWAYS]))
    if (state[name] === 1) { const round = [...open.slice(open.indexOf(name)), name]; fail('E707', `these lines wait for each other: ${round.map(n => `'${n}'`).join(' reads ')}`, 'One of them has to begin without the other. It can look at the year before: ({ before: { … } }) => …') }
    state[name] = 1; open.push(name); own.reads.forEach(r => visit(r, name)); open.pop(); state[name] = 2; done.push(name)
  }
  wanted.forEach(n => visit(n, 'whoever asks')); return done
}
// #endregion

// In the first year there is no year before. So a line that looks back says what it was told to begin with, and the page of the first year is a page like any other.
const firsts = new WeakMap()
function firstYear(lines) {
  if (firsts.has(lines)) return firsts.get(lines); const out = {}; let some = false
  for (const [n, l] of Object.entries(lines)) { if (!l.reads.some(past)) { out[n] = l; continue } some = true; const { first = null } = l.how, rule = first === null ? () => fail('E712', `'${n}' looks at the year before, and in the first year there is none`, 'Say what it begins with: { first: 0 }, or a rule: { first: ({ height }) => … }.') : typeof first === 'function' || first?.make ? first : l.kind === 'things' ? first === true ? () => 1 : () => 0 : told(() => first, { first }); out[n] = { ...l, rule, reads: readsOf(rule, `{ first } of '${n}'`) } }
  firsts.set(lines, some ? out : lines); return firsts.get(lines)
}

// Somebody may know how to work out lines faster than one by one and place by place (melt.js). plan: what each line really needs then. make: the value of a line, or nothing, if it has to be done as it is written.
// later: the same with helpers, as a promise. elsewhere: a line of which its page says that a helper can work it out (elsewhere.js). card: a map as a program for the graphics card.
export const makers = { plan: null, make: null, later: null, elsewhere: null, card: null }

// So many results are kept before the oldest ones go, and all their maps together may need so many bytes. A map of a large world has hundreds of thousands of values.
const LEAST = 400, ROOM = 96e6, roomOf = v => v instanceof Table ? v.v.byteLength + (v.to?.byteLength ?? 0) : 0
// Is this a rule that works in small steps, a function*? Its answer alone would not tell: a list, or somebody who walks, may have a .next as well.
const slow = rule => (typeof rule === 'function' ? rule : tells(rule, 'make'))?.constructor?.name === 'GeneratorFunction'
// After so many milliseconds of work the page gets a turn. rested: when it had the last one.
const SLICE = 25; let rested = 0
const forget = (store, key) => { store.room -= store.get(key).room; store.delete(key) }
export class World {
  // What a cell of the book prints under a line that has made a world.
  get inShort() { return `a world of the page '${this.page.title}'${this.year ? ` after ${this.year} year${this.year === 1 ? '' : 's'}` : ''}` }
  // before: the world from which this one was made by a change. last: the same world one year earlier. All of them share one store of results.
  constructor(page, chosen = {}, before = null, last = null, by = before?.by ?? null) {
    this.last = last; this.year = last ? last.year + 1 : before?.year ?? 0; this.by = by
    this.page = page; this.lines = this.year ? page.lines : firstYear(page.lines); this.plan = by === 'written' ? null : makers.plan?.(this.lines) ?? null; this.asked = this.plan?.lines ?? this.lines; this.drawn = before?.drawn ?? new Map(); this.seed = page.seed; this.size = page.size; this.fine = page.fine; this.before = before; this.store = before?.store ?? new Map(); this.values = new Map(); this.prints = {}; this.log = []
    for (const k in chosen) if (this.lines[k]?.kind !== 'param') fail('E708', `there is no param called '${k}' on this page`, near(k, Object.keys(this.lines).filter(n => this.lines[n].kind === 'param')))
    this.chosen = { ...before?.chosen, ...chosen }; const [i, j] = movedBy(this.seed)
    // One of these goes from place to place, and every rule takes out of it what it reads.
    const c = this.spot = { x: 0, z: 0, seed: this.seed, size: this.size, noise: (size = 10, which = 0) => spots(c.x / size, c.z / size, i + 17 * which, j - 29 * which) }
  }

  // #region get
  // What does a line say? If somebody has asked before, with the same rule and with the same results in its brackets, the old answer is still true, whatever else has changed.
  get(name) {
    if (this.values.has(name)) return this.values.get(name); if (!this.lines[name]) orderOf(this.lines, [name])
    for (const n of orderOf(this.asked, [name])) if (!this.values.has(n)) for (const _ of this.#settle(n)); return this.values.get(name)
  }
  // The same in small steps, so that a page can go on in between: for (const line of world.steps('plants')) … Each step gives the name of the line that is being worked out.
  *steps(...names) { for (const n of orderOf(this.asked, names)) if (!this.values.has(n)) { for (const _ of this.#settle(n)) yield n; yield n } }
  // #region ready
  // The same while the page goes on: a promise for these lines. Each of them begins as soon as everything is there that it reads. So lines that do not read each other are made at the same time, and nobody has to say which ones these are.
  // Whoever has helpers gives the work to them (melt.js, elsewhere.js). What they cannot do is done here, a few milliseconds at a time.
  // pause: a promise that gives the page a turn. If it never comes back, the world is not gone on with. wanted: does anybody still wait for it? If not, helpers do not begin with more of it.
  pause = () => new Promise(done => setTimeout(done))
  wanted = () => true
  async ready(...names) { orderOf(this.asked, names); await Promise.all(names.map(n => this.#soon(n))); return this }
  #soon(name) {
    if (this.values.has(name) || !this.asked[name]) return; const own = this.asked[name]; return (this.coming ??= {})[name] ??= (async () => {
      await Promise.all(own.reads.filter(r => !free(r)).map(r => this.#soon(r))); if (this.values.has(name)) return; await this.turn(); let given = null
      if (own.kind !== 'param' && !this.store.has(this.#keyOf(own))) { const from = performance.now(); if (own.how.elsewhere) given = await makers.elsewhere?.(this, own); else { const value = await makers.later?.(this, own); if (value !== undefined) given = { value, ms: performance.now() - from } } if (given) await this.turn() }
      if (!this.values.has(name)) for (const _ of this.#settle(name, given)) await this.turn()
    })()
  }
  // A turn for the page, if it has waited long enough.
  turn() { if (performance.now() - rested > SLICE) return this.pause().then(() => { rested = performance.now() }) }
  // #endregion
  #keyOf(own) {
    const { name, rule, reads, kind } = own; return [name, own.id ?? idOf(rule), idOf(own.how), this.size, this.fine, reads.some(r => LUCK.includes(r)) || kind === 'things' ? this.seed : '', ...reads.filter(r => !ALWAYS.includes(r)).map(r => past(r) ? this.last ? (this.last.get(past(r)), this.last.prints[past(r)]) : 'first' : this.prints[r])].join('|')
  }
  *#settle(name, sent = null) {
    const own = this.asked[name], { rule, kind } = own; if (kind === 'param') { const v = this.chosen[name] ?? rule; this.values.set(name, v); this.prints[name] = JSON.stringify(v); return }
    const key = this.#keyOf(own); let kept = this.store.get(key); const fresh = !kept, from = performance.now()
    if (kept) { this.store.delete(key); this.store.set(key, kept) } else {
      // Whoever pauses may find that somebody else has asked in between and has got the whole answer at once. Then this one is not needed any more.
      let value = sent ? sent.value : this.#make(own); if (!sent && slow(rule)) { let step; while (!(step = value.next()).done) { yield; if (this.values.has(name)) return } value = step.value }
      const { store } = this; kept = { name, value, print: ((own.how.print ?? tells(rule, 'print')) ? (own.how.print ?? tells(rule, 'print'))(value, key) : printOf(value)) ?? key, room: roomOf(value) }; store.set(key, kept); store.room = (store.room ?? 0) + kept.room
      while (store.size > LEAST || store.room > ROOM && store.size > 1) forget(store, store.keys().next().value)
      const most = own.how.keep ?? tells(rule, 'keep'); if (most) { const mine = [...store].filter(([, k]) => k.name === name); for (const [k] of mine.slice(0, -most)) forget(store, k) }
    }
    this.values.set(name, kept.value); this.prints[name] = kept.print; this.log.push({ name, made: fresh, ms: sent ? sent.ms : fresh ? performance.now() - from : 0, same: !!this.before && this.before.prints[name] === kept.print, ...own.melts?.length ? { melted: own.melts } : {} })
  }
  // #endregion

  // #region make
  #make(own) {
    const { name, kind, rule, reads, how } = own
    // A line of the compiler needs less than its rule reads. If it cannot do it after all, the rest is worked out now.
    if (own.where) { const quick = makers.make(this, own); if (quick !== undefined) return quick; for (const r of this.lines[name].reads) if (!free(r)) this.get(r); return this.#make(this.lines[name]) }
    if (kind === 'map') return typeof rule === 'function' ? this.#mapped(own) : rule.make(this.#whole(reads), this)
    if (kind === 'things') return this.#placed(own)
    const all = this.#whole(reads); all.rng = dice(this.seed, name); const value = typeof rule === 'function' ? rule(all) : rule.make(all, this)
    if (value === undefined) fail('E709', `.once('${name}') gives nothing back`, 'Its rule needs a value: a number, a list or an object.'); return value
  }
  // Let go of an answer. Whoever asks for it again has to wait until it has been worked out again.
  // Old answers make it quick to go back to what was before. Whoever does not change anything for a while keeps only those that hold now.
  tidy() { for (const [key, k] of this.store) if (this.values.get(k.name) !== k.value) forget(this.store, key); return this }
  drop(name) { this.values.delete(name); for (const [key, k] of this.store) if (k.name === name) forget(this.store, key) }
  // What stands in the brackets of a rule that reads these names. Whatever is not there yet is worked out.
  inside(reads) { for (const r of reads) if (!free(r)) this.get(r); return this.#whole(reads) }
  #whole(reads) { const all = { seed: this.seed, size: this.size }; all.year = this.year; for (const r of reads) { if (past(r)) (all.before ??= {})[past(r)] = this.last.get(past(r)); else if (!ALWAYS.includes(r)) all[r] = this.values.get(r) } return all }
  // One value for every corner of the grid.
  #mapped({ name, rule, reads }) {
    const { fine: n, size, spot: c } = this, cell = size / (n - 1), given = reads.filter(r => !free(r)).map(r => [r, this.values.get(r)]), older = reads.filter(past).map(r => [past(r), this.last.get(past(r))]), was = c.before = {}, tables = given.filter(([, v]) => v instanceof Table), lists = given.filter(([, v]) => Array.isArray(v)).map(([r, v]) => [r, neighbors(v, c)]); let table = null
    for (const [r, v] of given) if (!(v instanceof Table)) c[r] = v; for (const [r, v] of lists) c[r] = v; for (const [r, v] of older) if (!(v instanceof Table)) was[r] = Array.isArray(v) ? neighbors(v, c) : v; const olds = older.filter(([, v]) => v instanceof Table)
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
      c.x = i * cell - size / 2; c.z = j * cell - size / 2; for (const [r, t] of tables) c[r] = t.words ? t.words[t.v[q]] : t.v[q]; for (const [r, t] of olds) was[r] = t.words ? t.words[t.v[q]] : t.v[q]
      let v = rule(c); if (typeof v === 'boolean') v = v ? 1 : 0; const word = typeof v === 'string'; if (!word && !(Math.abs(v) < Infinity)) this.#lost(name, reads, v); table ??= new Table(size, n, word ? [] : null); if (word !== !!table.words) fail('E710', `.map('${name}') gives a word at one place and a number at another`, 'All values of a map are words, or all of them are numbers.'); table.put(q, v)
    }
    return table
  }
  #lost(name, reads, v) { const c = this.spot; fail('E711', `'${name}' is ${v === undefined ? 'nothing' : v} at x ${c.x.toFixed(1)}, z ${c.z.toFixed(1)}`, `There, ${reads.filter(r => !free(r)).map(r => `${r} is ${typeof c[r] === 'number' ? +c[r].toFixed(3) : typeof c[r] === 'object' ? 'a list' : c[r]}`).join(', ') || 'it reads nothing'}.`) }
  // Ask a rule everywhere: at each corner of the grid. For ready-made maps that begin with a question, such as farFrom.
  everywhere(rule, reads) { const own = { name: 'a rule', kind: 'map', rule, reads, how: {} }; return this.plan && makers.make(this, { ...own, where: 'grid' }) || this.#mapped(own) }
  // Things. Each candidate of the line is asked for (candidatesOf), and whoever gets a yes stands there.
  #placed(own) {
    const { name, rule, reads, how } = own; if (byHand(rule)) return this.stand(own)
    const all = candidatesOf(this, own), answers = new Float64Array(all.n)
    for (let q = 0; q < all.n; q++) { const v = this.ask(rule, reads, all.X[q], all.Z[q], reads.includes('rng') ? all.rng(q) : null), n = answer(v); if (typeof n !== 'number' || Number.isNaN(n)) this.#lost(name, reads, v); answers[q] = n }
    return this.stand(own, all, answers)
  }
  // Who of the candidates stands there, and to which side does he look? answers holds for each of them how likely it is, or, if only the best are wanted, how good its place is.
  stand({ rule, how: { best, apart, turn: side } }, all = null, answers = null) {
    const facing = p => { if (side !== null && side !== undefined) p.turn = typeof side === 'number' ? side : typeof side === 'string' ? towards(this.get(side), p) : this.ask(side, readsOf(side), p.x, p.z); return p }
    if (!all) return rule.map(([x, z, turn = 0, size = 1], i) => facing({ id: `${i}`, x, z, turn, size }))
    const { n, I, J, X, Z, turn, large, luck } = all, list = []
    for (let q = 0; q < n; q++) if (best ? answers[q] > 0 : luck[q] < answers[q]) { const p = { id: `${I[q]},${J[q]}`, x: X[q], z: Z[q], turn: turn[q], size: large[q] }; if (best) p.score = answers[q]; else if (answers[q] < 1) p.luck = luck[q]; list.push(p) }
    if (!best) { list.forEach(facing); return printed(list) } list.sort((p, q) => q.score - p.score); const taken = [], free = p => taken.every(q => Math.hypot(p.x - q.x, p.z - q.z) > apart); for (const p of list) if (taken.length < best && free(p)) taken.push(facing(p))
    return Object.defineProperty(printed(taken), 'next', { value: list.find(free) ?? null })          // the best place that nobody has taken: whoever asks why one stands here compares it with this one
  }
  // #endregion

  // #region ask
  // Ask a rule at any point, also between the corners of the grid. What it reads is worked out for exactly this point, by the rules themselves, as far as they only look at their own place.
  ask(rule, reads, x, z, rng = null) { const known = {}, c = this.#spotFor(reads, x, z, known); if (rng) c.rng = rng; return rule(c) }
  #spotFor(reads, x, z, known) { const c = Object.create(this.spot); for (const r of reads) { if (past(r)) { if (this.last) (Object.hasOwn(c, 'before') ? c.before : c.before = {})[past(r)] = this.last.exact(past(r), x, z) } else if (!ALWAYS.includes(r)) c[r] = this.exact(r, x, z, known) } this.spot.x = c.x = x; this.spot.z = c.z = z; return c }
  exact(name, x, z, known = {}) {
    if (name in known) return known[name]; const own = this.lines[name] ?? orderOf(this.lines, [name]); let v
    if (own.kind === 'map' && typeof own.rule === 'function' && !(own.reads.some(past) && !this.last)) { v = own.rule(this.#spotFor(own.reads, x, z, known)); if (typeof v === 'boolean') v = v ? 1 : 0 }
    else { v = this.get(name); if (v instanceof Table) v = v.at(x, z); else if (Array.isArray(v)) v = neighbors(v, { x, z }) } return known[name] = v
  }
  // Everything that all maps say about one place.
  at(x, z) { const known = {}; for (const { name, kind } of Object.values(this.lines)) if (kind === 'map') this.exact(name, x, z, known); return known }
  // #endregion

  // A map as something that the ground of a place can be drawn from (melt.js): chart({ height }, { region: world.card('kind') }).
  card(name, moving) { return makers.card?.(this, name, moving) ?? this.get(name) }

  // Another world: the same page, with other values for some params. Whatever does not hang on them is taken from this one.
  change(chosen) { return new World(this.page, chosen, this, this.last) }
  // The same world one year later. Only what looks at the year before can have become different, and whatever hangs on that.
  next() {
    const looked = [...new Set(Object.values(this.page.lines).flatMap(l => l.reads.filter(past).map(past)))]; for (const n of looked) this.get(n)          // from here on, nobody has to look two years back
    const later = new World(this.page, {}, this, this); this.last = null; return later
  }
  after(years) { let w = this; for (let k = 0; k < years; k++) w = w.next(); return w }
  // Which lines has this world worked out itself, and which could it keep?
  get made() { return this.log.filter(l => l.made).map(l => l.name) }

  // #region follows
  // Everything that hangs on a name, directly or through others: what may have to be made again if it changes.
  follows(name) { const { lines } = this.page, out = new Set([name]); for (const n of orderOf(lines)) if (lines[n].reads.some(r => out.has(past(r) ?? r))) out.add(n); out.delete(name); return [...out] }
  // The page as a graph: for each line, how many steps lie between it and the params.
  graph() { const { lines } = this.page, level = {}; return orderOf(lines).map(name => { const { kind, reads } = lines[name], from = reads.filter(r => !free(r)); level[name] = from.length ? 1 + Math.max(...from.map(r => level[r])) : 0; return { name, kind, from, before: reads.filter(past).map(past), always: reads.filter(r => ALWAYS.includes(r)), level: level[name] } }) }
  // #endregion

  // ---------------------------------------------------------------- why?

  // #region why
  // Why is it like this, here? A rule does not know the answer, but one can ask it again. Let one thing that it reads be different, and leave everything else as it is: if the answer changes, this thing is a reason.
  // For a number we also look for the border: how different would it have to be? The best reason is the one with the nearest border, and near means that few places of the world lie between here and there. Then the reason is asked for its own reasons, until only params are left, the place itself, or chance.
  // other: which answers count as different. The first question decides it, and it is handed on: the wind is not asked what would make the drift a little smaller, but what would make this tree disappear.
  why(name, at = [0, 0], deep = 8, other = null) {
    const [x, z] = Array.isArray(at) ? at : [at.x ?? 0, at.z ?? 0], own = this.lines[name]; if (!own) orderOf(this.lines, [name]); this.get(name)
    const { kind, rule, reads, how } = own, value = byHand(rule) ? 1 : kind === 'things' ? this.ask(rule, reads, x, z, () => .5) : kind === 'map' ? this.exact(name, x, z) : this.get(name), same = answer(value)
    const node = { name, kind, value, at: [x, z], because: [], luck: reads.filter(r => LUCK.includes(r)), place: reads.some(r => r === 'x' || r === 'z') }
    if (byHand(rule)) return { ...node, byHand: true, value: rule.some(p => Math.hypot(p[0] - x, p[1] - z) < 1) ? 1 : 0 }          // here a chain ends: somebody has put it there
    if (how.says) node.says = typeof how.says === 'function' ? how.says(Object.assign(this.#spotFor(reads, x, z, {}), { [name]: value })) : how.says; if (kind === 'param' || !deep) return node
    // A map that is made as a whole cannot be asked again for one place. Then we only say where it comes from, and name no borders any more.
    // A ready-made rule may know reasons of its own (why). They can name something that is no line of the page, such as an animal of a community, and then they bring their own reasons along.
    if (typeof rule !== 'function') { const trail = n => { const { kind, reads } = this.lines[n], from = reads.find(r => !free(r)); return { name: n, kind, value: kind === 'map' ? this.exact(n, x, z) : this.get(n), at: [x, z], rough: true, luck: [], place: false, because: from ? [trail(from)] : [] } }; node.because = (tells(rule, 'why')?.(this, [x, z], at) ?? rule.reads.map(r => ({ name: r }))).map(b => this.lines[b.name] ? { ...trail(b.name), ...b } : b); return node }
    if (kind === 'once') { node.because = how.why ? how.why(this, [x, z], deep) : reads.filter(r => !free(r)).map(r => this.why(r, [x, z], 0)); return node }
    // A thing that is there with a likelihood of 0.8 has had luck, and it would be gone only below its own lucky number. And something that takes the best place would stand elsewhere if another place were better.
    // Where it does not stand, we ask what it would take: a better mark than the last of those that have found a place.
    const took = how.best ? this.get(name) : null, next = took ? took.next?.score ?? 0 : null, stands = took && same > next, least = took ? took.at(-1)?.score ?? 0 : null; if (took) node.best = stands ? next : Math.max(least, same)
    const differs = other ?? (took ? stands ? v => !(v > next) : v => v > least : kind === 'things' && at.luck !== undefined && typeof same === 'number' ? v => at.luck < v !== at.luck < same : v => differ(v, same))
    const c = this.#spotFor(reads, x, z, {}), found = []; if (reads.includes('rng')) c.rng = () => .5
    const say = (r, v) => { const now = c[r]; c[r] = v; let out; try { out = answer(rule(c)) } catch { out = same } c[r] = now; return out }
    for (const r of reads) {
      if (free(r)) continue; const now = c[r], others = this.#others(r); let best = null
      // What is neither a number nor a word, such as the plan of an island, cannot be put into the rule in another form. But if it knows reasons of its own for this place, they are ours, too.
      if (!others) { const l = this.lines[r]; if (l?.kind === 'once' && tells(l.rule, 'why')) for (const b of l.rule.why(this, [x, z], at)) if (b.limit !== undefined) found.push({ far: 1, much: 1, ...b }); continue }
      if (others.words) {
        // Which other word? The one that this place would have if its own best reason were different. So one step of the chain leads to the next.
        const first = this.lines[r].kind === 'map' && deep > 1 ? this.why(r, [x, z], deep - 1, v => differs(say(r, v))).because[0]?.instead : null
        for (const w of [first, ...others.words]) if (typeof w === 'string' && w !== now) { const out = say(r, w); if (differs(out)) { best = { name: r, value: now, instead: out, if: w, far: w === first ? .1 : .5, much: size(out, same) }; break } }
      } else for (const way of [-1, 1]) {
        // Go away from the present value, step by step, until the answer is another one. Then halve the last step until the border is found.
        const steps = others.spread.filter(v => way < 0 ? v < now : v > now).sort((a, b) => way * (a - b)); let last = now
        for (const v of steps) { if (!differs(say(r, v))) { last = v; continue } let a = last, b = v; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (differs(say(r, m))) b = m; else a = m } const far = Math.abs(rankOf(others.spread, b) - rankOf(others.spread, now)); if (!best || far < best.far) best = { name: r, value: now, limit: b, side: way < 0 ? 'below' : 'above', instead: say(r, b), far, much: size(say(r, v), same) }; break }
      }
      if (best) found.push(best)
    }
    // Nothing changes the answer alone? Then there may be two reasons at once, and each of them would be enough. So two things are different at the same time, as different as they can be.
    if (!found.length) {
      const ends = reads.filter(r => !free(r)).map(r => { const o = this.#others(r); return o && { r, now: c[r], ends: o.words ? o.words.filter(w => w !== c[r]) : [o.spread[0], o.spread.at(-1)] } }).filter(Boolean)
      search: for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) for (const a of ends[i].ends) { c[ends[i].r] = a; for (const b of ends[j].ends) { const out = say(ends[j].r, b); if (differs(out)) { for (const e of [ends[i], ends[j]]) found.push({ name: e.r, value: e.now, instead: out, together: true, far: .5, much: size(out, same) }); c[ends[i].r] = ends[i].now; break search } } c[ends[i].r] = ends[i].now }
    }
    found.sort((a, b) => typeof same === 'number' && !other && kind !== 'things' ? b.much - a.much : a.far - b.far)
    node.because = found.map(({ name: r, ...b }) => ({ ...this.why(r, [x, z], deep - 1, b.together ? null : v => differs(say(r, v))), ...b, value: b.value })); return node
  }
  // Other values that a name could have: all words of its map, or numbers from everywhere in the world, or the whole range of a param.
  #others(name) {
    const own = this.lines[name], v = this.get(name); if (own.kind === 'param') { const { min, max, options } = own.how; if (options) return { words: options, spread: [0, 1] }; if (typeof v !== 'number') return null; const a = min ?? Math.min(0, 2 * v), b = max ?? Math.max(1, 2 * v); return { spread: Array.from({ length: 25 }, (_, i) => a + i / 24 * (b - a)) } }
    if (v instanceof Table) return v.words ? { words: v.words, spread: [0, 1] } : { spread: v.spread() }; return null
  }
  // #endregion
}
// Which way is it from here to what a map of farFrom() measures, or to the nearest thing of a list? In degrees, as a thing turns.
const towards = (value, p) => { if (!Array.isArray(value)) return value.toward?.(p.x, p.z) ?? 0; let far = Infinity, best = null; for (const q of value) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > .01 && d < far) { far = d; best = q } } return best ? Math.atan2(best.x - p.x, best.z - p.z) * 180 / Math.PI : 0 }
// Where does a value stand among all values of a map, from 0 for the smallest to 1 for the largest?
const rankOf = (spread, v) => { const n = spread.length - 1; if (v <= spread[0]) return 0; if (v >= spread[n]) return 1; let i = 0; while (spread[i + 1] < v) i++; return (i + (v - spread[i]) / Math.max(1e-12, spread[i + 1] - spread[i])) / n }
const answer = v => v === true ? 1 : v === false ? 0 : v

// #region candidates
// The world is a grid of squares, and each of them holds one candidate for a line of things, with random numbers of its own. So a thing keeps its place and its size, whatever changes around it, and only the rule says whether it is there.
// The candidates do not depend on anything that can change, so they are drawn once.
export function candidatesOf(world, { name, how: { apart, size: sizes } }) {
  const key = [name, apart, sizes, world.size, world.seed].join('|'); if (world.drawn.has(key)) return world.drawn.get(key)
  const { size, seed } = world, many = Math.ceil(size / apart), half = size / 2, [a, b] = Array.isArray(sizes) ? sizes : [sizes, sizes], of = { I: [], J: [], X: [], Z: [], turn: [], large: [], luck: [] }
  for (let j = 0; j < many; j++) for (let i = 0; i < many; i++) {
    const rng = dice(seed, name, i, j), x = (i + .5 + .62 * (rng() - .5)) * apart - half, z = (j + .5 + .62 * (rng() - .5)) * apart - half, turn = rng() * 360, large = a + (b - a) * rng(), luck = rng()
    if (Math.abs(x) <= half && Math.abs(z) <= half) { of.I.push(i); of.J.push(j); of.X.push(x); of.Z.push(z); of.turn.push(turn); of.large.push(large); of.luck.push(luck) }
  }
  const all = { n: of.X.length }; for (const k in of) all[k] = Float64Array.from(of[k]); all.rng = q => { const rng = dice(seed, name, all.I[q], all.J[q]); for (let k = 0; k < 5; k++) rng(); return rng }; world.drawn.set(key, all); return all
}
// The short number of a list of things (printOf), from the places where they stand and the sides to which they look. Whoever reads the list can tell two lists apart only by these.
const eight = new Float64Array(1), two = new Int32Array(eight.buffer)
function printed(list) { let h = 0x51ed270b | 0; for (const p of list) for (const v of [p.x, p.z, p.turn, p.size]) { eight[0] = v; h = mix(mix(h, two[0]), two[1]) } shorts.set(list, `l${h >>> 0}.${list.length}`); return list }
// #endregion
// Two words differ if they are not the same. Two numbers differ if one of them is less than nine tenths of the other.
const differ = (a, b) => typeof a !== 'number' || typeof b !== 'number' ? a !== b : Math.abs(a - b) > .1 * Math.max(1e-6, Math.abs(a), Math.abs(b)), size = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) : 1

// Random numbers with an address: the world, the line, and the square.
const dice = (...address) => { let a = 0x9e3779b9 | 0; for (const k of address) for (const c of String(k) + '/') a = mix(a, c.charCodeAt(0)); const next = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; return Object.assign((lo = 1, hi) => hi === undefined ? next() * lo : lo + (hi - lo) * next(), { pick: l => l[Math.floor(next() * l.length)] }) }

// #region neighbors
// A list of things, as the rule for one place sees it: how many of them stand within so many meters, and how far away is the nearest one?
export function neighbors(list, c) {
  const side = 6, cells = list.cells ??= (() => { const m = new Map(); for (const p of list) if (p.x !== undefined) { const k = `${Math.floor(p.x / side)},${Math.floor(p.z / side)}`; (m.get(k) ?? m.set(k, []).get(k)).push(p) } return m })()
  Object.defineProperty(list, 'cells', { value: cells, enumerable: false, writable: true })
  const within = r => { const out = [], n = Math.ceil(r / side), a = Math.floor(c.x / side), b = Math.floor(c.z / side); for (let j = b - n; j <= b + n; j++) for (let i = a - n; i <= a + n; i++) for (const p of cells.get(`${i},${j}`) ?? []) if (Math.hypot(p.x - c.x, p.z - c.z) <= r) out.push(p); return out }
  return { all: list, within, near: (r = 3) => within(r).length, get far() { let d = 1e9; for (const p of list) if (p.x !== undefined) d = Math.min(d, Math.hypot(p.x - c.x, p.z - c.z)); return d } }
}
// #endregion

// ---------------------------------------------------------------- ready-made maps

// Some maps cannot be worked out one place at a time. A drop of rain has to know where the drop above it goes. These rules see a whole map and give a whole map back.
// text: how somebody would write it on a page.
const whole = (reads, make, why, text) => ({ reads, make, why, text })
// A rule that somebody else can make as well: he gets its name and what it was given, and calls the same function (melt.js).
const away = (called, given, rule) => ({ ...rule, away: { called, given }, text: `${called}('${given[0]}')` })

// #region downhill
// Where the rain runs: how many square meters of land send their water through each place. The sea climbs up the land in thought, always at the lowest place first.
// Whoever is reached is reached from below, so this neighbor is where its water goes. Then the way is walked back, from the highest place to the sea, and everybody hands on what has come together.
export const downhill = (from = 'height', { sea = 0 } = {}) => away('downhill', [from, { sea }], whole([from], all => {
  const H = all[from], { n, cell } = H, N = n * n, to = new Int32Array(N).fill(-1), seen = new Uint8Array(N), order = new Int32Array(N), out = new Table(H.size, n)
  // Whom the sea has reached and not yet passed: a heap, in which nobody is higher than the two behind him. So the lowest one stands in front.
  const heap = new Int32Array(N), high = new Float64Array(N); let many = 0, passed = 0
  const push = (h, q) => { let i = many++; while (i) { const p = i - 1 >> 1; if (high[p] <= h) break; high[i] = high[p]; heap[i] = heap[p]; i = p } high[i] = h; heap[i] = q }
  const pop = () => { const top = heap[0], h = high[--many], q = heap[many]; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= many) break; if (k + 1 < many && high[k + 1] < high[k]) k++; if (high[k] >= h) break; high[i] = high[k]; heap[i] = heap[k]; i = k } high[i] = h; heap[i] = q; return top }
  for (let q = 0; q < N; q++) { const i = q % n; if (H.v[q] <= sea || q < n || q >= N - n || i === 0 || i === n - 1) { seen[q] = 1; push(H.v[q], q) } }
  while (many) {
    const h = high[0], q = pop(), i = q % n, j = (q - i) / n; order[passed++] = q
    for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) { const r = b * n + a; if (seen[r]) continue; seen[r] = 1; to[r] = q; push(Math.max(H.v[r], h + 1e-5), r) }
  }
  out.v.fill(cell * cell); for (let k = N - 1; k >= 0; k--) { const q = order[k]; if (to[q] >= 0) out.v[to[q]] += out.v[q] } for (let q = 0; q < N; q++) if (H.v[q] <= sea) out.v[q] = 0
  out.to = to; return out
}, (world, [x, z]) => [{ name: from }]))
// #endregion

// #region farFrom
// How many meters is it from here to the nearest place where the rule says yes?
// First every place asks only up and down its own column. Then it goes along its row: somebody there who is i squares away and has a yes d squares up or down offers a distance of √(i² + d²). Seen along the row, each offer is a curve,
// and only those that are the lowest somewhere have to be kept. So the whole map is done in four walks, however large it is.
export const farFrom = rule => { const reads = readsOf(rule, 'farFrom()'); return whole(reads, (all, world) => {
  const yes = world.everywhere(rule, reads).v, n = world.fine, N = n * n, out = new Table(world.size, n), far = 2 * n, up = new Int32Array(N)
  for (let i = 0; i < n; i++) { let d = far; for (let q = i; q < N; q += n) up[q] = d = yes[q] ? 0 : Math.min(far, d + 1); d = far; for (let q = N - n + i; q >= 0; q -= n) { d = up[q] < d + 1 ? up[q] : d + 1; up[q] = d } }
  const who = new Int32Array(n), from = new Int32Array(n), offer = (x, i, d) => (x - i) * (x - i) + d * d
  for (let j = 0; j < n; j++) {
    const row = j * n; let k = 0; who[0] = 0; from[0] = 0
    // Is the newcomer u lower than the last one who was kept, already where that one begins? Then nobody needs that one.
    for (let u = 1; u < n; u++) { const d = up[row + u]; while (k >= 0 && offer(from[k], who[k], up[row + who[k]]) > offer(from[k], u, d)) k--; if (k < 0) { k = 0; who[0] = u; from[0] = 0; continue } const i = who[k], e = up[row + i], w = 1 + Math.floor((u * u - i * i + d * d - e * e) / (2 * (u - i))); if (w < n) { k++; who[k] = u; from[k] = w } }
    for (let x = n - 1; x >= 0; x--) { const i = who[k], d = up[row + i]; out.v[row + x] = d >= far ? world.size : Math.min(world.size, Math.sqrt(offer(x, i, d)) * out.cell); if (x === from[k]) k-- }
  }
  // Which way is it? In degrees, as a thing turns: 0 looks to the south, 90 to the east.
  out.toward = (x, z, e = 2 * out.cell) => { const a = out.at(x - e, z) - out.at(x + e, z), b = out.at(x, z - e) - out.at(x, z + e); return Math.atan2(a, b) * 180 / Math.PI }; return out
}, null, `farFrom(${rule})`) }
// #endregion

// #region areas
// The connected pieces of a map of words: a list with the word, the size in square meters, the middle, and which other pieces it touches. least: smaller ones are left out.
export const areas = (from, { least = 12 } = {}) => away('areas', [from, { least }], whole([from], all => {
  const T = all[from], { n, cell, v } = T, N = n * n, id = new Int32Array(N).fill(-1), open = new Int32Array(N), list = []
  // From every place that belongs to nobody yet, go to all neighbors with the same word, and from them on.
  for (let s = 0; s < N; s++) {
    if (id[s] >= 0) continue; const me = list.length, word = v[s]; let k = 1, size = 0, X = 0, Z = 0; open[0] = s; id[s] = me; const go = q => { if (id[q] < 0 && v[q] === word) { id[q] = me; open[k++] = q } }
    while (k) { const q = open[--k], i = q % n; size++; X += i; Z += (q - i) / n; if (i < n - 1) go(q + 1); if (i) go(q - 1); if (q < N - n) go(q + n); if (q >= n) go(q - n) }
    list.push({ id: me, kind: T.words ? T.words[word] : word, size: size * cell * cell, x: X / size * cell - T.size / 2, z: Z / size * cell - T.size / 2, touches: new Map() })
  }
  const meet = (q, r) => { if (id[q] === id[r]) return; const a = list[id[q]], b = list[id[r]]; a.touches.set(b.id, (a.touches.get(b.id) ?? 0) + cell); b.touches.set(a.id, (b.touches.get(a.id) ?? 0) + cell) }
  for (let q = 0; q < N; q++) { if (q % n < n - 1) meet(q, q + 1); if (q < N - n) meet(q, q + n) }
  const big = list.filter(a => a.size >= least).map(a => ({ ...a, touches: [...a.touches].filter(([i]) => list[i].size >= least).map(([i, m]) => ({ id: i, kind: list[i].kind, along: m })) })); big.ids = id; big.n = n; return big
}))
// #endregion

// ---------------------------------------------------------------- in words

// #region inWords
const said = v => typeof v === 'number' ? (Math.abs(v) >= 100 ? Math.round(v) : +v.toFixed(Math.abs(v) < 10 ? 2 : 1)) + '' : v === true ? 'yes' : v === false ? 'no' : typeof v === 'string' ? v : 'known'
// The chain of reasons as sentences. Each of them says what is, because of what, and what would have to be different. Only the best reason of each step is followed.
export function inWords(node) {
  const out = [], seen = new Set(); let now = node
  if (typeof node.small === 'string') { for (let n = node; n; n = n.because[0]) out.push([n.says, n.small].filter(Boolean).join(' ')); return out }          // the large island answers in whole sentences (because.js)
  while (now) {
    const b = now.because[0], { name, kind, value, best } = now, root = now === node, chance = kind === 'things' && best === undefined && !now.byHand && value > 0 && value < 1
    // What is the case? One of the trees stands here, or the drift is 0.5.
    const it = kind === 'once' ? `'${name}' is one answer for the whole world` : kind !== 'things' ? `'${name}' is ${said(value)}${root ? ' here' : ''}` : best !== undefined ? `'${name}' ${value > best ? 'stands' : 'does not stand'} here` : now.byHand ? `'${name}' ${value ? 'stands' : 'does not stand'} here` : `${value > 0 ? 'One' : 'None'} of '${name}' stands here`
    // And what would be the case beyond the border of a reason? A number in the middle of a chain is asked for the border of its own: below which value would the next one change?
    const otherwise = q => kind === 'things' && best !== undefined ? value > best ? 'another place would be better' : 'it would stand here' : kind === 'things' ? chance ? `it would be ${said(q.instead)}` : q.instead > 0 ? 'one would' : 'none would' : typeof q.instead === 'number' && now.limit !== undefined ? `it would ${now.side === 'below' ? 'fall below' : 'rise above'} ${said(now.limit)}` : `it would be ${said(q.instead)}`
    const border = q => q.limit !== undefined ? ` ${q.side === 'below' ? 'Below' : 'Above'} ${said(q.limit)}, ${otherwise(q)}.` : q.if !== undefined ? ` If it were ${said(q.if)}, ${otherwise(q)}.` : ''
    if (now.says && kind !== 'param') out.push(now.says)
    if (!b || seen.has(b.name)) {
      if (!b && !now.words) out.push(best !== undefined ? `${it} because ${value > best ? 'no other' : 'another'} place is better for it.` : chance ? `${it}. The chance for that is ${said(value)} everywhere.` : now.byHand || kind === 'param' ? `${it} because somebody has ${kind === 'param' ? 'chosen it' : value ? 'put it there' : 'put it somewhere else'}.` : now.luck?.length && !now.place ? `${it} by chance. In another world it would be different.` : `${it} because of the place itself${now.luck?.length ? ', and by chance' : ''}.`); break
    }
    seen.add(b.name); if (b.words) { out.push(b.words); now = b; continue }          // a ready-made rule may give reasons in its own words
    if (b.rough) { let end = b; while (end.because[0]) end = end.because[0]; out.push(`${it}. It is made from the whole map of '${b.name}'${end !== b ? `, which hangs on '${end.name}'` : ''}. For one place alone, nobody can say what would have to be different.`); break }
    const two = b.together ? now.because.filter(q => q.together) : []
    if (two.length > 1) { out.push(`${it} for two reasons at once: ${two.map(q => `'${q.name}' is ${said(q.value)}`).join(', and ')}. Only if both were different, ${otherwise(two[0])}.`); break }
    if (b.kind === undefined && b.says) { out.push(`${it}.`, b.says); break }          // a ready-made rule may give reasons in its own words
    if (kind === 'things' && best !== undefined) out.push(`${it} because ${value > best ? 'no other' : 'another'} place is better for it.`, `Here '${b.name}' is ${said(b.value)}.${border(b)}`)
    else out.push(`${chance ? `${it}. The chance for that is ${said(value)},` : it} ${b.limit === undefined && b.if === undefined ? `and comes from '${b.name}'` : `because '${b.name}' is ${said(b.value)}`}.${border(b)}`); now = b
  }
  return out
}
// #endregion
