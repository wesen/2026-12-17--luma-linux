// An ear, as high as a house, and drawn with few lines: a white shell with a rim that curls over, the fold inside it that becomes two at the top, the small flap in front, and behind that the opening, which is black. Whoever stands before it can say something into it.
//   bigEar({ high: 10.6, side: 1 })     x goes to the back of the head, y up, and z away from the head, on both sides. side: -1 for her left ear, where x goes the other way
//   OPENING                             where the opening is, as a share of its height: [x, y, z]
import { Joinery } from './joinery.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, bump = (d, wide) => Math.exp(-((d / wide) ** 2))
// #region lines
// A smooth line through points: n pieces between each two of them. round: it is closed.
const smooth = (P, n, round = false) => { const m = P.length, at = i => P[round ? (i + m) % m : hold(i, 0, m - 1)], out = []; for (let i = 0; i < (round ? m : m - 1); i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * Math.pow(t, 3)))) } if (!round) out.push(P.at(-1)); return out }
// All of it is drawn in shares of its height, and seen from outside with the face to the left.
const OUTLINE = [[-.055, .30], [-.070, .42], [-.055, .52], [-.085, .62], [-.105, .74], [-.080, .87], [.010, .965], [.125, 1.0], [.255, .975], [.365, .895], [.430, .775], [.445, .640], [.415, .505], [.355, .385], [.290, .275], [.235, .165], [.165, .055], [.075, .000], [-.010, .035], [-.050, .135]]
const LINES = [
  // The rim, from where it begins above the opening, up and around, and down to where it ends.
  { wide: .0062, P: [[.115, .515], [.050, .545], [-.010, .610], [-.035, .720], [-.015, .835], [.055, .910], [.145, .932], [.245, .905], [.325, .835], [.370, .735], [.380, .625], [.355, .510], [.310, .420]] },
  // The fold inside of it, with its two arms.
  { wide: .0056, P: [[.065, .790], [.135, .765], [.195, .700], [.232, .610], [.240, .510], [.222, .420], [.180, .345], [.120, .300]] },
  { wide: .0046, P: [[.020, .680], [.085, .668], [.145, .635], [.190, .580]] },
  // The flap in front of the opening, and the line below it.
  { wide: .0056, P: [[-.050, .500], [-.018, .478], [.018, .440], [.020, .395], [-.006, .360], [-.045, .335]] },
  { wide: .0044, P: [[.020, .330], [.055, .292], [.105, .285]] },
  { wide: .0036, P: [[.055, .180], [.100, .150], [.140, .158]] },
]
const HOLE = [[.022, .455], [.058, .462], [.088, .432], [.092, .388], [.070, .352], [.036, .350], [.016, .384], [.022, .420]]
export const OPENING = [.052, .405, .055]
const near = (x, y, list) => { let d = 1e9; for (const [a, b] of list) { const q = (x - a) ** 2 + (y - b) ** 2; if (q < d) d = q } return Math.sqrt(d) }
const edge = smooth(OUTLINE, 5, true), fold = smooth(LINES[1].P, 4), arm = smooth(LINES[2].P, 4)
// How far it stands away from the head: more to the back, at the rim, and along the fold, and least in the bowl around the opening.
const reliefs = new Map(), relief = (x, y) => { const key = `${x.toFixed(4)} ${y.toFixed(4)}`; if (!reliefs.has(key)) reliefs.set(key, .085 + .30 * hold(x + .06, 0, .5) + .040 * bump(near(x, y, edge) - .030, .030) + .040 * bump(near(x, y, fold), .034) + .024 * bump(near(x, y, arm), .028) - .070 * bump(Math.hypot((x - .075) / 1.0, (y - .42) / 1.25), .105)); return reliefs.get(key) }
// #endregion

// #region ear
export function bigEar({ high = 10.6, side = 1, name = 'an ear' } = {}) {
  const h = new Joinery(), H = high, C = [.12, .47], n = edge.length, rings = [.001, .16, .30, .42, .54, .65, .75, .83, .90, .955, 1], put = (x, y, z) => [side * H * x, H * y, H * z], face = (a, b, c, d, out) => h.face('bone', [a, b, c, d], [side * out[0], out[1], out[2]])
  const front = rings.map(w => edge.map(([x, y]) => { const a = C[0] + (x - C[0]) * w, b = C[1] + (y - C[1]) * w; return put(a, b, relief(a, b)) }))
  // Its back is smooth, and at the edge it is as thick as a hand is long.
  const back = rings.map(w => edge.map(([x, y]) => { const k = w > .99 ? .985 : w, a = C[0] + (x - C[0]) * k, b = C[1] + (y - C[1]) * k; return put(a, b, Math.min(.055 + .30 * hold(a + .06, 0, .5), relief(a, b) - .022) + .034 * soft(.7, 1, w)) }))
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; for (let j = 1; j < rings.length; j++) { face(front[j - 1][i], front[j - 1][k], front[j][k], front[j][i], [0, 0, 1]); face(back[j - 1][i], back[j - 1][k], back[j][k], back[j][i], [0, 0, -1]) } const [x, y] = edge[i]; face(front.at(-1)[i], front.at(-1)[k], back.at(-1)[k], back.at(-1)[i], [x - C[0], y - C[1], 0]) }
  // The lines: black, and thin at both ends, as with a brush.
  for (const { P, wide } of LINES) { const L = smooth(P, 6), m = L.length - 1; let was = null; L.forEach(([x, y], i) => { const [a, b] = L[Math.max(0, i - 1)], [c, d] = L[Math.min(m, i + 1)], l = Math.hypot(c - a, d - b) || 1, w = wide * Math.max(.12, Math.pow(Math.sin(Math.PI * hold(i / m * .94 + .03)), .55)), q = [-(d - b) / l * w, (c - a) / l * w], now = [-1, 1].map(s => put(x + s * q[0], y + s * q[1], relief(x + s * q[0], y + s * q[1]) + .0040)); if (was) h.face('black', [was[0], was[1], now[1], now[0]], [0, 0, 1]); was = now }) }
  // The opening.
  { const L = smooth(HOLE, 4, true), c = put(OPENING[0] + .002, OPENING[1], relief(OPENING[0], OPENING[1]) + .007); L.forEach(([x, y], i) => { const [a, b] = L[(i + 1) % L.length]; h.face('black', [c, put(x, y, relief(x, y) + .005), put(a, b, relief(a, b) + .005)], [0, 0, 1]) }) }
  return h.made(name)
}
// #endregion
