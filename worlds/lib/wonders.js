// Wonders: landmarks that are ready to be put into a world. Chapter 8 shows each of them as a program.
// Every one has a name, a shape that can be told from far away, ground of its own, guests, and one slow change.
// Lines that end in //! carry the idea. The numbers in all other lines are measures, which were dragged until the picture was right.
import { part, asks, live, ring, points, scatter, over, climb, tip, line, variety, random, field, ease, mix, pick } from './core.js'
import { tube, turned, blade, orb, stone, curve } from './shapes.js'
import { times, pair, polar, sheet, cloth, rope, hoop } from './forms.js'
import { lathe, bars, weld, band } from './forge.js'
import { blend } from './palettes.js'
import { landmark, nave, stair, slowly, opening } from './places.js'
import { sitOn, graze } from './habits.js'
import * as kit from './kit.js'

// #region note
// A horn as high as a tower, and strings from it to the ground. Nobody knows who has tied them.
export const note = asks('wonders.note', { strings: 19 }, ({ strings }) => {
  const horn = curve([[8.6, -1.5, 0], [9.2, 5, 0], [7.2, 11.4, 0], [2, 15.2, 0], [-4.4, 14.6, 0], [-9, 10.4, 0], [-11, 5, 0]])
  const top = k => horn(0.24 + 0.7 * k)                    // where string k is tied to the horn //!
  const foot = k => [6.4 - 12 * k, 0, 0]                   // and where it reaches the ground //!
  const string = part('string').where(({ i }) => i !== 11)      // one is broken //!
    .shape(({ k }) => rope(foot(k), top(k), { sag: 0, thick: 0.045 })) //!
    .tint('light').shade('water').glow(slowly(0.1, 1, { late: ({ k }) => 0.6 * k }))
  const body = part('horn').marks('mossy').tint('stone').shade('ridge')
    .shape(tube(horn, u => 1.5 * (1 - u) ** 0.8 + 0.1).ridges(3, 0.06, 16).rough(0.08, 1.6).sides(24).steps(90))
  const peg = part('peg').shape(stone({ width: 0.6, height: 1.1, depth: 0.6 })).marks('stone').tint('stone')
    .follow(({ k }) => foot(k)).turn(({ rng }) => rng(360)).size(({ rng }) => rng(0.7, 1.4))
  const loose = part('loose').tint('light').sway(1)
    .shape(tube([top(11 / 18), [-0.6, 11, 0.4], [-0.2, 8.4, 0.2]], 0.045).sides(5))
  return landmark('The Long Note')
    .room(11, { soft: 9 })
    .emit(body).emit(string, times(strings)).emit(peg, times(strings)).emit(loose) //!
    .guests(kit.moss({ size: 0.9 }), over('horn', 40))
    .guests(kit.curtain({ length: [0.6, 2.4] }), over('horn', 12, { face: 'down', above: 7 }))
    .guests(kit.picker().act(sitOn('peg')), scatter(5, { radius: 8 }))
})
// #endregion

// #region village
// A wheel of some old machine. Two trees have grown around its axle and hold it, and people have hung their houses into it.
export const village = asks('wonders.village', { houses: 9 }, ({ houses }) => {
  const wide = 10, high = 13.6                             // the radius of the rim, and the height of the axle
  // A point on the wheel, at a distance of far from the axle. turn goes around it, and 0 is straight up.
  const onWheel = (turn, far, z = 0) => [far * Math.sin(turn * Math.PI / 180), far * Math.cos(turn * Math.PI / 180), z] //!
  // On both sides there are a broken ring and a smaller one. The spokes lean to the front and to the back in turn.
  const rings = [-1, 1].flatMap(z => [
    [band(wide, 0.26, { arc: 332, from: 14 }), { at: [0, 0, z], tilt: -90 }], [band(6, 0.11), { at: [0, 0, z], tilt: 90 }]])
  const spokes = Array.from({ length: 2 * houses - 1 }, (_, i) => 180 * (i + 1) / houses).flatMap((a, i) => [
    [onWheel(0, 0, i % 2 ? 1.5 : -1.5), onWheel(a, wide, i % 2 ? 1 : -1), 0.09],
    [onWheel(a, wide, -1), onWheel(a, wide, 1), 0.13]])
  const axle = lathe([[0, -2.6], [0.6, -2.6], [0.6, -1.6], [1.3, -1.4], [1.3, 1.4], [0.6, 1.6], [0.6, 2.6], [0, 2.6]])
  const rim = part('rim').marks('metal').tint(blend('stone', 'slate', 0.5)).shade('ridge').fade('stone')
    .shape(weld(...rings, bars(spokes), [axle, { tilt: 90 }]))
    .lift(high).roll(live(({ hour }) => -360 * hour)) //!
    .emit(kit.moss({ size: 0.8 }), over('rim', 40))
  // A house hangs from the rim. It goes around with it, and stays upright. One place is empty, where the rim is broken.
  const house = kit.gourd({ size: 1.1 }).edit('step', step => step.where(() => false)).where(({ i }) => i > 0)
    .follow(live(({ i, hour }) => { const [x, y] = onWheel(360 * (i / houses + hour), wide); return [x, high + y, 0] })) //!
    .lift(-3.7).turn(({ i }) => 34 * (i % 3) - 34)
    .emit(part('line').shape(rope([0, 2.7, 0], [0, 3.5, 0], { sag: 0, thick: 0.05 })).tint('ink'))
  // Three strands make a tree. They lean to the axle, close around it, and go on.
  // through() lists the points of strand i. s is -1, 0 or 1, and keeps the three apart.
  const feet = [[-8.6, 5.4], [-5.2, 7], [-3.4, 3.2]]
  const through = ([x, z], i, s) => [[x, -0.8, z], [0.76 * x - 1, 0.7, 0.6 * z + 1], [-4.2 + 0.4 * s, 5.4, 2.6 + 0.3 * i],
    [-2 + 0.5 * s, 10.6, 2.1], [0.3 + 0.7 * s, high + 0.4 * s, 2.2], [2 + 0.6 * s, high + 3.2, 1.9 + 0.5 * s],
    [2.6 + 2 * s, high + 6.2 - i, 2.4 + s]]
  const strand = part('strand').marks('mossy').tint(blend('wood', 'barkHi', 0.4)).shade('dark')
    .shape(({ i }) => tube(through(feet[i], i, i - 1), u => 0.86 - 0.66 * u + 0.5 * Math.exp(-14 * u))
      .ridges(4, 0.1, 6).rough(0.14, 0.9).sides(12).steps(60))
    .emit(kit.spray({ size: 2.4 }), climb(3, { from: 0.86 }))
  return landmark('The Turning Village')
    .room(9, { soft: 8 })
    .emit(rim).emit(house, times(houses)) //!
    .emit(part('tree').emit(strand, times(3)), points([[0, 0], [0, 0, 180]])) //!
    .guests(kit.lamp({ height: 2 }), points([[-2.6, 5, 60], [2.6, 8, -60]]))
})
// #endregion

// #region garden
// A float has lifted a piece of the meadow out of the ground. Somebody tied it down before it was gone.
export const garden = asks('wonders.garden', { n: 9 }, ({ n }) => {
  const high = hour => 5.4 + 4.4 * opening(hour)           // how high the garden hangs, in meters //!
  const float = part('float').marks('veil').grain(0.6).tint('petal').fade('light').shade('flower')
    .shape(turned([[1, -1.6], [2.2, -1.3], [4.6, 0.2], [6, 2.4], [5.7, 4.6], [4, 6.4], [1.9, 7.3], [0.8, 8.4], [0, 8.6]])
      .ridges(11, 0.09).sides(88).steps(40))
  const soil = part('soil').marks('mossy').tint('wood').shade('dark')
    .shape(turned([[0, -4], [0.9, -3], [2.2, -1.5], [3.5, -0.3], [3.7, 0.1], [1.8, 0.3], [0, 0.4]]).rough(0.18, 0.9).sides(40))
    .emit(kit.curtain({ length: [0.8, 3] }), over('soil', 24, { face: 'down' }))
    .emit(kit.grass({ length: 0.7 }), over('soil', 30, { grow: 'up' }))
    .emit(kit.canopy({ levels: 3, detail: 2 }).size(0.8), points([[-1.9, -0.6]]))
    .emit(kit.gourd({ size: 0.7 }).lift(0.2), points([[1.1, 0.8, 20]]))
  // Eleven rods carry the garden, and a ladder hangs down from it: two long sides, and fourteen steps.
  const rods = Array.from({ length: 11 }, (_, i) => [polar(33 * i, 3.5), polar(33 * i, 3.6, 5), 0.04])
  const sides = [-0.2, 0.2].map(x => [[x, 0.2, 3.7], [x, -5.4, 3.7]])
  const steps = Array.from({ length: 14 }, (_, i) => [[-0.2, -0.4 * i, 3.7], [0.2, -0.4 * i, 3.7]])
  const raft = part('raft').lift(live(({ hour }) => high(hour))) //!
    .emit(float.lift(5)).emit(soil).emit(part('stay').shape(bars(rods)).tint('ink'))
    .emit(part('ladder').shape(bars([...sides, ...steps], { thick: 0.03 })).tint('straw'))
  // The shape of a rope is one meter long. It begins 0.5 meters above the ground, goes 6.7 meters sideways, and as far up as the garden is.
  const cord = part('cord').shape(rope([0, 0, 0], [0, 1, 0], { sag: 0, thick: 0.07 })).tint('ink').marks('bark')
    .follow(({ i }) => polar(360 * i / n, 10.4, 0.5)).turn(({ i }) => 360 * i / n + 180)
    .tilt(live(({ hour }) => Math.atan2(6.7, high(hour) - 0.5) * 180 / Math.PI)) //!
    .size(live(({ hour }) => [1, Math.hypot(6.7, high(hour) - 0.5), 1])) //!
  return landmark('The Garden on Nine Ropes')
    .room(11.5, { soft: 5, raise: ({ far }) => ease(4.2, 5.8, far) - 1 })      // flat, with a hole where the garden was //!
    .emit(raft).emit(cord, times(n)) //!
    .emit(kit.boulder({ size: 1.6 }).size(({ rng }) => rng(0.8, 1.2)), ring(n, { radius: 10.6 }))
})
// #endregion

// #region ship
// A lake was here. When it went away, trees grew under the ship, and lifted it.
export const ship = asks('wonders.ship', { trees: 4 }, ({ trees }) => {
  const long = 10.6, high = 8.4                            // half the length of the hull, and the height of its keel
  const z = u => long * (2 * u - 1), ends = u => Math.abs(2 * u - 1)      // u runs from the stern to the bow
  const wide = u => 2.9 * Math.sin(Math.PI * u) ** 0.6
  const keel = u => high + 4 * ends(u) ** 3.2, edge = u => high + 3.2 + 4.4 * ends(u) ** 2.4
  const side = (u, v) => [wide(u) * Math.sin(Math.PI * (0.5 - v)), mix(keel(u), edge(u), ends(v) ** 2.3), z(u)] //!
  const floor = (u, v) => [0.96 * (2 * v - 1) * wide(u), edge(u) - 0.7, z(u)]
  const wood = name => part(name).marks('bark').grain(0.8).tint('wood').shade('stain')
  const pane = part('window').shape(lathe([[0, 0], [0.36, 0], [0.3, 0.08], [0, 0.1]])).tint('flower').fade('light').glow(1)
    .follow(({ i }) => [(i < 4 ? 1 : -1) * 2.6, high + 2, -4.2 + 2.6 * (i % 4)]).turn(({ i }) => i < 4 ? 90 : -90).tilt(76)
  const hull = wood('hull').shape(sheet(side, { rows: 40, columns: 24 })) //!
    .emit(wood('gunwale').tint('stain')
      .shape(({ i }) => tube(u => [(i ? 1 : -1) * wide(u), edge(u), z(u)], 0.17).sides(7).steps(46)), times(2))
    .emit(wood('deck').shape(sheet((u, v) => floor(0.06 + 0.88 * u, v), { rows: 20, columns: 4 }))).emit(pane, times(8))
  // The mast has come to life. Its leaves are the new sails.
  const leaf = part('sail').shape(blade({ length: 6, width: 4.4, curl: 0.9, belly: 0.45, fold: 0.25 }).steps(12)).marks('leaf')
    .tint('flower').fade('straw').shade('wine').turn(({ i }) => 90 + 180 * i).size(({ k }) => 1.05 - 0.5 * k)
    .tilt(slowly(14, 66, { late: ({ k }) => 0.25 * k }))
  const mast = wood('mast').tint('stain').emit(leaf, climb(5, { from: 0.45, to: 0.98, turn: 0 }))
    .shape(tube([[0, high + 0.6, 0], [0.2, high + 8, 0.2], [0, high + 16, 0.6]], u => 0.34 - 0.24 * u))
  // The anchor is still down.
  const anchor = part('anchor').marks('metal').tint('slate').shade('ridge').shape(weld(
    [band(0.26, 0.07), { at: [0, 2, 0], tilt: 90 }],
    bars([[[0, 1.8, 0], [0, -0.3, 0], 0.1], [[-0.5, 1.5, 0], [0.5, 1.5, 0], 0.07]]),
    tube([[-1, 0.6, 0], [-0.7, 0, 0], [0, -0.3, 0], [0.7, 0, 0], [1, 0.6, 0]], 0.1).sides(7)))
  const links = part('chain').marks('metal').tint('slate')
    .shape(rope([0.3, high + 4.6, long - 0.7], [3.2, 1.8, long + 3.4], { sag: 1.1, thick: 0.07 }))
  const trunk = part('trunk').marks('mossy').tint(blend('wood', 'barkHi', 0.5)).shade('dark')
    .shape(({ rng }) => tube([[rng(-1, 1), -0.8, -rng(0.6, 1.8)], [rng(-0.5, 0.5), 3, -rng(0.2, 1)], [0, high - 0.8, 0.9],
      [0, high + 2.6, -0.6], [rng(-0.6, 0.6), high + 4, -rng(1.4, 2.2)], [rng(-1.5, 1.5), high + rng(3.6, 5.2), -rng(2.8, 4)]],
      u => 0.66 - 0.46 * u + 0.5 * Math.exp(-16 * u)).ridges(5, 0.12, 6).rough(0.16, 0.8).sides(14).steps(50))
    .emit(kit.spray({ size: 2.6 }), climb(3, { from: 0.9 }))
  // It lies across, so that one meets it from the side.
  const grove = part('grove').turn(-90).emit(hull).emit(mast).emit(trunk, nave(trees, { wide: 5.4, gap: 3.4 })) //!
    .emit(anchor.tilt(24).roll(-14), points([[2.4, long + 3, 30]])).emit(links)
  return landmark('The Ship in the Trees').room(14, { soft: 8 }).emit(grove)
    .guests(kit.curtain({ length: [1, 4] }), over('hull', 24, { face: 'down' })) //!
    .guests(kit.moss({ size: 0.8 }), over('trunk', 60)) //!
})
// #endregion

// #region doors
// A shell stands on its mouth where the sea has gone. Every turn of it is a street.
export const doors = asks('wonders.doors', { n: 30 }, ({ n }) => {
  const turns = 8, wide = 5.4, high = 26                   // two measures of the formula. The shell becomes 10.4 meters wide and 22.8 high
  const size = u => 1.3 ** (-turns * u)                    // every turn is 1.3 times smaller than the one below //!
  // A point on the shell: u runs from the ground to the tip, and out is measured from the middle line of the tube.
  const onShell = (u, out = 0) => { //!
    const s = size(u) //!
    return polar(360 * turns * u, 0.52 * wide * s + out, high * (1 - s) + 0.3 * wide * s) //!
  } //!
  const shell = part('shell').marks('agate').grain(0.5).tint('stone').fade('petal').shade('wine')
    .shape(tube(u => onShell(1 - u), u => 0.56 * wide * size(1 - u)).ridges(9, 0.03).sides(26).steps(420).hollow()) //!
  const u = k => 0.05 + 0.66 * k                           // the doors are spread over two thirds of the way
  const door = part('door').shape(lathe([[0, 0], [0.34, 0], [0.3, 0.1], [0, 0.12]])).tint('flower').fade('light')
    .follow(({ k }) => onShell(u(k), 0.53 * wide * size(u(k)))).turn(({ k }) => 360 * turns * u(k)).tilt(90) //!
    .size(({ k }) => 1.6 - 1.1 * k).glow(slowly(0.1, 1, { late: ({ k }) => 0.3 * k }))
  // Sand that the wind has left at its foot.
  const drift = part('drift').tint('lawn').shade('under')
    .shape(turned([[5.6, -0.5], [4.2, 0.6], [2.6, 1.9], [1, 2.7], [0, 2.8]]).rough(0.2, 2.4).sides(40))
  return landmark('Thirty Doors')
    .room(8, { soft: 10 })
    .emit(part('tower').tilt(-3).roll(-5).lift(-0.5).emit(shell).emit(door, times(n)))
    .emit(drift, points([[-2.2, 0.4]]))
    .guests(kit.curtain({ length: [0.6, 2] }), over('shell', 26, { face: 'down', above: 3 }))
})
// #endregion

// #region flower
// A dry husk, as high as a house. Whoever waits for it sees it open. One of its leaves has fallen, and that is the way in.
export const flower = asks('wonders.flower', { leaves: 11 }, ({ leaves }) => {
  // One slice of a hollow ball that stands on the ground. far is the radius of the ball, and wide the share of its slice.
  const slice = (far, wide) => sheet((u, v) => { //!
    const a = Math.PI * (0.05 + 0.93 * u)                  // from the foot of the ball to its top //!
    return polar(360 / leaves * wide * (v - 0.5), far * Math.sin(a), 1.08 * far * (1 - Math.cos(a))) //!
  }, { rows: 18, columns: 8 }) //!
  const late = ({ i, n }) => 0.2 * Math.abs(i / n - 0.5)
  const seed = part('seed').shape(orb({ size: 0.8, squash: 1.2, detail: 2 })).tint('flower').fade('light').glow(0.9)
    .follow(({ i }) => {
      const a = Math.PI * (0.24 + 0.09 * i)
      return polar(i % 2 ? 7 : -7, 5.7 * Math.sin(a), 6.2 * (1 - Math.cos(a)))
    })
  const husk = part('husk').shape(slice(6.2, 0.97)).marks('bark').grain(0.6).tint('stone').shade('slate')
    .emit(part('flesh').shape(slice(6, 0.9)).marks('agate').grain(0.5).tint('red').shade('wine').fade('flower'))
    .emit(seed, times(7)).where(({ i }) => i > 0).tilt(slowly(0, 58, { late })) //!
  const inner = part('inner').shape(slice(4.6, 1.3)).marks('leaf').tint('flower').shade('wine').fade('petal')
    .where(({ i }) => i > 0 && i < leaves - 1).turn(180 / leaves).tilt(slowly(2, 34, { late })) //!
  const fallen = part('fallen').shape(blade({ length: 12.4, width: 2.8, curl: 0.12, fold: 0.06, belly: 0.4 }))
    .marks('bark').grain(0.6).tint('slate').shade('dark').push(1.4).lift(0.16).tilt(86)
  const stalk = part('stalk').shape(tube([[0, -0.5, 0], [0.2, 3, 0], [0, 6.4, 0.2]], u => 0.5 - 0.3 * u))
    .marks('skin').tint('petal').shade('wine').emit(kit.puff({ threads: 120 }).size(4), tip())
  return landmark('The Nine-Minute Flower')
    .room(8, { soft: 9 })
    .emit(husk, ring(leaves, { radius: 0.7 })).emit(inner, ring(leaves, { radius: 0.3 })).emit(fallen).emit(stalk) //!
})
// #endregion

// #region eye
// A tree that divides, goes around something that is no longer there, and closes again.
export const eye = asks('wonders.eye', { strands: 14 }, ({ strands }) => {
  const strand = ({ i, rng }) => {
    const s = i % 2 ? 1 : -1, d = rng(-1, 1)               // the side it is on, and how far it stands to the front //!
    const out = rng(4, 8), a = 90 * s + rng(-70, 70)       // how far its root goes, and in which direction
    return tube([polar(a, out, -0.6), polar(a, out / 2, 0.3), polar(a, 1.5, 2), [s, 4.4, 0.6 * d], //!
      [s * (3 + 0.5 * d), 8, 0.9 * d], [s * (3.9 + 0.6 * d), 11.6, d], [s * (2.6 + 0.5 * d), 15.6, 0.8 * d], //!
      [0.5 * s, 18.6, 0.4 * d], [-s * rng(0.3, 0.8), 21, 0.3 * d], [-s * rng(0.2, 1.4), rng(23, 26), 0.5 * d]], //!
      u => 0.16 + 0.56 * Math.sin(Math.PI * u ** 0.8) ** 0.9 * (1 - 0.3 * u))
      .ridges(4, 0.1, 6).rough(0.14, 0.8).sides(12).steps(80)
  }
  const tree = part('strand').shape(strand).marks('bark').tint('barkHi').shade('dark').tone('black')
    .size(slowly([0.5, 1, 1], [1.1, 1, 1])).emit(kit.spray({ size: 2.2 }), climb(3, { from: 0.83 }))
  return landmark('The Needle’s Eye')
    .room(8, { soft: 8 })
    .emit(tree, times(strands)) //!
    .emit(kit.lantern({ drop: [2.4, 2.5] }).size(2.6).tilt(180).lift(17.6))
    .guests(kit.moss({ size: 0.6 }), over('strand', 30))
})
// #endregion

// #region two
// Two that lay down here, one against the other. That was before the forest. They still breathe.
export const two = () => {
  const spine = curve([[15, -0.6, 1], [11.6, 1.6, 0.5], [8.6, 3.6, 0], [6.4, 6, 0], [5.4, 9.4, 0], [4.8, 12.6, 0], //!
    [3.4, 15, 0], [1.6, 15.8, 0]]) //!
  // By how many degrees does the spine lean at u?
  const lean = u => {
    const a = spine(u - 0.01), b = spine(u + 0.01)
    return Math.atan2(a[0] - b[0], b[1] - a[1]) * 180 / Math.PI
  }
  const bone = name => part(name).marks('mossy').tint('stone').shade('slate').fade('straw')
  const spike = bone('spike').shape(blade({ length: 1.5, width: 0.7, curl: -0.5, belly: 0.3, fold: 0.5 }))
    .push(-0.5).lift(0.3).tilt(-100)
  const knuckle = bone('knuckle').emit(spike)
    .shape(variety(3, seed => stone({ width: 1.1, height: 1, depth: 1.5, cuts: 12, block: 3, seed })))
    .follow(({ k }) => spine(0.06 + 0.84 * k)).turn(-90).tilt(({ k }) => lean(0.06 + 0.84 * k)) //!
    .size(({ k }) => 0.8 + 0.7 * Math.sin(Math.PI * (0.1 + 0.7 * k)) - 0.2 * k)
  const rib = bone('rib').follow(({ i }) => spine(0.12 + 0.045 * (i >> 1))).turn(({ i }) => 180 * (i % 2)) //!
    .size(({ i }) => 0.8 + 0.25 * Math.sin(0.6 * (i >> 1)))
    .shape(tube([[0, 0, 0], [0, 0.2, 1.8], [0, -1.6, 3.2], [0, -4.6, 2.8]], u => 0.26 - 0.16 * u).steps(24))
  const skull = bone('skull').follow(spine(0.97)).turn(-96).tilt(38)
    .shape(tube([[0, 0, -1.6], [0, 0.5, -0.4], [0, 0.2, 1.4], [0, -0.9, 3.2], [0, -1.7, 4.2]],
      u => [1.05 - 0.75 * u, 1 - 0.72 * u]).rough(0.05, 0.8).sides(18).steps(28))
    .emit(part('socket').shape(orb({ size: 0.8, squash: 0.8 })).tint('dark').shade('ink'), pair([0.8, 0.3, 0.3], 60))
    .emit(bone('horn').shape(tube([[0, 0, 0], [0.3, 1.5, -0.8], [0.2, 3, -2.4]], u => 0.28 - 0.22 * u)), pair([0.6, 0.6, -0.7]))
  // When the heart of one glows, the other one's is dark.
  const heart = part('heart').shape(orb({ size: 1.6, bumps: 0.2 })).tint('flower').fade('light').follow([10.4, 0.6, 0.4])
    .glow(slowly(0, 1, { late: ({ hand }) => hand > 0 ? 0 : 0.5 }))
  const body = part('body').emit(knuckle, times(19)).emit(rib, times(12)).emit(skull).emit(heart) //!
  return landmark('The Two')
    .room(15, { soft: 8 })
    .emit(body.turn(({ hand }) => hand > 0 ? 0 : 180).size(({ hand }) => hand > 0 ? 1 : 0.93), pair([0, 0, 0])) //!
    .guests(kit.curtain({ length: [0.8, 3.6] }), over('knuckle', 26, { face: 'down', above: 6 }))
    .guests(kit.moss({ size: 0.7 }), over('knuckle', 50))
    .guests(kit.offering(), points([[-0.9, 3.4, 10]]))
}
// #endregion

// #region choir
// Two rows of bowed heads in shallow water. They open one after the other, from the entrance to the end.
export const choir = asks('wonders.choir', { pairs: 8 }, ({ pairs }) => {
  const stalk = part('stalk').marks('agate').grain(0.5).tint('moss').shade('deep').fade('petal')
    .shape(tube([[0, -1.6, 0], [0, 4, -1], [0, 8.4, -0.8], [0, 10.6, 0.6], [0, 10.2, 2.2], [0, 8.8, 2.9]],
      u => 0.52 - 0.34 * u + 0.3 * Math.exp(-12 * u)).ridges(5, 0.1, 5).sides(14).steps(50))
  const late = ({ up }) => 0.45 * up.up.k                  // up is the head, and up.up the stalk //!
  const petal = part('petal').shape(blade({ length: 2.1, width: 1.3, curl: 0.9, belly: 0.6, fold: 0.2 }))
    .marks('leaf').tint('flower').shade('wine').fade('petal').tilt(slowly(-8, 46, { late })) //!
  const voice = part('voice').shape(orb({ size: 0.8, squash: 1.3, detail: 2 })).tint('light').lift(0.2)
    .glow(slowly(0.2, 1, { late }))
  const head = part('head').emit(petal, ring(7, { radius: 0.12 })).emit(voice)
  return landmark('The Choir')
    .room(20, { soft: 8 })
    .emit(stalk.emit(head, tip()), nave(pairs, { wide: 10.6, gap: 5.4, narrow: 0.3 })) //!
    .emit(kit.slate({ size: 2 }), line(20, { length: 44, along: 'z' }))
})
// #endregion

// #region down
// A way that goes down in a spiral. The steps are the land itself. Every night something comes up from the bottom.
export const down = asks('wonders.down', { lamps: 34 }, ({ lamps }) => {
  const rim = 13, step = 2.1                               // the radius of the pit, and the width of the way
  const fall = 2.3, rounds = 4.6                           // how far it falls in one round, and how often it goes around
  const raise = ({ far, turn }) => { //!
    const q = (rim - far) / step - turn / 360              // how many widths of the way lie outside of this point //!
    if (q < 0) return 0                                    // the land around the pit //!
    const round = Math.floor(q) + turn / 360               // how often the way has gone around when it comes here //!
    const wall = Math.max(0, 1 - (q % 1) / 0.12)           // 1 at the outer edge of the way, and 0 after an eighth of its width //!
    return -fall * Math.max(0, Math.min(rounds, round) - wall) //!
  } //!
  const riser = kit.medusa({ size: 1.1 }).size(({ rng }) => rng(0.6, 1.2))
    .follow(live(({ i, n, hour }) => {
      const k = (6 * hour + i / n) % 1                     // how much of its way up it has done
      return polar(220 * i + 300 * k, 2.6 - 1.4 * k, 26 * k - 9)
    }))
  const pool = part('pool').shape(turned([[3.6, 0], [2, 0.02], [0, 0.03]]).sides(40)).marks('film')
    .tint('water').fade('light').glow(0.6).lift(0.25 - fall * rounds)
  return landmark('The Way Down')
    .room(rim + 1.4, { soft: 3, raise }) //!
    .emit(kit.lamp({ height: 1.3 }).turn(180), stair(lamps, { radius: rim - 0.4, rise: 0, turns: rounds, narrow: 0.76 }))
    .emit(pool)
    .emit(kit.monolith({ height: 2.8 }), ring(15, { radius: rim + 1.7, arc: 316, from: 22 }))
    .emit(riser, times(13))
})
// #endregion
