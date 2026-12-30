// Those who are soft: the ponder and her young, from chapter "Skins from fields". Everything on them that is flesh is a lump,
// so wrap() can put one skin around it.
import { part, asks, live, climb, clamp, points, ring } from './core.js'
import { tube, blade, orb } from './shapes.js'
import { times, pair, melt } from './forms.js'
import { lump } from './lump.js'
import { wrap } from './wrap.js'
import { pose } from './pose.js'
import { chain, limbs, gait, flanks } from './limbs.js'
import { eye } from './wilds.js'
import * as gear from './gear.js'

const skin = p => p.marks('skin').tint('mint').shade('water').fade('petal')

// #region gill
// It breathes through these when it is under water, and hears with them when it is not. A stem with leaflets on two sides.
export const gill = asks('kit.gill', { long: 1, leaves: 26 }, ({ long, leaves }) => {
  const leaflet = part('leaflet').shape(blade({ length: .34, width: .085, curl: .7, fold: .3 }).steps(4)).tilt(60).size(({ k }) => 1.15 * Math.sin(Math.PI * (.1 + .86 * k)) ** .7)
  const stem = part('stem').shape(tube([[0, 0, 0], [0, .35, .06], [0, .75, -.02], [0, 1.05, -.25]], u => .05 * (1 - u) + .012).sides(6)).emit(leaflet, climb(leaves, { from: .12, turn: 180 }))
  return part('gill').shape(melt(stem)).marks('leaf').tint('flower').fade('light').shade('wine').sway(.4).size(long)
})
// #endregion

// #region ponderhead
// The head of a young ponder, which looks around. Its throat is a lump of its own, because it moves with every breath.
export const ponderhead = asks('kit.ponderhead', { size: 1 }, ({ size }) => {
  const face = lump([0, .12, .42], [.9, .34, .56]).add(lump([0, 0, .84], [.76, .22, .38]), { soft: .22 })
    .add(lump([.8, .22, .62], .16), { soft: .1 }).add(lump([.15, .2, 1.1], .07), { soft: .1 }).twin()
  const throat = skin(part('throat').shape(lump([0, 0, 0], [.6, .36, .44]).tint('light')).follow([0, -.2, .44]))
    .size(live(({ t }) => 1 + .05 * Math.sin(2.2 * t)))
  // The mouth is a line on the skin: a few points in the air before the face, and each of them goes to the skin.
  const mouth = [[-1, .03, .62], [-.86, -.04, .95], [-.5, -.07, 1.3], [0, -.075, 1.4], [.5, -.07, 1.3], [.86, -.04, .95], [1, .03, .62]].map(p => face.onto(...p))
  return skin(part('head').shape(face)).size(size).emit(part('mouth').shape(tube(mouth, u => .008 + .008 * Math.sin(Math.PI * u)).sides(5).steps(30)).tint('wine').shade('ink').tone('black'))
    .tilt(live(({ t, up }) => 3 + 6 * Math.sin(.9 * t + (up?.i ?? 0)))).turn(live(({ t, up }) => 14 * Math.sin(.6 * t + 2 * (up?.i ?? 0))))
    .emit(throat).emit(eye({ size: .18 }), pair([.89, .25, .68], 62))
    .emit(gill({ long: .62 }).follow(({ i }) => [i < 3 ? .66 : -.66, .22 - .1 * (i % 3), .1 - .13 * (i % 3)]).turn(({ i }) => (i < 3 ? 1 : -1) * (100 + 34 * (i % 3))).tilt(({ i }) => 50 + 13 * (i % 3)), times(6))
})
// #endregion

// #region ponderling
// A young ponder. It cannot hold a pond yet, but it holds a puddle. With skin: false it is still in pieces.
export const ponderling = asks('kit.ponderling', { size: 1, legs: true, skin: true, cell: .055, folds: 0, soft: .16 }, ({ size, legs: walks, skin: one, cell, folds, soft }) => {
  const belly = skin(part('belly')).lift(.86).shape(lump([0, 0, -.2], [.6, .5, .8]).add(lump([0, .06, .44], [.52, .46, .5]), { soft: .3 }).add(lump([0, -.2, .1], [.52, .42, .74]).tint('light'), { soft: .2 }))
  // A bone and its flesh: a lump that is as long as the bone, so its radius is in meters.
  const bone = (name, long, from, to) => skin(part(name)).shape(lump([[0, 0, 0], [0, long, 0]], u => from + (to - from) * u))
  const tail = chain(7, { long: .27, wide: [.36, .05] }).follow([0, .8, -.86]).dress(({ i }) => bone('bit', .27, .31 - .04 * i, .27 - .04 * i))
    .pose(pose([-112, -6, 4, 9, 10, 8, 6]).plus(pose(({ t, up }) => [0, 11 * Math.sin(1.8 * t + up.up.i)]).lag(.2)))
  const all = skin(part('ponderling')).size(size).emit(belly).emit(ponderhead().follow([0, 1.1, .56])).emit(tail), covered = made => one ? wrap(made, { soft, cell, folds }) : made
  if (!walks) return covered(all)
  const legs = limbs({ hips: flanks(2, .43, .68, 1.1), feet: flanks(2, .66, .07, 1.15), bones: [.42, .38], reach: .22, lift: .14, seconds: .5, gait: gait('wave', { legs: 4 }) })
  const toe = i => lump([[.05 * i, 0, .12], [.115 * i, -.03, .32]], .058).tint('petal'), foot = skin(part('foot')).shape(lump([0, 0, .05], [.2, .09, .2]).add([-1.5, -.5, .5, 1.5].map(toe), { soft: .06 }))
  return covered(all.state({ nimble: 1.4 }).act(legs.step).keep(legs.stand).emit(legs.leg(bone('thigh', .42, .25, .19), bone('shin', .38, .18, .155), foot), legs.all))
})
// #endregion

// #region napper
// The same animal asleep: rolled up, with its chin on its tail. It does not bend, so one still skin is enough for all of them.
export const napper = asks('kit.napper', { size: 1 }, ({ size }) => {
  const body = lump([[.34, .3, .3], [-.05, .36, .5], [-.5, .32, .22], [-.52, .26, -.24], [-.12, .19, -.5], [.36, .12, -.42], [.62, .09, -.02], [.6, .07, .36]], u => .1 + .3 * Math.sin(Math.PI * Math.min(1, .16 + .84 * u) ** .8) ** 1.1)
  const face = lump([.42, .3, .3], [.34, .2, .4]).add(lump([.56, .25, .5], [.24, .14, .24]), { soft: .1 }).add(lump([.7, .38, .22], .09).add(lump([.36, .38, .56], .09)), { soft: .06 })
  const all = body.add(face, { soft: .1 }).add(lump([.5, .15, .4], [.26, .12, .28]).tint('light'), { soft: .08 }).add(lump([[.1, .16, .62], [.3, .07, .84]], .08).tint('petal'), { soft: .05 })
  const line = (name, points) => part(name).shape(tube(points.map(p => face.onto(...p)), .014).sides(5)).tint('ink').tone('black')
  return skin(part('napper').shape(all.cell(.045))).size(size)
    .emit(line('lid', [[.84, .42, .26], [.9, .36, .34], [.86, .34, .44]])).emit(line('lid', [[.38, .42, .72], [.46, .36, .78], [.56, .34, .74]]).as('other')).emit(line('mouth', [[.86, .22, .38], [.84, .2, .62], [.64, .2, .78], [.46, .22, .8]]))
    .emit(gill({ long: .36, leaves: 16 }).follow(({ i }) => [[.44, .44, .02], [.36, .46, .0], [.1, .46, .36], [.06, .42, .3]][i]).turn(({ i }) => [70, 130, -100, -150][i]).tilt(48), times(4))
})
// #endregion

// #region stranger
// Somebody whom nobody has seen before, from a dozen numbers. Everything is measured from them, so whatever they are, the pieces
// meet and the legs reach the ground. All of them are meters, but for legs and gills, which are counted, and color, a number from 0 to 4.
const COATS = [['mint', 'water', 'petal', 'light'], ['petal', 'wine', 'light', 'foam'], ['stone', 'slate', 'mint', 'flower'], ['flower', 'red', 'light', 'straw'], ['water', 'deep', 'mint', 'petal']]
export const stranger = asks('kit.stranger', { length: 1.5, belly: .55, head: .85, neck: .25, legs: 4, height: .62, thick: .19, tail: 1.5, gills: 6, back: .1, folds: 0, color: 0 }, s => {
  const [tint, shade, fade, light] = COATS[Math.abs(Math.round(s.color)) % COATS.length], n = Math.max(1, Math.round(s.legs / 2)), fat = s.belly
  const coat = p => p.marks('skin').tint(tint).shade(shade).fade(fade), high = s.height + .55 * fat, half = s.length / 2
  const belly = coat(part('belly').shape(lump([0, 0, 0], [fat, .84 * fat, half + .5 * fat]).add(lump([0, s.back + .2 * fat, -.15 * s.length], [.7 * fat, .7 * fat, .5 * half + .3 * fat]), { soft: .3 }).add(lump([0, -.35 * fat, 0], [.8 * fat, .62 * fat, half + .3 * fat]).tint(light), { soft: .15 }))).lift(high).size(live(({ t }) => 1 + .014 * Math.sin(2 * t)))
  const w = s.head, face = lump([0, .1, .3 * w], [w * .8, .3 + .1 * w, .55 * w + .1]).add(lump([0, -.02, .75 * w], [w * .66, .22, .35 * w + .06]), { soft: .2 }).add(lump([.66 * w, .1 + .24 * w, .5 * w], .1 + .07 * w), { soft: .1 }).twin()
  const at = face.onto(.75 * w, .14 + .26 * w, .72 * w), line = [[-1, .0, .5], [-.8, -.07, .85], [-.4, -.1, 1.3], [0, -.1, 1.5], [.4, -.1, 1.3], [.8, -.07, .85], [1, .0, .5]].map(([x, y, z]) => face.onto(x * w, y, z * w))
  const throat = coat(part('throat').shape(lump([0, 0, 0], [.52 * w, .24 + .06 * w, .42 * w]).tint(light))).follow([0, -.16, .3 * w]).size(live(({ t }) => 1 + .05 * Math.sin(2.2 * t)))
  const head = coat(part('head').shape(face)).emit(throat).emit(part('mouth').shape(tube(line, .013).sides(5)).tint('wine').shade('ink').tone('black')).emit(eye({ size: .15 + .05 * w }), pair([Math.abs(at[0]) + .01, at[1], at[2]], 58))
    .emit(gill({ long: .3 + .35 * w }).follow(({ i }) => [i % 2 ? -.5 * w : .5 * w, .22 - .05 * i, -.02 - .06 * i]).turn(({ i }) => (i % 2 ? -1 : 1) * (100 + 17 * i)).tilt(({ i }) => 48 + 6 * i), times(Math.round(s.gills)))
  // A bone and its flesh: a lump that is as long as the bone. from and to are radii in meters.
  const bone = (name, long, from, to) => coat(part(name)).shape(lump([[0, 0, 0], [0, long, 0]], u => from + (to - from) * u))
  const turn = live(({ t, up }) => 14 * Math.sin(.6 * t + 2 * (up?.i ?? 0))), step = .12 + .3 * s.neck, wide = i => .78 * fat - (.78 * fat - .26) * i / 3
  const neck = chain(3, { long: step, wide: [.7 * fat, .34] }).follow([0, high + .25 * fat, half]).dress(({ i }) => bone('neckbone', step, wide(i), wide(i + 1))).end(head.turn(turn), { up: [0, 1, 0], front: [0, 0, 1] }).pose(pose([58 - 30 * s.neck, -6, 4]).plus(pose(({ t }) => 3 * Math.sin(.9 * t)).lag(.2)))
  const m = Math.max(2, Math.round(s.tail / .24)), piece = Math.max(.08, s.tail / m), left = i => 1 - i / m
  const tail = chain(m, { long: piece, wide: [.4, .05] }).follow([0, high, -half - .2 * fat]).dress(({ i }) => coat(part('bit').shape(lump([[0, 0, 0], [0, piece, 0]], u => [.62 * fat * left(i + u) + .04, .62 * fat * left(i + u) ** .7 + .05])))).pose(pose(({ i }) => i ? 5 : -108).plus(pose(({ t }) => [0, 40 / m * Math.sin(1.8 * t)]).lag(.16)))
  const t = s.thick, hips = .72 * fat, out = hips + .16 + .1 * s.height, reach = .16 + .16 * s.height, foot = Math.max(.06, .8 * t), hip = high - .12, long = 1.1 * Math.hypot(out - hips + reach, hip - foot), row = .9 * s.length * (n > 1 ? 1 : 0)
  const legs = limbs({ hips: flanks(n, hips, hip, row), feet: flanks(n, out, foot, row).map(([x, y, z]) => [x, y, z + .08]), bones: [long * .52, long * .48], reach, lift: .1 + .12 * s.height, seconds: .4 + .18 * s.height, gait: n === 2 ? gait('wave', { legs: 4 }) : null })
  const paw = coat(part('paw').shape(lump([0, .07 - foot, .03], [1.1 * t, .08, 1.1 * t]).add([-1, 0, 1].map(i => lump([[.4 * t * i, .07 - foot, .06], [.8 * t * i, .36 * t - foot, 1.9 * t]], .36 * t).tint(fade)), { soft: .05 })))
  const all = coat(part('stranger')).state({ nimble: 1.4 }).act(legs.step).keep(legs.stand).emit(belly).emit(neck).emit(tail).emit(legs.leg(bone('thigh', long * .52, 1.3 * t, t), bone('shin', long * .48, t, .8 * t), paw), legs.all)
  return wrap(all, { soft: .16, cell: clamp((s.length + s.tail + 1) / 62, .05, .09), folds: s.folds })
})
// #endregion

// #region warmer
// A machine that has never stopped heating its water. Its steam is a lump, seven times: each puff rises for nine seconds and grows.
export const warmer = asks('kit.warmer', { puffs: 7, windows: true }, ({ puffs, windows }) => {
  const fire = part('fire').shape(orb({ size: 1.7 })).tint('flower').fade('light').glow(1)
  const pipe = part('pipe').marks('iron').tint('stone').shade('ridge').fade('slate').shape(tube([[0, 5, 3], [0, 5.4, 5.2], [0, 3, 6.6], [0, -2, 6.8]], .5).sides(16))
  const age = ({ t, i }) => (t / 9 + i / puffs) % 1
  const steam = part('steam').marks('veil').tint('haze').shade('far')
    .shape(lump([[0, 0, 0], [.6, .3, .2], [-.5, .4, .1], [.1, .8, -.2]].map(p => lump(p, .6)), { soft: .5 }).cell(.12))
    .follow(live(c => [2.5 * age(c) ** 2, 17 + 7 * age(c), 0])).size(live(c => 2.4 * age(c) * (1 - age(c) ** 3)))
  const body = part('warmer').emit(gear.tank({ wide: 7, high: 8.5 }).lift(1.6)).emit(gear.leg({ high: 2.8, reach: 1.4 }).lift(2.6).push(2.6), ring(5, { radius: 0 }))
    .emit(pipe, points([[0, 0, -60], [0, 0, 52]])).emit(gear.organ({ high: 4.5, pipes: 7 }).size(1.6).lift(10.1)).emit(steam, times(puffs)).emit(gear.cabin().size(1.2).follow([3.4, 8.4, -.4]))
  return windows ? body.emit(fire.follow([0, 3.6, 2.9])).emit(fire.size(.36).lift(7).push(3.4), points([[0, 0, -40], [0, 0, 40], [0, 0, 0]])) : body
})
// #endregion
