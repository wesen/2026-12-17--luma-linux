// A history as a line of a page (chapter 27): .once('past', saga([event('lands', ({ landing }) => landing[0]), …])).
// An event has a rule like every other line. What it has to know stands in its brackets: lines of the page, and other events, as soon as they have happened. In every year each rule is asked whether it can happen now.
// So nobody writes down in which order things happen, or why. The reasons are found by asking the rule once more, without one of the things that it has read.
// This file draws nothing. What an event leaves behind is a list of things, and sceneof.js puts them where they lie. The history of the large island is made in the same way, from far more rules (saga.js).
import { api, asks, fail, kindOf, stateOf, nearest } from './core.js'
import { readsOf as bracketsOf, Table, ALWAYS } from './systems.js'
import { footpath } from './rules.js'

const WORD = /^[A-Za-z_$][\w$]*$/, near = (name, names) => { const n = nearest(String(name), names); return n ? `Did you mean '${n}'?` : `There are ${names.slice(0, 14).join(', ')}.` }
// Random numbers with an address, as in systems.js: the world, the event, and what they are for.
const dice = (...address) => { let a = 0x9e3779b9 | 0; for (const k of address) for (const c of String(k) + '/') { a = Math.imul(a ^ c.charCodeAt(0), 0x5bd1e995); a ^= a >>> 15 } return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// The brackets of a rule are read once and remembered.
const READS = new WeakMap(), readsOf = (rule, who) => { if (!READS.has(rule)) READS.set(rule, bracketsOf(rule, who)); return READS.get(rule) }

// #region asking
// A rule for a place is asked at thousands of places, one after the other. ask(q, H) goes to corner q of the maps: every map says what it says there, and every list how far away its things are.
const around = (list, c) => ({ all: list, get far() { let d = Infinity; for (const p of list) { const a = p.x - c.x, b = p.z - c.z, q = a * a + b * b; if (q < d) d = q } return d < Infinity ? Math.sqrt(d) : 1e9 }, near(r = 3) { let n = 0; for (const p of list) { const a = p.x - c.x, b = p.z - c.z; if (a * a + b * b <= r * r) n++ } return n }, within(r) { return list.filter(p => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 <= r * r) } })
export function asking(world, given, rule) {
  const reads = readsOf(rule), here = world.spot, c = { seed: world.seed, size: world.size, x: 0, z: 0, noise: here.noise }, maps = []
  for (const r of reads) { const v = given[r]; if (v instanceof Table) maps.push([r, v]); else if (Array.isArray(v)) c[r] = around(v, c); else if (v !== undefined) c[r] = v }
  return (q, H) => { c.x = here.x = q % H.n * H.cell - H.size / 2; c.z = here.z = (q / H.n | 0) * H.cell - H.size / 2; for (const [r, t] of maps) c[r] = t.words ? t.words[t.v[q]] : t.v[q]; return rule(c) }
}
// #endregion

// ---------------------------------------------------------------- an event

// #region event
const place = (who, rule) => typeof rule === 'function' || typeof rule === 'string' && WORD.test(rule) ? rule : fail('E741', `${who} takes a rule for a place, or the name of something that stands there`, "For example .at(({ height }) => height) for the highest place, or .at('landing').")
export const event = api('event', {
  start(name, when) {
    if (typeof name !== 'string' || !WORD.test(name) || ALWAYS.includes(name) || name === 'year') fail('E740', `event() takes a name first, not ${JSON.stringify(name) ?? 'nothing'}`, "One word that stands in the brackets of other events, such as event('lands', ({ landing }) => landing[0]).")
    if (typeof when !== 'function') fail('E740', `event('${name}') takes a rule, not a ${kindOf(when)}`, 'A lambda that says whether it can happen now. If it gives a thing or a place, it happens there.')
    return { name, when, where: null, takes: [1, 4], left: [], clears: [], from: null, says: null }
  },
  methods: {
    // Where does it happen? The best place for a rule, or where something stands. Without this it happens where the rule has pointed.
    at: (s, rule) => ({ where: place(`.at() of '${s.name}'`, rule) }),
    // How many years pass until it happens, once it can. It has to be possible all this time.
    takes: (s, least, most = least) => least >= 1 && most >= least ? { takes: [Math.round(least), Math.round(most)] } : fail('E742', `.takes() of '${s.name}' takes years`, 'From 1 on, the smaller number first: .takes(2, 5).'),
    // What is left of it. many: how many, apart: how far from each other. at: a place of their own. turn, room and air mean the same as for the things of a page.
    leaves: asks('leaves', { many: 1, apart: 1.6, at: null, turn: null, size: 1, room: null, air: null }, (s, what, how) => ({ left: [...s.left, { what, ...how, at: how.at === null ? null : place(`at of '${s.name}'`, how.at) }] })),
    // Whatever these events have left is gone from now on, such as a boat that sails away. So are the things of a line of the page, if there is something else in their place now.
    clears: (s, ...names) => ({ clears: [...s.clears, ...names] }),
    // Somebody goes there again and again, and it shows on the ground: from where?
    wears: (s, from) => ({ from: place(`.wears() of '${s.name}'`, from) }),
    says: (s, text) => ({ says: String(text) }),
  },
  gives: { name: s => s.name },
  docs: {
    $: "Something that can happen in a history: event('guest', ({ fire }) => fire?.ago > 2). Its rule is asked in every year", at: 'Where it happens: the best place for a rule, or the name of a thing', takes: 'How many years pass until it happens, once it can: .takes(2, 5)',
    leaves: 'What is left of it: .leaves(kit.stump(), { many: 4 })', clears: 'What these events have left is gone from now on', wears: "Somebody goes there for years, and a trail is left: .wears('hut')", says: 'The event as a sentence', name: 'Its name',
  },
})
// #endregion

// ---------------------------------------------------------------- a history

// #region saga
// Everything that all rules read, without the names of the events themselves: that is what the history reads of the page.
const rulesOf = e => [e.when, e.where, ...e.left.flatMap(l => [l.at, l.turn])].filter(r => typeof r === 'function'), namesOf = e => [e.where, e.from, ...e.clears, ...e.left.flatMap(l => [l.at, l.turn])].filter(r => typeof r === 'string')
const readBy = events => { const own = events.map(e => e.name), out = new Set(['seed']); for (const e of events) for (const r of [...rulesOf(e).flatMap(r => readsOf(r, `a rule of '${e.name}'`)), ...namesOf(e)]) if (!own.includes(r) && r !== 'year' && !['x', 'z'].includes(r)) out.add(r); if (events.some(e => e.from)) for (const r of ['height', 'slope']) out.add(r); return [...out] }
export const saga = asks('saga', { years: 40 }, (list, { years }) => {
  if (!Array.isArray(list)) fail('E743', `saga() takes a list of events, not a ${kindOf(list)}`, 'In square brackets: saga([event(…), event(…)], { years: 40 }).'); const k = list.findIndex(e => kindOf(e) !== 'event'); if (k >= 0) fail('E743', `number ${k + 1} in the list of saga() is no event, but a ${kindOf(list[k])}`, "An event begins with event('name', rule).")
  const events = list.map(stateOf), twice = events.map(e => e.name).find((n, i, l) => l.indexOf(n) !== i); if (twice) fail('E743', `two events are called '${twice}'`, 'Every event needs a name of its own, because others read it by its name.')
  if (!(years >= 1 && years <= 2000)) fail('E743', `a history of ${years} years`, 'From 1 to 2,000.')
  return { events, years, reads: readBy(events), make: (all, world) => new Past(events, years, all, world), print: p => p.toString(), keep: 40, why: (world, at, asked) => { const p = [...world.values.values()].find(v => v instanceof Past && v.rules === events); return asked?.of ? [p.why(asked.of, world)] : p.events.map(e => p.why(e.name, world, 1)) } }
})
// #endregion

export class Past {
  constructor(rules, years, all, world) {
    Object.defineProperties(this, { rules: { value: rules }, given: { value: all }, world: { value: world } }); this.kind = 'past'; this.years = years; this.events = []; const names = rules.map(e => e.name)
    for (const e of rules) for (const r of [...rulesOf(e).flatMap(r => readsOf(r)), ...namesOf(e)]) if (!names.includes(r) && !ALWAYS.includes(r) && r !== 'year' && !(r in all)) fail('E744', `the event '${e.name}' reads '${r}', and nobody writes it`, near(r, [...names, ...Object.keys(all)]))
    this.#tell()
  }

  // #region tell
  // Year after year, every rule that has not had its turn is asked. All of them look at the same past, the one at the beginning of the year. Whoever has said yes for long enough happens.
  // How long is that? Each event has random numbers of its own. So if something changes in the land, only what hangs on it takes another course.
  #tell() {
    const since = {}, wait = Object.fromEntries(this.rules.map(e => [e.name, e.takes[0] + Math.floor(dice(this.world.seed, 'past', e.name)() * (e.takes[1] - e.takes[0] + 1))]))
    for (this.year = 1; this.year <= this.years; this.year++) {
      const now = []; for (const e of this.rules) {
        if (this[e.name]) continue; const yes = e.when(this.#seen(e.when)); if (!yes) { delete since[e.name]; continue }
        since[e.name] ??= this.year - 1; if (this.year - since[e.name] >= wait[e.name]) now.push([e, yes])
      }
      for (const [e, yes] of now) { const because = this.#because(e), at = this.#place(e, yes); this.events.push({ name: e.name, year: this.year, ...at && { x: at.x, z: at.z }, because, borders: this.#borders(e, because), says: e.says }) }
      for (const [e] of now) this[e.name] = this.events.find(q => q.name === e.name)
    }
    this.year = this.years; const gone = new Set(this.rules.filter(e => this[e.name]).flatMap(e => e.clears)); this.cleared = [...gone].filter(n => n in this.given); this.left = this.rules.flatMap(e => this[e.name] && !gone.has(e.name) ? this.#left(e) : []); this.#worn()
  }
  // What a rule sees of the world: whole maps and lists, and of every event that has happened its year, its place, and how many years ago it was.
  #seen(rule, without = null) {
    const out = { year: this.year, seed: this.world.seed, size: this.world.size }
    for (const r of readsOf(rule)) if (!without?.includes(r)) { const e = this[r]; if (this.rules.some(q => q.name === r)) out[r] = e && { ...e, ago: this.year - e.year }; else if (r in this.given) out[r] = this.given[r] } else if (Array.isArray(this.given[r])) out[r] = []; return out
  }
  // #endregion

  // #region because
  // Why did it happen? Ask its rule again, without one of the things that it has read. If the answer is no now, this thing was a reason. If nothing changes the answer alone, there were two reasons at once.
  #because({ when }) {
    const reads = readsOf(when).filter(r => r !== 'year' && !ALWAYS.includes(r) && (this[r] || r in this.given)), without = (...list) => { try { return !when(this.#seen(when, list)) } catch { return true } }
    const alone = reads.filter(r => without(r)); if (alone.length) return alone
    for (let i = 0; i < reads.length; i++) for (let j = i + 1; j < reads.length; j++) if (without(reads[i], reads[j])) return [reads[i], reads[j]]; return []
  }
  // A number among the reasons has a border. Go away from it, step by step, until the rule says no, and then halve the last step. The nearer border counts. on: with exactly this number it would not happen any more.
  #borders({ when }, because) {
    const out = {}; for (const r of because) {
      const is = this.given[r]; if (this[r] || typeof is !== 'number' || !Number.isFinite(is)) continue
      const says = v => { const c = this.#seen(when); c[r] = v; try { return !!when(c) } catch { return false } }, size = Math.max(1, Math.abs(is)) / 50; let best = null
      for (const way of [1, -1]) { let last = 0, step = size; while (step < 1e3 * size && says(is + way * step)) { last = step; step *= 1.25 } if (step >= 1e3 * size || best && last > best.far) continue; for (let k = 0; k < 40; k++) { const m = (last + step) / 2; if (says(is + way * m)) last = m; else step = m } const limit = +(is + way * step).toPrecision(4); best = { limit, side: way > 0 ? 'above' : 'below', on: !says(limit), far: step } }
      if (best) out[r] = best
    } return out
  }
  // The reasons of an event with their own reasons, back to the lines of the page. A number of the page comes first, because it could easily be another one, then what has happened last.
  // There the chain changes from one kind of question to another. World.why lies to a rule at one place. But a number such as 'feeds' has been counted in the whole world, and no place can answer for it. So the chain says that and ends. hangsOn goes on from there.
  why(name, world = this.world, deep = 9, first = true) {
    const e = this[name], number = r => typeof this.given[r] === 'number' ? 1e6 : this[r]?.year ?? -1; if (!e) fail('E745', `'${name}' has not happened`, this.rules.some(q => q.name === name) ? 'Its rule never said yes for long enough.' : near(name, this.events.map(q => q.name)))
    const at = [e.x ?? 0, e.z ?? 0], end = (name, words, value) => ({ name, kind: 'once', value, at, luck: [], place: false, words, because: [] })
    const line = r => {
      const v = this.given[r], b = e.borders[r]; if (typeof v !== 'number') return { ...world.why(r, at, 6), words: `Because of '${r}'.` }
      const other = b ? ` ${b.side === 'above' ? b.on ? `From ${b.limit} on` : `Above ${b.limit}` : b.on ? `With ${b.limit} or less` : `Below ${b.limit}`}, this would not have happened.` : '', chosen = world.lines[r]?.kind === 'param'
      return { ...end(r, `Because '${r}' is ${v}.${other}${chosen ? ' Somebody has chosen it.' : ''}`, v), ...b, because: chosen ? [] : [end('hangsOn', `'${r}' is one number for the whole world. hangsOn() says what it hangs on.`)] }
    }
    return { name, kind: 'event', value: true, year: e.year, at, luck: [], place: false, words: `${first ? 'In' : 'Because in'} year ${e.year}: ${e.says ?? name}`, because: deep < 2 ? [] : [...e.because].sort((a, b) => number(b) - number(a)).map(r => this[r] ? this.why(r, world, deep - 1, false) : line(r)) }
  }
  // #endregion

  // #region places
  // The best place for a rule: it is asked at every corner of the maps, as the rule for a line of things. An event that it reads is like a list with one thing.
  #best(rule, many, apart, taken = []) {
    const H = this.given.height ?? Object.values(this.given).find(v => v instanceof Table), all = []; if (!H) fail('E744', 'a history needs a map to find a place on', "Some line of the page has to be a map, such as 'height'.")
    const events = Object.fromEntries(this.rules.map(e => [e.name, this[e.name] ? [this[e.name]] : []])), ask = asking(this.world, { ...this.given, ...events }, rule); for (let q = 0; q < H.v.length; q++) { const v = +ask(q, H); if (v > 0) all.push([v, q]) }
    all.sort((a, b) => b[0] - a[0]); const out = []; for (const [, q] of all) { if (out.length >= many) break; const [x, z] = H.point(q); if ([...out, ...taken].every(p => Math.hypot(p.x - x, p.z - z) >= apart)) out.push({ x, z }) } return out
  }
  #spot(rule, many = 1, apart = 1.6, taken = []) {
    if (typeof rule === 'function') return this.#best(rule, many, apart, taken); const e = this[rule], v = this.given[rule]; return e?.x !== undefined ? [{ x: e.x, z: e.z, turn: e.turn }] : Array.isArray(v) ? v.slice(0, many) : []
  }
  #place(e, yes) { if (e.where) return this.#spot(e.where)[0] ?? null; if (yes?.x !== undefined) return yes; if (Array.isArray(yes) && yes[0]?.x !== undefined) return yes[0]; return e.when && [...this.#because(e)].map(r => this[r]).filter(q => q?.x !== undefined).sort((a, b) => b.year - a.year)[0] || null }
  // What lies there today. Two things never stand in each other.
  #left(e) {
    const { world, given } = this, at = this[e.name], shore = this.taken ??= []
    return e.left.map((l, k) => {
      const spots = l.at ? this.#spot(l.at, l.many, l.apart, shore) : at.x === undefined ? [] : l.many === 1 ? [at] : Array.from({ length: l.many }, (_, i) => { const a = 2.4 * i, r = l.apart * Math.sqrt(i); return { x: at.x + r * Math.sin(a), z: at.z + r * Math.cos(a) } }), rng = dice(world.seed, 'left', e.name, k)
      const list = spots.map((p, i) => { const turn = typeof l.turn === 'number' ? l.turn : typeof l.turn === 'string' ? given[l.turn]?.toward?.(p.x, p.z) ?? (this[l.turn] ? Math.atan2(this[l.turn].x - p.x, this[l.turn].z - p.z) * 180 / Math.PI : 0) : p.turn ?? rng() * 360, q = { id: `${e.name}${k}.${i}`, x: p.x, z: p.z, turn, size: l.size * (p.size ?? 1), event: e.name }; shore.push(q); return q })
      return { line: { name: `${e.name}${k || ''}`, kind: 'things', rule: [], how: { what: l.what, best: l.many, room: l.room, air: l.air } }, list }
    }).filter(q => q.list.length)
  }
  // Where somebody has gone for years, there is a trail.
  #worn() {
    const all = { ...this.given }; this.paths = []
    for (const e of this.rules) if (e.from && this[e.name]?.x !== undefined) { const [a] = this.#spot(e.from); if (!a) continue; const made = footpath('from_', 'to_').make({ ...all, from_: [a], to_: [this[e.name]] }, this.world); this.paths.push({ ...made, wide: .55, event: e.name }) }
  }
  // #endregion

  // Everything as sentences, one for each event.
  get told() { return this.events.map(e => `Year ${e.year}. ${e.says ?? e.name}`) }
  toString() { return JSON.stringify([this.years, this.events.map(e => [e.name, e.year, e.x, e.z]), this.left.map(q => q.list.map(p => [p.x, p.z, p.turn]))]) }
  toJSON() { return { events: this.events, years: this.years } }
}
