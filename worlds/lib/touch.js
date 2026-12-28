// Which copy is under the pointer? The nearest triangle that the line from the eye goes through belongs to it.
export function touched(host, e) {
  if (!host.stage) return null
  const b = host.canvas.getBoundingClientRect(), { from, to } = host.stage.ray((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height), found = { far: Infinity, node: null }
  host.graph.each(node => {
    if (!node.shape || node.paint.marks === 'beam') return
    const { position: P, index: I } = node.shape.mesh(), m = node.matrix, n = P.length / 3, w = new Float64Array(n * 3)
    let near = 0, r = 0; const c = [m[12], m[13], m[14]], mid = c.reduce((s, v, k) => s + (v - from[k]) * to[k], 0)
    for (let i = 0; i < n; i++) { const [x, y, z] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; for (let k = 0; k < 3; k++) w[3 * i + k] = m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]; r = Math.max(r, Math.hypot(w[3 * i] - c[0], w[3 * i + 1] - c[1], w[3 * i + 2] - c[2])) }
    near = Math.hypot(...c.map((v, k) => v - from[k] - mid * to[k])); if (near > r) return
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], e1 = [w[b] - w[a], w[b + 1] - w[a + 1], w[b + 2] - w[a + 2]], e2 = [w[d] - w[a], w[d + 1] - w[a + 1], w[d + 2] - w[a + 2]]
      const p = [to[1] * e2[2] - to[2] * e2[1], to[2] * e2[0] - to[0] * e2[2], to[0] * e2[1] - to[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) continue
      const s = [from[0] - w[a], from[1] - w[a + 1], from[2] - w[a + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue
      const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (to[0] * q[0] + to[1] * q[1] + to[2] * q[2]) / det; if (v < 0 || u + v > 1) continue
      const far = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (far > .1 && far < found.far) { found.far = far; found.node = node }
    }
  })
  return found.node
}

// Which copy that can be hit is under the finger, or nearly? A string is thinner than a finger, so everything counts that passes by within so many pixels.
export function struck(host, e, reach = 13) {
  const b = host.canvas.getBoundingClientRect(), c = host.stage.camera, v = c.matrixWorldInverse.elements, q = c.projectionMatrix.elements, X = e.clientX - b.left, Y = e.clientY - b.top; let best = null
  const look = (node, owner) => {
    if (node.shape && node.paint.marks !== 'beam') {
      const { position: P, index: I } = node.shape.mesh(), m = node.matrix, n = P.length / 3, s = new Float64Array(3 * n)
      for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map(k => m[k] * P[3 * i] + m[4 + k] * P[3 * i + 1] + m[8 + k] * P[3 * i + 2] + m[12 + k]), w = -(v[2] * x + v[6] * y + v[10] * z + v[14]); s[3 * i] = (q[0] * (v[0] * x + v[4] * y + v[8] * z + v[12]) / w * .5 + .5) * b.width; s[3 * i + 1] = (.5 - q[5] * (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * .5) * b.height; s[3 * i + 2] = w }
      for (let t = 0; t < I.length; t += 3) {
        const A = 3 * I[t], B = 3 * I[t + 1], C = 3 * I[t + 2]; if (s[A + 2] < .1 || s[B + 2] < .1 || s[C + 2] < .1) continue
        const side = (p, r) => (s[r] - s[p]) * (Y - s[p + 1]) - (s[r + 1] - s[p + 1]) * (X - s[p]), a = side(A, B), d = side(B, C), g = side(C, A), inside = a >= 0 && d >= 0 && g >= 0 || a <= 0 && d <= 0 && g <= 0
        const far = inside ? 0 : Math.min(...[[A, B], [B, C], [C, A]].map(([p, r]) => { const dx = s[r] - s[p], dy = s[r + 1] - s[p + 1], k = Math.min(1, Math.max(0, ((X - s[p]) * dx + (Y - s[p + 1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(X - s[p] - k * dx, Y - s[p + 1] - k * dy) })), deep = (s[A + 2] + s[B + 2] + s[C + 2]) / 3
        if (far < reach && (!best || far + 2 * deep < best.score)) best = { node: owner, score: far + 2 * deep, i: I[t], from: node }
      }
    }
    for (const line of node.lines) for (const kid of line.kids) look(kid, owner)
  }
  host.graph.each(n => { if (n.part.voices?.hit || n.part.ons.hit) look(n, n) }); if (!best) return null
  const { position: P } = best.from.shape.mesh(), m = best.from.matrix, i = 3 * best.i; return { node: best.node, at: { x: m[0] * P[i] + m[4] * P[i + 1] + m[8] * P[i + 2] + m[12], y: m[1] * P[i] + m[5] * P[i + 1] + m[9] * P[i + 2] + m[13], z: m[2] * P[i] + m[6] * P[i + 1] + m[10] * P[i + 2] + m[14] } }
}
