// Movers: bodies that nobody pushes. Their joints swing, some of their points touch the ground, and the ground holds what
// touches it. A body can be measured without being drawn, some hundred times in a second, and what is measured is what is
// seen: measure() and mover() take the same steps.
import { asks, fail, kindOf, stateOf, reader, clamp } from './core.js'
import { pose } from './pose.js'
import { rules, along } from './grow.js'
import { shortWay } from './session.js'

const TURN = 2 * Math.PI, DEGREE = Math.PI / 180, GRAVITY = 9.8

// Math.sin may differ in its last digit from browser to browser, and in a body that falls, such a digit grows until it decides about the
// gait. So a sine is worked out here with sums and products only, and all lengths are rounded to micrometers. Then a search finds the
// same gait on every machine.
const sine = x => { x -= TURN * Math.round(x / TURN); if (x > Math.PI / 2) x = Math.PI - x; else if (x < -Math.PI / 2) x = -Math.PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210 * (1 - q / 272)))))))) }
const cosine = x => sine(x + Math.PI / 2)
const tidy = v => Math.round(v * 1e6) / 1e6 + 0

// ---------------------------------------------------------------- a body as numbers

// A frame, seen from another one: three directions and a point, as twelve numbers.
const seen = (a, b) => {
  const d = [b[12] - a[12], b[13] - a[13], b[14] - a[14]], m = new Float64Array(12)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const v = c < 3 ? [b[4 * c], b[4 * c + 1], b[4 * c + 2]] : d; m[3 * c + r] = tidy(a[4 * r] * v[0] + a[4 * r + 1] * v[1] + a[4 * r + 2] * v[2]) }
  return m
}
// An arm begins where a piece has another name than the first one. ahead and aside say in which direction it leaves the body. Arms are
// counted once around the body, as the feet of chapter 11 are. level is the number of a joint in its arm, and joints is how many there are.
// What points up, such as a crest or a lamp, is no arm. It stays as it is.
const IN_BODY = { arm: null, level: 0 }
function armsOf(tree) {
  const first = tree[0].name, about = new Map(), arms = []
  for (const it of tree) {
    const up = it.up && about.get(it.up), end = along(it, 1)
    if (it.name === first && !up?.arm) { about.set(it, IN_BODY); continue }
    if (up.arm) { const a = { arm: up.arm, level: up.level + 1 }; up.arm.joints = Math.max(up.arm.joints, a.level + 1); up.arm.end = end; about.set(it, a); continue }
    const m = it.up.frame, x = end[12] - m[12], z = end[14] - m[14], long = Math.sqrt(x * x + z * z) || 1, arm = { ahead: tidy(z / long), aside: tidy(x / long), joints: 1, no: 0, order: Math.atan2(tidy(end[12]), tidy(end[14])), from: it.frame, end }
    arms.push(arm); about.set(it, { arm, level: 0 })
  }
  const rises = ({ from, end }) => end[13] - from[13] > .5 * Math.hypot(end[12] - from[12], end[13] - from[13], end[14] - from[14]), down = arms.filter(a => !rises(a))
  for (const [it, { arm }] of about) if (arm && !down.includes(arm)) about.set(it, IN_BODY)
  down.sort((a, b) => a.order - b.order).forEach((a, i) => { a.no = i })
  return { about, arms: down }
}
const known = new WeakMap()
const placeOf = it => {                                       // the same for one piece: where in its arm is this joint?
  let root = it; while (root.up) root = root.up
  if (!known.has(root)) { const tree = [root]; for (const q of tree) tree.push(...q.kids ?? []); known.set(root, armsOf(tree).about) }
  return known.get(root).get(it) ?? IN_BODY
}

// #region skeleton
// Everything about a body that does not change while it moves. The weight of a piece sits in its middle. The points that can touch
// the ground are the ends of all pieces, and two rings of points around whatever is wide.
const bodies = new WeakMap()
export function skeleton(body) {
  const s = stateOf(body)
  if (!s?.table) fail('E230', `a body comes from rules(), not from a ${kindOf(body)}`, "For example rules('Body', { Body: it => it.grow(0.4, 0.6).make('Arm', 5, { tilt: 80 }), Arm: it => it.grow(1) }).")
  if (!bodies.has(s)) bodies.set(s, bonesOf(body.tree({ seed: typeof s.seed === 'number' ? s.seed : 1 })))
  return bodies.get(s)
}
function bonesOf(tree) {
  const n = tree.length, no = new Map(tree.map((it, i) => [it, i])), { about, arms } = armsOf(tree), points = [], room = k => new Float64Array(k)
  const b = { tree, n, arms, about: tree.map(it => about.get(it)), up: new Int32Array(n), rest: room(12 * n), end: room(3 * n), mass: room(n) }
  tree.forEach((it, i) => {
    b.up[i] = it.up ? no.get(it.up) : -1
    b.rest.set(it.up ? seen(it.up.frame, it.frame) : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 12 * i)
    b.end.set(seen(it.frame, along(it, 1)).slice(9), 3 * i)
    b.mass[i] = Math.max(1e-6, tidy(it.length * it.width * it.width * it.flat))
    points.push({ i, at: [...b.end.subarray(3 * i, 3 * i + 3)], round: tidy(Math.max(.015, it.end * it.flat / 2)) })
  })
  tree.forEach((it, i) => {
    if (it.width <= .25 || it.flat < 1) return
    for (const [u, wide] of [[.12, .72], [.5, 1]]) for (let k = 0; k < 6; k++) {
      const m = seen(it.frame, along(it, u)), r = it.width / 2 * wide, a = (k + u) * TURN / 6
      points.push({ i, at: [0, 1, 2].map(q => tidy(m[9 + q] + r * (sine(a) * m[q] + cosine(a) * m[6 + q]))), round: .02 })
    }
  })
  points.push({ i: 0, at: [0, 0, 0], round: .02 })
  const all = b.mass.reduce((x, y) => x + y, 0)
  for (let i = 0; i < n; i++) b.mass[i] /= all
  return Object.assign(b, { pointOf: Int32Array.from(points, p => p.i), spotOf: Float64Array.from(points.flatMap(p => p.at)), round: Float64Array.from(points, p => p.round) })
}
// #endregion

// ---------------------------------------------------------------- a few numbers for all joints

// #region swing
// One swing for a whole body. All arms row against the way that the body wants to go, and rise and fall meanwhile. An arm at the side
// rows by bending to the side, and an arm that points forwards or backwards by bending up and down.
// swings counts how many swings have gone by. lag, next and late are shares of a swing.
const usual = { rate: .5, row: 40, lift: 30, lag: 0, next: .5, late: .75, way: 0 }
export function bendsOf({ row, lift, lag, next, late, way }, { arm, level }, swings, out) {
  if (!arm) { out[0] = out[1] = 0; return out }               // the body itself stays as it is
  const now = TURN * (swings - lag * level - next * arm.no), c = way ? cosine(way * DEGREE) : 1, s = way ? sine(way * DEGREE) : 0
  const rows = row / arm.joints * sine(now), lifts = lift / arm.joints * sine(now - TURN * late)
  out[0] = lifts + rows * (arm.ahead * c + arm.aside * s)     // forwards, which is up and down for an arm
  out[1] = rows * (arm.aside * c - arm.ahead * s)             // to the side
  return out
}
// #endregion
export const swing = asks('swing', usual, numbers => {
  for (const name in usual) if (!Number.isFinite(numbers[name])) fail('E231', `swing() got ${name}: ${numbers[name]}`, 'Each of its settings is a number.')
  const pair = [0, 0]
  return pose.from({ bend: c => [...bendsOf(numbers, placeOf(c.piece), numbers.rate * c.t, pair)], numbers })
})
// Between these limits a body can be expected to find a gait. next and late are round: 0 and 1 are the same moment of a swing.
swing.limits = { rate: [.2, .8], row: [0, 60], lift: [0, 60], lag: [-.2, .2], next: [0, 1, 'round'], late: [0, 1, 'round'] }
const isTune = given => kindOf(given) === 'tune'
const numbersOf = given => kindOf(given) === 'pose' ? stateOf(given).numbers ?? null : kindOf(given) === 'object' ? swing(given) && { ...usual, ...given } : null

// ---------------------------------------------------------------- moving

// #region shape
// The shape of the body at this moment. Every joint takes the frame of the piece before it, bends it, and hands it on, as in a chain.
// Then all points are measured from the middle of the weight.
function shaped(run) {
  const { b, frames: M, bends, now, middle, bend } = run, { n, up, rest, end, mass, pointOf, spotOf } = b
  let cx = 0, cy = 0, cz = 0
  for (let i = 0; i < n; i++) {
    const o = 12 * i, p = 12 * up[i]
    if (p < 0) for (let k = 0; k < 12; k++) M[o + k] = rest[o + k]
    else for (let c = 0; c < 12; c += 3) {                     // the frame of the piece before it, and the place on it
      const x = rest[o + c], y = rest[o + c + 1], z = rest[o + c + 2]
      for (let k = 0; k < 3; k++) M[o + c + k] = M[p + k] * x + M[p + 3 + k] * y + M[p + 6 + k] * z
    }
    if (p >= 0) for (let k = 9; k < 12; k++) M[o + k] += M[p + k]
    bend(i, bends)
    const angle = Math.sqrt(bends[0] * bends[0] + bends[1] * bends[1])
    if (angle > 1e-9) {                                       // the bend, as in chapter 11
      const c = 1 - cosine(angle * DEGREE), s = sine(angle * DEGREE), f = bends[0] / angle, r = bends[1] / angle
      for (let k = o; k < o + 3; k++) { const x = M[k], y = M[k + 3], z = M[k + 6], way = r * x + f * z, lost = c * way + s * y; M[k] = x - r * lost; M[k + 3] = y - c * y + s * way; M[k + 6] = z - f * lost }
    }
    const m = mass[i], x = end[3 * i] / 2, y = end[3 * i + 1] / 2, z = end[3 * i + 2] / 2
    cx += m * (M[o + 9] + M[o] * x + M[o + 3] * y + M[o + 6] * z); cy += m * (M[o + 10] + M[o + 1] * x + M[o + 4] * y + M[o + 7] * z); cz += m * (M[o + 11] + M[o + 2] * x + M[o + 5] * y + M[o + 8] * z)
  }
  middle[0] = cx; middle[1] = cy; middle[2] = cz
  for (let q = 0, p = 0; q < pointOf.length; q++, p += 3) {
    const o = 12 * pointOf[q], x = spotOf[p], y = spotOf[p + 1], z = spotOf[p + 2]
    now[p] = M[o + 9] + M[o] * x + M[o + 3] * y + M[o + 6] * z - cx; now[p + 1] = M[o + 10] + M[o + 1] * x + M[o + 4] * y + M[o + 7] * z - cy; now[p + 2] = M[o + 11] + M[o + 2] * x + M[o + 5] * y + M[o + 8] * z - cz
  }
}
// #endregion

// A swing repeats itself. So the shape is worked out for 48 moments of one swing, and what lies between them is read from this table.
const MOMENTS = 48
function tabled(run) {
  const { b, now } = run, long = now.length, all = b.table ??= new Float64Array(MOMENTS * long), before = run.swings, here = now.slice()
  for (let q = 0; q < MOMENTS; q++) { run.swings = q / MOMENTS; shaped(run); all.set(now, q * long) }
  now.set(here); run.swings = before; run.table = all
}
function looked({ table, now, swings }) {
  const long = now.length, at = swings * MOMENTS, q = Math.floor(at), k = at - q, a = q % MOMENTS * long, b = (q + 1) % MOMENTS * long
  for (let i = 0; i < long; i++) now[i] = table[a + i] + (table[b + i] - table[a + i]) * k
}

const flatland = () => 0
// A body on its way: the middle of its weight, its three directions, its speed, and how fast it turns. The body weighs 1.
function begin(b, given, { at = [0, 0], turn = 0, floor = flatland, holds = .65, table = false } = {}) {
  const n = b.round.length, a = turn * DEGREE, numbers = numbersOf(given)
  const run = {
    b, numbers, floor, holds, level: floor === flatland, t: 0, swings: 0, table: null, bend: null,
    at: [at[0], 0, at[1]], x: [cosine(a), 0, -sine(a), 0, 1, 0, sine(a), 0, cosine(a)], speed: [0, 0, 0], spin: [0, 0, 0],
    frames: new Float64Array(12 * b.n), bends: [0, 0], middle: [0, 0, 0], now: new Float64Array(3 * n), old: new Float64Array(3 * n), weight: new Float64Array(n), touching: [], many: 0,
  }
  if (numbers) run.bend = (i, out) => bendsOf(run.numbers, b.about[i], run.swings, out)
  else {                                                      // any other pose is asked joint by joint
    if (kindOf(given) !== 'pose' && typeof given !== 'function') fail('E232', `a body cannot swing by a ${kindOf(given)}`, 'Pass swing({ … }), its numbers, or a pose.')
    const { bend } = stateOf(kindOf(given) === 'pose' ? given : pose(given)), joints = b.tree.map((piece, i) => ({ piece, i: piece.i, n: piece.n, level: b.about[i].level, up: { i: 0, n: 1 }, t: 0 }))
    run.bend = (i, out) => { if (!b.about[i].arm) { out[0] = out[1] = 0; return } const c = joints[i]; c.t = run.t; const [f, r] = bend(c); out[0] = f; out[1] = r }
  }
  if (table && numbers) { tabled(run); looked(run) } else shaped(run)
  run.old.set(run.now)
  let low = -Infinity; for (let q = 0; q < n; q++) { const [x, y, z] = pointAt(run, q); low = Math.max(low, floor(x, z) + b.round[q] - y) }
  run.at[1] = low                                             // it lies on the ground
  let sum = 0; for (let k = 0; k < 3 * b.n; k++) sum += b.mass[Math.floor(k / 3)] * run.now[k] * run.now[k]
  run.inertia = Math.max(.01, sum * .66)                      // how much it resists being turned
  return run
}
const pointAt = ({ at, x: R, now }, q) => { const a = now[3 * q], b = now[3 * q + 1], c = now[3 * q + 2]; return [at[0] + R[0] * a + R[3] * b + R[6] * c, at[1] + R[1] * a + R[4] * b + R[7] * c, at[2] + R[2] * a + R[5] * b + R[8] * c] }

// #region touch
// Which points touch the ground? For each of them: where it is, seen from the middle of the weight, how fast the swinging moves it,
// and how much a push there changes its speed. A push far from the middle also turns the body.
function touches(run, dt) {
  const { b: { round }, at, x: R, now, old, floor, level, inertia, touching: list, weight } = run, X = at[0], Y = at[1], Z = at[2]
  let m = 0
  for (let q = 0, p = 0; q < round.length; q++, p += 3) {
    const before = weight[q]; weight[q] = 0
    const a = now[p], b = now[p + 1], c = now[p + 2], h = R[1] * a + R[4] * b + R[7] * c - round[q]          // the lowest spot of the point
    if (level && Y + h > .004) continue
    const x = R[0] * a + R[3] * b + R[6] * c, z = R[2] * a + R[5] * b + R[8] * c, deep = (level ? 0 : floor(X + x, Z + z)) - Y - h
    if (deep < -.004) continue
    const u = (a - old[p]) / dt, v = (b - old[p + 1]) / dt, w = (c - old[p + 2]) / dt, t = list[m] ??= {}; m++
    t.q = q; t.x = x; t.y = h; t.z = z; t.before = before
    t.u = R[0] * u + R[3] * v + R[6] * w; t.v = R[1] * u + R[4] * v + R[7] * w; t.w = R[2] * u + R[5] * v + R[8] * w
    t.rise = deep > 0 ? Math.min(1.5, .2 * deep / dt) : deep / dt          // a point that is in the ground comes up, but not at once
    t.up = 1 / (1 + (x * x + z * z) / inertia); t.aside = 1 / (1 + (x * x + h * h + z * z) / inertia)
    t.push = t.toEast = t.toSouth = 0
  }
  run.many = m
}
// #endregion

// #region hold
// The ground pushes every point that touches it: upwards just as hard as is needed to keep it from sinking in, and sideways just as
// hard as is needed to keep it where it is. The push sideways is never more than 0.65 of the push upwards (holds). If that is not
// enough, the point slides. Every push changes what the other points have to do, so all of them are asked six times.
function hold(run) {
  const { speed: v, spin: a, inertia: I, touching, many, holds } = run
  for (let round = 0; round < 6; round++) for (let k = 0; k < many; k++) {
    const t = touching[k], { x, y, z } = t
    const rising = v[1] + a[2] * x - a[0] * z + t.v, push = Math.max(0, t.push - (rising - t.rise) * t.up), more = push - t.push
    t.push = push
    v[1] += more; a[0] -= z * more / I; a[2] += x * more / I
    const east = v[0] + a[1] * z - a[2] * y + t.u, south = v[2] + a[0] * y - a[1] * x + t.w
    let e = t.toEast - east * t.aside, s = t.toSouth - south * t.aside
    const much = Math.sqrt(e * e + s * s), most = holds * push
    if (much > most) { e *= most / much; s *= most / much }
    const de = e - t.toEast, ds = s - t.toSouth
    t.toEast = e; t.toSouth = s
    v[0] += de; v[2] += ds; a[0] += y * ds / I; a[1] += (z * de - x * ds) / I; a[2] -= y * de / I
  }
}
// #endregion

// #region step
// One step of time. The body falls, its joints swing, and what touches the ground is held there. Then it goes where its speed takes it.
function step(run, dt = 1 / 60) {
  const { speed: v, spin: a, at, touching } = run
  run.t += dt; run.swings += dt * (run.numbers?.rate ?? 1); run.old.set(run.now)
  if (run.table) looked(run); else shaped(run)
  v[1] -= GRAVITY * dt
  touches(run, dt)
  run.loud = 0                                                // how fast a point comes down that was in the air until now
  for (let k = 0; k < run.many; k++) { const t = touching[k]; t.loud = t.before ? 0 : -(v[1] + a[2] * t.x - a[0] * t.z + t.v); run.loud = Math.max(run.loud, t.loud) }
  hold(run)
  run.slip = 0
  for (let k = 0; k < run.many; k++) {
    const t = touching[k], share = run.weight[t.q] = t.push / dt / GRAVITY          // the share of the weight that this point carries
    run.slip += share * Math.hypot(v[0] + a[1] * t.z - a[2] * t.y + t.u, v[2] + a[0] * t.y - a[1] * t.x + t.w) * dt
  }
  for (let k = 0; k < 3; k++) { v[k] *= 1 - .15 * dt; a[k] *= 1 - .6 * dt; at[k] += v[k] * dt }
  turned(run.x, a[0] * dt, a[1] * dt, a[2] * dt)
}
// #endregion
// Turn three directions by a small arrow: its length is the angle, and it is the axis.
function turned(R, x, y, z) {
  const p = x * x + y * y + z * z, q = Math.sqrt(p); if (q < 1e-12) return
  const s = q < .2 ? 1 - p / 6 * (1 - p / 20 * (1 - p / 42)) : sine(q) / q, c = q < .2 ? .5 - p / 24 * (1 - p / 30 * (1 - p / 56)) : (1 - cosine(q)) / p
  for (let k = 0; k < 9; k += 3) { const a = R[k], b = R[k + 1], d = R[k + 2], u = y * d - z * b, v = z * a - x * d, w = x * b - y * a; R[k] = a + s * u + c * (y * w - z * v); R[k + 1] = b + s * v + c * (z * u - x * w); R[k + 2] = d + s * w + c * (x * v - y * u) }
}

// ---------------------------------------------------------------- measuring

const LOST = { far: 0, top: 0, upright: -1, effort: 99, slip: 99, loud: 99, bob: 99, front: 0, course: 0, turned: 0, path: [], gait: '' }          // the numbers got out of hand
// #region measure
// Let a body swing for some seconds, without drawing it, and write down what happens. The first second does not count (from: 1).
export const measure = asks('measure', { seconds: 6, from: 1, ground: 0, holds: .65, turn: 0 }, (body, given, { seconds, from, ground, holds, turn }) => {
  const run = begin(skeleton(body), given, { turn, holds, floor: ground === 0 ? flatland : reader(ground), table: true }), { at, x: R } = run
  const path = [], prints = [...run.b.arms, null].map(() => []), home = [...at], n = Math.round(60 * seconds), first = Math.round(60 * from)
  let start = home, top = 0, upright = 1, slip = 0, loud = 0, low = Infinity, high = -Infinity, ahead = 0, aside = 0, facing = null, turned = 0
  for (let k = 0; k <= n; k++) {
    if (k === first) start = [...at]
    if (k % 6 === 0) { path.push([...at]); for (let q = 0; q < run.b.round.length; q++) { const [x, , z] = pointAt(run, q); top = Math.max(top, Math.hypot(x - home[0], z - home[2])) } }
    if (k === n) break
    step(run)
    if (!(Math.abs(at[0]) + Math.abs(at[2]) < 1e4)) return LOST
    upright = Math.min(upright, R[4])                         // its up, in the direction of the sky
    if (k < first) continue
    slip += run.slip; loud = Math.max(loud, run.loud); low = Math.min(low, at[1]); high = Math.max(high, at[1])
    const face = Math.atan2(R[6], R[8]), s = Math.sin(face), c = Math.cos(face), [u, , w] = run.speed
    ahead += u * s + w * c; aside += u * c - w * s             // its way, as seen from the body
    turned += facing === null ? 0 : shortWay(face - facing); facing = face
    for (const p of prints) p.push('.')
    for (let q = 0; q < run.many; q++) { const t = run.touching[q], { arm } = run.b.about[run.b.pointOf[t.q]]; if (t.push) prints.at(arm ? arm.no : -1)[k - first] = '#' }
  }
  return {
    far: Math.hypot(at[0] - start[0], at[2] - start[2]),      // meters from where its middle was after the first second to where it is at the end
    top,                                                      // how far from the start any point of it has ever been
    upright,                                                  // 1 if it never leaned, 0 if it lay on its side, -1 if it lay on its back
    effort: effortOf(run),                                    // how hard its arms are swung. 1 is as much force as it takes to hold them up
    slip, loud, bob: high - low,                              // how far its points slid, how fast the hardest step came down, and how far its middle goes up and down
    front: Math.atan2(aside, ahead) / DEGREE,                 // the side of the body that went ahead, in degrees from its own front
    course: Math.atan2(at[0] - start[0], at[2] - start[2]) / DEGREE,          // in which direction it got away, in degrees. 0 is where its own front looked at the start
    turned: turned / DEGREE,                                  // how far it turned around, in degrees. 360 is once around
    path, get gait() { return prints.map(p => p.filter((_, k) => k % 5 === 0).join('')).join('\n') },          // who touches the ground when, as in chapter 11: a line for each arm, and the last one for the belly
  }
})
// #endregion
// #region walking
// The wish that has been repaired four times, for tune(): far, upright, without much effort, and straight ahead. One unit of effort costs
// price meters in every second, and turning around costs one meter for every 30 degrees.
export const walking = asks('walking', { seconds: 6, price: .4, turn: 30, ground: 0, holds: .65 }, (body, { seconds, price, turn, ground, holds }) => numbers => {
  const { far, upright, effort, turned } = measure(body, numbers, { seconds, ground, holds })
  return far * upright - price * (seconds - 1) * effort - Math.abs(turned) / turn
})
// #endregion
// To swing a piece, muscles have to change its speed again and again. This is the average force that it takes, over one swing.
function effortOf(run) {
  const { b, now, old, table } = run, long = 3 * b.n, dt = run.numbers ? 1 / run.numbers.rate / MOMENTS : 1 / 24, before = new Float64Array(long)
  let sum = 0, arms = 0
  for (let i = 0; i < b.n; i++) if (b.about[i].arm) arms += b.mass[i]
  for (let q = -2; q < MOMENTS; q++) {
    if (table) { const a = (q + MOMENTS) % MOMENTS * now.length; for (let i = 0; i < long; i++) now[i] = table[a + i] } else { run.t += dt; shaped(run) }
    for (let i = 0; i < b.n; i++) { let much = 0; for (let k = 3 * i; k < 3 * i + 3; k++) { const v = (now[k] - old[k]) / dt; const d = v - before[k]; much += d * d; before[k] = v; old[k] = now[k] } if (q >= 0 && b.about[i].arm) sum += b.mass[i] * Math.sqrt(much) / dt }
  }
  return arms ? sum / MOMENTS / arms / GRAVITY : 0
}

// ---------------------------------------------------------------- in the world

// Movers that search stand in one line, and share a few milliseconds in every picture. Whoever is first goes on until its search is done, so
// they get up one after another. Those that begin again and again (again) take turns, so that all of them become better at the same time.
// For a still, mover.pace is a number of tries for every picture instead of the milliseconds. Then it looks the same on every machine.
// In a shared world (share.js) a search is done in the first step, however long it takes: nobody could go back into the middle of it.
const line = new Map(), clock = { now: null, left: 0 }       // who stands in the line, and when it asked last
function think(self, given, now, { think: ms, again }, pace = mover.pace) {
  const start = performance.now()
  if (pace === Infinity) { let found; do found = given.work(-1); while (!found.done); self.wish = { ...usual, ...found.values }; self.score = found.score; self.tried = found.tried; self.learned = true; return }
  if (clock.now !== now) { clock.now = now; clock.left = ms }
  line.set(self, start)
  for (const [other, asked] of line) if (asked < start - 1000) line.delete(other)          // whoever has not asked for a second is gone
  if (clock.left <= 0 || line.keys().next().value !== self) return
  let found
  if (pace) { for (let k = 0; k < pace; k++) found = given.work(-1); clock.left = 0 } else { found = given.work(again ? ms / 2 : clock.left); clock.left -= performance.now() - start }
  self.wish = { ...usual, ...found.values }; self.score = found.score; self.tried = found.tried
  self.learned = found.done
  if (found.done || again) line.delete(self)
  if (!found.done) line.set(self, start)
}

// #region mover
// The body as a part that moves by itself. It takes the steps of measure(), 60 in a second, and what is drawn lies between the last
// two of them. Larger bodies take the same steps more slowly, by the root of their size, so whatever was measured holds for every size.
// With a tune() it lies still until the search is done, and then gets up. With again: 6 it is put back after six seconds, and begins once
// more, with the best numbers that have been found until then.
// Two hands may help it, and neither of them is physics: with self.goal it is turned slowly until it goes there (steer: degrees in a second),
// and with help: 2 it is turned over after it has lain on its back for two seconds.
export const mover = asks('mover', { steer: 14, think: 4, holds: .65, again: 0, help: 0 }, (body, given, how) => {
  const s = stateOf(body), learns = isTune(given), still = { rate: .3, row: 2, lift: 5 }; skeleton(body)          // it breathes in its sleep
  const carry = c => {
    const { self, dt, world } = c
    if (!self.start) awaken(self, c.host.tree, world, how.holds)
    const wakes = learns && !self.learned && (think(self, given, world.now, how, world.do ? Infinity : mover.pace), self.learned)          // its search has just been finished
    if (!self.run || wakes || how.again && self.run.t * Math.sqrt(self.scale) >= how.again) {
      self.run = begin(self.bones, !learns ? given : self.learned || how.again ? self.wish ?? still : still, self.start)
      self.due = 0; self.going = { x: 0, z: 0 }; self.last = self.heard = null
    }
    const { run, scale: k, going, home } = self, v = self.velocity, air = Math.exp(-1.5 * dt)
    self.busy = learns && (!self.learned || !how.again && run.t < 6)          // for them the world goes on until the last search is done, and its gait has been seen
    self.asleep = learns ? !self.learned && !how.again : run.numbers?.row === 0 && run.numbers.lift === 0          // whoever does not swing keeps its eyes closed
    if (self.goal && Math.hypot(self.goal.x - self.at.x, self.goal.z - self.at.z) < .8 * k) self.goal = world.calm ? { ...self.goal, own: true } : null          // for readers who asked for less motion, the first goal is enough
    if (self.goal && how.steer && Math.hypot(going.x, going.z) > .1) {
      const [x, z] = home.back(self.goal.x - self.at.x, self.goal.z - self.at.z), off = shortWay(Math.atan2(x, z) - Math.atan2(going.x, going.z))
      turned(run.x, 0, clamp(off, -how.steer * DEGREE, how.steer * DEGREE) * dt, 0)
    }
    if (how.help) lifted(self, run, how.help, dt)
    if (self.last && dt > 0) { const [x, z] = home.back(v.x / air - self.last.x, v.z / air - self.last.z); if (Math.abs(x) + Math.abs(z) > 1e-6) { run.speed[0] += x / k; run.speed[2] += z / k } }          // what the forces of .act() have added
    self.due += dt / Math.sqrt(k)
    for (; self.due > 1e-9; self.due -= 1 / 60) { run.before = [...run.at, ...run.x]; step(run); if (self.node.part.ons.tread) tread(c, run) }
    // The picture shows a moment between the last two steps: share of the way from the one to the other.
    const share = 1 + 60 * self.due, { before, numbers, t, swings } = run, between = (i, now) => before ? before[i] + (now - before[i]) * share : now
    const at = run.at.map((w, i) => between(i, w)), R = run.x.map((w, i) => between(i + 3, w))
    self.shape.set(run.now); run.t = t + self.due; run.swings = swings + self.due * (numbers?.rate ?? 1); shaped(run)
    run.t = t; run.swings = swings; run.now.set(self.shape)
    const q = run.middle, root = home.there([0, 1, 2].map(i => at[i] - R[i] * q[0] - R[i + 3] * q[1] - R[i + 6] * q[2])), slow = 1 - Math.exp(-1.2 * dt)
    going.x += (run.speed[0] - going.x) * slow; going.z += (run.speed[2] - going.z) * slow
    if (Math.hypot(going.x, going.z) > .15) self.front += shortWay(Math.atan2(going.x, going.z) - Math.atan2(R[6], R[8]) - self.front * DEGREE) / DEGREE * slow          // the side that goes ahead
    self.frame = [...home.turn(R.slice(0, 3)), 0, ...home.turn(R.slice(3, 6)), 0, ...home.turn(R.slice(6, 9)), 0, ...root, 1]
    if (dt > 0) self.last = { x: (root[0] - c.from.x) / dt, z: (root[2] - c.from.z) / dt }
    return { x: root[0], y: root[1], z: root[2] }
  }
  return rules.from({ ...s, seed: s.seed ?? 1, driver: drawn }).limit(s.levels).state({ front: 0, ...s.state, goal: null }).keep(carry)
})
// #endregion
// Every body makes its run in a frame of its own, as measure() does: it starts at 0, and looks forwards. home leads from there into the world.
function awaken(self, tree, world, holds) {
  const m = self.node.from, size = self.node.matrix, k = self.scale = tidy(Math.sqrt(size[4] ** 2 + size[5] ** 2 + size[6] ** 2)), own = Math.hypot(m[4], m[5], m[6]), { x: X, z: Z } = self.at, turn = Math.atan2(m[8], m[10]), c = Math.cos(turn), s = Math.sin(turn)
  self.home = {
    there: ([x, y, z]) => [X + k * (c * x + s * z), k * y, Z + k * (c * z - s * x)],
    turn: ([x, y, z]) => [own * (c * x + s * z), own * y, own * (c * z - s * x)],
    back: (x, z) => [c * x - s * z, s * x + c * z],
  }
  self.start = { holds, floor: (x, z) => world.height(X + k * (c * x + s * z), Z + k * (c * z - s * x)) / k, table: true }
  self.bones = bonesOf(tree); self.shape = new Float64Array(3 * self.bones.round.length)
}
// Whoever has lain on its back for too long is held, and turned until its up is the sky again.
function lifted(self, { x: R, spin, speed }, wait, dt) {
  self.down = R[4] < .3 || self.down > wait && R[4] < .97 ? (self.down ?? 0) + dt : 0
  if (self.down <= wait) return
  const flat = Math.hypot(R[3], R[5]), angle = Math.min(Math.acos(clamp(R[4], -1, 1)), 2.5 * dt)
  if (flat < .01) turned(R, angle, 0, 0); else turned(R, -R[5] / flat * angle, 0, R[3] / flat * angle)
  spin.fill(0); speed[0] = speed[2] = 0
}
// Tell the world where an arm has come down, and how hard: .on('tread', ({ at, loud }) => …). An arm is heard once for each time that it was in the air.
function tread(c, { b, touching, many, at }) {
  const heard = c.self.heard ??= new Map(), now = c.self.run.t, { there } = c.self.home
  for (let i = 0; i < many; i++) {
    const t = touching[i], { arm } = b.about[b.pointOf[t.q]]
    if (t.push && !t.before && t.loud > .15 && !(now - heard.get(arm) < .2)) { heard.set(arm, now); const [x, y, z] = there([at[0] + t.x, at[1] + t.y, at[2] + t.z]); c.self.node.part.ons.tread({ __proto__: c, at: { x, y, z }, loud: t.loud }) }
  }
}
// Every piece takes its frame from the run.
const drawn = (tree, c) => { const m = c.self?.run?.frames; if (m) tree.forEach((it, i) => { const o = 12 * i; it.frame = [m[o], m[o + 1], m[o + 2], 0, m[o + 3], m[o + 4], m[o + 5], 0, m[o + 6], m[o + 7], m[o + 8], 0, m[o + 9], m[o + 10], m[o + 11], 1] }) }
