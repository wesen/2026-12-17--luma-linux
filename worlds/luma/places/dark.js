// 9. The Dark, from 2500 to 2800 meters, 20:30. It has no sentence.
// What stays with you: the tall one bends over the lamp.
//
// It is the gorge of the morning once more, without a sun, and at its end one steps out into a light that comes from the ground.
// Nothing shines here, so everything has to be read from its outline: near things are black, and what is far away is lighter, because the mist holds the last of the sky.
// It gets narrower until 2790, where the way turns. The turn hides what comes. Behind it there is a sill, and from there one sees everything at once.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
import { tube, turned } from '../../lib/shapes.js'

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
    rooms:  [{ at: [2612, -7], turn: -170, long: 120, r: 4.5 }],   // a crack in the left wall, running straight out of the land, so that the sky stands far in it
    open:   [{ at: [2612, -6], r: 7, high: .4 }],
    views: [{ from: [2596, 0], to: [2650, 0], wide: 3, high: .5 },              // the tall one, from its feet to its head
            { from: [2608, 0], turn: -170, long: 100, wide: 5.5, high: 1.2 },              // into the crack
            { from: [2803, 0], to: [2863.5, -10], wide: 6, high: 1.1 },       // from the sill to the great flower, low up to the thicket
            { from: [2863.5, -10], to: [3032, 16], wide: 6, high: 5 }],       // and inside of it the roof may close. One sees the flower at the end of the path
    groves: [{ at: [2814, -8], r: 6, deep: 1 }, { at: [2818, 9], r: 6, deep: 1 }, { at: [2830, -10], r: 7, deep: 1 }, { at: [2838, 8], r: 7, deep: 1 }],
  },
  light: {
    // Thick air until the bell comes down, so that everything near is an outline. From the water on, clear night, and the stars doubled in it.
    sky:   [[2560, 12, 29, .07, 2.45], [2612, 11, 29, .08, 3.4], [2648, 10, 30, .10, 2.4], [2666, 10, 30, .05, 1.7], [2706, 10, 30, .04, 1.1], [2742, 11, 29, .05, 1.3], [2780, 12, 28, .08, 1.0], [2804, 15, 26, .36, .22], [2850, 16, 26, .4, .4], [2910, 16, 26, .4, .5]],      // clear air on the sill, so that one sees the great flower
    // The black water. It mirrors only where one stands in it.
    mirror: [[2654, 0], [2664, 1], [2706, 1], [2716, 0]],
    moods: [[2560, 'gloom'], [2644, 'gloom'], [2664, 'starlit'], [2790, 'starlit'], [2806, 'Night Bloom'], [2910, 'Night Bloom']],
  },
  moods: {
    // The last of the sky hangs in the mist. The haze is much lighter than anything that stands here, so whatever is near becomes an outline.
    gloom: { of: 'The Dark', colors: { sky: '23214e', haze: '918cc9', sun: 'a29dd8', wood: '3f3968', moss: '2e2a5c', mint: '3a3670' }, sunlight: [.8, .86, 1.15], shade: [.6, .66, 1.05], dusk: ['3a3672', .4], halo: [0, 0], leafy: 0, hills: 0 },
    // The lamp is out, and one sees for the first time how many stars there are. The walls go black, the sky holds them, and the water carries them twice.
    starlit: { of: 'The Dark', colors: { sky: '1c1a50', haze: '5c58a4', sun: 'c6c2f8', wood: '2a2650', stone: '1e1b4a', slate: '191648', moss: '302c60', mint: '3c3878', deep: '070718', water: '0b0a26', petal: 'd8d4f0', flower: 'eceafb' }, sunlight: [.7, .76, 1.08], shade: [.58, .62, .98], dusk: ['191552', .3], halo: [0, 0], leafy: 0, hills: 0, starry: 1, still: 1 },
  },
  // The gorge once more, without a sun. Only what needs no light, and nothing that shines.
  plants: ({ biotope, kit, by, front }) => biotope('The Dark')
    .rocks(kit.crag({ size: 3.6, layers: 6, lean: .1 }), { apart: 4.6, size: [.6, 1.4], dense: ({ foot }) => .75 * by(foot, 5), name: 'crag' })
    .rocks(kit.mossrock(), { apart: 2.6, size: [.7, 1.4], dense: ({ foot }) => .08 + .5 * by(foot, 4), name: 'mossrock' })
    .hanging(kit.hangroot({ long: 3 }), { apart: 2.6, on: 'rim', dense: .5, name: 'roots' })
    .trees(kit.fiddlehead({ height: 2.6 }), { apart: 3.4, size: [.6, 1.4], patches: 12, share: .36, clear: .5, name: 'curl' })
    .bushes(kit.fernlet({ height: .9 }), { apart: 1.2, size: [.8, 1.6], patches: 8, share: .42, clear: .1, thick: 0, name: 'black fern' })
    .bushes(kit.broadleaf({ height: 1.3 }), { apart: 2.6, size: [.8, 1.5], patches: 10, share: .3, clear: .1, thick: 0, name: 'black leaf' })
    .bushes(...front())
    .floor({ moss: .45, turf: .3 })
    // The first flowers of the night. They do not shine: the starlight finds them, and they are the palest thing on the ground.
    .herbs(kit.cupflower({ height: 1.3, tint: 'flower' }), { apart: .7, size: [1.2, 1.9], patches: 8, share: .65, dense: ({ meters }) => (meters > 2726 && meters < 2784 ? .7 : 0) + (meters > 2768 && meters < 2792 ? .6 : 0), clear: .25, name: 'first flowers' }),   // they gather towards the turn, and stop there
  things: [
    // One black fern stands in front of the gap, so that the pale air in it has an outline.
    ['gapfern', [2613.5, -3.2], { seen: 60, room: .6 }],
    // Fallen trees. Here they are only black beams across the last of the sky.
    ['crossing', [2694, .4, -14], { seen: 130, up: 9.5, lean: 8 }],
    ['ledges', [2694, .4, -14], { seen: 130, up: 9.5, lean: 8 }],          // it lies on them. Without them it seems to float, because one does not see that it goes into the rock
    // Somebody who went ahead has hung a lamp on it. It is the only warm thing in this gorge, and one sees it when one's own light has gone out: once above the water, and once in it.
    ['waylamp', [2693.4, -.5], { up: 9.2, seen: 48, size: 1.55 }],
    ['crossing', [2742, -.6, 11], { seen: 130, up: 8, lean: -7, size: .9 }],
    ['far ledges', [2742, -.6, 11], { seen: 130, up: 8, lean: -7, size: .9 }],
  ],
  shows: [{ from: 2560, to: 2578, at: [2574.4, 2.6], looks: [2572, 1.7] },   // beside the stones, until one has read what lies under them
          { from: 2596, to: 2612, at: [2611.4, -2.2], looks: [2612, -12] }],   // and at the crack in the wall. It looks into the night for a while, as if it knew what comes next
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [2572, 1.7, 'It is dark from here on. If your light goes out, keep walking. Do not look for it. That is all we know, and it was enough.'],
  ],
  models: {
    gapfern: ({ kit }) => kit.fernlet({ height: 1.1 }),
    ledges: ({ kit }) => kit.ledgepair(),
    'far ledges': ({ kit }) => kit.ledgepair({ left: 5.2, right: 6.9 }),
    // It hangs down from the point where it is put: a cord, a hood, and a small flame behind glass.
    waylamp: ({ part, points }) => part('waylamp')
      .shape(tube([[0, .3, 0], [.05, -1.6, .03], [0, -3.3, 0]], .018).sides(5).steps(9)).marks('plain').tint('#14122c').shade('#0c0a1c')
      .emit(part('hood').shape(turned([[.02, .3], [.1, .24], [.26, .06], [.3, -.02], [.27, -.03]]).sides(10)).marks('plain').tint('#1c1a3a').shade('#0c0a1c').lift(-3.56), points([[0, 0]]))
      .emit(part('flame').shape(turned([[.02, .02], [.15, -.04], [.2, -.2], [.17, -.36], [.06, -.46], [.01, -.47]]).sides(12)).marks('plain').tint('#ffc65a').fade('#fff0b8').shade('#ff9c3c').glow(1.2).reach(2).lift(-3.56), points([[0, 0]])),
  },
}
