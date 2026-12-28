// Walks. A walk is a line over the land together with a speed, so every place on it has its second. This file says where one is and when, bends the land
// along a walk, puts one floor above another, takes somebody along, and measures what there is to see and to hear on the way. It draws nothing.
import { api, asks, noted, field, part, points, reader, kindOf, stateOf, fail, clamp, mix, ease, arrangement, compose, walk as visit } from './core.js'
import { curve, patch, shape } from './shapes.js'
import { seek } from './ground.js'
import { timetable } from './light.js'
import { curvesOf, inSight } from './outlook.js'

const DEGREE = Math.PI / 180, STEP = .5          // the line is kept as points half a meter apart
const round360 = v => ((v + 180) % 360 + 360) % 360 - 180

// ---------------------------------------------------------------- the line

// A smooth line through the points, as points that all have the same distance from the next one. Heights count for the length, and they go straight from one point to the next.
function even(points) {
  const flat = points.map(p => p.length > 2 ? p : [p[0], null, p[1]]), high = flat.every(p => p[1] !== null), smooth = curve(flat.map(p => [p[0], p[1] ?? 0, p[2]])), pieces = points.length - 1, fine = 40 * pieces
  const raw = Array.from({ length: fine + 1 }, (_, i) => { const p = smooth(i / fine), k = Math.min(pieces - 1, Math.floor(i / 40)); const [a, b] = [flat[k], flat[k + 1]], t = i / 40 - k; if (Math.hypot(b[0] - a[0], b[2] - a[2]) < .5) { p[0] = mix(a[0], b[0], t); p[2] = mix(a[2], b[2], t) } if (high) p[1] = mix(a[1], b[1], t); return p }), sum = [0]          // straight up or down, as on a lift, there is no bend
  for (let i = 1; i <= fine; i++) sum.push(sum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]))
  const long = sum[fine], n = Math.max(1, Math.round(long / STEP)), X = new Float64Array(n + 1), Y = new Float64Array(n + 1), Z = new Float64Array(n + 1)
  for (let q = 0, i = 0; q <= n; q++) { const goal = q / n * long; while (i < fine - 1 && sum[i + 1] < goal) i++; const t = clamp((goal - sum[i]) / Math.max(1e-9, sum[i + 1] - sum[i])); for (const [k, list] of [X, Y, Z].entries()) list[q] = mix(raw[i][k], raw[i + 1][k], t) }
  const passes = points.map((_, i) => sum[40 * i])          // how far along the given points lie
  return { long, n, X, Y, Z, high, passes }
}
// The point of the line that is nearest to x, z: how far along it lies, in meters, and how far away. y counts too, if somebody knows it. use says which points may be taken.
function nearest({ long, n, X, Y, Z, high }, x, z, y, use = null) {
  const tall = high && y !== undefined && y !== null, off = i => (X[i] - x) ** 2 + (Z[i] - z) ** 2 + (tall ? (Y[i] - y) ** 2 : 0)
  let best = -1, least = Infinity
  for (let i = 0; i <= n; i += 4) if (!use || use[i]) { const d = off(i); if (d < least) { least = d; best = i } }
  if (best < 0) return { gone: 0, far: Infinity }
  for (let i = Math.max(0, best - 4), end = Math.min(n, best + 4); i <= end; i++) if (!use || use[i]) { const d = off(i); if (d < least) { least = d; best = i } }
  // Between two of the points: the foot of the straight line.
  let at = best, far = least
  for (const j of [best - 1, best + 1]) if (j >= 0 && j <= n && (!use || use[j])) {
    const ax = X[j] - X[best], az = Z[j] - Z[best], t = clamp(((x - X[best]) * ax + (z - Z[best]) * az) / (ax * ax + az * az || 1)), d = (X[best] + t * ax - x) ** 2 + (Z[best] + t * az - z) ** 2 + (tall ? (mix(Y[best], Y[j], t) - y) ** 2 : 0)
    if (d < far) { far = d; at = best + (j - best) * t }
  }
  return { gone: at / n * long, far: Math.sqrt(far) }
}

// #region walk
// points: where one comes by, as [x, z] or, for a walk that knows its heights, as [x, y, z]. speed: meters in a second.
// A walk can also be made of stretches with names: walk({ shore: [[0, 8], [4, -10]], gorge: [[-6, -30]] }). Each goes on where the one before it ends.
const usual = asks('walk', { speed: 1.5 }, (points, how) => way(points, how))
const way = api('walk', {
  start: (given, { speed }) => {
    const named = kindOf(given) === 'object' ? Object.entries(given) : null, points = named ? named.flatMap(([, list]) => list) : given
    if (!Array.isArray(points) || points.length < 2 || !points.every(p => Array.isArray(p) && p.length >= 2 && p.length <= 3 && p.every(Number.isFinite))) fail('E500', 'walk() takes at least two points, as [x, z] or as [x, y, z]', 'For example walk([[0, 8], [4, -10], [-6, -30]], { speed: 1.5 }).')
    if (!(speed > 0)) fail('E500', `walk() needs a speed in meters per second, not ${speed}`, 'For example { speed: 1.5 }.')
    const line = even(points), full = line.long / speed; let k = 0
    // A stretch ends at its last point, and there the next one begins.
    const stretches = named?.map(([name, list]) => { const from = k ? line.passes[k - 1] / speed : 0; k += list.length; return { name, from, to: k === points.length ? full : line.passes[k - 1] / speed } }) ?? []
    return { points, speed, line, stretches }
  },
  gives: {
    points: s => s.points, speed: s => s.speed, long: s => s.line.long, seconds: s => s.line.long / s.speed, stretches: s => s.stretches,
    // Where is one after so many seconds? [x, z, turn], as a spot for points(). turn is the direction in which one goes, in degrees.
    at: s => seconds => { const { n, X, Z } = s.line, q = clamp(seconds * s.speed / s.line.long) * n, i = Math.min(n - 1, Math.floor(q)), [a, b] = apart(s.line, i); return [mix(X[i], X[i + 1], q - i), mix(Z[i], Z[i + 1], q - i), Math.atan2(X[b] - X[a], Z[b] - Z[a]) / DEGREE] },
    high: s => seconds => { if (!s.line.high) return null; const { n, Y } = s.line, q = clamp(seconds * s.speed / s.line.long) * n, i = Math.min(n - 1, Math.floor(q)); return mix(Y[i], Y[i + 1], q - i) },
    // In which second does one come by here? With [x, y, z], a place high above another one is another place. With the name of a stretch, the second in which it begins.
    // Where a walk comes back to a place, there are two answers. until: only the walk up to this second is asked.
    when: s => (p, until) => typeof p === 'string' ? stretch(s, p).from : found(s, p, until).gone / s.speed,
    far: s => (p, until) => found(s, p, until).far,
    where: s => seconds => (s.stretches.find(q => seconds < q.to) ?? s.stretches.at(-1))?.name ?? null,
    path: s => noted(field(({ at: { x, z } }) => nearest(s.line, x, z).far), ['path', [s]]),
    // A trodden strip: 1 on the way, and 0 so many meters beside it. Like the width of a valley, it can be one number for each stretch, and null leaves a stretch out.
    trail: (s, self) => (wide = 1) => { const W = along('trail()', wide, self), { n, long } = s.line, w = Float64Array.from({ length: n + 1 }, (_, i) => W(i / n * self.seconds) ?? 0), use = Uint8Array.from(w, v => +(v > 0)); return noted(field(({ at: { x, z } }) => { const { gone, far } = nearest(s.line, x, z, undefined, use), v = w[Math.min(n, Math.round(gone / long * n))]; return v ? ease(v, .3 * v, far) : 0 }), ['trail', [s, wide]]) },
    line: s => s.line,
    // Things beside the way, placed by the second in which one meets them: [seconds, meters to the right, turn], or ['gorge', seconds, right, turn], counted from the beginning of a stretch.
    // A turn of 0 faces whoever comes. A last number is a height above the way, for what hangs there. Without it, a thing stands on the ground.
    spots: (s, self) => list => arrangement('spots', () => list.map(spot => { const [seconds, right = 0, turn = 0, up = null] = secondOf(s, spot), [x, z, way] = self.at(seconds), a = way * DEGREE, y = up === null ? 0 : (self.high(seconds) ?? 0) + up, m = compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x - right * Math.cos(a), y, z + right * Math.sin(a), 1], way + 180 + turn, 0, 0, 0, 0, 1); return up === null ? { m, ground: true } : { m } })),
    // So many things on both sides of the way, in turn to the left and to the right, and most of them near it. where: the name of a stretch, or [name, from, to] in its seconds, or [from, to] in seconds of the walk, or null for all of it.
    beside: (s, self) => (where, n, [close, far] = [1.5, 6]) => { const list = [where ?? 0].flat(), named = typeof list[0] === 'string', [from = 0, to = null] = named ? list.slice(1) : list, q = named ? stretch(s, list[0]) : { from: 0, to: self.seconds }, end = to === null ? q.to : q.from + to; return arrangement('beside', ({ rng }) => Array.from({ length: n }, (_, i) => { const [x, z, way] = self.at(mix(q.from + from, end, (i + rng(.1, .9)) / n)), a = way * DEGREE, side = (i % 2 ? -1 : 1) * mix(close, far, rng() ** 1.7); return { m: compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x - side * Math.cos(a), 0, z + side * Math.sin(a), 1], way + 180 + rng(-30, 30), 0, 0, 0, 0, 1), ground: true } })) },
    // One value for each stretch, as a lambda that reads walked: for the sun, the colors or the mist of a place. A value holds in the middle of its stretch, and between two middles one goes over into the next.
    over: (s, self) => values => { const list = s.stretches.map(q => [(q.from + q.to) / 2 / self.seconds, q.name in values ? values[q.name] : fail('E504', `.over() has no value for the stretch '${q.name}'`, 'Every stretch needs one.')]), f = timetable(Object.fromEntries(list)), [first, last] = [list[0], list.at(-1)]; return noted(({ walked }) => f(clamp(walked, first[0], last[0] - 1e-9)), ['over', [s, values]]) },
    // Is this in sight? One answer for every second: 1, or 0 where something stands in between (outlook.js).
    sees: (s, self) => (scene, what, how) => inSight(self, scene, what, how),
    curves: (s, self) => (scene, how) => curvesOf(self, scene, how),
  },
  docs: {
    $: 'A line over the land with a speed. Every place on it has a second', points: 'The points that it was made of', speed: 'Meters in a second', long: 'How long it is, in meters', seconds: 'How long it takes, if nobody stops', stretches: 'Its stretches: name, from and to, in seconds', where: 'where(40): the name of the stretch in which one is after 40 seconds',
    at: 'at(40): where one is after 40 seconds, as [x, z, turn]', high: 'high(40): how high the way is after 40 seconds, if its points had three numbers', when: "when([x, z]): in which second one comes by here. when('gorge'): when this stretch begins. when([x, z], 60) asks only the first 60 seconds, for a walk that comes back to where it began", far: 'far([x, z]): how far this is from the way, in meters', path: 'How far it is to the way, as a field', trail: 'trail(1.2): a trodden strip, as a field: 1 on the way, and 0 so many meters beside it. It can be one number for each stretch',
    line: 'The points half a meter apart, for whoever wants to count', spots: "spots([[40, 2.5]]): places beside the way. The first number is the second in which one gets there, the second one how many meters to the right, and a third one turns it. Without it, it faces whoever comes. A fourth one is a height above the way, for what hangs there. ['gorge', 4, 2.5] counts from the beginning of a stretch",
    beside: "beside('meadow', 200, [1.5, 9]): so many things on both sides of the way in this stretch, between 1.5 and 9 meters away from it, and most of them near it. ['meadow', 3, 20] is only a part of the stretch, in seconds, and null is the whole walk",
    over: "over({ shore: 0.4, gorge: 1.2 }): one value for each stretch, for a setting of the place: numbers, lists, colors or palettes",
    sees: "sees(land, [x, y, z]): for every second of the walk, whether this point is in sight, 1 or 0. sees({ part, place }, 'lamp') looks for a thing by its name, and then trees and houses can hide it, too. { within: 8 } counts it only if it is nearer than 8 meters",
    curves: 'curves({ part, place }): what there is to see and to hear on the way, one number for every second: open, light, loud and news. first says in which second each kind of thing comes into sight. { only: [\'open\'] } measures less, and { angle: 360 } looks all around in place of ahead',
  },
})
const found = ({ line, speed }, p, until = Infinity) => { const n = Math.min(line.n, Math.max(1, Math.round(until * speed / line.long * line.n))), l = n === line.n ? line : { ...line, n, long: line.long * n / line.n }; return p.length > 2 ? nearest(l, p[0], p[2], p[1]) : nearest(l, p[0], p[1]) }
// Two points around number i that do not lie above each other, as on a lift.
const apart = ({ n, X, Z }, i) => { let a = Math.max(0, i - 1), b = Math.min(n, i + 2); while (Math.hypot(X[b] - X[a], Z[b] - Z[a]) < .4 && (a > 0 || b < n)) { if (a > 0) a--; else b++ } return [a, b] }
const stretch = (s, name) => s.stretches.find(q => q.name === name) ?? fail('E504', `this walk has no stretch called '${name}'`, s.stretches.length ? `Its stretches are ${s.stretches.map(q => q.name).join(', ')}.` : 'Give it some: walk({ shore: [[0, 8], [4, -10]], gorge: [[-6, -30]] }).')
const secondOf = (s, [first, ...rest]) => typeof first === 'string' ? [stretch(s, first).from + (rest[0] ?? 0), ...rest.slice(1)] : [first, ...rest]
// Everything in the core is a value that never changes, and so is a walk. The same word visits all copies of a graph: walk(node, lambda).
export const walk = Object.assign((a, b) => a?.matrix && typeof b === 'function' ? visit(a, b) : usual(...b === undefined ? [a] : [a, b]), { options: usual.options, source: usual.source })
// #endregion
export const walkOf = (who, w) => kindOf(w) === 'walk' ? w : fail('E501', `${who} takes a walk, not a ${kindOf(w)}`, 'Make one with walk([[0, 8], [4, -10]]).')

// #region chased
// Where is the camera that follows somebody along a walk? For every half second: where it is, and where the one is whom it follows, both as [x, z]. It swings around a little late (stage.js), so in a bend it cuts the corner.
// Whoever stops lets it come up right behind. So there are two answers for every moment.
export function chased(w, { behind = 6, turn = .5, side = 0 } = {}) {
  const { seconds } = walkOf('chased()', w), list = [], dt = .1, now = (v, t) => typeof v === 'function' ? v({ walked: t / seconds, t: 0 }) : v; let a = w.at(0)[2] * DEGREE
  for (let k = 0; k * dt <= seconds; k++) {
    const t = k * dt, [x, z, way] = w.at(t), heading = way * DEGREE, off = heading - a; a += Math.atan2(Math.sin(off), Math.cos(off)) * (1 - Math.exp(-now(turn, t) * dt)); if (k % 5) continue
    for (const b of [a, heading]) { const s = now(side, t), d = now(behind, t); list.push({ t, eye: [x - s * Math.cos(b) - d * Math.sin(b), z + s * Math.sin(b) - d * Math.cos(b)], who: [x, z] }) }
  }
  return list
}
// #endregion

// ---------------------------------------------------------------- used to it

// #region felt
// We get used to everything. used follows what is there: after so many seconds, half of the way is done. What is felt is the rest.
export const felt = asks('felt', { seconds: 10, used: null }, (list, { seconds, used }) => {
  const share = 1 - .5 ** (1 / seconds)          // the part of the way that is done in one second
  let old = used ?? list[0]
  return Array.from(list, now => {
    const rest = now - old
    old += share * rest
    return rest
  })
})
// #endregion

// ---------------------------------------------------------------- the land along a walk

// A number, a list with one number for each second of the walk, a lambda of { t, k, where }, or an object with one of them for each stretch. t is the second, k goes from 0 to 1, and where is the name of the stretch.
// Inside of a stretch, both begin anew: t counts the seconds since it has begun, and k says how much of it is over. null for a stretch means that nothing is said about it.
const SOFT = 2.5          // so many seconds before and after the border of two stretches, one number goes over into the other
export const along = (who, value, w) => {
  const { seconds, stretches } = w; if (typeof value === 'number') return () => value
  if (typeof value === 'function') return t => { const v = value({ t, k: t / seconds, where: w.where(t) }); return typeof v === 'number' && v === v || v === null || v === undefined ? v ?? null : typeof v === 'boolean' ? +v : fail('E502', `the lambda of ${who} has to give a number, and in second ${+t.toFixed(1)} it gives ${typeof v === 'number' ? 'NaN' : `a ${kindOf(v)}`}`, 'It gets { t, k, where }: the second, how much is over, from 0 to 1, and the name of the stretch.') }
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return t => { const q = clamp(t / seconds) * (value.length - 1), i = Math.min(value.length - 2, Math.floor(q)); return value.length < 2 ? value[0] : mix(value[i], value[i + 1], q - i) }
  if (kindOf(value) === 'object') {
    for (const name in value) if (!stretches.some(q => q.name === name)) fail('E504', `${who} speaks of '${name}', and the walk has no such stretch`, stretches.length ? `Its stretches are ${stretches.map(q => q.name).join(', ')}.` : 'Give it some: walk({ shore: [[0, 8], [4, -10]], gorge: [[-6, -30]] }).')
    const within = (v, { name, from, to }) => { if (v === null || typeof v === 'number') return () => v; if (typeof v !== 'function' && !Array.isArray(v) && !ArrayBuffer.isView(v)) fail('E502', `${who} takes a number or a lambda for the stretch '${name}', not a ${kindOf(v)}`, 'For example { gorge: 1, lake: ({ t }) => t < 4 ? 0.2 : 1 }. t counts from the beginning of the stretch.'); const f = along(`${who} at '${name}'`, v, { seconds: to - from, stretches: [], where: () => name }); return t => f(Math.max(0, Math.min(to - from, t - from))) }
    const list = stretches.map(q => ({ ...q, v: within(q.name in value ? value[q.name] : fail('E504', `${who} has no number for the stretch '${q.name}'`, 'Every stretch needs one, or null.'), q) }))
    return t => { const i = Math.max(0, list.findIndex(q => t < q.to || q === list.at(-1))), here = list[i], v = here.v(t); if (v === null) return null; const go = (other, border, sign) => { const o = other ? other.v(border) : null; return o === null ? v : mix(v, o, .5 - .5 * clamp(sign * (border - t) / SOFT)) }; return t - here.from < SOFT && i ? go(list[i - 1], here.from, -1) : go(list[i + 1], here.to, 1) }
  }
  return fail('E502', `${who} takes a number, a list, a lambda or one number for each stretch, not a ${kindOf(value)}`, 'For example 6, or ({ k }) => 2 + 20 * k, or { shore: 6, gorge: 1.5 }.')
}
// #region valley
// The same land, opened along a walk. wide: how far the floor reaches to each side, in meters. soft: how many meters its walls need to reach the old land.
// Where wide is null, the land stays what it was, for example below a bridge. How high is the floor? As high as the walk says, if its points have heights. Otherwise it is as high as floor,
// another land: a gorge through a ridge lies as deep as the plain in front of it. Without floor, it is as high as the old land, so the way goes over every hill, and only its sides are level.
export const valley = asks('valley', { wide: 4, soft: 6, floor: null }, (land, w, { wide, soft, floor }) => {
  const { line, speed, seconds } = walkOf('valley()', w), f = reader(land), g = floor === null ? f : reader(floor), W = along('wide', wide, w), S = along('soft', soft, w), n = line.n, use = new Uint8Array(n + 1)
  const list = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * seconds, a = W(t); use[i] = a === null ? 0 : 1; return [a ?? 0, S(t), line.high ? line.Y[i] : g(line.X[i], line.Z[i])] })
  const all = use.every(Boolean) ? null : use
  return field(({ at: { x, z } }) => {
    const { gone, far } = nearest(line, x, z, undefined, all), q = gone / line.long * n, i = Math.min(n - 1, Math.floor(q)), a = list[i], b = list[i + 1], [w, s, y] = Number.isFinite(far) ? [0, 1, 2].map(k => mix(a[k], b[k], q - i)) : [0, 0, 0]
    const old = far < w ? 1 : far >= w + s ? 0 : 1 - ease(w, w + s, far)
    return old ? mix(f(x, z), y, old) : f(x, z)
  })
})
// #endregion

// ---------------------------------------------------------------- the ground along a walk

// #region laid
// The ground of a place through which a walk leads. The triangles are small where somebody walks, and large far away: we begin with squares of 64 meters, and whatever lies near the way
// is cut into four, and then into four again. A usual ground (stage.js) has its small triangles in the middle, and a gorge at its edge would get teeth.
const SIDES = [[64, 40, 24, 3], [32, 13, 24, 2], [16, -Infinity, 22, 1]], FINE = 38          // a side, how near the way has to come so that it is cut, how many cells, and how far its edge hangs down
export function laid(land, w, { tint: [tint, shade, rock] = ['lawn', 'under', 'stone'], trail = null, wet = 0, reach = 90, floor = null } = {}) {
  const { X, Z, n } = walkOf('.ground()', w).line, box = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], groups = new Map(), worn = trail === false ? 0 : trail ?? w.trail(1), from = k => Math.floor((box[k] - reach) / 64) * 64 + 32
  // Squares of 16 meters are drawn four at a time, because every surface of its own costs the graphics card an order.
  const lay = (x, z, k, cells) => { const side = Math.max(32, SIDES[k][0]), at = [x, z].map(v => (Math.floor(v / side) + .5) * side), key = `${side} ${at}`; (groups.get(key) ?? groups.set(key, { at, side, list: [] }).get(key)).list.push({ x, z, side: SIDES[k][0], cells, skirt: SIDES[k][3] }) }
  const cut = (x, z, k) => { const [side, near, cells] = SIDES[k], far = nearest(w.line, x, z).far - side * .7071; if (far > reach) return; if (far < near) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cut(x + a * side / 4, z + b * side / 4, k + 1); else lay(x, z, k, k === 2 && far < 1 ? FINE : cells) }
  for (let x = from(0); x < box[2] + reach + 32; x += 64) for (let z = from(1); z < box[3] + reach + 32; z += 64) cut(x, z, 0)
  const all = [...groups.values()], shapes = all.map(({ at, list }) => onePatch(list.map(q => ({ at: [q.x - at[0], 0, q.z - at[1]], patch: patch(land, { side: q.side, cells: q.cells, at: [q.x, q.z], base: 0, skirt: q.skirt, wet, trail: worn }) })), at, floor))
  return whole => whole.emit(part('patch').shape(({ i }) => shapes[i]).marks('land').tint(tint).shade(shade).fade(rock), arrangement('ground', () => all.map(({ at: [x, z] }) => ({ m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1] }))))
}
// Several patches as one surface. at: where the middle of each one lies.
const onePatch = (list, [X, Z] = [0, 0], floor = null) => list.length === 1 && !floor ? list[0].patch : shape.from({ ...stateOf(shape('patch', o => {
  const meshes = list.map(q => (o.share < 1 ? q.patch.detail(o.share) : q.patch).mesh()), sum = key => meshes.reduce((n, m) => n + m[key].length, 0), out = { position: new Float32Array(sum('position')), normal: new Float32Array(sum('normal')), along: new Float32Array(sum('along')), across: new Float32Array(sum('across')), index: new Uint32Array(sum('index')) }; let v = 0, t = 0
  meshes.forEach((m, k) => { const [x, y, z] = list[k].at, n = m.along.length; for (let i = 0; i < n; i++) { out.position[3 * (v + i)] = m.position[3 * i] + x; out.position[3 * (v + i) + 1] = m.position[3 * i + 1] + y; out.position[3 * (v + i) + 2] = m.position[3 * i + 2] + z } out.normal.set(m.normal, 3 * v); out.along.set(m.along, v); out.across.set(m.across, v); for (let i = 0; i < m.index.length; i++) out.index[t + i] = m.index[i] + v; v += n; t += m.index.length })
  // What has grown may have colored the ground as well (biotope.js).
  if (floor) { const m = floor.list.length, share = new Float32Array(v * m); for (let i = 0; i < v; i++) floor.at(out.position[3 * i] + X, out.position[3 * i + 2] + Z, share, i * m); out.hue = { list: floor.list, share } }
  return { finished: out }
})), plain: true, bounds: () => { const all = list.map(q => ({ at: q.at, ...q.patch.bounds })), low = Math.min(...all.map(q => q.at[1] + q.middle - q.radius)), high = Math.max(...all.map(q => q.at[1] + q.middle + q.radius)), middle = (low + high) / 2; return { middle, radius: Math.max(...all.map(q => Math.hypot(q.at[0], q.at[1] + q.middle - middle, q.at[2]) + q.radius)) } } })
// #endregion

// ---------------------------------------------------------------- one floor above another

// #region floors
// A field has one number for every point, so nobody can go over a bridge and below it. floors() keeps more than one: the land, and decks above it.
// deck(from, to): a straight strip between two points [x, y, z], and wide meters broad. deck('cage'): wherever the copy with this name is now.
export const deck = asks('deck', { wide: 2, on: 'wood' }, (from, to, { wide, on }) => {
  if (typeof from === 'string') return { name: from, wide, on }
  if (!Array.isArray(from) || !Array.isArray(to) || from.length !== 3 || to.length !== 3) fail('E503', 'deck() takes two points as [x, y, z], or the name of a part', "For example deck([-8, 12, 0], [8, 12, 0], { wide: 3 }), or deck('cage', null, { wide: 2 }).")
  return { from, to, wide, on }
})
const over = (d, x, z, find) => {
  if (d.name) { const [node] = find?.(d.name) ?? []; if (!node) return null; const m = node.matrix; return Math.max(Math.abs(x - m[12]), Math.abs(z - m[14])) <= d.wide / 2 ? m[13] : null }
  const [ax, ay, az] = d.from, dx = d.to[0] - ax, dz = d.to[2] - az, l = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / l
  return t < 0 || t > 1 || Math.abs((x - ax) * dz - (z - az) * dx) / Math.sqrt(l) > d.wide / 2 ? null : mix(ay, d.to[1], t)
}
export const floors = (land, ...decks) => {
  const f = reader(land), firm = decks.filter(d => !d.name)
  // Whoever says only x and z gets the highest floor. So plants, and giants with long legs, stand on the bridge.
  const top = (x, z) => firm.reduce((y, d) => { const q = over(d, x, z); return q === null ? y : Math.max(y, q) }, f(x, z))
  return noted(field.from({ f: top, land: f, decks, made: { how: 'lambda', lambda: ({ at }) => top(at.x, at.z) } }), ['floors', [land, ...decks]])
}
// The highest floor that is not above the knee of whoever stands at the height y. Without a y, or on a land with a single floor, it is that floor. find looks for copies by name.
const KNEE = .7
export function floorBelow(land, x, z, y, find) {
  const s = kindOf(land) === 'field' ? stateOf(land) : null; if (!s?.decks || y === undefined || y === null) return { y: reader(land)(x, z), on: null }
  const top = s.land(x, z); let best = top, on = null, inside = false
  for (const d of s.decks) {
    const q = over(d, x, z, find); if (q === null || q > y + KNEE) continue
    // In a cave the land lies above the head. For whoever is below it and above the floor of the cave (under: true), it does not count.
    if (d.under && y < top - .35) { if (!inside || q > best) { best = q; on = d; inside = true } } else if (!inside && q > best) { best = q; on = d }
  }
  return { y: best, on: on?.on ?? null, deck: on }
}
// All floors at one place, from the lowest to the highest.
export const floorsAt = (land, x, z, find) => { const s = stateOf(land); return s.decks ? [s.land(x, z), ...s.decks.map(d => over(d, x, z, find)).filter(y => y !== null)].sort((a, b) => a - b) : [reader(land)(x, z)] }
// For .keep(): stand on the floor that is under the feet.
export const onFloors = land => ({ self: { at }, world }) => ({ x: at.x, y: floorBelow(land, at.x, at.z, at.y, name => world.graph.find(name)).y, z: at.z })
// #endregion

// ---------------------------------------------------------------- somebody goes along

// #region going
// For .act(): go along a walk from its beginning to its end, as fast as the walk says. stops: [second, how long], or ['wood', second, how long], for whoever stays somewhere.
// Behind it can stand { faces: [x, z] }, a point to look at while one stays there, or [x, y, z] for whoever should also look up or down. ahead: how many meters ahead the goal lies.
// when: a lambda. Nobody sets out before it says yes. again: so many seconds after the end, one begins anew. self.gone is the second of the walk that has been reached.
// Whoever was led away by a click goes there, and then comes back to the way.
export const going = asks('going', { stops: [], ahead: 1.6, rest: 2, again: null, when: null }, (w, { stops, ahead, rest, again, when }) => {
  const plan = planned(w, { stops, ahead, rest, again, when }), step = seek({ speed: w.speed })
  return c => { plan(c); return step(c) }
})
// Where to? The goal lies on the way, a little ahead of whoever goes there.
const planned = (w, { stops, ahead, rest, again, when }) => {
  const { seconds, speed } = walkOf('going()', w), list = stops.map(q => typeof q[0] === 'string' ? [w.when(q[0]) + (q[1] ?? 0), ...q.slice(2)] : q).sort((a, b) => a[0] - b[0])
  return c => {
    const { self, dt, world, pointer } = c; if (world.calm || when && !(self.off ||= when(c))) return
    if (pointer?.steer || self.goal && !self.goal.strolling) { self.rests = rest; self.lost = true; return }
    if (self.lost) { self.lost = false; self.gone = w.when([self.at.x, self.at.y, self.at.z], (self.gone ?? 0) + 30) }
    self.gone ??= 0; if ((self.rests = (self.rests ?? rest) - dt) > 0) {
      self.goal = null; if (self.faces) { const p = self.faces, X = p[0] - self.at.x, Z = p.at(-1) - self.at.z, a = Math.atan2(X, Z) - self.heading; self.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-2 * dt)); self.tilt = p.length > 2 ? Math.atan2(p[1] - self.at.y - 1, Math.hypot(X, Z)) : 0 } return
    }
    self.faces = null
    const next = list.find(([t]) => t > (self.stayed ?? -1) && t <= self.gone); if (next) { self.stayed = next[0]; self.rests = next[1]; self.faces = next[2]?.faces ?? null; return }
    if (self.gone >= seconds) { if (again !== null && (self.over = (self.over ?? 0) + dt) > again) Object.assign(self, { gone: 0, stayed: -1, over: 0 }); self.goal = null; return }
    // The second of the walk goes on only as fast as the feet do.
    const [x, z] = w.at(self.gone), late = Math.hypot(self.at.x - x, self.at.z - z), high = w.high(self.gone), carried = high !== null && Math.abs(self.at.y - high) > 1.2; if (!carried) self.gone = Math.min(seconds, self.gone + dt * clamp(1.6 - late / ahead, 0, 1.25)); else { self.gone = Math.max(self.gone, w.when([self.at.x, self.at.y, self.at.z], self.gone + 60)) }          // a lift takes its own time
    const [X, Z] = w.at(self.gone + ahead / speed); self.goal = { x: X, z: Z, strolling: true }
  }
}
// #endregion

export { nearest as nearestOf, round360 }
