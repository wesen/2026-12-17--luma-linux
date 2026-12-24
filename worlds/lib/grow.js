// Grammars: rules that grow a tree of pieces.
// A rule belongs to a name. It says what a piece with this name is, and what grows from it.
// The result is plain data: a list of pieces, in which every piece comes after the one it grows from.
// A grammar is also a part. It can be emitted, sized and turned, and other things can grow on it.
// A piece either grows, or it is built from a module, or it is cut out of a surface. The three differ in one function, seat().
import { api, part, asks, fail, nearest, kindOf, stateOf, random, resolve, reader, live, arrangement, multiply, compose, identity, clamp, ease, unit, dot, cross, point, frame as frameOf } from './core.js'
import { twig } from './organs.js'
import { open, check, notch, undo, hang, isModule, sizeOf, rooms, HOLDS } from './joints.js'
import { ruin } from './ruin.js'
import { panel } from './forge.js'
import { bendOf, bent } from './pose.js'

const DEGREE = Math.PI / 180, FULL = Symbol('full'), TWIG = Symbol('twig')
const near = (name, names) => { const n = nearest(name, names); return n ? `Did you mean '${n}'?` : `The names are ${names.join(', ')}.` }

// ---------------------------------------------------------------- one piece

// #region along
// A frame on the middle line of a piece: u runs from 0 at its start to 1 at its end.
// A piece bends evenly, so its middle line is a stretch of a circle. aim is the direction in which it bends, 0 is forwards.
export function along({ frame, length, bend = 0, aim = 0 }, u = 1) {
  const angle = bend * u, a = angle * DEGREE, r = length / (bend * DEGREE)
  const [up, out] = Math.abs(a) < 1e-4 ? [length * u, 0] : [r * Math.sin(a), r * (1 - Math.cos(a))]
  return compose(compose(frame, aim, angle, 0, up, out, 1), -aim, 0, 0, 0, 0, 1)
}
// #endregion

// The piece that a rule receives, called `it` in this book. Each call returns it with one more fact.
const piece = api('piece', {
  start: about => ({ about, length: 0, width: 0, bend: 0, aim: 0, rise: 0, leans: [], makes: [], used: [] }),
  methods: {
    grow: (s, length, width) => ({ length: number(s, 'length', length), width: number(s, 'width', width ?? resolve(length, s.about) / 10) }),
    bend: (s, degrees, aim = 0) => ({ bend: number(s, 'bend', degrees), aim: number(s, 'direction of the bend', aim) }),
    rise: (s, share) => { const rise = clamp(number(s, 'rise', share), -1, 1); return { rise, leans: [...s.leans, { goal: 'sky', share: rise }] } },
    bendTo: (s, goal, share = 1) => ({ leans: [...s.leans, { goal: goalOf(s, goal), share: clamp(number(s, 'share of the bend', share), -1, 1) }] }),
    hug: (s, share = 1, high = 0) => ({ leans: [...s.leans, { goal: 'ground', share: clamp(number(s, 'share of the bend', share)), high: number(s, 'height above the ground', high) }] }),
    flat: (s, share) => ({ flat: clamp(number(s, 'thickness', share), .01, 1) }),
    make: (s, name, n, how) => ({ makes: [...s.makes, kindOf(n) === 'object' ? line(s, name, 1, n) : line(s, name, n ?? 1, how)] }),
    // A piece that is built is a module, in its own size.
    build: (s, what) => {
      const m = resolve(what, s.about)
      if (!isModule(m)) fail('E205', `the rule for '${s.about.name}' builds a ${kindOf(m)}, not a module`, 'Write it.build(gear.tank()), or make a module of your own with module(…).')
      const { long, wide } = sizeOf(stateOf(m)); return { module: m, length: long, width: wide }
    },
    attach: (s, socket, names, how) => fitting(s, socket, names, how),
    cut: (s, way, parts, names, how) => ({ makes: [...s.makes, slicing(s, way, parts, names, how)] }),
  },
  gives: Object.fromEntries(['name', 'id', 'dice', 'level', 'size', 'i', 'n', 'k', 'u', 'up', 'born', 'rng', 'at', 'p', 'noise', 'way', 'life', 'long', 'wide'].map(key => [key, s => s.about[key]])),
  docs: {
    $: 'A piece of something that grows. A rule receives it and returns it with its facts',
    grow: 'How long the piece is, and how wide, in meters. Both are multiplied by its size. Without a width it is a tenth of the length',
    bend: 'How many degrees the piece bends over its length. It bends forwards, which is the way it leans. A second number turns that direction: 90 is sideways',
    rise: 'Bend towards the sky, by a share of the way: 0 not at all, 1 until it ends upright, -1 until it hangs',
    bendTo: "Bend towards a direction such as [1, 0, 0], or with the name of a field towards the side where that field is higher. The second value is the share of the way. With a share below 0 the piece bends away",
    hug: 'Bend so that the piece ends on the ground, by a share of the way. A second value is how high above the ground it ends, in meters',
    flat: 'How thick the piece is, as a share of its width: 1 is round, 0.1 is a fin. Only measure() and mover() read it (chapter 13)',
    way: 'Which way the piece points where it starts, as [x, y, z] with a length of 1', life: 'What the forest knows about this tree: age, height, crown, light, bare, lean',
    make: 'What grows from this piece: a name, how many, and { at, turn, tilt, size, wait, young, alike }',
    build: 'The module that this piece is', attach: "What is attached to a socket: the socket, a name (or a list of names, one for each of its places), and { turn, tilt, alike, then, wait }",
    cut: "Cut this piece of a surface into smaller ones: 'along' or 'across', how many (or a list of shares), and a name (or a list of names)",
  },
})
// #region joint
// Where a new piece starts, and which way it points. It starts on the middle line of its parent, is turned around it and tilted away.
// The more it leans, the closer it starts to the surface, so that a wide stem does not swallow it.
// now is the tilt of today, which differs from the final tilt while the piece is young.
export const joint = (up, { u, turn, tilt }, now = tilt) => compose(along(up, u), turn, now, 0, 0, Math.sin(tilt * DEGREE) * (up.width + (up.end - up.width) * u) / 2, 1)
// #endregion

// Where to bend: a direction in the world, or the name of a field.
const goalOf = (s, goal) => {
  if (typeof goal === 'string') return goal
  if (!Array.isArray(goal) || goal.length !== 3 || !goal.every(Number.isFinite)) fail('E191', `the rule for '${s.about.name}' bends towards ${kindOf(goal) === 'list' ? `[${goal}]` : `a ${kindOf(goal)}`}`, "Use a direction such as [1, 0, 0], or the name of a field such as 'damp'.")
  return unit(goal)
}

// #region seat
// Where a piece sits on its parent. A piece that grows starts somewhere along it. A piece that is attached lies on a socket,
// and in an eye it hangs. A piece that was cut stays where it was in the surface. What has fallen is fixed where it lies.
// it.sky: the way up, for a piece that hangs. it.rest: the way from the parent to a piece that was cut out of it.
// s.joint is the function of chapter 6 for a piece that grows, and now is its tilt of today.
const seat = (s, it, now = it.tilt) => it.fixed ? it.frame
  : it.socket ? compose(it.sky ? hang(onSocket(it), it.sky) : onSocket(it), it.turn, it.tilt, 0, 0, 0, 1)
  : it.rest ? multiply(it.up.frame, it.rest)
  : s.joint(it.up, it, now)
// #endregion
const onSocket = ({ up, socket }) => multiply(up.frame, moved(socket.from, up.size))
const moved = (m, k) => k === 1 ? m : m.map((v, i) => i > 11 && i < 15 ? v * k : v)

const number = (s, what, value) => {
  const v = resolve(value, s.about)
  if (!Number.isFinite(v)) fail('E185', `the rule for '${s.about.name}' gives a ${what} of ${v}`, 'It has to be a number, or a lambda that returns one.')
  return v
}
// The options of .make(), with their usual values. Each of them can be a lambda, which runs once for every new piece.
const line = asks('make', { at: 1, turn: null, tilt: 0, size: 1, wait: 0, young: 0, alike: false }, (s, name, n, how) => {
  if (typeof name !== 'string') fail('E184', `the rule for '${s.about.name}' has a .make() without a name`, "Write .make('Leaf', 3, { tilt: 60 }).")
  return { name, n: Math.max(0, Math.round(number(s, `number of '${name}'`, n))), how }
})

// The options of .attach(). What is attached to a ring of sockets is alike, unless you say otherwise.
// lasts is the shortest and the longest time that the joint holds, in years. then names what grows out of the socket after that.
const fitting = asks('attach', { turn: 0, tilt: 0, size: 1, wait: 0, alike: true, lasts: null, then: null, why: '' }, (s, socket, names, how) => {
  if (!s.module) fail('E206', `the rule for '${s.about.name}' attaches something to '${socket}', but it has built nothing yet`, 'Write .build(…) first. Sockets belong to modules.')
  if (names === null || names === false) return {}            // this socket stays open
  const m = stateOf(s.module), spots = open(m.name, { sockets: m.sockets, taken: [...m.taken, ...s.used] }, socket), list = spots.map((k, i) => ({ k: { ...k, from: m.seat ? multiply(m.seat, k.m) : k.m, whole: k }, name: typeof names === 'function' ? names({ ...s.about, i, n: spots.length, k: spots.length > 1 ? i / (spots.length - 1) : 0, rng: s.about.rng }) : Array.isArray(names) ? names[i % names.length] : names })).filter(q => q.name)
  for (const { name } of list) if (typeof name !== 'string') fail('E184', `the rule for '${s.about.name}' attaches a ${kindOf(name)} to '${socket}', not a name`, "Write .attach('top', 'Head'). The rule for 'Head' then builds the module.")
  return { used: [...s.used, ...list.map(q => q.k.whole)], makes: [...s.makes, { names: [...new Set(list.map(q => q.name)), ...how.then ? [how.then] : []], list, how }] }
})
const slicing = asks('cut', { alike: false, wait: 0, lasts: null }, (s, way, parts, names, how) => {
  if (!s.about.room) fail('E207', `the rule for '${s.about.name}' cuts a piece that is no surface`, 'Give the grammar a surface first: rules(…).skin(vessel({ long: 12 })).')
  if (way !== 'along' && way !== 'across') fail('E207', `.cut() does not know the direction '${way}'`, "It is 'along' or 'across' the surface.")
  const shares = Array.isArray(parts) ? parts : Array(Math.max(1, Math.round(number(s, 'number of plates', parts)))).fill(1), all = [names].flat()
  return { way, shares, names: [...new Set(all)], pick: i => all[i % all.length], how }
})

// ---------------------------------------------------------------- growing

// Two decisions belong to the grammar and can be exchanged, for things that grow by stricter rules than plants:
//   joint(up, { u, turn, tilt }, now)   the frame of a new piece on its parent
//   draw(world, piece, key)             the random numbers for one setting of one piece. piece has id, name, up, i and level
// Another kind of grammar sets them with rules.from({ ...stateOf(grammar), joint, draw }), and then any method that rebuilds it.
const draw = (world, piece, key) => world.stream(`${addressOf(piece)}:${key}`)
// The address of a piece is its way from the ground, its id. Pieces that are alike share one, without their number: their dice.
const addressOf = ({ id, dice = id }) => dice
const addressed = (it, own, i, dice) => { const id = `${it.id}/${own}#${i}`; return dice === id ? { id } : { id, dice } }

// Which bud is next? With enough time, the order does not matter. With a budget, it decides the shape.
const NEXT = {
  oldest: buds => buds.shift(),
  newest: buds => buds.pop(),
  largest: buds => { let best = 0; for (let k = 1; k < buds.length; k++) if (buds[k].size > buds[best].size) best = k; return buds.splice(best, 1)[0] },
}

// #region develop
// A bud is a name that waits for its rule. Take one bud after another. Its rule turns it into a piece,
// and what the piece makes are new buds. Stop when no bud is left, or when the budget is spent.
function work(s, world, buds, pieces, leaves = () => false, room = () => true) {
  const limit = resolve(s.levels, world), budget = resolve(s.budget, world)
  while (buds.length && pieces.length < budget) {
    const bud = NEXT[s.order](buds)                          // the oldest, the newest or the largest
    const frame = bud.up ? seat(s, bud) : identity()         // where it sits on its parent
    const { about, ...rule } = ask(s, bud, frame, world)     // run its rule
    if (leaves(bud, rule)) continue                          // a machine (chapter 7) leaves the plants on it for later
    if (bud.level >= limit) rule.makes = []                  // the last level makes nothing, whatever its rule says
    const it = finish(bud, frame, rule, world)
    if (it.module && !room(it)) continue                     // .solid() in chapter 7: something is there already
    pieces.push(it)
    it.up?.kids.push(it)
    for (const line of rule.makes) buds.push(...budsOf(s, it, line, rule.makes, world))
  }
  return buds                                                // buds that got no turn before the budget was spent
}
// #endregion
function develop(s, world) {
  const pieces = [], later = [], aged = world.age != null, room = s.solid ? rooms(world.floor) : undefined
  pieces.waiting = work(s, world, [firstBud(s)], pieces, aged ? (bud, rule) => growsOnMachine(bud, rule) && later.push(bud) : undefined, room)
  // Machines (chapter 7): time passes over what was built, and only then the plants on it grow.
  if (aged) { ruin(pieces, world.age, { ...world, seat: q => seat(s, q) }); pieces.waiting = [...pieces.waiting, ...work(s, world, later, pieces, undefined, room)] }
  pieces.ripe = pieces.reduce((t, q) => Math.max(t, q[FULL].solid ? 0 : q.born + s.days * (q[FULL].young === q.tilt ? 1 : 2.4)), 0)        // the day after which nothing changes
  for (const q of pieces) q[FULL].end = q.end = endOf(q)
  return pose(s, pieces, null)
}
const firstBud = s => ({ name: s.first, id: s.first, up: null, i: 0, n: 1, level: 0, size: 1, u: 0, turn: 0, tilt: 0, young: 0, born: 0, ...s.skin && { room: [0, 1, 0, 1], skin: s.skin, home: identity() } })
const growsOnMachine = (bud, rule) => !rule.module && !bud.room && (bud.up?.module || bud.up?.room)
// The new buds of one line of a rule: of .attach(), of .cut() or of .make().
function budsOf(s, it, line, makes, world) {
  for (const name of line.names ?? [line.name]) if (!(name in s.table)) fail('E180', `the rule for '${it.name}' ${line.list ? 'attaches' : line.way ? 'cuts out' : 'makes'} '${name}', but no rule has that name`, near(name, Object.keys(s.table)))
  return line.list ? attached(s, it, line, makes, world) : line.way ? slices(it, line, makes, world) : children(s, it, line, makes, world)
}

// Run the rule of a bud, and explain what is wrong if it does not return a piece.
function ask(s, bud, frame, world) {
  const about = {
    ...bud, k: bud.n > 1 ? bud.i / (bud.n - 1) : 0, p: world.p, noise: world.noise,
    get rng() { return this.roll ??= s.draw(world, bud, 'rule') },
    ...bud.room && measured(bud),
    get at() { return world.read(frame[12], frame[13], frame[14], `the rule for '${bud.name}'`) },
    get way() { return world.out(unit([frame[4], frame[5], frame[6]])) }, get life() { return inside(world.life, `the rule for '${bud.name}'`, 'life.') },
  }
  const given = s.table[bud.name](piece(about))
  if (kindOf(given) !== 'piece') fail('E183', `the rule for '${bud.name}' returns ${given === undefined ? 'nothing' : `a ${kindOf(given)}`}, not a piece`, given === undefined ? `Write ${bud.name}: it => it.grow(1), without braces around the right side, or with return.` : `Write ${bud.name}: it => it.grow(1).`)
  return stateOf(given)
}

// The buds of one .make() line. Every number of every bud has an address of its own.
function children(s, it, { name, n, how }, makes, world) {
  const same = repeats(makes, m => m.how === how, name)       // a second line with the same name gets ids of its own
  const [low, high] = Array.isArray(how.at) ? how.at : [how.at, how.at]
  let turned = 0                                              // each one is turned from the one before it
  return Array.from({ length: n }, (_, i) => {
    const own = `${name}${same ? '~' + (same + 1) : ''}`, where = addressed(it, own, i, `${addressOf(it)}/${own}${how.alike ? '' : '#' + i}`), k = n > 1 ? i / (n - 1) : 0
    const read = (key, value = how[key]) => {
      if (typeof value === 'number' && value === value) return value
      const v = resolve(value, inside({
        i, n, k, level: it.level, size: it.size, up: it, p: world.p, noise: world.noise, get rng() { return s.draw(world, { ...where, name, up: it, i, level: it.level + 1 }, key) },
        get at() { return world.read(it.frame[12], it.frame[13], it.frame[14], `.make('${name}')`) }, get life() { return inside(world.life, `.make('${name}')`, 'life.') },
      }, `.make('${name}')`))
      if (!Number.isFinite(v)) fail('E185', `the rule for '${it.name}' makes '${name}' with ${key}: ${v}`, 'It has to be a number, or a lambda that returns one.')
      return v
    }
    const u = clamp(n > 1 && low !== high ? read('at', low) + (read('at', high) - read('at', low)) * k : read('at', high))
    return { name, ...where, up: it, i, n, level: it.level + 1, size: it.size * read('size'), u, turn: how.turn === null ? 360 * i / n : (turned += read('turn')), tilt: read('tilt'), young: read('young'), born: it.born + u + read('wait') }
  })
}

const repeats = (makes, here, name) => makes.slice(0, makes.findIndex(here)).filter(m => m.name === name || m.names?.includes(name)).length

// The buds of one .attach() line, one for every socket. All of them draw from one address, so that they are alike:
// the number of the copy is left out of it. Time has an address of its own for every joint.
function attached(s, it, { list, how }, makes, world) {
  return list.flatMap(({ k: socket, name }, i) => {
    const same = repeats(makes, m => m.how === how, name), own = `${name}${same ? '~' + (same + 1) : ''}`, where = addressed(it, own, socket.i, `${addressOf(it)}/${how.alike ? name : `${own}#${socket.i}`}`), { id } = where, n = list.length
    const read = key => { const value = how[key]; if (typeof value === 'number') return value; const v = resolve(value, inside({ i, n, k: n > 1 ? i / (n - 1) : 0, level: it.level, size: it.size, up: it, p: world.p, noise: world.noise, get rng() { return s.draw(world, { ...where, name, up: it, i, level: it.level + 1 }, key) }, at: world.read(it.frame[12], it.frame[13], it.frame[14], `.attach('${socket.name}')`) }, `.attach('${socket.name}')`)); if (!Number.isFinite(v)) fail('E185', `the rule for '${it.name}' attaches '${name}' with ${key}: ${v}`, 'It has to be a number, or a lambda that returns one.'); return v }
    const until = world.fate(id + ':until')(...how.lasts ?? socket.lasts ?? HOLDS[socket.kind] ?? HOLDS.flange), born = it.born + read('wait'), facts = { up: it, socket, i, n, level: it.level + 1, u: 1, turn: notch(socket, read('turn')), tilt: read('tilt'), young: 0, ...socket.kind === 'eye' && { sky: world.sky } }
    const bud = { name, ...where, ...facts, size: it.size * read('size'), born, until, why: how.why }
    // What grows out of the open socket is a plant of its own, so its levels begin at 0 again.
    return how.then && world.age != null ? [bud, { name: how.then, id: id + '+', ...facts, level: 0, turn: 0, tilt: 0, size: 1, born: until }] : [bud]
  })
}

// The buds of one .cut() line. Each has a room: a rectangle of the surface, from u0 to u1 along it and from v0 to v1 across it.
function slices(it, { way, shares, pick, how }, makes, world) {
  const [u0, u1, v0, v1] = it.room, total = shares.reduce((a, b) => a + b, 0), back = undo(it.home)
  let done = 0
  return shares.map((share, i) => {
    const a = done / total, b = (done += share) / total, name = pick(i), same = repeats(makes, m => m.how === how, name), own = `${name}${same ? '~' + (same + 1) : ''}`, where = addressed(it, own, i, `${addressOf(it)}/${own}${how.alike ? '' : '#' + i}`)
    const room = way === 'along' ? [u0 + (u1 - u0) * a, u0 + (u1 - u0) * b, v0, v1] : [u0, u1, v0 + (v1 - v0) * a, v0 + (v1 - v0) * b]
    const home = facing(it.skin, room)
    return { name, ...where, up: it, room, skin: it.skin, home, rest: multiply(back, home), i, n: shares.length, level: it.level + 1, size: it.size, u: 1, turn: 0, tilt: 0, young: 0, born: it.born, until: world.fate(where.id + ':until')(...how.lasts ?? HOLDS.pipe) }
  })
}
// The frame in the middle of a room. Its up is the way the surface faces there.
const facing = (skin, [u0, u1, v0, v1]) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2, e = 1e-3, less = (a, b) => a.map((q, k) => q - b[k]), along = less(skin(u + e, v), skin(u - e, v)), across = less(skin(u, v + e), skin(u, v - e)); return frameOf(skin(u, v), cross(across, along), along) }
// How long and how wide a room is, in meters, measured on the surface.
const measured = ({ room: [u0, u1, v0, v1], skin }) => { const run = at => { let sum = 0, p = at(0); for (let i = 1; i <= 8; i++) { const q = at(i / 8); sum += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q } return sum }; return { long: run(t => skin(u0 + (u1 - u0) * t, (v0 + v1) / 2)), wide: run(t => skin((u0 + u1) / 2, v0 + (v1 - v0) * t)) } }

// A lambda that reads a name that does not exist gets an answer.
const inside = (c, who, of = '') => new Proxy(c, { get(_, key) { if (key in c || typeof key === 'symbol') return c[key]; fail('E190', `${of ? who : `a lambda in ${who}`} reads ${of}${key}, which does not exist`, near(key, Object.keys(c))) } })

// From the facts of the rule to a finished piece.
function finish(bud, frame, rule, world) {
  if (rule.module || bud.room) return solid(bud, frame, rule)
  const { young, ...facts } = bud, length = rule.length * bud.size, width = rule.width * bud.size
  let { bend, aim } = rule
  for (const { goal, share, high } of rule.leans) {            // one after another, each from where the one before it has left the piece
    const [d, k = 1] = goal === 'sky' ? [world.sky] : goal === 'ground' ? [world.landing({ frame, length, bend, aim }, high)] : typeof goal === 'string' ? world.richer(goal, frame, `the rule for '${bud.name}'`) : [world.into(goal)]
    if (d) ({ bend, aim } = towards(frame, { bend, aim }, d, share * k))
  }
  return {
    name: facts.name, level: facts.level, length, width, ...facts, end: width, flat: rule.flat ?? 1, bend, aim, frame, grown: 1, kids: [],
    [FULL]: { length, width, end: width, young },
  }
}
// A piece that was made: it does not bend and does not grow. A module must fit the socket that it is attached to.
function solid(bud, frame, rule) {
  const { young, ...facts } = bud, module = rule.module ? stateOf(rule.module) : null, k = bud.size
  if (module && bud.socket) { const m = stateOf(bud.up.of); check(m.name, bud.socket, rule.module, m.sockets, bud.tilt); if (k !== bud.up.size) fail('E208', `'${module.name}' is attached to '${bud.socket.name}' of '${m.name}' with a size`, 'A module that is made larger or smaller no longer fits. Use its own options.') }
  const length = module ? rule.length * k : measured(bud).long, width = module ? rule.width * k : measured(bud).wide
  const it = { ...facts, of: rule.module ?? null, module, sliced: rule.makes.some(l => l.way), length, width, end: width, bend: 0, aim: 0, frame, grown: 1, wear: null, kids: [], [FULL]: { length, width, end: width, young, solid: true } }
  if (it.sliced) it.until = Infinity                           // a piece that was cut again is no longer there. Its plates fall one by one
  if (bud.room) { const back = undo(bud.home), [u0, u1, v0, v1] = bud.room; it.corners = [0, .25, .5, .75, 1].flatMap(a => [0, .25, .5, .75, 1].map(b => point(back, bud.skin(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b)))) }
  return it
}

// #region rise
// Bend towards the sky by a share of the way that is left. The result is again one even bend.
function towards(frame, { bend, aim }, sky, share) {
  const end = along({ frame, length: 1, bend, aim }), d = [end[4], end[5], end[6]], goal = sky.map(v => Math.sign(share) * v)
  const angle = Math.acos(clamp(dot(d, goal), -1, 1)) * Math.abs(share), axis = unit(cross(d, goal)), side = cross(axis, d)
  const last = d.map((v, i) => v * Math.cos(angle) + side[i] * Math.sin(angle))
  const [x, y, z] = [0, 4, 8].map(k => dot(last, [frame[k], frame[k + 1], frame[k + 2]]))          // seen from the start of the piece
  return { bend: Math.acos(clamp(y, -1, 1)) / DEGREE, aim: Math.atan2(x, z) / DEGREE }
}
// #endregion

// A stem is as wide at its end as the widest piece that goes on from there. Where nothing goes on, it becomes thin.
const endOf = it => { if (it[FULL].solid) return it[FULL].width; const w = Math.max(0, ...it.kids.filter(q => q.u > .99).map(q => q[FULL].width)); return w ? Math.min(w, it[FULL].width) : .35 * it[FULL].width }

// #region age
// The same plant on another day. A piece grows from the day of its birth, and stands on a parent that has grown as well.
// It keeps the tilt of its youth until it is nearly full-grown, and then opens.
function pose(s, pieces, age, c = null) {
  const { days } = s
  for (const it of pieces) {
    if (it[FULL].solid) { if (it.up) it.frame = swung(s, it, seat(s, it), c); continue }
    const full = it[FULL], old = age === null ? Infinity : age - it.born, grown = it.grown = ease(0, days, old), open = ease(.6 * days, 2.4 * days, old)
    it.length = full.length * grown; it.width = full.width * grown; it.end = full.end * grown
    if (it.up) it.frame = swung(s, it, seat(s, it, full.young + (it.tilt - full.young) * open), c)
  }
  return pieces
}
// #endregion
// .pose() bends the joints of some names a little further, for every picture anew. c is the plant, at this moment.
const swung = (s, it, frame, c) => { const bend = c && !it.fixed && s.bends?.[it.name]; if (!bend) return frame; const q = { __proto__: c, i: it.i, n: it.n, level: it.level, piece: it, up: c }; q.t = c.t; return bent(frame, ...bend(q)) }

// ---------------------------------------------------------------- a grammar is a part

const grammar = change => (s, ...args) => regrow({ ...s, ...change(s, ...args) })
const ruled = (table, name, lambda) => {
  if (typeof lambda !== 'function') fail('E181', `the rule for '${name}' is a ${kindOf(lambda)}, not a lambda`, `Write ${name}: it => it.grow(1).`)
  return { ...table, [name]: lambda }
}
const known = (who, name, names) => { if (!names.includes(name)) fail('E182', `${who} names '${name}', but no rule has that name`, near(name, names)) }

const own = {
  rule: grammar((s, name, lambda) => ({ table: ruled(s.table, name, lambda) })),
  limit: grammar((s, levels) => ({ levels })),
  budget: grammar((s, most) => ({ budget: most })),
  seed: grammar((s, seed) => ({ seed })),
  solid: grammar((s, solid = true) => ({ solid })),
  order: grammar((s, order) => { if (!NEXT[order]) fail('E186', `.order() does not know '${order}'`, near(order, Object.keys(NEXT))); return { order } }),
  dress: grammar((s, looks) => { for (const name in looks) known('.dress()', name, Object.keys(s.table)); return { looks: { ...s.looks, ...looks } } }),
  pose: grammar((s, bends) => {
    if (kindOf(bends) !== 'object') fail('E228', `.pose() of a grammar takes a table, not a ${kindOf(bends)}`, 'It says for each name how its joints bend: .pose({ Arm: ({ t, level }) => 5 * Math.sin(t - level) }).')
    for (const name in bends) known('.pose()', name, Object.keys(s.table))
    return { bends: { ...s.bends, ...Object.fromEntries(Object.entries(bends).map(([name, how]) => [name, bendOf(how)])) } }
  }),
  age: grammar((s, age, { days = s.days, years = days } = {}) => ({ age, days: years })),
  skin: grammar((s, skin) => { if (typeof skin !== 'function') fail('E207', `.skin() takes a surface, not a ${kindOf(skin)}`, 'A surface is a lambda (u, v) => [x, y, z], such as vessel({ long: 12 }).'); return { skin } }),
  life: grammar((s, life) => ({ life })),
  cross: grammar((s, other, ...names) => {
    const o = stateOf(other)
    if (!o?.table) fail('E187', `.cross() takes a grammar, not a ${kindOf(other)}`, "Write a.cross(b, 'Leaf'), where b comes from rules(…).")
    for (const name of names.flat()) known('.cross()', name, Object.keys(o.table))
    const take = from => Object.fromEntries(names.flat().filter(n => n in from).map(n => [n, from[n]]))
    return { table: { ...o.table, ...s.table, ...take(o.table) }, looks: { ...o.looks, ...s.looks, ...take(o.looks) } }
  }),
  edit: grammar((s, name, change) => { const all = part.methods.edit({ emits: Object.values(s.looks).filter(l => kindOf(l) === 'part').map(child => ({ child, look: true })) }, name, change).emits, it = all[Symbol.iterator](); return { looks: Object.fromEntries(Object.entries(s.looks).map(([k, l]) => [k, kindOf(l) === 'part' ? it.next().value.child : l])), emits: part.methods.edit(s, name, change).emits, edits: [...s.edits ?? [], [name, change]] } }),
}
export const rules = api('rules', {
  as: 'part',
  start: (first, table) => {
    if (typeof first !== 'string' || kindOf(table) !== 'object') fail('E140', 'rules() takes the name of the first piece, and then the rules', "Write rules('Stem', { Stem: it => it.grow(1) }).")
    known('rules()', first, Object.keys(table))
    let checked = {}
    for (const name in table) checked = ruled(checked, name, table[name])
    return regrow({ ...stateOf(part('plant')), first, table: checked, looks: {}, levels: 10, budget: 1000, order: 'oldest', solid: false, seed: null, age: null, days: 3, life: null, joint, draw })
  },
  methods: { ...own, ...part.methods, ...own },
  gives: {
    ...part.gives,
    names: s => Object.keys(s.table),
    // The pieces of one plant, as data. age is a number of days. seed stands in every address,
    // so tree({ seed: 6 }) is the plant that .seed(6) grows in a place with the usual seed.
    // at and life hold what its rules would read in a scene, such as { at: { damp: 0.6 } }.
    tree: s => asks('tree', { seed: typeof s.seed === 'number' ? s.seed : null, age: null, p: {}, sky: [0, 1, 0], at: {}, life: {} }, ({ seed, age, p, sky, at, life }) => {
      const day = age ?? (typeof s.age === 'number' ? s.age : null), stream = key => random(`1/${seed === null ? '' : `${seed}/`}${key}`)
      const pieces = develop(s, { p, sky, stream, fate: stream, floor: () => 0, age: day, ...surroundings(s, { p, rng: random(`${seed}/life`), life, read: (x, y, z, who) => bench({ x, y, z }, at, who) }) })
      const list = day === null ? pieces : keep(pose(s, pieces, day), q => there(q, day)); let high = null
      return Object.defineProperty(list, 'high', { get: () => high ??= list.reduce((h, q) => Math.max(h, along(q)[13]), 0) })        // how high its highest piece ends, in meters
    }),
    print: s => () => {
      const text = f => { const l = String(f.text ?? f).split('\n'), pad = Math.min(...l.slice(1).filter(r => r.trim()).map(r => r.match(/^ */)[0].length)); return l.map((r, i) => i ? '    ' + r.slice(pad) : r).join('\n') }, wide = Math.max(...Object.keys(s.table).map(n => n.length))
      const worn = s.wears && `.limit(${s.levels}).budget(${s.budget}).dress({\n${Object.entries(s.wears).map(([n, w]) => `  ${n}: ${' '.repeat(wide - n.length)}${w},`).join('\n')}\n})`      // a species also says what it wears
      return `rules('${s.first}', {\n${Object.entries(s.table).map(([n, f]) => `  ${n}: ${' '.repeat(wide - n.length)}${text(f)},`).join('\n')}\n})${worn ?? ''}`
    },
    genes: s => s.genes ?? null,
  },
  docs: {
    $: 'Something that grows by rules. It is a part, so everything that a part can do works here too',
    rule: 'Replace the rule for a name, or add one', limit: 'How many levels deep a part may emit itself, or a grammar may grow', budget: 'The largest number of pieces', seed: 'Grow every copy from the same number, so that all of them are the same plant. A lambda can choose among a few numbers',
    solid: 'No module passes through another one, or into the ground. One that has no room is left out, and its socket stays open',
    order: "Which bud is worked on next: the 'oldest', the 'newest' or the 'largest'", dress: 'A part for each name. It is drawn as long as its piece, so make it one meter long', age: 'How many days old the plant is, or how many years a machine has stood. Without an age, a plant is fully grown and a machine is new. days (or years) is the time that one piece of a plant needs to reach its full size',
    pose: 'How the joints bend at this moment, for each name: a table such as { Arm: ({ t, level }) => 5 * Math.sin(t - level) }. It comes on top of what the rules say',
    skin: 'The surface that .cut() cuts: a lambda (u, v) => [x, y, z], such as vessel({ long: 12 })',
    cross: 'Take the rules with these names, and their parts, from another grammar. The rest stays', life: 'What the rules read as it.life when the plant does not stand in a forest: { age, height, crown, light, bare, lean }', names: 'The names that have a rule', tree: 'The pieces as a list of data. Options: seed, age, p, and at, the values that the rules find where they grow', print: 'The rules as text', genes: 'The numbers that a species was made from',
  },
})
const there = (q, day) => q.born < day || q[FULL].solid && q.born <= 0                 // a machine is there from the first day, and a plant is not
const keep = (pieces, test) => Object.assign(pieces.filter(test), { waiting: pieces.waiting, ripe: pieces.ripe })

// Every change of a grammar gives it a new first emit line, which grows the plant and puts a part on each piece.
function regrow(s) {
  const names = Object.keys(s.table), live = kindOf(s.age) === 'live' || !!s.bends || !!s.driver, { age, ...set } = s.set          // driver: somebody else moves the pieces (movers.js)
  const looks = Object.fromEntries(names.map((name, i) => [name, look(s.looks[name], name, i)]))
  const made = Object.values(looks).filter(l => kindOf(l) === 'part').map(l => stateOf(l).alias)               // a part may have a name of its own, given by .as()
  const where = arrangement.from({ label: 'pieces', refs: [], makes: [...new Set([...names, ...made])], frames: c => spots(s, looks, c) })
  return { ...s, set: live ? { ...set, age: aging(s) } : set, emits: [{ child: part('pieces'), where, grown: true }, ...s.emits.filter(e => !e.grown)] }
}
// A name without a part is drawn as a plain twig, in a color of its own. The parts carry the name, so that over('Leaf', …) finds them.
const COLORS = ['wood', 'moss', 'flower', 'water', 'straw', 'petal', 'mint', 'red']
const bare = {}
const look = (given, name, i) => {
  if (given === null) return null
  const dressed = p => part.from({ ...stateOf(p), alias: stateOf(p).alias ?? name })
  if (kindOf(given) === 'part') return dressed(given)
  if (typeof given === 'function') return q => { const p = given(q); return p && dressed(p) }
  if (given !== undefined) fail('E188', `.dress() takes a part for '${name}', not a ${kindOf(given)}`, 'For example kit.leaf(). null hides these pieces.')
  return dressed(bare[i % 8] ??= twig(COLORS[i % 8]))
}

// ---------------------------------------------------------------- what a plant feels

// A tree that has always stood alone. A forest gives every tree a life of its own.
const ALONE = { age: 80, height: 12, crown: 3.4, light: 1, bare: .1, lean: [0, 0] }
// Everything that a rule can ask about the place where its piece starts. m is the frame of the plant in the world.
function surroundings(s, { life, m = identity(), floor = () => 0, read, ...c }) {
  const place = (x, y, z) => [0, 1, 2].map(k => m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]), start = f => place(f[12], f[13], f[14])
  const out = d => unit([0, 1, 2].map(k => m[k] * d[0] + m[k + 4] * d[1] + m[k + 8] * d[2])), into = d => unit([0, 4, 8].map(k => m[k] * d[0] + m[k + 1] * d[1] + m[k + 2] * d[2]))
  return {
    life: { ...ALONE, ...resolve(s.life, c), ...life }, out, into, read: (x, y, z, who) => read(...place(x, y, z), who),
    // #region richer
    // On which side is there more of something? Compare the values one meter to the right and to the left, and one meter
    // in front and behind. The second result says how clear the difference is: 1 from a difference of 0.2 on.
    richer(name, frame, who) {
      const [x, y, z] = start(frame), value = (a, b) => read(x + a, y, z + b, who)[name]
      const east = value(1, 0) - value(-1, 0), south = value(0, 1) - value(0, -1), difference = Math.hypot(east, south)
      return difference > 1e-6 ? [into([east, 0, south]), Math.min(1, difference / .2)] : [null]
    },
    // #endregion
    // #region landing
    // In which direction must a piece end, so that it comes down to the ground and then follows it? See where it arrives with
    // the bends that it has. The ground there has a slope. A piece that is still above the ground at its end keeps falling
    // towards it, by the height that is left for each length of a piece, so the next pieces come down softly.
    landing(piece, high) {
      const { frame } = piece, last = along(piece), from = start(frame), to = start(last), way = out([last[4], last[5], last[6]])
      const long = Math.hypot(...to.map((v, i) => v - from[i])), flat = Math.hypot(to[0] - from[0], to[2] - from[2]), ahead = Math.hypot(way[0], way[2])
      if (flat < .1 * long || ahead < .1 || !long) return null                   // it goes straight up or down
      const here = floor(from[0], from[2]), slope = Math.atan((floor(to[0], to[2]) - here) / flat)
      const falls = Math.asin(out([frame[4], frame[5], frame[6]])[1]) - slope      // how steeply it starts, compared with the ground
      const left = (from[1] - here - high + long * falls / 2) / 1.5               // how high its end will be
      const angle = slope - clamp(left / long, -1, 1)
      return into([way[0] / ahead * Math.cos(angle), Math.sin(angle), way[2] / ahead * Math.cos(angle)])
    },
    // #endregion
  }
}
// The values that a plant finds in .tree({ at: { … } }), where there is no land.
const bench = (point, at, who) => new Proxy(point, { get(p, name) {
  if (name in p || typeof name === 'symbol') return p[name]
  if (!(name in at)) fail('E112', `${who} reads at.${name}, and nothing here has that name`, `Say what the plant finds: .tree({ at: { ${name}: 0.5 } }).`)
  return kindOf(at[name]) === 'number' ? at[name] : reader(at[name])(p.x, p.z, p.y)
} })

// #region spots
// One spot for each piece that can be seen. It brings the part for its name, and it sits on the piece it grew from.
function spots(s, looks, c) {
  const m = c.host.matrix, sky = [m[1], m[5], m[9]], place = (x, y, z) => [0, 1, 2].map(k => m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12])
  const one = s.seed === null ? null : resolve(s.seed, { __proto__: c, rng: c.stream('seed') })              // the same number for several copies, or an address of its own for each
  const growing = kindOf(s.age) === 'live', moving = growing || !!s.bends || !!s.driver, age = growing || s.age === null ? null : resolve(s.age, { __proto__: c, rng: c.stream('age') }), tall = Math.hypot(m[4], m[5], m[6])
  const floor = (x, z) => { const [X, Y, Z] = place(x, 0, z); return (c.host.floor(X, Z) - Y) / tall }                                // the ground, as the machine sees it
  const world = { p: c.p, noise: c.noise, sky: unit(sky), age, floor, fate: key => c.stream(one === null ? key : `${one}/${key}`), stream: one === null ? key => c.stream(key) : key => random(`${c.world}/${one}/${key}`), ...surroundings(s, { p: c.p, at: c.at, i: c.i, up: c.up, rng: c.stream('life'), life: c.life ?? {}, m, floor: c.host.floor, read: c.host.read }) }
  let tree = develop(s, world)
  if (age !== null) tree = pose(s, tree, age).filter(q => there(q, age))
  if (moving) c.host.tree = tree                              // the stage asks for its pose again and again
  if (moving && !growing) tree.day = age
  for (const name in looks) if (s.looks[name] && tree.some(q => q.name === name && !q[FULL].solid) && !tree.some(q => q.name === name && q.length > 0)) fail('E189', `'${name}' has a part, but its rule gives it no length`, `Write ${name}: it => it.grow(0.4), so that the part has a size.`)

  const list = [], at = new Map(), keys = new Map(), covers = new Map()
  // Pieces that wear the same skin become one copy (chapter 10). It comes first, because the others grow on it.
  for (const q of tree) { const whole = kindOf(looks[q.name]) === 'part' && stateOf(looks[q.name]).whole; if (whole && q.length > 0) covers.set(whole, [...covers.get(whole) ?? [], q]) }
  if (covers.size && moving) fail('E191', 'a skin cannot follow a live age', 'Give the plant a fixed age, such as .age(6), or dress its pieces with kit.stem().')
  const from = new Map(); let most = 1e-6                       // how far a piece begins from the root, and how far the farthest tip is
  if (covers.size) for (const q of tree) { from.set(q, q.up ? from.get(q.up) + q.u * q.up.length : 0); most = Math.max(most, from.get(q) + q.length) }
  for (const pieces of covers.values()) {
    for (const q of pieces) at.set(q, { on: list.length, u: null })
    list.push({ m: identity(), u: 0, id: 'skin' + list.length, i: 0, n: 1, level: 0, part: looks[pieces[0].name], piece: { name: pieces[0].name, pieces } })
  }
  for (const q of tree) {
    if (at.has(q)) continue
    const given = q.sliced ? null : q.module && s.looks[q.name] !== null || q.room && s.looks[q.name] === undefined ? ownLook(q, s) : looks[q.name], p = typeof given === 'function' && kindOf(given) !== 'part' ? given(q) : given
    if (!p || !(q.length > 0)) { const up = at.get(q.up); at.set(q, { on: up?.on, u: up?.u === null ? (from.get(q.up) + q.u * q.up.length) / most : up?.u ?? 0 }); continue }           // not drawn: what grows from it sits on its parent
    const host = at.get(q.up), u = host?.u === null ? (from.get(q.up) + q.u * q.up.length) / most : host?.u ?? q.u
    at.set(q, { on: list.length })
    const pose = () => scaled(q.frame, q.room ? 1 : q.module ? q.size : Math.max(q.length, 1e-6)), heir = stateOf(p).joined && q.up?.name === q.name && q.u > .99 && !q.up.heir && (q.up.heir = q)
    keys.set(q, heir ? keys.get(q.up) : c.stream(q.id + ':line')())                    // a stem that goes on is one body, so no line is drawn across it
    list.push({ m: pose(), u, id: q.id, i: q.i, n: q.n, level: q.level, part: p, on: host?.on, piece: q, life: world.life, key: keys.get(q), pose: moving ? pose : null })
  }
  return list
}
// #endregion
// A built piece brings its own look, and null hides it. A plate is drawn as a plate, unless it is dressed. A piece that was cut again is gone.
const ownLook = (q, s) => (s.edits ?? []).reduce((p, [name, change]) => stateOf(p).name === name || stateOf(p).alias === name ? change(p) : p.edit(name, change), part.from({ ...(q.module ?? stateOf(PANEL)), alias: q.name, ...q.wear !== null && { set: { ...(q.module ?? stateOf(PANEL)).set, wear: q.wear } } }))
const PANEL = panel()
const scaled = (m, k) => m.map((v, i) => i < 12 ? v * k : v)

// A live age: the stage runs this for every picture. Each piece then takes its new frame from its own pose.
const aging = s => live(c => {
  const tree = c.host?.tree
  if (!tree) return null                                      // the plant is being placed, and has no pieces yet
  if (s.driver) { s.driver(tree, c); return c.t }
  const day = kindOf(s.age) === 'live' ? Math.min(stateOf(s.age).lambda(c), tree.ripe) : tree.day
  if (day !== tree.day || s.bends) pose(s, tree, tree.day = day, c)
  return s.bends ? c.t : day
})

// ---------------------------------------------------------------- how much light a leaf gets

// #region light
// Light falls straight down on a fine grid of squares. The highest leaf above a square takes its light.
// Only the pieces with one name count, and that is Leaf unless another name is given.
// The result is the share of the light that the leaves would get if none of them stood in the shadow of another.
export function light(pieces, name = 'Leaf', { cells = 160 } = {}) {
  const leaves = pieces.filter(q => q.name === name), names = [...new Set(pieces.map(q => q.name))]
  if (!leaves.length) fail('E191', `light() finds no piece with the name '${name}'`, `${near(name, names)} Write light(tree, '${names.includes('Flower') ? 'Flower' : names.at(-1)}') to measure other pieces.`)
  const reach = Math.max(1e-6, ...leaves.flatMap(q => [0, .5, 1].map(u => { const f = along(q, u); return Math.max(Math.abs(f[12]), Math.abs(f[14])) + q.width / 2 })))
  const top = new Float64Array(cells * cells).fill(-Infinity), owner = new Int32Array(cells * cells).fill(-1), alone = leaves.map(() => 0), lit = leaves.map(() => 0)
  leaves.forEach((leaf, n) => {
    const seen = new Set()
    for (let a = 0; a <= 60; a++) {
      const u = a / 60, f = along(leaf, u), half = leaf.width / 2 * Math.sin(Math.PI * Math.min(1, .04 + .96 * u)) ** .7
      for (let b = -24; b <= 24; b++) {
        const v = b / 24 * half, x = f[12] + f[0] * v, y = f[13] + f[1] * v, z = f[14] + f[2] * v
        const i = Math.floor((x / reach + 1) / 2 * cells), j = Math.floor((z / reach + 1) / 2 * cells), q = j * cells + i
        if (i < 0 || j < 0 || i >= cells || j >= cells) continue
        seen.add(q)
        if (y > top[q]) { top[q] = y; owner[q] = n }
      }
    }
    alone[n] = seen.size
  })
  for (const n of owner) if (n >= 0) lit[n]++
  leaves.forEach((leaf, n) => { leaf.light = alone[n] ? lit[n] / alone[n] : 0 })
  return lit.reduce((a, b) => a + b, 0) / Math.max(1, alone.reduce((a, b) => a + b, 0))
}
// #endregion
