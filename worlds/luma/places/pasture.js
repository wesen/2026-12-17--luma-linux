// 3. The Open Pasture, from 330 to 670 meters, 8:30. "Everybody is already up."
// What stays with you: the turning village above the herd.
//
// After the gorge, this is the first place without walls. The trail climbs to a crest at 392 meters, and on the way up only the top of the wheel looks over it.
// On the crest the land falls away, and one sees everything at once: the wheel, the herd, and the wind in the grass.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  chapter: { horizon: [.75, .3] },          // the far hills, and what grows on them. Hardly anything, or it would take the horizon away from the wheel
  land: {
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
  },
  light: {
    sky:   [[300, -40, 19.5, 1, .38], [356, -43, 20, 1, .5], [388, -45, 21, 1, .2], [450, -46, 23, 1, .3], [560, -46, 28, 1, .5], [596, -46, 28, 1, .5]],      // on the crest the air is clear
    moods: [[300, 'gorge/basin'], [350, 'awake'], [560, 'awake'], [596, 'Spore Reach']],
  },
  moods: {
    // A morning that has been up for a while: the sun is still warm, and the shade is still blue.
    awake: { of: 'Spore Reach', colors: { sky: '78bfda', haze: 'ffe8bd', sun: 'fff3cc' }, sunlight: [1.07, .99, .84], shade: [.76, .87, 1.05], dusk: ['9fc3d6', .55], halo: [0, 0], leafy: 1, hills: 1, clouds: .75 },
  },
  // Low grass, and farther away high grass in waves. One should see everything at once here: flowers in patches, single trees, and whoever is already up.
  plants: ({ book, kit, flora, ease, front, finds, cup, grass }) => {
    // Swaths lie across the pasture, as the wind has sown them: gold where this is near 1, red where it is near 0, and green between them. Plants ask it close by, and the color of the ground asks it far away, where no small plants are drawn.
    // So one can stand on the crest and look over it, and nobody sees where the plants end.
    const swath = ({ at: { x, z }, noise }) => .5 + .5 * Math.sin((x * .5 - z * .86) / 7 + 5 * noise(52, 2)), gold = f => ease(.6, .78, swath(f)), poppies = f => ease(.36, .2, swath(f)), climb = ({ meters }) => ease(306, 322, meters) * ease(386, 376, meters)
    return book.meadow.without('oats', 'spire', 'blooms', 'pale blooms').change('umbrella', { apart: 8, patches: 42, share: .24 }).change('high tussock', { dense: .2 })
    .floor({ straw: f => (.7 + .3 * f.away) * gold(f), flower: f => (.3 + .55 * f.away) * poppies(f), moss: ({ noise }) => .35 * ease(.52, .66, noise(10, 4)) })
    .trees(flora.balloon, { apart: 15, size: [.8, 1.6], dense: .35, name: 'balloon' })
    .bushes(kit.feathergrass({ height: .95, stalks: 10 }), { apart: .85, size: [.7, 1.2], dense: f => gold(f) * ease(1.2, 3.4, f.way), thick: 0, name: 'waves' })
    .bushes(...front({ dense: f => climb(f) })).bushes(kit.fernlet(), { apart: 1.1, patches: 6, share: .45, dense: f => climb(f), thick: 0, name: 'fernlet' })          // on the way up, leaves stand close. On the crest there is only short turf
    .bushes(kit.broadleaf({ height: .85 }), { apart: 1.4, patches: 7, share: .36, dense: f => 1 - .85 * gold(f), thick: .2, name: 'broadleaf' })
    .herbs(kit.blooms(), { apart: .7, dense: f => poppies(f), thick: 0, reach: 60, name: 'blooms' }).herbs(cup, { apart: 1.15, dense: f => .75 * poppies(f), thick: 0, reach: 60, name: 'cup' })
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: .75, patches: 9, share: .4, dense: f => (1 - gold(f)) * (1 - poppies(f)), thick: 0, reach: 60, name: 'pale blooms' })
    .herbs(grass, { apart: .8, patches: 6, share: .6, dense: f => (1 - gold(f)) * (1 - .6 * poppies(f)), thick: 0, name: 'grass' })
    .rocks(...finds(kit.stump(), kit.cart(), kit.jug(), kit.ringstone(), kit.nest()))
  },
  landmarks: { village: { at: [530, -32], turn: 20, size: 1.45, see: 400 } },          // the wheel. One sees it from under the arch of First Light, over the crest
  things: [
    ['husk', [396, -25, 40], { room: 6 }],
    ['dish', [616, 25], { room: 6, seen: 170 }],
    ...[0, 1, 2, 3].map(k => ['print', [630 + 11 * k, k % 2 ? -8 : -13, 170], { room: 3 }]),
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [394, 2, 'The youngest of us counted forty animals. Then she lay down in the grass and forgot to go on. We stayed until the sun was high. Nobody minded.'],
  ],
}
