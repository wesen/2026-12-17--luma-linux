// Bare places. A bare place says where something stands, how large it may be and what it is good for, and never what it is. It speaks of roles. A kit (kits.js) says who plays them.
//   const yard = bare('Yard').ground(hills({ size: 14 })).walk(way)
//     .asks('landmark', points([[0, -40]]))
//     .asks('lamp', way.spots([[6, 1.8], [12, -1.8]]))
//     .fills('bush', { apart: 2.2, dense: ({ way }) => way < 9 ? 0.6 : 0.2 })
//   show(yard)               the place in plain blocks, each as large as its role promises
//   show(yard.in(reed))      the same place, played by the kit called Reed
// Every spot is worked out before anybody knows who will stand there. So a kit can be exchanged, and nothing moves. No drawing.
import { api, part, compile, hash, kindOf, stateOf, fail, clamp, ease, reader, aloft, points, live } from './core.js'
import { place } from './stage.js'
import { box, lathe, weld } from './forge.js'
import { orb } from './shapes.js'
import { times } from './forms.js'
import { biotope, growingSlowly, formsFor, grownOf, vista, written, STEP } from './biotope.js'
import { cast } from './cast.js'
import { palettes } from './palettes.js'
import { showing, working } from './judge.js'
import { kit, winner, hint } from './kits.js'
import { ROLES, ROLE, spoken } from './roles.js'
export { ROLES }

// ---------------------------------------------------------------- somebody for every role: plain blocks

// #region blocks
// The smallest kit of all: for every role a plain body that is as large as the role promises. With it one builds a place before there is anything to put into it.
// Pale card, blue shadows, and a color for every role.
const CARD = { ...palettes['Silver Heath'], lawn: 'ece6d8', turf: 'd9d2c4', under: 'a9a8bd', light: 'fffaf0', cliff: 'f4efe4', haze: 'f3efe6', sky: 'b9cfdc', sun: 'fffdf2', stone: 'f1ece0', slate: 'a5a3bd', foam: 'fbf8f0', water: '7fb6c9', deep: '4d86a6', moss: 'a9cf9f', mint: 'cfe7bf', flower: 'f0655a', red: '5f8fd0', petal: 'f7c27e', straw: 'e3b98a', wood: 'd6b48f', ink: '23233a' }
const card = (name, tint, ...list) => part(name).shape(weld(...list.map(([width, height, depth, at = [0, 0, 0], turn = 0]) => [box({ width, height, depth, edge: .03 }), { at, turn }]))).tint(tint).shade('slate').tone('lines')
const BODIES = { landmark: 'tower', giant: 'float', gate: 'posts', bridge: 'plank', dwelling: 'house', tree: 'pillar', bush: 'cube', herb: 'stub', cover: 'tile', rock: 'lump', step: 'slab', lamp: 'post', hanging: 'drop', seat: 'low', trace: 'bit', swarm: 'dust', shy: 'peep', guest: 'pawn', room: 'hall', table: 'desk', bed: 'bunk', chest: 'case', cup: 'mug' }
export const blocks = kit('Blocks').says('Nothing but boxes, each as large as its role promises.').things({
  tower: () => card('tower', 'flower', [7, 9, 7], [5, 9, 5, [0, 9, 0], 9], [3, 9, 3, [0, 18, 0], 18]),
  float: () => card('float', 'red', [4, 2.6, 13], [9, .3, 5, [0, 1.2, 0]], [5, .3, 2.4, [0, 1.5, -7.6]]),
  posts: () => card('posts', 'petal', [1.4, 7, 1.4, [-4.6, -.4, 0]], [1.4, 7, 1.4, [4.6, -.4, 0]], [12, 1.4, 1.8, [0, 6.6, 0]]),
  plank: () => card('plank', 'straw', [2, .22, 9.4, [0, .5, 0]], [.12, .9, 9.4, [-1, .6, 0]], [.12, .9, 9.4, [1, .6, 0]]),
  house: () => card('house', 'petal', [3.6, 2.6, 3.6, [0, -.2, 0]], [2.5, 1.6, 4.2, [0, 2.4, 0]]).emit(part('window').shape(box({ width: .7, height: 1.3, depth: .1 })).tint('light').glow(1).lift(.2).push(1.8)),
  pillar: () => card('pillar', 'moss', [.5, 4, .5, [0, -.4, 0]], [3.6, 2.4, 3.6, [0, 3.2, 0], 20], [5, 1.6, 5, [0, 5, 0], 40]),
  lump: () => card('lump', 'slate', [2, 1.7, 1.8, [0, -.3, 0], 10], [1.2, .8, 1.1, [.9, -.1, .7], 40]),
  cube: () => card('cube', 'mint', [1.2, 1.1, 1.2, [0, -.1, 0], 15]), stub: () => card('stub', 'water', [.16, .5, .16], [.16, .38, .16, [.24, 0, .1], 30], [.16, .3, .16, [-.12, 0, .22], 60]), tile: () => card('tile', 'foam', [.34, .06, .34], [.22, .05, .2, [.3, 0, .16], 40]),
  slab: () => card('slab', 'foam', [.9, .16, .7]), low: () => card('low', 'wood', [1.3, .44, .5]), bit: () => card('bit', 'red', [.3, .24, .3]), drop: () => card('drop', 'light', [.03, 1.2, .03, [0, -1.2, 0]], [.2, .2, .2, [0, -1.4, 0]]).glow(.7),
  post: () => card('post', 'slate', [.14, 1.9, .14]).emit(part('light').shape(box({ width: .34, height: .34, depth: .34 })).tint('light').glow(1).lift(1.9)),
  dust: () => part('dust').emit(card('speck', 'flower', [.1, .1, .1]).glow(.5).follow(live(({ t, i }) => { const a = 2.4 * i + .4 * t, r = 2.4 * Math.sqrt(i * .618 % 1); return [r * Math.sin(a), .6 + 2.4 * (i * .755 % 1) + .3 * Math.sin(t + i), r * Math.cos(a)] })), times(40)),
  peep: () => part('peep').emit(card('body', 'flower', [.5, .5, .5]).lift(live(c => -.6 + .55 * said(c, 'out', 1)))), pawn: () => part('pawn').emit(part('body').shape(lathe([[.3, 0], [.12, .95], [0, .95]], { sides: 12 })).tint('red').shade('slate')).emit(part('head').shape(orb({ size: .4 })).tint('red').shade('slate').lift(.92)),
  hall: () => card('hall', 'foam', [7.4, .2, 5.6, [0, -.2, 0]], [7.4, 3, .2, [0, 0, -2.8]], [.2, 3, 5.6, [-3.7, 0, 0]], [.2, 3, 1.6, [3.7, 0, -2]], [.2, 3, 2.2, [3.7, 0, 1.7]]), desk: () => card('desk', 'petal', [1.7, .4, 1.1]), bunk: () => card('bunk', 'water', [1.1, .3, 2.1]), case: () => card('case', 'moss', [1, .8, .6]), mug: () => card('mug', 'flower', [.12, .14, .12]),
}).roles(BODIES)
  .about(Object.fromEntries(Object.entries(BODIES).map(([role, name]) => [name, { says: `A plain body for whoever ${ROLES[role].says}.`, tags: ['plain'], front: 0, on: role === 'bridge' ? 'water' : ROLES[role].on ?? 'floor' }])))
  .light(p => p.palette(CARD).sun(-58, 38).mist(.3).motes(0).skyline(false)).ground({ soil: { kind: 'stone', tint: 'lawn', light: 'light', shade: 'under' }, rock: { kind: 'beds', tint: 'cliff', light: 'light', shade: 'under', stain: 'cliff' }, way: 'sun' })
// #endregion

// #region said
// What a place says to whoever plays a role in it: a number on the self of the role. A body reads it from whoever carries it, and usual holds as long as nobody has said anything.
//   .lift(live(c => -0.6 * (1 - said(c, 'out', 1))))          somebody shy who comes up out of the ground
export const said = (c, name, usual = 0) => { for (let who = c; who; who = who.up) if (who.self && typeof who.self[name] === 'number') return who.self[name]; return usual }
// #endregion

// ---------------------------------------------------------------- bare()

const ASKS = { act: [], keep: [], state: null, sink: 0, size: 1, follow: null, turn: null }, FILLS = ['apart', 'dense', 'patches', 'share', 'size', 'around', 'within', 'on', 'clear', 'steep', 'wet', 'shade', 'thick', 'reach', 'lean', 'sink', 'variants', 'shadow']
const ROOM = { wide: 7, deep: 5.2, high: 3, door: null, window: null }, RULE = ['act', 'keep', 'state', 'on', 'size', 'turn']
const roleOf = (s, name, who) => ({ ...ROLE, ...ROLES[name], ...s.roles[name] ?? (name in ROLES ? {} : fail('E670', `${who} asks for a '${name}', and nobody knows this role`, `${hint(name, [...Object.keys(ROLES), ...Object.keys(s.roles)])} .role('${name}', { says: '…', high: [1, 2] }) makes a new one.`)) })
const rolesIn = s => [...new Set([...s.asks, ...s.fills].map(q => q.role))]
// #region bare
const places = api('bare', {
  start: title => typeof title === 'string' && title.trim() ? { title, land: 0, how: {}, way: null, water: null, room: null, asks: [], fills: [], roles: {}, rules: {}, free: [], views: {}, view: null, seed: 1, more: p => p } : fail('E671', 'bare() takes a name', "bare('Yard')"),
  methods: {
    ground: (s, land, how = {}) => ({ land, how }), walk: (s, way) => kindOf(way) === 'walk' ? { way } : fail('E501', `.walk() of a bare place takes a walk, not a ${kindOf(way)}`, 'Make one with walk([[0, 8], [4, -10]]).'), water: (s, level) => ({ water: level }), seed: (s, seed) => ({ seed }),
    // A room: so wide and deep and high, with its middle at [0, 0], and open towards us. door and window: where they are, as [x, z].
    inside: (s, how) => { for (const k in how) if (!(k in ROOM)) fail('E141', `a room has no '${k}'`, hint(k, Object.keys(ROOM))); return { room: { ...ROOM, ...how } } },
    // A new role, or other measures for one that is known.
    role: (s, name, how) => { for (const k in how) if (!(k in ROLE)) fail('E141', `a role has no '${k}'`, hint(k, Object.keys(ROLE))); spoken.add(name); return { roles: { ...s.roles, [name]: { ...s.roles[name], ...how } } } },
    // Somebody in this role stands at each of these spots. The place says where he stands, where he looks, and what he does there. A number in place of the spots: so many, and their habits say where.
    asks: (s, role, where, how = {}) => { roleOf(s, role, '.asks()'); if (kindOf(where) !== 'arrangement' && !(where >= 0 && where <= 400)) fail('E672', `.asks('${role}') needs spots or a number, not a ${kindOf(where)}`, `For example .asks('${role}', points([[4, -10, 90]])), or .asks('${role}', 3).`); for (const k in how) if (!(k in ASKS)) fail('E141', `.asks() has no option called '${k}'`, hint(k, Object.keys(ASKS))); return { asks: [...s.asks, { role, where, ...ASKS, ...how }] } },
    // So many of them that a rule says where they stand, as in a biotope.
    fills: (s, role, how = {}) => { const r = roleOf(s, role, '.fills()'); if (!r.size) fail('E673', `'${role}' is a role for a few chosen spots, so nothing can be filled with it`, `Say where: .asks('${role}', points([[4, -10]])). These can fill a place: ${Object.keys(ROLES).filter(k => ROLES[k].size).join(', ')}.`); for (const k in how) if (!FILLS.includes(k)) fail('E141', `.fills() has no option called '${k}'`, hint(k, FILLS)); return { fills: [...s.fills, { role, how }] } },
    // A rule of a game: what somebody in this role does, whoever plays it. on: { click: … } for what the reader does.
    rule: (s, role, how) => { if (!rolesIn(s).includes(role)) fail('E670', `.rule('${role}'), and '${s.title}' does not ask for this role`, hint(role, rolesIn(s))); for (const k in how) if (!RULE.includes(k)) fail('E141', `.rule() has no option called '${k}'`, hint(k, RULE)); return { rules: { ...s.rules, [role]: { ...s.rules[role], ...how } } } },
    free: (s, ...list) => ({ free: [...s.free, ...list] }), without: (s, ...roles) => { for (const r of roles) if (!rolesIn(s).includes(r)) fail('E670', `.without('${r}'), and '${s.title}' does not ask for this role`, hint(r, rolesIn(s))); return { asks: s.asks.filter(q => !roles.includes(q.role)), fills: s.fills.filter(q => !roles.includes(q.role)) } },
    views: (s, views) => ({ views: { ...s.views, ...views }, view: s.view ?? Object.keys(views)[0] }), from: (s, name) => name in s.views ? { view: name } : fail('E674', `'${s.title}' has no view called '${name}'`, hint(name, Object.keys(s.views))),
    // Anything else that a place can say: .place(p => p.wind(1, 250)).
    place: (s, change) => ({ more: p => change(s.more(p)) }),
  },
  gives: {
    title: s => s.title, spots: s => planOf(s).spots, way: s => s.way, land: s => s.land, roles: s => rolesIn(s).map(role => ({ role, ...roleOf(s, role), wide: blocks.plays(role)[0]?.wide ?? null, many: planOf(s).spots.filter(q => q.role === role).length })),
    // Who is missing in this kit?
    missing: s => k => rolesIn(s).filter(role => !k.plays(role).length), check: s => k => (kindOf(k) === 'kit' ? k : notOne(k, '.check()')).check(Object.fromEntries(rolesIn(s).map(role => [role, roleOf(s, role)]))),
    in: s => (k, how) => dressed(s, k, how ?? {}),
  },
  docs: {
    $: 'A place that is described only by roles: where something stands, how large it may be and what it is good for. show() draws it in plain blocks', ground: 'Its land: a field', walk: 'The walk that leads through it', water: 'How high the water lies', seed: 'Another number, and what fills the place stands elsewhere', inside: 'A room in place of a land: .inside({ wide: 7, deep: 5, door: [3.5, 0.6] })', role: "A new role, or other measures for one: .role('mill', { says: 'turns in the wind', high: [6, 10] })",
    asks: "Somebody in this role stands at these spots: .asks('lamp', way.spots([[6, 1.8]])). With a number, .asks('cup', 3), the habits of the kit say where. act, keep and state say what he does there", fills: "So many that a rule says where they stand: .fills('bush', { apart: 2, dense: ({ way }) => way < 9 ? 0.6 : 0.2 }). The options are those of a biotope", free: 'Where nothing grows: .free([x, z, radius])', rule: "What somebody in this role does, whoever plays it: .rule('trace', { state: { taken: 0 }, act: [take], keep: [carried] }), or .rule('guest', { on: { click: … } })", without: 'Does not ask for these roles', views: 'Views with names: .views({ gate: { from, look, lens } }). The first one is usual', from: 'From which of its views it is seen', place: 'Anything else that a place can say',
    title: 'Its name', roles: 'The roles for which it asks, with how many spots', spots: 'Every spot: role, x, z, turn', missing: 'The roles for which this kit has nobody', check: 'Does everybody in this kit fit the roles of this place?', in: 'The place, played by a kit. hour: from 0 to 24, for its light', way: 'Its walk', land: 'Its land',
  },
})
export const bare = Object.assign(title => places(title), {}); delete bare.name; delete bare.length
// #endregion

// ---------------------------------------------------------------- where everybody stands

// #region plan
// All spots of a bare place. They are worked out once, with plain blocks, and no kit is asked. Where the place only says how many, there is no spot yet.
// Two places that differ only in the view, or in what is said about their air, have the same plan.
const plans = new WeakMap(), ALIKE = ['title', 'land', 'way', 'water', 'room', 'asks', 'fills', 'roles', 'free', 'views', 'seed'], alike = (a, b) => ALIKE.every(k => a[k] === b[k])
const kept = (shelf, key, fits, make) => { if (!shelf.has(key)) shelf.set(key, []); const list = shelf.get(key), own = list.find(fits); if (own || !make) return own; const one = make(); list.push(one); if (list.length > 6) list.shift(); return one }
const planOf = s => kept(plans, s.asks, p => alike(p.of, s))?.plan ?? (() => { const work = planning(s); for (;;) { const step = work.next(); if (step.done) return step.value } })()
const idOf = (role, x, z) => `${role} ${x.toFixed(1)} ${z.toFixed(1)}`          // the address of a spot: who is asked for, and where
function* planning(s) {
  const before = kept(plans, s.asks, p => alike(p.of, s)); if (before) return before.plan; const spots = [], { land } = s
  s.asks.forEach(({ role, where }, line) => { if (typeof where === 'number') return; compile(part('bare').emit(part(role), where), { seed: s.seed, ground: land }).each(n => { if (!n.up) return; const m = n.matrix; spots.push({ role, line, i: n.i, x: m[12], y: m[13], z: m[14], turn: Math.atan2(m[8], m[10]) * 180 / Math.PI, id: idOf(role, m[12], m[14]) }) }) })
  let grown = null
  if (s.fills.length) {
    let wood = biotope(s.title); for (const { role, how } of s.fills) { const { size } = roleOf(s, role), [stand] = blocks.plays(role in ROLES ? role : size), verb = { giant: 'giants', rock: 'rocks', tree: 'trees', bush: 'bushes', herb: 'herbs', cover: 'cover' }[size]; wood = wood[verb](stand(), { name: role, variants: 1, ...how }) }
    // Whoever stands at a chosen spot keeps his room, and so does the camera of every view. Nothing grows into a view.
    const seen = Object.values(s.views).filter(v => v.free !== false), high = reader(land), keep = [...s.free, ...seen.map(v => [v.from[0], v.from[2], v.room ?? 5]), ...spots.filter(q => q.y - high(q.x, q.z) < 2).map(q => [q.x, q.z, clamp(blocks.plays(q.role)[0].foot + .3, .4, 9)])]
    grown = yield* growingSlowly(wood, land, { way: s.way ? [s.way] : null, water: s.water, side: 46, seed: s.seed, keep, wide: .9, regions: false, views: seen.map(v => vista(v.from, v.look, { wide: v.lens * 1.25 })) })
    for (const l of grown.layers) for (let i = 0; i < l.rows.length; i += STEP) { const [x, y, z, turn, , , size] = l.rows.subarray(i, i + 7); spots.push({ role: l.name, fill: true, i: i / STEP, x, y, z, turn: turn * 180 / Math.PI, size, id: idOf(l.name, x, z) }) }
  }
  const plan = { spots, grown }; kept(plans, s.asks, () => false, () => ({ of: s, plan })); return plan
}
// #endregion

// #region facts
// What is known about a spot. A habit is a lambda that takes some of it out by name. Outside, most of it is measured by the biotope (biotope.js), and only when somebody asks.
//   way, water, slope, wall, foot, rim, trunk, shade, lee      as in a biotope
//   bend      how much the way turns here: 0 is straight on, 1 a right angle within ten meters
//   luck      a number from 0 to 1 that belongs to the spot.   x, z, high, turn, i
const KNOWS = ['luck', 'way', 'water', 'slope', 'wall', 'foot', 'rim', 'trunk', 'shade', 'lee', 'bend', 'high', 'turn', 'i', 'x', 'z']
const bendAt = (way, x, z) => { if (!way) return 0; const t = way.when([x, z]), k = 5 / way.speed, a = way.at(Math.max(0, t - k))[2], b = way.at(Math.min(way.seconds, t + k))[2]; return Math.min(1, Math.abs(((b - a + 540) % 360) - 180) / 90) }
const factsAt = (s, plan, q) => { let known = null; const facts = () => known ??= plan.grown?.spot(q.x, q.z)?.facts ?? {}; return new Proxy({ i: q.i, x: q.x, z: q.z, high: q.y, turn: q.turn, luck: hash(`${q.id} luck`) / 2 ** 32 }, { get: (t, k) => k in t || typeof k === 'symbol' ? t[k] : k === 'anywhere' ? false : k === 'bend' ? bendAt(s.way, q.x, q.z) : k in facts() ? facts()[k] : KNOWS.includes(k) ? 99 : fail('E675', `a habit asks for '${String(k)}', and a spot knows nothing of it`, hint(k, KNOWS)) }) }
// #endregion

// #region settle
// So many of them, and nobody has said where. Each one throws eighty darts at the place. Where there is room for him, he asks his habit how much he would like to be there, from 0 to 1, and he takes the spot that he likes best.
//   wall, corner, door, window, middle      how many meters away these are
//   table, seat … (any role, or any name)   how many meters it is to the nearest one that stands there already
//   edge      if he stands on something: how many meters it is to its rim
const DARTS = 80, dartOf = (s, role, i, d) => name => hash(`${s.seed} ${role} ${i} ${d} ${name}`) / 2 ** 32, footOf = a => Math.min(a.foot, .5 * Math.hypot(a.wide, a.deep))
const roomFacts = (s, k, a, taken, { x, z, y = 0, i = 0, edge = 99, foot, luck = .5 }) => {
  const { wide, deep, door, window } = s.room ?? { wide: 20, deep: 20 }, side = wide / 2 - Math.abs(x), back = z + deep / 2, near = p => p ? Math.hypot(p[0] - x, p[1] - z) : 99
  return new Proxy({ x, z, high: y, i, luck, wall: Math.max(0, Math.min(side, back) - foot), corner: Math.hypot(side, back) - 1.2 * foot, middle: Math.hypot(x, z), door: near(door), window: near(window), edge }, { get: (t, name) => {
    if (name in t || typeof name === 'symbol') return t[name]; const same = taken.filter(o => o.role === name || o.name === name); if (same.length) return Math.max(0, Math.min(...same.map(o => Math.hypot(o.x - x, o.z - z) - o.foot - foot)))
    return s.asks.some(o => o.role === name) || name in stateOf(k).things ? 99 : fail('E675', `the habit of '${a.name}' asks for '${name}', and a spot in a room knows nothing of it`, hint(name, ['wall', 'corner', 'door', 'window', 'middle', 'edge', 'luck', ...s.asks.map(o => o.role)]))
  } })
}
const FACES = ['wall', 'away', 'door', 'window', 'middle'], looksAt = (s, k, a, faces) => typeof faces === 'number' || FACES.includes(faces) || s.asks.some(q => q.role === faces) || faces in stateOf(k).things || fail('E675', `the habit of '${a.name}' says that it faces '${faces}', and nothing in the room has this name`, hint(faces, [...FACES, ...s.asks.map(q => q.role)]))
function settle(s, k, line, taken) {
  const q = s.asks[line], { wide, deep, door, window } = s.room ?? { wide: 20, deep: 20 }, W = wide / 2, D = deep / 2, out = []
  for (let i = 0; i < q.where; i++) {
    const a = k.who(q.role, `${q.role} ${i}`, { anywhere: true, luck: hash(`${q.role} ${i} luck`) / 2 ** 32, i }); if (!a) continue; const { wish = 1, on = null, faces = null, many = 1, apart = .04, leans = 0 } = stateOf(k).habits[a.name] ?? {}, foot = footOf(a), first = i % many ? out.at(-(i % many)) : null
    const hosts = on === null ? [null] : taken.filter(t => t.role === on || t.name === on).filter(t => t.top); if (!hosts.length) fail('E678', `'${a.name}' likes to stand on '${on}', and nothing of this name stands there`, 'It has to be asked for before him, and to have a level place on it.')
    let best = null
    for (let d = 0; d < DARTS; d++) {
      const luck = dartOf(s, q.role, i, d), host = hosts[Math.floor(luck('host') * hosts.length)]; let x, z, y = 0, edge = 99
      if (host) { const [tx, ty, tz, room] = host.top, r = Math.sqrt(luck('r')) * Math.max(0, room - foot), t = 2 * Math.PI * luck('t'); x = tx + r * Math.sin(t); z = tz + r * Math.cos(t); y = ty; edge = room - r } else { x = (W - foot) * (2 * luck('x') - 1); z = (D - foot) * (2 * luck('z') - 1); y = reader(s.land)(x, z) }
      if (first) { const r = foot + first.foot + apart + .2 * luck('r'), t = 2 * Math.PI * luck('t'); x = first.x + r * Math.sin(t); z = first.z + r * Math.cos(t); y = first.y; if (host && Math.hypot(x - host.top[0], z - host.top[2]) > host.top[3] - .6 * foot) continue } if (Math.abs(x) > W - .5 * foot || Math.abs(z) > D - .5 * foot) continue
      if (taken.some(t => Math.abs(t.y - y) < .3 && t !== host && Math.hypot(t.x - x, t.z - z) < t.foot + foot + (t === first ? .8 : 1) * apart)) continue
      const facts = roomFacts(s, k, a, taken, { x, z, y, i, edge, foot, luck: luck('luck') })
      const like = typeof wish === 'function' ? +wish(facts) : wish; if (!(like > 0)) continue; const mark = like + .1 * luck('taste'); if (!best || mark > best.mark) best = { mark, x, z, y, luck }
    }
    if (!best) continue; const { x, z, y, luck } = best, towards = ([a, b]) => Math.atan2(a - x, b - z) * 180 / Math.PI, goal = faces && looksAt(s, k, a, faces) && taken.filter(t => t.role === faces || t.name === faces).sort((p, r) => Math.hypot(p.x - x, p.z - z) - Math.hypot(r.x - x, r.z - z))[0]
    const wall = [[W - x, -90], [W + x, 90], [z + D, 0]].sort((p, r) => p[0] - r[0])[0][1], turn = goal ? towards([goal.x, goal.z]) : faces === 'wall' ? wall + 180 : faces === 'away' ? wall : faces === 'door' && door ? towards(door) : faces === 'window' && window ? towards(window) : faces === 'middle' ? towards([0, 0]) : typeof faces === 'number' ? faces : 360 * luck('turn'), top = a.spots.top, c = Math.cos(turn * Math.PI / 180), n = Math.sin(turn * Math.PI / 180)
    const spot = { role: q.role, line, i, name: a.name, x, y, z, turn: turn + 10 * (luck('hand') - .5), foot, lean: leans, id: `${q.role} ${i}`, asset: a, top: top && [x + top[0] * c + top[2] * n, y + top[1], z + top[2] * c - top[0] * n, top[3]] }; out.push(spot); taken.push(spot)
  }
  return out
}
// #endregion

// ---------------------------------------------------------------- dressed

// #region dressed
// Go to every spot, ask the kit who plays this role here, and put him there. The spots are those of the plan. A thing brings only itself: its form, its material, its size.
const HOW = { hour: null }
const staysWhole = (a, { lit, triangles }, room) => lit || a.moves || !!(a.glows && room) || a.triangles < 300 || a.copies <= 14 && a.triangles <= triangles
// The forms of a thing for near and far are worked out once for each part, whichever place asks for them.
const formed = new WeakMap(), of = (p, key, make) => { const s = stateOf(p); if (!formed.has(s)) formed.set(s, new Map()); const m = formed.get(s); if (!m.has(key)) m.set(key, make()); return m.get(key) }
const castFor = (a, triangles, seed) => of(a(), `${triangles} ${seed}`, () => cast(a(), { triangles, seed }))
const known = new Set(), lender = (roles, but) => [...known].filter(o => o !== but && o.name !== 'Blocks' && roles.every(r => o.plays(r).length))[0]
export const meet = k => { known.add(k); return k }          // the kits that this page has seen, for whoever looks for somebody
function* dressing(s, given, how) {
  // A lambda may write tin.or(reed) for every spot anew. Two kits of the same name with the same things in them are one.
  const plan = yield* planning(s), told = new Map(), alike = new Map(), kitAt = kindOf(given) === 'kit' ? () => given : q => {
    if (told.has(q.id)) return told.get(q.id); const k = given(factsAt(s, plan, q)); if (kindOf(k) !== 'kit') fail('E677', `the lambda in .in() gives a ${kindOf(k)}, not a kit`, '.in(({ z }) => z > 0 ? reed : paper)')
    const key = `${k.name} ${k.names.join()} ${k.cast.join()}`; if (!alike.has(key)) alike.set(key, k); told.set(q.id, alike.get(key)); return alike.get(key)
  }
  const all = kindOf(given) === 'kit' ? [given] : [...new Set(plan.spots.map(kitAt))], [k] = all
  for (const one of all) { const lost = rolesIn(s).filter(role => !one.plays(role).length); if (lost.length) { const role = lost[0], n = plan.spots.filter(q => q.role === role).length || s.asks.find(q => q.role === role).where, other = lender([role], one); fail('E676', `'${one.name}' has nobody for the role '${role}', and '${s.title}' has ${n === 1 ? 'a place' : `${n} places`} for it${lost.length > 1 ? `. It has nobody for ${lost.slice(1).map(r => `'${r}'`).join(', ')} either` : ''}`, other ? `'${other.name}' has ${other.plays(role).map(a => `'${a.name}'`).join(', ')}. With .or(${other.name.toLowerCase()}), the kit borrows whatever it does not have.` : `.role('${role}', '…') gives it to somebody. Whoever plays it ${roleOf(s, role, '').says ?? 'can be anything'}.`) } }
  const who = [], tell = (q, a, own) => { who.push({ ...q, name: a.name, from: stateOf(a).from ?? own.name, asset: a }); return a }; let made = part(s.title.toLowerCase().replace(/\W+/g, ' ')); const taken = []
  for (const [line, asked] of s.asks.entries()) {
    const q = { ...asked, ...s.rules[asked.role] }, { lit, triangles } = roleOf(s, q.role), counted = typeof q.where === 'number', mine = counted ? settle(s, k, line, taken) : plan.spots.filter(p => p.line === line && !p.fill), bodies = mine.map(p => { const own = kitAt(p); return tell(p, counted ? p.asset : own.who(q.role, p.id, factsAt(s, plan, p)), own) })
    if (!counted && s.room && q.role !== 'room') mine.forEach((p, i) => { const { top } = bodies[i].spots; taken.push({ ...p, name: bodies[i].name, foot: bodies[i].foot, top: top && [p.x + top[0], p.y + top[1], p.z + top[2], top[3]] }) })
    // What stands still is one surface with simpler forms for afar. What shines or moves stays as it is, and so does whatever has few pieces and triangles.
    const body = i => { const a = bodies[i]; return staysWhole(a, { lit, triangles }, s.room) ? a() : part(a.name).shape(castFor(a, triangles, 1 + hash(mine[i].id) % 3)) }
    let role = part(q.role).size(q.size).emit(({ i }) => body(i)); if (q.sink) role = role.lift(-q.sink); if (q.state) role = role.state(q.state); if (q.act.length) role = role.act(...q.act); for (const event in q.on ?? {}) role = role.on(event, q.on[event]); if (q.keep.length) role = role.keep(...q.keep); if (q.follow) role = role.follow(q.follow); if (q.turn) role = role.turn(q.turn); if (counted) role = role.tilt(({ i }) => -mine[i].lean)
    made = made.emit(role, q.act.length ? points(mine.map(p => [p.x, p.z, p.turn])) : aloft(mine.map(p => [p.x, p.y, p.z, p.turn]))); yield
  }
  // What fills the place: the same rows, and in each of them another number for who it is.
  let grown = null
  if (plan.grown) {
    const layers = []
    for (const l of plan.grown.layers) {
      const forms = []; for (const one of all) for (const a of one.plays(l.name)) { forms.push(...of(a(), 'forms', () => formsFor(a(), 3)).map(f => ({ ...f, asset: a }))); yield }
      const rows = l.rows.slice(), whose = new Map(); forms.forEach((f, i) => (whose.get(f.asset) ?? whose.set(f.asset, []).get(f.asset)).push(i)); let n = 0; const alone = all.length === 1 && whose.size === 1 ? forms[0].asset : null
      for (const q of plan.spots) { if (!q.fill || q.role !== l.name) continue; const own = kitAt(q), a = alone ?? own.who(l.name, q.id, factsAt(s, plan, q)), i = q.i * STEP; if (!a) { rows[i + 6] = 0; continue } const mine = whose.get(a); rows[i + 7] = mine[+winner(mine.map((_, j) => String(j)), q.id)]; if (all.length > 1) rows[i + 9] = all.indexOf(own); tell(q, a, own); if (++n % 200 === 0) yield }
      layers.push({ ...l, forms: forms.map(f => f.part), seeds: forms.map(f => f.seed), kinds: forms.map(f => [...whose.keys()].indexOf(f.asset)), looks: forms.map(({ top, crown, thick, foot, flat }) => ({ top, crown, thick, foot, flat })), rows, solids: forms.map(f => l.size === 'tree' ? Math.max(.12, f.thick) : l.size === 'rock' ? Math.max(.12, f.foot * .8) : 0), sway: stateOf(forms[0].part).set.sway ?? 0, from: [], wish: () => 0, why: `Plays the role '${l.name}'.` })
    }
    // Where several kits play, each of them brings its colors and its ground along, up to the border.
    grown = grownOf(layers, plan.grown.ground, null, { list: all.map(k => ({ ground: k.soil ?? {} })), at: all.length < 2 ? () => 0 : (x, z) => all.indexOf(kitAt({ x, z, y: 0, i: 0, turn: 0, id: `ground ${x} ${z}` })) })
  }
  let where = k.place(how.hour); if (kindOf(how.hour) === 'param') made = made.params(how.hour)
  // No towers on the horizon: what ends the view is the landmark.
  where = where.seed(s.seed); if (s.room) where = where.ground(-.3).mist(0).motes(0).skyline(false); else where = where.ground(s.land, s.how).skyline(false); if (s.water !== null) where = where.water(s.water); if (s.way) where = where.walk(s.way).extent(64); if (grown) where = where.grow(grown)
  if (all.length > 1 && grown) where = where.ground(written(s.land, grown, { walk: s.way, trail: s.way?.trail(1) ?? null }), s.how).regions(all.map(one => { const { palette, mist } = stateOf(one.place(how.hour)); return { name: one.name, palette, ground: one.soil ?? {}, ...typeof mist === 'number' && { mist } } }))
  return { part: made, where, who, plan }
}
// From which of its views one sees it, and whatever else the place says.
const seenFrom = (s, where) => { if (s.view) { const { from, look, lens, air = 1 } = s.views[s.view], { mist } = stateOf(where); where = where.view({ from, look, lens }); if (air !== 1 && typeof mist === 'number') where = where.mist(air * mist) } return s.more(where) }
const done = new WeakMap(), same = s => d => alike(d.of, s.bare) && d.of.rules === s.bare.rules && d.hour === s.how.hour
function* finishing(s) { const before = kept(done, s.kit, same(s)); if (before) return before; const made = yield* dressing(s.bare, s.kit, s.how); return kept(done, s.kit, () => false, () => ({ of: s.bare, hour: s.how.hour, ...made })) }
const finished = s => { const work = finishing(s); for (;;) { const step = work.next(); if (step.done) return step.value } }
const dressings = api('dressed', {
  start: (bare, k, how) => ({ bare, kit: k, how }),
  methods: { from: (s, name) => ({ bare: stateOf(places.from(s.bare).from(name)) }), with: (s, more, where) => ({ extra: p => (s.extra?.(p) ?? p).emit(more, where) }) },
  gives: {
    part: s => s.extra ? s.extra(finished(s).part) : finished(s).part, place: s => seenFrom(s.bare, finished(s).where), who: s => finished(s).who, kit: s => s.kit, title: s => s.bare.title,
    // What does it cost to draw all this? For each thing: how many of it there are, how many triangles one of them has, how many all of them would have from nearby, and how many are left of them, seen from here.
    costs: s => (eye = stateOf(seenFrom(s.bare, finished(s).where)).from) => {
      const { who, where } = finished(s), layers = stateOf(where).grow?.layers ?? [], rows = new Map(), leftOf = new Map()
      for (const q of who) {
        const l = q.fill && layers.find(l => l.name === q.role), form = l ? stateOf(l.forms[l.rows[q.i * STEP + 7]]).set.shape : null, far = Math.hypot(q.x - eye[0], q.y - eye[1], q.z - eye[2]) / (q.size || 1), one = form ? form.mesh().index.length / 3 : q.asset.triangles, key = `${q.from} ${q.name}`, step = Math.round(4 * Math.log2(far + 1)), at = `${key} ${l ? l.rows[q.i * STEP + 7] : ''} ${step}`
        if (!leftOf.has(at)) leftOf.set(at, form?.left ? form.left(2 ** (step / 4) - 1) : !q.fill && staysWhole(q.asset, roleOf(s.bare, q.role, ''), s.bare.room) ? one : Math.min(one, q.asset.left(2 ** (step / 4) - 1))); const r = rows.get(key) ?? { name: q.name, from: q.from, role: q.role, many: 0, one: 0, all: 0, left: 0 }; rows.set(key, r); r.many++; r.all += one; r.left += leftOf.get(at); r.one = Math.max(r.one, one)
      }
      return [...rows.values()].sort((a, b) => b.all - a.all)
    },
    // How much would this thing like to be here, from 0 to 1? null: there is no room for it. For looking at a habit from above.
    wish: s => name => { const all = finished(s).who, one = all.find(q => q.name === name); if (!one?.foot) fail('E678', `.wish('${name}') asks for a habit, and nothing of this name has looked for a spot`, hint(name, all.filter(q => q.foot).map(q => q.name))); const { wish = 1 } = stateOf(s.kit).habits[name] ?? {}, taken = all.filter(q => q.foot && q.line < one.line), foot = footOf(one.asset), { wide, deep } = s.bare.room; return (x, z) => Math.abs(x) > wide / 2 - .5 * foot || Math.abs(z) > deep / 2 - .5 * foot || taken.some(t => Math.hypot(t.x - x, t.z - z) < t.foot + foot) ? null : typeof wish === 'function' ? +wish(roomFacts(s.bare, s.kit, one.asset, taken, { x, z, foot })) : wish },
    // What is the same, and what is not, if somebody else plays?
    beside: s => other => { const a = finished(s).who, b = finished(stateOf(other)).who, same = a.filter((q, i) => b[i] && q.x === b[i].x && q.z === b[i].z && q.turn === b[i].turn).length; return { spots: a.length, still: same, others: a.filter((q, i) => b[i] && (q.name !== b[i].name || q.from !== b[i].from)).length } },
  },
  docs: { $: 'A bare place with somebody in every role. show() draws it', part: 'Everything that stands there', place: 'Its ground, light and camera', who: 'Who stands where: { role, name, x, z, turn, asset }', costs: 'costs(): for each thing, how many of it there are, how many triangles one of them has (one), all of them from nearby (all), and all of them as far away as they are (left)', wish: "wish('cushion')(x, z): how much a cushion would like to be there, as its habit says. null where there is no room", beside: 'Compared with the same place in another kit: how many spots there are, how many of them have stayed, and at how many stands somebody else', from: 'The same from another view', with: 'Something more, at these spots: .with(kit.traveler(), points([[0, 4]]))', kit: 'Who plays', title: 'The name of the place' },
})
const notOne = (k, who) => fail('E677', `${who} takes a kit, not ${k === undefined ? 'nothing' : k === kit ? 'the collection of this book, which knows no roles' : `a ${kindOf(k)}`}`, k === kit ? "Begin a kit of your own: const mine = kit('Mine').things({ lantern: kit.lamp }).roles({ lamp: 'lantern' })." : `For example bare.valley()${who.slice(0, -1)}reed).`)
const dressed = (s, k, how) => { if (k === kit || kindOf(k) !== 'kit' && kindOf(k) !== 'function') notOne(k, '.in()'); for (const q in how) if (!(q in HOW)) fail('E141', `.in() has no option called '${q}'`, hint(q, Object.keys(HOW))); if (kindOf(k) === 'kit') known.add(k); return dressings(s, k, { ...HOW, ...how }) }
// #endregion

// How show() draws them (judge.js).
showing.bare = b => showing.dressed(b.in(blocks))
showing.dressed = d => [d.part, d.place]
working.dressed = function* (d) { yield* finishing(stateOf(d)); return [d.part, d.place] }
working.bare = b => working.dressed(b.in(blocks))
export { factsAt, planOf, roleOf, dartOf, DARTS }
