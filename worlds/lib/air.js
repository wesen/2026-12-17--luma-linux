// The air as a grid of cells, seen from above. Every cell has a pressure, and it is pulled towards its four neighbors, as the weights of a string are pulled towards their two.
// This is slow and right. walls.js has a formula that is quick and nearly right, and the two are compared in chapter 24.
export const AIR = 343
// #region air
export class Air {
  // wide and high: how many cells. cell: how large one of them is, in meters. rock: a list with 1 where nothing moves.
  // beyond: the land goes on for so many cells on every side. Out there the waves slowly lose their strength, so that hardly anything comes back from the border.
  constructor(wide, high, cell, rock = null, { beyond = 60 } = {}) {
    const W = wide + 2 * beyond, H = high + 2 * beyond, n = W * H; Object.assign(this, { wide, high, cell, beyond, W, H, p: new Float32Array(n), v: new Float32Array(n), rock: new Uint8Array(n), calm: new Float32Array(n), t: 0, dt: .5 * cell / AIR })          // in one step, a push covers half of a cell
    for (let i = 0; i < n; i++) { const x = i % W, y = Math.floor(i / W), edge = Math.min(x, y, W - 1 - x, H - 1 - y); this.calm[i] = edge < beyond ? 1 - .05 * (1 - edge / beyond) ** 2 : 1 }
    if (rock) for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) if (rock[y * wide + x]) this.put(x, y, 1)
  }
  at(x, y) { return (Math.round(y) + this.beyond) * this.W + Math.round(x) + this.beyond }
  // Rock at the edge of the picture goes on behind it.
  put(x, y, on) {
    const { beyond: b, wide, high, W } = this, X0 = x === 0 ? -b : x, X1 = x === wide - 1 ? x + b : x, Y0 = y === 0 ? -b : y, Y1 = y === high - 1 ? y + b : y
    for (let v = Y0; v <= Y1; v++) for (let u = X0; u <= X1; u++) { const i = (v + b) * W + u + b; this.rock[i] = on; if (on) this.p[i] = this.v[i] = 0 }
  }
  // #region step
  step(source, push) {
    const { p, v, rock, calm, W, H } = this
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      if (rock[i]) continue; const own = p[i]
      const left = rock[i - 1] ? own : p[i - 1], right = rock[i + 1] ? own : p[i + 1], up = rock[i - W] ? own : p[i - W], down = rock[i + W] ? own : p[i + W]          // a rock does not give way
      v[i] = (v[i] + .25 * (left + right + up + down - 4 * own)) * calm[i]
    }
    v[source] += push; for (let i = 0; i < p.length; i++) p[i] += v[i]; this.t += this.dt
    // The outermost cells have a neighbor missing. They take over what has left the cell before them, as if the wave went on. (Mur, 1981)
    const out = (i, j) => { p[i] = p[j] - v[j] - (p[j] - p[i]) / 3 }
    for (let x = 0; x < W; x++) { out(x, x + W); out((H - 1) * W + x, (H - 2) * W + x) } for (let y = 0; y < H; y++) { out(y * W, y * W + 1); out(y * W + W - 1, y * W + W - 2) }
  }
  // #endregion
  clear() { this.p.fill(0); this.v.fill(0); this.t = 0 }
}
// #endregion
// How much of a tone arrives at a cell, once it has settled? rounds: over how many swings it is measured.
export function level(air, source, ear, hertz, { settle = null, rounds = 6 } = {}) {
  const steps = Math.round((settle ?? 1.5 * Math.hypot(air.wide, air.high) * air.cell / AIR) / air.dt), many = Math.round(rounds / hertz / air.dt); let a = 0, b = 0
  for (let s = 0; s < steps + many; s++) { air.step(source, Math.sin(2 * Math.PI * hertz * air.t) * Math.min(1, s / 200)); if (s >= steps) { a += air.p[ear] * Math.cos(2 * Math.PI * hertz * air.t); b += air.p[ear] * Math.sin(2 * Math.PI * hertz * air.t) } } return 2 * Math.hypot(a, b) / many
}
