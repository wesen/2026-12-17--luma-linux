// Pen and brush for whatever this page draws itself: the title, the train, the plan, the pages of the encyclopedia. Ink on paper, and hardly ever a color. Every line swells and thins out, and runs around the form that it draws.
// Nothing here asks the page for anything, so all of it can be drawn without a browser as well (g is a canvas context, or whatever behaves like one).
import { random } from './core.js'

// Black, paper, a few plain grays between them, and one of two flat colors: red or yellow, never both in one picture. All colors of the page stand in these two lines: its drawings, its styles (ninelook.js) and its first picture (pack-nine.mjs) take them from here.
export const INK = '#0b0a0a', PAPER = '#ffffff', RED = '#d8231a', YELLOW = '#d9a92e'
export const SHADE = '#ececea', LIGHT = '#adadad', GRAY = '#707070', DIM = '#555555'
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// #region line
// A soft curve through some points, as many pieces as it needs.
export function through(points, each = 7) {
  const out = [], n = points.length; for (let i = 0; i < n - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(n - 1, i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / each)); for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m, q = t * t, r = q * t; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * r))) }
  } return out
}
// One stroke of a brush along these points. wide: at its strongest place. ends: how strong it is at its beginning and at its end (0 is a point). belly: where it is strongest, from 0 to 1. rough: how much its edge shakes.
export function stroke(g, points, wide, { color = INK, ends = [0, 0], belly = .5, rough = .12, rng = Math.random } = {}) {
  const n = points.length; if (n < 2) return; const up = [], down = []; let shake = 0; for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = t < belly ? mix(ends[0], 1, Math.sin(t / belly * Math.PI / 2)) : mix(ends[1], 1, Math.sin((1 - t) / (1 - belly) * Math.PI / 2)); shake += (rng() - .5) * rough * 1.6; shake *= .8
    const w = wide / 2 * k * (1 + shake), [x, y] = points[i]; up.push([x - dy / l * w, y + dx / l * w]); down.push([x + dy / l * w, y - dx / l * w])
  }
  g.fillStyle = color; g.beginPath(); up.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = n - 1; i >= 0; i--) g.lineTo(...down[i]); g.closePath(); g.fill()
}
// A line with a ruler, by hand.
export const pen = (g, rng) => (x0, y0, x1, y1, wide = 1.4, color = PAPER) => {
  const long = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(long / 70)), nx = -(y1 - y0) / (long || 1), ny = (x1 - x0) / (long || 1); g.strokeStyle = color; g.lineCap = 'butt'
  let [x, y] = [x0, y0]; for (let i = 1; i <= n; i++) { const t = i / n, w = i === n ? 0 : rng(-.7, .7), a = x0 + (x1 - x0) * t + nx * w, b = y0 + (y1 - y0) * t + ny * w; g.lineWidth = wide * rng(.72, 1.18); g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); x = a; y = b }
}
export const polygon = (g, points, color = null) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (color) { g.fillStyle = color; g.fill() } }
// The dark of this world is not gray. It is many fine scratches from above to below, close together where it is deep. much(x, y): how many of them there are, from 0 to 1.
export function scratches(g, [x, y, w, h], { much = () => .5, gap = 3, long = [30, 160], wide = 1, color = INK, lean = .02, rng }) {
  for (let u = x; u < x + w; u += gap * rng(.6, 1.4)) { let v = y - rng(0, long[1]); while (v < y + h) { const l = rng(...long); if (rng() < much(u, v + l / 2)) { const top = Math.max(y, v), low = Math.min(y + h, v + l); if (low > top) stroke(g, [[u + lean * (top - y), top], [u + lean * (top - y) + rng(-.6, .6), (top + low) / 2], [u + lean * (low - y), low]], wide * rng(.5, 1.3), { color, rough: 0, rng }) } v += l + rng(2, 16) } }
}
// #endregion

// #region eye
// An eye, w wide from corner to corner, around the middle of its slit. open: 0 is a crack, 1 is wide open. look: where it looks, two numbers from -1 to 1. on: what it has been cut into. In black its lines are paper, on paper they are ink.
export function eye(g, { x, y, w, open = 1, turn = 0, look = [0, 0], seed = 1, on = 'ink', rings = 4, red = false }) {
  const rng = random('eye ' + seed), line = on === 'ink' ? PAPER : INK, up = .31 * w * open, low = .20 * w * open, slant = rng(-.05, .05) * w, c = .5 * w, bow = (h, k, o = 0) => { const out = []; for (let i = 0; i <= 14; i++) { const t = i / 14, s = 2 * t - 1; out.push([s * c * (1 + o), slant * s - h * (1 - Math.abs(s) ** k) * (1 + .12 * s)]) } return out }
  g.save(); g.translate(x, y); g.rotate(turn); if (open < .05) { stroke(g, bow(-.06 * w, 2.2), .035 * w, { color: line, rng, belly: .4 }); g.restore(); return }
  const a = bow(up, 2.1), b = bow(-low, 2.4), white = [...a, ...b.slice(1, -1).reverse()]; polygon(g, white, PAPER); g.save(); g.clip()
  const r = .205 * w, ix = clamp(look[0], -1, 1) * .19 * w, iy = clamp(look[1], -1, 1) * .10 * w * open - .03 * w * open; g.fillStyle = red ? RED : PAPER; g.beginPath(); g.arc(ix, iy, r, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = .026 * w; g.stroke()
  for (let i = 1; i <= rings; i++) { g.lineWidth = .010 * w * rng(.7, 1.5); g.beginPath(); g.arc(ix + rng(-.004, .004) * w, iy, r * (1 - i / (rings + 1) * .62), rng(0, 6), rng(0, 6) + 5.4); g.stroke() } g.fillStyle = INK; g.beginPath(); g.arc(ix, iy, r * .40, 0, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(ix - r * .3, iy - r * .42, r * .14, 0, TAU); g.fill()
  // The shadow of the upper lid lies on the white as fine strokes.
  for (let i = 0; i < 9; i++) { const s = -.8 + 1.6 * i / 8, h = up * (1 - Math.abs(s) ** 2.1); stroke(g, [[s * c, slant * s - h], [s * c + .01 * w, slant * s - h + .10 * w * open]], .012 * w, { rough: 0, ends: [1, 0], belly: .1, rng }) } g.restore()
  stroke(g, a, .055 * w, { color: on === 'ink' ? INK : INK, ends: [.2, .2], rng }); if (on === 'ink') stroke(g, bow(up + .045 * w, 2.0, .05), .022 * w, { color: line, rng }); stroke(g, bow(up + .115 * w, 1.8, .10), .022 * w, { color: line, belly: .6, rng }); stroke(g, bow(-low - .05 * w, 2.2, -.1), .016 * w, { color: line, belly: .7, rng })
  g.restore()
}
// #endregion

// #region parasol
// The same circle twice. By the light of a lantern it is an umbrella of oiled paper, open, seen from the front: a red one with a broad pale ring, as they have been made for three hundred years. In the dark it is an eye. Both have their rings at the same places, so that one turns into the other where the light ends.
const RIBS = 44, RING = [.36, .58], CAP = .115
export function umbrella(g, R, seed = 1) {
  const rng = random('umbrella ' + seed), at = (a, r) => [R * r * Math.cos(a), R * r * Math.sin(a)], rib = i => i / RIBS * TAU, edge = r => { const out = []; for (let i = 0; i < RIBS; i++) for (const t of [0, .25, .5, .75]) out.push(at(rib(i + t), r * (1 - .016 * Math.sin(t * Math.PI)))); return out }
  polygon(g, edge(1), RED); polygon(g, edge(RING[1]), PAPER); polygon(g, edge(RING[0]), RED)
  // Every field between two ribs is bent a little, so one side of it lies in the shadow. Whoever looks closely sees that it is drawn.
  for (let i = 0; i < RIBS; i++) { const a = rib(i), shade = .5 + .5 * Math.cos(a - 2.2); for (let k = 0; k < 7; k++) { const u = a + (.07 + .10 * k * (.4 + shade)) / RIBS * TAU, from = rng(.13, .5), to = from + rng(.1, .5) * (.3 + shade); if (k / 7 < .25 + .75 * shade) stroke(g, [at(u, from), at(u + .004, (from + to) / 2), at(u, Math.min(.985, to))], R * .0032 * rng(.6, 1.4), { rough: 0, rng }) } }
  for (let i = 0; i < RIBS; i++) stroke(g, through([at(rib(i), CAP * .9), at(rib(i) + rng(-.003, .003), .5), at(rib(i), 1.012)], R * .12), R * .0085, { ends: [.7, .8], rng })
  // Threads hold the ribs together: two rings of small stitches.
  for (const [r, w, color] of [[.205, .012, PAPER], [.245, .008, INK], [.80, .006, INK]]) for (let i = 0; i < RIBS; i++) { const a = rib(i), b = rib(i + 1), up = i % 2 ? 1 : -1; stroke(g, [at(a, r + .010 * up), at((a + b) / 2, r - .012 * up), at(b, r + .010 * up)], R * w, { color, ends: [.7, .7], rough: 0, rng }) }
  g.strokeStyle = INK; for (const [r, w] of [[1, .007], [RING[1], .0045], [RING[0], .0045]]) { g.lineWidth = R * w; polygon(g, edge(r)); g.stroke() }
  // The cap of black paper in the middle, folded and tied.
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, R * CAP, 0, TAU); g.fill(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; stroke(g, [at(a, .035), at(a + .05, CAP * .93)], R * .004, { color: PAPER, rough: 0, rng }) } g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, R * .034, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, R * .024, 0, TAU); g.fill()
}
export function iris(g, R, seed = 1) {
  const rng = random('iris ' + seed), at = (a, r) => [R * r * Math.cos(a), R * r * Math.sin(a)]; g.fillStyle = RED; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill()
  // The pale ring is torn here, and threads run through it.
  const ring = []; for (let i = 0; i < 260; i++) { const a = i / 260 * TAU; ring.push(at(a, RING[1] - .02 + .035 * Math.sin(9 * a + 2) + rng(-.03, .035))) } const hole = []; for (let i = 0; i < 200; i++) { const a = i / 200 * TAU; hole.push(at(a, RING[0] + .02 * Math.sin(7 * a) + rng(-.012, .03))) } polygon(g, ring, PAPER); polygon(g, hole, RED)
  for (let i = 0; i < 430; i++) { const a = i / 430 * TAU + rng(-.004, .004), deep = rng() < .35, from = deep ? rng(.30, .42) : rng(.44, .78), to = rng() < .7 ? rng(.90, 1) : rng(from + .1, .95), w = rng(-.022, .022), n = 5, line = []; for (let k = 0; k <= n; k++) { const t = k / n; line.push(at(a + w * Math.sin(t * 5 + i), mix(from, to, t))) } stroke(g, through(line, R * .03), R * (deep ? .0075 : .005) * rng(.6, 1.5), { ends: [0, .9], belly: .85, rng }) }
  for (let i = 0; i < 150; i++) { const a = rng(0, TAU), r = rng(.34, .60); stroke(g, [at(a, r), at(a + rng(-.03, .03), r + rng(.05, .16))], R * .006, { rng }) }
  // Its edge is dark: short strokes, close together, that run inwards.
  for (let i = 0; i < 520; i++) { const a = i / 520 * TAU; stroke(g, [at(a, 1.004), at(a + rng(-.01, .01), rng(.86, .965))], R * .0085, { ends: [1, 0], belly: .05, rough: 0, rng }) } g.strokeStyle = INK; g.lineWidth = R * .016; g.beginPath(); g.arc(0, 0, R * .995, 0, TAU); g.stroke()
}
// #endregion
