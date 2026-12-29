import { palettes, color } from '../palettes.js'
import { luck, TAU } from '../earth.js'
import { rungs } from '../rooms.js'

function RUNGS() { return { 'low rungs': rungs({ high: .6, below: 1.4 }), rungs: rungs({ high: 1.6, below: 1.4 }), 'high rungs': rungs({ high: 3.2, below: 1.4 }) } }

export const ground = (soil, patch = null, more = {}) => ({ soil, ...patch && { patch }, share: .25, size: 9, rock: 'cast', way: { kind: 'plates', cable: true }, ...more })

const LIVE = ['moss', 'mint', 'petal', 'flower', 'red', 'wine', 'straw', 'light'], BASE = palettes.Understorey
export const living = (own = {}) => ({ ...BASE, ...Object.fromEntries(Object.entries(own).filter(([n]) => LIVE.includes(n)).map(([n, c]) => [n, color(c, BASE)])) })

export const rows = (u, v, { wide = 8, lane = 4, deep = 4, street = 4, most = 3, full = .86, seed = 1 } = {}) => {
  const i = Math.floor(u / (wide + lane)), j = Math.floor(v / (deep + street)); if (u - i * (wide + lane) >= wide || v - j * (deep + street) >= deep || luck(i, j, seed) > full) return 0
  return 1 + Math.floor(most * .999 * luck(i, j, seed + 1) ** 1.6)
}
export const laid = (u, v, list, y) => { for (const [a, b, c, d, h] of list) if (u >= a && u < c && v >= b && v < d) y = h; return y }
export const among = (u, v, a, b, c, d) => u >= a && u < c && v >= b && v < d
export const groove = (at, ...lines) => { for (const l of lines) if (at >= l && at < l + .5) return 1; return 0 }

export const furnish = (things, list, { solid = .3, room = 0, reach = 130, triangles = 500, why = 'Somebody has put it down here.' } = {}) => Object.entries(things).map(([name, thing]) => {
  const [who, own] = Array.isArray(thing) ? thing : [thing, {}], how = { solid, room, reach, triangles, why, ...own }
  const flat = Array.isArray(list) ? list.filter(q => q[0] === name).map(([, u, v, , { size = 1 } = {}]) => [u, v, 0, size]) : []
  return [name, [who], 'rock', how.solid, Object.assign((place, world) => {
    const facing = Math.atan2(...place.out), { water } = world.options, all = typeof list === 'function' ? list(place, world) : list
    return all.filter(q => q[0] === name).flatMap(([, u, v, turn = 0, { y = null, up = 0, size = 1, wall = 0 } = {}]) => {
      const [x, z] = place.place(u, v), a = facing + turn / 360 * TAU; if (!wall) return [[x, (y ?? world.tables.height.at(x, z) + water) + up, z, a, size]]
      const sx = Math.sin(a), sz = Math.cos(a); let best = null, least = 1.7; for (const w of wallsOf(place, world, { least: 1.4, all: true })) { if (w.out[0] * sx + w.out[1] * sz < .9) continue; const dx = w.x - x, dz = w.z - z, off = dx * sx + dz * sz, beside = Math.abs(dx * sz - dz * sx), d = Math.abs(off) + .4 * beside; if (beside < 1.7 && d < least) { least = d; best = [off, w] } }
      if (!best) return []; const [off, w] = best, foot = (y ?? w.low) + up; return w.high < foot + wall || w.low > foot + .5 ? [] : [[x + off * sx, foot, z + off * sz, a, size]]
    })
  }, { flat }), how]
})
export const along = (name, [a, b], [c, d], step, turn, more = {}) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step)); return Array.from({ length: n }, (_, i) => [name, a + (c - a) * (i + .5) / n, b + (d - b) * (i + .5) / n, turn, more]) }

const found = new WeakMap(), GRID = .5
export function wallsOf(place, world, { every = 2, least = 2.4, all = false } = {}) {
  let mine = found.get(place); if (!mine) found.set(place, mine = new Map()); const name = `${every} ${least} ${all} ${world.options.water}`; if (mine.has(name)) return mine.get(name)
  const out = [], { height, trail } = world.tables, { water } = world.options, [mx, mz] = place.middle, R = place.radius + 14, a = Math.ceil((mx - R) / every) * every, b = Math.ceil((mz - R) / every) * every, h = (x, z) => height.at(x, z) + water
  for (const across of [true, false]) for (let s = across ? b : a; s < (across ? mz : mx) + R; s += every) {
    let was = null; for (let t = Math.ceil(((across ? mx : mz) - R) / GRID) * GRID, end = (across ? mx : mz) + R; t < end; t += GRID) {
      const at = (d, e) => across ? h(t + d, s + e) : h(s + e, t + d), y = at(0, 0); if (was !== null && Math.abs(y - was) > least) {
        const up = y > was, foot = up ? -GRID : 0, x = across ? t + foot : s, z = across ? s : t + foot, low = Math.min(y, was), high = Math.max(y, was), n = up ? -1 : 1, plain = e => Math.abs(at(foot, e) - low) < .3 && Math.abs(at(up ? 0 : -GRID, e) - high) < .3
        if (plain(-1) && plain(1) && (all || world.region(x, z) === place.key)) out.push({ x, z, out: across ? [n, 0] : [0, n], turn: across ? n > 0 ? 90 : 270 : n > 0 ? 0 : 180, low, high, i: Math.round(s / every) + 4096, way: trail?.at(x, z) ?? 0 })
      } was = y
    }
  }
  mine.set(name, out); return out
}
export const upWalls = (place, world, rule, { every = 2, storey = 3.2, seed = 1 } = {}) => {
  const out = [], facing = Math.atan2(...place.out) * 360 / TAU, { local } = place
  for (const w of wallsOf(place, world, { every })) for (let k = 0, y = w.low; y + 2.4 <= w.high; k++, y += storey) {
    const it = rule(w, k, n => luck(w.i + 911 * k + 37 * Math.round(w.turn / 90), Math.round(w.x + 1000 * w.z), seed + n)); if (!it) continue
    for (const one of Array.isArray(it) && Array.isArray(it[0]) ? it : [it]) { const [name, { up = 0, side = 0, ...more } = {}] = [one].flat(), [u, v] = local(w.x + side * w.out[1], w.z - side * w.out[0]); out.push([name, u, v, w.turn - facing, { y: y + up, ...more }]) }
  }
  return out
}
export const quayside = furnish(RUNGS(), (place, world) => wallsOf(place, world).filter(w => w.low < -.5 && w.high < 3.5 && w.high > .3 && w.i % 3 === 0).map(w => [w.high < 1.2 ? 'low rungs' : w.high < 2.4 ? 'rungs' : 'high rungs', ...place.local(w.x, w.z), w.turn - Math.atan2(...place.out) * 360 / TAU, { y: 0 }]), { solid: 0, reach: 70, triangles: 320, why: 'One can climb here.' })
