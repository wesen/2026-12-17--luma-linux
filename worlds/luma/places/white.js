// 7. The Long White, from 1720 to 2110 meters, 16:36. "Listen."
// What stays with you: a harp, alone.
//
// "The Line", entered through a short throat of The White Fold: one comes out of a
// narrow white passage at about 1800, the plain opens and there is almost nothing,
// one thin seam of dark stones, footprints, one small warm cup, and the harp on its
// low crest, throwing long shadows of its strings across the snow.
export default {
  land: {
    from: 1702, to: 2128, fade: 26, ledges: 2,
    //        m   left right rise wall  low rough
    floor: [[1702, 34,  34,  20, 12,  4.8, .5],
            [1718,  8,   9,  12, 18,  5.0, .4],
            [1745,  6,   7,  12, 20,  5.3, .4],   // the narrow throat of the Fold
            [1778, 5.5, 6.5, 12, 20,  5.8, .4],
            [1796,  8,  12,  14, 14,  6.3, .4],   // it opens
            [1815, 26,  34,  30,  8,  6.6, .35],
            [1835, 52,  58,  42,  7,  6.0, .38],
            [1865, 54,  58,  42,  7,  6.0, .4],
            [1930, 48,  56,  40,  7,  8.2, .4],
            [1954, 44,  56,  40,  7, 10.5, .35],   // the harp on a low flat crest
            [1990, 48,  56,  40,  7,  9.0, .4],
            [2040, 56,  62,  42,  7,  6.5, .4],
            [2110, 68,  70,  42,  7,  5.0, .35],
            [2128, 70,  70,  42,  7,  5.0, .35]],
    // Low drifts on the plain cast long blue shadows across the footprints; far, soft ones on the left.
    mounds: [
      [1835, 26, 15, 3.2], [1880, 30, 16, 3.6], [2004, 26, 15, 3.2],
      [1835, -38, 28, 4.0], [1920, -36, 26, 3.5], [2005, -34, 26, 4.0],
      [2080, -38, 28, 4.0], [1975,  60, 28, 4.0], [2076,  46, 26, 4.0],
    ].map(([m, off, r, high]) => ({ at: [m, off], r, flat: .36 * r, high })).concat([
      // Two long drifts across the way. One comes to them in the light, climbs through their blue shade, and sees the harp above the crest.
      { at: [1838, 9], turn: -62, long: 44, r: 9.5, flat: .6, high: 1.5 }, { at: [1902, -10], turn: 118, long: 52, r: 10.5, flat: .6, high: 1.7 },
    ]),
    open: [{ at: [1954, 17], r: 16, high: .35 }],
    views: [{ from: [1745, 0], to: [1800, 0], wide: 2.5, high: 1 },
            { from: [1805, 0], to: [1954, 17], wide: 9, high: 1 },
            { from: [1865, 0], to: [1954, 17], wide: 9, high: 1 },
            { from: [1938, 0], to: [1954, 17], wide: 10, high: 1 },
            { from: [1960, 0], to: [1954, 17], wide: 6, high: 1 },
            { from: [2040, 0], to: [1954, 17], wide: 6, high: 1 }],
  },
  light: {
    //        m   turn high power mist
    sky:   [[1716, 50.4, 20.8, .93, .81],
            [1740, 51, 15, .95, .80],
            [1775, 56, 9,  1,   .68],
            [1954, 58, 8,  1,   .60],
            [2050, 60, 8.5, .98, .66],
            [2090, 61, 8.5, .98, .66]],          // from here on the next chapter has the light (basin.js)
    moods: [[1716, 'arrival'], [1724, 'arrival'], [1740, 'line'], [2090, 'line']],
  },
  moods: {
    // A paler, greyer snow at the threshold, so the cold arrives from the shallows before the blue of the Long White takes over.
    arrival: {
      of: 'Glass Tundra',
      colors: {
        sky: '9bb8d2', haze: 'eee7e4', sun: 'fff4e0',
        far: 'b9b7d0', cliff: 'a1a3c1', range: '8086a9', ridge: '5e648d', dark: '343a61', ink: '21264a',
        lawn: 'd6dce8', turf: 'b8c0d6', under: '7884a6',
        stone: 'eef1f6', foam: 'f8fafc', slate: '9fa9c0', wood: 'cfd4de',
        moss: 'd3dbe4', mint: 'eef3f8', petal: 'e6cfd7', flower: 'd49aa8', straw: 'e9e0c9', light: 'fbf8ef',
      },
      sunlight: [1.08, .98, .90], shade: [.72, .78, 1.0],
      dusk: ['929bc2', .58], halo: [-.04, -.08],
      leafy: 1, hills: 0, clouds: 0,
    },
    line: {
      of: 'Glass Tundra',
      colors: {
        sky: '48619c', haze: 'ffdfc4', sun: 'fff2d4',
        stone: 'f5f8ff', foam: 'ffffff', slate: '7e8ec2',
        lawn: 'e9eef8', turf: 'aeb9da', under: '566290',
        moss: 'eef3ff', mint: 'ffffff', petal: 'ffffff',
        straw: 'ff8b36',
      },
      sunlight: [1.10, .92, .72],
      shade: [.48, .55, .98],
      dusk: ['7880be', .7],
      halo: [-.04, -.12],
      leafy: 1, hills: 0, clouds: 0,
    },
  },
  plants: ({ biotope, kit }) => biotope('The Long White')
    .ground({
      soil: { kind: 'turf', tint: 'stone', light: 'foam', shade: 'slate' },
      rock: { kind: 'beds', tint: 'stone', light: 'foam', shade: 'slate', stain: 'slate' },
      way: 'stone',
    })
    .herbs(kit.tussock({ height: .55, blades: 9, heads: 0 }), { apart: 6.5, patches: 14, share: .1, size: [.6, 1.1], clear: .3, reach: 60, name: 'dry grass' })
    .cover(kit.tussock({ height: .35, blades: 7, heads: 0 }), { apart: 4.5, patches: 10, share: .08, size: [.5, .9], clear: .2, reach: 32, name: 'low grass' }),
  dress: {
    tussock: { soft: true, swap: { lawn: 'slate', under: 'ridge', turf: 'slate' } },
  },
  models: {
    darkrock: { make: ({ kit }) => kit.mossrock({ size: 1 }), swap: { stone: 'ink' } },
    // It stands again at the camp under the ribs, on the bench of Thirty Doors, and beside the fourth blanket, and it has the same size everywhere. Here it was half as large again, and strangers saw a bucket.
    cupwarm: ({ kit, part, points }) => part('served').emit(kit.folded({ wide: .8, deep: .62 }), points([[0, 0, 74]])).emit(kit.warmcup({ size: 1.25 }).lift(.118), points([[.02, 0]])),
  },
  // One sees the harp from the way in, tiny, in the gap at the end of the fold.
  landmarks: { note: { see: 260 } },
  things: [
    // The last bare footprints come up from the shallows and end at the edge of the white plain.
    ['barewalk', [1702, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1710, .95], { size: 1.0, seen: 60, room: 0, up: .012 }],
    ['barewalk', [1718, .85], { size: 1.0, seen: 60, room: 0, up: .012 }],
    // Half-buried dark stones just right of the footprints, a broken seam in the snow.
    ['darkrock', [1754, 3.0], { size: 1.0, seen: 130, room: 1.0 }],
    ['darkrock', [1794, 4.0], { size: 1.3, seen: 150, room: 1.2 }],
    ['darkrock', [1834, 2.8], { size: 1.1, seen: 160, room: 1.0 }],
    ['darkrock', [1872, 4.6], { size: 1.4, seen: 170, room: 1.2 }],
    ['darkrock', [1910, 3.2], { size: 1.2, seen: 170, room: 1.0 }],
    ['darkrock', [1938, 5.6], { size: 1.4, seen: 170, room: 1.2 }],
    ['darkrock', [1950, 7.2], { size: 1.1, seen: 170, room: 1.0 }],
    ['cupwarm', [1944, -1.1, -90], { faces: 'way', seen: 190, room: 1.4 }],
  ],
  // Nothing but wind and steps, and then, from very close, the tea.
  sounds: [{ at: [1944, -1.1], what: 'tea', near: .5 }],
  notes: [
    [2078, -1.8, 'Nobody has said a word since yesterday. We are not angry. There is only nothing that has to be said.'],
  ],
}
