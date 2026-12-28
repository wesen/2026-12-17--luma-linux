// Strides: a walk as a function of the time. limbs.js lets an animal decide in every step which foot it lifts next, so somebody has to work out all steps, also those that nobody sees.
// Here nobody decides anything. The way is closed, every print on it is known before the walk begins, and the time says between which two prints a foot is. So a giant that nobody looks at costs nothing,
// it is where it has to be when somebody turns around, and two visitors see the same step at the same moment. No drawing.
import { hold, lerp, TAU } from './earth.js'

const smooth = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t) }
const rest = (a, n) => { const r = a % n; return r < 0 ? r + n : r }

// ---------------------------------------------------------------- the way

// #region loop
// A closed way through points [x, z], smooth everywhere. at(s, out) says where it is after s meters, and which way it goes there. It goes round, so s may be as large as it likes.
// A third number of a point is a height, for whoever flies: out.y. soft: over how many meters a body turns. The heading at a point is the mean of all headings so far before and behind it.
export function loop(points, { closer = .5, soft = 4 } = {}) {
  const n0 = points.length, fine = [], given = points.map(p => [p[0], p[1], p[2] ?? 0])
  for (let i = 0; i < n0; i++) {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => given[rest(k, n0)]), m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .4))
    for (let k = 0; k < m; k++) { const t = k / m; fine.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) }
  }
  const sum = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; sum.push(sum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])) }
  const long = sum.at(-1), n = Math.max(8, Math.round(long / closer)), step = long / n, [X, Z, Y, A, W] = Array.from({ length: 5 }, () => new Float64Array(n + 1))
  for (let k = 0, i = 1; k <= n; k++) { const s = Math.min(long, k * step); while (i < fine.length && sum[i] < s) i++; const t = (s - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]), a = fine[i - 1], b = fine[i % fine.length]; X[k] = lerp(a[0], b[0], t); Z[k] = lerp(a[1], b[1], t); Y[k] = lerp(a[2], b[2], t) }
  // Headings as numbers that go on: after one round to the left, the last one is 2π larger than the first.
  for (let k = 0; k < n; k++) W[k] = Math.atan2(X[k + 1] - X[k], Z[k + 1] - Z[k]); for (let k = 1; k < n; k++) W[k] += TAU * Math.round((W[k - 1] - W[k]) / TAU)
  const whole = TAU * Math.round((W[n - 1] - W[0]) / TAU), wide = Math.max(1, Math.round(soft / step)), read = k => W[rest(k, n)] + whole * Math.floor(k / n)
  for (let k = 0; k <= n; k++) { let s = 0; for (let d = -wide; d < wide; d++) s += read(k + d); A[k] = s / (2 * wide) }
  const at = (s, out) => { const q = rest(s, long) / step, i = Math.min(n - 1, Math.floor(q)), t = q - i; out.x = X[i] + (X[i + 1] - X[i]) * t; out.z = Z[i] + (Z[i + 1] - Z[i]) * t; out.y = Y[i] + (Y[i + 1] - Y[i]) * t; out.turn = A[i] + (A[i + 1] - A[i]) * t; return out }
  return { long, at, points: Array.from({ length: n }, (_, k) => [X[k], Z[k]]) }
}
// #endregion

// #region pace
// How far has somebody gone after t seconds? rests: [[after how many meters, for how many seconds], …]. Before a rest it slows down for slow seconds, and afterwards it sets out just as gently.
// gone(t) counts on from round to round. still(t) says how much it stands, from 0 to 1. round: how many seconds a round takes.
export function pace(long, { speed = 1, rests = [], slow = 3 } = {}) {
  const list = rests.map(([s, wait]) => [rest(s, long), wait]).sort((a, b) => a[0] - b[0]); if (!list.length) return { round: long / speed, gone: t => t * speed, still: () => 0 }
  // Pieces of a round: from one rest to the next, then the rest itself. Slowing down takes as long as twice the way at full speed would.
  const pieces = []; let clock = 0
  list.forEach(([s, wait], i) => { pieces.push({ from: clock, s, wait }); clock += wait; const to = i + 1 < list.length ? list[i + 1][0] : list[0][0] + long, way = to - s, ramp = Math.min(slow, way / speed), all = way / speed + ramp; pieces.push({ from: clock, s, way, ramp, all, fast: way / (all - ramp) }); clock += all })
  const round = clock, find = t => { let i = pieces.length - 1; while (i > 0 && pieces[i].from > t) i--; return pieces[i] }
  // Within a piece the speed rises for ramp seconds, stays, and falls again. The way is the area below it.
  const way = (p, t) => { const { ramp, all, fast } = p, rising = u => fast * ramp * (u * u * u - u * u * u * u / 2); return t < ramp ? rising(t / ramp) : t < all - ramp ? fast * (t - ramp / 2) : p.way - rising((all - t) / ramp) }
  return {
    round,
    gone(t) { const k = Math.floor(t / round), q = t - k * round, p = find(q); return k * long + p.s + (p.way ? way(p, q - p.from) : 0) },
    still(t) { const q = t - Math.floor(t / round) * round, p = find(q); if (!p.way) return 1; const u = q - p.from; return 1 - smooth(Math.min(u, p.all - u) / p.ramp) },
  }
}
// #endregion

// ---------------------------------------------------------------- the feet

const ease = (a, b, v) => smooth((v - a) / (b - a)), across = q => ease(.12, .88, q), arc = q => ease(0, .36, q) * ease(0, .36, 1 - q)
// Which foot is lifted when, as a share of a round of all feet: every foot half a round after its neighbor, or as near to half as their number allows. Feet are counted once around the body.
export const inTurn = n => Array.from({ length: n }, (_, i) => i * Math.floor(n / 2) / n % 1)

// #region strider
// Somebody with feet on a closed way.
//   way         from loop()
//   feet        where each foot stands when the body stands: [to the left, ahead], in meters from its middle. x is the left side of whoever looks along z
//   stride      how far the body goes while every foot is lifted once. It is changed a little, so that a round is a whole number of strides, and all prints are known
//   duty        the share of this time that a foot stands. lifts: the moment at which each of them is put down, from 0 to 1
//   lift        how high a foot is raised, high: how high the body is above the middle of its feet
//   speed, rests, slow, late: see pace(). rests are shares of the way here. late: how many seconds it is ahead of somebody who begins at the beginning
//   behind      so many meters it follows somebody who goes the same way. It stands whenever he stands
//   height      the ground at x, z. clear: (x, z) => [x, z], moves a print out of something that is in its way
//   lean        how much of the slope of the ground the body takes over, sway: how far it leans to the feet that stand
// at(t, pose) writes where everything is into pose: x, y, z, turn, up, still, and for every foot x, y, z, turn, air (0 to 1, how high it is raised) and since (seconds since it came down).
export function strider({ way, feet, stride, duty = .7, lifts = inTurn(feet.length), lift = 1, high = 0, speed = 1, rests = [], slow = 3, late = 0, behind = 0, height = () => 0, clear = null, lean = .4, sway = .2, bob = 0, most = Infinity, hips = null }) {
  const n = feet.length, rounds = Math.max(3, Math.round(way.long / stride)), step = way.long / rounds, here = { x: 0, y: 0, z: 0, turn: 0 }, when = pace(way.long, { speed, rests: rests.map(([s, wait]) => [s * way.long, wait]), slow })
  // All prints of a round. Foot i comes down for the k-th time where its home will be in the middle of the time that it stands there.
  const P = new Float64Array(4 * n * rounds), print = (i, k) => 4 * (i * rounds + rest(k, rounds))
  for (let i = 0; i < n; i++) for (let k = 0; k < rounds; k++) {
    way.at((k + duty / 2 - lifts[i]) * step, here); const s = Math.sin(here.turn), c = Math.cos(here.turn), [a, b] = feet[i]; let x = here.x + a * c + b * s, z = here.z - a * s + b * c
    if (clear) [x, z] = clear(x, z, i); const o = print(i, k); P[o] = x; P[o + 1] = height(x, z); P[o + 2] = z; P[o + 3] = here.turn
  }
  const spread = feet.reduce((q, [a, b]) => [q[0] + a * a, q[1] + b * b], [1e-6, 1e-6]), base = new Float64Array(n)
  const fresh = () => ({ x: 0, y: 0, z: 0, turn: 0, up: [0, 1, 0], still: 0, gone: 0, feet: feet.map(() => ({ x: 0, y: 0, z: 0, turn: 0, air: 0, since: 0 })) })
  function at(t, pose = fresh()) {
    t += late; const gone = when.gone(t) - behind, still = pose.still = when.still(t); pose.gone = gone; way.at(gone, here); pose.turn = here.turn; const s = Math.sin(here.turn), c = Math.cos(here.turn); let sum = 0, wx = 0, wz = 0, all = 0
    for (let i = 0; i < n; i++) {
      const round = gone / step + lifts[i], k = Math.floor(round), f = round - k, foot = pose.feet[i], o = print(i, k), turned = TAU * Math.round((here.turn - P[o + 3]) / TAU)
      if (f < duty) { foot.x = P[o]; foot.y = base[i] = P[o + 1]; foot.z = P[o + 2]; foot.turn = P[o + 3] + turned; foot.air = 0; foot.since = f * step / speed } else {
        // On its way to the next print: up, over and down. Whoever rests in the middle of a step puts the foot down where it is, and lifts it again when it goes on.
        const u = (f - duty) / (1 - duty), e = across(u), q = print(i, k + 1), up = arc(u) * (1 - still); foot.x = lerp(P[o], P[q], e); foot.z = lerp(P[o + 2], P[q + 2], e); let y = lerp(P[o + 1], P[q + 1], e); base[i] = y
        if (still > 0) y = lerp(y, height(foot.x, foot.z), still); if (up > 0) y = Math.max(y, lerp(y, height(foot.x, foot.z), up)); foot.y = y + lift * up; foot.air = up; foot.since = 1e3
        const next = P[q + 3] + TAU * Math.round((P[o + 3] - P[q + 3]) / TAU); foot.turn = lerp(P[o + 3], next, e) + turned
      }
      const w = 1 - .9 * foot.air, [a, b] = feet[i]; sum += base[i]; wx += w * (foot.x - here.x - a * c - b * s); wz += w * (foot.z - here.z + a * s - b * c); all += w
    }
    // The ground below the body, and how it leans: a plane through all feet, seen in the directions of the body.
    const mean = sum / n; let left = 0, ahead = 0; for (let i = 0; i < n; i++) { const [a, b] = feet[i]; left += a * (base[i] - mean); ahead += b * (base[i] - mean) } left *= lean / spread[0]; ahead *= lean / spread[1]
    const l = Math.hypot(left, 1, ahead); pose.up[0] = -(left * c + ahead * s) / l; pose.up[1] = 1 / l; pose.up[2] = -(ahead * c - left * s) / l
    pose.x = here.x + sway * wx / all; pose.z = here.z + sway * wz / all; pose.y = mean + high + bob * Math.sin(TAU * n * gone / step)
    // No leg is longer than its bones. The body bends down as far as the most stretched one needs.
    if (hips) for (let i = 0; i < n; i++) { const [hx, hy, hz] = hips[i], foot = pose.feet[i], dx = pose.x + hx * c + hz * s - foot.x, dz = pose.z - hx * s + hz * c - foot.z, room = Math.sqrt(Math.max(.05, most * most - dx * dx - dz * dz)); if (pose.y + hy - foot.y > room) pose.y = foot.y + room - hy }
    return pose
  }
  return { at, fresh, step, rounds, round: when.round, way, prints: P, long: way.long }
}
// #endregion

// ---------------------------------------------------------------- frames, as 16 numbers

// #region frames
// A frame at p whose y axis is the unit vector u. Its z axis points as near to f as it can.
export function put(out, px, py, pz, ux, uy, uz, fx, fy, fz, k = 1) {
  const d = fx * ux + fy * uy + fz * uz; let zx = fx - d * ux, zy = fy - d * uy, zz = fz - d * uz, l = Math.sqrt(zx * zx + zy * zy + zz * zz)
  if (l < 1e-5) { zx = 0; zy = -uz; zz = uy; l = Math.sqrt(zy * zy + zz * zz) || 1; if (l === 1 && !zy && !zz) zz = 1 } zx /= l; zy /= l; zz /= l
  out[0] = k * (uy * zz - uz * zy); out[1] = k * (uz * zx - ux * zz); out[2] = k * (ux * zy - uy * zx); out[3] = 0; out[4] = k * ux; out[5] = k * uy; out[6] = k * uz; out[7] = 0; out[8] = k * zx; out[9] = k * zy; out[10] = k * zz; out[11] = 0; out[12] = px; out[13] = py; out[14] = pz; out[15] = 1
  return out
}
// The frame of a body that stands at pose: up is its y axis, and it looks along turn.
export const stand = (out, p, k = 1) => put(out, p.x, p.y, p.z, p.up[0], p.up[1], p.up[2], Math.sin(p.turn), 0, Math.cos(p.turn), k)
// A point of the world, seen from a frame whose axes are all k long. The answer is written into three numbers of a list.
export function seenFrom(m, x, y, z, out, at = 0) {
  const k = m[4] * m[4] + m[5] * m[5] + m[6] * m[6], a = x - m[12], b = y - m[13], c = z - m[14]
  out[at] = (m[0] * a + m[1] * b + m[2] * c) / k; out[at + 1] = (m[4] * a + m[5] * b + m[6] * c) / k; out[at + 2] = (m[8] * a + m[9] * b + m[10] * c) / k; return out
}
// A whole frame of the world, seen from another one.
export function within(m, w, out) {
  const k = m[4] * m[4] + m[5] * m[5] + m[6] * m[6]
  for (let c = 0; c < 4; c++) { const last = c === 3, a = w[4 * c] - (last ? m[12] : 0), b = w[4 * c + 1] - (last ? m[13] : 0), d = w[4 * c + 2] - (last ? m[14] : 0); for (let r = 0; r < 3; r++) out[4 * c + r] = (m[4 * r] * a + m[4 * r + 1] * b + m[4 * r + 2] * d) / k; out[4 * c + 3] = last ? 1 : 0 }
  return out
}
// #endregion

// #region bent
// Two bones, a and b long, from a hip to an ankle. The knee goes where side points. thigh and shin are the frames of the bones, which run along their y axes.
export function bent(hip, fx, fy, fz, a, b, side, thigh, shin) {
  let dx = fx - hip[0], dy = fy - hip[1], dz = fz - hip[2], far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; dx /= far; dy /= far; dz /= far; far = hold(far, Math.abs(a - b) + 1e-4, (a + b) * .9995)
  const along = (far * far + a * a - b * b) / (2 * far), out = Math.sqrt(Math.max(0, a * a - along * along)), d = side[0] * dx + side[1] * dy + side[2] * dz; let sx = side[0] - d * dx, sy = side[1] - d * dy, sz = side[2] - d * dz; const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= l; sy /= l; sz /= l
  const ux = (dx * along + sx * out) / a, uy = (dy * along + sy * out) / a, uz = (dz * along + sz * out) / a, kx = hip[0] + ux * a, ky = hip[1] + uy * a, kz = hip[2] + uz * a, vx = (dx * (far - along) - sx * out) / b, vy = (dy * (far - along) - sy * out) / b, vz = (dz * (far - along) - sz * out) / b
  put(thigh, hip[0], hip[1], hip[2], ux, uy, uz, sx, sy, sz); put(shin, kx, ky, kz, vx, vy, vz, sx, sy, sz)
}
// #endregion

// #region bow
// Three bones or more: all joints lie on one circle, as in limbs.js. How strongly it is curved is found by halving. frames: one list of 16 numbers for each bone.
export function bow(hip, fx, fy, fz, bones, side, frames) {
  let dx = fx - hip[0], dy = fy - hip[1], dz = fz - hip[2], far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; dx /= far; dy /= far; dz /= far; let long = 0, widest = 0; for (const l of bones) { long += l; if (l > widest) widest = l } far = hold(far, .05 * long, .9995 * long)
  const d = side[0] * dx + side[1] * dy + side[2] * dz; let sx = side[0] - d * dx, sy = side[1] - d * dy, sz = side[2] - d * dz; const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= l; sy /= l; sz /= l
  let low = 1e-6, high = 2 / widest, all = 0
  for (let k = 0; k < 18; k++) { const curve = (low + high) / 2; all = 0; for (const l of bones) all += 2 * Math.asin(Math.min(1, l * curve / 2)); if (all < TAU && 2 / curve * Math.sin(all / 2) > far) low = curve; else high = curve }
  all = 0; for (const l of bones) all += 2 * Math.asin(Math.min(1, l * low / 2)); let angle = all / 2, x = hip[0], y = hip[1], z = hip[2]
  for (let i = 0; i < bones.length; i++) { const l = bones[i], t = 2 * Math.asin(Math.min(1, l * low / 2)); angle -= t / 2; const c = Math.cos(angle), s = Math.sin(angle), ux = dx * c + sx * s, uy = dy * c + sy * s, uz = dz * c + sz * s; put(frames[i], x, y, z, ux, uy, uz, sx * c - dx * s, sy * c - dy * s, sz * c - dz * s); x += ux * l; y += uy * l; z += uz * l; angle -= t / 2 }
}
// #endregion
