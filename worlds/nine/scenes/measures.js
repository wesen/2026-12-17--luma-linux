// What one can do with a body. Each drawing changes one single thing about somebody in ordinary clothes, and the sentence below it is the code. Copy from here.
//   node studio/ink.mjs ../tmp/measures nine/scenes/measures.js --wide 480 --high 480

// The joints of an arm or a leg bend all to one side, as an arch does. zigzag bends them like a folding ruler.
const zigzag = ({ i }) => i % 2 ? 1 : -1
const body = (name, says, make) => ({ name, says, from: [2.4, 1.5, 8.2], look: [0, 1.35, 0], lens: 24, make: w => [w.floor(12), make(w)] })
const face = (name, says, make) => ({ ...body(name, says, make), from: [.5, 1.6, 1.4], look: [0, 1.5, 0] })

export const scenes = [
  // ---- longer
  body('arm', "arm: 1.32", w => w.figure({ wear: 'uniform', arm: 1.32 })),
  body('elbows', "arm: 2.6, elbows: 5, bends: { arm: zigzag }", w => w.figure({ wear: 'coat', arm: 2.6, elbows: 5, bends: { arm: zigzag } }, { hands: [{ at: [1.5, .9, 1.2] }, { at: [-1.7, 1.6, .4] }] })),
  body('leg', "leg: 1.9", w => w.figure({ wear: 'coat', leg: 1.9 })),
  body('knees', "leg: 1.8, knees: 4, bends: { leg: zigzag }", w => w.figure({ wear: 'uniform', leg: 1.8, knees: 4, bends: { leg: zigzag } }, { ease: .8 })),
  body('neck', "neck: 1.1", w => w.figure({ wear: 'kimono', neck: 1.1 }, { look: [20, 20, 0] })),
  body('necks', "neck: 2.2, necks: 5   and in the pose   head: [1.1, 1.2, 1]", w => w.figure({ wear: 'coat', neck: 2.2, necks: 5 }, { head: [1.1, 1.2, 1] })),
  body('trunk', "trunk: 1.5", w => w.figure({ wear: 'uniform', trunk: 1.5 }, { lean: [10, 0], stoop: 40 })),
  body('fingers', "fingers: 6", w => w.figure({ wear: 'coat', fingers: 6 }, { hands: [{ at: [.55, 1.2, .5], points: [.2, .1, 1], curl: .15 }, null] })),
  // ---- larger, wider, more
  body('high', "high: 3   (everything grows with it)", w => w.figure({ wear: 'coat', high: 3 })),
  body('head', "head: .62", w => w.figure({ wear: 'coat', head: .62 })),
  body('shoulders', "shoulders: 1.1", w => w.figure({ wear: 'coat', shoulders: 1.1 })),
  body('thin', "wide: .4", w => w.figure({ wear: 'coat', wide: .4 })),
  body('arms', "arms: 6", w => w.figure({ wear: 'coat', arms: 6 }, { hands: [[.7, 1.6, .3], [-.7, 1.6, .3], [.8, 1.1, .3], [-.8, 1.1, .3], [.6, .7, .3], [-.6, .7, .3]] })),
  body('nobody', "head: null", w => w.figure({ wear: 'coat', head: null })),
  // ---- what is done to a whole body when it is finished
  body('sliced', "warp: WARPS.sliced()", w => w.figure({ wear: 'coat', warp: w.WARPS.sliced() })),
  body('rolled', "warp: WARPS.rolled(.12, .3)", w => w.figure({ wear: 'coat', warp: w.WARPS.rolled(.12, .3) })),
  body('folded', "warp: WARPS.folded(.9)", w => w.figure({ wear: 'coat', warp: w.WARPS.folded(.9) })),
  body('drawn', "warp: WARPS.drawn(1, 1.3, 4)", w => w.figure({ wear: 'coat', warp: w.WARPS.drawn(1, 1.3, 4) })),
  // ---- faces. Most of the time an ordinary one is best
  face('ordinary', "nothing, and that is mostly right", w => w.figure({ wear: 'coat' }, { look: [15, 0, 0] })),
  face('asleep', "face: { open: 0 }", w => w.figure({ wear: 'coat', face: { open: 0 } }, { look: [15, 0, 0] })),
  face('gape', "face: { gape: 1, open: 1.1 }", w => w.figure({ wear: 'kimono', face: { gape: 1, open: 1.1 } }, { look: [15, 0, 0] })),
  face('eyes', "face: { eyes: 5 }", w => w.figure({ wear: 'coat', face: { eyes: 5, open: 1 } }, { look: [15, 0, 0] })),
  face('blank', "face: { blank: 1 }", w => w.figure({ wear: 'coat', face: { blank: 1 } }, { look: [15, 0, 0] })),
  face('hair', "wear: 'kimono', face: { hair: 'long', open: 0 }", w => w.figure({ wear: 'kimono', face: { hair: 'long', open: 0 } }, { look: [15, 10, 0] })),
]
