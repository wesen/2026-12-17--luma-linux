// The Combed Wood: a wood of thin black lines. Some of them are trees, and some are hair.
// This is only a beginning, made by the art director to see whether it can be done. upward() is good, and trees() is good enough. The rest is yours.
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Hair that goes up like smoke: many fine strands, broad and loose at the head, one soft bow, and then thinner and thinner. [x, y, z] is the middle of the head.
const upward = (p, [x, y, z], { n = 44, bow = .38, side = 1, high = 14, seed = 3 } = {}) => {
  const r = rng(seed), soft = v => v * v * (3 - 2 * v)
  for (let i = 0; i < n; i++) {
    const a = 6.283 * i / n + .3 * r(), up = .2 + 1.1 * r(), c = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)], w = .4 + r(), late = r() * .25, pts = []
    for (let k = 0; k <= 16; k++) { const t = k / 16, h = t < .75 ? 1.9 * (t / .75) ** 1.35 : 1.9 + (high - 1.9) * (t - .75) / .25, g = soft(Math.min(1, h / (.75 + late))), b = side * bow * Math.sin(Math.min(1, h / 1.7) * 3.1416) * (.75 + .3 * w), wide = .034 * (1 - .62 * Math.min(1, h / 5)); pts.push([x + c[0] * (.112 * (1 - g) + wide * g * w) + b, y + c[1] * .112 * (1 - g) + h, z + c[2] * (.112 * (1 - g) + wide * g * w)]) }
    p.rod('black', pts, .0022 + .0016 * r())
  }
}
// How somebody sits there: firmly, with both feet on the ground, and the head a little bowed.
const sits = { hips: [0, .56, -.10], feet: [[.09, 0, .30, 4], [-.09, 0, .30, -4]], hands: [[.08, .66, .20], [-.08, .66, .20]], look: [0, 10, 0] }
const stool = box => [box('wall', [-.19, .19], [.40, .44], [-.28, .08]), ...[-1, 1].flatMap(s => [-1, 1].map(t => box('black', [s * .15 - .012, s * .15 + .012], [0, .40], [-.10 + t * .15 - .012, -.10 + t * .15 + .012])))]
// n trees in a field as wide and as deep as that. keep: [x, z, radius], where none may stand.
const trees = (rod, seed, n, wide, deep, keep = []) => { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const x = (r() - .5) * wide, z = -deep * r() - 1; if (keep.some(([a, b, c]) => Math.hypot(x - a, z - b) < c)) continue; out.push(rod('black', [[x, 0, z], [x + (r() - .5) * .1, 7, z], [x + (r() - .5) * .2, 22, z]], .014 + .03 * r() ** 2)) } return out }
export const scenes = [
  { name: 'foot', says: 'At the foot of one line somebody sits.', from: [.6, 1.5, 4.4], look: [.2, 1.7, 0], lens: 44, make: ({ floor, put, figure, pen, box, rod }) => [floor(), ...trees(rod, 5, 16, 22, 26, [[0, 0, 4]]), put([figure({ wear: 'kimono' }, sits), ...stool(box), pen(p => upward(p, [0, 1.245, -.06]))], [0, 0, 0], 205)] },
  { name: 'wood', says: 'A wood of thin black lines.', from: [0, 1.6, 9], look: [0, 3.4, -10], lens: 48, make: ({ floor, rod, put, figure, pen, box }) => [floor(400), ...trees(rod, 11, 46, 40, 46, [[2.6, -7, 2.2], [-5, -4, 4]]), put([figure({ wear: 'kimono' }, sits), ...stool(box), pen(p => upward(p, [0, 1.245, -.06], { high: 22 }))], [2.6, 0, -7], 160)] },
]
