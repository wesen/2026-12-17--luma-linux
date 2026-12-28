// 11. Thirty Doors, from 3170 to 3500 meters, 3:00 at night. "All of them are open."
// What stays with you: a tower like a snail, with thirty lit doors, and the same night behind each of them.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Wet ground under a wide sky.
  plants: ({ book, kit, by, finds }) => book.moor.change('reedbed', { dense: ({ water }) => .9 * by(water, 1.2) })
    .trees(kit.pagoda({ height: 4.4 }), { apart: 6, size: [.7, 1.4], patches: 18, share: .3, name: 'pagoda' }).trees(kit.treefern(), { apart: 7, size: [.8, 1.2], patches: 20, share: .3, name: 'treefern' })
    .rocks(...finds(kit.ringstone(), kit.waymark({ high: 3 }), kit.oldlamp(), kit.stump())),
  things: [
    ...Array.from({ length: 13 }, (_, k) => ['oldlamp', [3196 + 23 * k, k % 2 ? -2.3 : 2.3], { faces: 'way', seen: 150, room: .8 }]),          // lamps on both sides of the trail
    ['pipes', [3486, -13, 95], { room: 7, seen: 150 }],
  ],
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3392, 1.9, 'Thirty doors, and every one of them is open. The youngest has gone through all of them. On the other side it is the same night, every time. She says that this is the best part.'],
  ],
}
