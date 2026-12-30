// An old woman at the edge of the slope of the Thousand. She mends bibs. Seven of them hang on a line behind her to dry, two are red, and one of the small ones stands beside her and waits for his. (nine/scenes/thousand.js, washing, is the drawing.)
// She is the only person in the whole valley with whom nothing is wrong. When one comes past she looks up, once, and nods, and goes on with her work.
// There is no roof above her. But it does not rain on her washing.
//   const her = washing(place, world)      nothing, if there is no good place beside the way on this night
//   her.spots, her.bare: who stands here, and where nobody else shall stand, for thousand(). her.people(stage): she herself, for a keeper. her.part: everything that is not somebody
// For photographs: world.now.sews = 0 … .99 shows her at this point of a stitch, and 1 and more how she looks up.
import { aloft, part } from './core.js'
import { posed, watching } from './faces.js'
import { Joinery } from './joinery.js'
import { SMALL } from './ninetynine.js'
import { FACEPAINTS } from './visage.js'
import { stands, visitor } from './wake.js'

// SEAT: where she sits, in the measures of the district: beside the way that comes down from the last row, so that one walks towards her before it turns. ASIDE: so far from the middle of the way.
// HANGS: so high the line hangs between two posts, and half as wide as they stand apart. STITCH: so many seconds one takes. SEES: so near one has to come for her to look up, and LOOKS: for so long she does.
const SEAT = [45.5, 4.6], ASIDE = [2.7, 3.8], HANGS = { high: 1.68, wide: 1.36, back: -.40, sag: .09 }, STITCH = 3.6, SEES = 6, LOOKS = 3.4
const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v))

// #region seat
// The first good place near SEAT: on the slope, beside the way and not in it, level enough for a stool, and far from everything else. She looks to where one comes from.
function seatOf(place, world, wayNear) {
  const H = world.tables.height; for (let r = 0; r < 14; r += .5) for (let k = 0; k < (r ? 16 : 1); k++) {
    const [x, z] = place.place(SEAT[0] + r * Math.sin(k * Math.PI / 8), SEAT[1] + r * Math.cos(k * Math.PI / 8)), y = H.at(x, z), e = .8, w = wayNear(world, x, z); if (world.region(x, z) !== place.key || y < .8 || w < ASIDE[0] || w > ASIDE[1] || Math.hypot(H.at(x + e, z) - H.at(x - e, z), H.at(x, z + e) - H.at(x, z - e)) > .9 * e) continue
    if ((world.wonders ?? []).some(q => Math.hypot(q.at[0] - x, q.at[1] - z) < (q.room || 3) + 3) || (world.finds ?? []).some(q => Math.hypot(q.at[0] - x, q.at[1] - z) < q.room + 2.8)) continue
    let from = null, high = -1; for (const q of world.ways ?? []) for (const p of q.points) { const d = Math.hypot(p[0] - x, p.at(-1) - z), h = H.at(p[0], p.at(-1)); if (d > 9 && d < 14 && h > high) { high = h; from = p } } if (from) return { x, y, z, turn: Math.atan2(from[0] - x, from.at(-1) - z) }
  } return null
}
// #endregion

// #region her
// One black and one white for everything that she wears: a body in a crowd has room for eight paints, and a face needs four.
const INK = { tint: 'ink', tone: 'black', marks: undefined }, PAPER = { tint: 'foam', tone: 'white', marks: undefined }
// A small old person from the country, on a low stool: a short black jacket with a white collar, and trousers, so that one sees that she sits. Her hair is white, and nobody else in the valley has that.
// One hand holds the cloth on her knees, and the other one goes up with the thread and comes down again: u from 0 (at the cloth) to one half (the thread is through) and back.
export const OLD = { wear: 'work', high: 1.38, seed: 4, wide: .9, dye: { robe: INK, fold: PAPER, collar: PAPER, straw: PAPER }, face: { hair: 'knot', white: true, high: .8, old: .95, open: .46, eye: .92, brows: .22, nose: .95, lips: .5, smile: .5, long: .02, seed: 13 } }
const STOOL = .30, CLOTH = [.005, .485, .195], LOW = { at: [-.030, .520, .215], points: [.66, -.34, .36], back: [-.1, .85, .5], curl: .5 }, HIGH = { at: [-.430, .815, .200], points: [-.62, .52, .42], back: [.10, -.20, .97], curl: .62 }
const handAt = u => { const t = .5 - .5 * Math.cos(2 * Math.PI * u), out = .035 * Math.sin(2 * Math.PI * u), k = n => mix(LOW[n], HIGH[n], t), [x, y, z] = k('at'); return { at: [x - out, y + .4 * out, z + .8 * Math.abs(out)], points: k('points'), back: k('back'), curl: LOW.curl + t * (HIGH.curl - LOW.curl) } }
export const sewing = (foot = [0, 0]) => u => ({ hips: [0, STOOL + .10, -.08], lean: [15, 0], stoop: 30, look: [-3, 38, 3], feet: [[.13, foot[0], .34, 10], [-.12, foot[1], .31, -9]], knees: [[.25, .8, .6], [-.25, .8, .6]], hands: [{ at: [.082, .505, .205], points: [-.70, -.14, .46], back: [.15, .86, .5], curl: .34 }, handAt(u)] })
// The thread from the cloth to her fingers: a strip that can be seen from both sides, with the same corners in every pose.
const thread = u => { const a = [-.020, CLOTH[1] + .022, CLOTH[2] + .020], { at: b } = handAt(u), w = .0024, list = [[-w, 0, 0], [w, 0, 0], [0, 0, -w], [0, 0, w]], position = new Float32Array([a, b].flatMap(p => list.flatMap(q => p.map((v, i) => v + q[i])))); return { name: 'thread', paint: FACEPAINTS[3], pen: 1, shape: { position, normal: new Float32Array(Array.from({ length: 8 }, () => [0, .3, .95]).flat()), along: new Float32Array(8), across: new Float32Array(8), index: [0, 1, 4, 1, 5, 4, 0, 4, 1, 1, 4, 5, 2, 3, 6, 3, 7, 6, 2, 6, 3, 3, 6, 7] } } }
// Where her hand is in a stitch, w from 0 to 1: it waits a moment at the cloth, goes up slowly, and comes down a little faster.
const stitch = w => .5 * soft(.14, .58, w) + .5 * soft(.66, 1, w)
// #endregion

// #region line
// A bib as it hangs, from its upper edge down: [to the side, down], once around.
const BIB = [[-.052, 0], [-.026, -.017], [0, -.023], [.026, -.017], [.052, 0], [.074, -.075], [.088, -.145], [.074, -.178], [.038, -.196], [0, -.202], [-.038, -.196], [-.074, -.178], [-.088, -.145], [-.074, -.075]]
// kind: red or bone. d: how thick it is. hollow: how much its middle stays behind.
const bib = (h, kind, d = .004, hollow = .012) => { const n = BIB.length, mid = s => [0, -.10, s * d - hollow]; for (const s of [1, -1]) BIB.forEach((p, i) => { const q = BIB[(i + 1) % n], a = [...p, s * d], b = [...q, s * d]; h.face(kind, [mid(s), a, b], [0, 0, s]) }); BIB.forEach((p, i) => { const q = BIB[(i + 1) % n]; h.face(kind, [[...p, d], [...q, d], [...q, -d], [...p, -d]], [p[0] + q[0], p[1] + q[1] + .2, 0]) }) }
const HUNG = [[-1.06, 0], [-.71, 1], [-.35, 0], [.03, 0], [.41, 1], [.76, 0], [1.10, 0]]
// ground(x, z): how high the ground is there, seen from the place where she sits.
export function washed(ground = () => 0) {
  const h = new Joinery(), { high, wide: W, back: B, sag } = HANGS, top = high + Math.max(0, .5 * (ground(-W, B) + ground(W, B))), yAt = x => top - sag * (1 - (x / W) ** 2)
  for (const s of [-1, 1]) h.pipe('black', [[s * W, ground(s * W, B) - .3, B], [s * (W + .012), top + .05, B]], .021, 8)
  h.pipe('black', Array.from({ length: 13 }, (_, i) => { const x = -W + 2 * W * i / 12; return [x, yAt(x), B] }), .0062, 6, false)
  HUNG.forEach(([x, red], i) => h.at({ at: [x, yAt(x) - .042, B + .004 * Math.sin(5 * i)], tilt: 4 * Math.sin(3.1 * i + 1), roll: 2.6 * Math.sin(2.3 * i) + 2 * x }, k => { bib(k, red ? 'red' : 'bone'); for (const s of [-1, 1]) k.beam(red ? 'red' : 'black', [.050 * s, -.004, 0], [.034 * s, .046, 0], red ? .007 : .0045) }))
  // A stool with three legs, and what she has in her hands.
  h.lathe('bone', [0, STOOL - .038, -.05], [0, 1, 0], [[0, 0], [0, .188], [.008, .20], [.030, .20], [.038, .188], [.038, 0]], 22); for (const [x, z] of [[-.12, .05], [.12, .05], [0, -.14]]) h.beam('black', [x * 1.25, ground(x * 1.25, z * 1.25 - .05) - .08, z * 1.25 - .05], [x, STOOL - .03, z - .05], .024)
  h.at({ at: [CLOTH[0], CLOTH[1] + .045, CLOTH[2] - .055], tilt: -46, roll: 4, size: .88 }, k => bib(k, 'red', .003, -.010)); return h.made('washing', { bone: { tone: 'white', darker: SMALL }, red: { tone: 'white', darker: SMALL } })
}
// #endregion

export function washing(place, world, wayNear) {
  const seat = seatOf(place, world, wayNear); if (!seat) return null
  const { x: X, y: Y, z: Z, turn } = seat, H = world.tables.height, s = Math.sin(turn), c = Math.cos(turn), to = (x, z) => [X + x * c + z * s, Z - x * s + z * c], ground = (x, z) => H.at(...to(x, z)) - Y, seed = world.options?.seed ?? 1
  // Beside her stands whoever has given her his bib. He looks at her hands.
  const [wx, wz] = to(-.66, .44), waits = { x: wx, y: H.at(wx, wz), z: wz, turn: turn + Math.atan2(.66, -.30), own: { size: .96, lean: 0, tilt: .05, side: 0, wide: 1, heavy: 1, nod: .10, red: false, crack: false, fixed: true } }
  const dry = { at: to(0, -.2), turn, half: [1.9, 1.6], y: [Y - 1.2, Y + 90] }
  return { ...seat, spots: [waits], bare: [[X, Z, 2.7]], part: part('washing').emit(washed(ground), aloft([[0, 0, 0]])), people(stage) {
    const her = posed(`who mends bibs ${seed}`, OLD, sewing([ground(.13, .34), ground(-.12, .31)].map(v => hold(v, -.06, .16))), { frames: 8, more: u => [thread(u)] }), W = { w: 0, up: 0, met: false }
    return [watching(stage, her, { at: [X, Y, Z], turn, most: 80, near: 99, nods: 0, name: 'who mends bibs', does: () => stitch(W.w) }, (S, now) => {
      const { dt, guest: g } = now, asked = world.now?.sews, dark = world.now?.dark, d = Math.hypot(g.x - X, g.z - Z), near = d < 26; S.stout = Math.min(.04, .0045 * Math.tan(visitor().high ?? .46) * S.far * soft(3, 12, S.far))
      if (dark && (dark.dry === dry || near)) dark.dry = near ? dry : null; if (d < 4) { stands(now.dark, ...to(0, .04), .32, Y, Y + 1.2); for (const q of [-1, 1]) stands(now.dark, ...to(q * HANGS.wide, HANGS.back), .03, Y - .3, Y + 2) }
      if (now.fresh || d > 45) { W.met = false; S.looks = false }
      if (asked !== undefined && asked !== null) { S.looks = asked >= 1; W.w = asked % 1; return true }
      // Once, when one comes past. She finishes her stitch first, and while she looks up her hands rest.
      if (!W.met && S.far < SEES) { W.met = true; W.up = 0; S.looks = true; S.nod = -1 } if (S.looks) { W.up += dt; if (W.up > 1.5 && S.nod < 0) S.nod = 0; if (W.up > LOOKS) S.looks = false }
      const next = W.w + dt / STITCH; W.w = S.looks && next >= 1 ? .999 : next % 1; return true
    })]
  } }
}
