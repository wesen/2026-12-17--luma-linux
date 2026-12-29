// The pairs in docs/ninety-nine-guidebook.md: the same drawing, once against a rule and once with it. A name that ends in -no breaks the rule.
//   node studio/ink.mjs ../tmp/rules nine/scenes/rules.js --wide 800 --high 560
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// One line on the ground, right through the feet. Without it somebody floats.
const edge = rod => rod('black', [[-9, 0, 9], [9, 0, -9]], .005)
const zigzag = ({ i }) => i % 2 ? 1 : -1
const WALL = -1.27

// Rule 2 and rule 6: one room, and how much stands in it
const room = { from: [2.6, 1.5, 6.4], look: [0, 1.0, -1], lens: 30 }
const walls = box => [box('wall', [-3, 3], [0, 2.8], [-3.2, -3]), box('wall', [-3.2, -3], [0, 2.8], [-3, 4])]
const waits = figure => figure({ wear: 'coat', leg: 1.75 }, { at: [-1.5, 0, -1.6], turn: 20, weight: .8, look: [-20, 16, 0] })

// Rule 7: the same man three times. Only the arm changes
const arm = (name, says, arm, elbows, at) => ({ name, says, from: [2.4, 1.5, 8.2], look: [0, 1.0, 0], lens: 22, make: w => [w.floor(), edge(w.rod), w.figure({ wear: 'coat', arm, elbows, bends: { arm: zigzag } }, { weight: .8, hands: [at, null] })] })

// Rule 11: ten people in two rows
const WHO = [{ wear: 'coat' }, { wear: 'work', hat: 'straw' }, { wear: 'kimono' }, { wear: 'uniform', hat: 'cap' }, { wear: 'apron' }, { wear: 'coat', high: 1.56 }, { wear: 'kimono', high: 1.6 }, { wear: 'uniform', high: 1.38 }, { wear: 'coat', high: 1.8 }, { wear: 'work' }]
const crowd = who => ({ floor, figure }) => [floor(60), ...Array.from({ length: 10 }, (_, i) => { const r = i / 5 | 0, c = i % 5; return figure({ ...who(i), fine: .8 }, { at: [(c - 2) * 1.25 + r * .5, 0, -r * 2.2], turn: 180, weight: .5 }) })]

// Rule 16: forty thin trees
const trees = (rod, places) => { const r = rng(7); return places.map(([x, z]) => rod('black', [[x, 0, z], [x + (r() - .5) * .1, 7, z], [x + (r() - .5) * .3, 22, z]], .012 + .03 * r() ** 2)) }
const fence = Array.from({ length: 40 }, (_, i) => [(i - 20) * .62, -9])
const groups = (() => { const r = rng(23), out = []; for (const [x, z, n, wide] of [[-6.4, -5, 11, 1.7], [-3.6, -13, 7, 1.5], [5.6, -11, 13, 2.4], [8.5, -20, 9, 3]]) for (let i = 0; i < n; i++) out.push([x + (r() - .5) * 2 * wide, z + (r() - .5) * 4 * wide]); return out })()

export const scenes = [
  { ...room, name: 'empty-no', says: 'A room full of things. Somebody stands in it, too.', make: ({ floor, box, put, figure, chest, lantern, desk, piano, kettle }) => [floor(), ...walls(box), waits(figure), put(chest(), [1.7, 0, -2.5], 0), put(piano(), [.2, 0, -2.5], 0), put(desk({ open: 0 }), [1.6, 0, -.2], 200), put(lantern({ lit: 0 }), [-2.6, 0, -2.6], 0), put(kettle(), [.6, 0, .4], 30), put(desk({ open: 0 }), [-.2, 0, 1.2], 160)] },
  { ...room, name: 'empty', says: 'The same room and the same person. Everything else has been taken out.', make: ({ floor, box, figure }) => [floor(), ...walls(box), waits(figure)] },

  arm('arm-1', 'An ordinary arm.', .54, 1, null),
  arm('arm-2', 'An arm that is a third longer. It looks like a mistake.', .74, 1, null),
  arm('arm-3', 'An arm that is much too long, with more than one elbow. It is somebody.', 3, 5, { at: [1.75, .55, .7], points: [.5, -.2, .8], back: [0, 1, .2], curl: .2 }),

  { name: 'crowd-no', says: 'Ten times the same person. It is a pattern.', from: [1.2, 1.7, 6.6], look: [.2, .75, -1], lens: 30, make: crowd(() => ({ wear: 'coat' })) },
  { name: 'crowd', says: 'Ten people whom one knows.', from: [1.2, 1.7, 6.6], look: [.2, .75, -1], lens: 30, make: crowd(i => ({ ...WHO[i], seed: i + 1 })) },

  { name: 'lines-no', says: 'Forty lines at the same distance. It is a fence.', from: [0, 1.6, 9], look: [0, 3.2, -10], lens: 40, make: ({ floor, rod }) => [floor(400), ...trees(rod, fence)] },
  { name: 'lines', says: 'The same forty lines in groups. It is a wood, and one goes in.', from: [0, 1.6, 9], look: [0, 3.2, -10], lens: 40, make: ({ floor, rod }) => [floor(400), ...trees(rod, groups)] },

  { name: 'colour-no', says: 'Two colours in three places.', from: [1.2, 1.5, 6.4], look: [.3, .95, 0], lens: 24, make: ({ floor, rod, box, figure }) => [floor(), edge(rod), box('red', [-1.5, -1.1], [0, 2.2], [-1.2, -.8]), box('yellow', [1.3, 2.1], [1.1, 1.9], [-1.2, -1.1]), box('red', [1.4, 1.9], [0, .3], [-.4, 0]), figure({ wear: 'coat' }, { weight: .8 })] },
  { name: 'colour', says: 'One colour in one place.', from: [1.2, 1.5, 6.4], look: [.3, .95, 0], lens: 24, make: ({ floor, rod, box, figure }) => [floor(), edge(rod), box('yellow', [1.3, 2.1], [1.1, 1.9], [-1.2, -1.1]), figure({ wear: 'coat' }, { weight: .8 })] },
]
