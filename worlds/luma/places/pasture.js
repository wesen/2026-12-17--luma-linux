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
    from: 304, to: 640, fade: 22, ledges: 1, thick: .55,
    //        m    left right rise wall  low rough
    floor: [[ 304, 30,  30,  22,  11,  1.7, 1],
            [ 336, 10,  10,  18,   7,  4.6, .8],         // the hollow way: narrow banks, plants close on both sides
            [ 366,  8,   8,  18,   8,  9.8, .6],
            [ 391,  9,   9,  18,   5, 13.5, .35],        // the crest, a saddle between two shoulders
            [ 403, 24,  24,  30,   5, 12.4, .3],
            [ 440, 66,  70,  34,   7,  5.2, .6],         // behind it the land falls away
            [ 464, 70,  76,  34,   8,  2.2, .8],
            [ 540, 72,  80,  34,   8,  2,   .9],
            [ 640, 60,  60,  26,  10,  2.6, 1]],
    mounds: [{ at: [530, -32], r: 36, flat: 14, high: 6 }],                      // the wheel stands on it
    views: [{ from: [300, 0], to: [330, 0], wide: 1.6, high: 1.1 },              // along the hollow way, to the top of the wheel over the crest
            { from: [330, 0], to: [360, 0], wide: 1.6, high: 1.1 },
            { from: [360, 0], to: [390, 0], wide: 1.6, high: 1.1 },
            { from: [390, 0], to: [402, 0], wide: 1.6, high: 1.1 },
            { from: [391, 0], to: [418, 0], wide: 15, high: .3 },                // short turf on the brink. A tuft that reaches to the knee would hide half of the land behind it
            { from: [388, 0], to: [530, -32], wide: 10, high: 1.1 },             // the wheel
            { from: [388, 0], to: [470, 30], wide: 13, high: 1.1 },              // the herd
            { from: [388, 0], to: [560, 8], wide: 9, high: 1.1 }],               // the trail, and what flies above it
    rooms: [{ at: [396, -20], r: 9 }, { at: [402.4, 3.9], r: 4.5 }, { at: [469, -22], r: 10 }], // a flat hollow on the left; a bay on the right for the cairn and bench; an open spot for the left families
    open:  [{ at: [402.4, 3.7], r: 4.5, high: .3 }],                             // nothing taller than the cairn around it
    groves: [{ at: [378, -13], r: 6, deep: 1 }, { at: [382, 13], r: 5.5, deep: 1 }, { at: [346, -11], r: 6, deep: 1 }, { at: [338, 12], r: 6, deep: 1 }],
  },
  light: {
    sky:   [[300, -40, 19.5, 1, .38], [356, -43, 20, 1, .5], [388, -45, 21, 1, .2], [450, -46, 23, 1, .3], [560, -46, 28, 1, .5], [596, -46, 28, 1, .5]],      // on the crest the air is clear
    moods: [[300, 'gorge/basin'], [350, 'awake'], [560, 'awake'], [596, 'Spore Reach']],
  },
  moods: {
    // A morning that has been up for a while: the sun is still warm, and the shade is still blue.
    awake: { of: 'Spore Reach', colors: { sky: '78bfda', haze: 'ffe8bd', sun: 'fff3cc', straw: 'ffc83a', flower: 'ff5a35' }, sunlight: [1.07, .99, .84], shade: [.76, .87, 1.05], dusk: ['9fc3d6', .55], halo: [0, 0], leafy: 1, hills: 1, clouds: .75 },
  },
  // Low grass, and farther away high grass in waves. One should see everything at once here: flowers in patches, single trees, and whoever is already up.
  plants: ({ book, kit, flora, ease, front, finds, cup, grass }) => {
    // Swaths lie across the pasture, as the wind has sown them: gold where this is near 1, red where it is near 0, and green between them. Plants ask it close by, and the color of the ground asks it far away, where no small plants are drawn.
    // So one can stand on the crest and look over it, and nobody sees where the plants end.
    const swath = ({ at: { x, z }, noise }) => .5 + .5 * Math.sin((x * .5 - z * .86) / 7 + 5 * noise(52, 2)), gold = f => ease(.6, .78, swath(f)), poppies = f => ease(.36, .2, swath(f)), climb = ({ meters }) => ease(306, 322, meters) * ease(386, 376, meters),
      down = ({ meters }) => ease(422, 430, meters) * ease(560, 535, meters),
      crest = ({ meters }) => ease(382, 386, meters) * ease(429, 425, meters), short = f => 1 - crest(f), few = f => 1 - .9 * crest(f),
      // A handful of small flowers on the bare turf, closer together toward the brink, and a band of coral at the brink on the left.
      verge = ({ meters }) => ease(396, 407, meters) * ease(432, 419, meters),
      coralBand = f => ease(402, 408, f.meters) * ease(428, 417, f.meters) * ease(1, -4, f.aside)
    return book.meadow.without('oats', 'spire', 'blooms', 'pale blooms', 'mossrock', 'buttress', 'ledge', 'scree', 'cliff tree', 'ledge fern', 'ledge climber', 'climber')
    .change('greattree', { dense: f => .75 * short(f) })
    .change('umbrella', { apart: 8, patches: 42, share: .24, dense: f => .9 * short(f) })
    .change('high tussock', { dense: f => .2 * short(f) })
    .change('tussock', { dense: f => short(f) })
    .floor({ straw: f => (1 - crest(f)) * (.45 + .55 * f.away) * gold(f), flower: f => (1 - crest(f)) * (.4 + .55 * f.away) * poppies(f) + 2.4 * coralBand(f), moss: f => (1 - crest(f)) * .35 * ease(.52, .66, f.noise(10, 4)) })
    .trees(flora.balloon, { apart: 15, size: [.8, 1.6], dense: f => .35 * short(f), name: 'balloon' })
    .bushes(kit.feathergrass({ height: .95, stalks: 10 }), { apart: .85, size: [.7, 1.2], dense: f => gold(f) * ease(1.2, 3.4, f.way) * short(f), thick: 0, name: 'waves' })
    .bushes(...front({ apart: .9, size: [1.1, 1.8], patches: 0, clear: 0, dense: f => climb(f) * ease(12, .5, f.way) }))
    .bushes(kit.fernlet({ height: 1.05, fronds: 10 }), { apart: .55, size: [.9, 1.35], dense: f => (climb(f) + .35 * down(f)) * ease(12, .5, f.way), clear: .1, thick: 0, name: 'fernlet' })
    .bushes(kit.broadleaf({ height: 1.2 }), { apart: .85, patches: 0, size: [.9, 1.3], dense: f => (climb(f) + .55 * down(f)) * ease(12, .5, f.way), thick: 0, name: 'way leaves' })
    .trees(kit.umbrella({ height: 6.6, clouds: 6 }), { apart: 4.2, size: [1.05, 1.6], dense: f => climb(f) * ease(14, .5, f.way), clear: 1.0, thick: 0, name: 'arch' })
    .bushes(kit.broadleaf({ height: .85 }), { apart: 1.4, patches: 7, share: .36, dense: f => short(f) * (1 - .85 * gold(f)), thick: .2, name: 'broadleaf' })
    .herbs(kit.blooms(), { apart: .7, dense: f => poppies(f) * short(f), thick: 0, reach: 60, name: 'blooms' }).herbs(cup, { apart: 1.15, dense: f => .75 * poppies(f) * short(f), thick: 0, reach: 60, name: 'cup' })
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: .75, patches: 9, share: .4, dense: f => short(f) * (1 - gold(f)) * (1 - poppies(f)), thick: 0, reach: 60, name: 'pale blooms' })
    .herbs(grass, { apart: .8, patches: 6, share: .6, dense: f => short(f) * (1 - gold(f)) * (1 - .6 * poppies(f)), thick: 0, name: 'grass' })
    // Small flowers right on the crest: cover is not cut down by the low line of sight, so they keep their petals.
    .cover(kit.blooms({ height: .18, stems: 5 }), { apart: 1.9, size: [.9, 1.35], dense: f => crest(f) * (.35 + .65 * verge(f)) + 1.2 * coralBand(f), thick: 0, reach: 70, name: 'crest coral' })
    .cover(kit.cupflower({ height: .18, cup: .12 }), { apart: 1.8, size: [.35, .55], dense: f => crest(f) * (.25 + .45 * verge(f)) + .9 * coralBand(f), thick: 0, reach: 70, name: 'crest cups' })
    .cover(kit.blooms({ height: .18, stems: 5, tint: 'straw' }), { apart: 2.6, size: [.9, 1.35], dense: f => crest(f) * (.3 + .65 * verge(f)), thick: 0, reach: 70, name: 'crest gold' })
    .cover(kit.blooms({ height: .18, stems: 5, tint: 'petal', heart: 'light' }), { apart: 2.9, size: [.9, 1.35], dense: f => crest(f) * (.25 + .5 * verge(f)), thick: 0, reach: 70, name: 'crest white' })
    .rocks(kit.boulder(), { apart: 15, size: [.55, 1.15], dense: .35, name: 'stones' })
    .rocks(...finds(kit.stump(), kit.cart(), kit.jug(), kit.ringstone(), kit.nest()))
  },
  landmarks: { village: { at: [530, -32], turn: 20, size: 1.45, see: 400 } },          // the wheel. One sees it from under the arch of First Light, over the crest
  models: {
    coneback: ({ kit }) => kit.coneback({ size: 1, young: 0 }),
    youngback: ({ kit }) => kit.coneback({ size: .55, plates: 60, young: 1 }),
    onlooker: ({ kit }) => kit.neighbor({ tint: 'flower' }).state({ looks: .25 }),
  },
  things: [
    ['husk', [396, -25, 40], { room: 6 }],
    // The cairn and the bench stand on the crest to the right of the trail, and somebody has just got up to look at the animals. Whoever sits looks like a mushroom from behind: one has to see the dark head between hat and cloak.
    ['bench', [402.4, 3.9, 180], { size: 1.1, seen: 90, room: 1.2 }],
    ['onlooker', [404.2, 2.7, 290], { size: 1.5, seen: 110, room: 1 }],
    ['dish', [616, 25], { room: 6, seen: 170 }],
    // Two small families of conebacks stay far out on both sides.
    ['coneback', [485, 69, 80], { size: 1.1, seen: 260, room: 4 }], ['coneback', [488, 72, 220], { size: 1.2, seen: 260, room: 4 }], ['youngback', [486, 67, 10], { seen: 260, room: 4 }],
    ['coneback', [510, -68, 330], { size: 1.2, seen: 260, room: 4 }], ['coneback', [513, -65, 90], { size: 1.1, seen: 260, room: 4 }], ['youngback', [511, -70, 10], { seen: 260, room: 4 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [401, 2, 'The youngest of us counted forty animals. Then she lay down in the grass and forgot to go on. We stayed until the sun was high. Nobody minded.'],
  ],
}
