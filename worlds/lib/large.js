// Large things that only this world has: the wreck over the first dune, and whatever else is seen from half of the map away.
// Each of them is a part that cast() can pour into one surface. They are made for their place, so some of them ask how high the ground is.
import { part, asks, random, aloft, over } from './core.js'
import { tube, orb } from './shapes.js'
import { sheet, polar } from './forms.js'
import * as kit from './kit.js'
import { blend } from './palettes.js'
import { lerp, TAU } from './earth.js'

// #region wreck
// A hull that broke when the dune moved. Every ring of it stands in the sand where the sand is now, so the whole line of them goes over the crest and down into the water.
// It lies along z. arcs: what is left of a ring, as pairs of degrees, for those that are not whole. 0 is the top, and the feet stand at 141 on both sides.
// plates: [ring, degrees, how many degrees wide], from this ring to the next one. weed: [ring, degrees, meters], what hangs down. ground(z): the height of the sand.
export const wreck = asks('wreck', { rings: 8, gap: 5.6, radius: 9.2, thick: .44, arcs: {}, plates: [], weed: [], last: null, ground: () => 0, seed: 1 }, ({ rings, gap, radius, thick, arcs, plates, weed, last, ground, seed }) => {
  const iron = name => part(name).marks('metal').tint('ridge').shade('ink').fade('ridge').wear(.12), rng = random('wreck' + seed), z = j => (j - (rings - 1) / 2) * gap, end = last ?? rings - 1
  const list = Array.from({ length: rings }, (_, j) => ({ size: .76 + .24 * Math.sin(Math.PI * (.2 + .62 * j / (rings - 1))), low: ground(z(j)) - .4, lean: rng(-.05, .05), off: rng(-.5, .5) }))
  // A point of the skin.
  const at = (turn, j, k = 1) => { const { size, low, lean, off } = list[j], [x, , y] = polar(turn, radius * k * size), high = radius * .66 * size + y; return [1.04 * x + off, low + high, z(j) + lean * high] }
  const between = (turn, j, v, k = 1) => { const a = at(turn, j, k), b = at(turn, j + 1, k); return a.map((q, i) => lerp(q, b[i], v)) }
  const pieces = list.flatMap((_, j) => (arcs[j] ?? [[-141, 141]]).map(([from, to]) => tube(u => at(lerp(from, to, u), j), [thick * .62, thick]).sides(8).steps(Math.round(8 + Math.abs(to - from) / 7))))
  // The long rods reach to the last ring that is whole. Only the two lowest go on into the water.
  const rods = [-112, -80, -48, -16, 16, 48, 80, 112].filter((_, i) => i !== 4).map((turn, i) => { const from = i % 3 === 1 ? 1 : 0, to = Math.abs(turn) > 100 ? rings - 1 : end; return tube(Array.from({ length: to - from + 1 }, (_, j) => at(turn, j + from, 1.03)), thick * .26).sides(6).steps(5 * (to - from)) })
  const skins = plates.map(([j, turn, wide]) => sheet((u, v) => between(turn + wide * u, j, v, 1.05), { rows: 12, columns: 8, torn: .35 }))
  const none = n => aloft(Array.from({ length: n }, () => [0, 0, 0]))
  return part('wreck')
    .emit(iron('ring').grain(2).shape(({ i }) => pieces[i]).emit(kit.moss(), over('ring', 4)), none(pieces.length))
    .emit(iron('rod').grain(3).shape(({ i }) => rods[i]), none(rods.length)).emit(iron('plate').grain(1.2).shape(({ i }) => skins[i]), none(skins.length))
    .emit(({ i }) => kit.curtain({ length: [weed[i][2] * .6, weed[i][2]] }), aloft(weed.map(([j, turn]) => at(turn, j, .96))))
})
// #endregion

// #region rootgate
// A tree that once grew on another one. That one is gone, so it stands on its roots now, and a way leads through below it, along z.
// wide: how far apart the feet of its two main pairs of roots stand. high: where the roots leave the trunk.
export const rootgate = asks('rootgate', { wide: 9.4, high: 7.4, tall: 33, seed: 1 }, ({ wide, high, tall, seed }) => {
  const rng = random('rootgate' + seed), w = wide / 2, bent = (y, k = 1) => [k * 1.6 * Math.sin((y - high) / (tall - high) * 2.3), y, -k * 1.1 * Math.sin((y - high) / (tall - high) * 3)]
  // Each root: on which side, how far out its foot stands, how far in front, and how thick it is.
  const legs = [[-1, 1, 2.3, 1.2], [-1, .96, -2.5, 1.05], [1, 1, 2.6, 1.12], [1, 1.04, -2.3, 1.2], [-1, 1.62, .6, .95], [1, 1.7, -.4, .98], [-1, 1.42, 5.2, .68], [1, 1.46, -5.4, .7], [1, 1.5, 4.9, .6], [-1, 1.55, -5, .6], [-1, 2.25, 2.4, .56], [1, 2.3, 1.7, .58]]
  const leg = ([side, far, z, thick], i) => { const x = side * w * far, r = () => rng(-.35, .35); return tube([[side * .4, high + 4.6, z * .05], [side * 1.5, high + 1.9, z * .14], [side * (1.9 + .3 * w * far), high * .98 + r() * .5, z * .3 + r()], [x * .92 + r(), high * .6, z * .66 + r()], [x + r(), high * .2, z + r()], [x * 1.12, -.4, z * 1.2], [x * 1.4, -2.6, z * 1.6], [x * 1.75, -7, z * 2]], u => thick * (1.3 - .6 * Math.sin(Math.PI * Math.min(1, u * 1.05)) + .5 * Math.max(0, u - .7))).ridges(5, .12, 6 + i % 3).rough(.14, 1.1).sides(12).steps(44) }
  // Thin ones have wound themselves around the thick ones.
  const vine = i => { const [side, far, z] = legs[i % 4], x = side * w * far, turns = rng(1.2, 2.1), from = rng(TAU); return tube(Array.from({ length: 15 }, (_, k) => { const u = k / 14, a = from + turns * TAU * u, r = 1.05 + .15 * rng(), y = lerp(high + .8, -.4, u), c = Math.sin(Math.PI * Math.min(1, .25 + .75 * u) / 2); return [lerp(side * 1.3, x, c) + r * Math.cos(a) * .9, y, lerp(z * .1, z, u) + r * Math.sin(a)] }), u => .26 - .1 * u).ridges(3, .1, 5).sides(7).steps(48) }
  const limbs = Array.from({ length: 8 }, (_, i) => { const y = lerp(tall * .56, tall * .93, (i * 5 % 8) / 7), a = 2.4 * i + 1, l = rng(7, 11.5) * (1.1 - .45 * y / tall), [x, , z] = bent(y); return { from: [x, y - .6, z], mid: [x + .5 * l * Math.sin(a - .15), y + rng(.4, 1.4), z + .5 * l * Math.cos(a - .15)], to: [x + l * Math.sin(a), y + rng(1.6, 3.2), z + l * Math.cos(a)], wide: rng(4.6, 6.6), a } })
  const wood = name => part(name).marks('mossy').tint(blend('wood', 'barkHi', .7)).shade('ink').fade('barkHi'), none = n => aloft(Array.from({ length: n }, () => [0, 0, 0]))
  const trunk = tube(Array.from({ length: 9 }, (_, i) => bent(lerp(high - .3, tall * .95, i / 8))), u => (2.75 * (1 - .74 * u ** .85) + .5 * Math.exp(-9 * u)) * Math.min(1, .25 + (u * 9) ** .5)).ridges(7, .13, 5).rough(.16, .8).sides(20).steps(48)
  return part('rootgate')
    .emit(wood('trunk').shape(trunk), none(1)).emit(wood('leg').shape(({ i }) => leg(legs[i], i)).emit(kit.moss(), over('leg', 5)), none(legs.length))
    .emit(wood('vine').tint('turf').shape(({ i }) => vine(i)), none(8)).emit(wood('limb').shape(({ i }) => tube([limbs[i].from, limbs[i].mid, limbs[i].to], u => .72 - .5 * u).sides(7).steps(12)), none(limbs.length))
    .emit(part('crown').shape(orb({ size: 1, squash: .4, bumps: .3, detail: 3 })).size(({ i }) => [limbs[i % 8].wide * (i > 7 ? .7 : 1), limbs[i % 8].wide * .82, limbs[i % 8].wide * (i > 7 ? .8 : 1)]).marks('crown').grain(1.9).tint('under').shade('deep').fade('turf').turn(({ i }) => 50 * i), aloft([...limbs.map(l => l.to), ...limbs.map(l => l.mid.map((v, k) => v + [1.2, 1.4, -1][k]))]))
    .emit(kit.curtain({ length: [2.5, 6] }), aloft(limbs.flatMap(l => [l.to, l.mid]).map(([x, y, z]) => [x * .92, y - .7, z * .92])))
    .emit(kit.curtain({ length: [1, 3.2] }), aloft([[-w * .62, high * .82, 1.2], [w * .64, high * .8, 1.3], [-w * .5, high * .9, -.6], [w * .85, high * .62, -2.2], [-w * 1.5, high * .55, .8], [w * 1.6, high * .5, -.2]]))
    .emit(kit.shelf({ size: 1.1 }), aloft([[-w * .93, high * .3, 2.9, 40], [-w * .9, high * .42, 2.6, 60], [w * .95, high * .24, 3.4, -50], [w * .92, high * .36, 3.1, -30], [-w * .96, high * .2, 3.3, 20]]))
})
// #endregion
