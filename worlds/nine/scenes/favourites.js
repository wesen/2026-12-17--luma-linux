// The eight drawings by which this world is measured. Each of them is somebody in ordinary clothes, and one measure that is wrong, or none at all.
// It is also the file to learn from: a scene says from where one looks, and puts things at places. ../README.md explains all words.
//   node studio/ink.mjs ../tmp/favourites nine/scenes/favourites.js --wide 500 --high 650

// Three rings on the water around a point.
const rings = (rod, x, z) => [.22, .42, .7].map(r => rod('black', Array.from({ length: 25 }, (_, i) => [x + r * Math.sin(Math.PI * i / 12), .004, z + r * Math.cos(Math.PI * i / 12)]), .007))
// One line on the ground, right through the feet. Without it somebody floats, and with it somebody stands at an edge.
const edge = rod => rod('black', [[-9, 0, 9], [9, 0, -9]], .005)
// A joint that bends to one side, and the next one to the other: a folding ruler.
const zigzag = ({ i }) => i % 2 ? 1 : -1

export const scenes = [
  // Nothing is wrong. Every world needs somebody with whom nothing is wrong, or nobody notices the others.
  { name: 'stand', says: 'Somebody in a coat stands there.',
    from: [1.6, 1.5, 6.4], look: [0, .88, 0], lens: 18,
    make: ({ floor, rod, figure }) => [floor(), edge(rod), figure({ wear: 'coat' }, { weight: .8 })] },

  // Still nothing. But it does not rain.
  { name: 'umbrella', says: 'Somebody waits under an umbrella, and looks past us.',
    from: [2.2, 1.5, 6.2], look: [0, 1.05, 0], lens: 20.5,
    make: ({ floor, rod, figure, pen }) => [floor(), edge(rod),
      pen(p => {
        p.turned('black', [.20, 1.72, .24], [[.55, .02], [.46, .105], [.32, .20], [.16, .27], [.01, .30]])
        p.rod('white', [[.20, 1.20, .24], [.20, 2.05, .24]], .009)
        p.rod('black', [[.20, 1.20, .24], [.20, 1.14, .26], [.20, 1.12, .30], [.20, 1.16, .32]], .012)
      }),
      figure({ wear: 'coat' }, { weight: .25, look: [-24, 6, 0], hands: [{ at: [.20, 1.20, .24], points: [-.9, .15, .3], back: [.5, 0, .9], grip: .012, elbow: [.4, -1, -.1] }] })] },

  { name: 'sit', says: 'Somebody in a kimono sits on a bench, with both hands in the lap.',
    from: [3.4, 1.5, 5.2], look: [0, .72, .1], lens: 18,
    make: ({ floor, rod, box, figure }) => [floor(), edge(rod), box('wall', [-.7, .7], [0, .43], [-.5, -.02]),
      figure({ wear: 'kimono' }, { hips: [0, .56, -.14], lean: [4, 0], feet: [[.09, 0, .36, 6], [-.09, 0, .34, -6]], hands: [{ at: [.07, .69, .16], points: [-.8, -.1, .6], back: [0, 1, .1] }, { at: [-.07, .71, .18], points: [.8, -.1, .6], back: [0, 1, .1] }] })] },

  // Two old friends who fish together: one has legs of four meters, and carries the other one, who has arms of six and a half.
  { name: 'fishers', says: 'One has legs as high as a house. On the shoulders sits another one, whose arms reach down into the water.',
    from: [5.2, 2.6, 13.5], look: [.35, 3.05, .7], lens: 32,
    make: ({ floor, figure, rod }) => [floor(22), rings(rod, 1.35, 2.75), rings(rod, -.95, 3.15), rings(rod, .62, .55), rings(rod, -.52, -.75),
      figure({ wear: 'work', hat: 'straw', leg: 4.1, wide: ({ part }) => part === 'leg' ? 1.3 : 1 }, { lean: [9, 0], look: [6, 30, 0], ease: .975, feet: [[.62, 0, .55, 14], [-.52, 0, -.75, -18]], hands: [{ at: [.19, 5.02, .30], points: [-.7, .5, .5], back: [.4, .1, .9], curl: .5 }, { at: [-.19, 5.02, .30], points: [.7, .5, .5], back: [-.4, .1, .9], curl: .5 }] }),
      figure({ wear: 'work', arm: 6.5, elbows: 2, seed: 4, wide: ({ part }) => part === 'arm' ? 1.15 : 1, dye: { robe: 'ink', fold: 'foam', collar: 'foam' } }, { at: [.05, 0, 0], hips: [0, 4.64, -.06], lean: [26, 0], stoop: 22, look: [0, 46, 0], feet: [[.15, 3.82, .24, 5, 25], [-.15, 3.82, .24, -5, 25]],
        hands: [{ at: [1.35, .02, 2.7], points: [0, -.7, .6], back: [.2, .6, .7], curl: .3, elbow: [1, .15, -.2] }, { at: [-.95, .02, 3.1], points: [.1, -.8, .5], back: [0, .6, .8], curl: .25, elbow: [-1, .2, -.1] }] })] },

  { name: 'window', says: 'Somebody looks into a window on the upper floor, and stands in the street.',
    from: [5.9, 1.45, 9.0], look: [.85, 2.45, 0], lens: 34,
    make: ({ floor, box, figure }) => [floor(),
      box('wall', [-3.2, 4.2], [0, 3.05], [-1.6, -1.3]), box('wall', [-3.2, -.65], [3.05, 4.25], [-1.6, -1.3]), box('wall', [.65, 4.2], [3.05, 4.25], [-1.6, -1.3]), box('wall', [-3.2, 4.2], [4.25, 5.0], [-1.6, -1.3]), box('wall', [-3.5, 4.5], [5.0, 5.2], [-1.9, -.7]),
      box('wall', [-.75, .75], [2.98, 3.06], [-1.42, -1.14]), box('black', [-.02, .02], [3.05, 4.25], [-1.48, -1.42]), box('black', [-.65, .65], [3.62, 3.66], [-1.48, -1.42]), box('black', [-1, 1], [3.0, 4.3], [-3.2, -3.1]),
      figure({ wear: 'coat', leg: 2.78, arm: 1.12, neck: .34, necks: 2, fingers: 1.25, face: { hair: 'long', open: .5, hang: .4 }, wide: ({ part }) => part === 'leg' ? 1.12 : 1 },
        { at: [1.55, 0, -.12], turn: 222, feet: [[.20, 0, .10, 6], [-.17, 0, -.22, -12]], ease: .972, lean: [16, 12], stoop: 26, head: [.66, 3.78, .62], look: [30, 16, -24], hands: [{ at: [.93, 3.08, .98], points: [.2, -.25, 1], back: [0, 1, .1], curl: .35 }, null] })] },

  // Nobody comes around the corner. Only the arm does, and it takes its time.
  { name: 'arm', says: 'An arm with six elbows feels its way along the wall of a corridor.',
    from: [.95, 1.42, 4.6], look: [-.62, 1.15, -1.0], lens: 40,
    make: ({ floor, box, limb }) => { const wall = -1.27; return [floor(),
      box('wall', [-1.6, -1.4], [0, 2.7], [-4.2, 5]), box('wall', [1.4, 1.6], [0, 2.7], [-6, 5]), box('wall', [-6, 1.6], [0, 2.7], [-6, -5.8]), box('wall', [-6, 2], [2.7, 2.8], [-6, 5]),
      box('black', [-1.41, -1.36], [0, .12], [-4.2, 5]), box('black', [1.36, 1.41], [0, .12], [-5.2, 5]), box('black', [-6, 1.4], [0, .12], [-5.81, -5.76]),
      limb([[-3.6, 1.35, -5.35], [-2.2, 1.75, -5.0], [-1.34, .95, -4.62], [wall, 1.80, -3.75], [wall, .74, -2.85], [wall, 1.88, -1.9], [wall, .96, -.95], [wall, 1.50, -.12]], { wear: 'uniform', side: 1, fingers: 1.35, wide: 1.1, hand: { points: [.12, -.42, .9], back: [1, .1, 0], curl: .12, spread: .3 } })] } },

  { name: 'suitcase', says: 'Somebody lies in a suitcase, folded very neatly, and is awake.',
    from: [.75, 1.35, 1.55], look: [0, .10, 0], lens: 33,
    make: ({ floor, box, figure }) => [floor(),
      box('black', [-.50, .50], [0, .02], [-.32, .32]), box('black', [-.50, .50], [.02, .20], [.30, .32]), box('black', [-.50, .50], [.02, .20], [-.32, -.30]), box('black', [-.50, -.48], [.02, .20], [-.32, .32]), box('black', [.48, .50], [.02, .20], [-.32, .32]), box('black', [-.50, .50], [.20, .84], [-.40, -.36]), box('wall', [-.47, .47], [.23, .81], [-.365, -.355]),
      figure({ wear: 'uniform', knees: 3, elbows: 3, flat: .55, bends: { leg: zigzag, arm: zigzag }, shoes: 'sock', face: { open: .75 } },
        { hips: [.30, .11, -.04], chest: [-.18, .12, -.04], belly: [0, 1, 0], crown: [-1, .15, 0], look: [0, -84, 0], feet: [[.30, .12, .20, 100, 0], [.29, .12, .08, 80, 0]], knees: [[0, 0, 1], [0, 0, 1]], hands: [{ at: [.02, .235, -.02], points: [.8, 0, .5], back: [0, 1, 0], curl: .1 }, { at: [.04, .245, .06], points: [.8, 0, -.4], back: [0, 1, 0], curl: .1 }] })] },

  { name: 'paper', says: 'Somebody is as flat as paper, and has been laid around the corner of a wardrobe.',
    from: [3.3, 1.55, 3.7], look: [0, 1.02, -.1], lens: 25,
    make: ({ floor, box, figure, WARPS }) => [floor(),
      box('wall', [-4, 5], [0, 3], [-.72, -.605]), box('black', [-4, 5], [0, .10], [-.605, -.602]),
      box('wall', [-1.25, -.02], [.06, 1.98], [-.40, .12]), box('black', [-1.30, .03], [1.98, 2.04], [-.42, .16]), box('black', [-1.25, -.02], [0, .06], [-.38, .08]), box('black', [-.645, -.630], [.10, 1.94], [.12, .126]), box('black', [-.70, -.68], [.95, 1.10], [.12, .15]), box('black', [-.60, -.58], [.95, 1.10], [.12, .15]),
      figure({ wear: 'coat', face: { open: .9 }, arm: ({ side, usual }) => side < 0 ? 1.34 : usual, warp: WARPS.laid([[.74, -.60], [-.018, -.60], [-.018, .124], [-1.6, .124]], .42, .03, .004) },
        { look: [0, 0, 8], feet: [[.10, 0, 0, 60], [-.10, 0, 0, -60]], hands: [null, { at: [-1.60, 1.36, .05], points: [-1, .12, 0], back: [0, 0, 1], curl: 0, spread: .35, elbow: [0, -1, 0] }] })] },
]
