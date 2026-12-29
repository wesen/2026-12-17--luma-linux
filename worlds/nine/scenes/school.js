// The corridor of the School, and one night in it. Every drawing is one round of the watchman, through the same twenty-two metres.
// The corridor has no end. Whoever has walked 22 metres stands at the side door again. So one sees the same doors and the same hooks again, farther away, and again.
// corridor(round) builds it. Everything is always the same, except for what hangs on the fourth hook.
const LONG = 22, HALF = 1.3, HIGH = 2.55, DOORS = [-3.4, -17.2], HOOKS = [-8, -8.9, -9.8, -10.7, -11.6, -12.5], PEG = 1.42

// A satchel on its hook: a peg, a strap, a black body with a flap.
const satchel = p => (x, y, z) => { p.rod('black', [[x, y, z], [x - .07, y, z]], .009); p.rod('black', [[x - .06, y - .24, z - .09], [x - .06, y - .01, z], [x - .06, y - .24, z + .09]], .006); p.box('black', [x - .15, x - .02], [y - .58, y - .22], [z - .15, z + .15]); p.rod('white', [[x - .155, y - .40, z - .15], [x - .155, y - .40, z + .15]], .005) }

// What hangs on the fourth hook, round by round. Round 1 is an ordinary night.
const fourth = (round, { head, put }) => round < 4 ? null : put(head({ hair: 'long', open: 1 }), [HALF - .1, PEG - .42, HOOKS[3]], 180)

const corridor = round => args => {
  const { floor, box, rod, pen } = args, out = [floor(80)]
  for (const s of [-1, 1]) out.push(box('wall', [s < 0 ? -HALF - .15 : HALF, s < 0 ? -HALF : HALF + .15], [0, HIGH], [-3 * LONG, 4]), box('black', [s < 0 ? -HALF : HALF - .03, s < 0 ? -HALF + .03 : HALF], [0, .1], [-3 * LONG, 4]))
  out.push(box('wall', [-HALF - .15, HALF + .15], [HIGH, HIGH + .1], [-3 * LONG, 4]))
  for (let k = 0; k < 3; k++) {
    const far = -k * LONG
    // A door in a wall is a line around it. Two walls that nearly touch would only be noise.
    for (const z of DOORS) out.push(rod('black', [[-HALF + .01, 0, z + far], [-HALF + .01, 2.05, z + far], [-HALF + .01, 2.05, z + far - 1], [-HALF + .01, 0, z + far - 1]], .012))
    out.push(pen(p => HOOKS.forEach((z, i) => { if (i !== 3 || round < 4) satchel(p)(HALF, PEG, z + far) })))
  }
  out.push(fourth(round, args)); return out.filter(Boolean)
}

export const scenes = [
  { name: 'one', says: 'The first round, from the side door. Six satchels on the right, and they come again, farther away.', from: [-.35, 1.55, 2.6], look: [.12, 1.25, -14], lens: 38, make: corridor(1) },
  { name: 'four', says: 'The fourth round. One of the six is not a satchel.', from: [-.75, 1.5, -8.4], look: [1.3, 1.05, -10.9], lens: 42, make: corridor(4) },
]
