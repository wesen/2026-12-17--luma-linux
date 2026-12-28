// 4. The Moss Cathedral, from 670 to 1000 meters, 11:30. "Speak softly, or not at all."
// What stays with you: one shaft of light in a clearing.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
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
