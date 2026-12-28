// 6. The Opal Shallows, from 1320 to 1720 meters, 15:30. "Knee-deep to the horizon."
// What stays with you: the arches, twice, above and in the water.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // The whole floor lies a hand and a half under water, and the trail with it. One wades through the sky.
  land: {
    from: 1326, to: 1716, fade: 28, ledges: 1, thick: .15,
    //        m    left right rise wall  low  rough
    floor: [[ 1326, 40,  40,  30,   8,  1.8, .8],
            [ 1366, 80,  80,  60,   3,  .5,  .3],
            [ 1388, 95,  95,  60,   3,  -.24, .08],        // here the trail goes into the water
            [ 1640, 95,  95,  60,   3,  -.24, .08],
            [ 1662, 60,  60,  50,   6,  .6,  .3],          // and here it comes out again
            [ 1716, 40,  40,  30,  10,  2,   .9]],
    mounds: [{ at: [1436, -26], r: 13, flat: 5, high: 1.1 }, { at: [1474, 30], r: 16, flat: 7, high: 1.3 }, { at: [1604, 24], r: 13, flat: 5, high: 1.1 }],
    views:  [{ from: [1380, 0], to: [1560, 0], wide: 7, high: .3 }, { from: [1560, 0], to: [1650, 0], wide: 6, high: .3 }],
  },
  light: { mirror: [[1362, 0], [1374, 1], [1648, 1], [1660, 0]] },
  // The arches stand in pairs, and the trail leads between them. With its reflection, each pair closes to a ring, and the sun stands in the gap.
  landmarks: { choir: { at: [1552, 0], turn: 0 } },
  // Half of it is water. What grows, grows at the shore or lies on the water.
  plants: ({ book, kit, flora, ease, finds, grass }) => book.shore.without('oats').change('reedbed', { patches: 12, share: .62 })
    .trees(kit.fan(), { apart: 5, size: [.8, 1.4], patches: 14, share: .3, name: 'fan' }).bushes(flora.chimes, { apart: 2.6, patches: 12, share: .24, name: 'chimes' })
    .cover(kit.lily(), { on: 'water', apart: 1.7, size: [.7, 1.5], patches: 11, share: .42, reach: 60, name: 'lily pad' })
    .herbs(grass, { apart: .85, patches: 7, share: .5, dense: ({ water }) => ease(1, 3, water), name: 'grass' })
    .rocks(...finds(kit.shell({ size: 1.2 }), kit.jar({ height: 1.8 }), kit.boat())),
  // Three have gone into the water here, and left their shoes. One of them is a child. The note at 1664 meters, on the other side, is about these shoes.
  things: [
    ['shoes', [1377.2, 1.75, 200], { size: 1.15, seen: 60, room: .9 }],
  ],
  models: { shoes: ({ kit }) => kit.shoes() },
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1664, 2, 'I took my shoes off this morning. I do not know where they are now, and I do not miss them.'],
  ],
}
