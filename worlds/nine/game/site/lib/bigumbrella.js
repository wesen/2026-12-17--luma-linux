// A black umbrella on the slope of the Thousand. Its stick has been put into the ground behind two of them who lean against each other, and it is far too large: a grown person has room under it as well. (nine/scenes/thousand.js, rain, is the drawing.)
// Nobody is there to whom it belongs. Under it, it does not rain.
//   const one = bigUmbrella(world, { at: [x, z], turn })      turn: to where the two look, in radians
//   one.spots, one.bare: whoever stands here, for thousand(). one.shelter: a keeper's crowd that keeps the rain off. one.part: the umbrella itself
import { aloft, part } from './core.js'
import { Joinery } from './joinery.js'
import { stands } from './wake.js'

// WIDE: from the stick to the end of a rib. RIM: how high the ends hang, HIGH: how high its top is. RIBS: how many of them it has.
const WIDE = 1.14, RIM = 1.80, HIGH = 2.32, RIBS = 8, TAU = 2 * Math.PI, LEANS = ([x, y, z]) => [x - .035 * y, y, z + .05 * y]
let made = null
// Black cloth on eight ribs. Between two ribs its edge goes up in a bow, and whoever stands under it sees the ribs, thin and white.
export function umbrellaPart() {
  if (made) return made; const h = new Joinery(), E = 1.12, rings = 7, fine = 5, n = RIBS * fine, cap = t => (1 - Math.cos(E * t)) / (1 - Math.cos(E))
  const on = (t, a, off = 0) => { const k = a * RIBS % 1, q = TAU * a, bow = Math.sin(Math.PI * k), r = WIDE * Math.sin(E * t) / Math.sin(E) * (1 - .05 * bow * t); return [r * Math.sin(q), HIGH - (HIGH - RIM) * cap(t) + .075 * bow * t ** 3 + off, r * Math.cos(q)] }
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j / rings, b = (j + 1) / rings, p = i / n, q = (i + 1) / n, m = [Math.sin(TAU * (p + q) / 2), 1.2, Math.cos(TAU * (p + q) / 2)]; h.face('black', j ? [on(a, p), on(a, q), on(b, q), on(b, p)] : [on(0, p), on(b, q), on(b, p)], m); h.face('black', j ? [on(a, p, -.012), on(a, q, -.012), on(b, q, -.012), on(b, p, -.012)] : [on(0, p, -.012), on(b, q, -.012), on(b, p, -.012)], m.map(v => -v)) }
  for (let i = 0; i < RIBS; i++) { const a = i / RIBS; for (let j = 1; j < 6; j++) h.beam('bone', on(j / 6, a, -.022), on((j + 1) / 6, a, -.022), .008); h.beam('bone', [.02 * Math.sin(TAU * a), HIGH - .52, .02 * Math.cos(TAU * a)], on(.52, a, -.024), .008); const [x, y, z] = on(1, a); h.beam('black', [x, y + .004, z], [1.03 * x, y - .03, 1.03 * z], .012) }
  h.pipe('black', [[0, -.25, 0], [0, .9, 0], [0, HIGH + .075, 0]], .0155, 8); h.pipe('black', [[0, HIGH - .56, 0], [0, HIGH - .49, 0]], .026, 8); return made = h.bent(LEANS).made('big umbrella')
}
// The two under it: they stand close together before the stick, and one leans against the other. [to the side, forwards, what is its own about it]
const TWO = [[-.108, .13, { size: 1.04, lean: .034, tilt: -.15, side: .04, wide: 1.02, heavy: 1, nod: .05, red: true, crack: false }], [.106, .14, { size: .93, lean: -.040, tilt: .19, side: -.06, wide: 1, heavy: 1.03, nod: .08, red: false, crack: false }]]
export function bigUmbrella(world, { at: [x, z], turn }) {
  const H = world.tables.height, y = H.at(x, z), s = Math.sin(turn), c = Math.cos(turn), spots = TWO.map(([side, front, own]) => { const p = x + side * c + front * s, q = z - side * s + front * c; return { x: p, y: H.at(p, q), z: q, turn, own: { ...own, fixed: true } } })
  const dry = { at: [x + .09 * s, z + .09 * c], turn, half: [.86, .86], y: [y - .6, y + RIM + .1] }
  return { at: [x, z], y, turn, spots, bare: [[x, z, 2.1]], part: part('the big umbrella').emit(umbrellaPart(), aloft([[0, 0, 0]])), shelter: { t: { tend() {} }, who: [{ x, y: y + 1.2, z }], tend(_, now) { const d = Math.hypot(now.guest.x - x, now.guest.z - z), near = d < 26, dark = world.now?.dark; if (d < 3) stands(now.dark, x, z, .04, y, y + RIM); if (dark && (dark.dry === dry || near)) dark.dry = near ? dry : null; return {} } } }
}
