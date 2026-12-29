import { skinOf } from './skin.js'

export function pieceOf({ body, side, low, high, cell }, i, j) {
  const many = Math.round(side / cell), tall = Math.round((high - low) / cell), node = { is: 'rule', lambda: body, slant: 1, depth: (x, y, z) => body(x, y, z), slope: () => 0 }
  const grid = { cell, n: [many + 2, tall + 2, many + 2], first: [1, 0, 1], box: [0, low, 0, side, high, side], X: q => (i * many + q - 1) * cell, Y: q => low + q * cell, Z: q => (j * many + q - 1) * cell }
  const found = skinOf(node, grid, 1, [0, 0, 0], { tells: false }), { count, position: p, normal, patches } = found, x0 = (i + .5) * side, z0 = (j + .5) * side
  const swing = v => { const q = v / 2 - Math.floor(v / 2); return q < .5 ? 2 * q : 2 - 2 * q }
  const along = new Float32Array(count), across = new Float32Array(count), index = new Uint32Array(patches.length / 4 * 6), n = normal
  for (let q = 0; q < count; q++) { along[q] = (p[3 * q + 1] - low) / (high - low); across[q] = swing((.37 * p[3 * q] + .53 * p[3 * q + 2]) / side); p[3 * q] -= x0; p[3 * q + 2] -= z0 }
  const alike = (a, b) => n[3 * a] * n[3 * b] + n[3 * a + 1] * n[3 * b + 1] + n[3 * a + 2] * n[3 * b + 2]
  for (let q = 0, o = 0; q < patches.length; q += 4, o += 6) { const a = patches[q], b = patches[q + 1], c = patches[q + 2], d = patches[q + 3], first = alike(a, c) >= alike(b, d); index[o] = a; index[o + 1] = b; index[o + 2] = first ? c : d; index[o + 3] = first ? a : b; index[o + 4] = c; index[o + 5] = d }
  return { position: p, normal, along, across, index }
}
