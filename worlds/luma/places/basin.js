// 8. Where the Large Ones Lay Down, from 2110 to 2500 meters, 18:18. "They came here on purpose."
// What stays with you: the last sun of the day touches only the bones, and everything else is already blue.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Dry land. Thorns keep everybody away, and rocks stand about like furniture.
  plants: ({ book, kit, flora, finds }) => book.steppe.without('oats').change('bramble', { patches: 13, share: .4 }).change('bottletree', { apart: 11 })
    .trees(kit.trumpet({ height: 3.2 }), { apart: 5, size: [.7, 1.4], patches: 16, share: .32, name: 'trumpet' }).bushes(flora.rosette, { apart: 2.6, patches: 12, share: .26, name: 'rosette' })
    .rocks(...finds(kit.skull({ size: 1.2 }), kit.jug(), kit.monolith({ height: 1.8 }), kit.shell())),
  things: [
    ['hull', [2208, -27, 60], { seen: 220, room: 8 }],
    ['ribs', [2290, -18, 28], { seen: 240, room: 5 }],
    ['fewribs', [2368, 21, 110], { seen: 180, room: 4 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [2262, 2, 'They did not die here by accident. Each of them walked here when it was time, to lie with the others. The oldest of us stood before them for long, and then asked us to go slowly for a while.'],
  ],
}
