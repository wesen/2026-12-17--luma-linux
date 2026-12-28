// 7. The Long White, from 1720 to 2110 meters, 16:36. "Listen."
// What stays with you: a harp, alone.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Nearly nothing, on purpose. One line, one thing.
  plants: ({ biotope, kit }) => biotope('The Long White')
    .giants(kit.elder({ height: 13, leaves: 0 }), { apart: 46, dense: .5, clear: 14, name: 'bare tree' })
    .rocks(kit.mossrock(), { apart: 17, size: [.8, 1.8], dense: .25, name: 'mossrock' }).rocks(kit.monolith({ height: 2.6 }), { apart: 60, dense: ({ way }) => way < 26 ? .8 : 0, clear: 5, reach: 190, name: 'monolith' }),
  things: [
    ['mast', [1766, -36, 30], { seen: 230 }],
    ['pacer', [1846, 19, -50], { seen: 260, room: 6 }],
    ['capsule', [1898, -14, 10], { faces: 'way', seen: 200, room: 5 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [2078, -1.8, 'Nobody has said a word since yesterday. We are not angry. There is only nothing that has to be said.'],
  ],
}
