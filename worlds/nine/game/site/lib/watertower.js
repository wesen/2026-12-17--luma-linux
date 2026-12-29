// The Water Tower of the Stacks. It has been dry for a long time. Its shaft is hollow, with a stair inside, a door at its foot and narrow windows, and behind them there is light. The stair ends in the funnel in which the water was caught, above all other roofs.
//   show(watertower())          it stands at height 0. DOOR: in this direction one goes in, in degrees from +z towards +x
import { asks, part, aloft, random } from './core.js'
import { Heap, here } from './heap.js'
import { mood } from './dark.js'
import { TAU } from './earth.js'

// inner: how wide the shaft is inside. roof: the floor of the funnel, from the hole in its middle to its rim, as [how far out, how high]: this is where one walks (trails.js puts the stair there).
export const TOWER = { inner: 2.76, outer: 3.1, roof: [[2.8, 20.35], [5.6, 21.8], [6.5, 21.8]], door: 5, rim: 23 }
const at = (r, a, y) => [r * Math.sin(a / 360 * TAU), y, r * Math.cos(a / 360 * TAU)]
// The narrow windows: [direction, from, to].
const SLITS = [[-62, 4.6, 7.2], [40, 7.4, 10], [120, 10.2, 12.8], [205, 5.9, 8.5], [285, 11.5, 14.1], [-15, 12.6, 15.2], [160, 2.9, 5]]

// #region tower
export const watertower = asks('watertower', { seed: 1 }, ({ seed }) => {
  const h = new Heap(), glass = new Heap(), rng = random('watertower' + seed), { inner, outer, door, roof, rim } = TOWER, gap = 15, UP = [0, 1, 0], O = [0, 0, 0]
  // The shaft, in rings of concrete as high as a storey, each a finger wider at its foot. Below, there is room for a door.
  const lathe = (kind, y, profile, sides = 28, from = 0, arc = 360) => h.lathe(kind, [0, y, 0], UP, profile, sides, { from, arc })
  // A lathe counts its angles from +x, so for a gap around the door it begins 90 degrees farther.
  const open = (kind, profile, sides) => { const a = 90 - door + gap; lathe(kind, 0, profile, sides, a, 360 - 2 * gap) }
  open('stone', [[-.6, outer + .55], [.35, outer + .55], [.35, outer + .16], [2.62, outer + .1]], 26); lathe('stone', 2.62, [[0, inner], [0, outer + .1], [.6, outer + .08]])
  for (let y = 3.2; y < 15.9; y += 3.2) lathe('stone', y, [[0, outer + .1], [.14, outer + .1], [.14, outer], [3.2, outer]])
  open('dark', [[2.62, inner], [0, inner]], 26); lathe('dark', 2.62, [[17.8, inner], [0, inner]])          // the wall inside looks to the middle
  // The door: two posts, a lintel with a number, and a leaf that somebody has taken off its hinges and leaned against the wall.
  for (const s of [-1, 1]) h.beam('steel', at(outer + .05, door + s * (gap + .6), 0), at(outer + .05, door + s * (gap + .6), 2.75), .2, .5, at(1, door, 0)); h.beam('steel', at(outer + .05, door - gap - 1, 2.72), at(outer + .05, door + gap + 1, 2.72), .5, .24); h.at({ turn: door }, h => h.digits('print', 'H2O', [0, 2.95, outer + .13], [1, 0, 0], UP, .5, true))
  h.at({ at: at(outer + .34, door + 34, 0), turn: door + 34, tilt: -7 }, h => { h.box('plate', [-.62, 0, -.03], [.62, 2.5, .03]); h.box('worn', [.42, 1.1, .03], [.5, 1.24, .1]) })
  // Windows as wide as a hand. Behind them the stair is lit, and nobody has ever switched it off.
  for (const [a, y0, y1] of SLITS) h.at({ turn: a }, h => { const z = outer + .02; h.box('steel', [-.26, y0 - .1, z - .1], [-.14, y1 + .1, z + .1]); h.box('steel', [.14, y0 - .1, z - .1], [.26, y1 + .1, z + .1]); h.box('steel', [-.3, y1, z - .1], [.3, y1 + .14, z + .14]); h.box('stone', [-.34, y0 - .16, z - .1], [.34, y0, z + .18]); glass.at({ turn: a }, g => g.quad('print', [-.14, y0, z + .02], [.14, y0, z + .02], [.14, y1, z + .02], [-.14, y1, z + .02])) })
  // The tank: a cone, a wall of plates with bands around it, and the funnel on top. Around its rim goes a parapet as high as a belt.
  lathe('plate', 15.4, [[0, outer], [3.3, roof[2][0] - .1]], 32); lathe('plate', 18.7, [[0, roof[2][0]], [rim - 18.7, roof[2][0]]], 32); for (const y of [18.8, 20.4, 22.6]) lathe('steel', y, [[0, roof[2][0]], [0, roof[2][0] + .1], [.18, roof[2][0] + .1], [.18, roof[2][0]]], 32)
  lathe('steel', rim - .1, [[0, roof[2][0] + .12], [.12, roof[2][0] + .12], [.12, roof[2][0] - .22], [0, roof[2][0] - .22]], 32); lathe('dark', 0, [[rim - .1, roof[2][0] - .12], [roof[2][1], roof[2][0] - .12]], 32); lathe('worn', 0, [[roof[2][1], roof[2][0]], [roof[1][1], roof[1][0]], [roof[0][1], roof[0][0]]], 32); lathe('steel', roof[0][1] - .5, [[.56, inner + .02], [.56, inner + .2], [.5, inner + .24]], 28)
  for (let i = 0; i < 16; i++) { const a = i * 22.5 + 4; h.beam('steel', at(roof[2][0] + .06, a, 18.8), at(roof[2][0] + .06, a, rim), .09, .05, at(1, a, 0)); if (i % 2) h.beam('steel', at(outer + .02, a, 13.4), at(roof[2][0] - .3, a, 18.72), .2, .14, at(1, a, 0)) } lathe('steel', 13.2, [[0, outer], [0, outer + .16], [.3, outer + .16], [.3, outer]])
  // Pipes that go down one side and leave towards the roofs, a gauge with a float that has stopped at the lowest mark, and a ladder that ends too high.
  for (const [k, r] of [[0, .17], [7, .11], [12.5, .11]]) { const a = 238 + k; h.pipe('dark', [at(outer + 1.7, a, 19.2), at(outer + 1.1, a, 16.6), at(outer + .3, a, 14.6), at(outer + .28, a, .5), at(outer + .9, a, .22), at(outer + 3.4 + k * .1, a, .22)], r, 8); for (let y = 1.6; y < 14; y += 2.4) h.at({ turn: a }, h => h.box('steel', [-.24, y, outer - .05], [.24, y + .1, outer + .5])) }
  h.at({ turn: 96 }, h => { const z = roof[2][0] + .1; h.box('pale', [-.3, 19, z], [.3, 22.4, z + .05]); for (let i = 0; i < 12; i++) h.box('black', [i % 3 ? .02 : -.16, 19.2 + .27 * i, z + .05], [.26, 19.24 + .27 * i, z + .06]); h.pipe('worn', [[-.2, 22.6, z + .2], [-.2, 19.4, z + .2]], .012, 3); h.lathe('print', [-.2, 19.3, z + .2], [0, 1, 0], [[0, .02], [.06, .1], [.16, .1], [.2, .02]], 8) })
  h.at({ turn: 330 }, h => { for (const x of [-.24, .24]) h.beam('steel', [x, 5.4, outer + .22], [x, 15, outer + .22], .05, .03); for (let y = 5.6; y < 15; y += .34) h.beam('worn', [-.24, y, outer + .22], [.24, y, outer + .22], .026); for (let y = 6; y < 15; y += 2.2) h.box('steel', [-.28, y, outer - .05], [.28, y + .06, outer + .24]) })
  // A rod with a small light on the rim, and next to it two chairs. From here one sees over all roofs.
  h.pipe('steel', [at(roof[2][0] - .2, 150, 21.8), at(roof[2][0] - .2, 150, 27.4)], .04, 5); h.lathe('dark', at(roof[2][0] - .2, 150, 27.4), UP, [[0, .05], [0, .1], [.05, .1], [.05, .05]], 8); glass.lathe('print', at(roof[2][0] - .2, 150, 27.45), UP, [[0, .07], [.18, .08], [.2, 0]], 8)
  for (const a of [196, 214]) h.at({ at: at(5.95, a, roof[2][1]), turn: a + rng(-14, 14) }, h => { for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) h.beam('wood', [x, 0, z], [x, z < 0 ? .9 : .44, z], .035); h.box('wood', [-.21, .42, -.21], [.21, .46, .21]); h.box('wood', [-.2, .66, -.2], [.2, .86, -.17]) })
  void O; return part('watertower').emit(h.made('tower', { plate: { grain: 1.6 } }), here).emit(glass.made('slits', { print: { tint: 'light', shade: 'light', glow: mood.lamp(.9), tone: 'white' } }), here)
})
// By how many degrees has it been turned? Its door is where the stair inside of it begins. p: the first point of that stair.
export const doorTurn = p => { const turn = Math.atan2(p.x - p.mid[0], p.z - p.mid[1]) * 360 / TAU - TOWER.door; return Math.abs(turn) < .5 ? 0 : turn }
// The floor of the funnel, for whoever walks: 12 strips from the hole to the rim.
export const roofOf = ([x, y, z], turn = 0) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + turn / 360 * TAU, c = Math.sin(a), d = Math.cos(a); return TOWER.roof.slice(1).map(([r, h], k) => { const [q, g] = TOWER.roof[k]; return { from: [x + q * c, y + g, z + q * d], to: [x + r * c, y + h, z + r * d], wide: 1.05 * TAU * r / 12, on: 'wood', how: 'boards' } }) }).flat()
// #endregion
void aloft
