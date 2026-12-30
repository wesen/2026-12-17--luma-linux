// What the districts share that somebody has built: the ground by name, the colors of whatever lives there, and rules for blocks. All heights are meters above the black water, and all edges lie on even meters of the grid (earth.js).
import { palettes, color } from '../palettes.js'
import { luck, TAU } from '../earth.js'
import { rungs } from '../rooms.js'

function RUNGS() { return { 'low rungs': rungs({ high: .6, below: 1.4 }), rungs: rungs({ high: 1.6, below: 1.4 }), 'high rungs': rungs({ high: 3.2, below: 1.4 }) } }

// #region ground
// The ground of a district by name: ground('slabs', 'grating', { share: .3, size: 9 }). There are slabs, grating, concrete, rubble, oxide, lint, mat and mire (soils.js). On its walls one sees how they were made: rock is 'cast' (concrete between boards), 'slats' (steel between posts) or 'facade'.
// Its trodden ways are laid with plates, and along their edge runs a cable, through which the pulse of the building goes.
export const ground = (soil, patch = null, more = {}) => ({ soil, ...patch && { patch }, share: .25, size: 9, rock: 'cast', way: { kind: 'plates', cable: true }, ...more })
// #endregion

// #region living
// The palette of this world. Only what lives has a color, so only these names may differ from one district to the next: moss, mint, petal, flower, red, wine, straw, light.
const LIVE = ['moss', 'mint', 'petal', 'flower', 'red', 'wine', 'straw', 'light'], BASE = palettes.Understorey
export const living = (own = {}) => ({ ...BASE, ...Object.fromEntries(Object.entries(own).filter(([n]) => LIVE.includes(n)).map(([n, c]) => [n, color(c, BASE)])) })
// #endregion

// #region rows
// Rows of blocks with lanes between them. How many storeys does the block have in which [u, v] lies? 0 in a lane, and where one is missing.
// wide and lane: along u, deep and street: along v. most: the highest one, full: how many of them are there.
export const rows = (u, v, { wide = 8, lane = 4, deep = 4, street = 4, most = 3, full = .86, seed = 1 } = {}) => {
  const i = Math.floor(u / (wide + lane)), j = Math.floor(v / (deep + street)); if (u - i * (wide + lane) >= wide || v - j * (deep + street) >= deep || luck(i, j, seed) > full) return 0
  return 1 + Math.floor(most * .999 * luck(i, j, seed + 1) ** 1.6)
}
// Is [u, v] in one of these rectangles? [[u0, v0, u1, v1, height], …]: the height of the last one that says yes, and otherwise what was there before.
export const laid = (u, v, list, y) => { for (const [a, b, c, d, h] of list) if (u >= a && u < c && v >= b && v < d) y = h; return y }
export const among = (u, v, a, b, c, d) => u >= a && u < c && v >= b && v < d
// A groove in the ground, as rails need it: 1 in it, and 0 beside it.
export const groove = (at, ...lines) => { for (const l of lines) if (at >= l && at < l + .5) return 1; return 0 }
// #endregion

// #region things
// Things that somebody has put down. things: { name: part }, or { name: [part, { triangles, reach }] }. list: [name, u, v, turn, { y, up, size, wall }]. With turn 0 the front of a thing looks away from the Stem, with 90 along u. y: how high above the black water, up: how high above the ground.
// wall: it hangs on a wall that goes up at least so many meters behind it. The nearest one is looked for, and on another floor there may be none at this place: then it is left out.
//   stands: furnish({ lamp: props.lamppost() }, [['lamp', 9, -13, 180]])
// list can be a lambda of the place and the world, for whatever has to look at the land first. solid: how thick it is for whoever walks into it, in meters. room: so far away nothing grows.
export const furnish = (things, list, { solid = .3, room = 0, reach = 130, triangles = 500, why = 'Somebody has put it down here.' } = {}) => Object.entries(things).map(([name, thing]) => {
  const [who, own] = Array.isArray(thing) ? thing : [thing, {}], how = { solid, room, reach, triangles, why, ...own }
  // flat: where they stand, as far as one knows it before there is any land, so that no small place comes to lie among them (trails.js).
  const flat = Array.isArray(list) ? list.filter(q => q[0] === name).map(([, u, v, , { size = 1 } = {}]) => [u, v, 0, size]) : []
  return [name, [who], 'rock', how.solid, Object.assign((place, world) => {
    const facing = Math.atan2(...place.out), { water } = world.options, all = typeof list === 'function' ? list(place, world) : list
    return all.filter(q => q[0] === name).flatMap(([, u, v, turn = 0, { y = null, up = 0, size = 1, wall = 0 } = {}]) => {
      const [x, z] = place.place(u, v), a = facing + turn / 360 * TAU; if (!wall) return [[x, (y ?? world.tables.height.at(x, z) + water) + up, z, a, size]]
      // The nearest wall that looks the same way. The thing is moved onto it, and stands at its foot.
      const sx = Math.sin(a), sz = Math.cos(a); let best = null, least = 1.7; for (const w of wallsOf(place, world, { least: 1.4, all: true })) { if (w.out[0] * sx + w.out[1] * sz < .9) continue; const dx = w.x - x, dz = w.z - z, off = dx * sx + dz * sz, beside = Math.abs(dx * sz - dz * sx), d = Math.abs(off) + .4 * beside; if (beside < 1.7 && d < least) { least = d; best = [off, w] } }
      if (!best) return []; const [off, w] = best, foot = (y ?? w.low) + up; return w.high < foot + wall || w.low > foot + .5 ? [] : [[x + off * sx, foot, z + off * sz, a, size]]
    })
  }, { flat }), how]
})
// A row of the same thing along a line: along('edge', [-32, -27], [8, -27], 4, 180)
export const along = (name, [a, b], [c, d], step, turn, more = {}) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step)); return Array.from({ length: n }, (_, i) => [name, a + (c - a) * (i + .5) / n, b + (d - b) * (i + .5) / n, turn, more]) }
// #endregion

// #region walls
// Where are straight walls in this district, and how high are they? The land is asked on its own grid of half a meter, so it does not matter who has built it. every: so many meters from one spot to the next, on the grid of the world, so that windows of several storeys stand above each other.
// all: also those that belong to the next district. Each answer: { x, z, out: the way it looks, turn, low, high, i: a number for its column, way: how far it is from there to the next way }. Only what is plain for a meter to both sides counts.
const found = new WeakMap(), GRID = .5
export function wallsOf(place, world, { every = 2, least = 2.4, all = false } = {}) {
  let mine = found.get(place); if (!mine) found.set(place, mine = new Map()); const name = `${every} ${least} ${all} ${world.options.water}`; if (mine.has(name)) return mine.get(name)
  const out = [], { height, trail } = world.tables, { water } = world.options, [mx, mz] = place.middle, R = place.radius + 14, a = Math.ceil((mx - R) / every) * every, b = Math.ceil((mz - R) / every) * every, h = (x, z) => height.at(x, z) + water
  for (const across of [true, false]) for (let s = across ? b : a; s < (across ? mz : mx) + R; s += every) {
    let was = null; for (let t = Math.ceil(((across ? mx : mz) - R) / GRID) * GRID, end = (across ? mx : mz) + R; t < end; t += GRID) {
      const at = (d, e) => across ? h(t + d, s + e) : h(s + e, t + d), y = at(0, 0); if (was !== null && Math.abs(y - was) > least) {
        // Does the wall go up or down along this line? Its foot is where it is still low, and it looks to that side.
        const up = y > was, foot = up ? -GRID : 0, x = across ? t + foot : s, z = across ? s : t + foot, low = Math.min(y, was), high = Math.max(y, was), n = up ? -1 : 1, plain = e => Math.abs(at(foot, e) - low) < .3 && Math.abs(at(up ? 0 : -GRID, e) - high) < .3
        if (plain(-1) && plain(1) && (all || world.region(x, z) === place.key)) out.push({ x, z, out: across ? [n, 0] : [0, n], turn: across ? n > 0 ? 90 : 270 : n > 0 ? 0 : 180, low, high, i: Math.round(s / every) + 4096, way: trail?.at(x, z) ?? 0 })
      } was = y
    }
  }
  mine.set(name, out); return out
}
// The same as places for furnish(). rule gets a wall and three numbers by chance for each of its storeys, and names what hangs or stands there: (wall, storey, luck) => 'window', ['window', { up: 1 }] or null.
export const upWalls = (place, world, rule, { every = 2, storey = 3.2, seed = 1 } = {}) => {
  const out = [], facing = Math.atan2(...place.out) * 360 / TAU, { local } = place
  for (const w of wallsOf(place, world, { every })) for (let k = 0, y = w.low; y + 2.4 <= w.high; k++, y += storey) {
    const it = rule(w, k, n => luck(w.i + 911 * k + 37 * Math.round(w.turn / 90), Math.round(w.x + 1000 * w.z), seed + n)); if (!it) continue
    for (const one of Array.isArray(it) && Array.isArray(it[0]) ? it : [it]) { const [name, { up = 0, side = 0, ...more } = {}] = [one].flat(), [u, v] = local(w.x + side * w.out[1], w.z - side * w.out[0]); out.push([name, u, v, w.turn - facing, { y: y + up, ...more }]) }
  }
  return out
}
// Every quay has rungs, every few meters, down into the water. So whoever has fallen in gets out again, on every floor and in every district.
export const quayside = furnish(RUNGS(), (place, world) => wallsOf(place, world).filter(w => w.low < -.5 && w.high < 3.5 && w.high > .3 && w.i % 3 === 0).map(w => [w.high < 1.2 ? 'low rungs' : w.high < 2.4 ? 'rungs' : 'high rungs', ...place.local(w.x, w.z), w.turn - Math.atan2(...place.out) * 360 / TAU, { y: 0 }]), { solid: 0, reach: 70, triangles: 320, why: 'One can climb here.' })
// #endregion
