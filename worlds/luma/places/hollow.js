// 1. The Hollow, from 0 to 90 meters, 4:36 in the morning. "Something small is awake."
// What stays with you: a small lamp in the blue, and that you were small yourself.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // A bowl. Behind one there is a wall, and overhead there are leaves as large as roofs.
  land: {
    from: -60, to: 98, fade: 16, ledges: 2, thick: .8,
    //        m   left right rise wall  low  rough
    floor: [[ -60, 5,   5,    8,  11,  1.1, .4],
            [   0, 5,   5.5,  8,  11,  1.1, .4],
            [  12, 8,   8,    9,  12,  1.0, .4],         // here the small one sleeps
            [  38, 6,   6.5,  8,  12,  1.0, .5],
            [  66, 8,   5.5,  8,  14,  1.0, .4],         // those who hide
            [  98, 4,   5,    8,  18,   .9, .4]],
    views:  [{ from: [-2, 0], to: [15, -4.6], wide: 3, high: .6 },          // the snail shell and its door
             { from: [0, 0], to: [14, 1.5], wide: 1.8, high: .4 }, { from: [12, 0], to: [52, 0], wide: 1.6, high: .5 }],
  },
  light: {
    // Half past four. There is no sun yet, only a pale strip above the rim.
    sky:   [[0, 11, 6, .1, 1.1], [70, 11, 5, .16, 1]],
    moods: [[0, 'blue'], [70, 'blue']],
  },
  moods: {
    // Everything is blue, and nothing is warm. Then the small one wakes up, and its lamp is the first warm light of the world.
    blue: { of: 'Lantern Marsh',
      colors: { sky: '1a2a52', haze: '4f74a6', sun: 'd6e6ff', far: '486a99', cliff: '35527f', range: '2c4570', ridge: '233760', dark: '122042', ink: '0a1228',
        lawn: '2d5a72', turf: '244a66', under: '1a3654', deep: '12264a', moss: '37707c', mint: '7fb6c4', straw: '8fa9c0', petal: 'a9b8d8', flower: '6d5a8e', red: '4d3b70', wine: '352a58', stone: '4a6690', slate: '35507c', wood: '6f8bab', stain: '3f4a78', light: 'ffd98a', water: '2a5a80', foam: '8fc0d8' },
      sunlight: [.8, .9, 1.1], shade: [.46, .56, .78], dusk: ['2a3f70', .5], halo: [0, 0], leafy: 0, hills: 1, starry: .6 },
  },
  // One is small here. Leaves as large as roofs, curls higher than a head, and a few lights near the ground.
  plants: ({ book, kit, front, finds }) => book.night.without('spire', 'tubes', 'lamp fungi', 'pale blooms')
    // What shines here by itself is cold and faint. The only warm light belongs to the small one.
    .herbs(kit.toadring({ tint: 'mint', glow: .22 }), { apart: 1.5, patches: 7, share: .22, name: 'cold fungi' })
    .trees(kit.parasol({ height: 4.6 }), { apart: 4.2, size: [.8, 1.6], dense: .9, clear: .7, name: 'parasol' })
    .trees(kit.fiddlehead({ height: 2.4 }), { apart: 2.6, size: [.6, 1.5], patches: 10, share: .42, name: 'curl' })
    .bushes(...front()).herbs(kit.toadstool({ height: .5 }), { apart: 1.7, size: [.6, 1.7], patches: 8, share: .34, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nest(), kit.stump(), kit.napper({ size: .8 }), kit.shell({ size: .8 }))).with(book.cliffs),
  // How does one feel small? Next to things that everybody knows, as large as they are for a beetle. The ordinary toadstools still stand beside the trail, and they show how wrong the large ones are.
  models: {
    emptyshell: ({ kit }) => kit.shell({ size: 5, lit: 0 }),          // the first house of this world, and nobody lives there. The last one is the tower of Thirty Doors: a snail shell as well, with all of its lights on
    umbrella: ({ kit }) => kit.toadstool({ height: .55 }),
  },
  things: [
    ['emptyshell', [19, -5.8, 30], { seen: 160, room: 4 }],
    ['umbrella', [33, 2.9], { size: 7.5, seen: 160, room: 1.2 }], ['umbrella', [39, -3.8], { size: 6, seen: 160, room: 1.2 }],          // one walks under the first one
    ['nest', [8, 5.4], { faces: 'way', room: 2.6 }],
    ['offering', [27, -3.6], { faces: 'way', room: 1.5 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [40, 1.9, 'We left before it was light. If the stones are still warm, you are not far behind. Come after us.'],
  ],
}
