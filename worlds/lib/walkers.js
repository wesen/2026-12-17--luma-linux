// Those who live on the ground of chapter 4, and machines of an earlier time that somebody lives in now.
// Written with the library and nothing else. The kit hands them on as kit.creeper(), kit.relic(), kit.watcher() and kit.sparks().
import { part, asks, ring, line, scatter, points, over, variety, random, live } from './core.js'
import { tube, turned, blade, orb } from './shapes.js'

const between = (a, b) => ({ rng }) => rng(a, b), TURN = Math.PI / 180

// A soft animal that glides on one broad foot. Its sails stand in a row along its back, the largest in the middle.
// The old ones are large, and carry a garden: that many plants grow on them.
export const creeper = asks('kit.creeper', { size: 1, sails: 6, garden: 0 }, ({ size, sails, garden }) => part('creeper')
  .shape(tube([[0, .06, -.95], [0, .12, -.5], [0, .17, .05], [0, .14, .55], [0, .10, .85]], u => .05 + .25 * Math.sin(Math.PI * Math.min(1, u * 1.02 + .02)) ** .7).ridges(5, .10).sides(20).steps(30))
  .marks('skin').tint('water').shade('deep').fade('petal').size(size)
  .emit(part('hem').shape(turned([[1, -.10], [1.05, .02], [.92, .16], [.6, .3], [0, .34]]).ridges(11, .06).sides(66)).marks('leaf').tint('petal').fade('mint').shade('water').lift(.02).size([.40, .42, 1.06]))
  .emit(part('sail').shape(blade({ length: .62, width: .56, curl: .8, fold: .1, belly: .5 })).marks('leaf').tint('flower').fade('light').shade('wine')
    .lift(.22).turn(180).tilt(({ k }) => 46 - 26 * k).size(({ k }) => .45 + .85 * Math.sin(Math.PI * (.12 + .76 * k))), points(Array.from({ length: sails }, (_, i) => [0, -.66 + 1.05 * i / Math.max(1, sails - 1)])))
  .emit(part('horn').shape(tube([[0, 0, 0], [0, .18, .05], [0, .34, .16], [0, .42, .30]], u => .028 - .012 * u).sides(6)).tint('petal').shade('wine').lift(.16).roll(({ i }) => i ? -22 : 22)
    .emit(part('bead').shape(orb({ size: .09, detail: 2 })).tint('flower').fade('light').glow(1), points([[0, 0]]), b => b.lift(.38).push(.30)), points([[.08, .82], [-.08, .82]]))
  .emit(part('herb').emit(part('blade').shape(blade({ length: .9, width: .17, curl: 1.1 })).marks('leaf').tint('turf').fade('mint').sway(.6).tilt(between(8, 48)).size(between(.6, 1.2)), ring(6, { radius: .04 })).size(between(.7, 1.3)), over('creeper', Math.round(garden * .55), { grow: 'up' }))
  .emit(part('bloom').shape(turned([[.05, -.1], [.06, .5], [.30, .62], [.36, .74], [.20, .90], [0, .94]]).sides(18)).marks('cap').tint('flower').fade('light').shade('red').size(between(.5, 1.5)), over('creeper', Math.round(garden * .45), { grow: 'up' })))

// A ring on legs, grown over. Something that hangs in its middle is lit from inside.
export const relic = asks('kit.relic', { radius: 3.4, height: 5.4, legs: 5, gap: 58 }, ({ radius: R, height: H, legs, gap }) => {
  const arc = (n, r, y, from = gap / 2, to = 360 - gap / 2) => Array.from({ length: n + 1 }, (_, k) => { const a = (from + (to - from) * k / n) * TURN; return [r * Math.sin(a), y, r * Math.cos(a)] })
  const metal = p => p.marks('metal').tint('slate').shade('ridge').fade('stone')
  const reach = 2.3
  return part('relic')
    .emit(metal(part('hull').shape(tube(arc(28, R, H), .46).sides(12).steps(110).hollow()).tilt(3).roll(-4)))
    .emit(metal(part('rail').shape(tube(arc(28, R + .1, H + .62, gap / 2 + 20, 300 - gap / 2), .07).sides(6).steps(90)).grain(2).tilt(3).roll(-4)))
    .emit(metal(part('leg').shape(tube([[0, -.7, .05], [0, .5, 0], [0, H * .55, .28], [0, H * 1.1, .12], [0, H * 1.18, -.7], [0, H * .98, -reach]], u => .21 - .09 * Math.sin(Math.PI * Math.min(1, u * 1.15))).sides(8).steps(44)).grain(.5))
      .emit(metal(part('foot').shape(turned([[.62, -.2], [.60, .06], [.46, .18], [.30, .34], [.24, .62]]).ridges(8, .08).sides(24)).grain(.25)))
      .emit(metal(part('joint').shape(orb({ size: .62, squash: .9, detail: 2 })).grain(.4).lift(H * 1.08).push(-.05))), ring(legs, { radius: R + reach, from: 24 }))
    .emit(part('cable').shape(tube([[0, H - .2, R - .2], [0, H - 1.5, R * .62], [0, H - 2.3, R * .22], [0, H - 2.5, .1]], .035).sides(5).steps(20)).tint('dark').shade('ink'), ring(legs, { radius: 0, from: 60 }))
    .emit(part('nest').shape(turned([[.02, -.95], [.42, -.80], [.74, -.30], [.72, .18], [.46, .62], [.18, .86], [.08, 1.1]]).ridges(13, .07, 3).sides(52)).marks('bark').tint('wood').shade('stain').lift(H - 3.3)
      .emit(part('window').shape(turned([[0, .0], [.15, .0], [.17, .03], [.12, .07], [0, .06]]).sides(16)).tint('flower').fade('light').glow(1).push(.70).lift(.02).tilt(88), points([[0, 0, 20], [0, 0, 95], [0, 0, 200], [0, 0, 280]])))
})

// A mast that was built to look for somebody. The lamp hangs in two rings, birds have built on top of it, and a hatch at its foot is lit.
export const watcher = asks('kit.watcher', { height: 7 }, ({ height: H }) => {
  const metal = p => p.marks('metal').tint('slate').shade('ridge').fade('stone'), loop = (r, w) => tube(Array.from({ length: 25 }, (_, k) => [r * Math.sin(k / 24 * 360 * TURN), r * Math.cos(k / 24 * 360 * TURN), 0]), w).sides(8).steps(60)
  return part('watcher')
    .emit(metal(part('mast').shape(tube([[-.5, -1, 0], [-.28, H * .2, .05], [-.05, H * .6, .06], [0, H - 1.05, 0]], u => .42 - .27 * u).sides(9).steps(40)).grain(.45)))
    .emit(metal(part('base').shape(turned([[1.25, -.5], [1.15, .1], [.8, .42], [.62, .9], [.5, 1.2]]).ridges(7, .10).sides(42)).grain(.3)).push(-.02))
    .emit(part('hatch').shape(turned([[0, 0], [.24, 0], [.27, .05], [.2, .1], [0, .09]]).sides(20)).tint('flower').fade('light').glow(.9).turn(24).push(.72).lift(.62).tilt(74))
    .emit(part('rung').shape(tube([[-.16, 0, 0], [-.16, 0, .16], [.16, 0, .16], [.16, 0, 0]], .022).sides(5)).tint('dark').shade('ink').push(({ k }) => .36 - .2 * k).lift(({ k }) => 1.3 + (H - 2.7) * k), points(Array.from({ length: Math.round(H * 1.7) }, (_, i) => [-.34 + .3 * i / (H * 1.7), 0])))
    .emit(metal(part('gimbal').shape(loop(.98, .075)).grain(.6)).lift(H).turn(35))
    .emit(metal(part('gimbal').shape(loop(.74, .05)).grain(.6)).lift(H).turn(live(({ t }) => 14 * t)).tilt(24))
    .emit(part('lamp').shape(orb({ size: .56 })).tint('flower').fade('light').glow(1).lift(H - .28))
    .emit(part('twig').shape(variety(5, i => { const r = random('twig' + i); return tube([[-.5, r(.1), r(-.1, .1)], [0, r(.05, .2), r(-.1, .1)], [.5, r(.1), r(-.1, .1)]], .022).sides(5) })).tint('wood').shade('stain').lift(({ rng }) => H + .98 + rng(.22)).tilt(between(-14, 14)).roll(between(-16, 16)).push(between(-.2, .2)), scatter(34, { radius: .22 }))
})

// Sparks in a row between two points. ends is a lambda that returns both points as [x, y, z], again for every picture.
export const sparks = asks('kit.sparks', { n: 40, size: .13 }, (ends, { n, size }) => part('sparks').shape(orb({ size: .01, detail: 1 }))
  .emit(part('spark').shape(orb({ size, detail: 1 })).tint('light').fade('sun').glow(1).size(({ k }) => k === 1 ? 3 : 1)
    .follow(live(({ near, k }) => { const [a, b] = ends({ near }); return a.map((v, i) => v + (b[i] - v) * k) })), line(n, { length: 0 })))
