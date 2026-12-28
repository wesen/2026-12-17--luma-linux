// Finds, first part: a door without a house, a ring of stones, a hand of iron, a scale, a nest, a voice, a cold camp, a swing. finds.js says where they stand, and found.js puts them there.
// A scene is written in its own measures: the middle is 0, 0, one comes from +z. Its parts are functions that get what findkit.js tells them (told).
//   still   everything that does not move. It is cast into one surface with at most `most` triangles, and simpler forms for far away
//   floor   patches of ground, which lie on the land (mats)
//   moves   what moves by itself. A rule in .act() can ask rests(context, meters), whether somebody has been standing still
//   lives   who lives there
//   around  what grows there: [plant, { from, to, apart, dense, size }]. In front of it, for a width of `wide`, nothing gets higher than a knee. open: more such windows, in degrees
//   solid   what one cannot walk through: [x, z, radius]. decks: floors above the ground. hill: the land is lifted here
//   heard   what one hears: [sound, { beat, every }, [x, y, z]]. wisps: what is in the air above it
//   views   cameras for its pictures: portrait, close, far. guest: where a visitor stands in the portrait. home: the region whose colors the picture has
import { part, points, tip, live, clamp, mix, ease } from './core.js'
import { shape, Sheet, tube, turned, blade, orb, curve } from './shapes.js'
import { times, rope } from './forms.js'
import { box, band, weld, lathe } from './forge.js'
import { blend } from './palettes.js'
import { cast } from './cast.js'
import * as voices from './voices.js'
import * as kit from './kit.js'
import { plants as P } from './regions/shared.js'
import { PALM, TAU, above, bars, block, bundle, cos, dark, front, hark, iron, mats, old, palm, rests, rock, sin, soft, spots, stub, wood } from './findkit.js'

export const oddities = {}
const scene = (key, made) => { oddities[key] = made }

// #region door
// A door with a small roof, and no house. In front of it the grass has never been touched. Behind it somebody has come out and gone in again so often that a path has formed. A pair of boots stands there: somebody is at home.
scene('door', { home: 'moor', heard: [[voices.struck({ size: .9, of: 'wood', hard: .12 }).far(20), { every: 9 }, [-.5, 1.2, .1]]], guest: [-1.7, 3.1, 150], solid: [[-.6, 0, .2], [0, -.05, .3], [.6, 0, .2]],
  still: ({ on, rng }) => {
    const post = x => tube([[x, -.4, 0], [x * 1.02, 1.1, .02], [x * .97, 2.35, 0]], u => .105 - .02 * u).sides(7).steps(5), plank = i => box({ width: .19, height: 2.02 - .035 * (i - 2) ** 2, depth: .05, edge: .015 })
    // The leaf hangs on the left post, and stands open to the front by thirty degrees.
    const leaf = part('leaf').follow([-.5, .06, .03]).turn(-33)
      .emit(part('plank').marks('bark').tint('flower').shade('red').fade('petal').shape(({ i }) => plank(i)).follow(({ i }) => [.1 + .2 * i, 0, 0]).lift(({ i }) => [0, .012, 0, .02, .006][i]), times(5))
      .emit(iron(part('hinge')).shape(({ i }) => bars([[[-.02, .42 + 1.05 * i, .04], [.86, .42 + 1.05 * i, .04], .028]], { sides: 5 })), times(2))
      .emit(part('knob').shape(orb({ size: .11, detail: 1 })).tint('sun').shade('stain').fade('light').follow(({ i }) => [.88, .98, i ? -.07 : .05]), times(2))
      .emit(part('pane').shape(turned([[0, 0], [.15, 0], [.16, .03], [0, .04]]).sides(14).steps(5)).marks('opal').tint('water').shade('deep').fade('foam').follow([.5, 1.52, .03]).tilt(90))
    const roof = part('roof').lift(2.36).emit(dark(part('board')).shape(({ i }) => box({ width: .92, height: .05, depth: .27, edge: .012 })).follow(({ i }) => { const s = i % 2 ? 1 : -1, k = i >> 1; return [s * .37, .2 - .012 * (k % 2), -.27 + .25 * k] }).roll(({ i, rng }) => (i % 2 ? -1 : 1) * 36 + rng(-2, 2)).turn(({ rng }) => rng(-2.5, 2.5)), times(6))
      .emit(wood(part('ridge')).shape(tube([[0, .5, -.46], [0, .52, 0], [0, .49, .5]], .05).sides(6).steps(3)))
      .emit(kit.moss({ size: .3, detail: 1 }), spots([-.42, .36, .1], [-.2, .5, -.25], [.5, .3, -.2]))
    return part('door').turn(rng(-3, 3)).emit(part('frame').tilt(-1.4).roll(1.2)
      .emit(wood(part('post')).shape(({ i }) => post(i ? .6 : -.6)), times(2)).emit(wood(part('lintel')).shape(tube([[-.86, 2.3, 0], [0, 2.37, .02], [.88, 2.29, 0]], .095).sides(7).steps(5))).emit(leaf).emit(roof)
      // From behind one looks into a warm room, and from the front into nothing.
      .emit(part('room').shape(box({ width: 1.02, height: 2.1, depth: .012, edge: .002 })).tint(blend('#ffb457', 'light', .3)).fade('light').shade('#ff9a4d').glow(1).follow([0, .06, -.06])).emit(part('nothing').shape(box({ width: 1.04, height: 2.14, depth: .012, edge: .002 })).tint('ink').shade('ink').tone('black').follow([0, .05, -.03]))
      // What one sees of the room: a lamp, a shelf with jars, a stool.
      .emit(part('inside').tint('#a8452f').shade('#7a2f2c').glow(.3).shape(weld(bars([[[.16, 2.1, 0], [.16, 1.72, 0], .012], [[-.42, 1.18, 0], [-.02, 1.18, 0], .022], [[.16, .06, 0], [.2, .5, 0], .02], [[.4, .06, 0], [.36, .5, 0], .02], [[.12, .5, 0], [.44, .5, 0], .03]], { sides: 4 }), ...[[-.34, .1], [-.2, .15], [-.08, .08]].map(([x, h]) => [box({ width: .09, height: h, depth: .02, edge: .008 }), { at: [x, 1.2, 0] }]), [turned([[.15, 0], [.05, .1], [0, .11]]).sides(8).steps(3), { at: [.16, 1.62, 0], size: [1, 1, .14] }])).follow([0, 0, -.075]))
      .emit(kit.hat({ ribbon: 'red' }).follow([.62, 1.62, -.12]).tilt(-78)))
      .emit(rock(part('step')).shape(block(1.25, .17, .55, 5, { block: 6, fine: 2 })), on([.02, -.52, 4, -.03]))
      .emit(dark(part('boot')).shape(({ i }) => tube([[0, .3, -.05], [0, .16, -.05], [0, .07, 0], [0, .055, .16]], u => .062 + .012 * u).sides(7).steps(7)).tint('red').shade('wine').follow(({ i }) => [.42 + .16 * i, .13, -.56]).turn(({ i }) => 172 + 21 * i), times(2))
      .emit(kit.cairn({ stones: 3, size: .45, detail: 1 }).edit('seedlight', p => p.where(() => false)), on([-1.02, -.75, 0]))
  },
  floor: ({ high, seed, way }) => mats([{ line: [[0, -.35], [.06, -1.4], [-.3, -2.8], [-1.1, -4.2], [-2.3, -5.4]], wide: u => mix(1.25, .3, u ** .8), tint: way }], high, seed),
  around: [
    [P.silver, { to: 6, apart: .6, dense: ({ far, path, patch }) => path > .8 ? (.3 + .7 * patch(2.5)) * soft(6, 2.5, far) : 0, size: ({ x, z }) => z > .2 && Math.abs(x) < 2.4 ? [.34, .5] : [.55, .85], turn: 90 }],
    [P.straw, { to: 6, apart: .5, dense: ({ path, far }) => path > .6 ? .75 * soft(6.2, 4, far) : 0 }],
    [P.heather, { from: .9, to: 5.5, apart: .55, dense: ({ path, patch }) => path > .8 ? .8 * patch(1.6) : 0, size: [.7, 1] }],
    [P.cushionPale, { from: 1.2, to: 6, apart: 1.7, dense: ({ path }) => path > 1.1 ? .5 : 0, size: [.45, .8] }],
  ],
  // How far a spot is from the path behind the door.
  facts: ({ x, z }) => ({ path: z > -.2 ? 9 : Math.abs(x - (-.02 * z * z - .05 * z * Math.min(1, -z / 9) - .02 * Math.max(0, -z - 1.5) ** 2 * 1.4)) }),
  views: { portrait: { from: [2.6, 1.75, 6], look: [.1, 1.3, -.4], lens: 42 }, close: { from: [-1.35, 1.6, -3.9], look: [.1, 1.05, 0], lens: 46 }, far: { from: [6, 2, 33], look: [0, 1.6, 0], lens: 22 } },
})
// #endregion

// #region ring
// Seven stones stand, each with a scarf, and the hole for the eighth has been dug. It lies on round logs, still two meters away, and behind it runs the furrow in which it has come. For every day somebody has put a pebble beside the furrow. Its scarf hangs ready on a stick.
const RING = 2.7, GAP = 24, LOAD = 4.4, placeAt = (turn, r) => [r * sin(turn), r * cos(turn)], pushing = t => { const p = t / 8 % 1; return soft(.02, .1, p) * soft(.52, .44, p) }, gone = t => { const n = Math.floor(t / 8), k = v => 1.15 * (1 - Math.exp(-.012 * v)); return mix(k(n), k(n + 1), soft(.06, .5, t / 8 % 1)) }          // of eight seconds it pushes for four
scene('ring', { home: 'moor', most: 2750, heard: [[voices.step({ on: 'gravel', size: 1.7 }).far(30), { beat: t => 5 * Math.floor(t / 8) + Math.min(4.99, t % 8 / .85) }, [...placeAt(GAP, LOAD), 0].map((v, i, l) => [l[0], .3, l[1]][i])]], open: 40, wide: 1.8, guest: [-1.9, 4.9, 120], solid: Array.from({ length: 7 }, (_, k) => [...placeAt(GAP + 45 * (k + 1), RING), .42]),
  still: ({ on, rng }) => {
    const sizes = Array.from({ length: 7 }, () => [rng(.68, .92), rng(1.75, 2.35), rng(.36, .5)]), seven = sizes.map((s, k) => block(...s, 300 + k, { block: 5, taper: .22, cuts: 12, fine: 2 })), turns = Array.from({ length: 7 }, (_, k) => GAP + 45 * (k + 1) + rng(-4, 4))
    // A scarf around something that is w wide and d deep, with a knot in front and two ends that hang down.
    const ends = weld([blade({ length: .52, width: .17, curl: .1, belly: .8 }).steps(3), { tilt: 176, roll: 11, at: [-.05, 0, 0] }], [blade({ length: .4, width: .16, curl: -.1, belly: .8 }).steps(3), { tilt: 172, roll: -14, at: [.05, 0, .01] }], [orb({ size: .17, detail: 0 }), { at: [0, -.09, 0] }]), scarf = (w, d) => weld(tube(Array.from({ length: 9 }, (_, i) => { const a = TAU * i / 8, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** -.25; return [w * s * k, -.05 * c, d * c * k] }), u => .075 + .012 * Math.sin(5 * TAU * u)).sides(4).steps(13), [ends, { at: [.06, -.05, d + .06] }])
    const scarfs = sizes.map(([w, h, d]) => scarf(.42 * w + .02, .42 * d + .03)), red = p => p.marks('bark').grain(2).tint('red').shade('wine').fade('flower')
    return part('ring').emit(old(part('stone')).shape(({ i }) => seven[i]).tilt(({ i }) => [3, -5, 2, 7, -3, 4, -2][i]).roll(({ i }) => [2, -3, 4, 0, -5, 2, 3][i]).emit(red(part('scarf')).shape(({ up }) => scarfs[up.i]).lift(({ up }) => .7 * sizes[up.i][1])), on(...turns.map(a => [...placeAt(a, RING), a, -.12])))
      .emit(rock(part('wedge')).shape(({ i }) => block(.26, .2, .22, 320 + i % 3)), on(...Array.from({ length: 9 }, (_, i) => { const a = GAP + 40 * i, [x, z] = placeAt(GAP, RING); return [x + .56 * sin(a), z + .5 * cos(a), a] })))
      .emit(part('day').shape(block(.13, .1, .12, 331)).marks('stone').tint('foam').shade('slate').size(({ rng }) => rng(.8, 1.25)), on(...Array.from({ length: 17 }, (_, i) => { const [x, z] = placeAt(GAP + 14 - 6 * i / 17, 4.3 + .15 * i); return [x, z, 50 * i] })))
      .emit(kit.ropecoil({ turns: 2, size: .8 }), on([...placeAt(GAP - 24, 4), 0]))
      .emit(wood(part('stick')).shape(tube([[0, -.2, 0], [.02, .6, 0], [-.03, 1.25, .02]], .035).sides(5).steps(3)).emit(red(part('scarf')).shape(scarf(.075, .07)).follow([-.02, 1.08, .01])), on([...placeAt(GAP + 17, RING + .55), GAP + 10]))
  },
  floor: ({ high, seed, way }) => mats([{ radius: 2.4, tint: 'moss', wild: .3 }, { at: placeAt(GAP, RING), radius: .55, tint: 'stain', wild: .1 }, { line: [4.2, 5, 5.9, 6.7].map((r, i) => placeAt(GAP + [0, 1, 4, 9][i], r)), wide: u => mix(1.05, .5, u), tint: way }], high, seed),
  // Every push brings it a little nearer, and less than the one before. It never arrives.
  moves: ({ on }) => part('work').emit(part('load').turn(GAP + 180).push(live(({ t }) => gone(t))).emit(old(part('stone')).shape(block(.84, 2.1, .46, 309, { block: 5, taper: .22, cuts: 12, fine: 2 })).follow([0, .47, -.86]).tilt(90))
    .emit(wood(part('log')).shape(tube([[-.62, .1, 0], [.62, .1, 0]], .1).sides(7).steps(2)), spots([0, 0, -.55, 3], [0, 0, .1, -4], [0, 0, .75, 5])), on(placeAt(GAP, LOAD))),
  lives: ({ on }) => { const resting = t => 1 - pushing(t); return part('worker').emit(part('goes').turn(GAP + 180).push(live(({ t }) => gone(t))).emit(stub({ size: 1.45, tint: 'flower', shade: 'red', scarf: 'mint', lean: ({ t }) => 34 * pushing(t) - 6 * resting(t), arms: ({ t, i }) => mix(i ? 24 : 24 + 128 * Math.max(0, Math.sin(3 * t)) * soft(.6, .66, t / 8 % 1) * soft(.86, .8, t / 8 % 1), 84, pushing(t)), look: ({ t }) => 58 * resting(t) * Math.sin(.8 * t), nod: ({ t }) => 24 * pushing(t), step: ({ t }) => pushing(t) }), spots([0, 0, -1.5])), on(placeAt(GAP, LOAD))) },
  around: [
    [P.straw, { from: 3, to: 6.5, apart: .6, dense: ({ far, furrow, patch }) => furrow > .8 ? (.3 + .5 * patch(2)) * soft(6.6, 4, far) : 0 }], [P.silver, { from: 3.6, to: 6.5, apart: .7, dense: ({ far, patch, furrow }) => furrow > 2.3 ? patch(3) * soft(6.6, 4.6, far) : 0, size: [.55, .85], turn: 90 }],
    [P.heather, { to: 6.5, apart: .55, dense: ({ far, patch, furrow }) => far < 2.3 ? .12 : furrow > .9 && far > 3.2 ? .8 * patch(2) : 0, size: [.45, .75] }], [P.cushionPale, { from: 2.2, to: 6.4, apart: 1.4, dense: ({ furrow }) => furrow > .9 ? .5 : 0, size: [.45, .85] }],
  ],
  facts: ({ x, z }) => ({ furrow: x * sin(GAP) + z * cos(GAP) < 1 ? 9 : Math.abs(x * cos(GAP + 2) - z * sin(GAP + 2)) }),
  views: { portrait: { from: [6.2, 1.9, 7.6], look: [.9, .65, 2.3], lens: 48 }, close: { from: [4.6, 1.2, 7.1], look: [2.2, .5, 5.2], lens: 44 }, far: { from: [8, 2.4, 32], look: [0, 1.4, 0], lens: 22 } },
})
// #endregion

// #region hand
// Somebody has built an arm, and it has reached for something until it stood still. A tree has used it as a stick to climb. Now the tree bears fruit, and one of them has grown right into the hand, which holds it. Below sits somebody with a basket, and waits.
const ARM = curve([[-1.15, -.6, -.9], [-.75, .9, -.55], [-.2, 2.3, -.15], [.1, 3.55, .1]]), WRIST = [.1, 3.55, .1]
const FINGERS = [[-.5, 66, -24], [-.18, 74, -8], [.17, 74, 7], [.49, 66, 22]]          // at the front edge of the palm: how far to the side, how long (in centimeters), and how far it points outwards
scene('hand', { home: 'yard', guest: [2.4, 3.1, 215], solid: [[-1.05, -.8, .75], [-.4, -.3, .5]], most: 2350,
  still: ({ on, rng }) => {
    const steel = p => p.marks('metal').tint(blend('stone', 'slate', .4)).shade('ridge').fade('stone'), bark = p => p.marks('mossy').tint(blend('wood', 'barkHi', .4)).shade('dark'), leaf = p => p.marks('crown').grain(2.6).tint('under').shade('deep').fade('turf').sway(.12)
    const trunk = u => { const a = 200 - 470 * u, r = .62 - .12 * u + .5 * Math.exp(-9 * u), [x, y, z] = ARM(.1 + .95 * u); return [x + r * sin(a), Math.max(-.3, y - .6) + 1.1 * u, z + r * cos(a)] }, top = trunk(1)
    const limbs = [[top, [-.9, 4.6, -.9], [-1.5, 5.6, -1.2]], [top, [.4, 4.9, -1.1], [1.2, 5.9, -1.3]], [[-.9, 4.6, -.9], [-.5, 5.5, -.2], [.05, 5.6, .85], [.15, 5.15, 1.15]]]
    return part('arm')
      .emit(steel(part('forearm')).shape(tube(u => ARM(u), u => .47 - .1 * u + .07 * Math.exp(-(((u - .55) / .12) ** 2))).sides(12).steps(16).ridges(4, .07)))
      .emit(steel(part('rod')).shape(({ i }) => tube(u => { const [x, y, z] = ARM(.3 + .62 * u); return [x + [.42, -.36][i], y, z + .2] }, .06).sides(6).steps(6)), times(2))
      .emit(part('cuff').marks('iron').tint('flower').shade('wine').shape(({ i }) => band([.5, .44][i], .075, { sides: 6 }).steps(16)).follow(({ i }) => ARM([.5, .94][i])).tilt(12).roll(-9), times(2))
      .emit(steel(part('palm')).shape(box({ width: 1.35, height: .34, depth: 1.25, edge: .12, taper: .08 })).follow([.12, 3.62, .55]).tilt(-14)).emit(steel(part('knuckle')).shape(orb({ size: .36, squash: .9, detail: 1 })).follow(({ i }) => { const [x] = FINGERS[i]; return [.12 + x, 3.72, 1.17] }), times(4))
      .emit(part('plate').marks('iron').tint('flower').shade('wine').fade('stone').shape(box({ width: 1.02, height: .06, depth: .8, edge: .03 })).follow([.12, 3.5, .5]).tilt(-14))
      .emit(bark(part('trunk')).shape(tube(trunk, u => .3 - .17 * u + .14 * Math.exp(-14 * u)).sides(8).steps(26).ridges(3, .1, 5))).emit(bark(part('root')).shape(({ i }) => tube([trunk(.02), [trunk(0)[0] + 1.1 * sin(120 * i + 40), .12, trunk(0)[2] + 1.1 * cos(120 * i + 40)], [trunk(0)[0] + 2 * sin(120 * i + 60), -.2, trunk(0)[2] + 2 * cos(120 * i + 60)]], u => .17 * (1 - .8 * u)).sides(6).steps(7)), times(3))
      .emit(bark(part('limb')).shape(({ i }) => tube(limbs[i], u => .13 - .09 * u).sides(6).steps(9)), times(3))
      .emit(leaf(part('cloud')).shape(({ i }) => orb({ size: 1, squash: .55, bumps: .34, detail: 2, seed: 3 + i % 4 })).follow(({ i }) => [[-1.6, 5.35, -1.2], [1.2, 5.6, -1.3], [-.3, 5.9, -.9], [-2.5, 5, -.7], [2.1, 5.1, -1.1], [-.6, 4.9, -1.9], [.4, 6.35, -1.5]][i]).size(({ i }) => [2.3, 2.1, 2.5, 1.5, 1.4, 1.9, 1.6][i]), times(7))
      .emit(kit.curtain({ length: [.5, 1.6], width: .5 }).tilt(180), spots([-.35, 3.5, .8], [.6, 3.45, .5], [-1.2, 5, -.8]))
      .emit(kit.moss({ size: .42, detail: 1 }), spots([.5, 3.72, .1], [-.42, 3.75, .25], [-.75, 1.1, -.2], [-.25, 2.55, .25]))
      // The one below has been here for a while: a mat, a bowl with stones of old fruits, and marks on the ground.
      .emit(part('mat').marks('agate').grain(.5).tint('mint').shade('water').shape(box({ width: 1.05, height: .05, depth: .8, edge: .02 })), on([.75, 1.75, 14])).emit(kit.cup({ tint: 'petal' }), on([1.5, 1.5, 0])).emit(part('pit').shape(orb({ size: .15, squash: 1.2, detail: 1 })).marks('bark').tint('stain').shade('dark'), on([1.35, 1.95], [1.52, 2.05], [1.42, 2.2], [1.6, 1.86]))
  },
  floor: ({ high, seed, way }) => mats([{ radius: 1.9, at: [-1, -.8], tint: 'moss' }, { at: [.8, 1.9], radius: 1.15, tint: way }], high, seed),
  // Whoever comes too near sees the hand close a little.
  moves: () => {
    const feel = ({ self, near, dt }) => { const n = near('traveler', 5)[0]; self.shut = mix(n ? 1 - soft(2.2, 4.6, n.far) : 0, self.shut ?? 0, Math.exp(-1.4 * dt)) }, steel = p => p.marks('metal').tint(blend('stone', 'slate', .4)).shade('ridge').fade('stone'), shut = c => { let w = c.up; while (w && w.self?.shut === undefined) w = w.up; return w?.self.shut ?? 0 }
    const one = tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => .1 * (1 - .18 * u + .2 * Math.exp(-(((u - 1) / .12) ** 2)))).sides(6).steps(3), bone = (long, wide) => steel(part('bone')).shape(one).size([wide * 10, long, wide * 10])
    const finger = (long, open, curl) => part('first').tilt(live(c => open + 9 * shut(c) - 2 * Math.sin(.5 * c.t + c.i))).emit(bone(long, .15)).emit(part('second').lift(long).tilt(live(c => -curl - 26 * shut(c))).emit(bone(long * .8, .125)).emit(part('third').lift(long * .8).tilt(live(c => -curl * 1.2 - 26 * shut(c))).emit(bone(long * .62, .1))))
    return part('fingers').state({ shut: 0 }).act(feel).emit(part('finger').turn(({ i }) => FINGERS[i][2]).follow(({ i }) => [.12 + FINGERS[i][0], 3.74, 1.18]).emit(({ up, i }) => finger([.72, .84, .82, .66][up?.i ?? i] ?? .8, 62, 30)), times(4)).emit(part('thumb').follow([.86, 3.72, .62]).turn(74).emit(finger(.62, 64, 28)))
      .emit(part('fruit').follow([.13, 3.98, .72]).shape(turned([[0, 0], [.2, .02], [.33, .18], [.34, .36], [.22, .56], [.06, .64], [0, .63]]).ridges(5, .05).sides(15).steps(6)).marks('skin').tint('flower').fade('light').shade('red').glow(.35).emit(part('leaf').shape(blade({ length: .5, width: .22, curl: .9, belly: .4 }).steps(4)).marks('leaf').tint('turf').shade('under').tilt(66).turn(40).lift(.62)))
  },
  lives: ({ on }) => { const sigh = t => Math.max(0, Math.sin(.55 * t)) ** 8, basket = part('basket').marks('bark').grain(2).tint('straw').shade('stain').shape(turned([[0, 0], [.15, .01], [.22, .14], [.24, .2], [.2, .19], [.16, .06], [0, .04]]).sides(12).steps(8))
    return part('waiting').emit(stub({ size: 1.15, tint: 'mint', shade: 'under', scarf: 'flower', arms: ({ t }) => 158 - 34 * sigh(t), nod: ({ t }) => -34 + 40 * sigh(t), look: ({ t }) => 10 * Math.sin(.31 * t) }).emit(basket.follow(live(({ t }) => [0, .74 - .12 * sigh(t), .12 + .06 * sigh(t)]))), on([.75, 1.75, 196])) },
  around: [
    [P.fernlet, { from: 1.2, to: 5.5, apart: 1, dense: ({ far, x, z }) => z > 1 && Math.abs(x - .8) < 1.2 ? 0 : .7 * soft(5.6, 3, far), size: [.7, 1.1] }], [P.bramble, { from: 2.4, to: 5.5, apart: 1.9, dense: ({ z }) => z < 1 ? .5 : 0, size: [.5, .8] }],
    [P.oats, { from: 1.8, to: 6, apart: .7, dense: ({ patch, x, z }) => z > 1 && Math.abs(x - .8) < 1.3 ? 0 : .8 * patch(2.6), size: [.55, .85] }], [P.blooms, { from: 1, to: 5, apart: .7, dense: ({ patch, x, z }) => z > 1.2 && Math.abs(x - .8) < 1.1 ? 0 : .55 * patch(1.7), size: [.7, 1] }],
  ],
  views: { portrait: { from: [5.2, 1.7, 9.2], look: [-.1, 3, .2], lens: 48 }, close: { from: [2.9, 1.3, 4.3], look: [.4, 1.5, .8], lens: 52 }, far: { from: [8, 2.4, 34], look: [0, 3, 0], lens: 22 } },
})
// #endregion

// #region balance
// A beam on a post. Somebody sits in the empty pan whom nobody can see: the straw is pressed down, and a small ladder leads up to it. Whoever comes near sees how the stone sinks, and how prints run away through the sand.
const RUN = i => { const k = .9 + .27 * i; return [1.95 + .12 * (i % 2 ? 1 : -1) + .32 * k + .06 * k * k, .55 - .5 * k] }
scene('balance', { home: 'sands', guest: [-1.5, 6.3, 166], solid: [[0, 0, .4]], most: 1000,
  still: ({ on }) => part('stand')
    .emit(wood(part('post')).shape(tube([[0, -.5, 0], [.04, 1.4, .02], [-.02, 2.5, 0], [0, 3.35, 0]], u => .17 - .05 * u + .09 * Math.exp(-12 * u)).sides(9).steps(10).ridges(3, .1, 2)))
    .emit(wood(part('prop')).shape(({ i }) => tube([[.75 * sin(120 * i + 30), -.15, .75 * cos(120 * i + 30)], [.12 * sin(120 * i + 30), .95, .12 * cos(120 * i + 30)]], u => .085 - .02 * u).sides(6).steps(2)), times(3)).emit(part('bandage').marks('bark').tint('red').shade('wine').shape(({ i }) => band(.17, .035, { sides: 5 }).steps(10)).lift(({ i }) => .9 + .07 * i), times(3))
    .emit(rock(part('foot')).shape(({ i }) => block(.55, .42, .5, 340 + i, { fine: 1 })), on([.5, .35, 20], [-.55, .2, 80], [.05, -.6, 140]))
    // The small ladder in front of the empty pan, and a pebble as a doorstep.
    .emit(wood(part('ladder')).shape(bars([[[-.13, -.05, 0], [-.1, .84, -.2], .022], [[.13, -.05, 0], [.1, .84, -.2], .022], ...[.12, .3, .48, .66].map(y => [[-.135, y, -.235 * y], [.135, y, -.235 * y], .016])], { sides: 5 })), on([1.92, .66, 0]))
    .emit(rock(part('sill')).shape(block(.3, .09, .22, 345)), on([1.92, .98, 10])),
  moves: ({ on, high }) => {
    // tip: 0 while somebody sits there, 1 when the pan is empty indeed. It is over quickly, and it takes a while until somebody dares to come back: when the visitor has gone, or when he stands still for twenty seconds.
    const feel = c => { const { self, dt, t, send } = c, n = rests(c, 9), here = n && n.far < 6.2; if (self.gone && self.still > 20) { self.gone = false; self.trusts = true } if (self.trusts && self.still < 1) self.trusts = false; if (here && !self.gone && !self.trusts) { self.gone = true; self.left = t; send('tips') } if (!n && self.gone && t - (self.away ??= t) > 5) { self.gone = false; self.away = undefined; self.back = t } if (n) self.away = undefined; const want = self.gone ? 1 : 0; self.speed_ = (self.speed_ ?? 0) + ((want - self.tip) * (self.gone ? 26 : 5) - (self.speed_ ?? 0) * (self.gone ? 3.2 : 3)) * dt; self.tip = clamp(self.tip + self.speed_ * dt, -.05, 1.06) }
    const L = 1.95, swing = c => { let w = c; while (w && w.self?.tip === undefined) w = w.up; return (w?.self.tip ?? 0) * 15.5 + .5 * Math.sin(.9 * c.t) }, end = (s, c) => { const a = swing(c); return [s * L * cos(a), 3.36 - s * L * sin(a) * -1, 0] }
    const bronze = p => p.marks('metal').tint('sun').shade('stain').fade('straw'), solid = (name, thing, most) => part(name).shape(cast(thing, { triangles: most }))
    const pan = part('pan').emit(bronze(part('dish')).shape(turned([[0, 0], [.34, .02], [.56, .12], [.6, .16], [.55, .15], [.33, .06], [0, .045]]).sides(16).steps(8))).emit(part('cord').shape(({ i }) => rope([.56 * sin(120 * i), .15, .56 * cos(120 * i)], [0, 2.5, 0], { sag: 0, thick: .013 }).sides(4).steps(1)).tint('red').shade('wine'), times(3))
    const beam = part('beam').emit(wood(part('bar')).shape(tube([[-L - .1, 0, 0], [-1, .08, 0], [0, .13, 0], [1, .08, 0], [L + .1, 0, 0]], u => .055 + .05 * Math.sin(Math.PI * u)).sides(8).steps(10))).emit(bronze(part('pin')).shape(orb({ size: .24, detail: 1 }))).emit(part('tongue').tint('red').shade('wine').shape(blade({ length: .62, width: .1, curl: 0, belly: .3 }).steps(3)).lift(.12))
    const loaded = part('loaded').emit(pan).emit(old(part('stone')).shape(block(.7, .74, .62, 350, { fine: 1 })).lift(.1).turn(20)), empty = part('empty').emit(pan).emit(part('straw').marks('bark').grain(2).tint('straw').shade('stain').shape(turned([[.46, .1], [.42, .19], [.3, .2], [.2, .1], [0, .08]]).rough(.2, .1).sides(12).steps(6)))
    return part('scale').state({ tip: 0, gone: false }).act(feel).emit(solid('bar', beam, 260).lift(3.36).roll(live(c => swing(c))))
      .emit(solid('full', loaded, 420).follow(live(c => end(-1, c).map((v, i) => i === 1 ? v - 2.5 : v)))).emit(solid('light', empty, 480).follow(live(c => end(1, c).map((v, i) => i === 1 ? v - 2.5 : v))))
      // Whoever has jumped down leaves prints, one after the other, as far as the high grass. Then the grass shakes for a while.
      .emit(part('print').tint('stain').shade('bark').tone('black').shape(turned([[.055, 0], [.04, .01], [0, .012]]).sides(7).steps(2)).follow(({ i }) => { const [x, z] = RUN(i); return [x, high(x, z) + .02, z] }).size(live(c => { const { self } = c.up; return self?.gone && c.t - self.left > .35 + .1 * c.i ? [1, 1, 1.5] : .001 })), times(8))
      .emit(part('hides').shape(cast(kit.grass({ length: .72, leaves: [10, 12] }), { triangles: 260 })).turn(({ i }) => 100 * i).follow(({ i }) => { const [x, z] = RUN(8.6), a = 120 * i, q = .24; return [x + q * sin(a), high(x + q * sin(a), z + q * cos(a)) - .02, z + q * cos(a)] }).roll(live(c => { const { self } = c.up, d = self?.gone ? c.t - self.left - 1.25 : -1; return d > 0 ? 13 * Math.sin(26 * d + c.i) * Math.exp(-1.1 * d) + 3 * Math.sin(9 * d) * soft(6, 0, d) : 0 })), times(3))
  },
  around: [
    [P.straw, { from: 1.2, to: 5.5, apart: .8, dense: ({ far, x, z, patch }) => z > .5 && Math.abs(x) < 2.6 ? 0 : .55 * patch(2) * soft(5.6, 3, far) }], [P.blooms, { from: 1.4, to: 5, apart: .65, dense: ({ patch, x, z }) => x > 1 || z > 1.4 && Math.abs(x) < 1.6 ? 0 : .7 * patch(1.5), size: [.55, .85] }], [P.shingle, { from: .8, to: 5, apart: 1.2, dense: .35 }], [P.cushionPale, { from: 1.6, to: 5, apart: 1.8, dense: .4, size: [.4, .7] }],
  ],
  views: { portrait: { from: [1.3, 1.75, 11.6], look: [-.45, 1.8, 0], lens: 36 }, close: { from: [3.4, 1.6, 2.7], look: [1.9, .95, 0], lens: 46 }, far: { from: [6, 2, 33], look: [0, 2, 0], lens: 22 } },
})
// #endregion

// #region nest
// Whoever builds a nest out of whole trees takes along whatever sticks out: an oar, a ladder, the plank of a bench. In the middle stands one feather, and somebody very small has tried how it is to sit there.
scene('nest', { home: 'throat', wide: 2, guest: [2.9, 3.9, 215], solid: Array.from({ length: 12 }, (_, i) => [2.4 * sin(30 * i), 2.4 * cos(30 * i), .62]), most: 3100,
  still: ({ rng, high }) => {
    // Trunks lie on each other around a hollow. Every layer is a little wider than the one below it, and each trunk leans over the next one.
    const beams = [], n = [13, 14, 15, 14], add = (k, i) => { const a = 360 * (i + rng(-.3, .3)) / n[k] + 31 * k, r = [1.55, 1.95, 2.3, 2.45][k], y = [.16, .5, .9, 1.3][k] + rng(-.08, .08), long = rng(1.7, 2.9), out = rng(-13, 26), lift = rng(-.1, .42) * (k > 1 ? 1.2 : .6), x = r * sin(a), z = r * cos(a), dx = cos(a + out), dz = -sin(a + out); beams.push([[x - dx * long * .5, y - lift * .4, z - dz * long * .5], [x, y + .08, z], [x + dx * long * .5, y + lift, z + dz * long * .5], rng(.06, .125)]) }
    n.forEach((m, k) => { for (let i = 0; i < m; i++) add(k, i) })
    const pale = i => i % 4 === 0
    const trunks = yes => bundle(...beams.filter((_, i) => pale(i) === yes).map(([a, b, c, w]) => tube([a, b, c], u => w * (1 - .35 * u)).sides(5).steps(3)))
    const lining = turned([[2.35, .95], [2.05, 1.22], [1.75, .95], [1.45, .55], [.9, .32], [0, .24]]).rough(.12, .5).sides(22).steps(12)
    return part('nest').lift(Math.min(0, high(1.8, 0), high(-1.8, 0), high(0, 1.8), high(0, -1.8)) * .7)
      .emit(part('trunk').marks('bark').tint('wood').shade('stain').shape(trunks(false))).emit(part('birch').marks('bark').tint('foam').shade('slate').shape(trunks(true)))
      .emit(part('lining').marks('bark').grain(2).tint('straw').shade('stain').fade('moss').shape(lining)).emit(kit.moss({ size: .5, detail: 1 }), spots([1.6, .72, .5], [-1.2, .5, 1.1], [.4, .42, -1.3], [-1.75, .9, -.6]))
      // What it has brought along.
      .emit(part('oar').marks('bark').tint('flower').shade('red').shape(weld(tube([[0, -1.3, 0], [0, 1.2, 0]], .035).sides(6).steps(1), [blade({ length: .62, width: .24, curl: 0, belly: .55 }).steps(4), { at: [0, 1.1, 0] }])).follow([1.75, 1.5, 1.25]).turn(38).tilt(52))
      .emit(wood(part('ladder')).tint('petal').shape(bars([[[-.18, 0, 0], [-.18, 2.3, 0], .032], [[.18, 0, 0], [.18, 2.3, 0], .032], ...[.3, .65, 1, 1.35, 1.7, 2.05].map(y => [[-.2, y, 0], [.2, y, 0], .022])], { sides: 5 })).follow([-2.25, .35, 1.1]).turn(-70).tilt(28))
      .emit(part('hat').follow([-.9, 1.62, 1.95]).tilt(38).emit(kit.hat({ ribbon: 'red' }))).emit(part('rag').marks('leaf').tint('red').shade('wine').fade('petal').shape(blade({ length: .95, width: .3, curl: .8, belly: .25 }).steps(5)).follow([2.35, 1.35, -.2]).turn(80).tilt(140).sway(1.6), times(1))
  },
  moves: () => {
    // Its bands are colored blade by blade: from the quill to the tip pale, red, pale, dark.
    const feather = shape('bed', () => { const s = new Sheet(), list = ['foam', 'flower', 'wine', 'light'], share = [], put = (p, u, v, c) => { share.push(...list.map(n => +(n === c))); return s.vertex(p, u, v) }, n = 30, long = 2.9, mid = u => [.42 * u * u, long * u * (1 - .07 * u), -.55 * u * u]
      for (const q of [-1, 1]) { let was = null; for (let j = 0; j <= n; j++) { const u = j / n, c = u < .16 ? 'foam' : u > .8 ? 'wine' : ['light', 'light', 'flower'][Math.floor((u - .16) * 14) % 3], [x, y, z] = mid(.1 + .9 * u), w = (q > 0 ? .34 : .24) * Math.sin(Math.PI * Math.min(1, .07 + .93 * u) ** .8) ** .55, split = u > .52 && u < .56 && q > 0 ? .35 : 1, here = [put([x, y, z], u, .5, c), put([x + q * w * .6 * split, y + .16 * w / .3, z + .07], u, .5 + q * .3, c), put([x + q * w * split, y + .36 * w / .3, z + .05], u, .5 + q * .5, c)]; if (was) for (let i = 0; i < 2; i++) q > 0 ? s.index.push(was[i], was[i + 1], here[i], was[i + 1], here[i + 1], here[i]) : s.index.push(was[i], here[i], was[i + 1], was[i + 1], here[i], here[i + 1]); was = here } }
      s.hue = { list, share: Float32Array.from(share) }; return s })
    return part('feather').follow([.18, .22, -.12]).turn(-14).tilt(live(({ t }) => 5 + 3 * Math.sin(.7 * t) + 1.2 * Math.sin(1.9 * t))).roll(live(({ t }) => -9 + 4 * Math.sin(.53 * t + 1)))
      .emit(part('vane').shape(feather).marks('leaf').tint('light').shade('wine').fade('flower').sway(.5)).emit(part('quill').shape(tube([[-.02, -.12, .02], [.02, .5, -.02], [.12, 1.45, -.16], [.4, 2.7, -.53]], u => .036 - .028 * u).sides(5).steps(8)).tint('foam').shade('slate'))
  },
  // It sits down, looks to the left and to the right, and is content.
  lives: () => part('tenant').follow([-.42, .28, .34]).turn(24).emit(stub({ size: .9, tint: 'straw', shade: 'stain', scarf: 'flower', arms: ({ t }) => 14 + 60 * Math.max(0, Math.sin(.4 * t)) ** 12, look: ({ t }) => 64 * Math.sin(.5 * t) * ease(.1, .5, Math.abs(Math.sin(.5 * t))), nod: ({ t }) => -10 + 5 * Math.sin(.33 * t) })),
  around: [
    [P.fernlet, { from: 2.7, to: 5.8, apart: 1, dense: ({ far, patch }) => .75 * patch(2.4) * soft(5.8, 3.6, far), size: [.6, 1] }], [P.straw, { from: 2.6, to: 6, apart: .7, dense: ({ far, patch }) => .6 * patch(2) * soft(6, 3.5, far), size: [.5, .8] }], [P.blooms, { from: 2.7, to: 5.5, apart: .65, dense: ({ patch }) => .75 * patch(1.8), size: [.6, 1] }], [P.branch, { from: 2.9, to: 5.6, apart: 2.2, dense: .5, size: [.5, .9] }],
  ],
  views: { portrait: { from: [4.8, 2.7, 8.2], look: [0, 1.15, 0], lens: 44 }, close: { from: [1.6, 2.7, 3.1], look: [-.1, .75, 0], lens: 52 }, far: { from: [9, 2, 33], look: [0, 1.4, 0], lens: 22 } },
})
// #endregion

// #region listeners
// A horn that once called over the whole yard still says something, but only softly. Nine have sat down in front of it, on stones that they have brought. Three of the stones are free.
const SEATS = [[-.95, 1.5], [.1, 1.25], [1.1, 1.55], [-1.65, 2.6], [-.55, 2.45], [.55, 2.5], [1.6, 2.7], [-1.15, 3.6], [.05, 3.55], [1.2, 3.65], [2.5, 2.2], [-2.55, 2.1]], HORN = [0, 1.75, -1.1]
scene('listeners', { home: 'yard', heard: [[voices.call({ long: .42, says: 'chatter' }).far(30), { every: 2.2 }, [0, 1.8, -1]], [voices.call({ long: .5, says: 'moan' }).far(24), { every: 13 }, [0, 1.8, -1]]], guest: null, solid: [[.1, -2.3, .7], [0, -1.4, .5], ...SEATS.slice(0, 9).map(([x, z]) => [x, z, .24])],
  still: ({ on, rng }) => {
    const steel = p => p.marks('metal').tint(blend('stone', 'slate', .35)).shade('ridge').fade('stone')
    const cone = turned([[.09, 0], [.12, .25], [.2, .6], [.38, .95], [.72, 1.22], [1.02, 1.32], [1.06, 1.36], [1, 1.35], [.68, 1.2], [.34, .92], [.14, .55], [.02, .3]]).ridges(9, .06).sides(36).steps(20)
    return part('horn').emit(part('bell').follow([HORN[0], HORN[1], HORN[2] - .55]).tilt(74).marks('iron').tint('flower').shade('wine').fade('petal').shape(cone).emit(part('throat').shape(orb({ size: .3, detail: 1 })).tint('ink').shade('ink').tone('black').lift(.52)))
      .emit(steel(part('neck')).shape(tube([[.1, -.6, -2.3], [.04, .7, -2.35], [0, 1.45, -2.2], [0, 1.72, -1.72]], u => .17 - .05 * u).sides(9).steps(14))).emit(steel(part('collar')).shape(lathe([[.14, -.06], [.24, -.05], [.24, .05], [.14, .06]], { sides: 14, edge: .02 })).follow([0, 1.7, -1.76]).tilt(74))
      .emit(steel(part('foot')).shape(lathe([[.7, -.3], [.66, .1], [.4, .2], [.3, .5], [0, .52]], { sides: 8, edge: .03 })), on([.1, -2.3, 12])).emit(steel(part('box')).shape(box({ width: .5, height: .62, depth: .3, edge: .04 })).follow([.42, .3, -2.25]).turn(9)).emit(part('dial').shape(turned([[0, 0], [.11, 0], [.12, .03], [0, .04]]).sides(12).steps(3)).tint('sun').fade('light').glow(.8).follow([.46, .72, -2.09]).turn(9).tilt(90))
      .emit(part('cable').marks('bark').tint('ink').shade('dark').shape(tube([[.5, .4, -2.4], [1, .04, -2.7], [1.9, .05, -2.5], [2.7, -.1, -3.1]], .035).sides(5).steps(12))).emit(kit.vine({ length: [.6, 1.4] }).tilt(168), spots([-.2, 1.9, -1], [.1, 1.6, -1.6], [.35, 2.1, -.6]))
      .emit(rock(part('seat')).shape(({ i }) => block(.52, .22, .44, 360 + i % 4)), on(...SEATS.map(([x, z], i) => [x, z, 60 * i, -.03])))
      // In front of the horn stands what they bring along: a cup, and flowers.
      .emit(kit.cup({ tint: 'mint' }), on([.5, -.1, 20])).emit(kit.cup({ tint: 'petal', size: .8 }), on([.72, .06, 80])).emit(kit.moss({ size: .5, detail: 1 }), on([-.5, -2.1], [.7, -1.7], [-.2, -2.8]))
  },
  floor: ({ high, seed, way }) => mats([{ at: [0, 2.3], radius: 2.5, long: 1.15, tint: way, wild: .3 }], high, seed),
  // All of them sway with the voice. When somebody comes, all nine turn around at the same moment, look for three seconds, and turn back.
  // And whoever stands still for twenty seconds is listened to: one after the other they turn around and stay like that, as long as he does not move.
  lives: ({ on, high }) => {
    const feel = c => { const { self, t, dt } = c, n = rests(c, 7.5), ready = t > (self.until ?? 0); self.ears = self.still > 20 ? (self.ears ?? 0) + dt : Math.max(0, Math.min(self.ears ?? 0, 6) - 2 * dt); if (n && ready) { self.since = t; self.until = t + 16 } if (n) { const m = self.node.matrix, x = n.to.x * n.far, z = n.to.z * n.far; self.gx = x * m[0] + z * m[2]; self.gz = x * m[8] + z * m[10] } const want = self.since !== undefined && t - self.since < 3.2 ? 1 : 0; self.turned = mix(want, self.turned ?? 0, Math.exp(-(want ? 9 : 3) * dt)) }
    const crowd = c => { let w = c.up; while (w && w.self?.turned === undefined) w = w.up; return w?.self ?? {} }, seatOf = c => { let w = c.up; while (w && w.name !== 'hark') w = w.up; return SEATS[w?.i ?? 0] }
    const look = c => { const { turned: all = 0, ears = 0, gx = 0, gz = 9 } = crowd(c), [x, z] = seatOf(c), turned = Math.max(all, soft(0, .7, ears - .6 * Math.max(0, SEATS.findIndex(s => s[0] === x && s[1] === z)))), to = Math.atan2(HORN[0] - x, HORN[2] - z), back = Math.atan2(gx - x, gz - z), d = Math.atan2(Math.sin(back - to), Math.cos(back - to)); return (d * turned) * 57.3 + 5 * Math.sin(.8 * c.t + x) * (1 - turned) }, nod = c => 66 + 7 * Math.sin(1.6 * c.t + .4 * seatOf(c)[0]) * (1 - (crowd(c).turned ?? 0))
    return part('audience').state({ turned: 0 }).act(feel).emit(hark({ look, nod }), on(...SEATS.slice(0, 9).map(([x, z]) => [x, z, Math.atan2(HORN[0] - x, HORN[2] - z) * 57.3, .15])))
  },
  around: [
    [P.oats, { from: 2.6, to: 6, apart: .65, dense: ({ x, z, patch }) => Math.hypot(x, z - 2.3) < 2.8 || z > 3.2 ? 0 : .85 * patch(2.6), size: [.55, .9] }], [P.fernlet, { from: 1.2, to: 5.6, apart: 1, dense: ({ z, x }) => z < -.6 && Math.abs(x) > .5 || Math.hypot(x, z - 2.3) > 3 ? .5 : 0, size: [.6, 1] }], [P.blooms, { from: 1, to: 5.5, apart: .65, dense: ({ x, z, patch }) => Math.hypot(x, z - 2.3) < 2.7 ? 0 : .7 * patch(1.7), size: [.6, .95] }], [P.bramble, { from: 2.4, to: 5.5, apart: 2, dense: ({ z }) => z < -1.5 ? .6 : 0, size: [.55, .8] }],
  ],
  views: { portrait: { from: [3.7, 1.9, 7.4], look: [0, .95, .6], lens: 44 }, close: { from: [-2.3, 1.25, -.9], look: [.2, .55, 2.3], lens: 56 }, far: { from: [9, 2.2, 33], look: [0, 1.4, 0], lens: 22 } },
})
// #endregion

// #region camp
// Slabs that have slipped over each other, each farther out than the one below it: how wide, how high, how deep, x, y, z, turn.
const SLABS = [[4.7, .75, 1.9, .1, -.14, -1.95, 3], [4.4, 1.62, 1.7, -.05, .46, -1.95, -2], [4.9, .66, 2.3, .15, 1.9, -1.6, 2], [5.6, .66, 3.4, -.1, 2.42, -.95, -3], [6.2, .74, 4.7, .1, 2.94, -.3, 2], [4.1, .6, 2.9, -.6, 3.56, -1, 14]], LEANS = [0, 2, -1, 3, 4, 1]
// Both hands as one flat sheet that lies on the rock: the large one has the outline of the prints in the sand.
const HANDS = () => { const [w, h, d, ...q] = SLABS[1], slab = block(w, h, d, 381, { block: 7, cuts: 13, soft: .05, fine: 2 }), on = (x, y) => [x, y, front(slab, { at: q.slice(0, 3), turn: q[3], tilt: LEANS[1] }, x, y) + .025]
  return shape('hands', () => { const s = new Sheet(), list = ['sun', 'flower'], share = [], three = [-52, 0, 52].flatMap(a => [[a - 22, .55], [a - 9, 1.2], [a + 9, 1.2]]).concat([[74, .55], [130, .6], [180, .7], [230, .6]])
    for (const [x, y, roll, size, edge] of [[.4, 1.2, 9, .36, PALM], [1.14, 1, -12, .115, three]]) { const first = s.along.length, n = edge.length; for (const r of [1, .55, .02]) for (let i = 0; i <= n; i++) { const [a, q] = edge[i % n], R = q * r * size; s.vertex(on(x + R * sin(a + roll), y + R * cos(a + roll)), r, i / n); share.push(+(edge === PALM), +(edge !== PALM)) } s.weave(first, 3, n + 1, false) }
    s.hue = { list, share: Float32Array.from(share) }; return s }) }
scene('camp', { home: 'forest', wisps: [{ glint: [.72, .5, -.1], size: .7, tint: 'mint' }], heard: [[voices.struck({ size: .11, of: 'shell' }).far(16), { beat: t => t / 7 + .78 }, [.72, .3, -.2]]], guest: [-1.7, 3, 160], solid: [[-1.7, -1.9, .95], [-.6, -1.9, .95], [.6, -1.9, .95], [1.7, -1.9, .95]], most: 2780,
  still: ({ on, rng }) => {
    // Slabs that have slipped over each other, each farther out than the one below it: [how wide, how high, how deep, x, y, z, turn].
    const slabs = SLABS, shapes = slabs.map((q, i) => block(...q.slice(0, 3), 380 + i, { block: 7, cuts: 13, soft: .05, fine: 2 })), stone_ = p => p.marks('stone').tint('stone').shade('ridge')
    return part('camp').emit(stone_(part('slab')).fade('stone').shape(({ i }) => shapes[i]).follow(({ i }) => slabs[i].slice(3, 6)).turn(({ i }) => slabs[i][6]).tilt(({ i }) => LEANS[i]), times(6))
      .emit(kit.fireplace({ lit: false, size: 1.05 }), on([-.35, .05, 30])).emit(wood(part('seat')).shape(({ i }) => tube([[-.42, .2, 0], [.42, .19, .03]], .19 - .02 * i).sides(8).steps(2)), on([-1.55, .35, 68], [.85, .75, -52]))
      .emit(rock(part('flatstone')).shape(block(.62, .24, .5, 371, { block: 5, fine: 2 })), on([.72, -.2, 15])).emit(kit.cup({ tint: 'mint', size: 1.15 }), on([-1.02, .82, 0])).emit(part('tea').shape(orb({ size: .2, squash: .06, detail: 1 })).tint('water').fade('sky').shade('deep'), on([-1.02, .82, 0, .15]))
      .emit(part('blanket').marks('agate').grain(.35).tint('flower').fade('straw').shade('wine').shape(bundle([box({ width: .8, height: .12, depth: .5, edge: .05 }), {}], [box({ width: .74, height: .1, depth: .46, edge: .045 }), { at: [.02, .12, .01], turn: 4 }])), on([-1.95, -.35, 24])).emit(wood(part('stick')).shape(tube([[0, 0, 0], [.03, .8, 0], [0, 1.75, .02]], .024).sides(5).steps(3)).follow([2.15, 0, .5]).tilt(-15).roll(-8)).emit(part('rag').marks('leaf').tint('mint').fade('foam').shade('water').shape(blade({ length: .72, width: .34, curl: .3, belly: .2 }).steps(4)).follow([2.42, 1.62, .04]).tilt(158).turn(60).sway(1.3))
      .emit(kit.moss({ size: .7, detail: 1 }), spots([-1.4, 3.3, 1.3], [.6, 3.4, 1.4], [1.9, 3.35, .5], [-.4, 3.92, -.1], [-2.2, 3.25, .4], [.7, 3.9, -.9])).emit(P.creeper.size(.6), spots([-1.6, 3.42, 1.75, 4], [1.5, 3.42, 1.7, -6])).emit(P.fernlow.size(.8), spots([-.9, 3.45, 1, 0], [2.1, 3.4, -.1, 90], [-.6, 4, -.7, 40]))
  },
  floor: ({ high, seed, way }) => mats([{ at: [-.2, .2], radius: 1.7, long: 1.35, tint: way, wild: .3 }, { at: [-.35, .05], radius: .8, tint: 'stain' }], high, seed),
  // The cup that stands upside down. Every few seconds something lifts it from below, one sees light, and it falls back. Whoever sits there quietly for twenty seconds sees it come out: it flies over to the cold ash, and there is a fire again, as long as somebody stays.
  moves: ({ high }) => {
    const lifts = t => { const p = t / 7 % 1; return soft(0, .05, p) * soft(.24, .19, p) * (.75 + .25 * Math.sin(38 * p)) + .45 * soft(.4, .43, p) * soft(.5, .47, p) }, y = high(.72, -.2) + .19, hearth = high(-.35, .05)
    const feel = c => { const { self, dt } = c, n = rests(c, 7); if (self.still > 20) self.lit = true; if (!n) self.lit = false; self.out = clamp((self.out ?? 0) + (self.lit ? dt / 3 : -dt / 5)) }, out = c => above(c, 'out')?.out ?? 0
    return part('both').state({ out: 0, still: 0 }).act(feel).emit(part('hands').marks('skin').tint('sun').shade('haze').tone('white').glow(.35).shape(HANDS()))
      .emit(part('lid').follow([.72, y, -.2]).tilt(live(c => -21 * lifts(c.t) * (1 - out(c)) - 74 * soft(0, .25, out(c)))).lift(live(c => .035 * lifts(c.t) * (1 - out(c)))).turn(40).shape(cast(part('turned').emit(kit.cup({ tint: 'petal', size: 1.15 }).tilt(180).lift(.2)), { triangles: 240 })))
      .emit(part('glimmer').shape(orb({ size: .17, squash: .55, detail: 1 })).tint('flower').fade('light').shade('sun').glow(live(c => .5 + .5 * Math.max(out(c), lifts(c.t)))).size(live(c => .72 + .34 * lifts(c.t) + .5 * Math.sin(Math.PI * out(c)))).follow(live(c => { const u = soft(.1, 1, out(c)); return [mix(.72, -.35, u) + .5 * Math.sin(TAU * u), mix(y, hearth + .14, u) + 1.1 * Math.sin(Math.PI * u), mix(-.2, .05, u) + .45 * Math.sin(Math.PI * u)] })))
      .emit(part('flame').shape(blade({ length: .62, width: .24, curl: .3, belly: .3, fold: .1 }).steps(4)).tint('flower').fade('light').shade('red').glow(1).follow([-.35, hearth + .06, .05]).turn(({ i }) => 120 * i).tilt(({ i }) => 6 + 5 * i).size(live(c => { const k = soft(.9, 1, out(c)); return [.8 * k + .001, k * (.8 + .3 * Math.sin(9 * c.t + 2 * c.i) + .15 * Math.sin(23 * c.t + c.i)) + .001, .8 * k + .001] })), times(3))
  },
  around: [
    [P.fernlet, { from: 2.2, to: 5.6, apart: .95, dense: ({ x, z, far }) => z > 1 && Math.abs(x) < 1.7 ? 0 : z < -1.4 && Math.abs(x) < 2.8 ? 0 : .7 * soft(5.7, 3.4, far), size: [.65, 1.1] }], [P.toadring, { from: 1.9, to: 4.4, apart: 1.1, dense: ({ z, x }) => z < .6 && Math.abs(x) > 2 ? .6 : .1, size: [.7, 1.2] }], [P.litter, { from: 1.4, to: 5.5, apart: .8, dense: .5 }], [P.cushion, { from: 1.7, to: 5.2, apart: 1.3, dense: ({ z }) => z < 1.2 ? .55 : .25, size: [.5, 1] }], [P.broadleaf, { from: 2.8, to: 5.4, apart: 1.6, dense: ({ x, z }) => Math.abs(x) > 2.4 && z < 2 ? .6 : 0, size: [.7, 1.1] }],
  ],
  views: { portrait: { from: [3.3, 1.6, 6.4], look: [-.1, 1.45, -.2], lens: 54 }, close: { from: [1.7, 1.15, 2.1], look: [.4, .7, -.8], lens: 54 }, far: { from: [7, 2, 33], look: [0, 1.6, 0], lens: 22 } },
})
// #endregion

// #region swing
// The tree leans over the edge, and somebody has hung a swing on it. Its seat is worn on both sides: here two have sat. On the ledge below lies a hat.
const LIMB = curve([[-.7, -.6, -2.2], [-.35, 1.3, -1.9], [.1, 2.9, -1.1], [.25, 4.05, .35], [.12, 4.45, 2], [-.1, 4.35, 3.4]]), HANG = 2.35, ROPE = 3.35
scene('swing', { home: 'throat', heard: [[voices.struck({ size: 1.5, of: 'wood', hard: .1 }).far(30), { beat: t => t / 1.84 + .5 }, [.1, 4.3, 2]]], open: 60, guest: [1.7, -.6, 20], solid: [[-.7, -2.2, .34]], most: 2950, land: (x, z) => 6 - 6.6 * soft(.7, 2.1, z + .35 * Math.sin(.8 * x)) + .25 * Math.sin(.5 * x) * Math.cos(.4 * z) - 1.5 * soft(3, 8, z),
  still: ({ on, high }) => {
    const bark = p => p.marks('mossy').tint(blend('wood', 'barkHi', .4)).shade('dark'), clouds = [[.25, 4.8, .5, 2.1], [-.6, 4.55, 1.6, 1.6], [.9, 4.7, 1.9, 1.7], [-.1, 5.1, 2.7, 1.9], [-.3, 4.5, 3.9, 1.3], [-.9, 4.4, -.4, 1.4]]
    return part('tree').emit(bark(part('trunk')).shape(tube(u => LIMB(u), u => .27 - .19 * u + .16 * Math.exp(-14 * u)).sides(9).steps(24).ridges(3, .1, 4).rough(.12, .6))).emit(bark(part('root')).shape(({ i }) => { const a = [150, 215, 280, 40][i], p = (r, y) => [-.65 + r * sin(a), high(-.65 + r * sin(a), -2.1 + r * cos(a)) + y, -2.1 + r * cos(a)]; return tube([p(.12, .5), p(.75, .16), p(1.6, .03), p(2.2, -.2)], u => .15 * (1 - .8 * u)).sides(6).steps(8) }), times(4))
      .emit(bark(part('twig')).shape(({ i }) => tube([LIMB([.62, .7, .8][i]), [[-.7, 4.5, 1.4], [.95, 4.6, 1.7], [-.4, 5, 2.7]][i]], u => .07 - .04 * u).sides(5).steps(3)), times(3)).emit(part('cloud').marks('crown').grain(2.6).tint('under').shade('deep').fade('turf').sway(.2).shape(({ i }) => orb({ size: 1, squash: .5, bumps: .34, detail: 2, seed: 7 + i % 4 })).follow(({ i }) => clouds[i].slice(0, 3)).size(({ i }) => clouds[i][3]), times(clouds.length))
      .emit(kit.curtain({ length: [.5, 1.5], width: .5 }).tilt(180), spots([.2, 4, .3], [.9, 4.55, 1.9], [-.35, 4.4, 3.7])).emit(part('cuts').tint('foam').shade('petal').tone('white').shape(bundle(...[0, 1, 2, 3].map(i => { const [x, y, z] = LIMB(.3 + .035 * i); return [tube([[-.09, 0, 0], [.09, .02, 0]], .016).sides(4).steps(1), { at: [x + .02, y + .02, z + .235], roll: 16 - 9 * i }] }))))
      .emit(kit.hat({ ribbon: 'red' }), on([.95, 3.1, 40])).emit(rock(part('ledge')).shape(({ i }) => block([1.5, 1, 1.2][i], .5, [1, .8, .9][i], 431 + i, { block: 5, fine: 1 })), on([.9, 3, 20, -.35], [-1.7, 2.2, 70, -.3], [2.4, 1.7, 130, -.32]))
  },
  floor: ({ high, seed, way }) => mats([{ at: [.05, .15], radius: .8, long: .8, tint: way, wild: .2 }], high, seed),
  moves: () => { const a = ({ t }) => 15 * Math.sin(TAU * t / 3.68), side = ({ t }) => 1.6 * Math.sin(TAU * t / 3.68 * .97 + 1)
    const body = part('body').emit(part('line').marks('bark').tint('straw').shade('stain').shape(rope([0, 0, 0], [0, -ROPE, 0], { sag: 0, thick: .02 }).sides(5).steps(2)), spots([.25, 0, 0], [-.25, 0, 0])).emit(part('seat').marks('bark').tint('flower').shade('red').shape(box({ width: .66, height: .05, depth: .24, edge: .015 })).lift(-ROPE - .04)).emit(part('worn').marks('bark').tint('straw').shade('stain').shape(turned([[0, .012], [.085, .01], [.1, 0]]).sides(12).steps(2)), spots([.13, -ROPE + .008, 0], [-.13, -ROPE + .008, 0])).emit(part('knot').marks('bark').tint('straw').shade('stain').shape(orb({ size: .1, detail: 1 })), spots([.25, -ROPE - .1, 0], [-.25, -ROPE - .1, 0], [.26, -1.9, 0]))
    return part('swing').follow(LIMB(.735).map((v, i) => i === 1 ? v - .12 : i ? HANG - .12 : v)).tilt(live(a)).roll(live(side)).shape(cast(body, { triangles: 420 })) },
  around: [
    [P.fernlet, { from: 1, to: 5, apart: 1, dense: ({ z, x }) => z > .6 || Math.hypot(x, z) < 1.2 ? 0 : .6, size: [.6, 1] }], [P.straw, { from: .8, to: 5, apart: .6, dense: ({ x, z, patch }) => z > .9 || x > .2 && x < 2.2 && z > -.6 ? 0 : .3 + .4 * patch(2) }], [P.blooms, { from: 1, to: 4.6, apart: .6, dense: ({ z, patch }) => z > .8 ? 0 : .7 * patch(1.7), size: [.6, .95] }], [P.creeper, { from: 1.3, to: 5, apart: 1.5, dense: ({ z }) => z > .9 && z < 1.5 ? .7 : 0, turn: 0, lean: 0, as: 'hanging' }],
  ],
  views: { portrait: { from: [8.2, 8.4, 6.6], look: [.1, 8.2, .3], lens: 50 }, close: { from: [1.3, 8.7, .5], look: [.42, 5.2, 2.75], lens: 54 }, far: { from: [22, 8, 26], look: [0, 8, 0], lens: 24 } },
})
// #endregion
