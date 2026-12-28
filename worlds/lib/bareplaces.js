// Bare places that are ready: a valley with a walk, and a room. They speak only of roles (bare.js), so any kit can play in them.
import { field, points, aloft, ease, noise, live } from './core.js'
import { walk, valley as opened, going } from './ways.js'
import { distanceTo } from './sites.js'
import { onLand } from './habits.js'
import { bare } from './bare.js'

// #region valley
// The valley. One comes in at the south, goes around a pond, over a bridge, up through a gate, and at the end stands something that one has seen from the first step. 120 meters.
const WAY = [[-2.5, 60], [1, 49], [9.5, 39], [12, 28], [6.5, 17.5], [-1.5, 9.5], [-6.5, 0], [-5.5, -11], [0, -22], [3, -33], [.5, -44]]
const BROOK = [[17, -40], [15, -26], [11.5, -12], [7, 1], [1, 8.5], [-6, 14], [-14, 20]]
// How wide the floor of the valley is on both sides of its middle: narrow where one comes in, wide at the pond, narrow at the gate, and a round place at the end.
const broad = z => 8 + 17 * ease(54, 40, z) - 15 * ease(8, -5, z) + 13 * ease(-14, -30, z) - 5 * ease(-44, -58, z)
// Its walls are steps, like a model that somebody has cut out of thick card: three quarters of each step are level.
const stepped = (y, high) => { const k = y / high, i = Math.floor(k); return high * (i + ease(.76, .98, k - i)) }
const land = way => {
  const brook = distanceTo(BROOK)
  const rough = field(({ at: { x, z } }) => {
    const floor = 1 + 3.6 * ease(40, 57, z) + 2.6 * ease(5, -9, z) - 1.2 * ease(-14, -25, z) + 3.8 * ease(-36, -48, z)
    const middle = 1 + 3.5 * Math.sin(z / 17), left = x < middle, out = Math.abs(x - middle) - broad(z) + 7 * (noise(x / 13 + 3, z / 13) - .5) + 2 * (noise(x / 4, z / 4 + 7) - .5)
    const wall = stepped(left ? 19.5 * ease(-2, 31, Math.max(out, -54 - z)) : 13.5 * ease(-2, 33, Math.max(out, -54 - z)), left ? 3.9 : 3.3)
    return floor + wall + .7 * (noise(x / 7, z / 7) - .5) - 2.9 * ease(1, .7, Math.hypot((x + 14) / 13, (z - 27) / 11))
  })
  return opened(rough, way, { wide: 1.7, soft: 3 }).minus(({ at: { x, z } }) => 2.1 * ease(3.1, 1, brook.at(x, z)))
}
// Somebody shy: self.out is 1 while it is quiet, and goes down to 0 as soon as the guest, or the finger of the reader, is nearer than seven meters. What one sees of that is up to the kit.
const quiet = ({ self, near, pointer, dt }) => {
  const guest = near('guest', 9)[0]?.far ?? 9, hand = pointer.on ? Math.hypot(pointer.at.x - self.at.x, pointer.at.z - self.at.z) : 9, goal = Math.min(guest, hand) > 7 ? 1 : 0
  self.out += (goal - self.out) * (1 - Math.exp(-dt * (goal ? .5 : 5)))
}
const made = new Map()
bare.valley = ({ seed = 7 } = {}) => {
  if (made.has(seed)) return made.get(seed)
  const way = walk(WAY, { speed: 1.5 }), ground = land(way)
  const place = bare('Valley').ground(ground).walk(way).water(0).seed(seed)
    .views({
      start: { from: [-4.6, 10.2, 72], look: [.2, 4.2, 0], lens: 42 },
      pond: { from: [9.8, 3.2, 35.5], look: [-15, 2, 17], lens: 48 },
      seat: { from: [16.9, 2.5, 31.4], look: [11.2, 1.75, 25], lens: 54 },
      gate: { from: [-7, 4.2, 6], look: [-3, 8.5, -30], lens: 52 },
      end: { from: [6, 5.2, -22], look: [0, 9, -48], lens: 56 },
      above: { from: [46, 50, 58], look: [-2, -2, -3], lens: 43, free: false, air: .3 },
    })
    .asks('landmark', points([[.5, -55, 0]]))
    .asks('giant', aloft([[15, 20, 0, -150]]), { follow: live(({ t }) => [5 * Math.sin(t / 37), .8 * Math.sin(t / 7), 9 * Math.sin(t / 23)]) })
    .asks('gate', points([[-5.9, -9.5, 8]]))
    .asks('bridge', points([[-1.6, 9.6, 39]]))
    .asks('dwelling', points([[-27, 18, 112], [-24.5, 33.5, 100], [20, 12, -80]]))
    .asks('lamp', points([[6.6, 42.5, 40], [12.8, 31, -80], [8.9, 19.5, -120], [2.4, 11.6, -140], [-9.4, 2.4, 90], [-9.2, -4.6, 90], [-2.8, -4.2, -90], [2.2, -23, -90], [4.6, -36, -90]]))
    .asks('seat', points([[13.3, 26.4, -82], [-3.6, -36, 70]]))
    .asks('trace', points([[12.7, 27.9, -60], [-9.6, 5.4, 60], [2.4, -46.5, 0], [-4.6, 49, 20]]))
    .asks('step', points([[4.6, 24, 0], [2.6, 24.4, 20], [.7, 23.8, 50], [-1.3, 24.1, 10], [-3.4, 24.6, 80]]))
    .asks('rock', points([[-8.6, 51.5, 20], [7, 52.5, 200], [15.6, 33, 90], [4.6, 4.4, 30], [-12.6, 6.4, 0], [6.4, -17, 120], [-7.5, -22, 60], [9.6, -33, 200], [-8.8, -41, 10]]))
    .asks('swarm', points([[-12, 25], [-6, -8.4], [2, -44]]))
    .asks('shy', points([[-4.2, 39, 120], [15.5, 22, -90], [5.4, -26, -90], [-5, -30, 90], [6.4, -42, -110]]), { state: { out: 1 }, act: [quiet] })
    .asks('guest', points([[-1.9, 57.5, 172]]), { act: [going(way, { again: 10 })], keep: [onLand()] })
    .free([-7, 41, 8], [-4, 52, 4])
    // Thick along the walls, on their steps and at the water, and open around the way: what is calm shows what is not.
    .fills('tree', { apart: 6.2, dense: ({ way, water, wall, high }) => way < 5 || water < 3 ? 0 : high > 5 ? .75 : wall < 6 ? .5 : .06, size: [.75, 1.3] })
    .fills('rock', { apart: 8, dense: ({ wall }) => wall < 3 ? .5 : .05, size: [.6, 1.3] })
    .fills('bush', { apart: 2.3, dense: ({ water, wall, trunk }) => water < 1.6 ? .7 : wall < 3 ? .75 : trunk < 3 ? .5 : .08 })
    .fills('herb', { apart: 1.3, dense: ({ water, wall, way }) => water < 2 ? .7 : wall < 4 ? .5 : way < 7 ? .3 : .12, patches: 6, share: .5 })
    .fills('cover', { apart: .75, dense: ({ way }) => way < 9 ? .75 : .45, patches: 5, share: .55 })
  made.set(seed, place); return place
}
// #endregion

// #region room
// A room in which somebody lives. It has a wall behind, one at each side, a door at the right and a window at the left, and towards us it is open. What stands where, nobody says: that is up to the habits of the kit.
bare.room = ({ seed = 3 } = {}) => bare('Room').seed(seed).inside({ wide: 7.2, deep: 5.4, door: [3.6, .7], window: [-3.6, -.4] })
  .views({ front: { from: [.6, 3.5, 10.4], look: [0, .95, -.3], lens: 34 }, door: { from: [3.1, 1.5, 2.2], look: [-1.6, .6, -1.2], lens: 62 }, above: { from: [.1, 10.5, 4.6], look: [0, 0, -.1], lens: 38 } })
  .asks('room', points([[0, 0]])).asks('bed', 1).asks('table', 1).asks('chest', 3).asks('seat', 4).asks('lamp', 2).asks('cup', 7).asks('trace', 3)
// #endregion
