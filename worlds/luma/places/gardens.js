// 5. The Hanging Gardens, from 1000 to 1320 meters, 13:30. "Somebody planted this, and then let go."
// What stays with you: overgrown terraces above you, and a garden on nine ropes.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  chapter: { paved: .92 },          // somebody has laid a path of flat stones here. Since they let go, a few of them are missing
  land: {
    from: 1050, to: 1318, fade: 25, ledges: 4, terraces: .64, walls: true, thick: .9,
    //        m    left right rise wall  low  rough
    floor: [[ 1050, 40, 40,  24,   8,  1.6, .8],
            [ 1082,  5, 12,  24,  13,  2,   .3],        // the first terrace, walls close to the way
            [ 1094,  5, 22,  24,  13,  2.1, .25],       // room for the granary on the right
            [ 1106,  5, 10,  24,  14,  2.2, .2],
            [ 1123,  5,  8,  24,  15,  5.2, .2],        // the first step up
            [ 1142,  6, 10,  24,  15,  5.4, .2],
            [ 1159,  5, 33,  24,  14,  8.4, .2],        // the second one. Here the floor opens for the garden on ropes
            [ 1200,  6, 33,  24,  14,  8.6, .2],
            [ 1217,  5,  9,  24, 13, 11.4, .2],        // the third one, at the top
            [ 1246, 33, 12,  24, 13, 11.5, .25],       // room for the gourdmother on the left
            [ 1262, 38,  9,  24, 11, 11.6, .3],
            [ 1318, 40, 40,  24,  8,  1.6, .8]],
    views: [{ from: [1108, 0], to: [1178, 20], wide: 4, high: 1.2 }, { from: [1242, 0], to: [1312, 0], wide: 9, high: .9 }],
    open: [{ at: [1258, 0], r: 13, high: .7 }],
  },
  light: {
    //      m     turn high power mist
    // The noon begins at the edge of the forest. One steps out of the green, and has to squint.
    sky:   [[950, 'usual'], [1050, 38, 58, 1, .6], [1100, 38, 60, 1, .55], [1240, 24, 58, 1, .5], [1318, 'usual']],
    moods: [[950, 'usual'], [1000, 'noon'], [1270, 'noon'], [1318, 'usual']],
  },
  moods: {
    // The path is painted with `wood`, and in the shade with `stone`. Both have to be nearly white here, or half past one looks like a rainy afternoon.
    noon: { of: 'Pollen Noon',
      colors: { sky: '2a8fb8', haze: 'eef2de', sun: 'ffffff',
        far: 'a6c8c0', cliff: '7f9b9d', range: '58777a', ridge: '487a66', dark: '1f4a46', ink: '0e1716',
        lawn: '64a43b', turf: '98c04a', under: '2c7147', deep: '195348', moss: '82b448', mint: 'e6f2a4',
        water: '3a97ad', foam: 'd6f2ef', stone: 'f9ebc8', slate: 'b9ad88',
        wood: 'f7e8c4', bark: '463a30', barkHi: '6b5644', stain: '6b4a3e',
        petal: 'fff6e6', flower: 'f0442a', red: 'b62a24', wine: '6a1c24', straw: 'f4d980', light: 'fff9e2' },
      sunlight: [1.30, 1.20, .98], shade: [.38, .58, .70], dusk: ['7fb9c4', .55], halo: [-.1, 0], leafy: 1, hills: 1, clouds: 0 },
  },
  // Somebody has planted this, in beds, and then let go. Everything hangs from the rims.
  plants: ({ book, kit, flora, front, finds }) => book.hanging
    .ground({ soil: 'turf', patch: 'moss', size: 3, way: 'light' })
    .without('climber', 'ledge climber', 'ledge', 'shelf')
    .change('umbrella', { apart: 6, size: [.65, 1.0], patches: 15, share: .2, dense: ({ rim }) => rim < 1.4 ? .3 : 0, clear: .5, name: 'umbrella' })
    .change('broadleaf', { apart: 1.5, size: [.9, 1.5], dense: ({ foot, wall }) => wall > 6 ? .3 : 0, name: 'broadleaf' })
    .change('blooms', { apart: .8, patches: 6, share: .3, dense: ({ wall }) => wall > 1.8 ? 1 : 0, name: 'blooms' })
    .change('tussock', { apart: .6, dense: ({ wall }) => wall > 2.0 ? .85 : 0, name: 'tussock' })
    .trees(kit.greattree({ height: 18, wide: 2.2 }), { apart: 24, size: [.5, .8], dense: ({ wall }) => wall > 6 ? .35 : 0, clear: 2.5, name: 'greattree' })
    .trees(kit.pagoda({ height: 4 }), { apart: 5, size: [.7, 1.4], patches: 17, share: .16, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'pagoda' })
    .trees(flora.balloon, { apart: 9, size: [.8, 1.5], dense: ({ foot, wall }) => wall > 6 ? .25 : 0, name: 'balloon' })
    .bushes(...front({ patches: 7, share: .05, clear: .35 }))
    .bushes(kit.broadleaf({ height: 1.55, leaves: 10, wide: .6, tint: 'deep' }), { apart: 1.4, size: [.8, 1.25], patches: 9, share: .22, dense: ({ way, meters }) => way > .8 && way < 3 && !(meters > 1164 && meters < 1178) ? 1 : 0, clear: .1, reach: 60, name: 'dark leaf' })
    .bushes(flora.candles, { apart: 1.8, patches: 12, share: .12, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'candles' })
    .bushes(flora.chimes, { apart: 1.8, patches: 12, share: .12, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'chimes' })
    .bushes(flora.jugs, { apart: 1.8, patches: 13, share: .1, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'jugs' })
    .bushes(flora.umbel, { apart: 1.7, patches: 12, share: .1, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'umbel' })
    .bushes(flora.posy, { apart: 1.6, patches: 10, share: .12, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'posy' })
    .bushes(flora.rosette, { apart: 1.6, patches: 9, share: .12, dense: ({ foot, wall }) => wall > 6 ? 1 : 0, name: 'rosette' })
    // Beds along the top of each wall: red, cream, green, and red again.
    .herbs(kit.blooms({ height: 1.05, stems: 18, tint: 'flower', heart: 'sun' }), { apart: .32, dense: f => f.rim < 1.5 && Math.floor(f.meters / 8) % 3 === 0 ? 1 : 0, clear: .2, reach: 140, name: 'bed red' })
    .herbs(kit.blooms({ height: 1.0, stems: 17, tint: 'petal', heart: 'sun' }), { apart: .32, dense: f => f.rim < 1.5 && Math.floor(f.meters / 8) % 3 === 1 ? 1 : 0, clear: .2, reach: 140, name: 'bed cream' })
    .herbs(kit.tussock({ height: 1.0, blades: 18, heads: 4, tint: 'lawn' }), { apart: .34, dense: f => f.rim < 1.5 && Math.floor(f.meters / 8) % 3 === 2 ? 1 : 0, clear: .2, reach: 140, name: 'bed green' })
    // The one tidy bed beside the trail, where somebody still works.
    .herbs(kit.blooms({ height: .58, stems: 13, tint: 'petal', heart: 'sun' }), { apart: .3, dense: f => f.meters > 1119 && f.meters < 1129 && f.aside > -4.0 && f.aside < -2.2 ? 1 : 0, clear: .1, reach: 90, name: 'tidy bed' })
    // A tree or two has pushed its trunk through the wall.
    .trees(kit.greattree({ height: 15, wide: 2.0 }), { apart: 55, size: [.45, .65], patches: 35, share: .2, dense: ({ rim }) => rim < 1.2 ? 1 : 0, clear: .5, name: 'through wall' })
    // Ivy and flowers hang in separate patches, so bare wall stays between them.
    .hanging(kit.climber({ long: 4.4, wide: 3.4, strands: 20, tint: 'moss' }), { on: 'rim', apart: 2.2, patches: 9, share: .3, size: [1, 1.8], dense: .85, reach: 200, name: 'ivy' })
    .hanging(kit.climber({ long: 3.8, wide: 2.8, strands: 15, tint: 'flower' }), { on: 'rim', apart: 2.6, patches: 9, share: .17, size: [.9, 1.6], dense: .7, reach: 200, name: 'red fall' })
    .hanging(kit.climber({ long: 3.6, wide: 2.6, strands: 14, tint: 'petal' }), { on: 'rim', apart: 2.6, patches: 9, share: .17, size: [.9, 1.5], dense: .7, reach: 200, name: 'cream fall' })
    .hanging(flora.chimes, { on: 'rim', apart: 2.4, patches: 10, share: .2, size: [.9, 1.4], dense: .6, reach: 120, name: 'hanging bells' })
    // The lawn that nobody mows. Small white flowers stand in it, low grass comes up around the stones of the path, and the trees on the walls drop their petals, which nobody sweeps up.
    .cover(kit.blooms({ height: .2, stems: 6, tint: 'petal', heart: 'sun' }), { apart: .62, size: [.8, 1.3], patches: 5, share: .42, dense: ({ wall }) => wall > 1.2 ? .9 : 0, clear: .05, thick: .3, reach: 34, name: 'daisies' })
    .cover(kit.tussock({ height: .24, blades: 10, heads: 0, tint: 'mint' }), { apart: .42, size: [.7, 1.3], patches: 4, share: .6, dense: ({ way, wall }) => wall > 1.2 ? way < 1.6 ? 1 : .55 : 0, clear: 0, thick: .4, reach: 26, name: 'low lawn' })
    .cover(kit.litter({ wide: 1.2, leaves: 11, tints: ['petal', 'flower', 'petal'] }), { apart: .9, size: [.5, .9], patches: 9, share: .4, dense: ({ way }) => way < 2.4 ? .8 : .2, clear: -.7, reach: 24, name: 'fallen petals' })
    .rocks(...finds(kit.jug(), kit.jar({ height: 2 }), kit.cart(), kit.oldlamp(), kit.dripper())),
  models: {
    gardener: ({ kit }) => kit.neighbor({ tint: 'flower' }),
    shadeumbrella: ({ kit }) => kit.umbrella({ height: 7.5, clouds: 6, tint: 'deep' }),
  },
  things: [
    ['jar', [1101, 11], { room: 2 }],
    ['jar', [1106.1, 8.2], { size: .7, room: 1.3 }],
    ['gardener', [1121, -2.6, 270], { size: 1.7, seen: 180, room: .7 }],
    ['greattree', [1175, 5], { size: .9, seen: 220, room: 5, faces: 'way' }],
    ['bench', [1167.4, 4.4], { faces: 'way', size: 1.25, seen: 110, room: 2.2 }],
    ['shadeumbrella', [1172, 5.4], { size: 1.15, seen: 170, room: 2.6 }],
    ['greattree', [1100, -10.4], { size: .42, seen: 190, room: 2.2 }],
    ['greattree', [1136, -10.8], { size: .45, seen: 200, room: 2.4 }],
    ['greattree', [1140, 16], { size: .42, seen: 190, room: 2.2 }],
    ['napper', [1256, 5.2, 25], { faces: 'way', room: 2.4 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [1292, -2, 'We have eaten something red. It was a good decision. The yellow one was not.'],
  ],
}
