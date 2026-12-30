// 8. The School: a long wooden house on a level place in the slope. It has one corridor and too many windows. Its desks stand outside in the rain, in rows.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living, furnish } from './built.js'
import { desk } from '../household.js'
import { soft, wavy } from '../earth.js'
import { corridorIn } from '../corridor.js'
import { HALF, DEEP, FLOOR } from '../school.js'

// On night 1 u is south and v is west, both from [-115, -110]. The level place, from corner to corner, held by a wall of stones on the side of the valley. HOUSE: where the school stands (school.js), with its long front to the east. One can go in: the floor of its corridor is as high as three steps. STEPS: a broad stair in the wall, in front of its door.
export const LEVEL = { box: [-36, -45, 32, 39], y: 12 }, HOUSE = { box: [-30, 16, 26, 27], floor: .6, door: -2 }, STEPS = { u: -2, half: 2.6, long: 9 }
export const yard = {
  key: 'yard', title: called('yard', 'districts').name, radius: 58, slot: 'northwest',
  says: called('yard', 'districts').told,
  shape: 'a long house with too many windows', palette: living(), night: 'Ninety-Nine', paint: ['#676767', '#ffffff'],
  ground: ground('slabs', 'mat', { share: .2, size: 12 }), rock: .5, shore: 7, wild: .2,
  grows: [], lives: [],
  wonders: [{ key: 'tenpasttwo', ...SAYS.tenpasttwo, at: [-2, 15.6], y: 12, turn: 180, high: 13, near: 26, room: 0, keep: 0, chapter: 10 }],
  views: [{ key: 'school', title: 'Too many windows', from: [23, -33], look: { at: [0, 16], up: 4 }, lens: 60, wide: 40, one: { at: [17.4, -24.6], up: .6, r: 1.2, says: 'a desk of the School, outside in the rain' }, shape: 'a long black house with forty windows, and one of them is lit', frame: 'level ground without anything on it', calm: [8, -10] }],
  glades: [[-2, -12, 20]],
  route: [[25, -35], [18, -28], [4, -18], [-2, 4], [16, 8], [31, 11], [38, 20], [47, 26], [60, 28]],
  rhythm: [.4],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('School'),
  // Eight in a row and four rows, all of them turned to the house. One is missing, and that one stands by itself near the way, where one comes in. So it is thirty-one, and then it is thirty-two.
  stands: furnish({ desk: [desk(), { solid: .55, reach: 120, triangles: 460 }], other: [desk({ seed: 5 }), { solid: .55, reach: 120, triangles: 460 }], outside: [desk({ seed: 3, open: 16 }), { solid: .55, reach: 120, triangles: 460, why: 'Somebody has been sent outside.' }] },
    [...Array.from({ length: 32 }, (_, k) => [k % 8, k >> 3]).filter(([i, j]) => !(i === 5 && j === 1)).map(([i, j]) => [(3 * i + 5 * j) % 4 === 1 ? 'other' : 'desk', 7.2 + 2.6 * i, -12.4 + 3.5 * j, 180 + 3 * wavy(9 * i, 7 * j, 5, 3)]), ['outside', 17.4, -24.6, 152]], { why: 'It has been left out in the rain.' }),
  // The corridor of the School, and what hangs there.
  moves: corridorIn,
  // First the slope, and then the level place: cut out of it behind the house, as steep as a wall, and held by a wall of stones in front.
  // On other nights ways keep away from the house: [u, v, how far].
  posts: () => { const [a, b, c, d] = HOUSE.box; return Array.from({ length: 12 }, (_, i) => [a + (c - a) * (i + .5) / 12, (b + d) / 2, 7.6]) },
  land({ seed }) {
    const [a, b, c, d] = LEVEL.box, { y } = LEVEL
    return (u, v) => {
      const hill = 8.2 + .17 * (v + 45) + 1.4 * wavy(u, v, 40, seed + 50), off = Math.max(a - u, u - c, b - v, v - d), in_ = v - 15.6, x = Math.abs(u - HOUSE.door); if (off <= 0) return in_ > .1 && in_ < DEEP && x < HALF ? y + FLOOR : x < 1.9 && in_ > -1.4 && in_ <= .1 ? y + (in_ > -.7 ? FLOOR : in_ > -1.1 ? .4 : .2) : y
      if (v < b && Math.abs(u - STEPS.u) < STEPS.half) return Math.max(hill, y - .5 * (b - v)); return hill > y ? Math.min(hill, y + 2.4 * off) : Math.min(hill, y - .9)
    }
  },
}
