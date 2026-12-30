// 6. The Opal Shallows, from 1320 to 1720 meters, 15:30. "Knee-deep to the horizon."
// What stays with you: the arches, twice, above and in the water.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
import { stone, blade, tube, pad } from '../../lib/shapes.js'
// A bare footprint: a rounded heel, a broad ball and five toes, pressed flat.
const bareFoot = (part, points, side) => part('barefoot')
  .emit(part('heel').shape(pad({ size: .10, slit: 0, rim: .01 })).size([.80, .16, 1.0]).marks('plain').tint('deep').shade('ink'), points([[0, 0, -.055]]))
  .emit(part('ball').shape(pad({ size: .125, slit: 0, rim: .01 })).size([.78, .16, .86]).marks('plain').tint('deep').shade('ink'), points([[0, 0, .03]]))
  .emit(part('toe').shape(({ i }) => pad({ size: [.027, .023, .021, .019, .017][i], slit: 0, rim: .01 })).size([1.0, .16, 1.25]).marks('plain').tint('deep').shade('ink'),
    points([[-.028, .102, 0], [-.012, .112, 0], [.003, .113, 0], [.017, .108, 0], [.029, .097, 0]].map(([x, z, t]) => [side * x, z, t])))
export default {
  // The floor is a pale beach up to 1379, then lies a hand and a half under water to 1648, and comes out wet toward the snow.
  land: {
    from: 1326, to: 1716, fade: 28, ledges: 1, thick: .45,
    //        m    left right rise wall  low   rough
    floor: [[ 1326, 55,  55,  36,   7,  1.9, .75],
            [ 1346, 85,  85,  60,  4.5, 1.05, .5],       // the meadow has become a pale beach
            [ 1362, 95,  95,  60,  3,  .5,  .24],
            [ 1376, 95,  95,  60,  3,  .14, .1],         // the shoes stand here, the last thing before the water
            [ 1381, 95,  95,  60,  3, -.24, .08],        // here the trail goes into the water
            [ 1644, 95,  95,  60,  3, -.24, .08],
            [ 1650, 65,  65,  50,  6,  .24, .2],         // and here it comes out again, wet
            [ 1668, 55,  55,  45,  8,  .58, .28],
            [ 1716, 40,  40,  30,  10, 2,   .9]],
    // A low sand bar in the empty stretch, and two feet for the garden and the second silence.
    mounds: [{ at: [1436, -26], r: 12, flat: 4.5, high: .95 },
             { at: [1474, 30], r: 16, flat: 7, high: 1.3 },
             { at: [1604, 24], r: 13, flat: 5, high: 1.05 }],
    open: [{ at: [1375, .6], r: 5, high: .15 }],
    groves: [{ at: [1488, -4], r: 4, deep: 1 }, { at: [1496, 4], r: 4.5, deep: 1 },
             { at: [1506, -5], r: 5, deep: 1 }, { at: [1514, 5], r: 5, deep: 1 },
             { at: [1522, -3], r: 4.5, deep: 1 }, { at: [1524, 4], r: 4, deep: 1 }],
    views: [{ from: [1368, 0], to: [1377.2, 1.75], wide: 2.2, high: .18 },
            { from: [1400, 0], to: [1436, -12], wide: 1.5, high: .8 },
            { from: [1470, 0], to: [1552, 0], wide: 1.6, high: .5 },
            { from: [1540, 0], to: [1574, 0], wide: 4, high: .4 },
            { from: [1660, 0], to: [1710, 0], wide: 5, high: .7 }],
  },
  // The water mirrors from the first wading to the last.
  light: {
    //        m   turn          high power mist
    sky:   [[1326, 'usual'],
            [1392, [1552, 0], 25,   1, .56],
            [1470, [1552, 0], 21,   1, .56],          // it hangs above the choir, and its light on the water leads there
            [1552, [1552, 0], 18,   1, .58],          // and in the choir it stands in the gap of the rings
            [1640, 'ahead',   19.5, 1, .7],
            [1664, 'ahead',   20,   1, .74],
            [1702, 48.6,      20.8, .95, .8],          // as in the Long White
            [1716, 50.4, 20.8, .93, .81]],          // from here on the Long White has the light (white.js)
    mirror: [[1362, 0], [1374, 1], [1646, 1], [1656, 0]],
    moods: [[1326, 'usual'], [1334, 'beach'], [1384, 'beach'], [1394, 'opal'], [1590, 'opal'], [1610, 'freeze'], [1640, 'freeze'], [1656, 'pale'], [1690, 'pale'], [1706, 'white/arrival'], [1716, 'white/arrival']],
  },
  moods: {
    // The shore is pale sand, not meadow: the ground and its patches are painted lawn and turf.
    beach: {
      of: 'Opal Shallows',
      colors: {
        sky: 'a8d4ee', haze: 'ffe5cf', sun: 'ffe2ac',
        far: 'd2b1e6', cliff: 'b394d8', range: '8a72c2', ridge: '60569e', dark: '2c2f6e', ink: '1a1c48',
        lawn: 'f5e4c8', turf: 'ead4b0', under: 'd2b995',
        wood: 'fae4c6', stone: 'fff2de', slate: 'bda6cf', stain: 'aa769c', foam: 'fff5df', mint: 'c9efe0',
        bark: '5c3f82', barkHi: '8d5fa4', water: '3594b8',
        petal: 'ffb0c6', flower: 'ff6f92', red: 'dc3d76', wine: '722663',
        straw: 'ffe0a0', light: 'fff1ac',
      },
      sunlight: [1.14, 1.00, .82], shade: [.62, .67, 1.05],
      dusk: ['7e6ec4', .72], halo: [-.06, -.12],
      leafy: 1, hills: 1, clouds: .5,
    },
    // An opal: white opal blue in the sky and water, with pink, gold, mint and violet burning where things stand.
    opal: {
      of: 'Opal Shallows',
      colors: {
        sky: 'a8d4ee', haze: 'ffe2cc', sun: 'ffe2ac',
        far: 'd2b1e6', cliff: 'b394d8', range: '8a72c2', ridge: '60569e', dark: '2c2f6e', ink: '1a1c48',
        stain: 'a65f9a', bark: '5c3f82', barkHi: '8d5fa4',
        lawn: '8fe0bd', turf: '43b3ac', under: '1f7390', deep: '17496e',
        moss: '6ed9b6', mint: 'bdf6da', water: '3594b8', foam: 'b4f2e8',
        stone: 'f6e8dd', slate: 'b596c6', wood: 'f9dcc8',
        petal: 'ffb0c6', flower: 'ff6f92', red: 'dc3d76', wine: '722663',
        straw: 'ffdd93', light: 'fff1ac',
      },
      sunlight: [1.15, 1.00, .80], shade: [.57, .64, 1.10],
      dusk: ['7e6ec4', .72], halo: [-.06, -.12],
      leafy: 1, hills: 1, clouds: .5,
    },
    // The water stops first: it goes still, dark and glassy, and the warm greens drain out of the plants.
    freeze: {
      of: 'Opal Shallows',
      colors: {
        sky: '9ec6e0', haze: 'dfe8ec', sun: 'f6f7f2',
        far: 'bdb7d0', cliff: 'a6a3c0', range: '8383aa', ridge: '5c628c', dark: '32385e', ink: '1f2446',
        stain: '8d86a0', bark: '5a5578', barkHi: '85809e',
        lawn: '93b1b6', turf: '70959f', under: '46657d', deep: '1c374f',
        moss: '9fbcbd', mint: 'dceceb', water: '2d5a74', foam: 'd4e8ea',
        stone: 'e9eef2', slate: '9caec4', wood: 'd3d9e0',
        petal: 'e8cfd5', flower: 'd49baa', red: 'b26478', wine: '694362',
        straw: 'e6ddc2', light: 'f8f4e8',
      },
      sunlight: [1.03, .99, .94], shade: [.60, .70, 1.05],
      dusk: ['858cb8', .62], halo: [-.05, -.10],
      leafy: 1, hills: 1, clouds: .4, still: 1,
    },
    // The far shore gives up its colour before the snow.
    pale: {
      of: 'Opal Shallows',
      colors: {
        sky: '9bb8d2', haze: 'eee7e4', sun: 'fff4e0',
        far: 'b9b7d0', cliff: 'a1a3c1', range: '8086a9', ridge: '5e648d', dark: '343a61', ink: '21264a',
        stain: '8e88a2', bark: '595577', barkHi: '827d9c',
        lawn: 'a6a5ba', turf: '8d8fa9', under: '6d718f', deep: '4f5578',
        moss: 'd3dbe4', mint: 'eef3f8', water: '4b7089', foam: 'f4f7fa',
        stone: 'edf0f5', slate: '9fa9c0', wood: 'cfd4de',
        petal: 'e6cfd7', flower: 'd49aa8', red: 'b46879', wine: '6b4560',
        straw: 'e9e0c9', light: 'fbf8ef',
      },
      sunlight: [1.08, .98, .90], shade: [.72, .78, 1.00],
      dusk: ['929bc2', .58], halo: [-.04, -.08],
      leafy: 1, hills: 1, clouds: .35, still: 1,
    },
  },
  // The arches stand in pairs, and the trail leads between them. With its reflection, each pair closes to a ring, and the sun stands in the gap.
  landmarks: { choir: { at: [1552, 0], turn: 0 } },
  // A rhythm: shore, nothing, garden, choir, nothing, shore.
  plants: ({ biotope, kit, flora, ease }) => {
    const beach = ({ meters }) => meters > 1382 ? 0 : ease(1383, 1371, meters)
    const garden = ({ meters }) => meters < 1448 || meters > 1532 ? 0 : ease(1450, 1468, meters) * ease(1532, 1524, meters)
    const ramp = ({ meters }) => meters < 1452 || meters > 1530 ? 0 : ease(1455, 1518, meters)
    const out = ({ meters }) => meters < 1644 || meters > 1712 ? 0 : ease(1644, 1656, meters) * ease(1714, 1700, meters)
    // Snow begins as a few small white patches and grows until they touch.
    const snowA = ({ meters, noise }) => {
      if (meters < 1650 || meters > 1714) return 0
      const c = ease(1656, 1704, meters), s = 2.8 + 10 * c
      return (.8 + .2 * c) * ease(.64 - .30 * c, .80 - .22 * c, noise(s, 2))
    }
    const snowB = ({ meters, noise }) => {
      if (meters < 1670 || meters > 1714) return 0
      const c = ease(1674, 1706, meters), s = 3.2 + 7 * c
      return (.65 + .35 * c) * ease(.66 - .28 * c, .82 - .22 * c, noise(s, 5))
    }
    return biotope('Opal Shallows')
      .ground({ soil: { kind: 'sand', tint: 'wood', light: 'stone', shade: 'slate' },
                patch: { kind: 'shell', tint: 'wood', light: 'stone', shade: 'petal' },
                share: .3, size: 7, rock: 'beds', way: 'wood' })
      .floor({ light: ({ meters, noise }) => meters < 1380 ? .5 * ease(.42, .62, noise(11)) : snowA({ meters, noise }),
               straw: ({ meters, noise }) => meters < 1380 ? .45 * ease(.48, .64, noise(8, 3)) : 0,
               foam: ({ meters, water, noise }) => meters < 1382 ? (water < 2.5 ? .5 : 0) : snowB({ meters, noise }),
               mint: ({ meters, noise }) => meters > 1646 && meters < 1680 ? .5 * ease(1646, 1654, meters) * ease(1680, 1666, meters) * ease(.60, .78, noise(5, 8)) : 0,
               stain: ({ meters, noise }) => meters > 1644 ? .55 * ease(.34, .58, noise(9)) * ease(1702, 1664, meters) : 0,
               slate: ({ meters, noise }) => meters > 1644 ? .45 * ease(.42, .62, noise(7, 4)) * ease(1702, 1666, meters) : 0 })
      // Shells, a few pale stones, and wet stones on the far shore.
      .rocks(kit.shell({ size: 1 }), { apart: 3.2, size: [.14, .3], patches: 8, share: .38, wet: .2,
        dense: ({ meters }) => meters > 1328 && meters < 1386 ? .55 : 0, clear: .2, reach: 38, name: 'shell' })
      .rocks(kit.mossrock({ size: 1 }), { apart: 15, size: [.35, .65], patches: 14, share: .22, wet: .2,
        dense: ({ meters }) => meters > 1330 && meters < 1378 ? .4 : 0, clear: 1.4, reach: 85, name: 'beach stone' })
      .rocks(kit.mossrock({ size: 1 }), { apart: 6.0, size: [.42, .85], patches: 14, share: .30, wet: .15,
        dense: ({ meters }) => meters > 1650 && meters < 1714 ? .75 : 0, clear: .55, reach: 85, name: 'wet stone' })
      // A few tall spires and red branches in the garden at the sides, richer toward the choir.
      .trees(kit.spire(), { apart: 11, size: [.5, .85], patches: 14, share: .22, wet: .45,
        dense: ({ meters }) => meters > 1490 && meters < 1528 ? .25 + .75 * ramp({ meters }) : 0,
        clear: 4.2, reach: 130, name: 'spire' })
      .bushes(flora.chimes, { apart: 3.6, size: [.6, 1.0], patches: 10, share: .42, wet: .45,
        dense: ({ meters }) => meters > 1460 && meters < 1528 ? .2 + .8 * ramp({ meters }) : 0,
        clear: 2.2, reach: 105, name: 'chimes' })
      // Leaves that float, thickest just before the arches, and none at all in the choir.
      .cover(kit.lily(), { on: 'water', apart: 1.0, size: [.9, 1.9], patches: 7, share: .62,
        dense: ({ meters }) => meters < 1452 || meters > 1530 ? 0 : .18 + .82 * ease(1455, 1518, meters),
        clear: -.2, reach: 75, name: 'lily pad' })
      // The leaves come back as ice: the same floating shapes, but pale, flat and rimmed with white.
      .cover(kit.lily().edit('bloom', b => b.where(() => false)).marks('plain').tint('mint').shade('slate').fade('foam'),
        { on: 'water', apart: 1.05, size: [1.8, 3.3], patches: 8, share: .6,
          dense: ({ meters }) => meters > 1596 ? ease(1598, 1640, meters) : 0, clear: .35, reach: 120, name: 'floe' })
      // A first thin skin of ice that closes in flat pale plates on the open water before the floes thicken.
      .cover(kit.slate({ size: 1.7 }).marks('plain').tint('mint').shade('water').fade('foam'),
        { on: 'water', apart: 1.1, size: [.35, .9], patches: 8, share: .58,
          dense: ({ meters }) => meters < 1590 || meters > 1646 ? 0 : ease(1590, 1606, meters) * ease(1646, 1630, meters),
          clear: .45, reach: 110, name: 'skim' })
      // Reeds caught standing in the new ice: stiff, pale, and dark against the floes.
      .herbs(kit.reedbed({ height: 1.35, stalks: 8 }), { apart: 2.0, size: [.75, 1.1], patches: 7, share: .4, wet: .6,
        dense: ({ meters }) => meters < 1594 || meters > 1647 ? 0 : ease(1594, 1612, meters),
        clear: 1.1, reach: 95, name: 'frozen reed' })
      // Flowers that stand in the water, each rise of the way a little richer.
      .herbs(kit.blooms({ height: 1.2, stems: 8, tint: 'flower', heart: 'light' }), { apart: 1.5, size: [.9, 1.45], patches: 9, share: .42, wet: .5,
        dense: ({ meters }) => meters > 1466 && meters < 1528 ? .3 + .7 * ramp({ meters }) : 0,
        clear: 1.1, reach: 58, name: 'pink flowers' })
      .herbs(kit.cupflower({ height: 1.6, cup: .55, tint: 'petal' }), { apart: 2.1, size: [.9, 1.45], patches: 8, share: .36, wet: .5,
        dense: ({ meters }) => meters > 1476 && meters < 1528 ? .25 + .75 * ramp({ meters }) : 0,
        clear: 1.4, reach: 85, name: 'cup flowers' })
      .herbs(kit.reedbed({ height: 1.5 }), { apart: 3.0, size: [.8, 1.15], patches: 8, share: .3, wet: .45,
        dense: ({ meters }) => meters > 1484 && meters < 1528 ? .18 + .82 * ramp({ meters }) : 0,
        clear: 1.8, reach: 95, name: 'garden reed' })
      .herbs(kit.lampflower({ height: 1.7 }), { apart: 5.2, size: [.8, 1.2], patches: 8, share: .32, wet: .5,
        dense: ({ meters }) => meters > 1482 && meters < 1528 ? .25 + .75 * ramp({ meters }) : 0,
        clear: 2.0, reach: 110, name: 'lamp flowers' })
      // Dry grass and driftwood on the beach, sparse pale grass on the wet shore.
      .herbs(kit.tussock({ height: .95, blades: 16, heads: 5, tint: 'straw' }), { apart: 1.15, size: [.8, 1.35], patches: 8, share: .55, wet: .05,
        dense: ({ meters }) => meters > 1326 && meters < 1362 ? .85 * ease(1362, 1352, meters) : 0, clear: .25, reach: 65, name: 'dry grass' })
      .herbs(kit.tussock({ height: .58, blades: 12, heads: 2, tint: 'slate' }), { apart: 1.3, size: [.75, 1.2], patches: 16, share: .32, wet: .05,
        dense: ({ meters }) => meters > 1650 && meters < 1714 ? .85 * ease(1650, 1658, meters) * ease(1714, 1700, meters) : 0, clear: .2, reach: 55, name: 'wet grass' })
      .bushes(kit.tussock({ height: .82, blades: 15, heads: 3, tint: 'slate' }), { apart: 2.6, size: [.8, 1.15], patches: 18, share: .24, wet: .05,
        dense: ({ meters }) => meters > 1652 && meters < 1710 ? .7 * ease(1652, 1660, meters) * ease(1710, 1696, meters) : 0, clear: .35, reach: 75, name: 'frost bush' })
      .cover(kit.tussock({ height: .28, blades: 8, heads: 0, tint: 'slate' }), { apart: 1.0, size: [.6, 1.0], patches: 16, share: .30, wet: 0,
        dense: ({ meters }) => meters > 1650 && meters < 1714 ? .6 * ease(1650, 1656, meters) * ease(1714, 1701, meters) : 0, clear: .05, reach: 32, name: 'frost tuft' })
      .herbs(kit.fallenbranch({ long: 2.8 }), { apart: 12, size: [.7, 1.1], patches: 12, share: .3, wet: .15, clear: .9, reach: 75,
        dense: ({ meters, water }) => ((meters > 1346 && meters < 1384) || (meters > 1648 && meters < 1708)) && water < 6 ? .55 : 0, name: 'driftwood' })
      // Pebbles and seaweed only at the waterline, dry tufts on the sand.
      .cover(kit.shingle(), { apart: .95, size: [.45, .8], patches: 6, share: .45, wet: .25, clear: -.1, reach: 23,
        dense: ({ meters, water }) => ((meters > 1330 && meters < 1381) || (meters > 1650 && meters < 1708)) && water < 7 ? .4 * ease(8, 2, water) : 0, name: 'shingle' })
      .cover(kit.litter({ tints: ['stain', 'wine', 'under'] }), { apart: .85, size: [.7, 1.2], wet: .15, clear: -.2, reach: 25,
        dense: ({ meters, water }) => ((meters > 1340 && meters < 1384) || (meters > 1644 && meters < 1708)) && water < 2 ? .6 : 0, name: 'seaweed' })
      .cover(kit.tussock({ height: .34, blades: 8, heads: 0, tint: 'straw' }), { apart: 1.1, size: [.7, 1.15], patches: 6, share: .4, wet: 0, clear: .25, reach: 25,
        dense: ({ meters, water }) => meters > 1328 && meters < 1379 && water > 1.5 ? .4 : 0, name: 'dry tuft' })
      // Real snow lies on the white patches: single heaps at first, and from 1690 on so many that they touch each other.
      .cover(kit.snowpatch({ wide: 1.25 }), { apart: 1.25, size: [.45, 1.5], dense: f => f.meters > 1652 && f.meters < 1716 ? f.noise ? Math.min(1, 1.5 * Math.max(snowA(f), snowB(f))) * ease(1652, 1664, f.meters) : .5 * ease(1656, 1700, f.meters) : 0, clear: .12, thick: 1, reach: 60, triangles: 1500, name: 'first snow' })
  },
  // The small one stands beside the shoes, and looks at them.
  shows: [{ from: 1356, to: 1377, at: [1376.6, 3.3], looks: [1377.2, 1.75] }],
  // Three have gone into the water here, and left their shoes. One of them is a child. The note at 1664 meters, on the other side, is about these shoes.
  things: [
    ['shoes', [1377.2, 1.75, 200], { size: 1.3, seen: 70, room: 1.1 }],
    ['driftwood', [1352, -2.7, 35], { size: 1.1, seen: 80, room: 1.5 }],
    ['driftwood', [1671, -3.2, 120], { size: 1.0, seen: 80, room: 1.4 }],
    // Somebody with a hat stands knee-deep far out, alone, looking at one warm lantern. One sees them twice.
    ['watchlight', [1436, -12, 120], { size: 1.45, seen: 210, room: 1.2 }],
    // Reeds caught standing in the new ice, each with a pale collar where it enters the water.
    ['frozenreed', [1612, -2.6], { size: 1.2, seen: 85, room: 1.2, up: .26 }],
    ['frozenreed', [1628, 2.5], { size: 1.1, seen: 85, room: 1.2, up: .26 }],
    ['frozenreed', [1640, -2.1], { size: 1.25, seen: 85, room: 1.2, up: .26 }],
    // One leaf from the warm water has stayed in the clear ice until spring.
    ['trapped', [1642, .9], { size: 1.05, seen: 95, room: 1.8, up: .26 }],
    // Bare footprints, out of the water at 1649, past the note, towards the white plain.
    ['barewalk', [1655.6, .48], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1662, .8], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1670, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1678, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1686, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1694, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    // Two prints where the walker stepped off the trail to the note.
    ['barestep', [1663.7, 1.35, 90], { size: 1.0, seen: 30, room: 0, up: .02 }],
    ['barestep', [1664.5, 1.62, 80], { size: 1.0, seen: 30, room: 0, up: .02 }],
  ],
  models: {
    shoes: ({ kit }) => kit.shoes(),
    driftwood: { make: ({ kit }) => kit.fallenbranch({ long: 2.8 }), swap: { wood: 'bark' } },
    watchlight: ({ kit, part, points }) => part('watchlight')
      .emit(kit.neighbor({ tint: 'straw', shade: 'wine', wears: true, lamp: false }), points([[0, 0, 35]]))
      .emit(kit.lantern({ drop: [.45, 1.3] }).lift(.2), points([[.9, .55, 0]])),
    // A clump of stiff reeds with a collar of ice at the waterline and rime on the tips.
    frozenreed: ({ part, points }) => {
      const stem = part('stem').shape(({ i }) => {
        const h = [1.25, 1.05, .82, 1.4, .92][i % 5], a = i * 1.7
        const tx = .15 * Math.sin(a), tz = .15 * Math.cos(a)
        return tube([[0, -.08, 0], [tx * .28, h * .45, tz * .28], [tx, h, tz], [tx + .06 * Math.cos(a), h + .12, tz - .06 * Math.sin(a)]], u => .023 - .012 * u).sides(5).steps(7)
      }).marks('plain').tint('slate').shade('deep').fade('mint')
      const collar = part('collar').shape(({ i }) => {
        const r = [.22, .16, .12][i % 3]
        return tube(Array.from({ length: 13 }, (_, k) => { const t = k / 12 * Math.PI * 2; return [r * Math.sin(t), .012 + .018 * Math.sin(t * 3), r * Math.cos(t)] }), .034).sides(5).steps(20)
      }).marks('plain').tint('foam').shade('mint')
      return part('frozenreed')
        .emit(stem, points([[0, 0, 0], [.12, .1, 40], [-.1, .14, 110], [.04, -.08, 200], [-.13, -.04, 280]]))
        .emit(collar, points([[0, 0, 0], [.1, .12, 0], [-.08, -.06, 0]]))
        .emit(part('bud').shape(stone({ width: .055, height: .1, depth: .055, cuts: 6, block: 2.5, soft: .05, seed: 21 })).marks('plain').tint('mint').shade('slate').lift(1.08), points([[.03, .02, 0]]))
    },
    // A dark leaf caught in a pale sheet of ice, with a collar of frost, bubbles and one white crack across it.
    trapped: { walls: false, detail: .85, make: ({ part, points }) => part('trapped')
      .emit(part('ice').shape(stone({ width: 2.5, height: .04, depth: 2.0, cuts: 12, block: 3, soft: .06, seed: 77 })).marks('plain').tint('mint').shade('water').lift(.004), points([[.04, .04, 20]]))
      .emit(part('leaf').shape(pad({ size: 1.75, slit: 34, rim: .04 })).marks('leaf').tint('moss').shade('under').fade('mint').turn(40).lift(.042), points([[0, 0, 0]]))
      .emit(part('rim').shape(tube(Array.from({ length: 13 }, (_, k) => { const t = k / 12 * Math.PI * 2; return [.92 * Math.sin(t), .055 + .01 * Math.sin(3 * t), .92 * Math.cos(t)] }), .03).sides(5).steps(20)).marks('plain').tint('foam').shade('mint'), points([[0, 0, 0]]))
      .emit(part('bubbles').shape(({ i }) => stone({ width: [.07, .05, .036, .03][i], height: .012, depth: [.07, .05, .036, .03][i], cuts: 5, block: 2.2, soft: .04, seed: 80 + i })).marks('plain').tint('foam').shade('mint').lift(.085),
        points([[.42, -.3, 0], [.55, -.12, 0], [.63, .06, 0], [.5, .22, 0]])) },
    // A run of bare footprints, heels and five toes, pressed into frost and snow.
    barewalk: { walls: false, make: ({ part, points }) => {
      let g = part('barewalk')
      for (let i = 0; i < 14; i++) { const z = -3.9 + i * .6, side = i % 2 ? -1 : 1; g = g.emit(bareFoot(part, points, side), points([[side * .055, z, side * 4]])) }
      return g
    } },
    barestep: { walls: false, make: ({ part, points }) => bareFoot(part, points, 1) },
  },
  dress: {
    tussock: { soft: true },
    lantern: { swap: { flower: 'straw' } },
    fallenbranch: { soft: true, swap: { wood: 'bark' } },
    shingle: { soft: true },
  },
  // The arches stand in the water, and the water laps against their feet.
  sounds: [{ at: [1552, 0], what: 'lap' }],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1664, 2, 'I took my shoes off this morning. I do not know where they are now, and I do not miss them.'],
  ],
}
