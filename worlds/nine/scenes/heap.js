// The Heap, built once and looked at from six places.
// One black body, and the small light at the very top, and white around it.
// Every kind of thing once: a piano, a stove, a chest of drawers with one drawer pulled out,
// a clock, a washtub, a bicycle, a sewing machine, an open suitcase, and the lantern.
// Three are awake. The people of the Heap are folded, and sit where things are kept:
// one in an open suitcase at the foot (shown close), one in the pulled drawer, one in the washtub.
// Knees beside the ears, hands on the rim, an ordinary face.
// Beside the light at the top stands one more open suitcase, and it is empty.

const zigzag = ({ i }) => i % 2 ? 1 : -1
const AX = .3, AZ = -4.0
// The hill: radius and height, from the ground up to the flat summit.
const hill = [[6.8, 0], [6.55, .7], [6.0, 1.5], [5.3, 2.4], [4.6, 3.3], [3.8, 4.1],
              [3.0, 4.9], [2.45, 5.6], [2.15, 6.0], [2.05, 6.2], [1.2, 6.22], [0, 6.22]]
const left = { x: -4.5, z: -3.0, prof: [[3.2, 0], [3.0, .8], [2.4, 1.9], [1.5, 2.9], [.6, 3.5], [0, 3.6]] }
const right = { x: 4.8, z: -2.8, prof: [[3.5, 0], [3.3, .9], [2.6, 2.0], [1.6, 3.1], [.6, 3.9], [0, 4.0]] }
// How high the hill is at a place on the ground.
const height = (m, x, z) => {
  const d = Math.hypot(x - m.x, z - m.z), p = m.prof
  if (d >= p[0][0]) return 0
  for (let i = 1; i < p.length; i++) if (d >= p[i][0]) {
    const t = (d - p[i][0]) / (p[i - 1][0] - p[i][0])
    return p[i][1] + t * (p[i - 1][1] - p[i][1])
  }
  return p[p.length - 1][1]
}
const top = (x, z) => Math.max(height({ x: AX, z: AZ, prof: hill }, x, z), height(left, x, z), height(right, x, z))
// A place relative to a thing that is turned.
const near = (x, z, turn, dx, dz) => { const a = turn * Math.PI / 180; return [x + dx * Math.cos(a) + dz * Math.sin(a), z - dx * Math.sin(a) + dz * Math.cos(a)] }

// An open suitcase, after the scene of the favourites.
const openCase = (box) => [
  box('black', [-.50, .50], [0, .02], [-.32, .32]), box('black', [-.50, .50], [.02, .20], [.30, .32]),
  box('black', [-.50, .50], [.02, .20], [-.32, -.30]), box('black', [-.50, -.48], [.02, .20], [-.32, .32]),
  box('black', [.48, .50], [.02, .20], [-.32, .32]), box('black', [-.50, .50], [.20, .84], [-.40, -.36]),
  box('wall', [-.47, .47], [.23, .81], [-.365, -.355]),
]
// Somebody folded very neatly inside it, awake.
const inCase = (figure, wear = 'coat') => figure({ wear, knees: 3, elbows: 3, flat: .55, bends: { leg: zigzag, arm: zigzag }, shoes: 'sock', face: { open: .8 } },
  { hips: [.30, .11, -.04], chest: [-.18, .12, -.04], belly: [0, 1, 0], crown: [-1, .15, 0], look: [0, -84, 0],
    feet: [[.30, .12, .20, 100, 0], [.29, .12, .08, 80, 0]], knees: [[0, 0, 1], [0, 0, 1]],
    hands: [{ at: [.02, .235, -.02], points: [.8, 0, .5], back: [0, 1, 0], curl: .1 }, { at: [.04, .245, .06], points: [.8, 0, -.4], back: [0, 1, 0], curl: .1 }] })
// Somebody folded and sitting up: knees beside the ears, hands forward on the rim.
const seated = (figure, wear = 'coat', look = [0, 0, 0]) => figure({ wear, knees: 3, elbows: 3, flat: .55, bends: { leg: zigzag, arm: zigzag }, shoes: 'sock', face: { open: .8 } },
  { hips: [0, .52, -.02], chest: [0, .98, .04], crown: [0, 1.25, .06], belly: [0, 0, 1], look,
    knees: [[0, .3, 1], [0, .3, 1]], feet: [[.10, .58, .14, 30], [-.10, .58, .14, -30]],
    hands: [{ at: [.26, .78, .30], points: [0, 0, 1], back: [0, 1, 0], curl: .3 }, { at: [-.26, .78, .30], points: [0, 0, 1], back: [0, 1, 0], curl: .3 }] })

const heap = ({ floor, put, rod, pen, box, figure, suitcase, piano, stove, clock, chest, sewing, bath, bicycle, umbrella, mirror, lantern }) => {
  const out = [floor(140)]
  // The old path: two faint edges, far apart on the ground, meeting at the foot.
  out.push(rod('black', [[-1.95, .004, 34], [-1.45, .004, 17], [-1.15, .004, 6.6]], .0035))
  out.push(rod('black', [[1.95, .004, 34], [1.45, .004, 17], [1.15, .004, 6.6]], .0035))

  // One black body: the hill, a lower shoulder on the left and a longer one on the right.
  out.push(pen(p => p.turned('black', [AX, 0, AZ], hill)))
  out.push(pen(p => p.turned('black', [left.x, 0, left.z], left.prof)))
  out.push(pen(p => p.turned('black', [right.x, 0, right.z], right.prof)))
  // a small rise at the summit, under the light
  out.push(pen(p => p.turned('black', [-1.5, 6.15, -3.8], [[.8, 0], [.7, .25], [.45, .45], [.1, .5]])))

  // ---- the foot: things stood upright and turned to the path, one of each ----
  out.push(put(piano(), [-6.15, 0, 2.5], 16, 2.3))
  out.push(put(chest({ out: .3 }), [-1.95, 0, 3.75], 6, 2.2))
  out.push(put(clock(), [.95, 0, 3.75], -6, 1.5))
  out.push(put(bath({ full: .85 }), [2.95, 0, 3.55], -10, 2.0))
  out.push(put(bicycle(), [4.75, 0, 3.1], -16, 1.5))
  out.push(put(stove(), [6.1, 0, 2.0], -14, 2.3))

  // the sewing machine, alone on the white ground at the outer left
  out.push(put(sewing(), [-8.45, 0, 4.5], 20, 1.45))

  // ---- three who are awake: one in an open suitcase, one in the drawer, one in the washtub ----
  // the open suitcase with somebody folded inside, at the foot on the left
  out.push(put([...openCase(box), inCase(figure)], [-3.95, 0, 3.55], 8, 1.5))
  // somebody folded in the drawer that is pulled out
  {
    const [dx, dz] = near(-1.95, 3.75, 6, 0, .93)
    out.push(put(seated(figure), [dx, .34, dz], 6, 1))
  }
  // somebody folded in the washtub
  {
    const [dx, dz] = near(2.95, 3.55, -10, 0, .05)
    out.push(put(seated(figure, 'coat', [0, 6, 0]), [dx, .50, dz], -10, 1))
  }

  // ---- on the slope and the shoulder, where the eye stops ----
  out.push(put(suitcase(), [-3.4, top(-3.4, -1.0) - .2, -1.0], 10, 2.3))
  out.push(put(mirror(), [-3.55, top(-3.55, -1.9) - .12, -1.9], 14, 1.7))
  out.push(put(umbrella({ open: 1 }), [3.5, top(3.5, -3.1) - .3, -3.1], -18, 1.9))

  // ---- the light, at the very top ----
  out.push(put(lantern({ lit: 1 }), [-1.5, 6.68, -3.8], 0, 1.6))

  // ---- beside the light: one open suitcase, and it is empty ----
  out.push(put(openCase(box), [.28, 6.2, -3.65], 4, 1.45))

  return out
}

export const scenes = [
  { name: 'far', says: 'From far away the Heap is one shape against the empty sky, and a small light burns at the top.',
    from: [0, 1.6, 40], look: [-.4, 3.7, -1], lens: 20, make: heap },
  { name: 'twenty', says: 'From twenty metres one recognises the first things: a clock, a chest of drawers, a washtub, a bicycle, a sewing machine.',
    from: [0, 1.65, 22], look: [0, 3.0, 0], lens: 32, make: heap },
  { name: 'wall', says: 'From close by one stands before a wall of things, and they have all been set upright and turned towards the path.',
    from: [-.8, 1.65, 11.5], look: [-.8, 2.6, 1.5], lens: 40, make: heap },
  { name: 'sewing', says: 'The sewing machine on the left has been put down carefully. Its seam is not finished.',
    from: [-7.9, 1.45, 8.6], look: [-8.35, .95, 4.6], lens: 26, make: heap },
  { name: 'person', says: 'At the foot of the hill an open suitcase stands, and somebody folded very neatly sits in it. They are awake, and one would greet them.',
    from: [-3.55, 1.78, 6.05], look: [-3.95, .32, 3.6], lens: 31, make: heap },
  { name: 'free', says: 'Beside the small light at the very top stands one open suitcase, and it is empty. From it one sees the whole valley.',
    from: [.5, 7.0, 1.4], look: [.2, 6.65, -3.65], lens: 30, make: heap },
]
