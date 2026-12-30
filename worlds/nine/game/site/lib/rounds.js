// Where the giants of the island go. Only points, so that whoever plans the land can read them without drawing anything (lastcarrier.js).
import { TAU } from './earth.js'

// #region rounds
// Closed ways through points [u, v] in the measures of a region (u along the ring, v out to the sea), so they go along when regions change places. In the air, a third number says how high.
// The rain carriers wade around the village. The gourd mother stays in the lagoon, west of the first view. The coneback goes around the flower in its glade, and her calf on a wider line, so it always has to hurry.
export const ROUNDS = {
  carriers: ['fen', [[.5, 22.6], [-13.5, 28.6], [-28.8, 24.3], [-35.8, 11.4], [-33.3, -4.2], [-23, -14.5], [-6.7, -15.4], [3.6, -13.4], [9.1, -2.3], [8.7, 11.1]]],
  small: ['fen', [[.5, 22.6], [-12.1, 25.6], [-25.3, 20.7], [-32.9, 9.9], [-33.3, -4.2], [-23, -14.5], [-6.7, -15.4], [3.6, -13.4], [9.1, -2.3], [8.7, 11.1]]],          // the young one stays nearer to the village, because it cannot step over palms
  mother: ['landing', [[-10.6, -55.7], [-15.3, -45], [-25.8, -36.6], [-37.9, -36.4], [-43.6, -41.7], [-37.1, -48.3], [-24.6, -57.6]]],
  cow: ['forest', [[21.1, 16.3], [18.3, 21.7], [11.8, 23.2], [4.7, 21.7], [1.9, 16.4], [4.7, 10.3], [11.8, 7.4], [18.6, 10.4]]],
  calf: ['forest', [[22.6, 16.3], [19.7, 22], [11.8, 23.8], [3.1, 22.3], [-.4, 16.5], [2.9, 8.9], [11.7, 5.4], [20.1, 8.9]]],
  coiler: ['sands', [[10.5, -42.9], [9.1, -52.7], [14.8, -56.7], [22.8, -51.5], [28.6, -42.7], [33.6, -33.3], [34.0, -24.7], [25.6, -25.6], [20.1, -36.5]]],
  // In the air: around the shell, along the south coast, and high over the forest and the terraces. Those two are written in the coordinates of the usual island (world), and go along with a region when it lies somewhere else.
  garland: [null, Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12; return [66 * Math.sin(a), 66 * Math.cos(a), 56 + 3 * Math.cos(a) + 3 * Math.sin(2 * a)] })],
  coast: [{ world: 'landing' }, [[-80, 200, 16], [-20, 232, 20], [60, 232, 24], [130, 205, 20], [180, 160, 18], [165, 145, 28], [118, 182, 30], [55, 204, 30], [0, 206, 32], [-50, 190, 30]]],
  high: [{ world: 'forest' }, [[70, -40, 62], [120, -20, 58], [165, 30, 56], [185, -30, 60], [150, -95, 62], [95, -130, 66], [55, -100, 64]]],
}
// #endregion

// #region fitted
// On another island a region has another form, and a round that was planned here may lead through the sea there, up a wall, or into the next region. Where it lies well it stays exactly as it was planned. Every other point goes to the nearest place that suits it better, and its neighbors go along a little, so that the line stays smooth.
// points: [x, z, …] of a closed round, or of an open way. bad(x, z): 0 where it is good, and the more, the worse. far: so many meters away from its place a point may go.
export function fitted(points, bad, { far = 42, step = 5, open = false } = {}) {
  const n = points.length, last = open ? n - 1 : n, P = []; for (let i = 0; i < last; i++) { const a = points[i], b = points[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < m; k++) P.push(a.map((v, c) => v + (b[c] - v) * k / m)) } if (open) P.push([...points[n - 1]])
  if (P.every(([x, z]) => !(bad(x, z) > 0))) return points          // nothing is wrong
  const N = P.length, home = P.map(p => [p[0], p[1]]), fixed = i => open && (i === 0 || i === N - 1), near = i => { const a = P[open ? Math.max(0, i - 1) : (i + N - 1) % N], b = P[open ? Math.min(N - 1, i + 1) : (i + 1) % N]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < N; i++) {
      const p = P[i], wrong = bad(p[0], p[1]); if (fixed(i) || !(wrong > 0)) continue; const [mx, mz] = near(i), price = (x, z, w) => 14 * w + .5 * Math.hypot(x - home[i][0], z - home[i][1]) + .3 * Math.hypot(x - mx, z - mz); let best = [p[0], p[1]], least = price(p[0], p[1], wrong)
      for (let r = 2; r <= far; r += 2 + r * .08) for (let k = 0, m = Math.ceil(TAU * r / 4); k < m; k++) { const x = home[i][0] + r * Math.sin(TAU * k / m), z = home[i][1] + r * Math.cos(TAU * k / m); if (.5 * r >= least) break; const c = price(x, z, bad(x, z)); if (c < least) { least = c; best = [x, z] } } p[0] = best[0]; p[1] = best[1]
    }
    for (let i = 0; i < N; i++) { if (fixed(i)) continue; const p = P[i], [mx, mz] = near(i), x = (p[0] + mx) / 2, z = (p[1] + mz) / 2; if (!(bad(x, z) > bad(p[0], p[1]) + 1e-9)) { p[0] = x; p[1] = z } }
  }
  const out = []; for (const p of P) { const q = out.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > .5 * step) out.push(p) } while (!open && out.length > 6 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < .5 * step) out.pop(); return out
}
// #endregion
