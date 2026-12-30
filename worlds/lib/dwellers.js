// Dwellers: the animals of chapter "Behavior from circuits and fields", and what they live on. They come without any behavior.
// Each body reads a few numbers from self, and shows them: self.fear, self.eating, self.full, self.light, self.loaded.
// Whatever circuit is given to them, these are the senses and the values that can be seen from outside.
import { part, asks, over, tip, ring, points, scatter, spiral, live, ease, clamp, reader, told } from './core.js'
import { tube, turned, blade, orb, curve } from './shapes.js'
import { times, pair, polar, melt, hoop, rope } from './forms.js'
import { blend } from './palettes.js'
import { lathe, box, bars, band, weld } from './forge.js'
import { stem } from './organs.js'
import { pose } from './pose.js'
import { chain, limbs, flanks, around } from './limbs.js'
import { onLand } from './habits.js'
import { shortWay } from './session.js'
import { eye, elder, nurselog, seedling, beam, dish, camp, ribs, drowser, spray, parasol, whirl } from './wilds.js'
import { strider } from './ruins.js'
import { moss, grass, fiddlehead, boulder, monolith, traveler, lily, medusa } from './kit.js'
import { seek, outOf } from './ground.js'

// The self of the animal that a piece belongs to, however deep the piece sits in it.
const owner = c => { for (let u = c; u; u = u.up) if (u.self) return u.self; return {} }
const of = (c, name, usual = 0) => clamp(owner(c)[name] ?? usual)

// A body is a curve with a width. on(u, turn, out) is a point on its skin: u from the front to the back, turn in degrees from the top of the back,
// and out in meters above the skin.
const torso = (points, wide, tall = wide) => {
  const at = curve(points)
  return { shape: tube(points, u => [wide(u), tall(u)]), on: (u, turn, out = 0) => { const a = turn * Math.PI / 180, [x, y, z] = at(u); return [x + (wide(u) + out) * Math.sin(a), y + (tall(u) + out) * Math.cos(a), z] } }
}
const hump = (u, from, to, power = 1) => Math.sin(Math.PI * (from + (to - from) * u)) ** power

// #region fanneck
// A quiet grazer. Around its neck lie eleven ears like the petals of a closed flower. When it is afraid they open, and it
// hears everything. The lights on its side show how much it has eaten: self.full from 0 to 1.
export const fanneck = asks('kit.fanneck', { size: 1, ears: 11, legs: true }, ({ size, ears, legs: walks }) => {
  const skin = p => p.marks('skin').tone('strokes').tint('wood').shade('stain')
  const trunk = torso([[0, .98, .5], [0, 1.1, .24], [0, 1.08, -.12], [0, .96, -.5], [0, .84, -.82]], u => .06 + .23 * hump(u, .16, .97, .7), u => .06 + .27 * hump(u, .18, .97, .8))
  const body = part('body').shape(trunk.shape.sides(24).steps(30)).marks('agate').grain(.55).tint('wood').fade('petal').shade('stain')
  // Seven lights on each side, from the shoulder to the tail. They go out one after the other as it gets hungry.
  const spark = part('spark').shape(orb({ size: .052, squash: .6, detail: 1 })).tint('light').shade('flower')
    .follow(({ i }) => trunk.on(.2 + .09 * (i >> 1), i % 2 ? 66 : -66, -.012)).glow(live(c => .04 + .96 * ease(0, .12, of(c.up, 'full', .7) - (c.i >> 1) / 7)))
  // An ear is a petal. It lies back along the neck, and opens to a wide ring.
  const ear = part('ear').shape(blade({ length: .6, width: .21, curl: -.35, belly: .62, fold: .28 }).steps(9)).marks('leaf').tint('flower').fade('light').shade('wine')
    .turn(({ i, n }) => 360 * (i + .5) / n)
    .tilt(live(c => { const k = ease(0, 1, of(c.up, 'fear')); return 166 - 82 * k + 4 * Math.sin(1.3 * c.t + 2.2 * c.i) * (1 - .6 * k) }))
    .size(live(c => .78 + .3 * ease(0, 1, of(c.up, 'fear'))))
  const face = u => u < .3 ? .035 + .075 * Math.sin(Math.PI / 2 * u / .3) : u < .55 ? .11 - .05 * ease(.3, .55, u) : .06 - .012 * u + .012 * Math.sin(Math.PI * (u - .55) / .45)
  const head = skin(part('head').fade('stain').shape(tube([[0, -.02, -.12], [0, .02, 0], [0, 0, .16], [0, -.05, .36]], u => [face(u), face(u) * 1.08]).sides(16).steps(24))).tilt(-32)
    .emit(eye({ size: .1 }), pair([.088, .05, .03], 60))
    .emit(part('horn').shape(tube([[0, 0, 0], [0, .12, -.03], [0, .22, -.13]], u => .015 - .011 * u).sides(5)).tint('ink'), pair([.04, .1, -.03], 0))
    .emit(part('nose').shape(orb({ size: .05, squash: .7, detail: 1 })).tint('wine').tone('black').follow([0, -.045, .35]))
  // The neck is a chain. It bends down to the ground to eat, and up to look around.
  const up = pose([34, -16, -14, -2, 12, 24]), down = pose([88, 34, 18, 6, -14, -36])
  const neck = chain(6, { long: .13, wide: [.21, .1] }).follow([0, .98, .4]).dress(skin(stem()).fade('petal'))
    .end(part('front').emit(head).emit(ear.follow([0, -.05, 0]), times(ears)))
    .pose(up.mix(down, c => ease(0, 1, of(c, 'eating'))).plus(({ t, level, up }) => [1.5 * Math.sin(1.4 * t + .5 * level + 3 * up.up.i), 5 * Math.sin(.45 * t + .3 * level + 5 * up.up.i) * (1 - of(up, 'eating'))]))
  const tail = chain(5, { long: .1, wide: [.075, .02] }).follow([0, .87, -.78]).dress(skin(stem()).fade('flower')).pose(pose([-108, -14, 6, 18, 22]).plus(({ t, level, up }) => [0, 13 * Math.sin(2.1 * t - .5 * level + up.up.i)]))
    .end(part('tuft').shape(blade({ length: .24, width: .1, curl: .5 })).tint('flower').fade('light').shade('wine'))
  const whole = part('fanneck').size(size).emit(body).emit(spark, times(14)).emit(neck).emit(tail)
  if (!walks) return whole
  const legs = limbs({ hips: flanks(2, .17, .9, .82), feet: flanks(2, .23, .03, .9), bones: [.47, .5], side: 'back', reach: .3, lift: .2, seconds: .42 })
  const thigh = skin(part('thigh').shape(tube([[0, -.05, 0], [0, .2, .015], [0, .47, 0]], u => .1 - .07 * u).sides(9))).fade('stain')
  const shin = part('shin').shape(tube([[0, 0, 0], [0, .25, -.012], [0, .5, 0]], u => .034 - .014 * u).sides(6)).tint('stain').fade('ink').shade('ink')
  const hoof = part('hoof').shape(turned([[0, -.03], [.05, -.028], [.045, .02], [0, .05]]).sides(10)).tint('ink')
  return whole.state({ nimble: 3 }).act(legs.step).keep(legs.stand).emit(legs.leg(thigh, shin, hoof), legs.all)
})
// #endregion

// #region nightcup
// A flower with a drop in its middle, and the drop is what everybody comes for: self.full from 0 to 1. An empty flower closes, fills up again,
// and opens when it is full. As long as it is open, self.ripe is 1.
export const nightcup = asks('kit.nightcup', { height: .42, fills: 40, petals: 7 }, ({ height, fills, petals }) => {
  const full = c => ease(0, 1, of(c, 'full', 1)), wide = c => of(c, 'wide', 1)
  const petal = part('petal').shape(blade({ length: .3, width: .15, curl: .55, belly: .62, fold: .2 }).steps(7)).marks('leaf').tint('petal').fade('light').shade('flower')
    .turn(({ i, n }) => 360 * i / n).tilt(live(c => 6 + 54 * wide(c.up) + (c.i % 2) * 6))
  const drop = part('drop').shape(turned([[0, -.05], [.045, -.03], [.055, .01], [.035, .06], [0, .1]]).sides(12)).tint('straw').fade('light').shade('flower')
    .lift(.09).size(live(c => .25 + .95 * full(c.up))).glow(live(c => .08 + .92 * full(c.up)))
  const leaf = part('leaf').shape(blade({ length: .34, width: .11, curl: .9, belly: .4, fold: .3 }).steps(7)).marks('leaf').tint('moss').fade('mint').shade('deep').tilt(({ rng }) => rng(48, 72)).turn(({ i, rng }) => 120 * i + rng(40))
  const fill = ({ self, dt }) => {
    if (self.full < .02) self.ripe = 0
    if (!self.ripe) { self.full = Math.min(1, self.full + dt / fills); if (self.full === 1) self.ripe = 1 }
    self.wide = (self.wide ?? self.ripe) + (self.ripe - (self.wide ?? self.ripe)) * (1 - Math.exp(-1.5 * dt))
  }
  return part('nightcup').state({ full: 1, ripe: 1 }).act(fill).size(({ rng }) => rng(.85, 1.2))
    .emit(part('stalk').shape(tube([[0, -.04, 0], [.02, height * .5, .01], [0, height, 0]], u => .02 - .006 * u).sides(6)).tint('under').fade('mint').shade('dark'))
    .emit(leaf, times(3)).emit(part('cup').lift(height).emit(petal, times(petals)).emit(drop))
})
// #endregion

// #region cart
// A machine from an earlier time: two wheels, two eyes, and between them two wires. self.left and self.right are the speeds of its wheels.
// wires: 'straight' from each eye to the wheel on its own side, or 'crossed'. tint is its paint, and the color of its pennant.
export const cart = asks('kit.cart', { size: 1, wires: 'straight', tint: 'flower' }, ({ size, wires, tint }) => {
  const iron = p => p.marks('metal').tint(tint).shade(blend(tint, 'ridge', .55)).fade(tint)          // painted, and somebody has taken care of it
  const shell = iron(part('shell').shape(lathe([[0, .3], [.2, .3], [.4, .33], [.5, .42], [.5, .5], [.44, .62], [.3, .74], [.12, .8], [0, .81]], { sides: 32, edge: .02 })).size([1, 1, 1.12]))
    .emit(moss({ size: .12 }), over('shell', 2, { above: .42, below: .56 }))
  const belt = part('belt').shape(weld(band(.515, .03, { at: .46 }))).size([1, 1, 1.12]).marks('metal').tint(tint).shade('wine')
  const wheel = part('wheel').shape(weld([hoop({ radius: .31, thick: .055 }), { turn: 90 }], [lathe([[0, -.05], [.09, -.05], [.09, .05], [0, .05]], { sides: 12 }), { roll: 90 }], bars([0, 45, 90, 135].map(a => { const [y, , z] = polar(a, .3); return [[0, y, z], [0, -y, -z]] }), { thick: .022, sides: 5 })))
    .marks('metal').tint('slate').shade('dark').tilt(live(c => { const s = owner(c.up); return (c.hand > 0 ? s.rolledRight : s.rolledLeft) * 180 / Math.PI || 0 }))
  const glass = part('glass').shape(orb({ size: .21, detail: 2 })).tint('light').shade(tint).glow(live(c => .25 + .75 * clamp(owner(c.up)[c.hand > 0 ? 'right' : 'left'] ?? 0)))
  const socket = iron(part('socket').shape(lathe([[0, -.12], [.07, -.12], [.11, -.02], [.115, .05], [.1, .06]], { sides: 18 })).tilt(78)).emit(glass.lift(.05))
  const mast = part('mast').shape(tube([[0, .62, .3], [0, .8, .44], [0, .84, .52]], .03).sides(6)).tint('slate').tone('black')
  // The wires run over the shell, so that everybody can see where they go.
  const path = a => { const k = wires === 'crossed' ? -1 : 1; return tube([[a * .24, .86, .46], [a * .26, .9, .2], [k * a * .1 + a * .12 * (1 + k) / 2, .92, -.02], [k * a * .3, .84, -.14], [k * a * .52, .56, -.1], [k * a * .56, .36, 0]], .045).sides(7).steps(30) }
  const wire = part('wire').shape(({ i }) => path(i ? -1 : 1)).tint(({ i }) => i ? 'mint' : 'straw').shade('ink').tone('white')
  const roll = ({ self, dt }) => { self.rolledLeft = (self.rolledLeft ?? 0) + (self.left ?? 0) * dt / .34; self.rolledRight = (self.rolledRight ?? 0) + (self.right ?? 0) * dt / .34 }
  return part('cart').size(size).wear(.08).act(roll).emit(shell).emit(belt).emit(wheel, pair([.6, .34, 0]))
    .emit(mast.follow([.24, 0, 0])).emit(mast.follow([-.24, 0, 0])).emit(socket, pair([.24, .84, .56], 24)).emit(wire, times(2))
    .emit(part('heel').shape(orb({ size: .16, detail: 1 })).tint('slate').tone('black').follow([0, .08, -.46]))
    // A pennant on a whip, to be seen from far away.
    .emit(part('whip').shape(tube([[0, .7, -.36], [0, 1.3, -.5], [0, 1.95, -.52]], .018).sides(5)).tint('ink').tone('black').sway(.3)
      .emit(part('pennant').shape(blade({ length: .62, width: .3, curl: .25, belly: .2 }).steps(6)).tint(tint).fade(tint).shade(tint).glow(.35).follow([0, 1.8, -.52]).turn(180).tilt(84).sway(.8)))
})
// #endregion

// #region oldlamp
// A lamp on a bent pole. Nobody comes to light it any more, and it burns all the same: self.lit from 0 to 1.
export const oldlamp = asks('kit.oldlamp', { height: 1.9 }, ({ height: h }) => {
  const iron = p => p.marks('iron').tint('slate').shade('dark').fade('ridge'), lit = c => of(c, 'lit', 1)
  return part('oldlamp').state({ lit: 1 }).tilt(({ rng }) => rng(-7, 7)).roll(({ rng }) => rng(-7, 7)).turn(({ rng }) => rng(360))
    .emit(iron(part('foot').shape(lathe([[0, -.1], [.34, -.1], [.34, .02], [.2, .08], [.12, .22], [.09, .3], [0, .3]], { sides: 20 }))))
    .emit(iron(part('pole').shape(tube([[0, .2, 0], [0, h * .7, 0], [0, h * .98, .1], [0, h * .98, .34], [0, h * .86, .42]], .045).sides(8).steps(26))).tone('black'))
    .emit(iron(part('shade').shape(turned([[.03, .16], [.06, .12], [.1, .05], [.3, -.05], [.33, -.09], [.29, -.06], [.07, .02], [0, .03]]).ridges(8, .04).sides(40))).tint('flower').shade('wine').follow([0, h * .82, .42]))
    .emit(part('bulb').shape(turned([[0, -.22], [.07, -.2], [.11, -.12], [.09, -.03], [.04, .02]]).sides(18)).tint('sun').fade('light').shade('stain').follow([0, h * .8, .42]).glow(live(c => .03 + 2.4 * lit(c.up))))
})
// #endregion

// #region dart
// It never sits down. A thin body, two sails and a forked tail, all in one surface, so that a sky can be full of them.
export const dart = asks('kit.dart', { size: 1, beat: 9 }, ({ size, beat }) => {
  const sail = blade({ length: .78, width: .36, curl: .55, belly: .34, fold: .08 }).steps(7), fin = blade({ length: .4, width: .09, curl: -.3, belly: .3 }).steps(4)
  const wings = weld([sail, { at: [.03, .01, .08], turn: 104, tilt: 62 }], [sail, { at: [-.03, .01, .08], turn: -104, tilt: 62 }])
  const body = weld(tube([[0, 0, .46], [0, .02, .2], [0, .01, -.1], [0, 0, -.46]], u => .008 + .062 * hump(u, .08, 1, .8)).sides(7).steps(9), [fin, { at: [0, 0, -.42], turn: 166, tilt: 88 }], [fin, { at: [0, 0, -.42], turn: 194, tilt: 88 }])
  // It leans into its turns. lean goes after the speed with which it turns, in degrees.
  const lean = told(({ self, dt }) => { const turn = dt ? shortWay(self.heading - (self.faced ?? self.heading)) / dt : 0; self.faced = self.heading; self.lean = (self.lean ?? 0) + (Math.max(-62, Math.min(62, -20 * turn)) - (self.lean ?? 0)) * (1 - Math.exp(-6 * dt)); self.climb = (self.climb ?? 0) + (Math.atan2(self.velocity.y, self.speed || 1) * 57 - (self.climb ?? 0)) * (1 - Math.exp(-4 * dt)) }, { shortWay })
  return part('dart').act(lean).emit(part('darts').size(size).roll(live(({ up }) => up.self?.lean ?? 0)).tilt(live(({ up }) => -(up.self?.climb ?? 0)))
    .emit(part('trunk').shape(body).marks('skin').tone('strokes').tint('petal').fade('wine').shade('wine'))
    .emit(part('wings').shape(wings).marks('veil').tint('petal').fade('flower').shade('flower').size(live(told(c => [1, .62 - .55 * Math.sin(beat * c.t + 2.4 * c.up.up.i), 1], { beat })))))
})
// #endregion

// #region gleaner
// It gathers what falls from the trees. A lid, a fringe that hides its feet, two feelers, and a fork on its back for one seed: self.loaded.
export const gleaner = asks('kit.gleaner', { size: 1, seed: true }, ({ size, seed }) => {
  const lid = part('lid').shape(turned([[.235, .1], [.245, .125], [.21, .2], [.12, .275], [.04, .3], [0, .3]]).ridges(9, .05).sides(36)).marks('agate').grain(.35).tint('stain').fade('petal').shade('wine')
  const fringe = part('fringe').shape(turned([[.15, .015], [.2, .06], [.225, .12]]).ridges(15, .16).sides(45)).marks('skin').tone('strokes').tint('petal').shade('stain')
  const feeler = part('feeler').shape(tube([[0, 0, 0], [0, .1, .08], [0, .16, .2], [0, .1, .32]], u => .013 - .007 * u).sides(5)).tint('ink').turn(live(({ t, i, hand }) => hand * (12 + 14 * Math.sin(3.1 * t + 2 * i)))).follow([0, 0, 0])
  const prong = part('prong').shape(tube([[.02, .28, -.04], [.1, .38, -.05], [.09, .5, -.03]], u => .014 - .006 * u).sides(5)).tint('ink')
  const load = part('seed').shape(turned([[0, -.09], [.06, -.06], [.09, .01], [.06, .08], [.015, .13], [0, .2]]).ridges(5, .1).sides(25)).tint('sun').fade('light').shade('flower').follow([0, .47, -.04])
    .size(live(c => .02 + .98 * of(c.up.up, 'loaded'))).glow(live(c => .9 * of(c.up.up, 'loaded') + .02))
  const body = part('gleaned').roll(live(c => 6 * Math.sin(13 * c.t + 2 * c.up.i) * Math.min(1, owner(c.up).speed ?? 0))).tilt(live(c => 3 * Math.sin(26 * c.t + 2 * c.up.i) * Math.min(1, owner(c.up).speed ?? 0)))
    .emit(lid).emit(fringe).emit(feeler, pair([.06, .12, .17], 10)).emit(prong, pair([0, 0, 0])).emit(prong.turn(180), pair([0, 0, 0]))
    .emit(eye({ size: .05 }), pair([.07, .17, .215], 30))
  return part('gleaner').state({ nimble: 6 }).keep(onLand()).size(size).emit(seed ? body.emit(load) : body)
})
// #endregion

// #region berrybush
// A cushion of leaves with berries on it. self.berries says how many are left, and those at the rim go first.
export const berrybush = asks('kit.berrybush', { size: 1, berries: 20 }, ({ size, berries }) => {
  const left = c => ease(0, 1, (owner(c.up).berries ?? berries) - c.i)
  return part('berrybush').state({ berries }).size(({ rng }) => size * rng(.9, 1.15))
    .emit(spray({ size: 1.35 }).tint('water').fade('foam').shade('deep'))
    .emit(part('berry').shape(orb({ size: .155, squash: .92, detail: 1 })).tint('light').shade('flower').glow(.5)
      .size(live(left)).lift(({ i, n }) => .64 - .34 * i / n), spiral(berries, { radius: .62 }).jitter(.05))
})
// #endregion

// #region wick
// It sits by the water in the dark. A flame grows in its lamp as self.ready goes from 0 to 1, and when it switches on, self.light is 1.
export const wick = asks('kit.wick', { size: 1, tint: 'light', tip: 'light' }, ({ size, tint, tip }) => {
  const glow = c => of(c, 'light'), fill = c => of(c, 'ready')
  const body = part('body').shape(tube([[0, .15, .17], [0, .19, .07], [0, .15, -.06], [0, .09, -.19]], u => .025 + .1 * hump(u, .14, .98, .8)).sides(14).steps(16)).marks('skin').tone('strokes').tint('slate').fade('stain').shade('dark')
  const leg = part('leg').shape(tube([[.05, .13, 0], [.15, .17, 0], [.19, .02, 0]], u => .013 - .005 * u).sides(5)).tint('ink').turn(({ i }) => [28, -8, -44, 208, 188, 152][i])
  const stalk = part('stalk').shape(tube([[0, .1, -.17], [0, .24, -.27], [0, .42, -.22], [0, .52, -.06]], u => .024 - .012 * u).sides(7).steps(18)).marks('skin').tint('slate').fade(tint).shade('dark')
  // A dark bulb, and in it a flame that grows until it fills the bulb.
  const bulb = [[.015, .03], [.05, .02], [.1, -.05], [.105, -.12], [.07, -.2], [.02, -.25], [0, -.255]]
  const lamp = part('bulb').shape(turned(bulb).ridges(8, .07).sides(32)).tint('slate').fade('stain').shade('dark').follow([0, .52, -.05])
    .emit(part('flame').shape(turned(bulb.map(([r, y]) => [r, y + .11])).ridges(8, .07).sides(32)).tint(tint).fade(tip).shade('stain').lift(-.11).size(live(c => Math.max(.3 + .4 * fill(c.up.up), 1.16 * ease(0, .26, glow(c.up.up))))).glow(live(c => .06 + .3 * fill(c.up.up) + 1.5 * glow(c.up.up))))
  return part('wick').state({ nimble: 4 }).size(({ rng }) => size * rng(.85, 1.15)).emit(body).emit(leg, times(6)).emit(stalk).emit(lamp).emit(eye({ size: .07 }), pair([.066, .2, .135], 48))
})
// #endregion

// #region snuffer
// It walks slowly, on four stilts, and it cannot bear lights. Where one is lit it lowers its bell over it, and waits.
// It is all black, because one only ever sees its outline. coat: for a place where one stands right in front of it. It has a hide with faint stripes, a coat of long feathers that are pale at their tips, and a bell of old metal with nine eyes. The stripes take their colors from the place. Where they would be yellow it looks like a wasp, and then coat: 'skin' leaves them out.
export const snuffer = asks('kit.snuffer', { size: 1, seeks: 'wick', within: 6, coat: false }, ({ size, seeks, within, coat }) => {
  const black = p => p.tint('ink').shade('ink').fade('ridge').tone('black')
  const body = black(part('body').shape(turned([[0, 2.1], [.07, 2.16], [.2, 2.5], [.34, 3], [.36, 3.35], [.22, 3.7], [.1, 3.9], [0, 3.92]]).ridges(9, .06).sides(36)))
  const rag = black(part('rag').shape(blade({ length: 1.5, width: .3, curl: -.35, belly: .3, fold: .2 }).steps(10))).fade('range').sway(.5).follow([0, 3.6, 0]).turn(({ i, n }) => 360 * i / n + 14).tilt(({ i }) => 158 - 8 * (i % 3)).size(({ rng }) => rng(.8, 1.15))
  // The bell, with a ring of pale eyes around it.
  const bell = black(part('bell').shape(turned([[.02, .1], [.08, .06], [.13, -.1], [.2, -.34], [.34, -.5], [.37, -.53], [.33, -.5], [.17, -.3], [.09, -.1], [0, -.05]]).sides(28)))
    .emit(part('gaze').shape(orb({ size: .035, detail: 1 })).tint('haze').glow(.75).follow(({ i }) => polar(360 * i / 9, .155, -.16)), times(9))
  const neck = chain(9, { long: .36, wide: [.2, .07] }).follow([0, 3.75, 0]).dress(black(stem({ plain: true }))).end(bell, { up: [0, 1, 0] })
    .pose(pose([18, 16, 20, 26, 26, 20, 12, 6, 2]).plus(({ t, level, up }) => [2 * Math.sin(.6 * t + .4 * level), 5 * Math.sin(.31 * t + .3 * level + up.i)]))
    .reach(c => { const o = c.near(seeks, within)[0]; return o ? { x: o.node.matrix[12], y: o.node.matrix[13] + 1.05, z: o.node.matrix[14] } : null }, { share: .85, rate: .9 })
  const legs = limbs({ hips: around(4, .16, 3.1), feet: around(4, 1.25, .05), bones: [1.75, 1.95], reach: .8, lift: .6, seconds: 1.1 })
  const thigh = black(part('thigh').shape(tube([[0, 0, 0], [0, .9, .03], [0, 1.75, 0]], u => .06 - .025 * u).sides(7)))
  const shin = black(part('shin').shape(tube([[0, 0, 0], [0, .9, -.03], [0, 1.95, 0]], u => .036 - .018 * u).sides(6)))
  const it = part('snuffer').size(size).state({ nimble: 1.2 }).act(legs.step).keep(legs.stand).emit(body).emit(rag, times(11)).emit(neck).emit(legs.leg(thigh, shin), legs.all)
  const dressed = { body: ['#2b2752', '#0f0d22', '#5f5aa6', typeof coat === 'string' ? coat : 'agate'], rag: ['#25214a', '#100e24', '#a49ee0', 'leaf'], stem: ['#1f1b3e', '#0d0b1e', '#4a458c', 'plain'], thigh: ['#1b1836', '#0c0b1c', '#3d3878', 'plain'], shin: ['#3d3878', '#14122a', '#0f0d22', 'plain'], bell: ['#5a5598', '#1a1838', '#b9b3ee', 'metal'] }
  return coat ? Object.entries(dressed).reduce((all, [name, [tint, shade, fade, marks]]) => all.edit(name, p => p.tint(tint).shade(shade).fade(fade).marks(marks).grain(.55)), it).edit('gaze', p => p.tint('#cfc9f6').glow(.45).size(1.6)) : it
})
// #endregion

// #region granary
// Many small feet have built it from mud, one mouthful after the other, and put lids on it against the rain.
// A window is lit for every few seeds that lie inside: self.full from 0 to 1. With so many seeds all of them are lit.
export const granary = asks('kit.granary', { size: 1, windows: 24, seeds: 400 }, ({ size, windows, seeds }) => {
  const mud = p => p.marks('stone').tone('rings').tint('wood').shade('stain').fade('petal')
  const wide = u => .3 + .62 * (1 - u) ** 3 + .07 * Math.sin(2.4 * Math.PI * u)
  const high = 2.1, share = windows / 24, spot = (turn, u, out = 0) => { const [x, , z] = polar(turn, wide(u) + out); return [x, high * u, z] }
  const facing = p => p.turn(({ i }) => 137.5 * i + 20).tilt(86).size(({ i }) => 1.15 - .05 * i)
  // The towers are filled one after the other, each from below.
  const lit = c => { const k = c.up.i; return ease(0, .03, of(c.up, 'full', .6) - (k * 8 + c.i) / 25) }
  const window = facing(part('window').shape(lathe([[0, -.02], [.07, -.02], [.07, .02], [0, .03]], { sides: 14 })).tint('straw').shade('dark')).follow(({ i }) => spot(137.5 * i + 20, .26 + .08 * i, .012)).glow(live(c => .02 + .98 * lit(c)))
  const sill = facing(mud(part('sill').shape(lathe([[.068, -.07], [.125, -.05], [.115, .06], [.068, .05]], { sides: 14 })))).follow(({ i }) => spot(137.5 * i + 20, .26 + .08 * i))
  const lid = part('lid').shape(turned([[.05, .02], [.36, -.13], [.62, -.24], [.6, -.17], [.34, .06], [.12, .22], [.03, .4], [0, .42]]).ridges(13, .05).rough(.05, .3).sides(52)).marks('agate').grain(.5).tint('flower').fade('straw').shade('wine').lift(high).tilt(({ up }) => 6 - 8 * up.i)
  const tower = part('tower').follow(({ i }) => [[0, -.05, 0], [-1.05, -.05, .35], [.72, -.05, .8]][i]).size(({ i }) => [1, .66, .46][i]).turn(({ i }) => 70 * i).tilt(({ i }) => [0, 4, 6][i])
    .emit(mud(part('wall').shape(turned(Array.from({ length: 20 }, (_, i) => [wide(i / 19), high * i / 19])).ridges(5, .07).rough(.12, .3).sides(44).steps(40)))).emit(lid)
    .emit(sill, times(Math.round(8 * share))).emit(window, times(Math.round(8 * share)))
    .emit(part('door').shape(turned([[0, -.02], [.2, -.02], [.2, .03], [0, .03]]).sides(20)).tint('ink').tone('black').follow([0, .16, .72]).tilt(64).size([1, 1, 1.2]))
  // Whoever stood here with a seed a moment ago, and has none now, has brought it in.
  const carried = new WeakMap(), store = ({ self, near }) => { for (const { self: who } of near('gleaner', 2.4)) { if (carried.get(who) && !who.loaded) self.full = Math.min(1, self.full + 1 / seeds); carried.set(who, who.loaded) } }
  return part('granary').size(size).state({ full: 0 }).act(store).emit(tower, times(3))
})
// #endregion

// ---------------------------------------------------------------- surroundings, so that a program can speak about behavior

// #region glade
// An open place under old trees. Nothing large grows within radius, nor on the lane from its middle to the point from, where the picture is taken.
export const glade = asks('kit.glade', { radius: 4.6, from: [0, 9], height: 21, trees: [[-7.5, -8, 20], [8.6, -11.5, 160], [-15, -17, 60], [1.5, -24, 200]], log: [6.2, -2.8, 24], beams: true }, ({ radius, from, height, trees, log, beams }) => {
  const free = ({ at }) => { const [a, b] = from, k = clamp((at.x * a + at.z * b) / (a * a + b * b), 0, 1.4); return Math.hypot(at.x - k * a, at.z - k * b) > (k > .2 ? Math.min(radius, 2.6) : radius) }
  const made = part('glade')
    .emit(elder({ height }).detail(({ i }) => [.6, .5, .3, .2][i] ?? .2), points(trees))
    .emit(fiddlehead().where(free), scatter(34, { radius: 17, inner: radius, apart: 1.4 }))
    .emit(grass({ length: .6 }).where(free), scatter(420, { radius: 18, apart: .45 }))
    .emit(seedling({ size: .7 }).where(free), scatter(50, { radius: radius + 3, apart: .5 }))
  const grown = log ? made.emit(nurselog(), points([log])) : made
  return beams ? grown.emit(beam({ length: 20, width: 1.6, strength: .24 }), points([[-1.6, -3], [-3.4, -6], [1.4, -7], [3.4, -12], [-1, -14]])) : grown
})
// #endregion

// #region oldyard
// A round place with a wall of stones, 9 meters from the middle. Behind it lies a dish that once listened to the sky, and reeds grow in it.
export const oldyard = asks('kit.oldyard', { radius: 9.2 }, ({ radius }) => {
  const outside = ({ at }) => Math.hypot(at.x, at.z) > radius + .2
  return part('oldyard')
    .emit(boulder({ size: .8 }).where(({ i }) => i % 8), ring(34, { radius }))
    .emit(dish({ size: 1.6 }), points([[-8, -15, 40]]))
    .emit(grass({ length: .7 }).where(outside), scatter(360, { radius: 20, inner: radius, apart: .5 }))
    .emit(fiddlehead().where(outside), scatter(36, { radius: 20, inner: radius + 1, apart: 1.4 }))
})
// #endregion

// #region supper
// A camp in the evening. The traveler walks to and fro around the fire during the meal, and crumbs fall. A crumb that has been eaten is gone.
export const supper = asks('kit.supper', { crumbs: 18 }, ({ crumbs }) => {
  const crumb = part('crumb').shape(orb({ size: .09, bumps: .3, detail: 1 })).tint('straw').glow(.5).lift(.04)
    .state({ full: 1 }).act(({ self, world }) => { if (self.full <= 0) world.remove(self.node) })
  // Sit for a while, and then go to the other side of the fire.
  const seats = [[1.9, 2.6], [-2.6, 1.8], [2.8, .2], [-1.4, 3.2]]
  const pace = ({ self, t, rng, near, world }) => {
    if (t > (self.until ??= 6)) { self.seat = ((self.seat ?? 0) + 1) % 4; const [x, z] = seats[self.seat]; self.goal = { x, z, own: true }; self.until = t + 15 }
    if (self.speed > .3 && near('crumb').length < crumbs) world.spawn(crumb, { at: { x: self.at.x + rng(-1.5, 1.5), y: self.at.y, z: self.at.z + rng(-1.5, 1.5) } })
  }
  return part('supper')
    .emit(traveler().act(pace, seek({ speed: .9 })).keep(outOf('fire', .9), onLand()), points([[1.9, 2.6, 230]]))
    .emit(crumb, scatter(crumbs, { radius: 3, inner: .9 }))
    .emit(camp(), points([[-1, -1.6, 20]])).emit(ribs(), points([[-7, -9, 70]]))
    .emit(monolith({ height: 5 }), points([[7.5, -9], [10.5, -13], [-13, -16]]))
    .emit(grass({ length: .5 }), scatter(150, { radius: 15, inner: 4.4, apart: .6 }))
})
// #endregion

// #region dryland
// A dry plain with parasols, each for itself. Far behind them stands a machine that stopped in the middle of a step.
export const dryland = asks('kit.dryland', {}, () => part('dryland')
  .emit(strider({ height: 15 }), points([[-9, -28, 30]]))
  .emit(parasol({ height: 6 }), points([[6.6, -5], [-7.6, -9.5], [-12, -4.6], [12, -12], [1.6, -15], [-20, -20], [22, -22]]))
  .emit(grass({ length: .45 }).tint('water').fade('foam'), scatter(90, { radius: 14, inner: 2.5, apart: .6 }))
  .emit(whirl({ size: .7 }).lift(live(({ t, i }) => 1.6 + i * .5 % 2.4 + .3 * Math.sin(.6 * t + 2 * i))), scatter(9, { radius: 9, inner: 3 }))
  .emit(traveler(), points([[5.6, -3.9, 220]])))
// #endregion

// #region undergrowth
// Two old trees, and what grows between them and around a round place in the middle.
export const undergrowth = asks('kit.undergrowth', { inner: 8.6, guest: [-5.6, 5.8] }, ({ inner, guest }) => part('undergrowth')
  .emit(elder({ height: 20 }).detail(.5), points([[-9.5, -8, 40], [10.5, -9.5, 100]]))
  .emit(fiddlehead(), scatter(30, { radius: 16, inner: inner + .4, apart: 1.3 }))
  .emit(grass({ length: .5 }), scatter(240, { radius: 17, inner, apart: .5 }))
  .emit(traveler().turn(200), points(guest ? [guest] : [])))
// #endregion

// #region pondside
// A pond in front of somebody who sleeps. land is the field of heights that the place has, so that the grass knows where the bank is.
export const pondside = asks('kit.pondside', { land: 0 }, ({ land }) => {
  const f = reader(land), wet = ({ at }) => f(at.x, at.z) > .02 && f(at.x, at.z) < .3
  return part('pondside')
    .emit(drowser({ trees: 5 }).detail(.45), points([[-.6, -9.5]]))
    .emit(boulder({ size: .9 }).lift(-.5), points([[-1.5, 1.8], [1.9, 2.9], [.4, .4], [3.2, .6]]))
    .emit(grass({ length: .9 }).where(wet), scatter(170, { radius: 9, inner: 3, apart: .4 }).move(.4, 0, 1.6))
    .emit(lily(), scatter(13, { radius: 3.4, apart: 1 }).move(.4, 0, 2.6))
    .emit(traveler().turn(214), points([[4.6, 4.9]]))
})
// #endregion

// #region winter
// A white plain with a few stones, and the bones of something large, half under the snow.
export const winter = asks('kit.winter', {}, () => part('winter')
  .emit(ribs(), points([[7, -13, 100]]))
  .emit(monolith({ height: 5 }), points([[-7.5, -9], [-10, -13], [-3.6, -17]]))
  .emit(boulder({ size: 1.1 }), points([[-5.4, -0.6], [-6.4, 1.4], [2.4, -4.4], [8.4, 2.2]]))
  .emit(grass({ length: .4 }), scatter(70, { radius: 14, inner: 5.4 })))
// #endregion

// #region clearing
// A clearing between four old trees, with a log on one side and medusas over it. The path from the middle to the viewer stays free.
export const clearing = asks('kit.clearing', {}, () => part('clearing').emit(glade({ radius: 7, from: [.4, 12], trees: [[-9.6, -7, 20], [9.4, -7.5, 160], [-15, -18, 60], [3, -21, 200]], log: [8.4, 2.6, 60], beams: false }))
  .emit(medusa({ size: .7 }).lift(live(({ t, i }) => 5.4 + i + .4 * Math.sin(.5 * t + 2 * i))), points([[-4, -9], [2, -12], [6.4, -9]])))
// #endregion
