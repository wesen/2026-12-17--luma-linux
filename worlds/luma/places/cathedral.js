// 4. The Moss Cathedral, from 670 to 1000 meters, 11:30. "Speak softly, or not at all."
// What stays with you: one shaft of light in a clearing.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // A stretch of the way for the canopy word: a corridor with one clearing at 848.
  land: {
    from: 800, to: 900, fade: 24, ledges: 2, thick: .35,
    //        m   left right rise wall  low rough
    floor: [[ 800, 26,  26,  14,  22,  2.6, .5],
            [ 848, 26,  26,  14,  24,  2.5, .4],
            [ 900, 26,  26,  14,  22,  2.6, .5]],
    open: [{ at: [848, 0], r: 15, high: .5 }],
  },
  light: {
    //      m    turn high power mist
    sky:   [[800, 'usual'], [900, 'usual']],
    moods: [[800, 'usual'], [812, 'beneath'], [888, 'beneath'], [900, 'usual']],
  },
  moods: {
    // The crowns close over the path. The shade is dark green; only flecks and the clearing let the sun through.
    beneath: { of: 'Moss Cathedral', sunlight: [1.02, .98, .82], shade: [.42, .55, .52], dusk: ['9fc5b8', .55], halo: [0, -.08], leafy: 0, hills: 1, clouds: 0, canopy: .8 },
  },
  // Old trees, as thick as houses, and everything small at their feet.
  plants: ({ book, biotope, kit, front, finds, elder }) => biotope('Cathedral').giants(elder, { apart: 15.5, size: [.85, 1.35], dense: .85, clear: 1.6, triangles: 20000, name: 'elder' })
    .with(book.forest.without('oldest tree').change('greattree', { apart: 17, dense: .7 }))
    .bushes(kit.fiddlehead({ height: 1.7 }), { apart: 2.2, size: [.6, 1.5], patches: 9, share: .3, name: 'curl' }).bushes(...front({ dense: ({ shade }) => .3 + .7 * shade }))
    .herbs(kit.toadstool({ height: .5 }), { around: 'elder', within: 3.4, apart: 1.5, size: [.6, 1.7], dense: .7, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nurselog({ length: 5 }), kit.stump({ high: 1.4, wide: 1.3 }), kit.offering(), kit.oldbell({ size: .9 }), kit.shell())),
  things: [
    ['offering', [770, 5], { faces: 'way', room: 1.5 }],
    ['nurselog', [796, 9, 60], { room: 5 }],
    ...[[816, -4.5], [829, 6], [843, -7], [856, 3.4]].map(([m, off]) => ['shaft', [m, off], { size: 1 + .1 * (m % 3), seen: 110 }]),          // shafts of light
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [934, -2, 'The youngest asked who has built this. For a while nobody said anything. Then the oldest said: rain.'],
  ],
}
