// The map of a plan (layout.js), as somebody would draw it who has sailed around the island: flat colors, ink, strokes in the shadow, a small sign for whatever stands there, and an arrow for the wind.
// It works on a list of pixels and nothing else, so the same map can be made in a page, in a worker and in a test. The large world has a map of its own (drawnmap.js), which knows every way and every stone.
import { hold, lerp, luck, soft, wavy, TAU } from './earth.js'
import { ledges, HALF } from './layout.js'

const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const INK = hex('#3b3040'), PAPER = hex('#f4e9d2'), SEA = hex('#9fc4bf'), DEEP = hex('#86b5b5'), SHALLOW = hex('#c9e0cf'), POOL = hex('#b5d8d0'), WAY = hex('#a5432f'), LIGHT = hex('#fffaf0'), WOOD = hex('#7a5236'), DRIFT = hex('#fff6da')

// #region pen
// A sheet of pixels, and a few things that a pen can do on it. Every edge is soft, because a pixel that is only half covered gets only half of the ink.
export const sheet = (w, h, paper = null) => {
  const px = new Uint8ClampedArray(w * h * 4); if (paper) for (let q = 0; q < px.length; q += 4) { px[q] = paper[0]; px[q + 1] = paper[1]; px[q + 2] = paper[2]; px[q + 3] = 255 }
  const dot = (x, y, c, a) => { if (a <= 0 || x < 0 || y < 0 || x >= w || y >= h) return; const q = 4 * (y * w + x), b = a > 1 ? 1 : a; px[q] += (c[0] - px[q]) * b; px[q + 1] += (c[1] - px[q + 1]) * b; px[q + 2] += (c[2] - px[q + 2]) * b }
  const disc = (x, y, r, c, a = 1) => { for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) dot(i, j, c, a * hold(r + .5 - Math.hypot(i + .5 - x, j + .5 - y))) }
  const line = (x0, y0, x1, y1, wide, c, a = 1) => { const r = wide / 2, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1e-6; for (let j = Math.floor(Math.min(y0, y1) - r - 1); j <= Math.max(y0, y1) + r + 1; j++) for (let i = Math.floor(Math.min(x0, x1) - r - 1); i <= Math.max(x0, x1) + r + 1; i++) { const t = hold(((i + .5 - x0) * dx + (j + .5 - y0) * dy) / l), d = Math.hypot(i + .5 - x0 - t * dx, j + .5 - y0 - t * dy); dot(i, j, c, a * hold(r + .5 - d)) } }
  const path = (points, wide, c, a = 1) => { for (let k = 1; k < points.length; k++) line(points[k - 1][0], points[k - 1][1], points[k][0], points[k][1], wide, c, a) }
  // A closed shape: every row of pixels is filled between the places where the outline crosses it, in three thirds of a pixel.
  const fill = (points, c, a = 1) => { const ys = points.map(p => p[1]), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(h - 1, Math.ceil(Math.max(...ys))); for (let j = y0; j <= y1; j++) { const cover = new Map(); for (const sub of [1 / 6, .5, 5 / 6]) { const y = j + sub, xs = []; for (let k = 0; k < points.length; k++) { const [ax, ay] = points[k], [bx, by] = points[(k + 1) % points.length]; if (ay > y !== by > y) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)) } xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.floor(xs[k]); i <= xs[k + 1]; i++) cover.set(i, (cover.get(i) ?? 0) + hold(Math.min(i + 1, xs[k + 1]) - Math.max(i, xs[k])) / 3) } for (const [i, v] of cover) dot(i, j, c, a * v) } }
  const lay = (other, x, y) => { for (let j = 0; j < other.h; j++) for (let i = 0; i < other.w; i++) { const p = 4 * (j * other.w + i), X = i + x, Y = j + y; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = 4 * (Y * w + X); px[q] = other.px[p]; px[q + 1] = other.px[p + 1]; px[q + 2] = other.px[p + 2]; px[q + 3] = 255 } }
  return { w, h, px, dot, disc, line, path, fill, lay }
}
// #endregion

// #region signs
// What a region puts on the map: a small drawing at x, y. s: one meter in pixels. r: a number by chance. side: so many meters lie between two of them.
const thin = (s, k) => Math.max(.65, s * k)
const SIGNS = {
  forest: { side: 9, share: .96, draw: (p, x, y, s, r) => { const z = Math.max(1.5, s * (2.7 + 2.1 * r)); p.disc(x + z * .35, y + z * .42, z, INK, .5); p.disc(x, y, z, hex('#24483c')); p.disc(x - z * .12, y - z * .15, z * .72, hex('#3d7050')); p.disc(x - z * .3, y - z * .38, z * .3, hex('#6b9a5c'), .9) } },
  fen: { side: 7, share: .5, draw: (p, x, y, s, r) => { for (let k = -1; k <= 1; k++) p.line(x + k * s * .9, y, x + k * s * 1.5, y - s * (2.2 + r), thin(s, .3), hex('#37594a')) } },
  landing: { side: 11, share: .35, draw: (p, x, y, s) => { for (let k = -1; k <= 1; k++) p.line(x + k * s * .7, y, x + k * s * 1.7 + s * .7, y - s * 1.6, thin(s, .25), hex('#a68d5b')) } },
  terraces: { side: 12, share: .34, draw: (p, x, y, s, r) => { const z = s * (1.6 + 2 * r * r); p.line(x, y, x, y - z, thin(s, .4), hex('#b0747a')); p.disc(x + z * .15, y - z * .9, z * .8, INK, .35); p.disc(x, y - z, z * .8, hex('#d9707e')); p.disc(x - z * .2, y - z * 1.2, z * .3, hex('#ffd9d2')) } },
  yard: { side: 12, share: .45, draw: (p, x, y, s, r) => { const z = s * (1.3 + 1.6 * r); if (r < .5) { p.disc(x, y, z, hex('#6e4a2a')); p.disc(x, y, z * .5, hex('#d9a35c')) } else { p.line(x - z, y + z * .6, x + z, y - z * .6, z * .6, hex('#6e4a2a')); p.disc(x - z * .4, y - z * .4, z * .55, hex('#6f8a4a')) } } },
  moor: { side: 9, share: .55, draw: (p, x, y, s) => { p.line(x - s * 1.6, y, x + s * 1.6, y - s * .5, thin(s, .22), hex('#7d8573'), .9); p.line(x, y + s * .9, x + s * 1.9, y + s * .5, thin(s, .2), hex('#7d8573'), .7) } },
  sands: { side: 11, share: .4, draw: (p, x, y, s, r) => { let q = null; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI, e = [x - Math.cos(a) * s * (2.4 + r), y - Math.sin(a) * s * 1.1]; if (q) p.line(...q, ...e, thin(s, .24), hex('#b06a45'), .8); q = e } } },
  throat: { side: 10, share: .35, draw: (p, x, y, s) => { p.line(x - s * 1.3, y + s * .6, x, y - s * 1.2, thin(s, .28), hex('#6d6280')); p.line(x, y - s * 1.2, x + s * 1.3, y + s * .6, thin(s, .28), hex('#6d6280')) } },
  hollow: { side: 6, share: .7, draw: (p, x, y, s, r) => { const a = r * TAU; p.line(x, y, x + Math.cos(a) * s * 3, y + Math.sin(a) * s * 3, thin(s, .5), hex('#3c4a4a'), .9) } },
  whorl: { side: 8, share: .24, draw: (p, x, y, s, r) => p.disc(x, y, Math.max(.8, s * (.7 + r)), hex('#7f9a72'), .8) },
}
const PLAIN = { side: 10, share: .3, draw: (p, x, y, s) => p.disc(x, y, Math.max(.8, s * .8), INK, .35) }          // for a region that somebody has added
// The landmarks as black shapes, twelve squares high, small enough for the smallest map (chapter 8).
const SHAPES = {
  whorl: [], mouth: [], eye: [],
  hull: ['#.#.#.#.#', '#.#.#.#.#', '#.#.#.#.#', '#########', '.#######.'], harp: ['..#####.', '.##...##', '##...#.#', '#...#..#', '...#..#.', '..#..#..', '.#..#...', '#..#....'], ship: ['#########', '.#.......', '.###.....', '..####...', '...####..', '....###..', '.........', '##.#.....'],
  village: ['...#.....', '..###....', '..###....', '...#..##.', '##.#.###.', '########.', '#########', '#.#..#.#.'], choir: ['.###.###.', '..#...#..', '###...###', '.#.###.#.', '.#.###.#.', '##.###.##'], flower: ['#...#...#', '##..#..##', '.##.#.##.', '..#####..', '...###...', '....#....'],
  garden: ['.#######.', '..#####..', '..#.#.#..', '..#.#.#..', '..#.#.#..', '..#.#.#..', '.#######.', '#########'], sleeper: ['#####....', '#.#.#....', '#########', '#.#.#.#.#', '#########', '#...#.#.#', '#...#.#.#'], two: ['...#.#...', '..##.##..', '.##...##.', '.#.....#.', '##.....##', '#.......#', '#.......#'], doors: ['#######', '#.#.#.#', '#######', '#.#.#.#', '#######', '#.#.#.#', '#######', '#.#.#.#', '#######'],
  needle: ['..#..', '..#..', '..#..', '.###.', '.#.#.', '.###.', '.###.', '.###.', '#####'], ribs: ['.#######.', '#.#.#.#.#', '#.#.#.#.#', '#.#.#.#.#', '#.#.#.#.#'], skull: ['#.....#', '##...##', '.#####.', '.#.#.#.', '.#####.', '..#.#..'], pacer: ['..###..', '.#####.', '..###..', '.#.#.#.', '#..#..#', '#..#...', '#..#...'],
  dish: ['#....', '#....', '#....', '#####', '#...#', '#...#', '#...#'], ear: ['#.....#', '##...##', '.#####.', '..###..', '...#...', '..###..'], hoop: ['..####.', '.#....#', '#......', '#......', '#.....#', '.#....#', '..####.'], strider: ['....##...', '....##...', '...###...', '...###...', '..#####..', '.##.#.##.', '##..#..##', '##..#..##'], claw: ['...#.....', '.#.#.#...', '.#.#.#.#.', '.#.#.#.#.', '#.######.', '########.', '.######..', '..####...', '..####...'],
  gate: ['#########', '#########', '#.......#', '#.......#', '#..###..#', '#..#.#..#', '#..#.#..#'], capsule: ['.......#.', '...#...#.', '.#####.#.', '.#...###.', '..#...#..', '..#####..', '#########'], beacon: ['..###..', '..#.#..', '..###..', '.#####.', '...#...', '...#...', '..###..', '.#.#.#.', '#..#..#'], vigil: ['........#', '......#.#', '....#.#.#', '..#.#.#.#', '#.#.#.#.#', '#.#.#.#.#'],
  elders: ['#.#.#.#.#', '.#######.', '..#####..', '.##...##.', '.#.#.#.#.', '.#..#..#.', '.#.#.#.#.', '###...###'], falls: ['#######', '#.#.#.#', '#.#.#.#', '..#.#..', '..#.#..', '.#####.'], mast: ['..#..', '.###.', '..#..', '#.#.#', '.###.', '..#..', '..#..', '..#..', '..#..'], tank: ['#######', '##...##', '##...##', '#######', '#######'], crane: ['#######', '#..#...', '#..#...', '...#...', '...#...', '..###..'],
  pond: ['..###..', '.#...#.', '#..#..#', '.#...#.', '..###..'], down: ['.#####.', '#.....#', '#.###.#', '#.#.#.#', '#...#.#', '.###..#'], coiler: ['.##..##.', '#..##..#', '#......#'],
}
const THEIRS = ['...#...', '..###..', '.##.##.', '##...##', '.##.##.', '..###..', '...#...']          // a landmark that a region of somebody else has brought along (region.js)
// Read softly between its squares, such a shape has round corners at any size. k: one square in pixels. fat: so many pixels are added all around.
const drawShape = (p, rows, x, y, k, c, a, fat = 0) => { const w = rows[0].length, h = rows.length, X = x - w * k / 2, Y = y - h * k, on = (i, j) => j >= 0 && j < h && rows[j][i] === '#' ? 1 : 0; for (let v = Math.floor(Y - fat - 1); v <= Y + h * k + fat + 1; v++) for (let u = Math.floor(X - fat - 1); u <= X + w * k + fat + 1; u++) { let most = 0; for (const [f, g] of fat ? RING : ONE) { const q = (u + .5 + f * fat - X) / k - .5, r = (v + .5 + g * fat - Y) / k - .5, i = Math.floor(q), j = Math.floor(r), s = q - i, t = r - j; most = Math.max(most, (on(i, j) * (1 - s) + on(i + 1, j) * s) * (1 - t) + (on(i, j + 1) * (1 - s) + on(i + 1, j + 1) * s) * t) } p.dot(u, v, c, a * hold((most - .46) * k * 1.15 + .5)) } }
const ONE = [[0, 0]], RING = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]
// #endregion

// #region drawn
const SEEN = 1.07          // a map shows a little more sea than the square in which the island lies
// Where on a sheet lies a point of the island, and what lies below a pixel? s: one meter in pixels.
export const onSheet = (plan, w, h = w) => { const reach = (plan.reach ?? HALF) * SEEN, s = Math.min(w, h) / (2 * reach); return { s, reach, at: ([x, z]) => [x * s + w / 2, z * s + h / 2], from: ([x, y]) => [(x - w / 2) / s, (y - h / 2) / s] } }
// The whole map. frame: the edge of the paper. signs, necks, marks, way, spring, wind: with false they are left out. necks and marks can also be a number: only so many of them, in the order in which plan.steps tells of them.
// drift: how much of a pale shade lies where the drift falls, from 0 to 1, so that one sees what lies behind the shell.
// base: a map of the same size that has been drawn before, with the land and nothing on it. Then only the rest is drawn, which takes no time.
export function drawnPlan(plan, { width = 480, height = width, frame = true, signs = true, marks = true, necks = true, way = false, wind = true, spring = true, drift = 0, quick = false, base = null } = {}) {
  const side = Math.min(width, height), { s, reach, at } = onSheet(plan, width, height), k = HALF * SEEN / reach, p = sheet(width, height), { px } = p, places = plan.places, paints = places.map(q => q.paint.map(hex)), byKey = Object.fromEntries(places.map((q, i) => [q.key, i])), X = i => (i + .5 - width / 2) / s, Z = j => (j + .5 - height / 2) / s
  if (base) px.set(base.px); else land(); more(); return p
  function land() {
    // The land in a table first: heights, and who owns the ground. Two tables are quicker than one question for each pixel.
    const cell = Math.max(quick ? 4 : 2, 1.6 / s / k) / k, n = Math.ceil(2 * reach / cell) + 2, H = new Float32Array(n * n), O = new Uint8Array(n * n); for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const x = i * cell - reach, z = j * cell - reach; H[q] = plan.high(x, z) * k; O[q] = byKey[plan.nearest(x, z)] }
    const read = (x, z) => { const a = hold((x + reach) / cell, 0, n - 1.01), b = hold((z + reach) / cell, 0, n - 1.01), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * n + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + n] * (1 - u) + H[q + n + 1] * u) * v }
    const owner = (x, z) => { const a = hold((x + reach) / cell, 0, n - 1.01), b = hold((z + reach) / cell, 0, n - 1.01), i = a | 0, j = b | 0, q = j * n + i, o = O[q]; return O[q + 1] === o && O[q + n] === o && O[q + n + 1] === o ? o : quick ? O[(Math.round(b) * n + Math.round(a))] : byKey[plan.nearest(x, z)] }
    const E = new Float32Array(width * height), W = new Int16Array(width * height).fill(-1), line = 1 / s * k, hatch = Math.max(3, Math.round(side / 150)), e0 = 1.6 / s
    for (let j = 0, q = 0; j < height; j++) for (let i = 0; i < width; i++, q++) E[q] = plan.edge(X(i), Z(j)) * k
    for (let j = 0, q = 0; j < height; j++) for (let i = 0; i < width; i++, q++) {
      const x = X(i), z = Z(j), e = E[q]; let c
      if (e < 0) {
        // The sea: paler where it is shallow, with lines along the shore that get weaker farther out.
        c = blend(SHALLOW, SEA, soft(0, 13, -e)); c = blend(c, DEEP, soft(16, 70, -e)); for (const [far, much] of [[3.4, .3], [8, .2], [14, .13], [21.5, .08]]) c = blend(c, INK, much * soft(1.15 * line, .25 * line, Math.abs(e + far)))
        if (e < -26 && !quick) c = blend(c, LIGHT, .14 * soft(.62, .72, wavy(x * k * .35, z * k * 2.2, 9, 5)))
      } else {
        const o = owner(x, z), y = read(x, z), gx = (read(x + e0, z) - read(x - e0, z)) / (2 * e0 * k), gz = (read(x, z + e0) - read(x, z - e0)) / (2 * e0 * k), slope = Math.hypot(gx, gz); W[q] = o
        if (y < 0) { c = blend(POOL, SEA, soft(.2, 1.6, -y)); c = blend(c, INK, .3 * soft(.55, .1, Math.abs(y + .08) / Math.max(.25, slope * line))) }          // water that belongs to a region
        else {
          const [base, high] = paints[o], light = (-.62 * gx - .62 * gz + .5) / Math.sqrt(1 + slope * slope), grain = wavy(x * k, z * k, 7, 2) * .06, dark = soft(.4, .05, light + grain), steep = soft(.9, 1.9, slope); c = blend(blend(base, high, soft(.42, .8, light + grain)), INK, .2 * dark + .2 * steep)
          if (!quick) { const a = (i + j) % hatch, b = (i - j + 8192) % hatch; if (dark > .35 && a < 1) c = blend(c, INK, .34 * dark); if (steep > .5 && b < 1) c = blend(c, INK, .34 * steep) }
        }
      }
      if (drift) { const f = plan.fed(x, z); if (f > .02) c = blend(c, DRIFT, drift * (.55 * f + .15 * soft(.28, .32, f) + .15 * soft(.58, .62, f) + .15 * soft(.88, .92, f))) }          // with three soft steps, as where a pen has washed over it once more
      const t = 4 * q; px[t] = c[0]; px[t + 1] = c[1]; px[t + 2] = c[2]; px[t + 3] = 255
    }
    // The pen goes along the shore, and more softly along the borders.
    for (let j = 0, q = 0; j < height; j++) for (let i = 0; i < width; i++, q++) { const r = i < width - 1 ? q + 1 : q, d = j < height - 1 ? q + width : q; if (E[q] >= 0 !== E[r] >= 0 || E[q] >= 0 !== E[d] >= 0) p.dot(i, j, INK, .85); else if (!quick && W[q] >= 0 && (W[q] !== W[r] || W[q] !== W[d]) && W[r] >= 0 && W[d] >= 0 && (i + j) % 6 < 3) p.dot(i, j, INK, .3) }
    if (spring && plan.spring) { const list = curved(plan.spring.line).map(at), wide = Math.max(1.4, 4.4 * s / k); p.path(list, wide + 1.3, INK, .42); p.path(list, wide, hex('#d3ebe4')) }
    if (signs && !quick) for (const [i, q] of places.entries()) {
      const sign = SIGNS[q.name] ?? PLAIN, step = sign.side / k * Math.max(1, .62 / (s / k)), far = q.radius * 1.9 + 20 / k, [mx, mz] = q.at
      for (let b = Math.floor((mz - far) / step); b * step < mz + far; b++) for (let a = Math.floor((mx - far) / step); a * step < mx + far; a++) {
        if (luck(a, b, 11 + i) > sign.share) continue; const x = (a + .15 + .7 * luck(a, b, 12 + i)) * step, z = (b + .15 + .7 * luck(a, b, 13 + i)) * step, [u, v] = at([x, z]), t = Math.floor(v) * width + Math.floor(u); if (u < 2 || v < 2 || u >= width - 2 || v >= height - 2 || W[t] !== i || E[t] < 4) continue
        const y = read(x, z); if (y < (q.name === 'fen' ? -.1 : .3)) continue; if (q.kind === 'heart' && Math.hypot(x - mx, z - mz) < q.radius + 3 / k) continue; sign.draw(p, u, v, s / k, luck(a, b, 14 + i))
      }
    }
  }
  function more() {
    if (way && plan.way) { const list = curved([...plan.way, plan.way[0]]).map(at), wide = Math.max(1, side / 420); p.path(list, wide + 1.6, LIGHT, .7); for (let i = 1; i < list.length; i++) if (i % 4 < 2) p.line(...list[i - 1], ...list[i], wide, WAY) }
    if (necks) for (const e of plan.necks.filter(e => e.kind !== 'land').slice(0, necks === true ? 99 : necks)) drawNeck(p, e, at, s / k, side)
    if (marks) { const size = Math.max(1, side / 330); for (const o of plan.wonders.filter(o => o.key !== 'whorl' && !o.with).slice(0, marks === true ? 99 : marks).sort((a, b) => a.at[1] - b.at[1])) { const rows = SHAPES[o.key] ?? (o.own ? THEIRS : null); if (!rows?.length) continue; const [x, y] = at(o.at); drawShape(p, rows, x, y + 4 * size, size, PAPER, .8, 1.5 * size); drawShape(p, rows, x, y + 4 * size, size, INK, 1) } }
    if (wind) drawWind(p, plan, side, frame); if (frame) paperEdge(p, side)
  }
}
// #endregion

// A smooth line through points, for water and ways.
function curved(points) { const out = [], n = points.length - 1; for (let i = 0; i < n; i++) { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => points[hold(k, 0, n)]); for (let k = 0; k < 8; k++) { const t = k / 8; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) } } out.push(points[n]); return out }

// #region over
// How one gets over the water: a dam is broad and pale, a bridge has rails, boards have posts, stones are stones, a shallow neck shines through the water, and a boat leaves a dotted line.
function drawNeck(p, { kind, line: [a, b], width }, at, s, side) {
  if (kind === 'land' || kind === 'neck') return; const [ax, ay] = at(a), [bx, by] = at(b), l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, more = 5 * s, A = [ax - dx * more, ay - dy * more], B = [bx + dx * more, by + dy * more], w = Math.max(2, width * s), pen = Math.max(1, side / 460), steps = (gap, f) => { const n = Math.max(1, Math.round((l + 2 * more) / gap)); for (let k = 0; k <= n; k++) f(lerp(A[0], B[0], k / n), lerp(A[1], B[1], k / n), k) }
  if (kind === 'shallow') { for (const [k, c, o] of [[1.5, SHALLOW, .5], [1, hex('#e4e6c8'), .8], [.55, PAPER, .75]]) p.line(...A, ...B, w * k, c, o); steps(Math.max(3, 7 * s), (x, y) => p.disc(x, y, pen * .7, WAY, .9)) }
  else if (kind === 'dam') { p.line(...A, ...B, w + 2 * pen, INK, .8); p.line(...A, ...B, w, PAPER); steps(Math.max(2.4, 5 * s), (x, y) => p.line(x - dy * w * .4, y + dx * w * .4, x + dy * w * .4, y - dx * w * .4, pen * .6, INK, .35)) }
  else if (kind === 'bridge') { const v = Math.max(3.4 * pen, w * .8); p.line(...A, ...B, v + pen, INK, .85); p.line(...A, ...B, v - pen, hex('#d9b98c')); steps(Math.max(2.6, 3.4 * s), (x, y) => p.line(x - dy * v * .5, y + dx * v * .5, x + dy * v * .5, y - dx * v * .5, pen * .7, WOOD, .9)) }
  else if (kind === 'boards') { p.line(...A, ...B, 1.9 * pen, WOOD); steps(Math.max(3, 5 * s), (x, y) => { p.disc(x - dy * 1.5 * pen, y + dx * 1.5 * pen, pen * .8, INK); p.disc(x + dy * 1.5 * pen, y - dx * 1.5 * pen, pen * .8, INK) }) }
  else if (kind === 'stones') steps(Math.max(3.4 * pen, 4 * s), (x, y, k) => { p.disc(x + (k % 2 ? .5 : -.5) * pen, y, 1.35 * pen, INK, .8); p.disc(x + (k % 2 ? .5 : -.5) * pen - .2 * pen, y - .3 * pen, .85 * pen, PAPER) })
  else if (kind === 'boat') { const mx = (ax + bx) / 2 - dy * l * .13, my = (ay + by) / 2 + dx * l * .13, on = t => [(1 - t) * (1 - t) * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * my + t * t * by], n = Math.max(6, Math.round(l / (4.4 * pen))); for (let k = 0; k <= n; k++) { const [x, y] = on(k / n); p.disc(x, y, pen * .75, LIGHT, .95) } const [x, y] = on(.5), z = 3.1 * pen; p.fill([[x - z * 1.5, y], [x + z * 1.5, y], [x + z * .9, y + z * .8], [x - z * .9, y + z * .8]], INK); p.fill([[x - z * .1, y - z * .3], [x - z * .1, y - z * 2.2], [x + z * 1.1, y - z * .3]], WAY) }
}
// #endregion

// #region wind
// An arrow in the corner that is farthest from all land: three strokes that go with the wind. And behind the shell what it breathes out: pale specks, as many as fall there.
function drawWind(p, plan, side, framed) {
  const { w, h } = p, m = side * (framed ? .115 : .085), [wx, wz] = plan.wind, { s, reach } = onSheet(plan, w, h), k = HALF * SEEN / reach, corners = [[m, m], [w - m, m], [m, h - m], [w - m, h - m]].map(([x, y]) => ({ x, y, free: Math.min(...[-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => -plan.edge((x + a * m * .6 - w / 2) / s, (y + b * m * .6 - h / 2) / s) * k))) })), c = corners.reduce((a, b) => b.free > a.free + 1 ? b : a), l = side * .062, pen = Math.max(1, side / 330)
  for (let q = 0; q < side * 1.5; q++) { const x = (luck(q, 1, 77) * 2 - 1) * reach, z = (luck(q, 2, 77) * 2 - 1) * reach, f = plan.fed(x, z), d = Math.hypot(x - plan.shell.at[0], z - plan.shell.at[1]); if (d < plan.shell.wide * .5 || luck(q, 3, 77) > f * .95 - .12) continue; const r = Math.max(.45, side / 900) * (.6 + luck(q, 4, 77)); p.line(x * s + w / 2 - wx * r * 2.4, z * s + h / 2 - wz * r * 2.4, x * s + w / 2 + wx * r * 2.4, z * s + h / 2 + wz * r * 2.4, r * 1.5, DRIFT, .62) }
  for (const [off, back, long] of [[0, 0, 1], [-.34, .28, .62], [.34, .2, .7]]) { const x = c.x - wz * off * l, y = c.y + wx * off * l, A = [x - wx * l * (long - back * .4), y - wz * l * (long - back * .4)], B = [x + wx * l * (long * .55 - back), y + wz * l * (long * .55 - back)]; p.line(...A, ...B, pen * 2.6, PAPER, .55); p.line(...A, ...B, pen * 1.15, INK); if (off === 0) p.fill([[B[0] + wx * l * .34, B[1] + wz * l * .34], [B[0] - wz * l * .17, B[1] + wx * l * .17], [B[0] + wz * l * .17, B[1] - wx * l * .17]], WAY) }
}
// The edge of the paper, torn by hand.
function paperEdge(p, side) { const { w, h } = p, m = Math.max(3, side / 80); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const near = Math.min(i, j, w - 1 - i, h - 1 - j); if (near > 3 * m) { i = Math.max(i, w - Math.ceil(3 * m) - 1); continue } const d = near + m * .5 * wavy(i, j, m * 5, 8); if (d < m * 1.6) p.dot(i, j, PAPER, soft(m * 1.6, m * 1.1, d)) } }
// #endregion

// The same map on a canvas of a page.
export function mapOfPlan(canvas, plan, how = {}) { const made = drawnPlan(plan, { ...how, width: canvas.width, height: canvas.height }), c = canvas.getContext('2d'); c.putImageData(new ImageData(made.px, made.w, made.h), 0, 0); return made }
export { ledges }
