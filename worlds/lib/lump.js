// Lumps: bodies that have no line in their middle. A lump is a field in space. For every point it says how deep inside it lies.
// The depth is above zero inside, zero on the skin, and below zero outside. And it is a promise: no skin is nearer than it says.
// That holds because it never changes faster than one moves, whatever is joined, cut or hollowed. Only a lambda can break it.
// The skin is found by asking at the corners of small cubes. No drawing.
import { api, asks, fail, kindOf, stateOf, reader, random, noise, field, mix, clamp, unit, cross, dot } from './core.js'
import { rail } from './rail.js'
import { skinOf } from './skin.js'

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const size = a => Math.hypot(a[0], a[1], a[2])
const FAR = 1e9, EVERYWHERE = [-FAR, -FAR, -FAR, FAR, FAR, FAR]

// ---------------------------------------------------------------- two depths become one

// #region soft
// How deep is a point inside of two bodies that have grown together? The larger depth counts. Where both are nearly equal,
// there is a bonus. It is a quarter of soft where they are equal, and nothing where they differ by more than soft.
export const together = (a, b, soft = 0) => {
  const close = soft > 0 ? Math.max(0, 1 - Math.abs(a - b) / soft) : 0
  return Math.max(a, b) + soft / 4 * close * close
}
// Cutting is the same question, asked from the other side: outside of the first body, or inside of the one that cuts.
export const without = (a, b, soft = 0) => -together(-a, b, soft)
export const shared = (a, b, soft = 0) => -together(-a, -b, soft)
// #endregion
// Who has the say? The share of the second of the two, from 0 to 1. Where both are equally deep it is a half.
const share = (a, b, soft) => { const close = soft > 0 ? Math.max(0, 1 - Math.abs(a - b) / soft) : 0; return b > a ? 1 - close / 2 : close / 2 }

// The mean of some points, or of anything else that is a list of numbers.
export const mean = points => points[0].map((_, k) => points.reduce((sum, p) => sum + p[k], 0) / points.length)

// ---------------------------------------------------------------- the tree of a lump

// A lump is a small tree. Its leaves are balls, lines, lands and lambdas, and its forks join two bodies into one. Every node knows
//   depth(x, y, z)       how deep the point is
//   trim(x, y, z, h)     the same body as it matters within h meters around the point. What is too far away to have a say is left out.
//                        The depth at the point itself is in V afterwards
//   box()                [left, low, back, right, high, front]: the body lies inside
//   slope(x, y, z)       the depth again, and in G the way in: the direction in which it grows, and how fast
//   steep(box)           how many meters the depth can change in one meter. For all but a few bodies this is 1
//   tell(x, y, z, w, c, out, color)   who is there: adds what the leaves know to out, each with its share: w for numbers, c for colors
let V = 0
let S = 1                       // the steepness of the whole tree that is being trimmed
const G = new Float64Array(3)
// Two bodies and their ways in, each with its share. other is -1 for a body that is cut away.
const weighed = (k, p, q, r, other = 1) => { const l = 1 - k, o = k * other; G[0] = l * p + o * G[0]; G[1] = l * q + o * G[1]; G[2] = l * r + o * G[2] }

// A body is never deeper anywhere than the box around it. So the box says, without asking the body, how deep a point can be at most.
// Outside of the box, a body may say less than the real distance. sure is the share of it that it says at least. Of a lambda, nothing
// is known, so there sure is 0. Whatever is left of a tree after trimming keeps the box that the whole had, and this number too.
const atMost = (node, x, y, z) => { const b = node.around ??= node.box(), sure = trust(node), v = Math.min(x - b[0], b[3] - x, y - b[1], b[4] - y, z - b[2], b[5] - z); return !sure ? FAR : v < 0 ? sure * v : v }
const trust = node => node.sure ??= Math.min(1, ...[node.a, node instanceof Cut ? null : node.b].filter(one => one?.depth).map(trust))
const kept = (node, whole) => { node.around = whole.around; node.sure = whole.sure; return node }

// #region ball
class Ball {
  constructor([x, y, z], r) { this.x = x; this.y = y; this.z = z; this.r = r }
  depth(x, y, z) { x -= this.x; y -= this.y; z -= this.z; return this.r - Math.sqrt(x * x + y * y + z * z) }
  // #endregion
  slope(x, y, z) { x -= this.x; y -= this.y; z -= this.z; const l = Math.sqrt(x * x + y * y + z * z), q = -1 / (l || 1e-9); G[0] = q * x; G[1] = q * y; G[2] = q * z; return this.r - l }
  trim(x, y, z) { V = this.depth(x, y, z); return this }
  box() { const { x, y, z, r } = this; return [x - r, y - r, z - r, x + r, y + r, z + r] }
  steep() { return 1 }
  tell(x, y, z, w, c, out, color) { lay(out, w, c, .12 * clamp((y - this.y) / this.r * .5 + .5), Math.abs(Math.atan2(x - this.x, z - this.z)) / Math.PI, color) }
}
// How deep is a point inside of a ball with three radii? The nearest place on its skin lies at right angles to it, and there is no
// formula for that. But one number t is enough to know it, t is found by a few guesses, and every guess is much better than the last.
let T = 0
function oval(x, y, z, a, b, c) {
  x = Math.abs(x) + 1e-9; y = Math.abs(y) + 1e-9; z = Math.abs(z) + 1e-9
  const A = a * a, B = b * b, C = c * c, ax = a * x, by = b * y, cz = c * z, least = Math.min(A, B, C)
  let t = Math.max(Math.sqrt(ax * ax + by * by + cz * cz) - Math.max(A, B, C), ax - A, by - B, cz - C)
  for (let k = 0; k < 12; k++) {
    const u = 1 / (t + A), v = 1 / (t + B), w = 1 / (t + C), p = ax * u, q = by * v, r = cz * w, P = p * p, Q = q * q, R = r * r
    const s = P + Q + R, more = s * (Math.sqrt(s) - 1) / (P * u + Q * v + R * w)
    t += more
    if (more < 1e-5 * (t + least)) break
  }
  T = t; x /= t + A; y /= t + B; z /= t + C
  return -t * Math.sqrt(x * x + y * y + z * z)
}
class Egg {
  constructor([x, y, z], [a, b, c]) { Object.assign(this, { x, y, z, a, b, c }) }
  depth(x, y, z) { return oval(x - this.x, y - this.y, z - this.z, this.a, this.b, this.c) }
  slope(x, y, z) { x -= this.x; y -= this.y; z -= this.z; const { a, b, c } = this, d = oval(x, y, z, a, b, c); x /= T + a * a; y /= T + b * b; z /= T + c * c; const g = -1 / (Math.sqrt(x * x + y * y + z * z) || 1e-9); G[0] = g * x; G[1] = g * y; G[2] = g * z; return d }
  trim(x, y, z) { V = this.depth(x, y, z); return this }
  box() { const { x, y, z, a, b, c } = this; return [x - a, y - b, z - c, x + a, y + b, z + c] }
  steep() { return 1 }
  tell(x, y, z, w, c, out, color) { lay(out, w, c, .12 * clamp((y - this.y) / this.b * .5 + .5), Math.abs(Math.atan2((x - this.x) / this.a, (z - this.z) / this.c)) / Math.PI, color) }
}

// #region line
// A line, cut into straight stretches. Around every place of a stretch lies a ball. How deep is a point in the one in which it is
// deepest? That is the radius there, minus the distance to its middle. And of all stretches, the largest of these numbers counts.
class Line {
  constructor(s, list) { this.s = s; this.list = list }          // s holds the numbers of all stretches, list says which of them matter
  depth(x, y, z) {
    const { a, d, square, r, more, lean } = this.s, list = this.list
    let most = -FAR
    for (let n = 0; n < list.length; n++) {
      const i = list[n], k = 3 * i, px = x - a[k], py = y - a[k + 1], pz = z - a[k + 2]
      // Where along the stretch is this ball? On an even line it is the nearest one. The dot product of chapter 3 says how far along that
      // is, from 0 to 1, if it is divided by the length and once more by the length. square is the length multiplied by itself.
      let t = px * d[k] + py * d[k + 1] + pz * d[k + 2]
      // On a line that gets thinner, it lies further back, where the balls are larger. The farther away the point is, the further back.
      if (lean[i] !== 0) t += lean[i] * Math.sqrt(Math.max(1e-12, px * px + py * py + pz * pz - t * t / square[i]))
      t /= square[i]; t = t < 0 ? 0 : t > 1 ? 1 : t
      const u = px - t * d[k], v = py - t * d[k + 1], w = pz - t * d[k + 2]
      const deep = r[i] + t * more[i] - Math.sqrt(u * u + v * v + w * w)
      if (deep > most) { most = deep; this.at = i; this.t = t }
    }
    return most
  }
  // #endregion
  slope(x, y, z) {
    const deep = this.depth(x, y, z), { a, d } = this.s, k = 3 * this.at, u = x - a[k] - this.t * d[k], v = y - a[k + 1] - this.t * d[k + 1], w = z - a[k + 2] - this.t * d[k + 2], q = -1 / (Math.sqrt(u * u + v * v + w * w) || 1e-9)
    G[0] = q * u; G[1] = q * v; G[2] = q * w
    return deep
  }
  trim(x, y, z, h) {
    const all = this.depth(x, y, z); V = all
    if (this.list.length < 2) return this
    const left = [], keep = this.list; const one = this.one ??= new Line(this.s, [0])
    for (const i of keep) { one.list[0] = i; if (one.depth(x, y, z) > all - 2 * h * S) left.push(i) }
    return left.length === keep.length ? this : kept(new Line(this.s, left), this)
  }
  box() { const b = [FAR, FAR, FAR, -FAR, -FAR, -FAR], { a, d, r, more } = this.s; for (const i of this.list) for (const t of [0, 1]) for (let k = 0; k < 3; k++) { const p = a[3 * i + k] + t * d[3 * i + k], q = r[i] + t * more[i]; b[k] = Math.min(b[k], p - q); b[k + 3] = Math.max(b[k + 3], p + q) } return b }
  steep() { return 1 }
  tell(x, y, z, w, c, out, color) {
    this.depth(x, y, z)
    const { a, d, front, from, to, base, share } = this.s, i = this.at, k = 3 * i, o = [x - a[k] - this.t * d[k], y - a[k + 1] - this.t * d[k + 1], z - a[k + 2] - this.t * d[k + 2]], f = [front[k], front[k + 1], front[k + 2]], ahead = unit([d[k], d[k + 1], d[k + 2]])
    lay(out, w, c, base + share * mix(from[i], to[i], this.t), Math.abs(Math.atan2(dot(o, cross(ahead, f)), dot(o, f))) / Math.PI, color)
  }
}
// A line whose cut is flat: wide to the sides, and tall towards the front. Where it gets thinner, its skin is slanted, and therefore
// nearer than straight across. fair is 1 for an even band, and less for this one, so that no skin is nearer than the depth says.
class Band {
  constructor(s, list) { this.s = s; this.list = list; this.sure = list.reduce((m, i) => Math.min(m, s.fair[i]), 1) }
  depth(x, y, z) {
    const { a, d, square, r, more, tall, taller, side, front, fair } = this.s, list = this.list
    let most = -FAR
    for (let n = 0; n < list.length; n++) {
      const i = list[n], k = 3 * i, px = x - a[k], py = y - a[k + 1], pz = z - a[k + 2]
      let t = (px * d[k] + py * d[k + 1] + pz * d[k + 2]) / square[i]; t = t < 0 ? 0 : t > 1 ? 1 : t
      const u = px - t * d[k], v = py - t * d[k + 1], w = pz - t * d[k + 2], A = r[i] + t * more[i], B = tall[i] + t * taller[i], C = Math.min(A, B)
      const p = u * side[k] + v * side[k + 1] + w * side[k + 2], q = u * front[k] + v * front[k + 1] + w * front[k + 2], deep = fair[i] * oval(p, q, Math.sqrt(Math.max(0, u * u + v * v + w * w - p * p - q * q)), A, B, C)
      if (deep > most) { most = deep; this.at = i; this.t = t }
    }
    return most
  }
  slope(x, y, z) { return asking(this, x, y, z) }
  trim(x, y, z, h) { const all = this.depth(x, y, z); V = all; if (this.list.length < 2) return this; const one = this.one ??= new Band(this.s, [0]), left = this.list.filter(i => { one.list[0] = i; return one.depth(x, y, z) > all - 2 * h * S }); return left.length === this.list.length ? this : kept(new Band(this.s, left), this) }
  box() { const b = [FAR, FAR, FAR, -FAR, -FAR, -FAR], { a, d, r, more, tall, taller } = this.s; for (const i of this.list) for (const t of [0, 1]) for (let k = 0; k < 3; k++) { const p = a[3 * i + k] + t * d[3 * i + k], q = Math.max(r[i] + t * more[i], tall[i] + t * taller[i]); b[k] = Math.min(b[k], p - q); b[k + 3] = Math.max(b[k + 3], p + q) } return b }
  steep() { return 1 }
  tell(...args) { Line.prototype.tell.apply(this, args) }
}

// Everything below a land. The height above or below it is no distance: on a slope the land is nearer than that.
class Land {
  constructor(height, reach, deep) { this.height = height; this.reach = reach; this.deep = deep; this.k = 1; this.low = -FAR; this.around = EVERYWHERE }          // its depth is no distance, so its box says nothing
  depth(x, y, z) { const d = (this.height(x, z) - y) * this.k, { reach } = this; return reach < FAR ? Math.min(d, reach - Math.abs(x), reach - Math.abs(z), y - this.low) : d }
  slope(x, y, z) { return asking(this, x, y, z) }
  trim(x, y, z) { V = this.depth(x, y, z); return this }
  // How steep is it, and how low? Ask at many places.
  survey(R) { let slope = 0, low = FAR, high = -FAR; const n = 40, e = .02; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * R, z = (j / n * 2 - 1) * R, h = this.height(x, z); slope = Math.max(slope, Math.hypot(this.height(x + e, z) - h, this.height(x, z + e) - h) / e); low = Math.min(low, h); high = Math.max(high, h) } this.sure = this.k = 1 / Math.hypot(1, slope); return [low, high] }
  box() { if (this.reach >= FAR) return EVERYWHERE; const R = this.reach, [low, high] = this.survey(R); this.low = low - this.deep; return [-R, this.low, -R, R, high + .1 * (high - low), R] }
  steep(box) { if (this.reach >= FAR && box) this.survey(Math.min(200, Math.max(...box.map(Math.abs)))); return 1 }
  tell(x, y, z, w, c, out, color) { lay(out, w, c, .1, .5, color) }
}
// Any lambda that gives a depth. How steep it is, and where the body ends, is found out by asking.
class Rule {
  constructor(lambda) { this.c = { at: { x: 0, y: 0, z: 0 }, noise }; this.lambda = lambda }
  depth(x, y, z) { const { at } = this.c; at.x = x; at.y = y; at.z = z; return this.lambda(this.c) }
  slope(x, y, z) { return asking(this, x, y, z) }
  trim(x, y, z) { V = this.depth(x, y, z); return this }
  box() { return EVERYWHERE }
  steep(box) { return this.slant = Math.max(1, sampled(this, box, 900) * 1.2) }
  tell(x, y, z, w, c, out, color) { lay(out, w, c, .5, .5, color) }
}

// #region both
// Two bodies, grown together. trim() is asked for every cube of the search. (x, y, z) is the middle of the cube, and h the way to its
// corners. If one of the two is so much deeper that the other cannot have a say anywhere in this cube, only the deeper one is returned.
// So only a few pieces are left in the smallest cubes, however many the body has. The depth in the middle is in V afterwards. S is how
// much a depth can change over one meter: 1, and more only if a lambda does not keep the promise.
class Both {
  constructor(a, b, soft) { this.a = a; this.b = b; this.soft = soft }
  depth(x, y, z) { return together(this.a.depth(x, y, z), this.b.depth(x, y, z), this.soft) }
  trim(x, y, z, h) {
    const enough = 2 * h * S + this.soft, mostA = atMost(this.a, x, y, z), mostB = atMost(this.b, x, y, z)
    // atMost() is quick. It knows only the box around a body, and says how deep the point can be at most. Whoever can be deeper is asked
    // first. If the other one cannot come near that, it is not even asked.
    let a, b, deepA, deepB
    if (mostA >= mostB) { a = this.a.trim(x, y, z, h); deepA = V; if (deepA - mostB > enough) return a; b = this.b.trim(x, y, z, h); deepB = V }
    else { b = this.b.trim(x, y, z, h); deepB = V; if (deepB - mostA > enough) return b; a = this.a.trim(x, y, z, h); deepA = V }
    if (deepA - deepB > enough) { V = deepA; return a }
    if (deepB - deepA > enough) { V = deepB; return b }
    V = together(deepA, deepB, this.soft)
    return a === this.a && b === this.b ? this : kept(new Both(a, b, this.soft), this)
  }
  // #endregion
  slope(x, y, z) { const a = this.a.slope(x, y, z), p = G[0], q = G[1], r = G[2], b = this.b.slope(x, y, z); weighed(share(a, b, this.soft), p, q, r); return together(a, b, this.soft) }
  box() { const a = this.a.box(), b = this.b.box(), m = this.soft / 4; return a.map((v, k) => k < 3 ? Math.min(v, b[k]) - m : Math.max(v, b[k]) + m) }
  steep(box) { return Math.max(this.a.steep(box), this.b.steep(box)) }
  tell(x, y, z, w, c, out, color) { const k = share(this.a.depth(x, y, z), this.b.depth(x, y, z), this.soft), q = crisp(k); if (k < 1) this.a.tell(x, y, z, w * (1 - k), c * (1 - q), out, color); if (k > 0) this.b.tell(x, y, z, w * k, c * q, out, color) }
}
class Cut {
  constructor(a, b, soft) { this.a = a; this.b = b; this.soft = soft }
  depth(x, y, z) { return without(this.a.depth(x, y, z), this.b.depth(x, y, z), this.soft) }
  trim(x, y, z, h) {
    const enough = 2 * h * S + this.soft, a = this.a.trim(x, y, z, h), deepA = V
    if (-atMost(this.b, x, y, z) - deepA > enough) return a                                  // what cuts is far away
    const b = this.b.trim(x, y, z, h), deepB = V
    if (-deepB - deepA > enough) { V = deepA; return a }
    V = without(deepA, deepB, this.soft)
    return a === this.a && b === this.b ? this : kept(new Cut(a, b, this.soft), this)
  }
  slope(x, y, z) { const a = this.a.slope(x, y, z), p = G[0], q = G[1], r = G[2], b = this.b.slope(x, y, z); weighed(share(-a, b, this.soft), p, q, r, -1); return without(a, b, this.soft) }
  box() { return this.a.box() }
  steep(box) { return Math.max(this.a.steep(box), this.b.steep(box)) }
  // Where the cut runs, the skin has the color of what has cut it, if that has one.
  tell(x, y, z, w, c, out, color) { const k = share(-this.a.depth(x, y, z), this.b.depth(x, y, z), this.soft), q = crisp(k), own = this.b.color !== undefined; if (k < 1 || !own) this.a.tell(x, y, z, own ? w * (1 - k) : w, own ? c * (1 - q) : c, out, color); if (k > 0 && own) this.b.tell(x, y, z, w * k, c * q, out, color) }
}
class Inside {
  constructor(a, b, soft) { this.a = a; this.b = b; this.soft = soft }
  depth(x, y, z) { return shared(this.a.depth(x, y, z), this.b.depth(x, y, z), this.soft) }
  trim(x, y, z, h) {
    const a = this.a.trim(x, y, z, h), deepA = V, b = this.b.trim(x, y, z, h), deepB = V, enough = 2 * h * S + this.soft
    if (deepB - deepA > enough) { V = deepA; return a }
    if (deepA - deepB > enough) { V = deepB; return b }
    V = shared(deepA, deepB, this.soft)
    return a === this.a && b === this.b ? this : kept(new Inside(a, b, this.soft), this)
  }
  slope(x, y, z) { const a = this.a.slope(x, y, z), p = G[0], q = G[1], r = G[2], b = this.b.slope(x, y, z); weighed(share(-a, -b, this.soft), p, q, r); return shared(a, b, this.soft) }
  box() { const a = this.a.box(), b = this.b.box(); return a.map((v, k) => k < 3 ? Math.max(v, b[k]) : Math.min(v, b[k])) }
  steep(box) { return Math.max(this.a.steep(box), this.b.steep(box)) }
  tell(x, y, z, w, c, out, color) { const k = share(-this.a.depth(x, y, z), -this.b.depth(x, y, z), this.soft), q = crisp(k); if (k < 1) this.a.tell(x, y, z, w * (1 - k), c * (1 - q), out, color); if (k > 0) this.b.tell(x, y, z, w * k, c * q, out, color) }
}
// Only a wall below the skin is left.
class Hollow {
  constructor(a, wall) { this.a = a; this.wall = wall }
  depth(x, y, z) { const d = this.a.depth(x, y, z); return Math.min(d, this.wall - d) }
  slope(x, y, z) { const d = this.a.slope(x, y, z); if (d > this.wall - d) { G[0] *= -1; G[1] *= -1; G[2] *= -1 } return Math.min(d, this.wall - d) }
  trim(x, y, z, h) { const a = this.a.trim(x, y, z, h), d = V; V = Math.min(d, this.wall - d); return a === this.a ? this : kept(new Hollow(a, this.wall), this) }
  box() { return this.a.box() }
  steep(box) { return this.a.steep(box) }
  tell(...args) { this.a.tell(...args) }
}
// More flesh here, less there. The lambda gets the point, and where it is on the piece that is nearest.
class Swell {
  constructor(a, more) { this.a = a; this.more = more; const me = this; this.c = { at: { x: 0, y: 0, z: 0 }, noise, get along() { return me.where().along }, get across() { return me.where().across } } }
  where() { if (this.known) return this.known; const { at } = this.c, out = fresh(); this.a.tell(at.x, at.y, at.z, 1, 1, out); return this.known = out }
  extra(x, y, z) { if (typeof this.more === 'number') return this.more; const { at } = this.c; at.x = x; at.y = y; at.z = z; this.known = null; return this.more(this.c) }
  depth(x, y, z) { return this.a.depth(x, y, z) + this.extra(x, y, z) }
  // The body knows its way in. Only the lambda has to be asked a little further along x, y and z.
  slope(x, y, z) {
    const deep = this.a.slope(x, y, z); if (typeof this.more === 'number') return deep + this.more
    const p = G[0], q = G[1], r = G[2], e = 1e-4, m = this.extra(x, y, z), u = this.extra(x + e, y, z), v = this.extra(x, y + e, z), w = this.extra(x, y, z + e)
    G[0] = p + (u - m) / e; G[1] = q + (v - m) / e; G[2] = r + (w - m) / e
    return deep + m
  }
  trim(x, y, z, h) { const a = this.a.trim(x, y, z, h), d = V; const t = a === this.a ? this : kept(new Swell(a, this.more), this); V = d + t.extra(x, y, z); return t }
  box() { const b = this.a.box(); if (typeof this.more === 'number') return b.map((v, k) => k < 3 ? v - this.more : v + this.more); if (b[0] <= -FAR) return b; let most = 0; const r = random('swell'); for (let i = 0; i < 400; i++) most = Math.max(most, this.extra(r(b[0], b[3]), r(b[1], b[4]), r(b[2], b[5]))); return b.map((v, k) => k < 3 ? v - 1.2 * most : v + 1.2 * most) }
  steep(box) { return this.a.steep(box) + (typeof this.more === 'number' ? 0 : this.slant = 1.15 * slopeOf((x, y, z) => this.extra(x, y, z), box, 700)) }          // slant: how fast the lambda alone changes
  tell(...args) { this.a.tell(...args) }
}
// The same body somewhere else: moved, turned, or made larger. m is a frame, and back is the frame taken back.
class Moved {
  constructor(a, m) { this.a = a; this.m = m; this.k = Math.hypot(m[0], m[1], m[2]); const q = this.k ** 2; this.back = [m[0] / q, m[1] / q, m[2] / q, m[4] / q, m[5] / q, m[6] / q, m[8] / q, m[9] / q, m[10] / q] }
  see(x, y, z) { const { m, back: b } = this; x -= m[12]; y -= m[13]; z -= m[14]; return [b[0] * x + b[1] * y + b[2] * z, b[3] * x + b[4] * y + b[5] * z, b[6] * x + b[7] * y + b[8] * z] }
  depth(x, y, z) { const { m, back: b } = this; x -= m[12]; y -= m[13]; z -= m[14]; return this.k * this.a.depth(b[0] * x + b[1] * y + b[2] * z, b[3] * x + b[4] * y + b[5] * z, b[6] * x + b[7] * y + b[8] * z) }
  slope(x, y, z) { const { m, back: b, k } = this; x -= m[12]; y -= m[13]; z -= m[14]; const d = k * this.a.slope(b[0] * x + b[1] * y + b[2] * z, b[3] * x + b[4] * y + b[5] * z, b[6] * x + b[7] * y + b[8] * z), p = G[0] / k, q = G[1] / k, r = G[2] / k; G[0] = m[0] * p + m[4] * q + m[8] * r; G[1] = m[1] * p + m[5] * q + m[9] * r; G[2] = m[2] * p + m[6] * q + m[10] * r; return d }
  trim(x, y, z, h) { const a = this.a.trim(...this.see(x, y, z), h / this.k); V *= this.k; return a === this.a ? this : kept(new Moved(a, this.m), this) }
  box() { const b = this.a.box(); if (b[0] <= -FAR) return EVERYWHERE; const { m } = this, out = [FAR, FAR, FAR, -FAR, -FAR, -FAR]; for (let c = 0; c < 8; c++) { const p = [b[c & 1 ? 3 : 0], b[c & 2 ? 4 : 1], b[c & 4 ? 5 : 2]]; for (let k = 0; k < 3; k++) { const v = m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]; out[k] = Math.min(out[k], v); out[k + 3] = Math.max(out[k + 3], v) } } return out }
  steep(box) { return this.a.steep(this.a.box()[0] <= -FAR ? box : this.a.box()) }
  tell(x, y, z, w, c, out, color) { this.a.tell(...this.see(x, y, z), w, c, out, color) }
  get color() { return this.a.color }
}
// The body and its mirror image: what is on the right side is on the left side too.
class Twin {
  constructor(a, soft) { this.a = a; this.soft = soft }
  depth(x, y, z) { return together(this.a.depth(x, y, z), this.a.depth(-x, y, z), this.soft) }
  slope(x, y, z) { const a = this.a.slope(x, y, z), p = G[0], q = G[1], r = G[2], b = this.a.slope(-x, y, z); G[0] *= -1; weighed(share(a, b, this.soft), p, q, r); return together(a, b, this.soft) }
  trim(x, y, z, h) {
    const enough = 2 * h * S + this.soft, mostA = atMost(this.a, x, y, z), mostB = atMost(this.a, -x, y, z)
    let a, b, deepA, deepB
    if (mostA >= mostB) { a = this.a.trim(x, y, z, h); deepA = V; if (deepA - mostB > enough) return a; b = this.a.trim(-x, y, z, h); deepB = V }
    else { b = this.a.trim(-x, y, z, h); deepB = V; if (deepB - mostA > enough) return new Flip(b); a = this.a.trim(x, y, z, h); deepA = V }
    if (deepA - deepB > enough) { V = deepA; return a }
    if (deepB - deepA > enough) { V = deepB; return new Flip(b) }
    V = together(deepA, deepB, this.soft); return kept(new Both(a, new Flip(b), this.soft), this)
  }
  box() { const b = this.a.box(), m = this.soft / 4, x = Math.max(-b[0], b[3]) + m; return [-x, b[1] - m, b[2] - m, x, b[4] + m, b[5] + m] }
  steep(box) { return this.a.steep(box) }
  tell(x, y, z, w, c, out, color) { const k = share(this.a.depth(x, y, z), this.a.depth(-x, y, z), this.soft), q = crisp(k); if (k < 1) this.a.tell(x, y, z, w * (1 - k), c * (1 - q), out, color); if (k > 0) this.a.tell(-x, y, z, w * k, c * q, out, color) }
  get color() { return this.a.color }
}
class Flip {
  constructor(a) { this.a = a }
  depth(x, y, z) { return this.a.depth(-x, y, z) }
  slope(x, y, z) { const d = this.a.slope(-x, y, z); G[0] *= -1; return d }
  trim(x, y, z, h) { const a = this.a.trim(-x, y, z, h); return a === this.a ? this : new Flip(a) }
  box() { const b = this.a.around ??= this.a.box(); return [-b[3], b[1], b[2], -b[0], b[4], b[5]] }
  steep(box) { return this.a.steep(box) }
  get color() { return this.a.color }
  tell(x, y, z, w, c, out, color) { this.a.tell(-x, y, z, w, c, out, color) }
}
class Tint {
  constructor(a, color) { this.a = a; this.color = color }
  depth(x, y, z) { return this.a.depth(x, y, z) }
  slope(x, y, z) { return this.a.slope(x, y, z) }
  trim(x, y, z, h) { const a = this.a.trim(x, y, z, h); return a === this.a ? this : kept(new Tint(a, this.color), this) }
  box() { return this.a.box() }
  steep(box) { return this.a.steep(box) }
  tell(x, y, z, w, c, out) { this.a.tell(x, y, z, w, c, out, this.color) }
}

// The names by which skin.js knows them.
for (const [name, kind] of Object.entries({ ball: Ball, egg: Egg, line: Line, band: Band, land: Land, rule: Rule, both: Both, cut: Cut, inside: Inside, hollow: Hollow, swell: Swell, moved: Moved, twin: Twin, flip: Flip, tint: Tint })) kind.prototype.is = name

// What the leaves tell: how far along the body, how far around it, and in which colors.
const fresh = () => ({ along: 0, across: 0, colors: null })
const lay = (out, w, c, along, across, color) => { out.along += w * along; out.across += w * across; if (color !== undefined && c > 0) (out.colors ??= new Map()).set(color, (out.colors.get(color) ?? 0) + c) }
// Colors go over in a narrower band than the flesh.
const crisp = k => { const t = clamp((k - .25) * 2); return t * t * (3 - 2 * t) }

// How fast does a number change? Ask at many places in a box, each time also a little beside it.
function slopeOf(f, box, n) {
  const r = random('slope'), e = 1e-3; let most = 0
  for (let i = 0; i < n; i++) { const x = r(box[0], box[3]), y = r(box[1], box[4]), z = r(box[2], box[5]), v = f(x, y, z); most = Math.max(most, Math.hypot(f(x + e, y, z) - v, f(x, y + e, z) - v, f(x, y, z + e) - v) / e) }
  return most
}
const sampled = (node, box, n) => slopeOf((x, y, z) => node.depth(x, y, z), box, n)

// ---------------------------------------------------------------- the skin

// The twelve edges of a cube: four along x, four along y and four along z. Each is written as its two corners, three numbers for one
// and three for the other. 1 stands for the right, the upper, and the near side of the cube.
const EDGES = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]]
const BLOCK = 2                  // the smallest cube that is asked at all of its corners has so many cells along a side
const MOST = 9e6                 // cells in one grid
const WIDEST = 128               // so many meters to every side of (0, 0, 0) are searched for a body that does not say where it ends

// Where does a body end if only its lambda knows? Look for its skin in one very large cube, and cut every cube that can hold skin into
// eight, until the box around those that are left is known well enough. Then begin again with this box. The result is null if there is
// no skin at all, and EVERYWHERE if the body goes on at the sides of the large cube.
function limits(node) {
  let box = [-WIDEST, -WIDEST, -WIDEST, WIDEST, WIDEST, WIDEST]
  for (let round = 0; round < 9; round++) {
    const steep = node.steep(box), long = b => Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2])
    let side = long(box), left = [[(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2]], found
    for (;;) {
      left = left.filter(([x, y, z]) => Math.abs(node.depth(x, y, z)) <= .8661 * side * steep)
      if (!left.length) return null
      found = [0, 1, 2].map(k => left.reduce((m, c) => Math.min(m, c[k]), FAR) - side / 2).concat([0, 1, 2].map(k => left.reduce((m, c) => Math.max(m, c[k]), -FAR) + side / 2))
      if (left.length > 6000 || long(found) >= 20 * side) break
      side /= 2
      left = left.flatMap(([x, y, z]) => Array.from({ length: 8 }, (_, c) => [x + (c & 1 ? 1 : -1) * side / 2, y + (c & 2 ? 1 : -1) * side / 2, z + (c & 4 ? 1 : -1) * side / 2]))
    }
    if (!round && found.some(v => Math.abs(v) > WIDEST - .01)) return EVERYWHERE
    if (long(found) > .8 * long(box)) return found
    box = found
  }
  return box
}
const boxOf = node => { const b = node.box(); return b[0] > -FAR ? b : node.limits === undefined ? node.limits = limits(node) : node.limits }
// What net() and wrap() work with: a lump, or the tree inside of one.
const treeOf = (body, who = 'net') => stateOf(body)?.node ?? (typeof body?.depth === 'function' && typeof body.trim === 'function' ? body : fail('E249', `${who}() takes a lump, not ${kindOf(body) === 'object' ? 'an' : 'a'} ${kindOf(body)}`, `For example ${who}(lump([0, 0, 0], 1), 0.1).`))
// A body that did not say where it ends, and now it does.
class Ended {
  constructor(a, box) { this.a = a; this.known = box; this.sure = 0 }
  depth(x, y, z) { return this.a.depth(x, y, z) }
  slope(x, y, z) { return this.a.slope(x, y, z) }
  trim(x, y, z, h) { return this.a.trim(x, y, z, h) }
  box() { return this.known }
  steep(box) { return this.a.steep(box[0] <= -FAR ? this.known : box) }
  tell(...args) { this.a.tell(...args) }
  get color() { return this.a.color }
}
Ended.prototype.is = 'ended'
const ended = node => { const b = node.box(); if (b[0] > -FAR) return node; const found = boxOf(node); return found && found !== EVERYWHERE ? new Ended(node, found) : node }

// The grid around a body: how many corners it has along x, y and z, and where they are.
function gridOf(node, cell) {
  const box = boxOf(node)
  if (box === EVERYWHERE) fail('E240', 'this lump has no end, so it has no skin that could be drawn', `It goes on for more than ${WIDEST} meters. Say where it ends: lump(land, 20), or .inside(lump([0, 0, 0], 5)).`)
  if (!box) fail('E241', 'this lump has no skin', `Within ${WIDEST} meters around (0, 0, 0), all points lie on the same side of it. A depth has to be above zero inside of the body, and below zero outside.`)
  if (box[3] < box[0]) fail('E241', 'nothing is left of this lump', 'What was cut away, or what it is inside of, does not leave anything.')
  // It lies evenly to the left and to the right of the middle, so that a body with two equal sides gets two equal skins.
  const from = [0, 1, 2].map(k => (Math.floor(box[k] / cell - .5) - .5) * cell), n = [0, 1, 2].map(k => Math.ceil((box[k + 3] - from[k]) / cell) + 2), total = n[0] * n[1] * n[2]
  if (total > MOST) fail('E242', `this skin would need a grid of ${Math.round(total / 1e6)} million cells`, `The body is ${[0, 1, 2].map(k => (box[k + 3] - box[k]).toFixed(1)).join(' × ')} meters large. Take larger cells, such as .cell(${(cell * Math.cbrt(total / 1e6)).toPrecision(1)}).`)
  return { box, cell, n, total, X: i => from[0] + i * cell, Y: j => from[1] + j * cell, Z: k => from[2] + k * cell }
}

// #region skip
// Ask for the depth at the corners of the grid, but only where the skin can be. Begin with one cube around everything. If the depth
// in its middle is more than the way to its corners, all of it lies inside, and the same holds outside: this cube is done. Every
// other one is cut into eight. side counts cells, and the smallest cubes are BLOCK cells wide. All of their corners are asked.
function search(node, { cell, n: [nx, ny, nz], X, Y, Z }) {
  const deep = new Float32Array(nx * ny * nz).fill(NaN), blocks = []
  let asked = 0
  const visit = (i, j, k, side, tree) => {
    if (i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return
    const half = side / 2, far = half * cell * Math.sqrt(3)
    // trim() asks in the middle, and puts the answer into V. What it returns is the same body without the pieces that are too far away.
    const near = tree.trim(X(i + half), Y(j + half), Z(k + half), far)
    asked++
    if (Math.abs(V) > far * S) return                          // S is 1. Only a lambda can make a depth that changes faster
    if (side > BLOCK) { for (let c = 0; c < 8; c++) visit(i + (c & 1) * half, j + (c >> 1 & 1) * half, k + (c >> 2) * half, half, near); return }
    blocks.push([i, j, k, near])
    for (let c = k; c <= Math.min(nz - 1, k + BLOCK); c++) for (let b = j; b <= Math.min(ny - 1, j + BLOCK); b++) for (let a = i; a <= Math.min(nx - 1, i + BLOCK); a++) {
      const q = a + nx * (b + ny * c)
      if (deep[q] !== deep[q]) { deep[q] = near.depth(X(a), Y(b), Z(c)); asked++ }          // nobody has asked here before
    }
  }
  let side = BLOCK
  while (side < Math.max(nx, ny, nz)) side *= 2
  visit(0, 0, 0, side, node)
  return { deep, blocks, asked }
}
// #endregion
// Every cell in these blocks: its place in the grid, the number of its first corner, and the pieces that matter there.
function eachCell(blocks, [nx, ny, nz], visitor) { for (const [i, j, k, tree] of blocks) for (let c = k; c < Math.min(nz - 1, k + BLOCK); c++) for (let b = j; b < Math.min(ny - 1, j + BLOCK); b++) for (let a = i; a < Math.min(nx - 1, i + BLOCK); a++) visitor(a, b, c, a + nx * (b + ny * c), tree) }

// #region net
// Find the skin of a body in a grid of small cubes, cell meters wide. It is the program of the plane once more, with the twelve edges of
// a cube in place of the four of a square. The result is a net: a list of points, and patches with the numbers of their four corners.
export function net(body, cell, { moves = 2 } = {}) {
  const node = treeOf(body), grid = gridOf(node, cell), { n, X, Y, Z } = grid
  S = node.steep(grid.box)
  const { deep, blocks, asked } = search(node, grid)          // the depth at every corner that is near the skin
  const step = [1, n[0], n[0] * n[1]]                         // all corners stand in one long list. So far apart are neighbors along x, y and z
  const points = [], trees = [], own = new Map()

  // One point for every cube with crossings: the mean of them.
  eachCell(blocks, n, (i, j, k, at, tree) => {
    let x = 0, y = 0, z = 0, found = 0
    for (const [a, b, c, d, e, f] of EDGES) {
      const u = deep[at + a * step[0] + b * step[1] + c * step[2]], v = deep[at + d * step[0] + e * step[1] + f * step[2]]
      if (u > 0 === v > 0) continue
      const t = u / (u - v)
      x += a + t * (d - a); y += b + t * (e - b); z += c + t * (f - c); found++
    }
    if (!found) return
    const p = [X(i + x / found), Y(j + y / found), Z(k + z / found)]
    own.set(at, points.length); points.push(p); trees.push(tree.trim(...p, 2 * cell))
  })
  // These points lie near the skin, and not on it. Later in this chapter, they learn to go there.
  const ways = points.map((p, i) => { for (let k = 0; k < moves; k++) points[i] = p = settled(trees[i], p, cell); return outwards(trees[i], p) })

  // Every crossed edge has four cubes around it, and their points are the corners of a patch. The edge leads from corner `at` to its
  // neighbor along one axis. One of the four cubes begins at this corner, and the others lie one step back along the two other axes.
  const patches = []
  eachCell(blocks, n, (i, j, k, at) => {
    for (let axis = 0; axis < 3; axis++) {
      const inside = deep[at] > 0
      if (deep[at + step[axis]] > 0 === inside) continue
      const s = step[(axis + 1) % 3], t = step[(axis + 2) % 3], four = [at, at - s, at - s - t, at - t].map(q => own.get(q))
      if (four.includes(undefined)) continue
      patches.push(inside ? four : four.reverse())             // seen from outside, the corners always run against the clock
    }
  })
  return { points, ways, trees, patches, asked, cells: grid.total, blocks: blocks.length, cell }
}
// #endregion

// #region way
// The way in is the direction in which the depth grows fastest. A ball, an oval and a line know it, and bodies that have grown
// together take a mean of what their pieces say. Everybody else is asked three times more, a little further along x, y and z.
// The result is in G: three numbers that say how much the depth grows for every meter. asking() gives the depth itself.
const asking = (node, x, y, z) => {
  const e = 1e-4, d = node.depth(x, y, z)
  G[0] = (node.depth(x + e, y, z) - d) / e
  G[1] = (node.depth(x, y + e, z) - d) / e
  G[2] = (node.depth(x, y, z + e) - d) / e
  return d
}
// The way out leads the other way, and its length is 1.
export const outwards = (node, [x, y, z]) => { node.slope(x, y, z); return unit([-G[0], -G[1], -G[2]]) }
// A point that is not on the skin goes there: as far as it is deep, in the direction out. In a crease the depth falls more slowly than
// one moves, so the way is longer: the depth, divided by how much it falls for every meter. It is never longer than most of a cell.
function settled(node, [x, y, z], cell) {
  const d = node.slope(x, y, z), falls = Math.max(.2236, Math.sqrt(dot(G, G)))
  const far = Math.sign(d) * Math.min(Math.abs(d) / falls, .7 * cell)          // below zero if the point lies outside, and then it goes inwards
  return [x - far * G[0] / falls, y - far * G[1] / falls, z - far * G[2] / falls]
}
// #endregion

// The net as triangles, with everything that the stage wants to know about a corner. skin.js finds it with compiled programs. Where they
// do not run, net() does the same, one point after the other.
export const quick = { on: true }
function mesh(s, cell) {
  const grid = gridOf(s.node, cell), found = quick.on && !s.slow && skinOf(s.node, grid, s.node.steep(grid.box), G) || slowly(s, cell), { count: n, patches, position: at, normal: way } = found
  let asked; s.count = { points: n, triangles: patches.length / 2, cells: grid.total, cell, get asked() { return (asked ??= questions(s.node, grid)).asked }, get blocks() { return (asked ??= questions(s.node, grid)).blocks.length } }
  // A patch is cut along the diagonal whose ends face more alike, so that a fold is not cut across.
  const index = new Uint32Array(patches.length / 4 * 6), alike = (a, b) => way[3 * a] * way[3 * b] + way[3 * a + 1] * way[3 * b + 1] + way[3 * a + 2] * way[3 * b + 2]
  for (let p = 0, o = 0; p < patches.length; p += 4, o += 6) { const a = patches[p], b = patches[p + 1], c = patches[p + 2], d = patches[p + 3], first = alike(a, c) >= alike(b, d); index[o] = a; index[o + 1] = b; index[o + 2] = first ? c : d; index[o + 3] = first ? a : b; index[o + 4] = c; index[o + 5] = d }
  if (!s.facets) return { position: at, normal: way, along: found.along, across: found.across, index, hue: found.hue }
  const m = index.length, many = found.hue?.list.length ?? 0, position = new Float32Array(3 * m), normal = new Float32Array(3 * m), along = new Float32Array(m), across = new Float32Array(m), hue = many ? { list: found.hue.list, share: new Float32Array(m * many) } : null
  for (let i = 0; i < m; i++) { const v = index[i]; for (let k = 0; k < 3; k++) position[3 * i + k] = at[3 * v + k]; along[i] = found.along[v]; across[i] = found.across[v]; for (let k = 0; k < many; k++) hue.share[i * many + k] = found.hue.share[v * many + k] }
  for (let t = 0; t < m; t += 3) { const [a, b, c] = [0, 1, 2].map(k => [...position.subarray(3 * (t + k), 3 * (t + k) + 3)]), n = unit(cross(minus(b, a), minus(c, a))); for (let k = 0; k < 3; k++) normal.set(n, 3 * (t + k)) }
  return { position, normal, along, across, index: index.map((_, i) => i), hue }
}
// The same for whoever goes on working with the net (wrap.js, and spots() below): lists of points, of ways out, and of patches.
export function netOf(node, cell) {
  const grid = gridOf(node, cell), found = quick.on && skinOf(node, grid, node.steep(grid.box), G, { tells: false }); if (!found) { const { trees, ...rest } = net(node, cell); return rest }
  const rows = (list, k) => Array.from({ length: list.length / k }, (_, i) => Array.from(list.subarray(k * i, k * i + k)))
  return { points: rows(found.position, 3), ways: rows(found.normal, 3), patches: rows(found.patches, 4), cells: grid.total, cell }
}
// How many depths the search asks for, if it goes one point after the other: the numbers of chapter 12.
const questions = (node, grid) => { S = node.steep(grid.box); return search(node, grid) }
function slowly(s, cell) {
  const { points, ways, trees, patches } = net(s.node, cell), n = points.length, list = [], ids = new Map(), told = points.map((p, i) => { const out = fresh(); trees[i].tell(...p, 1, 1, out, s.node.color); if (out.colors) for (const c of out.colors.keys()) if (!ids.has(c)) { ids.set(c, list.length); list.push(c) } return out })
  const share = new Float32Array(n * list.length); told.forEach((t, i) => { if (t.colors) for (const [c, w] of t.colors) share[i * list.length + ids.get(c)] = w })
  return { count: n, position: new Float32Array(points.flat()), normal: new Float32Array(ways.flat()), along: Float32Array.from(told, t => clamp(t.along)), across: Float32Array.from(told, t => clamp(t.across)), patches: Uint32Array.from(patches.flat()), hue: list.length ? { list, share } : null }
}

// ---------------------------------------------------------------- from what a lump is made

const isPoint = v => kindOf(v) === 'list' && v.length === 3 && v.every(q => typeof q === 'number')
const wrong = what => fail('E243', `lump() does not know what to do with ${what}`, 'It takes a point [x, y, z], a list of points, a rail, a list of lumps, a land (a number or a field), or a lambda ({ at }) => depth.')
const right = (r, who) => { if (!(r > 0)) fail('E244', `a lump around ${who} has the radius ${r}`, 'It has to be a number of meters above 0.'); return r }

// The straight stretches of a line. Where it bends, and where its radius changes unevenly, they are shorter.
function stretches(line, radius, { base = 0, share = 1 } = {}) {
  const wide = u => { const r = typeof radius === 'function' ? radius(u) : radius; return Array.isArray(r) ? r : [r, r] }, flat = [0, .3, .5, .7, 1].some(u => { const [a, b] = wide(u); return Math.abs(a - b) > 1e-9 })
  const us = [0], go = (a, b, level) => {
    const m = (a + b) / 2, [p, q, c] = [a, b, m].map(line.at), [r, s, t] = [a, b, m].map(wide), off = size(minus(c, p.map((v, k) => (v + q[k]) / 2))), swell = Math.max(Math.abs(t[0] - (r[0] + s[0]) / 2), Math.abs(t[1] - (r[1] + s[1]) / 2))
    if (level < 3 && line.bent || level < 9 && Math.max(off, swell) > .012 * Math.max(...t) + .001) { go(a, m, level + 1); go(m, b, level + 1) } else us.push(b)
  }
  for (const u of [.31, .77]) { const [a, b] = wide(u), [c, d] = wide(u); if (a !== c || b !== d) fail('E246', `the radius of a lump is ${a} at ${u}, and ${c} when it is asked again`, 'Draw random numbers before the lambda, so that it gives the same radius for the same place every time.') }
  go(0, 1, 0)
  const n = us.length - 1, s = { base, share, from: [], to: [] }; for (const k of ['a', 'd', 'side', 'front']) s[k] = new Float64Array(3 * n); for (const k of ['square', 'r', 'more', 'lean', 'tall', 'taller', 'fair']) s[k] = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const p = line.at(us[i]), q = line.at(us[i + 1]), d = minus(q, p), [a, b] = wide(us[i]), [c, e] = wide(us[i + 1]), l = size(d), f = line.frame((us[i] + us[i + 1]) / 2)
    for (const v of [a, b, c, e]) if (!(v >= 0)) fail('E244', `a lump around a line has the radius ${v}`, 'It has to be a number of meters, 0 or more, at every place.')
    s.a.set(p, 3 * i); s.d.set(d, 3 * i); s.square[i] = Math.max(1e-12, l * l); s.r[i] = Math.max(1e-4, a); s.more[i] = Math.max(1e-4, c) - s.r[i]; s.tall[i] = Math.max(1e-4, b); s.taller[i] = Math.max(1e-4, e) - s.tall[i]
    s.side.set(f.slice(0, 3), 3 * i); s.front.set(f.slice(8, 11), 3 * i); s.from.push(us[i]); s.to.push(us[i + 1]); s.fair[i] = l > 1e-6 ? 1 / Math.hypot(1, Math.max(Math.abs(s.more[i]), Math.abs(s.taller[i])) / l) : 1; const m = s.more[i]; s.lean[i] = Math.abs(m) < l ? m * l / Math.sqrt(l * l - m * m) : Math.sign(m) * 1e9
  }
  const list = Array.from({ length: n }, (_, i) => i)
  return flat ? new Band(s, list) : new Line(s, list)
}
// Two points are a straight stretch, and need no rail.
const straight = ([a, b]) => { const d = minus(b, a), y = unit(d); let f = plus(Math.abs(y[1]) > .9 ? [0, 0, 1] : [0, 1, 0], y, -dot(Math.abs(y[1]) > .9 ? [0, 0, 1] : [0, 1, 0], y)); f = unit(f); return { at: u => plus(a, d, u), frame: () => [...cross(y, f), 0, ...y, 0, ...f, 0, ...a, 1] } }
const lineOf = what => kindOf(what) === 'rail' ? { at: what.at, frame: what.frame, bent: true, spine: what.spine } : what.length === 2 ? straight(what) : lineOf(rail(what))

// Many bodies as one: always two of them together, then two of the results, so that the tree does not become deep.
const joined = (nodes, soft) => nodes.length === 1 ? nodes[0] : new Both(joined(nodes.slice(0, nodes.length >> 1), soft), joined(nodes.slice(nodes.length >> 1), soft), soft)

function made(what, radius) {
  const kind = kindOf(what)
  if (kind === 'lump') return { ...stateOf(what) }
  if (kindOf(radius) === 'object') { const { soft = 0 } = radius; if (kind === 'shape' && stateOf(what).strands) return { node: joined(stateOf(what).strands.map(q => stretches(lineOf(q.line), q.radius, q)), soft), spine: what.spine }; radius = undefined; if (kind === 'list' && what.length && what.every(v => kindOf(v) === 'shape' && stateOf(v).node)) return { node: joined(what.map(v => stateOf(v).node), soft), spine: what[0].spine } }
  if (kind === 'shape' && stateOf(what).node) return { ...stateOf(what) }
  if (kind === 'shape' && stateOf(what).strands) return made(what, { soft: 0 })
  if (isPoint(what)) {
    const r = radius ?? 1
    return { node: Array.isArray(r) ? new Egg(what, r.map(v => right(v, 'a point'))) : new Ball(what, right(r, 'a point')), spine: u => ({ p: plus(what, [0, (Array.isArray(r) ? r[1] : r) * (2 * u - 1), 0]), d: [0, 1, 0], x: [1, 0, 0] }) }
  }
  if (kind === 'list' && what.length && what.every(v => kindOf(v) === 'shape' && stateOf(v).node)) return made(what, { soft: 0 })
  if (kind === 'list' && what.length > 1 && what.every(isPoint) || kind === 'rail') { const line = lineOf(what), at = u => { const f = line.frame(u); return { p: line.at(u), d: f.slice(4, 7), x: f.slice(0, 3) } }; return { node: stretches(line, radius ?? .2), spine: line.spine ?? at } }
  if (['number', 'field', 'terrain', 'ground'].includes(kind)) { const [reach, deep = 3] = [radius ?? FAR].flat(); return { node: new Land(reader(what), reach, deep) } }
  if (kind === 'function') {
    const v = what({ at: { x: .1, y: .2, z: .3 }, noise })
    if (typeof v !== 'number' || Number.isNaN(v)) fail('E250', `the lambda of a lump gives ${v} for the point (0.1, 0.2, 0.3)`, 'It has to return a number, for example ({ at }) => 1 - Math.hypot(at.x, at.y, at.z).')
    return { node: new Rule(what) }
  }
  wrong(kind === 'list' ? `the list ${JSON.stringify(what)?.slice(0, 60)}` : `a ${kind}`)
}

// How large are the cells, if nobody says it? A body gets about fifty of them along its longest side.
const usual = s => { const b = boxOf(s.node); return b && b !== EVERYWHERE ? Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 50 : .1 }

// ---------------------------------------------------------------- the builder

const other = (who, what) => { if (kindOf(what) === 'list' && what.length && what.every(v => stateOf(v)?.node)) return made(what, { soft: 0 }).node; const s = stateOf(what); if (!s?.node) fail('E245', `.${who}() takes a lump, not a ${kindOf(what)}`, `For example .${who}(lump([0, 1, 0], 0.5)).`); return s.node }
const change = (s, node, more) => ({ node, ...more, cache: {} })
const soft = (who, make) => asks(who, { soft: 0 }, (s, what, { soft }) => change(s, make(s.node, other(who, what), soft)))
const frameFor = ({ at: [x, y, z], turn, tilt, roll, size }) => { const D = Math.PI / 180, [a, b, c, d, e, f] = [turn, tilt, roll].flatMap(v => [Math.cos(v * D), Math.sin(v * D)]); return [(a * e + b * d * f) * size, c * f * size, (a * d * f - b * e) * size, 0, (b * d * e - a * f) * size, c * e * size, (b * f + a * d * e) * size, 0, b * c * size, -d * size, a * c * size, 0, x, y, z, 1] }

export const lump = api('lump', {
  as: 'shape',
  start: (what, radius) => ({ size: null, facets: false, ...made(what, radius), cache: {} }),
  methods: {
    add: soft('add', (a, b, k) => new Both(a, b, k)),
    cut: soft('cut', (a, b, k) => new Cut(a, b, k)),
    inside: soft('inside', (a, b, k) => new Inside(a, b, k)),
    hollow: (s, wall = .1) => change(s, new Hollow(s.node, wall)),
    swell: (s, more) => change(s, new Swell(s.node, more)),
    twin: asks('twin', { soft: 0 }, (s, { soft }) => change(s, new Twin(s.node, soft))),
    move: asks('move', { turn: 0, tilt: 0, roll: 0, size: 1 }, (s, at, how) => change(s, new Moved(s.node, frameFor({ at, ...how })))),
    tint: (s, color) => change(s, new Tint(s.node, color)),
    cell: asks('cell', { quick: true }, (s, meters, { quick }) => ({ size: meters, slow: !quick, cache: {} })),          // quick: false looks for the skin as chapter 12 does it
    facets: (s, on = true) => ({ facets: on, cache: {} }),
  },
  gives: {
    at: s => (x, y, z) => s.node.depth(x, y, z),
    out: s => (x, y, z) => outwards(s.node, [x, y, z]),
    // Go to the skin from anywhere: as far as the point is deep, in the direction out, and again until it is there.
    onto: s => (x, y, z) => { for (let k = 0; k < 40; k++) { const d = s.node.slope(x, y, z); if (Math.abs(d) < 1e-5) break; const q = d / Math.max(.05, dot(G, G)); x -= q * G[0]; y -= q * G[1]; z -= q * G[2] } return [x, y, z] },
    mesh: s => () => s.cache.mesh ??= mesh(s, s.size ?? usual(s)),
    count: (s, self) => { self.mesh(); return s.count },
    box: s => { const b = boxOf(s.node) ?? EVERYWHERE; return { from: b.slice(0, 3), to: b.slice(3) } },
    node: s => s.node,
    // Points on the skin, by chance: every square meter of it has the same chance. where says which of them are kept.
    spots: s => asks('spots', { seed: 1, apart: 0, where: null }, (n, { seed, apart, where }) => {
      const cell = Math.max((s.size ?? usual(s)) * 2, usual(s)), { points, patches } = netOf(s.node, cell), rng = random('spots' + seed), sums = [], list = []; let total = 0
      for (const [a, b, c, d] of patches) sums.push(total += size(cross(minus(points[c], points[a]), minus(points[d], points[b]))) / 2)
      for (let tries = 0; list.length < n && tries < 40 * n; tries++) {
        const goal = rng(total); let lo = 0, hi = sums.length - 1; while (lo < hi) { const m = lo + hi >> 1; sums[m] < goal ? lo = m + 1 : hi = m }
        const [a, b, c, d] = patches[lo], u = rng(), v = rng(); let p = [0, 1, 2].map(k => mix(mix(points[a][k], points[b][k], u), mix(points[d][k], points[c][k], u), v))
        for (let k = 0; k < 2; k++) p = settled(s.node, p, cell)
        if (apart && list.some(q => size(minus(p, q)) < apart)) continue
        if (where) { const out = outwards(s.node, p); if (!where({ at: { x: p[0], y: p[1], z: p[2] }, out: { x: out[0], y: out[1], z: out[2] } })) continue }
        list.push(p)
      }
      return list
    }),
    // #region floor
    // A body as land: how high is its skin below the height y? Go down from there. No skin is nearer than the depth says, so a step
    // of this length never leads through anything, however thin it is. fair is 1, and less if a lambda makes the depth change faster.
    floor: s => (y = 20, least = -99) => field(({ at: { x, z } }) => {
      const { node } = s, box = node.box(), fair = s.fair ??= 1 / node.steep(box[0] <= -FAR ? [-20, -20, -20, 20, 20, 20] : box)
      let h = y
      for (let i = 0; i < 200 && h > least; i++) {
        const deep = node.depth(x, h, z)
        if (deep > -.002) return h                             // two millimeters above the skin, or in it
        h += Math.min(-.002, fair * deep)                      // outside, deep is below zero, so this leads down
      }
      return least
    }),
    // #endregion
    spine: s => s.spine ?? (() => { const b = boxOf(s.node) ?? [0, 0, 0, 0, 1, 0], [x, z] = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2]; return u => ({ p: [x, mix(b[1], b[4], u), z], d: [0, 1, 0], x: [1, 0, 0] }) })(),
    // The same skin with this share of its triangles: with a quarter of them the cells are twice as large.
    detail: s => k => { k = Math.round(k * 1000) / 1000; const kept = s.cache.coarse ??= new Map(); if (!kept.has(k)) kept.set(k, lump.from({ ...s, size: (s.size ?? usual(s)) / Math.sqrt(k), cache: {} })); return kept.get(k) },
    label: () => 'lump', ahead: () => [], bounds: () => undefined, plain: () => false,           // asked by the stage and by the tiles
  },
  docs: {
    $: 'A body that is given by its depth: a field in space. It is above zero inside, zero on the skin, and below zero outside, and no skin is nearer than it says',
    add: 'Another lump, grown together with this one. soft says in meters how rounded the place is where they meet',
    cut: 'Take another lump away. soft rounds the edge. If the other one has a tint, the cut shows it',
    inside: 'Keep only what also lies inside of another lump', hollow: 'Keep only a wall below the skin, so many meters thick',
    swell: 'More flesh: a number of meters, or a lambda ({ at, along, across, noise }) => meters. at is the point, along runs from 0 to 1 on the piece that is nearest, and across from 0 to 1 around it',
    twin: 'Add the mirror image: whatever is on the right side is on the left side too', move: 'The same lump somewhere else: .move([x, y, z], { turn, tilt, roll, size })',
    tint: 'The color of this piece. Where pieces have grown together, their colors go over into each other', cell: 'How large the small cubes are in which the skin is looked for, in meters. With { quick: false } it is looked for one point after the other, as in chapter 12, which takes longer', facets: 'Keep every triangle flat, like cut stone',
    at: 'The depth at x, y, z in meters', onto: 'The place on the skin where one arrives from x, y, z: [x, y, z]', out: 'The way out at x, y, z: a direction of length 1', spots: 'Points on the skin, by chance: .spots(40, { seed, apart, where: ({ at, out }) => … })', floor: 'The skin as land: the height of the first skin below y, as a field', box: 'The corners of a box around it', count: 'How many cells the grid has, how many depths were asked, and how many points and triangles the skin has',
    detail: 'The same skin with this share of its triangles',
  },
})

// What wrap.js needs from here: many bodies as one, a body somewhere else, who has the say, and the way in.
export { joined, Moved, share, ended, G as inwards }
