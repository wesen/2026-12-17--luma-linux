// 5. The Hanging Gardens, from 1000 to 1320 meters, 13:30. "Somebody planted this, and then let go."
// What stays with you: overgrown terraces above you, and a garden on nine ropes.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  land: {
    from: 1050, to: 1318, fade: 25, ledges: 4, terraces: .64, walls: true, thick: .9,
    //        m    left right rise wall  low  rough
    floor: [[ 1050, 40, 40,  24,   8,  1.6, .8],
            [ 1082,  7, 27,  24,  13,  2,   .3],        // the first terrace, with the granary
            [ 1106,  7, 27,  24,  14,  2.2, .2],
            [ 1123,  7,  8,  24,  15,  5.2, .2],        // the first step up
            [ 1142, 12, 14,  24,  15,  5.4, .2],
            [ 1159,  7, 33,  24,  14,  8.4, .2],        // the second one. Here hangs the garden
            [ 1200,  8, 33,  24,  14,  8.6, .2],
            [ 1217, 14,  9,  24,  13, 11.4, .2],        // the third one, at the top
            [ 1262, 38,  9,  24,  11, 11.6, .3],
            [ 1318, 40, 40,  24,   8,  1.6, .8]],
    views: [{ from: [1108, 0], to: [1178, 20], wide: 4, high: 1.2 }],
  },
  light: {
    //      m     turn high power mist
    sky:   [[1050, 'usual'], [1100, 38, 60, 1, .55], [1240, 24, 58, 1, .5], [1318, 'usual']],
    moods: [[1050, 'usual'], [1092, 'noon'], [1270, 'noon'], [1318, 'usual']],
  },
  moods: {
    noon: { of: 'Pollen Noon', colors: { sky: '2f93ad', haze: 'fff0c4' }, sunlight: [1.12, 1.05, .86], shade: [.5, .66, .72], dusk: ['8fc6c4', .8], halo: [-.1, 0], leafy: 1, hills: 0 },
  },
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
    ['napper', [1256, 5.2, 25], { faces: 'way', room: 2.4 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1292, -2, 'We have eaten something red. It was a good decision. The yellow one was not.'],
  ],
}
