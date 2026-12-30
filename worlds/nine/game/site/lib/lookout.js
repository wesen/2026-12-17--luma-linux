// The house at the end of the long steps. From below it is one black shape with one lit window, and somebody stands in it and looks down. When one arrives, there is nobody any more, only a cushion on the window sill, as people have who watch the street all day.
// Outside, along the white gable, a stair goes up to a room with nothing in it. It is the free place of the Village: whoever stands at that window looks down on the steps by which he has come.
//   lookout()          the house, one surface for every material. Its measures: the middle of the ground floor is 0, 0, 0, and its front looks to +z
//   ROOM               where its floor, its window, its door and its stair are, for whoever lives there (window.js)
//   decksAt, wallsAt   what one can stand on, and what one cannot walk through (island.js)
import { Joinery, lerp } from './joinery.js'
import { quiet } from './ninetynine.js'

// #region measures
// W, D: half of its width and depth. F: the height of the upper floor. E, R: of the walls and of the ridge. All in meters.
const W = 3.6, D = 2.85, F = 2.72, E = 5.2, R = 6.95, OUT = .62, DOWN = .8, slope = (R - E) / D
// The window in the front, [from, to] to the side and in height. The door in the left gable, from the back to the front. The wall at the end of the room. The stair: how far out it lies, how wide it is, where it begins and ends, and the landing in front of the door.
const HOLE = { x: [-.84, .84], y: [F + .74, F + 1.98] }, DOOR = { z: [-2.5, -1.55], high: 1.98 }, END = 1.75, STAIR = { x: -W - .72, wide: 1.1, from: 2.75, to: -1.35, steps: 15 }
export const ROOM = { floor: F, half: [W, D], window: { at: [0, (HOLE.y[0] + HOLE.y[1]) / 2, D], sill: HOLE.y[0], wide: HOLE.x[1] - HOLE.x[0], high: HOLE.y[1] - HOLE.y[0] }, free: [0, F, D - .52], end: END, door: [-W, F, (DOOR.z[0] + DOOR.z[1]) / 2], stair: STAIR, high: R }
// #endregion

// #region house
export function lookout() {
  const h = new Joinery(), front = h.wall([-W, 0, D], [W, 0, D]), left = h.wall([-W, 0, -D], [-W, 0, D]), right = h.wall([W, 0, D], [W, 0, -D]), back = h.wall([W, 0, -D], [-W, 0, -D]), u = x => x + W, low = -.5, [a, b] = HOLE.x, [c, d] = HOLE.y
  // The front is one black shape with a hole in it, and nothing else.
  front.quad('black', 0, low, 2 * W, c).quad('black', 0, d, 2 * W, E).quad('black', 0, c, u(a), d).quad('black', u(b), c, 2 * W, d); back.quad('black', 0, low, 2 * W, E)
  // How thick the wall is, as one sees it in the window.
  const T = .15, z0 = D - T; h.face('black', [[a, c, z0], [a, c, D], [a, d, D], [a, d, z0]], [1, 0, 0]); h.face('black', [[b, c, z0], [b, c, D], [b, d, D], [b, d, z0]], [-1, 0, 0]); h.face('blank', [[a, c, z0], [b, c, z0], [b, c, D], [a, c, D]], [0, 1, 0]); h.face('black', [[a, d, z0], [b, d, z0], [b, d, D], [a, d, D]], [0, -1, 0])
  // Both gables are white, between black beams. In the left one is the door.
  const gable = (w, open) => {
    const [p, q] = open ?? [0, 0], z = v => v + D; w.quad('black', 0, low, 2 * D, .62); if (open) w.quad('blank', 0, .62, 2 * D, F).quad('blank', 0, F, z(p), E).quad('blank', z(q), F, 2 * D, E).quad('blank', z(p), F + DOOR.high, z(q), E); else w.quad('blank', 0, .62, 2 * D, E)
    w.tri('blank', [0, E], [2 * D, E], [D, R]); w.box('black', 0, E - .09, 2 * D, E + .09, 0, .05).box('black', 0, low, .16, E, 0, .05).box('black', 2 * D - .16, low, 2 * D, E, 0, .05); if (open) w.frame('black', z(p), F, z(q), F + DOOR.high, .08, 0, .05)
  }
  gable(left, DOOR.z); gable(right, null)
  // The roof: two black slopes, a ridge, and nothing hangs down from it.
  const L = W + OUT, y = E - slope * DOWN + .16; for (const q of [1, -1]) h.tiles(t => [lerp(-L, L, q > 0 ? t : 1 - t), y, q * (D + DOWN)], t => [lerp(-L, L, q > 0 ? t : 1 - t), R + .1, q * .03], { n: 28, fine: 4, hollow: .10, seed: 6 + q }); h.ridge([-L - .02, R + .06, 0], [L + .02, R + .06, 0], { high: .3, n: 5 }); for (const x of [-L + .06, L - .06]) for (const q of [1, -1]) h.beam('black', [x, y - .12, q * (D + DOWN - .05)], [x, R - .06, .02 * q], .05, .2)
  // The room: white, with three lines on the floor and two in the wall at its end. Around the window it is black, so that one goes there.
  const i = .06, X0 = -W + i, Z0 = -D + i, Z1 = D - T, top = E - .06, inside = (p, q) => h.wall(p, q), face = (kind, P, n) => h.face(kind, P, n); face('blank', [[X0, F, Z0], [END, F, Z0], [END, F, Z1], [X0, F, Z1]], [0, 1, 0]); face('bone', [[X0, top, Z0], [END, top, Z0], [END, top, Z1], [X0, top, Z1]], [0, -1, 0])
  const w1 = inside([END, 0, Z1], [X0, 0, Z1]), v = x => END - x; w1.quad('black', 0, F, v(X0), c).quad('black', 0, d, v(X0), top).quad('black', 0, c, v(b), d).quad('black', v(a), c, v(X0), d); inside([X0, 0, Z0], [END, 0, Z0]).quad('blank', 0, F, END - X0, top)
  const w2 = inside([X0, 0, Z1], [X0, 0, Z0]), s = z => Z1 - z; w2.quad('blank', 0, F, s(DOOR.z[1]), top).quad('blank', s(DOOR.z[0]), F, s(Z0), top).quad('blank', s(DOOR.z[1]), F + DOOR.high, s(DOOR.z[0]), top).frame('black', s(DOOR.z[1]), F, s(DOOR.z[0]), F + DOOR.high, .07, 0, .03); for (const [z, n] of [[DOOR.z[0], 1], [DOOR.z[1], -1]]) face('black', [[-W, F, z], [X0, F, z], [X0, F + DOOR.high, z], [-W, F + DOOR.high, z]], [0, 0, n])
  const w3 = inside([END, 0, Z0], [END, 0, Z1]), long = Z1 - Z0; w3.quad('blank', 0, F, long, top).box('black', long / 2 - .012, F, long / 2 + .012, F + 2, 0, .012).box('black', 0, F + 1.98, long, F + 2.05, 0, .02); for (const k of [-.24, .24]) h.lathe('black', w3.P(long / 2 + k, F + .92, .004), [-1, 0, 0], [[0, .034], [.004, 0]], 14)
  for (const x of [-1.78, 0]) h.box('black', [x - .018, F, Z0], [x + .018, F + .006, Z1]); h.box('black', [X0, F, -.02], [END, F + .006, .016])
  // The stair along the gable, black on white, and the landing in front of the door.
  const { x, wide, from, to, steps } = STAIR, x0 = x - wide / 2, x1 = x + wide / 2; for (let k = 0; k < steps; k++) { const t = (k + 1) / steps, z = lerp(from, to, (k + .5) / steps), e = (from - to) / steps * .62; h.box('black', [x0, F * t - .055, z - e], [x1, F * t, z + e]) }
  for (const q of [x0 + .05, x1 - .05]) h.beam('black', [q, -.1, from + .12], [q, F - .12, to], .07, .2, [0, 1, 0]); h.box('black', [x0, F - .07, -D + .1], [x1 + .14, F, to + .02]); for (const [px, pz] of [[x0 + .08, -D + .18], [x0 + .08, to - .08]]) h.box('black', [px - .06, low, pz - .06], [px + .06, F, pz + .06])
  h.box('black', [x0 + .02, F, -D + .1], [x0 + .07, F + .86, -D + .15]).box('black', [x0 + .02, F, to - .05], [x0 + .07, F + .86, to]).box('black', [x0 + .02, F + .82, -D + .1], [x0 + .07, F + .87, to]); h.beam('black', [x0 + .045, F + .845, to], [x0 + .045, .92, from], .05, .05); h.box('black', [x0 + .02, -.1, from - .03], [x0 + .07, .95, from + .02])
  // The cushion on the sill, white with a black seam, and with two dents in it.
  const n = 26, m = 7, half = [.50, .19], P = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, k) => { const p = k / n * 2 - 1, q = j / m * 2 - 1, edge = (1 - Math.abs(p) ** 7) * (1 - Math.abs(q) ** 5), dent = Math.exp(-(((p - .42) / .2) ** 2) - (q / .7) ** 2) + Math.exp(-(((p + .40) / .2) ** 2) - (q / .7) ** 2); return [half[0] * p, c + .03 + .125 * edge ** .5 - .055 * dent * edge, D - .05 + half[1] * q] })); for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) h.face('blank', [P[j][k], P[j][k + 1], P[j + 1][k + 1], P[j + 1][k]], [0, 1, 0])
  for (const [q, s_] of [[-1, D - .05 - half[1]], [1, D - .05 + half[1]]]) h.box('blank', [-half[0], c, Math.min(s_, s_ - .02 * q)], [half[0], c + .035, Math.max(s_, s_ - .02 * q)]); h.box('black', [-half[0] - .006, c + .026, D - .05 - half[1] - .006], [half[0] + .006, c + .038, D - .05 + half[1] + .006])
  return quiet(h.made('lookout'))
}
// The light behind the window. It has only a front, so whoever stands in the room does not see it. From below it is all that one sees through the window.
export function glow() { const h = new Joinery(), z = D - 1.3, [p, q] = [-2.6, 1.7]; h.face('gold', [[p, F + .2, z], [q, F + .2, z], [q, E - .08, z], [p, E - .08, z]], [0, 0, 1]); h.face('gold', [[p, E - .08, z], [q, E - .08, z], [q, E - .08, D - .16], [p, E - .08, D - .16]], [0, -1, 0]); return h.made('light') }
// #endregion

// #region feet
// stand: { at: [x, y, z], turn: in radians }. From the measures of the house to those of the world.
export const toWorld = ({ at: [X, Y, Z], turn }) => { const s = Math.sin(turn), c = Math.cos(turn); return ([x, y, z]) => [X + x * c + z * s, Y + y, Z + z * c - x * s] }
export const decksAt = stand => { const to = toWorld(stand), { x, wide, from, to: end } = STAIR, deck = (a, b, w) => ({ from: to(a), to: to(b), wide: w, on: 'wood', how: 'boards' }); return [deck([x, 0, from + .3], [x, F, end], wide), deck([x, F, end + .1], [x, F, -D + .1], wide + .1), deck([x, F, ROOM.door[2]], [-W + .5, F, ROOM.door[2]], DOOR.z[1] - DOOR.z[0]), deck([(END - W) / 2, F, -D + .1], [(END - W) / 2, F, D - .2], END + W - .1)] }
// Walls as a row of round posts, close together: [x, z, radius, from which height, to which height].
export function wallsAt(stand) {
  const to = toWorld(stand), out = [], put = (x, z, r, y0, y1) => { const [a, y, b] = to([x, 0, z]); out.push([a, b, r, y + y0, y + y1]) }, row = ([x0, z0], [x1, z1], y0, y1, r = .3) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (1.3 * r))); for (let i = 0; i <= n; i++) put(lerp(x0, x1, i / n), lerp(z0, z1, i / n), r, y0, y1) }
  const g = F - .75, r = .3; row([-W + r, D - r], [W - r, D - r], -2, g); row([W - r, D - r], [W - r, -D + r], -2, g); row([W - r, -D + r], [-W + r, -D + r], -2, g); row([-W + r, -D + r], [-W + r, D - r], -2, g)          // below
  const t = F + 2.4, e = .22, y = F - .3; row([-W, D], [END, D], y, t, e); row([END + .1, D], [END + .1, -D], y, t, e); row([END, -D], [-W, -D], y, t, e); row([-W, DOOR.z[1] + .2], [-W, D], y, t, e)          // the room, with its door open
  return out
}
// #endregion
