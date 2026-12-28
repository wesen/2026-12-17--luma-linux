// 12. The Shore, from 3500 to 3670 meters, 6:12 on the next morning. "The way ends where the day begins."
// What stays with you: the hill opens its eyes.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // The only place besides First Light where oats grow. They hold the sand.
  plants: ({ book, kit, ease, finds, cup }) => book.shore.floor({ straw: ({ noise }) => .28 * ease(.4, .6, noise(8)), moss: 0 }).herbs(cup, { apart: 1, patches: 8, share: .24, dense: ({ water }) => ease(4, 8, water), name: 'cup' })
    .rocks(...finds(kit.shell({ size: 1.3 }), kit.boat(), kit.bone({ thick: .09, end: .8 }))),
}
