// Wayfarers: those who walk through chapter "Joints, forwards and backwards". Everything on them that bends is a chain, and every
// leg is made by limbs(). With legs: false they give only the body, for legs of your own.
import { part, asks, over, tip, ring, points, scatter, live, ease, mix } from './core.js'
import { shortWay } from './session.js'
import { tube, turned, blade } from './shapes.js'
import { times, pair, polar, cloth, sheet } from './forms.js'
import { blend } from './palettes.js'
import { lathe, box, bars, band, weld } from './forge.js'
import { stem } from './organs.js'
import { pose } from './pose.js'
import { chain, limbs, gait, around, flanks } from './limbs.js'
import * as gear from './gear.js'
import { eye, curtain } from './wilds.js'
import { moss, grass, fiddlehead, canopy } from './kit.js'

// #region bone
// One bone, one meter long, with a knob where the next one begins. It is drawn as long as its bone in the chain.
export const bone = asks('kit.bone', { thick: .05, end: .5 }, ({ thick, end }) => part('bone')
  .shape(tube([[0, 0, 0], [0, .35, .012], [0, .75, .008], [0, 1, 0]], u => thick * (1 - (1 - end) * u + .55 * Math.exp(-240 * (u - 1) ** 2))).sides(9).steps(22))
  .marks('skin').tone('strokes').tint('stone').shade('slate'))
// #endregion

// #region tracks
// A witness. It looks at everybody with this name, and wherever one of them touches the ground it leaves a mark.
// A foot that stands leaves one mark, and a foot that slides leaves a smear. n is how many marks are kept.
export const tracks = asks('kit.tracks', { n: 240, size: .16, gap: .07, touch: .09, tint: 'under' }, (name, { n, size, gap, touch, tint }) => {
  const watch = live(c => {
    if (!c.host) return 1                                     // the world does not run yet
    const book = (c.host.book ??= { list: [], next: 0, last: new Map() }), floor = c.host.floor
    for (const { node } of c.near(name)) {
      const [x, y, z] = [node.matrix[12], node.matrix[13], node.matrix[14]], ground = floor(x, z), last = book.last.get(node)
      if (y - ground > touch) { book.last.delete(node); continue }                       // it is in the air
      if (last && Math.hypot(x - last[0], z - last[2]) < gap) continue                   // it has not moved
      const mark = [x, ground + .012, z]
      book.last.set(node, mark); book.list[book.next++ % n] = mark
    }
    return 1
  })
  const mark = part('mark').shape(turned([[size, 0], [size * .8, .012], [0, .016]]).sides(12).steps(4)).tint(tint).shade('dark').tone('black')
    .follow(live(({ i, up }) => up.host?.book?.list[i] ?? [0, -50, 0]))
  return part('tracks').size(watch).emit(mark, times(n))
})
// #endregion

// #region tidewalker
// It lives on the line where the sea ends, and turns over what the last wave has brought. It has never been seen to sit down.
export const tidewalker = asks('kit.tidewalker', { size: 1, legs: true, gait: null }, ({ size, legs: walks, gait: order }) => {
  const skin = p => p.marks('skin').tone('strokes').tint('foam').fade('petal').shade('slate')
  const body = skin(part('body').shape(tube([[0, 1.62, .62], [0, 1.84, .3], [0, 1.86, -.2], [0, 1.74, -.7]], u => .08 + .33 * Math.sin(Math.PI * (.06 + .88 * u)) ** .8).sides(20).steps(26)))
  const feather = part('feather').shape(blade({ length: .66, width: .24, curl: .7, belly: .55, fold: .2 })).marks('leaf').tint('flower').fade('light').shade('wine').sway(.4)
  // Its cloak lies on the back: every feather begins on the skin and points to the tail, the front ones over the ones behind them.
  const back = (z, a) => { const r = .43 - .5 * (z + .12) ** 2; return [r * Math.sin(a), 1.8 - .1 * Math.max(0, -z - .1) + r * Math.cos(a), z] }
  const cloak = feather.follow(({ i, n }) => back(.34 - .86 * i / (n - 1), 1.05 * Math.sin(2.4 * i + .6)))
    .turn(({ i }) => 180 - 34 * Math.sin(2.4 * i + .6)).tilt(({ i }) => 76 + 5 * (i % 3)).size(({ i, n }) => 1.05 - .3 * i / (n - 1))
  // The neck is a chain. It nods, and each joint nods a little later than the one before it.
  const head = skin(part('head').shape(tube([[0, 0, -.12], [0, .02, .02], [0, 0, .16], [0, -.05, .42], [0, -.13, .62]], u => .025 + .105 * Math.sin(Math.PI * Math.min(1, .1 + 1.5 * u)) ** 1.2 * (u < .65 ? 1 : .4)).sides(12).steps(20))).fade('ink').tilt(-84)
    .emit(eye({ size: .08 }), pair([.085, .045, .04], 64))
    .emit(feather.size(({ i }) => .72 - .1 * i).follow([0, .08, -.06]).turn(180).tilt(({ i }) => 26 + 18 * i), times(4))
  const neck = chain(7, { long: .2, wide: [.24, .1] }).follow([0, 1.74, .5]).dress(skin(stem())).end(head)
    .pose(pose([54, -22, -20, -8, 14, 26, 36]).plus(pose(({ t, up }) => [5 * Math.sin(1.8 * t + up.up.i), 6 * Math.sin(.6 * t + 2 * up.up.i)]).lag(.1)))
  const tail = chain(10, { long: .17, wide: [.16, .03] }).follow([0, 1.76, -.62]).dress(skin(stem()))
    .pose(pose([-86, -4, -4, -3, 0, 4, 8, 10, 12, 12]).plus(pose(({ t, up }) => [3 * Math.sin(1.1 * t), 9 * Math.sin(1.9 * t + up.up.i)]).lag(.14)))
  const upper = part('tidewalker').size(size).emit(body).emit(cloak, times(23)).emit(neck).emit(tail)
  if (!walks) return upper
  const legs = limbs({ hips: flanks(2, .26, 1.78, .8), feet: flanks(2, .4, .03, 1.05), bones: [1, 1.04], side: 'back', reach: .5, lift: .34, seconds: .5, gait: order })
  const thigh = part('thigh').shape(tube([[0, -.06, 0], [0, .3, .02], [0, 1, 0]], u => .13 - .09 * u + .02 * Math.exp(-90 * (u - 1) ** 2)).sides(9)).marks('skin').tint('foam').fade('wine').shade('slate')
  return upper.state({ nimble: 2 }).act(legs.step).keep(legs.stand).emit(legs.leg(thigh, tideshin(), tidefoot()), legs.all)
})
// Its shin and its foot, for legs of your own.
export const tideshin = () => part('shin').shape(tube([[0, 0, 0], [0, .5, -.02], [0, 1, 0]], u => .048 - .018 * u).sides(7)).tint('wine').fade('ink').shade('ink')
export const tidefoot = () => part('foot').shape(turned([[0, -.03], [.17, -.028], [.16, 0], [.05, .05], [0, .08]]).ridges(3, .16).sides(24)).tint('wine').shade('ink')
// #endregion

// #region porter
// It carries what a family owns, from one season to the next. Nobody drives it. It knows the way, and the family walks behind.
export const porter = asks('kit.porter', { size: 1, legs: true, gait: null, load: true }, ({ size, legs: walks, gait: order, load: loaded }) => {
  const hide = p => p.marks('skin').tone('rings').tint(blend('slate', 'stain', .45)).shade('ridge').fade('petal')
  // The body, and nine plates that slide over each other. u runs from the shoulders to the tail.
  const line = u => [0, 1.2 + .2 * Math.sin(Math.PI * (.08 + .8 * u)), 1.3 - 2.75 * u], wide = u => .2 + .5 * Math.sin(Math.PI * (.12 + .8 * u)) ** .8
  const body = hide(part('body').shape(tube([0, .25, .5, .75, 1].map(line), u => [wide(u), .76 * wide(u)]).rough(.06, .5).sides(22).steps(30)))
  const plate = part('plate').shape(({ i }) => { const u = .1 + .095 * i; return sheet((q, v) => { const s = u + .17 * q, a = Math.PI * (.02 + .96 * v), r = wide(Math.min(1, s)) + .07 + .08 * q, [, y, z] = line(s); return [-1.08 * r * Math.cos(a), y + .1 + .82 * r * Math.sin(a), z] }, { rows: 4, columns: 20 }) })
    .marks('agate').grain(.5).tint('stone').fade('petal').shade('stain')
  const feeler = part('feeler').shape(tube([[0, 0, 0], [0, .3, .1], [0, .62, .02], [0, .85, .16]], u => .026 - .018 * u).sides(5)).tint('petal').fade('flower').shade('wine').tilt(live(({ t, i }) => 38 + 9 * Math.sin(1.3 * t + 2 * i)))
  const head = hide(part('head').shape(tube([[0, 0, -.3], [0, .04, 0], [0, -.05, .42], [0, -.2, .66]], u => .1 + .2 * Math.sin(Math.PI * (.1 + .8 * u))).sides(16))).tilt(-60)
    .emit(eye({ size: .16 }), pair([.22, .12, .14], 60)).emit(feeler, pair([.1, .2, .2], 24))
  const neck = chain(4, { long: .24, wide: [.44, .3] }).follow([0, 1.12, 1.15]).dress(hide(stem())).end(head)
    .pose(pose([78, 4, -8, -14]).plus(({ t, level, up }) => [4 * Math.sin(.9 * t + level + up.up.i), 7 * Math.sin(.5 * t - .6 * level + 2 * up.up.i)]))
  const tail = chain(9, { long: .2, wide: [.26, .05] }).follow([0, 1.12, -1.35]).dress(hide(stem()))
    .pose(pose([-104, -8, -8, -4, 6, 10, 12, 12, 12]).plus(pose(({ t, up }) => [2 * Math.sin(1.1 * t), 12 * Math.sin(1.7 * t + up.up.i)]).lag(.16)))

  // The load: a mat, a chest, three rolls, two jars, and a lamp that swings from a pole.
  const woven = (name, tint, fade) => part(name).marks('agate').grain(.3).tint(tint).fade(fade).shade('wine')
  const roll = woven('roll', 'flower', 'straw').shape(tube([[-.62, 0, 0], [.62, 0, 0]], .16).sides(14))
  const jar = part('jar').shape(turned([[0, 0], [.16, .02], [.24, .2], [.2, .4], [.1, .5], [.14, .58], [0, .6]]).ridges(7, .05).sides(28)).marks('agate').grain(.4).tint('mint').fade('foam').shade('water')
  const lamp = part('lantern').shape(turned([[.02, 0], [.09, .03], [.13, .15], [.09, .29], [.03, .33]]).ridges(6, .08).sides(18)).tint('flower').fade('light').glow(1)
  const cord = chain(4, { long: .13 }).dress(part('cord').shape(tube([[0, 0, 0], [0, 1, 0]], .08).sides(4)).tint('ink')).tilt(180).trail().end(lamp)
  const pole = part('pole').shape(tube([[0, 0, 0], [0, 1, .05], [0, 1.6, .35], [0, 1.72, .8]], .022).sides(5)).tint('bark').tone('black').emit(cord.follow([0, 1.72, .8]))
  const load = part('load').follow([0, 2.02, -.1])
    .emit(woven('mat', 'petal', 'light').shape(cloth([[-.95, -.34, .62], [.95, -.34, .62], [.95, -.34, -.62], [-.95, -.34, -.62]], { sag: -.38, rows: 10, columns: 16 })))
    .emit(part('chest').shape(box({ width: .8, height: .42, depth: .56, edge: .04 })).marks('bark').tint('wood').shade('dark').lift(.06))
    .emit(roll.follow(({ i }) => [0, [.16, .16, .6][i], [.46, -.46, .06][i]]), times(3))
    .emit(jar.follow(({ i }) => [[.26, -.24][i], .48, [-.2, .28][i]]).size(({ i }) => .9 - .2 * i), times(2)).emit(pole.follow([.25, 0, .6]))
  let upper = part('porter').size(size).emit(body).emit(plate, times(8)).emit(neck).emit(tail)
  if (loaded) upper = upper.emit(load)
  if (!walks) return upper
  const legs = limbs({ hips: flanks(3, .5, 1.12, 1.5), feet: flanks(3, 1.12, .06, 2.1), bones: [.86, 1.18], reach: .45, lift: .32, seconds: .5, gait: order })
  return upper.state({ nimble: 1.6 }).act(legs.step).keep(legs.stand).emit(legs.leg(...porterleg()), legs.all)
})
// The three pieces of its leg, for legs of your own: legs.leg(...kit.porterleg()).
export const porterleg = () => {
  const hide = p => p.marks('skin').tone('rings').tint(blend('slate', 'stain', .45)).shade('ridge')
  return [hide(part('thigh').shape(tube([[0, -.05, 0], [0, .4, .05], [0, .86, 0]], u => .17 - .075 * u).sides(10))).fade('petal'),
    hide(part('shin').shape(tube([[0, 0, 0], [0, .25, -.03], [0, .8, -.03], [0, 1.18, 0]], u => .105 - .06 * u + .03 * Math.exp(-60 * u * u)).sides(9))).fade('ink'),
    hide(part('foot').shape(turned([[0, -.06], [.17, -.055], [.16, 0], [.07, .07], [0, .09]]).sides(16))).fade('slate')]
}
// #endregion

// #region ferry
// It walked over the bay with people on its deck, from one jetty to the other. The jetties are gone. It lay down in the reeds,
// and has slept for so long that a tree stands on its deck. self.awake runs from 0 to 1 while it gets up.
const steel = p => p.marks('iron').tint(blend('stone', 'slate', .4)).shade('ridge').fade('stone'), plated = p => p.marks('metal').tint(blend('stone', 'haze', .3)).shade('ridge').fade('stone')
// cues: from where to where on this scale each of its movements runs.
const usual = { lamp: [0, .22], rise: [.16, .8], unfold: [.45, .75], turn: [.55, .85] }
export const ferry = asks('kit.ferry', { size: 1, legs: true, wakes: 'traveler', within: 6, seconds: 14, cues: usual }, ({ size, legs: walks, wakes, within, seconds, cues }) => {
  // How far one of the movements has come, from 0 to 1.
  const soon = (who, name) => { const [from, to] = cues[name] ?? usual[name]; return ease(from, Math.max(to, from + 1e-6), who?.self?.awake ?? 0) }
  const posts = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 + .2; return [[2.66 * Math.sin(a), .36, 2.66 * Math.cos(a)], [2.66 * Math.sin(a), 1.1, 2.66 * Math.cos(a)]] })
  const hull = plated(part('hull').shape(turned([[0, -1], [1.2, -.95], [2.3, -.5], [2.75, .05], [2.8, .3], [2.68, .42], [2.5, .34], [0, .3]]).sides(56).steps(40)).size([.68, 1, 1.12]).lift(3))
    .emit(steel(part('rail').shape(weld(band(2.66, .045, { at: 1.1 }), band(2.66, .03, { at: .8 }), bars(posts, { thick: .035, sides: 5 })))))
    .emit(moss({ size: .4 }), over('hull', 34)).emit(curtain({ length: [.5, 2] }), over('hull', 16, { face: 'side', grow: 'down' }))
  // On the deck: a cabin whose lamp comes on first, an ear that turns to whoever has come, and what has grown there.
  const lit = part('lit').shape(turned([[0, 0], [.16, .03], [.21, .2], [.15, .42], [0, .47]]).sides(16)).tint('straw').fade('sun').shade('straw')
    .glow(live(({ t, up }) => { const k = soon(up.up, 'lamp'); return k === 1 ? 1 : ease(0, .2, k) * (.3 + .7 * Math.abs(Math.sin(9 * t) * Math.sin(5.3 * t))) }))          // it flickers before it burns
  // The ear is a horn on a post. Asleep, it hangs down. It lifts itself first, and then it turns to whoever has come.
  const facing = ({ up, near }) => {
    const guest = near(wakes)[0], away = 160, there = guest ? shortWay(Math.atan2(guest.to.x, guest.to.z) - (up.up.self?.heading ?? 0)) * 180 / Math.PI : 0
    return mix(away, there, soon(up.up, 'turn'))
  }
  const ear = part('ear').turn(live(facing)).emit(steel(part('post').shape(tube([[0, 0, 0], [.05, 1.3, .03], [0, 2.75, 0]], u => .1 - .035 * u).sides(8))))
    .emit(gear.horn({ long: 2.4, wide: 2.1 }).follow([0, 2.75, .05]).tilt(live(({ up }) => 172 - 88 * soon(up.up.up, 'unfold'))))
  const deck = part('deck').lift(3.3)
    .emit(gear.cabin({ wide: 2.25, high: 2.25 }).push(-.5)).emit(lit.follow([0, 1.95, -.5])).emit(ear.follow([-.35, .1, 1.75]))
    .emit(canopy({ levels: 3 }).size(1.05).tilt(-8), points([[.6, -2]])).emit(grass({ length: .6 }), scatter(16, { radius: 1.5 })).emit(fiddlehead({ height: 1 }), points([[-.9, 1.4], [.9, 1.2]]))
  const body = part('ferry').size(size).state({ awake: 0 }).emit(hull).emit(deck)
  if (!walks) return body
  const legs = limbs({
    hips: flanks(3, 1.75, 3.05, 4), feet: flanks(3, 3.6, .3, 5.8), bones: [2.1, 3.7], reach: 1.3, lift: .8, seconds: 1, gait: gait('tripod').duty(.7), low: self => 2.7 * (1 - soon({ self }, 'rise')),
  })
  const wake = ({ self, near, dt }) => { if (self.awake || near(wakes, within).length) self.awake = Math.min(1, self.awake + dt / seconds) }
  return body.state({ nimble: 1 }).act(wake, legs.step).keep(legs.stand).emit(legs.leg(...ferryleg()), legs.all)
})
// The three pieces of its leg.
export const ferryleg = () => {
  const pin = (r, w) => lathe([[0, -w], [r * .9, -w], [r, -w * .75], [r, w * .75], [r * .9, w], [0, w]], { edge: .03 })
  return [
    steel(part('thigh').shape(weld(tube([[0, 0, 0], [0, 1, .05], [0, 2.1, 0]], u => .19 + .06 * Math.sin(Math.PI * u)).sides(10), [pin(.34, .32), { roll: 90 }], [pin(.42, .3), { at: [0, 2.1, 0], roll: 90 }], bars([[[0, .35, -.26], [0, 1.3, -.3], .07], [[0, 1.1, -.29], [0, 1.95, -.24], .045]], { sides: 8 })))),
    steel(part('shin').shape(weld(tube([[0, 0, 0], [0, .6, .02], [0, 2.4, .05], [0, 3.7, 0]], u => .16 + .07 * Math.sin(Math.PI * Math.min(1, u * 1.7)) - .05 * u).sides(10), bars([[[0, .3, .24], [0, 1.7, .26], .05]], { sides: 8 }), [lathe([[0, 0], [.2, 0], [.2, .12], [0, .12]]), { at: [0, 1.7, 0] }]))).emit(moss({ size: .24 }), over('shin', 4)),
    steel(part('foot').shape(lathe([[0, -.3], [.62, -.3], [.66, -.2], [.4, -.06], [.2, .1], [.17, .2], [0, .2]], { edge: .03 }))),
  ]
}
// #endregion

// ---------------------------------------------------------------- the gourd mother, and what she is made of

const bark = p => p.marks('mossy').tint(blend('moss', 'wood', .35)).shade('dark')

// #region gourdmother
// A plant that has learned to walk, so that its fruit can ripen on both sides of the bay. Where one falls, somebody will live in
// it. Once a year she comes back, and looks at every house. She has never stepped on one.
export const stalk = asks('kit.stalk', { leaves: 0, moss: 3 }, ({ leaves, moss: soft }) => {
  const bare = bark(stem({ ridges: 5, depth: .16, rough: .14, twist: 10 }))
  const grown = soft ? bare.emit(moss({ size: .26 }), over('stem', soft)).emit(curtain({ length: [.25, .9], width: .3 }), over('stem', 2, { face: 'down' })) : bare
  return leaves ? grown.emit(greatleaf().size(({ rng }) => rng(.6, 1)).tilt(({ rng }) => rng(30, 60)), tip(leaves)) : grown
})
export const greatleaf = () => part('leaf').shape(blade({ length: 1, width: .62, curl: 1.05, fold: .32, belly: .42 }).steps(14)).marks('leaf').tint('moss').fade('mint').shade('deep').sway(.3)
// A foot of seven roots.
export const rootfoot = asks('kit.rootfoot', { toes: 7 }, ({ toes }) => bark(part('foot').shape(turned([[.3, -.1], [.42, .1], [.36, .5], [.27, .9], [0, .95]]).sides(20)))
  .emit(bark(part('toe').shape(tube([[0, .5, .1], [0, .22, .5], [0, .02, 1], [0, -.16, 1.6]], u => .26 - .2 * u).ridges(3, .12).sides(9).steps(14))).size(({ rng }) => rng(.8, 1.15)), ring(toes, { radius: 0 }).jitter(.1)))
const agate = (p, grain = .4) => p.marks('agate').grain(grain).tint('petal').fade('flower').shade('wine')
export const belly = () => agate(part('belly').shape(turned([[.1, -4], [1.1, -3.8], [2.2, -2.8], [2.6, -1.5], [2.15, -.2], [1.25, .7], [.9, 1.3], [1, 1.9], [.6, 2.4], [0, 2.5]]).ridges(11, .075).sides(88).steps(60)), .35)
export const fruit = () => part('fruit').shape(turned([[.02, 0], [.12, .02], [.2, .12], [.19, .24], [.1, .38], [.09, .44], [.14, .55], [.2, .72], [.2, .86], [.1, 1], [0, 1.02]]).ridges(9, .07).sides(45)).tint('flower').fade('light').shade('red').glow(.85)
export const gourdhead = () => agate(part('head').shape(tube([[0, 0, -.55], [0, .06, 0], [0, .02, .7], [0, -.1, 1.3], [0, -.2, 1.75]], u => { const w = .16 + .5 * Math.sin(Math.PI * Math.min(1, .1 + .86 * u ** .8)); return [w, w * .86] }).ridges(9, .05).sides(36).steps(30)))
  .tilt(-78).emit(eye({ size: .36 }), pair([.5, .26, .3], 52)).emit(greatleaf().size(2).tilt(-52), pair([.22, .46, -.25], 50))

export const gourdmother = asks('kit.gourdmother', { size: 1, gait: gait('turns'), keep: [], sees: 'traveler' }, ({ size, gait: order, keep, sees }) => {
  const legs = limbs({ hips: around(5, .95, 10.3), feet: around(5, 7.4, .5), bones: [2.4, 2.6, 2.6, 2.6, 2.6, 2.5], wide: [1.15, .46], gait: order, reach: 1.8, lift: 3.2, seconds: 1.9, sway: .35, keep })
  const crown = greatleaf().lift(11.8).turn(({ i }) => 137.5 * i).size(({ i }) => 7.4 - .28 * i).tilt(live(({ t, i }) => 82 - 4.6 * i + 2.5 * Math.sin(.6 * t + i)))
  const string = chain(5, { long: .55, wide: [.11, .05] }).dress(stem()).tilt(180).trail({ stiff: .2 }).end(fruit().size(1.15))
    .follow(({ i }) => polar(360 * i / 9 + 14, 2.5 + .5 * (i % 2), 10)).size(({ rng }) => rng(.8, 1.35))
  const neck = chain(9, { long: .85, wide: [.75, .34] }).follow([0, 11, .4]).dress(stalk({ moss: 0 })).end(gourdhead())
    .pose(pose([40, 18, 18, 18, 18, 14, 10, 4, 0]).plus(pose(({ t }) => [2.2 * Math.sin(.5 * t), 3 * Math.sin(.37 * t)]).lag(.25)))
    .reach(c => { const n = c.near(sees, 26)[0]; return n && { x: n.node.matrix[12], y: n.node.matrix[13] + 4, z: n.node.matrix[14] } }, { share: .45, rate: .8 })
  return part('gourdmother').size(size).state({ nimble: .4 }).act(legs.step).keep(legs.stand)
    .emit(belly().lift(live(({ t }) => 9.6 + .08 * Math.sin(.55 * t)))).emit(crown, times(15)).emit(string, times(9)).emit(neck)
    .emit(legs.leg(stalk(), stalk({ leaves: 2 }), stalk({ leaves: 2 }), stalk(), stalk(), stalk({ moss: 0 }), rootfoot()), legs.all)
})
// #endregion
