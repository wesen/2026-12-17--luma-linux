// 6. The Opal Shallows, from 1320 to 1720 meters, 15:30. "Knee-deep to the horizon."
// What stays with you: the arches, twice, above and in the water.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Half of it is water. What grows, grows at the shore or lies on the water.
  plants: ({ book, kit, flora, ease, finds, grass }) => book.shore.without('oats').change('reedbed', { patches: 12, share: .62 })
    .trees(kit.fan(), { apart: 5, size: [.8, 1.4], patches: 14, share: .3, name: 'fan' }).bushes(flora.chimes, { apart: 2.6, patches: 12, share: .24, name: 'chimes' })
    .cover(kit.lily(), { on: 'water', apart: 1.7, size: [.7, 1.5], patches: 11, share: .42, reach: 60, name: 'lily pad' })
    .herbs(grass, { apart: .85, patches: 7, share: .5, dense: ({ water }) => ease(1, 3, water), name: 'grass' })
    .rocks(...finds(kit.shell({ size: 1.2 }), kit.jar({ height: 1.8 }), kit.boat())),
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1664, 2, 'I took my shoes off this morning. I do not know where they are now, and I do not miss them.'],
  ],
}
