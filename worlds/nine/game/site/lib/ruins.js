// Ruins: machines that nobody understands any more. Life has taken them over.
// They are large, and rare, and can be seen from far away, so that somebody walks towards them.
import { part, asks, over, points, ring, scatter, variety, random, live } from './core.js'
import { tube, turned, blade, orb, stone } from './shapes.js'

const metal = p => p.marks('agate').grain(.35).tint('slate').fade('stone').shade('ridge')

// A mast with a bud of metal leaves on its head. While its state awake is 1, the leaves are open, and the eye inside blinks.
// What wakes it is up to you: .act(({ self, near }) => { if (near('traveler', 7).length) self.awake = 1 })
export const vigil = asks('kit.vigil', { height: 9, awake: false }, ({ height, awake }) => {
  const open = ({ up }) => up.self?.open ?? (awake ? 1 : 0)
  return part('vigil').tilt(({ rng }) => rng(-5, 5)).roll(({ rng }) => rng(-5, 5))
    .state({ awake: awake ? 1 : 0, open: awake ? 1 : 0 })
    .act(({ self, dt }) => { self.open += (self.awake - self.open) * (1 - Math.exp(-1.6 * dt)) })          // the leaves need a moment
    .emit(metal(part('mast')).shape(tube([[0, -1.5, 0], [.05, height * .4, .04], [-.04, height * .8, 0], [0, height, 0]], u => .30 - .17 * u).sides(10).steps(24).ridges(5, .10)))
    .emit(part('drum').shape(turned([[1.25, -1.2], [1.30, -.1], [1.12, .32], [.62, .44], [.40, .9], [.30, .95]]).ridges(9, .07).sides(45)).marks('stone').tint('slate').shade('ridge'))
    .emit(metal(part('strut')).shape(tube([[0, height * .46, .10], [0, height * .2, .72], [0, -.8, 1.75]], .085).sides(6)), ring(3, { radius: .1 }))
    .emit(metal(part('collar')).shape(turned([[.16, 0], [.62, .10], [.70, .22], [.46, .34], [.20, .40]]).ridges(8, .06).sides(32)).lift(height - .15))
    .emit(part('eye').shape(orb({ size: 1.25, squash: 1.1, detail: 3 })).marks('film').tint('flower').fade('light').shade('wine').lift(height + .12)
      .glow(live(({ t, up, i }) => { const k = open({ up }); return k * (.8 + .4 * Math.sin(2.2 * t + 40 * (up.at.x % 1)) ** 3) })))
    .emit(part('petal').shape(blade({ length: 1.9, width: .98, curl: .9, belly: .42, fold: .3 })).marks('agate').grain(.5).tint('slate').fade('petal').shade('ridge').lift(height + .1)
      .tilt(live(c => -13 + 78 * open(c) + 2.5 * Math.sin(1.7 * c.t + c.i))), ring(7, { radius: .40 }))
    .emit(part('cable').shape(variety(4, i => { const r = random('cable' + i), w = r(2.2, 4.4); return tube([[.2, height - .2, 0], [w * .35, height * .52, r(-.4, .4)], [w * .7, height * .2, r(-.4, .4)], [w, -.4, 0]], .035).sides(4).steps(16) })).tint('dark').turn(({ rng }) => rng(360)), points([[0, 0], [0, 0], [0, 0]]))
})

// A ring of an old machine, half sunk into the ground. A few of its pieces are gone. Nobody knows what went through it.
export const hoop = asks('kit.hoop', { size: 15, thick: .85, pieces: 14, gone: 3 }, ({ size, thick, pieces, gone }) => {
  const R = size / 2, wide = 360 / pieces, at = a => [R * Math.sin(a * Math.PI / 180), R * .62 + R * Math.cos(a * Math.PI / 180), 0]
  const lost = (up, i) => { const first = Math.floor(random('gone' + up.path)(pieces)); return (i - first + pieces) % pieces < gone && i > 1 && i < pieces - 1 }
  return part('hoop').tilt(({ rng }) => rng(6, 15)).roll(({ rng }) => rng(-9, 9))
    .emit(part('arc').shape(({ i }) => tube([0, .25, .5, .75, 1].map(u => at((i + .06 + .88 * u) * wide)), u => thick * (.92 + .10 * Math.sin(Math.PI * u))).sides(8).steps(10).ridges(4, .06))
      .marks('stone').grain(.6).tint('slate').fade('stone').shade('ridge').where(({ i, up }) => !lost(up, i)), points(Array.from({ length: pieces }, () => [0, 0])))
    .emit(part('flange').shape(({ i }) => tube([at((i - .06) * wide), at((i + .06) * wide)], thick * 1.28).sides(8).steps(2)).marks('agate').grain(.5).tint('petal').fade('slate').shade('wine')
      .where(({ i, up }) => !lost(up, i) || !lost(up, (i + pieces - 1) % pieces)), points(Array.from({ length: pieces }, () => [0, 0])))
})

// A machine on three long legs that stopped in the middle of a step. Its cloth of moss, and what hangs from it, came later.
export const strider = asks('kit.strider', { height: 15 }, ({ height }) => {
  const h = height, knee = [0, h * 1.02, h * .34], hip = [0, h * .80, h * .10]
  const feet = [[0, -.6, h * .52], [0, -.6, h * .58], [0, h * .24, h * .50]]                  // the third foot never came down
  const leg = i => tube([hip, [0, h * .95, h * .20], knee, [0, h * .62 + (i === 2 ? h * .14 : 0), h * .47], feet[i]], u => h * (.034 - .012 * u + .014 * Math.exp(-(((u - .5) / .07) ** 2)))).sides(9).steps(44).ridges(3, .10)
  return part('strider').tilt(4)
    .emit(part('hull').shape(turned([[.02, h * .60], [h * .06, h * .61], [h * .145, h * .67], [h * .185, h * .76], [h * .17, h * .85], [h * .10, h * .925], [h * .055, h * .94], [h * .05, h * .99], [0, h * 1.0]]).ridges(8, .055).sides(56)).marks('agate').grain(.16).tint('slate').fade('stone').shade('ridge'))
    .emit(part('port').shape(turned([[0, 0], [h * .040, 0], [h * .048, .1], [h * .036, .2], [0, .16]]).sides(24)).tint('dark').shade('dark').fade('ink').push(h * .176).lift(h * .77).tilt(88), ring(4, { radius: 0, from: 30 }))
    .emit(part('leg').shape(({ i }) => leg(i)).marks('bark').grain(.4).tint('slate').fade('stone').shade('ridge'), ring(3, { radius: 0 }))
    .emit(part('foot').shape(turned([[0, h * .07], [h * .03, h * .06], [h * .075, h * .015], [h * .08, 0], [h * .06, -h * .02], [0, -h * .02]]).ridges(5, .10).sides(30)).marks('stone').tint('slate').shade('ridge').follow(({ i }) => { const a = i * 120 * Math.PI / 180, [, y, z] = feet[i]; return [z * Math.sin(a), Math.max(0, y), z * Math.cos(a)] }), points([[0, 0], [0, 0], [0, 0]]))
    .emit(part('cord').shape(variety(5, i => { const r = random('cord' + i), l = h * r(.14, .4); return tube([[0, 0, 0], [r(-.3, .3), -l * .5, r(-.3, .3)], [r(-.5, .5), -l, r(-.5, .5)]], .05).sides(4).steps(8) })).tint('dark').sway(.5).lift(h * .63), scatter(9, { radius: h * .12 }))
})
