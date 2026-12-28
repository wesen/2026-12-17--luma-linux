// A history for every seed. A program lets some hundred years pass on the map of an island: who came, what they wanted, what they built, what went wrong, and who has stayed.
// What holds it together: the peoples of an island cannot talk to each other. So they leave things for each other, and those are often misread. A visitor reads the same things later.
// This file knows nothing about drawing. sagarules.js holds what can happen, and sagatruths.js who has lived in the shell. Here stands how it is chosen, what caused what, what is left of it, what a visitor will ask, and which history is worth finding out.
import { asks, fail, random, clamp } from './core.js'
import { SIGNS, WORDS, learn, shuffled } from './sagawords.js'
import { TRUTHS } from './sagatruths.js'
import { RULES, SKILLS, WORKS } from './sagarules.js'
import { FIRST } from './sagafirst.js'

const TAU = 2 * Math.PI, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---------------------------------------------------------------- the past, as long as it is still happening

// #region past
// What is the case, and since which event. A rule asks for facts, and whatever it has been told is a cause of what it does. So nobody has to write down causes.
export class Past {
  constructor({ seed, truth, peoples, a, b, rng }) { Object.assign(this, { seed, truth, peoples, a, b, rng }); this.year = 0; this.facts = new Map(); this.gone = new Map(); this.events = []; this.persons = {}; this.heard = null; this.done = new Set(); this.forms = new Map(); this.things = {} }
  // Is it so? The event that has made it so is written down as a reason.
  is(key) { const f = this.facts.get(key); if (f === undefined) return false; this.heard?.push(f.event); return true }
  // Is it not so? If it once was, the event that has ended it is a reason, too.
  not(key) { if (this.facts.has(key)) return false; const e = this.gone.get(key); if (e !== undefined) this.heard?.push(e); return true }
  of(key) { const f = this.facts.get(key); if (f) this.heard?.push(f.event); return f?.value }
  set(key, value = true) { this.facts.set(key, { event: this.now, value }); return this }
  end(key) { if (this.facts.delete(key)) this.gone.set(key, this.now); return this }
  has(key) { return this.facts.has(key) }          // the same question, without a reason
  // Some things happen only in some histories. The same history always gives the same answer.
  lot(name, chance) { return random(`${this.seed} ${name}`)() < chance }
  pick(list) { return list[Math.floor(this.rng() * list.length)] }
  int(a, b) { return a + Math.floor(this.rng() * (b - a + 1)) }
  get A() { return this.peoples[this.a] }
  get B() { return this.peoples[this.b] }
}
// #endregion

// #region chance
// One history. Whoever may happen next is asked in turn, and chance takes one of them. A rule is { kind, who, when, gap, weight, does, says, leaves }.
export function invent(land, { seed, years, truth }) {
  const rng = random(`saga ${seed}`), pick = l => l[Math.floor(rng() * l.length)]; truth ??= pick(truths(land))
  // Two peoples: a sign, a color, a skill, and what each of them wants. One of them will understand something about the shell, and the other one will use it.
  const signs = shuffled(SIGNS, rng), skills = shuffled(Object.keys(SKILLS), rng), knows = rng() < .7 ? 1 : 0, peoples = [0, 1].map(i => ({ i, ...signs[i], skill: skills[i], ...SKILLS[skills[i]], knows: i === knows }))
  const takes = peoples[1 - knows]; takes.want = pick(['catch', 'catch', 'hear', 'measure']); takes.work = { ...WORKS[takes.want][takes.skill], n: 5 + Math.floor(rng() * 9) }; peoples[knows].want = 'keep'
  // Where does each of them live? Where their skill fits the land. The one who takes should live where something arrives, or near the shell.
  const free = new Set(Object.keys(land.at)); for (const p of peoples) { const all = p.lives.filter(k => free.has(k)); if (!all.length) all.push(...[...free].filter(k => k !== 'whorl' && k !== 'hollow')); p.home = all[Math.min(all.length - 1, Math.floor(rng() * rng() * all.length))]; free.delete(p.home) }
  const s = new Past({ seed, truth, peoples, a: 1 - knows, b: knows, rng }); s.land = land; s.years = years; s.start = pick(TRUTHS[truth].starts); s.regions = Object.keys(land.at); s.bones = land.wonders?.ribs?.region ?? land.wonders?.skull?.region ?? place(land, 'sands')
  // Only what exists here can be told: a region that this island does not have is replaced by the one that is most like it, and a detail of a landmark that is not there becomes a thing of its own, or nothing.
  const at = key => key === 'bones' ? s.bones : place(land, key), left = l => l.map(t => t.wonder && !(land.wonders?.[t.wonder] || t.wonder === 'whorl') ? t.else && { ...t, wonder: undefined, ...t.else } : t).filter(Boolean).map(({ else: _, ...t }) => ({ sign: null, tint: null, count: 1, ...t, ...(t.region ? { region: at(t.region) } : {}) }))
  // The first event is older than everybody.
  const put = (kind, e) => { const id = s.events.length; s.events.push({ id, kind, ...e }); return id }
  s.now = put('before', { year: -TRUTHS[truth].ago, who: [], because: [], region: 'whorl', says: typeof s.start.before === 'function' ? s.start.before(s) : s.start.before, leaves: left(s.start.leaves(s)), large: true }); s.set('shell')
  let quiet = 0
  while (s.events.length < 40) {
    const can = []
    for (const r of RULES) if (!s.done.has(r.kind)) for (const w of r.who ? r.who(s) : [{}]) {
      const key = r.kind + (w.key ?? ''); if (s.done.has(key)) continue; s.heard = []; const yes = r.when(s, w), because = s.heard; s.heard = null
      if (yes) can.push({ r, w, key, because: [...new Set(because)], weight: typeof r.weight === 'function' ? r.weight(s, w) : r.weight ?? 1 })
    }
    if (!can.length) break
    let luck = rng() * can.reduce((n, c) => n + c.weight, 0); const { r, w, key, because } = can.find(c => (luck -= c.weight) <= 0) ?? can.at(-1)
    const [from, to] = typeof r.gap === 'function' ? r.gap(s, w) : r.gap ?? [1, 6], year = s.year + from + Math.floor(rng() * (to - from + 1)); if (year > years) { if (++quiet > 6) break; s.done.add(key); continue }
    s.year = year; s.done.add(key); s.forms.set(key, `${r.kind} ${w.how ?? w.what ?? ''}`.trim()); s.now = s.events.length; s.replaces = null; const e = { id: s.now, kind: r.kind, year, because, large: r.large !== false }; s.events.push(e)
    s.heard = []; r.does?.(s, w); for (const c of s.heard) if (c !== e.id && !e.because.includes(c)) e.because.push(c); s.heard = null; if (s.replaces) for (const q of s.events) if (q.leaves) q.leaves = q.leaves.filter(t => t.as !== s.replaces)          // what one sees now is what has become of it
    Object.assign(e, { who: r.by?.(s, w) ?? [], region: at(r.where?.(s, w) ?? s.B.home), says: r.says(s, w), leaves: left(r.leaves?.(s, w) ?? []), secret: !!r.secret }); for (const [from, to, years] of r.wear?.(s, w) ?? []) if (from !== to) (s.wear ??= []).push({ event: s.now, from, to, years })
  }
  return s
}
// #endregion

// ---------------------------------------------------------------- is it worth finding out?

// #region judge
// Everything that would not have happened without this. A cause always comes before its effect, so one look through the list is enough.
export const effects = (events, id) => { const after = new Set([id]); for (const e of events) if (e.because.some(c => after.has(c))) after.add(e.id); return after }
// Five things that one can find out. For each of them there should be several traces, in more than one region.
const TOPICS = { 'what they built': ['work', 'plenty', 'grows', 'deed'], 'what the shell is': ['before', 'notice', 'rule', 'turn', 'back', 'beside'], 'what was misread': ['meet', 'misread', 'gift', 'wall', 'lesson', 'cure'], 'the two': ['two', 'key', 'token', 'feel', 'inside', 'lost', 'end', 'old'], 'what is left': ['after', 'customs', 'habit', 'forgotten', 'lodger', 'play'] }
// What makes a history worth telling, besides its order. Every island has a taste of its own, or all of them would get the same one.
const SPICE = ['second', 'stirs', 'cure', 'deed closed', 'deed undone', 'two never', 'two bench', 'two bells', 'two pot', 'two ladder', 'two beds', 'two ground', 'two hole', 'two bridge', 'two lights', 'two fog', 'two stone', 'lost', 'back', 'deed animal', 'confess both', 'confess all', 'confess builder', 'after swap', 'after goats', 'after hole', 'after left', 'after feast', 'after doors', 'after shoes', 'after bell', 'habit', 'forgotten', 'lodger', 'play', 'word', 'ship', 'storm', 'child', 'trade', 'beside', 'token', 'help', 'blame', 'plenty', 'wait doors', 'wait lamps', 'wait around', 'wait rows']
export function tasteOf(seed) { const rng = random(`taste ${seed}`); return Object.fromEntries(SPICE.map(k => [k, .2 + 1.6 * rng() ** 2])) }
export function judge(s, taste = {}) {
  const { events } = s, long = []; for (const e of events) long[e.id] = 1 + Math.max(0, ...e.because.map(c => long[c] ?? 0))
  const traces = events.flatMap(e => e.leaves.map(t => ({ ...t, event: e.id, kind: e.kind, region: t.region ?? e.region }))), parts = {}
  // Can it be found out? Several traces for each of the five things, in different regions, and two hints for the question.
  parts.found = Object.values(TOPICS).reduce((n, kinds) => { const l = traces.filter(t => kinds.includes(t.kind)); return n + .6 * clamp(l.length / 4) + .4 * clamp(new Set(l.map(t => t.region)).size / 3) }, 0) / 5; parts.regions = clamp(new Set(traces.map(t => t.region)).size / Math.min(8, s.regions?.length ?? 8)); parts.things = clamp(new Set(traces.map(t => t.key)).size / 20)
  const secret = events.find(e => e.secret), after = secret && effects(events, secret.id); parts.question = secret ? .5 * clamp(events.filter(e => e.leaves.length && after.has(e.id)).length / 5) + .5 * clamp(traces.filter(t => t.hint).length / 2) : 0
  // Is it worth it? A long chain of causes, a small line that is bound up with the large one, and what this island has a taste for. Thirty events are enough for anybody.
  parts.chain = clamp(Math.max(...long) / 22); const small = events.filter(e => !e.large); parts.small = .5 * clamp(small.length / 9) + .5 * clamp((small.filter(e => e.because.some(c => events[c].large)).length + events.filter(e => e.large && e.because.some(c => !events[c].large)).length) / 8)
  parts.taste = clamp([...s.done ?? []].reduce((n, k) => n + (taste[s.forms.get(k)] ?? taste[k.replace(/ .*$/, '')] ?? 0), 0) / 13); parts.length = 1 - clamp(Math.abs(events.length - 30) / 8)
  // And is there something that nobody has understood to this day? Then a visitor can be the first one.
  parts.unread = traces.some(t => t.unread) ? 1 : 0
  return { ...parts, score: 2 * parts.found + parts.regions + parts.things + parts.question + parts.chain + 1.5 * parts.small + 2 * parts.taste + parts.length + .12 * parts.unread }
}
// #endregion

// ---------------------------------------------------------------- the land

// #region land
// What a history has to know about the island: where each region lies, how much of the drift arrives there, and points in the wild for what is left behind.
const wind = [1, 0]
export const driftAt = (x, z, [wx, wz] = wind) => { const behind = x * wx + z * wz, beside = Math.abs(x * wz - z * wx); return soft(-10, 40, behind) * soft(60 + behind * .6, 20, beside) }
export function landOf(world, { ways: laid = world.ways ?? [] } = {}) {
  const at = {}, points = []; for (const r of world.regions) { at[r.key] = { at: r.at, radius: r.radius, drift: driftAt(...r.at) }; learn(r.key, r) }
  const height = world.sketch?.height?.at?.bind(world.sketch.height) ?? world.height ?? (() => 1), region = world.region ?? (() => 'whorl'), ways = laid.filter(w => !['trail', 'hidden', 'ride'].includes(w.kind)).flatMap(w => w.points.map(p => p.length > 2 ? [p[0], p[2]] : p)), stones = (world.wonders ?? []).map(w => [...w.at, w.keep ?? w.near ?? 8])
  const cells = new Map(), key = (x, z) => Math.floor(x / 24) * 1000 + Math.floor(z / 24); for (const [x, z] of ways) { const k = key(x, z); (cells.get(k) ?? cells.set(k, []).get(k)).push(x, z) }
  const far = (x, z) => { let d = 24; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = cells.get(key(x + 24 * i, z + 24 * j)); if (l) for (let q = 0; q < l.length; q += 2) d = Math.min(d, Math.hypot(l[q] - x, l[q + 1] - z)) } return d }
  for (let z = -200; z <= 200; z += 8) for (let x = -200; x <= 200; x += 8) {
    const r = region(x, z), y = height(x, z) - (world.options?.water ?? 0); if (!r || y < .5) continue; const slope = Math.hypot(height(x + 4, z) - height(x - 4, z), height(x, z + 4) - height(x, z - 4)) / 8; if (slope > .5) continue
    if (stones.some(([a, b, keep]) => Math.hypot(a - x, b - z) < keep + 8)) continue; points.push({ x, z, y, r, slope, way: far(x, z), drift: driftAt(x, z), sea: y < 2.4 ? 1 : 0 })
  }
  return { at, points, wonders: Object.fromEntries((world.wonders ?? []).map(w => [w.key, w])) }
}
// Put every trace down: near the place of its event, off the trodden ways, and never two of them close together. Where a region is full, the next one lies just behind its border.
function settled(s, land) {
  const rng = random(`places ${s.seed}`), used = [], traces = [], spots = {}
  const spot = (region, { near = null, within = 60, shore = false, stay = false } = {}) => {
    const [mx, mz] = land.at[region]?.at ?? [0, 0]; let best = null, most = -1e9; for (const p of land.points) { let v = -2 * p.slope + .5 * soft(10, 22, p.way) + .35 * rng(); if (p.r !== region) v -= (stay ? 9 : 2.4) + Math.hypot(p.x - mx, p.z - mz) / 60; if (p.way < 12) v -= 1.5; if (shore) v += 1.2 * p.sea; if (near) v -= Math.max(0, Math.hypot(p.x - near[0], p.z - near[1]) - 14) / within; for (const [x, z] of used) { const d = Math.hypot(p.x - x, p.z - z); if (d < 30) v -= (30 - d) / 5 + (d < 16 ? 2 : 0) } if (v > most) { most = v; best = p } }
    if (!best) return { at: [mx, mz], region }; used.push([best.x, best.z]); return { at: [best.x, best.z], region: best.r }
  }
  for (const e of s.events) {
    const home = land.at[e.region] ?? { at: [0, 0] }
    e.leaves.forEach((t, k) => { const wonder = t.wonder && land.wonders[t.wonder], { at, region } = wonder ? { at: [...wonder.at], region: wonder.region ?? t.region ?? e.region } : spot(t.region ?? e.region, { near: t.with ? spots[t.with] : null, shore: t.shore, stay: t.stay }); spots[t.key] ??= at; if (!k) e.at = at; traces.push({ ...t, event: e.id, at, region, year: e.year, age: Math.max(0, s.years - Math.max(e.year, -200)), seed: Math.floor(rng() * 1e6) }) })
    e.at ??= spots[e.near] ?? home.at
  }
  return traces
}
// #endregion

// The region itself, or the one that is most like it on this island.
export const place = (land, key) => key in land.at ? key : WORDS.like(key).find(k => k in land.at) ?? ('landing' in land.at ? 'landing' : Object.keys(land.at)[0])
// Who can have lived in the shell of this island? Some answers need something that is not everywhere, as bones. And who has it been, for this seed?
export const truths = land => Object.keys(TRUTHS).filter(k => !land || !TRUTHS[k].needs || TRUTHS[k].needs(land)), truthOf = (seed, land = null) => { const all = truths(land); return all[Math.floor(random(`truth ${seed}`)() * all.length)] }

// ---------------------------------------------------------------- saga()

// #region saga
// saga(world, { seed, years }): the best of 200 histories for this island. It gives
//   truth, says: who has lived in the shell, and the sentence that nobody says; peoples; events: [{ id, year, kind, who, region, at, because, says, secret }]; traces: [{ key, event, at, region, age, sign, tint, count, says, … }];
//   question: { words, event, hints, suspects, answer }; small: what happened to two of them; customs: what people still do, and no longer know why; wear: between which places somebody has gone for years; wonders: what one reads at the large things.
export const saga = asks('saga', { seed: null, years: 300, many: 200, ways: null }, (world, { seed, years, many, ways }) => {
  const number = seed ?? world?.seed ?? 1; if (!(years >= 80)) fail('E630', `${years} years are not enough for a history`, 'Give it 80 or more.')
  const land = world?.points && world?.at ? world : landOf(world, ways ? { ways } : {}); if (number === 1 && many === 200) { const first = { ...FIRST(), seed: 1 }; return told(first, land, judge(first)) }
  // Who has lived in the shell belongs to the island. What has happened there since then is tried two hundred times.
  const truth = truthOf(number, land), taste = tasteOf(number); let best = null, most = -1
  for (let k = 0; k < many; k++) { const s = invent(land, { seed: `${number}.${k}`, years, truth }), marks = judge(s, taste); if (marks.score > most) { most = marks.score; best = s; best.marks = marks } }
  return told(best, land, best.marks)
})
function told(s, land, marks) {
  // How long ago is all of that? For whoever comes back every 211 years, it is nearly time again.
  const { events, truth } = s, rng = random(`now ${s.seed}`), last = Math.max(...events.map(e => e.year)), came = TRUTHS[truth].comes ? events.find(e => e.kind === 'turn')?.year : undefined; s.years = s.today ?? (came === undefined ? last + 40 + Math.floor(70 * rng()) : Math.max(last + 12, came + 150 + Math.floor(58 * rng())))
  if (came !== undefined) for (const e of events) for (const t of e.leaves) if (t.count === 211) { t.since = s.years - came; t.says = `A rock with 211 strokes, the last one with a ring around it. After it, the strokes begin again, and there are ${t.since} of them.` }
  const traces = settled(s, land), secret = events.find(e => e.secret), q = s.of?.('question') ?? s.question ?? null
  // From where to where: each end is a trace of this event, or of another one, or the middle of a region.
  const spot = (k, event) => (traces.find(t => t.key === k && t.event === event) ?? traces.find(t => t.key === k))?.at ?? land.at[k]?.at, wear = (s.wear ?? []).map(w => ({ ...w, from: spot(w.from, w.event), to: spot(w.to, w.event) })).filter(w => w.from && w.to && Math.hypot(w.from[0] - w.to[0], w.from[1] - w.to[1]) > 12)
  return {
    kind: 'saga', forms: [...(s.forms?.values() ?? [])], seed: s.seed, years: s.years, truth, says: TRUTHS[truth].says, peoples: s.peoples.map(({ i, sign, of, tint, skill, home, want }) => ({ i, sign, of, tint, skill, home, want })), marks,
    events: events.map(({ id, year, kind, who, region, at, because, says, secret, large }) => ({ id, year, kind, who, region, at, because, says, secret: !!secret, large })), traces,
    question: q && { ...q, event: secret?.id ?? null, hints: traces.filter(t => t.hint) }, small: events.filter(e => !e.large && !e.secret).map(e => e.says), customs: s.customs ?? s.of?.('customs') ?? [], wear, wonders: TRUTHS[truth].wonders,
  }
}
// Everything as sentences: what has happened, what one sees, and what stays open.
export function plain(h) {
  const year = y => y < 0 ? 'Before' : `Year ${y}`, list = h.events.map(e => `${year(e.year)}. ${e.says}${e.secret ? ' [Nobody will ever find this out.]' : ''}`), sees = h.traces.filter(t => t.says).map(t => `- ${WORDS.in[t.region] ? WORDS.In(t.region) : ''}: ${t.says}`)
  return [`WHAT HAPPENED (${h.truth})`, ...list, '', 'WHAT ONE SEES', ...sees, ...(h.traces.some(t => t.unread) ? ['', 'WHAT NOBODY HAS UNDERSTOOD TO THIS DAY', ...h.traces.filter(t => t.unread).map(t => '- ' + t.says)] : []), '', 'WHAT PEOPLE STILL DO', ...h.customs.map(c => '- ' + c.says), '', 'WHAT STAYS OPEN', h.question ? `${h.question.words} ${h.question.says ?? ''}` : '(nothing)'].join('\n')
}
// #endregion
