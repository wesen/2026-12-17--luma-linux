// What the plants of Ninety-Nine offer to others, in the world and in meters: strands in the Combed Wood on which a head may hang, and the wreaths of the tree that bears faces. The districts say where a tree stands, its plan says where its strands end (combedwood.js, blacktrees.js), and here the two come together.
import { planOf } from './combedwood.js'
import { seats } from './blacktrees.js'
import { treesIn } from './regions/forest.js'
import { FACES } from './regions/fen.js'

const DEG = Math.PI / 180
// A point of a thing that stands at [u, v] of a district and is turned by so many degrees, in the world. scale: how large it is.
const put = (place, high, [u, v, turn = 0, scale = 1]) => {
  const [x0, z0] = place.place(u, v), y0 = high(x0, z0), a = Math.atan2(...place.out) + turn * DEG, c = Math.cos(a), s = Math.sin(a)
  return { at: ([x, y, z]) => [x0 + scale * (x * c + z * s), y0 + scale * y, z0 + scale * (z * c - x * s)], along: ([x, y, z]) => [x * c + z * s, y, z * c - x * s], scale }
}, highOf = world => (x, z) => world.tables.height.at(x, z) + world.options.water, placeOf = (world, key) => world.places.find(p => p.key === key)
// Every strand that ends in the air: { at, up, long, thick, turn, group, many, over, high }.
//   at     its lower end                                 up     the way it goes from there
//   long   so many meters of it hang free                thick  how thick it is at its end
//   turn   towards the nearest way, in radians           over   how many meters it is to that way
//   group  which of them hang together, many: how many these are                high   how far it is down to the ground
export function tressesOf(world) {
  const place = placeOf(world, 'forest'); if (!place) return []; const high = highOf(world), ways = world.trails.all.filter(w => w.kind !== 'ride').flatMap(w => w.points), out = []
  for (const [n, { how, k, at: [x0, y0, z0], turn, scale }] of treesIn(place, world).entries()) {
    const c = Math.cos(turn), s = Math.sin(turn), to = ([x, y, z]) => [x0 + scale * (x * c + z * s), y0 + scale * y, z0 + scale * (z * c - x * s)], { ends } = planOf(how, k).anchors, many = new Map(); for (const e of ends) many.set(e.group, (many.get(e.group) ?? 0) + 1)
    for (const e of ends) { const at = to(e.at), low = at[1] - high(at[0], at[2]); if (low < 4.6) continue; let near = null, far = 1e9; for (const p of ways) { const d = Math.hypot(p.x - at[0], p.z - at[2]); if (d < far) { far = d; near = p } } const [a, b, g] = e.up; out.push({ at, up: [a * c + g * s, b, g * c - a * s], long: e.long * scale, thick: e.thick * scale, turn: near ? Math.atan2(near.x - at[0], near.z - at[2]) : 0, group: n * 16 + e.group, many: many.get(e.group), over: far, high: low }) }
  } return out.sort((a, b) => a.over - b.over)
}
// The wreaths of the tree that bears faces: { at, up, out, size, luck }. at: where a neck begins, up: along the neck, out: which way the face looks, size: how high the head is.
export function facesOf(world) { const place = placeOf(world, 'fen'); if (!place) return []; const to = put(place, highOf(world), FACES.spot); return seats(FACES.how, FACES.k).open.map(q => ({ at: to.at(q.at), up: to.along(q.up), out: to.along(q.out), size: q.size * to.scale, luck: q.luck })) }
