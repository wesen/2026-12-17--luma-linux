// The title of the page. Eight people wait for the last train in a row, with their backs to us, and one place is free. Whoever takes the train is looked at by all of them.
// Later, when somebody has been in the valley, the place is not free any more. The one who stands there does not turn round.
//   node studio/ink.mjs nine/game/site/pictures nine/scenes/title.js --wide 2880 --high 620 --nib .5 --as webp          draws them for the page (nine.html)
const umbrella = p => { p.turned('black', [.20, 1.74, .22], [[.57, .02], [.48, .105], [.33, .20], [.16, .27], [.01, .30]]); p.rod('white', [[.20, 1.20, .22], [.20, 2.07, .22]], .009); p.rod('black', [[.20, 1.20, .22], [.20, 1.14, .24], [.20, 1.12, .28], [.20, 1.16, .30]], .012) }
const under = { hands: [{ at: [.20, 1.20, .22], points: [-.9, .15, .3], back: [.5, 0, .9], grip: .012, elbow: [.4, -1, -.1] }] }

// From the left to the right: how somebody is built, how he stands, how far down he looks at us, and whether he has an umbrella. The fifth place is the free one.
const WHO = [
  [{ wear: 'coat', seed: 11 }, { weight: .7 }, 4],
  [{ wear: 'kimono', seed: 23, high: 1.56 }, { weight: .3 }, 2],
  [{ wear: 'coat', hat: 'cap', seed: 37, high: 1.74 }, { weight: .5, ...under }, 3, true],
  [{ wear: 'coat', high: 1.14, seed: 41 }, { weight: .5 }, -8],
  null,
  [{ wear: 'uniform', seed: 53, high: 1.68 }, { weight: .8 }, 2],
  [{ wear: 'coat', seed: 67, high: 1.82 }, { weight: .2 }, 4],
  [{ wear: 'kimono', seed: 71, high: 1.60, dye: { robe: 'ink', fold: 'foam', collar: 'foam' } }, { weight: .6, ...under }, 3, true],
  [{ wear: 'coat', hat: 'straw', seed: 83, high: 1.66 }, { weight: .4 }, 5],
]
const YOU = [{ wear: 'coat', seed: 99, high: 1.72 }, { weight: .5 }]
const row = (looks, full = false) => ({ rod, figure, pen, put }) => [
  rod('black', [[-30, 0, -.9], [30, 0, -.9]], .005), rod('black', [[-30, 0, -1.2], [30, 0, -1.2]], .0025),
  ...WHO.flatMap((who, i) => {
    if (!who && !full) return []
    const [build, pose, down = 0, wet] = who ?? YOU
    return [put([figure(build, { ...pose, look: who && looks ? [180, down, 0] : [0, 0, 0] }), wet && pen(umbrella)].filter(Boolean), [(i - 4) * .96, 0, 0], 180)]
  }),
]
const view = { from: [0, 1.42, 24], look: [0, 1.02, 0], lens: 5.35 }
export const scenes = [
  { name: 'waits', says: 'Eight people wait, with their backs to us. One place is free.', ...view, make: row(false) },
  { name: 'looks', says: 'The same, and all of them look at us.', ...view, make: row(true) },
  { name: 'waits-too', says: 'Nine people wait.', ...view, make: row(false, true) },
  { name: 'looks-too', says: 'Eight of them look at us.', ...view, make: row(true, true) },
]
