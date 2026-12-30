// The map of the large world, as somebody would draw it who has been everywhere: flat colors, ink, strokes in the shadow, and a small sign for whatever stands there.
// It works on a list of pixels and nothing else, so the same map can be made in a page, in a worker and in a test.
import { hold, lerp, luck, soft, wavy, TAU } from './earth.js'
import { evenly } from './atlas.js'

const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const INK = hex('#3b3040'), PAPER = hex('#f4e9d2'), SEA = hex('#9fc4bf'), DEEP = hex('#7fb0b2'), SHALLOW = hex('#c3dccb'), WAY = hex('#a5432f'), LIGHT = hex('#fffaf0')

// #region sheet
// How an island lies on its map. North is above, as in its plan (layout.js), so that one sees what a wind from the east does, and not an island that has been turned. On the island itself everything is measured from the shell, and most islands had to be turned for that (seated.js). So whoever draws on the map, or says in which direction something lies, asks here:
//   at([x, z])     where a point of the island lies on the sheet, from 0 to 1 to the right and down
//   from([u, v])   and the other way around
//   lies([x, z])   the same point, or the same direction, in meters to the east and to the south
//   turn           by how many degrees the island has been turned. Whoever looks to `a` on the island (0 is south, 90 east) looks to a - turn on the map
//   reach          half of the sheet, in meters
// The usual island lies as it is: its turn is 0.
const lying = new WeakMap()
export function sheetOf(world) {
  if (lying.has(world)) return lying.get(world); const { at: [mx, mz], reach: R, turn = 0 } = world.sheet ?? world.frame ?? { at: [0, 0], reach: world.reach }, c = turn ? Math.cos(turn / 360 * TAU) : 1, s = turn ? Math.sin(turn / 360 * TAU) : 0
  const lies = turn ? ([x, z]) => [x * c - z * s, z * c + x * s] : ([x, z]) => [x, z], stands = turn ? ([x, z]) => [x * c + z * s, z * c - x * s] : ([x, z]) => [x, z]
  const sheet = { middle: [mx, mz], reach: R, turn, lies, stands, at: p => { const [x, z] = lies(p); return [(x - mx + R) / 2 / R, (z - mz + R) / 2 / R] }, from: ([u, v]) => stands([u * 2 * R - R + mx, v * 2 * R - R + mz]) }; lying.set(world, sheet); return sheet
}
// #endregion

// #region pen
// A sheet of pixels, and a few things that a pen can do on it. Every edge is soft, because a pixel that is only half covered gets only half of the ink.
const sheet = (w, h) => {
  const px = new Uint8ClampedArray(w * h * 4)
  const dot = (x, y, c, a) => { if (a <= 0 || x < 0 || y < 0 || x >= w || y >= h) return; const q = 4 * (y * w + x), b = a > 1 ? 1 : a; px[q] += (c[0] - px[q]) * b; px[q + 1] += (c[1] - px[q + 1]) * b; px[q + 2] += (c[2] - px[q + 2]) * b }
  const disc = (x, y, r, c, a = 1) => { for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) dot(i, j, c, a * hold(r + .5 - Math.hypot(i + .5 - x, j + .5 - y))) }
  const line = (x0, y0, x1, y1, wide, c, a = 1) => { const r = wide / 2, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1e-6; for (let j = Math.floor(Math.min(y0, y1) - r - 1); j <= Math.max(y0, y1) + r + 1; j++) for (let i = Math.floor(Math.min(x0, x1) - r - 1); i <= Math.max(x0, x1) + r + 1; i++) { const t = hold(((i + .5 - x0) * dx + (j + .5 - y0) * dy) / l), d = Math.hypot(i + .5 - x0 - t * dx, j + .5 - y0 - t * dy); dot(i, j, c, a * hold(r + .5 - d)) } }
  const path = (points, wide, c, a = 1) => { for (let k = 1; k < points.length; k++) line(points[k - 1][0], points[k - 1][1], points[k][0], points[k][1], wide, c, a) }
  return { w, h, px, dot, disc, line, path }
}
// #endregion

// #region signs
// What a region puts on the map: a small drawing at x, y. s is the size of one meter in pixels, and r a number by chance. side: so many meters lie between two of them.
const SIGNS = {
  forest: { side: 8.5, share: .95, draw: (p, x, y, s, r) => { const z = s * (2.6 + 2.2 * r); p.disc(x + z * .35, y + z * .4, z, INK, .5); p.disc(x, y, z, hex('#24483c')); p.disc(x - z * .12, y - z * .15, z * .72, hex('#3d7050')); p.disc(x - z * .3, y - z * .38, z * .3, hex('#6b9a5c'), .9) } },
  fen: { side: 6.5, share: .5, wet: true, draw: (p, x, y, s, r) => { for (let k = -1; k <= 1; k++) p.line(x + k * s * .9, y, x + k * s * 1.5, y - s * (2.2 + r), Math.max(.7, s * .3), hex('#37594a')) } },
  landing: { side: 10, share: .35, draw: (p, x, y, s, r) => { for (let k = -1; k <= 1; k++) p.line(x + k * s * .7, y, x + k * s * 1.7 + s * .7, y - s * 1.6, Math.max(.6, s * .25), hex('#a68d5b')) } },
  terraces: { side: 11, share: .3, draw: (p, x, y, s, r) => { const z = s * (1.6 + 2 * r * r); p.line(x, y, x, y - z, Math.max(.8, s * .4), hex('#b0747a')); p.disc(x + z * .15, y - z * .9, z * .8, INK, .35); p.disc(x, y - z, z * .8, hex('#d9707e')); p.disc(x - z * .2, y - z * 1.2, z * .3, hex('#ffd9d2')) } },
  yard: { side: 12, share: .42, draw: (p, x, y, s, r) => { const z = s * (1.3 + 1.6 * r); if (r < .5) { p.disc(x, y, z, hex('#6e4a2a')); p.disc(x, y, z * .5, hex('#d9a35c')) } else { p.line(x - z, y + z * .6, x + z, y - z * .6, z * .6, hex('#6e4a2a')); p.disc(x - z * .4, y - z * .4, z * .55, hex('#6f8a4a')) } } },
  moor: { side: 8, share: .55, draw: (p, x, y, s, r) => { p.line(x - s * 1.6, y, x + s * 1.6, y - s * .5, Math.max(.6, s * .22), hex('#7d8573'), .9); p.line(x, y + s * .9, x + s * 1.9, y + s * .5, Math.max(.6, s * .2), hex('#7d8573'), .7) } },
  sands: { side: 9.5, share: .5, draw: (p, x, y, s, r) => { let q = null; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI, e = [x - Math.cos(a) * s * (2.4 + r), y - Math.sin(a) * s * 1.1]; if (q) p.line(...q, ...e, Math.max(.6, s * .24), hex('#b06a45'), .85); q = e } } },
  whorl: { side: 7, share: .3, draw: (p, x, y, s, r) => p.disc(x, y, s * (.7 + r), hex('#7f9a72'), .8) },
  throat: { side: 9, share: .35, draw: (p, x, y, s, r) => { p.line(x - s * 1.3, y + s * .6, x, y - s * 1.2, Math.max(.7, s * .28), hex('#6d6280')); p.line(x, y - s * 1.2, x + s * 1.3, y + s * .6, Math.max(.7, s * .28), hex('#6d6280')) } },
  hollow: { side: 5, share: .7, draw: (p, x, y, s, r) => { const a = r * TAU; p.line(x, y, x + Math.cos(a) * s * 3, y + Math.sin(a) * s * 3, Math.max(.8, s * .5), hex('#3c4a4a'), .9) } },
}
// A region that somebody has written (region.js): crowns where it is a wood, and strokes in the grass where it is open, in its own colors.
const signOf = ({ paint, kind }) => { if (!paint || !kind) return null; const [a, b] = paint.map(hex), dark = a.map(v => v * .55), z = r => 1.8 + 1.8 * r; return kind === 'wood' ? { side: 9, share: .8, draw: (p, x, y, s, r) => { const w = s * z(r); p.disc(x + w * .3, y + w * .35, w, INK, .45); p.disc(x, y, w, dark); p.disc(x - w * .2, y - w * .25, w * .6, b) } } : { side: 9, share: .4, draw: (p, x, y, s, r) => { for (let k = -1; k <= 1; k++) p.line(x + k * s * .8, y, x + k * s * (1.2 + r), y - s * (1.4 + r), Math.max(.6, s * .24), dark) } } }
// #endregion

// #region drawn
// The whole map. quick: only what can be done while somebody drags, on a sheet with few pixels.
export function drawnMap(world, { width = 900, height = width, quick = false, known = null } = {}) {
  const { sketch, options } = world, { at: [tx, tz] } = world.frame ?? { at: [0, 0] }, { middle: [ox, oz], reach, turn, lies, stands } = sheetOf(world), whorl = sketch.whorl ?? 6, most = sketch.height.reach - 2, { places, height: H, first: F, rock } = sketch, water = options.water, side = Math.min(width, height), s = side / (2 * reach), p = sheet(width, height), px = p.px
  // X and Z are meters on the map, and whoever wants to know what is there turns them.
  const X = i => (i + .5 - width / 2) / s + ox, Z = j => (j + .5 - height / 2) / s + oz, at = (x, z) => { const [a, b] = turn ? lies([x, z]) : [x, z]; return [(a - ox) * s + width / 2, (b - oz) * s + height / 2] }, paints = places.map(q => q.paint.map(hex)), tall = new Float32Array(width * height), who = new Uint8Array(width * height)
  for (let j = 0, q = 0; j < height; j++) for (let i = 0; i < width; i++, q++) {
    const [x, z] = turn ? stands([X(i), Z(j)]) : [X(i), Z(j)], inside = Math.abs(x - tx) < most && Math.abs(z - tz) < most, y = x * x + z * z < 3400 ? sketch.shell(x, z) : null
    if (y !== null) { tall[q] = y - water; who[q] = whorl } else { const a = hold(x, tx - most + 1, tx + most - 1), b = hold(z, tz - most + 1, tz + most - 1); tall[q] = H.at(a, b) - water - .12 * (Math.abs(x - a) + Math.abs(z - b));          // beyond the table the sea goes on
       who[q] = inside ? F.near(x + 2.4 * wavy(x, z, 5, 3), z + 2.4 * wavy(x, z, 5, 4)) : 0 }
  }
  const line = quick ? 1 : 1.35, hatch = Math.max(3, Math.round(side / 210)), step = 5
  for (let j = 0, q = 0; j < height; j++) for (let i = 0; i < width; i++, q++) {
    const y = tall[q], e = i < width - 1 ? tall[q + 1] : y, d = j < height - 1 ? tall[q + width] : y, w = i ? tall[q - 1] : y, n = j ? tall[q - width] : y, gx = (e - w) * s / 2, gz = (d - n) * s / 2, slope = Math.sqrt(gx * gx + gz * gz), x = X(i), z = Z(j); let c
    if (y < 0) {
      // Water: paler where it is shallow, with lines along the shore, as if the water had left them there.
      c = blend(SHALLOW, SEA, soft(0, 1.2, -y)); c = blend(c, DEEP, soft(1.5, 6, -y)); const edge = Math.max(slope, .02) / s
      for (const [deep, much] of [[.35, .5], [1, .36], [1.9, .24], [3.1, .16]]) c = blend(c, INK, much * soft(1.1, .3, Math.abs(y + deep) / edge))
      if (y < -4) c = blend(c, LIGHT, .16 * soft(.62, .7, wavy(x * .35, z * 2.2, 9, 5)))
    } else {
      const [base, high] = paints[who[q]], light = (-.62 * gx - .62 * gz + .5) / Math.sqrt(1 + slope * slope), grain = wavy(x, z, 7, 2) * .06
      c = blend(base, high, soft(.42, .8, light + grain)); const dark = soft(.4, .05, light + grain), steep = soft(.9, 1.9, slope)
      c = blend(c, INK, .2 * dark + .22 * steep)
      if (!quick) { // strokes in the shadow, and shorter ones down the cliffs
        const a = (i + j) % hatch, b = (i - j + 4096) % hatch; if (dark > .35 && a < 1) c = blend(c, INK, .42 * dark); if (steep > .5 && b < 1) c = blend(c, INK, .4 * steep)
      }
      const k = Math.floor(y / step); if (slope < 1.1 && (k !== Math.floor(e / step) || k !== Math.floor(d / step))) c = blend(c, INK, .26)
    }
    // The pen goes along the shore, and more softly along the borders.
    if (y >= 0 !== e >= 0 || y >= 0 !== d >= 0) c = blend(c, INK, .85); else if (y > 0 && !quick && (who[q] !== who[Math.min(q + 1, tall.length - 1)] || who[q] !== who[Math.min(q + width, tall.length - 1)]) && (i + j) % 6 < 3) c = blend(c, INK, .3)
    const o = 4 * q; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255
  }
  // Running water.
  for (const { points, wide } of world.flows.streams) { const list = points.map(([x, , z]) => at(x, z)); p.path(list, Math.max(1.6, wide * s * .8) + line, INK, .5); p.path(list, Math.max(1.4, wide * s * .8), hex('#d3ebe4')) }
  // Signs, row by row from the back to the front.
  const signs = [], end = Math.min(216, most)
  if (!quick) for (const [i, place] of places.entries()) {
    const sign = SIGNS[place.name ?? place.key] ?? signOf(place); if (!sign) continue; const most = place.radius + 34, [mx, mz] = place.middle
    for (let b = Math.floor((mz - most) / sign.side); b * sign.side < mz + most; b++) for (let a = Math.floor((mx - most) / sign.side); a * sign.side < mx + most; a++) {
      if (luck(a, b, 11 + i) > sign.share * hold(.35 + .65 * options.growth)) continue
      const x = (a + .15 + .7 * luck(a, b, 12 + i)) * sign.side, z = (b + .15 + .7 * luck(a, b, 13 + i)) * sign.side; if (Math.abs(x - tx) > end || Math.abs(z - tz) > end || F.near(x, z) !== i) continue
      const y = H.at(x, z) - water, g = Math.hypot(H.at(x + 2, z) - H.at(x - 2, z), H.at(x, z + 2) - H.at(x, z - 2)) / 4; if (y < (sign.wet ? -.35 : .35) || g > 1.1 || i === whorl && x * x + z * z > 2300) continue
      if (world.trails.ring.some((q, k) => k % 4 === 0 && Math.hypot(q.x - x, q.z - z) < 4)) continue
      const [u, v] = at(x, z), r = luck(a, b, 14 + i); if (turn) signs.push([v, sign, u, r]); else sign.draw(p, u, v, s, r)
    }
  }
  for (const [v, sign, u, r] of signs.sort((a, b) => a[0] - b[0])) sign.draw(p, u, v, s, r)
  // The ways, as somebody has walked them.
  // Everybody sees the trodden ones. The others are drawn when somebody has walked them (known: their keys).
  for (const { points, kind, key, ring } of world.trails.all) {
    if (kind !== 'trodden' && kind !== 'ride' && !known?.includes(key)) continue
    const list = points.map(q => at(q.x, q.z)), w = Math.max(1.3, side / 520) * (ring ? 1 : kind === 'trodden' ? .8 : .55)
    p.path(list, w + 1.8, LIGHT, .75)
    for (let k = 1; k < list.length; k++) { const how = points[k].how; if (how === 'stair') { if (k % 2) { const [ax, ay] = list[k - 1], [bx, by] = list[k], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * w * 1.5, ny = (bx - ax) / l * w * 1.5; p.line(ax - nx, ay - ny, ax + nx, ay + ny, Math.max(1, w * .75), WAY) } } else if (how === 'boards' || how === 'bridge' || how === 'pipe' ? true : k % 5 < 3) p.line(...list[k - 1], ...list[k], w, how === 'pipe' ? INK : WAY) }
  }
  if (!quick) frame(p, side)
  return p
}
// #endregion

// The edge of the paper, and a rose that shows where north is.
function frame(p, side) {
  const { w, h } = p, m = Math.max(3, side / 90)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.min(i, j, w - 1 - i, h - 1 - j) + m * .5 * wavy(i, j, m * 5, 8); if (d < m * 1.6) p.dot(i, j, PAPER, soft(m * 1.6, m * 1.1, d)) }
  const x = w - side * .085, y = side * .095, r = side * .042
  p.disc(x, y, r * 1.08, PAPER, .8); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, l = k % 2 ? r * .55 : r, c = Math.sin(a), d = -Math.cos(a); for (let e = 0; e < 7; e++) { const t = (e / 7 - .5) * .42 * (k % 2 ? .8 : 1); p.line(x + Math.sin(a + t * 1.6) * r * .2, y - Math.cos(a + t * 1.6) * r * .2, x + c * l, y + d * l, 1, k === 0 ? WAY : e < 4 ? INK : blend(INK, PAPER, .55), .8) } }
  p.disc(x, y, r * .13, PAPER)
}

// #region map
// The map on a canvas. names: with false, nothing is written on it, because the page puts its own words there.
export function mapOn(canvas, world, { quick = false, names = true, known = null } = {}) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, least = Math.min(W, H), small = quick ? Math.min(1, 330 / least) : 1, made = drawnMap(world, { width: Math.round(W * small), height: Math.round(H * small), quick, known })
  if (small === 1) c.putImageData(new ImageData(made.px, made.w, made.h), 0, 0)
  else { const own = canvas.ownerDocument?.createElement('canvas') ?? new OffscreenCanvas(made.w, made.h); own.width = made.w; own.height = made.h; own.getContext('2d').putImageData(new ImageData(made.px, made.w, made.h), 0, 0); c.imageSmoothingEnabled = true; c.drawImage(own, 0, 0, W, H) }
  if (!names) return
  const { reach, middle: [ox, oz], lies } = sheetOf(world), s = least / (2 * reach), write = (text, x, z, size, style = '', below = 0) => { const [a, b] = lies([x, z]), X = (a - ox) * s + W / 2, Y = (b + below - oz) * s + H / 2; c.font = `${style} ${Math.round(size * least)}px Georgia, 'Iowan Old Style', serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * least * .3; c.strokeStyle = 'rgba(244,233,210,.85)'; c.strokeText(text, X, Y); c.fillStyle = '#3b3040'; c.fillText(text, X, Y) }
  for (const r of world.regions) write(r.title, ...r.at, .021, 'italic', r.key === 'whorl' ? 64 : 0)
  for (const w of world.wonders ?? []) write(w.title, ...w.at, .0125, '', 13)
}
// #endregion
