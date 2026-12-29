// One region by itself: show(region('Glass Flats')…). Its land as an islet, what grows there, its landmark, whoever lives there, a way that leads past, and in the haze behind it the shell, about as far away as on an island.
// It is there after a second. So whoever writes a region looks at it like this first, before he makes an island of it (island.js).
import { part, points, aloft, one, field, fail, random } from './core.js'
import { place } from './stage.js'
import { walk } from './ways.js'
import { biotope, vista } from './biotope.js'
import { hold, lerp, soft, wavy, TAU } from './earth.js'
import { made, luckOf, past, sizeOf, spotsFor } from './region.js'
import * as kit from './kit.js'

const FAR = 130          // so many meters behind the last beach stands the middle of the shell
// #region alone
// The region as a part and a place. number: which island it would be on. i: which one of its kind.
export function alone(region, { number = 1, i = 0 } = {}) {
  const r = region.record; if (r.like) fail('E657', `${r.title ?? r.key} cannot be shown by itself, because it is made of the usual ${r.like}`, `Show an island with it: show(island({ plan: layout().region(region.from('${r.like}')) })). Or write the region yourself: region('Red Moor').rise(…)`)
  const R = region.plan.radius, told = { i, luck: luckOf(r.key, number) }, rise = r.land({ seed: number, i }), marks = (r.marks?.(told) ?? []).map(w => w.turn === 'shell' ? { ...w, faces: 'shell', turn: Math.atan2(-w.at[0], -R - FAR - w.at[1]) / TAU * 360 } : w), shore = r.shore ?? 16, shell = [0, -R - FAR]
  // Where the region ends, there is a beach, and then the sea. Around a landmark the ground is level.
  const bare = (x, z) => { const y = rise(x, z, x, z), inside = R + 3 * wavy(x, z, 18, 5) - Math.hypot(x, z); return inside < shore ? lerp(Math.min(y, -2.6 - 3.5 * soft(0, 60, -inside)), y, soft(0, 1, inside / shore)) : y }
  const rooms = marks.map(w => [...w.at, w.room, bare(...w.at)]), high = (x, z) => { let y = bare(x, z); for (const [a, b, m, h] of rooms) { const d = Math.hypot(x - a, z - b); if (d < m + 5) y = lerp(y, Math.max(h, .3), soft(m + 5, m, d)) } return y }
  // The way begins and ends where the land is dry.
  const dry = (u, v) => { for (let k = .9; k > .3; k -= .04) if (high(k * u, k * v) > .4) return [k * u, k * v]; return [.6 * u, .6 * v] }, line = r.route ?? past(dry(-R, .24 * R), dry(R, .14 * R), marks, R, 8), way = walk(line), land = field.from({ f: high, land: high, made: { how: 'lambda', lambda: ({ at }) => high(at.x, at.z) } })
  // The traveler stands on the way, or a few steps beside it, and looks at the landmark: about twice as far away as it is high, on dry land, where no hill hides it. If it is turned to the shell, he goes nearer, and stands where one sees both. The camera stands behind him, and the picture reaches from his feet to the top of the landmark. If that is too much for one picture, the camera goes back.
  const goal = marks[0] ?? { at: [0, 0], high: 8 }, [gx, gz] = goal.at, foot = Math.max(0, high(gx, gz)), up = ([x, y, z], [a, b, c]) => Math.atan2(b - y, Math.hypot(a - x, c - z)) * 360 / TAU
  const stones = (r.stands ?? []).flatMap(([, who, , , spots]) => { const { crown } = sizeOf(who); return spots.map(([u, v, , scale = 1]) => [u, v, crown * scale + .9]) }), covered = (x, z, a, b) => stones.some(([u, v, m]) => { const t = hold(((u - a) * (x - a) + (v - b) * (z - b)) / ((x - a) ** 2 + (z - b) ** 2), 0, 1); return Math.hypot(a + t * (x - a) - u, b + t * (z - b) - v) < m })          // does something stand in front of him?
  const seen = (d, side, back) => {
    const [px, pz, turn] = way.at(d / way.speed), x = px + side * Math.cos(turn / 360 * TAU), z = pz - side * Math.sin(turn / 360 * TAU), l = Math.hypot(gx - x, gz - z) || 1, ax = (gx - x) / l, az = (gz - z) / l, feet = Math.max(0, high(x, z)), ex = x - back * ax - 1.6 * az, ez = z - back * az + 1.6 * ax, from = [ex, Math.max(feet, high(ex, ez)) + 2.6, ez], low = up(from, [x, feet, z]), top = up(from, [gx, foot + goal.high, gz]), wide = Math.hypot(gx - ex, gz - ez)
    let hill = 0; for (let k = 1; k < 12; k++) { const t = k / 12 * Math.max(0, l - goal.room - 5) / l; hill = Math.max(hill, (high(x + t * (gx - x), z + t * (gz - z)) - lerp(from[1], foot + .1 * goal.high, t)) / goal.high) }
    const off = goal.faces ? Math.acos(hold((ax * (shell[0] - gx) + az * (shell[1] - gz)) / Math.hypot(shell[0] - gx, shell[1] - gz), -1, 1)) : 0
    return { at: [x, z, Math.atan2(ax, az) / TAU * 360], off: Math.abs(goal.faces ? (l + 8) / goal.high - 1.5 : l / goal.high - 2) + 4 * hold(hill, 0, 1) + 3 * off + 3 * soft(.6, .2, high(x, z)) + .2 * Math.abs(from[1] - 2.6 - feet) + .06 * Math.abs(side) + (covered(x, z, ex, ez) ? 2 : 0), view: { from, look: [gx, from[1] + wide * Math.tan((low + top) / 720 * TAU), gz], lens: hold(1.18 * (top - low), 46, 70) } }
  }
  let where = [0, 0], best = seen(0, 0, 8); for (let d = 0; d < way.long; d++) for (const side of [0, -2, 2, -4, 4]) { const q = seen(d, side, 8); if (q.off < best.off) { best = q; where = [d, side] } } for (const back of [11, 15, 20, 26]) if (best.view.lens > 60) best = seen(...where, back)
  const { at: [x0, z0, faces], view } = best, { from, look } = view
  let all = part(r.key).emit(kit.whorl({ wide: 90 }), points([shell])).emit(kit.traveler(), points([[x0, z0, faces]]))
  for (const w of marks) all = all.emit(w.part, points([[...w.at, w.turn]]))
  // What stands at chosen places, each of them as large as somebody has said.
  for (const [, who, , , spots] of r.stands ?? []) for (const [u, v, turn, scale = 1] of spots) all = all.emit(scale === 1 ? who : part('stand').size(scale).emit(who, one()), points([[u, v, turn === 'way' ? 0 : turn]]))
  for (const [k, q] of (r.living ?? []).entries()) { const spots = spotsFor(q, { rng: random(`living ${k} in ${r.key}, island ${number}`), radius: R, place: (u, v) => [u, v], height: high, belongs: (x, z) => Math.hypot(x, z) < .9 * R, ways: line }); if (spots.length) all = all.emit(made(q.thing, told), aloft(spots)) }
  const here = { ...told, key: r.key, index: 0, middle: [0, 0], radius: R, size: 1, out: [0, 1], along: [1, 0], place: (u, v) => [u, v], local: (x, z) => [x, z] }, wild = (r.grow?.(here) ?? biotope(r.title)).ground(r.ground ?? { soil: 'turf' }), beat = r.rhythm ?? null
  const day = r.palette ?? 'Spore Reach', at = place(typeof day === 'string' ? day : 'Spore Reach').palette(day).ground(land, { trail: way.trail(1) }).water(0).skyline(false).extent(Math.max(44, .9 * R)).mist(r.mist ?? .3).sun(-52, 32).view(view)
    .grow(wild, { way, side: 2 * R, seed: 31 * number + i, ...beat && { rhythm: beat.length > 1 ? beat : beat[0] }, keep: [...marks.map(w => [...w.at, .8 * w.room + .5]), ...(r.stands ?? []).flatMap(([, , , , spots, { room = 4 } = {}]) => spots.map(([u, v, , scale = 1]) => [u, v, .5 * room * scale])), ...(r.glades ?? [])], views: [vista([from[0], from[2]], look, { wide: 24 })] })
  return [all, r.air ? at.adrift(r.air) : at]
}
// #endregion
