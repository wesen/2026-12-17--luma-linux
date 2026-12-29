// The waiting room of the Last Stop, without anybody in it, and the sign of the station. Whoever sits there is in waiting.js.
//   waitingRoom()     the room. Its floor is at height 0, x goes along the platform and z toward the train, both from the middle of the board on which they sit. ROOM: its measures
//   lastStop()        the sign
import { Joinery } from './joinery.js'
import { letter } from './lettering.js'

// at: the middle of the board on which they sit. The room stands with its open side at the edge of the platform, and its floor is as high as that.
// wide: half of it. back: where the wall is. front: where the platform begins. every: from one place on the board to the next. free: the number of the free one.
export const ROOM = { at: [10, -6.35], wide: 2.60, back: -1.04, front: .95, high: 2.52, seat: .44, every: .62, places: 7, free: 3 }
export const placeAt = i => (i - (ROOM.places - 1) / 2) * ROOM.every
// A line, as thick as a finger. Everything here is white, and only its edges are drawn.
const line = (h, a, b, w = .015) => h.beam('black', a, b, w)
const roomWork = () => {
  const h = new Joinery(), { wide: W, back: B, front: F, high: H, seat: S } = ROOM, T = .07, side = F - .22, low = -1.7
  // What it stands on, and the two edges of its floor.
  h.box('bone', [-W - T, low, B - T], [W + T, -.004, F], 'd'); h.face('bone', [[-W - T, 0, B - T], [W + T, 0, B - T], [W + T, 0, F], [-W - T, 0, F]], [0, 1, 0]); line(h, [-W - T, 0, F], [W + T, 0, F]); for (const q of [-1, 1]) line(h, [q * (W + T), 0, side], [q * (W + T), 0, F])
  // Three walls.
  h.box('bone', [-W - T, 0, B - T], [W + T, H, B]); for (const q of [-1, 1]) h.box('bone', [q > 0 ? W : -W - T, 0, B - T], [q > 0 ? W + T : -W, H, side])
  // Where they meet, inside.
  for (const q of [-1, 1]) { line(h, [q * W, 0, B], [q * W, H, B], .012); line(h, [q * W, 0, B], [q * W, 0, side], .012); line(h, [q * W, H, B], [q * W, H, side], .012) } line(h, [-W, 0, B], [W, 0, B], .012); line(h, [-W, H, B], [W, H, B], .012)
  // Outside, and in front.
  for (const q of [-1, 1]) { line(h, [q * (W + T), low, B - T], [q * (W + T), H, B - T]); line(h, [q * (W + T), 0, side], [q * (W + T), H, side]); line(h, [q * W, 0, side], [q * W, H, side]); line(h, [q * W, 0, side], [q * (W + T), 0, side]) }
  // The roof is a sheet of tin. In front it has a strip of white, and there it says what this is.
  const L = W + .34, b = B - .30, f = F + .26, y = H + .02, strip = .30; h.box('bone', [-L, y, b], [L, y + .05, f]); for (const v of [y, y + .05]) { line(h, [-L, v, b], [L, v, b]); for (const q of [-1, 1]) line(h, [q * L, v, b], [q * L, v, f]) }
  h.box('bone', [-L, y - .02, f - .03], [L, y + strip, f]); for (const v of [y - .02, y + strip]) { line(h, [-L, v, f], [L, v, f]); line(h, [-L, v, f - .03], [L, v, f - .03]) } for (const q of [-1, 1]) line(h, [q * L, y - .02, f], [q * L, y + strip, f]); letter(h, 'black', '待合室', { at: [0, y + .14, f + .004], high: .20, gap: 9 })
  // One board from wall to wall, on thin legs, so that one sees what they have put under it.
  const z0 = -.14, z1 = .26, a = W - .06; h.box('bone', [-a, S - .04, z0], [a, S, z1]); for (const z of [z0, z1]) for (const v of [S - .04, S]) line(h, [-a, v, z], [a, v, z], .012); for (const q of [-1, 1]) for (const z of [z0, z1]) line(h, [q * a, S - .04, z], [q * a, S, z], .012); for (const x of [-2.36, -.93, .93, 2.36]) for (const z of [z0 + .05, z1 - .05]) line(h, [x, 0, z], [x, S - .04, z], .024)
  // An umbrella, a parcel with a string around it, a basket, a stick. Each lies under whoever owns it, and under the free place there is nothing.
  const lies = x => placeAt(x); h.pipe('black', [[lies(0) - .22, .045, .10], [lies(0) + .20, .045, .02]], .034, 8); h.pipe('black', [[lies(0) + .20, .045, .02], [lies(0) + .34, .045, -.01], [lies(0) + .37, .085, -.015], [lies(0) + .34, .12, -.01]], .011, 6)
  boxed(h, [lies(1) + .02, 0, .0], [.26, .20, .22], k => { line(k, [-.13, .201, 0], [.13, .201, 0], .007); line(k, [0, .201, -.11], [0, .201, .11], .007); line(k, [0, 0, .111], [0, .20, .111], .007); line(k, [-.13, .10, .111], [.13, .10, .111], .007) })
  boxed(h, [lies(4) + .04, 0, .02], [.30, .17, .22], k => { k.pipe('black', [[-.13, .17, 0], [-.10, .29, 0], [.10, .29, 0], [.13, .17, 0]], .008, 6); for (const v of [.057, .113]) line(k, [-.15, v, .111], [.15, v, .111], .005) })
  h.pipe('black', [[lies(5) - .30, .03, .12], [lies(5) + .38, .03, .02]], .012, 6); h.pipe('black', [[lies(5) + .38, .03, .02], [lies(5) + .43, .055, .01], [lies(5) + .40, .10, .015], [lies(5) + .34, .10, .025]], .012, 6); return h
}
// Something white with four corners and its edges drawn.
const boxed = (h, at, [w, y, d], more) => h.at({ at }, k => { const a = w / 2, b = d / 2; k.box('bone', [-a, 0, -b], [a, y, b]); for (const v of [.004, y]) { for (const z of [-b, b]) line(k, [-a, v, z], [a, v, z], .009); for (const x of [-a, a]) line(k, [x, v, -b], [x, v, b], .009) } for (const x of [-a, a]) for (const z of [-b, b]) line(k, [x, 0, z], [x, y, z], .009); more?.(k) })
let room = null; export const waitingRoom = () => room ??= roomWork().made('waiting room')
// The sign of the station, black on white, on two thin legs. It says: the last stop.
const signWork = () => { const h = new Joinery(), a = .86, y0 = 1.42, y1 = 2.16; h.box('bone', [-a, y0, -.02], [a, y1, .02]); for (const z of [-.02, .02]) { for (const v of [y0, y1]) line(h, [-a, v, z], [a, v, z]); for (const x of [-a, a]) line(h, [x, y0, z], [x, y1, z]) } for (const x of [-.62, .62]) line(h, [x, 0, 0], [x, y0, 0], .034); letter(h, 'black', '終点', { at: [0, y0 + .46, .026], high: .34, gap: 6 }); letter(h, 'black', 'LAST STOP', { at: [0, y0 + .14, .026], high: .085, gap: 3 }); return h }
let sign = null; export const lastStop = () => sign ??= signWork().made('sign of the last stop')
