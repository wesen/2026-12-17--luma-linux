// Faces of white rock, with cracks in them from the ground up. They lean back as much as the walls of the Throat. Only the edges are drawn: an empty crack is white between two thin lines.
//   rockFace({ long: 13, high: 17, cracks: [{ at: 2.1, wide: .2, high: 9 }], hairs: [[4, 0, 3.2, .3]] })     x goes along it, y up, and z out of it. Its foot is at z = 0.
// cracks: at, so far along it. wide: as wide as this for whoever stands in it, and from there it closes until it is so high. hairs: lines in the rock, from one height to another, and how far they wander. Who lives in the cracks is in narrow.js.
import { Joinery } from './joinery.js'

// STAND: so high a crack is as wide as at the ground. LEAN: so far the rock goes back with every meter. DEEP: how deep one can stand in it.
export const STAND = 2.05, LEAN = 1 / 3.7, DEEP = .82
const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }
// Its two edges at height y.
const edges = (c, y) => { const u = hold((y - STAND) / (c.high - STAND)), w = c.wide * (1 - u) ** .8, s = 3.1 * c.at, off = soft(STAND, STAND + 2.4, y) * (.15 * Math.sin(.9 * y + s) + .05 * Math.sin(3.3 * y + 2 * s)) * Math.min(1, .4 + c.wide); return [c.at + off - w / 2, c.at + off + w / 2] }

export function rockFace({ long, high = 17, cracks = [], hairs = [], ends = [true, true], name = 'rock face' }) {
  const h = new Joinery(), line = (a, b, w = .014) => h.beam('black', a, b, w), at = (x, y, back = 0) => [x, y, -LEAN * y - back], top = x => high + 1.3 * Math.sin(.8 * x + 1) + .5 * Math.sin(2.1 * x)
  const rows = [...new Set([0, STAND, 2.8, 3.7, 4.8, 6, 7.3, 8.8, 10.4, 12.2, 14.2, ...cracks.map(c => c.high)])].filter(y => y < high - 2.2).sort((a, b) => a - b), n = rows.length, sides = y => [0, ...cracks.flatMap(c => edges(c, Math.min(y, c.high))), long]
  rows.forEach((y, j) => {
    const X = sides(y), last = j === n - 1, Z = last ? X : sides(rows[j + 1]), up = x => last ? top(x) : rows[j + 1]
    // The rock between two cracks. Where a crack has closed, there is only a line.
    for (let i = 0; i < X.length; i += 2) { const parts = last ? 6 : 1; for (let k = 0; k < parts; k++) { const a = X[i] + (X[i + 1] - X[i]) * k / parts, b = X[i] + (X[i + 1] - X[i]) * (k + 1) / parts, c = last ? b : Z[i + 1], d = last ? a : Z[i]; h.face('bone', [at(a, y), at(b, y), at(c, up(c)), at(d, up(d))], [0, .26, .96]); if (last) line(at(d, up(d)), at(c, up(c))) } }
    // Into it, and what is behind whoever stands there.
    cracks.forEach((c, i) => { if (last || y >= c.high) return; const [l, r, L, R, Y] = [X[2 * i + 1], X[2 * i + 2], Z[2 * i + 1], Z[2 * i + 2], rows[j + 1]]
      h.face('bone', [at(l, y), at(L, Y), at(L, Y, DEEP), at(l, y, DEEP)], [1, 0, 0]); h.face('bone', [at(r, y), at(R, Y), at(R, Y, DEEP), at(r, y, DEEP)], [-1, 0, 0]); h.face('bone', [at(l, y, DEEP), at(r, y, DEEP), at(R, Y, DEEP), at(L, Y, DEEP)], [0, .26, .96])
      line(at(l, y), at(L, Y)); if (Y < c.high || c.wide > .5) line(at(r, y), at(R, Y)); if (c.wide > .5) { line(at(l, y, DEEP), at(L, Y, DEEP), .009); line(at(r, y, DEEP), at(R, Y, DEEP), .009) } })
  })
  // Its foot, and where it ends.
  const F = sides(0); for (let i = 0; i < F.length; i += 2) line([F[i], .006, .004], [F[i + 1], .006, .004], .010); for (const c of cracks) if (c.wide > .5) line([c.at - c.wide / 2, .006, .006 - DEEP], [c.at + c.wide / 2, .006, .006 - DEEP], .008)
  ends.forEach((on, i) => { if (!on) return; const x = i ? long : 0, t = top(x); h.face('bone', [at(x, 0), at(x, t), at(x, t, 2.6), at(x, 0, 2.6)], [i ? 1 : -1, 0, 0]); line(at(x, 0), at(x, t)) })
  for (const [x, a, b, off] of hairs) { let last = null; for (let k = 0; k <= 7; k++) { const u = k / 7, y = a + (b - a) * u, p = at(x + off * (u + .22 * Math.sin(9 * u + x)), y); p[2] += .004; if (last) line(last, p, .009 * (1.15 - u)); last = p } }
  return h.made(name)
}
// The same for feet: [x, z, how thick], in its own measures. Whoever comes to a crack that is wide enough can go in.
export function rockFeet({ long, cracks = [] }) { const out = [], wide = cracks.filter(c => c.wide > .5); for (let x = .2; x < long; x += .42) if (!wide.some(c => Math.abs(x - c.at) < c.wide / 2 + .26)) out.push([x, -.30, .30]); for (const c of wide) for (const s of [-1, 1]) { for (let z = -.30; z > -DEEP; z -= .3) out.push([c.at + s * (c.wide / 2 + .28), z, .28]) } for (const c of wide) for (let x = -c.wide / 2; x <= c.wide / 2 + .01; x += c.wide / 6) out.push([c.at + x, -DEEP - .22, .30]); return out }
