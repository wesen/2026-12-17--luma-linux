// 5. The Hanging Gardens, from 1000 to 1320 meters, 13:30. "Somebody planted this, and then let go."
// What stays with you: overgrown terraces above you, and a garden on nine ropes.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Somebody has planted this, in beds, and then let go.
  plants: ({ book, kit, flora, front, finds }) => book.meadow.without('oats', 'spire', 'high tussock').change('greattree', { dense: .4 })
    .trees(flora.balloon, { apart: 9, size: [.8, 1.5], dense: .5, name: 'balloon' })
    .trees(kit.pagoda({ height: 4 }), { apart: 5, size: [.7, 1.4], patches: 17, share: .3, name: 'pagoda' })
    .bushes(...front()).bushes(flora.candles, { apart: 1.8, patches: 11, share: .3, name: 'candles' }).bushes(flora.chimes, { apart: 1.8, patches: 12, share: .29, name: 'chimes' })
    .bushes(flora.jugs, { apart: 1.8, patches: 13, share: .27, name: 'jugs' }).bushes(flora.umbel, { apart: 1.7, patches: 12, share: .29, name: 'umbel' })
    .bushes(flora.posy, { apart: 1.6, patches: 10, share: .28, name: 'posy' }).bushes(flora.rosette, { apart: 1.6, patches: 9, share: .28, name: 'rosette' })
    .rocks(...finds(kit.jug(), kit.jar({ height: 2 }), kit.cart(), kit.oldlamp(), kit.dripper())),
  things: [
    ['jar', [1101, 11], { room: 2 }],
    ['jar', [1106, 14.5], { size: .7, room: 1.5 }],
    ['napper', [1274, 5.2, 25], { faces: 'way', room: 2.4 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1292, -2, 'We have eaten something red. It was a good decision. The yellow one was not.'],
  ],
}
