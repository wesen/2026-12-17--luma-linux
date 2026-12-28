// Joints: modules, and the places where they fit together.
// A module is a part that knows with which end it is attached itself (its plug), and where others can be attached to it
// (its sockets). A socket and a plug are frames with a kind and a width. To attach a module, its plug is laid on a socket.
import { api, part, asks, fail, nearest, kindOf, stateOf, compile, arrangement, compose, multiply, identity, point, frame, dot, unit, hash } from './core.js'

const place = ({ at, turn, tilt }) => compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], turn, tilt, 0, 0, 0, 1)

// #region undo
// The frame that takes another one back. A frame turns first and then moves. Undoing it moves back first, and then turns back.
export function undo(m) {
  // To turn back is to ask how far something goes along each of the three directions. Every answer is a sum of three products
  // with one direction. So the directions, which were the columns of the frame, are the rows of the one that takes it back.
  const back = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1]
  const [x, y, z] = point(back, [-m[12], -m[13], -m[14]])
  return [...back.slice(0, 12), x, y, z, 1]
}
// #endregion

// Round a number to the nearest multiple of a fixed distance.
export const snap = (value, step) => step ? +(Math.round(value / step) * step).toFixed(6) : value

// ---------------------------------------------------------------- plugs and sockets

// In how many positions can a plug be turned in a socket of this kind? A flange has eight bolts. A pin and an eye turn freely.
const WAYS = { flange: 8, pipe: 12 }
// How many years a joint of this kind holds: the shortest and the longest time.
export const HOLDS = { flange: [170, 950], pipe: [60, 620], pin: [90, 560], eye: [40, 420] }

const where = (who, defaults) => asks(who, { kind: 'flange', wide: 1, at: [0, 0, 0], turn: 0, tilt: 0, ...defaults }, how => how)
const plugged = where('plug'), socketed = where('socket', { ring: 1, ways: null, bears: false, lasts: null })
const words = k => `${/^[aeiou]/.test(k.kind) ? 'an' : 'a'} ${k.kind} of ${k.wide} m`
const listed = sockets => [...new Set(sockets.map(k => k.name))].map(name => { const all = sockets.filter(k => k.name === name); return `${name} (${all.length > 1 ? all.length + ' times ' : ''}${words(all[0])})` }).join(', ')
export const fits = (socket, plug) => socket.kind === plug.kind && Math.abs(socket.wide - plug.wide) < .001

// #region open
// The sockets with this name that nothing is attached to yet. 'side' means all of them, and 'side#2' means only number 2.
export function open(owner, { sockets, taken = [] }, name) {
  const [word, number] = String(name).split('#'), all = sockets.filter(k => k.name === word)
  if (!all.length) { const near = nearest(word, sockets.map(k => k.name)); fail('E200', `'${owner}' has no socket called '${word}'`, `${near ? `Did you mean '${near}'? ` : ''}${sockets.length ? `Its sockets are ${listed(sockets)}.` : 'It has no sockets at all.'}`) }
  const asked = number === undefined ? all : all.filter(k => k.i === +number)
  if (!asked.length) fail('E200', `'${owner}' has no socket called '${name}'`, `It has ${all.length} of them, from '${word}#0' to '${word}#${all.length - 1}'.`)
  const free = asked.filter(k => !taken.includes(k))
  if (!free.length) fail('E201', `every '${name}' of '${owner}' is taken`, 'Only one thing can be attached to a socket.')
  return free
}
// #endregion

// Does this module fit there? If not, say what is wrong and where it would fit.
export function check(owner, socket, child, sockets, tilt = 0) {
  const s = stateOf(child), plug = s?.plug
  if (!plug) fail('E202', `'${s?.name}' has no plug, so it cannot be attached to '${owner}'`, 'It can only stand on the ground, or carry others.')
  if (!fits(socket, plug)) {
    const good = sockets.filter(k => fits(k, plug))
    fail('E203', `'${s.name}' does not fit '${socket.name}' of '${owner}': ${words(plug)} does not go on ${words(socket)}`, good.length ? `It fits ${[...new Set(good.map(k => `'${k.name}'`))].join(' and ')}.` : `The sockets of '${owner}' are ${listed(sockets)}.`)
  }
  if (tilt && socket.kind !== 'pin') fail('E204', `'${s.name}' cannot be tilted in '${socket.name}' of '${owner}'`, `${words(socket)[0].toUpperCase() + words(socket).slice(1)} holds it straight. Only a pin can be tilted.`)
}
// Which way is up, seen from the copy that something is attached to?
const skyOf = c => { const m = c.host?.matrix; return m ? unit([m[1], m[5], m[9]]) : [0, 1, 0] }
// The nearest turn that the bolts of a socket allow.
export const notch = (socket, turn) => { const ways = socket.ways ?? WAYS[socket.kind] ?? 0; return ways ? snap(turn, 360 / ways) : turn }

// What hangs in an eye hangs straight down, wherever the eye points. sky is the way up, seen from the owner of the eye.
export function hang(m, sky = [0, 1, 0]) {
  const level = d => d.map((v, k) => v - sky[k] * dot(d, sky)), out = level([m[4], m[5], m[6]])
  return frame([m[12], m[13], m[14]], sky.map(v => -v), Math.hypot(...out) > .1 ? out : level([m[8], m[9], m[10]]))
}

// ---------------------------------------------------------------- a module

// #region module
export const module = api('module', {
  as: 'part',
  start: name => ({ ...stateOf(part(name)), plug: null, seat: null, sockets: [], taken: [], provides: [], wants: [] }),
  methods: {
    ...part.methods,
    // The end with which it is attached. seat is this frame taken back, and the engine draws the module there.
    plug: (s, how) => { const p = plugged(how), m = place(p); return { plug: { ...p, m }, seat: undo(m) } },
    // Places for others. With ring, the socket is repeated around the up axis.
    socket: (s, name, how) => {
      const k = socketed(how), old = s.sockets.filter(q => q.name === name).length
      return { sockets: [...s.sockets, ...Array.from({ length: k.ring }, (_, i) => ({ ...k, name, i: old + i, m: multiply(compose(identity(), 360 * i / k.ring, 0, 0, 0, 0, 1), place(k)) }))] }
    },
    // Attach another module, by hand: one copy on every open socket with this name.
    attach: asks('attach', { turn: 0, tilt: 0 }, (s, name, child, { turn, tilt }) => {
      const spots = open(s.name, s, name), what = kindOf(child)
      if (what !== 'part' && what !== 'function') fail('E209', `.attach('${name}') of '${s.name}' takes a module, not ${what === 'string' ? `the name '${child}'` : what === 'undefined' || what === 'null' ? what : `a ${what}`}`, what === 'string' ? `By hand, write the module itself: .attach('${name}', gear.cap()). Only a rule attaches names: it.attach('${name}', '${child}').` : `For example .attach('${name}', gear.cap()).`)
      if (what === 'part') check(s.name, spots[0], child, s.sockets, tilt)
      return {
        taken: [...s.taken, ...spots],
        emits: [...s.emits, { child, where: arrangement('sockets', c => spots.map(k => ({ m: compose(k.kind === 'eye' ? hang(k.m, skyOf(c)) : k.m, notch(k, turn), tilt, 0, 0, 0, 1), i: k.i, n: spots.length, id: `${k.name}.${k.i}` }))), configure: kid => (check(s.name, spots[0], kid, s.sockets, tilt), kid) }],
      }
    }),
    gives: (s, ...what) => ({ provides: [...s.provides, ...what] }),
    needs: (s, ...what) => ({ wants: [...s.wants, ...what] }),
  },
  gives: {
    ...part.gives,
    sockets: s => s.sockets.map(({ name, i, kind, wide, m }) => ({ name, i, kind, wide, at: [m[12], m[13], m[14]], out: [m[4], m[5], m[6]] })),
    open: s => [...new Set(s.sockets.filter(k => !s.taken.includes(k)).map(k => k.name))],
    long: s => sizeOf(s).long, wide: s => sizeOf(s).wide,
  },
  docs: {
    $: 'A part that knows where others can be attached to it, and with which end it is attached itself',
    plug: 'The end with which it is attached: { kind, wide, at, turn, tilt }. at is a point, and the direction enters the module there: tilt 0 is up, 90 is forwards',
    socket: "A place for others: a name, and { kind, wide, at, turn, tilt, ring }. The direction leaves the module. ring repeats the socket around the up axis",
    attach: "Put a module on every open socket with this name. 'side#2' means one of them. turn is rounded to what the bolts allow, and only a pin can be tilted",
    gives: 'What this module is good for, in words', needs: 'What it needs from others, in words',
    sockets: 'Its sockets as data', open: 'The names of the sockets that are still free', long: 'Its length from the plug to the far end, in meters', wide: 'Its width, in meters',
  },
})
// #endregion
export const isModule = value => stateOf(value)?.seat !== undefined && kindOf(value) === 'part'

// ---------------------------------------------------------------- the size of a module

// A module is measured before it becomes a piece of a machine. So it is measured as a new one, without moss, and what its
// lambdas read from their piece is the piece of a new machine.
const NEW = { level: 0, size: 1, i: 0, n: 1, k: 0, u: 1, length: 1, width: 1, bend: 0, aim: 0, born: 0, grown: 1, wear: 0 }
const sliders = s => [...Object.values(s.set).filter(v => kindOf(v) === 'param'), ...s.emits.flatMap(({ child }) => kindOf(child) === 'part' ? sliders(stateOf(child)) : [])]          // they count with the value that they have at the start
const asNew = state => compile(part('new').params(...sliders(state)).emit(part.from({ ...state, set: { ...state.set, wear: 0 } }), arrangement('new', () => [{ m: identity(), piece: NEW }])), {})
const remembered = measure => { const known = new WeakMap(); return state => { if (!known.has(state)) { const list = []; known.set(state, list); try { list.push(...measure(state)) } catch (e) { known.delete(state); throw e } } return known.get(state) } }

// Some corners of all its surfaces, measured from its plug. They say how large it is, and how it can lie on the ground.
export const outline = remembered(state => {
  const all = []
  asNew(state).each(n => {
    if (!n.shape) return
    const { position } = n.shape.mesh(), count = position.length / 3, jump = Math.max(1, Math.floor(count / 90))
    for (let i = 0; i < count; i += jump) all.push(point(n.matrix, [position[3 * i], position[3 * i + 1], position[3 * i + 2]]))
  })
  return all
})
const sizeOf = state => { const p = outline(state); return p.length ? { long: Math.max(0, ...p.map(q => q[1])), wide: 2 * Math.max(...p.map(q => Math.hypot(q[0], q[2]))) } : { long: 0, wide: 0 } }
export { sizeOf }

// ---------------------------------------------------------------- is there room?

const CUBE = .25
// Positions all over its surfaces, close enough that no cube between them is missed. Only the first one in each small cube counts. The three numbers of a cube are written behind each other as one number.
const surface = remembered(state => {
  const found = new Map(), step = CUBE * .7, side = 2 ** 17, cube = v => Math.round(v / step) + side / 2
  asNew(state).each(n => {
    if (!n.shape) return
    const { position, index } = n.shape.mesh(), at = i => point(n.matrix, [position[3 * i], position[3 * i + 1], position[3 * i + 2]]), corner = index ? i => at(index[i]) : at, count = index ? index.length : position.length / 3
    for (let i = 0; i + 2 < count; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)], cuts = Math.max(1, Math.ceil(Math.max(far(a, b), far(b, c), far(c, a)) / step))
      for (let j = 0; j <= cuts; j++) for (let k = 0; k <= cuts - j; k++) { const x = a[0] + (b[0] - a[0]) * j / cuts + (c[0] - a[0]) * k / cuts, y = a[1] + (b[1] - a[1]) * j / cuts + (c[1] - a[1]) * k / cuts, z = a[2] + (b[2] - a[2]) * j / cuts + (c[2] - a[2]) * k / cuts, key = (cube(x) * side + cube(y)) * side + cube(z); if (!found.has(key)) found.set(key, [x, y, z]) }
    }
  })
  return [...found.values()]
})

// #region room
// Is there room for a module? Space is divided into small cubes, and a module takes every cube that its surface runs through.
// It has room if none of them is taken already. The module that it is attached to does not count: the two touch at their joint.
export function rooms(floor = () => 0) {
  const taken = new Map(), cube = p => p.reduce((t, v) => t * 4096 + Math.floor(v / CUBE) + 2048, 0)
  return it => {
    const points = surface(it.module).map(p => point(it.frame, p.map(v => v * it.size))), cubes = new Set(points.map(cube))
    const buried = points.filter(([x, y, z]) => y < floor(x, z) - CUBE).length
    if (it.socket && !it.socket.bears && buried > points.length / 8) return false            // only what carries the whole may stand in the ground
    for (const q of cubes) if (taken.has(q) && taken.get(q) !== it.up) return false
    for (const q of cubes) taken.set(q, it)
    return true
  }
}
// #endregion

// ---------------------------------------------------------------- from one socket to another

// The sockets of every copy with this name, in the world. 'Mast.eye' means the sockets called eye of every Mast.
const endsOf = (c, name, origin) => {
  if (Array.isArray(name)) return [{ p: point(c.host.matrix, name), d: [0, 1, 0], node: null }]
  const [who, socket] = name.split('.')
  return c.find(who, origin).flatMap(node => {
    const list = (node.part.sockets ?? []).filter(k => !socket || k.name === socket)
    if (socket && !list.length) fail('E200', `'${who}' has no socket called '${socket}'`, node.part.sockets?.length ? `Its sockets are ${listed(node.part.sockets)}.` : 'It is no module, so it has no sockets.')
    return list.map(k => { const m = multiply(node.matrix, k.m); return { p: [m[12], m[13], m[14]], d: [m[4], m[5], m[6]], node, k } })
  })
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// #region between
// Spots for things that lead from one socket to another. The nearest two are joined first. No socket is used twice,
// and no two copies are joined twice. A spot starts at one end, looks towards the other, and knows where it is: piece.to.
// Its random numbers belong to its two ends, so they stay the same when another spot disappears.
export const between = asks('between', { reach: Infinity, most: Infinity }, (from, to, { reach, most }) => {
  const origin = new Error().stack
  return arrangement('between', c => {
    const a = endsOf(c, from, origin), b = from === to ? a : endsOf(c, to, origin), pairs = [], used = new Set(), joined = new Set(), made = []
    a.forEach((p, i) => b.forEach((q, j) => { if (p !== q && !(p.node && p.node === q.node) && (from !== to || i < j) && far(p.p, q.p) <= reach) pairs.push({ p, q, d: far(p.p, q.p) }) }))
    for (const { p, q, d } of pairs.sort((x, y) => x.d - y.d)) {
      const both = p.node && q.node && [p.node.path, q.node.path].sort().join('|')
      if (made.length >= most || used.has(p) || used.has(q) || both && joined.has(both)) continue
      used.add(p); used.add(q); joined.add(both)
      const m = frame(p.p, [0, 1, 0], [q.p[0] - p.p[0], 0, q.p[2] - p.p[2]]), back = undo(m), turned = v => point([...back.slice(0, 12), 0, 0, 0, 1], v)
      made.push({ m, id: both ? hash(both) : undefined, world: true, host: p.node, piece: { to: point(back, q.p), leaves: turned(p.d), arrives: turned(q.d), length: d, width: .1, wear: p.node?.context.piece?.wear } })
    }
    return made
  }, [from, to].filter(n => !Array.isArray(n)).map(n => n.split('.')[0]))
})
// #endregion
