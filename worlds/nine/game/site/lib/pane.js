// The window inside of the mountain. It is dark outside then, so the pane is a mirror, and there is nothing else to look at.
// First one sees oneself, as one has seen oneself the whole night: from behind. Whoever turns his head sees that head turn, a moment later.
// Then the others are there. Whenever the wheels go over a joint of the rails, two more of them look at one, and because the train gets slower, one waits longer for them each time. In the pane they sit close together. Whoever looks to the side sees that every one of them is still at a window of his own.
// They are the same people once more, made of the same pieces (carriage.js). They stand between the car and the wall of the tunnel, so in the glasses they are behind the pane, as deep as a mirror would have it.
//   inThePane(world, car)     for a keeper: they themselves, and one from behind
import { CAR, FREE, personOfRider, WHO, windowAt } from './carriage.js'
import { FACE } from './necks.js'
import { AXLES, JOINT } from './ride.js'
import { headed } from './slide.js'
import { gazeFrom, personOf, standingOn, turned } from './standing.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// #region places
// Where each of them is in the pane: how far to the side of one, how far from the middle of the car, how much higher or lower than on the bench. joint: at which joint of the rails he is there, and with which of the two axles.
// The one who has been folded is not there: from the front he is a knot without a face.
const DEEP = 1.90, PLACES = {
  3: { u: -.50, z: 1.76, up: 0, joint: 1, axle: 0, close: .62 },
  5: { u: .36, z: 1.46, up: 0, joint: 1, axle: 1 },
  6: { u: .50, z: DEEP, up: .02, joint: 2, axle: 0 },
  1: { u: -.24, z: 1.98, up: .16, joint: 2, axle: 1 },
  2: { u: .80, z: 1.96, up: .02, joint: 3, axle: 0, most: 1.4 },
  0: { u: .27, z: 1.98, up: .15, joint: 4, axle: 0 },
}
// One is alone in there at first, as soon as it is dark outside for so many seconds.
const ALONE = .12
// Has the train gone over that joint in there?
export const passed = (R, joint, axle = 0) => R?.phase === 'tunnel' && R.far > (Math.ceil(R.dark / JOINT) + joint) * JOINT + axle * AXLES
// #endregion

// #region people
const MINE = { ...FACE, hair: 'cap', open: .86, smile: .17, old: 0, brows: .30, seed: 19 }
let self = null; const mine = () => self ??= personOf({ wear: 'coat', seed: 5, face: MINE, plain: false }, { pose: { hips: [0, CAR.seat + .13, -.13], feet: [[.09, 0, .28, 6], [-.09, 0, .26, -6]], hands: [[.14, .67, .19], [-.14, .67, .19]] }, more: headed(MINE) })
export const inThePane = (world, car) => stage => {
  const middle = windowAt(FREE), look = gazeFrom({ at: [0, 0], wide: 1e6 }, 0)
  // Everybody else looks at one, as soon as he is there.
  const others = WHO.filter(w => PLACES[w.i]).map(({ i, m, pose, many = 1, thin = 0, size = 1, y = 0, most = 1.4 }) => {
    const p = PLACES[i], far = p.most ?? most; return standingOn(stage, Array.from({ length: many }, () => [0, 0, 0, 0, 0]), { person: personOfRider(i, m, pose), name: `in the pane ${i + 1}`, near: 8, middle: 26, far: 200, solid: false, does(q, now) {
      const { guest: g } = now; if (!passed(world.now.ride, p.joint, p.axle)) { q.size = 0; return } const k = many > 1 ? q.i - (many - 1) / 2 : 0
      ;[q.x, q.y, q.z] = car.at(middle + p.u + .122 * (p.close ?? 1) * k, CAR.floor + y + p.up, p.z + .012 * k); q.turn = car.turn + Math.PI; q.size = size; q.thin = thin
      q.yaw = hold(turned(Math.atan2(g.x - q.x, g.z - q.z) - q.turn), -far, far); q.nod = hold(-Math.atan2(g.y - q.y - 1.25 * size, Math.hypot(g.x - q.x, g.z - q.z)), -.7, .5)
    } })
  })
  const oneself = standingOn(stage, [[0, 0, 0, 0, 0]], { person: mine(), name: 'oneself, in the pane', near: 8, middle: 26, solid: false, does(q, now) {
    const yaw = look(now, 1.2) ?? 0; const R = world.now.ride; if (R?.phase !== 'tunnel' || R.since < ALONE) { q.size = 0; return } [q.x, q.y, q.z] = car.at(middle, CAR.floor, 1.86); q.turn = car.turn; const fresh = !q.size; q.size = 1
    // Never so far that one would see the face.
    const to = hold(turned(yaw - q.turn), -.75, .75), down = hold(look.state.down, -.4, .5); if (fresh) { q.yaw = to; q.nod = down } q.yaw += hold(4 * (to - q.yaw), -2.2, 2.2) * now.dt; q.nod += hold(4 * (down - q.nod), -1.1, 1.1) * now.dt
  } })
  return [oneself, ...others]
}
// #endregion
