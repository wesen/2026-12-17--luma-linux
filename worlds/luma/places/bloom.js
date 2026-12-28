// 10. The Night Bloom, from 2800 to 3170 meters, 23:00. "You were never alone."
// What stays with you: nine hundred lamps rise.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // A garden for the night. Its light comes from the ground.
  plants: ({ book, kit, front, finds }) => book.night.with(book.marsh.without('lamp fungi', 'tussock', 'mosscushion', 'mossrock')).change('stilttree', { apart: 19, dense: .6 })
    .bushes(...front()).rocks(...finds(kit.shell({ size: 1.2 }), kit.ringstone(), kit.jar({ height: 1.8 }))),
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3112, -2, 'We were so sure that we had lost it. Look up.'],
  ],
}
