// Limbs: bones in a row, read forwards and backwards, and legs that carry a body.
// Forwards, the joints are given and the end follows from them. Backwards, the end is given, and the joints have to follow.
import { api, part, asks, fail, nearest, kindOf, stateOf, resolve, live, arrangement, mix, clamp, ease, unit, cross, dot, point, identity, frame } from './core.js'
import { pose, bendOf, bent } from './pose.js'
import { twig } from './organs.js'
import { shortWay } from './session.js'

const DEGREE = Math.PI / 180
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const size = a => Math.hypot(a[0], a[1], a[2])
const between = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
// What is left of the way after dt seconds, as in chapter 4: a rate of 3 closes 95% of it in a second.
const towards = (value, goal, dt, rate) => value + (goal - value) * (1 - Math.exp(-rate * dt))

// ---------------------------------------------------------------- forwards: joints in, points out

// #region forwards
// Every joint bends the frame that it receives from the bone before it, and hands it on at its end.
// So each bone turns with all the bones before it, and one pass from the first to the last is enough.
// bent(frame, forwards, sideways) leans the up of a frame by two angles, and point(frame, [x, y, z]) says where a point of the
// frame is in the world. The last four of the 16 numbers of a frame are its position.
export function forwards(lengths, bends) {
  let here = identity()
  const points = [[0, 0, 0]]
  lengths.forEach((long, i) => {
    here = bent(here, ...bends[i])
    const end = point(here, [0, long, 0])
    points.push(end)
    here = [...here.slice(0, 12), ...end, 1]
  })
  return points
}
// #endregion

// #region frames
// A frame for every bone between these points. Its up leads to the next point. Its front is taken along from bone to bone,
// and turns only as much as the joint does.
export function framesAlong(points, front = [0, 0, 1]) {
  let up = null
  return points.slice(1).map((next, i) => {
    const ahead = unit(minus(next, points[i]))
    if (up) front = taken(front, up, ahead)
    else { front = plus(front, ahead, -dot(front, ahead)); if (size(front) < 1e-6) front = Math.abs(ahead[2]) > .9 ? [0, 1, 0] : [0, 0, 1]; front = unit(plus(front, ahead, -dot(front, ahead))) }
    up = ahead
    return [...cross(up, front), 0, ...up, 0, ...front, 0, ...points[i], 1]
  })
}
// The arrow turns along when a bone goes on in the direction b in place of a.
const taken = (arrow, a, b) => { const k = 1 + dot(a, b); return k < 1e-6 ? arrow : unit(plus(arrow, plus(a, b), -dot(arrow, b) / k)) }
// #endregion

// ---------------------------------------------------------------- backwards: the end in, points out

// #region knee
// Two bones, a and b long, and a foot that is far away from the hip. Where is the knee?
// Go along the straight line to the foot, and then at a right angle to it.
export function triangle(a, b, far) {
  const along = (far * far + a * a - b * b) / (2 * far)
  return { along, out: Math.sqrt(Math.max(0, a * a - along * along)) }
}
// At a right angle means: anywhere on a circle around the line. side is a direction, and of all points on the circle the knee takes
// the one that lies furthest in this direction.
export function knee(hip, foot, [a, b], side = [0, 0, 1]) {
  const way = minus(foot, hip), ahead = unit(way), { along, out } = triangle(a, b, clamp(size(way), Math.abs(a - b) + 1e-6, a + b))
  return plus(plus(hip, ahead, along), aside(side, ahead), out)          // plus(p, direction, meters) goes from p so far in this direction
}
// What is left of side if the share along the line is taken away stands at a right angle to it, as in chapter 10. If nothing is left,
// because side points along the line, cross() finds some direction at a right angle to both.
const aside = (side, ahead) => { const s = plus(side, ahead, -dot(side, ahead)); return size(s) > 1e-6 ? unit(s) : unit(cross(ahead, Math.abs(ahead[0]) > .9 ? [0, 0, 1] : [1, 0, 0])) }
// #endregion

// #region pull
// More than two bones. Put the end where it shall be, and let it pull the others after it, one after the other. Now the
// beginning has moved. Put it back, and let it pull the others again. Every round brings the end nearer to its goal.
const beside = (from, to, long) => plus(from, unit(minus(to, from)), long)            // on the way from one point to another, long meters from the first
export function pull(points, lengths, goal, { rounds = 10, near = .001 } = {}) {
  const p = points.map(q => [...q]), start = points[0], last = lengths.length
  for (let k = 0; k < rounds && size(minus(p[last], goal)) > near; k++) {
    p[last] = goal
    for (let i = last - 1; i >= 0; i--) p[i] = beside(p[i + 1], p[i], lengths[i])
    p[0] = start
    for (let i = 0; i < last; i++) p[i + 1] = beside(p[i], p[i + 1], lengths[i])
  }
  return p
}
// #endregion

// #region arch
// More than two bones, and a side. All joints lie on one circle, so every joint bends by the same share, and the bones make an arch
// that leads from the start to the goal. Only one number is missing: how strongly the circle is curved. A curve of 0 is a straight
// line, and a curve of 1 is a circle with a radius of 1 meter.
export function arch(start, goal, lengths, side) {
  const way = minus(goal, start), long = lengths.reduce((a, b) => a + b, 0), ahead = unit(way), out = aside(side, ahead)
  const far = clamp(size(way), .02 * long, .9999 * long)                                        // what is further away than the bones reach is not reached
  const turns = curve => lengths.map(l => 2 * Math.asin(Math.min(1, l * curve / 2)))            // the part of the circle that each bone covers, as an angle
  // The stronger the curve, the nearer is the end to the start. Try the middle between a curve that is too weak and one that is too
  // strong, and keep the half in which the right one lies. After 40 halvings nothing is left to improve.
  let low = 1e-6, high = 2 / Math.max(...lengths)
  for (let k = 0; k < 40; k++) {
    const curve = (low + high) / 2, all = turns(curve).reduce((a, b) => a + b, 0)
    if (all < 2 * Math.PI && 2 / curve * Math.sin(all / 2) > far) low = curve; else high = curve
  }
  // Lay the bones on this circle. The first one leaves the line by half of all angles, and each joint turns back by a share of them.
  const t = turns(low); let angle = t.reduce((a, b) => a + b, 0) / 2, p = start
  return [start, ...lengths.map((l, i) => { angle -= t[i] / 2; p = plus(plus(p, ahead, l * Math.cos(angle)), out, l * Math.sin(angle)); angle -= t[i] / 2; return p })]
}
// #endregion

// A point or a direction of the world, seen from a frame, which may be scaled.
const seen = (m, p) => { const d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]]; return [0, 4, 8].map(k => (m[k] * d[0] + m[k + 1] * d[1] + m[k + 2] * d[2]) / (m[k] ** 2 + m[k + 1] ** 2 + m[k + 2] ** 2)) }
const facing = (m, d) => unit([0, 4, 8].map(k => (m[k] * d[0] + m[k + 1] * d[1] + m[k + 2] * d[2]) / Math.hypot(m[k], m[k + 1], m[k + 2])))

// ---------------------------------------------------------------- a chain is a part

// A group that the library adds for itself is not counted among the copies of a scene.
const quiet = made => chain.from({ ...stateOf(made), quiet: true })
const usual = { long: 1, wide: null }
// The bones as data. A pair of numbers goes from the first bone to the last.
const bonesOf = asks('chain', usual, (given, { long, wide }) => {
  const list = Array.isArray(given) ? given : null, n = list ? list.length : Math.round(given)
  if (!(n > 0)) fail('E222', `chain() takes a list of lengths, or a number of bones, not ${list ? 'an empty list' : given}`, 'For example chain([1.2, 1, 0.6]), or chain(12, { long: 0.3 }).')
  const read = (value, i, k) => typeof value === 'function' ? value({ i, n, k }) : Array.isArray(value) ? mix(value[0], value[1], k) : value
  const lengths = Array.from({ length: n }, (_, i) => list ? list[i] : read(long, i, n > 1 ? i / (n - 1) : 0))
  lengths.forEach((l, i) => { if (!(l > 0)) fail('E222', `bone ${i} of a chain is ${l} meters long`, 'Every bone needs a length above 0.') })
  return { n, lengths, widths: Array.from({ length: n + 1 }, (_, i) => wide === null ? lengths[Math.min(i, n - 1)] / 8 : read(wide, i, i / n)) }
})
const reaching = asks('reach', { side: null, share: 1, rate: Infinity, rounds: 12 }, (goal, how) => ({ goal, ...how }))
const trailing = asks('trail', { weight: 1, stiff: 0, air: 1.2, radius: 0 }, how => how)
const ending = asks('end', { up: null, front: null }, (what, how) => { if (kindOf(what) !== 'part') fail('E223', `.end() takes a part, not a ${kindOf(what)}`, 'For example .end(kit.lantern()).'); return { part: what, ...how } })
const looks = given => given.map(p => { if (kindOf(p) !== 'part' && typeof p !== 'function') fail('E223', `.dress() takes parts, not a ${kindOf(p)}`, 'One for each bone, or a lambda that returns one. The last part is used for all further bones.'); return p })

// Every change of a chain gives it a new first emit line, which puts a part on each bone.
const own = change => (s, ...args) => strung({ ...s, ...change(s, ...args) })
function strung(s) {
  const moves = s.posed && s.posed.live || s.goal || s.free
  const where = arrangement.from({ label: 'bones', refs: [], makes: ['Bone'], frames: c => bonesIn(s, c) })
  // The stage runs the live setting for every picture. It only says that the chain has to be bent again. That happens when the
  // first bone asks for its frame, because only then it is known where the body has gone.
  const { bones: _, ...set } = s.set
  return { ...s, set: moves ? { ...set, bones: live(c => { if (c.host?.run) c.host.run.due = true; return c.t }) } : set, emits: [{ child: part('bones'), where, strung: true }, ...s.emits.filter(e => !e.strung)] }
}

// #region chain
export const chain = api('chain', {
  as: 'part',
  start: (bones, how) => strung({ ...stateOf(part('chain')), bones: bonesOf(bones, how), posed: null, goal: null, free: null, looks: [], last: null }),
  methods: {
    ...part.methods,
    pose: own((s, given) => ({ posed: { bend: bendOf(given), live: !['list', 'number'].includes(kindOf(given)) } })),
    reach: own((s, goal, how) => ({ goal: reaching(goal, how) })),
    trail: own((s, how) => ({ free: trailing(how) })),
    dress: own((s, ...parts) => ({ looks: looks(parts) })),
    end: own((s, what, how) => ({ last: ending(what, how) })),
    edit: own((s, name, change) => { const inside = parts => part.methods.edit({ emits: parts.map(child => ({ child })) }, name, change).emits.map(e => e.child); return { looks: inside(s.looks), last: s.last && { ...s.last, part: inside([s.last.part])[0] }, emits: part.methods.edit(s, name, change).emits } }),
  },
  gives: {
    ...part.gives,
    points: s => (t = 0) => bend(alone(s, t)).points,
    frames: s => (t = 0) => bend(alone(s, t)).frames,
    length: s => s.bones.lengths.reduce((a, b) => a + b, 0),
  },
  docs: {
    $: 'Bones in a row, each on the end of the one before it. A chain is a part, so everything that a part can do works here too',
    pose: 'How much every joint is bent: a list of degrees, a lambda such as ({ i, t }) => …, or a pose. Without it the chain is straight',
    reach: "Bend the joints until the end is there: a point [x, y, z] measured from the start, the name of somebody, or a lambda that returns a position in the world. side is the direction in which it bends, share how far it follows, from 0 to 1, and rate how fast",
    trail: 'Only the start is held. Everything behind it hangs and is dragged along. weight is how heavy it is, stiff how strongly it goes back to its pose, air how much the air slows it, and radius keeps it so far above the ground',
    dress: 'A part for each bone, or a lambda that returns one. Each is drawn as long as its bone. The last one is used for all further bones',
    end: 'What sits on the end of the last bone, such as a hand or a lantern. up is a direction of the world in which it stays upright',
    points: 'Where the joints are, and the end, as a list of [x, y, z]. A number is the time in seconds', frames: 'The frame of every bone', length: 'All bones together, in meters',
  },
})
// #endregion

// What a pose reads about one joint. up is the chain, and level is the number of the joint.
const jointsOf = (s, c) => s.bones.lengths.map((_, i) => Object.assign(Object.create(c), { i, n: s.bones.n, level: i, up: c, t: 0, path: `${c.path}/joint${i}`, draw: null, piece: null }))
const alone = (s, t) => { const c = { t, i: 0, n: 1, near: () => [], up: null, path: 'chain', host: { matrix: identity(), floor: () => -Infinity } }; const run = { s, c, joints: jointsOf(s, c) }; run.joints.forEach(q => { q.k = q.n > 1 ? q.i / (q.n - 1) : 0 }); return run }

// #region bend
// Bend a chain for this moment. First comes its pose. Then the end reaches for its goal, and then what is loose follows.
function bend(run) {
  const { s, c, joints } = run, { lengths } = s.bones, world = c.host.matrix
  const bends = joints.map(q => { q.t = c.t; q.setting = 'pose'; return s.posed ? s.posed.bend(q) : [0, 0] })
  let points = forwards(lengths, bends), front = [0, 0, 1]
  const dt = clamp(c.t - (run.t ?? c.t), 0, .1); run.t = c.t
  if (s.goal) ({ points, front } = reached(run, points, world, dt))
  if (s.free) points = trailed(run, points, world, dt)
  run.points = points; run.frames = framesAlong(points, front)
  return run
}
// #endregion

function reached(run, rest, world, dt) {
  const { s: { goal: how, bones: { lengths } }, c } = run, end = rest.at(-1)
  let goal = kindOf(how.goal) === 'live' ? stateOf(how.goal).lambda(c) : typeof how.goal === 'function' ? how.goal(c) : how.goal
  if (typeof goal === 'string') { const n = c.near(goal)[0]; goal = n ? { x: n.node.matrix[12], y: n.node.matrix[13], z: n.node.matrix[14] } : null }
  // A list is measured from the start of the chain. An object with x, y and z is a position in the world.
  goal = goal === null || goal === undefined || goal === false ? end : Array.isArray(goal) ? goal : seen(world, [goal.x, goal.y ?? 0, goal.z])
  if (!goal.every(Number.isFinite)) fail('E224', `.reach() got the point [${goal}]`, 'It needs three numbers: [x, y, z], or an object with x, y and z.')
  const share = resolve(how.share, c)
  if (share < 1) goal = between(end, goal, share)
  const rate = resolve(how.rate, c)                          // the goal is followed as in chapter 4: what is left of the way becomes smaller by the same share in every second
  run.aim = rate < Infinity && run.aim ? between(run.aim, goal, 1 - Math.exp(-rate * dt)) : goal
  goal = run.aim
  const side = how.side ? typeof how.side === 'function' ? how.side(c) : how.side : null, front = [0, 0, 1]
  if (size(minus(goal, end)) < 1e-6 && !side) return { points: rest, front }
  if (size(goal) < 1e-6) goal = [0, 1e-3, 0]
  if (lengths.length === 2 || side) {                         // one side decides. Without one, the knee stays on the side where the pose has it
    const ahead = unit(goal), bow = minus(rest[1], unit(end).map(v => v * dot(rest[1], unit(end)))), out = side ?? (size(bow) > 1e-4 ? bow : front)
    const points = lengths.length === 2 ? [[0, 0, 0], knee([0, 0, 0], goal, lengths, out), ahead.map(v => v * clamp(size(goal), Math.abs(lengths[0] - lengths[1]), lengths[0] + lengths[1]))] : arch([0, 0, 0], goal, lengths, out)
    return { points, front: cross(unit(cross(aside(out, ahead), ahead)), unit(points[1])) }
  }
  const straight = rest.every(p => size(cross(p, unit(goal))) < 1e-4)            // on one line nothing would ever bend: give it a small bow
  return { points: pull(straight ? rest.map((p, i) => plus(p, front, .02 * lengths[0] * i * (rest.length - 1 - i))) : rest, lengths, goal, { rounds: how.rounds }), front }
}

// #region trail
// What is loose keeps moving as it did, falls, and is drawn back to its pose. Then one pull there and back gives every bone its
// length again. There is no goal, so the end pulls from the place to which it has fallen.
function trailed(run, rest, world, dt) {
  const { s: { free, bones: { lengths } }, c } = run, { weight, stiff, air, radius } = free, k = Math.hypot(world[4], world[5], world[6])
  const pose = rest.map(p => point(world, p)), far = run.now && size(minus(run.now[0], pose[0])) > 8 * k
  if (!run.now || far) { run.now = pose; run.old = pose }
  if (dt > 0) {
    const keep = Math.exp(-air * dt), back = 1 - Math.exp(-stiff * dt), ratio = dt / (run.dt ?? dt); run.dt = dt
    const next = run.now.map((p, i) => i ? between([p[0] + (p[0] - run.old[i][0]) * keep * ratio, p[1] + (p[1] - run.old[i][1]) * keep * ratio - 9.8 * weight * dt * dt, p[2] + (p[2] - run.old[i][2]) * keep * ratio], pose[i], back) : pose[0])
    for (let i = lengths.length - 1; i > 0; i--) next[i] = beside(next[i + 1], next[i], lengths[i] * k)
    lengths.forEach((long, i) => {
      let q = beside(next[i], next[i + 1], long * k)
      const low = c.host.floor(q[0], q[2]) + radius
      if (q[1] < low) q = beside(next[i], [q[0], low, q[2]], long * k)
      next[i + 1] = q
    })
    run.old = run.now; run.now = next
  }
  return run.now.map(p => seen(world, p))
}
// #endregion

// How long a part is, measured from its start to its far end. A part without a surface of its own counts as one meter.
const longOf = p => { const { shape } = stateOf(p).set; return kindOf(shape) === 'shape' ? size(shape.spine(1).p) || 1 : 1 }
const scaled = (m, k) => k === 1 ? m : m.map((v, i) => i < 12 ? v * k : v)

// One spot for each bone, and one for what sits on the end.
function bonesIn(s, c) {
  const run = { s, c, joints: jointsOf(s, c), due: false }, { n, lengths, widths } = s.bones, line = c.stream('line')()
  run.joints.forEach((q, i) => { q.piece = { name: 'Bone', id: `Bone#${i}`, i, n, level: i, up: run.joints[i - 1]?.piece ?? null, length: lengths[i], width: widths[i], end: widths[i + 1], bend: 0, aim: 0, size: 1, grown: 1, get frame() { return run.frames[i] } } })
  bend(run); c.host.run = run
  const ask = () => { if (run.due) { run.due = false; bend(run) } }
  const bare = twig('stone'), list = run.joints.map((q, i) => {
    const given = s.looks[Math.min(i, s.looks.length - 1)] ?? bare, p = kindOf(given) === 'part' ? given : given(q)
    if (kindOf(p) !== 'part') fail('E223', `.dress() got a ${kindOf(p)} for bone ${i}`, 'The lambda has to return a part.')
    const k = lengths[i] / longOf(p), st = stateOf(p)
    return { m: scaled(run.frames[i], k), i, n, id: i, level: i, u: 0, part: part.from({ ...st, alias: st.alias ?? 'Bone' }), piece: q.piece, key: st.joined ? line : undefined, pose: () => { ask(); return scaled(run.frames[i], k) } }
  })
  if (s.last) {
    const at = () => {
      const f = run.frames[n - 1], p = run.points[n], m = c.host.matrix, read = (v, or) => { const d = typeof v === 'function' ? v(c) : v; return d ? facing(m, d) : or }
      const up = read(s.last.up, [f[4], f[5], f[6]]), front = read(s.last.front, [f[8], f[9], f[10]])
      return frame(p, up, front)
    }
    const st = stateOf(s.last.part)
    list.push({ m: at(), i: n, n: n + 1, id: 'end', level: n, u: 0, part: part.from({ ...st }), piece: run.joints[n - 1].piece, pose: () => { ask(); return at() } })
  }
  return list
}

// ---------------------------------------------------------------- who is in the air, and when

const half = n => i => i * Math.floor(n / 2) / n % 1                  // every foot half a round after its neighbor, or as near to half as their number allows
const ORDERS = {
  tripod: { legs: 6, duty: .6, lift: half }, trot: { legs: 4, duty: .6, lift: half }, turns: { legs: 5, duty: .7, lift: half },
  wave: { legs: 6, duty: null, lift: n => i => n % 2 ? half(n)(i) : i < n / 2 ? (n / 2 - 1 - i) / n : i / n },
  pace: { legs: 4, duty: .55, lift: n => i => i < n / 2 ? 0 : .5 }, bound: { legs: 4, duty: .5, lift: n => i => Math.min(i, n - 1 - i) % 2 ? .5 : 0 },
}
// The place in a round, from 0 to 1. 2.3 and 0.3 are the same moment.
const phase = x => x - Math.floor(x)

// #region gait
// A round is over when every foot has been lifted once. lift says at which moment of the round that happens, from 0 to 1,
// for every foot. duty is the share of the round that a foot stands on the ground.
export const gait = api('gait', {
  start: asks('gait', { legs: null, duty: null }, (order, how) => {
    if (kindOf(order) === 'list') return { lift: order.map(Number).map(phase), duty: how.duty ?? .6 }
    const known = ORDERS[order]
    if (!known) { const near = nearest(String(order), Object.keys(ORDERS)); fail('E225', `there is no gait called '${order}'`, near ? `Did you mean '${near}'?` : `The gaits are ${Object.keys(ORDERS).join(', ')}. A list such as [0, 0.5, 0, 0.5] makes one of your own.`) }
    const legs = how.legs ?? known.legs
    return { lift: Array.from({ length: legs }, (_, i) => known.lift(legs)(i)), duty: how.duty ?? known.duty ?? 1 - 1 / legs }
  }),
  methods: {
    duty: (s, share) => ({ duty: clamp(share, .05, .98) }),
    late: (s, foot, share) => ({ lift: s.lift.map((v, i) => i === foot ? phase(v + share) : v) }),
    // Moments lie on a circle, so each of them goes the shorter way around.
    mix: (s, other, share) => { const o = stateOf(other); return { duty: mix(s.duty, o.duty, share), lift: s.lift.map((v, i) => phase(v + share * (phase(o.lift[i] - v + .5) - .5))) } },
  },
  gives: {
    legs: s => s.lift.length, moments: s => s.lift, ground: s => s.duty,
    // How far foot i is on its way through the air at this moment of the round, from 0 to 1, or null if it stands.
    air: s => (i, moment) => { const since = phase(moment - s.lift[i]) / (1 - s.duty); return since < 1 ? since : null },
    standing: s => moment => s.lift.map((_, i) => i).filter(i => phase(moment - s.lift[i]) >= 1 - s.duty - 1e-9),
    least: s => Math.min(...Array.from({ length: 240 }, (_, k) => s.lift.filter(v => phase((k + .5) / 240 - v) >= 1 - s.duty).length)),
    // One line for each foot. A # stands for the ground and a dot for the air.
    print: s => (n = 24) => s.lift.map(v => Array.from({ length: n }, (_, k) => phase((k + .5) / n - v) < 1 - s.duty ? '.' : '#').join('')).join('\n'),
  },
  docs: {
    $: "When each foot is in the air: 'tripod', 'trot', 'wave', 'turns', 'pace', 'bound', or a list with a moment for each foot, from 0 to 1. Feet are counted once around the body",
    duty: 'The share of a round that every foot stands on the ground, from 0 to 1', late: 'Lift one foot later, by a share of the round', mix: 'Go over to another gait, by a share from 0 to 1',
    legs: 'For how many legs it is', moments: 'When each foot is lifted, from 0 to 1', ground: 'The duty', air: 'How far a foot is on its way at a moment, or null: .air(foot, moment)', standing: 'The feet that stand at a moment', least: 'The smallest number of feet on the ground', print: 'The gait as text: # is the ground, a dot is the air',
  },
})
// #endregion

// ---------------------------------------------------------------- legs

// Points around a body, in the order in which limbs() counts them.
export const around = (n, far, high = 0, from = 180 / n) => Array.from({ length: n }, (_, i) => { const a = (from + 360 * i / n) * DEGREE; return [far * Math.sin(a), high, far * Math.cos(a)] })
// n on each side: down the left side of the body from the front to the back, and up its right side. It looks along z, so its left is
// where x is positive.
export const flanks = (n, wide, high, long) => { const z = i => n > 1 ? long * (.5 - i / (n - 1)) : 0; return [...Array.from({ length: n }, (_, i) => [wide, high, z(i)]), ...Array.from({ length: n }, (_, i) => [-wide, high, z(n - 1 - i)])] }

const SIDES = { out: null, front: [0, .3, 1], back: [0, .3, -1], up: [0, 1, .001] }
// Fit a plane through points, each as [to the right, high, towards us]: how high it is at zero, and how much it rises to the right and towards us.
// The small number keeps two feet from tipping over.
export function plane(list) {
  const n = list.length, middle = [0, 1, 2].map(k => list.reduce((s, p) => s + p[k], 0) / n)
  let xx = 0, zz = 0, xz = 0, xy = 0, zy = 0
  for (const p of list) { const x = p[0] - middle[0], y = p[1] - middle[1], z = p[2] - middle[2]; xx += x * x; zz += z * z; xz += x * z; xy += x * y; zy += z * y }
  const small = 1e-4 * (xx + zz) + 1e-9; xx += small; zz += small
  const all = xx * zz - xz * xz, east = (xy * zz - zy * xz) / all, south = (zy * xx - xy * xz) / all
  return { high: middle[1] - east * middle[0] - south * middle[2], east, south }
}

export const limbs = asks('limbs', {
  hips: [], feet: [], bones: [1, 1], gait: null, reach: .5, lift: .3, seconds: .7, side: 'out', keep: [], over: null, lean: .7, sway: 0, low: 0, wide: null,
}, ({ hips, feet, bones, gait: order, reach, lift, seconds, side, keep, over, lean, sway, low, wide: thick }) => {
  const n = hips.length, long = bones.reduce((a, b) => a + b, 0)
  if (n !== feet.length) fail('E226', `limbs() got ${n} hips and ${feet.length} feet`, 'Every leg needs both: hips: […], feet: […], in the same order around the body.')
  if (order && order.legs !== n) fail('E226', `the gait is for ${order.legs} legs, and this body has ${n}`, `Write gait('wave', { legs: ${n} }), or give a moment for each foot.`)
  hips.forEach((h, i) => { const far = size(minus(feet[i], h)); if (far > long) fail('E227', `leg ${i} is too short: its foot is ${far.toFixed(2)} meters from the hip, and its bones are ${long.toFixed(2)} meters long together`, 'Use longer bones, or bring the foot nearer to the hip.') })
  hips.forEach((h, i) => { const d = minus(feet[i], h), flat = Math.hypot(d[0], d[2]), far = Math.hypot(flat + reach, d[1]); if (far > long) fail('E227', `leg ${i} cannot go as far as its reach: ${reach} meters from its home, the foot is ${far.toFixed(2)} meters from the hip, and the bones are ${long.toFixed(2)} meters long together`, 'Use longer bones or a smaller reach.') })
  const wide = Math.max(1e-6, ...feet.map(f => Math.hypot(f[0], f[2])))
  const sizeOf = self => { const m = self.node.matrix; return Math.round(1e6 * Math.hypot(m[4], m[5], m[6])) / 1e6 }          // the last digits depend on when the last picture was drawn, so they are left out
  const outwards = hips.map((h, i) => { let d = [feet[i][0] - h[0], 0, feet[i][2] - h[2]]; if (size(d) < .05 * long) d = [h[0], 0, h[2]]; return size(d) > 1e-6 ? unit(d) : [0, 0, 1] })
  const sides = hips.map((_, i) => Array.isArray(side) ? side : typeof side === 'function' ? side({ i, n }) : SIDES[side] ?? [outwards[i][0], .5, outwards[i][2]])

  // The home of foot i, as an arrow from the body in the directions of the world. k is how large the body is drawn.
  const arrow = (self, k, i) => { const s = Math.sin(self.heading), c = Math.cos(self.heading), [x, , z] = feet[i]; return { x: k * (x * c + z * s), z: k * (z * c - x * s) } }
  const homeOf = (self, k, i) => { const w = arrow(self, k, i); return { x: self.at.x + w.x, z: self.at.z + w.z } }
  // How fast does every home move, in meters per second? A body that turns on the spot moves them as well. This is averaged over the
  // time of a flight, so that a jerk of the body does not throw a foot about.
  const waysOf = ({ self, dt }, k, usual) => {
    const soon = (old, now) => towards(old ?? 0, now, dt, 2.5 / usual), { x, z } = self.velocity
    self.turning = soon(self.turning, shortWay(self.heading - (self.faced ?? self.heading)) / dt); self.faced = self.heading
    self.going = { x: soon(self.going?.x, x), z: soon(self.going?.z, z) }
    return feet.map((_, i) => { const w = arrow(self, k, i), x = self.going.x + self.turning * w.z, z = self.going.z - self.turning * w.x; return { x, z, fast: Math.hypot(x, z) } })
  }

  // #region step
  // When does a foot leave the ground? This runs once in every step of time. It moves feet, and pushes nobody.
  const step = context => {
    const { self, dt, world } = context, k = sizeOf(self)       // k: how large the body is drawn
    const far = reach * k, usual = seconds * Math.sqrt(k)       // a body twice as large takes strides twice as long, and 1.4 times as slowly
    const home = i => homeOf(self, k, i), all = [...feet.keys()]
    self.feet ??= all.map(i => { const { x, z } = home(i); return { x, y: world.height(x, z), z, up: [0, 1, 0], turn: self.heading, from: null } })
    self.quick ??= 1.6 * reach * (order ? (1 - order.ground) / order.ground : 1) / seconds / Math.sqrt(k) / wide          // a body turns only as fast as its feet can follow
    if (!(dt > 0)) return

    const ways = waysOf(context, k, usual)                      // how fast the home of every foot moves
    const pace = Math.max(...ways.map(w => w.fast), 1e-9)       // the fastest of them, in meters per second
    const still = pace < .06 * far / usual                      // the body stands, or nearly so

    const stands = i => !self.feet[(i + n) % n].from            // counted around the body: after the last foot comes the first again
    const free = i => stands(i - 1) && stands(i + 1)            // both neighbors stand
    // How far is foot i behind its home, in meters? Below 0, it stands ahead of it, and the body still has to pass it.
    const behind = i => {
      const { x, z, fast } = ways[i], h = home(i), dx = h.x - self.feet[i].x, dz = h.z - self.feet[i].z
      if (still) return Math.hypot(dx, dz)
      const along = (dx * x + dz * z) / (fast || 1), beside = (dx * z - dz * x) / (fast || 1)
      return Math.hypot(Math.max(0, along), beside) + Math.min(0, along)
    }

    // While a foot stands, the body goes from reach behind it to reach ahead of it. If this takes less time than the gait
    // needs, the feet in the air have to hurry. duty is the least share of a round that a foot stands.
    const duty = order ? order.ground : .5, air = Math.min(usual, 2 * far * (1 - duty) / duty / pace)

    let called = []
    if (order) {
      // With a gait, a clock decides, and a foot leaves when its moment comes. How fast does the clock run? Each foot has to leave at
      // the latest when it is behind by reach. left is the time until then, in seconds, and until the share of a round until its moment.
      // The foot in the greatest hurry sets the pace. But the clock never runs so fast that the next feet leave before those in the
      // air have arrived.
      const left = i => (stands(i) ? far - behind(i) : (1 - self.feet[i].from.q) * air * ways[i].fast + 2 * far) / (ways[i].fast || 1e-9)
      const until = i => phase(order.moments[i] - self.clock), most = (1 - duty) / air
      self.clock ??= -1e-6
      const before = self.clock, restless = all.some(i => !stands(i) || behind(i) > .35 * far)
      self.clock += dt * (still ? restless ? most : 0 : Math.min(most, Math.max(...all.map(i => until(i) / Math.max(left(i), 1e-6)))))
      called = order.moments.map(m => Math.floor(self.clock - m) > Math.floor(before - m))
    }
    const leaves = i =>
      !stands(i) ? false                                        // it is in the air already
      : stretched(self, k, i) && behind(i) > .3 * far ? free(i) // its leg is too short, so it cannot wait for its turn
      : order ? called[i] && behind(i) > (still ? .2 : -.3) * far            // whoever has just arrived skips a turn
      : behind(i) > (still ? .35 : 1) * far && free(i)          // the rule without a gait: left behind by reach, and both neighbors stand
    for (const i of all.sort((a, b) => behind(b) - behind(a)))  // the one that is furthest behind asks first
      if (leaves(i)) { const { x, y, z, up, turn } = self.feet[i]; self.feet[i].from = { x, y, z, up, turn, q: 0 } }

    self.feet.forEach((foot, i) => { if (foot.from) fly(context, i, { way: ways[i], air, ahead: Math.min(far / pace, 4 * usual), far, k }) })
    if (sway) {                                                 // the weight goes over to the feet that stand, within the time of a flight
      const on = self.feet.filter(f => !f.from), middle = key => on.reduce((s, f) => s + f[key], 0) / Math.max(1, on.length) - feet.reduce((s, _, i) => s + home(i)[key], 0) / n
      self.shift = { x: towards(self.shift?.x ?? 0, sway * middle('x'), dt, 1.6 / usual), z: towards(self.shift?.z ?? 0, sway * middle('z'), dt, 1.6 / usual) }
    }
  }
  // #endregion

  // #region flight
  // The way of a foot through the air. from is where it has left the ground, and from.q the share of the flight that is done.
  const fly = (context, i, { way, air, ahead, far, k }) => {
    const { self, dt, world } = context, foot = self.feet[i], { from } = foot, q = from.q = Math.min(1, from.q + dt / air)
    // Where does it come down? Where its home will be when it arrives, and then ahead seconds later: that is reach meters further.
    const { x, z } = homeOf(self, k, i), late = (1 - q) * air + ahead, put = (x, z) => ({ x, y: world.height(x, z), z })
    // The rules in keep may move this place, for example out of a house.
    const allowed = p => keep.reduce((to, rule) => { const { x, z } = rule({ ...context, self: { ...self, at: to }, from: to, others: (name, within) => world.around(name, { at: to }, within) }); return put(x, z) }, p)
    let to = allowed(put(x + way.x * late, z + way.z * late))
    if (keep.length && from.to && Math.hypot(to.x - from.to.x, to.z - from.to.z) > .3 * far) to = allowed(from.to)          // in the air it does not change its mind
    from.to = to
    // Up, over and down, gently at both ends. It is nearly at its full height before it goes over anything, and as high as it has to be.
    const across = q => ease(.16, .84, q), arc = q => ease(0, .34, q) * ease(0, .34, 1 - q), e = across(q)
    const high = u => { const x = mix(from.x, to.x, u), z = mix(from.z, to.z, u); return Math.max(world.height(x, z), over ? over.at(x, z) : -Infinity) - mix(from.y, to.y, u) }
    const rise = Math.max(lift * k, ...[.2, .24, .29, .36, .43, .5, .57, .64, .71, .76, .8].map(q => high(across(q)) / arc(q) + .3 * lift * k))
    const facing = unit([world.height(to.x - .1 * k, to.z) - world.height(to.x + .1 * k, to.z), .2 * k, world.height(to.x, to.z - .1 * k) - world.height(to.x, to.z + .1 * k)])          // the way the ground faces there
    Object.assign(foot, { x: mix(from.x, to.x, e), y: mix(from.y, to.y, e) + rise * arc(q), z: mix(from.z, to.z, e), up: unit(between(from.up, facing, e)), turn: from.turn + shortWay(self.heading - from.turn) * e, base: mix(from.y, to.y, e) })
    if (q === 1) { foot.from = null; self.node.part.ons.tread?.({ __proto__: context, at: { x: foot.x, y: foot.y, z: foot.z }, foot: i }); world.ear?.(self.node, 'tread', foot) }
  }
  // #endregion

  // Where hip i is in the world, for the frame that the body has now.
  const hipOf = (self, k, i) => {
    const y = unit(self.up ?? [0, 1, 0]), h = self.heading, front = [Math.sin(h), 0, Math.cos(h)], z = unit(plus(front, y, -dot(front, y))), x = cross(y, z), [a, b, c] = hips[i].map(v => v * k), { at, shift } = self
    return [at.x + (shift?.x ?? 0) + a * x[0] + b * y[0] + c * z[0], at.y + (shift?.y ?? 0) + a * x[1] + b * y[1] + c * z[1], at.z + (shift?.z ?? 0) + a * x[2] + b * y[2] + c * z[2]]
  }
  const ankle = (self, k, i) => { const f = self.feet[i], y = feet[i][1] * k; return [f.x + f.up[0] * y, f.y + f.up[1] * y, f.z + f.up[2] * y] }
  const stretched = (self, k, i) => size(minus(ankle(self, k, i), hipOf(self, k, i))) > .97 * long * k

  // #region hold
  // No leg is longer than its bones. Where one is stretched, the body bends down to its foot. If that is not enough, it waits.
  const hold = ({ self, dt = 0 }) => {
    const at = { ...self.at }, k = sizeOf(self), most = .995 * long * k                       // most: how far a foot may be from its hip
    const heading = self.heading + (self.turning ?? 0) * dt                                  // the body will have turned a little further
    if (self.feet) for (let pass = 0; pass < 4; pass++) for (let i = 0; i < n; i++) {         // bending down for one foot can stretch another leg, so ask all of them again
      if (self.feet[i].from) continue                                                        // this one is in the air
      const [x, y, z] = minus(ankle(self, k, i), hipOf({ ...self, at, heading }, k, i)), flat = Math.hypot(x, z)
      if (Math.hypot(flat, y) <= most) continue
      const beside = Math.min(flat, .93 * most), wait = (flat - beside) / (flat || 1)
      at.x += x * wait; at.z += z * wait                                                     // wait: back towards the foot
      at.y += Math.sign(y) * Math.max(0, Math.abs(y) - Math.sqrt(most * most - beside * beside))          // bend down: Pythagoras gives the height that is left
    }
    return at
  }
  // #endregion

  // #region stand
  // The body follows its feet. A plane through all of them gives its height and its lean. A foot in the air counts with base,
  // the height of the line from the place that it has left to the place where it will arrive.
  const stand = context => {
    const { self, dt, world } = context, { at } = self, k = sizeOf(self)          // k: how large the body is drawn
    if (!self.feet) return { x: at.x, y: world.height(at.x, at.z), z: at.z }
    const { high, east, south } = plane(self.feet.map(f => [f.x - at.x, f.from ? f.base ?? f.from.y : f.y, f.z - at.z]))
    // towards goes a share of the way in every step, so the body arrives a little late, as heavy things do. low lets it hang lower.
    const y = self.stood = towards(self.stood ?? high, high, dt, 6 / Math.sqrt(k)), lower = k * (typeof low === 'function' ? low(self) : low)
    // lean is the share of the slope that the body takes over. Usually it is 0.7, for no animal lays itself quite flat on a hill.
    const up = [-east * lean, 1, -south * lean], soon = self.up ? self.up.map((v, i) => towards(v, up[i], dt, 6)) : up
    // At last, hold: no leg may be stretched further than its bones allow.
    return { ...hold({ self: { ...self, up: soon, at: { x: at.x, y: y - lower, z: at.z } }, dt }), up }
  }
  // #endregion

  // #region leg
  // One leg is a chain that reaches for its foot, wherever that stands. Its parts are its bones, and one more is the foot.
  const leg = (...parts) => {
    const footOf = c => c.up?.self?.feet?.[c.i], home = i => minus(feet[i], hips[i])
    const goal = c => { const self = c.up?.self; if (!footOf(c)) return home(c.i); const [x, y, z] = ankle(self, sizeOf(self), c.i); return { x, y, z } }
    const front = c => { const f = footOf(c), [x, , z] = outwards[c.i]; if (!f) return null; const s = Math.sin(f.turn), q = Math.cos(f.turn); return [x * q + z * s, 0, z * q - x * s] }
    const made = chain(bones, { wide: thick }).dress(...parts.slice(0, bones.length)).reach(goal, { side: c => sides[c.i] })
    return quiet(parts[bones.length] ? made.end(parts[bones.length], { up: c => footOf(c)?.up ?? [0, 1, 0], front }) : made)
  }
  // #endregion
  // The speed above which the feet have to hurry, in meters per second, for a body that goes straight ahead: the way that it covers
  // while a foot stands, divided by the least time that a foot has to stand.
  const least = order ? order.ground : .5, fastest = 2 * reach * (1 - least) / (least * seconds)
  return { step, stand, hold, leg, fastest, all: arrangement('limbs', () => hips.map(h => ({ m: frame(h) }))), long, home: feet, hips }
})
