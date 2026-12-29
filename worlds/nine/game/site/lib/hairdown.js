// Hair down to the floor, for somebody who turns his head (farewell.js). From behind he is one smooth black shape with a few fine lines of light in it. Then all of it turns with his head, like a curtain, and in it there is a face.
//   hairDown({ far: 1 })     more pieces for a figure (more, in films.js). far: how much of it lies on the floor behind him
import { random } from './core.js'
import { curve, Joinery, lerp, soft } from './joinery.js'
import { finish } from './shapes.js'
import { FACEPAINTS } from './visage.js'

// In the measures of somebody who stands: the middle of his head is at HEAD, y and z. ROWS: how high, half as wide, half as deep, and where its middle is.
// LOCKS: what falls over his shoulders to the front, on both sides of his face: how high, how far to the side, how far to the front, half as wide, half as deep. They nearly meet, so nothing else of him can be seen.
const RAD = Math.PI / 180, HEAD = [1.539, .059], PAINTED = { black: FACEPAINTS[2], white: FACEPAINTS[1] }
const ROWS = [[1.757, .010, .008, .02], [1.753, .040, .034, .02], [1.742, .072, .062, .02], [1.72, .102, .088, .018], [1.685, .126, .108, .012], [1.635, .145, .120, .004], [1.57, .158, .126, -.004], [1.50, .168, .128, -.012], [1.43, .186, .128, -.024], [1.35, .216, .130, -.036], [1.26, .244, .134, -.044], [1.12, .262, .140, -.05], [.85, .274, .148, -.05], [.45, .288, .158, -.05], [.012, .304, .170, -.05]]
const LOCKS = [[1.722, .030, .088, .030, .020], [1.70, .050, .112, .030, .022], [1.655, .078, .128, .030, .022], [1.58, .099, .128, .029, .028], [1.49, .099, .122, .035, .030], [1.40, .090, .138, .060, .034], [1.26, .087, .176, .076, .030], [1.0, .089, .192, .081, .030], [.6, .096, .204, .088, .030], [.3, .101, .212, .093, .030], [.012, .106, .216, .100, .034]]
const along = (rows, y) => { let i = 1; while (i < rows.length - 1 && y < rows[i][0]) i++; const [a, b] = [rows[i - 1], rows[i]], t = Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0]))); return a.map((v, k) => lerp(v, b[k], t)) }
// A point of its outside. a: which way, 0 is the front. power 2 is an oval.
const POWER = 2.5, outside = (y, a, out = 0) => { const [, w, d, z] = along(ROWS, y), s = Math.sin(a), c = Math.cos(a), k = (Math.abs(s) ** POWER + Math.abs(c) ** POWER) ** (-1 / POWER); return [(w + out) * k * s, y, z + (d + out) * k * c] }
export const hairDown = ({ far = 1 } = {}) => { const made = new Map(); return (body, fine) => {
  const level = fine > .6 ? 0 : fine > .3 ? 1 : 2; if (made.has(level)) return made.get(level)
  // Whoever sits has a head that is lower, so all of it is that much shorter, but it still reaches the floor.
  const [X, Y, Z] = body.head.at, up = Y - HEAD[0], put = ([x, y, z]) => [X + x, y > 1.42 ? y + up : y * (1.42 + up) / 1.42, z + Z - HEAD[1]], h = new Joinery(), n = [32, 20, 12][level], rng = random('hair down'), round = a => (a + .5) / n * 2 * Math.PI
  h.loft('black', [...ROWS].reverse().map(([y]) => Array.from({ length: n }, (_, i) => put(outside(y, round(i))))), { top: true })
  for (const s of [1, -1]) h.loft('black', [...LOCKS].reverse().map(([y, x, z, w, d]) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * Math.PI; return put([s * x + w * Math.sin(a), y, z + d * Math.cos(a)]) })), { top: true })
  // The part that is too long: it lies behind him in locks, and each of them in one bow.
  const locks = 9, L = Array.from({ length: locks }, (_, i) => ({ c: 180 + ((i + .5) / locks * 2 - 1) * 62 + rng(-9, 9), far: far * rng(.30, .74), turn: rng(-1.3, 1.3), back: rng(.4, .8) })), many = [90, 42, 16][level], thick = [.0026, .004, .007][level]
  for (let i = 0; i < many; i++) {
    const g = L[Math.floor(i / many * locks)], a = (180 + ((i + rng()) / many * 2 - 1) * 78) * RAD, long = g.far * rng(.45, 1), turn = g.turn + rng(-.3, .3), P = [outside(.10, a, -.004), outside(.012, a, .002)], R = [thick, thick]; let c = g.c * RAD + rng(-.10, .10), [x, , z] = P[1]
    for (let q = 0; q < 7; q++) { const k = long / 7 * (q ? 1 : .5); x += k * Math.sin(c); z += k * Math.cos(c); c += turn / 7 * (q < 7 * g.back ? 1 : -.8); P.push([x, q ? thick : .010, z]); R.push(thick * (q < 6 ? .9 : .3)) } h.pipe('black', P.map(put), R, 3, false)
  }
  // Lines of light. They begin at the crown, and each of them ends somewhere else.
  if (level < 2) for (let i = 0, m = [17, 9][level]; i < m; i++) { const a = (66 + 228 * i / (m - 1)) * RAD, edge = !i || i === m - 1, from = edge ? 1.50 : i % 3 === 1 ? 1.752 : rng(1.52, 1.70), to = edge ? .10 : rng(.10, .75), k = 18, P = Array.from({ length: k + 1 }, (_, j) => outside(lerp(from, to, (j / k) ** 1.15), a + .02 * Math.sin(4 * j / k + i), .0035)); h.pipe('white', P.map(put), P.map((_, j) => .0017 * Math.min(1, .3 + 5 * Math.min(j, k - j) / k)), 3, false) }
  if (level < 2) for (const s of [1, -1]) for (const [t, from, to] of [[-.35, 1.66, .9], [.4, 1.62, .35]]) { const k = 12, P = curve(Array.from({ length: k + 1 }, (_, j) => { const y = lerp(from, to, j / k), [, x, z, w, d] = along(LOCKS, y); return [s * (x + t * w), y, z + d * Math.sqrt(1 - t * t) + .003] }), 1); h.pipe('white', P.map(put), P.map((_, j) => .0016 * soft(0, .12, Math.min(j, P.length - 1 - j) / P.length) + .0003), 3, false) }
  const list = [...h.sheets].map(([kind, s]) => ({ name: 'mane', paint: PAINTED[kind], pen: 1, shape: finish(s, false) })); made.set(level, list); return list
} }
