// 1. The Hollow, from 0 to 90 meters, 4:36 in the morning. "Something small is awake."
// What stays with you: a small lamp in the blue, and that you were small yourself.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // One is small here. Leaves as large as roofs, curls higher than a head, and a few lights near the ground.
  plants: ({ book, kit, front, finds }) => book.night.without('spire', 'tubes')
    .trees(kit.parasol({ height: 3.6 }), { apart: 4.4, size: [.7, 1.5], dense: .8, clear: 1, name: 'parasol' })
    .trees(kit.fiddlehead({ height: 2.4 }), { apart: 2.6, size: [.6, 1.5], patches: 10, share: .42, name: 'curl' })
    .bushes(...front()).herbs(kit.toadstool({ height: .5 }), { apart: 1.7, size: [.6, 1.7], patches: 8, share: .34, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nest(), kit.stump(), kit.napper({ size: .8 }), kit.shell({ size: .8 }))).with(book.cliffs),
  things: [
    ['nest', [8, 5.4], { faces: 'way', room: 2.6 }],
    ['offering', [27, -3.6], { faces: 'way', room: 1.5 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [40, 1.9, 'We left before it was light. If the stones are still warm, you are not far behind. Come after us.'],
  ],
}
