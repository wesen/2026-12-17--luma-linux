// The corridor of the School, and one night in it. Every drawing is one time the watchman comes past the hooks, through the same twenty-two metres.
// The corridor has no end. Whoever has walked 22 metres stands at the side door again. So one sees the same doors and the same hooks again, farther away, and again: thirty times in the drawing, which is far enough for the lines to meet in a point.
// corridor(round) builds the corridor as it is the round-th time. Everything is the same every time, except for what hangs on the fourth hook; and the sixth time there is one hook more, and it is free.
const LONG = 22, HALF = 1.3, HIGH = 2.55, DOORS = [-3.4, -17.2], HOOKS = [-8, -8.9, -9.8, -10.7, -11.6, -12.5], PEG = 1.42, FREE = -8.45

// A satchel on its hook: a peg, a strap, a black body with a flap.
const satchel = p => (x, y, z) => { p.rod('black', [[x, y, z], [x - .07, y, z]], .009); p.rod('black', [[x - .06, y - .24, z - .09], [x - .06, y - .01, z], [x - .06, y - .24, z + .09]], .006); p.box('black', [x - .15, x - .02], [y - .58, y - .22], [z - .15, z + .15]); p.rod('white', [[x - .155, y - .40, z - .15], [x - .155, y - .40, z + .15]], .005) }

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647

// Hair that has come out from under the flap of the fourth satchel: n thin strands, hanging from the flap line down to about `end`. Every fourth strand starts a little higher, so that it lies over the flap.
const locks = (p, z, n, end, seed, fall = .12, spread = .12, over = 0) => {
  const r = rng(seed), x = HALF - .158, line = PEG - .405
  for (let i = 0; i < n; i++) {
    const w = (i + .5) / n, e = end - r() * fall, top = line + (over && i % 4 === 0 ? over : 0), mid = (top + e) / 2
    const zz = z - spread + 2 * spread * w + (r() - .5) * .02
    const z1 = z - spread * 1.08 + 2 * spread * 1.08 * w + (r() - .5) * .03
    p.rod('black', [[x, top, zz], [x - .001, mid, zz + (r() - .5) * .03], [x, (mid + e) / 2, z1], [x, e, z1 + (r() - .5) * .05]], .0024 + r() * .0022)
  }
}

// A hook with nothing on it.
const hook = p => (x, y, z) => p.rod('black', [[x, y, z], [x - .07, y, z]], .009)

// What hangs on the fourth hook, time by time. The first time it is a satchel, like the others.
// The second time hair has come out under the flap, a little. The third time it hangs to the knee. From the fourth time there is only hair, and it grows.
const fourth = (round, { pen, head, put }) => z => {
  if (round === 1) return pen(p => satchel(p)(HALF, PEG, z))
  if (round === 2) return pen(p => { satchel(p)(HALF, PEG, z); locks(p, z, 12, .655, 5, .07) })
  if (round === 3) return pen(p => { satchel(p)(HALF, PEG, z); locks(p, z, 50, .62, 9, .11, .15, .055) })
  return put(head({ hair: 'long', long: round === 4 ? 0 : round === 5 ? .18 : .42, open: 1 }), [HALF - .1, PEG - .42, z], 180)
}

const corridor = round => args => {
  const { floor, box, rod, pen } = args, out = [floor(2000)]
  for (const s of [-1, 1]) out.push(box('wall', [s < 0 ? -HALF - .15 : HALF, s < 0 ? -HALF : HALF + .15], [0, HIGH], [-30 * LONG, 4]), box('black', [s < 0 ? -HALF : HALF - .03, s < 0 ? -HALF + .03 : HALF], [0, .1], [-30 * LONG, 4]))
  out.push(box('wall', [-HALF - .15, HALF + .15], [HIGH, HIGH + .1], [-30 * LONG, 4]))
  for (let k = 0; k < 30; k++) {
    const far = -k * LONG
    // A door in a wall is a line around it. Two walls that nearly touch would only be noise.
    for (const z of DOORS) out.push(rod('black', [[-HALF + .01, 0, z + far], [-HALF + .01, 2.05, z + far], [-HALF + .01, 2.05, z + far - 1], [-HALF + .01, 0, z + far - 1]], .012))
    out.push(pen(p => HOOKS.forEach((z, i) => { if (i !== 3) satchel(p)(HALF, PEG, z + far) })))
    out.push(fourth(round, args)(HOOKS[3] + far))
    // The sixth time there is one hook more, and it is free.
    if (round === 6) out.push(pen(p => hook(p)(HALF, PEG, FREE + far)))
  }
  return out.filter(Boolean)
}

// The spot of the watchman: the six hooks fill half of the picture, and the corridor goes on behind them.
const N = { from: [-.8, 1.5, -5.9], look: [1.25, 1.15, -10.5], lens: 40 }
// The spot from which the fourth hook can be looked at properly.
const C = { from: [-.75, 1.5, -8.4], look: [1.3, 1.05, -10.9], lens: 42 }

export const scenes = [
  { name: 'one', says: 'The first time. Six satchels on the right, and behind them the same six, farther away.', ...N, make: corridor(1) },
  { name: 'two', says: 'The second time. As well, nearly. Under the flap of the fourth satchel a little hair hangs out.', ...N, make: corridor(2) },
  { name: 'three', says: 'The third time. The hair on the fourth hook hangs to the knee. The satchel is still there.', ...N, make: corridor(3) },
  { name: 'four', says: 'The fourth time. There hangs hair, and one does not know what is on the other side.', ...C, make: corridor(4) },
  { name: 'five', says: 'The fifth time. The hair has grown as much as a hand is wide, and one still does not know what is on the other side.', ...C, make: corridor(5) },
  { name: 'six', says: 'The sixth time. The hair has come down to the floor. And on the wall there is one hook more than the other times, and it is free.', ...N, make: corridor(6) },
]
