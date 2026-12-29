// The Heap, in plain numbers: a hill of everything that was ever thrown away here, with one way that winds up around it three times, to a very small shrine. From far away it is one shape, bent a little at its top, like a claw. What it is made of is piled up in midden.js.
//   shapeAt(degrees, y)     how far its side is from its axis in this direction, at this height (meters above the sea). Outside of the way this is all there is to know about its form
//   hill(x, z)              the same the other way around: its height at a place. skirt(x, z): the part below the way, which is ordinary land
//   ledge, outer, inner, onLedge, standing: the way itself
import { hold, lerp, soft, wavy, TAU } from './earth.js'

// #region spiral
// A place on the way is one number, t: so many turns since its beginning. In every turn it comes nearer to the axis by the same factor, as if the axis lay a little behind the middle.
// from: the direction in which it begins, in degrees. 0 is south (towards the railway), 90 east, 180 north, 270 west. foot and top: how high it begins and ends. lean: so many meters the top stands beside the foot, towards: in this direction.
export const SPIRAL = { wide: 50, shrink: .5776, turns: 3, from: 215, foot: 14.5, top: 84, lean: 15, towards: 78, base: 58.5 }
const { wide, shrink, turns, foot, top, base } = SPIRAL, FROM = SPIRAL.from / 360, A = SPIRAL.towards / 360 * TAU, LX = Math.sin(A) * SPIRAL.lean, LZ = Math.cos(A) * SPIRAL.lean, PAST = 5, whole = 1 - Math.pow(shrink, turns)
// How much smaller everything is after t turns. For one point of the hill the same few turns are asked for again and again, so the last four answers are kept.
const asked = [NaN, NaN, NaN, NaN], said = [1, 1, 1, 1]; let latest = 0
const shrunk = t => { if (t <= 0) return 1; for (let i = 0; i < 4; i++) if (asked[i] === t) return said[i]; latest = latest + 1 & 3; asked[latest] = t; return said[latest] = Math.pow(shrink, t) }
export const outer = t => (wide + PAST) * shrunk(t) - PAST                                  // how far from the axis its edge is
const LANE = t => 3.8 * Math.pow(.88, Math.max(t, 0))
export const inner = t => outer(t) - LANE(t)                                               // and where the heap goes on upwards beside it
// How high it is. It gets steeper towards the top, so the outline of the hill is a hollow curve and no straight line.
export const ledge = t => { if (t >= turns) return top; const u = (1 - shrunk(t)) / whole; return foot + (top - foot) * u * (.62 + .38 * u) }
// The axis: it stands upright at the foot, bends more and more, and the last meters stand upright again.
export const axis = y => { const k = Math.pow(hold((y - foot) / (.9 * (top - foot))), 1.8); return [LX * k, LZ * k] }
export const angleOf = t => (FROM + t) * TAU
// A point of the way: far runs from 0 at the foot of the heap above it to 1 at the edge. up: meters above it.
export const onLedge = (t, far = .5, up = 0) => { const y = ledge(t), [x, z] = axis(y), a = angleOf(t), r = lerp(inner(t), outer(t), far); return [x + r * Math.sin(a), y + up, z + r * Math.cos(a)] }
// The number t of a direction, in degrees, on turn k.
export const turnAt = (degrees, k = 0) => ((degrees / 360 - FROM) % 1 + 1) % 1 + k
const TOP = inner(turns)          // so far from the axis reaches the level place on top
export const edgeOut = () => .2, broken = () => 0          // the edge is whole everywhere, and nothing sticks out of it
// #endregion

// #region shape
// The side of the hill between two turns of the way: a slope that is a little hollow, with a swelling here and there where something very large lies below. Where the way goes, it is cut in.
const LUMP = 1.5, swell = (a, y) => .62 * wavy(9 * a, y / 9, 1, 71) + .38 * wavy(21 * a, y / 4.2, 1, 72)
export function shapeAt(degrees, y) {
  const a = degrees / 360 * TAU, t0 = turnAt(degrees); if (y >= top) return y > top + .01 ? 0 : TOP
  // Below the lowest turn it runs out into the valley.
  const low = ledge(t0); if (y < low) { const u = hold((y - 1) / (low - 1)); return lerp(base, outer(t0), 1 - Math.pow(1 - u, 1.22)) + LUMP * swell(a, y) * soft(0, 3, low - y) * soft(0, 4, y) }
  let k = t0; while (k + 1 <= turns && ledge(k + 1) <= y) k++; const y0 = ledge(k), last = k + 1 > turns, y1 = last ? top : ledge(k + 1), r1 = last ? TOP : outer(k + 1), u = hold((y - y0) / Math.max(.01, y1 - y0))
  return lerp(inner(k), r1, Math.pow(u, .92)) + LUMP * .8 * swell(a, y) * soft(0, 2.4, y - y0) * soft(0, 2.4, y1 - y) * Math.min(1, outer(k) / 24)
}
// How high is it there? The side comes nearer to the axis the higher one looks, so the answer is found by halving.
const inside = (x, z, y) => { const [ax, az] = axis(y), dx = x - ax, dz = z - az; return Math.sqrt(dx * dx + dz * dz) < shapeAt(((Math.atan2(dx, dz) / TAU * 360) % 360 + 360) % 360, y) }
const heightOf = (x, z) => { let a = 0, b = top; if (inside(x, z, top - .001)) return top; if (!inside(x, z, .5)) return null; for (let n = 0; n < 15; n++) { const m = (a + b) / 2; if (inside(x, z, m)) a = m; else b = m } return b }
// #endregion

// #region standing
// What stands at x, z? Turn by turn from above: the first one that reaches so far out is the one. null: this point lies outside of the way.
// far: how far it is to the edge, and wall: how far to the heap beside it. The answer is written into one object, so read it at once.
const seen = { t: 0, y: 0, far: 0, wall: 0 }
export function standing(x, z) {
  if (x * x + z * z > 3400) return null
  for (let k = turns; k >= 0; k--) {
    let t = k + .5, r = 0; for (let n = 0; n < 4; n++) { const y = ledge(t), [ax, az] = axis(y), dx = x - ax, dz = z - az; let a = Math.atan2(dx, dz) / TAU - FROM; a -= Math.floor(a); t = k + a; r = Math.sqrt(dx * dx + dz * dz) }
    if (k === turns) { const [ax, az] = axis(top); t = turns; r = Math.hypot(x - ax, z - az); if (r > TOP) continue } const end = outer(t); if (r > end) continue
    seen.t = t; seen.y = ledge(t); seen.far = end - r; seen.wall = t >= turns ? 99 : r - inner(t); return seen
  } return null
}
// The heap as land. The table of the land takes what lies within the way (shell), and everything below it is a slope like others, on which one can lay ways and level the ground (raise). null and -99: nothing of it is there.
export const ledgeLand = (x, z) => { const s = standing(x, z); if (!s) return null; return s.wall >= 0 ? s.y : heightOf(x, z) }
export const skirt = (x, z) => { if (x * x + z * z > 4200 || standing(x, z)) return -99; return heightOf(x, z) ?? -99 }
export const hill = (x, z) => ledgeLand(x, z) ?? skirt(x, z)
// A point of its side in the world, and the direction in which it looks. up: so many meters out of it.
export const onSide = (degrees, y, up = 0) => { const at = (d, h) => { const [x, z] = axis(h), r = shapeAt(d, h), a = d / 360 * TAU; return [x + r * Math.sin(a), h, z + r * Math.cos(a)] }, p = at(degrees, y), q = at(degrees + 1.5, y), s = at(degrees, Math.min(top - .02, y + .6)), u = q.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]); let n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; const l = Math.hypot(...n) || 1, a = degrees / 360 * TAU; if (n[0] * Math.sin(a) + n[2] * Math.cos(a) < 0) n = n.map(q => -q); n = n.map(q => q / l); return { at: p.map((q, i) => q + n[i] * up), out: n, turn: degrees } }
// For whoever hangs something at its foot: how far from the middle of the valley is it there? null: it is not so high.
export const footAt = (degrees, y) => { if (y > top) return null; const [x, z] = axis(y), r = shapeAt(degrees, y), a = degrees / 360 * TAU; return Math.hypot(x + r * Math.sin(a), z + r * Math.cos(a)) }
// #endregion

// #region empty
// What the tower had that stood here before, and what this hill has not: rooms inside, openings, and a skin in front of the land.
export const HALL = { floor: 6, wide: 30 }, COLUMN = { r: 3.4, stair: 5, door: [12, 1], from: 288, turns: 2.233 }, openings = [], holes = [], CUT = '', hallRim = () => 0, H = t => ledge(Math.min(Math.max(t, 0), turns))
// #endregion
