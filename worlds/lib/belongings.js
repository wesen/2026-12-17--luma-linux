// Belongings: what small people have made, used and left behind. Chapter 25 lets these things tell what happened. All of them are parts, like the rest of the kit,
// and they are named as a reader would name them: kit.cup(), kit.bench().
import { part, asks, ring, points, aloft, tip, live, variety, mix, ease, clamp, resolve, reader, noise, stateOf } from './core.js'
import { stone, tube, turned, blade, orb, curve, shape, Sheet } from './shapes.js'
import { times, polar, sheet, rope, melt } from './forms.js'
import { bars, box, band, weld } from './forge.js'
import * as voices from './voices.js'
import { FLOOR } from './realm.js'
import * as kit from './kit.js'

// Spots in the air, measured from the part itself: they do not look for the ground, because below a bridge it lies far away. Each is [x, y, z, turn].
const spots = (...list) => aloft(list)
// Something that is there, or not, or as long as a lambda says so.
const there = (thing, when) => typeof when === 'function' ? thing.size(live(c => .001 + clamp(when(c)))) : thing
const wooden = p => p.marks('bark').tint('wood').shade('stain')
const stony = p => p.marks('stone').tint('stone').shade('ridge')

// ---------------------------------------------------------------- small things

// #region hat
// The hat of a traveler, without anybody below it.
export const hat = asks('kit.hat', { size: 1, ribbon: null }, ({ size, ribbon }) => {
  const color = ribbon ?? 'red', tied = p => p.where(() => ribbon !== null).tint(color).shade('wine')
  const end = part('streamer').shape(blade({ length: .34, width: .05, curl: .4, belly: .5 })).sway(1.6)
  return part('hat').size(size)
    .shape(turned([[.42, 0], [.40, .03], [.2, .12], [.06, .25], [0, .3]]).ridges(9, .03).sides(27))
    .marks('agate').tint('straw').shade('stain').fade('light')
    .emit(tied(part('ribbon').shape(band(.205, .022))).lift(.115))
    .emit(tied(end).follow(({ i }) => [.03 - .06 * i, .11, -.2]).tilt(212), times(2))
})
// A blanket that somebody has folded three times, so that something can stand on it. high is where its top lies.
export const folded = asks('kit.folded', { wide: .62, deep: .5, layers: 3, tint: '#c8412c', shade: '#6e2038', fade: '#f0a04c' }, ({ wide, deep, layers, tint, shade, fade }) => {
  const thick = .038, lay = i => part('fold' + i).marks('agate').grain(.35).tint(tint).shade(shade).fade(fade)
    .shape(sheet((v, w) => {          // one fold: it goes over the top, around the front edge, and back below
      const u = w * 2 - 1, over = u < 0 ? 1 : 0, along = Math.abs(u), z = deep * (.5 - along) + .02 * Math.sin(3 * i + 5 * v), soft = .010 * noise(6 * v + 4 * i, 5 * along + i), edge = Math.min(1, 9 * along)
      return [wide * (v - .5) * (1 - .03 * i) + .012 * Math.sin(7 * along + 2 * i), thick * (i + .5) + (over ? 1 : -1) * .5 * thick * Math.sqrt(1 - (1 - edge) ** 2) + soft, z + (1 - edge) * .012]
    }, { rows: 14, columns: 22 }))
  let all = lay(0); for (let i = 1; i < layers; i++) all = all.emit(lay(i).turn(2.5 * (i % 2 ? 1 : -1)))
  return part('folded').emit(all)
})
// A straw hat with a round crown and a wide brim that has been in the rain. Everybody knows it at first sight, also from the side, and also when nobody is below it. Its colors are its own.
export const sunhat = asks('kit.sunhat', { size: 1, ribbon: '#d8432f', straw: '#f3dca4', dark: '#a8793f' }, ({ size, ribbon, straw, dark }) => {
  const turn = 2 * Math.PI, wave = a => .022 * Math.sin(2 * a + .7) + .012 * Math.sin(3 * a + 2)          // the brim is not flat any more
  const brim = sheet((v, w) => { const a = turn * v, r = .17 + .31 * w; return [r * Math.cos(a) * 1.04, .05 - .035 * w * w + wave(a) * w * w, r * Math.sin(a)] }, { rows: 40, columns: 6 })
  const under = sheet((v, w) => { const a = -turn * v, r = .17 + .31 * w; return [r * Math.cos(a) * 1.04, .036 - .035 * w * w + wave(a) * w * w, r * Math.sin(a)] }, { rows: 40, columns: 6 })
  const crown = turned([[.182, .04], [.186, .1], [.178, .17], [.15, .222], [.1, .246], [.05, .24], [0, .232]]).sides(30)          // somebody always takes it by the same place, so there is a small dent on top
  const end = part('streamer').marks('plain').tint(ribbon).shade('wine').fade(ribbon).shape(blade({ length: .3, width: .055, curl: .5, belly: .5 })).sway(1.2)
  return part('sunhat').size(size).marks('plain').tint(straw).shade(dark).fade(straw).shape(crown)
    .emit(part('brim').marks('plain').tint(straw).shade(dark).fade(straw).shape(brim)).emit(part('underside').marks('plain').tint(dark).shade('stain').fade(dark).shape(under))
    .emit(part('lining').marks('plain').tint(dark).shade('stain').fade('stain').shape(turned([[.174, .034], [.155, .15], [.1, .2], [0, .2]]).sides(30)))
    .emit(part('ribbon').marks('plain').tint(ribbon).shade('wine').fade(ribbon).shape(band(.19, .034)).lift(.085))
    .emit(end.follow(({ i }) => [.03 - .06 * i, .08, -.2]).tilt(200), times(2))
})
// #endregion
// #region furrow
// Something long and heavy has been dragged along a walk. It has left a groove, with a bank of loose ground on both sides.
// from, to: seconds of the walk, or points [x, z] beside it. lane: how far it may lie from the middle of the way, in meters, everywhere or in single stretches.
// Whoever drags keeps the thing tight, so in every bend it lies at the inner side. Beside it go two rows of footprints.
// stone, grass: stretches where it has only scratched the stone, or has pressed the grass down. gone: pieces where nothing is left of it, such as ['meadow', 20, 22].
// ring: [second, meters to the right, radius], a place where it has lain in a ring.
export const furrow = asks('kit.furrow', { from: 0, to: null, lane: .55, wide: .48, stone: [], grass: [], gone: [], ring: null }, (way, land, how) => {
  const { from, to, lane, wide, ring } = how, high = reader(land), room = s => typeof lane === 'number' ? lane : lane[way.where(s)] ?? .55, second = v => !Array.isArray(v) ? v : typeof v[0] === 'string' ? way.when(v[0]) + v[1] : way.when(v)
  const taut = pulled(way, [from, to ?? way.seconds], second, room), line = evenly(ring ? ringed(taut, way, [second(ring.slice(0, 2)), ...ring.slice(2)]) : taut, .5)
  const inside = (s, list) => [list].flat().includes(way.where(s)), lost = how.gone.map(([name, a, b]) => [way.when(name) + a, way.when(name) + b])
  // How deep is it here? Rain and feet have filled some of it, and at both ends it runs out.
  const deep = line.map(([, , s], k) => lost.some(([a, b]) => s > a && s < b) || line.length > 40 && noise(k * .09, 4.2) < .27 ? 0 : clamp(Math.min(k + .5, line.length - .5 - k) / Math.min(3, line.length / 8)) * mix(.75, 1.15, noise(k * .4, 9)))
  const soft = deep.map((v, k) => (v + (deep[k - 1] ?? 0) + (deep[k + 1] ?? 0)) / 3)
  // The land is asked three times for each cross-section, at the line and half a meter beside it, and once more around it: it is drawn as a net, and in a hollow the threads of a net run higher.
  const E = .5, cuts = line.map(([x, z], k) => {
    const [a, b] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = -(b[1] - a[1]) / l, rz = (b[0] - a[0]) / l
    const h = high(x, z), left = high(x - E * rx, z - E * rz), right = high(x + E * rx, z + E * rz), net = (left + right) / 2 - h
    return { x, z, rx, rz, h, slope: (right - left) / (2 * E), bow: net / E / E, hollow: Math.max(0, net * .18) }
  })
  // The point so many meters to the right of the line, and so high above the land.
  const at = (k, right, up) => { const c = cuts[k]; return [c.x + right * c.rx, c.h + right * c.slope + right * right * c.bow + (up < 0 ? up : up * Math.max(1, wide / .5) + c.hollow), c.z + right * c.rz] }
  // In a bend, what lies on the ground is pulled sideways as well, so the groove is wider there.
  const bend = k => { const [a, b, c] = [line[Math.max(0, k - 3)], line[k], line[Math.min(line.length - 1, k + 3)]], turn = Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]); return clamp(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 1.6) }
  const PROFILE = [[-1, -.03], [-.72, .07], [-.44, .03], [0, .008], [.44, .03], [.72, .07], [1, -.03]]
  const broad = k => wide / 2 * (1 + .8 * bend(k)) * Math.min(1, 1.5 * soft[k])
  const bed = line.map(([, , s], k) => inside(s, how.stone) || soft[k] < .05 ? null : [-1, 0, 1].map(q => at(k, q * broad(k) * clamp(soft[k]) * mix(.3, .6, noise(k * .8, 13 + 5 * q)) + .06 * (noise(k * .35, 50) - .5), .02 + .012 * q * q)))
  // Two people have gone beside it, one on each side, with steps of 40 centimeters. Where the ground is hard, nothing is left of them.
  const feet = [-1, 1].flatMap(q => Array.from({ length: Math.max(0, Math.floor((line.length - 5) * .5 / .4)) }, (_, n) => {
    const u = 1.4 + n * .8 + (q > 0 ? .3 : 0), k = Math.floor(u), s = line[k][2], off = q * (.18 + .58 * wide + .05 * Math.sin(.31 * n)) + (n % 2 ? .075 : -.075)
    if (inside(s, [how.stone, how.grass].flat()) || line.length > 40 && noise(n * .13, 60 + 9 * q) < .42 || deep[k] === 0 || way.far([cuts[k].x + off * cuts[k].rx, cuts[k].z + off * cuts[k].rz]) > .7 && cuts[k].h > 1.6) return []
    const on = d => { const v = u + 2 * d, i = Math.floor(v); return w => at(i, off + w, .018).map((a, j) => mix(a, at(i + 1, off + w, .018)[j], v - i)) }
    return [...[[-.13, .03], [-.05, .05], [.05, .058], [.13, .035]].map(([d, w]) => [-1, 1].map(e => on(d)(e * w))), null]
  }).flat())
  const grassy = cuts.map(c => c.h > 1.6 && way.far([c.x, c.z]) > .8)          // beside the trodden way, there is pressed grass in place of dust
  const groove = line.map(([, , s], k) => inside(s, how.stone) || soft[k] < .02 ? null : Object.assign(PROFILE.map(([q, up]) => at(k, q * broad(k), up * soft[k] * (up > .05 ? mix(.5, 1.3, noise(k * .5, 30 + 9 * q)) : 1))), { worn: grassy[k] ? .3 : 1 }))
  const scratches = [-.13, .02, .11].flatMap((off, j) => [...line.map(([, , s], k) => !inside(s, how.stone) || noise(k * .45, 20 + 7 * j) < .45 ? null : [-.009, .009].map(q => at(k, off + q + .02 * Math.sin(.9 * k + 2 * j), .012))), null])
  const laid = line.flatMap(([x, z, s], k) => !inside(s, how.grass) || !(soft[k] > .3) ? [] : [-1, 1].flatMap(q => [0, 1].map(j => { const [X, , Z] = at(k, q * (wide * .55 + .3 * noise(k * 3, j)), 0), [a, b] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]]; return [X, Z, Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 24 * (noise(k * 5, q + 3 * j) - .5)] })))
  return part('furrow')
    .emit(part('groove').shape(strip(groove)).marks('land').tint('lawn').shade('under').fade('stone'))
    .emit(part('bed').shape(strip([...bed, null, ...feet])).marks('land').tint('bark').shade('ink').fade('ink').darker(.35))
    .emit(part('scratches').where(() => how.stone.length > 0).shape(strip(scratches)).tint('ridge').shade('ink').tone('black'))
    .emit(part('laid').shape(blade({ length: .85, width: .07, curl: .1, belly: .4 }).steps(2)).marks('leaf').tint('straw').fade('light').shade('stain').tilt(({ i }) => 84 + 3 * (i % 3)).lift(.05).size(({ rng }) => rng(.7, 1.2)), points(laid))
})
// Pull it tight. Every point goes to the middle between its two neighbors, again and again, but it does not leave its lane.
const pulled = (way, ends, second, lane) => {
  const [a, b] = ends.map(second), n = Math.max(2, Math.round((b - a) * way.speed / .5))
  const mid = Array.from({ length: n + 1 }, (_, k) => { const s = mix(a, b, k / n), [x, z, turn] = way.at(s), q = turn * Math.PI / 180; return { s, x, z, right: [-Math.cos(q), Math.sin(q)], off: 0 } })
  const beside = ([x, z], m) => (x - m.x) * m.right[0] + (z - m.z) * m.right[1], where = m => [m.x + m.off * m.right[0], m.z + m.off * m.right[1]]
  ends.forEach((p, k) => { const m = mid[k * n]; if (typeof p[0] === 'number') m.off = beside(p, m) })
  const wides = mid.map(m => lane(m.s)), room = k => Math.max(wides[k], Math.abs(mid[0].off) - .16 * k, Math.abs(mid[n].off) - .16 * (n - k))          // it may begin or end farther away
  for (let round = 0; round < 300; round++) for (let k = 1; k < n; k++) { const [p, q] = [where(mid[k - 1]), where(mid[k + 1])]; mid[k].off = clamp(beside([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], mid[k]), -room(k), room(k)) }
  return mid.map(m => [...where(m), m.s])
}
// Once around a point beside the way, a little further inside at the end, and back to the way.
const ringed = (line, way, [s, side, radius]) => {
  const [x, z, turn] = way.at(s), q = turn * Math.PI / 180, right = [-Math.cos(q), Math.sin(q)], on = [Math.sin(q), Math.cos(q)], half = (radius + .6) / way.speed
  const loop = Array.from({ length: 41 }, (_, k) => { const t = k / 40 * 2.12 * Math.PI, r = radius - .34 * k / 40; return [0, 1].map(d => [x, z][d] + side * right[d] - Math.sign(side) * r * Math.cos(t) * right[d] + r * Math.sin(t) * on[d]).concat(s) })
  return [...line.filter(p => p[2] < s - half), ...loop, ...line.filter(p => p[2] > s + half)]
}
// The same line with points at equal distances, and its corners rounded.
const evenly = (line, step) => {
  const out = [line[0]]; let rest = step
  for (let k = 1; k < line.length; k++) { const [a, b] = [line[k - 1], line[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; rest <= l; rest += step) out.push(a.map((v, d) => mix(v, b[d], rest / l))); rest -= l }
  for (let round = 0; round < 5; round++) for (let k = 1; k < out.length - 1; k++) for (const d of [0, 1]) out[k][d] = mix(out[k][d], (out[k - 1][d] + out[k + 1][d]) / 2, .5)
  return out
}
// A strip of ground, made of cross-sections. It has the marks of the land and is drawn by the same pen, so nobody sees where it begins. Where a cross-section is missing, it is interrupted.
// row.worn says how trodden the ground is there, from 0 to 1.
const strip = rows => shape.from({ ...stateOf(shape('strip', () => {
  const s = new Sheet(); let run = []
  const close = () => { if (run.length > 1) { const first = s.along.length; for (const row of run) for (const p of row.toReversed()) s.vertex(p, 1 + (row.worn ?? 1), 0); s.weave(first, run.length, run[0].length, false) } run = [] }
  for (const row of rows) row ? run.push(row) : close()
  close(); return s
})), plain: true })
// #endregion
// #region cup
// full: whether something warm is in it. A cup that somebody left long ago is empty.
export const cup = asks('kit.cup', { size: 1, full: false, tint: 'petal', shade: 'stain', fade: null, tea: 'flower' }, ({ size, full, tint, shade, fade, tea }) => {
  const steam = part('steam').where(() => full).marks('veil').tint('foam').shade('foam').glow(.3).sway(2).lift(.16)
    .shape(tube([[0, 0, 0], [.03, .12, 0], [-.03, .26, .01], [.02, .42, 0]], u => .012 * (1 - u) + .002).sides(5).steps(12))
    .size(live(({ t, i }) => [1, .7 + .3 * Math.sin(1.3 * t + 2 * i), 1])).turn(({ i }) => 140 * i)
  return part('cup').size(size).marks('agate').grain(.8).tint(tint).shade(shade).fade(fade ?? tint)
    .shape(turned([[.05, 0], [.11, .02], [.15, .1], [.13, .17], [.11, .16], [.12, .1], [.05, .05], [0, .05]]).sides(22))
    .emit(part('tea').where(() => full).shape(orb({ size: .21, squash: .1, detail: 2 }))
      .tint(tea).fade('straw').glow(.25).lift(.13))
    .emit(steam, times(2))
})
// A feather that somebody has lost. It stands on its quill, and bends a little. It has dark bars, a few places where it has come apart, and down at the lower end.
export const feather = asks('kit.feather', { length: 1, wide: .19, bars: 7, tint: 'foam', bar: 'slate', quill: 'straw', bend: .5 }, ({ length: L, wide, bars, tint, bar, quill, bend }) => {
  const from = .2, spine = u => [bend * .12 * L * Math.sin(2.2 * u), L * u, bend * .3 * L * u * u], splits = [[.37, 1], [.58, -1], [.8, 1]]
  const reach = (u, side) => { const t = clamp((u - from) / (1 - from)), body = wide * L * Math.min(1, 2.4 * t ** .6) * Math.sqrt(1 - t ** 5) * (side > 0 ? 1 : .62); return body * splits.reduce((w, [at, s]) => s === side ? w * (1 - .75 * clamp(1 - Math.abs(u - at) / .014)) : w, 1) }
  const vane = (side, a, b) => sheet((v, w) => {          // the barbs do not stand straight out from the quill. They point upwards
    const u = a + (b - a) * v, [x, y, z] = spine(u), r = reach(u, side) * w; return [x + side * r, y + .55 * r, z - .22 * r - .006 * L * Math.sin(150 * u) * w]
  }, { rows: 16, columns: 5 })
  const n = 2 * bars + 1, piece = i => [from + (1 - from) * i / n, from + (1 - from) * (i + 1) / n]
  let all = part('feather').emit(part('quill').marks('plain').tint(quill).shade('stain').shape(tube(spine, u => .014 * L * (1.1 - u)).sides(7).steps(24)))
  for (let i = 0; i < n; i++) for (const side of [1, -1]) all = all.emit(part(i % 2 ? 'bar' : 'vane').marks('leaf').tint(i % 2 ? bar : tint).shade(i % 2 ? 'dark' : bar).fade(i % 2 ? bar : tint).shape(vane(side, ...piece(i))).sway(.25))
  return all.emit(part('down').marks('plain').tint(tint).shade(bar).fade(tint).shape(blade({ length: .17 * L, width: .016 * L, curl: 1.9 })).sway(1), aloft(Array.from({ length: 14 }, (_, i) => { const [x, y, z] = spine(.09 + .011 * i); return [x, y, z, i % 2 ? 90 + 9 * i : -90 - 7 * i] })))
})
// A flat stone with a hole in it, as one finds them on beaches. It stands on its edge. If the sun is low, its long shadow has a window of light in it.
export const holestone = asks('kit.holestone', { size: .4, hole: .3, tint: 'stone', shade: 'ridge' }, ({ size: s, hole, tint, shade }) => {
  const around = 2 * Math.PI
  return part('holestone').marks('stone').tint(tint).shade(shade).fade(tint).shape(sheet((v, w) => {
    const a = around * v - Math.PI / 2, c = Math.cos(a), q = Math.sin(a), out = .5 * s * (1 + .13 * Math.sin(a + .9) + .11 * Math.sin(2 * a + 2.4) + .05 * Math.sin(3 * a + .4)), r = .5 * s * hole * (1 + .1 * Math.sin(2 * a + 1)), up = .12 * s          // the hole is never quite in the middle
    const inner = [r * c * 1.12, up + r * q], outer = [out * c * 1.15, out * q], mid = [0, 1].map(i => (inner[i] + outer[i]) / 2), half = [0, 1].map(i => (outer[i] - inner[i]) / 2), k = Math.cos(around * w), thick = .11 * s * (1 + .2 * Math.sin(2 * a + 1))
    return [mid[0] + half[0] * k, .44 * s + mid[1] + half[1] * k, thick * Math.sign(Math.sin(around * w)) * Math.abs(Math.sin(around * w)) ** .8]
  }, { rows: 40, columns: 14 }))
})
// Something that the sea has brought: it lies on its side, half in the sand, and sand has washed up against it.
// colors go over everything that it is made of, one after the other. In quotation marks with a # they come from where it has been, and not from here. Nothing on it shines any more.
export const found = (thing, how = {}) => {
  const { colors = [], lies = 84, turn = 0, sunk = .06, wide = .5, side = 1 } = how, names = []
  const seen = p => { for (const { child } of stateOf(p).emits) if (child?.edit) { names.unshift(stateOf(child).alias ?? stateOf(child).name); seen(child) } }; seen(thing)
  const wash = (p, i) => (colors.length ? p.marks('plain').tint(colors[i % colors.length]).shade(colors[(i + 1) % colors.length]).fade(colors[(i + 2) % colors.length]) : p).glow(0)
  const washed = [...new Set(names)].reduce((p, name, i) => p.edit(name, c => wash(c, i + 1)), wash(thing, 0))
  // Low, rough at its edges, and of the same sand as everything around it, so that one does not see where it begins.
  const heap = (r, h) => part('washed up').marks('plain').shape(turned([[r * 1.25, -.03], [r, .004], [r * .75, h * .35], [r * .45, h * .8], [r * .2, h * .97], [0, h]]).rough(.02, 2).sides(32)).tint('turf').shade('under').fade('turf')
  return part('found').emit(part('laid').lift(-sunk).emit(washed.turn(turn).roll(0).tilt(lies)))
    .emit(heap(wide * .75, wide * .13).size([1.35, 1, .8]), points([[side * wide * .5, wide * .1]]))
}
// Steam above something hot, as one draws it: three strokes side by side that swing, thin at both ends. It is white everywhere, also where everything else is green. Each is a coil that turns slowly around itself, so the swing climbs upwards.
const vapour = (high, wide) => part('steam').marks('plain').tint('#fdf8ec').shade('#e6e2de').fade('#fdf8ec').glow(.35)
  .shape(tube(Array.from({ length: 13 }, (_, k) => { const u = k / 12, r = .02 + .012 * u; return [r * Math.sin(7.5 * u), high * u, r * Math.cos(7.5 * u)] }), u => .0015 + .0085 * Math.sin(Math.PI * u) ** .8).sides(6).steps(30))
  .follow(({ i }) => { const a = 2.1 * i + .5; return [wide * Math.sin(a), .03 * (i % 2), wide * Math.cos(a)] })
  .turn(live(({ t, i }) => 140 * i - 46 * t)).size(live(({ t, i }) => [1, .84 + .16 * Math.sin(.9 * t + 2.1 * i), 1]))
// Somebody has made tea for one who has not come yet. Its colors are its own and do not follow the place, so that one recognizes it: it is the same cup each time.
// Tall, with a handle that stands out from it, because one has to recognize it from twenty steps away.
export const warmcup = asks('kit.warmcup', { size: 1 }, ({ size }) => {
  const a = .61, u = [Math.cos(a), Math.sin(a)]
  const handle = [[.09, .075], [.17, .082], [.235, .105], [.245, .135], [.21, .168], [.15, .188], [.105, .19]].map(([d, y]) => [d * u[0], y, d * u[1]])
  const wall = turned([
    [0, 0], [.084, 0], [.099, .013], [.104, .04], [.106, .058], [.113, .08], [.11, .098], [.12, .12], [.124, .142], [.119, .162], [.128, .184], [.131, .207], [.129, .223],
    [.141, .233], [.142, .242], [.132, .248], [.116, .242], [.109, .22], [.103, .185], [.099, .145], [.09, .095], [.075, .062], [0, .05],
  ]).rough(.009, .08).sides(30)
  return part('cup').size(size).marks('agate').grain(.55).tint('#f2e3c6').shade('#c8452a').fade('#ee9a45')
    .shape(weld(wall, tube(handle, k => .026 - .008 * Math.sin(Math.PI * k)).sides(10).steps(22).rough(.007, .05)))
    .emit(part('lip').marks('plain').tint('#b63b25').shade('#7e2a1c').fade('#c8452a').shape(band(.131, .011, { sides: 8 }).rough(.008, .05)).lift(.242))
    .emit(part('foot').marks('plain').tint('#8f5536').shade('#5e3524').fade('#b06a3a').shape(band(.085, .011, { sides: 8 }).rough(.008, .05)).lift(.009))
    .emit(part('tea').shape(orb({ size: .21, squash: .06, detail: 2 })).tint('#ff9b42').fade('straw').glow(.3).lift(.221))
    .emit(vapour(.3, .05).lift(.25), times(3))
})
// The cup of somebody who goes ahead of you, by another potter: low and wide, matte cream with a brown lip. full: 1 is full and warm, .2 is what one leaves at the bottom, and 0 is empty.
export const teacup = asks('kit.teacup', { size: 1, full: 0 }, ({ size, full }) => {
  const body = turned([[0, .008], [.07, .008], [.075, 0], [.095, 0], [.128, .02], [.138, .06], [.14, .1], [.142, .13], [.156, .155], [.166, .168], [.148, .174], [.14, .158], [.132, .1], [.058, .06], [0, .055]]).rough(.015, .7).sides(22)
  // The ends of the handle widen and sink into the wall, so it has grown there and does not hang on it.
  const ear = tube([[.126, .168, 0], [.19, .172, 0], [.218, .11, 0], [.21, .045, 0], [.126, .03, 0]], u => .032 + .012 * (Math.exp(-24 * u) + Math.exp(-24 * (1 - u))) + .005 * Math.sin(u * Math.PI)).sides(8).steps(16)
  const deep = .062 + .03 * full, across = .13 + .09 * full
  return part('teacup').size(size).marks('plain').grain(.8).tint('#efdcc0').shade('#c9a06a').fade('#efe0c0').shape(body)
    .emit(part('handle').tint('#efdcc0').shade('#a97e46').fade('#efe0c0').marks('agate').grain(.8).shape(ear))
    // Where the thumb has pressed for years, the glaze is worn smooth. And one drop of glaze has run down from the lip.
    .emit(part('thumbprint').marks('plain').tint('#fff3da').shade('#c9a06a').shape(orb({ size: .05, squash: .3, detail: 2 })).lift(.196).follow(() => [.185, 0, 0]))
    .emit(part('drip').marks('plain').tint('#fff3da').shade('#c9a06a').shape(tube([[.158, .164, .05], [.156, .12, .048], [.151, .075, .046]], u => .006 * (1 - .6 * u)).sides(6).steps(8)))
    .emit(part('lip').marks('plain').tint('#a4713c').shade('#7a4a28').shape(turned([[.126, .157], [.152, .157], [.152, .176], [.126, .176]]).sides(22)))
    .emit(part('tea').where(() => full > 0).shape(orb({ size: across, squash: .09, detail: 2 })).tint('#ff9b42').fade('straw').glow(.3 * full).lift(deep))
    .emit(vapour(.26, .045).lift(.15).where(() => full > .6), times(3))
})
// #endregion
// #region shoes
// The shoes of people who have gone on barefoot: one pair for each size. Whoever is small has not put them down properly.
export const shoes = asks('kit.shoes', { sizes: [1.15, .95, .6], tints: ['stain', 'red', 'straw'], apart: .42 }, ({ sizes, tints, apart }) => {
  const sole = tube([[0, .05, -.13], [0, .055, 0], [0, .045, .15]], u => .056 + .018 * Math.sin(Math.PI * u) - .012 * u).sides(9).steps(8)
  const shaft = turned([[.062, 0], [.058, .07], [.064, .15], [.074, .19], [.056, .185], [.044, .09]]).sides(11)
  const one = i => part('shoe').marks('bark').tint(tints[i % tints.length]).shade('wine').shape(weld(sole, [shaft, { at: [0, .05, -.075] }]))
    .emit(part('lace').tint('foam').shade('stone').shape(band(.062, .012, { sides: 5 }).steps(9)).follow([0, .165, -.075]))
  return sizes.reduce((all, s, i) => { const small = s < .75
    return all.emit(part('pair').size(s).emit(one(i), spots([-.085, 0, 0, 6])).emit(small ? one(i).roll(82).lift(.06) : one(i), spots([small ? .17 : .085, 0, small ? .1 : .01, small ? 48 : -5])), spots([(i - (sizes.length - 1) / 2) * apart, 0, .05 * Math.sin(5 * i), [4, -9, 14][i % 3]])) }, part('shoes'))
})
// #endregion
// #region blankets
// Blankets around a fire, with the feet towards it. slept says in which of them somebody has slept. Beside those stands a cup that somebody has drunk. The others lie there as somebody has spread them out, with a warm cup beside them. beside: on which side of the blanket it stands, and handle: where its handle points, so that one sees both from the trail.
export const blankets = asks('kit.blankets', { slept: [true, true, true, false], sizes: [1, .7, .95, 1], tints: ['red', 'mint', 'slate', 'flower'], wide: 150, beside: .66, handle: 180 }, ({ slept, sizes, tints, wide, beside, handle }) => {
  const mat = box({ width: .84, height: .05, depth: 1.9, edge: .02 }), roll = tube([[-.3, .13, 1.7], [0, .12, 1.72], [.3, .13, 1.7]], .1).sides(10).steps(6)
  // u runs from the feet to the head, and v from one side to the other.
  const used = i => sheet((u, v) => { const far = 1.42 - .62 * v, z = .02 + u * far, out = .2 * u * u * (1 - v), fold = .05 + .11 * Math.abs(Math.sin(5.2 * u + 3.1 * v + 2 * i)) * (.35 + .65 * u) + .05 * noise(4 * u + 9 * i, 5 * v)
    return [.86 * (v - .5) - out + .05 * Math.sin(7 * u + i), .05 + fold * (1 - .7 * Math.abs(2 * v - 1) ** 6), z] }, { rows: 16, columns: 12 })
  const neat = sheet((u, v) => [.9 * (v - .5), .085 - .035 * Math.abs(2 * v - 1) ** 8, .02 + 1.28 * u], { rows: 6, columns: 10 }), turned_ = sheet((u, v) => [.9 * (v - .5), .1 - .035 * Math.abs(2 * v - 1) ** 8, 1.3 - .26 * u], { rows: 3, columns: 10 })
  // Rolled up and tied, ready to go on.
  const rolled = i => part('rolled').size(sizes[i % sizes.length]).marks('agate').grain(.4).tint(tints[i % tints.length]).shade('wine').fade('straw').shape(turned([[0, -.44], [.12, -.44], [.17, -.4], [.18, 0], [.17, .4], [.12, .44], [0, .44]]).sides(20)).lift(.18).tilt(90)
    .emit(part('strap').tint('stain').shade('dark').shape(turned([[.175, -.03], [.195, -.03], [.195, .03], [.175, .03]]).sides(20)), points([[0, 0], [0, 0]]), s => s.lift(({ i }) => [-.22, .22][i]))
  // The others have drunk theirs, and each cup says whose it is: one leaves a sip at the bottom, the smallest one has knocked it over, and one has rinsed it and turned it over to dry.
  const drunk = i => [part('a sip left').emit(teacup({ size: 1, full: .2 }).turn(150)), part('knocked over').emit(teacup({ size: 1 }).turn(-110).roll(94).lift(.15)), part('rinsed').emit(teacup({ size: 1 }).turn(200).roll(180).lift(.176))][i % 3]
  return slept.reduce((all, was, i) => { const a = (slept.length > 1 ? i / (slept.length - 1) - .5 : 0) * wide, s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180)
    if (was === 'rolled') return all.emit(rolled(i), points([[-.62 + .1 * (i % 2), .3 + .46 * i, 84 + 9 * (i % 3)]]))
    const bed = part('bed').size(sizes[i % sizes.length]).emit(part('mat').marks('agate').grain(.5).tint('straw').shade('stain').shape(mat).push(.95))
      .emit(part('roll').marks('agate').tint('foam').shade('stone').shape(roll)).emit(part('blanket').marks('agate').grain(.3).tint(tints[i % tints.length]).shade('wine').fade('straw').shape(was ? used(i) : neat))
    return all.emit(was ? bed.emit(drunk(i), points([[.66, 1.3]])) : bed.emit(part('edge').tint('foam').shade('stone').shape(turned_)).emit(warmcup({ size: 1.25 }), points([[beside, 1.3, handle]])), points([[.85 * s, .85 * c, a]])) }, part('blankets'))
})
// #endregion
// #region bench
// A plank on two stones, for so many people.
// #region snowpatch
// Snow that has begun to lie, or that is nearly gone: round lobes, white, and blue in the shade.
export const snowpatch = asks('kit.snowpatch', { wide: 1.2 }, ({ wide }) => {
  const lobe = (size, seed) => part('lobe').shape(orb({ size, squash: .17, bumps: .1, detail: 2, seed })).marks('plain').tint('#f4f6ff').shade('#a3aee8')
  return part('snowpatch').emit(lobe(.62 * wide, 3), points([[0, 0, 0]])).emit(lobe(.42 * wide, 5), points([[.4 * wide, .12 * wide, 50], [-.42 * wide, .1 * wide, 130]]))
    .emit(lobe(.28 * wide, 8), points([[.14 * wide, -.36 * wide, 20], [-.7 * wide, -.06 * wide, 80], [.66 * wide, -.1 * wide, 200]]))
})
// #endregion

// of: 'stone' is a slab that somebody has found. 'wood' is a plank that somebody has sawn off, with blunt ends.
export const bench = asks('kit.bench', { seats: 2, of: 'stone' }, ({ seats, of }) => {
  const long = .35 + .62 * seats
  const sawn = 1.04 * long, plank = of === 'wood' ? box({ width: .085, height: sawn, depth: .44, edge: .02 }) : stone({ width: long, height: .11, depth: .42, cuts: 7, block: 7, soft: .03, seed: 5 }).steps(4)
  const foot = stone({ width: .34, height: .34, depth: .38, cuts: 10, block: 4, seed: 8 }).steps(3)
  return part('bench')
    .emit(of === 'wood' ? wooden(part('plank')).shape(plank).follow(() => [sawn / 2, .36, 0]).roll(88.5) : wooden(part('plank')).shape(plank).lift(.3).roll(-1.5))          // the grain runs along it
    .emit(stony(part('foot')).shape(foot), points([[-long * .34, 0, 20], [long * .34, .02, 80]]))
})
// #endregion
// #region fireplace
// Stones around a fire. When it is out, the wood is black and the ash is cold.
export const fireplace = asks('kit.fireplace', { lit: true, size: 1 }, ({ lit, size }) => {
  const flame = part('flame').where(() => lit).shape(blade({ length: .62, width: .24, curl: .3, belly: .3, fold: .1 }))
    .tint('flower').fade('light').glow(1).lift(.08).tilt(({ i }) => 6 + 5 * i)
    .size(live(({ t, i }) => [.8, .8 + .3 * Math.sin(9 * t + 2 * i) + .15 * Math.sin(23 * t + i), .8]))
  const ash = part('ash').shape(orb({ size: .72, squash: .12, bumps: .2, detail: 2 }))
    .tint(lit ? 'red' : 'slate').fade(lit ? 'flower' : 'stone').shade(lit ? 'wine' : 'ridge').glow(lit ? .9 : 0)
  const log = part('log').shape(tube([[0, .02, .36], [0, lit ? .3 : .14, 0]], .05).sides(6))
    .marks('bark').tint(lit ? 'dark' : 'ink').shade('ink')
  const it = part('fireplace').size(size)
    .emit(kit.boulder({ size: .24 }).detail(.1).size(({ rng }) => rng(.8, 1.1)), ring(9, { radius: .44 }))
    .emit(ash).emit(log, ring(lit ? 5 : 3, { radius: .02 }))
    .emit(flame, ring(5, { radius: .07 }))
  return lit ? it.voice(voices.fire()) : it
})
// #endregion
// #region ropecoil
export const ropecoil = asks('kit.ropecoil', { turns: 4, size: 1 }, ({ turns, size }) => {
  // Round and round, a little higher every time, and the last piece lies loose on the ground.
  const wound = u => {
    const a = u * turns * 2 * Math.PI, r = .3 + .05 * Math.sin(3 * a) - .02 * u, [x, z] = [r * Math.sin(a), r * Math.cos(a)]
    return u > .97 ? [x + (u - .97) * 9, .04, z] : [x, .05 + .055 * turns * u + .02 * Math.sin(2.3 * a), z]
  }
  return part('ropecoil').size(size).marks('bark').grain(2).tint('straw').shade('stain')
    .shape(tube(wound, .032).sides(6).steps(26 * turns))
})
// #endregion
// #region ladder
export const ladder = asks('kit.ladder', { high: 3, lean: 16 }, ({ high, lean }) => {
  const n = Math.max(2, Math.round(high / .34)), side = s => [[s * .24, -.1, 0], [s * .2, high, 0], .032]
  const rungs = Array.from({ length: n }, (_, i) => {
    const y = (i + .7) * high / n, w = mix(.24, .2, y / high) + .04
    return [[-w, y, 0], [w, y + .015, 0], .022]
  })
  return wooden(part('ladder')).tilt(-lean).shape(bars([side(-1), side(1), ...rungs], { sides: 6 }))
})
// #endregion
// #region pegs
// A board with pegs for hats. hats says for every peg whether one hangs there. A lambda can say it, too, from 0 to 1, while the world runs.
export const pegs = asks('kit.pegs', { hats: [true, false], high: 1.15 }, ({ hats, high }) => {
  const long = .55 * hats.length + .12, at = i => (i - (hats.length - 1) / 2) * .55
  const pole = (x, over) => [[x, -.15, 0], [x, high + over, 0], .035]
  const peg = wooden(part('peg')).shape(tube([[0, 0, 0], [0, .03, .1], [0, .09, .14]], .018).sides(6)).tint('straw')
  const board = part('pegs')
    .emit(wooden(part('pole')).shape(bars([pole(-long * .42, .16), pole(long * .42, .1)], { sides: 7 })))
    .emit(wooden(part('board')).shape(box({ width: long, height: .15, depth: .05, edge: .015 })).lift(high - .06))
    .emit(peg.follow(({ i }) => [at(i), high + .02, .02]), times(hats.length))
  // The first hat has no ribbon, so that one can tell them apart.
  const hung = (is, i) => there(hat({ ribbon: i ? 'red' : null }), is).follow([at(i), high - .22, .16]).tilt(62)
  return hats.reduce((all, is, i) => is ? all.emit(hung(is, i)) : all, board)
})
// #endregion
// #region boat
// A small boat for one, drawn up onto the sand.
export const boat = asks('kit.boat', { long: 3.2 }, ({ long }) => {
  // A point of the hull. u runs from end to end, and v from one side over the keel to the other.
  const at = (u, v) => {
    const x = 2 * u - 1, side = 2 * v - 1, end = Math.abs(x)
    const wide = .62 * (1 - end ** 2.6) + .02, deep = .46 * (1 - end ** 4), up = .34 * end ** 2.4
    return [wide * Math.sin(side * 1.35) / Math.sin(1.35), .5 + up - deep * Math.cos(side * 1.45) ** .8, x * long / 2]
  }
  const rail = ({ i }) => tube(u => { const p = at(u, i); return [p[0], p[1] + .01, p[2]] }, .035).sides(6).steps(26)
  const paddle = { at: [0, 0, 1], tilt: 90 }, oar = weld(tube([[0, 0, -1.2], [0, 0, 1.1]], .024).sides(6),
    [blade({ length: .55, width: .17, curl: 0, belly: .6 }), paddle])
  return part('boat').tilt(-3).roll(8)
    .emit(part('hull').shape(sheet((u, v) => at(u, v), { rows: 26, columns: 14 }))
      .marks('bark').grain(1.4).tint('flower').fade('straw').shade('wine'))
    .emit(wooden(part('rail')).shape(rail), times(2))
    .emit(wooden(part('seat')).shape(box({ width: 1.02, height: .05, depth: .24, edge: .015 }))
      .follow(({ i }) => [0, .4, [-.62, .5][i]]), times(2))
    .emit(wooden(part('oar')).shape(oar).follow([.2, .56, .1]).turn(7).tilt(3))
})
// #endregion

// #region ropecorner
// A rock at a narrow corner, around which something long was pulled. It has cut notches, one above the other, only on the side where it ran, and they are polished.
// Then somebody put a round log there, upright, so that it ran around the log instead. The path goes by on the side of x.
export const ropecorner = asks('kit.ropecorner', { high: 1.9, notches: 3 }, ({ high, notches }) => {
  const at = i => .5 + .3 * i + .06 * Math.sin(3 * i + 1), wide = u => .66 - .14 * u - .5 * Math.max(0, u - .8) ** 1.6
  // Seen from above: how much does this side look towards the path? And how deep is the rock cut at this height?
  const side = v => ease(.3, .8, Math.cos(2 * Math.PI * (v - .11))), cut = y => Array.from({ length: notches }, (_, i) => .13 * Math.exp(-(((y - at(i)) / .055) ** 2))).reduce((a, b) => a + b, 0)
  const nose = tube([[-.12, -.5, 0], [.02, high * .4, .02], [-.1, high, 0]], wide).sides(30).steps(64).swell((u, v) => (1 + .09 * Math.sin(6 * Math.PI * v + 1.2) + .05 * Math.sin(9 * u + 4 * Math.PI * v)) * (1 - 1.7 * cut(u * (high + .5) - .5) * side(v)))
  const shine = ({ i }) => tube(Array.from({ length: 7 }, (_, k) => { const a = .69 + (k - 3) * .2, r = wide((at(i) + .5) / (high + .5)) - .062; return [r * Math.cos(a) - .01, at(i), r * Math.sin(a)] }), u => .034 * Math.sin(Math.PI * u) ** .5).sides(6)
  const log = tube([[0, -.3, 0], [.015, .8, 0], [0, 1.66, .02]], u => .115 - .012 * u - .03 * Math.exp(-(((u - .52) / .12) ** 2))).sides(16).steps(22)
  return part('ropecorner')
    .emit(stony(part('nose')).shape(nose))
    .emit(part('shine').shape(shine).tint('foam').fade('light').shade('stone').glow(.3), times(notches))
    .emit(wooden(part('roller')).shape(log).follow([.68, 0, -.34]).roll(-2)
      .emit(part('worn').shape(band(.1, .02)).tint('straw').fade('light').shade('wood').lift(({ i }) => .62 + .11 * i), times(3)))
    .emit(kit.boulder({ size: .24 }).detail(.1), spots([.5, 0, -.08], [.47, 0, -.58], [.76, 0, -.62]))
})
// #endregion

// #region nightcamp
// Two people have spent a night here. The fire is cold, both seats are still there, and one of them has forgotten a cup.
export const nightcamp = asks('kit.nightcamp', { cup: 'mint' }, ({ cup: tint }) => {
  const seat = wooden(part('seat')).shape(tube([[0, -.1, 0], [0, .36, 0]], u => .25 - .02 * u).sides(13).steps(3).rough(.05, .5))
    .emit(part('cutface').marks('agate').grain(1.2).tint('straw').fade('wood').shade('stain').shape(turned([[.235, 0], [.12, .012], [0, .014]]).sides(13)).lift(.355))
  return part('nightcamp').emit(fireplace({ lit: false, size: 1.25 }))
    .emit(seat, points([[-1.05, .7, 20], [.55, -1.1, 80]]))
    .emit(cup({ tint, size: 1.25 }).tilt(82).lift(.12), points([[1.15, -.5, 20]]))
})
// #endregion

// #region lamptail
// A small shy animal that carries a light on its tail. The more it trusts somebody (self.trust, from 0 to 1), the higher it holds its head, the farther its ears stand up, and the brighter its light is.
export const lamptail = asks('kit.lamptail', { tint: 'wood', shade: 'stain' }, ({ tint, shade }) => {
  const calm = c => { let who = c.up; while (who && who.self?.trust === undefined) who = who.up; return clamp(who?.self.trust ?? 0) }, furry = p => p.marks('skin').tint(tint).shade(shade)
  // It hops: the faster it goes, the higher.
  const hop = ({ up, t }) => { const { x = 0, z = 0 } = up.self?.velocity ?? {}; return .2 * clamp(Math.hypot(x, z) / 1.6) * Math.abs(Math.sin(6.5 * t)) }
  const ear = part('ear').shape(blade({ length: .5, width: .15, curl: .7, belly: .5 }).steps(4)).tint('petal').fade('flower').shade('wine').tilt(live(c => 104 - 78 * calm(c)))
  // The head turns to whoever is near, as far as a neck can turn. When it is no longer afraid, it asks something, and when it trusts somebody, it purrs. Each of them only once.
  const gaze = ({ self, near, dt, send }) => {
    const [you] = near('traveler', 40), a = you ? Math.atan2(you.to.x, you.to.z) - (self.heading ?? 0) : 0, wants = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.3, 1.3)
    self.gaze = mix(wants, self.gaze ?? 0, Math.exp(-5 * dt))
    const said = (self.trust > .4) + (self.trust > .9); if (said > (self.said ?? 0)) { self.said = said; send(['asks', 'purrs'][said - 1]) }
  }
  const head = furry(part('head')).shape(orb({ size: .42, detail: 2 })).follow(live(c => [0, .2 + .3 * calm(c), .32])).turn(live(c => (c.up.up?.self?.gaze ?? 0) * 180 / Math.PI))
    .emit(part('look').shape(orb({ size: .085, detail: 1 })).tint('ink').tone('black'), spots([-.1, .22, .16], [.1, .22, .16]))
    .emit(ear, spots([-.12, .33, -.04, -150], [.12, .33, -.04, 150]))
  return part('lamptail').state({ trust: 0 }).act(gaze)
    .voice('asks', voices.call({ long: .09, says: 'ask' }).far(9)).voice('purrs', voices.call({ long: .2, says: 'purr' }).far(8))
    .emit(part('hop').lift(live(hop))
    .emit(furry(part('body')).shape(orb({ size: .68, squash: .8, bumps: .05, detail: 2 })).lift(live(c => .05 + .07 * calm(c) + .015 * Math.sin(3 * c.t)))).emit(head)
    .emit(furry(part('paw')).shape(orb({ size: .19, squash: .7, detail: 1 })), spots([-.17, 0, .22], [.17, 0, .22], [-.19, 0, -.16], [.19, 0, -.16]))
    .emit(part('tail').shape(tube([[0, .2, -.26], [0, .34, -.58], [0, .86, -.68]], u => .06 - .04 * u).sides(6).steps(8)).tint(shade))
    .emit(part('spark').shape(orb({ size: .2, detail: 2 })).tint('flower').fade('light').glow(live(c => .2 + .8 * calm(c))).follow([0, .84, -.68])))
})
// #endregion

// #region seedflower
// A small flower with a lit heart, light enough to stand in long rows. It grows wherever a rain carrier has gone by, because that is where its seeds fall.
export const seedflower = asks('kit.seedflower', { height: .5 }, ({ height }) => {
  const stem = tube([[0, -.05, 0], [.02, height * .5, .01], [0, height, .03]], u => .018 - .006 * u).sides(5).steps(6)
  const corolla = part('corolla').shape(blade({ length: .2, width: .1, curl: .7, belly: .55 }).steps(3)).marks('leaf')
    .tint('flower').fade('petal').shade('wine').lift(height - .01).tilt(62)
  return part('seedflower').size(({ rng }) => rng(.75, 1.25)).turn(({ rng }) => rng(360))
    .shape(stem).tint('under').shade('deep').sway(.5)
    .emit(corolla, ring(5, { radius: .02 }))
    .emit(part('heart').shape(orb({ size: .1, detail: 1 })).tint('flower').fade('light').glow(.95).lift(height + .04))
})
// #endregion

// #region feathergrass
// A tuft of high grass. Each stalk carries a feather that catches the light, and all of them bow to the same wind.
export const feathergrass = asks('kit.feathergrass', { height: 1.1, stalks: 6 }, ({ height, stalks }) => {
  const feather = part('feather').shape(blade({ length: .5, width: .13, curl: .5, belly: .4 }).steps(3))
    .tint('straw').fade('light').shade('stain')
  const stalk = part('stalk').shape(blade({ length: 1, width: .035, curl: .35, belly: .3 }).steps(3))
    .size(({ rng }) => height * rng(.7, 1.1)).tilt(({ rng }) => rng(4, 20)).tint('stain').fade('straw').shade('stain')
    .emit(feather, tip())
  // Four tufts are made, and every copy is one of them.
  const tuft = part('tuft').emit(stalk, ring(stalks, { radius: .09 }))
  return part('feathergrass').shape(variety(4, seed => melt(tuft, { seed })))
    .marks('leaf').tint('straw').fade('light').shade('stain').sway(2.2).size(({ rng }) => rng(.8, 1.25))
})
// #endregion
// #region glowthread
// A thread that hangs from a rock, with drops of light on it. Small flies take them for stars.
export const glowthread = asks('kit.glowthread', { long: [.6, 2.4], drops: 5 }, ({ long, drops }) => {
  const [least, most] = long, thread = tube([[0, 0, 0], [.004, -.5, 0], [0, -1, 0]], .006).sides(3).steps(4)
  // The thread is made longer, and its drops stay round.
  const round = ({ up }) => { const [, y] = up.paint?.size ?? [1, 1, 1]; return [1, 1 / y, 1] }
  const drop = part('drop').shape(orb({ size: .055, detail: 0 })).tint('light').fade('foam')
    .glow(live(({ t, i, up }) => .75 + .25 * Math.sin(.7 * t + 1.7 * i + 3 * (up.i ?? 0))))
    .follow(({ i }) => [0, -(i + 1) / drops, 0]).size(round)
  return part('glowthread').size(({ rng }) => [1, least + (most - least) * rng() ** 1.5, 1])
    .shape(thread).tint('foam').shade('water').sway(1.2).emit(drop, times(drops))
})
// #endregion
// #region waymark
// A stone that somebody has put up beside a road, with a ring around its neck and a bowl on its head. The bowl is as high as the ones who are meant to drink from it.
export const waymark = asks('kit.waymark', { high: 5 }, ({ high }) => {
  const pier = stone({ width: .95, height: high * 1.05, depth: .75, taper: .3, cuts: 13, block: 5, seed: 61 }).steps(3)
  const basin = turned([[0, -.3], [.3, -.26], [.52, -.02], [.86, .3], [.8, .33], [.5, .17], [0, .1]]).ridges(7, .03).sides(28)
  return part('waymark')
    .emit(stony(part('pier')).shape(pier))
    .emit(part('collar').shape(turned([[.4, -.09], [.47, -.05], [.47, .05], [.4, .09]]).sides(16))
      .marks('stone').tint('slate').shade('ridge').lift(high * .74))
    .emit(stony(part('basin')).shape(basin).lift(high - .08))
    .emit(part('rainwater').shape(orb({ size: 1.24, squash: .05, detail: 2 }))
      .marks('agate').grain(.4).tint('water').fade('foam').lift(high + .14))
})
// #endregion

// ---------------------------------------------------------------- somebody

// #region neighbor
// Somebody of the size of a traveler. self.sits goes from 0, standing, to 1, sitting. self.looks says how far the head is raised, from 0 to 1.
// self.holds: a hat in the hands. self.greets: the lamp is held out and swung, up over the hat and down again. All of them from 0 to 1.
export const neighbor = asks('kit.neighbor', { tint: 'mint', shade: 'deep', wears: true, lamp: false }, ({ tint, shade, wears, lamp }) => {
  const low = ({ up }) => -.24 * clamp(up.self?.sits ?? 0), raised = ({ up }) => clamp(up.self?.looks ?? 0)
  // The neck bends, and the head and the hat on it go along.
  const head = part('neck').lift(live(c => .7 + low(c))).tilt(live(c => -27 * raised(c)))
    .emit(part('head').shape(orb({ size: .2 })).tint('ink').tone('black').lift(.05))
    .emit(hat().as('worn').where(() => wears).lift(.15).tilt(-4))
  return part('neighbor').state({ sits: 0, looks: 0, holds: 0, greets: 0 })
    .emit(part('cloak').shape(turned([[.05, 0], [.27, .02], [.25, .2], [.17, .52], [.13, .68], [.09, .76]]).ridges(7, .07).sides(28)).marks('skin').tone('strokes').tint(tint).shade(shade).fade('foam').sway(.1)
      .size(live(c => { const s = clamp(c.up.self?.sits ?? 0); return [1 + .16 * s, 1 - .3 * s, 1 + .2 * s] })))
    .emit(part('scarf').shape(tube([[-.13, 0, .05], [0, -.02, .13], [.13, 0, .05], [.1, 0, -.09], [-.1, 0, -.09], [-.13, 0, .05]], .045).sides(7)).marks('bark').tint('flower').shade('wine').lift(live(c => .66 + low(c))))
    .emit(head)
    .emit(part('handlamp').where(() => lamp).shape(turned([[.05, 0], [.1, .04], [.12, .12], [.09, .2], [.03, .23]]).sides(14)).tint('flower').fade('light').follow(live(({ up, t }) => { const g = up.self?.greets ?? 0; return [.3 + .26 * g, .34 + .92 * g * (.5 - .5 * Math.cos(2.4 * t)), .12] })).size(live(({ up }) => 1 + .5 * (up.self?.greets ?? 0))).glow(live(({ up }) => up.self?.lamp ?? 1)))
    .emit(there(hat({ ribbon: 'red' }).as('held'), ({ up }) => up.self?.holds ?? 0).follow([0, .43, .2]).tilt(66))
})
// #endregion

// ---------------------------------------------------------------- locations and the ways between them

// #region terraces
// A realm (realm.js) in stone and wood: a tower of rock for every location, stairs for every way, a ladder for a short cut, a gate for a gate. base: how deep the rocks reach.
export const terraces = asks('kit.terraces', { base: -4, tint: 'stone' }, (r, { base, tint }) => {
  const names = Object.keys(r.at), spots_ = Object.values(r.at), all = r.flights, long = f => Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1], f.to[2] - f.from[2]), turn = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI
  const rock = part('rock').marks('stone').tint(tint).shade('ridge').shape(({ i }) => { const y = spots_[i][1] - base; return turned([[FLOOR * 1.25, -y], [FLOOR * (.86 + .1 * Math.sin(3 * i)), -y * .62], [FLOOR * .8, -y * .3 - .6], [FLOOR * 1.02, -.7], [FLOOR * 1.08, -.18], [FLOOR * .98, 0], [0, .02]]).ridges(9, .05, 3 + i).rough(.12, 1.1).sides(36) })
    .emit(part('top').shape(turned([[FLOOR * .97, -.02], [FLOOR * .8, .05], [0, .07]]).rough(.04, .8).sides(30)).marks('skin').tone('specks').tint('lawn').shade('under').fade('turf'))
  // Where a ladder stands, a gangway leads from its foot to the shore, and a short one from its top to the floor above.
  const dry = ([x, y, z]) => [x, y + .13, z], walks = all.flatMap(f => f.foot ? [{ from: dry(f.foot), to: dry(f.to) }, { from: f.from, to: f.over }] : [f])
  // One step for every half meter of the way.
  const steps = walks.flatMap(f => Array.from({ length: Math.max(3, Math.round(long(f) / .5)) }, (_, k, n = Math.max(3, Math.round(long(f) / .5))) => { const u = (k + .5) / n; return [mix(f.from[0], f.to[0], u), mix(f.from[1], f.to[1], u) - .1, mix(f.from[2], f.to[2], u), turn(f.from, f.to)] }))
  const stairs = walks, cuts = all.filter(f => f.foot), beam = f => bars([-.62, .62].map(q => { const a = turn(f.from, f.to) * Math.PI / 180, x = q * Math.cos(a), z = -q * Math.sin(a); return [[f.from[0] + x, f.from[1] - .16, f.from[2] + z], [f.to[0] + x, f.to[1] - .16, f.to[2] + z], .07] }), { sides: 6 })
  return part('terraces')
    .emit(rock, aloft(spots_.map(([x, y, z], i) => [x, y, z, 37 * i])))
    .emit(wooden(part('stair')).shape(({ i }) => box({ width: 1.45 + .1 * Math.sin(7 * i), height: .09, depth: .4, edge: .02 })).turn(({ rng }) => rng(-2, 2)), aloft(steps))
    .emit(wooden(part('stringer')).shape(({ i }) => beam(stairs[i])), times(stairs.length))
    .emit(wooden(part('ladder')).shape(({ i }) => { const f = cuts[i], a = turn(f.foot, f.from) * Math.PI / 180, s = [Math.cos(a), -Math.sin(a)], y0 = f.foot[1], y1 = f.over[1] + .9, n = Math.round((y1 - y0) / .36); return bars([...[-.34, .34].map(q => [[f.foot[0] + q * s[0], y0 - .5, f.foot[2] + q * s[1]], [f.over[0] + q * s[0], y1, f.over[2] + q * s[1]], .075]), ...Array.from({ length: n }, (_, k) => { const y = y0 + (k + .6) * (y1 - y0) / n; return [[f.foot[0] - .38 * s[0], y, f.foot[2] - .38 * s[1]], [f.foot[0] + .38 * s[0], y, f.foot[2] + .38 * s[1]], .045] })], { sides: 5 }) }).tint('red').shade('wine'), times(cuts.length))
    .emit(part('gateway').emit(wooden(part('gatepost')).shape(tube([[0, -.4, 0], [0, 1.9, 0]], .1).sides(7)), points([[-.8, 0], [.8, 0]])).emit(wooden(part('gatebeam')).shape(tube([[-1.05, 1.85, 0], [1.05, 1.85, 0]], .09).sides(7))).emit(part('grille').marks('iron').tint('slate').shade('ridge').shape(bars(Array.from({ length: 7 }, (_, i) => [[-.7 + .233 * i, .05, 0], [-.7 + .233 * i, 1.75, 0], .03]), { sides: 5 }))),
      aloft(all.filter(f => f.kind === 'gate').map(f => [mix(f.from[0], f.to[0], .5), mix(f.from[1], f.to[1], .5), mix(f.from[2], f.to[2], .5), turn(f.from, f.to)])))
    .emit(kit.lamp({}), aloft(names.filter(n => all.some(f => f.needs === n)).map(n => [r.at[n][0] + .8, r.at[n][1], r.at[n][2], 0]))) })
// #endregion

// ---------------------------------------------------------------- the large ones

// #region harp
// A horn that comes out of the sea, and nineteen strings, as in chapter 24. tones: how often each of them swings in a second. without: the numbers of those that are gone.
// Now and then a gust runs along the strings, and each of them sings when it gets there: step seconds after the one before. reach: how far along the harp it comes, from 0 to 1.
// Whoever walks past a string wakes it as well, but softly. far: from how far away one can just hear it. reach and far may be lambdas.
const HORN = curve([[8.6, -1.5, 0], [9.2, 5, 0], [7.2, 11.4, 0], [2, 15.2, 0], [-4.4, 14.6, 0], [-9, 10.4, 0], [-11, 5, 0]])
const upper = k => HORN(.24 + .7 * k), lower = k => [6.4 - 12 * k, 0, 0]
// The wind of a world: when did the last gust begin? wakes: somebody has woken the wind, and it comes after so many seconds.
const windOf = world => world.gusts ??= { began: world.now - 1e6, next: world.now + 3, round: 0 }
export const harp = asks('kit.harp', { tones: null, without: [11], every: 24, step: .42, reach: 1, far: 70 }, how => {
  const { tones, without, every, step, reach, far } = how
  const tone = i => { const [x, y] = upper(i / 18); return tones ? tones[i] : 5200 / (2 * Math.hypot(x - lower(i / 18)[0], y)) }
  // How far along the row is whoever walks here? If that number goes past a string, the string sings.
  const passing = ({ self, k, near, up: { m } }) => {
    const [who] = near('traveler', 30), x = who?.self ? who.self.at.x - m[12] : 0, z = who?.self ? who.self.at.z - m[14] : 0
    const by = who?.self && Math.abs(x * m[8] + z * m[10]) < 4 ? x * m[0] + z * m[2] - lower(k)[0] : null, was = self.by
    self.by = by; return by !== null && was !== null && by * was <= 0 && Math.abs(by) < 1.5
  }
  // All strings have the same shape, one meter of wire. Each is leaned over and made as long as it has to be.
  const lean = k => { const [x, y] = upper(k), [foot] = lower(k); return { long: Math.hypot(x - foot, y), roll: Math.atan2(foot - x, y) * 180 / Math.PI } }
  const wire = part('wire').tint('light').shade('water').shape(tube([[0, 0, 0], [0, 1, 0]], .045).sides(6).steps(4))
    .follow(({ up }) => lower(up.k)).roll(({ up }) => lean(up.k).roll).size(({ up }) => [1, lean(up.k).long, 1])
    .glow(live(({ up }) => .08 + .8 * (up.self?.shines ?? 0)))
  const string = part('string').where(({ i }) => !without.includes(i)).emit(wire).state({ rung: -99, round: 0, by: null })
    .act(c => {
      const { self, t, i, k, world, walked, send } = c, wind = windOf(world), passed = passing(c)
      const blown = self.round !== wind.round && t >= wind.began + step * i; if (blown) self.round = wind.round
      if (passed) wind.next = Math.max(wind.next, t + 8)          // the wind waits while somebody plays
      const sings = passed || blown && k <= resolve(reach, { walked, t, world })
      if (sings && t - self.rung > .8) { self.rung = t; self.brushed = passed; send('sings') }
      self.shines = Math.exp(1.5 * (self.rung - t))          // kept here, because the clock of the picture may be behind the clock of the world
    })
    .voice('sings', c => sung(tone(c.i), 5).far((c.self?.brushed ? .4 : 1) * resolve(far, c)))
  const gusts = part('gusts').act(({ world, t, heard }) => {
    const wind = windOf(world); if (heard('wakes')) wind.next = t + 2.4
    if (t >= wind.next) { wind.began = t; wind.round++; wind.next = t + every }
  })
  // Where a string is gone, both of its ends are still there: one hangs from the horn, and one stands at its peg. The cuts are clean and bright.
  const cut = part('cut').shape(orb({ size: .19, squash: .34, detail: 2 })).tint('light').glow(1)
  const above = ({ i }) => { const [x, y] = upper(without[i] / 18); return tube([[x, y, 0], [x + .05, y - .5, .02], [x + .2, y - .95, .1], [x + .12, y - 1.3, .22]], .04).sides(6).steps(10) }
  const below = ({ i }) => { const k = without[i] / 18, [x] = lower(k), a = lean(k).roll * Math.PI / 180, on = s => [x - s * Math.sin(a), s * Math.cos(a), 0]; return tube([on(0), on(.3), [on(.6)[0], .58, .05]], .06).sides(8).steps(6) }
  const horn = tube(HORN, u => 1.5 * (1 - u) ** .8 + .1).ridges(3, .06, 16).rough(.08, 1.6).sides(24).steps(90)
  return part('harp')
    .emit(part('horn').marks('mossy').tint('stone').shade('ridge').shape(horn))
    .emit(string, times(19)).emit(gusts)
    .emit(part('stump').shape(above).tint('light').shade('water').sway(1).emit(cut, tip()), times(without.length))
    .emit(part('stub').shape(below).tint('light').shade('water').emit(cut, tip()), times(without.length))
    .emit(part('knot').shape(orb({ size: .24, detail: 1 })).marks('bark').tint('straw').shade('stain')
      .follow(({ i }) => [lower(i / 18)[0], .1, 0]), times(19))
})
// The tone of a string in the wind: it swells, and falls silent again.
const sung = (tone, lasts) => voices.string({ long: 1, fast: 2 * tone, at: .45, bright: .3, lasts })
  .with(voices.airs({ tone, lasts, gust: ({ k }) => .34 * Math.sin(Math.PI * Math.min(1, 1.15 * k) ** .5) }), .6)
// #endregion

// #region halfbridge
// An old bridge of stone whose middle has fallen. Between its two ends one string is stretched, and planks lie beside it. The deck is at a height of 0, and x runs along it.
// span: from cliff to cliff. gap: what is missing. tone: how often the string swings in a second. It sings when the gust has passed so many strings of the harp (after), and when somebody
// steps on it for the first time. That wakes the wind, and the world remembers it as world.called. self.rung says how strongly it has been struck, from 0 to 1.
export const halfbridge = asks('kit.halfbridge', { span: 40, gap: 15, wide: 3.4, mended: true, tone: null, after: 11, step: .42, far: 170 }, ({ span, gap, wide, mended, tone, after, step, far }) => {
  const end = gap / 2, wall = span / 2, long = wall - end, slabs = 4, each = long / slabs
  const bow = curve([[wall + 1.2, -12.5, 0], [wall - 1.2, -8.2, 0], [mix(end, wall, .5), -3.6, 0], [mix(end, wall, .18), -1.95, 0], [end - .1, -1.45, 0]])
  const half = part('half')
    .emit(stony(part('bow')).shape(tube(bow, u => [1.35, 1.5 - .75 * u]).sides(14).steps(40).ridges(4, .05).rough(.1, .9)).fade('stone'))
    .emit(stony(part('slab')).shape(({ i }) => box({ width: each * .985, height: .55, depth: wide * (1 + .05 * (i % 2)), edge: .09 })).follow(({ i }) => [wall - each * (i + .5), -.55 - .03 * (i % 2), 0]).roll(({ i }) => i === slabs - 1 ? -2.4 : 0).turn(({ i }) => [1, -1.5, .8, -2][i]), times(slabs))
    .emit(stony(part('pillar')).shape(({ i }) => { const x = [wall - 2.2, wall - 5.2, wall - 8.2][i], y = [-6.8, -3.6, -2.2][i]; return tube([[x, y - 1, 0], [x, (y - .3) / 2, 0], [x, -.3, 0]], u => .52 + .22 * (2 * u - 1) ** 2).sides(10).steps(12) }), times(3))
    .emit(stony(part('kerb')).shape(({ i }) => stone({ width: .5, height: .62, depth: .4, taper: .3, cuts: 12, seed: 40 + i }).steps(3)).follow(({ i }) => [wall - 1 - Math.floor(i / 2) * 3.4, -.05, (i % 2 ? 1 : -1) * (wide / 2 - .2)]).tilt(({ i }) => [2, -3, 0, 4, -6, 9, 0, 3][i] ?? 0), times(8))
    .emit(kit.curtain({ length: [1, 4.5] }).tilt(180), spots([end + .6, -1.9, -.7], [end + 1.8, -2.2, .6], [mix(end, wall, .45), -4, -.8], [mix(end, wall, .7), -6.6, .8]))
    .emit(kit.moss({ size: .7, detail: 2 }).lift(-.05), spots([end + .9, 0, 1.5], [mix(end, wall, .5), 0, -1.6], [wall - 2, 0, 1.4]))
  const planks = Math.round(gap / .56), bridge = !mended || !tone ? part('halfbridge') : part('halfbridge').state({ rung: 0, round: 0 })
    .act(({ self, t, dt, near, send, world, up }) => {
      const wind = windOf(world), blown = self.round !== wind.round && t >= wind.began + step * after; if (blown) self.round = wind.round
      const on = self.on = near('traveler', gap).some(({ to, far }) => Math.abs(to.y * far) < 2 && Math.hypot(to.x, to.z) * far < end), first = on && !world.called; if (first) { world.called = t; send('wakes') }
      if (blown || first) { self.rung = 1; send('sings') } self.rung = Math.max(on ? .12 : 0, self.rung * Math.exp(-.55 * dt))
    })
    .voice('sings', ({ self }) => sung(tone, 7).far((self?.on ? .15 : 1) * far))          // under one's feet it need not reach far
  return bridge
    .emit(half, spots([0, 0, 0], [0, 0, 0, 180]))
    .emit(part('span').where(() => mended)
      .emit(part('longstring').shape(rope([-end - .5, .06, 0], [end + .5, .06, 0], { sag: 0, thick: .045 })).tint('light').shade('water').glow(live(c => .22 + 1.5 * (c.up.up.self?.rung ?? 0))))
      .emit(wooden(part('plank')).shape(box({ width: .42, height: .07, depth: wide / 2 - .2, edge: .015 })).size(({ i }) => [1 + .17 * Math.sin(5 * i), 1, 1 + .07 * Math.sin(9 * i)]).tint(({ rng }) => rng.pick(['wood', 'stain', 'wood', 'barkHi'])).follow(({ i }) => [-end + (Math.floor(i / 2) + .5) * gap / planks, -.06, (i % 2 ? 1 : -1) * (wide / 4 + .04)]).turn(({ rng }) => rng(-3, 3))
        .lift(live(({ t, i, up }) => (up.up.self?.rung ?? 0) * .03 * Math.sin(26 * t + i))), times(2 * planks))
      .emit(part('side').shape(({ i }) => rope([-end - .3, .02, (i ? 1 : -1) * (wide / 2 - .05)], [end + .3, .02, (i ? 1 : -1) * (wide / 2 - .05)], { sag: .12, thick: .05 })).marks('bark').tint('stain').shade('bark'), times(2))
      .emit(part('hand').shape(({ i }) => rope([-end - .3, 1.02, (i ? 1 : -1) * (wide / 2 + .05)], [end + .3, 1.02, (i ? 1 : -1) * (wide / 2 + .05)], { sag: .34, thick: .03 })).marks('bark').tint('stain').shade('bark'), times(2))
      .emit(part('hanger').shape(({ i }) => { const u = (Math.floor(i / 2) + 1) / 10, x = mix(-end - .3, end + .3, u), y = 1.02 - .34 * 4 * u * (1 - u), z = (i % 2 ? 1 : -1) * (wide / 2); return bars([[[x, -.05, z - Math.sign(z) * .05], [x, y, z + Math.sign(z) * .05], .014]], { sides: 5 }) }).tint('stain').shade('bark'), times(18))
      .emit(wooden(part('post')).shape(tube([[0, -.6, 0], [.03, .5, 0], [0, 1.25, 0]], u => .085 - .02 * u).sides(8)).follow(({ i }) => [(i < 2 ? -1 : 1) * (end + .35), 0, (i % 2 ? 1 : -1) * (wide / 2 + .05)]).roll(({ i }) => i < 2 ? 5 : -5)
        .emit(part('strip').shape(blade({ length: .7, width: .07, curl: .6, belly: .6 })).tint('flower').fade('petal').shade('wine').sway(2.4).tilt(150).turn(({ i }) => 40 * i), times(2), q => q.follow([0, 1.2, 0])), times(4)))
})
// #endregion

// #region lift
// A cage on a long rope, a wheel above, and a stone that goes up when the cage goes down. The spot is the landing at its foot, and the cliff stands towards x. high: how far it goes.
// The cage waits above. When the traveler has stood in it for a moment, it takes them down in so many seconds. self.down of the cage goes from 0 to 1.
// At the landing hangs a bell. It rings when somebody near it says 'rings', and when the cage arrives. hat: whether a hat hangs in the cage. It may be a lambda.
export const lift = asks('kit.lift', { high: 30, seconds: 20, hat: true, wall: 3.6 }, ({ high, seconds, hat: hung, wall }) => {
  const down = ({ find }) => { try { return find('cage')[0]?.self?.down ?? 0 } catch { return 0 } }
  const rises = d => mix(high, .12, ease(0, 1, d)), lead = bars([[[-.86, 0, -.62], [-.86, high + 2.5, -.62], .018], [[-.86, 0, .62], [-.86, high + 2.5, .62], .018]], { sides: 5 })
  const cage = part('cage').state({ down: 0, stood: 0 })
    .act(({ self, dt, near, send }) => {
      const [who] = near('traveler', 3), inside = who && Math.hypot(who.to.x, who.to.z) * who.far < .85 && Math.abs(who.to.y * who.far) < 1.4
      if (self.down === 0) { self.stood = inside ? self.stood + dt : 0; if (self.stood > 1.6) { self.down = 1e-4; send('leaves') } } else if (self.down < 1) { self.down = Math.min(1, self.down + dt / seconds); if (self.down === 1) send('arrives') }
    })
    .keep(({ self, from }) => { self.foot ??= from.y - high; return { x: from.x, y: self.foot + rises(self.down), z: from.z } })
    .emit(wooden(part('floor')).shape(box({ width: 1.5, height: .09, depth: 1.5, edge: .03 })).lift(-.09))
    .emit(part('frame').marks('metal').tint('slate').shade('ridge').shape(bars([...[-1, 1].flatMap(a => [-1, 1].map(b => [[a * .7, 0, b * .7], [a * .62, 2.05, b * .62], .03])), ...[-1, 1].map(a => [[-.7, .95, a * .7], [.7, .95, a * .7], .022])], { sides: 6 })))
    .emit(part('weave').marks('bark').grain(2).tint('straw').shade('stain').shape(bars(Array.from({ length: 18 }, (_, i) => { const r = i < 9 ? -.7 : .7, q = -.6 + 1.2 * (i % 9) / 8; return [[q, 0, r], [q, .95, r], .02] }), { sides: 5 })))
    .emit(part('roof').shape(turned([[1.02, 0], [.98, .05], [.55, .3], [.16, .52], [.07, .62], [0, .64]]).ridges(8, .05).sides(32)).marks('agate').grain(.6).tint('flower').fade('straw').shade('wine').lift(2.02))
    .emit(part('cagelamp').shape(orb({ size: .2, detail: 2 })).tint('flower').fade('light').glow(.9).lift(1.86))
    .emit(there(hat({ ribbon: 'red' }), hung).as('secondhat').where(() => !!hung).follow([-.84, .66, .5]).roll(82))
    .voice('leaves', voices.engine({ tone: 62, turns: .9, lasts: seconds }).fade(.6, 1.6).far(6)).voice('arrives', voices.struck({ size: 1.2, form: 'bar', of: 'wood', hard: .4 }).far(9))
  const spokes = Array.from({ length: 6 }, (_, i) => { const [x, , z] = polar(60 * i, .72); return [[0, 0, 0], [x, 0, z], .035] })
  const wheel = part('wheel').marks('iron').tint('slate').shade('ridge').shape(weld(band(.78, .06), bars(spokes, { sides: 6 }), [turned([[.16, -.1], [.18, 0], [.16, .1], [0, .12]]).sides(14), {}]))
  const cable = (name, x, z, from, to) => part(name).shape(tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], .022).sides(5).steps(3)).marks('bark').tint('straw').shade('stain').follow([x, 0, z]).lift(live(from)).size(live(c => [1, Math.max(.01, to(c) - from(c)), 1]))
  return part('lift')
    .emit(cage, spots([0, high, 0]))
    // The landing: two posts, a beam, and a bell that calls.
    .emit(wooden(part('gatepost')).shape(tube([[0, -.6, 0], [.02, 1.3, 0], [0, 2.75, 0]], .09).sides(8)), spots([-.95, 0, -1.05], [-.95, 0, 1.05]))
    .emit(wooden(part('gatebeam')).shape(tube([[0, 0, -1.4], [0, .05, 0], [0, 0, 1.4]], .08).sides(8)).follow([-.95, 2.7, 0]))
    .emit(kit.oldbell({ size: .42 }).act(({ self, heard, t, send }) => { const comes = heard('arrives'); if (comes || heard('rings', 6)) { self.hit = t; self.comes = comes; send('hit') } })
      .voice('hit', ({ self }) => voices.bell({ size: .42 }).far(self.comes ? 12 : 90)), spots([-.95, 2.5, 0, 90]))
    .emit(stony(part('landing')).shape(stone({ width: 2.6, height: .34, depth: 2.8, cuts: 9, block: 6, soft: .05, seed: 33 })).detail(.25).lift(-.24))
    .emit(part('lead').shape(lead).tint('straw').shade('stain'))
    // Above: the arm, the wheel and the lever.
    .emit(wooden(part('arm')).shape(bars([[[wall, high - .3, -.8], [-.2, high + 2.95, -.8], .1], [[wall, high - .3, .8], [-.2, high + 2.95, .8], .1], [[wall + .8, high + 2.6, -.8], [-.3, high + 2.95, -.8], .08], [[wall + .8, high + 2.6, .8], [-.3, high + 2.95, .8], .08], [[wall + .6, high - .4, -.8], [wall + .7, high + 2.7, -.8], .09], [[wall + .6, high - .4, .8], [wall + .7, high + 2.7, .8], .09], [[0, high + 2.93, -.95], [0, high + 2.93, .95], .06]], { sides: 7 })))
    .emit(wheel.follow([.78, high + 3.0, 0]).tilt(90).roll(live(c => 57.3 * (high - rises(down(c))) / .78)))
    .emit(wooden(part('sill')).shape(box({ width: wall - .7, height: .1, depth: 1.7, edge: .03 })).follow([(wall + .8) / 2, high - .1, 0]))
    .emit(wooden(part('lever')).shape(tube([[0, 0, 0], [0, .6, .02], [0, 1.15, .1]], u => .04 - .015 * u).sides(7)).follow([wall + 1.1, high, -1.05]).roll(live(c => down(c) > 0 ? 34 : -28)).emit(part('knob').shape(orb({ size: .13, detail: 2 })).tint('red').fade('flower').shade('wine'), tip()))
    .emit(cable('cagerope', 0, 0, c => rises(down(c)) + 2.6, () => high + 3))
    .emit(cable('weightrope', 1.56, 0, c => high + .4 - rises(down(c)) + .9, () => high + 3))
    .emit(part('weight').follow([1.56, 0, 0]).lift(live(c => high + .4 - rises(down(c)) - .25))
      .emit(stony(part('counterstone')).shape(stone({ width: .72, height: 1.05, depth: .62, cuts: 16, seed: 12 })).detail(.25))
      .emit(part('net').shape(bars(Array.from({ length: 6 }, (_, i) => { const [x, , z] = polar(60 * i, .42); return [[x, .1, z], [x * .25, 1.2, z * .25], .018] }), { sides: 5 })).tint('straw').shade('stain')))
})
// #endregion
