// One body out of pieces, for a crowd (throng.js). It needs no card and no page, so helpers can do it as well (filmwork.js).
import { compose, fail, kindOf } from './core.js'
import { paces } from './shapes.js'

// #region bodyOf
// One body out of pieces: [{ shape, at, turn, tilt, roll, size, tint, shade, fade, marks, tone, grain, glow, lit, limb, hip, dye }]. limb: a number for whatever moves by itself, such as a leg or a wing, 0 for the rest, and hip: the point where it turns. glow: a number, or [always, times what the motion says], and lit: whoever glows takes the color of light. dye: the number of the paint it wears, if it is not its own.
// Pieces with the same paint share it. own: the paints as a list, if somebody wants to count them himself. The answer has one row for every corner, and the paints. places: true, if only position and normal are wanted, for whoever knows the rest already.
export function bodyOf(pieces, own = null, places = false) {
  const index = [], paints = [], known = new Map(), paintOf = ({ tint = 'stone', shade, fade, marks = 'plain', tone, grain = 1, glow = 0, lit = false, darker = 0 }) => { const paint = { tint, shade, fade, marks, tone, grain, glow, lit, ...darker && { darker } }, key = JSON.stringify(paint); if (own || !known.has(key)) known.set(key, paints.push(paint) - 1); return known.get(key) }
  own?.forEach(paintOf); const worn = pieces.map((p, k) => p.dye ?? (own ? k : paintOf(p))); if (paints.length > 8) fail('E611', `this body has ${paints.length} paints, and there is room for 8`, 'Let some of its pieces wear the same.')
  const meshes = pieces.map(({ shape }) => kindOf(shape) === 'shape' ? shape.mesh() : shape.position ? shape : Array.isArray(shape) ? flat(shape) : flat(shape.triangles, shape.along)), all = meshes.reduce((s, m) => s + m.along.length, 0), position = new Float32Array(3 * all), normal = new Float32Array(3 * all), [raw, pace, limb, dye] = [2, 2, 4, 1].map(w => new Float32Array(places ? 0 : w * all)); let first = 0
  pieces.forEach(({ at = [0, 0, 0], turn = 0, tilt = 0, roll = 0, size = 1, limb: moves = 0, hip = [0, 0, 0] }, k) => {
    const m = compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], turn, tilt, roll, 0, 0, size), mesh = meshes[k], { position: p, normal: n, along, across, index: I } = mesh, fast = places ? null : paces(mesh), [A, B, C] = [0, 1, 2].map(c => m[4 * c] ** 2 + m[4 * c + 1] ** 2 + m[4 * c + 2] ** 2), scale = Math.sqrt((A + B + C) / 3), many = along.length, tells = typeof moves === 'function', [m0, m1, m2, , m4, m5, m6, , m8, m9, m10, , m12, m13, m14] = m, [h0, h1, h2] = hip, own_ = worn[k]
    for (let i = 0, q = first; i < many; i++, q++) {
      const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], u = n[3 * i] / A, v = n[3 * i + 1] / B, w = n[3 * i + 2] / C, a = m0 * u + m4 * v + m8 * w, b = m1 * u + m5 * v + m9 * w, c = m2 * u + m6 * v + m10 * w, l = Math.hypot(a, b, c) || 1
      position[3 * q] = m0 * x + m4 * y + m8 * z + m12; position[3 * q + 1] = m1 * x + m5 * y + m9 * z + m13; position[3 * q + 2] = m2 * x + m6 * y + m10 * z + m14; normal[3 * q] = a / l; normal[3 * q + 1] = b / l; normal[3 * q + 2] = c / l; if (places) continue
      raw[2 * q] = along[i]; raw[2 * q + 1] = across[i]; pace[2 * q] = fast[2 * i] / scale; pace[2 * q + 1] = fast[2 * i + 1] / scale; limb[4 * q] = h0; limb[4 * q + 1] = h1; limb[4 * q + 2] = h2; limb[4 * q + 3] = tells ? moves(x, y, z, i) : moves; dye[q] = own_
    }
    if (!places) for (let i = 0; i < I.length; i++) index.push(first + I[i]); first += many
  })
  return { position, normal, raw, pace, limb, dye, index, paints, triangles: index.length / 3 }
}
// A shape may also be a list of triangles that somebody has written down, [[a, b, c], …], each corner a point, or { triangles, along }: along(corner) says how far along the piece it lies, from 0 to 1.
const flat = (list, far = p => Math.min(1, Math.abs(p[0]) * 1.6)) => { const position = [], normal = [], along = [], across = [], index = []; for (const [a, b, c] of list) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { index.push(position.length / 3); position.push(...p); normal.push(...n.map(v => v / l)); along.push(far(p)); across.push(.5) } } return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) } }
// #endregion
