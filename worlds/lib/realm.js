// Locations, and the ways that join them. A realm is a graph: it says where one can go from where, in which direction, and what has to be found first.
// Rules make a long way out of a short one. Then the graph is laid into heights, so that what comes later lies above what came first.
// A judge goes through all of it. This file draws nothing.
import { api, asks, fail, kindOf, random, nearest, clamp, mix, stateOf } from './core.js'
import { floors, deck } from './ways.js'

// ---------------------------------------------------------------- the graph

// The kinds of ways.
//   path: to and fro.             drop: only from the first location to the second, as from a ledge.
//   bolt: a gate that is bolted on the side of the first location. Who comes from there opens it for good. From the other side it is shut before that.
//   gate: open for whoever has been at the location `needs`, where its key lies.
//   hidden: to and fro, but one has to look for it.          view: one sees it, and cannot go there.
export const KINDS = ['path', 'drop', 'bolt', 'gate', 'hidden', 'view']
const find = (s, name, who) => s.locations.find(q => q.name === name) ?? fail('E520', `${who} speaks of '${name}', and this realm has no such location`, (near => near ? `Did you mean '${near}'?` : `It has ${s.locations.map(q => q.name).join(', ')}.`)(nearest(String(name), s.locations.map(q => q.name))))
const between = (s, from, to, who) => { find(s, from, who); find(s, to, who); const i = s.ways.findIndex(w => w.kind !== 'view' && w.kind !== 'bolt' && (w.from === from && w.to === to || w.from === to && w.to === from)); return i < 0 ? fail('E521', `${who} needs a way between '${from}' and '${to}', and there is none`, `The ways are ${s.ways.filter(w => w.kind !== 'view').map(w => `${w.from} – ${w.to}`).join(', ')}.`) : i }
const fresh = (s, n) => { let k = s.made; const list = []; while (list.length < n) { const name = NAMES[k % NAMES.length] + (k >= NAMES.length ? ' ' + (1 + Math.floor(k / NAMES.length)) : ''); k++; if (!s.locations.some(q => q.name === name)) list.push(name) } return { list, made: k } }
const NAMES = ['stair', 'cave', 'well', 'arch', 'garden', 'ledge', 'mill', 'crypt', 'grove', 'dock', 'kiln', 'nest', 'pool', 'vault', 'loft', 'forge']
const unlaid = { at: null }

// #region realm
export const realm = api('realm', {
  start: (from = 'here', to = 'there') => ({ locations: [{ name: from }, { name: to }], ways: [{ from, to, kind: 'path' }], start: from, goal: to, made: 0, at: null }),
  methods: {
    // The way becomes longer by so many locations, and a short cut opens at its end.
    longer: asks('longer', { by: 3, back: 'bolt' }, (s, from, to, { by, back }) => {
      const i = between(s, from, to, '.longer()'), old = s.ways[i], { list, made } = fresh(s, by), chain = [old.from, ...list, old.to]
      if (back !== null && back !== 'bolt' && back !== 'drop') fail('E522', `back is 'bolt', 'drop' or null, not '${back}'`, "For example .longer('here', 'there', { by: 3, back: 'drop' }).")
      const added = chain.slice(1).map((name, k) => ({ from: chain[k], to: name, kind: k === chain.length - 2 ? old.kind : 'path', ...k === chain.length - 2 && old.needs ? { needs: old.needs } : {} }))
      return { locations: [...s.locations, ...list.map(name => ({ name }))], ways: [...s.ways.slice(0, i), ...added, ...s.ways.slice(i + 1), ...back ? [{ from: old.to, to: old.from, kind: back }] : []], made, ...unlaid }
    }),
    // A gate, and somewhere else what opens it: at a new location beside the way, or at one that is there already.
    gate: asks('gate', { key: null, beside: null }, (s, from, to, { key, beside }) => {
      const i = between(s, from, to, '.gate()'), { list, made } = key ? { list: [key], made: s.made } : fresh(s, 1), known = s.locations.some(q => q.name === list[0]), near = beside ?? s.ways[i].from; find(s, near, '.gate()')
      return { locations: known ? s.locations : [...s.locations, { name: list[0] }], ways: [...s.ways.map((w, k) => k === i ? { ...w, kind: 'gate', needs: list[0] } : w), ...known ? [] : [{ from: near, to: list[0], kind: 'path' }]], made, ...unlaid }
    }),
    // A location to rest at, behind this one.
    rest: (s, after) => { find(s, after, '.rest()'); const { list, made } = fresh(s, 1), i = s.ways.findIndex(w => w.from === after && w.kind !== 'view' && w.kind !== 'bolt'); if (i < 0) return { locations: [...s.locations, { name: list[0], rest: true }], ways: [...s.ways, { from: after, to: list[0], kind: 'path' }], made, ...unlaid }; const old = s.ways[i]; return { locations: [...s.locations, { name: list[0], rest: true }], ways: [...s.ways.slice(0, i), { from: after, to: list[0], kind: 'path' }, { ...old, from: list[0] }, ...s.ways.slice(i + 1)], made, ...unlaid } },
    // From here one sees it, long before one can go there.
    shows: (s, from, to = s.goal) => { find(s, from, '.shows()'); find(s, to, '.shows()'); return s.ways.some(w => w.kind === 'view' && w.from === from && w.to === to) ? {} : { ways: [...s.ways, { from, to, kind: 'view' }], ...unlaid } },
    // A ledge into a new location. Nobody has built a way out of it yet, so the judge will say that one can get stuck there.
    pit: (s, from) => { find(s, from, '.pit()'); const { list, made } = fresh(s, 1); return { locations: [...s.locations, { name: list[0] }], ways: [...s.ways, { from, to: list[0], kind: 'drop' }], made, ...unlaid } },
    // One more way, of any kind.
    way: (s, from, to, kind = 'path') => { find(s, from, '.way()'); find(s, to, '.way()'); if (!KINDS.includes(kind) || kind === 'gate') fail('E522', `.way() does not know the kind '${kind}'`, `The kinds are ${KINDS.filter(k => k !== 'gate').join(', ')}. For a gate there is .gate().`); return { ways: [...s.ways, { from, to, kind }], ...unlaid } },
    // So many of these rules, one after the other, by chance.
    grown: asks('grown', { seed: 1 }, (s, steps, { seed }) => { const rng = random('realm ' + seed); let now = realm.from(s); for (let k = 0; k < steps; k++) now = byChance(now, rng); return stateOf(now) }),
    laid: asks('laid', { seed: 1, gap: 11, rise: 4, tries: 24 }, (s, how) => lay(s, how)),
  },
  gives: {
    locations: s => s.locations, ways: s => s.ways, start: s => s.start, goal: s => s.goal, at: s => s.at ?? fail('E523', 'this realm has no heights yet', 'Lay it first: .laid({ seed: 1 }).'),
    judged: s => judge(s), tour: s => tourOf(s),
    // The points of a walk through all of it: to the goal, and back by the shortest way.
    path: (s, self) => pathOf(s, self.at), floors: (s, self) => land => floorsOf(s, self.at, land), flights: (s, self) => flightsOf(s, self.at),
  },
  docs: {
    $: "Locations and the ways that join them. It begins with one way: realm('shore', 'tower')",
    longer: "The way between two locations gets longer by so many new ones, and at its end a short cut opens: .longer('shore', 'tower', { by: 3 }). back: 'bolt' is a gate that opens from behind, 'drop' a ledge to jump from, and null leaves it out",
    gate: "The way between two locations is shut, and its key lies somewhere else: .gate('well', 'arch', { beside: 'shore' }). key names the location where it lies", rest: 'A quiet location behind this one', shows: "From here one sees another location, usually the goal, and cannot go there yet", pit: 'A ledge into a new location that has no way out yet', way: "One more way: .way('cave', 'shore', 'drop'). The kinds are open, drop, bolt, hidden and view",
    grown: 'So many of these rules by chance: .grown(5, { seed: 3 })', laid: 'Find a point in space for every location. What comes later lies higher. gap: how long a way is, in meters. rise: how much higher the next location lies. tries: the best of so many attempts',
    locations: 'All locations', ways: 'All ways, each with its kind', start: 'Where one begins', goal: 'Where one wants to go', at: 'Where every location lies, as [x, y, z]', judged: 'What a judge says who has gone everywhere: there, back, without, seen, all and stuck', tour: 'The names in the order in which one comes by: to the goal, and back',
    path: 'The points of this tour, for walk()', floors: 'floors(land): the land with a floor for every location and every flight of stairs', flights: 'The stairs, ladders and gates: from, to and kind',
  },
})
// #endregion

// ---------------------------------------------------------------- rules by chance

// #region chance
// Which rule fits where? A path can become longer or get a gate. The goal can be shown from the first half. A rest comes behind what was long.
function byChance(r, rng) {
  const paths = r.ways.filter(w => w.kind === 'path'), views = r.ways.filter(w => w.kind === 'view'), w = rng.pick(paths), order = r.tour, early = order.slice(0, Math.max(1, Math.ceil(order.indexOf(r.goal) / 2)))
  const list = [[r.locations.length < 5 ? 9 : 2, () => r.longer(w.from, w.to, { by: 2 + Math.floor(rng(3)), back: rng() < .7 ? 'bolt' : 'drop' })], [views.length < 2 ? 2 : 0, () => r.shows(rng.pick(early))], [r.locations.length > 4 && r.ways.filter(q => q.kind === 'gate').length < 2 ? 1.4 : 0, () => { const before = order.slice(0, Math.max(1, order.indexOf(w.from) + 1)).filter(n => n !== r.goal); return r.gate(w.from, w.to, { beside: rng.pick(before.length ? before : [w.from]) }) }], [r.locations.length > 4 ? 1 : 0, () => r.rest(rng.pick(order.filter(n => n !== r.goal && n !== r.start)))]]
  let q = rng(list.reduce((sum, [much]) => sum + much, 0)); for (const [much, act] of list) if ((q -= much) < 0) { const next = act(), said = next.judged; return said.all && !said.stuck.length ? next : r } return r
}
// #endregion

// ---------------------------------------------------------------- the judge

// #region judge
// Somebody goes through the realm, and remembers which keys he has and which bolts he has drawn. So what is asked is: where can he be, with what in his hands?
const stepsFrom = (ways, here, has) => {
  const list = []
  for (const [i, w] of ways.entries()) {
    if (w.kind === 'view' || w.from !== here && w.to !== here) continue
    const ahead = w.from === here, to = ahead ? w.to : w.from
    if (w.kind === 'drop' && !ahead || w.kind === 'bolt' && !ahead && !has.includes('bolt ' + i) || w.kind === 'gate' && !has.includes(w.needs)) continue
    list.push({ to, i, more: w.kind === 'bolt' ? ['bolt ' + i] : [] })
  }
  return list
}
const lengthOf = (s, w) => { if (!s.at) return 1; const [a, b] = [s.at[w.from], s.at[w.to]]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) }
// The shortest way from here to there, for somebody who has these things: as a list of numbers of ways, with its length.
function shortest(s, from, to, has = [], ways = s.ways) {
  const keys = new Set(s.ways.filter(w => w.needs).map(w => w.needs)), take = (list, name) => keys.has(name) && !list.includes(name) ? [...list, name].sort() : list, first = { here: from, has: take([...has].sort(), from), long: 0, by: [], over: [from] }
  const open = [first], done = new Map()
  while (open.length) {
    open.sort((a, b) => a.long - b.long); const now = open.shift(), id = `${now.here} ${now.has}`; if (done.has(id)) continue; done.set(id, now); if (now.here === to) return now
    for (const { to: next, i, more } of stepsFrom(ways, now.here, now.has)) { const list = take([...new Set([...now.has, ...more])].sort(), next); if (!done.has(`${next} ${list}`)) open.push({ here: next, has: list, long: now.long + lengthOf(s, ways[i]), by: [...now.by, i], over: [...now.over, next] }) }
  }
  return null
}
// Everywhere that somebody can be, and with what.
function states(s) {
  const keys = new Set(s.ways.filter(w => w.needs).map(w => w.needs)), take = (list, name) => keys.has(name) && !list.includes(name) ? [...list, name].sort() : list, open = [[s.start, take([], s.start)]], done = new Map()
  while (open.length) { const [here, has] = open.pop(), id = `${here} ${has}`; if (done.has(id)) continue; done.set(id, { here, has }); for (const { to, more } of stepsFrom(s.ways, here, has)) open.push([to, take([...new Set([...has, ...more])].sort(), to)]); if (done.size > 6000) break }
  return [...done.values()]
}
function judge(s) {
  const all = states(s), known = new Set(all.map(q => q.here)), way = shortest(s, s.start, s.goal), back = way && shortest(s, s.goal, s.start, way.has), plain = s.ways.map(w => w.kind === 'bolt' || w.kind === 'drop' ? { ...w, kind: 'view' } : w), without = way && shortest(s, s.goal, s.start, way.has, plain)
  const lost = [...new Set(all.filter(q => !shortest(s, q.here, s.goal, q.has)).map(q => q.here))]
  return {
    there: way?.long ?? Infinity, back: back?.long ?? Infinity, without: without?.long ?? Infinity,          // how long: to the goal, back, and back if there were no short cuts
    seen: way ? seenOn(s, way.over) : 0,          // from how many locations one sees the goal before one is there
    all: known.size === s.locations.length, never: s.locations.map(q => q.name).filter(n => !known.has(n)), stuck: lost,
  }
}
// #endregion
const tourOf = s => { const way = shortest(s, s.start, s.goal); if (!way) return [s.start]; const back = shortest(s, s.goal, s.start, way.has); return [...way.over, ...back ? back.over.slice(1) : []] }

// ---------------------------------------------------------------- heights

const ROUND = 2.3          // how far the floor of a location reaches, in meters
// #region sees
// Does one see one location from another? The eye is 1.6 meters above the floor, and every location that is higher than the line of sight stands in the way like a tower.
const sees = (at, from, to) => { const [a, b] = [at[from], at[to]], A = a[1] + 1.6, B = b[1] + 1.2; return Object.entries(at).every(([name, q]) => { if (name === from || name === to) return true; const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz || 1, t = ((q[0] - a[0]) * dx + (q[2] - a[2]) * dz) / l; if (t <= 0 || t >= 1) return true; const off = Math.hypot(a[0] + t * dx - q[0], a[2] + t * dz - q[2]); return off > ROUND || mix(A, B, t) > q[1] }) }
const seenOn = (s, over) => over.slice(0, -1).filter((name, i) => over.indexOf(name) === i && (s.at ? sees(s.at, name, s.goal) : s.ways.some(w => w.kind === 'view' && w.from === name && w.to === s.goal))).length
// #endregion

// #region lay
// Where does every location lie? How high: so many meters for every way that one has to go from the start, short cuts not counted. Where on the map: all of them push each other away,
// and every way pulls its two ends together. A short cut pulls hardest, so the end of a long way comes to lie right above its beginning. Then the best of some attempts is taken.
function lay(s, { seed, gap, rise, tries }) {
  const names = s.locations.map(q => q.name), long = Object.fromEntries(names.map(n => [n, Infinity])), solid = s.ways.filter(w => w.kind !== 'view' && w.kind !== 'bolt'); long[s.start] = 0
  for (let k = 0; k < names.length; k++) for (const w of solid) { const step = Math.hypot(gap); if (long[w.from] + step < long[w.to]) long[w.to] = long[w.from] + step; if (w.kind !== 'drop' && long[w.to] + step < long[w.from]) long[w.from] = long[w.to] + step }
  const level = n => Number.isFinite(long[n]) ? Math.round(long[n] / gap) : 0, high = Object.fromEntries(names.map(n => [n, rise * level(n)]))
  let best = null
  for (let q = 0; q < tries; q++) {
    const rng = random(`laid ${seed} ${q}`), P = Object.fromEntries(names.map(n => [n, [rng(-1, 1) * gap * 2, rng(-1, 1) * gap * 2]]))
    for (let k = 0; k < 260; k++) {
      const much = .5 * (1 - k / 300), push = Object.fromEntries(names.map(n => [n, [0, 0]]))
      for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const [a, b] = [names[i], names[j]], dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], d = Math.hypot(dx, dz) || .01, room = gap * .82, short = room - d; if (short > 0) { const f = short / d * .5; push[a][0] -= dx * f; push[a][1] -= dz * f; push[b][0] += dx * f; push[b][1] += dz * f } }
      for (const w of s.ways) { if (w.kind === 'view') continue; const want = w.kind === 'bolt' || w.kind === 'drop' ? gap * .5 : gap, [a, b] = [w.from, w.to], dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], d = Math.hypot(dx, dz) || .01, f = (d - want) / d * (w.kind === 'bolt' ? .5 : .36); push[a][0] += dx * f; push[a][1] += dz * f; push[b][0] -= dx * f; push[b][1] -= dz * f }
      for (const n of names) { P[n][0] += push[n][0] * much; P[n][1] += push[n][1] * much }
    }
    const [ox, oz] = P[s.start], at = Object.fromEntries(names.map(n => [n, [P[n][0] - ox, high[n], P[n][1] - oz]]))
    // What is wrong with it: ways that are too long or too steep, locations that stand in each other's way, ways that cross, and promises that are not kept.
    let wrong = 0
    for (const w of solid) { const [a, b] = [at[w.from], at[w.to]], d = Math.hypot(a[0] - b[0], a[2] - b[2]); wrong += Math.max(0, d / gap - 1.5) + Math.max(0, .6 - d / gap) * 3 }
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const [a, b] = [at[names[i]], at[names[j]]], d = Math.hypot(a[0] - b[0], a[2] - b[2]); wrong += Math.max(0, 2.1 * ROUND - d) * 2 }
    for (const w of solid) for (const n of names) { if (n === w.from || n === w.to) continue; const [a, b, c] = [at[w.from], at[w.to], at[n]], dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((c[0] - a[0]) * dx + (c[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)), off = Math.hypot(a[0] + t * dx - c[0], a[2] + t * dz - c[2]); if (off < ROUND + .8 && c[1] > mix(a[1], b[1], t) - 2.2) wrong += 2 * (ROUND + .8 - off) }
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) { const [a, b, c, d] = [solid[i].from, solid[i].to, solid[j].from, solid[j].to]; if (new Set([a, b, c, d]).size < 4) continue; const hit = crossing(at[a], at[b], at[c], at[d]); if (hit !== null && hit < 2.4) wrong += 2 }
    for (const w of s.ways) if (w.kind === 'view' && !sees(at, w.from, w.to)) wrong += 5
    if (!best || wrong < best.wrong - 1e-9) best = { wrong, at }
  }
  return { at: best.at, wrong: best.wrong }
}
// Do two ways cross on the map? Then: how far lies one of them above the other?
const crossing = (a, b, c, d) => { const r = [b[0] - a[0], b[2] - a[2]], q = [d[0] - c[0], d[2] - c[2]], den = r[0] * q[1] - r[1] * q[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * q[1] - (c[2] - a[2]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[2] - a[2]) * r[0]) / den; return t > 0 && t < 1 && u > 0 && u < 1 ? Math.abs(mix(a[1], b[1], t) - mix(c[1], d[1], u)) : null }
// #endregion

// ---------------------------------------------------------------- stairs and floors

// #region flights
// Every way begins and ends at the edge of a floor. A short cut goes straight down beside the lower floor.
const flightsOf = (s, at) => s.ways.filter(w => w.kind !== 'view').map((w, i) => {
  const [a, b] = [at[w.from], at[w.to]], d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = [(b[0] - a[0]) / d, (b[2] - a[2]) / d], R = ROUND - .25
  if (w.kind === 'bolt' || w.kind === 'drop') { const [top, foot] = a[1] >= b[1] ? [a, b] : [b, a], v = [(foot[0] - top[0]) / d, (foot[2] - top[2]) / d], edge = [top[0] + v[0] * (R + .55), top[2] + v[1] * (R + .55)]; return { ...w, i, from: [top[0] + v[0] * R, top[1], top[2] + v[1] * R], over: [edge[0], top[1], edge[1]], foot: [edge[0], foot[1], edge[1]], to: [foot[0] - v[0] * R, foot[1], foot[2] - v[1] * R], names: [w.from, w.to] } }
  return { ...w, i, from: [a[0] + u[0] * R, a[1], a[2] + u[1] * R], to: [b[0] - u[0] * R, b[1], b[2] - u[1] * R], names: [w.from, w.to] }
})
const floorsOf = (s, at, land = 0) => floors(land, ...Object.values(at).map(([x, y, z]) => deck([x - ROUND, y, z], [x + ROUND, y, z], { wide: 2 * ROUND })), ...flightsOf(s, at).flatMap(f => f.foot ? [deck(f.foot, f.to, { wide: 1.5 }), deck(f.from, f.over, { wide: 1.3 })] : [deck(f.from, f.to, { wide: 1.6 })]))
// From the middle of one floor to the middle of the next. On a short cut one goes to the edge, down, and in again.
function pathOf(s, at) {
  const tour = tourOf(s), flights = flightsOf(s, at), out = [at[tour[0]]]
  for (let i = 1; i < tour.length; i++) { const f = flights.find(f => f.names.includes(tour[i - 1]) && f.names.includes(tour[i]) && (!f.foot || at[tour[i - 1]][1] >= at[tour[i]][1])) ?? flights.find(f => f.names.includes(tour[i - 1]) && f.names.includes(tour[i])); if (f?.foot) { const down = at[tour[i - 1]][1] >= at[tour[i]][1]; out.push(...down ? [f.from, f.over, f.foot, f.to] : [f.to, f.foot, f.over, f.from]) } else if (f) out.push(...f.names[0] === tour[i - 1] ? [f.from, f.to] : [f.to, f.from]); out.push(at[tour[i]]) }
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1], p[2] - out[i - 1][2]) > .05)
}
// #endregion
export { ROUND as FLOOR }
