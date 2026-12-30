// 4. The Moss Cathedral, from 670 to 1000 meters, 11:30. "Speak softly, or not at all."
// What stays with you: one shaft of light in a clearing.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // A stretch of the way for the canopy word: a narrow trunk corridor, then one bright clearing at 848.
  land: {
    from: 778, to: 900, fade: 22, ledges: 2, thick: .2,
    //        m   left right rise wall  low rough
    floor: [[ 778, 26,  24,  20,   9,  2.6, .5],
            [ 790, 12,  11,  20,   9,  2.5, .35],
            [ 800, 10,   9,  20,   9,  2.5, .35],
            [ 808, 10,   9,  20,   9,  2.5, .35],
            [ 826,  8.5, 8,  20,   9,  2.5, .3],
            [ 834, 12,  12,  20,   9,  2.5, .35],
            [ 848, 24,  24,  20,   9,  2.5, .4],
            [ 862, 36,  30,  20,   9,  2.5, .45],
            [ 876, 40,  30,  20,   9,  2.5, .45],
            [ 892, 30,  28,  20,   9,  2.6, .45],
            [ 900, 26,  26,  20,   9,  2.6, .5]],
    open: [{ at: [848, 0], r: 15, high: .5 }],
    groves: [{ at: [848, -19], r: 8, deep: 1 }, { at: [848, 19], r: 8, deep: 1 }, { at: [833, 0], r: 3.5, deep: .8 }, { at: [864, 0], r: 4, deep: 1 }, { at: [840, 0], r: 5, deep: 1 }, { at: [854, 0], r: 4, deep: .8 },
             { at: [804, -6], r: 4, deep: .8 }, { at: [814, 6], r: 4, deep: .8 }, { at: [822, -5], r: 3.5, deep: .8 }, { at: [830, 5], r: 3.5, deep: .8 }],
    views: [{ from: [830, 0], to: [848, 0], wide: 3, high: .9 },
            { from: [838, 0], to: [846, 4], wide: 2.5, high: .8 }],
  },
  light: {
    //      m    turn high power mist
    sky:   [[778, 'usual'], [920, 'usual']],
    moods: [[778, 'usual'], [806, 'beneath'], [830, 'beneath'], [840, 'glade'], [858, 'glade'], [868, 'beneath'], [890, 'beneath'], [920, 'usual']],          // the crowns close over twenty-five meters, and not between two steps
  },
  moods: {
    // The crowns close over the path. The shade is dark green; only flecks and the clearing let the sun through.
    beneath: { of: 'Moss Cathedral', colors: { sky: '55775a', haze: '6b865c', petal: 'e6c77a', red: 'e83a2c', wine: '5a2a1e' }, sunlight: [1.15, 1.04, .8], shade: [.36, .48, .45], dusk: ['9fc5b8', .55], halo: [0, -.08], leafy: 0, hills: 1, clouds: 0, canopy: .86 },
    // The clearing: a warm, pale gold floor and quiet yellow-green plants, so red is the only strong color.
    glade: { of: 'Moss Cathedral', colors: { sky: '6f8f62', haze: '8fa060', sun: 'fff3c0', stone: '8f8a62', slate: '6f7a52', wood: 'e0cf96', petal: 'ffd98a', stain: '6a5a38', ridge: '3c4a32', cliff: '4a5a3a', range: '3f5234', far: '566646', red: 'e83a2c', wine: '5a2a1e', lawn: 'a6b84c', turf: '8ca046', moss: 'a8bd50', mint: 'd6de78', straw: 'ffe89a' }, sunlight: [1.18, 1.06, .82], shade: [.42, .52, .46], dusk: ['9fc5b8', .55], halo: [0, -.08], leafy: 0, hills: 1, clouds: 0, canopy: .86 },
  },
  // Old trees, as thick as houses, and everything small at their feet. The walls are trunks, not rock.
  plants: ({ book, biotope, kit, front, finds, elder, by, ease }) => biotope('Cathedral').giants(elder, { apart: 5.5, size: [1, 1.7], dense: ({ aside }) => ease(3, 7, Math.abs(aside)), clear: 2.2, triangles: 20000, name: 'elder' })
    .with(book.forest.without('oldest tree', 'buttress', 'ledge', 'scree', 'cliff tree', 'ledge fern', 'ledge climber', 'climber', 'blooms', 'light')
      .change('greattree', { apart: 13, dense: ({ meters, aside }) => Math.hypot(meters - 852, aside) < 34 ? 0 : .55 }).change('mossrock', { dense: ({ meters }) => meters < 836 ? 0 : .22 }).change('stump', { dense: ({ meters }) => meters < 836 ? 0 : .3 })
      .change('tussock', { dense: ({ meters }) => meters < 836 ? .05 : meters < 861 ? .34 : .9 })
      .change('litter', { dense: ({ meters, shade }) => meters < 836 ? .06 : meters < 861 ? .16 : .2 + .5 * shade })
      .change('broadleaf', { dense: ({ trunk, meters }) => (meters < 836 ? .06 : .45) * (.35 + .65 * by(trunk, 4)) })
      .change('fernlet', { dense: ({ meters }) => meters < 836 ? .08 : 1 })
      .change('toadring', { dense: ({ meters }) => meters < 836 ? .15 : .8 })
      .change('fallenbranch', { dense: ({ meters }) => meters < 836 ? .12 : .5 })
      .change('mosscushion', { dense: ({ trunk, meters }) => meters < 836 ? .03 : .08 + .8 * by(trunk, 2.5) })
      .change('pebbles', { dense: ({ way, meters }) => way > .8 && way < 1.7 ? (meters < 836 ? .12 : .5) : 0 })
      .change('small roots', { dense: ({ way, trunk, meters }) => way < 2 && trunk < 7 ? (meters < 836 ? .2 : .6) : 0 })
      .change('creeproot', { dense: ({ meters }) => meters < 836 ? .25 : 1 }))
    .floor({ straw: ({ meters, noise, shade }) => meters > 835 && meters < 861 ? .85 * ease(.20, .60, noise(9)) : .75 * ease(.48, .62, noise(9, 2)) * (1 - shade) })
    .cover(kit.tussock({ height: .4, tint: 'straw' }), { apart: .55, patches: 5, share: .85, dense: ({ meters }) => meters > 835 && meters < 861 ? .9 : 0, reach: 30, thick: 0, clear: .2, name: 'edge grass' })
    .bushes(kit.fiddlehead({ height: 1.7 }), { apart: 2.2, size: [.6, 1.5], patches: 9, share: .3, name: 'curl' }).bushes(...front({ dense: ({ shade, meters }) => (meters < 836 ? .1 : .3 + .7 * shade) }))
    .herbs(kit.blooms({ tint: 'petal', heart: 'light' }), { apart: 1.4, patches: 10, share: .12, dense: ({ meters }) => meters < 836 ? .04 : .75, reach: 42, name: 'pale blooms' })
    .herbs(kit.toadstool({ height: .5 }), { around: 'elder', within: 3.4, apart: 1.5, size: [.6, 1.7], dense: .6, reach: 60, name: 'toadstool' })
    .rocks(...finds(kit.nurselog({ length: 5 }), kit.stump({ high: 1.4, wide: 1.3 }), kit.offering(), kit.oldbell({ size: .9 }), kit.shell())),
  models: {
    // It is yours ("You forgot your hat"), so it does not look like the pointed ones of the others. Those were taken for a hut, a mushroom or a snail when they lay in the grass. This one everybody recognises. It lies on a stone, a little raised, so that one sees below its brim: nobody is there.
    hat: { make: ({ kit, part, points }) => part('lost').emit(kit.mossrock({ size: .55 }), points([[-.08, 0, 40]])).emit(kit.sunhat().roll(13).lift(.235), points([[-.03, 0, 160]])), walls: false },
    slate: { make: ({ kit }) => kit.slate({ size: 2.6 }), swap: { stone: 'sun' }, walls: false },
  },
  dress: { litter: { swap: { red: 'stain', wine: 'stain' } }, toadring: { swap: { red: 'flower' } } },
  things: [
    ['offering', [770, 5], { faces: 'way', room: 1.5 }],
    ['nurselog', [796, 4.5, 60], { room: 3 }],
    ['slate', [846, 4, 0], { size: 1.5, seen: 80, room: 3.4 }],
    ['hat', [846, 4, 25], { size: 1.6, seen: 80, room: 2.8, up: .3 }],
    ['bare', [846, -18, 40], { size: 1.7, seen: 130 }], ['bare', [853, -20, 120], { size: 1.8, seen: 130 }],
    ['bare', [846, 19, 220], { size: 1.6, seen: 130 }], ['bare', [857, 20, 300], { size: 1.5, seen: 130 }],
    ['parasol', [822.4, 1.9, 20], { size: 1.8, seen: 70, room: .8 }],
    ['curl', [821.5, -2.0, 80], { size: 1.5, seen: 70 }],
    ...[[843, -7], [856, 3.4]].map(([m, off]) => ['shaft', [m, off], { size: 1 + .1 * (m % 3), seen: 110 }]),          // shafts of light
  ],
  // The small one has found the hat, and waits there until you have seen it.
  shows: [{ from: 833, to: 848, at: [844.4, 2.5], looks: [846, 4] }],
  // Under the great crowns before the clearing, water falls into stillness from far above.
  sounds: [{ at: [808, -3], what: 'drops' }],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [841, 1.9, 'You forgot your hat. We have put it where the sun finds it.'],
    [934, -2, 'The youngest asked who has built this. For a while nobody said anything. Then the oldest said: rain.'],
  ],
}
