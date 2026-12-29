// The last train, with somebody from another district in each of its nine windows, and one window that is free. A trial by the art director: the car is right, the people in it are a rough beginning.
// The windows are 1.19 meters apart, .96 wide and .78 high, and their lower edge is .92 above the platform. Somebody who stands behind them is seen from the hips up. mid(i): the middle of window i, 0 to 8.
const PITCH = 1.19, PANE = .96, SILL = .92, TOP = 1.70, x0 = i => (i - 4) * PITCH - PANE / 2, mid = i => (i - 4) * PITCH
const car = ({ box }) => {
  const out = [box('black', [-6.6, 6.6], [0, SILL], [-.12, 0]), box('black', [-6.6, 6.6], [TOP, 2.5], [-.12, 0]), box('black', [-6.6, x0(0)], [SILL, TOP], [-.12, 0]), box('black', [x0(8) + PANE, 6.6], [SILL, TOP], [-.12, 0])]
  for (let i = 0; i < 8; i++) out.push(box('black', [x0(i) + PANE, x0(i + 1)], [SILL, TOP], [-.12, 0]))
  out.push(box('yellow', [-6.5, 6.5], [.2, 2.4], [-2.02, -2])); return out
}
const sit = { hands: [null, null] }, y = .10
const riders = w => { const { figure, put, WARPS } = w, out = []
  // 0: the arm that holds on three windows farther
  out.push(put(figure({ wear: 'coat', seed: 3, arm: 3.4 }, { hands: [{ at: [2.95, 1.50, .10], points: [0, 1, 0], curl: .9 }, null], look: [14, 0, 0] }), [mid(0), y, -.62], 0))
  // 1: the neck
  out.push(put(figure({ wear: 'kimono', dye: { robe: 'ink', fold: 'ink', collar: 'ink', belt: 'ink' }, neck: .52, seed: 8, face: { hair: 'knot' } }, { look: [0, 6, 0] }), [mid(1), -.42, -.7], 0))
  // 2: hair
  out.push(put(figure({ wear: 'coat', seed: 12, face: { hair: 'long' } }, { look: [0, 4, 0] }), [mid(2), y, -.6], 0))
  // 3: as narrow as a hand
  for (let k = 0; k < 7; k++) out.push(put(figure({ wear: k % 3 === 1 ? 'uniform' : 'coat', hat: k === 2 ? 'cap' : undefined, seed: 30 + k, warp: ([a, b, c]) => [a * .24, b, c] }, { look: [0, 2 * (k % 3), 0] }), [x0(3) + .08 + k * .115, y, -.6], 0))
  // 5: as tall as a hand
  out.push(put(figure({ wear: 'coat', hat: 'cap', seed: 6 }, {}), [mid(5) - .1, SILL, -.2], 0, .19))
  // 6: in slices
  out.push(put(figure({ wear: 'coat', seed: 17, warp: WARPS.sliced() }, {}), [mid(6), y, -.6], 0))
  // 7: folded
  out.push(put(figure({ wear: 'uniform', seed: 21, warp: WARPS.folded(.9) }, {}), [mid(7), y + .5, -.6], 0))
  // 8: his back, and he looks at one
  out.push(put(figure({ wear: 'coat', seed: 5, hat: 'cap' }, { look: [172, 0, 0] }), [mid(8), y, -.6], 180))
  return out }
const all = w => [w.floor(60), ...car(w), ...riders(w)]
export const scenes = [
  { name: 'whole', says: 'nine windows', from: [0, 1.5, 11], look: [0, 1.25, 0], lens: 60, make: all },
  { name: 'left', says: 'the first four', from: [-3.0, 1.5, 3.4], look: [-3.0, 1.30, 0], lens: 70, make: all },
  { name: 'right', says: 'the last four', from: [2.9, 1.5, 3.4], look: [2.9, 1.30, 0], lens: 70, make: all },
]
