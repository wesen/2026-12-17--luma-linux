// What a plant of Ninety-Nine offers to others, in the world and in meters: the wreaths of the tree that bears faces. The district says where the tree stands, its plan says where its strands end (blacktrees.js), and here the two come together.
import { seats } from './blacktrees.js'
import { FACES } from './regions/fen.js'

const DEG = Math.PI / 180
// A point of a thing that stands at [u, v] of a district and is turned by so many degrees, in the world. scale: how large it is.
const put = (place, high, [u, v, turn = 0, scale = 1]) => {
  const [x0, z0] = place.place(u, v), y0 = high(x0, z0), a = Math.atan2(...place.out) + turn * DEG, c = Math.cos(a), s = Math.sin(a)
  return { at: ([x, y, z]) => [x0 + scale * (x * c + z * s), y0 + scale * y, z0 + scale * (z * c - x * s)], along: ([x, y, z]) => [x * c + z * s, y, z * c - x * s], scale }
}, highOf = world => (x, z) => world.tables.height.at(x, z) + world.options.water, placeOf = (world, key) => world.places.find(p => p.key === key)
// The wreaths of the tree that bears faces: { at, up, out, size, luck }. at: where a neck begins, up: along the neck, out: which way the face looks, size: how high the head is.
export function facesOf(world) { const place = placeOf(world, 'fen'); if (!place) return []; const to = put(place, highOf(world), FACES.spot); return seats(FACES.how, FACES.k).open.map(q => ({ at: to.at(q.at), up: to.along(q.up), out: to.along(q.out), size: q.size * to.scale, luck: q.luck })) }
