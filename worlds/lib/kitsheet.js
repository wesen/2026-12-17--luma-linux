// A page that shows a whole kit: every thing on a plate of its own. Each is as large as its plate allows, and beside it stands something that everybody knows: the traveler, or a cup beside what is small.
// So one sees how large it is. show(tin) draws it.
import { part, points } from './core.js'
import { place } from './stage.js'
import { lathe } from './forge.js'
import { cast } from './cast.js'
import { showing } from './judge.js'
import * as ready from './kit.js'

// #region sheet
const CELL = 3, TALL = 1.75, WIDE = 2.1, MOST = 5          // how much a tiny thing is enlarged at most, or the cup beside it would be larger than the plate
// Where does each thing stand, and how much smaller or larger is it than it is? The large ones stand behind.
export function laidOut(list, { columns = Math.max(3, Math.round(Math.sqrt(list.length * 1.25))) } = {}) {
  const sizes = list.map(a => Math.max(.02, a.high - Math.max(-.4, a.low))), order = list.map((_, i) => i).sort((a, b) => sizes[b] - sizes[a]), rows = Math.ceil(list.length / columns)
  return order.map((i, k) => { const row = Math.floor(k / columns), many = Math.min(columns, list.length - row * columns), a = list[i], scale = Math.min(TALL / sizes[i], WIDE / Math.max(a.wide, a.deep, .05), MOST); return { asset: a, i, scale, x: CELL * (k % columns - (many - 1) / 2), z: CELL * 1.05 * (row - rows + 1), lift: -Math.min(0, a.on === 'ceiling' || a.on === 'air' ? a.low : Math.max(-.12, a.low)) * scale } })
}
export function sheetOf(k, how = {}) {
  const spots = laidOut(k.list, how), rows = Math.max(1, new Set(spots.map(q => q.z)).size), wide = Math.max(...spots.map(q => Math.abs(q.x))) + CELL / 2, deep = rows * CELL * 1.05, plate = part('plate').shape(lathe([[1.3, 0], [1.36, .05], [1.3, .1], [0, .1]], { sides: 48, edge: .02 })).tint('foam').shade('slate')
  let all = part('sheet'); spots.forEach(({ asset: a, scale, x, z, lift }) => {
    const thing = a.moves || a.glows || a.triangles < 900 ? a() : part(a.name).shape(cast(a(), { triangles: 2600 })), man = 1.55 * scale, own = part('cell').emit(plate).emit(part('thing').size(scale).lift(.1 + lift).emit(thing).turn(-24))
    all = all.emit(man < 2.1 ? own.emit(part('known').size(scale).lift(.1).emit(ready.traveler().printed({ darker: .15 })), points([[-1.02 + .2 * Math.min(1, man), .62, 30]])) : own.emit(part('known').size(scale * .75).lift(.1).emit(ready.cup()), points([[-.9, .7, 20]])), points([[x, z]]))
  })
  // The camera goes back until everything is in the picture, and at each distance it looks at the point that leaves as much room above as below.
  const slant = .84, up = Math.sin(slant), back = Math.cos(slant), lens = 30, high = Math.tan(lens * Math.PI / 360), ends = spots.flatMap(q => [-1.45, 1.45].flatMap(d => [[q.x + d, 0, q.z + 1.3], [q.x + d, 0, q.z - 1.3]]).concat([[q.x, TALL + .1, q.z]])); let far = 4, mid = 0
  const at = ([x, y, z]) => { const a = y - .8 - far * up, b = z - mid - far * back, c = -(a * up + b * back); return [Math.abs(x) / c / (1.6 * high), (a * back - b * up) / c / high] }
  for (; far < 400; far *= 1.02) { mid = -deep / 2 + CELL * .55; for (let k = 0; k < 12; k++) { const v = ends.map(p => at(p)[1]); mid -= (Math.max(...v) + Math.min(...v)) / 2 * high * far / up * .7 } if (ends.every(p => { const [x, y] = at(p); return x < .95 && Math.abs(y) < .9 })) break }
  const where = k.place().ground(0).mist(0).motes(0).skyline(false).from(0, .8 + far * up, mid + far * back).look(0, .8, mid).lens(lens).extent(Math.max(wide, deep) + 4)
  return [all, where]
}
showing.kit = (k, where, how) => sheetOf(k, how)
// One thing by itself, with the traveler beside it.
showing.asset = a => { const h = Math.max(1.4, a.high), r = Math.max(1, a.reach), far = 1.9 * Math.max(h, 1.3 * r) + 1.4; return [part('one').emit(a.moves || a.glows ? a() : part(a.name).shape(cast(a(), { triangles: 12000 }))).emit(ready.traveler(), points([[-r - .5, .5, 150]])), place('Glass Tundra').ground(0).from(.35 * far, .5 * h + .32 * far, far).look(-.2 * r, .46 * h, 0).lens(38).mist(.2)] }
// #endregion
