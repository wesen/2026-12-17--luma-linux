// Gear: modules that fit together. Every one is a function that returns a module, a part with a plug and sockets.
// They share four kinds of joints: a flange of 1 m for whatever carries weight, a flange of 0.5 m for light things,
// a pipe of 0.25 m at the sides, and a pin of 0.25 m for what has to turn or tilt. Cables are tied to an eye of 0.1 m.
// Their lengths come in quarters of a meter. Two tanks of the same size are then the same surface, and quick to draw.
import { asks, part, points, ring, over, live, random, clamp, ease, mix } from './core.js'
import { turned, tube, orb, blade } from './shapes.js'
import { sheet, cloth, rope } from './forms.js'
import { blend } from './palettes.js'
import { module, snap } from './joints.js'
import { lathe, box, bars, weld, lattice, bolts, band, helix, elbow } from './forge.js'
import { moss, grass, vine } from './kit.js'
export { panel } from './forge.js'

const made = new Map(), LENGTHS = ['wide', 'high', 'long', 'reach']
// The same options give the same module, and with it the same surfaces.
const kind = (name, options, make) => asks('gear.' + name, options, given => {
  const o = Object.fromEntries(Object.entries(given).map(([k, v]) => [k, LENGTHS.includes(k) ? Math.max(.25, snap(v, .25)) : v])), key = name + JSON.stringify(o)
  if (!made.has(key)) made.set(key, make(o))
  return made.get(key)
})

// ---------------------------------------------------------------- what all of them are made of

const FLANGE = { kind: 'flange', wide: 1 }, SMALL = { kind: 'flange', wide: .5 }, PIPE = { kind: 'pipe', wide: .25 }, PIN = { kind: 'pin', wide: .25 }, EYE = { kind: 'eye', wide: .1 }
const steel = (p, paint) => p.marks('iron').tint(paint ?? blend('stone', 'slate', .4)).shade('ridge').fade('stone')
const plates = (p, paint) => p.marks('metal').tint(paint ?? blend('stone', 'haze', .3)).shade('ridge').fade('stone')
const glow = (p, tint = 'flower') => p.tint(tint).fade('light').shade('red').glow(.9)
// .tone() says how the shadows of a surface are printed: bars and cables black against the light, bowls and folds in rings.
// The two halves of a joint: a collar with bolts at the lower end of a module, and a plain one at its upper end.
const collar = (y = 0, wide = 1) => [[lathe([[wide * .34, 0], [wide * .56, 0], [wide * .56, .09], [wide * .34, .09]]), { at: [0, y, 0] }], [bolts({ n: 8, radius: wide * .47, size: wide * .05 + .015, high: .05 }), { at: [0, y + .085, 0] }]]
const rim = (y, wide = 1) => [lathe([[wide * .34, 0], [wide * .56, 0], [wide * .56, .08], [0, .08]]), { at: [0, y - .08, 0] }]
// A short pipe that waits for something: it leaves the module sideways.
const stub = (y, far, n = 4, from = 0) => Array.from({ length: n }, (_, i) => [lathe([[.15, -.22], [.15, -.06], [.21, -.06], [.21, 0], [.13, 0], [.12, -.05], [0, -.05]], { sides: 14, edge: .015 }), { at: [far * Math.sin((from + 360 * i / n) * Math.PI / 180), y, far * Math.cos((from + 360 * i / n) * Math.PI / 180)], turn: from + 360 * i / n, tilt: 90 }])
// Moss arrives where rain and dust stay. A new machine has none.
const mossy = (m, name, n, size = .42) => m.emit(moss({ size, detail: 2 }), over(name, ({ wear }) => Math.round(n * ease(.3, 1, wear) * 2)))

// ---------------------------------------------------------------- what stands on the ground

// #region footing
// A block that was poured where it stands. Four eyes in its shoulders take the cables of whatever is above it.
export const footing = kind('footing', { wide: 2.5, high: .75 }, ({ wide, high }) => mossy(module('footing')
  .shape(lathe([[wide * .56, -.6], [wide * .56, high * .35], [wide * .42, high * .8], [.62, high - .06], [0, high - .06]], { sides: 8, edge: .05 }).facets()).marks('stone').tint('stone').shade('slate')
  .emit(steel(part('plate')).shape(weld([lathe([[0, -.1], [.62, -.1], [.62, .0], [.38, .0], [.38, .06], [0, .06]]), { at: [0, high - .06, 0] }], rim(high), ...[0, 1, 2, 3].map(i => [band(.13, .035), { at: [wide * .47 * Math.sin(i * Math.PI / 2), high * .72, wide * .47 * Math.cos(i * Math.PI / 2)], turn: i * 90, tilt: 58 }]))))
  .socket('top', { ...FLANGE, at: [0, high, 0] }).socket('eye', { ...EYE, at: [0, high * .8, wide * .5], tilt: 60, ring: 4 }).gives('ground'), 'footing', 7))
// #endregion

// #region hub
// A drum that stands on legs. Its plug is far below it, on the ground: that is how high its legs lift it.
export const hub = kind('hub', { legs: 3, high: 4 }, ({ legs, high }) => mossy(plates(module('hub'))
  .shape(lathe([[0, -.95], [.42, -.92], [.85, -.62], [1.2, -.12], [1.2, .3], [.9, .58], [.42, .72], [.42, .8]], { edge: .06 }))
  .emit(steel(part('hips')).shape(weld(rim(.88), band(1.2, .07, { at: .09 }), ...Array.from({ length: legs }, (_, i) => i * 360 / legs).flatMap(t => [[box({ width: .10, height: .5, depth: .55 }), { at: [1.35 * Math.sin(t * Math.PI / 180) + .2 * Math.cos(t * Math.PI / 180), -.25, 1.35 * Math.cos(t * Math.PI / 180) - .2 * Math.sin(t * Math.PI / 180)], turn: t }], [box({ width: .10, height: .5, depth: .55 }), { at: [1.35 * Math.sin(t * Math.PI / 180) - .2 * Math.cos(t * Math.PI / 180), -.25, 1.35 * Math.cos(t * Math.PI / 180) + .2 * Math.sin(t * Math.PI / 180)], turn: t }]]))))
  .emit(part('eye').shape(turned([[0, -.16], [.30, -.10], [.38, .04], [.36, .10]]).sides(24)).marks('opal').tint('water').shade('deep').fade('foam').lift(-.93))
  .plug({ kind: 'ground', wide: 1, at: [0, -high, 0] })
  .socket('top', { ...FLANGE, at: [0, .88, 0] }).socket('hip', { ...PIN, at: [0, 0, 1.5], tilt: 90, ring: legs, bears: true }).gives('ground'), 'hub', 9))
// #endregion

// #region leg
// It goes out and up to the knee, and from there down to the foot. A piston beside the shin held it at this angle.
export const leg = kind('leg', { reach: 2.25, high: 4, knee: .55 }, ({ reach, high, knee }) => {
  const k = [0, high * .22, reach * knee], f = [0, -high + .38, reach], at = (a, b, u) => a.map((v, i) => mix(v, b[i], u))
  return mossy(steel(module('leg'))
    .shape(weld(tube([[0, 0, -.1], at([0, 0, 0], k, .5), k], u => .15 + .07 * Math.sin(Math.PI * u)).sides(12), tube([k, at(k, f, .3), f], u => [.15 + .06 * Math.sin(Math.PI * Math.min(1, u * 1.6)) - .05 * u, .17 - .06 * u]).sides(12),
      [lathe([[0, -.24], [.30, -.24], [.34, -.18], [.34, .18], [.30, .24], [0, .24]], { edge: .03 }), { at: k, roll: 90 }], [lathe([[0, -.27], [.16, -.27], [.16, .27], [0, .27]]), { roll: 90 }],
      bars([[at([0, 0, 0], k, .5).map((v, i) => v + (i === 1 ? .20 : 0)), at(k, f, .42).map((v, i) => v + (i === 2 ? .20 : 0)), .045], [at(k, f, .22).map((v, i) => v + (i === 2 ? .20 : 0)), at(k, f, .44).map((v, i) => v + (i === 2 ? .20 : 0)), .085]], { sides: 10 }),
      [lathe([[0, -.38], [.62, -.38], [.66, -.28], [.36, -.16], [.17, .04], [.14, .16], [0, .16]], { edge: .03 }), { at: f }]))
    .plug({ ...PIN, tilt: 90 }), 'leg', 3, .3)
})
// #endregion

// ---------------------------------------------------------------- what carries, and what it carries inside

// #region tank
// It keeps something. Its ends are round, because a round end holds the pressure from inside.
export const tank = kind('tank', { wide: 2, high: 2.5, paint: null }, ({ wide, high, paint }) => {
  const r = wide / 2, dome = Math.min(r * .62, (high - .5) / 2), arc = Array.from({ length: 6 }, (_, k) => { const a = k / 5 * Math.PI / 2; return [.40 + (r - .40) * Math.sin(a), .20 + dome * (1 - Math.cos(a))] })
  return mossy(plates(module('tank'), paint)
    .shape(lathe([[.38, .05], [.38, .2], ...arc.slice(1), ...arc.slice(1).reverse().map(([x, y]) => [x, high - y]), [.38, high - .2], [.38, high - .05]], { sides: 32, edge: .02 }))
    .emit(steel(part('trim')).shape(weld(...collar(), rim(high), band(r + .01, .05, { at: .2 + dome }), band(r + .01, .05, { at: high - .2 - dome }), ...stub(high / 2, r + .16))))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).socket('side', { ...PIPE, at: [0, high / 2, r + .16], tilt: 90, ring: 4 }).gives('water').needs('rain', 'a measure'), 'tank', 12)
})
// #endregion

// #region truss
// Height for little weight: four posts, and slanted bars that make every field two triangles.
export const truss = kind('truss', { high: 3, wide: 1.25, end: 1 }, ({ high, wide, end }) => {
  const top = wide * end
  return mossy(steel(module('truss')).tone('black')
    .shape(weld(...collar(), rim(high), [lattice({ long: high - .34, wide, end, thick: .06 }), { at: [0, .17, 0] }], [lathe([[.40, 0], [wide * .70, 0], [wide * .70, .08], [.40, .08]], { sides: 4, edge: .01 }), { at: [0, .09, 0], turn: 45 }], [lathe([[.40, 0], [top * .70, 0], [top * .70, .08], [.40, .08]], { sides: 4, edge: .01 }), { at: [0, high - .17, 0], turn: 45 }],
      ...stub(high / 2, wide / 2 * mix(1, end, .5) + .2), [bars([[[0, 0, -wide / 2 - .1], [0, 0, wide / 2 + .1]], [[-wide / 2 - .1, 0, 0], [wide / 2 + .1, 0, 0]]], { thick: .05 }), { at: [0, high / 2, 0] }]))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).socket('side', { ...PIPE, at: [0, high / 2, wide / 2 * mix(1, end, .5) + .2], tilt: 90, ring: 4 }).gives('height'), 'truss', 4, .3)
})
// #endregion

// #region coil
// Wire around a core, between plates of fired clay that let no spark through. It keeps the power of a windy day for the night.
export const coil = kind('coil', { high: 1.75, paint: 'flower' }, ({ high, paint }) => {
  const n = Math.max(2, Math.round((high - .3) / .5)), gap = (high - .3) / n
  return mossy(steel(module('coil')).shape(weld(...collar(), rim(high), lathe([[.2, .05], [.2, high - .05]])))
    .emit(part('wire').shape(weld(...Array.from({ length: n }, (_, k) => [helix({ turns: Math.round(gap / .055) - 3, radius: .40, high: gap - .2, thick: .034 }), { at: [0, .25 + k * gap, 0] }]))).marks('iron').tone('rings').tint(paint).shade('wine').fade('petal'))
    .emit(part('disc').shape(weld(...Array.from({ length: n + 1 }, (_, k) => [lathe([[.2, -.07], [.44, -.07], [.72, -.02], [.74, .03], [.44, .07], [.2, .07]], { edge: .02 }), { at: [0, .15 + k * gap, 0] }]))).marks('skin').tone('white').tint('foam').shade('water').fade('light'))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).gives('store').needs('power'), 'disc', 3)
})
// #endregion

// #region bellows
// Folds of leather between two plates. It breathed for the pipes.
export const bellows = kind('bellows', { high: 1.5, paint: 'red' }, ({ high, paint }) => {
  const n = Math.round((high - .3) / .2), fold = k => [k % 2 ? .52 : .82, .15 + (high - .3) * k / (2 * n)]
  return mossy(steel(module('bellows')).shape(weld(...collar(), rim(high), lathe([[.4, .09], [.86, .09], [.86, .16], [.4, .16]]), [lathe([[.4, 0], [.86, 0], [.86, .07], [.4, .07]]), { at: [0, high - .15, 0] }]))
    .emit(part('folds').shape(lathe(Array.from({ length: 2 * n + 1 }, (_, k) => fold(k)), { sides: 36, edge: .03 })).marks('skin').tone('rings').tint(paint).shade('wine').fade('petal'))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).gives('air').needs('power'), 'bellows', 4)
})
// #endregion

// #region cabin
// A room for whoever looked after the machine. The door is as high as a traveler, and the lamp is lit again.
export const cabin = kind('cabin', { wide: 2.25, high: 2.25, paint: 'flower' }, ({ wide, high, paint }) => {
  const r = wide / 2, out = r - .06, arch = (w, h, y, deep) => sheet((u, v) => { const a = Math.PI * v, x = -w * Math.cos(a), top = h - w + w * Math.sin(a); return [x * (1 - .001 * u), y + top * u, out + deep + .16 * (1 - (x / r) ** 2)] }, { rows: 6, columns: 14 })
  return mossy(plates(module('cabin'))
    .shape(lathe([[.38, .05], [.38, .16], [r * .86, .3], [r, .5], [r, high * .58], [r * .9, high * .72], [r * .5, high * .8]], { sides: 36, edge: .05 }))
    .emit(steel(part('roof'), paint).tone('strokes').shape(lathe([[r * .55, high * .60], [r * 1.22, high * .60], [r * 1.22, high * .64], [r * .80, high * .80], [.42, high - .12], [.42, high - .06], [0, high - .06]], { sides: 36, edge: .03 })))
    .emit(steel(part('trim')).shape(weld(...collar(), rim(high), band(r + .01, .035, { at: .5 }), bars([[[-.36, .34, r + .02], [-.36, 1.02, r + .02]], [[.36, .34, r + .02], [.36, 1.02, r + .02]], [[-.36, 1.02, r + .02], [-.2, 1.24, r + .03]], [[.36, 1.02, r + .02], [.2, 1.24, r + .03]], [[-.22, 1.24, r + .03], [.22, 1.24, r + .03]]], { thick: .045 }), [box({ width: .95, height: .07, depth: .5 }), { at: [0, .27, r + .22] }], ...stub(high * .42, r + .14, 3, 90))))
    .emit(glow(part('door')).shape(arch(.31, .88, .34, .0)))
    .emit(steel(part('leaf'), paint).shape(box({ width: .05, height: .84, depth: .56, edge: .015 })).follow([-.36, .36, r + .06]).turn(-28).push(.28))
    .emit(glow(part('window')).shape(lathe([[0, 0], [.10, 0], [.08, .05], [0, .06]], { sides: 16 })).lift(high * .46).push(r - .02).tilt(90), points([[0, 0, 50], [0, 0, 66], [0, 0, 122], [0, 0, 138], [0, 0, 212], [0, 0, 228]]))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).socket('side', { ...PIPE, at: [r + .14, high * .42, 0], turn: 90, tilt: 90 }).socket('side', { ...PIPE, at: [0, high * .42, -r - .14], turn: 180, tilt: 90 }).socket('side', { ...PIPE, at: [-r - .14, high * .42, 0], turn: 270, tilt: 90 })
    .gives('shelter').needs('a way up'), 'roof', 12)
})
// #endregion

// #region deck
// A round floor with a rail. Six pipes in its edge take what needs wind, sun or a view.
export const deck = kind('deck', { wide: 3.5 }, ({ wide }) => {
  const r = wide / 2, posts = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6 + .26)
  return mossy(plates(module('deck'))
    .shape(lathe([[.38, .05], [.38, .22], [r - .12, .50], [r, .50], [r, .64], [0, .64]], { sides: 36 }))
    .emit(steel(part('rail')).tone('black').shape(weld(...collar(), rim(.75), [lathe([[.38, 0], [.38, .1]]), { at: [0, .62, 0] }], band(r - .06, .03, { at: 1.32 }), band(r - .06, .022, { at: 1.0 }), bars(posts.map(a => [[(r - .06) * Math.sin(a), .6, (r - .06) * Math.cos(a)], [(r - .06) * Math.sin(a), 1.32, (r - .06) * Math.cos(a)]]), { thick: .028, sides: 5 }), bars(posts.map(a => [[.4 * Math.sin(a), .1, .4 * Math.cos(a)], [(r - .3) * Math.sin(a), .5, (r - .3) * Math.cos(a)]]), { thick: .04, sides: 5 }), ...Array.from({ length: 6 }, (_, i) => [lathe([[.2, 0], [.2, .06], [.14, .06], [.14, .12], [0, .12]], { sides: 14, edge: .01 }), { at: [(r - .38) * Math.sin(i * Math.PI / 3), .63, (r - .38) * Math.cos(i * Math.PI / 3)] }]))))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, .75, 0] }).socket('rim', { ...PIPE, at: [0, .75, r - .38], ring: 6 }).gives('places'), 'deck', 14)
})
// #endregion

// ---------------------------------------------------------------- what the machine was built for

// #region crossbar
// Two places instead of one. What stands on its left should weigh about as much as what stands on its right.
export const crossbar = kind('crossbar', { long: 4 }, ({ long }) => {
  const x = long / 2
  return mossy(steel(module('crossbar'))
    .shape(weld(...collar(), rim(1), lathe([[.38, .08], [.38, .3], [.52, .36], [.52, .72], [.38, .78], [.38, .92]]), tube([[-x, .62, 0], [-x * .5, .46, 0], [0, .52, 0], [x * .5, .46, 0], [x, .62, 0]], u => [.13, .15 + .10 * Math.sin(Math.PI * u)]).sides(10).steps(24), ...[-1, 1].flatMap(q => [[lathe([[.2, -.06], [.42, .1], [.42, .28], [.38, .34], [.56, .34], [.56, .42], [0, .42]]), { at: [q * x, .5, 0] }], bars([[[q * .4, .12, 0], [q * x * .82, .5, 0], .05]])])))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, 1, 0] }).socket('end', { ...FLANGE, at: [x, .92, 0], ring: 2 }).gives('two places'), 'crossbar', 5, .3)
})
// #endregion

// #region yoke
// A turntable and a fork. Whatever hangs in it can look anywhere.
export const yoke = kind('yoke', { wide: 1.5, high: 1.5 }, ({ wide, high }) => mossy(steel(module('yoke'))
  .shape(weld(...collar(), lathe([[.38, .08], [.38, .16], [.62, .22], [.62, .36], [0, .36]]), ...[-1, 1].flatMap(q => [tube([[q * .2, .34, 0], [q * wide * .42, .42, 0], [q * wide * .5, high * .62, 0], [q * wide * .5, high, 0]], u => [.13, .20 - .05 * u]).sides(8).steps(16), [lathe([[0, -.1], [.24, -.1], [.24, .1], [0, .1]]), { at: [q * wide * .5, high, 0], roll: 90 }]]), bars([[[-wide * .5, high, 0], [wide * .5, high, 0], .07]])))
  .plug(FLANGE).socket('axle', { ...PIN, at: [0, high, 0] }), 'yoke', 3, .3))
// #endregion

// #region dish
// It listened. Everything that falls into the bowl straight from ahead is thrown to one point, and there waits the horn.
export const dish = kind('dish', { wide: 4, paint: null }, ({ wide, paint }) => {
  const r = wide / 2, deep = r * .36, y = .55, at = q => [r * q, y + deep * q * q], focus = y + r * .72
  return mossy(plates(module('dish'), paint).tone('rings')
    .shape(lathe([...[0, .2, .4, .6, .8, 1].map(at), [r + .05, y + deep + .05], ...[.98, .8, .6, .4, .2, 0].map(q => [r * q, y + .06 + deep * q * q])].map(([a, b]) => [a, b]), { sides: 48, edge: .02 }))
    .emit(steel(part('back')).tone('black').shape(weld(band(r + .03, .06, { at: y + deep + .02 }), band(r * .55, .05, { at: y + deep * .28 - .06 }), [box({ width: .5, height: .5, depth: .5 }), { at: [0, .1, 0] }], [lathe([[0, -.35], [.12, -.35], [.12, .35], [0, .35]]), { roll: 90 }], ...Array.from({ length: 10 }, (_, i) => i * 36).map(t => [tube([[0, .35, .15], [0, y - .16 + deep * .16, r * .4], [0, y - .10 + deep * .64, r * .8], [0, y + deep, r]], u => [.03, .10 - .06 * u]).sides(6).steps(10), { turn: t }]),
      bars([0, 1, 2].map(i => { const a = i * 2.094 + .5; return [[r * .72 * Math.sin(a), y + deep * .52, r * .72 * Math.cos(a)], [.10 * Math.sin(a), focus, .10 * Math.cos(a)]] }), { thick: .035 }))))
    .emit(part('horn').shape(turned([[0, .30], [.12, .28], [.13, .06], [.22, -.14], [.18, -.12], [.05, .05], [0, .06]]).sides(18)).marks('iron').tint('flower').shade('wine').fade('petal').lift(focus))
    .plug({ ...PIN }).gives('hearing').needs('power', 'height'), 'dish', 8)
})
// #endregion

// #region vane
// A wheel of scoops on a post, with a tail that kept it in the wind. The newer it is, the faster it turns.
export const vane = kind('vane', { wide: 2.5, high: 1.25, blades: 7, paint: 'petal' }, ({ wide, high, blades, paint }) => {
  const r = wide / 2, spin = live(({ t, i, up }) => (t * 70 * clamp(1.15 - (up.wear ?? .5) * 1.4) + 37 * up.at.x) % 360)
  return mossy(steel(module('vane'))
    .shape(weld([lathe([[.12, 0], [.2, 0], [.2, .06], [.12, .06]], { sides: 14 }), {}], tube([[0, 0, 0], [0, high * .6, 0], [0, high, 0]], u => .10 - .03 * u).sides(8), tube([[0, high, .5], [0, high + .03, 0], [0, high, -1.0], [0, high, -1.5]], u => .03 + .13 * Math.sin(Math.PI * Math.min(1, u * 1.35 + .1)) ** .7).sides(12).steps(18)))
    .emit(steel(part('tail'), paint).shape(sheet((u, v) => [.02 * Math.sin(v * 6), high + (u - .42) * .8 * (1 - .4 * v), -1.05 - .75 * v], { rows: 5, columns: 6 })))
    .emit(part('wheel').follow([0, high, .52]).tilt(90).turn(0).emit(part('rotor').turn(spin)
      .emit(steel(part('nave')).shape(lathe([[0, -.1], [.17, -.1], [.17, .08], [.08, .2], [0, .22]])))
      .emit(steel(part('blade'), paint).tone('strokes').fade('light').shape(blade({ length: r - .1, width: .2 + 1.4 * r / blades, curl: .35, belly: .7, fold: .5 }).steps(6)).turn(({ i, n }) => 360 * i / n).tilt(90).roll(0), points(Array(blades).fill([0, 0])), b => b.push(.08))
      .emit(steel(part('tyre')).shape(band(r * .78, .022, { sides: 5 })))))
    .plug(PIPE).gives('power').needs('height'), 'vane', 1, .2)
})
// #endregion

// #region signal
// A lamp in a cage. Every few seconds it says that it is still there. dark is how worn it is when it goes dark, from 0 to 1.
export const signal = kind('signal', { every: 6, dark: .8 }, ({ every, dark }) => mossy(steel(module('signal')).tone('black')
  .shape(weld(lathe([[.12, 0], [.2, 0], [.2, .06], [.10, .1], [.08, .42], [.26, .5], [.26, .56], [0, .56]], { sides: 18 }), ...[0, 60, 120].map(t => [band(.27, .02, { sides: 5 }), { at: [0, .80, 0], turn: t, tilt: 90 }]), [lathe([[.30, 0], [.32, .03], [.10, .2], [0, .22]], { sides: 18 }), { at: [0, 1.03, 0] }]))
  .emit(part('glass').shape(turned([[0, 0], [.16, .03], [.21, .2], [.15, .42], [0, .47]]).sides(16)).tint('flower').fade('light').shade('red').lift(.57).glow(live(({ t, up }) => { const q = (t + up.at.x * .7 + up.at.z * .3) % every; return up.wear > dark ? 0 : .06 + .94 * Math.max(0, Math.sin(Math.PI * Math.min(1, q / 1.4))) ** 2 })))
  .plug(PIPE).gives('light').needs('power'), 'signal', 1, .2))
// #endregion

// #region horn
// An ear for low sounds: the wind behind the hills, and steps that are still far away. Its folds keep the thin metal stiff.
export const horn = kind('horn', { long: 3, wide: 2.5, paint: 'flower' }, ({ long, wide, paint }) => {
  const flare = q => .13 + (wide / 2 - .13) * q ** 3.2, outside = [0, .15, .3, .45, .6, .72, .83, .92, 1].map(q => [flare(q), .35 + (long - .35) * q])
  return mossy(steel(module('horn')).tone('rings')
    .shape(turned([...outside, [wide / 2 + .05, long + .01], ...[...outside].reverse().slice(1).map(([r, y]) => [Math.max(.03, r - .05), y])]).ridges(11, .035).sides(66).steps(64)).fade(paint)
    .emit(steel(part('throat')).shape(weld([box({ width: .42, height: .4, depth: .42 }), { at: [0, .1, 0] }], [lathe([[0, -.3], [.12, -.3], [.12, .3], [0, .3]]), { roll: 90 }], lathe([[0, .3], [.24, .3], [.24, .5], [.17, .56], [.17, .8], [0, .8]]), band(flare(.45) + .02, .035, { at: .35 + (long - .35) * .45 }))))
    .plug(PIN).gives('hearing').needs('height'), 'horn', 4)
})
// #endregion

// #region organ
// Pipes on a chest of wind. The long ones are deep and the short ones high, and nobody knows the song any more.
export const organ = kind('organ', { pipes: 9, high: 3.5, paint: null }, ({ pipes, high, paint }) => {
  const at = i => { const a = (i + .5) / pipes * 2 * Math.PI, k = .42 + .58 * (.5 + .5 * Math.cos(a)); return { a, x: .56 * Math.sin(a), z: -.56 * Math.cos(a), l: (high - .7) * k, r: .10 + .07 * k } }
  const all = Array.from({ length: pipes }, (_, i) => at(i))
  return mossy(steel(module('organ'))
    .shape(weld(...collar(), lathe([[.38, .08], [.38, .16], [.86, .26], [.86, .62], [.78, .70], [0, .70]]), band(.56, .03, { at: 1.15 })))
    .emit(plates(part('pipe'), paint ?? blend('straw', 'stone', .35)).tone('strokes').grain(.8).shape(weld(...all.map(p => [lathe([[p.r * .5, 0], [p.r, .22], [p.r, p.l], [p.r * 1.14, p.l], [p.r * 1.14, p.l + .07], [p.r * .8, p.l + .07], [p.r * .8, p.l - .1], [0, p.l - .1]], { sides: 14, edge: .012 }), { at: [p.x, .68, p.z] }]))))
    .emit(part('mouth').shape(weld(...all.map(p => [box({ width: p.r * 1.1, height: .12, depth: .05, edge: .01 }), { at: [p.x * (1 + p.r / .56 * .9), .98, p.z * (1 + p.r / .56 * .9)], turn: Math.atan2(p.x, p.z) * 180 / Math.PI }]))).tint('dark').shade('ink').tone('black'))
    .plug(FLANGE).gives('voice').needs('air'), 'organ', 6)
})
// #endregion

// #region halo
// A wide ring on thin spokes. It felt the weather long before it came. Cables can be tied to it.
export const halo = kind('halo', { wide: 4.5, paint: 'straw' }, ({ wide, paint }) => {
  const r = wide / 2, n = 8
  return mossy(steel(module('halo')).tone('black')
    .shape(weld(...collar(), rim(.75), lathe([[.38, .08], [.38, .2], [.5, .26], [.5, .48], [.38, .54], [.38, .68]]), bars(Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n).flatMap(a => [[[.48 * Math.sin(a), .44, .48 * Math.cos(a)], [r * Math.sin(a), .38, r * Math.cos(a)], .035], [[.48 * Math.sin(a), .28, .48 * Math.cos(a)], [r * .98 * Math.sin(a + .39), .36, r * .98 * Math.cos(a + .39)], .022]]))))
    .emit(steel(part('ring'), paint).shape(tube(u => { const a = u * 2 * Math.PI; return [r * Math.sin(a), .38, r * Math.cos(a)] }, [.05, .13]).sides(8).steps(72)))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, .75, 0] }).socket('eye', { ...EYE, at: [0, .38, r + .05], tilt: 90, ring: 4 }).gives('weather'), 'halo', 3, .3)
})
// #endregion

// #region drum
// A skin of steel, stretched over a ring. What the ears hear makes it tremble.
export const drum = kind('drum', { wide: 2.5, high: 1.5, paint: null }, ({ wide, high, paint }) => {
  const r = wide / 2, n = 12
  return mossy(plates(module('drum'), paint)
    .shape(lathe([[.38, .05], [.38, .18], [r * .8, .30], [r, .5], [r, high - .34], [r * .94, high - .22], [.42, high - .16], [.38, high - .12], [.38, high - .05]], { sides: 42, edge: .04 }))
    .emit(steel(part('ribs')).shape(weld(...collar(), rim(high), band(r + .03, .06, { at: .52 }), band(r + .03, .06, { at: high - .34 }), ...Array.from({ length: n }, (_, i) => [box({ width: .07, height: high - .9, depth: .16, edge: .015 }), { at: [(r + .04) * Math.sin((i + .5) * 2 * Math.PI / n), .54, (r + .04) * Math.cos((i + .5) * 2 * Math.PI / n)], turn: (i + .5) * 360 / n }]), ...stub(high * .5 + .05, r + .16))))
    .plug(FLANGE).socket('top', { ...FLANGE, at: [0, high, 0] }).socket('side', { ...PIPE, at: [0, high * .5 + .05, r + .16], tilt: 90, ring: 4 }).gives('echo'), 'drum', 10)
})
// #endregion

// ---------------------------------------------------------------- small things, and what leads from one to another

// #region neck
// From a wide flange to a small one.
export const neck = kind('neck', { high: .75 }, ({ high }) => steel(module('neck'))
  .shape(weld(...collar(), lathe([[.42, .08], [.42, .16], [.19, high - .2], [.19, high - .06]]), rim(high, .5), ...[0, 60, 120, 180, 240, 300].map(t => [box({ width: .05, height: high * .62, depth: .22, taper: .2 }), { at: [.33 * Math.sin(t * Math.PI / 180), .09, .33 * Math.cos(t * Math.PI / 180)], turn: t }])))
  .plug(FLANGE).socket('top', { ...SMALL, at: [0, high, 0] }))
// #endregion

// #region mast
// A pole with a crossbar. Cables were tied to its ends, and voices ran through them.
export const mast = kind('mast', { high: 5, long: 2 }, ({ high, long }) => mossy(steel(module('mast')).tone('black')
  .shape(weld(...collar(0, .5), tube([[0, .05, 0], [0, high * .5, 0], [0, high - .06, 0]], u => .13 - .06 * u).sides(9).steps(20), [lathe([[.12, 0], [.18, 0], [.18, .06], [0, .06]], { sides: 14, edge: .01 }), { at: [0, high - .06, 0] }], ...[-1, 1].map(q => [band(.09, .028, { sides: 7 }), { at: [q * (long / 2 + .1), high - .7, 0], tilt: 90 }]), bars([[[-long / 2, high - .7, 0], [long / 2, high - .7, 0], .055], [[-long * .3, high - .72, 0], [0, high - 1.35, 0], .03], [[long * .3, high - .72, 0], [0, high - 1.35, 0], .03], ...Array.from({ length: Math.floor((high - 1.5) / .4) }, (_, i) => [[-.22, .7 + i * .4, 0], [.22, .7 + i * .4, 0], .022])])))
  .emit(part('clay').shape(weld(...[-1, 1].flatMap(q => [0, .1].map(d => [lathe([[0, 0], [.10, .02], [.12, .07], [.05, .10], [0, .10]], { sides: 12, edge: .01 }), { at: [q * long * .47, high - .64 + d, 0] }])))).marks('skin').tone('white').tint('foam').shade('water').fade('light'))
  .plug(SMALL).socket('top', { ...PIPE, at: [0, high, 0] }).socket('eye', { ...EYE, at: [long / 2 + .1, high - .7, 0], turn: 90, tilt: 90, ring: 2 }).gives('height'), 'mast', 1, .2))
// #endregion

// #region arm
// A pipe that leaves a side and turns upwards.
export const arm = kind('arm', { long: .75, high: .75 }, ({ long, high }) => steel(module('arm'))
  .shape(weld(elbow([[0, -.05, 0], [0, long, 0], [0, long, -high + .05]], { thick: .09, round: .3 }), lathe([[.1, 0], [.19, 0], [.19, .07], [.1, .07]], { sides: 14, edge: .01 }), [lathe([[.1, 0], [.19, 0], [.19, .07], [0, .07]], { sides: 14, edge: .01 }), { at: [0, long, -high + .07], tilt: -90 }], bars([[[0, .1, .12], [0, long * .8, -.02], .03]])))
  .plug(PIPE).socket('end', { ...PIPE, at: [0, long, -high], tilt: -90 }))
// #endregion

// #region cup
// It drank the rain. A tube led the water down to whoever kept it.
export const cup = kind('cup', { wide: 1.25, high: .75, paint: 'water' }, ({ wide, high, paint }) => mossy(steel(module('cup'), paint).tone('rings')
  .shape(turned([[.10, high * .45], [.16, high * .52], [wide * .34, high * .72], [wide * .5, high * 1.02], [wide * .5 + .03, high * 1.06], [wide * .48, high * 1.04], [wide * .30, high * .80], [0, high * .72]]).ridges(8, .05).sides(48).steps(30))
  .emit(steel(part('stem')).shape(weld(lathe([[.09, -.03], [.2, -.03], [.2, .06], [.08, .06], [.08, high * .5], [.14, high * .5], [.14, high * .58], [0, high * .58]], { sides: 16, edge: .01 }))))
  .emit(part('water').shape(lathe([[wide * .33, 0], [0, .005]])).marks('film').tint('water').fade('foam').shade('deep').lift(high * .83))
  .plug(PIPE).gives('rain'), 'cup', 1, .2))
// #endregion

// #region pane
// A leaf of dark glass that drank the sun.
export const pane = kind('pane', { long: 2, wide: 1.25, high: .75 }, ({ long, wide, high }) => {
  const leaf = grow => sheet((u, v) => { const w = wide / 2 * Math.sin(Math.PI * (.10 + .84 * u)) ** .55 * grow, x = (v - .5) * 2 * w; return [x, .10 * (x / wide) ** 2 * 4 + (grow > 1 ? -.03 : 0), (u - .5) * long * (grow > 1 ? 1.05 : 1)] }, { rows: 10, columns: 8 })
  return mossy(steel(module('pane')).tone('black')
    .shape(weld([lathe([[.1, -.03], [.2, -.03], [.2, .06], [.08, .06], [.06, high], [0, high]], { sides: 14, edge: .01 }), {}], [weld(leaf(1.1), bars([[[0, -.05, -long * .46], [0, -.05, long * .46], .04], [[-wide * .42, -.02, 0], [wide * .42, -.02, 0], .03]])), { at: [0, high + .05, 0], tilt: 32 }]))
    .emit(part('glass').shape(leaf(1)).marks('opal').tone('black').tint('slate').fade('water').shade('ink').follow([0, high + .08, 0]).tilt(32))
    .plug(PIPE).gives('power'), 'pane', 1, .2)
})
// #endregion

// #region spire
// A needle for lightning, or for a bird.
export const spire = kind('spire', { high: 2.5 }, ({ high }) => steel(module('spire')).tone('black')
  .shape(weld(lathe([[.1, -.03], [.2, -.03], [.2, .06], [.09, .08], [.06, high * .3], [.035, high * .3], [.03, high * .85], [0, high]], { sides: 12, edge: .01 }), ...[.32, .5, .66].map((q, i) => [lathe([[0, -.03], [.22 - .06 * i, -.01], [.22 - .06 * i, .02], [0, .06]], { sides: 18, edge: .01 }), { at: [0, high * q, 0] }])))
  .plug(PIPE).gives('height'))
// #endregion

// #region valve
// A wheel that a hand could turn.
export const valve = kind('valve', { paint: 'red' }, ({ paint }) => steel(module('valve'))
  .shape(weld(lathe([[.10, -.05], [.20, -.05], [.20, .05], [.12, .05], [.12, .16], [.22, .2], [.22, .34], [.10, .4], [.035, .42], [.035, .62], [0, .62]], { sides: 16, edge: .015 })))
  .emit(steel(part('wheel'), paint).shape(weld(band(.27, .032, { sides: 7 }), bars([0, 1, 2].map(i => { const a = i * Math.PI / 3; return [[-.27 * Math.sin(a), 0, -.27 * Math.cos(a)], [.27 * Math.sin(a), 0, .27 * Math.cos(a)], .02] })))).lift(.56))
  .plug(PIPE))
// #endregion

// #region gauge
// A round face with one hand. It trembles still.
export const gauge = kind('gauge', {}, () => steel(module('gauge'))
  .shape(weld(lathe([[.10, -.05], [.18, -.05], [.18, .03], [.08, .03], [.08, .2], [.30, .26], [.34, .30], [.34, .42], [.28, .42], [.28, .38], [0, .38]], { sides: 26, edge: .015 })))
  .emit(part('face').shape(lathe([[.27, 0], [0, .004]])).tone('white').tint('light').shade('straw').lift(.385))
  .emit(part('hand').shape(box({ width: .035, height: .015, depth: .24, edge: .004 })).tone('black').tint('red').shade('wine').lift(.40).turn(live(({ t, up }) => 40 * Math.sin(t * .37 + up.at.x) + 3 * Math.sin(t * 11 + up.at.z))).push(.08))
  .plug(PIPE).gives('a measure'))
// #endregion

// #region ladder
// It hangs from a side socket and reaches as far down as you say.
export const ladder = kind('ladder', { high: 3 }, ({ high }) => steel(module('ladder')).tone('black')
  .shape(weld(lathe([[.1, -.03], [.18, -.03], [.18, .05], [.05, .05], [.05, .3], [0, .3]], { sides: 12, edge: .01 }), bars([[[-.2, .28, -.45], [-.2, .28, high]], [[.2, .28, -.45], [.2, .28, high]], ...Array.from({ length: Math.floor((high + .3) / .3) }, (_, i) => [[-.2, .28, -.2 + i * .3], [.2, .28, -.2 + i * .3], .018]), [[-.2, 0, high * .7], [-.2, .28, high * .7], .02], [[.2, 0, high * .7], [.2, .28, high * .7], .02]], { thick: .028, sides: 5 })))
  .plug(PIPE).gives('a way up'))
// #endregion

// #region cap
// A lid for a tower that ends here.
export const cap = kind('cap', { high: 1, paint: 'straw' }, ({ high, paint }) => mossy(steel(module('cap'), paint)
  .shape(lathe([[.40, .06], [.40, .14], [.95, .22], [.95, .30], [.62, high * .62], [.22, high * .82], [.22, high * .92], [.30, high * .92], [.30, high], [0, high]], { sides: 30, edge: .03 }))
  .emit(steel(part('trim')).shape(weld(...collar(), band(.95, .035, { at: .26 }))))
  .plug(FLANGE).gives('a roof'), 'cap', 7))
// #endregion

// #region boom
// A long arm for lifting. The heavier end carries the weights, so that a child could move it.
export const boom = kind('boom', { long: 6, paint: 'straw' }, ({ long, paint }) => mossy(steel(module('boom'), paint).tone('black')
  .shape(weld([lattice({ long: long * .72, wide: .7, end: .35, corners: 4, thick: .045 }), {}], [lattice({ long: long * .28, wide: .7, end: .8, corners: 4, thick: .045 }), { tilt: 180 }]))
  .emit(steel(part('fittings')).shape(weld([lathe([[0, -.42], [.16, -.42], [.16, .42], [0, .42]]), { roll: 90 }], [lathe([[0, -.06], [.24, -.06], [.18, 0], [.24, .06], [0, .06]], { sides: 22, edge: .01 }), { at: [0, long * .72, 0], roll: 90 }], ...[.34, .20, .06].map(d => [box({ width: .9, height: .13, depth: .7 }), { at: [0, -long * .28 + d - .1, 0] }]))))
  .plug(PIN).socket('tip', { ...EYE, at: [0, long * .72 + .1, 0] }).gives('reach').needs('height'), 'boom', 4, .25))
// #endregion

// #region wheel
// Buckets on a rim. It lifted the river, one bucket after the other, onto the fields.
export const wheel = kind('wheel', { wide: 6, spokes: 10, paint: null }, ({ wide, spokes, paint }) => {
  const r = wide / 2, all = Array.from({ length: spokes }, (_, i) => i * 360 / spokes)
  return mossy(steel(module('wheel')).tone('black')
    .shape(weld(lathe([[0, -.55], [.24, -.55], [.24, -.38], [.42, -.34], [.42, .34], [.24, .38], [.24, .55], [0, .55]]), ...[-.3, .3].flatMap(y => [band(r, .07, { at: y }), band(r * .55, .035, { at: y })]), ...all.map(t => [bars([[[0, -.3, .3], [0, -.3, r]], [[0, .3, .3], [0, .3, r]], [[0, -.3, r * .55], [0, .3, r], .03]], { thick: .05 }), { turn: t }])))
    .emit(plates(part('buckets'), paint ?? blend('wood', 'stone', .4)).tone('strokes').shape(weld(...all.map(t => [box({ width: .5, height: .62, depth: .46, taper: .25 }), { at: [(r + .12) * Math.sin((t + 180 / spokes) * Math.PI / 180), -.31, (r + .12) * Math.cos((t + 180 / spokes) * Math.PI / 180)], turn: t + 180 / spokes }]))))
    .plug({ ...PIN, at: [0, -.55, 0] }).gives('power').needs('a river'), 'wheel', 8)
})
// #endregion

// #region anchor
// A block with a ring, for a cable that has to hold.
export const anchor = kind('anchor', { wide: 1 }, ({ wide }) => mossy(module('anchor').shape(box({ width: wide, height: .6, depth: wide, edge: .07, taper: .25 })).marks('stone').tint('stone').shade('slate')
  .emit(steel(part('eye')).shape(weld([band(.15, .04), { at: [0, .68, 0], tilt: 90 }], [lathe([[.2, 0], [.2, .05], [0, .05]]), { at: [0, .57, 0] }])))
  .socket('eye', { ...EYE, at: [0, .72, 0] }), 'anchor', 2, .3))
// #endregion

// #region gondola
// A room for one that hangs from a cable. It went from tower to tower, and stopped where it is. A round window looks each way.
export const gondola = kind('gondola', { paint: 'petal' }, ({ paint }) => mossy(plates(module('gondola'), paint)
  .shape(lathe([[0, -2.6], [.34, -2.56], [.62, -2.3], [.70, -1.9], [.66, -1.35], [.40, -1.02], [0, -.95]], { sides: 30, edge: .04 }))
  .emit(steel(part('frame')).shape(weld(band(.71, .045, { at: -1.92 }), lathe([[0, -1.02], [.52, -1.10], [.80, -1.22], [.80, -1.17], [.50, -.98], [.10, -.86], [.07, -.86], [.07, -.12], [0, -.12]], { sides: 26, edge: .02 }), ...[1, -1].map(q => [band(.24, .04), { at: [0, -1.75, q * .68], tilt: q * 90 }]), ...[-.32, .32].map(x => [lathe([[0, -.05], [.18, -.05], [.12, 0], [.18, .05], [0, .05]], { sides: 20, edge: .01 }), { at: [x, 0, 0], tilt: 90 }]), bars([[[-.32, 0, 0], [0, -.35, 0]], [[.32, 0, 0], [0, -.35, 0]], [[-.4, 0, 0], [.4, 0, 0]]], { thick: .035 }))))
  .emit(glow(part('window')).shape(lathe([[0, 0], [.21, 0], [.18, .05], [0, .06]])).lift(-1.75).push(.66).tilt(90), points([[0, 0, 0], [0, 0, 180]]))
  .emit(glow(part('lamp')).shape(orb({ size: .2, detail: 2 })).lift(-2.78))
  .plug({ ...EYE, tilt: 180 }).gives('shelter'), 'gondola', 5, .3))
// #endregion

// ---------------------------------------------------------------- from one socket to another, for between()

// #region cable
// A cable for the spots of between(). It hangs below the straight line by sag, in meters.
export const cable = asks('gear.cable', { sag: 1, thick: .045, tint: 'ink' }, ({ sag, thick, tint }) => part('cable')
  .shape(({ piece }) => rope([0, 0, 0], piece?.to ?? [0, 0, 4], { sag, thick })).marks('bark').tone('black').tint(tint).shade('dark'))
// #endregion
// #region pipe
// A pipe for the spots of between(). It leaves one socket straight, turns only at right angles, and arrives straight at the other.
export const pipe = asks('gear.pipe', { thick: .10, out: .45, paint: null }, ({ thick, out, paint }) => steel(part('pipe'), paint)
  .shape(({ piece }) => { const b = piece?.to ?? [0, 0, 3], go = (p, d) => p.map((v, k) => v + d[k] * out), a1 = go([0, 0, 0], piece?.leaves ?? [0, 1, 0]), b1 = go(b, piece?.arrives ?? [0, 1, 0]); return elbow([[0, 0, 0], a1, [a1[0], b1[1], a1[2]], [a1[0], b1[1], b1[2]], b1, b].filter((p, i, all) => !i || Math.hypot(...p.map((v, k) => v - all[i - 1][k])) > .02), { thick, round: .28 }) }))
// #endregion
// #region strut
// A beam of triangles for the spots of between().
export const strut = asks('gear.strut', { wide: .5, paint: null }, ({ wide, paint }) => steel(part('strut'), paint).tone('black')
  .shape(({ piece }) => { const b = piece?.to ?? [0, 0, 4], l = Math.hypot(...b); return weld([lattice({ long: l, wide, thick: .04 }), { turn: Math.atan2(b[0], b[2]) * 180 / Math.PI, tilt: Math.acos(clamp(b[1] / l, -1, 1)) * 180 / Math.PI }]) }))
// #endregion
// #region frames
// The ribs under a skin. They follow the surface a little inside it, and four long bars run from one to the next.
export const frames = asks('gear.frames', { n: 7, inset: .05, thick: .1, paint: null }, (skin, { n, inset, thick, paint }) => {
  const middle = u => { const p = [.1, .3, .5, .7, .9].map(v => skin(u, v)); return [0, 1, 2].map(k => p.reduce((s, q) => s + q[k], 0) / 5) }, inner = (u, v) => { const p = skin(u, v), c = middle(u); return p.map((x, k) => x + (c[k] - x) * inset) }
  return steel(part('frames'), paint).tone('black').shape(weld(...Array.from({ length: n }, (_, i) => .06 + .88 * i / (n - 1)).map(u => tube(v => inner(u, v), [thick * .6, thick]).sides(6).steps(34)), ...[.12, .37, .63, .88].map(v => tube(u => inner(.04 + .92 * u, v), thick * .5).sides(5).steps(40))))
})
// #endregion
