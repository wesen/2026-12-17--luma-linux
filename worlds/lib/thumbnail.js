// A small picture of a part, worked out with arithmetic and without a graphics card: for lists and boards, for tests, and wherever a whole kit should be seen at a glance.
import { part, compile, asks } from './core.js'
import { palettes, color, shadowOf, glowOf } from './palettes.js'

// #region thumbnail
// size: how many pixels wide and high. turn, tilt: from where one looks, in degrees. palette: a name, or a table of colors. pale: draw it as a silhouette in this color.
// Gives { width, height, pixels }, with four bytes for each pixel, and nothing around the part. upright: one meter is so many pixels, for pictures that should be compared. Without it, the part fills its picture.
export const thumbnail = asks('thumbnail', { size: 128, turn: 32, tilt: 16, palette: 'Glass Tundra', seed: 1, upright: null, pale: null }, (made, { size, turn, tilt, palette, seed, upright, pale }) => {
  const P = typeof palette === 'string' ? palettes[palette] : palette, W = size, H = size, a = turn * Math.PI / 180, b = tilt * Math.PI / 180, [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]
  const right = [ca, 0, sa], up = [sa * sb, cb, -ca * sb], near = [-sa * cb, sb, ca * cb], light = [-.52, .68, .52], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const sun = [0, 1, 2].map(i => light[0] * right[i] + light[1] * up[i] + light[2] * near[i]), pieces = []; let left = Infinity, most = -Infinity, low = Infinity, high = -Infinity
  // Every corner, as x to the right, y upwards and z towards us.
  compile(part('one').emit(made), { seed, ground: () => 0 }).each(n => {
    if (!n.shape || n.paint.marks === 'beam') return; const { position: p, normal: q, along, index, hue } = n.shape.mesh(), m = n.matrix, many = p.length / 3, X = new Float32Array(many), Y = new Float32Array(many), Z = new Float32Array(many), L = new Float32Array(many), { tint = 'stone', shade, fade, glow = 0 } = n.paint, long = Math.hypot(m[0], m[1], m[2]) || 1
    for (let i = 0; i < many; i++) {
      const [x, y, z] = [p[3 * i], p[3 * i + 1], p[3 * i + 2]], w = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]
      X[i] = dot(w, right); Y[i] = dot(w, up); Z[i] = dot(w, near); if (X[i] < left) left = X[i]; if (X[i] > most) most = X[i]; if (Y[i] < low) low = Y[i]; if (Y[i] > high) high = Y[i]
      if (q) L[i] = (q[3 * i] * (m[0] * sun[0] + m[1] * sun[1] + m[2] * sun[2]) + q[3 * i + 1] * (m[4] * sun[0] + m[5] * sun[1] + m[6] * sun[2]) + q[3 * i + 2] * (m[8] * sun[0] + m[9] * sun[1] + m[10] * sun[2])) / long
    }
    // A plant can have a color of its own at every corner. Each corner takes the one of which it has most.
    const many_ = hue?.list.length, dye = hue && Int8Array.from({ length: many }, (_, i) => { let best = -1, most = 0; for (let d = 0; d < many_; d++) if (hue.share[i * many_ + d] > most) { most = hue.share[i * many_ + d]; best = d } return best })
    pieces.push({ X, Y, Z, L, index, along, dye, dyes: hue?.list.map(c => ({ tint: color(c, P), shade: shadowOf(c, P), tip: color(c, P), glow: glowOf(c) ?? 0 })), glow, tint: color(tint, P), shade: shade === undefined ? shadowOf(tint, P) : color(shade, P), tip: color(fade ?? tint, P) })
  })
  const k = upright ?? .92 * Math.min(W / (most - left || 1), H / (high - low || 1)), ox = W / 2 - k * (left + most) / 2, oy = upright === null ? H / 2 + k * (low + high) / 2 : H * .94 + k * Math.min(0, low), depth = new Float32Array(W * H).fill(-1e9), who = new Int32Array(W * H).fill(-1), lit = new Float32Array(W * H), tall = new Float32Array(W * H), own = new Int8Array(W * H).fill(-1)
  pieces.forEach(({ X, Y, Z, L, index, along, dye }, id) => { for (let t = 0; t < index.length; t += 3) {
    const [i, j, l] = [index[t], index[t + 1], index[t + 2]], ax = ox + k * X[i], ay = oy - k * Y[i], bx = ox + k * X[j], by = oy - k * Y[j], cx = ox + k * X[l], cy = oy - k * Y[l], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!area) continue; const back = area > 0 ? -1 : 1
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w = 1 - u - v; if (u < -.001 || v < -.001 || w < -.001) continue
      const z = u * Z[i] + v * Z[j] + w * Z[l], at = y * W + x; if (z <= depth[at]) continue; depth[at] = z; who[at] = id; own[at] = dye ? dye[i] : -1; lit[at] = back * (u * L[i] + v * L[j] + w * L[l]); tall[at] = along ? Math.min(1, Math.max(0, u * along[i] + v * along[j] + w * along[l])) : 0
    }
  } })
  // Colors, and a line of ink wherever one piece ends, or something stands far before something else.
  const pixels = new Uint8ClampedArray(4 * W * H), ink = color('ink', P), step = 1.6 / k + .02 * (high - low), only = pale && color(pale, P)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const at = y * W + x, id = who[at], edge = id >= 0 && [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([u, v]) => {
      const inside = (a, b) => a >= 0 && b >= 0 && a < W && b < H ? b * W + a : at, o = inside(x + u, y + v), back = inside(x - u, y - v), jump = depth[at] - depth[o]; return who[o] < 0 || who[o] !== id && jump >= 0 || jump > step && jump > 2.4 * (who[back] === id ? Math.abs(depth[back] - depth[at]) : 0) }); if (id < 0) continue
    const c = own[at] >= 0 ? pieces[id].dyes[own[at]] : pieces[id], s = c.glow > .2 ? 1 : lit[at] > .16 ? 1 : lit[at] > -.05 ? .55 : .1; for (let i = 0; i < 3; i++) { const base = c.tint[i] + (c.tip[i] - c.tint[i]) * tall[at], v = only ? only[i] : c.shade[i] + (base - c.shade[i]) * s + .35 * c.glow * (1 - base) * .4; pixels[4 * at + i] = 255 * Math.max(0, edge && !only ? ink[i] : v) ** (1 / 2.2) } pixels[4 * at + 3] = 255
  }
  return { width: W, height: H, pixels }
})
// #endregion
