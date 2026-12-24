// Things that are made of lines (chapter 10). Written with the library and nothing else.
import { part, asks, live, climb, tip, points, variety } from './core.js'
import { blade, stone, orb, tube } from './shapes.js'
import { times, pair, hoop } from './forms.js'
import { sweep, shingles } from './sweep.js'
import { rail } from './rail.js'
import { blend } from './palettes.js'
import * as kit from './kit.js'

// #region coiler
// A long animal that lies wound around something. It grows all its life, and it never leaves what it has chosen.
// It eats what bores into bark and what rots in the gaps of walls, so whatever it holds grows very old. Give it a line
// that ends at its neck. look is where its head points: degrees around the up axis, then degrees downwards.
export const coiler = asks('kit.coiler', {
  thick: .5, look: [0, 10], around: 13, fins: 40, awake: 1,
}, (line, { thick, look, around, fins, awake }) => {
  const way = rail(line), rise = u => Math.sin(Math.PI / 2 * Math.min(1, u / .45)) ** .8
  const wide = u => thick * (.1 + .9 * rise(u)) * (1 - .34 * Math.max(0, (u - .7) / .3) ** 2)
  const breath = (t, u) => Math.sin(.9 * t - 7 * u)            // a wave that runs from the head to the tail

  const scale = part('scale').shape(blade({ length: 1, width: .92, curl: .5, fold: .12, belly: .5 }).steps(4))
    .marks('leaf').tint(({ u, rng }) => blend('moss', 'petal', .25 + .5 * u + rng(-.12, .12))).fade('light').shade('under')
    .size(({ wide }) => 1.7 * wide).tilt(({ i }) => 79 - i % 3)
  const fin = part('fin').shape(blade({ length: 1, width: .8, curl: .2, fold: .06, belly: .3 }).steps(5))
    .marks('veil').tint('flower').fade('light').shade('red').sway(.3)
    .turn(90).roll(live(({ t, u }) => 118 + 9 * breath(t, u))).push(({ u }) => .8 * wide(u)).size(({ k, u }) => 2.3 * wide(u) * Math.sin(Math.PI * (.12 + .8 * k)))
  const body = part('coiler').shape(sweep(way).radius(wide)).marks('skin').tint('petal').shade('wine')
    .emit(scale, shingles(around, { arc: 300, to: .985 }))
    .emit(fin, climb(fins, { from: .04, to: .97, turn: 0 }))

  // The head points along z. Its jaw is a little open, and it feels its way with two pairs of whiskers.
  const hide = name => part(name).marks('skin').tint(blend('moss', 'petal', .8)).fade('light').shade('under')
  const bend = u => Math.sin(Math.PI * (.2 + .72 * u))
  const skull = hide('skull').shape(sweep([[0, 0, -1.1], [0, .16, -.4], [0, .14, .5], [0, .02, 1.3], [0, -.06, 1.75]])
    .radius(u => [.16 + .62 * bend(u) * (1 - .45 * u), .12 + .42 * bend(u) * (1 - .6 * u)]))
  const jaw = hide('jaw').shape(sweep([[0, -.12, -.8], [0, -.26, .1], [0, -.3, .9], [0, -.24, 1.45]])
    .radius(u => [.14 + .5 * bend(u) * (1 - .5 * u), .1 + .16 * bend(u)])).tint(blend('moss', 'light', .5)).tilt(live(({ t }) => 3 + 2 * Math.sin(.9 * t)))
  const lid = hide('lid').shape(blade({ length: .62, width: .5, curl: 1.1, belly: .5, fold: .1 }).steps(5))
    .lift(.3).tilt(live(({ t }) => awake && Math.sin(.6 * t) < .97 ? 4 : 62))
  const crest = part('crest').shape(blade({ length: 1.25, width: .5, curl: .5, belly: .35, fold: .25 }).steps(6))
    .marks('leaf').tint('flower').fade('light').shade('wine').sway(.3)
    .follow(({ k }) => [.62 * Math.sin(2.6 * (k - .5)), .42 * Math.cos(2.6 * (k - .5)), -.5]).turn(({ k }) => 180 - 150 * (k - .5)).tilt(({ i }) => 50 + 14 * (i % 2)).size(({ k }) => 1.15 - .8 * Math.abs(k - .5))
  const whisker = part('whisker').shape(sweep([[0, 0, 0], [0, .5, .22], [0, 1, .1], [0, 1.6, .4]]).radius(u => .035 * (1 - u) + .006).sides(6))
    .tint('petal').fade('flower').shade('stain').sway(1.4)
  const head = part('head').size(1.6 * thick).turn(look[0]).tilt(look[1])
    .emit(skull).emit(jaw).emit(crest, times(11))
    .emit(kit.eye({ size: .34 }).emit(lid), pair([.52, .3, .42], 62))
    .emit(whisker.tilt(118), pair([.3, -.06, 1.45], 50)).emit(whisker.size(.6).tilt(135), pair([.3, -.3, 1], 74))
  const [x, y, z] = way.at(1)
  return part('long').emit(body).emit(head.follow([x, y, z]))
})
// #endregion

// #region skull
// The skull of a giant, 8 meters long. It looks along z. Its horns are missing: they belong to the scene that wants them.
export const skull = asks('kit.skull', { size: 1 }, ({ size }) => {
  const bone = name => part(name).marks('stone').tint('stone').shade('slate').fade('light')
  const dark = (name, shape) => part(name).shape(shape).tint('ink').shade('dark')
  const head = bone('head').shape(sweep([[0, 1.3, -2.6], [0, 2.5, -1.4], [0, 2.5, .4], [0, 1.6, 2.6], [0, .9, 4.6], [0, .3, 5.6]])
    .radius(u => { const bulge = Math.sin(Math.PI * (.16 + .74 * u)) ** .8; return [.2 + 1.75 * bulge * (1 - .5 * u), .16 + 1.3 * bulge * (1 - .45 * u)] }).rough(.06, .8))
  // A bow of bone around each socket.
  const bow = bone('bow').shape(({ i }) => sweep([[.6, 2.9, .3], [1.5, 3, .7], [2, 2.3, 1.2], [1.7, 1.4, 1.9], [1, 1.3, 2.5]].map(([x, y, z]) => [i ? -x : x, y, z])).radius(u => .42 - .2 * u))
  const tooth = bone('tooth').shape(sweep([[0, 0, 0], [0, -.5, .05], [0, -1, .3]]).radius(u => .01 + .17 * (1 - u)))
    .follow(({ i }) => [i % 2 ? .62 : -.62, .9 - .05 * i, 2.4 + .28 * i])
  return part('skull').size(size).tilt(5).lift(-.3).emit(head)
    .emit(dark('socket', orb({ size: 1.7, squash: .8 })), pair([1.02, 1.75, 1.1], 50)).emit(dark('nostril', orb({ size: .42 })), pair([.3, 1.42, 4.3], 30))
    .emit(bow, times(2)).emit(tooth, times(10))
})
// #endregion

// #region gate
// What is left of a gate: courses of stone blocks, each a little behind the one below it, with a round doorway of iron.
// Somebody keeps a light in there. The gate looks along z. The middle of the doorway is at [-1.9, 1.9, 5.2], and with five courses the top is 6.7 meters high.
export const gate = asks('kit.gate', { courses: 5 }, ({ courses }) => {
  const door = [-1.9, 1.9], rows = Array.from({ length: courses }, (_, j) => ({ y: 1.35 * j, wide: 16 - 2.1 * j, front: 4.6 - .95 * j }))
  const spots = rows.flatMap(({ y, wide, front }) => {
    const n = Math.round(wide / 2.1), along = Array.from({ length: n }, (_, k) => [(k + .5) * wide / n - wide / 2, y, front, 0])
    const sides = [1, 2, 3, 4].flatMap(k => [-1, 1].map(side => [side * (wide / 2 - 1), y, front - 1.9 * k, 90]))
    return [...along, ...sides]
  }).filter(([x, y, z]) => z < 0 || Math.hypot(x - door[0], y + .6 - door[1]) > 2.2)      // no block stands in the doorway
  const masonry = name => part(name).marks('stone').tint('stone').shade('slate')
  const block = masonry('block').shape(variety(8, i => stone({ width: 2.12, height: 1.4, depth: 2.1, cuts: 6, block: 8, soft: .05, seed: 40 + i }).steps(3)))
    .follow(({ i }) => spots[i]).turn(({ i, rng }) => spots[i][3] + rng(-3, 3)).tilt(({ rng }) => rng(-2, 2))
  const core = masonry('core')                                  // what fills the inside of a course
    .shape(({ i }) => stone({ width: rows[i].wide - 2, height: 1.36, depth: 7.5, cuts: 0, block: 12 }).steps(3)).follow(({ i }) => [0, rows[i].y, rows[i].front - 4.4])
  const portal = part('portal').shape(hoop({ radius: 2.05, thick: .3 }).sides(12).steps(60)).marks('metal').tint('slate').shade('ridge').fade('stone')
    .emit(part('dark').shape(orb({ size: 3.8 })).tint('dark').shade('ink').size([1, 1, .25]).lift(-1.9).push(-.2))
    .emit(part('light').shape(orb({ size: .9 })).tint('flower').glow(.9).follow([.3, -1.6, .1]))
  return part('gate').emit(block, times(spots.length)).emit(core, times(courses)).emit(portal.follow([...door, 5.2]))
})
// #endregion

// #region claw
// The arm of a machine that nobody remembers, 22 meters long. It rises out of the ground, leans to the right and towards us, and ends in three fingers.
export const claw = asks('kit.claw', { size: 1 }, ({ size }) => {
  const iron = name => part(name).marks('metal').tint('stone').shade('ridge')
  return iron('claw').size(size).shape(tube([[0, 0, 0], [5.5, 5.6, 8], [9.6, 9.2, 12.1], [12.2, 11, 15.2]], u => .66 - .2 * u).sides(8))
    .emit(iron('joint').shape(orb({ size: 1.5 })).lift(-.75), tip())
    .emit(iron('finger').shape(tube([[0, 0, 0], [0, 1.4, .5], [0, 2.6, .1]], u => .3 - .2 * u).sides(6)).tilt(30), tip(3))
})
// #endregion
