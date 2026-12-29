// 1. The Last Stop: a railway halt between flooded fields. The last train of the night stands there for a minute, with light in all its windows, and goes without anybody.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { floorOf, solidRoom, waitingIn } from '../waiting.js'
import { ROOM } from '../waitroom.js'
import { axisOf } from '../valley.js'
import { lerp, soft } from '../earth.js'

// On night 1 u is east and v is south, both from [2, 168]. The platform lies on the side of the valley, the rails behind it, and behind the rails the slope.
export const PLATFORM = { from: [-22, -5.4], to: [28, -1], y: 3.7, ramp: 6 }
const YARD = 2.4, FIELDS = .5
// The edge of the platform is of boards, and reaches as far as the train (lasttrain.js): a floor for feet, in the measures of the train, along it and across.
// The floor of the waiting room (waiting.js) is a second one.
const from = w => { const t = (w.turn ?? 0) / 57.29578, s = Math.sin(t), c = Math.cos(t); return (x, z) => [w.at[0] + x * c + z * s, PLATFORM.y, w.at[1] - x * s + z * c] }
export const edgeOf = wonders => ['train', 'waitroom'].map(key => wonders.find(q => q.key === key)).flatMap((w, i) => { if (!w) return []; const to = from(w); return [i ? floorOf(to) : { from: to(-11.6, 2.7), to: to(12.4, 2.7), wide: 2.4, on: 'wood', how: 'boards' }] })
// Where somebody waits on the wide wall: 25 meters from where the wall begins, with his back to the train.
export const waits = place => axisOf(place).at(25)
export const landing = {
  key: 'landing', title: called('landing', 'districts').name, radius: 36, slot: 'south',
  says: called('landing', 'districts').told,
  shape: 'a platform, a lamp and a signal before black fields', palette: living(), night: 'Ninety-Nine', paint: ['#868686', '#d8231a'],
  ground: ground('slabs', 'grating', { share: .1, size: 7 }), rock: .1, shore: 7, wild: .1,
  grows: [], lives: [],
  wonders: [
    { key: 'train', ...SAYS.train, at: [2, 3], turn: 180, high: 4, near: 22, room: 0, keep: 0, chapter: 14 },
    { key: 'signal', ...SAYS.signal, at: [31.5, 1.5], turn: 270, high: 8, near: 18, room: 0, keep: 2, chapter: 8 },
    { key: 'waitroom', ...SAYS.waitroom, at: ROOM.at, turn: 0, high: 3, near: 16, room: 0, keep: 3.5, chapter: 10, own: true },
  ],
  views: [{ key: 'arrival', title: 'Nobody else gets off', from: [-2, -1.7], look: { at: null, up: 25 }, lens: 56, wide: 42, one: { where: waits, up: 1.1, r: 1.6, says: 'somebody under an umbrella, who does not move' }, shape: 'the Heap, one calm shape with one small light on top', frame: 'nothing: black water on both sides', calm: [-2, -24] }],
  glades: [[-2, -14, 7], [-2, -24, 8]],
  // Along the platform to its eastern end, down the ramp, and along the fields. In the end one comes back over the crossing in the west.
  route: [[-2, -3.2], [14, -3.2], [30, -3.2], [35, -6], [38, -16], [44, -20.5]], back: [[-54, -12], [-40, -8], [-28, -3.6], [-14, -3.2], [-3.4, -3.2]],
  rhythm: [.4],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Last Stop'),
  // Whoever waits: six in the waiting room, and one half way over the water, with his back to the train.
  stands: [], moves: waitingIn, solid: solidRoom,
  land() {
    const { from: [a, c], to: [b, d], y, ramp } = PLATFORM
    return (u, v) => {
      if (v > c && v < d + .5 && u > a - ramp && u < b + ramp) return u < a ? lerp(YARD, y, (u - a + ramp) / ramp) : u > b ? lerp(y, YARD, (u - b) / ramp) : y
      return lerp(FIELDS, YARD, soft(-25, -19, v))
    }
  },
}
