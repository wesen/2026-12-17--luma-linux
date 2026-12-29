// The Throat: one white gorge, built once, seen six times.
// Whoever lives here is narrow in one direction only: slim local x, leave y and z ordinary.

const slim = k => ([x, y, z]) => [x * k, y, z]

// The left wall, from the entrance (large z) to the dead end (negative z).
// [z0, z1, how far the face stands out into the gorge]
// The gaps between neighbouring slabs are 26 cm, except the door and the free crack.
const LEFT = [
  [  9.80,  6.24, .55], // crack at 6.11 (does not reach the ground)
  [  5.98,  3.08, .95], // crack at 2.95
  [  2.82,  1.52, .32], // crack at 1.39
  [  1.26,  0.13, .50], // the hero crack at 0: this near slab hides it from the entrance
  [ -0.13, -1.23, .14], // set back: the hero can be seen from the far side
  [ -1.49, -3.69, .88], // crack at -1.36
  [ -3.95, -5.15, .26], // crack at -3.82 (does not reach the ground)
  [ -5.41, -7.00, .32], // crack at -5.28
  [ -7.26, -8.06, .28], // crack at -7.13
  [ -8.32, -10.07, .31], // crack at -8.19; the narrowest place begins here
  [ -10.33, -10.60, .31], // white crack at -10.20
  [ -10.86, -11.87, .29], // crack at -10.73
  [ -12.13, -13.40, .29], // white crack at -12.00
  [ -13.66, -14.30, .30], // crack at -13.53
  [ -14.56, -15.30, .30], // white crack at -14.43
  [ -15.56, -16.00, .30], // white crack at -15.43
  [ -17.90, -18.82, .42], // door in the rock at -16.95, 1.90 m wide
  [ -19.08, -20.00, .42], // white crack at -18.95
  [ -20.26, -20.86, .30], // the free crack at -20.13, 26 cm wide
  [ -21.12, -24.20, .50], // somebody has moved over at -20.99
  [ -24.46, -60.00, .42], // the wall goes on out of the picture
]

// Cracks that stop above the ground: centre z -> how high the rock fills it.
const NOT_TO_GROUND = new Map([[6.11, 3.2], [-3.82, 2.6], [-10.73, 2.2]])

// People tucked into ordinary cracks, hidden from the oblique entrance view.
// [centre z, seed, clothes]
const IN_CRACKS = [
  { z: 2.95, seed: 5, wear: 'coat' },
  { z: -5.28, seed: 12, wear: 'coat' },
  { z: -8.19, seed: 15, wear: 'coat' },
  { z: -13.53, seed: 9, wear: 'coat' },
]

const leftWall = ({ box }) => {
  const out = []
  for (const [z0, z1, face] of LEFT) out.push(box('wall', [face - .7, face], [-1, 34], [z0, z1]))
  for (const [gapZ, fill] of NOT_TO_GROUND) {
    const i = LEFT.findIndex(s => s[1] > gapZ && s[1] - gapZ < .2)
    const face = i >= 0 ? LEFT[i][2] : .4
    out.push(box('wall', [face - .7, face], [-1, fill], [gapZ - .14, gapZ + .14]))
  }
  return out
}

// The right wall, only along the narrowest place.
// [z0, z1, face towards the way]
const RIGHT = [
  [-6.20, -8.20, 1.50],
  [-8.46, -10.20, 1.48],
  [-10.46, -12.40, 1.52],
  [-12.66, -14.60, 1.50],
]
const rightWall = ({ box }) => RIGHT.map(([z0, z1, face]) => box('wall', [face, face + .7], [-1, 34], [z0, z1]))
const faceAt = (list, z) => (list.find(([z0, z1]) => z <= z0 && z >= z1) ?? [0, 0, .35])[2]
// The slab just on the entrance side of a crack: its face hides the ordinary depth of whoever is in the gap.
const nearFace = (list, gapZ) => (list.find(s => s[1] > gapZ && s[1] - gapZ < .2) ?? [0, 0, .4])[2]

const throat = words => [words.floor(45), ...leftWall(words), ...rightWall(words)]

// The hero of the second and third drawings.
const hero = ({ figure, put }) => put(
  figure({ wear: 'coat', hat: 'cap', warp: slim(.26), seed: 2 }, {
    weight: .62, feet: [[.055, 0, .01, 0], [-.055, 0, .01, 0]],
  }), [nearFace(LEFT, 0) - .33, 0, 0], 90)

const crackPeople = ({ figure, put }) => [
  hero({ figure, put }),
  ...IN_CRACKS.map(p => put(
    figure({ wear: p.wear, warp: slim(.22), seed: p.seed }, { weight: .55, feet: [[.025, 0, 0, 0], [-.025, 0, 0, 0]] }),
    [nearFace(LEFT, p.z) + .06, 0, p.z], -90)),
]

// The door in the rock: twenty of them, side by side like books, and still room for one.
const FULL = { k: .145, n: 20, span: 1.60, zEnd: -17.72, x: .24 }
const inDoor = ({ figure, put }) => {
  const out = []
  const looks = [
    [0, 2, 0], [0, 4, 0], [-5, 0, 2], [0, -3, 0], [4, 6, 0], [0, 3, 0], [-3, 1, 0],
    [0, 5, 0], [5, 0, -2], [0, 2, 0], [-4, -2, 0], [0, 4, 0], [3, 1, 0], [0, 6, 0],
    [-2, 0, 1], [0, 3, 0], [4, 4, 0], [0, 1, 0], [-3, 5, 0], [0, 2, 0],
  ]
  const kinds = [
    { wear: 'coat' }, { wear: 'uniform' }, { wear: 'coat', hat: 'cap' }, { wear: 'uniform' },
    { wear: 'kimono' }, { wear: 'coat' }, { wear: 'uniform' }, { wear: 'coat' },
    { wear: 'uniform', hat: 'cap' }, { wear: 'coat' }, { wear: 'kimono' }, { wear: 'coat' },
    { wear: 'uniform' }, { wear: 'coat', hat: 'cap' }, { wear: 'uniform' }, { wear: 'coat' },
    { wear: 'uniform' }, { wear: 'coat' }, { wear: 'coat', hat: 'cap' }, { wear: 'uniform' },
  ]
  for (let i = 0; i < FULL.n; i++) {
    const z = FULL.zEnd + i * (FULL.span / (FULL.n - 1))
    const child = i === 12
    const seed = 30 + i
    const build = child ? { wear: 'uniform', high: 1.12, face: { open: .4 } } : kinds[i]
    const pose = i === 9 ? { weight: .6, look: [0, 0, 0], face: { open: 1 } } : { weight: .55 + .15 * (i % 3), look: looks[i] }
    if (child) pose.look = [10, 4, 0]
    out.push(put(figure({ ...build, warp: slim(child ? .22 : FULL.k), seed }, pose), [FULL.x + .02 * (i % 3 - 1), 0, z], 90))
  }
  return out
}

// The one next to the free crack: somebody has moved over a little.
const moved = ({ figure, put }) => put(
  figure({ wear: 'coat', warp: slim(.22), seed: 21 }, { weight: .58, look: [-38, 0, 0], face: { open: 1 } }),
  [nearFace(LEFT, -20.99) - .14, 0, -20.94], 90)
// In the narrowest place, on both sides, backs to the rock, looking over one's head.
const passPeople = ({ figure, put, box }) => {
  const out = []
  const L = [[-7.80, 41, 'coat', 1.7], [-9.40, 42, 'uniform', 1.7], [-13.20, 43, 'coat', 1.7]]
  const R = [[-7.20, 51, 'coat', 1.7], [-8.70, 52, 'uniform', 1.7], [-12.80, 54, 'coat', 1.7]]
  for (const [z, seed, wear, high] of L) {
    const face = faceAt(LEFT, z)
    out.push(put(figure({ wear, high, warp: slim(.26), seed }, { weight: .62, look: [-24, -12, 0], face: { open: 1 } }), [face + .17, 0, z], 90))
  }
  for (const [z, seed, wear, high] of R) {
    const face = faceAt(RIGHT, z)
    const holds = seed === 52
    const pose = holds
      ? { weight: .62, look: [24, -12, 0], face: { open: 1 }, hands: [{ at: [.12, 1.08, .22], points: [-.3, 0, .2], back: [0, 1, 0], curl: .45 }, { at: [-.12, 1.08, .22], points: [.3, 0, .2], back: [0, 1, 0], curl: .45 }] }
      : { weight: .62, look: [24, -12, 0], face: { open: 1 } }
    out.push(put(figure({ wear, high, warp: slim(.26), seed }, pose), [face - .17, 0, z], -90))
    if (holds) out.push(box('black', [face - .20, face - .15], [.93, 1.27], [z - .18, z + .18]))
  }
  return out
}

export const scenes = [
  { name: 'cracks', says: 'The gorge as one comes into it: white rock, cracks from bottom to top.',
    from: [22.0, 2.20, 12.0], look: [0, 7.0, -4.5], lens: 44,
    make: w => [w.floor(45), ...leftWall(w), ...crackPeople(w)] },

  { name: 'front', says: 'One black crack from two metres away.',
    from: [2.20, 1.48, 0], look: [.25, .88, 0], lens: 50,
    make: w => [...throat(w), hero(w)] },

  { name: 'side', says: 'The same one, from the side. They wait.',
    from: [1.55, 1.48, -2.45], look: [.25, .90, 0], lens: 38,
    make: w => [...throat(w), hero(w)] },

  { name: 'pass', says: 'The narrowest place: backs to the rock, looking over one\'s head.',
    from: [.88, 1.50, -4.6], look: [.88, .98, -9.0], lens: 42,
    make: w => [...throat(w), ...passPeople(w)] },

  { name: 'full', says: 'A door in the rock, filled side by side like books, and there is still room for one.',
    from: [4.30, 1.48, -16.95], look: [.25, .90, -16.95], lens: 38,
    make: w => [...throat(w), ...inDoor(w)] },

  { name: 'free', says: 'One crack is white and wide enough for somebody turned sideways. In the next one somebody has moved over.',
    from: [3.00, 1.48, -20.13], look: [.22, .92, -20.13], lens: 42,
    make: w => [...throat(w), moved(w)] },
]
