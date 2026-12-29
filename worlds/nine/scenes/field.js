// A flooded field behind the last houses, and somebody has planted it. The whole village stands in it, up to the shins in the water, in rows, as one plants rice. All of them turn their backs to the road.
const ROWS = 8, COLS = 11, DX = 1.35, DZ = 2.0, DEEP = .3
const X = c => (c - (COLS - 1) / 2) * DX, Z = r => -r * DZ
// Who they are: ordinary people, as one met them in the street. The same number always gives the same person.
const WHO = [{ wear: 'coat' }, { wear: 'work', hat: 'straw' }, { wear: 'kimono' }, { wear: 'apron' }, { wear: 'uniform', hat: 'cap' }, { wear: 'coat', high: 1.58 }, { wear: 'work' }, { wear: 'uniform', high: 1.42 }, { wear: 'kimono', high: 1.55 }]
const who = (r, c) => WHO[(r * 5 + c * 7 + (r * c) % 4) % WHO.length]
const ring = (rod, x, z, r = .34) => rod('black', Array.from({ length: 19 }, (_, i) => [x + r * Math.cos(i * Math.PI / 9), .004, z + .8 * r * Math.sin(i * Math.PI / 9)]), .005)

const field = ({ floor, box, rod, figure }) => {
  const out = [floor(90), box('black', [-30, 30], [0, .12], [3.2, 3.5])]          // the wall of earth at the edge of the field, on which one walks
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) out.push(figure({ ...who(r, c), fine: .5, face: { open: 0 }, seed: 1 + r * COLS + c }, { at: [X(c), -DEEP, Z(r)], turn: 180, weight: .5 }), ring(rod, X(c), Z(r)))
  // The one who is too many stands between two others, where nobody has been planted. Everything else about this one is your decision.
  out.push(figure({ wear: 'coat', fine: .5, seed: 99 }, { at: [DX / 2, -DEEP, Z(4)], turn: 180 }), ring(rod, DX / 2, Z(4)))
  return out
}
export const scenes = [
  { name: 'road', says: 'From the road it looks like a field that somebody has planted.', from: [9, 1.6, 48], look: [0, .9, -6], lens: 16, make: field },
  { name: 'edge', says: 'From the wall of earth at the edge of the field. They stand in the water, and nobody turns around.', from: [6.5, 1.75, 4.6], look: [-1, .7, -6], lens: 42, make: field },
]
