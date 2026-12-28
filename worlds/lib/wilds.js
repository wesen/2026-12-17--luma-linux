// The wilds: old growth, giants, small life, remains, and machines that nobody understands any more.
// Every specimen is a function that returns a part, like the rest of the kit. The field guide prints this source,
// so each one uses only what the library gives to everybody, and names other parts as a reader would: kit.moss().
import {
  part, asks, field, ring, line, tip, climb, spiral, scatter, points, over, variety, pick, random, live, noise, mix, told,
} from './core.js'
import { stone, tube, turned, blade, orb, curve, coil, slab } from './shapes.js'
import { times, pair, polar, melt, sheet, cloth, gutter, hoop, rope } from './forms.js'
import { blend } from './palettes.js'
import { onLand } from './habits.js'
import { limbs } from './limbs.js'
import { cast } from './cast.js'
import * as kit from './kit.js'

// #region eye
// A dark eye with a light in it. It gives a body a direction to look in.
export const eye = asks('kit.eye', { size: .2 }, ({ size }) => part('eye')
  .shape(orb({ size, detail: 2 })).tint('ink').shade('dark').tone('black').lift(-size / 2)
  .emit(part('glint').shape(orb({ size: size * .34, detail: 1 })).tint('light').glow(1)
    .follow([0, size * .62, size * .36])))
// #endregion

// ---------------------------------------------------------------- old growth

// #region elder
// The oldest tree. It once grew around another tree, and that one has rotted away. What is left is a bundle of
// strands. Each strand is a root at the bottom, a part of the hollow trunk in the middle, and a limb at the top.
export const elder = asks('kit.elder', {
  height: 18, strands: 13, wide: 1.6, twist: 75, reach: 11, leaves: 8,
}, ({ height, strands, wide, twist, reach, leaves }) => {
  const strand = seed => {
    // out is how far the root reaches, and a is how much it strays. The limb ends at far, top. fat is the thickness.
    const r = random('strand' + seed), out = r(6, 9.5), a = r(-16, 16)
    const top = height * r(.8, 1.05), far = reach * r(.55, 1), fat = r(.36, .6), broken = seed === 3
    const root = [polar(a * 2, out, -.7), polar(a * 1.6, out - 2, .05), polar(a, out * .52, r(.5, 1.1)), polar(a * .4, wide * 2, 2.6)]
    const trunk = [0, 1, 2, 3].map(q =>
      polar(twist * q / 3, wide * (1.12 - .16 * Math.sin(q)), 4.4 + (height * .62 - 4.4) * q / 3 + r(-.3, .3)))
    const limb = [polar(twist + 6, wide * 1.7, height * .74), polar(twist + a, far * .5, top - r(.6, 1.8)),
      polar(twist + 2 * a, far * .8, top), polar(twist + 2.4 * a, far, top - r(.2, 1.4))]
    const stump = [polar(twist + 5, wide * 1.2, height * .7)]
    return tube([...root, ...trunk, ...broken ? stump : limb],
      u => broken && u > .92 ? fat * .8 : .07 + fat * Math.sin(Math.PI * u ** .75) ** .8 * (1 - .25 * u))
      .ridges(4, .11, 9).rough(.18, .8).sides(14).steps(80)
  }
  const light = part('light').shape(orb({ size: .24, bumps: .2, detail: 2 })).tint('flower').fade('light').glow(1)
    .follow(({ i }) => polar(twist * i / 11 + 180, wide * .55, .8 + .75 * i))
  return part('elder')
    .emit(part('strand').shape(variety(8, strand))
      .marks('mossy').tint(blend('wood', 'barkHi', .45)).shade('dark')
      .where(({ i }) => i > 0)                                 // one strand is missing: the way in
      .emit(kit.spray({ size: 3.4 }), over('strand', leaves, { grow: 'up', above: height * .74 }))
      .emit(kit.curtain({ length: [1, 4.5] }), over('strand', 5, { face: 'down', above: height * .7 }))
      .emit(kit.moss({ detail: 2 }), over('strand', 5))
      .emit(kit.shelf({ size: 1.1 }).where(({ rng }) => rng.chance(.5)), over('strand', 1, { face: 'side', grow: 'up', above: .5, below: 7 })),
      ring(strands, { radius: 0 }).jitter(.05))
    .emit(light, times(11))
})
// #endregion

// #region spray
// A cushion of leaves: one surface that looks like a hundred.
export const spray = asks('kit.spray', { size: 1, leaves: 110 }, ({ size, leaves }) => {
  const leaf = part('leaf')
    .shape(blade({ length: .3, width: .15, curl: 1, fold: .3, belly: .45 }).steps(3))
    .tilt(({ i, n }) => 8 + 88 * Math.sqrt(i / n))             // upright in the middle, flat at the rim
    .lift(({ i, n }) => .3 * (1 - i / n))
    .size(({ rng }) => rng(.75, 1.3))
  const cushion = part('cushion').emit(leaf, spiral(leaves, { radius: .6 }).jitter(.09))
  return part('spray')
    .shape(variety(5, seed => melt(cushion, { seed })))
    .marks('leaf').tint('turf').fade('mint').shade('deep').sway(.4)
    .size(({ rng }) => size * rng(.7, 1.2))
})
// #endregion

// #region curtain
// Moss that hangs. It grows downwards from a branch, and only its lower end moves.
export const curtain = asks('kit.curtain', {
  length: [1, 3.4], width: .9,
}, ({ length: [short, long], width }) => {
  const strand = part('strand')
    .shape(blade({ length: 1, width: .16, curl: .25, belly: .22, fold: .5 }).steps(6))
    .size(({ rng }) => [rng(.7, 1.3), short + (long - short) * rng() ** 1.6, 1])
    .turn(({ i }) => 77 * i).push(({ rng }) => rng(-.12, .12))
  const strands = part('strands').emit(strand, line(11, { length: width }))
  return part('curtain')
    .shape(variety(5, seed => melt(strands, { seed })))
    .marks('skin').tone('strokes').tint('moss').fade('mint').shade('under').sway(1.4)
})
// #endregion

// #region shelf
// A fungus that grows out of a trunk like a step. It is as deep as it is old, and it bears a traveler.
export const shelf = asks('kit.shelf', { size: 1 }, ({ size }) => part('shelf')
  .shape(variety(4, i => turned([
    [0, -.34], [.34, -.2], [.72, -.03], [.8, .03], [.77, .08], [.5, .11], [0, .15],
  ]).ridges(3 + i, .05, i).sides(40)))
  .marks('agate').grain(.55).tint('stain').fade('petal').shade('wine')
  .size(({ rng }) => size * rng(.7, 1.15)))
// #endregion

// #region treefern
// A fern as tall as a house. The trunk is made of the feet of its old fronds, and the dead ones hang below the crown.
export const treefern = asks('kit.treefern', {
  height: 4.6, fronds: 13, length: 3.8,
}, ({ height, fronds, length }) => {
  // One frond: a rib with 44 leaflets, melted into one surface.
  const leaflet = part('leaflet')
    .shape(blade({ length: .62, width: .15, curl: .7, fold: .3 }).steps(4))
    .turn(90).tilt(66).size(({ k }) => 1.25 * Math.sin(Math.PI * (.14 + .82 * k)) ** .8)
  const rib = part('rib').shape(blade({ length, width: .09, curl: 1.75, fold: .5 }))
    .emit(leaflet, climb(44, { from: .14, turn: 180 }))
  const frond = part('frond').shape(variety(3, seed => melt(rib, { seed })))
    .marks('leaf').tint('turf').fade('mint').shade('deep').sway(.9)
  const green = frond.tilt(({ i, rng }) => 14 + 30 * (i % 2) + rng(-5, 5)).size(({ rng }) => rng(.85, 1.1))
  const dead = frond.as('dead').tint('stain').fade('straw').shade('dark')
    .tilt(({ rng }) => rng(118, 142)).size(({ rng }) => rng(.45, .7))
  const stub = part('stub')                                    // the foot of an old frond
    .shape(blade({ length: .34, width: .11, curl: -.9, fold: .5 }).steps(4))
    .marks('bark').tint('stain').shade('dark').push(.22).tilt(42)
  const trunk = seed => {
    const r = random('treefern' + seed)
    return tube([[0, -.3, 0], [r(-.2, .2), height * .4, r(-.2, .2)], [r(-.4, .4), height, r(-.4, .4)]],
      u => .3 - .1 * u + .1 * Math.max(0, .2 - u)).ridges(9, .12, 14).rough(.25, .22).sides(18).steps(44)
  }
  return part('treefern').shape(variety(4, trunk))
    .marks('mossy').tint('bark').shade('dark').fade('stain').size(({ rng }) => rng(.75, 1.15))
    .emit(stub, climb(46, { from: .08, to: .96 }))
    .emit(green, tip(fronds)).emit(dead, tip(6))
    .emit(kit.fiddlehead({ height: .9 }).turn(({ i }) => 120 * i).tilt(8), tip(3))
})
// #endregion

// #region parasol
// One leaf on one stem. It leads the rain to its own roots, and whoever stands under it stays dry.
export const parasol = asks('kit.parasol', { height: 2.6, wide: 1.4, lobes: 11 }, ({ height, wide, lobes }) => {
  const lobe = part('lobe')
    .shape(blade({ length: wide, width: wide * .72, curl: .75, fold: .3, belly: .66 }).steps(10))
    .tilt(({ i }) => 76 + 5 * (i % 2)).size(({ rng }) => rng(.85, 1.12))
  const lobed = part('lobed').emit(lobe, ring(lobes, { radius: 0 }))
  const leaf = part('leaf').shape(variety(3, seed => melt(lobed, { seed })))
    .marks('leaf').tint('moss').fade('mint').shade('deep').sway(.4).tilt(({ rng }) => rng(-52, -34))
  const stem = seed => {
    const r = random('parasol' + seed)
    return tube([[0, -.2, 0], [r(-.2, .2), height * .5, r(-.1, .1)], [r(-.1, .1), height * .96, .1], [0, height, .22]],
      u => .07 - .03 * u).sides(8)
  }
  return part('parasol').shape(variety(4, stem))
    .marks('skin').tone('strokes').tint('petal').shade('stain').fade('moss').sway(.3).size(({ rng }) => rng(.6, 1.2))
    .emit(leaf, tip())
})
// #endregion

// #region seedling
// Two seed leaves, and on one of them still the shell of the seed. One in some thousands will be a tree.
export const seedling = asks('kit.seedling', { size: 1 }, ({ size }) => part('seedling')
  .shape(tube([[0, -.05, 0], [.02, .14, .02], [0, .3, 0]], u => .022 - .008 * u).sides(6))
  .tint('petal').shade('stain').fade('mint').sway(.4)
  .size(({ rng }) => size * rng(.6, 1.2)).tilt(({ rng }) => rng(-12, 12))
  .emit(part('seedleaf').shape(blade({ length: .27, width: .14, curl: 1.1, belly: .6, fold: .2 }))
    .marks('leaf').tint('mint').fade('sun').shade('turf').tilt(48), tip(2))
  .emit(part('shell').shape(orb({ size: .09, squash: .8, bumps: .1, detail: 1 }))
    .marks('stone').tint('stain').shade('dark').follow([0, .43, .2])))
// #endregion

// #region nurselog
// A fallen trunk. It feeds the next trees for some hundred years, and for a while they stand on it in a row.
export const nurselog = asks('kit.nurselog', {
  length: 11, thick: .85, seedlings: 14,
}, ({ length, thick, seedlings }) => {
  const trunk = seed => {
    const r = random('log' + seed), w = length / 2
    return tube([[-w, thick * .8, r(-.3, .3)], [-w * .4, thick * .62, r(-.4, .4)],
      [w * .3, thick * .7, r(-.4, .4)], [w, thick * .5, r(-.3, .3)]], u => thick * (1.05 - .22 * u))
      .ridges(7, .09, 3).rough(.22, .7).sides(26).steps(44).hollow()
  }
  return part('nurselog').shape(variety(3, trunk))
    .marks('mossy').tint(blend('wood', 'barkHi', .4)).shade('dark')
    .emit(kit.moss(), over('nurselog', 26))
    .emit(kit.seedling({ size: 1.5 }), over('nurselog', seedlings, { grow: 'up' }))
    .emit(kit.shelf({ size: .5 }), over('nurselog', 9, { face: 'side', grow: 'up' }))
    .emit(kit.fiddlehead({ height: .8 }), over('nurselog', 5, { grow: 'up' }))
})
// #endregion

// #region rootspan
// Roots that crossed a gap once, and hold both banks together now. Animals use them as a bridge.
export const rootspan = asks('kit.rootspan', { span: 16, height: 6, strands: 5 }, ({ span, height, strands }) => {
  // Every strand rises, crosses and comes down again, and turns around the others on its way.
  const strand = i => {
    const r = random('span' + i), wide = r(.5, .9), thick = i ? .2 + r(.16) : .52
    const path = Array.from({ length: 11 }, (_, q) => {
      const u = q / 10, away = Math.abs(2 * u - 1), spread = wide * (1 + .9 * away ** 1.6), turn = 137 * i + 195 * u
      const [side, , up] = polar(turn, spread)
      return [span / 2 * (2 * u - 1) * (1 + .1 * away), -.8 + (height + .8) * Math.sin(Math.PI * u) ** .75 + up / 2, side]
    })
    return tube(path, u => thick * (1 + .5 * Math.abs(2 * u - 1))).ridges(4, .12, 7).rough(.18, .7).sides(12).steps(64)
  }
  return part('rootspan').emit(part('strand').shape(({ i }) => strand(i))
    .marks('mossy').tint(blend('wood', 'barkHi', .45)).shade('dark')
    .emit(kit.moss(), over('strand', 9))
    .emit(kit.curtain({ length: [.8, 3] }), over('strand', 5, { face: 'down', above: height * .5 })), times(strands))
})
// #endregion

// #region beam
// A shaft of light that falls through a gap in the leaves. Put it where the light lands. It finds the sun by itself.
export const beam = asks('kit.beam', { length: 16, width: 1.4, strength: .35 }, ({ length, width, strength }) =>
  part('beam')
    .shape(tube([[0, 0, 0], [0, length / 2, 0], [0, length, 0]], u => width * (.5 - .22 * u)).sides(18).steps(6))
    .marks('beam').tint(blend('#000000', 'sun', strength))
    .size(({ rng }) => [rng(.5, 1.4), 1, rng(.5, 1.4)]))
// #endregion

// ---------------------------------------------------------------- giants

// #region coneback
// A grazer. Two strong legs pull, and the stomach, some tons of fermenting grass, rests on a broad foot that creeps
// behind. Its plates sit in the spiral of a pine cone. They rise and sink with its breath, and seeds travel between them.
// A young one has a large head, large eyes, and pale plates as thin as leaves, on which no moss has settled yet.
export const coneback = asks('kit.coneback', { size: 1, plates: 120, young: 0 }, ({ size, plates, young }) => {
  const breath = (t, late = 0) => Math.sin(.9 * t - late), eating = who => who.self?.eating ?? .3
  const hide = name => part(name).marks('skin').tone('rings').grain(.7).tint(blend('slate', 'stain', .35 + .3 * young)).shade('ridge')
  const horn = name => part(name).marks(young < .5 ? 'mossy' : 'leaf').tint(blend('barkHi', 'straw', .8 * young)).fade('petal')
    .shade(blend('dark', 'stain', .8 * young))

  // The body runs from the neck to the tail, so that whatever climbs it points backwards, as shingles do.
  const spine = [[0, 1.95, 2.5], [0, 2.45, 1.4], [0, 2.3, .2], [0, 1.65, -1.3], [0, .95, -2.8], [0, .45, -4.1], [0, .18, -5.2]]
  const wide = u => .5 + 1.35 * Math.sin(Math.PI * Math.min(1, .05 + .97 * u)) * (1 - .25 * u)
  const tall = u => .5 + 1.4 * Math.sin(Math.PI * Math.min(1, .08 + .97 * u)) * (1 - .55 * u)
  const angle = i => i * 137.508 * Math.PI / 180               // where plate i sits around the body: 0 is the back
  const plate = horn('plate')
    .shape(variety(4, i => blade({ length: 1.35, width: 1.4, curl: -.4 - .1 * i, fold: .3, belly: .5 }).steps(8)))
    .where(({ i }) => Math.cos(angle(i)) > -.42)               // none on the belly
    .push(({ u, i }) => .94 / Math.hypot(Math.sin(angle(i)) / wide(u), Math.cos(angle(i)) / tall(u)))
    .tilt(live(({ t, u, i, up }) => 34 - 12 * u + 7 * breath(t, 4 * u + up.up.i) + i % 3))       // a wave from neck to tail
    .size(({ u, rng }) => (.55 + .75 * Math.sin(Math.PI * (.12 + .8 * u))) * rng(.9, 1.1))
  const body = hide('body').shape(tube(spine, u => [wide(u), tall(u)]).rough(.08, .9).sides(26).steps(40))
    .lift(live(({ t, up }) => .03 * breath(t, up.i)))
    .emit(plate, climb(plates, { from: .06, to: .93 }))

  // The mane hides the neck. s runs from one side over the top to the other, from -0.5 to 0.5.
  const hair = part('hair')
    .shape(variety(4, i => blade({ length: 1.2 + .16 * i, width: .24, curl: 1.15, belly: .3, fold: .5 }).steps(6)))
    .marks('skin').tone('strokes').tint('stain').fade('straw').shade('dark').sway(.7)
  const s = ({ i, n }) => i / n - .49
  const mane = hair
    .follow(c => { const [x, z, y] = polar(310 * s(c), .8 + .14 * (c.i % 4)); return [x, y + 2.12, z + 2.42 - .22 * (c.i % 4)] })
    .turn(c => 230 * s(c)).tilt(c => 78 + 80 * Math.abs(s(c)) + c.rng(-9, 9))
    .size(c => (.75 + .9 * Math.abs(s(c))) * (1 - .35 * young) * c.rng(.85, 1.15))

  // The head hangs from the shoulders and sweeps the grass. Three plates run up its forehead.
  const lid = part('lid').shape(turned([[.155, -.02], [.15, .05], [.1, .125], [0, .15]]))
    .tint(blend('slate', 'stain', .5)).shade('ridge').tilt(live(({ t, up }) => Math.sin(.7 * t + 2 * up.up.up.i) > .985 ? 78 : 22))       // each blinks when it likes
  const brow = horn('brow').shape(blade({ length: 1, width: .95, curl: -.6, fold: .35, belly: .55 }))
    .follow(({ i }) => [0, .74 - .4 * i, .35 + .66 * i]).turn(180).tilt(({ i }) => 72 - 12 * i).size(({ i }) => 1.1 - .25 * i)
  const feeler = part('feeler').shape(tube([[0, 0, 0], [0, .25, .1], [0, .55, .02]], u => .05 - .035 * u).sides(6))
    .tint('petal').fade('flower').shade('stain').sway(1.2)
    .follow(({ k }) => { const [x, , z] = polar(286 * (k - .5), .42); return [x, -1.28 + .24 * z, 2.42 + .7 * z] })
    .turn(({ k }) => 286 * (k - .5)).tilt(({ rng }) => rng(120, 165)).size(({ rng }) => rng(.7, 1.5))
  const head = hide('head').fade('petal').follow([0, 2, 2.4])
    .shape(tube([[0, .2, -.7], [0, .08, .2], [0, -.3, 1.2], [0, -.8, 2], [0, -1.18, 2.5]],
      u => [.6 - .22 * u + .1 * Math.sin(Math.PI * u), .64 - .36 * u]).rough(.07, .5).sides(20).steps(26))
    .tilt(live(({ t, up }) => (34 - 12 * young) * eating(up) - 16 + 2 * breath(2.3 * t)))
    .turn(live(({ t, up, noise }) => 30 * (noise(.16 * t, 3 + 7 * up.i) - .5) * (1.6 - eating(up))))
    .size(1 + .3 * young)
    .emit(kit.eye({ size: .25 }).emit(lid.lift(.125)).size(1 + .5 * young), pair([.56, .22, .55], 50))
    .emit(brow, times(3)).emit(feeler, times(17))

  // The forelegs. The library knows how to bend them so that the feet stay where they are.
  const legs = limbs({ hips: [[.95, 2, 1.5], [-.95, 2, 1.5]], feet: [[1.45, .2, 2], [-1.45, .2, 2]], bones: [1.08, 1.24], reach: .55, seconds: .9 - .3 * young })
  const upper = hide('leg').shape(tube([[0, -.1, 0], [0, .5, 0], [0, 1, 0]], u => .62 - .18 * u).sides(16))
  const lower = hide('shin').shape(tube([[0, 0, 0], [0, .6, -.04], [0, 1.15, 0]], u => .46 - .24 * u + .2 * u * u).sides(16))
    .emit(hair.size([.6, .5, .5]).lift(.42).push(.28).tilt(({ rng }) => rng(10, 22)), ring(20, { radius: 0 }))
  const claw = part('claw').shape(blade({ length: .46, width: .3, curl: 1, fold: .5 })).tint('stone').shade('slate')
    .tilt(76).push(.4).lift(.2)
  const foot = hide('foot').shape(orb({ size: 1.1, squash: .5, bumps: .1 })).lift(-.3)
    .emit(claw, ring(4, { arc: 100, from: -50, radius: 0 }))

  return part('coneback').state({ nimble: 1 + young }).act(legs.step).keep(onLand(), legs.hold).size(size)
    .emit(body).emit(mane, times(92)).emit(head).emit(legs.leg(upper, lower, foot), legs.all)
})
// #endregion

// #region raincarrier
// Five long legs and a bowl that hangs between them. Rain collects in the bowl, a garden grows in the rain, and the
// garden feeds the animal with its sugar. In return it is carried after the sun. Where the bowl drips, new groves begin.
// stance: how far apart it puts its feet. Usually they stand 4.6 meters from the middle, times size, and with 0.4 it can go over a bridge.
export const raincarrier = asks('kit.raincarrier', { size: 1, garden: 1, stance: 1, poured: 0 }, ({ size, garden, stance, poured }) => {
  const skin = name => part(name).marks('mossy').tint(blend('stone', 'stain', .3)).shade('ridge')
  const five = (far, high) => [36, 108, 180, 252, 324].map(turn => polar(turn, far, high))
  const swing = (t, rate, late = 0) => 2 * Math.sin(rate * t + late)

  // The bowl, and what grows in it.
  const soil = part('soil').shape(turned([[2.55, -.1], [1.9, .18], [1, .34], [0, .42]]).rough(.1, 1).sides(30))
    .marks('mossy').tint('wood').shade('dark')
    .emit(kit.grass({ length: .8 }), over('soil', 26 * garden, { grow: 'up' }))
    .emit(kit.fiddlehead({ height: 1.3 }), over('soil', 7 * garden, { grow: 'up' }))
    .emit(kit.spray({ size: 1.7 }), over('soil', 9 * garden, { grow: 'up' }))
    .emit(kit.canopy({ levels: 3 }).size(1.3).tilt(-7), points([[-.5, -.3]]))
  // Nothing in the bowl moves by itself. poured: all of it as one surface with so many triangles, for a giant that walks in the distance.
  const threads = [kit.curtain({ length: [.8, 2.6] }).tilt(180).lift(.1), ring(13, { radius: 2.62 })], filled = part('filled').emit(soil).emit(...threads)
  const drip = part('drip').shape(turned([[0, 0], [.045, .05], [.035, .12], [0, .22]]).sides(8))
    .tint('mint').fade('foam').glow(.25).follow(({ i }) => polar(122 * i, 2.5))
    .lift(live(({ t, i }) => -6.4 * ((.55 * t + .37 * i) % 1) ** 2))
  const hull = skin('bowl')
    .shape(turned([[0, -1.75], [.7, -1.66], [1.5, -1.2], [2.3, -.45], [2.72, .15], [2.66, .32], [2.5, .2], [2.4, -.1]])
      .ridges(10, .035).rough(.05, .8).sides(50))
    .lift(live(({ t }) => 6.5 + .05 * swing(t, .45))).roll(live(({ t }) => swing(t, .32))).tilt(live(({ t }) => swing(t, .36, 2)))
  // The names of the pieces decide about their chances, so the one with all its pieces keeps the order that it has always had.
  const bowl = poured ? hull.emit(part('garden').shape(cast(filled, { triangles: poured }))).emit(drip, times(4)) : hull.emit(soil).emit(drip, times(4)).emit(...threads)

  // The head hangs below the bowl. It looks for the next place to put a foot, or at a guest.
  const gaze = ({ near, up, t }) => {
    const guest = near('traveler', 18)[0]
    if (!guest) return 40 * Math.sin(.23 * t)
    const way = Math.atan2(guest.to.x, guest.to.z) - (up.self?.heading ?? 0)
    return Math.max(-100, Math.min(100, Math.atan2(Math.sin(way), Math.cos(way)) * 180 / Math.PI))
  }
  const feeler = part('feeler').shape(tube([[0, 0, 0], [0, .9, .25], [0, 1.8, .1], [0, 2.5, .3]], u => .035 - .022 * u).sides(5))
    .tint('petal').fade('flower').sway(1.6).tilt(live(({ t, i }) => 206 + 9 * Math.sin(.8 * t + 2 * i)))
  const head = skin('head')
    .shape(tube([[0, 0, -.55], [0, .1, .1], [0, -.06, 1], [0, -.34, 1.8]],
      u => [.22 + .28 * Math.sin(Math.PI * (.1 + .75 * u)), .2 + .22 * Math.sin(Math.PI * (.1 + .75 * u))])
      .rough(.05, .4).sides(18).steps(24))
    .tilt(live(({ t }) => -66 + 5 * Math.sin(.5 * t)))
    .emit(kit.eye({ size: .26 }), pair([.42, .1, .42], 60)).emit(feeler, pair([.16, -.44, 1.6]))
  const neck = skin('neck').turn(live(c => .8 * gaze(c))).emit(head, tip())
    .shape(tube([[0, 5.2, .6], [0, 4.4, 1], [0, 3.7, 1.7], [0, 3.35, 2.6], [0, 3.3, 3.3]], u => .42 - .2 * u)
      .rough(.07, .4).sides(14).steps(30))

  // The upper leg rises to the knee, and the lower one is a stilt.
  const legs = limbs({ hips: five(1.9, 6.3), feet: five(4.6 * stance, .2), bones: [4.4, 8.4], reach: 1.5, lift: 1.3, seconds: 1.7 })
  const upper = skin('leg')
    .shape(tube([[0, -.5, 0], [0, 1.2, .22], [0, 3, .14], [0, 4.4, 0]], u => .4 - .24 * u + .1 * u ** 9)
      .rough(.1, .5).sides(14).steps(26))
  const lower = skin('shin').fade('stone')
    .shape(tube([[0, -.25, 0], [0, .3, .05], [0, 4, -.38], [0, 7.2, -.06], [0, 8.4, 0]],
      u => .15 - .04 * u + .2 * Math.exp(-160 * u * u) + .05 * Math.exp(-260 * (u - .55) ** 2))
      .rough(.1, .5).sides(12).steps(46))
    .emit(kit.curtain({ length: [.5, 2.2], width: .6 }), points([[0, .12], [0, -.12], [.15, 0]]))
  const foot = skin('foot')
    .shape(turned([[0, -.22], [.62, -.2], [.7, -.08], [.38, .12], [.15, .6], [0, .62]]).ridges(5, .26).sides(40))

  return part('raincarrier').state({ nimble: .4 }).act(legs.step).keep(legs.stand).size(size)
    .emit(bowl).emit(neck).emit(legs.leg(upper, lower, foot), legs.all)
})
// #endregion

// #region garland
// A rope of sisters, each an animal of her own. The first one steers, those in the middle comb the mist, and the last
// ones carry the young. It weighs less than nothing, and it is as long as a street.
export const garland = asks('kit.garland', {
  floats: 13, gap: 2, height: 9.5, curtain: 5,
}, ({ floats, gap, height, curtain }) => {
  const size = i => .5 + .7 * Math.sin(Math.PI * (.12 + .8 * i / (floats - 1)))
  // Where sister i is at time t. A wave runs along the rope.
  const way = (i, t) => {
    const s = (i - floats / 2) * gap
    return [s, height + Math.sin(.3 * s - .28 * t) + .2 * Math.sin(.5 * t + i), 2.4 * Math.sin(.19 * s + .17 * t)]
  }

  // Each sister hangs a comb of ribbons under herself. The combs overlap, so that nothing in the mist slips through.
  const ribbon = part('ribbon').shape(blade({ length: 1, width: .26, curl: .5, belly: .16, fold: .5 }).steps(12))
    .size(({ rng }) => [rng(.5, 1.2), curtain * rng(.45, 1), 1]).push(({ rng }) => rng(-.3, .3))
  const ribbons = part('ribbons').emit(ribbon, line(15, { length: gap * 1.15 }))
  const comb = part('comb').shape(variety(5, seed => melt(ribbons, { seed })))
    .marks('veil').grain(1.3).tint('foam').fade('petal').shade('flower').sway(2.6)
    .tilt(180).size(({ up }) => 1 / size(up.i)).where(({ up }) => up.i > 1)

  // A light runs from end to end.
  const organ = part('organ').shape(orb({ size: .5, squash: .9, bumps: .25, detail: 2 })).tint('flower').fade('light').lift(-.3)
    .glow(live(({ t, up }) => .45 + .45 * Math.max(0, Math.sin(.9 * t - .55 * up.i)) ** 3))
  const young = part('young').shape(turned([[0, 0], [.12, .06], [.16, .18], [.05, .32], [0, .34]]).sides(14))
    .marks('film').tint('flower').fade('light').glow(.5).where(({ up }) => up.i > floats - 5)
    .tilt(178).lift(({ i }) => -.4 - .42 * i).push(.14)
  const float = part('float')
    .shape(turned([[.05, -.06], [.34, -.1], [.7, .12], [.86, .48], [.74, .84], [.42, 1.08], [.13, 1.2], [0, 1.34]])
      .ridges(11, .06).sides(55))
    .marks('film').tint('foam').fade('petal').shade('water').size(({ i }) => size(i))
    .follow(live(({ t, i }) => way(i, t))).roll(live(({ t, i }) => 6 * Math.sin(.28 * t - .5 * i)))
    .emit(organ).emit(comb).emit(young, ring(9, { radius: 0, arc: 900 }))
    .emit(kit.eye({ size: .17 }).lift(.36).where(({ up }) => up.i === 0), ring(7, { arc: 140, from: -160, radius: .8 }))

  // The cord between two sisters starts at one of them and points at the next.
  const step = (i, t) => { const a = way(i, t), b = way(i + 1, t); return b.map((x, k) => x - a[k]) }
  const cord = part('cord').shape(tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], .04).sides(6)).tint('petal').shade('stain')
    .where(({ i, n }) => i < n - 1).size([1, gap, 1])
    .follow(live(({ t, i }) => { const [x, y, z] = way(i, t); return [x, y + .4 * size(i), z] }))
    .turn(live(({ t, i }) => { const [x, , z] = step(i, t); return Math.atan2(x, z) * 180 / Math.PI }))
    .tilt(live(({ t, i }) => { const [x, y, z] = step(i, t); return Math.atan2(Math.hypot(x, z), y) * 180 / Math.PI }))

  return part('garland').emit(float, times(floats)).emit(cord, times(floats))
})
// #endregion

// #region drowser
// It lies still, and people take it for a hill. It drinks the rain and dissolves the rock under it. When it leaves,
// after some hundred years, a round hollow stays behind and fills with water. Every round pond is an old bed.
export const drowser = asks('kit.drowser', { size: 1, trees: 9 }, ({ size, trees }) => {
  const hide = name => part(name).marks('mossy').tint('stone').shade('slate')
  const side = i => i ? -1 : 1

  // The back is a field, like the land. It has a brow over each eye.
  const dome = field(({ at: { x, z }, noise }) => {
    const r = Math.hypot(x / 8.6, (z + .4) / 7.4)
    const brow = 1.1 * Math.exp(-(((Math.abs(x) - 2.7) / 1.5) ** 2) - ((z - 4.6) / 1.5) ** 2)
    return 5.2 * Math.max(0, 1 - r * r) ** .66 + brow + 1.4 * (noise(.35 * x + 9, .35 * z) - .5) * Math.max(0, 1 - r) - .5
  })
  const back = part('back').shape(slab(dome, { side: 17.4, cells: 90, round: true, deep: .6 }))
    .marks('land').tint('lawn').shade('under').fade('stone')
    .size(live(({ t }) => [1, 1 + .022 * Math.sin(.5 * t), 1]))       // it breathes
    .emit(kit.grass({ length: .6 }), over('back', 150, { grow: 'up', above: .4 }))
    .emit(kit.canopy({ levels: 4, detail: 1 }).size(({ rng }) => rng(.45, .75)), over('back', trees, { grow: 'up', above: 2.6 }))
    .emit(kit.boulder({ size: .7 }), over('back', 12, { above: .8 }))
    .emit(kit.cairn({ stones: 5, size: .8 }).lift(4.7), points([[.6, -.6]]))      // somebody took this for a summit

  // An eye as large as a guest. It opens when somebody stands in front of it. Its lashes are grass.
  const awake = ({ near }) => { const guest = near('traveler', 6.5)[0]; return guest ? Math.min(1, (6.5 - guest.far) / 3) : 0 }
  const cap = wide => turned([[wide, 0], [wide * .95, wide * .34], [wide * .76, wide * .66], [wide * .44, wide * .9], [0, wide]])
  const lash = kit.leaf({ length: .62, width: .09, curl: .7 }).tilt(98)
    .follow(({ k }) => polar(138 * (k - .5), 1.15, .02)).turn(({ k }) => 138 * (k - .5))
  const look = part('look')
    .emit(part('ball').shape(orb({ size: 2, detail: 4 })).marks('skin').tone('black').tint('dark').shade('ink').lift(-1))
    .emit(part('iris').shape(cap(.62)).marks('agate').grain(.2).tint('flower').fade('sun').shade('wine').tilt(84).push(.44).glow(.18))
    .emit(part('pupil').shape(orb({ size: .5 })).tone('black').tint('ink').shade('ink').size([1, .5, .5]).push(.9).lift(-.16))
    .emit(hide('lid').shape(cap(1.16).rough(.06, .6).sides(30)).tilt(live(c => 24 - 34 * awake(c))).emit(lash, times(17)))
    .emit(hide('underlid').shape(cap(1.12).rough(.06, .6).sides(30)).tilt(live(c => 192 + 12 * awake(c))))

  // Two arms lie around the front, half sunk into the ground.
  const mirrored = (list, i) => list.map(([x, y, z]) => [side(i) * x, y, z])
  const toe = hide('toe')
    .shape(({ up }) => tube(mirrored([[.2, .1, 0], [-.6, .34, .1], [-1.35, -.1, .25]], up.i), u => .4 - .14 * u).rough(.12, .5).sides(12))
    .follow(({ i, up }) => [side(up.i) * 3, 0, 8.25 + .6 * i]).turn(({ i, up }) => side(up.i) * (14 - 15 * i))
  const arm = hide('arm')
    .shape(({ i }) => tube(mirrored([[7.4, -.2, 0], [8.8, .1, 3.6], [8, .05, 7], [5.4, .02, 8.7], [3.2, 0, 9]], i),
      u => [1.05 - .35 * u, 1.1 - .4 * u]).ridges(3, .06, 4).rough(.22, 1.2).sides(20).steps(44))
    .emit(kit.grass({ length: .5 }), over('arm', 16, { grow: 'up' })).emit(toe, times(4))

  return part('drowser').size(size).emit(back).emit(look, pair([2.7, 1.25, 5.6], 16)).emit(arm, times(2))
    .emit(part('nostril').shape(orb({ size: .62, squash: .55, bumps: .2 })).tone('black').tint('dark').shade('ink'), pair([.62, .62, 6.35]))
    .emit(hide('snout').shape(orb({ size: 1.5, squash: .5, bumps: .16 })), pair([.6, .88, 6.05]))
})
// #endregion

// ---------------------------------------------------------------- small life

// #region picker
// A cleaner. It rides on giants and combs seeds, mites and dead moss out of their plates. It is mostly a bill and four wings.
export const picker = asks('kit.picker', { size: 1 }, ({ size }) => {
  const air = who => who.self?.flying ?? 0                     // 1 in the air, 0 on a back
  const peck = t => Math.max(0, Math.sin(.9 * t)) ** 9 * (.5 + .5 * Math.sin(17 * t))       // a long rest, then a few quick strokes
  // Two pairs of wings: folded over the tail, or spread and beating.
  const side = i => i % 2 ? 1 : -1, back = i => i >> 1
  const wing = part('wing').shape(blade({ length: .95, width: .27, curl: .35, belly: .6, fold: .15 }))
    .marks('veil').tint('petal').fade('light').shade('red')
    .follow(({ i }) => [side(i) * .05, .4 - .03 * back(i), .02 - .12 * back(i)])
    .turn(live(({ i, up }) => side(i) * (172 - 6 * back(i) - (62 + 26 * back(i)) * air(up))))
    .tilt(live(({ t, i, up }) => 74 + 9 * back(i) + 34 * Math.sin(17 * t + back(i)) * air(up)))
  const bill = part('bill').shape(tube([[0, 0, .06], [0, .03, .26], [0, -.04, .47], [0, -.21, .62]],
    u => [.032 - .02 * u, .046 - .034 * u]).sides(7)).tone('black').tint('ink').fade('stain').shade('dark')
  const crest = part('crest').shape(blade({ length: .34, width: .05, curl: .8 })).tint('petal').fade('light').sway(.8)
    .follow([0, .07, -.04]).turn(180).tilt(({ i }) => 30 + 17 * i)
  const head = part('head').shape(tube([[0, -.02, -.07], [0, .02, 0], [0, 0, .09]], u => .035 + .07 * Math.sin(Math.PI * (.15 + .7 * u))).sides(12))
    .tone('strokes').tint('flower').shade('wine').follow([0, .56, .3])
    .tilt(live(({ t, up }) => 6 + 62 * peck(t + 3 * up.i) * (1 - air(up))))
    .emit(bill).emit(crest, times(3)).emit(kit.eye({ size: .075 }), pair([.075, .037, .03], 70))
  const body = part('trunk')
    .shape(tube([[0, .27, -.42], [0, .31, -.22], [0, .36, .04], [0, .46, .2], [0, .56, .29]],
      u => .02 + .03 * u + .13 * Math.sin(Math.PI * Math.min(1, 1.25 * u)) ** 1.2))
    .marks('skin').tone('strokes').tint('flower').shade('wine').fade('petal')
  const leg = part('leg').shape(tube([[0, 0, .05], [0, .17, -.06], [0, .32, .02]], .014).sides(5)).tint('ink')
  return part('picker').size(size).emit(body).emit(head).emit(wing, times(4)).emit(leg, pair([.06, 0, 0], 8))
})
// #endregion

// #region lodger
// It lives in a house that belonged to somebody else: a shell, the husk of a seed, or a part of some old machine.
// When something large comes near, it pulls in its legs and is a stone for a while.
export const lodger = asks('kit.lodger', { size: 1, home: 'shell', tuck: .75 }, ({ size, home, tuck }) => {          // tuck: how much of its legs it pulls in when it is afraid
  const fear = who => who.self?.fear ?? 0                      // the habit called shy writes this
  const house = part('house').follow([0, .48, -.14])
  const houses = {
    shell: house.shape(coil({ turns: 2.8, growth: 2.3, size: .46, open: .56 }).ridges(9, .05)).turn(90)
      .marks('agate').grain(1.3).tint('stone').fade('petal').shade('bark'),
    husk: house.shape(turned([[0, -.32], [.24, -.26], [.36, 0], [.31, .32], [.16, .56], [.05, .72], [0, .74]]).ridges(5, .12).sides(40)).tilt(-58)
      .marks('bark').tint('stain').shade('dark').fade('straw'),
    part: house.shape(turned([[.2, -.34], [.33, -.32], [.33, -.2], [.26, -.16], [.27, .16], [.38, .2], [.38, .3], [.24, .34], [.22, .46], [0, .5]], { smooth: false }).sides(20)).tilt(-64)
      .marks('metal').grain(.7).tint('stone').shade('ridge').emit(kit.moss({ size: .22 }), over('house', 5)),
  }
  const stalk = part('stalk').shape(tube([[0, 0, 0], [0, .13, .04], [0, .27, .03]], u => .024 - .008 * u).sides(6))
    .tint('petal').shade('stain').tilt(live(({ t, i }) => 10 + 12 * Math.sin(1.1 * t + 2.5 * i)))
    .emit(kit.eye({ size: .1 }).lift(0), tip())
  const neck = part('neck').shape(tube([[0, .24, .05], [0, .26, .24], [0, .31, .4]], u => .15 - .05 * u).sides(12))
    .marks('skin').tone('rings').tint('flower').shade('wine').fade('petal').push(live(({ up }) => -.3 * fear(up)))
    .emit(stalk, pair([.06, .36, .36], 14))

  // Three legs on each side. Only their directions differ.
  const six = (x, y, z, gap) => [0, 1, 2, 5, 4, 3].map(i => [i < 3 ? x : -x, y, z - gap * (i % 3)])
  const legs = limbs({ hips: six(.17, .24, .2, .19), feet: six(.52, .02, .42, .38), bones: [.3, .42], reach: .14, lift: .1, seconds: .18 })
  const upper = part('leg').shape(tube([[0, 0, 0], [0, .15, .02], [0, .3, 0]], u => .045 - .015 * u).sides(7))
    .marks('skin').tone('strokes').tint('flower').shade('wine')
  const lower = part('shin').shape(tube([[0, 0, 0], [0, .2, -.02], [0, .42, 0]], u => .032 - .024 * u).sides(6))
    .marks('skin').tone('strokes').tint('petal').fade('ink').shade('wine')
  const body = part('body').lift(live(({ up }) => -.227 * tuck * fear(up))).emit(houses[home])
  return part('lodger').act(legs.step).keep(onLand(), legs.hold).size(size).emit(body).emit(neck).emit(legs.leg(upper, lower).size(live(({ up }) => 1 - tuck * fear(up))), legs.all)
})
// #endregion

// #region delver
// It digs, and only its front ever comes up. It holds a crown of feathers into the wind and catches what flies by.
// At a step it is gone at once, and it comes up slowly. Some are braver than others. The pointer frightens it too.
export const delver = asks('kit.delver', { height: 1.1, within: 4 }, ({ height, within }) => {
  const feel = ({ self, near, pointer, dt, i }) => {
    const step = near('traveler', within)[0]?.far ?? within
    const hand = Math.hypot(pointer.at.x - self.at.x, pointer.at.z - self.at.z)
    const brave = .12 + .3 * (i * .618 % 1)                    // the share of the way up in each second
    self.hidden = Math.max(0, Math.min(1, (self.hidden ?? 0) + dt * (Math.min(step, hand) < within * .8 ? 6 : -brave)))
  }
  const neck = seed => {
    const r = random('delver' + seed)
    return tube([[0, -height, 0], [r(-.05, .05), 0, 0], [r(-.1, .1), height * .5, -.1], [r(-.06, .06), height * .92, .02],
      [0, height * 1.02, .2], [0, height * .96, .34]], u => .085 - .03 * u + .05 * Math.max(0, u - .8))
      .ridges(3, .05, 20).sides(12).steps(40)
  }
  const plume = part('plume').shape(blade({ length: .46, width: .11, curl: .9, belly: .55 }))
    .marks('veil').tint('flower').fade('light').shade('red').sway(1).tilt(({ i }) => 40 + 22 * (i % 2))
  return part('delver').act(feel).size(({ rng }) => rng(.7, 1.25))
    .emit(part('mound').shape(turned([[.52, -.06], [.4, .06], [.2, .16], [.13, .13], [.1, -.05]]).rough(.3, .12).sides(26))
      .marks('stone').tint('wood').shade('stain'))
    .emit(part('neck').shape(variety(4, neck)).marks('agate').grain(.5).tint('stone').fade('petal').shade('stain')
      .lift(live(({ up }) => -1.2 * height * (up.self?.hidden ?? 0) ** 2)).roll(live(({ t, up }) => 5 * Math.sin(.8 * t + 1.3 * up.i)))
      .emit(plume, tip(11)).emit(kit.eye({ size: .12 }), pair([.09, height * .96 + .06, .22], 30)))
})
// #endregion

// #region sailer
// It never swims. It lies on the water and holds a sail into the wind, a skin so thin that the evening shines through.
// A fleet of them moves as one, because there is only one wind.
export const sailer = asks('kit.sailer', { size: 1, level: 0 }, ({ size, level }) => {
  const sail = seed => sheet((u, v) => {                       // u goes up the sail, v along the hull
    const tall = (1.25 - .12 * seed) * Math.sin(Math.PI * Math.min(1, .1 + .95 * v)) ** .7 * (1 - .25 * v)
    const belly = .2 * Math.sin(2.4 * u) * Math.sin(Math.PI * v)
    return [belly, .05 + tall * u, 1.05 * (v - .5) * (1 - .25 * u) + .16 * u]
  }, { rows: 14, columns: 16 })
  // The sailer itself is a point on the ground of the lake. The raft floats above it, at the level of the water.
  const raft = part('raft').size(({ rng }) => size * rng(.6, 1.2))
    .lift(live(({ t, up }) => level - up.at.y + .03 * Math.sin(1.1 * t + up.i)))
    .roll(live(({ t, up }) => 5 * Math.sin(.7 * t + 1.7 * up.i)))
    .emit(part('hull').shape(turned([[0, -.1], [.38, -.08], [.6, .02], [.55, .07], [.3, .05], [0, .1]]).ridges(8, .04).sides(40))
      .size([.62, 1, 1]).marks('agate').grain(.6).tint('petal').fade('foam').shade('stain'))
    .emit(part('sail').shape(variety(3, sail)).marks('veil').grain(1.2).tint('flower').fade('light').shade('red').sway(.5))
    .emit(part('thread').shape(blade({ length: .5, width: .06, curl: 1.4 })).tint('petal').fade('flower').sway(1).tilt(104),
      ring(9, { radius: .34 }))
  return part('sailer').where(({ at }) => at.y < level - .1).emit(raft)       // on the water, and only there
})
// #endregion

// #region whirl
// A seed with one wing that has learned to fly upwards. It turns around itself, as a falling maple key does, and rides
// on warm air until it finds open ground. A flock of them sows the pasture.
export const whirl = asks('kit.whirl', { size: 1 }, ({ size }) => part('whirl').size(({ rng }) => size * rng(.7, 1.2))
  .emit(part('spin').turn(live(({ t, up }) => -430 * t - 77 * up.i)).tilt(9)
    .emit(part('seed').shape(orb({ size: .13, squash: .7, detail: 2 })).tint('stain').shade('dark').fade('straw').lift(-.03))
    .emit(part('spark').shape(orb({ size: .06, detail: 1 })).tint('flower').fade('light').glow(.9).lift(.05))
    .emit(part('wing').shape(blade({ length: .62, width: .21, curl: .35, belly: .66, fold: .06 }))
      .marks('leaf').tint('petal').fade('light').shade('flower').tilt(82))))
// #endregion

// #region ember
// A small animal that sits in the moss with its mouth closed. When the ground trembles it opens and lights up, because
// large feet stir up midges, and midges fly to a light. It glows on for a while. The pointer makes the ground tremble too.
// With the option light, a number or a lambda decides how bright it is, from 0 to 1, and it answers to nobody.
export const ember = asks('kit.ember', { size: 1, within: 3, glow: 5, light: null }, ({ size, within, glow, light }) => {
  const feel = told(({ self, near, pointer, dt }) => {
    const step = near('traveler', within)[0]?.far ?? within
    const hand = Math.hypot(pointer.at.x - self.at.x, pointer.at.z - self.at.z)
    const fresh = Math.min(1, 1.8 - 1.8 * Math.min(step, hand) / within)
    self.heat = Math.max(fresh, (self.heat ?? 0) * Math.exp(-dt / glow))       // new heat, or what is left of the old
  }, { within, glow })
  const asked = typeof light === 'number' ? told(() => light, { light }) : light
  const heat = light === null ? who => who.self?.heat ?? 0 : told(who => Math.min(1, Math.max(0, asked(who))), { asked })
  const arm = part('arm').shape(blade({ length: .3, width: .1, curl: 1.1 }).steps(3)).push(.12).tilt(40)
  const arms = part('arms').emit(arm, ring(9, { radius: 0 }))
  const whole = light === null ? part('ember').act(feel) : part('ember')
  return whole.size(({ rng }) => size * rng(.6, 1.2))
    .emit(part('cup').shape(turned([[.05, -.05], [.16, .02], [.21, .12], [.18, .17], [.12, .13], [0, .1]]).sides(14).steps(8))
      .marks('skin').tint('under').fade('moss').shade('deep'))
    .emit(part('bead').shape(orb({ size: .2, squash: .8, detail: 1 })).tint('flower').fade('light').lift(.06)
      .size(live(told(({ up }) => .5 + .7 * heat(up), { heat }))).glow(live(told(({ up }) => .1 + .9 * heat(up), { heat }))))
    .emit(part('crown').shape(melt(arms)).tint('under').fade('light').shade('deep').lift(.1)
      .size(live(told(({ up }) => [.3 + 1.4 * heat(up), 1, .3 + 1.4 * heat(up)], { heat }))).glow(live(told(({ up }) => heat(up), { heat }))))
})
// #endregion

// ---------------------------------------------------------------- remains and traces

// #region ribs
// What is left of a giant that lay down here. Its backbone stands on its ribs as a roof stands on pillars.
// In some gaps the skin has dried, as thin as paper, and the light comes through.
export const ribs = asks('kit.ribs', {
  length: 22, height: 7.5, width: 4.6, pairs: 9, skin: .5,
}, ({ length, height, width, pairs, skin }) => {
  const gap = length / (pairs - 1), z = i => (i - (pairs - 1) / 2) * gap
  const swell = i => .52 + .48 * Math.sin(Math.PI * (.1 + .78 * i / (pairs - 1)))           // the middle of the animal was the largest
  // The curve of a rib: from the backbone out, down, and in again. u runs from 0 at the top to 1 in the ground.
  const bow = u => { const a = .06 + 2.12 * u; return [width * Math.sin(a), height * (.3 + .7 * Math.cos(a))] }
  const bone = name => part(name).marks('mossy').tint('stone').shade('slate').fade('straw')

  const rib = seed => {
    const end = seed === 3 ? .46 : 1                           // one kind is broken
    return tube(u => [...bow(u * end), .5 * Math.sin(3 * u + seed)], u => [.44 - .22 * u * end, .2 - .07 * u * end])
      .rough(.14, .8).sides(12).steps(40)
  }
  const spike = bone('spike').shape(blade({ length: 1.7, width: .8, curl: -.5, belly: .3, fold: .5 })).lift(.6).tilt(-12)
  const knuckle = bone('knuckle').lift(height - .55).emit(spike)
    .shape(variety(3, k => stone({ width: 1.05, height: .95, depth: 1.6, cuts: 12, block: 3, seed: 20 + k })))
  const couple = part('pair').size(({ i }) => swell(i))
    .emit(bone('rib').shape(variety(4, rib)), points([[0, 0, 0], [0, 0, 180]])).emit(knuckle)

  // The skin between rib q and the next one, on one side. It hangs a little inwards, and its lower edge is torn.
  const dried = i => {
    const side = i % 2 ? 1 : -1, q = i >> 1
    return sheet((u, v) => {
      const k = mix(swell(q), swell(q + 1), v), [x, y] = bow(.03 + .8 * u), sag = Math.sin(Math.PI * v)
      return [side * k * x * (1 - .1 * sag), k * y * (1 - .02 * sag), z(q) + gap * v]
    }, { rows: 26, columns: 10, torn: .8 })
  }
  return part('ribs')
    .emit(couple, line(pairs, { length, along: 'z' }))
    .emit(part('skin').shape(({ i }) => dried(i)).where(({ rng }) => rng.chance(skin))
      .marks('veil').tint('flower').fade('straw').shade('red'), times(2 * pairs - 2))
})
// #endregion

// #region husk
// A cast skin, as long as a house. Nobody has seen the animal that leaves it, only that it has always split along the
// back and has always gone. The skin over its eyes stays as clear as glass.
export const husk = asks('kit.husk', { length: 14, wide: 1.7, open: 96 }, ({ length, wide, open }) => {
  const w = length / 2, side = i => i % 2 ? 1 : -1
  const spine = [[-w, .2, 2.4], [-w * .62, .75, .9], [-w * .1, 1.1, -.5], [w * .42, 1.25, -.2], [w * .8, 1.15, 1.2], [w, .95, 2.9]]
  const way = curve(spine)
  const girth = u => wide * (.12 + .88 * Math.sin(Math.PI * Math.min(.5, .5 * u / .55)) ** .9)
    * (1 + .05 * Math.cos(2 * Math.PI * 15 * u)) * (1 - 5 * Math.max(0, u - .86) ** 1.3)    // fifteen rings, and a narrow head
  const skin = name => part(name).marks('veil').grain(1.5).tint('straw').fade('petal').shade('stain')

  // The empty sleeves of its legs still stand on the ground, and the windows of its eyes still look ahead.
  const sleeve = skin('sleeve')
    .shape(tube([[-.2, .1, 0], [.34, .22, .06], [.72, .02, .1], [.86, -.52, .02], [1.05, -1, -.05]], u => .2 - .14 * u)
      .rough(.16, .25).sides(10).steps(26))
    .follow(({ i }) => { const u = .3 + .13 * (i >> 1), [x, y, z] = way(u); return [x, y - .1, z + side(i) * girth(u) * .9] })
    .turn(({ i, rng }) => side(i) * -90 + rng(-16, 16))
  const pane = part('window').shape(orb({ size: .46, squash: .8 })).marks('film').tint('foam').fade('sky').shade('water').glow(.12)
    .follow(({ i }) => {
      const k = i >> 1, u = .985 - .04 * k, [x, y, z] = way(u), [out, , up] = polar(62 - 10 * k, girth(u) * .96)
      return [x + side(i) * .62 * out, y + up - .15, z - side(i) * .72 * out]
    }).size(({ i }) => 1 - .22 * (i >> 1))

  // What has moved in.
  const inside = (u, deep) => { const [x, y, z] = way(u); return [x, y - deep, z] }
  return part('husk')
    .emit(skin('shell').shape(gutter(spine, girth, { open, rough: .22, torn: .5, rows: 30, columns: 160 })))
    .emit(sleeve, times(10)).emit(pane, times(6))
    .emit(kit.treefern({ height: 1.3, fronds: 9, length: 2.2 }).follow(inside(.45, .95)))
    .emit(kit.fiddlehead({ height: 1.3 }).follow(({ i }) => inside(.2 + .08 * i, .9)), times(8))
    .emit(kit.moss().follow(({ i, rng }) => { const [x, , z] = way(.12 + .03 * i); return [x + rng(-.3, .3), .05, z + rng(-1.5, 1.5)] }), times(26))
})
// #endregion

// #region nest
// A heap of cut grass that rots and keeps the eggs warm. The mother comes back in the evening and turns it over.
export const nest = asks('kit.nest', { eggs: 5, size: 1 }, ({ eggs, size }) => {
  const shell = name => part(name).marks('agate').grain(.35).tint('foam').fade('petal').shade('slate')
  const stalk = part('stalk')
    .shape(variety(5, k => tube([[0, 0, 0], [.03 * k, .3, .06], [0, .62 + .08 * k, .02 + .05 * k]], u => .017 - .009 * u).sides(4).steps(5)))
    .tint(pick('straw', 'stain', 'straw', 'turf')).shade('stain').tilt(({ rng }) => rng(70, 96))
  const heap = part('heap')
    .shape(turned([[1.9, -.15], [1.55, .2], [1.1, .52], [.82, .6], [.6, .42], [.3, .28], [0, .25]]).rough(.16, .35).sides(48).steps(28))
    .marks('bark').grain(2).tint(blend('straw', 'stain', .45)).shade('dark')
    .emit(stalk, over('heap', 420, { face: 'any' }))
  const egg = shell('egg')
    .shape(turned([[0, 0], [.2, .04], [.31, .22], [.29, .46], [.17, .68], [0, .76]]).sides(28))
    .lift(.3).tilt(({ rng }) => rng(8, 34)).size(({ rng }) => rng(.9, 1.15))
  const shard = shell('shard')                                 // somebody has already hatched
    .shape(turned([[0, 0], [.17, .04], [.28, .18], [.27, .26], [.24, .2], [.12, .06], [0, .03]], { smooth: false }).ridges(5, .14).sides(28))
    .tilt(({ i }) => 58 + 40 * i).lift(.08)
  return part('nest').size(size).emit(heap).emit(egg, ring(eggs, { radius: .36 })).emit(shard, points([[1.95, 1, 40], [2.3, .3, 160]]))
})
// #endregion

// #region print
// The print of a large foot. For one summer it is a pond, and somebody lives in it.
export const print = asks('kit.print', { size: 1, toes: 5 }, ({ size, toes }) => {
  const footed = profile => turned(profile).ridges(toes, .15).sides(80)
  const tadpole = part('tadpole').shape(tube([[0, .03, .07], [0, .035, 0], [.012, .03, -.09], [-.01, .028, -.17]], u => .038 - .034 * u).sides(7))
    .tint('ink').shade('dark').push(({ rng }) => rng(.12, .42))
    .turn(live(({ t, i }) => 77 * i - 26 * t * (i % 2 ? 1 : -1) + 14 * Math.sin(2 * t + i)))
  return part('print').size(size)
    .emit(part('rim').shape(footed([[1.12, -.1], [.98, .03], [.84, .07], [.74, .02], [.66, -.1]]).rough(.14, .3))
      .marks('mossy').tint(blend('stain', 'turf', .35)).shade('under'))
    .emit(part('pool').shape(footed([[.8, 0], [.4, .01], [0, .012]])).marks('film').tint('water').fade('sky').shade('deep').lift(.01))
    .emit(tadpole, ring(6, { radius: 0 }))
    .emit(kit.seedling().size(({ rng }) => rng(.5, .9)), ring(9, { radius: 1.06 }).jitter(.14))
})
// #endregion

// #region camp
// Two poles, a blanket, and a fire. A camp is small on purpose: it is taken down in the morning.
export const camp = asks('kit.camp', { flags: 7 }, ({ flags }) => {
  const ridge = [[0, 1.72, -1.5], [0, 1.72, 1.35]], far = [2.6, 1.86, 2.35]
  const woven = name => part(name).marks('agate').shade('wine')
  const blanket = woven('blanket').grain(.22).tint('flower').fade('straw')
    .shape(({ i }) => { const x = i ? -1.35 : 1.35; return cloth([...ridge, [x, .1, 1.65], [x, .1, -1.7]], { sag: .16, rows: 16, columns: 14 }) })
  const pole = part('pole').shape(tube([[0, -.1, 0], [.03, .9, 0], [0, 1.85, 0]], .03).sides(6)).marks('bark').tint('wood').shade('stain')
  const stays = [rope(ridge[1], [0, .02, 2.6]), rope(ridge[0], [0, .02, -2.7]), rope(ridge[1], far, { sag: .24 }), rope(far, [3.5, .02, 2.7])]
  // The flags hang on the third rope: u runs along it, and the rope sags.
  const flag = part('flag').shape(blade({ length: .3, width: .17, curl: .3, belly: .2 })).marks('leaf')
    .tint(pick('petal', 'mint', 'straw', 'foam')).sway(1.5).tilt(180)
    .follow(({ i, n }) => { const u = (i + 1) / (n + 1); return [2.6 * u, 1.72 + .14 * u - .96 * u * (1 - u), 1.35 + u] })

  const flame = part('flame').shape(blade({ length: .62, width: .24, curl: .3, belly: .3, fold: .1 }))
    .tint('flower').fade('light').glow(1).lift(.08).tilt(({ i }) => 6 + 5 * i)
    .size(live(({ t, i }) => [.8, .8 + .3 * Math.sin(9 * t + 2 * i) + .15 * Math.sin(23 * t + i), .8]))
  const fire = part('fire')
    .emit(kit.boulder({ size: .24 }).size(({ rng }) => rng(.8, 1.1)), ring(8, { radius: .42 }))
    .emit(part('log').shape(tube([[0, .02, .36], [0, .3, 0]], .045).sides(6)).marks('bark').tint('dark').shade('ink'), ring(5, { radius: .02 }))
    .emit(part('coals').shape(orb({ size: .46, squash: .3, bumps: .3, detail: 2 })).tint('red').fade('flower').glow(.9))
    .emit(flame, ring(5, { radius: .07 }))
  const pot = part('pot').shape(turned([[0, .02], [.18, .04], [.24, .18], [.19, .33], [.22, .37], [.19, .36], [.15, .2], [0, .12]]).sides(24))
    .marks('metal').tint('slate').shade('ridge')

  return part('camp')
    .emit(blanket, times(2)).emit(pole, points([[0, -1.5], [0, 1.35], [2.6, 2.35]]))
    .emit(part('stay').shape(({ i }) => stays[i]).tint('straw').shade('stain'), times(4)).emit(flag, times(flags))
    .emit(woven('mat').grain(.5).tint('mint').shape(stone({ width: 1.5, height: .1, depth: 3.6, cuts: 0, block: 8 })).push(-.1))
    .emit(woven('roll').grain(.3).tint('petal').fade('straw').shape(tube([[-.5, .2, -1.1], [.5, .2, -1.1]], .19)))
    .emit(fire, points([[.9, 3.1]])).emit(pot, points([[1.5, 2.75]]))
})
// #endregion

// #region offering
// A flat stone, a cup with a light in it, and a ring of plaited grass. Somebody was thankful here, or afraid.
export const offering = asks('kit.offering', { size: 1 }, ({ size }) => {
  const flame = part('flame').shape(turned([[0, 0], [.045, .05], [.03, .13], [0, .22]]).sides(9)).tint('flower').fade('light').glow(1)
    .lift(.1).size(live(({ t }) => [1, 1 + .2 * Math.sin(11 * t) + .1 * Math.sin(27 * t), 1]))
  const cup = part('cup').shape(turned([[.05, 0], [.11, .02], [.15, .1], [.13, .17], [.11, .16], [.12, .1], [.05, .05], [0, .05]]).sides(22))
    .marks('agate').grain(.8).tint('petal').shade('stain').lift(.27).emit(flame)
  const ribbon = part('ribbon').shape(blade({ length: .55, width: .06, curl: .5, belly: .5 })).tint('flower').fade('petal').shade('wine')
    .sway(2).follow(({ i }) => [.05 - .1 * i, 1.14, .08]).tilt(176)
  const stick = part('stick').shape(tube([[0, -.2, 0], [.03, .8, 0], [0, 1.5, .02], [.1, 1.66, .02]], u => .028 - .01 * u).sides(6))
    .marks('bark').tint('wood').shade('stain').emit(ribbon, times(2))
    .emit(part('wreath').shape(hoop({ radius: .24, thick: .042 }).ridges(3, .28, 34).sides(10).steps(60)).tint('straw').shade('stain').follow([0, 1.36, .06]))
  return part('offering').size(size)
    .emit(part('table').shape(stone({ width: 1.5, height: .34, depth: 1.05, cuts: 9, block: 3.4, seed: 12 })).marks('stone').tint('stone'))
    .emit(cup, points([[-.12, .14]])).emit(stick, points([[.44, -.22, -20]]))
    .emit(kit.cairn({ stones: 4, size: .5 }).edit('seedlight', s => s.where(() => false)), points([[.86, .34]]))
    .emit(kit.toadstool().size(.35), points([[-.8, .3], [-.92, .05], [-.7, -.35]]))
})
// #endregion

// ---------------------------------------------------------------- old machines

// #region pacer
// It measured the land by walking over it. One day it stopped in the middle of a step, and it has stood there since.
// Whoever passes puts a stone under the raised foot, so that it can rest one day. The pile is nearly high enough.
export const pacer = asks('kit.pacer', { size: 1, stones: 7 }, ({ size, stones }) => {
  const iron = name => part(name).marks('metal').tint(blend('stone', 'slate', .5)).shade('ridge').fade('stone')
  // Two legs stand, and the third is in the air.
  const hips = [[.8, 4, .2], [-.7, 4, -.5], [-.1, 4, .9]]
  const knees = [[2.3, 4.7, .7], [-2, 4.6, -1.7], [-.5, 5.1, 2.5]]
  const feet = [[2.9, 0, 1.6], [-2.6, 0, -2.7], [-.75, 1.9, 4.2]]
  const beam = (a, b, wide) => tube([a, a.map((v, k) => (v + b[k]) / 2), b], wide).sides(8)

  const eye = part('eye').shape(turned([[0, 0], [.34, .02], [.42, .12], [.36, .2], [.2, .24], [0, .25]]).sides(28))
    .marks('opal').tint('water').shade('deep').fade('foam').follow([0, .08, 1.12]).tilt(84)
  const dish = iron('dish').shape(turned([[.02, 0], [.26, .06], [.4, .2], [.36, .19], [.2, .09], [0, .05]]).sides(20)).tilt(64)
  const drum = iron('drum').lift(4.1).tilt(7).roll(-5)
    .shape(turned([[0, -.85], [.55, -.8], [1.05, -.45], [1.22, .05], [1.18, .42], [.95, .55], [.92, .8], [.6, 1], [0, 1.08]]).sides(36))
    .emit(eye).emit(iron('rim').shape(hoop({ radius: .46, thick: .085 })).follow([0, .08, 1.16]))
    .emit(iron('mast').shape(tube([[.3, .9, -.3], [.35, 1.7, -.35], [.5, 2.4, -.5]], .05).sides(6)).emit(dish, tip()))
    .emit(kit.moss(), over('drum', 16))
    .emit(kit.curtain({ length: [.5, 2] }), over('drum', 7, { face: 'down' }))
    .emit(kit.fiddlehead({ height: .8 }), over('drum', 4, { grow: 'up' }))

  return part('pacer').size(size).emit(drum)
    .emit(iron('thigh').shape(({ i }) => beam(hips[i], knees[i], .18)).emit(kit.moss({ size: .3 }), over('thigh', 5)), times(3))
    .emit(iron('shin').shape(({ i }) => beam(knees[i], feet[i], u => .17 - .06 * u)), times(3))
    .emit(iron('knee').shape(orb({ size: .62, squash: .9, detail: 2 })).follow(({ i }) => knees[i]).lift(-.28), times(3))
    .emit(iron('foot').shape(turned([[0, -.05], [.62, -.02], [.66, .08], [.4, .2], [.18, .34], [0, .36]]).ridges(3, .1).sides(30))
      .follow(({ i }) => feet[i]).tilt(({ i }) => i === 2 ? 14 : 0), times(3))
    .emit(kit.cairn({ stones, size: 1.35 }), points([[-.75, 4.25]]))
})
// #endregion

// #region beacon
// A lamp on a post, with a leaf of dark glass that still drinks the sun. Every six seconds it shines for a moment, and
// has done so since before the forest. Nobody is left who was meant to see it.
export const beacon = asks('kit.beacon', { height: 3, every: 6 }, ({ height, every }) => {
  const iron = name => part(name).marks('metal').tint('stone').shade('ridge').fade('stone')
  const flash = live(({ t }) => .04 + .96 * Math.max(0, Math.sin(Math.PI * Math.min(1, t % every / 1.5))) ** 2)
  const head = part('head').tilt(4)
    .emit(part('glass').shape(turned([[0, -.02], [.2, 0], [.3, .14], [.3, .3], [.2, .44], [0, .46]]).sides(22))
      .tint('flower').fade('light').shade('red').glow(flash))
    .emit(iron('collar').shape(turned([[.12, -.12], [.27, -.05], [.33, .06], [.24, .06], [0, 0]]).sides(20)))
    .emit(iron('cage').shape(hoop({ radius: .36, thick: .022 })).lift(.22), ring(3, { radius: 0, arc: 120 }))
    .emit(iron('needle').shape(tube([[0, .56, 0], [.02, .9, 0], [.1, 1.25, .03]], u => .022 - .012 * u).sides(5)))
    .emit(iron('vane').shape(rope([-.22, 1, 0], [.2, .98, .02], { sag: -.02, thick: .012 })))
  const leaf = part('leaf').marks('opal').tint('slate').fade('water').shade('ink')
    .shape(sheet((u, v) => [(v - .5) * .78 * (1 - .25 * u), .06 * Math.cos(5 * (v - .5)), .12 + 1.15 * u], { rows: 6, columns: 6, torn: .3 }))
    .lift(height * .8).turn(-60).tilt(-32)
  const post = iron('post').grain(1.4).shape(tube([[0, .4, 0], [.02, height * .5, 0], [0, height, 0]], u => .12 - .045 * u).sides(9))
    .emit(iron('ring').shape(turned([[.1, -.05], [.2, -.03], [.2, .03], [.1, .05]], { smooth: false }).sides(18))
      .lift(({ i }) => height * (.42 + .16 * i)), times(3))
    .emit(kit.vine({ length: [.5, 1.3] }), over('post', 4, { face: 'side' }))
    .emit(leaf).emit(head, tip())
  return part('beacon').tilt(({ rng }) => rng(3, 9)).emit(post)
    .emit(iron('foot').shape(turned([[.7, -.2], [.62, .1], [.4, .16], [.3, .52], [.22, .6], [0, .62]]).sides(6))
      .emit(kit.moss({ size: .34 }), over('foot', 9)))
    .emit(part('cable').shape(tube([[.2, .3, .1], [.7, .02, .5], [1.4, .05, .3], [2, -.2, .9]], .05).sides(7)).marks('bark').tint('ink').shade('dark'))
})
// #endregion

// #region dish
// It listened to the sky. Now it lies half in the ground and collects rain. Two of its three arms still hold their
// point, and at that point one can hear everything that is said in the whole meadow.
export const dish = asks('kit.dish', { size: 1, reeds: 40 }, ({ size, reeds }) => {
  const iron = name => part(name).marks('metal').tint(blend('stone', 'haze', .3)).shade('slate').fade('stone')
  const focus = [0, 4.1, 0]
  const arm = i => tube([[0, 1.32, 4.45], [0, 2.7, 2.3], i === 1 ? [.3, 2.3, 1.2] : [0, 4.1, .16]], .07).sides(7)      // arm 1 is broken
  const horn = iron('horn').shape(turned([[.1, -.3], [.34, -.34], [.3, -.12], [.16, .1], [.16, .42], [0, .46]]).sides(18))
    .follow(focus).emit(kit.moss({ size: .3 }), over('horn', 5))
  // The profile goes along the outer side to the rim and comes back along the inner side.
  const bowl = iron('bowl').grain(1.1).tilt(25).lift(-.75)
    .shape(turned([[0, -.05], [1.6, .08], [3.2, .56], [4.5, 1.3], [5.3, 1.98], [5.36, 2.1], [5.22, 2.08], [4.4, 1.44], [3.1, .72], [1.5, .22], [0, .1]]).sides(72).steps(50))
    .emit(iron('spar').shape(tube([[0, -.12, .6], [0, .1, 2.2], [0, .74, 3.9], [0, 1.8, 5.25]], u => [.09, .22 - .1 * u]).sides(8)), ring(12, { radius: 0 }))
    .emit(iron('arm').shape(({ i }) => arm(i)), ring(3, { radius: 0, from: 20 })).emit(horn)

  // The pond has a bank of its own, and everything that needs water has found it.
  const bank = part('bank').shape(turned([[3.9, -.25], [3.35, .28], [3, .47], [2.72, .44], [2.5, .2]]).rough(.14, .9).sides(60))
    .marks('mossy').tint('turf').shade('under').size([1, 1, .86])
  const water = part('water').shape(turned([[2.95, 0], [1.5, .01], [0, .012]]).sides(40)).size([1, 1, .82]).lift(.4)
    .marks('film').tint('water').fade('sky').shade('deep')
  const pond = part('pond').push(.75).emit(bank).emit(water)
    .emit(kit.reed({ height: 1.7 }).lift(.4), ring(reeds, { radius: 2.85, arc: 300, from: -100 }).jitter(.35))
    .emit(kit.lily().where(() => true).lift(.43).size(({ rng }) => rng(.35, .6)), scatter(8, { radius: 1.8, apart: .5 }))
    .emit(kit.moss().lift(.38), ring(22, { radius: 3.05 }).jitter(.4))
  return part('dish').size(size).emit(bowl).emit(pond).emit(kit.grass(), ring(26, { radius: 5 }).jitter(.5))
})
// #endregion

// #region hull
// Iron arches, a keel, and some of the plates. It flew, or it swam. From far away nobody can tell its arches from ribs.
export const hull = asks('kit.hull', {
  arches: 8, gap: 2.5, radius: 4.1, plates: .38,
}, ({ arches, gap, radius, plates }) => {
  const iron = name => part(name).marks('metal').tint('stone').shade('ridge').fade('stone')
  const size = j => .7 + .3 * Math.sin(Math.PI * (.18 + .66 * j / (arches - 1))), z = j => (j - (arches - 1) / 2) * gap
  // A point of the skin: 0 degrees is the top, and the lowest part lies in the ground.
  const at = (turn, k = 1) => { const [x, , y] = polar(turn, radius * k); return [1.06 * x, radius * .62 + y] }

  const loop = seed => tube(u => [...at(-128 + (seed === 2 ? 194 : 256) * u), 0], [.17, .3]).sides(8).steps(48)      // one kind is broken
  const arch = iron('arch').grain(2).shape(variety(3, loop)).size(({ i }) => [size(i), size(i), 1])
    .emit(kit.moss(), over('arch', 7))
    .emit(kit.curtain({ length: [.6, 2.6] }), over('arch', 3, { face: 'down', above: radius }))
  const stringer = i => tube(Array.from({ length: arches }, (_, j) => [...at(-112 + 32 * i, 1.03 * size(j)), z(j)]), .085).sides(6).steps(40)
  // The plates that are left. Each one covers 32 degrees between two arches.
  const plate = i => {
    const j = i % (arches - 1), turn = -128 + 32 * Math.floor(i / (arches - 1))
    return sheet((u, v) => [...at(turn + 32 * u, 1.05 * mix(size(j), size(j + 1), v)), z(j) + gap * v], { rows: 8, columns: 6, torn: .4 })
  }
  const plank = part('plank').shape(stone({ width: 1.9, height: .12, depth: .62, cuts: 0, block: 9 }))
    .marks('metal').tint('wood').shade('dark').roll(({ rng }) => rng(-5, 5)).lift(.12).where(({ rng }) => rng.chance(.8))
  const long = { length: gap * (arches - 1), along: 'z' }
  return part('hull')
    .emit(arch, line(arches, long)).emit(plank, line(3 * arches, long))
    .emit(iron('stringer').grain(3).shape(({ i }) => stringer(i)).where(({ i }) => i !== 4), times(8))
    .emit(iron('plate').grain(1.2).shape(({ i }) => plate(i)).where(({ rng }) => rng.chance(plates))
      .emit(kit.vine({ length: [.6, 2] }), over('plate', 2, { face: 'down', above: 2 })), times(8 * (arches - 1)))
})
// #endregion

// #region mast
// It carried voices over the hills. It broke in a storm that nobody remembers, and the vines have learned to climb its cables.
export const mast = asks('kit.mast', { height: 12, vines: 44 }, ({ height, vines }) => {
  const iron = name => part(name).marks('metal').grain(2.2).tint(blend('stone', 'flower', .16)).shade('ridge').fade('stone')
  const bar = (a, b, thick) => rope(a, b, { sag: 0, thick }).steps(3)
  // A beam of four rods and a zigzag between them, melted into one surface. It becomes narrower towards its end.
  const truss = (long, wide, end) => {
    const n = Math.round(long / wide), corner = (q, y) => polar(45 + 90 * q, .7 * wide * mix(1, end, y / long), y)
    const brace = i => { const q = i % 4, k = i >> 2, up = (q + k) % 2; return bar(corner(q + up, k * long / n), corner(q + 1 - up, (k + 1) * long / n), .032) }
    return melt(part('beam')
      .emit(part('rod').shape(({ i }) => bar(corner(i, 0), corner(i, long), .055)), times(4))
      .emit(part('brace').shape(({ i }) => brace(i)), times(4 * n)))
  }
  // The lower half stands. The upper half leans from the break down to where the top lies.
  const low = height * .55, top = [height * .76, .5, 1.6], [x, y, z] = [top[0], top[1] - low, top[2]], long = Math.hypot(x, y, z)
  const plate = iron('plate').shape(turned([[0, 0], [.9, .06], [1, .16], [.5, .22], [0, .24]]).sides(24))
    .lift(({ i }) => long - .35 - .62 * i).size(({ i }) => 1 - .2 * i)
  const fallen = iron('fallen').shape(truss(long, .92, .5)).lift(low - .1)
    .turn(Math.atan2(x, z) * 180 / Math.PI).tilt(Math.acos(y / long) * 180 / Math.PI)
    .emit(plate, times(3)).emit(kit.moss({ size: .3 }), over('fallen', 18))

  // Three cables still hold on to their blocks of stone. The fourth has let go.
  const ends = [[-6.5, 2.5], [-3.5, -6], [5.4, -4.6]]
  const taut = i => rope(i === 2 ? [x / 2, low + y / 2, .8] : [0, low, 0], [ends[i][0], 0, ends[i][1]], { sag: .7, thick: .045 })
  const loose = tube([[0, low, 0], [-.9, low * .6, 1.2], [-1.5, .5, 2.6], [-2.6, .06, 3.6], [-3.9, .05, 3.3], [-4.6, .05, 4.4]], .045).sides(6).steps(30)
  const cable = part('cable').shape(({ i }) => i < 3 ? taut(i) : loose).marks('bark').tint('ink').shade('dark')
    .emit(kit.vine({ length: [.5, 2.4] }), over('cable', vines / 4, { face: 'down', above: .7 }))
    .emit(kit.leaf({ length: .42, width: .2, curl: .8 }).tilt(({ rng }) => rng(40, 80)), climb(30, { from: .05, to: .9 }))
  return part('mast').emit(iron('stump').shape(truss(low, 1.5, .62))).emit(fallen).emit(cable, times(4))
    .emit(part('block').shape(stone({ width: 1.3, height: .8, depth: 1.1, cuts: 7, block: 5, soft: .05, seed: 31 })).marks('stone').tint('stone'),
      points([...ends, [.9, .9], [-.9, -.8]]))
    .emit(kit.nest({ eggs: 3, size: .52 }).lift(low + .05))
})
// #endregion

// #region capsule
// Something came down here, slowly, on a cloth. The door has been open ever since. Whoever was inside went out, and
// somebody else moved in.
export const capsule = asks('kit.capsule', { size: 1, lean: 14 }, ({ size, lean }) => {
  const iron = name => part(name).marks('metal').tint(blend('stone', 'haze', .4)).shade('slate').fade('stone')
  const lid = profile => turned(profile).sides(26)
  const inside = part('inside').follow([0, 1.15, 1.56])
    .emit(part('dark').shape(lid([[0, 0], [.62, 0], [.62, .04], [0, .05]])).tint('dark').shade('ink').tilt(83))
    .emit(iron('rim').shape(hoop({ radius: .68, thick: .1 })).tilt(-8).push(.08))
    .emit(part('hearth').shape(orb({ size: .5, bumps: .2, detail: 2 })).tint('flower').fade('light').glow(.9).follow([.05, -.43, -.14]))
    .emit(part('egg').shape(orb({ size: .28, squash: 1.3, detail: 2 })).marks('agate').grain(.5).tint('foam').fade('petal').shade('slate')
      .follow(({ i }) => [-.34 + .3 * i, -.53, .06]), times(3))
  const body = iron('body').tilt(lean).lift(-.35)
    .shape(turned([[0, -.2], [1.15, -.05], [1.58, .45], [1.62, 1], [1.42, 1.7], [1.05, 2.35], [.66, 2.72], [.62, 2.9], [0, 2.95]]).sides(40).steps(44))
    .emit(inside)
    .emit(iron('door').shape(lid([[0, 0], [.6, .02], [.64, .09], [.4, .17], [0, .19]])).follow([-1.28, .95, 1.8]).turn(-52).tilt(84))
    .emit(part('pane').shape(orb({ size: .44, detail: 2 })).marks('opal').tint('water').fade('foam').shade('deep'), pair([1.24, 1.55, .55]))
    .emit(kit.moss({ size: .34 }), over('body', 20))
    .emit(kit.grass({ length: .5 }), over('body', 5, { grow: 'up', above: 1.6 }))

  // The cloth it hung from is caught in a dead tree.
  const snag = [3.9, 3.5, -1.8], silk = name => part(name).marks('veil').grain(.8).tint('flower').fade('petal').shade('red')
  const twig = part('twig').shape(tube([[0, 0, 0], [.1, .5, .1], [0, 1, .3]], u => .05 - .04 * u).sides(6)).marks('bark').tint('wood').shade('stain')
    .tilt(({ rng }) => rng(30, 70))
  const tree = part('tree').shape(tube([[3.7, -.3, -2], [3.85, 1.6, -1.7], [3.8, 3.2, -1.9], [4.3, 4.3, -2.3]], u => .16 - .1 * u).rough(.2, .4).sides(10).steps(26))
    .marks('mossy').tint('wood').shade('stain').emit(twig, climb(8, { from: .4, to: 1 }))
  const cords = [[3.2, 2.7, -1.2], [2, .6, .2], [-1.8, .3, -2.6]]
  // Small feet have walked away from the door, a long time ago.
  const track = part('track').shape(turned([[.085, 0], [.06, .012], [0, .014]]).sides(14)).size([.8, 1, 1.5]).tint('under').shade('deep')
  const walk = Array.from({ length: 14 }, (_, k) => [.5 * Math.sin(.45 * k) + (k % 2 ? .11 : -.11), 2.5 + .42 * k, 12 * Math.cos(.45 * k)])
  return part('capsule').size(size).emit(body).emit(tree).emit(track, points(walk))
    .emit(silk('cloth').shape(cloth([snag, [.3, 3.1, -.3], [-2.4, .1, -3.4], [2.6, .05, -4.9]], { sag: .5, folds: .5, torn: .6, rows: 26, columns: 26 })))
    .emit(silk('rag').shape(cloth([snag, [3.2, 2.7, -1.2], [2.4, .12, .9], [5, .08, .3]], { sag: .3, folds: .4, torn: .8, rows: 20, columns: 18 })))
    .emit(part('cord').shape(({ i }) => rope([0, 2.9, 0], cords[i], { sag: .3, thick: .022 })).tint('straw').shade('stain'), times(3))
})
// #endregion

// #region pipes
// They led something from somewhere to somewhere else. One of them is broken, and corals grow where it still drips.
export const pipes = asks('kit.pipes', { length: 14, corals: 18 }, ({ length, corals }) => {
  const iron = name => part(name).marks('metal').grain(1.5).tint(blend('stone', 'wood', .35)).shade('ridge').fade('stone')
  const w = length / 2, sag = x => .58 + .1 * Math.sin(.7 * x)
  const run = (from, to, z) => tube(Array.from({ length: 7 }, (_, q) => {
    const x = mix(from, to, q / 6)
    return [x, sag(x), z + .15 * Math.sin(.5 * x)]
  }), .36).sides(18).steps(40).hollow()
  const runs = [run(.02 * w, -w, .62), run(.2 * w, w, .75), run(-w, w, -.42)]           // the first two were one pipe

  const mouth = part('mouth').shape(variety(4, k => tube([[0, -.1, 0], [.03 * k, .24 + .05 * k, 0], [0, .52 + .1 * k, .05]], u => .07 + .05 * u).sides(12).hollow()))
    .marks('skin').tone('strokes').tint('flower').fade('petal').shade('wine')
    .tilt(({ i }) => i && 16 + 5 * (i % 3)).size(({ i, rng }) => (i ? .55 : 1) * rng(.8, 1.2))
  const sponge = part('sponge').emit(mouth, ring(6, { radius: .12 }))
  const brain = part('brain').shape(variety(3, seed => orb({ size: .62, squash: .72, bumps: .26, seed })))
    .marks('agate').grain(.45).tint('petal').fade('foam').shade('red').size(({ rng }) => rng(.5, 1.2))
  const coral = pick(sponge, brain, sponge, kit.ember({ size: 1.5 }))
  const clamp = iron('clamp').lift(.58).shape(tube(u => { const [y, , z] = polar(-74 + 328 * u, .5); return [0, y, z] }, [.16, .07]).sides(6).steps(24))
  return part('pipes')
    .emit(iron('pipe').shape(({ i }) => runs[i])
      .emit(coral, over('pipe', corals / 3, { grow: 'up' }))
      .emit(kit.fungus().size(({ rng }) => rng(.2, .45)), over('pipe', 5, { face: 'side' }))
      .emit(kit.moss({ size: .3 }), over('pipe', 9)), times(3))
    .emit(clamp, points([[-.8 * w, -.42], [-.4 * w, -.42], [0, -.42], [.4 * w, -.42], [.8 * w, -.42], [-.7 * w, .6], [-.28 * w, .66], [.62 * w, .8]]))
    .emit(part('drip').shape(orb({ size: .1, squash: 1.5, detail: 1 })).tint('mint').fade('foam').glow(.3).follow([.02 * w + .12, .36, .64])
      .lift(live(({ t, i }) => -.36 * ((.8 * t + .5 * i) % 1) ** 2)), times(2))
    .emit(sponge.size(1.3), points([[.05 * w, 1.1], [.13 * w, .2], [.16 * w, 1.3]]))
})
// #endregion
