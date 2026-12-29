// 6. The Red Gates: a hill between the gorge and the Heap. Two hundred gates stand over the way, one close behind the other, and each is a little lower than the one before it. At their end are doors of paper, twelve meters high, with light behind them.
// It has a place of its own and is measured in the coordinates of the world.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { gatePosts } from '../footways.js'
import { queueIn, solidLine } from '../queue.js'

// The way under the gates, from the river up to the doors: [x, z, y]. The gates stand over its first points (gates). The last thirty meters of them are straight, and at their end one sees people who wait. every: from one gate to the next. high: the first one and the last one.
export const GATES = { line: [[-10, -110, 1.6], [-24, -108.5, 2.5], [-43, -105, 4.3], [-57, -97.5, 6.1], [-63, -88, 7.3], [-60.5, -80.5, 8.2], [-53, -78, 9.3], [-25.6, -78, 12.43], [-24, -77.2, 12.63], [-22, -75.3, 12.89], [-18.5, -74.7, 13.33], [-10.5, -74.7, 14.34], [-2, -77, 14.4]], gates: 8, every: .66, high: [4.2, 2.9], wide: 2.6 }
// There the line begins (queue.js): where its first gate stands, how many there are, how much smaller each is than the one before it, and how far it is from the first one to the second. It runs to the east, and the ground rises by as much as the people get smaller. The way itself leads past it.
export const LINE = { from: [-23.2, -78], n: 26, shrinks: .9, every: 1.4, high: 2.9 }
// Places in it, on any night. at(p): under gate number p. beside(p, side, on): so many meters to the left of it, for whoever looks along the line, and so many farther on. high(x, z): how high the ground is.
export function layOf(place, high) {
  const [ax, az] = place?.here ? place.here(...LINE.from) : LINE.from, [bx, bz] = place?.here ? place.here(LINE.from[0] + 10, LINE.from[1]) : [LINE.from[0] + 10, LINE.from[1]], dx = (bx - ax) / 10, dz = (bz - az) / 10, all = LINE.every / (1 - LINE.shrinks)
  const spot = (l, side, size) => { const x = ax + dx * l + dz * side, z = az + dz * l - dx * side; return { x, y: high(x, z), z, size } }
  return { turn: Math.atan2(dx, dz), at: (p, side = 0) => { const s = LINE.shrinks ** p; return spot(all * (1 - s), side * s, s) }, beside: (p, side, on = 0) => { const s = LINE.shrinks ** p; return spot(all * (1 - s) + on, side, s) } }
}
// The same way on any other night, wherever this district lies then. And the way through it for whoever only knows its measures: [u, v] from its middle.
export const gatesOf = place => place?.here ? GATES.line.map(([x, z, y]) => [...place.here(x, z), y]) : GATES.line
const inside = (x, z) => [-14 - x, -91 - z]
// The level place in front of the doors, from corner to corner, and the plane in which the doors stand. They look to the west, down the way of the gates.
export const COURT = { box: [-10, -90, 20, -60], y: 14.4 }, DOORS = { x: 8, z: [-89, -67], high: 12 }
export const hollow = {
  key: 'hollow', title: called('hollow', 'districts').name, radius: 30, middle: [-14, -91],
  says: called('hollow', 'districts').told,
  shape: 'red gates, and at the end of them paper with a light behind it', palette: living(), night: 'Ninety-Nine', paint: ['#d8231a', '#ffffff'],
  ground: ground('slabs', 'mat', { share: .4, size: 6 }), rock: .3, shore: 6, wild: .2,
  grows: [], lives: [],
  wonders: [{ key: 'paperdoors', ...SAYS.paperdoors, world: [DOORS.x, -78], turn: 270, high: DOORS.high, near: 26, room: 0, keep: 0, chapter: 10 }],
  views: [{ key: 'gates', title: 'Each is a little lower', from: { world: [-55, -78.2] }, look: { world: [8, 17.5, -78] }, of: 'paperdoors', lens: 58, one: { world: [-49, -78], up: 2.4, r: 2.2, says: 'the last gate through which one goes upright' }, shape: 'white paper, twelve meters high, at the end of a red tunnel', frame: 'the first gate, cut off by the edge of the picture', calm: { world: [-40, -78] } }],
  // Past the doors, and down behind them. The way under the gates itself is laid exactly (trails.js).
  route: [...GATES.line.map(([x, z]) => inside(x, z)), inside(-1.4, -70), inside(-8, -60)],
  // Nothing stands before the doors.
  glades: [[...inside(-3, -78), 11], [...inside(-17, -77), 9]],
  // On other nights ways keep away from the hall behind the doors, and from the line: nobody walks through people who wait. [u, v, how far].
  posts: () => [...[-5, -13, -21].map(v => [-26, v, 8.6]), ...[9, 6.5, 4, 1.5, -1, -3.5].map(u => [u, -13, 2.6])],
  measure(x, z) { return Math.max(-66 - x, x - 24, -112 - z, z + 58) },
  rhythm: [.9],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Red Gates'),
  stands: [],
  // Whoever waits there.
  moves: queueIn,
  // The posts of the gates (footways.js).
  solid: (place, world) => [...gatePosts(world), ...solidLine(place)],
  // A ridge that goes gently down to the west, and steeply to the river.
  land() { const [x0, z0, , z1] = COURT.box; return (x, z) => Math.max(3, COURT.y - .126 * Math.max(0, x0 - x) - .55 * Math.max(0, z0 - z) - .12 * Math.max(0, z - z1)) },
  // In front of the doors it is level, whoever its neighbors are.
  raise() { const [x0, z0, x1, z1] = COURT.box; return (x, z) => COURT.y - .8 * Math.max(0, x0 - x, z0 - z, x - x1, z - z1) },
  carve() { const [x0, z0, x1, z1] = COURT.box; return (x, z) => { const d = Math.max(x0 - x, z0 - z, x - x1, z - z1); return d > 20 ? 999 : COURT.y + 1.3 * Math.max(0, d) } },
}
