// What is composed by hand. The other chapters get their land from one line of numbers in valley.js and their plants from rules. A chapter that is listed here says more:
// how the floor widens and narrows, where the rock is steep, where a room opens, where water stands, and how the light goes along.
// These are plain lists, so that one can change a number and look (see the book "First Light" in the vault, and scripts/03-walk.mjs of the ticket LUMA-017).
//
// Places are [meters along the way, meters to the right of it]. To the left is below 0.

/** A value between the entries of a list [[meters, a, b, …], …]. It rests at every entry and goes over smoothly in between. k: which column. */
export function keyed(list, m, k) {
  if (m <= list[0][0]) return list[0][k]
  for (let i = 1; i < list.length; i++) if (m <= list[i][0]) { const a = list[i - 1], b = list[i], t = (m - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) }
  return list.at(-1)[k]
}

export const COMPOSED = {
  gorge: {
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
    /** How much the still water mirrors, from 0 to 1. While it does, everything above the water is drawn twice. */
    mirror: [[100, 0], [112, 1], [236, 1], [250, 0]],
    /** The light. turn: from where the sun shines, in degrees, 0 is straight ahead on the map. high: how high it stands. power: how strong it is. */
    //        m   turn high power mist
    sky:   [[  20, -60,  12, .22, 1.5],
            [  96,  11,   5, .7,  1.0],
            [ 164,  11,   5, .95,  .9],
            [ 184, -14,  10, 1,    .9],
            [ 230, -36,  15, 1,    .85],
            [ 264, -39,  19, 1,    .35],          // behind the arch the air is clear, and one sees the wheel of the next chapter
            [ 302, -40,  19.5, 1,  .38]],
    /** The colors of light and air. From one line to the next, one mood goes over into the other one. A name that is not below is a palette, with white light. */
    moods: [[20, 'Lantern Marsh'], [56, 'Lantern Marsh'], [94, 'cold'], [128, 'cold'], [150, 'gate'], [168, 'gate'], [190, 'basin'], [302, 'basin']],
  },
  /**
   * The Open Pasture. "Everybody is already up." After the gorge, this is the first place without walls. The trail climbs to a crest at 392 meters, and on the way up only the top of the wheel looks over it.
   * On the crest the land falls away, and one sees everything at once: the wheel, the herd, and the wind in the grass.
   */
  pasture: {
    from: 304, to: 640, fade: 22, ledges: 1,
    //        m    left right rise wall  low rough
    floor: [[ 304, 34,  34,  22,  13,  1.7, 1],
            [ 336, 24,  22,  26,  11,  4.6, .8],
            [ 366, 15,  14,  22,   8,  9.8, .6],
            [ 391,  9,   9,  18,   5, 13.5, .35],        // the crest, a saddle between two shoulders
            [ 403, 24,  24,  30,   5, 12.4, .3],
            [ 440, 66,  70,  34,   7,  3.8, .6],         // behind it the land falls away
            [ 464, 70,  76,  34,   8,  2.2, .8],
            [ 540, 72,  80,  34,   8,  2,   .9],
            [ 640, 60,  60,  26,  10,  2.6, 1]],
    mounds: [{ at: [530, -32], r: 36, flat: 14, high: 6 }],                      // the wheel stands on it
    views: [{ from: [300, 0], to: [402, -4], wide: 3, high: .8 },                // over the crest, to the top of the wheel
            { from: [391, 0], to: [418, 0], wide: 15, high: .3 },                // short turf on the brink. A tuft that reaches to the knee would hide half of the land behind it
            { from: [388, 0], to: [530, -32], wide: 10, high: 1.1 },             // the wheel
            { from: [388, 0], to: [470, 30], wide: 13, high: 1.1 },              // the herd
            { from: [388, 0], to: [560, 8], wide: 9, high: 1.1 }],               // the trail, and what flies above it
    groves: [{ at: [378, -13], r: 6, deep: 1 }, { at: [382, 13], r: 5.5, deep: 1 }, { at: [346, -11], r: 6, deep: 1 }, { at: [338, 12], r: 6, deep: 1 }],
    sky:   [[300, -40, 19.5, 1, .38], [356, -43, 20, 1, .5], [388, -45, 21, 1, .2], [450, -46, 23, 1, .3], [560, -46, 28, 1, .5], [596, -46, 28, 1, .5]],      // on the crest the air is clear
    moods: [[300, 'basin'], [350, 'awake'], [560, 'awake'], [596, 'Spore Reach']],
  },
  /**
   * The Dark. "It is the gorge of the morning once more, without a sun, and at its end one steps out into a light that comes from the ground."
   * Nothing shines here, so everything has to be read from its outline: near things are black, and what is far away is lighter, because the mist holds the last of the sky.
   * It gets narrower until 2790, where the way turns. The turn hides what comes. Behind it there is a low sill, and from there one sees everything at once.
   */
  dark: {
    from: 2548, to: 2850, fade: 24, ledges: 3,
    //        m    left right rise wall  low rough
    floor: [[2548, 26,  26,  20,  16,  1.8, .9],
            [2582, 11,  12,  11,  21,  1.5, .5],
            [2616,  6.5, 7.5, 8,  25,  1.3, .35],
            [2648,  7.5, 8.5, 8,  27,  1.3, .3],         // the tall one stands here, in the only wide place
            [2678,  4.4, 4.8, 7,  27,  1.2, .35],
            [2718,  4.4, 5.4, 7,  26,  1.1, .35],
            [2758,  3.6, 4,   6,  24,  1.1, .3],
            [2788,  3.4, 3.2, 5,  20,  3.4, .3],         // the narrowest place, at the turn. The trail climbs here
            [2804,  5,   5,   8,  14,  5.6, .3],         // the sill
            [2818, 24,  24,  18,   8,  5.0, .4],
            [2850, 70,  70,  26,  10,  1.6, .8]],
    /** What grows where, if it is not what the parts of the way say. From one line to the next, one biotope goes over into the other. */
    grows: [[2600, 'dark'], [2798, 'dark'], [2811, 'bloom'], [2900, 'bloom']],
    views: [{ from: [2596, 0], to: [2650, 0], wide: 3, high: .5 },              // the tall one, from its feet to its head
            { from: [2803, 0], to: [3032, 16], wide: 6, high: 1.1 }],            // from the sill to the great flower
    groves: [{ at: [2814, -8], r: 6, deep: 1 }, { at: [2818, 9], r: 6, deep: 1 }, { at: [2830, -10], r: 7, deep: 1 }, { at: [2838, 8], r: 7, deep: 1 }],
    sky:   [[2600, 10, 30, .05, 2.6], [2630, 10, 30, .16, 1.7], [2762, 12, 28, .16, 1.5], [2782, 14, 27, .26, .9], [2804, 15, 26, .36, .22], [2850, 16, 26, .4, .4], [2910, 16, 26, .4, .5]],      // clear air on the sill, so that one sees the great flower
    moods: [[2600, 'The Dark'], [2622, 'gloom'], [2776, 'gloom'], [2804, 'Night Bloom'], [2910, 'Night Bloom']],
  },
}

/** What everything in First Light is made of. The names are those of ../lib/palettes.js. */
export const COLORS = {
  'First Light': { sky: '7fb0e2', haze: 'ffd8ae', sun: 'fff1cf', far: 'c9b2d6', cliff: 'a58fc6', range: '7c74b4', ridge: '4c4a88', dark: '272a5c', ink: '17183a', bark: '5b3a66', barkHi: '8d5f8c', lawn: 'a9d39a', turf: '58b08f', under: '2a6f86', deep: '1c3f70',
    moss: '8fcf8a', mint: 'd3f2b0', water: '3f9fc0', foam: 'c9f2ea', stone: 'f6dcc4', slate: 'b98aa6', wood: 'f0b98c', stain: '8f5a7d', petal: 'ffb8b0', flower: 'ff7a6b', red: 'cf4668', wine: '6c2858', straw: 'ffdf9a', light: 'ffe9a0' },
}
/**
 * Moods: what is different from the palette of the chapter, and what the light does. sunlight and shade: by how much each color is multiplied in the sun and out of it [red, green, blue].
 * dusk: the horizon on the side away from the sun, and how much of it there is. halo: light around the sun, less than usual, far from it and close to it. leafy: how much of the sun shines through crowns. hills: 1 if far hills throw shadows.
 */
export const MOODS = {
  cold:  { of: 'First Light', colors: { sky: '5a78b4', haze: 'c7a4b8', sun: 'ffd9a0', cliff: '6f6aa6', far: '9a8fc0' }, sunlight: [1.12, .82, .55], shade: [.66, .76, 1], dusk: ['6f7fb6', .8], halo: [-.06, -.12], leafy: 1, hills: 1 },
  gate:  { of: 'First Light', colors: { sky: '6f93cc', haze: 'ffb387', sun: 'fff0c8', cliff: '9a7fb4' }, sunlight: [1.12, .86, .6], shade: [.72, .8, 1.02], dusk: ['8a86bf', .9], halo: [-.02, -.16], leafy: 1, hills: 1 },
  // A morning that has been up for a while: the sun is still warm, and the shade is still blue.
  awake: { of: 'Spore Reach', colors: { sky: '78bfda', haze: 'ffe8bd', sun: 'fff3cc' }, sunlight: [1.07, .99, .84], shade: [.76, .87, 1.05], dusk: ['9fc3d6', .55], halo: [0, 0], leafy: 1, hills: 1 },
  // The last of the sky hangs in the mist. The haze is much lighter than anything that stands here, so whatever is near becomes an outline.
  gloom: { of: 'The Dark', colors: { sky: '262452', haze: '5a5698', sun: '8f8ad0', wood: '57507a' }, sunlight: [.8, .86, 1.15], shade: [.72, .78, 1.15], dusk: ['3a3672', .5], halo: [0, 0], leafy: 0, hills: 0 },
  basin: { of: 'First Light', colors: {}, sunlight: [1.06, .95, .78], shade: [.85, .92, 1.03], dusk: ['b3a6d6', .7], halo: [0, -.1], leafy: 1, hills: 1 },
}
