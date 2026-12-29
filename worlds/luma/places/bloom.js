// 10. The Night Bloom, from 2800 to 3170 meters, 23:00. "You were never alone."
// What stays with you: nine hundred lamps rise.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Four rooms, so that it does not look the same for 300 meters: a thicket that glows and closes above one's head, a dark hollow where the nine hundred rise,
  // still water with the great flower in it, and a bare hill with nothing above it but the sky.
  land: {
    from: 2862, to: 3180, fade: 26, ledges: 1, thick: .55,
    //        m    left right rise wall  low  rough
    floor: [[ 2862, 40,  40,  26,   8,  1.8, .8],
            [ 2896, 13,  13,  14,   5,  2.6, .5],          // the thicket is close here, and the trail goes up a little
            [ 2918, 14,  14,  18,   7,  2.2, .4],          // the edge of the hollow. Here the small one comes back
            [ 2948, 21,  21,  22,  10,  1.0, .3],          // the hollow. Its slopes go up on all sides, and lamps rise from them as well
            [ 2980, 16,  16,  20,   7,  1.5, .4],
            [ 3004, 26,  40,  30,   5,  .8,  .3],
            [ 3034, 30,  60,  40,   4,  .6,  .25],         // the water around the great flower
            [ 3066, 26,  40,  30,   5,  1.2, .4],
            [ 3112, 46,  46,  40,  -3,  9.5, .5],          // the hill: "Look up."
            [ 3150, 40,  40,  30,   4,  3.4, .8],
            [ 3180, 40,  40,  30,  10,  2.2, 1]],
    pools: [{ at: [[3020, 15], [3044, 17]], r: 13, deep: .7, bank: 3 }],
    open:  [{ at: [2946, 0], r: 24, high: .4 }, { at: [3112, 0], r: 26, high: .35 }],
    views: [{ from: [2968, 0], to: [3032, 16], wide: 5, high: .8 },                 // from the hollow to the flower
            { from: [3006, 1], to: [3032, 16], wide: 9, high: .5 }],                 // over the water
    groves: [{ at: [2890, -8], r: 7, deep: 1 }, { at: [2894, 8], r: 7, deep: 1 }, { at: [2904, -8], r: 6, deep: 1 }, { at: [2908, 9], r: 6, deep: 1 }],
  },
  light: {
    sky:    [[2911, 16, 26, .4, .5], [2934, 16, 26, .12, .3], [2966, 16, 26, .12, .3], [3000, 16, 26, .4, .4], [3110, 16, 34, .4, .12], [3130, 16, 34, .4, .12], [3169, 'usual']],
    moods:  [[2911, 'Night Bloom'], [2930, 'hush'], [2966, 'hush'], [2996, 'Night Bloom'], [3078, 'Night Bloom'], [3104, 'above'], [3124, 'above'], [3169, 'usual']],
    mirror: [[3002, 0], [3012, 1], [3054, 1], [3064, 0]],
  },
  moods: {
    // The hollow waits. Everything in it is dark, so that nothing competes with those who rise.
    hush: { of: 'Night Bloom', colors: { lawn: '1d2a52', turf: '182347', under: '141c3e', deep: '10142f', moss: '22366a', mint: '3d5a8c', straw: '4a4f86', wood: '4b4a86', stone: '2f3468', slate: '262a58', petal: '6d5aa0', flower: '5b4a90', red: '4a3a78', light: '8fb8d8' },
      sunlight: [.62, .66, .96], shade: [.42, .44, .74], halo: [.1, .1], leafy: 0, hills: 1, starry: 1 },
    // On the hill the ground is dark and the sky is large.
    above: { of: 'Night Bloom', colors: { lawn: '232a5c', turf: '1d2350', under: '191d45', moss: '2b3a72', mint: '56709e', straw: '6a6aa4', wood: '6c68a6', stone: '3a3d74' }, sunlight: [.8, .82, 1.05], shade: [.5, .52, .82], halo: [0, 0], leafy: 0, hills: 1, starry: 1 },
  },
  // A garden for the night. Its light comes from the ground.
  plants: ({ book, kit, front, finds }) => book.night.with(book.marsh.without('lamp fungi', 'tussock', 'mosscushion', 'mossrock')).change('stilttree', { apart: 19, dense: .6 })
    .bushes(...front()).rocks(...finds(kit.shell({ size: 1.2 }), kit.ringstone(), kit.jar({ height: 1.8 }))),
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3112, -2, 'We were so sure that we had lost it. Look up.'],
  ],
}
