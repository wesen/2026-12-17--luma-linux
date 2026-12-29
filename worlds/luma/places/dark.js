// 9. The Dark, from 2500 to 2800 meters, 20:30. It has no sentence.
// What stays with you: the tall one bends over the lamp.
//
// It is the gorge of the morning once more, without a sun, and at its end one steps out into a light that comes from the ground.
// Nothing shines here, so everything has to be read from its outline: near things are black, and what is far away is lighter, because the mist holds the last of the sky.
// It gets narrower until 2790, where the way turns. The turn hides what comes. Behind it there is a sill, and from there one sees everything at once.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  land: {
    from: 2548, to: 2850, fade: 24, ledges: 3,
    //        m    left right rise wall  low rough
    floor: [[2548, 26,  26,  20,  16,  1.8, .9],
            [2582, 11,  12,  11,  21,  1.5, .5],
            [2616,  6.5, 7.5, 8,  25,  1.3, .35],
            [2648,  7.5, 8.5, 8,  27,  1.3, .3],         // the tall one stands here, in the only wide place
            [2666,  5.4, 5.8, 7,  27, -.10, .06],         // a finger deep, and without a ripple
            [2704,  4.6, 5.4, 7,  26, -.10, .06],
            [2722,  4.4, 5.4, 7,  26,  1.1, .35],
            [2758,  3.6, 4,   6,  24,  1.1, .3],
            [2788,  3.4, 3.2, 5,  20,  3.4, .3],         // the narrowest place, at the turn. The trail climbs here
            [2804,  5,   5,   8,  14,  5.6, .3],         // the sill
            [2818, 24,  24,  18,   8,  5.0, .4],
            [2850, 70,  70,  26,  10,  1.6, .8]],
    /** What grows where, if it is not what the parts of the way say. From one line to the next, one biotope goes over into the other. */
    grows: [[2600, 'dark'], [2798, 'dark'], [2811, 'bloom'], [2900, 'bloom']],
    views: [{ from: [2596, 0], to: [2650, 0], wide: 3, high: .5 },              // the tall one, from its feet to its head
            { from: [2803, 0], to: [2863.5, -10], wide: 6, high: 1.1 },       // from the sill to the great flower, low up to the thicket
            { from: [2863.5, -10], to: [3032, 16], wide: 6, high: 5 }],       // and inside of it the roof may close. One sees the flower at the end of the path
    groves: [{ at: [2814, -8], r: 6, deep: 1 }, { at: [2818, 9], r: 6, deep: 1 }, { at: [2830, -10], r: 7, deep: 1 }, { at: [2838, 8], r: 7, deep: 1 }],
  },
  light: {
    sky:   [[2560, 12, 29, .07, 2.45], [2600, 10, 30, .05, 2.6], [2630, 10, 30, .16, 1.7], [2652, 10, 30, .14, 1.2], [2672, 10, 30, .10, .5], [2702, 11, 29, .10, .5], [2724, 11, 29, .14, 1.2], [2762, 12, 28, .16, 1.5], [2782, 14, 27, .26, .9], [2804, 15, 26, .36, .22], [2850, 16, 26, .4, .4], [2910, 16, 26, .4, .5]],      // clear air on the sill, so that one sees the great flower
    // The black water. It mirrors only where one stands in it.
    mirror: [[2654, 0], [2664, 1], [2706, 1], [2716, 0]],
    moods: [[2560, 'gloom'], [2644, 'gloom'], [2668, 'starlit'], [2704, 'starlit'], [2726, 'gloom'], [2776, 'gloom'], [2804, 'Night Bloom'], [2910, 'Night Bloom']],
  },
  moods: {
    // The last of the sky hangs in the mist. The haze is much lighter than anything that stands here, so whatever is near becomes an outline.
    gloom: { of: 'The Dark', colors: { sky: '262452', haze: '5a5698', sun: '8f8ad0', wood: '57507a' }, sunlight: [.8, .86, 1.15], shade: [.72, .78, 1.15], dusk: ['3a3672', .5], halo: [0, 0], leafy: 0, hills: 0 },
    // The lamp is out, and one sees for the first time how many stars there are.
    starlit: { of: 'The Dark', colors: { sky: '141238', haze: '4a4790', sun: '8f8ad0', wood: '3a3560' }, sunlight: [.7, .78, 1.1], shade: [.5, .56, .95], dusk: ['2a2660', .5], halo: [0, 0], leafy: 0, hills: 0, starry: 1, still: 1 },
  },
  // The gorge once more, without a sun. Only what needs no light, and nothing that shines.
  plants: ({ biotope, kit, by }) => biotope('The Dark')
    .rocks(kit.crag({ size: 3.6, layers: 6, lean: .1 }), { apart: 4.6, size: [.6, 1.4], dense: ({ foot }) => .75 * by(foot, 5), name: 'crag' })
    .rocks(kit.mossrock(), { apart: 2.6, size: [.7, 1.4], dense: ({ foot }) => .08 + .5 * by(foot, 4), name: 'mossrock' })
    .hanging(kit.hangroot({ long: 3 }), { apart: 2.4, on: 'rim', dense: .5, name: 'roots' })
    .trees(kit.fiddlehead({ height: 2.6 }), { apart: 3.4, size: [.6, 1.4], patches: 12, share: .36, clear: .5, name: 'curl' })
    .bushes(kit.fernlet({ height: .9 }), { apart: 1.2, size: [.8, 1.6], patches: 8, share: .42, clear: .1, thick: 0, name: 'black fern' })
    .bushes(kit.broadleaf({ height: 1.3 }), { apart: 2.6, size: [.8, 1.5], patches: 10, share: .3, clear: .1, thick: 0, name: 'black leaf' }),
  things: [
    ['offering', [2580, -3.2], { faces: 'way', room: 1.5, seen: 90 }],
    // Fallen trees. Here they are only black beams across the last of the sky.
    ['crossing', [2694, .4, -14], { seen: 130, up: 9.5, lean: 8 }],
    ['crossing', [2742, -.6, 11], { seen: 130, up: 8, lean: -7, size: .9 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [2572, 1.7, 'It is dark from here on. If your light goes out, keep walking. Do not look for it. That is all we know, and it was enough.'],
  ],
}
