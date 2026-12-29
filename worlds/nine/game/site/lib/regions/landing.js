// 1. The Last Stop: a railway halt between flooded fields. The last train of the night stands there for a minute, with light in all its windows, and goes without anybody.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living, furnish } from './built.js'
import { waitsOn } from '../onething.js'
import { axisOf } from '../valley.js'
import { lerp, soft } from '../earth.js'

// On night 1 u is east and v is south, both from [2, 168]. The platform lies on the side of the valley, the rails behind it, and behind the rails the slope.
export const PLATFORM = { from: [-22, -5.4], to: [28, -1], y: 3.7, ramp: 6 }
const YARD = 2.4, FIELDS = .5
// The edge of the platform is of boards, and reaches as far as the train (lasttrain.js): a floor for feet, in the measures of the train, along it and across.
export const edgeOf = wonders => { const w = wonders.find(q => q.key === 'train'); if (!w) return []; const t = (w.turn ?? 0) / 57.29578, s = Math.sin(t), c = Math.cos(t), to = (x, z) => [w.at[0] + x * c + z * s, PLATFORM.y, w.at[1] - x * s + z * c]; return [{ from: to(-11.6, 2.7), to: to(12.4, 2.7), wide: 2.4, on: 'wood', how: 'boards' }] }
// Where somebody waits on the wide wall: 25 meters from where the wall begins, with his back to the train.
const waits = place => axisOf(place).at(25), turnTo = place => { const [x, z] = axisOf(place).from; return (Math.atan2(-x, -z) - Math.atan2(...place.out)) * 57.29578 }
export const landing = {
  key: 'landing', title: called('landing', 'districts').name, radius: 36, slot: 'south',
  says: called('landing', 'districts').told,
  shape: 'a platform, a lamp and a signal before black fields', palette: living(), night: 'Ninety-Nine', paint: ['#868686', '#d8231a'],
  ground: ground('slabs', 'grating', { share: .1, size: 7 }), rock: .1, shore: 7, wild: .1,
  grows: [], lives: [],
  wonders: [
    { key: 'train', ...SAYS.train, at: [2, 3], turn: 180, high: 4, near: 22, room: 0, keep: 0, chapter: 14 },
    { key: 'signal', ...SAYS.signal, at: [31.5, 1.5], turn: 270, high: 8, near: 18, room: 0, keep: 2, chapter: 8 },
    { key: 'waitroom', ...SAYS.waitroom, at: [17, -10.4], turn: 0, high: 5, near: 16, room: 6, keep: 5, chapter: 10 },
  ],
  views: [{ key: 'arrival', title: 'Nobody else gets off', from: [-2, -1.7], look: { at: null, up: 25 }, lens: 56, wide: 42, one: { where: waits, up: 1.1, r: 1.6, says: 'somebody under an umbrella, who does not move' }, shape: 'the Heap, one calm shape with one small light on top', frame: 'nothing: black water on both sides', calm: [-2, -24] }],
  glades: [[-2, -14, 7], [-2, -24, 8]],
  // Along the platform to its eastern end, down the ramp, and along the fields. In the end one comes back over the crossing in the west.
  route: [[-2, -3.2], [14, -3.2], [30, -3.2], [35, -6], [38, -16], [44, -20.5]], back: [[-54, -12], [-40, -8], [-28, -3.6], [-14, -3.2], [-3.4, -3.2]],
  rhythm: [.4],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Last Stop'),
  // Half way over the water somebody waits, with his back to the train.
  stands: furnish({ 'who waits': [waitsOn(), { solid: .4, reach: 320, triangles: 14000, room: 3 }] }, place => [['who waits', ...place.local(...waits(place)), turnTo(place)]], { why: 'Nobody knows for how long.' }),
  land() {
    const { from: [a, c], to: [b, d], y, ramp } = PLATFORM
    return (u, v) => {
      if (v > c && v < d + .5 && u > a - ramp && u < b + ramp) return u < a ? lerp(YARD, y, (u - a + ramp) / ramp) : u > b ? lerp(y, YARD, (u - b) / ramp) : y
      return lerp(FIELDS, YARD, soft(-25, -19, v))
    }
  },
}
