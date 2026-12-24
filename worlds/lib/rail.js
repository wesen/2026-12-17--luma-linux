// Rails: smooth lines through points, and the frames along them.
// A rail knows two things about every place on it: where it is, and which way everything there is turned.
// Surfaces, leaves, scales and animals all ask the same rail, so they fit together.
import { api, asks, fail, field, compile, point, random, noise, reader, kindOf, stateOf, mix, clamp, unit, cross, dot } from './core.js'

const TURN = Math.PI / 180
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0))
const call = (value, u) => typeof value === 'function' ? value(u) : value

// ---------------------------------------------------------------- a line through points

// #region stretch
// A smooth way from b to c, while t goes from 0 to 1. Four facts are enough: where it begins and ends, and its speed at both ends.
export const cubic = (b, c, start, end, t) => b.map((_, k) => {
  const straight = c[k] - b[k]
  return b[k] + start[k] * t + (3 * straight - 2 * start[k] - end[k]) * t ** 2
    + (start[k] + end[k] - 2 * straight) * t ** 3
})
// One stretch of a line through points, from b to c. a is the point before b, and d is the one after c.
export function stretch(a, b, c, d, t) {
  const long = far(b, c)
  const before = long / (far(a, b) + long)      // this stretch, as a share of the way from a to c
  const after = long / (long + far(c, d))       // the same for the way from b to d
  const start = b.map((_, k) => (c[k] - a[k]) * before)
  const end = b.map((_, k) => (d[k] - b[k]) * after)
  return cubic(b, c, start, end, t)
}
// #endregion

// The whole line as a function of s, which counts the points: 2.5 is halfway between point 2 and point 3.
// It gives the point and the direction. The numbers of every stretch are worked out once.
function through(points, loop) {
  const n = points.length, last = loop ? n : n - 1
  const get = i => loop ? points[(i % n + n) % n] : i < 0 ? plus(points[0], minus(points[1], points[0]), -1) : i >= n ? plus(points[n - 1], minus(points[n - 2], points[n - 1]), -1) : points[i]      // beyond an end the line would go straight on
  const pieces = Array.from({ length: last }, (_, i) => {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(get), long = far(b, c), before = long / (far(a, b) + long), after = long / (long + far(c, d))
    return [0, 1, 2].map(k => { const start = (c[k] - a[k]) * before, end = (d[k] - b[k]) * after, way = c[k] - b[k]; return [b[k], start, 3 * way - 2 * start - end, start + end - 2 * way] })
  })
  return {
    last,
    at: s => { const i = Math.min(last - 1, Math.max(0, Math.floor(s))), t = s - i; return pieces[i].map(q => q[0] + t * (q[1] + t * (q[2] + t * q[3]))) },
    ahead: s => { const i = Math.min(last - 1, Math.max(0, Math.floor(s))), t = s - i; return unit(pieces[i].map(q => q[1] + t * (2 * q[2] + t * 3 * q[3]))) },
  }
}
// The same two answers for a line that is given as a lambda.
function given(lambda, loop) {
  const e = 1e-4, at = s => lambda(s)
  return { last: 1, at, ahead: s => { const [p, q] = loop ? [s - e, s + e].map(v => at(v - Math.floor(v))) : [Math.max(0, s - e), Math.min(1, s + e)].map(at); return unit(minus(q, p)) } }
}

// ---------------------------------------------------------------- frames

// #region handOn
// Hand the front of a line on, from the point p, where the line runs in the direction ahead,
// to the point q, where it runs in the direction next.
//
//   image   mirror   arrow      The mirror image of an arrow:
//       \     |     /
//        \    |    /            what runs along the mirror stays the same,
//         \   |   /             and what runs across it is turned around.
//          \  |  /              So take this part away twice. After the first time,
//           \ | /               the arrow lies in the mirror. After the second time,
//            \|/                it is the image.
const mirror = (arrow, across) => {
  const much = dot(arrow, across) / dot(across, across)       // how much of the arrow runs across the mirror
  return plus(arrow, across, -2 * much)
}
export function handOn(front, p, ahead, q, next) {
  const step = minus(q, p)
  if (dot(step, step) < 1e-18) return front                   // no way, no turn
  // The first mirror stands halfway between p and q. It throws p onto q, and both arrows with it.
  const front1 = mirror(front, step), ahead1 = mirror(ahead, step)
  // The direction is still a little wrong. The second mirror throws it onto the right one, and the front with it.
  const rest = minus(next, ahead1)
  return dot(rest, rest) < 1e-12 ? front1 : mirror(front1, rest)
}
// An image in a mirror has left and right exchanged. The image of an image is the thing itself, only turned.
// #endregion
// The part of an arrow that stands at a right angle to the line.
const upright = (arrow, ahead) => plus(arrow, ahead, -dot(arrow, ahead))
// Turn an arrow around the line.
const spin = (arrow, ahead, degrees) => { const a = degrees * TURN, side = cross(ahead, arrow); return plus(arrow.map(v => v * Math.cos(a)), side, Math.sin(a)) }

// #region measure
// Walk along the line once in small steps. Write down how far it is to every step, and hand the front on.
function measure(s) {
  if (s.made) return s.made
  const line = typeof s.line === 'function' ? given(s.line, s.closed) : through(s.line, s.closed)
  const n = typeof s.line === 'function' ? s.fine : Math.max(48, 12 * line.last)
  const steps = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * line.last; return { t, p: line.at(t), ahead: line.ahead(t) } })
  let long = 0
  steps.forEach((q, i) => { q.far = long += i ? far(steps[i - 1].p, q.p) : 0 })
  // The front begins with the sky, as far as the line lets it. If the line begins steeper than 64 degrees, it begins with the direction towards us.
  const first = steps[0].ahead, start = s.start ?? (Math.abs(first[1]) > .9 ? [0, 0, 1] : [0, 1, 0])
  steps.forEach((q, i) => { q.front = i ? handOn(steps[i - 1].front, steps[i - 1].p, steps[i - 1].ahead, q.p, q.ahead) : unit(upright(start, first)) })
  // A closed line comes back to its beginning, but its front may come back turned. What is left over, in degrees:
  const { front } = steps[n], left = s.closed ? Math.atan2(dot(cross(front, steps[0].front), first), dot(front, steps[0].front)) / TURN : 0
  return s.made = { line, steps, long, left }
}
// #endregion

// Everything about the place at u, which is a share of the length from 0 to 1.
function where(s, u) {
  const { line, steps, long, left } = measure(s)
  if (s.closed) u -= u === 1 ? 0 : Math.floor(u); else u = clamp(u)
  let lo = 0, hi = steps.length - 1, goal = u * long
  while (hi - lo > 1) { const k = lo + hi >> 1; steps[k].far > goal ? hi = k : lo = k }
  const a = steps[lo], b = steps[hi], t = a.t + (b.t - a.t) * (b.far > a.far ? (goal - a.far) / (b.far - a.far) : 0)
  const p = line.at(t), ahead = line.ahead(t)
  if (s.rule) {                                              // somebody else decides: the front points there, as far as the line lets it
    const front = upright(direction(s.rule(p, u), 'the lambda in .front()'), ahead)
    return { p, ahead, front: Math.hypot(...front) < 1e-9 ? [0, 0, 1] : unit(front) }
  }
  let front = handOn(a.front, a.p, a.ahead, p, ahead)
  if (s.closed) front = spin(front, ahead, left * u)          // everybody takes over a share of what is left
  return { p, ahead, front: unit(upright(front, ahead)) }
}

// ---------------------------------------------------------------- the rail itself

const fresh = { made: null }
const direction = (d, who) => Array.isArray(d) && d.length === 3 && d.every(Number.isFinite) ? d : fail('E209', `${who} gave ${JSON.stringify(d) ?? d}, which is not a direction`, 'A direction is a list of three numbers: to the right, up, and towards us. For example [0, 0, 1].')
const points3 = (who, list) => list.map(p => {
  if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every(Number.isFinite)) fail('E201', `${who} got a point that is not three numbers: ${JSON.stringify(p) ?? p}`, 'Every point is a list such as [0, 1.5, 0]: right, up, and towards us.')
  return p.slice(0, 3)
}).filter((p, i, all) => !i || far(p, all[i - 1]) > 1e-9)                  // a point that is there twice has no direction

export const rail = api('rail', {
  start: line => {
    if (kindOf(line) === 'rail') return { ...stateOf(line) }
    if (kindOf(line) !== 'function' && kindOf(line) !== 'list') fail('E200', `rail() takes a list of points or a lambda, not a ${kindOf(line)}`, 'For example rail([[0, 0, 0], [0.3, 1, 0], [0, 2, 0]]).')
    const points = typeof line === 'function' ? line : points3('rail()', line)
    if (typeof line !== 'function' && points.length < 2) fail('E202', 'rail() needs at least two different points', 'A line has to go somewhere.')
    return { line: points, closed: false, rule: null, start: null, fine: 400, ...fresh }
  },
  methods: {
    loop: s => ({ line: typeof s.line !== 'function' && far(s.line[0], s.line.at(-1)) < 1e-6 ? s.line.slice(0, -1) : s.line, closed: true, ...fresh }),
    front: (s, x, y, z) => typeof x === 'function' ? { rule: x, ...fresh } : { start: direction(y === undefined ? x : [x, y, z], '.front()'), rule: null, ...fresh },
    level: s => ({ rule: () => [0, 1, 0], ...fresh }),
    // #region wind
    // A line that winds around this one. At every place it takes the front and the side of the frame there,
    // and goes out from the middle in a direction that keeps turning.
    wind: asks('wind', { turns: 3, out: .3, from: 0, to: 1, start: 0 }, (s, { turns, out, from, to, start }) => ({
      line: t => {
        const u = mix(from, to, t), { p, ahead, front } = where(s, u), side = cross(ahead, front)
        const a = (start + 360 * (typeof turns === 'function' ? turns(t) : turns * t)) * TURN, r = call(out, u)
        return plus(plus(p, front, r * Math.cos(a)), side, r * Math.sin(a))
      },
      closed: false, rule: null, start: null, fine: Math.max(120, Math.ceil(60 * Math.abs(typeof turns === 'function' ? turns(1) : turns))), ...fresh,
    })),
    // #endregion
    slice: (s, from, to) => ({ line: t => where(s, mix(from, to, t)).p, start: where(s, from).front, rule: s.rule && ((p, u) => s.rule(p, mix(from, to, u))), closed: false, ...fresh }),
    drape: asks('drape', { deep: .3, bury: 0, stiff: 2 }, (s, land, radius, { deep, bury, stiff }) => ({ line: draped(s, land, u => (1 - deep) * call(radius, u), { bury, stiff }), closed: false, start: null, ...fresh })),
  },
  gives: {
    at: s => u => where(s, u).p,
    ahead: s => u => where(s, u).ahead,
    // The frame of a part that sits on the line: its up runs along the line, and its forwards is the front.
    frame: s => u => { const { p, ahead, front } = where(s, u); return [...cross(ahead, front), 0, ...ahead, 0, ...front, 0, ...p, 1] },
    spine: s => u => { const { p, ahead, front } = where(s, u); return { p, d: ahead, x: cross(ahead, front) } },
    length: s => measure(s).long,
    leftover: s => measure(s).left,
    points: s => n => Array.from({ length: n }, (_, i) => where(s, i / (n - 1)).p),
    closed: s => s.closed,
  },
  docs: {
    $: 'A smooth line through points, with a frame at every place on it. u runs from 0 to 1 and is a share of its length',
    loop: 'Join the end to the beginning. What the frames have turned on the way is shared out', front: 'The direction in which the front begins, such as [0, 0, 1]. Without it, the front begins with the sky, or towards you if the line begins steeply. A lambda (p, u) => [x, y, z] decides about every place',
    level: 'The sky decides about the front, everywhere. Sideways then stays level, as on a road. Where the line is vertical, the front flips',
    wind: 'A line that winds around this one: how many turns, how far out, from and to which place, and at how many degrees it starts',
    slice: 'A part of this line, from one share of its length to another', drape: 'Lay the line down on land, for something with this radius. A ball rolls along the line, and the line follows the middle of the ball. deep is the share of the radius that is sunk into the land, 0.3 as a rule. bury lets the end dive into the ground, by so many meters. stiff rounds the corners',
    at: 'The point at u, as [x, y, z]', ahead: 'The direction of the line at u', frame: 'The whole frame at u: for .follow(), and for spots of your own', spine: 'The same frame, as a shape gives it',
    length: 'How long it is, in meters', leftover: 'By how many degrees the front of a closed line has turned when it comes back', points: 'n points at even distances', closed: 'Whether the end is joined to the beginning',
  },
})

// ---------------------------------------------------------------- lines that lie on something

// #region ball
// Points on a disc with the radius 1: its middle, and four circles with 6, 8, 10 and 12 points. That makes 37.
const DISC = [[0, 0], ...[.4, .7, .9, .99].flatMap((r, k) => {
  const n = 6 + 2 * k
  return Array.from({ length: n }, (_, i) => {
    const turn = 2 * Math.PI * (i + k / 2) / n
    return [r * Math.sin(turn), r * Math.cos(turn)]
  })
})]
// Roll a ball over the land. How high is its middle when it is at x, z?
// Every point of the land under the ball pushes it up. The one that pushes most decides.
export const ball = (height, x, z, radius) => {
  let top = -Infinity
  for (const [a, b] of DISC) {
    const lower = Math.sqrt(1 - a * a - b * b) * radius       // at this point the ball ends so far below its middle
    top = Math.max(top, height(x + a * radius, z + b * radius) + lower)
  }
  return top
}
// #endregion

// Lay a line on land: every point gets the height of the ball. The result is a list of points, close enough together for walls as well.
function draped(s, land, radius, { bury, stiff }) {
  const height = reader(land), { long } = measure(s), r0 = Math.max(.02, call(radius, 0)), n = Math.ceil(Math.max(24, Math.min(1500, long / Math.max(.02, .22 * r0))))
  let list = []
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, , z] = where(s, u).p, r = Math.max(.01, call(radius, u))
    list.push([x, ball(height, x, z, r), z, r])
  }
  return settled(list, height, { bury, stiff })
}
// Fill the gaps at walls, round the corners, and keep the line above the land.
function settled(list, height, { bury = 0, stiff = 2 }) {
  const even = respaced(list, q => Math.max(.03, .6 * q[3]))
  for (let k = 0; k < stiff; k++) {
    const old = even.map(q => [...q])
    for (let i = 1; i < even.length - 1; i++) for (let a = 0; a < 3; a++) even[i][a] = (old[i - 1][a] + 2 * old[i][a] + old[i + 1][a]) / 4
    // A point that has sunk a little is lifted. A point that has come into a wall goes back to where it was.
    even.forEach((q, i) => { const low = ball(height, q[0], q[2], .8 * q[3]); if (low > q[1]) low - q[1] < 2 * q[3] ? q[1] = low : even[i] = old[i] })
  }
  const n = even.length, last = Math.max(1, Math.round(n * .2))                    // the last fifth of the way dives into the ground
  if (bury) for (let i = n - last; i < n; i++) even[i][1] -= bury * ((i - n + last + 1) / last) ** 1.5
  return even.map(q => q.slice(0, 3))
}
// The same line with points at even distances. A long gap gets points in between.
function respaced(list, gap) {
  const out = [list[0]]; let since = 0
  for (let i = 1; i < list.length; i++) {
    let a = list[i - 1], b = list[i], d = far(a, b), done = 0
    while (since + d - done >= gap(a)) { done += gap(a) - since; since = 0; out.push(a.map((v, k) => mix(v, b[k], d ? done / d : 0))) }
    since += d - done
  }
  if (far(out.at(-1), list.at(-1)) > .3 * gap(list.at(-1)) || out.length < 3) out.push(list.at(-1)); else out[out.length - 1] = list.at(-1)
  return out
}

// #region crawl
// A line that feels its way over land, as a root does. In every step it tries five directions and takes the cheapest.
export const crawl = asks('crawl', {
  from: [0, 0], turn: 0, length: 10, radius: .2, deep: .3, stray: .6, seed: 1,
  step: .4, bend: 35, climbing: 3,
  bury: .5, stiff: 2,                                          // the end dives half a meter into the ground, and all corners are rounded twice
}, (land, { from, turn, length, radius, deep, stray, seed, step, bend, climbing, bury, stiff }) => {
  const height = reader(land), drift = drifting(seed)
  // The ball is a little thinner than the root, so that the root is sunk into the land.
  const thick = far => Math.max(.01, (1 - deep) * call(radius, Math.min(1, far / length)))
  // from is [x, z], or a point [x, y, z]. It begins on the land, or at the height of the point if that is higher.
  let x = from[0], z = from.at(-1), heading = turn, far = 0
  let y = Math.max(ball(height, x, z, thick(0)), from.length > 2 ? from[1] : -Infinity)
  const list = [[x, y, z, thick(0)]]
  while (far < length) {
    const r = thick(far)
    const wish = turn + 90 * stray * drift(far)                // where it would like to go. This changes slowly
    let best = null
    for (const k of [-1, -.5, 0, .5, 1]) {
      const way = heading + k * bend                           // up to 35 degrees to the left or to the right
      const nx = x + step * Math.sin(way * TURN), nz = z + step * Math.cos(way * TURN)
      const rise = Math.max(0, height(nx, nz) + r - y) / step  // how steeply it would have to climb
      const price = climbing * rise                            // going up is expensive
        + k * k / 2                                            // a sharp turn costs up to a half
        + Math.abs(way - wish) / 60                            // and it costs something to go against the wish
      if (!best || price < best.price) best = { price, way, x: nx, z: nz }
    }
    heading = best.way
    // Where the land falls away in front of it, it climbs down along the wall.
    const low = ball(height, best.x, best.z, r)
    if (y - low > 1.5 * step) far = downWall(list, height, { best, y, low, r, far, step, stray, thick, drift })
    else for (const t of [1 / 4, 1 / 2, 3 / 4]) {
      const mx = mix(x, best.x, t), mz = mix(z, best.z, t)
      list.push([mx, ball(height, mx, mz, r), mz, r])
    }
    x = best.x; z = best.z; y = ball(height, x, z, r); far += step
    list.push([x, y, z, thick(far)])
  }
  return rail(settled(list, height, { bury, stiff }))
})
// #endregion

// Numbers from -1 to 1 that change slowly while a root grows. k is 1 on the ground, and 2 on a wall.
const drifting = seed => { const off = random('crawl' + seed)(100); return (far, k = 1) => 2 * noise(off + far * .45, 7.7 * k + seed) - 1 }

// Climb down a wall in half steps, from the height y to the height low. The new points go into the list, and best is moved to the foot of the wall.
const AROUND = Array.from({ length: 12 }, (_, i) => [Math.sin(30 * i * TURN), Math.cos(30 * i * TURN)])      // twelve directions, as [east, south]
function downWall(list, height, { best, y, low, r, far, step, stray, thick, drift }) {
  let { x, z } = best, away = [Math.sin(best.way * TURN), Math.cos(best.way * TURN)]                          // away from the wall
  for (let h = y - .5 * step; h > low; h -= .5 * step) {
    far += .5 * step
    // Which way does the wall face? Look around at this height. The wall stands where the land is higher.
    const wall = AROUND.filter(([a, b]) => height(x + 1.5 * step * a, z + 1.5 * step * b) > h)
    const sum = wall.reduce(([p, q], [a, b]) => [p - a, q - b], [0, 0]), much = Math.hypot(...sum)
    if (much > .5) away = [sum[0] / much, sum[1] / much]
    // Drift a little to the side. Then come so close to the wall that the ball is just free of it.
    const aside = .8 * step * stray * drift(far, 2), at = m => [x + m * away[0] + aside * away[1], z + m * away[1] - aside * away[0]]
    const touches = m => ball(height, ...at(m), r) > h
    let near = -2 * step, out = 3 * step
    while (out < 9 * step && touches(out)) out += step
    for (let k = 0; k < 12; k++) { const m = (near + out) / 2; touches(m) ? near = m : out = m }
    ;[x, z] = at(out); list.push([x, h, z, thick(far)])
  }
  best.x = x + .3 * step * away[0]; best.z = z + .3 * step * away[1]
  return far
}

// #region heightOf
// A part as land: a field with the height of its highest surface. Where the part is not, the field is far below everything.
// The triangles are looked at from straight above. Every one of them is written into the cells of a grid that it covers.
export const heightOf = asks('heightOf', { size: 20, cells: 200, at: [0, 0], seed: 1 }, (thing, { size, cells, at: [x0, z0], seed }) => {
  let grid = null
  const make = () => {
    const h = new Float64Array(cells * cells).fill(-99), cell = size / cells, X = x => (x - x0 + size / 2) / cell - .5, Z = z => (z - z0 + size / 2) / cell - .5
    compile(thing, { seed }).each(node => {
      if (!node.shape) return
      const { position, index } = node.shape.mesh(), corner = Array.from({ length: position.length / 3 }, (_, i) => point(node.matrix, [position[3 * i], position[3 * i + 1], position[3 * i + 2]]))
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [corner[index[t]], corner[index[t + 1]], corner[index[t + 2]]], [ax, az, bx, bz, cx, cz] = [X(a[0]), Z(a[2]), X(b[0]), Z(b[2]), X(c[0]), Z(c[2])]
        const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
        if (Math.abs(area) < 1e-12) continue
        for (let j = Math.max(0, Math.ceil(Math.min(az, bz, cz))); j <= Math.min(cells - 1, Math.max(az, bz, cz)); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); i <= Math.min(cells - 1, Math.max(ax, bx, cx)); i++) {
          const v = ((i - ax) * (cz - az) - (cx - ax) * (j - az)) / area, w = ((bx - ax) * (j - az) - (i - ax) * (bz - az)) / area      // how far from a towards b, and towards c
          if (v < -1e-9 || w < -1e-9 || v + w > 1 + 1e-9) continue
          const y = a[1] + v * (b[1] - a[1]) + w * (c[1] - a[1]), k = j * cells + i
          if (y > h[k]) h[k] = y
        }
      }
    })
    return { h, X, Z }
  }
  return field(({ at: { x, z } }) => {
    const { h, X, Z } = grid ??= make(), gx = X(x), gz = Z(z), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j
    if (i < 0 || j < 0 || i >= cells - 1 || j >= cells - 1) return -99
    const k = j * cells + i, a = h[k], b = h[k + 1], c = h[k + cells], d = h[k + cells + 1]
    return Math.min(a, b, c, d) < -50 ? h[(v < .5 ? k : k + cells) + (u < .5 ? 0 : 1)] : mix(mix(a, b, u), mix(c, d, u), v)      // blended, except at the edge of the part
  })
})
// #endregion
