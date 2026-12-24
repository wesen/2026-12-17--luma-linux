// The pieces of a body, once more as lambdas (chapter 12 has them in lump.js). They are never run as they stand here: kernel.js reads
// them, writes them for four points at once, and works out their slopes. tools/skins.mjs does that ahead of time, and skin-bytes.js holds the result.
// #region leaves
export const LEAVES = {
  ball: `({ at, x, y, z, r }) => r - Math.hypot(at.x - x, at.y - y, at.z - z)`,
  egg: `({ at, x, y, z, a, b, c }) => oval(at.x - x, at.y - y, at.z - z, a, b, c)`,
  // The same, turned: u, v and w are the directions of its three radii.
  turned: `({ at, x, y, z, a, b, c, ux, uy, uz, vx, vy, vz, wx, wy, wz }) => {
    const p = at.x - x, q = at.y - y, r = at.z - z
    return oval(p * ux + q * uy + r * uz, p * vx + q * vy + r * vz, p * wx + q * wy + r * wz, a, b, c) }`,
  // One stretch of a line. t says where on it the ball lies in which the point is deepest. Moving t a little changes nothing there, so its slope is not asked.
  stretch: `({ at, ax, ay, az, dx, dy, dz, square, r, more, lean }) => {
    const x = at.x - ax, y = at.y - ay, z = at.z - az, along = x * dx + y * dy + z * dz
    const back = along + lean * Math.sqrt(Math.max(1e-12, x * x + y * y + z * z - along * along / square)), t = still(Math.min(1, Math.max(0, back / square)))
    return r + t * more - Math.hypot(x - t * dx, y - t * dy, z - t * dz) }`,
  // One stretch of a flat line: an oval across, wide to the sides and tall towards the front.
  band: `({ at, ax, ay, az, dx, dy, dz, square, r, more, tall, taller, sx, sy, sz, fx, fy, fz, fair }) => {
    const x = at.x - ax, y = at.y - ay, z = at.z - az, t = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / square))
    const u = x - t * dx, v = y - t * dy, w = z - t * dz, A = r + t * more, B = tall + t * taller, p = u * sx + v * sy + w * sz, q = u * fx + v * fy + w * fz
    return fair * oval(p, q, Math.sqrt(Math.max(0, u * u + v * v + w * w - p * p - q * q)), A, B, Math.min(A, B)) }`,
}
// #endregion
export const JOINS = {
  most: '({ a, b }) => Math.max(a, b)', both: '({ a, b, soft }) => together(a, b, soft)', cut: '({ a, b, soft }) => -together(-a, b, soft)', inside: '({ a, b, soft }) => -together(-a, -b, soft)', hollow: '({ a, wall }) => Math.min(a, wall - a)', plus: '({ a, more }) => a + more',
}
