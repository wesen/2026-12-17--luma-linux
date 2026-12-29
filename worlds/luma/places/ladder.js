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
    views:  [{ from: [3222, 0], to: [3344, -15], wide: 10, high: .5 }, { from: [3356, 0], to: [3420, 22], wide: 8, high: .7 }],
  },
  light: {
    sky:    [[3170, 'usual'], [3232, -8, 9, .16, .3], [3430, -8, 9, .16, .3], [3500, -17, 2.4, .04, .5]],      // the moon stands ahead, and from 3360 meters on it hangs between the two who lie there
    moods:  [[3170, 'usual'], [3226, 'bottle'], [3440, 'bottle'], [3500, 'shore/before']],          // the moon goes down, and there is only a glow above the dunes
    mirror: [[3258, 0], [3268, 1], [3336, 1], [3346, 0]],
  },
  moods: {
    // Bottle green, and copper. What lies in the shade is nearly black, so that every light counts.
    bottle: { of: 'Lantern Marsh',
      colors: { sky: '051614', haze: '3f7158', sun: 'e6f2d0', far: '244c42', cliff: '1a3d37', range: '163631', ridge: '112b29', dark: '0a1e1c', ink: '040d0d',
        lawn: '35633c', turf: '2b5239', under: '18382c', deep: '0e2823', moss: '4f8044', mint: 'a4cc98', water: '16403a', foam: '6fae90', stone: '66826e', slate: '3c6054', wood: 'a3a878', straw: 'e2b850' },
      sunlight: [.9, 1.05, .8], shade: [.13, .24, .22], dusk: ['0d2a24', .6], halo: [-.1, -.22], leafy: 1, hills: 1, starry: 1 },
  },
  plants: ({ book, kit, by, front, finds }) => book.moor.without('pillar', 'spire', 'stilttree', 'mossrock')
    .change('reedbed', { dense: ({ water }) => .9 * by(water, 1.2) })
    .bushes(...front({ share: .12 }))
    .rocks(...finds(kit.ringstone(), kit.waymark({ high: 3 }), kit.stump())),
  things: [
    // Lamps on both sides of the trail. Whoever cannot bear light has put out the first three, and stands at the fourth.
    ...Array.from({ length: 13 }, (_, k) => k === 3 ? null : [k < 3 ? 'deadlamp' : 'oldlamp', [3196 + 23 * k, k % 2 ? -2.3 : 2.3], { faces: 'way', seen: 150, room: .8 }]).filter(Boolean),
    ['pipes', [3486, -13, 95], { room: 7, seen: 150 }],
  ],
  models: { deadlamp: ({ kit }) => kit.oldlamp().state({ lit: 0 }) },
  // The tall one again. In the Dark it put out the lamp of the small one, and that was frightening. Here one sees it at work, before a house full of light, and it is as gentle as it always was.
  living: {
    'the one who puts out the lamps': {
      at: [3266, -2.6], faces: 'way', radius: 6, see: 190, room: 1.6, hush: 13,          // the small one turns its lamp down while it goes past
      make: ({ kit, part, points }) => part('at work')
        .emit(kit.snuffer({ size: 1.15, seeks: 'ember', within: 9 }), points([[-.8, -1.25, 60]]))
        .emit(kit.oldlamp().turn(0).tilt(0).roll(0).state({ lit: .3 }), points([[0, 0, 0]]))
        .emit(part('ember').act(() => null).follow([0, -.15, 0]), points([[-.25, .8]])),          // its bell looks for this
    },
  },
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3392, 1.9, 'Thirty doors, and every one of them is open. The youngest has gone through all of them. On the other side it is the same night, every time. She says that this is the best part.'],
  ],
}
