// 10. The Dry River: a wide bed of pale stones, in which nothing has run for a long time. Somebody has taken everything apart here and laid it out in rows, by size.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living, furnish } from './built.js'
import { aloft, live, part } from '../core.js'
import { pinwheel, rowsFrom, TALL, taken } from '../laidout.js'
import { soft, wavy } from '../earth.js'
import { fishers } from '../longones.js'
import { knows, looksLike, stays, staysOf } from '../stays.js'

const once = aloft([[0, 0, 0]])

// On night 1 u is east and v is south, both from [-100, 125]. FIELD: where the things lie in rows (laidout.js), from corner to corner, on level ground. The rows begin at END, beside the way, and go west: the largest thing in the north, where one comes from, and the smallest ones in the south. EMPTY: the one free place in a row, as long as whoever stands before it.
export const FIELD = { box: [-20, -34, 17, 14], y: .7 }, END = 14.6, EMPTY = [END - 1.28 - 1.5 - .40, -15], WHEELS = [[12.4, 17.2], [-13, -16.4], [-9.5, 3], [24.6, -20]]
// The two who fish for shadows (longones.js). They stand south of the rows, where the bed is empty, and nobody has told them that there is no water. Each of them they hold up, and let it sink again: it does not fit.
// EMPTY is what they have been looking for a shadow for. Whoever stands still in it sees them come: BY the way in the east, past him, and into the lane between the fish and the free place. They stop behind him. Afterwards it is no longer free, and that is remembered for this night, as in all other districts.
// On the plain behind the mountain (farewell.js) nothing is wrong about whoever has stayed here. But he is the only one there who has a shadow, and it lies on the paper as it lies here: in five slices, only with more AIR between them. It lies obliquely behind him, so its head comes first.
export const SPOTS = [[3, 26], [-9, 34], [5, 42], [-20, 27], [-16, 43], [-29, 38], [-31, 20]], BY = [[19.4, 19], [19, -11], [16.2, -17.8]]
const AIR = .17, FAR = (TALL + 4 * AIR) / 2 + .04, OFF = 50, laidDown = () => part('his shadow').emit(taken({ air: AIR, coat: true }), aloft([[-FAR * Math.sin(OFF / 57.29578), .035, -FAR * Math.cos(OFF / 57.29578), OFF]]))
const LOOKS = looksLike('sands', () => ({ thing: laidDown }))
const fishersIn = (place, world) => {
  const H = world.tables.height, at = ([u, v]) => place.place(u, v), y = world.options.water, [a, b] = [at(EMPTY), at([EMPTY[0], EMPTY[1] + 1])], turn = Math.atan2(b[0] - a[0], b[1] - a[1])
  knows(world, 'sands', { ...LOOKS(), at: a, facing: turn }); if (staysOf(world).sands) world.now.taken = true
  return [{ key: 'fishers', at: at(SPOTS[0]), y, turn: 0, part: fishers(SPOTS.map(at), { world, dry: true, floor: (x, z) => H.at(x, z), toward: at([END, -4]), seat: { at: a, by: BY.map(at), turn, get full() { return !!world.now.taken || !!world.now.stayed }, takes: high => { world.now.taken = true; stays(world, 'sands', { high: +Math.min(2.2, Math.max(.9, high)).toFixed(2) }) } } }) },          // no still: they stand there for whoever is far away as well
    { key: 'taken', at: a, y: H.at(...a) + y, turn: turn * 57.29578, part: part('free place').emit(part('shadow').size(live(() => world.now.taken || world.now.stayed ? 1 : .0002)).emit(taken(), once), once), still: false }]
}
export const sands = {
  key: 'sands', title: called('sands', 'districts').name, radius: 58, slot: 'southwest',
  says: called('sands', 'districts').told,
  shape: 'pale stones, and things in rows', palette: living(), night: 'Ninety-Nine', paint: ['#c4c4c4', '#d8231a'],
  ground: ground('rubble', 'slabs', { share: .3, size: 10 }), rock: 0, shore: 7, wild: .1,
  grows: [], lives: [],
  wonders: [
    { key: 'ferry', ...SAYS.ferry, at: [-26, 6], turn: 20, high: 4, near: 20, room: 4, keep: 4, chapter: 8 },
    { key: 'drying', ...SAYS.drying, at: [33, -28], turn: 0, high: 14, near: 24, room: 6, keep: 5, chapter: 9 },
  ],
  views: [{ key: 'rows', title: 'A boat on dry stones', from: [17, 21], look: { wonder: 'ferry', up: 2.4 }, lens: 54, wide: 40, one: { at: [12.4, 17.2], up: .5, r: .7, says: 'a pinwheel of red paper that turns without wind' }, shape: 'a black boat that leans to one side', frame: 'pale stones, and nothing else', calm: [0, 12] }],
  glades: [[-2, -10, 26]],
  route: [[-14, -62], [-2, -46], [18, -32], [21, -14], [21, 4], [22, 20], [30, 24], [40, 25]],
  rhythm: [.3],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Dry River'),
  stands: (({ things, list }) => furnish(things, list, { why: 'Somebody has put it back into the right place.' }))(rowsFrom(END)),
  solid: place => rowsFrom(END).solid.map(([u, v, r]) => [...place.place(u, v), r]),
  // Red pinwheels, a few of them, far from each other. They turn although there is no wind.
  moves: (place, world) => [...fishersIn(place, world), ...WHEELS.map(([u, v]) => { const [x, z] = place.place(u, v); return { key: 'pinwheel', at: [x, z], y: world.tables.height.at(x, z) + world.options.water, turn: 30 + 40 * Math.sin(u + v), part: pinwheel(), still: false } })],
  // On other nights ways go around the rows, and not through them: [u, v, how far].
  posts: () => [-12, 7].flatMap(u => [-26, -10, 6].map(v => [u, v, 9.6])),
  // Its banks. The bed itself is the dry arm of the river (valley.js).
  land({ seed }) { return (u, v) => 2.7 + .8 * wavy(u, v, 38, seed + 70) },
  // Where the things lie, somebody has raked the stones.
  level(u, v) { const [a, b, c, d] = FIELD.box, off = Math.max(a - u, u - c, b - v, v - d); return soft(5, 0, off) },
}
