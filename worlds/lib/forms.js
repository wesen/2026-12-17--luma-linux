// Forms: more ways to make a surface, for things that are alive and for what they leave behind.
import { asks, compile, point, noise, clamp, unit, arrangement, resolve, identity, multiply, compose, frame, stateOf } from './core.js'
import { shape, Sheet, curve, tube, some } from './shapes.js'

// ---------------------------------------------------------------- spots

// #region spots
// Copies in one and the same spot. Each of them then finds a place of its own, with .follow, .turn or .push.
export const times = n => arrangement('times', c => Array.from({ length: Math.max(0, Math.round(resolve(n, c))) }, () => ({ m: identity(), same: true })))

// Two spots, right and left of the middle: eyes, legs, arms. turn is how far each of them looks outwards. Lambdas can read hand: 1 for the right one, -1 for the left one.
export const pair = ([x, y, z], turn = 0) => arrangement('pair', () => [1, -1].map(hand => ({ m: multiply(frame([hand * x, y, z]), compose(identity(), hand * turn, 0, 0, 0, 0, 1)), hand })))
// #endregion

// The point in this direction, in degrees, at this distance and height.
export const polar = (turn, far, high = 0) => [far * Math.sin(turn * Math.PI / 180), high, far * Math.cos(turn * Math.PI / 180)]

// ---------------------------------------------------------------- shapes

// #region melt
// Join all copies of a part into one surface. A branch with sixty leaves is then a single copy,
// which is cheap to place a thousand times. It keeps one tint, one shade and one fade for everything.
// With colors, every piece keeps the tint that it had. This is enough for a whole plant that stands far away.
export const melt = asks('melt', { seed: 1, colors: false }, (made, { seed, colors }) => {
  let nodes = null
  const all = from => { const list = []; compile(from, { seed }).each(n => n.shape && list.push(n)); return list }, pieces = () => nodes ??= all(made)
  const melted = shape('melt', o => {
    const s = new Sheet(), used = []
    for (const { shape: piece, matrix, paint } of o.share < 1 ? all(made.detail(o.share)) : pieces()) {
      const { position: p, along, across, index } = piece.mesh(), first = s.along.length
      for (let i = 0; i < along.length; i++) s.vertex(point(matrix, [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]), along[i], across[i])
      for (const i of index) s.index.push(first + i)
      used.push([first, s.along.length, paint.tint ?? 'stone'])
    }
    if (colors) {
      const list = [...new Set(used.map(([, , tint]) => tint))], share = new Float32Array(s.along.length * list.length)
      for (const [from, to, tint] of used) for (let i = from; i < to; i++) share[i * list.length + list.indexOf(tint)] = 1
      s.hue = { list, share }
    }
    return s
  }, u => pieces()[0].shape.spine(u))
  return shape.from({ ...stateOf(melted), melted: { made, seed, colors } })          // what it was made of, for whoever wants to take it apart again (cast.js)
})
// #endregion

// #region sheet
// A surface from a lambda: for u and v between 0 and 1 it returns a point. This makes cloth, skins and sails.
// The edge u = 0 is where the sheet is held. torn, from 0 to 1, tears holes in it, more of them towards the free edge. where is asked for the middle
// of every triangle, and those for which it says no are left out.
export const sheet = asks('sheet', { rows: 12, columns: 12, torn: 0, where: null }, (at, { rows, columns, torn, where }) =>
  shape('sheet', o => {
    const s = new Sheet(), high = some(rows, o, 3), wide = some(columns, o, 3), n = wide + 1, code = 10 * Math.round(10 * torn)          // the renderer cuts the holes, and finds the amount here
    for (let j = 0; j <= high; j++) for (let i = 0; i < n; i++) s.vertex(at(j / high, i / wide), j / high, i / wide + code)
    s.weave(0, high + 1, n, false); if (where) s.index = kept(s, where)
    return s
  }, u => {
    const p = at(u, .5), q = at(clamp(u + .01), .5), o = at(clamp(u - .01), .5), r = at(u, .51)
    return { p, d: unit(q.map((x, k) => x - o[k])), x: unit(r.map((x, k) => x - p[k])) }
  }))
// #endregion
const kept = ({ position: p, index }, where) => { const out = []; for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => 3 * index[t + k]), mid = k => (p[a + k] + p[b + k] + p[c + k]) / 3; if (where({ at: { x: mid(0), y: mid(1), z: mid(2) } })) out.push(index[t], index[t + 1], index[t + 2]) } return out }

// #region cloth
// A sheet that hangs between four corners, given in order around it. The first two hold it.
// sag is how far its middle hangs down, in meters, and folds is how deep the waves of its free edge are.
export const cloth = asks('cloth', { sag: .3, folds: 0, torn: 0, rows: 12, columns: 12 }, ([a, b, c, d], { sag, folds, ...rest }) =>
  sheet((u, v) => {
    const p = [0, 1, 2].map(k => (a[k] * (1 - v) + b[k] * v) * (1 - u) + (d[k] * (1 - v) + c[k] * v) * u), wave = folds * u * Math.sin(v * 19)
    return [p[0], p[1] - sag * 2 * (u * (1 - u) + v * (1 - v)) + wave * .3, p[2] + wave]
  }, rest))
// #endregion

// #region gutter
// A tube with a slit along its upper side, so that one can look inside, or walk in. open is the width of the slit in degrees.
export const gutter = asks('gutter', { open: 90, rough: 0, torn: 0, rows: 28, columns: 40 }, (points, radius, { open, rough, torn, rows, columns }) => {
  const line = curve(points), wide = u => typeof radius === 'function' ? radius(u) : radius
  return sheet((around, u) => {                          // from one lip of the slit to the other
    const p = line(u), d = unit(line(Math.min(1, u + .01)).map((x, k) => x - line(Math.max(0, u - .01))[k])), side = unit([d[2], 0, -d[0]])
    const a = (open / 2 + around * (360 - open)) * Math.PI / 180, r = wide(u) * (1 + rough * (noise(u * 14, around * 6) - .5))
    return [p[0] + side[0] * r * Math.sin(a), p[1] + r * Math.cos(a), p[2] + side[2] * r * Math.sin(a)]
  }, { rows, columns, torn })
})
// #endregion

// A ring that stands upright around the middle.
export const hoop = asks('hoop', { radius: .5, thick: .06 }, ({ radius, thick }) =>
  tube(u => [radius * Math.sin(2 * Math.PI * u), radius * Math.cos(2 * Math.PI * u), 0], thick).sides(8).steps(40))

// #region rope
// A rope between two points. On a straight line, every point lies between the two ends. The rope hangs below that line,
// by sag in the middle and by less towards the ends.
export const rope = asks('rope', { sag: .1, thick: .02 }, (a, b, { sag, thick }) =>
  tube(u => a.map((v, k) => v + (b[k] - v) * u - (k === 1 ? sag * 4 * u * (1 - u) : 0)), thick).sides(6).steps(24))
// #endregion
