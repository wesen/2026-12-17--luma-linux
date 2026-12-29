// 11. Thirty Doors, from 3170 to 3500 meters, 3:00 at night. "All of them are open."
// What stays with you: a tower like a snail, with thirty lit doors, and the same night behind each of them.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // A wide, wet moor. No cliff is left here, so the tower stands alone against the sky, and the water in front of it holds it a second time.
  land: {
    from: 3176, to: 3500, fade: 26, ledges: 1, thick: .2,
    //        m    left right rise wall  low  rough
    floor: [[ 3176, 40,  40,  30,  10,  2.2, 1],
            [ 3226, 80,  66,  60,   4,  .8,  .3],
            [ 3300, 90,  80,  60,   3,  .6,  .22],
            [ 3352, 90,  80,  60,   3,  .6,  .22],
            [ 3424, 70,  70,  60,   4,  .9,  .4],
            [ 3500, 40,  40,  30,  10,  2.2, 1]],
    pools:  [{ at: [[3288, -11.5], [3330, -12.5]], r: 8.5, deep: .7, bank: 2.5 },      // still water on both sides. One walks through the stars, and the tower stands in them a second time
             { at: [[3284, 12], [3332, 12.5]], r: 8.5, deep: .7, bank: 2.5 }],
    mounds: [{ at: [3346, -16], r: 13, flat: 8, high: 1.1 }],                  // it stands on dry ground
    views:  [{ from: [3236, 0], to: [3266, -2.6], wide: 4, high: .5 },
             { from: [3198, 0], to: [3344, -15], wide: 3.2, high: .45 },           // the eye goes to the lights of the tower
             { from: [3356, 0], to: [3403, 15], wide: 5, high: .55 },              // clear standing place on the way to the two
             { from: [3386, 0], to: [3403, 11], wide: 4, high: .45 },              // and from close, towards their feet
             { from: [3458, 0], to: [3500, 0], wide: 4, high: .45 }],              // and out to the pale sky above the dunes
    open:   [{ at: [3341.5, -10], r: 6.5, high: .35 }],                            // the bare yard in front of the lowest door
  },
  light: {
    sky:    [[3170, 'usual'], [3232, -8, 9, .16, .3], [3430, -8, 9, .16, .3], [3500, -17, 2.4, .04, .5]],      // the moon stands ahead, and from 3360 meters on it hangs between the two who lie there
    moods:  [[3170, 'usual'], [3226, 'bottle'], [3434, 'bottle'], [3462, 'bluehour'], [3500, 'shore/before']],          // the moon goes down, and there is only a glow above the dunes
    mirror: [[3258, 0], [3268, 1], [3336, 1], [3346, 0]],
  },
  moods: {
    // Bottle green, and copper. What lies in the shade is nearly black, so that every light counts.
    // Bottle green and the first pink cancel each other out when they are mixed: for thirty meters everything was grey. In between lies the blue hour, and it is already a little lighter than the night.
    bluehour: { of: 'The Dark', colors: {
        sky: '2f3a7c', haze: '7478b4', sun: 'c4c0ec', far: '34457e', cliff: '34457e', range: '2a3a70', ridge: '212e60', dark: '171f46', ink: '0d1230',
        bark: '2a3566', barkHi: '3e4d82', lawn: '34447c', turf: '2b396c', under: '222e60', deep: '1a2450', moss: '384a86', mint: '5a6ca4', water: '284680', foam: '6c82b6', slate: '3e4d82',
        wood: '4a588e', stone: '6470ac', stain: '28335e', petal: '6a62a0', flower: '7a66a8', red: '5a4678', wine: '24284e', straw: '6f74a8', light: 'd0d0f0' },
      sunlight: [.86, .86, 1.08], shade: [.62, .7, 1.12], dusk: ['5a5a98', .6], halo: [0, 0], leafy: 0, hills: 1, starry: .5 },
    bottle: { of: 'Lantern Marsh',
      colors: { sky: '051614', haze: '3f7158', sun: 'e6f2d0', far: '244c42', cliff: '1a3d37', range: '163631', ridge: '112b29', dark: '0a1e1c', ink: '040d0d',
        lawn: '35633c', turf: '2b5239', under: '18382c', deep: '0e2823', moss: '4f8044', mint: 'a4cc98', water: '16403a', foam: '6fae90', stone: '66826e', slate: '3c6054', wood: 'a3a878', straw: 'e2b850' },
      sunlight: [.9, 1.05, .8], shade: [.13, .24, .22], dusk: ['0d2a24', .6], halo: [-.1, -.22], leafy: 1, hills: 1, starry: 1 },
  },
  plants: ({ book, kit, by, front, finds }) => book.moor.without('pillar', 'spire', 'stilttree', 'mossrock')
    .change('bramble', { apart: 3.1, patches: 13, share: .15, size: [.55, .95] })
    .change('mosscushion', { apart: 1.6, patches: 10, share: .22, size: [.9, 1.6] })
    .change('pale blooms', { apart: .85, patches: 14, share: .16 })
    .change('cotton grass', { apart: 1.2, patches: 14, share: .28 })
    .change('tussock', { apart: .9, patches: 11, share: .26, size: [.55, 1.0] })
    .change('reedbed', { apart: .78, size: [.85, 1.35], patches: 9, share: .3, clear: .6,
      dense: ({ water, meters }) => {
        const near = meters > 3276 && meters < 3336
        const clump = meters > 3278 && meters < 3288 || meters > 3292 && meters < 3302 || meters > 3312 && meters < 3331
        return (near ? (clump ? 1 : .08) : .35) * by(water, 2.4)
      } })
    // White flowers grow around the two who lie there, in one ring, and nowhere else on the moor.
    .herbs(kit.blooms({ height: .5, stems: 9, tint: '#dcf2e6@.4', heart: '#f4ecc0' }),          // @.4: they shine a little by themselves, so that one sees them at night
      { apart: .55, size: [1.1, 1.8], clear: .5, reach: 110, name: 'moon blooms',
        dense: ({ meters, aside }) => { const d = Math.hypot(meters - 3420, aside - 22); return d > 13.6 && d < 17 ? 1 : 0 } })
    .bushes(...front({ share: .07 }))
    .rocks(...finds(kit.ringstone(), kit.waymark({ high: 3 }), kit.stump())),
  things: [
    // Lamps on both sides of the trail. Whoever cannot bear light has put out the first three, and stands at the fourth.
    ...Array.from({ length: 13 }, (_, k) => k === 3 ? null : [k < 3 ? 'deadlamp' : 'oldlamp', [3196 + 23 * k, k % 2 ? -2.3 : 2.3], { faces: 'way', seen: 150, room: .8 }]).filter(Boolean),
    ['pipes', [3486, -13, 95], { room: 7, seen: 150 }],
    // A way of flat stones from the trail up to the lowest door, and what stands outside that door.
    ...[[3336.9,-2.0],[3337.2,-2.9],[3337.5,-3.8],[3337.8,-4.7],[3338.1,-5.6],[3338.4,-6.5],[3338.7,-7.4],[3339.0,-8.3],[3339.3,-9.1],[3339.6,-9.9],[3339.85,-10.8],[3340.0,-11.8]].map(([m,a],i)=>['flatstone',[m,a],{ size: i < 8 ? .86 + .08*(i%3) : .56 + .06*(i%3), seen: 45, room: .42 }]),
    ['benchside', [3338.7, -3.1, 66], { seen: 95, room: 1.6, size: 1.05 }],
    ['cartload',  [3343.0, -6.7, 150], { faces: 'way', seen: 95, room: 1.7, size: .82 }],
    ['jug',       [3343.5, -7.9], { seen: 85, room: 1.0, size: 1.15 }],
    ['landing',   [3336.6, -15.8, 20], { seen: 100, room: 2.4, size: 1.4 }],
    // Dark, large shapes close to the trail: they frame the way and give near, middle and far.
    ['crag',     [3209.5, -4.6, 30],  { seen: 140, room: 2.4, size: 1.25 }],
    ['monolith', [3207.5,  4.2, 20],  { seen: 130, room: 1.4, size: 1.0 }],
    ['crag',     [3218,    5.2, 200], { seen: 140, room: 2.0, size: 1.0 }],
    ['crag',     [3471.5, -4.4, 80],  { seen: 140, room: 2.2, size: 1.15 }],
    ['crag',     [3478,    4.6, 190], { seen: 140, room: 2.0, size: 1.0 }],
    ['monolith', [3486,   -6.2, 60],  { seen: 130, room: 1.4, size: .95 }],
  ],
  models: {
    deadlamp: ({ kit }) => kit.oldlamp().state({ lit: 0 }),
    flatstone: ({ kit }) => kit.boulder({ size: .62 }).size([1.55, .26, 1.35]),
    benchside: { make: ({ kit, part, points }) => part('benchside')
      .emit(kit.bench({ seats: 2, of: 'wood' }).size(1.02))
      .emit(kit.warmcup({ size: 1.25 }).lift(.43), points([[.28, .02, 25]])), swap: { wood: 'mint' } },          // the cup from the snow, and nothing beside it. Somebody has left it here for you
    cartload: ({ kit }) => kit.cart({ size: .82, tint: 'slate', wires: 'straight' }),
    jug: ({ kit }) => kit.jug({ ribs: 6 }).size(1.15),
    landing: ({ kit, part, points }) => part('landing')
      .emit(kit.boat({ long: 3.4 }).size(1.1)),
    crag: ({ kit }) => kit.crag({ size: 2.5, layers: 4, high: 1.05, lean: .08 }),
    monolith: { make: ({ kit }) => kit.monolith({ height: 3.0 }), swap: { stone: 'ridge' } },
  },
  // The tall one again. In the Dark it put out the lamp of the small one, and that was frightening. Here one sees it at work, before a house full of light, and it is as gentle as it always was.
  living: {
    'the one who puts out the lamps': {
      at: [3266, -2.6], faces: 'way', radius: 6, see: 190, room: 1.6, hush: 13,          // the small one turns its lamp down while it goes past
      make: ({ kit, part, points }) => part('at work')
        .emit(kit.snuffer({ size: 1.15, seeks: 'ember', within: 9, coat: 'skin' }), points([[-.8, -1.25, 60]]))
        .emit(kit.oldlamp().turn(0).tilt(0).roll(0).state({ lit: .3 }), points([[0, 0, 0]]))
        .emit(part('ember').act(() => null).follow([0, -.15, 0]), points([[-.25, .8]])),          // its bell looks for this
    },
  },
  // It stops beside the bench, so its lamp warms the cup, and looks at the lowest door.
  shows: [{ from: 3323, to: 3338, at: [3337.3, -3.6], looks: [3339.5, -13] }],
  // The cup on the bench, and people talking low behind a few of the doors.
  sounds: [
    { at: [3338.9, -3.0], what: 'tea' },
    { at: [3338.8, -12.8], what: 'voices' },
    { at: [3340.9, -10.3], what: 'voices' },
    { at: [3342.1, -10.6], what: 'voices' },
    { at: [3344.0, -9.4], what: 'voices' },
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3392, 1.9, 'Thirty doors, and every one of them is open. The youngest has gone through all of them. On the other side it is the same night, every time. She says that this is the best part.'],
  ],
}
