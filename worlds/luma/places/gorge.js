// 2. First Light, from 90 to 330 meters, 6:12. "The stone is still cold. The light is not."
// What stays with you: the sun in the gate.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  land: {
    // Between these meters the land below holds. At both ends it goes over into the usual one, within `fade` meters.
    from: 82, to: 306, fade: 16,
    /**
     * The floor. left, right: how far it reaches to each side. rise: within how many meters the side goes up, so a small number is a steep wall. wall: how high it goes.
     * low: how high the floor lies above the water. rough: how high its bumps are.
     */
    //        m   left right rise wall  low rough
    floor: [[  82, 13,   13,  22,  13, 1.1, .7],
            [  98,  5,    6,  11,  19,  .8, .5],
            [ 112,  3.4,  5,   8,  23,  .6, .3],
            [ 128,  3,    5.5, 8,  25,  .55, .25],
            [ 143,  4.5,  5,   8,  25,  .6, .3],
            [ 156, 12,   13,   9,  25,  .8, .4],
            [ 172, 13,   15,  10,  24,  .9, .5],
            [ 200, 14,   20,  11,  24, 1.0, .6],
            [ 228, 14,   16,  11,  23, 1.0, .6],
            [ 250, 13,    7,   9,  21, 1.0, .5],
            [ 276, 14,    9,  12,  18, 1.2, .7],
            [ 306, 34,   34,  20,  15, 1.7, 1]],
    /** How many ledges the rock has. */
    ledges: 3,
    /** Rooms beside the way: at, r. With turn and long, a room is a gorge of its own: in which direction it leads, in degrees on the map as for the sun, and how far. */
    rooms: [{ at: [198, 16], r: 23 }, { at: [236, -8], turn: -35, long: 88, r: 6.5 }],
    /** mounds: [{ at, r, flat, high }]: round hills. r: how far they reach. flat: how wide their top is. */
    /** Standing water: from one place to another, r meters wide on each side, deep in the middle. bank: within how many meters the shore rises. */
    pools: [{ at: [[189, 12], [203, 15]], r: 7.5, deep: 1.3, bank: 4 },
            { at: [[136.5, -3.1], [147, -3.6]], r: 1.5, deep: .7, bank: 1.5 },
            { at: [[181.5, -10.9], [186, -10.5]], r: 2.9, deep: .8, bank: 3.4 }],
    /** Plants stand in groups, and chance says where. Here there has to be one: r meters wide on each side, and deep: 1 if the tall ones may stand in its middle. */
    groves: [{ at: [177.5, -12.5], r: 5, deep: .9 }, { at: [190.5, -13], r: 5.5, deep: 1 }, { at: [178.8, -8.4], r: 2.6, deep: .55 }],
    /** Free lines of sight, from a place to another one, or in a direction. Within `wide` meters of them, nothing grows taller than `high` meters. */
    views: [{ from: [100, 0], to: [132, 0], wide: 1.8, high: .7 },               // round the corner
            { from: [126, 0], turn: 11, long: 115, wide: 3.4, high: .8 },        // the sun in the gate
            { from: [168, 0], to: [214, 15], wide: 5, high: .8 },                // the tree
            { from: [170, 0], to: [196, 27], wide: 6, high: .8 },                // the house
            { from: [186, 4], to: [204, 14], wide: 9, high: .8 },                // the whole pond
            { from: [228, 0], to: [164, 0], wide: 4, high: .8 },                 // back to the gate
            { from: [232, 0], turn: -35, long: 92, wide: 3.5, high: .8 },        // the sun in the side gorge
            { from: [220, 0], to: [300, 0], wide: 4, high: .8 }],                // through the arch
  },
  light: {
    /** How much the still water mirrors, from 0 to 1. While it does, everything above the water is drawn twice. */
    mirror: [[100, 0], [112, 1], [236, 1], [250, 0]],
    lowmist: [[165, 0], [171, .6], [209, .6], [215, 0]],                          // it is twelve minutes past six, and one should see that
    /** The light. turn: from where the sun shines, in degrees, 0 is straight ahead on the map. high: how high it stands. power: how strong it is. */
    //        m   turn high power mist
    sky:   [[  70,  11,   5, .16, 1],            // the Hollow ends as it began, blue. Its light is in hollow.js
            [  96,  11,   5, .7,  1.0],
            [ 164,  11,   5, .95,  .9],
            [ 184, -14,  10, 1,    .9],
            [ 230, -36,  15, 1,    .85],
            [ 264, -39,  19, 1,    .35],          // behind the arch the air is clear, and one sees the wheel of the next chapter
            [ 302, -40,  19.5, 1,  .38]],
    /** The colors of light and air. From one line to the next, one mood goes over into the other one. A name that is not below is a palette, with white light. */
    moods: [[70, 'hollow/blue'], [94, 'cold'], [128, 'cold'], [150, 'gate'], [168, 'gate'], [190, 'basin'], [302, 'basin']],
  },
  moods: {
    cold: { of: 'First Light', colors: { sky: '5a78b4', haze: 'c7a4b8', sun: 'ffd9a0', cliff: '6f6aa6', far: '9a8fc0' }, sunlight: [1.12, .82, .55], shade: [.66, .76, 1], dusk: ['6f7fb6', .8], halo: [-.06, -.12], leafy: 1, hills: 1 },
    gate: { of: 'First Light', colors: { sky: '6f93cc', haze: 'ffb387', sun: 'fff0c8', cliff: '9a7fb4' }, sunlight: [1.12, .86, .6], shade: [.72, .8, 1.02], dusk: ['8a86bf', .9], halo: [-.02, -.16], leafy: 1, hills: 1 },
    basin: { of: 'First Light', colors: {}, sunlight: [1.06, .95, .78], shade: [.85, .92, 1.03], dusk: ['b3a6d6', .7], halo: [0, -.1], leafy: 1, hills: 1 },
  },
  colors: {
    'First Light': { sky: '7fb0e2', haze: 'ffd8ae', sun: 'fff1cf', far: 'c9b2d6', cliff: 'a58fc6', range: '7c74b4', ridge: '4c4a88', dark: '272a5c', ink: '17183a', bark: '5b3a66', barkHi: '8d5f8c', lawn: 'a9d39a', turf: '58b08f', under: '2a6f86', deep: '1c3f70',
      moss: '8fcf8a', mint: 'd3f2b0', water: '3f9fc0', foam: 'c9f2ea', stone: 'f6dcc4', slate: 'b98aa6', wood: 'f0b98c', stain: '8f5a7d', petal: 'ffb8b0', flower: 'ff7a6b', red: 'cf4668', wine: '6c2858', straw: 'ffdf9a', light: 'ffe9a0' },
  },
  // The groups, the meadow and the reeds of First Light are written in planting.js. This is what grows between them, beside the trail, and on the rock.
  // On the rock there are a few lush places, and much calm between them, since the light needs large surfaces. The flowers are pale: coral belongs to the tree and to the one who lives there.
  plants: ({ biotope, kit, by, front }) => biotope('Gorge')
    .rocks(kit.crag({ size: 3, layers: 5, lean: .15 }), { apart: 3.2, on: 'wall', patches: 15, share: .2, size: [.5, 1], clear: .4, lean: 0, thick: 0, reach: 95, name: 'step' })
    .rocks(kit.crack(), { apart: 12, on: 'wall', dense: .3, size: [1, 1.8], clear: -1, flat: true, solid: 0, thick: 0, shadow: false, reach: 60, name: 'crack' })
    .bushes(kit.fernlet(), { apart: 1.5, on: 'wall', patches: 13, share: .16, lean: .8, size: [.6, 1.2], thick: 0, reach: 60, triangles: 320, name: 'wall fern' })
    .bushes(kit.fernlet(), { around: 'step', on: 'top', apart: 1.1, size: [.6, 1.1], dense: .8, thick: 0, reach: 70, name: 'step fern' })
    .hanging(kit.climber({ long: 2.4, wide: 1.6 }), { around: 'step', on: 'front', apart: 1.4, dense: .6, reach: 80, name: 'step climber' })
    .bushes(...front({ size: [.7, 1.35], patches: 7, share: .34, dense: ({ way }) => .5 + .5 * by(way, 5) }))
    .bushes(kit.broadleaf({ height: .85 }), { apart: 1.3, patches: 6, share: .36, name: 'broadleaf' }).bushes(kit.fernlet(), { apart: 1.05, patches: 5, share: .42, dense: ({ foot }) => .5 + .5 * by(foot, 4), name: 'fernlet' })
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: .75, patches: 8, share: .2, reach: 45, name: 'pale blooms' }).herbs(kit.mosscushion(), { apart: 1.2, dense: ({ foot }) => .1 + .5 * by(foot, 2), name: 'mosscushion' })
    .cover(kit.tussock(), { apart: .7, patches: 5, share: .52, reach: 30, name: 'tussock' }).cover(kit.shingle(), { apart: .8, size: [.5, .8], dense: ({ way }) => way > .8 && way < 1.9 ? .5 : 0, reach: 18, clear: -.2, name: 'pebbles', triangles: 420 }),
  things: [
    ['cablegate', [164, 0], { seen: 170, room: 9 }],
    // It stands on the slope of the bank, so it has to be a meter deep in the ground. Otherwise its foot hovers above the water on one side.
    ['greattree', [214, 15], { up: -1, seen: 230, room: 4 }],
    ['spring', [191, -8.6], { faces: 'way', size: 1.25, seen: 70, room: 1.4 }],
    ['bench', [187, -6.4], { faces: 'way', size: 1.15, seen: 80, room: .9 }],
    ['stilthouse', [196, 28], { faces: 'way', seen: 200, room: 4 }],
    ['jetty', [195, 23], { faces: 'way', seen: 160, room: 2 }],
    ['rootspan', [256, -3], { seen: 200 }],
    ['crossing', [107, -.8, 4], { seen: 110, up: 7.5, lean: -6 }],                 // a tree that has fallen across the narrow part
    ['rock under it', [107, -.8, 4], { seen: 110, up: 7.5, lean: -6 }],
    // Stones and ferns at both edges that the water falls over, so that nobody sees where it begins.
    ...[[182.4, -15, 1.5, 20], [184.9, -15.1, 1.3, 130], [182.1, -19.4, 1.3, 70], [184, -19.5, 1.5, 200]].map(([m, off, size, turn]) => ['mossrock', [m, off, turn], { size, seen: 120 }]),
    ...[[182, -14.7, 1.3], [185.4, -14.8, 1.5], [184.6, -19, 1.4]].map(([m, off, size]) => ['fernlet', [m, off], { faces: 'way', size, seen: 100 }]),
    // Ivy in the narrow part. rim: it hangs over the first edge of the rock that is higher than so many meters.
    ...[[100, -1, 8, 1.1], [116, -1, 9, 1], [119, 1, 11, 1.2], [131, 1, 7, .9], [140, -1, 8, 1.1]].map(([m, side, rim, size]) => ['ivy', [m, side], { rim, seen: 95, size }]),
  ],
  models: { 'rock under it': ({ kit }) => kit.ledgepair({ left: 6, right: 7.3 }) },
  // The waterfall on the left, from the upper ledge into its small pool.
  sounds: [{ at: [183, -14], what: 'fall' }],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [132, -1.8, 'There was a small one with a lamp in the hollow. It did not want to come with us. It kept looking back the way we had come, as if somebody was missing.'],
  ],
}
