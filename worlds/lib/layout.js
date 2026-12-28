// The grammar of islands. Three kinds of sentences describe a whole family of them, and every number is one island of it:
//   is made of   rules, as in chapters 6 and 7. A name is replaced by other names until only regions are left. What comes from one name lies side by side.
//   wants        what a region wants from its place: much of the drift or none, a shore, high ground, the shell near by. Everything can depend on something.
//   the judge    compares some plans of the same number and takes the best one (chapter 18).
// One cause runs through all of it: what the shell breathes out falls behind it, where the wind carries it. So this side is wet and thick, and the other one is dry and open. Whoever turns the wind gets another plan.
// What each region wants, and what it is like, stands in region.js, and region() makes new ones. Pure data, no drawing (planmap.js draws it). Whatever somebody gives or reads as a direction (wind, from, opens, along, across, towards) is a degree of the compass, as on a map: 0 is north, 90 east, 180 south, 270 west. A word such as 'north' will do as well.
// The turns of the plan that are for its builder (turn of a landmark and of the start, and from, towards, fallen of the shell) are those of whorl.js and of every part of the library: 0 looks to the south (+z), 90 to the east (+x).
import { api, asks, fail, hash, kindOf, nearest, random, stateOf } from './core.js'
import { bump, hold, lerp, soft, wavy, TAU } from './earth.js'
import { REGIONS, FACTS, region, risen, luckOf } from './region.js'
export { REGIONS }

const polar = (a, r = 1) => [r * Math.sin(a), r * Math.cos(a)], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), unit = ([x, z]) => { const l = Math.hypot(x, z); return l > 1e-9 ? [x / l, z / l] : [0, 1] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const sum = list => list.reduce((a, b) => a + b, 0), most = list => list.reduce((a, b) => a > b ? a : b, -Infinity), mean = list => sum(list) / list.length, tenth = v => Math.round(v * 10) / 10, degrees = ([x, z]) => (Math.atan2(x, z) / TAU * 360 + 360) % 360
const hint = (name, names) => { const near = nearest(String(name), names); return near ? `Did you mean '${near}'?` : `There are ${names.join(', ')}.` }, worded = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
export const HALF = 220          // an island lies in a square of so many meters to each side of its middle (REACH in atlas.js)
const WALL = 206                 // and no land comes nearer to the edge of the square than this

const WORDS = { south: 0, southeast: 45, east: 90, northeast: 135, north: 180, northwest: 225, west: 270, southwest: 315 }
const compass = turn => ((180 - turn) % 360 + 360) % 360          // from one to the other, and back
const directionOf = (v, who) => typeof v === 'number' && Number.isFinite(v) ? compass(v) : WORDS[v] ?? fail('E640', `${who} does not know the direction ${typeof v === 'string' ? `'${v}'` : `of a ${kindOf(v)}`}`, `It takes degrees (0 is north, 90 east), or one of these words: ${Object.keys(WORDS).join(', ')}.`)
// A setting is a value, a list of two numbers between which the island chooses, or a lambda. c.u(name) is a number that is spread evenly over all islands of one shape, so that they differ in what matters.
const chosen = (v, c, name) => { if (typeof v === 'function') v = v(c); return Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? lerp(v[0], v[1], c.u(name)) : v }

const WHORL = { title: 'The Whorl', radius: 50, thick: .3, tall: 9, wild: .5, thirst: 0, hides: 0, paint: ['#e9dcc4', '#f7efdd'], rise: () => 9 }          // the shell itself, in the words of region.js

// ---------------------------------------------------------------- is made of

// #region rules
// The usual rules. n: how many regions this island shall have, from five to nine. left: the regions that are not there yet. own: those that somebody has added and that are not there yet. They come first, so whoever adds one sees it on every island.
// So no island is without one place that is very thick, one that is very open, one with much water, one that people have built, and one where one arrives. Nobody has to test this, because the rules cannot say anything else.
export const RULES = {
  island: ({ n, own }) => ['landing', 'leeside', 'windside', ...Array(Math.max(own.length, n - 5)).fill('more')],
  leeside: ['thick', 'wet'],
  windside: ['open', 'built'],
  thick: ['forest'],
  wet: ({ rng, left }) => rng.pick(['fen', 'fen', left.includes('throat') ? 'throat' : 'terraces']),
  open: ({ rng }) => rng.pick(['moor', 'sands']),
  built: ['yard'],
  more: ({ rng, left, own, has }) => { const fresh = left.filter(name => !has(name)); return rng.pick(own.length ? own : fresh.length ? fresh : left) },
}
// #endregion

// #region derived
// Replace one name after the other, always the first one that has a rule, until only regions are left. Every name has an address, its way from the island down to it, and draws its random numbers from there. So whoever changes one rule does not change what the others draw.
// A region comes as often as s.often allows: one of the usual ones once, and one that somebody has added as often as the rules give it. If a rule gives one that is there already, it is asked again, and if it has nothing else to say, this place stays empty.
const MANY = 12, DEEP = 14, TIMES = ['', '', 'twice ', 'three times ', 'four times ', 'five times ', 'six times '], counted = list => [...new Set(list)].map(name => `${TIMES[list.filter(q => q === name).length] ?? 'many times '}'${name}'`)
export function derived(s, { seed, n, shape = null, u = () => .5, never = [] }) {
  const root = { name: s.first, id: s.first, up: null, level: 0, i: 0, kids: [] }, steps = [], names = [...Object.keys(s.table), ...Object.keys(s.regions)], often = name => s.often[name] ?? s.often['*'] ?? 1; let line = [root]
  for (let done = 0; ; done++) {
    const at = line.findIndex(q => q.name in s.table); if (at < 0) break
    const it = line[at], there = line.filter(q => q !== it).map(q => q.name), count = (name, list = there) => list.filter(q => q === name).length, may = name => !(name in s.regions) || !never.includes(name) && count(name) < often(name); let next = [], lost = []
    if (it.level > DEEP || done > 80) fail('E643', `the rules never come to an end: '${it.name}' has been replaced again and again`, "A rule that names itself needs a way out, such as ({ left }) => left.length > 3 ? ['pair', 'ring'] : ['pair'].")
    for (let ask = 0; ask < 14; ask++) {
      const rng = random(`${it.id} of ${seed}, ${ask}`), rule = s.table[it.name], made = typeof rule === 'function' ? rule({ n, u, rng, name: it.name, i: it.i, level: it.level, shape, line: there, has: name => there.includes(name), left: Object.keys(s.regions).filter(may), own: Object.keys(s.regions).filter(name => s.regions[name].record && !(name in REGIONS) && may(name) && !there.includes(name)) }) : rule
      const list = made === null || made === undefined || made === false ? [] : [made].flat()
      for (const name of list) if (typeof name !== 'string' || !names.includes(name)) fail('E642', `the rule for '${it.name}' gives ${typeof name === 'string' ? `'${name}'` : `a ${kindOf(name)}`}, and there is neither a rule nor a region of this name`, typeof name === 'string' ? hint(name, names) : "A rule gives a name or a list of names, such as ['thick', 'open'].")
      next = []; lost = []; for (const name of list) (!(name in s.regions) || !never.includes(name) && count(name) + count(name, next) < often(name) ? next : lost).push(name)
      if (!lost.length || typeof rule !== 'function') break
    }
    it.kids = next.map((name, i) => ({ name, id: `${it.id}/${name}#${i}`, up: it, level: it.level + 1, i, kids: [] })); line.splice(at, 1, ...it.kids)
    steps.push({ do: 'replace', name: it.name, id: it.id, by: next, ...lost.length && { lost }, line: line.map(q => q.name), says: next.length ? `In place of '${it.name}' come${next.length > 1 ? '' : 's'} ${worded(counted(next))}.` : `Nothing is left for '${it.name}', so this place stays empty.` })
    if (line.filter(q => q.name in s.regions).length > MANY) fail('E644', `these rules give more than ${MANY} regions`, "An island has room for five to nine. A rule can ask for n, such as ({ n }) => Array(n - 2).fill('more').")
  }
  if (!line.length) fail('E644', 'these rules leave no region at all', `They begin with '${s.first}'. Let it give at least one region, such as ['landing', 'forest', 'moor'].`)
  return { root, leaves: line, steps }
}
// Names that come from one name stay together: for every name in between, the set of its regions, as numbers in the list of all of them. The first name holds everything, and says nothing.
const families = ({ root, leaves }) => { const out = [], visit = q => { if (!q.kids.length) return leaves.includes(q) ? [leaves.indexOf(q)] : []; const own = q.kids.flatMap(visit); if (q !== root && own.length > 1 && own.length < leaves.length) out.push({ name: q.name, who: own }); return own }; visit(root); return out }
// #endregion

// ---------------------------------------------------------------- shapes

// #region strung
// Slots on a line, as close as their sizes allow. off: how far each of them stands beside the line, so that two rows can stand in the gaps of each other. The answer: how far along the line each one lies.
const CLOSE = .96
const strung = (r, off) => { const s = [0]; for (let i = 1; i < r.length; i++) { const d = CLOSE * (r[i - 1] + r[i]), o = off[i] - off[i - 1]; s.push(s[i - 1] + Math.sqrt(Math.max(d * d - o * o, (.36 * d) ** 2))) } s.long = s.at(-1); return s }
// Push discs apart until none covers another, and keep them in the square. Discs of different pieces of land leave a strait between them. who: [x, z, radius, piece, how heavy]. tell hears where they are after each round.
function apart(who, strait, rounds, tell = null, wall = WALL) {
  for (let k = 0; k < rounds; k++) {
    tell?.(k, who)
    for (let i = 0; i < who.length; i++) for (let j = i + 1; j < who.length; j++) { const a = who[i], b = who[j], want = a[3] === b[3] ? CLOSE * (a[2] + b[2]) : .88 * (a[2] + b[2]) + strait, dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1e-6; if (d >= want) continue; const m = (want - d) / d / (a[4] + b[4]); a[0] -= dx * m * b[4]; a[1] -= dz * m * b[4]; b[0] += dx * m * a[4]; b[1] += dz * m * a[4] }
    for (const a of who) { const w = wall - .88 * a[2]; a[0] = hold(a[0], -w, w); a[1] = hold(a[1], -w, w) }
  }
  return who
}
// Whoever stands near enough to touch is joined by land.
const touching = (spots, r, near, piece = () => 0) => { const out = []; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (piece(i) === piece(j) && far(spots[i], spots[j]) < near * (r[i] + r[j])) out.push([i, j, 1]); return out }
// #endregion

// #region shapes
// A shape says how many slots suit it, how wide its shell may be, and makes one island of its kind. c.n: so many slots are wanted. c.u(name): a number from 0 to 1 that is spread evenly over all islands of this shape. c.rng draws the rest.
// What it makes has a function put(r, foot). It sets the slots for regions with the radii r around a shell that needs foot meters, and gives spots, shell, links between slots that are joined by land ('s' is the shell, the third number how broad the joint is),
// parts (which piece of land a slot belongs to), horns (tongues of land), and wide (how far the land goes around the shell). faces: the direction that .opens or .along speak of, in the measures of the shape.
const shaped = (name, slots, shell, usual, make) => asks(`isles.${name}`, usual, how => ({ name, slots, shell, how, make: c => ({ name, ...make(c, how) }) }))
const toward = (v, faces, who) => v === null ? {} : { turn: (faces - directionOf(v, who)) / 360 * TAU }          // a shape is turned so that this side of it faces there

// All around the shell. kind: 'full', 'bay' (one bay reaches the shell), 'flower' (bays between all regions) or 'oval'. opens: where the bay lies.
const round = shaped('round', [6, 8], [78, 110], { kind: null, opens: null }, ({ u, rng, n }, { kind, opens }) => {
  const KINDS = ['bay', 'flower', 'oval', 'full'], style = kind ?? (opens !== null ? 'bay' : KINDS[Math.floor(u('where') * 4)]); if (!KINDS.includes(style)) fail('E641', `isles.round() has no kind '${style}'`, hint(style, KINDS))
  const gap = style === 'bay' ? rng(.95, 1.4) : 0, sq = style === 'oval' ? rng(.14, .22) : rng(.06), wave = style === 'flower' ? rng(.09, .15) : .03, off = polar(rng(TAU), rng(style === 'full' ? 22 : 12))
  return { style, circle: true, ...toward(opens, 0, 'isles.round({ opens })'), put(r, foot) {
    const need = 2 * CLOSE * sum(r), R = Math.max(need / (TAU - gap), foot + .92 * most(r) + Math.hypot(...off)); let a = gap / 2          // with few regions, the ring must not come too near to the shell
    const spots = r.map((q, i) => { const own = 2 * q * CLOSE / need * (TAU - gap), at = a + own / 2; a += own; const [x, z] = polar(at, R * (1 + wave * (i % 2 ? 1 : -1))); return [x * (1 + sq), z * (1 - sq)] }), links = n > 1 ? r.map((_, i) => [i, (i + 1) % r.length, style === 'flower' ? .42 : 1]) : []
    if (gap || r.length < 3) links.pop(); return { spots, shell: off, links: [...links, ...r.map((_, i) => ['s', i, 1])], wide: foot + (gap ? 7 : 14) }
  } }
})
// An arc around a bay, thick in its middle and thin at its tips. opens: where the bay looks. arc: how many degrees it goes around. shell: it stands in the 'middle' of the arc, at the end of the bay, or at one 'tip'.
const crescent = shaped('crescent', [6, 8], [72, 104], { opens: null, arc: [200, 262], shell: null }, (c, { opens, arc, shell }) => {
  const { u, rng, n } = c, angle = chosen(arc, c, 'size') / 360 * TAU, style = shell ?? (u('where') < .62 ? 'middle' : 'tip'), zig = rng(24, 40), k = style === 'middle' ? n >> 1 : 0, horn = [rng(45, 80), rng(45, 80)], first = rng() < .5 ? 1 : 0; if (style !== 'middle' && style !== 'tip') fail('E641', `the shell of isles.crescent() cannot stand at '${style}'`, "It stands in the 'middle' or at a 'tip'.")
  return { style, ...toward(opens, 180, 'isles.crescent({ opens })'), put(r, foot) {
    const list = [...r.slice(0, k), foot + 4, ...r.slice(k)], m = list.length - 1, off = list.map((_, i) => i === k ? style === 'middle' ? -.55 * zig : 0 : ((i + first) % 2 ? 1 : -1) * zig * (1 - Math.abs(2 * i / m - 1) ** 2.2)), s = strung(list, off), R = Math.max(108, s.long / angle)
    const all = list.map((_, i) => polar((s[i] - s.long / 2) / R, R + off[i])), id = i => i === k ? 's' : i < k ? i : i - 1, links = []; for (let i = 0; i <= m; i++) for (const d of [1, 2]) if (i + d <= m && (d === 1 || far(all[i], all[i + d]) < 1.16 * (list[i] + list[i + d]))) links.push([id(i), id(i + d), d === 1 ? .95 : .8])
    const horns = [0, 1].map(e => { const i = e ? m : 0, a = (s[i] - s.long / 2) / R, d = e ? 1 : -1; return { of: id(i), wide: [20, 14, 8], line: [.35, .7, 1].map(t => polar(a + d * t * (list[i] * .8 + horn[e]) / R, R + off[i] * (1 - t) - 22 * t * t)) } })
    return { spots: all.filter((_, i) => i !== k), shell: all[k], links, horns, wide: foot + 3 }
  } }
})
// A closed row of land around a lagoon, with one or two openings to the sea. The shell stands in the lagoon. opens: where the first opening lies.
const atoll = shaped('ring', [6, 8], [70, 94], { opens: null, openings: null }, ({ u, rng, n }, { opens, openings }) => {
  const gaps = openings ?? (u('where') < .5 ? 1 : 2), open = [n - 1, gaps > 1 && n > 3 ? rng.int(1, n - 3) : -1], width = [rng(38, 62), rng(34, 52)], sq = u('size', 0, .14), off = polar(rng(TAU), rng(22)), zig = rng(2, 12), thin = rng.int(0, 2)
  return { style: gaps > 1 ? 'two openings' : 'one opening', ...toward(opens, -10, 'isles.ring({ opens })'), put(r, foot) {
    const need = 2 * CLOSE * sum(r) + width[0] + (gaps > 1 ? width[1] : 0), R = Math.max(need / TAU, foot + 42 + .84 * most(r)), more = (R * TAU - need) / r.length, wideAt = i => open[0] === i ? width[0] : open[1] === i ? width[1] : 0; let a = 0, part = 0
    const spots = r.map((q, i) => { a += (q * CLOSE + more / 2) / R; const [x, z] = polar(a, R + (i % 2 ? zig : -zig)); a += (q * CLOSE + more / 2 + wideAt(i)) / R; return [x * (1 + sq), z * (1 - sq)] }), parts = r.map((_, i) => { const p = part; if (wideAt(i)) part++; return p })
    return { spots, shell: off, links: r.map((_, i) => [i, (i + 1) % r.length, i % 3 === thin ? .45 : .95]).filter(([i]) => !wideAt(i)), parts, alone: true, wide: foot + 1 }
  } }
})
// A long back of land, two regions wide, slightly bent. along: the direction in which it lies. shell: how far along it the shell stands, from 0 to 1.
const ridge = shaped('ridge', [6, 7], [74, 100], { along: null, shell: null }, ({ u, rng, n }, { along, shell }) => {
  const bow = rng(.2, 1.1), k = hold(Math.round((shell ?? lerp(.1, .9, u('where'))) * n), 0, n), tight = rng(.8, .95)
  return { style: k < 2 || k > n - 2 ? 'at one end' : 'on its back', axis: 90, ...toward(along, 90, 'isles.ridge({ along })'), put(r, foot) {
    const list = [...r.slice(0, k), foot + 2, ...r.slice(k)], off = list.map((q, i) => i === k ? 0 : ((i < k ? i : i - 1) % 2 ? 1 : -1) * tight * q), s = strung(list, off), R = Math.max(1, s.long) / bow, all = list.map((_, i) => { const t = (s[i] - s.long / 2) / R; return [(R + off[i]) * Math.sin(t), (R + off[i]) * Math.cos(t) - R] }), id = i => i === k ? 's' : i < k ? i : i - 1
    apart(all.map((p, i) => [...p, list[i], 0, i === k ? 2 : 1]), 0, 12, null, 1e9).forEach((q, i) => { all[i][0] = q[0]; all[i][1] = q[1] })          // whoever stands on the same side, one place further, must not be covered either
    return { spots: all.filter((_, i) => i !== k), shell: all[k], links: touching(all, list, 1.18).map(([i, j, w]) => [id(i), id(j), w]), wide: foot + 10 }
  } }
})
// Two islands with a strait between them, and the shell stands on one of them. across: the direction from this one to the other. join: 'bridge' or 'shallow', a neck that lies below the water at high tide.
const twins = shaped('twins', [6, 8], [72, 96], { across: null, strait: [26, 42], join: null }, (c, { across, strait, join }) => {
  const { u, rng, n } = c, m = hold(Math.round(lerp(2, 4.4, u('where'))), 1, Math.max(1, n - 2)), from = rng(TAU), other = rng(TAU), wide = chosen(strait, c, 'size'), way = (across === null ? 45 + 90 * Math.floor(u('turn') * 4) : directionOf(across, 'isles.twins({ across })')) / 360 * TAU, a0 = polar(way + Math.PI, 150), b0 = polar(way, 160)
  return { style: `${m} and ${n - m}`, settled: true, join: join ?? (rng() < .6 ? 'bridge' : 'shallow'), put(r, foot, tell) {
    const A = r.slice(0, m), B = r.slice(m), Ra = foot + .84 * most(A), arc = 2 * CLOSE * sum(A) / Ra; let a = from - arc / 2; const pa = A.map(q => { const own = 2 * q * CLOSE / Ra; a += own; return polar(a - own / 2, Ra) }), Rb = B.length < 3 ? .96 * most(B) * (B.length - 1) : B.length === 3 ? 1.1 * most(B) : CLOSE * sum(B) / Math.PI * (B.length === 4 ? 1.08 : 1), pb = B.map((_, i) => polar(other + i / B.length * TAU, Rb))
    const all = apart([[...a0, foot / .88 + 4, 0, 3], ...pa.map((p, i) => [p[0] + a0[0], p[1] + a0[1], A[i], 0, 1]), ...pb.map((p, i) => [p[0] + b0[0], p[1] + b0[1], B[i], 1, 1])], wide, 70, tell)
    // If the strait has become wider than it should be, the second island comes nearer.
    for (let k = 0; k < 4; k++) { let gap = 1e9, by = null; for (const a of all) for (const b of all) if (a[3] < b[3]) { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), g = d - .88 * (a[2] + b[2]) - wide; if (g < gap) { gap = g; by = [dx / d * g, dz / d * g] } } if (gap < 2) break; for (const b of all) if (b[3]) { b[0] -= by[0]; b[1] -= by[1] } }
    const spots = all.slice(1).map(p => p.slice(0, 2)), part = i => i < m ? 0 : 1
    return { spots, shell: all[0].slice(0, 2), links: [...A.map((_, i) => ['s', i, 1]), ...touching(spots, r, 1.22, part)], parts: r.map((_, i) => part(i)), wide: foot + 8 }
  } }
})
// One large island with the shell, and small ones around it, each with a region of its own. isles: how many small ones.
const scatter = shaped('scatter', [7, 8], [70, 92], { isles: [3.6, 6.4], strait: [20, 32] }, (c, { isles, strait }) => {
  const { u, rng, n } = c, small = hold(Math.round(chosen(isles, c, 'where')), 1, Math.max(1, n - (n > 5 ? 3 : 1))), m = n - small, from = rng(TAU), turn = rng(TAU), loose = Array.from({ length: n }, () => rng(-1, 1)), wide = chosen(strait, c, 'size'), at = polar(u('turn', 0, TAU), u('size', 15, 65))
  return { style: `${m} and ${small} small ones`, settled: true, put(r, foot, tell) {
    const A = r.slice(0, m), B = r.slice(m), Ra = foot + .8 * Math.max(40, most(A)), arc = 2 * CLOSE * sum(A) / Ra; let a = from - arc / 2; const pa = A.map(q => { const own = 2 * q * CLOSE / Ra; a += own; return polar(a - own / 2, Ra) }), pb = B.map((_, i) => polar(turn + (i + .28 * loose[i]) / B.length * TAU, 190))
    const all = apart([[...at, foot / .88 + 5, 0, 4], ...pa.map((p, i) => [p[0] + at[0], p[1] + at[1], A[i], 0, 1]), ...pb.map((p, i) => [p[0] + at[0], p[1] + at[1], B[i], i + 1, 1])], wide, 110, tell), links = A.map((_, i) => ['s', i, 1]); for (let i = 1; i < m; i++) links.push([i - 1, i, 1])
    return { spots: all.slice(1).map(p => p.slice(0, 2)), shell: all[0].slice(0, 2), links, parts: r.map((_, i) => i < m ? 0 : i - m + 1), wide: foot + 10 }
  } }
})
// One arm of land that begins at the shell and winds around it, as the shell itself does. Between two turns lies a channel, so many meters wide. hand: 'left' or 'right', usually that of the shell.
const spiral = shaped('spiral', [7, 8], [68, 82], { hand: null, channel: [16, 23] }, (c, { hand, channel }) => {
  const { rng, heart } = c, way = hand === null ? heart.hand : handOf(hand, 'isles.spiral({ hand })'), gap = chosen(channel, c, 'size'), tail = rng(75, 130), FROM = .42
  return { style: way > 0 ? 'to the left' : 'to the right', small: true, put(r, foot) {
    const pitch = 1.6 * mean(r) + gap, R = a => foot + 2 + pitch * a / TAU, need = strung(r, r.map(() => 0)); let a = Math.max(FROM, (.84 * (r[0] + foot - 9) - foot - 2) / pitch * TAU); const at = [a];          // the first place begins where the shell ends
     for (let k = 1; k < r.length; k++) { for (let left = need[k] - need[k - 1]; left > 0; a += .02) left -= .02 * R(a); while (R(a) < .77 * (r[k] + foot - 9)) a += .02; at.push(a) }          // a large region has to go on until it is far enough from the shell
    const end = at.at(-1), on = (q, more = 0) => polar(way * q, R(q) + more), through = [], cut = []; for (let q = FROM; q < end; q += .16) through.push(on(q)); for (let q = .9; q < end - TAU + tail / R(end) + .5; q += .2) cut.push(on(q, pitch / 2))
    return { spots: at.map(q => on(q)), shell: [0, 0], links: [['s', 0, 1], ...r.slice(1).map((_, i) => [i, i + 1, .92])], through, cut, close: 10, wide: foot - 1, winds: tenth(end / TAU), horns: [{ of: r.length - 1, wide: [23, 16, 8], line: [.4, .75, 1].map(t => { const q = end + (r.at(-1) * .7 + t * tail) / R(end); return on(q, -6 * t) }) }] }
  } }
})
const handOf = (v, who) => v === 'left' || v === 1 ? 1 : v === 'right' || v === -1 ? -1 : fail('E641', `${who} is 'left' or 'right', not '${v}'`, "Seen from above, 'left' winds against the clock on its way up.")
const SHAPES = { round, crescent, ring: atoll, ridge, twins, scatter, spiral }, NAMES = Object.keys(SHAPES)
// Seven islands after each other have seven shapes, in an order that changes from one seven to the next. So nobody has to hope for variety. nth: how many islands of the same shape came before.
export function shapeOf(seed, list = NAMES) {
  const m = list.length, set = Math.floor((seed - 1) / m), i = seed - 1 - m * set, order = k => { const rng = random(`order ${k}`), all = [...list]; for (let q = m - 1; q > 0; q--) { const p = rng.int(0, q); [all[q], all[p]] = [all[p], all[q]] } if (k === 0 && all.includes('round')) { all.splice(all.indexOf('round'), 1); all.unshift('round') } return all }
  const own = order(set); if (m > 2 && set !== 0 && order(set - 1).at(-1) === own[0]) [own[0], own[1]] = [own[1], own[0]]
  return { name: own[i], nth: set }
}
// #endregion

// ---------------------------------------------------------------- the heart

// #region heart
// The heart of an island: an empty shell that breathes. Everything that is not said is chosen for each island.
// wide: its foot in meters. turns: how often its ledge winds around it. hand: 'left' or 'right'. lean: by how many degrees, and towards which direction. broken: 'lip' (pieces of its edge have come down), 'top' (it once was higher), or false.
// The ledge climbs 13 meters on 100, so nobody has to say how high the shell is: this follows from its width and its turns.
const FOOT = .145, SHRINK = .7, CLIMB = .1302
export const shell = asks('isles.shell', { wide: null, turns: null, hand: null, lean: [2, 11], towards: null, broken: null }, how => ({ kind: 'shell', ...how }))
const highOf = (wide, turns) => FOOT * wide + CLIMB * Math.PI * wide * .85 * (1 - SHRINK ** turns) / -Math.log(SHRINK)
function heartOf(how, c, [least, widest]) {
  const wide = Math.round(hold(chosen(how.wide ?? [least, widest], c, 'wide'), 40, 130)), luck = c.rng(), broken = how.broken ?? (luck < .45 ? 'lip' : luck < .67 ? 'top' : false), turns = tenth(chosen(how.turns ?? (broken === 'top' ? [2.5, 3.1] : [2.7, 4]), c, 'turns')), hand = how.hand === null ? c.u('hand') < .5 ? 1 : -1 : handOf(how.hand, 'isles.shell({ hand })')
  if (broken !== false && broken !== 'lip' && broken !== 'top') fail('E641', `isles.shell({ broken }) does not know '${broken}'`, "It is 'lip', 'top' or false.")
  return { at: [0, 0], wide, high: Math.round(highOf(wide, turns)), turns, hand, lean: tenth(chosen(how.lean, c, 'lean')), towards: Math.round(how.towards === null ? c.u('towards', 0, 360) : directionOf(how.towards, 'isles.shell({ towards })')), broken }
}
// What the shell breathes out falls behind it: how much of the drift comes down at a point, from 0 to 1. These are the numbers of breath.js, for a shell that may stand anywhere. strength: 1 is the usual wind, and 0 still air.
export function fedBy({ at: [ax, az], wide }, [wx, wz], strength = 1) {
  const k = wide / 100, calm = Math.min(1, strength / .6)
  return (x, z) => { const dx = x - ax, dz = z - az, r = Math.max(1, Math.hypot(dx, dz)), lee = soft(-.45, .75, (dx * wx + dz * wz) / r), much = .5 + (lee - .5) * calm, near = soft(55 * k, 25 * k, r); return (much + (.75 - much) * near) * (1 - soft(90 + 40 * strength, 200 + 50 * strength, r)) }
}
// #endregion

// ---------------------------------------------------------------- from slots to land

// #region laid
// The slots of a shape in the square: as large as they fit into it, but no region larger than it is by nature, and turned so that they fit best. turn: if it is given, the shape is not turned any more.
const SMALL = .5, LARGE = .92
function laid(form, radii, foot, turn, luck, tell = null) {
  if (form.fixed) return { ...form.fixed, r: form.fixed.radii, s: 1, turn: 0 }
  let s = form.small ? .78 : form.settled ? .92 : 1, m = null; turn ??= form.turn ?? (form.settled ? 0 : null)
  for (let k = 0; k < 4; k++) {
    const r = radii.map(v => v * (form.own ? 1 : s)), last = k === 3; m = form.put(r, foot, last ? tell : null, s); m.r = m.sizes ?? r; m.join = form.join; const horns = (m.horns ?? []).flatMap(h => h.line), all = [...m.spots.map((p, i) => [p, .88 * m.r[i]]), [m.shell, foot], ...horns.map(p => [p, 10])]
    const box = t => { const c = Math.cos(t), d = Math.sin(t); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [[x, z], q] of all) { const X = x * c - z * d, Z = x * d + z * c; if (X - q < x0) x0 = X - q; if (X + q > x1) x1 = X + q; if (Z - q < z0) z0 = Z - q; if (Z + q > z1) z1 = Z + q } const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; return [form.circle ? 2 * most(all.map(([[x, z], q]) => Math.hypot(x * c - z * d - mx, x * d + z * c - mz) + q)) : Math.max(x1 - x0, z1 - z0), mx, mz, t] }
    if (turn === null) { const tries = Array.from({ length: 24 }, (_, i) => box((i + .5) / 24 * TAU)), least = Math.min(...tries.map(t => t[0])), good = tries.filter(t => t[0] < least * 1.035); turn = good[Math.floor(luck * good.length)][3] }
    const [size, mx, mz] = box(turn), c = Math.cos(turn), d = Math.sin(turn); for (const p of new Set([...m.spots, m.shell, ...horns, ...m.through ?? [], ...m.cut ?? []])) { const [x, z] = p; p[0] = x * c - z * d - mx; p[1] = x * d + z * c - mz }
    m.s = s; if (!last) s = form.settled || form.own ? s * Math.min(1, 2 * (WALL - 2) / size) : hold(s * 2 * (WALL - 3) / size, SMALL, LARGE)
  }
  m.turn = turn; return m
}
// #endregion

// #region land
// The land follows the slots (chapter 2): a disc for each of them, a broad joint between two that belong together, all of it blended softly. The answer: about how many meters a point lies inside of the shore.
// Pieces of land that do not belong together are worked out one by one, and between two of them always stays a strait.
// This is asked some ten thousand times for an island. So everything lies in rows of numbers, and each joint knows a circle around itself: whoever is so far outside of it that it cannot change anything does not look at it.
const STRAIT = 18, blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return (a > b ? a : b) + h * h * k / 4 }
// The distance to a line through many points. Six pieces of it share one circle.
const lineOf = P => {
  const n = P.length - 1, S = new Float64Array(5 * n), C = []; for (let i = 0; i < n; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1]; S.set([P[i][0], P[i][1], dx, dz, dx * dx + dz * dz || 1e-9], 5 * i) }
  for (let i = 0; i < n; i += 6) { const e = Math.min(n, i + 6), part = P.slice(i, e + 1), c = [mean(part.map(p => p[0])), mean(part.map(p => p[1]))]; C.push(i, e, c[0], c[1], most(part.map(p => far(p, c)))) }
  return (x, z) => { let best = 1e18; for (let g = 0; g < C.length; g += 5) { const cx = x - C[g + 2], cz = z - C[g + 3], near = Math.sqrt(cx * cx + cz * cz) - C[g + 4]; if (near > 0 && near * near > best) continue; for (let i = C[g]; i < C[g + 1]; i++) { const px = x - S[5 * i], pz = z - S[5 * i + 1], dx = S[5 * i + 2], dz = S[5 * i + 3]; let t = (px * dx + pz * dz) / S[5 * i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = px - t * dx, v = pz - t * dz, d = u * u + v * v; if (d < best) best = d } } return Math.sqrt(best) }
}
function landOf(m, share) {
  if (m.land) return m.land
  const count = m.alone ? most(m.parts) + 2 : m.parts ? most(m.parts) + 1 : 1, partOf = i => i === 's' ? m.alone ? count - 1 : 0 : m.parts?.[i] ?? 0, node = i => i === 's' ? [...m.shell, m.wide] : [...m.spots[i], share[i] * m.r[i]], k = m.close ?? 28
  const pieces = Array.from({ length: count }, () => ({ discs: [], joints: [], horns: [], through: null })), J = 13; m.spots.forEach((_, i) => pieces[partOf(i)].discs.push(...node(i))); pieces[partOf('s')].discs.push(...node('s'))
  for (const [i, j, broad] of m.links) { const p = node(i), q = node(j), dx = q[0] - p[0], dz = q[1] - p[1], w = .62 * broad * Math.min(p[2], q[2]); pieces[partOf(i)].joints.push(...p, ...q, dx, dz, dx * dx + dz * dz || 1e-9, w, p[0] + dx / 2, p[1] + dz / 2, Math.hypot(dx, dz) / 2 + Math.max(p[2], q[2], w) + k / 4 + 4) }
  for (const e of m.extra ?? []) { const p = node('s'), [x, z, r] = e, dx = x - p[0], dz = z - p[1], own = pieces[partOf('s')]; own.discs.push(x, z, r); own.joints.push(...p, x, z, r, dx, dz, dx * dx + dz * dz || 1e-9, .7 * r, p[0] + dx / 2, p[1] + dz / 2, Math.hypot(dx, dz) / 2 + Math.max(p[2], r) + k / 4 + 4) }
  for (const { of, line, wide } of m.horns ?? []) { const [x, z, w] = node(of), P = [[x, z], ...line], W = [.8 * w, ...wide]; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1]; pieces[partOf(of)].horns.push(...P[i - 1], dx, dz, dx * dx + dz * dz || 1e-9, W[i - 1], W[i]) } }
  if (m.through) pieces[0].through = { far: lineOf(m.through), wide: .72 * mean(m.r) }; const cut = m.cut?.length > 1 ? lineOf(m.cut) : null
  const inside = (piece, x, z) => {
    const { discs: D, joints: Q, horns: H, through } = piece; let v = -999; for (let i = 0; i < D.length; i += 3) { const a = x - D[i], b = z - D[i + 1], y = D[i + 2] - Math.sqrt(a * a + b * b); if (y > v) v = y }
    for (let i = 0; i < Q.length; i += J) {
      const cx = x - Q[i + 10], cz = z - Q[i + 11], most = Q[i + 12] - Math.sqrt(cx * cx + cz * cz); if (most <= v) continue
      const px = x - Q[i], pz = z - Q[i + 1], qx = x - Q[i + 3], qz = z - Q[i + 4], a = Q[i + 2] - Math.sqrt(px * px + pz * pz), b = Q[i + 5] - Math.sqrt(qx * qx + qz * qz); let t = (px * Q[i + 6] + pz * Q[i + 7]) / Q[i + 8]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ux = px - t * Q[i + 6], uz = pz - t * Q[i + 7], y = blend(blend(a, b, k), Q[i + 9] - Math.sqrt(ux * ux + uz * uz), 16); if (y > v) v = y
    }
    if (through) { const y = through.wide - through.far(x, z); if (y > v) v = y }
    for (let i = 0; i < H.length; i += 7) { const px = x - H[i], pz = z - H[i + 1]; let t = (px * H[i + 2] + pz * H[i + 3]) / H[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ux = px - t * H[i + 2], uz = pz - t * H[i + 3]; v = blend(v, H[i + 5] + (H[i + 6] - H[i + 5]) * t - Math.sqrt(ux * ux + uz * uz), 10) }
    return v
  }
  return (x, z) => { let a = -999, b = -999; for (let i = 0; i < count; i++) { const v = inside(pieces[i], x, z); if (v > a) { b = a; a = v } else if (v > b) b = v } if (b > -STRAIT) a -= b + STRAIT; return cut && a > -8 ? Math.min(a, cut(x, z) - 8) : a }
}
// #endregion

// #region facts
// What a place has to offer, in numbers from 0 to 1, whoever will lie there: the names that a wish can use. land: the function from above, before the waves have been at the shore.
function factsOf(m, i, { land, fed, wind: [wx, wz], rise, heart }) {
  const [x, z] = m.spots[i], r = m.r[i], look = 1.2 * Math.max(r, 50) + 4, c = { lee: fed(x, z), coast: 0, calm: 0, near: 0, high: 0, wet: 0, r }, shores = []
  for (let k = 0; k < 4; k++) c.lee += fed(x + .6 * r * Math.sin(k * TAU / 4), z + .6 * r * Math.cos(k * TAU / 4)); c.lee = hold(c.lee / 5 / .92)
  // Twelve looks around: where is the sea? And over how much open water does the wind come to this shore?
  for (let k = 0; k < 12; k++) { const [dx, dz] = polar(k / 12 * TAU); if (land(x + look * dx, z + look * dz) > 0) continue; let open = 0; const X = x + (look + 4) * dx, Z = z + (look + 4) * dz; while (open < 220 && land(X - wx * open, Z - wz * open) < 0) open += 22; c.coast += 1 / 12; shores.push({ to: [dx, dz], calm: 1 - open / 220 }) }
  c.calm = shores.length ? most(shores.map(q => q.calm)) : 0; c.near = 1 - hold((far(m.spots[i], m.shell) - heart.wide / 2 - r) / 150); c.high = hold(.5 + dot([x, z], rise) / 300); c.wet = hold(.6 * c.lee + .75 * (1 - c.high) - .2)
  return Object.assign(c, { shores })
}
// #endregion

// ---------------------------------------------------------------- the judge

// #region suits
// How well does a place suit a region? From -1 to 1. Whoever wants -1 of the drift gets it where nothing falls. A lambda gets all facts and answers by itself.
const wishOf = ({ wants }, slot) => { if (typeof wants === 'function') return hold(wants(slot), -1, 1); let all = 0, got = 0; for (const name in wants) { all += Math.abs(wants[name]); got += wants[name] * (2 * slot[name] - 1) } return all ? got / all : 0 }
// #endregion

// #region arranged
// Which region goes into which slot? Begin anywhere, let two regions change places, and keep the change if all of them together are better off. Stop when no exchange helps any more.
// marks: five things that count, each from 0 to 1.
//   wants      how well each place suits its region           together  what comes from one name lies side by side
//   contrast   thick lies beside open, high beside low        borders   nobody touches whom it must not touch, and likes and dislikes among neighbors
//   view       from where one arrives, one sees the shell
// A region whose neighbors are all like it costs much, unless the shell stands beside it, which is like nothing else.
const ALIKE = .3, unlikeness = (a, b) => Math.min(1, 1.3 * Math.abs(a.thick - b.thick) + .012 * Math.abs(a.tall - b.tall)), WEIGHTS = { wants: 1.5, contrast: .5, together: .5, borders: .8, view: .25 }, usualScore = marks => { let s = 0; for (const name in WEIGHTS) s += WEIGHTS[name] * marks[name]; return s }
function arranged({ who, slots, links, m, groups, laws, score, arrival, rng, taste = null, starts = 3, old = null }) {
  const n = who.length, W = who.map((r, a) => slots.map((q, i) => .5 + .5 * wishOf(r, q) + (taste ? taste[a][i] : 0))), pairs = links.filter(([i, j]) => i !== 's' && j !== 's'), touch = Array.from({ length: n }, () => new Uint8Array(n)); for (const [i, j] of pairs) touch[i][j] = touch[j][i] = 1
  const unlike = who.map(a => who.map(b => unlikeness(a, b))), fond = who.map(a => who.map(b => (a.likes[b.name] ?? 0) + (b.likes[a.name] ?? 0))), law = who.map(a => who.map(b => laws(a.name, b.name)))
  const free = slots.map((_, i) => !links.some(([a, b]) => a === 's' && b === i || b === 's' && a === i)), over = slots.map((_, i) => { let j = -1, least = far(m.spots[i], m.shell); m.spots.forEach((p, k) => { const d = far(p, m.spots[i]); if (k !== i && d < least) { least = d; j = k } }); return j }), blocks = arrival < 0 ? null : slots.map((_, i) => slots.map((_, j) => i === j ? 0 : between(m.spots[i], m.shell, m.spots[j]) < .7 * m.r[j] ? 1 : 0))          // does slot j lie between slot i and the shell?
  // at[a]: the slot of region a. in_[i]: who is in slot i.
  const marksOf = (at, in_) => {
    let wants = 0, contrast = 0, borders = 0, side = 0, together = 1, view = 1; for (let a = 0; a < n; a++) wants += W[a][at[a]]
    for (let i = 0; i < n; i++) { let best = 0, any = 0; for (let j = 0; j < n; j++) if (touch[i][j]) { any = 1; const d = unlike[in_[i]][in_[j]]; if (d > best) best = d } if (!any && over[i] >= 0) { any = 1; best = unlike[in_[i]][in_[over[i]]] } contrast += any ? best : .6; if (any && best < ALIKE && free[i]) contrast -= 4 }          // a small island looks over to the nearest one
    for (const [i, j] of pairs) { const a = in_[i], b = in_[j]; side += .25 * fond[a][b]; if (law[a][b] === false) borders += 1 }
    let must = 0, met = 0; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (law[a][b] === true) { must++; met += touch[at[a]][at[b]] }
    if (groups.length) { together = 0; for (const { who: g } of groups) { let joints = 0; for (let p = 0; p < g.length; p++) for (let q = p + 1; q < g.length; q++) joints += touch[at[g[p]]][at[g[q]]]; together += Math.min(1, joints / (g.length - 1)) } together /= groups.length }
    if (blocks) { const i = at[arrival]; for (let j = 0; j < n; j++) if (blocks[i][j]) view = Math.min(view, 1 - who[in_[j]].thick) }
    return { wants: wants / n, contrast: contrast / n, together, borders: hold(.4 + 3 * side / n - 1.2 * borders - (must ? 1 - met / must : 0), -3, 1), view }
  }
  let best = null, tried = 0
  for (let start = old ? -1 : 0; start < starts; start++) {
    const in_ = old && start < 0 ? [...old] : Array.from({ length: n }, (_, i) => i), at = [...in_]; if (start >= 0) for (let i = n - 1; i > 0; i--) { const j = rng.int(0, i); [in_[i], in_[j]] = [in_[j], in_[i]] } in_.forEach((a, i) => { at[a] = i }); const path = [[...in_]]
    let now = score(marksOf(at, in_)); tried++
    for (let again = true; again;) { again = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = in_[i], b = in_[j]; in_[i] = b; in_[j] = a; at[a] = j; at[b] = i; const next = score(marksOf(at, in_)); tried++; if (next > now + 1e-9) { path.push([i, j, next - now]); now = next; again = true } else { in_[i] = a; in_[j] = b; at[a] = i; at[b] = j } } }
    if (!best || now > best.score) best = { score: now, in: [...in_], at: [...at], marks: marksOf(at, in_), path }
  }
  return Object.assign(best, { tried })
}
// How far does the line from a to b pass by c? Whoever lies beyond one of its ends does not stand in the way.
const between = (a, b, c) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / (dx * dx + dz * dz || 1e-9); return t < .15 || t > .95 ? 1e9 : Math.hypot(c[0] - a[0] - t * dx, c[1] - a[1] - t * dz) }
// #endregion

// ---------------------------------------------------------------- the shore

// #region shore
// A table of the whole square, four meters from corner to corner. at(x, z) reads it smoothly, and beyond its edge everything lies farther out.
const CELL = 4, SIDE = 2 * HALF / CELL + 1, ALL = SIDE * SIDE, spot = q => [(q % SIDE) * CELL - HALF, Math.floor(q / SIDE) * CELL - HALF], cellOf = (x, z) => hold(Math.round((z + HALF) / CELL), 0, SIDE - 1) * SIDE + hold(Math.round((x + HALF) / CELL), 0, SIDE - 1)
const reading = v => (x, z) => {
  let a = (x + HALF) / CELL, b = (z + HALF) / CELL, over = 0; const c = hold(a, 0, SIDE - 1.001), d = hold(b, 0, SIDE - 1.001); if (c !== a || d !== b) over = CELL * Math.hypot(Math.abs(a - c) > .002 ? a - c : 0, Math.abs(b - d) > .002 ? b - d : 0)
  const i = c | 0, j = d | 0, p = c - i, q = d - j, k = j * SIDE + i; return (v[k] * (1 - p) + v[k + 1] * p) * (1 - q) + (v[k + SIDE] * (1 - p) + v[k + SIDE + 1] * p) * q - over
}
// Which cells belong together? wanted(q) says whether a cell counts. The answer: a number for each cell (0: none), and how many cells every number has.
function pieces(wanted) {
  const of = new Uint8Array(ALL), sizes = [0], pile = new Int32Array(ALL)
  for (let s = 0; s < ALL; s++) { if (of[s] || !wanted(s)) continue; const id = Math.min(255, sizes.length); let top = 0, size = 0; pile[top++] = s; of[s] = id; while (top) { const q = pile[--top], i = q % SIDE; size++; if (i > 0 && !of[q - 1] && wanted(q - 1)) { of[q - 1] = id; pile[top++] = q - 1 } if (i < SIDE - 1 && !of[q + 1] && wanted(q + 1)) { of[q + 1] = id; pile[top++] = q + 1 } if (q >= SIDE && !of[q - SIDE] && wanted(q - SIDE)) { of[q - SIDE] = id; pile[top++] = q - SIDE } if (q < ALL - SIDE && !of[q + SIDE] && wanted(q + SIDE)) { of[q + SIDE] = id; pile[top++] = q + SIDE } } sizes[id] = size }
  return { of, sizes }
}
// From “inside or outside” to true meters (chapter 2). Between two corners of which one is land and one is sea lies a point of the shore. Every corner is told about the shore points of its neighbors, once from the front and once from the back, and keeps the nearest.
function metersToShore(v) {
  const X = new Float32Array(ALL), Z = new Float32Array(ALL), D = new Float32Array(ALL).fill(1e12), out = new Float32Array(ALL)
  const offer = (q, i, j, x, z) => { const a = i * CELL - HALF - x, b = j * CELL - HALF - z, d = a * a + b * b; if (d < D[q]) { D[q] = d; X[q] = x; Z[q] = z } }
  for (let j = 0, q = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, q++) { const here = v[q]; if (i < SIDE - 1 && here > 0 !== v[q + 1] > 0) { const x = (i + here / (here - v[q + 1])) * CELL - HALF, z = j * CELL - HALF; offer(q, i, j, x, z); offer(q + 1, i + 1, j, x, z) } if (j < SIDE - 1 && here > 0 !== v[q + SIDE] > 0) { const x = i * CELL - HALF, z = (j + here / (here - v[q + SIDE])) * CELL - HALF; offer(q, i, j, x, z); offer(q + SIDE, i, j + 1, x, z) } }
  for (let j = 0, q = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, q++) { if (i && D[q - 1] < 1e11) offer(q, i, j, X[q - 1], Z[q - 1]); if (j) { if (D[q - SIDE] < 1e11) offer(q, i, j, X[q - SIDE], Z[q - SIDE]); if (i && D[q - SIDE - 1] < 1e11) offer(q, i, j, X[q - SIDE - 1], Z[q - SIDE - 1]); if (i < SIDE - 1 && D[q - SIDE + 1] < 1e11) offer(q, i, j, X[q - SIDE + 1], Z[q - SIDE + 1]) } }
  for (let j = SIDE - 1, q = ALL - 1; j >= 0; j--) for (let i = SIDE - 1; i >= 0; i--, q--) { if (i < SIDE - 1 && D[q + 1] < 1e11) offer(q, i, j, X[q + 1], Z[q + 1]); if (j < SIDE - 1) { if (D[q + SIDE] < 1e11) offer(q, i, j, X[q + SIDE], Z[q + SIDE]); if (i < SIDE - 1 && D[q + SIDE + 1] < 1e11) offer(q, i, j, X[q + SIDE + 1], Z[q + SIDE + 1]); if (i && D[q + SIDE - 1] < 1e11) offer(q, i, j, X[q + SIDE - 1], Z[q + SIDE - 1]) } }
  for (let q = 0; q < ALL; q++) out[q] = (v[q] > 0 ? 1 : -1) * Math.min(400, Math.sqrt(D[q])); return out
}
// The shore of an island: the land of its slots after wind and waves have been at it. How torn it is depends on who lives there: smooth where there is sand, and full of teeth where there is rock.
function shoreOf({ m, land, who, slotOf, seed, isles, dams = [] }) {
  const v = new Float32Array(ALL), n = who.length, near = m.spots.map(([x, z], i) => [x, z, who[slotOf[i]].wild]); near.push([...m.shell, WHORL.wild])
  // First a rough look, at every third corner. Where it lies far from any shore, this is enough.
  const R = Math.ceil((SIDE - 1) / 3) + 1, look = new Float32Array(R * R); if (!m.land) for (let j = 0, q = 0; j < R; j++) for (let i = 0; i < R; i++, q++) look[q] = land(3 * i * CELL - HALF, 3 * j * CELL - HALF)
  for (let q = 0; q < ALL; q++) {
    const i3 = q % SIDE, j3 = (q / SIDE) | 0, x = i3 * CELL - HALF, z = j3 * CELL - HALF; if (m.land) { v[q] = land(x, z); continue } if (Math.max(Math.abs(x), Math.abs(z)) > WALL + 6) { v[q] = -30; continue }
    const rough = look[Math.round(j3 / 3) * R + Math.round(i3 / 3)]; if (rough < -44 || rough > 52) { v[q] = rough; continue }
    let a = 0, b = 0; for (let i = 0; i <= n; i++) { const e = near[i], d = 40 + (x - e[0]) ** 2 + (z - e[1]) ** 2, w = 1 / (d * Math.sqrt(d)); a += w; b += w * e[2] } const wild = b / a, A = 8 + 9 * wild, B = 1.5 + 5.5 * wild
    v[q] = land(x + A * wavy(x, z, 88, seed + 20) + B * wavy(x, z, 33, seed + 21), z + A * wavy(x, z, 88, seed + 22) + B * wavy(x, z, 33, seed + 23)) + (3 + 5 * wild) * wavy(x, z, 52, seed + 24) + (1 + 4 * wild) * wavy(x, z, 17, seed + 25)
  }
  const raise = (ax, az, bx, bz, wide, ragged) => { const r = wide + 8; for (let j = Math.floor((Math.min(az, bz) - r + HALF) / CELL); j <= (Math.max(az, bz) + r + HALF) / CELL; j++) for (let i = Math.floor((Math.min(ax, bx) - r + HALF) / CELL); i <= (Math.max(ax, bx) + r + HALF) / CELL; i++) { if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue; const q = j * SIDE + i, [x, z] = spot(q), dx = bx - ax, dz = bz - az, t = hold(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)); v[q] = Math.max(v[q], wide - Math.hypot(x - ax - t * dx, z - az - t * dz) + ragged * wavy(x, z, 9, seed + 26)) } }
  for (const { at: [x, z], r, long: [a, b] } of isles) raise(x - a, z - b, x + a, z + b, r, 2.4); for (const [a, b] of dams) raise(...a, ...b, 11, 0)
  // A pool that nobody has wanted becomes land, and a speck of land sinks.
  if (!m.land) { const sea = pieces(q => v[q] <= 0), open = sea.of[0]; for (let q = 0; q < ALL; q++) if (v[q] <= 0 && sea.of[q] !== open && sea.sizes[sea.of[q]] < 95) v[q] = 3; const dry = pieces(q => v[q] > 0); for (let q = 0; q < ALL; q++) if (v[q] > 0 && dry.sizes[dry.of[q]] < 5) v[q] = -3 }
  const parts = pieces(q => v[q] > 0), meters = m.land ? v : metersToShore(v); return { v, meters, at: reading(meters), parts }
}
// Which piece of land is the nearest one, for a point in the sea as well?
function nearestPart({ of }) {
  const out = Uint8Array.from(of); let list = []; for (let q = 0; q < ALL; q++) if (out[q]) list.push(q)
  while (list.length) { const next = []; for (const q of list) { const i = q % SIDE; if (i > 0 && !out[q - 1]) { out[q - 1] = out[q]; next.push(q - 1) } if (i < SIDE - 1 && !out[q + 1]) { out[q + 1] = out[q]; next.push(q + 1) } if (q >= SIDE && !out[q - SIDE]) { out[q - SIDE] = out[q]; next.push(q - SIDE) } if (q < ALL - SIDE && !out[q + SIDE]) { out[q + SIDE] = out[q]; next.push(q + SIDE) } } list = next }
  return out
}
// #endregion

// #region isles
// Small islands off the coast: stacks of rock where it is torn, and bars of sand where it is smooth. Nobody lives there.
function islesOf(m, who, slotOf, facts, land, rng) {
  const out = []
  m.spots.forEach(([x, z], i) => { const a = who[slotOf[i]], open = facts[i].shores; if (!open.length) return; const many = Math.floor(rng(.2, 1) * (a.wild > .9 ? 4 : a.wild > .5 ? 2.2 : 1.7)), sandy = a.wild < .5
    for (let k = 0; k < many && out.length < 8; k++) { const { to } = rng.pick(open), t = Math.atan2(...to) + rng(-.2, .2), d = polar(t), r = sandy ? rng(6, 9) : a.wild > .9 ? rng(5, 8.5) : rng(7, 12), off = rng(12, 26) + r; let g = m.r[i] * .6; while (g < 170 && land(x + d[0] * g, z + d[1] * g) > -off) g += 4; const at = [x + d[0] * g, z + d[1] * g], side = polar(t + Math.PI / 2, sandy ? rng(8, 17) : rng(5))
      if (Math.max(Math.abs(at[0]), Math.abs(at[1])) > WALL - r || land(...at) > -r - 7 || far(at, m.shell) < 70 || out.some(q => far(q.at, at) < 34)) continue; out.push({ at: at.map(tenth), r: tenth(r), long: side.map(tenth), of: a.name, slot: i }) } })
  return out
}
// #endregion

// ---------------------------------------------------------------- who meets whom

// #region territory
// To whom does a point belong? To the region whose edge is nearest, as in atlas.js. The borders are not straight: the point that is asked is moved a little first. Nobody owns land on the other side of the water, as long as somebody lives there.
// measuresOf: how many meters lies a point outside of a region (below 0: inside)? A gorge is a strip that goes as far as the sea in front of it. Whoever lies at the foot of the shell gets its ground even if a large neighbor is close, but no more than that.
function measuresOf(places) {
  const n = places.length, S = Float64Array.from(places, p => p.kind === 'heart' ? p.radius + 9 : p.kind === 'foot' ? 1.25 * p.radius : p.radius), tight = new Float64Array(n).fill(1e9), gorge = places.map(p => p.kind === 'gorge'), front = places.map(p => (p.front ?? 1e9) + 8), X = Float64Array.from(places, p => p.at[0]), Z = Float64Array.from(places, p => p.at[1])
  const measure = (i, x, z) => { const dx = x - X[i], dz = z - Z[i]; if (!gorge[i]) { const d = Math.sqrt(dx * dx + dz * dz), over = d - tight[i]; return d - S[i] + (over > 0 ? 2 * over : 0) } const p = places[i], k = p.radius / 45, v = (dx * p.out[0] + dz * p.out[1]) / k, u = (dx * p.out[1] - dz * p.out[0]) / k, w = v < -23 ? v + 23 : 0; return k * (Math.sqrt(u * u + w * w) - 40 + .35 * Math.max(0, -v - 40)) + 1.6 * Math.max(0, k * v - front[i]) }
  places.forEach((p, i) => { if (p.kind !== 'foot') return; let least = 1e9; for (let j = 0; j < n; j++) if (j !== i) least = Math.min(least, measure(j, ...p.at)); if (21 - least > S[i]) { S[i] = 21 - least; tight[i] = 1.2 * p.radius } }); return measure
}
function territoryOf(places, parts, seed, measure) {
  const n = places.length, near = nearestPart(parts), home = places.map(p => near[cellOf(...p.at)]), lived = new Uint8Array(256); for (const h of home) lived[h] = 1
  return (x, z) => { const wx = x + 15 * wavy(x, z, 46, seed + 42) + 5 * wavy(x, z, 15, seed + 43), wz = z + 15 * wavy(x, z, 46, seed + 44) + 5 * wavy(x, z, 15, seed + 45), part = near[cellOf(x, z)]; let first = 0, least = Infinity; for (let i = 0; i < n; i++) { const d = measure(i, wx, wz) + (home[i] !== part && lived[part] ? 80 : 0); if (d < least) { least = d; first = i } } return first }
}
// The same for the whole table (255: the sea). Every second corner of every second row is asked. In between, whoever has the same neighbors on all sides belongs to them, too, and only near a border one has to ask again.
function ownersOf(whose, { of }) {
  const out = new Uint8Array(ALL).fill(255), ask = (i, j) => whose(i * CELL - HALF, j * CELL - HALF)
  for (let j = 0; j < SIDE; j += 2) for (let i = 0; i < SIDE; i += 2) { const q = j * SIDE + i; if (of[q] || of[q + 1] || of[q - 1] || of[q + SIDE] || of[q - SIDE] || of[q + SIDE + 1] || of[q + SIDE - 1] || of[q - SIDE + 1] || of[q - SIDE - 1]) out[q] = ask(i, j) }
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const q = j * SIDE + i; if (!of[q] || !(i & 1) && !(j & 1)) continue; const a = j & ~1, b = Math.min(SIDE - 1, (j + 1) & ~1), c = i & ~1, d = Math.min(SIDE - 1, (i + 1) & ~1), o = out[a * SIDE + c]; out[q] = o === out[a * SIDE + d] && o === out[b * SIDE + c] && o === out[b * SIDE + d] ? o : ask(i, j) }
  for (let q = 0; q < ALL; q++) if (!of[q]) out[q] = 255; return out
}
// A region is one piece. Whatever cannot be reached from its middle without leaving it, such as a strip on the far side of a channel, goes to the regions that lie around it. Small islands belong to the region off whose coast they lie.
const beside = (q, f) => { const i = q % SIDE; if (i > 0) f(q - 1); if (i < SIDE - 1) f(q + 1); if (q >= SIDE) f(q - SIDE); if (q < ALL - SIDE) f(q + SIDE) }
function onePiece(owner, places, isles, { of }) {
  const sure = new Uint8Array(ALL); let front = []
  places.forEach((p, i) => { let s = cellOf(...p.at); if (owner[s] !== i) { let least = 1e9; for (let q = 0; q < ALL; q++) if (owner[q] === i) { const d = far(spot(q), p.at); if (d < least) { least = d; s = q } } if (least > 1e8) return } const pile = [s]; sure[s] = 1; while (pile.length) { const q = pile.pop(); front.push(q); beside(q, k => { if (owner[k] === i && !sure[k]) { sure[k] = 1; pile.push(k) } }) } })
  while (front.length) { const next = []; for (const q of front) beside(q, k => { if (of[k] && !sure[k]) { sure[k] = 1; owner[k] = owner[q]; next.push(k) } }); front = next }
  for (const e of isles) { const i = places.findIndex(p => p.slot === e.slot), id = of[cellOf(...e.at)]; e.of = places[i].key; delete e.slot; if (id && !places.some(p => p.part === id)) for (let q = 0; q < ALL; q++) if (of[q] === id) owner[q] = i }
  return owner
}
// Between the corners of the table the borders stay as fine as they are, as long as the table agrees.
const agreed = (whose, owner) => (x, z) => { const o = whose(x, z), i = hold(((x + HALF) / CELL) | 0, 0, SIDE - 2), j = hold(((z + HALF) / CELL) | 0, 0, SIDE - 2), q = j * SIDE + i, a = owner[q], b = owner[q + 1], c = owner[q + SIDE], d = owner[q + SIDE + 1]; if (o === a || o === b || o === c || o === d) return o; const near = owner[cellOf(x + 6 * wavy(x, z, 14, 47) + 3 * wavy(x, z, 5, 48), z + 6 * wavy(x, z, 14, 49) + 3 * wavy(x, z, 5, 50))]; return near !== 255 ? near : a !== 255 ? a : b !== 255 ? b : c !== 255 ? c : d !== 255 ? d : o }
// Who lies within some twenty meters of a corner? One bit for each region.
function around(owner) { let v = Int32Array.from(owner, o => o === 255 ? 0 : 1 << o); for (let k = 0; k < 5; k++) { const w = Int32Array.from(v); for (let q = SIDE; q < ALL - SIDE; q++) w[q] |= v[q - 1] | v[q + 1] | v[q - SIDE] | v[q + SIDE]; v = w } return v }
// #endregion

// #region necks
// What joins two regions. Where they meet on land: 'land', or 'neck' if the land is narrow there. Over the water: 'stones', 'boards', 'bridge', 'dam', 'shallow' (a neck below the sea, dry at low water) or 'boat'.
// First every piece of land gets a way to the next one, always the shortest that is left. Then two short cuts at most, where a small water saves a long way around.
const WIDTHS = { stones: 1.2, boards: 2, bridge: 5, dam: 9, shallow: 14, boat: 2 }
function necksOf(places, shore, owner, m, laws) {
  const { of } = shore.parts, lives = new Set(places.map(p => p.part)), border = new Map(), coast = new Map(), shores = [], n = places.length, key = (a, b) => a < b ? a * 32 + b : b * 32 + a
  for (let j = 1, q = SIDE + 1; j < SIDE - 1; j++, q += 2) for (let i = 1; i < SIDE - 1; i++, q++) {
    if (!of[q]) continue; const a = owner[q]; let wet = false
    for (const p of [q + 1, q + SIDE]) if (of[p]) { const b = owner[p]; if (a === b) continue; const k = key(a, b), e = border.get(k) ?? border.set(k, { n: 0, list: [] }).get(k); e.n++; e.list.push(q) } else wet = true
    if (wet || !of[q - 1] || !of[q - SIDE]) { coast.set(a, (coast.get(a) ?? 0) + 1); if ((i + j) % 2 === 0 && lives.has(of[q])) shores.push(q) }
  }
  const necks = [], graph = Array.from({ length: n }, () => new Map()), join = (a, b, neck) => { necks.push({ from: places[a].key, to: places[b].key, ...neck }); const cost = far(places[a].at, places[b].at) + (neck.kind === 'boat' ? 90 : neck.kind === 'land' || neck.kind === 'neck' ? 0 : 12); if (!(graph[a].get(b) <= cost)) { graph[a].set(b, cost); graph[b].set(a, cost) } }
  // Where they meet on land, the joint is the place in the middle of their border that is not too near to the water.
  for (const [k, { n: many, list }] of border) { if (many < 2) continue; const a = Math.floor(k / 32), b = k % 32, P = list.map(spot), c = [mean(P.map(p => p[0])), mean(P.map(p => p[1]))], dry = P.filter(p => shore.at(...p) > 1.5), at = (dry.length ? dry : P).reduce((p, q) => far(q, c) < far(p, c) ? q : p), wide = Math.round(many * CELL * .8); if (wide < 9) continue; join(a, b, { kind: wide < 27 ? 'neck' : 'land', width: wide, line: [at, at] }) }
  // Two shores that face each other: from every second cell of one to every second cell of the other, and rather from the middle of a region than from its corner.
  const facing = (A, B, least = 0) => { let best = null, good = Infinity; for (const q of A) for (const p of B) { const dx = (q % SIDE) - (p % SIDE), dz = Math.floor(q / SIDE) - Math.floor(p / SIDE), d = CELL * Math.sqrt(dx * dx + dz * dz); if (d >= good || d < least) continue; const cost = d + firm[q] + firm[p] + .16 * (far(spot(q), places[owner[q]].at) + far(spot(p), places[owner[p]].at)); if (cost < good) { good = cost; best = [q, p, d] } } return best && { a: owner[best[0]], b: owner[best[1]], d: best[2], cost: good, line: [spot(best[0]), spot(best[1])] } }
  const solid = q => { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (of[q + j * SIDE + i]) n++; return Math.max(0, 15 - n) * 2.5 }, firm = Object.fromEntries(shores.map(q => [q, solid(q)]))          // a way over the water does not begin on a spit
  const lived = [...lives], group = Object.fromEntries(lived.map(h => [h, h])), on = h => shores.filter(q => of[q] === h), sides = Object.fromEntries(lived.map(h => [h, on(h)])), ways = []
  for (let i = 0; i < lived.length; i++) for (let j = i + 1; j < lived.length; j++) { const f = facing(sides[lived[i]], sides[lived[j]]); if (f) ways.push({ ...f, i: lived[i], j: lived[j] }) }
  const low = i => places[i].tall < 7, heart = places.findIndex(p => p.kind === 'heart'), kindOf_ = ({ a, b, d }, nth) => (a === heart || b === heart) && m.alone ? nth ? d < 34 ? 'stones' : 'boards' : 'dam' : m.join && !nth ? m.join : d > 72 ? 'boat' : d < 17 ? 'stones' : low(a) && low(b) && d < 46 ? 'boards' : 'bridge'
  const bridged = (f, nth, why) => { const kind = kindOf_(f, nth); join(f.a, f.b, { kind, width: WIDTHS[kind], line: f.line.map(p => p.map(tenth)), long: Math.round(f.d), why }) }
  let nth = 0; for (const f of ways.sort((a, b) => a.cost - b.cost)) { const g = group[f.i], h = group[f.j]; if (g === h) continue; for (const k of lived) if (group[k] === h) group[k] = g; bridged(f, m.alone && (f.a === heart || f.b === heart) ? 0 : nth++, 'first') }
  // Short cuts: how far is it on foot, and how far over the water?
  const spread = from => { const d = new Float64Array(n).fill(1e9), left = new Set(places.keys()); d[from] = 0; while (left.size) { let a = -1; for (const i of left) if (a < 0 || d[i] < d[a]) a = i; left.delete(a); for (const [b, w] of graph[a]) if (d[a] + w < d[b]) d[b] = d[a] + w } return d }
  for (let k = 0; k < (m.alone ? 3 : 2); k++) {
    let best = null; for (let a = 0; a < n; a++) { if (places[a].kind === 'foot') continue; const d = spread(a), A = shores.filter(q => owner[q] === a); for (let b = a + 1; b < n; b++) { if (places[b].kind === 'foot' || graph[a].has(b) || laws(places[a].key, places[b].key) === false || d[b] < (a === heart || b === heart ? 160 : 230)) continue; const f = facing(A, shores.filter(q => owner[q] === b), 9); if (!f || f.d > 150 || shore.at(...f.line[0].map((v, e) => (v + f.line[1][e]) / 2)) > -2) continue; const gain = d[b] - far(places[a].at, places[b].at) - (f.d > 72 ? 150 + f.d : 2.4 * f.d); if (gain > 90 && (!best || gain > best.gain)) best = { ...f, gain, saves: d[b] } } }
    if (!best) break; bridged(best, 1, 'short cut')
  }
  return { necks, graph, coast, reached: spread(0).every(v => v < 1e8) }
}
// #endregion

// #region trip
// In which order can one see all regions, and be back at the beginning? The shortest round trip over the necks (chapter 3). For every set of regions, and for the one in which one stands now, the shortest way so far is written down, so there are 2^9 sets and not 9! orders.
function tripOf(graph, start, who = [...graph.keys()]) {
  const n = who.length, d = who.map(a => { const d = new Float64Array(graph.length).fill(1e6), from = new Int8Array(graph.length).fill(-1), left = new Set(graph.keys()); d[a] = 0; while (left.size) { let q = -1; for (const i of left) if (q < 0 || d[i] < d[q]) q = i; left.delete(q); for (const [b, w] of graph[q]) if (d[q] + w < d[b]) { d[b] = d[q] + w; from[b] = q } } return { d, from } })
  if (n < 2) return { order: [...who], walk: [...who], long: 0 }
  const s = who.indexOf(start), rest = who.map((_, i) => i).filter(i => i !== s), m = rest.length, all = 1 << m, best = new Float64Array(all * m).fill(1e9), before = new Int8Array(all * m).fill(-1), D = rest.map(a => rest.map(b => d[a].d[who[b]])), home = rest.map(a => d[s].d[who[a]])
  for (let i = 0; i < m; i++) best[(1 << i) * m + i] = home[i]
  for (let set = 1; set < all; set++) for (let i = 0; i < m; i++) { const now = best[set * m + i]; if (now >= 1e9 || !(set >> i & 1)) continue; for (let j = 0; j < m; j++) { if (set >> j & 1) continue; const k = (set | 1 << j) * m + j, v = now + D[i][j]; if (v < best[k] - 1e-9) { best[k] = v; before[k] = i } } }
  let end = 0; for (let i = 1; i < m; i++) if (best[(all - 1) * m + i] + home[i] < best[(all - 1) * m + end] + home[end]) end = i
  const order = [], long = best[(all - 1) * m + end] + home[end]; for (let set = all - 1, i = end; i >= 0;) { order.unshift(rest[i]); const p = before[set * m + i]; set &= ~(1 << i); i = p } order.unshift(s)
  // The same trip, region by region, with those through which one only passes.
  const walk = [who[s]]; for (let k = 0; k < order.length; k++) { const a = order[k], b = who[order[(k + 1) % order.length]], part = []; for (let q = b; q !== who[a]; q = d[a].from[q]) { if (q < 0) break; part.unshift(q) } walk.push(...part) }
  return { order: order.map(i => who[i]), walk: walk.slice(0, -1), long }
}
// #endregion

// ---------------------------------------------------------------- landmarks

// #region landmarks
// Everything that can be seen from afar and that the library can make. high and room: meters, and a circle of level ground. in: which regions it suits, from 0 to 1. on: what kind of spot it looks for:
//   crest  the highest ground of its region        shore  near the water              gate   where one goes over from one region to the next
//   plain  level ground with much room             water  a lagoon or shallow water   glade  where nobody sees it from outside
// faces: where its front looks: to the 'way' on which one comes, to the 'shell', out to the 'sea', 'across' the wind. late: one finds it only when one is quite close.
// at: this one belongs to a region and has been composed with it, at [u, v, turn] in the measures of the region. If this region is not on the island, it can still stand somewhere else, as long as it has an `in`.
export const LANDMARKS = {
  whorl: { title: 'The Whorl', high: 84, room: 0 }, mouth: { title: 'The Mouth', high: 16, room: 0 }, eye: { title: 'The Needle’s Eye', high: 28, room: 0 },
  hull: { title: 'The Stranded Hull', high: 18, room: 11, in: { landing: 1, sands: .5 }, on: 'shore', faces: 'way' },
  harp: { title: 'The Long Note', high: 19, room: 11, in: { landing: .9, moor: .7, sands: .5, throat: .5 }, on: 'crest', faces: 'across' },
  ship: { title: 'The Ship in the Trees', high: 27, room: 14, in: { landing: .8, moor: .5, fen: .6, sands: .6, terraces: .3 }, on: 'plain', faces: 'way' },
  village: { title: 'The Turning Village', high: 26, room: 9, in: { fen: 1, terraces: .5, yard: .4, landing: .4 }, on: 'plain', faces: 'way' },
  choir: { title: 'The Choir', high: 13, room: 20, in: { fen: 1, landing: .5 }, on: 'water', faces: 'shell' },
  flower: { title: 'The Nine-Minute Flower', high: 14, room: 8, in: { forest: 1, sands: .5, terraces: .5, moor: .3 }, on: 'glade', faces: 'way' },
  garden: { title: 'The Garden on Nine Ropes', high: 20, room: 11, in: { terraces: 1, moor: .7, throat: .6 }, on: 'crest', faces: 'way' },
  sleeper: { title: 'Who Sleeps on the Steps', high: 9, room: 10, in: { terraces: 1, forest: .6, fen: .4 }, on: 'glade', faces: 'way', late: true },
  two: { title: 'The Two', high: 23, room: 15, in: { throat: .9, moor: .7, sands: .5, forest: .4, terraces: .5 }, on: 'gate', faces: 'way' },
  doors: { title: 'Thirty Doors', high: 24, room: 8, in: { throat: .7, sands: .9, landing: .5, fen: .5 }, on: 'shore', faces: 'way' },
  needle: { title: 'The Needle', high: 40, room: 8, in: { moor: 1, sands: .6, landing: .3 }, on: 'crest', faces: 'way' },
  ribs: { title: 'The Hall of Ribs', high: 24, room: 20, in: { sands: 1, moor: .5, landing: .5 }, on: 'plain', faces: 'shell' },
  skull: { title: 'The Skull', high: 15, room: 8, in: { sands: 1, landing: .4, moor: .4, fen: .4 }, on: 'shore', faces: 'sea' },
  pacer: { title: 'The Pacer', high: 21, room: 13, in: { moor: .8, sands: .6, fen: .5, landing: .3 }, on: 'plain', faces: 'way', at: { yard: [-6.8, 28.2, 138] } },
  dish: { title: 'The Dish', high: 16, room: 10, in: { moor: .7, terraces: .4, landing: .3 }, on: 'crest', faces: 'shell', at: { yard: [23, -23, 189] } },
  hoop: { title: 'The Broken Ring', high: 16, room: 9, in: { sands: .9, moor: .8, fen: .5, landing: .5 }, on: 'gate', faces: 'way' },
  strider: { title: 'The Third Foot', high: 17, room: 9, in: { fen: .7, moor: .7, sands: .6, landing: .5 }, on: 'plain', faces: 'way' },
  claw: { title: 'The Arm', high: 13, room: 10, in: { sands: .8, moor: .5, forest: .5, landing: .4 }, on: 'plain', faces: 'way' },
  gate: { title: 'The Stepped Gate', high: 11, room: 9, in: { forest: .7, moor: .7, sands: .7, throat: .6, terraces: .5 }, on: 'gate', faces: 'way' },
  capsule: { title: 'What Has Fallen', high: 10, room: 13, in: { sands: .8, moor: .7, forest: .6, terraces: .4 }, on: 'glade', faces: 'way', late: true },
  beacon: { title: 'The Last Light', high: 15, room: 4, in: { landing: .8, throat: .8, moor: .6, fen: .6 }, on: 'shore', faces: 'sea' },
  vigil: { title: 'The Vigil', high: 13, room: 6, in: { moor: .8, sands: .5, throat: .5 }, on: 'crest', faces: 'shell' },
  elders: { title: 'The Glade of the Elders', high: 38, room: 9, at: { forest: [10, 30, 200] } },
  falls: { title: 'The Falls', high: 34, room: 0, at: { throat: [-5, -31, 0] } },
  mast: { title: 'The Leaning Mast', high: 38, room: 5, at: { yard: [-13.55, 10.26, 0] } },
  tank: { title: 'The Tank', high: 15, room: 8, at: { yard: [-18, -37, 175] } },
  crane: { title: 'The Crane', high: 20, room: 6, at: { yard: [-42, .5, 0] } },
  pond: { title: 'The Warm Pond', high: 6, room: 0, at: { hollow: [0, 0, 0] }, late: true },
  down: { title: 'The Way Down', high: 12, room: 14, in: { moor: .8, sands: .8, terraces: .5, forest: .4 }, on: 'glade', faces: 'way', late: true, at: { hollow: [-15.2, 6.6, 0] } },
  coiler: { title: 'Who Swims in the Sand', high: 5, room: 0, at: { sands: [18, -26, 0] }, late: true },
}
// #endregion

// #region sight
// What can be seen from where (chapter 8)? A rough table of heights, ten meters from corner to corner, with everything that ends a view, such as crowns. From every eye go 48 lines over the land, and along each of them two numbers are kept for every step:
// the steepest slope so far (front: whatever lies lower is hidden), and the steepest one still to come (behind: whatever does not rise above it is not seen against the sky).
const STEP = 10, NET = 2 * HALF / STEP + 1, RAYS = 48, FARTHEST = 42, EYES = 300, FRONT = new Float32Array(EYES * RAYS * FARTHEST), BEHIND = new Float32Array(EYES * RAYS * FARTHEST), AIM = Array.from({ length: RAYS }, (_, k) => polar((k + .5) / RAYS * TAU))
// Which of the lines goes in this direction? The table spares an arc tangent: the share of dx in |dx| + |dz| grows evenly around the circle.
const turnOf = (dx, dz) => { const p = dx / (Math.abs(dx) + Math.abs(dz) + 1e-9); return dz < 0 ? 2 - p : p < 0 ? 4 + p : p }, RAYOF = Uint8Array.from({ length: 1024 }, (_, i) => { const t = (i + .5) / 256, p = t < 1 ? t : t < 3 ? 2 - t : t - 4, z = (1 - Math.abs(p)) * (t > 1 && t < 3 ? -1 : 1), a = Math.atan2(p, z) / TAU; return Math.floor((a - Math.floor(a)) * RAYS) % RAYS })
function sightOf(high, tops, eyes) {
  const H = new Float32Array(NET * NET), G = new Float32Array(NET * NET), n = Math.min(EYES, eyes.length), level = new Float32Array(n), cell = (x, z) => { const i = Math.round((x + HALF) / STEP), j = Math.round((z + HALF) / STEP); return i < 0 || j < 0 || i >= NET || j >= NET ? -1 : j * NET + i }
  for (let j = 0, q = 0; j < NET; j++) for (let i = 0; i < NET; i++, q++) { const x = i * STEP - HALF, z = j * STEP - HALF; G[q] = high(x, z); H[q] = Math.max(tops(x, z, G[q]), G[q]) }
  const ground = (x, z) => { const q = cell(x, z); return q < 0 ? -5 : G[q] }
  for (let e = 0; e < n; e++) {
    const x0 = (eyes[e][0] + HALF) / STEP + .5, z0 = (eyes[e][1] + HALF) / STEP + .5, own = level[e] = Math.max(0, ground(...eyes[e])) + 1.6
    for (let k = 0; k < RAYS; k++) {
      const dx = AIM[k][0], dz = AIM[k][1], q = (e * RAYS + k) * FARTHEST, end = Math.min(FARTHEST, Math.max(1, Math.ceil(Math.min(dx > 0 ? (NET - x0) / dx : dx < 0 ? -x0 / dx : 1e9, dz > 0 ? (NET - z0) / dz : dz < 0 ? -z0 / dz : 1e9) - 1e-6))); let up = -9, x = x0, z = z0, d = 0
      for (let s = 1; s < end; s++) { x += dx; z += dz; d += STEP; FRONT[q + s] = up; const v = (H[(z | 0) * NET + (x | 0)] - own) / d; BEHIND[q + s] = v; if (v > up) up = v } for (let s = end; s < FARTHEST; s++) { FRONT[q + s] = up; BEHIND[q + s] = -9 }
      up = -9; for (let s = end - 1; s > 0; s--) { const v = BEHIND[q + s]; BEHIND[q + s] = up; if (v > up) up = v }
    }
  }
  // For a spot, two numbers for every eye: so many meters above its ground begins what can be seen (from), and from so many meters on it stands against the sky (sky).
  return { n, ground, look(x, z) { const from = new Float32Array(n), sky = new Float32Array(n), foot = Math.max(0, ground(x, z)); for (let e = 0; e < n; e++) { const dx = x - eyes[e][0], dz = z - eyes[e][1], d = Math.sqrt(dx * dx + dz * dz); if (d < STEP) { from[e] = 0; sky[e] = 0; continue } const q = (e * RAYS + RAYOF[(turnOf(dx, dz) * 256) | 0]) * FARTHEST + Math.min(FARTHEST - 1, Math.round(d / STEP)); from[e] = Math.max(0, level[e] + FRONT[q] * d - foot); sky[e] = level[e] + (BEHIND[q] + .004) * d - foot } return { from, sky } } }
}
// Somebody notices a thing if a quarter of it can be seen.
const NOTICED = .75
// #endregion

// #region stand
// Where does each landmark stand? Nobody says so, it is looked for. First every region gets its tallest one, on the spot that is seen against the sky from as many points of the ways as possible. Then more of them come, each to where so far the fewest can be seen.
// At last two that are hidden: for them the best spot is the one that nobody sees from afar. No two stand nearer to each other than APART meters.
const APART = 45, ON = ['crest', 'shore', 'gate', 'plain', 'water', 'glade']
function standing({ places, shell, mouth, trip, shore, owner, sight, eyes, ways, open, how, rng, wind }) {
  const out = [], seen = new Uint8Array(open.length), byKey = Object.fromEntries(places.map((p, i) => [p.key, i])), wanted = how.only, many = how.many, table = { ...how.table }, path = trip.points
  const note = (x, z, tall) => { const { from } = sight.look(x, z); for (let o = 0; o < open.length; o++) if (NOTICED * tall > from[ways + o]) seen[o] = Math.min(9, seen[o] + 1) }
  const put = (key, i, x, z, turn, more = {}) => { const { high, room, title } = table[key]; out.push({ key, title, region: places[i].key, at: [tenth(x), tenth(z)], turn: Math.round((turn % 360 + 360) % 360), high, room, ...more }); if (!more.with && key !== 'whorl') note(x, z, high) }
  // What belongs to a region comes along with it, at its own place. The tallest of them counts, and the others are its company.
  const heart = byKey.whorl; if (!wanted) { const [x, z] = places[heart].at, up = polar(shell.towards / 360 * TAU, Math.tan(shell.lean / 360 * TAU) * shell.high * .8), m = unit(mouth), r = shell.wide * .27; put('whorl', heart, x, z, 0, { high: shell.high }); put('mouth', heart, x + m[0] * r, z + m[1] * r, degrees(m), { with: 'whorl' }); if (shell.broken !== 'top') put('eye', heart, x + up[0], z + up[1], 0, { with: 'whorl' }) }
  const mine = i => Object.keys(table).filter(k => table[k].at?.[places[i].name]).sort((a, b) => table[b].high - table[a].high)
  for (let i = 0; i < places.length; i++) { const keys = mine(i).filter(k => (!wanted || wanted.includes(k)) && !how.without.includes(k) && !out.some(o => o.key === k)); keys.forEach((k, nth) => { const [u, v, t] = table[k].at[places[i].name], [x, z] = placeOf(places[i])(u, v); put(k, i, x, z, t + degrees(places[i].out), { own: true, ...nth && { with: keys[0] } }) }) }
  // A region that somebody has written (region.js) brings landmarks of its own, and then none of ours stands in it.
  places.forEach((p, i) => { for (const w of p.marks ?? []) { let key = p.copy ? `${w.key} ${p.copy + 1}` : w.key; if (key in table) key = `${p.key} ${w.key}`; table[key] = w; const [x, z] = placeOf(p)(...w.at), [sx, sz] = places[heart].at; put(key, i, x, z, w.turn === 'shell' ? degrees([sx - x, sz - z]) : w.turn + degrees(p.out), { own: true }) } })
  // Which spots does a region have? One in every third cell of the table, with how far the shore, the next region and the way are.
  const spots = places.map(() => []), k5 = 5 * SIDE, PX = Float64Array.from(path, p => p[0]), PZ = Float64Array.from(path, p => p[1])
  for (let j = 5; j < SIDE - 5; j += 3) for (let i = 5 + j % 2; i < SIDE - 5; i += 3) { const q = j * SIDE + i, a = owner[q]; if (a === 255) continue; const p = places[a], e = shore.meters[q]; if (p.kind === 'heart' || p.kind === 'foot' || e < 5 || shore.parts.of[q] !== p.part || owner[q + 1] !== a || owner[q - 1] !== a || owner[q + SIDE] !== a || owner[q - SIDE] !== a) continue; const x = i * CELL - HALF, z = j * CELL - HALF, other = o => o !== 255 && o !== a ? 1 : 0; let way = 1e9; for (let w = 0; w < PX.length; w++) { const dx = PX[w] - x, dz = PZ[w] - z, d = dx * dx + dz * dz; if (d < way) way = d } spots[a].push({ x, z, e, border: other(owner[q + 5]) + other(owner[q - 5]) + other(owner[q + k5]) + other(owner[q - k5]), way: Math.sqrt(way), y: sight.ground(x, z), deep: Math.hypot(x - p.at[0], z - p.at[1]) / p.radius }) }
  const suits = [s => s.rank + .3 * soft(10, 30, s.e), s => soft(46, 20, s.e) + .3 * soft(20, 8, s.way), s => .6 * Math.min(1, s.border) + .7 * soft(26, 12, s.way), s => soft(14, 34, s.e) * (1.2 - .5 * s.deep), s => soft(40, 16, s.e) + .4 * (1 - s.rank), s => soft(12, 40, s.e) * .8 + .5 * soft(10, 30, s.way)]
  // Of all spots only the best ones for each kind come into question, some meters apart. For these it is worked out who sees them.
  const every = [...spots]; spots.forEach((list, a) => {
    if (!list.length) return; let top = -1e9, low = 1e9; for (const s of list) { if (s.y > top) top = s.y; if (s.y < low) low = s.y } for (const s of list) { s.rank = top - low > .5 ? (s.y - low) / (top - low) : .5; s.suits = suits.map(f => f(s)) } const good = new Set()
    for (let k = 0; k < ON.length; k++) { let n = 0; for (const s of [...list].sort((p, q) => q.suits[k] - p.suits[k])) { if (n >= 5) break; let near = false; for (const g of good) if (Math.abs(g.x - s.x) < 13 && Math.abs(g.z - s.z) < 13) { near = true; break } if (near) continue; good.add(s); n++ } }
    spots[a] = [...good]; for (const s of good) Object.assign(s, sight.look(s.x, s.z));
  })
  const left = new Set(Object.keys(table).filter(k => table[k].in && !out.some(o => o.key === k) && (!wanted || wanted.includes(k)) && !how.without.includes(k))), luck = Object.fromEntries([...left].map(k => [k, rng()])), main = () => out.filter(o => !o.with), tallest = i => most([0, ...out.filter(o => o.region === places[i].key).map(o => o.high)])
  // The best spot of one landmark in one region. late: it does not want to be seen from afar.
  const best = (key, i, late) => {
    const t = table[key], liking = t.in[places[i].name] ?? .3; let good = null; if (!(places[i].name in t.in) && (places[i].known || places[i].marks)) return null; const on = ON.indexOf(t.on)
    for (const s of spots[i]) {
      if (s.e < (t.on === 'water' ? 5 : t.room * .8 + 4) || s.way < t.room * .55 + 3) continue; let close = false; for (const o of out) if (o.region !== 'whorl' && Math.hypot(o.at[0] - s.x, o.at[1] - s.z) < APART + .5) { close = true; break } if (close) continue
      let sky = 0, fresh = 0, near = 0; if (late) { for (let e = 0; e < sight.n; e++) if (NOTICED * t.high > s.from[e] && Math.hypot(eyes[e][0] - s.x, eyes[e][1] - s.z) > 62) near++ } else { for (let e = 0; e < ways; e++) if (NOTICED * t.high > s.from[e] && t.high > s.sky[e]) sky++; for (let o = 0; o < open.length; o++) if (seen[o] < 2 && NOTICED * t.high > s.from[ways + o]) fresh += seen[o] ? .5 : 1; sky /= Math.max(1, ways); fresh /= Math.max(1, open.length) } near /= Math.max(1, sight.n)
      const score = late ? -6 * near + .5 * s.suits[on] + .5 * liking : sky + .9 * fresh + .45 * s.suits[on] + .55 * liking + .25 * luck[key]; if (!good || score > good.score) good = { key, i, score, sky, near, s }
    }
    return good
  }
  const settle = g => { const t = table[g.key], p = places[g.i], at = [g.s.x, g.s.z], next = path.reduce((a, b) => far(b, at) < far(a, at) ? b : a), look = t.faces === 'shell' ? places[heart].at.map((v, k) => v - at[k]) : t.faces === 'sea' ? p.out : t.faces === 'across' ? [wind[1], -wind[0]] : next.map((v, k) => v - at[k]); left.delete(g.key); put(g.key, g.i, ...at, degrees(look), { seen: Math.round(100 * g.sky) / 100, on: t.on, ...g.late && { late: true, near: Math.round(100 * g.near) / 100, seen: undefined } }) }
  const pick = (keys, regions, late = false, ok = () => true) => { let good = null; for (const i of regions) for (const key of keys) { if (!ok(key, i)) continue; const g = best(key, i, late); if (g && (!good || g.score > good.score)) good = g } if (good) { good.late = late; settle(good) } return good }
  if (wanted) { for (const key of wanted) if (left.has(key)) pick([key], places.keys()); return { list: out, seen } }
  // A region without anything tall gets something first, the largest ones before the small ones.
  const free = places.map((p, i) => i).filter(i => spots[i].length), lone = free.filter(i => !out.some(o => o.region === places[i].key)).sort((a, b) => places[b].area - places[a].area), suit = (k, i) => (table[k].in[places[i].name] ?? .3) + .5 * luck[k]
  for (const i of lone) if (main().length < many || many > 8) { const keys = [...left].filter(k => table[k].high >= 15 && (places[i].name in table[k].in || !places[i].known)).sort((a, b) => suit(b, i) - suit(a, i)).slice(0, 3); if (!keys.length || !pick(keys, [i])) pick([...left].filter(k => !table[k].late), [i]) }
  // Beside the tallest one of its region, everything else stays clearly lower. Before they come, two are hidden, as long as there are quiet spots left.
  const already = main().filter(o => table[o.key].late).length, kept = Math.max(0, many > 8 ? 2 - already : Math.min(2 - already, many - main().length))
  for (let k = 0; k < kept; k++) if (!pick([...left].filter(q => table[q].late || table[q].on === 'glade'), free, true, (key, i) => table[key].high < .85 * tallest(i)) && !pick([...left].filter(q => table[q].high < 18), free, true, (key, i) => table[key].high < .97 * tallest(i))) break
  for (let k = 0; k < 14 && main().length < many; k++) { const keys = [...left].filter(q => !table[q].late).sort((a, b) => luck[b] - luck[a]).slice(0, 7); if (!pick(keys, free, false, (key, i) => table[key].high < .85 * tallest(i) && out.filter(o => o.region === places[i].key && !o.with).length < 3)) break }
  // On a small island all good spots are taken soon. Then every other one that is far enough from the rest will do.
  for (let k = 0; k < 6 && many > 9 && main().length < 10; k++) { for (const i of free) { spots[i] = every[i].filter(s => out.every(o => o.region === 'whorl' || Math.hypot(o.at[0] - s.x, o.at[1] - s.z) > APART + .5)).sort((a, b) => b.e - a.e).slice(0, 8); for (const s of spots[i]) if (!s.from) Object.assign(s, sight.look(s.x, s.z)) } if (!pick([...left].filter(q => !table[q].late), free, false, (key, i) => table[key].high < .97 * tallest(i))) break }
  return { list: out, seen }
}
// From the measures of a region to those of the world: u meters along the coast, v meters towards the sea.
const placeOf = ({ at: [x, z], out: [a, b], size }) => (u, v) => [x + size * (u * b + v * a), z + size * (-u * a + v * b)]
const localOf = ({ at: [x, z], out: [a, b], size }) => (X, Z) => { const dx = (X - x) / size, dz = (Z - z) / size; return [dx * b - dz * a, dx * a + dz * b] }
// #endregion

// ---------------------------------------------------------------- how high it is, about

// #region relief
// The ledges of a shell: how high it is at a point, or null beside it. The same spiral as in whorl.js, for a shell of any width, with any number of turns, that winds to either side.
export function ledges({ at: [ax, az], wide, high, turns, hand, lean, towards, from }) {
  const foot = FOOT * wide, tilt = Math.tan(lean / 360 * TAU), [lx, lz] = polar(towards / 360 * TAU, tilt), whole = 1 - SHRINK ** turns, outer = t => wide / 2 * SHRINK ** Math.max(t, 0), ledge = t => t >= turns ? high : foot + (high - foot) * (1 - SHRINK ** Math.max(t, 0)) / whole
  return (X, Z) => { const x = X - ax, z = Z - az; if (x * x + z * z > wide * wide * .36) return null; for (let k = Math.floor(turns); k >= 0; k--) { let t = k + .5, r = 0; for (let n = 0; n < 3; n++) { const y = ledge(t) - foot, dx = x - lx * y, dz = z - lz * y; let a = hand * (Math.atan2(dx, dz) / TAU - from / 360); a -= Math.floor(a); t = k + a; r = Math.sqrt(dx * dx + dz * dz) } if (r <= outer(t) - 1.2 * SHRINK ** (t * .5)) return ledge(t) } return null }
}
// The land as somebody would draw it who has seen it from a ship: every region about as high as it says, softly joined, a beach where it is low and a cliff where it is high.
function reliefOf(places, shore, heart, seed, measure, [ax, az], who = null, near = null) {
  const local = places.map(localOf), up = ledges(heart), n = places.length, d = new Float64Array(n), rise = places.map(p => p.rise), lived = new Uint8Array(256); for (const p of places) lived[p.part] = 1
  return (x, z) => {
    const e = shore.at(x, z); if (e < -9) return Math.max(-9, e * .3); const s = up(x, z); if (s !== null) return s; const at = who && cellOf(x, z), mask = who && who[at] || -1; if (near && !lived[near[at]]) { let i = 0; while (i < n - 1 && !(mask >> i & 1)) i++; const { wild } = places[i]; return e < 0 ? e * .3 : wild < .5 ? 1.6 * soft(0, 9, e) : (2 + 3 * wild) * soft(-1, 5, e) + .8 * wavy(x, z, 7, seed) }          // a bar of sand, or a rock
    const wx = x + 15 * wavy(x, z, 46, seed + 42), wz = z + 15 * wavy(x, z, 46, seed + 44); let least = 1e9
    for (let i = 0; i < n; i++) { if (!(mask >> i & 1)) { d[i] = 1e9; continue } const q = d[i] = measure(i, wx, wz); if (q < least) least = q } let w = 0, y = 0; for (let i = 0; i < n; i++) { const k = 1 - (d[i] - least) / 16; if (k <= 0) continue; const [u, v] = local[i](x, z); w += k * k; y += k * k * rise[i](u, v, x * ax + z * az, x * az - z * ax) } y /= w
    return e < 0 ? e * .3 : lerp(Math.min(y, .2), y, soft(0, y > 7 ? 6 : 20, e))
  }
}
// #endregion

// ---------------------------------------------------------------- why

// #region why
// What a place gives, as half a sentence that is true. own: this number, from 0 to 1. up: the region wants much of it. top: no other place of the island has clearly as much of it (or as little, if this is what is wanted).
const parts = (v, of = 'the drift') => v > .975 ? `nearly all of ${of}` : `${Math.round(100 * v)} percent of the full drift`, MARGIN = { lee: .035, near: 3, high: 6, coast: .06, calm: .06, wet: .04 }
// From how much on is it a reason that there is much of something, and up to how much that there is little of it?
const ENOUGH = { lee: [.3, .3], near: [.4, .55], coast: [.25, .4], calm: [.4, .5], high: [.5, .5], wet: [.35, .45] }
// Such a reason says what has been measured, and no more: a place that gets much of the drift need not lie right behind the shell. said: the first half of the sentence.
const GIVES = {
  lee: (own, up, top, said) => up ? top ? 'more of it comes down here than anywhere else' : `${parts(own, said.endsWith('the drift') ? 'it' : 'the drift')} comes down here` : own < .04 ? 'the wind comes from this side' : top ? 'less of it falls here than anywhere else' : `only ${parts(own)} falls here`,
  near: (own, up, top) => up ? top ? 'no other place is as near to the shell' : own > .8 ? 'this place touches the foot of the shell' : 'the shell is not far from here' : top ? 'no other place is as far from the shell' : 'the shell stands some way off, so one sees all of it',
  coast: (own, up) => up ? own > .6 ? 'the sea is on nearly all sides' : own > .3 ? 'much of its edge is shore' : 'a part of its edge is shore' : own < .1 ? 'the sea is nowhere near' : 'little of its edge is shore',
  calm: (own, up) => up ? own > .95 ? 'the island keeps the wind away from this shore' : own > .5 ? 'the wind has only a short way over the water to this shore' : 'no other shore is much calmer' : own < .4 ? 'the waves come from far away to this shore' : 'the sea is seldom quiet here',
  high: (own, up, top) => up ? top ? 'this is the highest side of the island' : 'the land is high on this side' : top ? 'this is the lowest side of the island' : 'the land is low on this side',
  wet: (own, up, top) => up ? top ? 'nowhere else does so much water gather' : 'water gathers here' : 'it stays dry here',
}
// And why a region wants that. Whoever adds a region can say it as well: because: { lee: 'It lives on the drift' }.
const BECAUSE = {
  landing: { calm: 'A boat needs calm water', coast: 'Whoever arrives comes over the sea', high: 'A beach needs low land', near: 'One should see the shell from its foot to its top when one arrives' },
  fen: { lee: 'Everything in the fen lives on the drift', wet: 'A fen needs water that stays', high: 'A fen needs low ground', calm: 'Reeds need quiet water' },
  forest: { lee: 'The forest lives on the drift', coast: 'Old trees do not like salt', near: 'The oldest trees began at the foot of the shell' },
  terraces: { near: 'The steps are fed by the spring of the shell', high: 'Water needs a height from which it can run over steps', lee: 'What grows on the steps falls from the sky' },
  throat: { coast: 'The sea has cut this gorge', high: 'A gorge needs high land', near: 'The spring has to come here before it falls', calm: 'Only strong waves cut rock' },
  yard: { lee: 'Where the drift falls, everything is overgrown within a year, so they built where it does not', near: 'Their pipe leads to the shell', high: 'A mast wants height' },
  moor: { lee: 'Where nothing falls, nothing grows high', high: 'The moor wants the wind', coast: 'The moor ends at a cliff', near: 'One needs a long view here' },
  sands: { lee: 'Dunes stay bare where nothing falls', high: 'Sand gathers on low land', coast: 'The sea has brought the sand', near: 'The dunes begin where the shell no longer breaks the wind' },
}
const WANTED = { lee: ['It wants as little of the drift as possible', 'It wants much of the drift'], near: ['It wants to be far from the shell', 'It wants to be near the shell'], coast: ['It does not want the sea beside it', 'It wants the sea beside it'], calm: ['It wants a wild shore', 'It wants a calm shore'], high: ['It wants low land', 'It wants high land'], wet: ['It wants dry ground', 'It wants water'] }
// Which wants have decided? Those that this place fulfills better than the other places of the island would, on average. The strongest one makes the sentence.
const weighed = (region, facts) => { const all = FACTS.map(k => [k, wishOf(region, { ...facts, [k]: 1 }) - wishOf(region, { ...facts, [k]: 0 })]), much = most(all.map(([, v]) => Math.abs(v))); return much > .02 ? Object.fromEntries(all.map(([k, v]) => [k, v / much]).filter(([, v]) => Math.abs(v) > .1)) : {} }
function reasonsFor(region, i, facts, more) {
  // A lambda is asked what it makes of every fact, with the others left as they are here. So its reasons are told like those of a table.
  const { name } = region, own = typeof region.wants === 'function', list = [], wants = own ? weighed(region, facts[i]) : region.wants
  { const all = sum(Object.values(wants).map(Math.abs)) || 1; for (const k in wants) { const others = facts.filter((_, j) => j !== i).map(f => f[k]), up = wants[k] > 0, top = others.length > 0 && facts.every((f, j) => j === i || (up ? facts[i].raw[k] > f.raw[k] + MARGIN[k] : facts[i].raw[k] < f.raw[k] - MARGIN[k])), gain = 2 * wants[k] * (facts[i][k] - (others.length ? mean(others) : .5)) / all; if (Math.abs(wants[k]) > .05 && (up ? facts[i][k] >= ENOUGH[k][0] : facts[i][k] <= ENOUGH[k][1])) list.push({ fact: k, wants: wants[k], has: Math.round(100 * facts[i][k]) / 100, gain: Math.round(100 * gain) / 100, says: (said => `${said}, and ${GIVES[k](facts[i][k], up, top, said)}.`)((region.because ?? BECAUSE[name] ?? {})[k] ?? WANTED[k][wants[k] > 0 ? 1 : 0]) }) } }
  if (own) list.push({ fact: 'lambda', gain: list.length ? -1 : .2, says: `Its own rule gives this place ${wishOf(region, facts[i]).toFixed(2)}, and the others ${facts.length > 1 ? mean(facts.filter((_, j) => j !== i).map(f => wishOf(region, f))).toFixed(2) : 'nothing'} on average.` })
  return [...list.sort((a, b) => b.gain - a.gain), ...more]
}
// #endregion

// ---------------------------------------------------------------- the first island

// #region first
// The island that we made by hand, as a shape of its own: eight slots around the shell, with their names and sizes, the high land in the north, and its coast. Number 1 of the usual layout has this shape. Which region lies in which slot is not written here: the rules, the wants and the wind of that island lead to the arrangement that we had chosen (checks/layout.mjs).
const FIRST = {
  spots: [[10, 165], [115, 120], [150, 5], [95, -115], [0, -140], [-115, -110], [-155, 0], [-100, 125]], radii: [55, 58, 72, 56, 45, 58, 62, 58], slots: ['south', 'southeast', 'east', 'northeast', 'north', 'northwest', 'west', 'southwest'], shell: [0, 0], wide: 59,
  heart: { at: [0, 0], wide: 100, high: 84, turns: 3.5, hand: 1, lean: 7.5, towards: 45, broken: 'lip', from: 215 }, wind: [.977, .212], hollow: [-2, -77], order: ['landing', 'fen', 'forest', 'terraces', 'throat', 'yard', 'moor', 'sands'],
}
// How far from the middle does this land end, in every direction? [degrees, how wide, how far]: capes, and bays below zero. The same numbers as in atlas.js.
const COAST = 199, CAPES = [[341, 8, -26], [3, 9, 17], [22, 7, 9], [46, 16, 12], [96, 7, 8], [118, 8, -14], [160, 9, 8], [206, 8, -20], [240, 11, 9], [268, 12, 11], [300, 7, -12]]
const firstCoast = seed => {
  const n = 720, table = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), d = i / 2; let r = COAST + 12 * wavy(s * 1.7, c * 1.7, 1, seed + 40) + 7 * wavy(s * 4.4, c * 4.4, 1, seed + 41); for (const [at, wide, by] of CAPES) { const q = ((d - at) % 360 + 540) % 360 - 180; r += by * Math.exp(-(q / wide) * (q / wide)) } table[i] = r }
  return (x, z) => { const a = Math.atan2(x, z) / TAU * n, q = a < 0 ? a + n : a, i = Math.min(n - 1, Math.floor(q)); return lerp(table[i], table[i + 1], q - i) + 2.6 * wavy(x, z, 9, seed + 46) - Math.sqrt(x * x + z * z) }
}
const first = asks('isles.first', {}, how => ({ name: 'round', slots: [9, 9], shell: [100, 100], how, first: true, make: c => {
  const { spots, radii, shell, wide } = FIRST; if (c.n !== spots.length) return round().make(c)          // whoever changes the rules so that there are more or fewer regions gets a round island like all others
  const next = i => (i + 1) % spots.length; return { name: 'round', style: 'made by hand', first: true, wind: FIRST.wind, rise: [0, -1], fixed: { spots: spots.map(p => [...p]), radii: [...radii], shell: [...shell], links: [...spots.map((_, i) => [i, next(i), 1]), ...spots.map((_, i) => ['s', i, 1])], wide, land: firstCoast(c.seed) } }
} }))
SHAPES.first = first
// #endregion

// ---------------------------------------------------------------- from the grammar to an island

// #region compiled
// Every island is one on which somebody can walk (island.js), and there is one shell that has been built: 100 meters wide, and its ledge winds around it three and a half times, to the left. Whoever wants another one on the map says .heart(isles.shell({ … })).
export const USUAL_SHELL = shell({ wide: 100, turns: 3.5, hand: 'left', lean: 7.5, broken: 'lip' })
// One number, one island. Everything above comes together here: choose a shape and a heart, replace the names, lay the slots, ask what they offer, let the judge arrange the regions, and lay the slots again, because now their sizes are known.
// Some islands of the same number are made in this way, and the best one stays. Only this one gets a shore, ways, landmarks and reasons.
const TASTE = .2, STAYS = .2, STRIDES = { turn: .6180, where: .7549, size: .5698, wide: .3247, turns: .4302, hand: .6180, towards: .7320, lean: .2360, wind: .3820, n: .4142, rise: .2087 }
function compiled(s, seed, { wind: given = s.wind, tell = false } = {}) {
  if (!Number.isInteger(seed)) fail('E645', `.at() takes a whole number, not ${typeof seed === 'number' ? seed : `a ${kindOf(seed)}`}`, 'Every whole number is an island: .at(7).')
  const own = shapeFor(s, seed), { shape, nth } = own, u = (name, lo = 0, hi = 1) => { const v = hash(`${shape.name} ${name}`) / 4294967296 + nth * (STRIDES[name] ?? .6180); return lerp(lo, hi, v - Math.floor(v)) }, luck = random(`heart ${seed}`)
  const heart = shape.first && s.heart === null ? { ...FIRST.heart } : heartOf(s.heart ?? USUAL_SHELL, { u, rng: luck, seed }, shape.shell), foot = heart.wide / 2 + 9, steps = [], regions = Object.values(s.regions), laws = lawsOf(s), score = s.score ?? usualScore
  // Some regions have been built into number 1 only, so they come nowhere else. And a ring and a spiral have no ground at the foot of their shell, so nobody can live there.
  const never = regions.filter(r => r.only && !shape.first || r.foot && (shape.name === 'ring' || shape.name === 'spiral')).map(r => r.name), kinds = sum(regions.filter(r => !never.includes(r.name)).map(r => s.often[r.name] ?? s.often['*'] ?? 1))
  // How many regions? As many as suit the shape. If there are not so many kinds, some islands do without one or two of them, so that not every island has all of them.
  const [few, many] = shape.first ? shape.slots : [Math.min(shape.slots[0], kinds - 2), Math.min(shape.slots[1] + 1, kinds)], n = Math.min(9, Math.round(lerp(few - .49, many + .49, u('n'))))
  const attempt = k => {
    // What it is made of hangs on the number alone, so a new wind moves the same regions to other places. (For number 1, all of them are there anyway.)
    const rng = random(`layout ${seed} ${k}`), tree = derived(s, { seed: `${seed} ${shape.first ? k : 0}`, n, shape: shape.name, u, never }), names = tree.leaves.map(q => q.name), inSlots = names.map((_, i) => i).filter(i => !s.regions[names[i]].foot), who = inSlots.map(i => s.regions[names[i]]); if (!who.length) fail('E644', 'these rules leave no region that could have a slot of its own', 'Everything they give lies at the foot of the shell.')
    const form = shape.make({ n: who.length, u, rng, heart, seed }), more = grownBy(form.first ? null : random(`sizes ${seed} ${k}`), who), room = r => (r.room ?? r.radius) * more.get(r), groups = families(tree).map(g => ({ name: g.name, who: g.who.map(i => inSlots.indexOf(i)).filter(i => i >= 0) })).filter(g => g.who.length > 1), arrival = who.findIndex(r => r.name === 'landing')
    // First all slots are equally large. Then everybody gets the room that suits it, and the judge has another look.
    let m = laid(form, who.map(() => mean(who.map(room))), foot, null, u('turn')); const turn = m.turn, axis = form.axis === undefined ? null : form.axis / 360 * TAU - turn, wind = windFor(given, form, u, axis, m, heart), rise = riseFor(form, u, wind, axis), before = m
    // Every number has a taste of its own: it likes some places for some regions a little more than others would, so that two islands of the same shape do not end up in the same order.
    const luck_ = random(`taste ${seed} ${k}`), taste = form.first ? null : who.map(() => who.map(() => TASTE * luck_(-1, 1)))
    const judge = (m, starts, old) => { const fed = fedBy({ at: m.shell, wide: heart.wide }, wind), land = landOf(m, who.map(() => .86)), facts = m.spots.map((_, i) => factsOf(m, i, { land, fed, wind, rise, heart })); return { m, fed, facts, ...arranged({ who, slots: facts, links: m.links, m, groups, laws, score, arrival, rng, taste, starts, old }) } }
    let now = judge(m, 8, null), tried = now.tried; const path = now.path
    if (!form.fixed) for (let q = 0; q < 2; q++) { m = laid(form, now.in.map(a => room(who[a])), foot, turn, 0); const next = judge(m, 0, now.in), same = next.in.every((v, i) => v === now.in[i]); tried += next.tried; path.push(...next.path.slice(1)); now = next; if (same) break }
    return { k, tree, who, more, names, form, wind, rise, foot, turn, before, ...now, tried, path, total: now.score + .45 * Math.min(1, now.m.s / .95) }
  }
  // When somebody has given a wind, the island rather keeps the land that it has with its own one, and only its regions look for other places. So one sees what the wind does. Another land has to be better by STAYS.
  const stays = given === null || given === undefined || shape.first ? -1 : ownTry(s, seed), all = Array.from({ length: s.tries }, (_, k) => attempt(k)); for (const one of all) if (one.k === stays) one.total += STAYS
  all.sort((a, b) => b.total - a.total); let plan = null, k = 0; for (const one of all) { const made = finished(s, seed, one, { heart: { ...heart }, u, laws }); if (!plan || made.faults.length < plan.faults.length) { plan = made; k = one.k } if (!plan.faults.length) break }
  plan.judged = { k, tried: sum(all.map(q => q.tried)), islands: all.length, score: Math.round(1000 * all[0].total) / 1000, marks: Object.fromEntries(Object.entries(plan.marks).map(([k, v]) => [k, Math.round(100 * v) / 100])) }; return plan
}
// Which of its tries is the best one when the wind is its own?
const own_ = new WeakMap(), ownTry = (s, seed) => { const known = own_.get(s) ?? own_.set(s, new Map()).get(s); if (!known.has(seed)) known.set(seed, compiled(s, seed, { wind: null }).judged.k); return known.get(seed) }
// Every island has one region that is much larger than usual, and one that is smaller. The others differ by a tenth.
function grownBy(rng, who) { const large = rng ? rng.int(0, who.length - 1) : -1, small = rng ? (large + rng.int(1, Math.max(1, who.length - 1))) % who.length : -1, all = new Map(); who.forEach((r, i) => all.set(r, !rng ? 1 : i === large ? rng(1.22, 1.38) : i === small ? rng(.74, .82) : rng(.91, 1.08))); return all }
// Which shape does this number have? Without .shape() seven numbers have seven shapes, and number 1 is the island that was made by hand.
function shapeFor(s, seed) {
  if (s.shapes === null) { if (seed === 1) return { shape: first(), nth: 0 }; const { name, nth } = shapeOf(seed); return { shape: SHAPES[name](), nth } }
  if (s.shapes.length === 1) return { shape: s.shapes[0], nth: seed - 1 }
  const m = s.shapes.length, { name, nth } = shapeOf(seed, s.shapes.map((_, i) => i)); return { shape: s.shapes[name], nth: nth + (m < 3 ? 0 : 0) }
}
// Where does the wind go? If nobody has said where it comes from, every island has its own. Over a long island it blows across.
function windFor(given, form, u, axis, m, heart) {
  if (typeof given === 'function') given = given({ u, shape: form.name }); if (given !== null && given !== undefined) return polar((directionOf(given, '.wind()') + 180) / 360 * TAU); if (form.wind) return form.wind
  const a = u('wind'); if (axis !== null) return polar(axis + (a < .5 ? .25 : -.25) * TAU + ((a * 2) % 1 - .5) * .95)
  // If the drift only fell into the sea, nobody would live here. So only those winds count that carry nearly as much of it over land as the best one.
  const all = Array.from({ length: 24 }, (_, i) => { const d = polar((i + .5) / 24 * TAU), fed = fedBy({ at: m.shell, wide: heart.wide }, d); return { d, much: sum(m.spots.map(p => fed(...p))) } }), best = most(all.map(q => q.much)), good = all.filter(q => q.much > .72 * best); return good[Math.floor(a * good.length)].d
}
// Which side is the high one? The one where waves and wind arrive, give or take: there the sea has cut cliffs, and behind them the land falls slowly.
function riseFor(form, u, [wx, wz], axis) {
  if (form.rise) return form.rise; if (axis !== null) { const n = polar(axis + TAU / 4), k = n[0] * wx + n[1] * wz > 0 ? -1 : 1; return [n[0] * k, n[1] * k] }
  const a = u('rise', -75, 75) / 360 * TAU, c = Math.cos(a), d = Math.sin(a); return [-(wx * c + wz * d), -(wz * c - wx * d)]
}
// Who must not touch whom, and who should? Asked both ways.
const lawsOf = s => { const law = new Map(s.laws.map(([a, b, how]) => [[a, b].sort().join('|'), how])); return (a, b) => law.get([a, b].sort().join('|')) }
// #endregion

// #region finished
// The best arrangement becomes an island: shore, borders, necks, a round trip, a spring, landmarks, and reasons for all of it.
function finished(s, seed, one, { heart, u, laws }) {
  const { m, form, who, names, tree, wind, rise, fed, facts, foot } = one, faults = [], rng = random(`island ${seed} ${one.k}`), n = who.length, slotOf = m.spots.map((_, i) => one.in[i]), isFirst = !!form.first, share = slotOf.map((a, i) => who[a].name === 'landing' ? .8 : who[a].gorge ? .92 : random(`land ${seed} ${one.k} ${i}`)(.8, .95)), at = v => isFirst ? v : tenth(v); let land = landOf(m, share)
  const feet = names.filter(name => s.regions[name].foot).map(name => footOf(s.regions[name], m, heart, land, slotOf.map(a => who[a].name), isFirst)); if (!isFirst && feet.length) { m.extra = feet.filter(Boolean).map(f => [...f.p, 1.2 * f.radius + 6]); feet.forEach((f, i) => { if (!f) faults.push('no ground at the foot of the shell') }); land = landOf(m, share) }
  heart.at = m.shell.map(at); const isles = isFirst ? [] : islesOf(m, who, slotOf, facts, land, rng); let shore = shoreOf({ m, land, who, slotOf, seed, isles })
  // What the slots have joined, the waves must not part.
  if (!m.land) { const node = i => i === 's' ? m.shell : m.spots[i], home = i => shore.parts.of[cellOf(...node(i))], cut = m.links.filter(([i, j]) => home(i) !== home(j) || !home(i)); if (cut.length) shore = shoreOf({ m, land, who, slotOf, seed, isles, dams: cut.map(([i, j]) => [node(i), node(j)]) }) }
  // ---- Who lies where. The first number of a region that comes twice is left out. copy: the how many-th of its name, and record: what the large island wants to know about a region that is none of the ten usual ones (region.js).
  const seen = {}, keyOf = name => { seen[name] = (seen[name] ?? 0) + 1; return seen[name] > 1 ? `${name} ${seen[name]}` : name }, order = [...Object.keys(REGIONS), ...Object.keys(s.regions).filter(k => !(k in REGIONS))], places = []
  const place = (r, p, radius, more) => { const { name, wants, likes, foot: f, gorge, of, record = null, ...looks } = r, key = keyOf(name), copy = seen[name] - 1; places.push({ ...looks, key, name, known: name in REGIONS, ...record && { record, copy, rise: risen(record, { seed, i: copy, at: p.map(at), wind }) ?? looks.rise, ...record.marks && { marks: record.marks({ i: copy, luck: luckOf(key, seed) }) } }, at: p.map(at), radius: at(radius), size: at(radius) / r.radius, kind: gorge ? 'gorge' : f ? 'foot' : 'slot', ...more }) }
  slotOf.forEach((a, i) => place(who[a], m.spots[i], isFirst ? m.r[i] : m.r[i] * who[a].radius / (who[a].room ?? who[a].radius), { slot: i, ...isFirst && { side: FIRST.slots[i] } }))
  for (const f of feet) if (f) place(f.region, f.p, f.radius, {})
  places.push({ ...WHORL, key: 'whorl', name: 'whorl', known: true, at: heart.at, radius: at(heart.wide / 2), size: heart.wide / 100, kind: 'heart' }); places.sort((a, b) => orderOf_(order, a.name) - orderOf_(order, b.name)); const byKey = Object.fromEntries(places.map((p, i) => [p.key, i])), me = byKey.whorl
  // ---- Out: where the sea is. A region has a front and a back, and its front looks there, rather away from the shell than towards it.
  for (const p of places) {
    const away = unit([p.at[0] - heart.at[0], p.at[1] - heart.at[1]]); p.part = shore.parts.of[cellOf(...p.at)]; if (isFirst) { p.out = p.kind === 'heart' ? [0, 1] : unit(p.at); continue } if (p.kind !== 'slot' && p.kind !== 'gorge') { p.out = away; continue }
    let best = null; const calm = facts[p.slot].shores, way = Array.from({ length: 32 }, (_, k) => { const d = polar(k / 32 * TAU); let g = 6; while (g < 2.4 * p.radius && shore.at(p.at[0] + d[0] * g, p.at[1] + d[1] * g) > 0) g += 4; return { d, g } })
    way.forEach(({ d }, k) => { const g = (2 * way[k].g + way[(k + 31) % 32].g + way[(k + 1) % 32].g) / 4 / p.radius, quiet = calm.length ? most(calm.map(q => dot(q.to, d) > .85 ? q.calm : 0)) : 0, good = -g + (p.name === 'landing' ? .5 : .3) * dot(d, away) + (p.name === 'landing' ? .7 * quiet : 0); if (!best || good > best.good) best = { good, d, g: way[k].g } }); p.out = best.d; if (p.kind === 'gorge') Object.defineProperty(p, 'front', { value: best.g })
  }
  if (!isFirst) places[me].out = byKey.landing === undefined ? unit(wind) : unit([places[byKey.landing].at[0] - heart.at[0], places[byKey.landing].at[1] - heart.at[1]])
  // ---- Borders, necks, and the round trip.
  const measure = measuresOf(places), rough = territoryOf(places, shore.parts, seed, measure), owner = ownersOf(rough, shore.parts); if (!m.land) onePiece(owner, places, isles, shore.parts); const whose = m.land ? rough : agreed(rough, owner), near = nearestPart(shore.parts), area = new Uint32Array(places.length); for (let q = 0; q < ALL; q++) if (owner[q] !== 255) area[owner[q]]++
  places.forEach((p, i) => { p.area = area[i] * CELL * CELL; if (p.kind !== 'heart' && p.area < .42 * Math.PI * p.radius * p.radius) faults.push(`${p.key} has only ${p.area} square meters`) })
  const { necks, graph, reached } = necksOf(places, shore, owner, m, laws); if (!reached) faults.push('one cannot get everywhere')
  // What somebody has said about borders holds on the finished island, and not only among the plots.
  if (s.laws.length) for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) { const law = laws(places[i].name, places[j].name); if (law === undefined) continue; const meet = necks.some(e => (e.kind === 'land' || e.kind === 'neck') && [e.from, e.to].includes(places[i].key) && [e.from, e.to].includes(places[j].key)); if (meet !== law) faults.push(`${places[i].key} and ${places[j].key} ${law ? 'do not touch' : 'touch'}`) }
  if (!isFirst && who.length > 3) places.forEach((p, i) => { if (p.slot === undefined || necks.some(e => e.from === 'whorl' && e.to === p.key || e.to === 'whorl' && e.from === p.key)) return; const mates = necks.filter(e => e.from === p.key || e.to === p.key).map(e => places[byKey[e.from === p.key ? e.to : e.from]]); if (!mates.some(q => unlikeness(p, q) >= ALIKE || q.name === p.name || (s.often[q.name] ?? 1) > 1 || (s.often[p.name] ?? 1) > 1)) faults.push(`${p.key} has only neighbors that are like it`) })
  const start = byKey.landing ?? places.findIndex(p => p.kind === 'slot'), trip = tripOf(graph, start), lands = [...new Set(places.map(p => p.part))].map(h => places.map((p, i) => i).filter(i => places[i].part === h)).filter(l => l.length > 2)
  // One goes around so that the shell comes late, and the side that lives on it before the dry one.
  const late = trip.order.indexOf(me), wet = i => fed(...places[trip.order[i]].at); if (trip.order.length > 3 && (late * 2 < trip.order.length || late * 2 === trip.order.length && wet(1) < wet(trip.order.length - 1))) { trip.order = [trip.order[0], ...trip.order.slice(1).reverse()]; trip.walk = [trip.walk[0], ...trip.walk.slice(1).reverse()] }
  const loops = lands.length > 1 ? lands.map(l => tripOf(graph.map((g, i) => l.includes(i) ? new Map([...g].filter(([b]) => l.includes(b))) : new Map()), l.includes(start) ? start : l[0], l).order) : [trip.order]
  trip.points = pathOf(trip.walk, places, necks, 13, shore); places.forEach((p, i) => { const k = trip.order.indexOf(i), a = places[trip.order[(k + trip.order.length - 1) % trip.order.length]].at, b = places[trip.order[(k + 1) % trip.order.length]].at; p.flow = (b[0] - a[0]) * p.out[1] - (b[1] - a[1]) * p.out[0] >= 0 ? 1 : -1 })
  // ---- The shell looks at those who come: its ledge begins where one arrives from, and the lip has come down on the other side.
  if (!isFirst) { const k = trip.order.indexOf(me), before = places[trip.order[(k + trip.order.length - 1) % trip.order.length]] ?? places[start], dir = Math.atan2(before.at[0] - heart.at[0], before.at[1] - heart.at[1]) / TAU * 360; heart.from = Math.round((dir + 34 * heart.hand + 720) % 360) } heart.fallen = Math.round((heart.from + 107 * heart.hand + 360) % 360)
  { let wet = 0; const r = heart.wide / 2 + 13; for (let k = 0; k < 24; k++) { const [dx, dz] = polar(k / 24 * TAU, r); if (shore.at(heart.at[0] + dx, heart.at[1] + dz) < 0) wet++ } heart.stands = wet > 19 ? 'water' : wet > 3 ? 'shore' : 'land' }
  const reach = m.land ? null : around(owner), close = reach ? (x, z) => reach[cellOf(x, z)] || -1 : () => -1, high = m.land ? reliefOf(places, shore, heart, seed, measure, wind) : reliefOf(places, shore, heart, seed, measure, wind, reach, near), region = (x, z) => shore.at(x, z) < 0 ? 'sea' : places[whose(x, z)].key
  const plan = { kind: 'island plan', seed, shape: form.name, style: form.style, wind: [...wind], from: tenth(compass(degrees([-wind[0], -wind[1]]))) % 360, shell: heart, places, necks, isles, faults, marks: one.marks, reach: HALF }
  const edge = m.land ? m.land : (x, z) => shore.at(x, z) + 2 * wavy(x, z, 9, seed + 46)
  hidden(plan, { edge, high, fed: (x, z) => fed(x, z), region: (x, z) => edge(x, z) < 0 ? 'sea' : places[whose(x, z)].key, nearest: (x, z) => places[whose(x, z)].key, part: (x, z) => near[cellOf(x, z)], close, rises: rise, table: shore, owner, trip, steps: () => stepsOf(one, plan), tree: tree.root })
  plan.loop = trip.order.map(i => places[i].key); plan.loops = loops.map(l => l.map(i => places[i].key)); plan.way = trip.points.map(p => p.map(tenth))
  plan.spring = springOf(places, necks, heart, shore, me); plan.start = startOf(places[start], heart, shore, facts, isFirst); if (!isFirst && shore.at(...plan.start.at) < 3) faults.push('one arrives in the water')
  // ---- Landmarks.
  const sees = tops(places, high, whose, shore), eyes = trip.points.filter(p => far(p, heart.at) > heart.wide / 2 + 8 && shore.at(...p) > 0).filter((_, i) => i % 2 === 0), ways = eyes.length, open = []; for (let j = 2; j < SIDE; j += 7) for (let i = 2 + (j % 4); i < SIDE; i += 7) { const q = j * SIDE + i; if (!shore.parts.of[q]) continue; const p = places[owner[q]]; if (p.hides < 4 && p.kind !== 'heart' && p.kind !== 'gorge') open.push(spot(q)) }
  if (isFirst && s.landmarks === usualMarks) plan.wonders = homeWonders(places)
  else if (s.landmarks(u).only?.length === 0) plan.wonders = []
  else { const all = [...eyes, ...open].slice(0, EYES), sight = sightOf(high, sees, all), { list } = standing({ places, shell: heart, mouth: [plan.spring.line[1][0] - heart.at[0], plan.spring.line[1][1] - heart.at[1]], trip, shore, owner, sight, eyes: all, ways, open: all.slice(ways), how: s.landmarks(u), rng: random(`landmarks ${seed}`), wind }); plan.wonders = list }
  // ---- Reasons.
  for (const p of places) if (p.slot !== undefined) facts[p.slot].raw = { ...facts[p.slot], lee: mean([[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].map(([a, b]) => fed(p.at[0] + a * p.radius, p.at[1] + b * p.radius))), near: p.radius - far(p.at, heart.at), high: dot(p.at, rise) }
  const word = k => places[byKey[k]].title, groups = families(tree), told = Object.fromEntries(who.map((r, a) => [a, []]))
  for (const p of places) { if (p.kind === 'heart') continue; const i = p.slot, a = i === undefined ? null : one.in[i], mine = names.map((q, k) => k).filter(k => names[k] === p.name), group = groups.find(g => g.who.some(k => mine.includes(k))), mates = group ? group.who.map(k => names[k]).filter(q => q !== p.name && necks.some(e => e.kind === 'land' && [e.from, e.to].includes(p.key) && [e.from, e.to].includes(q))) : [], friend = necks.filter(e => e.kind === 'land' && (e.from === p.key || e.to === p.key)).map(e => e.from === p.key ? e.to : e.from).filter(q => (s.regions[p.name].likes[places[byKey[q]].name] ?? 0) > .25)
    const more = [...mates.length ? [{ fact: 'together', gain: .1, says: `It comes from '${group.name}' like ${worded(mates.map(q => word(q)))}, and what comes from one name lies side by side.` }] : [], ...friend.length ? [{ fact: 'likes', gain: .05, says: `It likes to lie beside ${worded(friend.map(word))}, and here it does.` }] : []]
    p.reasons = a === null ? footReasons(p, places, s) : reasonsFor(who[a], i, facts, more); if (a !== null) p.facts = Object.fromEntries(FACTS.map(k => [k, Math.round(100 * facts[i][k]) / 100])); if (!p.reasons.length) p.reasons.push({ fact: 'all', gain: 0, says: 'This is not what it wants most, but if it changed places with somebody else, all of them together would be worse off.' }); p.why = p.reasons[0].says }
  places[me].why = heart.why = HEART[heart.stands](heart, form); plan.says = saysOf(plan, form); explained(plan, places, byKey, eyes.length)
  plan.why = what => whyOf(plan, what); return plan
}
// Whoever lies at the foot of the shell looks for the side of its friends, and for a gap between the slots. Where there is not enough land, it brings some.
function footOf(r, m, heart, land, there, isFirst) {
  if (isFirst) return { region: r, p: FIRST.hollow, radius: r.radius }; const radius = r.radius * (.82 + .2 * heart.wide / 100), away = heart.wide / 2 + 1.12 * radius, home = m.parts?.[m.links.find(([a, b]) => a === 's' || b === 's')?.find(q => q !== 's') ?? 0] ?? 0; let best = null
  for (let q = 0; q < 32; q++) {
    const d = polar(q / 32 * TAU), p = [m.shell[0] + d[0] * away, m.shell[1] + d[1] * away]; if (most(p.map(Math.abs)) > WALL - 1.3 * radius) continue; let crowd = -99, free = true, good = 0
    m.spots.forEach((c, i) => { const over = m.r[i] - far(c, p); if ((m.parts?.[i] ?? 0) === home) crowd = Math.max(crowd, over); else if (over > -1.3 * radius - STRAIT) free = false; good += (r.likes[there[i]] ?? (there[i] === 'landing' ? -.6 : 0)) * soft(170, 60, far(c, p)) })
    if (!free) continue; good -= .03 * Math.max(0, crowd + 4) + (land(...p) < 12 ? .3 : 0); if (!best || good > best.good) best = { good, p, region: r, radius }
  }
  return best
}
// Functions and tables that are not part of the data: they are there, but JSON.stringify does not write them down.
const hidden = (plan, all) => { for (const [name, v] of Object.entries(all)) Object.defineProperty(plan, name, name === 'steps' ? { enumerable: false, configurable: true, get() { const value = v(); Object.defineProperty(plan, 'steps', { value, enumerable: false }); return value } } : { value: v, enumerable: false, writable: true }) }
const orderOf_ = (order, name) => name === 'whorl' ? order.indexOf('hollow') + .5 : order.indexOf(name)
// The way of the round trip as points, about so many meters apart: from the middle of a region over the place where one goes over to the middle of the next one. Its corners are worn off, it keeps some meters away from the shore, and over the water it goes straight.
function pathOf(walk, places, necks, step, shore) {
  const line = [], out = [], fix = []; walk.forEach((a, k) => { const b = walk[(k + 1) % walk.length], p = places[a], q = places[b]; line.push([...p.at, 0]); if (a === b) return; const e = necks.find(e => e.from === p.key && e.to === q.key || e.to === p.key && e.from === q.key); if (e) { const over = e.kind === 'land' || e.kind === 'neck' ? 0 : 1, [c, d] = e.from === p.key ? e.line : [e.line[1], e.line[0]]; if (over) line.push([...c, 1], [...d, 2]); else line.push([...c, 0]) } }); if (line.length < 2) return line.map(p => p.slice(0, 2)); line.push(line[0])
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], d = far(a, b), n = Math.max(1, Math.round(d / step * 2)), over = a[2] === 1 && b[2] === 2; for (let k = 0; k < n; k++) { out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); fix.push(over || k === 0 && a[2] > 0) } }
  const n = out.length; for (let k = 0; k < 24; k++) for (let i = 0; i < n; i++) { if (fix[i]) continue; const p = out[i], a = out[(i + n - 1) % n], b = out[(i + 1) % n]; p[0] += .5 * ((a[0] + b[0]) / 2 - p[0]); p[1] += .5 * ((a[1] + b[1]) / 2 - p[1]); const e = shore.at(p[0], p[1]); if (e < 9) { const gx = shore.at(p[0] + 4, p[1]) - shore.at(p[0] - 4, p[1]), gz = shore.at(p[0], p[1] + 4) - shore.at(p[0], p[1] - 4), l = Math.sqrt(gx * gx + gz * gz) || 1; p[0] += gx / l * Math.min(2, 9 - e); p[1] += gz / l * Math.min(2, 9 - e) } }
  return out.filter((_, i) => i % 2 === 0)
}
// How high everything is that ends a view: the land, and what stands on it.
const tops = (places, high, whose, shore) => (x, z, y = high(x, z)) => shore.at(x, z) < 0 ? y : y + places[whose(x, z)].hides
// #endregion

// #region spring
// The spring comes out of the shell and looks for its way to the sea: never up, and rather through those that need it than over dunes. Of all ways down, the one that gives the most stays.
function springOf(places, necks, heart, shore, me) {
  const next = places.map(() => []), index = Object.fromEntries(places.map((p, i) => [p.key, i])); let best = null
  // Where does a region meet the sea? Rather in front than at its back.
  const mouthOf = p => { let near = null; for (let k = 0; k < 16; k++) { const d = polar(k / 16 * TAU); let g = 0; while (g < 2.6 * p.radius && shore.at(p.at[0] + d[0] * g, p.at[1] + d[1] * g) > 0) g += 5; const cost = g - .35 * p.radius * dot(d, p.out); if (g < 2.6 * p.radius && (!near || cost < near.cost)) near = { cost, at: [p.at[0] + d[0] * g, p.at[1] + d[1] * g] } } return near?.at }
  for (const e of necks) if (e.kind === 'land' || e.kind === 'neck') { const a = index[e.from], b = index[e.to]; next[a].push([b, e]); next[b].push([a, e]) }
  const go = (i, way, got) => {
    for (const [b, e] of next[i]) {
      const p = places[b]; if (b === me || way.some(q => q.p === p) || i !== me && p.tall > places[i].tall) continue; const own = got + (p.thirst ?? 0) - far(places[i].at, p.at) / 420, all = [...way, { p, e }], total = own + .5 * (p.facts?.wet ?? .5) - .02 * p.tall
      if (p.kind !== 'foot' && (!best || total > best.total)) { const out = mouthOf(p); if (out) best = { total, way: all, out } } if (all.length < 5) go(b, all, own)
    }
  }; go(me, [], 0)
  if (!best) { const d = polar((heart.from + 180) / 360 * TAU), r = heart.wide / 2; return { line: [r * .8, r + 6, r + 20].map(q => [heart.at[0] + d[0] * q, heart.at[1] + d[1] * q].map(tenth)), through: [], to: 'sea', why: 'The shell stands in the water, so its spring falls straight into the sea.' } }
  const first = best.way[0], d = unit([first.e.line[0][0] - heart.at[0], first.e.line[0][1] - heart.at[1]]), line = [.4, .56].map(q => heart.at.map((v, k) => v + d[k] * q * heart.wide)), end = best.way.at(-1).p, names = best.way.slice(0, -1).map(q => q.p.title)
  best.way.forEach(({ p, e }, k) => { const a = e.line[0], b = best.way[k + 1]?.e.line[0] ?? best.out; line.push(a, [0, 1].map(i => lerp(p.at[i], (a[i] + b[i]) / 2, .55))) }); line.push(best.out)
  return { line: line.map(p => p.map(tenth)), through: best.way.slice(0, -1).map(q => q.p.key), to: end.key, why: names.length ? `It runs through ${worded(names)}, never up, and reaches the sea in ${end.title}.` : `The best way down from the shell to the sea goes through ${end.title}.` }
}
// Where one arrives: at the calm shore of the first region, twenty meters from its middle, with the shell before one's eyes.
function startOf(p, heart, shore, facts, isFirst) {
  const put = placeOf(p); let v = 21; if (!isFirst) while (v > 0 && shore.at(...put(4, v)) < 7) v -= 2; const at = put(4, v); return { at: isFirst ? at : at.map(tenth), turn: tenth(degrees([heart.at[0] - at[0], heart.at[1] - at[1]])), why: p.slot !== undefined && facts[p.slot].calm > .9 ? 'The island keeps the wind away from this shore, so a boat can land here.' : 'Of all shores this one is the best for a boat.' }
}
// #endregion

// #region home
// On the first island everything large stands where we have put it, beside the region with which it was composed: [key, u, v, turn] in the measures of the region.
const HOME = {
  landing: [['hull', -2, -7.6, 180], ['ship', -37, -9, 60], ['harp', 57, 23, 213]], fen: [['village', -15, 6, 244], ['choir', 31, 19, 196]], forest: [['elders', 10, 30, 200], ['flower', 13, 17, 0]], terraces: [['garden', -4, -33, 40], ['sleeper', -8, 38, 0]],
  throat: [['two', -45, -13, -98], ['doors', -22, 28, 105], ['falls', -5, -31, -180]], hollow: [['pond', 0, 0, null], ['down', 15, -84 + 77, null]], whorl: [['whorl', 0, 0, null], ['mouth', 17.909232445455622, -20.205488922395535, null], ['eye', 6.628420443760033, -2.610565542741777, null]],
  yard: [['mast', ...(([a, b]) => [a * Math.cos(24.8 / 360 * TAU) - b * Math.sin(24.8 / 360 * TAU), a * Math.sin(24.8 / 360 * TAU) + b * Math.cos(24.8 / 360 * TAU)])([-8, 15]), 0], ['tank', -18, -37, 175], ['pacer', -6.8, 28.2, 138], ['dish', 23, -23, 189], ['crane', -42, .5, 0]],
  moor: [['needle', -5, 3, 0]], sands: [['ribs', -7, 6, -43], ['skull', 30, 26, 150], ['coiler', 18, -26, 0]],
}
const homeWonders = places => places.flatMap(p => (HOME[p.name] ?? []).map(([key, u, v, turn]) => { const world = turn === null, t = LANDMARKS[key]; return { key, title: t.title, region: p.key, at: world ? [p.at[0] + u, p.at[1] + v] : placeOf(p)(u, v), turn: world ? 0 : turn + Math.atan2(...p.out) / TAU * 360, high: t.high, room: t.room, home: true } }))
// #endregion

// ---------------------------------------------------------------- in words

// #region words
const wordFor = v => Object.keys(WORDS)[Math.round((((v % 360) + 360) % 360) / 45) % 8], NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], said = n => NUMBERS[n] ?? String(n)
const HEART = {
  land: () => 'It stands on dry land, and what it breathes out goes with the wind.', shore: () => 'It stands at the shore, so one sees it twice, once in the water.',
  water: () => 'It stands in the sea, so nobody comes to it by chance.',
}
// The island in one or two sentences, for a card or a menu.
function saysOf(plan, form) {
  const { shell, places } = plan, n = places.length - 1, towards = p => wordFor(degrees(p)), here = Math.hypot(...shell.at) < 32 ? 'in its middle' : `in its ${towards(shell.at)}`, regions = `${said(n)[0].toUpperCase()}${said(n).slice(1)} regions`
  const open = () => { const to = [0, 0]; for (let k = 0; k < 24; k++) { const [x, z] = polar(k / 24 * TAU); let sea = 0; for (let r = 20; r < 210; r += 10) if (plan.edge(x * r, z * r) < 0) sea++; to[0] += x * sea ** 4; to[1] += z * sea ** 4 } return towards(to) }
  const strait = () => { const part = Object.fromEntries(places.map(p => [p.key, p.part])), over = plan.necks.filter(e => part[e.from] !== part[e.to]).map(e => e.kind); return over.includes('shallow') ? 'is dry at low water' : over.length > 1 ? `one can cross at ${said(over.length)} places` : over[0] === 'boat' ? 'one crosses in a boat' : 'only one bridge crosses' }
  const line = { round: { bay: () => `${regions} around the shell, and a bay that reaches it from the ${open()}.`, flower: () => `${regions} around the shell, and between them the sea comes in, as between the leaves of a flower.`, oval: () => `${regions} on an oval island, and the shell ${here}.`, full: () => `${regions} on a round island, and the shell ${here}.` }[form.style], crescent: () => `An arc of ${said(n)} regions around a bay that looks to the ${open()}. The shell stands ${form.style === 'tip' ? 'at one of its tips' : 'at the end of the bay'}.`, ring: () => `${regions} in a ring, with ${form.style}. The shell stands in the lagoon.`, ridge: () => `A long back of land with ${said(n)} regions, and the shell ${form.style}.`, twins: () => `Two islands, and a strait between them that ${strait()}. The shell stands on the one in the ${towards(shell.at)}.`, scatter: () => `One large island with the shell, and ${said(new Set(places.map(p => p.part)).size - 1)} small ones, each with a region of its own.`, spiral: () => `An arm of land with ${said(n)} regions that begins at the shell and winds around it, ${form.style}, as the shell does itself.` }[form.name]
  // Which region has the most land? Said as a part that everybody can see.
  const most_ = places.filter(p => p.kind !== 'heart').reduce((a, b) => b.area > a.area ? b : a), part = most_.area / sum(places.map(p => p.area)), much = part > .3 ? 'A third' : part > .225 ? 'A quarter' : part > .18 ? 'A fifth' : null
  return form.first ? 'Nine regions around the shell. We have made this island by hand.' : `${line ? line() : `${regions}, and the shell ${here}.`}${much ? ` ${much} of the land belongs to ${most_.title}.` : ''}`
}
const AGAINST = v => `From ${Math.round(100 * v)} of 100 points of the way one sees it against the sky`
// Every neck and every landmark says why it is there.
function explained(plan, places, byKey) {
  const title = k => places[byKey[k]].title
  for (const e of plan.necks) { const [a, b] = [title(e.from), title(e.to)]; e.why = e.kind === 'land' ? `${a} and ${b} meet here for ${e.width} meters.` : e.kind === 'neck' ? `Only ${e.width} meters of land join ${a} and ${b}.` : e.why === 'first' ? `This is the shortest way over the water between ${a} and ${b}, ${e.long} meters.` : `It is a short cut: without it, one has to go around from ${a} to ${b}, and here it is ${e.long} meters.` }
  const nearest = o => { let best = null; for (const e of plan.necks) if (e.kind === 'land' || e.kind === 'neck') { const d = far(e.line[0], o.at); if (d < 46 && [e.from, e.to].includes(o.region) && (!best || d < best.d)) best = { d, e } } return best?.e }
  for (const o of plan.wonders) {
    const r = places[byKey[o.region]], t = LANDMARKS[o.key], gate = o.on === 'gate' ? nearest(o) : null
    o.why = o.home ? `We have put it there by hand, together with ${r.title}.` : o.key === 'whorl' ? plan.shell.why : o.with ? `It stands beside ${LANDMARKS[o.with].title}, and both have come with ${r.title}.` : o.own ? `It belongs to ${r.title}, and comes along with it.`
      : o.late ? `One finds it only from nearby: of all spots in ${r.title}, this is one that nobody looks at from the way.` : `${AGAINST(o.seen)}${gate ? `, and whoever goes from ${title(gate.from)} to ${title(gate.to)} passes it` : t.on === 'crest' ? `, because it stands on high ground in ${r.title}` : t.on === 'shore' ? `, and it stands near the water` : t.on === 'plain' ? `, and it needs much level ground, which ${r.title} has` : ''}.`
  }
}
// One sentence for whatever one asks about: a region, a landmark, 'shell', 'shape', or a point [x, z].
function whyOf(plan, what) {
  if (Array.isArray(what)) { const key = plan.region(...what); return key === 'sea' ? 'Here is the sea.' : plan.places.find(p => p.key === key).why }
  if (what === 'shell' || what === 'whorl') return plan.shell.why; if (what === 'shape') return plan.says; const found = plan.places.find(p => p.key === what) ?? plan.wonders.find(o => o.key === what); if (found) return found.why
  const all = [...plan.places.map(p => p.key), ...plan.wonders.map(o => o.key), 'shell', 'shape']; return fail('E646', `there is no '${what}' on island ${plan.seed}`, hint(what, all))
}
const footReasons = (p, places, s) => { const friends = places.filter(q => (s.regions[p.name].likes[q.name] ?? 0) > .2 && far(q.at, p.at) < p.radius + q.radius + 46); return [{ fact: 'foot', gain: 1, says: friends.length ? `It lies at the foot of the shell, on the side of ${worded(friends.map(q => q.title))}.` : 'It lies at the foot of the shell, where the ground is widest.' }] }
// #endregion

// #region steps
// How this island came to be, step by step, for whoever wants to watch: names are replaced, slots appear, regions change places, everybody gets room, land is joined, landmarks stand up. Each step says in a sentence what it has done.
function stepsOf(one, plan) {
  const { tree, who, before, m, path, form } = one, title = a => who[a].title ?? who[a].name, copy = l => l.map(p => p.map(tenth)), steps = [{ do: 'shape', shape: form.name, style: form.style, says: plan.says }, ...tree.steps.map(q => ({ ...q }))]
  steps.push({ do: 'slots', at: copy(before.spots), r: before.r.map(tenth), shell: before.shell.map(tenth), says: `The shape gives ${said(before.spots.length)} empty plots, for the moment all equally large.` }); let in_ = [...path[0]]
  steps.push({ do: 'lay', who: in_.map(a => who[a].name), says: 'Every region goes to any plot.' })
  for (const [i, j, gain] of path.slice(1)) { const a = in_[i], b = in_[j]; in_ = [...in_]; in_[i] = b; in_[j] = a; steps.push({ do: 'exchange', a: who[a].name, b: who[b].name, slots: [i, j], gain: Math.round(1000 * gain) / 1000, who: in_.map(q => who[q].name), says: `${title(a)} and ${title(b)} change places. Together all are better off by ${gain.toFixed(2)}.` }) }
  steps.push({ do: 'settle', at: copy(m.spots), r: m.r.map(tenth), shell: m.shell.map(tenth), who: one.in.map(a => who[a].name), says: 'No other exchange helps any more. Now every region gets as much room as it needs, and the plots move.' }, { do: 'shore', says: 'The land follows the plots, and the waves have been at its shore.' })
  for (const e of plan.necks) if (e.kind !== 'land') steps.push({ do: 'join', ...e, says: e.why }); for (const o of plan.wonders) if (o.key !== 'whorl' && !o.with) steps.push({ do: 'stand', key: o.key, title: o.title, at: o.at, region: o.region, says: `${o.title}: ${o.why}` }); return steps
}
// #endregion

// ---------------------------------------------------------------- the grammar

// #region layout
const named = Object.fromEntries(Object.entries(REGIONS).map(([name, r]) => [name, { name, ...r }]))
const usualMarks = u => ({ many: Math.round(u('marks', 9.6, 16.4)), only: null, without: [], table: LANDMARKS })
const USUAL = { first: 'island', table: RULES, regions: named, often: { '*': 1 }, laws: [], shapes: null, wind: null, heart: null, landmarks: usualMarks, tries: 6, score: null }
const shapeIn = v => typeof v === 'string' ? (SHAPES[v] ?? fail('E641', `there is no shape called '${v}'`, hint(v, [...NAMES, 'first'])))() : typeof v === 'function' ? yours(v) : v?.make ? v : fail('E641', `.shape() takes a shape, not a ${kindOf(v)}`, "Such as isles.crescent({ opens: 'south' }), 'ring', a list of them, or a lambda that gives the places as [x, z, radius].")
// A shape of your own: a lambda that gives a list of places, [x, z] or [x, z, radius], in meters. Whoever lies in such a place gets this radius, or its own if the place names none. What touches becomes one piece of land. The shell stands in the middle, unless the list comes as { slots, shell }. If all of it is too large for the square, it is made smaller as a whole.
const yours = lambda => ({ name: 'your own', slots: [6, 8], shell: [72, 100], how: {}, make: c => {
  const made = lambda(c), list = Array.isArray(made) ? made : made?.slots; if (!Array.isArray(list) || !list.length || !list.every(p => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite))) fail('E641', 'the lambda of .shape() gives no list of places', 'Each place is [x, z] or [x, z, radius], in meters from the middle: ({ n }) => Array.from({ length: n }, (_, i) => [60 * i - 180, 0]).')
  if (list.length < c.n) fail('E641', `the lambda of .shape() gives ${list.length === 1 ? 'one place' : `${list.length} places`}, and the rules give ${c.n} regions that want one`, 'Its brackets hold n: so many places are needed.')
  const given = list.slice(0, c.n).map(p => [p[0], p[1]]), shell = made.shell ?? [0, 0]; return { name: 'your own', style: 'your own', turn: 0, own: true, put(r, foot, tell = null, k = 1) { const spots = given.map(p => p.map(v => v * k)), at = shell.map(v => v * k), R = r.map((v, i) => k * (list[i][2] ?? v)), group = R.map((_, i) => i), join = (i, j) => { const a = group[i], b = group[j]; for (let k = 0; k < group.length; k++) if (group[k] === b) group[k] = a }, near = touching(spots, R, 1.12); near.forEach(([i, j]) => join(i, j)); const round_ = spots.map((p, i) => i).filter(i => far(p2(spots[i]), at) < R[i] + foot + 14); round_.slice(1).forEach(i => join(round_[0], i)); const ids = [...new Set(round_.length ? [group[round_[0]], ...group] : group)]; return { sizes: R, spots, shell: at, links: [...near, ...round_.map(i => ['s', i, 1])], parts: group.map(g => ids.indexOf(g)), ...!round_.length && { alone: true }, wide: foot + 8 } } }
} })
const p2 = p => p, listOf = v => [v].flat(), regionIn = (s, name, who) => s.regions[name] ?? fail('E642', `${who} speaks of '${name}', and there is no region of this name`, hint(name, Object.keys(s.regions)))
const kept = new WeakMap()          // the last islands of every layout, so that nobody has to wait twice
const grammar = api('layout', {
  start: () => USUAL,
  methods: {
    shape: (s, ...which) => ({ shapes: which.flat().map(shapeIn) }),
    wind: (s, from) => { if (from !== null && typeof from !== 'function') directionOf(from, '.wind()'); return { wind: from } },
    heart: (s, what) => what?.kind === 'shell' ? { heart: what } : fail('E641', `.heart() takes a shell, not a ${kindOf(what)}`, "Such as isles.shell({ turns: 4, hand: 'left' })."),
    // Rules: names are replaced by names. What is not named keeps the rule that it had.
    rules: (s, table) => { if (kindOf(table) !== 'object') fail('E642', `.rules() takes a table, not a ${kindOf(table)}`, "Such as .rules({ pair: ['thick', 'open'] })."); for (const name in table) if (name in s.regions) fail('E642', `.rules() has a rule for '${name}', and this is a region`, 'A region is where the replacing ends. Give the rule another name.'); return { table: { ...s.table, ...table } } },
    rule: (s, name, what) => { if (typeof name !== 'string') fail('E642', '.rule() takes a name and what it is made of', ".rule('thick', ['forest'])"); return { table: { ...s.table, [name]: what } } },
    wants: (s, name, wants) => { const r = regionIn(s, name, '.wants()'); if (typeof wants !== 'function') for (const k in wants) if (!FACTS.includes(k)) fail('E647', `.wants('${name}') speaks of '${k}', and no place knows that`, hint(k, FACTS)); else if (typeof wants[k] !== 'number' || Math.abs(wants[k]) > 1) fail('E647', `.wants('${name}', { ${k} }) is ${wants[k]}`, 'It goes from -1 (none of it) to 1 (much of it).'); return { regions: { ...s.regions, [name]: { ...r, wants: typeof wants === 'function' ? wants : { ...wants } } } } },
    borders: (s, a, b, how = false) => { regionIn(s, a, '.borders()'); regionIn(s, b, '.borders()'); if (typeof how !== 'boolean') fail('E647', `.borders('${a}', '${b}') takes true or false, not ${typeof how === 'string' ? `'${how}'` : `a ${kindOf(how)}`}`, 'false: they must not touch. true: they have to.'); return { laws: [...s.laws.filter(([p, q]) => !(p === a && q === b || p === b && q === a)), [a, b, how]] } },
    // region(…) of region.js, or a name and a table: .region('glass', { radius: 40, wants: { coast: 1 } }). A name that is there already is the same region with something changed.
    region: (s, what, how = {}) => {
      if (region.is(what)) { const r = what.plan; if (r.name in s.table) fail('E642', `.region() has a region called '${r.name}', and this is the name of a rule`, `Give it another name: region('${r.title}', '${r.name}land').`); return { regions: { ...s.regions, [r.name]: r }, often: r.name in REGIONS || r.name in s.often ? s.often : { ...s.often, [r.name]: MANY } } }
      if (typeof what !== 'string' || what in s.table) fail('E642', `.region() needs a region, or a name that is not taken${typeof what === 'string' ? `, and '${what}' is a rule` : ''}`, ".region(region('Glass Flats').radius(50)), or .region('glass', { radius: 50, wants: { near: 1 } })"); if (kindOf(how) !== 'object') fail('E142', `.region('${what}') takes a table, not a ${kindOf(how)}`, ".region('glass', { radius: 50, wants: { near: 1 } })")
      const old = s.regions[what]; return stateOf(grammar.from(s).region(region.said(old?.of ?? (what in REGIONS ? region.from(what) : region(what)), how)))
    },
    without: (s, ...names) => { for (const n of names) regionIn(s, n, '.without()'); return { regions: Object.fromEntries(Object.entries(s.regions).filter(([n]) => !names.includes(n))), table: s.table === RULES ? { ...RULES, ...without(names) } : s.table } },
    often: (s, a, b) => ({ often: typeof a === 'number' ? { ...s.often, '*': a } : (regionIn(s, a, '.often()'), { ...s.often, [a]: b }) }),
    landmarks: (s, many, { without = [] } = {}) => { const list = typeof many === 'number' ? null : listOf(many); for (const k of [...list ?? [], ...without]) if (!(k in LANDMARKS)) fail('E647', `.landmarks() knows nothing called '${k}'`, hint(k, Object.keys(LANDMARKS))); return { landmarks: () => ({ many: list ? list.length : many, only: list, without, table: LANDMARKS }) } },
    tries: (s, tries) => ({ tries: Math.max(1, Math.round(tries)) }),
    score: (s, score) => { if (typeof score !== 'function') fail('E647', `.score() takes a lambda, not a ${kindOf(score)}`, 'It gets five marks from 0 to 1: ({ wants, contrast, together, borders, view }) => wants + contrast.'); return { score } },
    // Take these from another layout: names of rules, or 'shape', 'wind', 'heart', 'wants', 'borders', 'landmarks'. Without a name: its land, with the rules of this one.
    cross: (s, other, ...names) => {
      const o = kindOf(other) === 'layout' ? stateOf(other) : fail('E648', `.cross() takes a layout, not a ${kindOf(other)}`, "Write a.cross(b, 'shape')."), take = {}, KNOWN = { shape: ['shapes'], wind: ['wind'], heart: ['heart'], wants: ['regions'], borders: ['laws'], landmarks: ['landmarks'], rules: ['table', 'first', 'often'] }
      for (const n of names.length ? names.flat() : ['shape', 'wind', 'heart']) if (KNOWN[n]) for (const k of KNOWN[n]) take[k] = o[k]; else if (n in o.table) take.table = { ...take.table ?? s.table, [n]: o.table[n] }; else fail('E648', `.cross() speaks of '${n}', and the other layout has no rule of this name`, hint(n, [...Object.keys(KNOWN), ...Object.keys(o.table)]))
      return { ...take, ...take.table && !take.regions && { regions: { ...o.regions, ...s.regions } } }
    },
  },
  gives: {
    at: s => (seed, how = {}) => { const own = kept.get(s) ?? kept.set(s, new Map()).get(s), key = `${seed} ${typeof how.wind === 'function' ? Math.random() : how.wind ?? '-'}`; if (!own.has(key)) { own.set(key, compiled(s, seed, how)); if (own.size > 12) own.delete(own.keys().next().value) } return how.size && how.size !== 2 * HALF ? scaled(own.get(key), how.size / 2 / HALF) : own.get(key) },
    // Only the replacing of names, without any land.
    derived: s => (seed, { n = 8 } = {}) => derived(s, { seed: `${seed} 0`, n }),
    wanted: s => name => s.regions[name]?.wants, names: s => Object.keys(s.table), regions: s => Object.keys(s.regions), of: s => name => { const r = regionIn(s, name, '.of()'); return r.of ?? region.from(name) }, table: s => s.table, text: s => () => printed(s),
    // A layout can be a line of a page (systems.js): .once('plan', layout().shape('ring')). It reads the wind, unless it has one of its own, and the number of the world.
    reads: s => s.wind === null ? ['wind', 'seed'] : ['seed'], make: s => (all, world) => grammar.from(s).at(all.seed, { ...all.wind !== undefined && { wind: all.wind }, size: all.size ?? world?.size }), why: s => (world, at) => turnedAway(s, world, at),
    // What a page wants to know of its lines: how two answers are told apart, how many of them are kept, and that they are no words.
    print: () => plan => JSON.stringify([plan.seed, plan.wind, plan.shell, plan.places.map(p => [p.key, p.at, p.radius, p.out]), plan.wonders.map(o => [o.key, o.at, o.turn]), plan.necks.map(e => [e.kind, e.line])]), keep: () => 12, words: () => undefined,
  },
  docs: {
    $: 'A family of islands, described by rules, wants and a judge. Every number is one island of it', shape: "How the land lies: .shape(isles.crescent({ opens: 'south' })), a name such as 'ring', several of them, or a lambda ({ n, u, rng }) => [[x, z, radius], …]", wind: 'From where the wind comes, in degrees (0 is north, 90 east) or as a word. Without it, every island has its own', heart: "What everything lives on: .heart(isles.shell({ turns: 4, hand: 'left' }))",
    rules: "What an island is made of. Names are replaced by names until only regions are left: .rules({ pair: ['thick', 'open'], thick: ({ rng }) => rng.pick(['forest', 'fen']) })", rule: 'One rule, new or in place of an old one', wants: "What a region wants from its place, from -1 to 1: .wants('moor', { lee: -1, high: .7 }), or a lambda ({ lee, high }) => number", borders: "Who must not touch whom: .borders('fen', 'sands', false). true: they have to",
    region: "A region of your own, or an old one with something changed: .region(region('Glass Flats').radius(50)), .region('moor', { radius: 80 })", without: 'Leave regions out', often: "How often a region may come. Usually once, and one of your own as often as the rules give it: .often(2), .often('forest', 3)", landmarks: "How many: .landmarks(6), or which: .landmarks(['needle', 'harp'])", tries: 'How many islands of the same number the judge compares. Usually 6', score: 'What the judge looks at: ({ wants, contrast, together, borders, view }) => number', cross: "Take something from another layout: .cross(other, 'shape', 'thick'). Without a name: its land, with the rules of this one",
    at: 'The island with this number, as data', derived: 'Only the replacing of names, step by step', wanted: "What a region wants from its place: .wanted('moor')", names: 'The names that have a rule', regions: 'The names of all regions', of: "One of its regions, as region() has made it: .of('glass')", table: 'The rules', text: 'Everything that has been said, as a program: .text()', reads: 'What it reads as a line of a page', make: 'Used by a page', why: 'Used by a page', print: 'Used by a page', keep: 'Used by a page', words: 'Used by a page',
  },
})
// Without the region for which a rule has been written, it has to be content with the others of its kind.
const without = names => { const like = { thick: ['forest', 'fen'], wet: ['fen', 'throat', 'terraces'], open: ['moor', 'sands'], built: ['yard', 'fen'] }; return Object.fromEntries(Object.entries(like).filter(([, [first, ...more]]) => names.includes(first) || first === 'moor' && names.includes('sands')).map(([k, l]) => [k, l.filter(n => !names.includes(n))]).map(([k, l]) => [k, l.length ? ({ rng }) => rng.pick(l) : []])) }
// layout() begins a grammar. layout({ seed: 7, wind: 250 }) is short for one island of the usual one: layout().wind(250).at(7).
const quick = asks('layout', { seed: 1, wind: null, shape: null, regions: null, shell: null }, ({ seed, wind, shape, regions, shell: heart }) => {
  let g = grammar(); if (shape !== null) g = g.shape(shape); if (heart !== null) g = g.heart(heart.kind === 'shell' ? heart : shell(heart)); if (regions !== null) { for (const r of regions) if (typeof r !== 'string') g = g.region(r.name ?? r.key, r); const names = regions.map(r => typeof r === 'string' ? r : r.name ?? r.key).filter(n => n !== 'whorl'); for (const n of names) if (!g.regions.includes(n)) fail('E642', `layout({ regions }) speaks of '${n}', and there is no region of this name`, hint(n, g.regions)); g = g.rules({ island: names }) }
  return known(g).at(seed, wind === null ? {} : { wind })
})
const seen_ = new Map(), known = g => { const s = stateOf(g), key = s === USUAL ? 'usual' : null; if (!key) return g; if (!seen_.has(key)) seen_.set(key, g); return seen_.get(key) }
export const layout = Object.assign((...given) => given.length ? quick(...given) : grammar(), { from: grammar.from, options: quick.options, methods: grammar.methods, gives: grammar.gives })
export const isles = { ...SHAPES, shell }
// #endregion

// #region page
// Would another region lie here if the wind came from elsewhere? Turn it a little to one side and to the other, until this place belongs to somebody else, and then find the degree at which this happens. This is what a page asks when somebody wants to know why (systems.js).
// The landmarks do not matter for it, so nobody looks for their places, and what has been asked once is remembered.
const bare = new WeakMap(), bareOf = s => { if (!bare.has(s)) bare.set(s, { state: { ...s, landmarks: () => ({ many: 0, only: [], without: [], table: LANDMARKS }) }, known: new Map() }); return bare.get(s) }
function turnedAway(s, world, at) {
  const now = s.wind === null && world.lines?.wind ? world.get('wind') : null; if (typeof now !== 'number') return []; const { state, known } = bareOf(s), k = (world.size ?? 2 * HALF) / 2 / HALF
  const ask = wind => { const key = `${world.seed} ${wind}`; if (!known.has(key)) { known.set(key, compiled(state, world.seed, { wind })); if (known.size > 60) known.delete(known.keys().next().value) } return known.get(key).region(at[0] / k, at[1] / k) }, here = ask(now)
  for (let d = 20; d <= 180; d += 20) for (const way of [1, -1]) {
    const w = now + way * d; if (w < 0 || w > 360 || ask(w) === here) continue; let a = d - 20, b = d; while (b - a > 1) { const m = (a + b) >> 1; if (ask(now + way * m) === here) a = m; else b = m }
    return [{ name: 'wind', value: now, limit: now + way * a, side: way > 0 ? 'above' : 'below', instead: ask(now + way * b), rough: false }]
  }
  return [{ name: 'wind', value: now }]
}
// The same island in a square of another size, for a page whose world is smaller.
function scaled(plan, k) {
  const p2 = p => p.map(v => v * k), out = { ...plan, shell: { ...plan.shell, at: p2(plan.shell.at), wide: plan.shell.wide * k, high: plan.shell.high * k }, places: plan.places.map(p => ({ ...p, at: p2(p.at), radius: p.radius * k, size: p.size * k, area: p.area * k * k })), necks: plan.necks.map(e => ({ ...e, width: e.width * k, line: e.line.map(p2) })), isles: plan.isles.map(i => ({ ...i, at: p2(i.at), r: i.r * k, long: p2(i.long) })), wonders: plan.wonders.map(o => ({ ...o, at: p2(o.at), high: o.high * k, room: o.room * k })), way: plan.way.map(p2), spring: { ...plan.spring, line: plan.spring.line.map(p2) }, start: { ...plan.start, at: p2(plan.start.at) }, reach: plan.reach * k }
  hidden(out, { edge: (x, z) => k * plan.edge(x / k, z / k), high: (x, z) => k * plan.high(x / k, z / k), fed: (x, z) => plan.fed(x / k, z / k), region: (x, z) => plan.region(x / k, z / k), nearest: (x, z) => plan.nearest(x / k, z / k), part: (x, z) => plan.part(x / k, z / k), close: (x, z) => plan.close(x / k, z / k), steps: () => plan.steps, tree: plan.tree }); out.why = what => Array.isArray(what) ? plan.why([what[0] / k, what[1] / k]) : plan.why(what); return out
}
// #endregion

// #region printed
const textOf = v => typeof v === 'function' ? String(v) : Array.isArray(v) ? `[${v.map(textOf).join(', ')}]` : typeof v === 'string' ? `'${v}'` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, q]) => `${/^[\w$]+$/.test(k) ? k : `'${k}'`}: ${textOf(q)}`).join(', ')} }` : String(v), changed = (how, usual) => Object.fromEntries(Object.entries(how).filter(([k, v]) => k !== 'kind' && textOf(v) !== textOf(usual?.[k])))
// Everything that somebody has said, as a program: what is usual is left out.
function printed(s) {
  const out = ['layout()'], shapes = s.shapes?.map(q => q.name === 'your own' ? '({ n }) => …' : `isles.${q.name}(${Object.keys(changed(q.how, SHAPES[q.name]?.options)).length ? textOf(changed(q.how, SHAPES[q.name].options)) : ''})`); if (shapes) out.push(`.shape(${shapes.join(', ')})`); if (s.wind !== null) out.push(`.wind(${textOf(s.wind)})`); if (s.heart) out.push(`.heart(isles.shell(${textOf(changed(s.heart, shell.options))}))`)
  const rules = Object.entries(s.table).filter(([k, v]) => RULES[k] !== v); if (rules.length) out.push(`.rules({\n${rules.map(([k, v]) => `    ${k}: ${textOf(v)},`).join('\n')}\n  })`); for (const [n, r] of Object.entries(s.regions)) if (r.wants !== named[n]?.wants) out.push(`.wants('${n}', ${textOf(r.wants)})`); for (const [a, b, how] of s.laws) out.push(`.borders('${a}', '${b}', ${how})`); if (s.landmarks !== usualMarks) { const q = s.landmarks(() => 0); out.push(`.landmarks(${textOf(q.only ?? q.many)})`) }
  return out.join('\n  ')
}
// #endregion

// #region unlike
// How different are two islands? Lay one map over the other, turn it until both fit best, and count the squares that at least one of them covers: in how many of them do they not agree about what is there? 0: the same island. 1: nothing in common. (Chapter 8 compares black shapes in this way.)
const LOOK = 36, looks = new WeakMap(), lookOf = plan => { if (!looks.has(plan)) { const v = new Array(LOOK * LOOK), k = 2 * WALL / LOOK; for (let j = 0; j < LOOK; j++) for (let i = 0; i < LOOK; i++) { const r = plan.region((i + .5) * k - WALL, (j + .5) * k - WALL); v[j * LOOK + i] = r === 'sea' ? 0 : r } looks.set(plan, v) } return looks.get(plan) }
export function unlike(a, b, turns = 24) {
  const A = lookOf(a), B = lookOf(b), c = (LOOK - 1) / 2; let least = 1
  for (let t = 0; t < turns; t++) { const cos = Math.cos(t / turns * TAU), sin = Math.sin(t / turns * TAU); let any = 0, other = 0; for (let j = 0, q = 0; j < LOOK; j++) for (let i = 0; i < LOOK; i++, q++) { const x = i - c, z = j - c, p = Math.round(x * cos - z * sin + c), r = Math.round(x * sin + z * cos + c), w = p < 0 || r < 0 || p >= LOOK || r >= LOOK ? 0 : B[r * LOOK + p]; if (A[q] || w) { any++; if (A[q] !== w) other++ } } if (other / any < least) least = other / any }
  return least
}
// #endregion
