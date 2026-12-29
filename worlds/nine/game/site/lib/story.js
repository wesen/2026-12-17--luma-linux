// What happened here. A story is a graph: events, each with its causes, and each leaves something behind. The years pass over what is left, and a visitor reads it backwards.
// This file knows nothing about drawing, and nothing about what is worth telling.
import { api, asks, part, over, points, aloft, one, fail, nearest, kindOf, stateOf, registry, clamp, resolve, random, compose, multiply } from './core.js'
import { blend } from './palettes.js'
import * as kit from './kit.js'

// ---------------------------------------------------------------- the years

// #region age
// What the years do to a thing. Wood rots, and its pieces go missing one after the other. Stone and clay stay, and get moss. Everything leans a little more, and sinks.
// Nobody lights the lamps any more. And when the piece is gone that has carried the others, they lie on the ground.
// lasts: in how many years half of all pieces of such a thing are gone.
const STUFF = { bark: { lasts: 90, moss: 70 }, leaf: { lasts: 12, moss: 30 }, skin: { lasts: 25, moss: 60 }, veil: { lasts: 1, moss: 99 }, stone: { lasts: Infinity, moss: 60 }, agate: { lasts: 700, moss: 120 }, metal: { lasts: 240, moss: 160 }, iron: { lasts: 300, moss: 160 } }
const stuffOf = s => STUFF[typeof s.set.marks === 'string' ? s.set.marks : 'stone'] ?? { lasts: 200, moss: 90 }
const plus = (value, more) => c => { const v = value === undefined ? 0 : resolve(value, c); return v + more(c) }
const BRIEF = ['flame', 'steam', 'tea']                                       // what is gone after a day, whatever it is made of
function older(s, years, deep = 0, unsupported = null) {
  if (!(years > 0)) return {}
  const { lasts, moss } = stuffOf(s), bare = !s.set.shape, green = clamp(years / moss / 2, 0, .62), lean = Math.min(11, years * .11), set = { ...s.set }, was = s.set.where
  const rng = c => random(`${c.path}:years`)                                 // the same piece always has the same fate, whatever the year
  const rotten = (path, lasts) => random(`${path}:years`)() <= 1 - .5 ** (years / lasts)
  if (!bare) {
    set.where = c => (was === undefined || !!resolve(was, c)) && !BRIEF.includes(s.name) && !rotten(c.path, lasts)
    set.tint = c => blend(s.set.tint === undefined ? 'stone' : resolve(s.set.tint, c), 'moss', green)
    if (s.set.glow !== undefined && years > 1) Object.assign(set, { glow: 0, tint: 'slate', fade: 'ridge', shade: 'ink' })          // no fire burns that long, and no lamp
    if (years > moss && (s.set.marks === 'bark' || s.set.marks === 'stone')) set.marks = 'mossy'
  }
  if (!deep) { set.tilt = plus(s.set.tilt, c => { const r = rng(c); r(); return r(-1, 1) * lean }); set.roll = plus(s.set.roll, c => { const r = rng(c); r(); r(); return r(-1, 1) * lean }); set.lift = plus(s.set.lift, () => -Math.min(.16, years * .0016)) }
  // What has fallen lies flat.
  if (unsupported) {
    for (const k of ['tilt', 'roll']) set[k] = c => unsupported(c) ? 0 : s.set[k] === undefined ? 0 : resolve(s.set[k], c)
    set.lift = plus(s.set.lift, c => unsupported(c) ? -above(s, c) / c.m[5] : 0)
  }
  // In a thing made of several pieces, the first one that can rot carries the others: the plank of a bench, the hull of a boat.
  const first = s.emits.find(e => kindOf(e.child) === 'part' && stateOf(e.child).set.shape !== undefined && stuffOf(stateOf(e.child)).lasts < 200), who = first && stateOf(first.child)
  const gone = c => rotten(`${c.up.path}/${who.alias ?? who.name}#0`, stuffOf(who).lasts)
  const emits = s.emits.map(e => kindOf(e.child) === 'part' ? { ...e, child: part.from({ ...stateOf(e.child), ...older(stateOf(e.child), years, deep + 1, first && e !== first ? gone : null) }) } : e)
  // Something grows on it, on whatever looks up.
  const growth = !bare && years > 25 && moss < 100 ? [{ child: kit.moss({ size: .16, detail: 1 }), where: over(s.name, Math.min(9, Math.round(years / 14))) }] : []
  return { set, emits: [...emits, ...growth] }
}
// How far does the lowest point of this piece lie above the ground, in meters?
function above(s, c) {
  const read = k => { if (s.set[k] === undefined) return undefined; c.setting = k; const v = resolve(s.set[k], c); c.setting = 'lift'; return v }
  const [shape, follow] = ['shape', 'follow'].map(read), from = follow ? multiply(c.m, follow.length === 16 ? follow : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...follow, 1]) : c.m
  const m = compose(from, read('turn') ?? 0, 0, 0, read('lift') ?? 0, read('push') ?? 0, read('size') ?? 1), p = shape?.mesh().position ?? [0, 0, 0]
  let low = Infinity; for (let i = 0; i < p.length; i += 3) low = Math.min(low, m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13])
  const gap = low - c.up.host.floor(m[12], m[14]); return gap > .03 ? gap : 0
}
const YEARS = 'What so many years have done to it: it leans and sinks, wood falls apart, stone gets moss, and no lamp burns any more. .age(40)'
part.methods.age = (s, years) => { if (typeof years !== 'number' || !(years >= 0)) fail('E510', `.age() takes a number of years, not ${kindOf(years) === 'number' ? years : `a ${kindOf(years)}`}`, 'For example .age(40).'); return older(s, years) }
registry.part.docs.age = YEARS; if (!registry.part.methods.includes('age')) registry.part.methods.push('age')
// #endregion

// ---------------------------------------------------------------- the story

const eventOf = (s, name, who) => s.events.find(e => e.name === name) ?? fail('E511', `${who} speaks of '${name}', and nothing of that name has happened`, (near => near ? `Did you mean '${near}'?` : s.events.length ? `So far: ${s.events.map(e => e.name).join(', ')}.` : 'Write its .event() first.')(nearest(String(name), s.events.map(e => e.name))))
const events = asks('event', { after: null, years: 0, leaves: null, ages: true }, (name, how) => ({ name, ...how }))
const question = asks('asks', { at: 0, until: null }, (words, how) => ({ words, ...how }))

// #region story
// after: what this event comes from, as one name or a list of them. years: how long after the last of its causes it happened.
// leaves: what it has left behind, as a part, as [part, where], as a list of such pairs (where is an arrangement, or a list of points as for points() or aloft()), or as a lambda that is told how many years ago it was.
export const story = api('story', {
  start: title => { if (typeof title !== 'string' || !title.trim()) fail('E512', 'story() takes a title', "For example story('The missing string')."); return { title, events: [], questions: [] } },
  methods: {
    event: (s, name, given = {}) => {
      if (typeof name !== 'string' || !name) fail('E512', '.event() begins with a name', "For example .event('flood', { years: 31 }).")
      if (s.events.some(e => e.name === name)) fail('E513', `'${name}' has happened already`, 'Every event needs a name of its own.')
      const e = events(name, given), causes = [e.after ?? []].flat()
      // Whoever names a cause names something that is there already. So no event can be its own cause, not even around several corners.
      const from = Math.max(0, ...causes.map(c => eventOf(s, c, `.event('${name}')`).year))
      if (!(e.years >= 0)) fail('E514', `'${name}' would happen before its cause`, 'years counts from the last of its causes, so it is 0 or more.')
      return { events: [...s.events, { ...e, causes, year: from + e.years }] }
    },
    asks: (s, words, given = {}) => ({ questions: [...s.questions, question(words, given)] }),
  },
  gives: {
    title: s => s.title, events: s => s.events, questions: s => s.questions,
    // The order in which it happened.
    order: s => [...s.events].sort((a, b) => a.year - b.year).map(e => e.name),
    year: s => name => eventOf(s, name, '.year()').year,
    // Everything without which this would not have happened, the first cause first.
    why: s => name => { const seen = new Set(), go = n => { for (const c of eventOf(s, n, '.why()').causes) if (!seen.has(c)) { go(c); seen.add(c) } }; go(name); return [...seen] },
    // The longest chain of causes: how many events follow from each other?
    chain: s => { const long = {}; for (const e of [...s.events].sort((a, b) => a.year - b.year)) long[e.name] = 1 + Math.max(0, ...e.causes.map(c => long[c] ?? 0)); return Math.max(0, ...Object.values(long)) },
    traces: s => now => tracesOf(s, now),
    when: s => (way, scene) => timesOf(s, way, scene), unanswered: s => (way, scene) => openOf(s, way, scene),
  },
  docs: {
    $: 'What happened: events with causes, and what each of them has left behind', event: "Something that happened: .event('cut', { after: 'flood', years: 2, leaves: kit.cup() }). leaves is a part, a pair [part, where], a list of pairs, or a lambda that gets years. With ages: false, the years do nothing to it",
    asks: "A question that the visitor will have: .asks('Whose hat is this?', { at: 20, until: 'bridge' }). at says when it comes up, and until when it is answered: a second of the walk, the name of a stretch, ['gorge', 4], or { sees: 'hat', within: 6 } for the moment in which one sees a hat that near. Without until, it stays open",
    title: 'The title', events: 'All events, each with its year', questions: 'All questions', order: 'The names of the events, in the order in which they happened', year: 'year(name): when it happened, counted from the beginning', why: 'why(name): all causes of an event, the first one first',
    chain: 'How many events there are in the longest chain of causes', traces: 'traces(100): a part with everything that is left in the year 100. Each trace is as old as its event', when: 'when(way, { part, place }): for each question its words, and the seconds in which it comes up and is answered', unanswered: 'unanswered(way, { part, place }): how many questions are open, one number for each second of the walk. The scene is only needed if a question comes up when one sees something',
  },
})
// #endregion

// #region traces
// Everything that has happened by this year has left something, and the years since then have passed over it.
function tracesOf(s, now = Math.max(0, ...s.events.map(e => e.year))) {
  const left = s.events.filter(e => e.leaves && e.year <= now)
  return left.reduce((all, e) => {
    const years = now - e.year, given = typeof e.leaves === 'function' && kindOf(e.leaves) === 'function' ? e.leaves({ years, year: e.year }) : e.leaves
    const pairs = kindOf(given) === 'part' ? [[given]] : kindOf(given[0]) === 'part' ? [given] : given
    const trace = pairs.reduce((p, [thing, where = one()]) => p.emit(typeof e.leaves !== 'function' && e.ages && years > 0 ? thing.age(years) : thing, Array.isArray(where) ? (where[0]?.length > 3 ? aloft : points)(where) : where), part(e.name))
    return all.emit(trace)
  }, part(s.title))
}
// #endregion

// #region chronicle
// A story by chance. rules: what can happen, by name. needs: things that must be there. takes: things that are gone afterwards. gives: things that are there afterwards.
// every: once in so many years, on the average, as long as everything is there. leaves: its trace, as in .event(). begin: what is there at the start.
// What happens first is decided year by year, and its causes are found afterwards: whatever has brought the things that it needed, or taken the ones that it misses (without).
const rule = asks('chronicle', { needs: [], without: [], takes: [], gives: [], every: 20, leaves: null }, (name, how) => ({ name, ...how, needs: [how.needs].flat(), without: [how.without].flat(), takes: [how.takes].flat(), gives: [how.gives].flat() }))
export const chronicle = asks('chronicle', { seed: 1, years: 100, begin: [] }, (title, rules, { seed, years, begin }) => {
  const list = Object.entries(rules).map(([name, how]) => rule(name, how)), rng = random('chronicle ' + seed), here = new Map([begin].flat().map(k => [k, null])), gone = new Map(), count = {}
  let told = story(title), last = {}
  for (let year = 1; year <= years; year++) for (const r of list) {
    const luck = rng(); if (!r.needs.every(k => here.has(k)) || r.without.some(k => here.has(k)) || luck >= 1 / r.every) continue
    count[r.name] = (count[r.name] ?? 0) + 1; const name = count[r.name] > 1 ? `${r.name} (${count[r.name]})` : r.name, after = [...new Set([...r.needs.map(k => here.get(k)), ...r.without.map(k => gone.get(k) ?? null)].filter(Boolean))], from = Math.max(0, ...after.map(q => last[q]))
    told = told.event(name, { after: after.length ? after : null, years: year - from, leaves: r.leaves }); last[name] = year
    for (const k of r.takes) { here.delete(k); gone.set(k, name) } for (const k of r.gives) here.set(k, name)
  }
  return told
})
// #endregion

// #region unanswered
// When does each question come up, and when is it answered? As a second, or as Infinity if that never happens. What a question sees is looked for in the scene, second by second.
function timesOf(s, way, scene) {
  const first = ({ sees, within = 12 }) => { if (!scene) fail('E515', `when somebody sees '${sees}' depends on the scene`, 'Give it, too: past.unanswered(way, { part, place }).'); const i = way.sees(scene, sees, { within }).indexOf(1); return i < 0 ? Infinity : i }
  const second = v => v === null ? Infinity : typeof v === 'number' ? v : Array.isArray(v) ? way.when(v[0]) + v[1] : v.sees ? first(v) : way.when(v)
  return s.questions.map(q => ({ words: q.words, from: second(q.at), to: second(q.until) }))
}
// Go along the walk, and count at every second: which questions have come up, and are not answered yet?
function openOf(s, way, scene) {
  const times = timesOf(s, way, scene)
  return Array.from({ length: Math.floor(way.seconds) + 1 }, (_, t) => times.filter(q => q.from <= t && t < q.to).length)
}
// #endregion
