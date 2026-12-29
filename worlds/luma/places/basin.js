// 8. Where the Large Ones Lay Down, from 2110 to 2500 meters, 18:18. "They came here on purpose."
// What stays with you: the last sun of the day touches only the bones, and everything else is already blue.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
import { orb } from '../../lib/shapes.js'

/** What is left of the snow: it melts in round lobes, and it is white like nothing else here, and blue in the shade. */
const snow = (part, points, wide) => { const lobe = (size, seed) => part('lobe').shape(orb({ size, squash: .17, bumps: .10, seed })).marks('plain').tint('#f4f6ff').shade('#a3aee8')
  return part('snow').emit(lobe(.62 * wide, 3), points([[0, 0, 0]])).emit(lobe(.42 * wide, 5), points([[.40 * wide, .12 * wide, 50], [-.42 * wide, .10 * wide, 130]])).emit(lobe(.28 * wide, 8), points([[.14 * wide, -.36 * wide, 20], [-.70 * wide, -.06 * wide, 80], [.66 * wide, -.10 * wide, 200]])) }
export default {
  land: {
    from: 2160, to: 2480, fade: 22, ledges: 2, thick: .7,
    //        m    left right rise wall  low rough
    floor: [[2160, 28,   28,   18,  16,  1.6, .7],
            [2188, 12,   12,   14,  20,  1.3, .45],
            [2200,  6,    6,   10,  24,  1.1, .35],
            [2222,  3.8,  3.8,  6,  25,  1.0, .3],
            [2235,  3,    3,    4,  26,  1.0, .25],
            [2248,  3.1,  3.1,  4,  24,  1.05, .25],
            [2256,  3.2,  3.2,  6,  14,  1.05, .25],
            [2262,  3.2,  3.2,  7,  10,  1.05, .25],
            [2270,  4,    4,    8,  7,   1.08, .28],
            [2274,  8,    7,   12,  5,   1.15, .3],          // low, or the sun lights a wall behind the ribs, and the eye goes there
            [2280, 30,   20,   28,  4,   1.25, .35],
            [2286, 42,   34,   30,  3.5, 1.35, .42],
            [2290, 50,   55,   32,  3.5, 1.4, .45],
            [2300, 52,   58,   32,  3.5, 1.45, .45],
            [2314, 48,   60,   32,  3.5, 1.5, .45],
            [2332, 42,   62,   32,  3.5, 1.5, .45],
            [2368, 30,   64,   32,  3.5, 1.5, .45],
            [2400, 34,   56,   32,  3.5, 1.5, .5],
            [2430, 22,   24,   24,  5,   1.55, .5],
            [2460, 18,   18,   18,  14,  1.7, .65],
            [2480, 28,   28,   18,  14,  1.9, .8]],
    rooms: [{ at: [2290, -18], turn: -70, long: 110, r: 4 },
            { at: [2368, 21], turn: -70, long: 110, r: 2.2 }],
    pools: [{ at: [[2283, -10.5], [2299, -11.5]], r: 3.4, deep: 1.0, bank: 4.2 }],
    // Groups every 20 to 30 meters, so the land is never a bare lawn.
    groves: [{ at: [2176, -9], r: 5, deep: .8 }, { at: [2192, 9], r: 5, deep: .8 },
             { at: [2210, 2.5], r: 2.2, deep: .5 }, { at: [2238, -2.5], r: 2.2, deep: .5 },
             { at: [2264, 2.5], r: 2.2, deep: .5 },
             { at: [2308, 11], r: 5, deep: .8 }, { at: [2326, -9], r: 5, deep: .8 },
             { at: [2344, 14], r: 5, deep: .8 }, { at: [2356, -8], r: 5, deep: .8 },
             { at: [2382, 9], r: 5, deep: .8 }, { at: [2404, -24], r: 3, deep: .6 },
             { at: [2412, 9], r: 5, deep: .8 }, { at: [2434, -8], r: 5, deep: .8 },
             { at: [2454, 9], r: 5, deep: .8 }, { at: [2472, -8], r: 4, deep: .7 }],
    views: [{ from: [2164, 0], to: [2202, 0], wide: 3.4, high: 1.1 },             // no leaf right in front of one's eyes on the way in
            { from: [2240, 0], to: [2290, -18], wide: 3.2, high: .75 },
            { from: [2262, 0], to: [2290, -18], wide: 3.2, high: .75 },
            { from: [2283, 0], to: [2299, -12], wide: 3.4, high: .7 },
            { from: [2290, 0], to: [2290, -18], wide: 3.6, high: .75 },
            { from: [2326, 0], to: [2368, 21], wide: 3.4, high: .75 },
            { from: [2368, 0], to: [2368, 21], wide: 3.6, high: .75 },
            { from: [2210, 0], to: [2262, 0], wide: 2.2, high: .7 },
            { from: [2400, 0], to: [2368, 21], wide: 3.2, high: .8 },
            { from: [2440, 0], to: [2480, 0], wide: 3.2, high: .8 }],
  },
  light: {
    mirror: [[2262, 0], [2274, 1], [2308, 1], [2320, 0]],
    //        m    turn   high power mist
    // It begins with the light of the snow and ends with the light of the Dark, so that the day never goes back.
    sky:   [[2090, 61, 8.5, .98, .66],
            [2160, 64.83, 9, .94, .67],
            [2255, -70,   6,     .95, .8],
            [2380, -70,   5.8,   .95, .85],
            [2420, -25,   5.5,   .62, 1.1],
            [2455, 22,    5.2,   .36, 1.4],
            [2470, 40,    6.5,   .18, 1.58],
            [2525, 24,    24,    .11, 2.1],
            [2560, 12,    29,    .07, 2.45]],
    moods: [[2090, 'white/line'], [2140, 'warm'], [2205, 'warm'], [2230, 'violet'], [2260, 'violet'],
            [2290, 'evening'], [2375, 'evening'], [2410, 'late'], [2440, 'late'],
            [2470, 'nightfall'], [2520, 'nightfall'], [2560, 'dark/gloom']],
  },
  moods: {
    warm: { of: 'Vermilion Basin', colors: {
        sky: '9cc4d0', haze: 'f8d2a2', sun: 'fff0c0',
        far: 'c99a90', cliff: 'b87a84', range: '90607c', ridge: '65406c', dark: '3b2a52', ink: '221a3c',
        bark: '5b3a64', barkHi: '8a507a', lawn: 'd99a6a', turf: 'c67a5c', under: '9a5868', deep: '6a3c60',
        moss: 'c99a68', mint: 'e8c49a', water: '4b78a0', foam: 'a8c8d8', slate: 'b88a8e', wood: 'c99a8a',
        stain: '8a5a78', petal: 'e8a8a0', red: 'c85a60', wine: '703050', straw: 'e8c080', light: 'fff0b8' },
      sunlight: [1.22, .95, .72], shade: [.74, .76, .94], dusk: ['d8a090', .75], halo: [0, -.1], leafy: 1, hills: 1 },
    violet: { of: 'Vermilion Basin', colors: {
        sky: '9a86c8', haze: 'd0a0b0', sun: 'ffe0b0',
        far: '9a7cbc', cliff: '8a5aa8', range: '704a98', ridge: '563a80', dark: '322658', ink: '1b1840',
        bark: '5a3a78', barkHi: '7e5298', lawn: '7a5aa8', turf: '6a4a98', under: '5a3f88', deep: '443270',
        moss: '8660b0', mint: 'b08ac8', water: '4a5098', foam: '9898d0', slate: '9470a8', wood: '765a8a',
        stain: '5e4478', petal: 'a06ea8', red: 'a04a78', wine: '5a2a60', straw: 'b08cb8', light: 'ffe0c0' },
      sunlight: [1.28, .84, .62], shade: [.54, .56, 1.04], dusk: ['9780b8', .82], halo: [-.02, -.12], leafy: 1, hills: 1 },
    evening: { of: 'Vermilion Basin', colors: {
        sky: '5f79b8', haze: 'c79a9a', sun: 'ffd9a8',
        far: '5a6aa8', cliff: '4b5aa0', range: '3d4a88', ridge: '2f3972', dark: '1e2550', ink: '141838',
        bark: '35437c', barkHi: '4d5fa0', lawn: '3b4f9a', turf: '304488', under: '263a7a', deep: '1b2c60',
        moss: '4258a2', mint: '6f86c4', water: '2b4f98', foam: '7ea0d8', slate: '52629c', wood: '4a568c',
        stain: '3a4480', petal: '4a5e9e', red: '3d4a8a', wine: '242f66', straw: '4b5f9c', light: 'ffe8bc' },
      sunlight: [1.3, .86, .55], shade: [.42, .55, 1.02], dusk: ['6a6ab0', .85], halo: [-.03, -.15], leafy: 1, hills: 1 },
    late: { of: 'Vermilion Basin', colors: {
        sky: '3f4a88', haze: '8f7e9e', sun: 'd9b090',
        far: '35417a', cliff: '2a3a7c', range: '222f6a', ridge: '1a2456', dark: '10183c', ink: '0a0e26',
        bark: '202a58', barkHi: '34447c', lawn: '25357a', turf: '1e2c68', under: '17255a', deep: '111c46',
        moss: '2c3f84', mint: '445a9c', water: '1e3a78', foam: '5070a8', slate: '2f4076', wood: '2a3566',
        stain: '222b58', petal: '34407a', red: '2a3470', wine: '181f50', straw: '3a4a80', light: 'e8c8a8' },
      sunlight: [1.05, .7, .45], shade: [.34, .46, .95], dusk: ['5a5a98', .7], halo: [-.04, -.18], leafy: .6, hills: 1 },
    nightfall: { of: 'The Dark', colors: {
        sky: '23224e', haze: '4a4a86', sun: '8f8ad0',
        far: '1c2750', cliff: '1c2750', range: '151f44', ridge: '101838', dark: '0a0e26', ink: '060818',
        bark: '161d42', barkHi: '242e56', lawn: '1c2552', turf: '151d44', under: '101738', deep: '0c1230',
        moss: '202b5a', mint: '2e3a6a', water: '14274e', foam: '364878', slate: '222b52', wood: '1a2146',
        stain: '151b3c', petal: '222a4e', red: '24284e', wine: '10142e', straw: '303a62', light: '6a6a9c' },
      sunlight: [.65, .62, .9], shade: [.45, .52, 1.02], dusk: ['3a3870', .5], halo: [0, 0], leafy: 0, hills: 1 },
  },
  plants: ({ book, kit, flora, by, front, finds }) => book.steppe.without('oats', 'mossrock')
    .change('bramble', { apart: 1.8, patches: 10, share: .45 })
    .change('bottletree', { apart: 9, size: [.9, 1.6] })
    .change('broadleaf', { apart: 1.25, patches: 7, share: .5, size: [1, 1.6] })
    .change('tubes', { apart: 1.4, patches: 10, share: .24, dense: .75 })
    .trees(flora.rosette, { apart: 4.2, size: [.75, 1.25], patches: 11, share: .3, name: 'rosette' })
    .trees(kit.trumpet({ height: 3.1 }), { apart: 4.8, size: [.7, 1.5], patches: 12, share: .32, name: 'trumpet' })
    .trees(kit.fernpalm({ height: 3.2 }), { apart: 6.5, size: [.65, 1.15], patches: 11, share: .26, name: 'fernpalm' })
    .bushes(...front({ size: [1.1, 2], apart: 1.7, patches: 10, share: .5, dense: ({ way }) => .55 + .45 * by(way, 5) }))
    .bushes(kit.fernlet({ height: .85 }), { apart: 1.0, patches: 6, share: .5, name: 'fernlet' })
    .bushes(flora.rosette, { apart: 2.0, patches: 9, share: .34, name: 'rosette low' })
    .herbs(kit.blooms({ tint: 'flower', heart: 'stone' }), { apart: .75, patches: 8, share: .3, name: 'warm blooms' })
    .herbs(kit.mosscushion(), { apart: 1.2, patches: 6, share: .4, name: 'mosscushion' })
    .cover(kit.tussock({ tint: 'straw' }), { apart: .65, patches: 4, share: .65, name: 'low tussock' })
    .cover(kit.shingle(), { apart: 1.4, size: [.6, .9], dense: ({ way }) => .5 * by(way, 3), name: 'pebbles', triangles: 420 })
    .rocks(...finds(kit.skull({ size: 1.2 }), kit.jug(), kit.monolith({ height: 1.8 }), kit.shell())),
  models: {
    // The last snow lies in the long shadows behind the white plain. Each patch is smaller than the one before, and a flower comes up through the third one.
    snow1: ({ part, points }) => snow(part, points, 1.7),
    snow2: ({ part, points }) => snow(part, points, 1.0),
    snow3: ({ kit, part, points }) => part('lastsnow').emit(snow(part, points, .6)).emit(kit.blooms({ height: .4, stems: 3, tint: 'flower', heart: 'sun' }).lift(.05), points([[.05, .02, 40]])),
    bedrolls: ({ kit }) => kit.blankets({ slept: ['rolled', 'rolled', 'rolled', false], wide: 40, handle: 90 }),
    cart: ({ kit }) => kit.cart(),
    theirhat: ({ kit, part, points }) => part('theirhat').emit(kit.boulder({ size: .5 })).emit(kit.hat({ ribbon: 'red' }).lift(.4), points([[0, 0, 0]])),
  },
  things: [
    ['snow1', [2116.5, -2.7, 12], { seen: 90 }],
    ['snow2', [2123.5, 2.2, -30], { seen: 80 }],
    ['snow3', [2130.5, -1.6, 20], { seen: 70 }],
    // The three who are always one step ahead have stopped here. Their fire still burns (cast.js), and one should see from the trail that they cannot be far.
    ['cart', [2293.5, -16.9, 215], { seen: 130, room: 1.2 }], ['theirhat', [2290.7, -15.4, 30], { seen: 70, room: .6 }], ['bedrolls', [2287.6, -16.4, 40], { seen: 100, room: 1.6 }],          // three are rolled up. The fourth one lies there, and beside it stands the cup from the snow
    ['hull', [2208, -27, 60], { seen: 220, room: 8 }],
    ['ribs', [2290, -18, 28], { size: .9, seen: 240, room: 5 }],
    ['fewribs', [2368, 21, 110], { seen: 180, room: 4 }],
  ],
  // The fire still burns under the ribs, and the cup from the snow stands beside the fourth blanket.
  sounds: [{ at: [2292.2, -15.7], what: 'fire' }, { at: [2287.1, -14.2], what: 'tea' }],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [2262, 2, 'They did not die here by accident. Each of them walked here when it was time, to lie with the others. The oldest of us stood before them for long, and then asked us to go slowly for a while.'],
  ],
}
