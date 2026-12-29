// A flooded field behind the last houses, and somebody has planted it. The whole village stands in it, up to the shins in the water, in rows, as one plants rice. All of them turn their backs to the road.
const ROWS = 8, COLS = 11, DX = 1.35, DZ = 2.0, DEEP = .3
const X = c => (c - (COLS - 1) / 2) * DX, Z = r => -r * DZ
// Who they are: ordinary people, as one met them in the street. The same number always gives the same person.
const WHO = [{ wear: 'coat' }, { wear: 'work', hat: 'straw' }, { wear: 'kimono' }, { wear: 'apron' }, { wear: 'uniform', hat: 'cap' }, { wear: 'coat', high: 1.58 }, { wear: 'work' }, { wear: 'uniform', high: 1.42 }, { wear: 'kimono', high: 1.55 }]
const who = (r, c) => WHO[(r * 5 + c * 7 + (r * c) % 4) % WHO.length]
const ring = (rod, x, z, r = .34) => rod('black', Array.from({ length: 19 }, (_, i) => [x + r * Math.cos(i * Math.PI / 9), .004, z + .8 * r * Math.sin(i * Math.PI / 9)]), .005)

// The one who is too many. Everything is ordinary except one arm, which is much too long.
const EXTRA = { wear: 'uniform', seed: 99, fine: 1, arm: ({ side, usual }) => side > 0 ? usual * 1.7 : usual }
const EX = [DX / 2, -DEEP, Z(4)]

const build = ({ floor, box, rod, figure }, rows) => {
  const out = [floor(90), box('black', [-30, 30], [0, .03], [3.4, 3.5])]          // the wall of earth at the edge of the field, on which one walks
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) out.push(figure({ ...who(r, c), fine: .5, seed: 1 + r * COLS + c }, { at: [X(c), -DEEP, Z(r)], turn: 180, weight: .5 }), ring(rod, X(c), Z(r)))
  out.push(ring(rod, DX / 2, Z(3)))              // one free place in the rows, one row in front of the extra
  out.push(figure(EXTRA, { at: EX, turn: 180, weight: .5 }), ring(rod, EX[0], EX[2]))
  return out
}
const field = w => build(w, ROWS)
const photoField = w => build(w, 6)              // the two rows nearest the final camera are left out
export const scenes = [
  { name: 'road', says: 'From the road it looks like a field that somebody has planted.', from: [0, 80, 30], look: [0, 0, -7], lens: 24, make: field },
  { name: 'edge', says: 'From the wall of earth at the edge of the field. They stand in the water, and nobody turns around.', from: [6.5, 1.75, 4.6], look: [-1, .7, -6], lens: 42, make: field },
  { name: 'rows', says: 'Between two rows, in the aisle, the water to the shins. The village is close enough to know each one.', from: [DX / 2, 1.45, -1.0], look: [DX / 2, .72, -8], lens: 34, make: field },
  { name: 'free', says: 'In front of the free place in the rows. There is a ring on the water, and nobody stands in it.', from: [DX / 2, 1.6, -3.6], look: [DX / 2, .55, -6.2], lens: 40, make: field },
  { name: 'before', says: 'In front of the one who is too many. One arm hangs down into the water.', from: [DX / 2, 1.42, -5.2], look: [DX / 2, .72, -8], lens: 34, make: field },
  { name: 'photo', says: 'The picture that was taken in the end, and never given to anybody. From the far side they all face the camera.', from: [DX / 2, 1.6, -20], look: [DX / 2, .85, -7], lens: 35, make: photoField },
]
