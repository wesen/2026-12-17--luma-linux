// The map of the valley, as old maps were cut into wood: black on bone paper, and most of it paper. Water has a strong edge and is empty. Hills have strokes only where they lie in the shadow, and they run down the slope. A way is a row of short strokes, and the ring around the valley is a line with paper in it.
//   planOn(canvas, world)          the whole sheet, as wide as it is high
import { sheetOf } from './drawnmap.js'
import { random } from './core.js'
import { INK, PAPER, stroke } from './inkpen.js'
import { kanji } from './kanji.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// #region ground
// Heights and districts on a grid. The same ground for the same night is worked out once.
const known = new WeakMap()
function groundOf(world, n) {
  const all = known.get(world) ?? known.set(world, new Map()).get(world); if (all.has(n)) return all.get(n)
  const { sketch, options } = world, { from } = sheetOf(world), { at: [tx, tz] } = world.frame ?? { at: [0, 0] }, most = sketch.height.reach - 2, H = sketch.height, high = new Float32Array(n * n)
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
    const [x, z] = from([i / (n - 1), j / (n - 1)]), y = x * x + z * z < 3400 ? sketch.shell?.(x, z) ?? null : null; if (y !== null) { high[q] = y - options.water; continue }
    const a = clamp(x, tx - most + 1, tx + most - 1), b = clamp(z, tz - most + 1, tz + most - 1); high[q] = H.at(a, b) - options.water
  }
  const out = { n, high }; all.set(n, out); return out
}
// All lines along which the ground is so high: pieces of a line, two points for every cell that they cross.
function level({ n, high }, y, piece) {
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const q = j * n + i, a = high[q] - y, b = high[q + 1] - y, c = high[q + n + 1] - y, d = high[q + n] - y, k = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!k || k === 15) continue
    const top = () => [i + a / (a - b), j], right = () => [i + 1, j + b / (b - c)], low = () => [i + d / (d - c), j + 1], left = () => [i, j + a / (a - d)], put = (p, q) => piece(p[0], p[1], q[0], q[1])
    if (k === 1 || k === 14) put(left(), top()); else if (k === 2 || k === 13) put(top(), right()); else if (k === 3 || k === 12) put(left(), right()); else if (k === 4 || k === 11) put(right(), low()); else if (k === 6 || k === 9) put(top(), low()); else if (k === 7 || k === 8) put(left(), low()); else { put(left(), top()); put(right(), low()) }
  }
}
// #endregion

// #region sheet
// known: the keys of ways that somebody has found, so that they may be drawn. frame: with an edge, and with the number of the night.
export function planOn(canvas, world, { quick = false, known: found = null, frame = !quick, grid = quick ? 110 : 210 } = {}) {
  const g = canvas.getContext('2d'), W = canvas.width, ground = groundOf(world, grid), { n, high } = ground, s = W / (n - 1), u = W / 900, { at: on, reach } = sheetOf(world), at = p => { const [a, b] = on(p); return [a * W, b * W] }, rng = random('map ' + (world.seed ?? 1)), cell = 2 * reach / (n - 1), water = world.level ?? 0
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, W); g.lineCap = 'round'; g.lineJoin = 'round'; void water
  const lines = (y, wide, color = INK) => { g.beginPath(); level(ground, y, (a, b, c, d) => { g.moveTo(a * s, b * s); g.lineTo(c * s, d * s) }); g.lineWidth = wide * u; g.strokeStyle = color; g.stroke() }
  // The strokes of the hills. The light comes from the upper left, so the slopes that look to the lower right have them: the steeper, the closer and the longer.
  const many = quick ? 2600 : 15000; for (let k = 0; k < many; k++) {
    const a = rng(1.2, n - 2.2), b = rng(1.2, n - 2.2), i = Math.floor(a), j = Math.floor(b), q = j * n + i, h = high[q]; if (h < .25) continue; const dx = (high[q + 1] - high[q - 1]) / 2 / cell, dy = (high[q + n] - high[q - n]) / 2 / cell, steep = Math.hypot(dx, dy); if (steep < .16) continue
    const shade = -(dx * .62 + dy * .78) / steep, much = clamp((steep - .16) * 1.5) * clamp(.10 + 1.05 * shade); if (rng() > much) continue
    const l = (4 + 15 * clamp(steep * .8)) * u * rng(.7, 1.2), x = a * s, y = b * s, ux = -dx / steep, uy = -dy / steep; stroke(g, [[x, y], [x + ux * l * .5 + rng(-.5, .5) * u, y + uy * l * .5], [x + ux * l, y + uy * l]], (1.0 + 1.1 * clamp(steep)) * u * rng(.7, 1.2), { ends: [1, 0], belly: .1, rough: 0, rng })
  }
  // The edge of the water, strong, and in it one thin line that follows the shore.
  lines(0, 2.7); if (!quick) lines(-.42, .8)
  for (const { points, wide } of world.flows?.streams ?? []) { const p = points.map(([x, , z]) => at([x, z])), m = W / (2 * reach); for (const side of [-1, 1]) { g.beginPath(); p.forEach(([a, b], i) => { const [c, d] = p[Math.min(p.length - 1, i + 1)], [e, f] = p[Math.max(0, i - 1)], l = Math.hypot(c - e, d - f) || 1, w = Math.max(1.4 * u, wide * m * .5) * side, X = a - (d - f) / l * w, Y = b + (c - e) / l * w; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.lineWidth = 1.5 * u; g.strokeStyle = INK; g.stroke() } }
  // The ways: the ring as a line with paper in it, everything else as short strokes.
  for (const { points, ring, kind, key } of [...world.trails?.all ?? []].sort((a, b) => !!a.ring - !!b.ring)) {
    if (kind !== 'trodden' && kind !== 'ride' && !found?.includes(key)) continue; g.beginPath(); points.forEach((p, i) => { const [a, b] = at([p.x, p.z]); i ? g.lineTo(a, b) : g.moveTo(a, b) }); g.setLineDash([]); g.strokeStyle = PAPER; g.lineWidth = (ring ? 8.5 : 5) * u; g.stroke(); g.strokeStyle = INK
    if (ring) { g.lineWidth = 4.2 * u; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 1.9 * u; g.stroke() } else { g.setLineDash(kind === 'ride' ? [1 * u, 5 * u] : [6 * u, 4.6 * u]); g.lineWidth = 1.7 * u; g.stroke(); g.setLineDash([]) }
  }
  if (frame) edge(g, W, u, world, rng); g.restore(); return canvas
}
// The edge of the sheet, cut by hand, and a field that says which night it is.
function edge(g, W, u, world, rng) {
  const d = 14 * u, side = (a, b, wide) => { const p = []; for (let i = 0; i <= 12; i++) p.push([a[0] + (b[0] - a[0]) * i / 12 + rng(-.7, .7) * u, a[1] + (b[1] - a[1]) * i / 12 + rng(-.7, .7) * u]); stroke(g, p, wide * u, { ends: [1, 1], rough: .2, rng }) }; g.fillStyle = PAPER; for (const [x, y, w, h] of [[0, 0, W, d], [0, W - d, W, d], [0, 0, d, W], [W - d, 0, d, W]]) g.fillRect(x, y, w, h)
  for (const [q, wide] of [[d, 3.4], [d + 7 * u, 1]]) { side([q, q], [W - q, q], wide); side([W - q, q], [W - q, W - q], wide); side([W - q, W - q], [q, W - q], wide); side([q, W - q], [q, q], wide) }
  const text = [...`第${kanji(world.seed ?? 1)}夜`], size = 30 * u, w = 46 * u, h = (text.length * 1.12 * 30 + 22) * u, x = W - d - 30 * u - w, y = d + 26 * u; g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = PAPER; g.font = `400 ${size}px Cut,"Ninety Cut",serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; text.forEach((c, i) => g.fillText(c, x + w / 2, y + (13 + 26 + 1.12 * 30 * i) * u))
}
// #endregion
