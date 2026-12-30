// 12. The Shore, from 3500 to 3670 meters, 6:12 on the next morning. "The way ends where the day begins."
// What stays with you: the hill opens its eyes.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Dunes hide the sea. In the gap at 3562 meters it is there, all at once. From there the land sinks and gets narrower, with water on both sides, and the trail ends in the sea.
  land: {
    from: 3488, to: 3800, fade: 22, ledges: 1, thick: .6,
    boards: [[3444, 3559, .9]],          // from the marsh over the dunes, up to where one sees the sea. Somebody from the tower goes down there every morning
    //        m    left right rise wall  low  rough
    floor: [[ 3488, 40,  40,  30,   8,  2.4, 1.2],
            [ 3516,  4,   5,  17,   7,  3.0, .5],
            [ 3546,  3,   4,  17,   7,  4.2, .5],          // between the dunes
            [ 3562,  4,   5,  16,   5,  5.2, .3],          // the gap
            [ 3582, 24,  26,  20,  -2,  2.4, .3],
            [ 3610, 36,  36,  24,  -3,   .9, .2],          // the beach
            [ 3642, 24,  24,  20,  -3,   .45, .1],
            [ 3662, 12,  12,  16,  -3,   .1, .04],
            [ 3670,  9,   9,  14,  -3,  -.12, .03],        // the end
            [ 3800,  9,   9,  14,  -3,  -.12, .03]],
    views:  [{ from: [3560, 0], to: [3670, 0], wide: 12, high: .5 }],
  },
  light: {
    // In the dunes there is only a glow. In the gap the sun is half out of the sea, and while one walks down to the water it rises.
    sky:    [[3500, -17, 2.4, .04, .5], [3530, -17, 2.4, .04, .5], [3550, -17, .4, .4, .5], [3566, -17, 1, 1, .4], [3670, -17, 5.4, 1, .25]],
    moods:  [[3500, 'before'], [3550, 'before'], [3572, 'dawn'], [3670, 'dawn']],
    mirror: [[3560, 0], [3572, 1], [3670, 1]],
  },
  moods: {
    before: { of: 'Coral Sky',
      colors: { sky: '3a3f7d', haze: 'f0a39a', sun: 'ffe2b0', far: '8a77a8', cliff: '6d5f94', range: '584f85', ridge: '463f70', dark: '2a2850', ink: '1b1a36',
        lawn: 'a88fa0', turf: '8f7892', under: '6b5a80', deep: '453d68', moss: '9a8a9a', mint: 'e3c9b8', straw: 'e8bd86', wood: 'd9b6a6', stone: '9a8bb0', slate: '7d7098', water: '4a5a92', foam: 'e6c4c4' },
      sunlight: [1, .86, .8], shade: [.62, .62, .92], dusk: ['5a5aa0', .8], halo: [.05, 0], leafy: 1, hills: 0, starry: .5 },
    dawn: { of: 'Coral Sky',
      colors: { sky: '7fa6d8', haze: 'ffcf9e', sun: 'fff0c8', far: 'c9a6b8', cliff: 'b08aa6', range: '94749a', ridge: '6f5a86', dark: '3d3866', ink: '26233f',
        lawn: 'f3cfa8', turf: 'e6b996', under: 'b98a90', deep: '6f5a88', moss: 'd8c08c', mint: 'fbe6bd', straw: 'ffd27a', wood: 'ffe9c8', stone: 'd9bcb6', slate: 'b096aa', water: '3f7fa0', foam: 'fff1dc', light: 'fff3cf' },
      sunlight: [1.14, .98, .82], shade: [.66, .66, .98], dusk: ['93a7da', .85], halo: [0, 0], leafy: 1, hills: 0 },
  },
  // What the sea has brought: one thing from every place, backwards. First from the moor that one has just left, and last from the first minute.
  models: {
    foundlamp: ({ kit }) => kit.found(kit.oldlamp({ height: 1.1 }), { colors: ['#7fae5e', '#2f5a50', '#c98a3a'], turn: 180, wide: .4 }),          // Thirty Doors: it stood beside the path, and it is out
    foundbloom: ({ kit }) => kit.found(kit.bulb({ glow: 1, ribs: 7 }).size(.42), { colors: ['#8ff5d2', '#ff9de0', '#2f6f86'], turn: 40, sunk: -.04, wide: .34 }),          // the Night Bloom: a bulb of the night, gone out by morning
    foundpale: ({ kit }) => kit.found(kit.blossom({ petals: 7, rings: 2, open: 60, wide: .5, curl: .4 }).size(.32), { colors: ['#e9e0ee', '#b9a9c9', '#5c5796'], lies: 8, sunk: -.06, wide: .26, side: 1 }),          // the Dark: one of the few pale flowers, without a stem
    foundskull: ({ kit }) => kit.found(kit.skull({ size: .11 }), { colors: ['#f3e0c2', '#c98f86', '#7c4767'], turn: 110, sunk: -.13, wide: .32 }),          // where the large ones lay down: a small one that lay down beside them
    foundsnow: ({ kit }) => kit.found(kit.boulder({ size: .34 }), { colors: ['#eaf5fa', '#c6d8e6', '#96aec4'], turn: 200, sunk: -.06, wide: .34 }),          // the Long White: it has not melted
    foundchime: ({ kit }) => kit.found(kit.tubes({ height: .36, count: 1, tint: 'petal' }), { colors: ['#f7d3c4', '#ffb8c9', '#5c5796'], turn: 70, sunk: -.05, wide: .24, side: -1 }),          // the Opal Shallows: one tube that sang in the water
    foundjug: ({ kit }) => kit.found(kit.jug({ ribs: 6 }).size(.26), { colors: ['#ffd392', '#ff7c33', '#a2774b'], turn: 150, sunk: -.05, wide: .28 }),          // the Hanging Gardens: a small jug out of the beds
    foundmoss: ({ kit }) => kit.found(kit.cushion({ size: .36, cups: 2 }), { colors: ['#9fc744', '#63a448', '#12473f'], turn: 20, sunk: -.02, wide: .34 }),          // the Moss Cathedral: a clump of the moss, with its cups
    foundgourd: ({ kit }) => kit.found(kit.gourd({ size: .09 }), { colors: ['#ffe390', '#fa6046', '#997369'], turn: 250, sunk: -.03, wide: .24 }),          // the Open Pasture: one of the small houses of the village that turns
    foundstone: ({ kit }) => kit.found(kit.holestone({ size: .46 }), { colors: ['#ecd2ba', '#9c7f92', '#ecd2ba'], lies: 5, turn: 6, sunk: .07, wide: .34, side: 1 }),          // First Light: a stone with a hole. The sun stood in a gate this morning, and now a small window of light lies in the shadow of this stone
    foundshell: ({ kit }) => kit.found(kit.shell({ size: .26, lit: 0 }), { lies: 24, sunk: .04, wide: .3, side: -1 }),          // the Hollow: it was as large as a house, because one was as small as a beetle
  },
  things: [
    ['foundlamp', [3599, -1.3, 50], { seen: 60 }],
    ['foundbloom', [3603.4, 1.5, 30], { seen: 60, room: .5 }],
    ['foundpale', [3604.9, 2.3, 60], { seen: 60, room: 1.1 }],
    ['foundskull', [3613.4, -2.1, 20], { seen: 60, room: .6 }],
    ['foundsnow', [3617.2, -1.1, 90], { seen: 60, room: .5 }],
    ['foundchime', [3627.4, 1.9, 110], { seen: 60, room: .5 }],
    ['foundjug', [3628.6, 1.2, 40], { seen: 60, room: .5 }],
    ['foundmoss', [3636, -1.8, 200], { seen: 60, room: .5 }],
    ['foundgourd', [3643.6, 2.4, 150], { seen: 60, room: .5 }],
    ['foundstone', [3648.4, -1.1, 0], { seen: 60, room: .5 }],
    ['foundshell', [3653, 1.2, -30], { seen: 60 }],
  ],
  // The only place besides First Light where oats grow. They hold the sand.
  shows: [
    // It stands beside the blanket that nobody has slept in.
    { from: 3617, to: 3631, at: [3624.4, 5.5], looks: [3626.4, 6.5] },
    // The whole way it has looked back, as if somebody was missing. Nobody is missing any more. It looks at the sun, and it needs no lamp.
    { from: 3661, to: 3700, at: [3670, .85], looks: 'ahead', light: .1 },
  ],
  plants: ({ book, kit, ease, by, finds, cup }) => book.shore.without('umbrella', 'bottletree', 'tubes', 'thicket', 'mossrock', 'stack tree', 'stack fern', 'reedbed', 'stack')
    // Dune grass holds the dunes. On the beach there is less and less of it, and at the water there is none.
    .change('oats', { apart: .8, patches: 9, share: .75, dense: ({ meters, wall }) => meters < 3572 ? 1 : ease(3636, 3580, meters) * .5, clear: .1, reach: 110 })
    .change('tussock', { dense: ({ meters }) => meters < 3560 ? .5 : ease(3630, 3570, meters) * .35 })
    // The morning after high water: the sea has left a broken line of weed where it stood, and the sand below it is still wet.
    .change('seaweed', { apart: .7, dense: ({ water, high, noise }) => Math.max(.8 * by(Math.abs(water - 2.4), .8), .75 * by(Math.abs(high - (1.05 + .08 * noise(13, 5))), .07) * ease(.35, .55, noise(6, 2)), .05 * ease(1, .3, high) * ease(.72, .8, noise(15, 8))) })
    .change('shingle', { dense: ({ water, high, noise }) => Math.max(.8 * by(water, 2.6), .3 * by(Math.abs(high - 1.02), .1) * ease(.45, .62, noise(9, 6)), .04 * ease(1, .35, high) * ease(.74, .82, noise(15, 4))) })
    .floor({ straw: ({ noise }) => .28 * ease(.4, .6, noise(8)), moss: 0,
      stain: ({ high, noise }) => .7 * ease(1.12, .88, high) * (.65 + .35 * noise(12, 2)),        // the wet sand, from where the sea stood
      slate: ({ high, noise }) => .38 * ease(.5, .02, high) * ease(.5, .62, noise(9, 3)) })       // where it is wettest
    .herbs(cup, { apart: 1, patches: 8, share: .24, dense: ({ water }) => ease(4, 8, water), name: 'cup' })
    .rocks(...finds(kit.shell({ size: 1.3 }), kit.boat(), kit.bone({ thick: .09, end: .8 }))),
  // The fire on the last beach, and the cup beside the fourth blanket.
  sounds: [{ at: [3628.4, 6.3], what: 'fire' }, { at: [3626.4, 7], what: 'tea' }],
}
