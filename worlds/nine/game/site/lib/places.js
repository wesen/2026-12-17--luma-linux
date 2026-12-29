// Places worth the journey. A landmark is a part with a name. It also knows how much ground it needs, how slowly it changes,
// and what lives in it. The rest of this file looks at landmarks from outside: as a black shape, over the land, and in a picture.
import { shape, Sheet } from './shapes.js'
import { api, part, asks, live, one, arrangement, compose, multiply, identity, field, reader, compile, ease, mix, clamp, fail, kindOf, stateOf, tileOf, random, noise } from './core.js'
import { Held } from './held.js'

const TURN = Math.PI / 180
const spotOf = (who, at) => { if (!Array.isArray(at) || at.length < 2 || !at.slice(0, 2).every(Number.isFinite)) fail('E149', `${who} takes a point as [x, z]`, 'For example [12, -5].'); return at }
const length = (who, name, value, least = 0) => { if (typeof value !== 'number' || !(value >= least)) fail('E221', `${who} needs ${name} as a number of meters, not ${typeof value === 'number' ? value : `a ${kindOf(value)}`}`, 'For example 14.'); return value }

// ---------------------------------------------------------------- ways to repeat one thing

// #region nave
// Pairs along an axis: two rows that face each other. The first pair stands at the entrance, towards us, and the last one farthest away.
// wide is the distance between the rows, and gap the way from one pair to the next. narrow makes the last pair smaller and closer, by this share.
// In a lambda, i is the number of the pair, k runs from 0 at the entrance to 1 at the end, and hand is 1 on the right and -1 on the left.
export const nave = asks('nave', { wide: 8, gap: 4, narrow: 0 }, (n, { wide, gap, narrow }) =>
  arrangement('nave', () => Array.from({ length: 2 * n }, (_, q) => {
    const i = q >> 1, hand = q % 2 ? -1 : 1, k = n > 1 ? i / (n - 1) : 0, size = 1 - narrow * k
    const x = hand * size * wide / 2, z = ((n - 1) / 2 - i) * gap
    // Both rows look at the middle. A pair draws the same random numbers, so it stays a pair.
    return { m: compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], -90 * hand, 0, 0, 0, 0, size), ground: true, i, n, hand, alike: i }
  })))
// #endregion

// #region stair
// Spots that wind upwards around the middle, each facing outwards. rise is the height of the last one, turns how often they go around,
// and narrow the share by which the circle becomes smaller on the way. With a rise of 0 the spots stay on the ground.
export const stair = asks('stair', { radius: 4, rise: 6, turns: 2, from: 0, narrow: 0 }, (n, { radius, rise, turns, from, narrow }) =>
  arrangement('stair', () => Array.from({ length: n }, (_, i) => {
    const k = n > 1 ? i / (n - 1) : 0, a = from + 360 * turns * k, r = radius * (1 - narrow * k)
    return { m: compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, r * Math.sin(a * TURN), rise * k, r * Math.cos(a * TURN), 1], a, 0, 0, 0, 0, 1), ground: !rise }
  })))
// #endregion

// ---------------------------------------------------------------- the landmark

const roomy = asks('room', { soft: 8, raise: 0 }, (radius, { soft, raise }) => ({ radius: length('.room()', 'a radius', radius), soft: length('.room()', 'soft', soft), raise }))
const timed = asks('clock', { minutes: 9, at: 0 }, how => how)
// Guests exist only while somebody is near. In a tile that is far away, their spots are left out. And they sit on their own landmark, also if something else in the world has the same name as one of its parts.
const nearby = where => arrangement.from({ ...stateOf(where), frames: c => (tileOf(c)?.zone ?? 0) > 0 ? [] : stateOf(where).frames(atHome(c)) })
const atHome = c => Object.create(c, { find: { value: (...asked) => { const all = c.find(...asked), own = all.filter(n => n.path.startsWith(c.path + '/')); return own.length ? own : all } } })

// #region landmark
export const landmark = api('landmark', {
  as: 'part',
  start: title => {
    if (typeof title !== 'string' || !title.trim()) fail('E220', 'landmark() takes a name', "For example landmark('The Long Note').")
    return { ...stateOf(part(title)), alias: 'landmark', space: roomy(12), clock: timed() }
  },
  methods: {
    ...part.methods,
    room: (s, radius, how) => ({ space: roomy(radius, how) }),
    clock: (s, how) => ({ clock: timed(how) }),
    guests: (s, child, where = one(), configure) => ({ emits: [...s.emits, { child, where: nearby(where), configure, guest: true }] }),
  },
  gives: {
    ...part.gives,
    title: s => s.name, space: s => s.space, minutes: s => s.clock.minutes,
    high: s => sizeOf(s).high, wide: s => sizeOf(s).wide,
    silhouette: s => how => silhouette(part.from(s), how),
  },
  docs: {
    $: 'A part with a name, that people walk to. Everything that a part can do works here too',
    room: 'The ground that belongs to it: a radius, and { soft, raise }. soft is how wide the edge is, and raise how much higher or lower the ground becomes, in meters. makeRoom() reads this',
    clock: 'How slowly it changes: { minutes, at }. minutes is the time from closed to open and back, and at says where in this time it begins, from 0 to 1. slowly() reads this',
    guests: 'Like .emit(), for small things that nobody sees from afar. In an endless land they exist only while somebody is near',
    title: 'The name', space: 'The radius of its ground, its soft edge, and by how much it is raised', minutes: 'How long one round of its clock takes', high: 'How high it is, in meters, without its guests', wide: 'How wide it is, in meters, without its guests', silhouette: 'Its black shape: { cells, turn }',
  },
})
// #endregion

// #region slowly
// A setting with two values, closed and open. In one round of the landmark's clock it goes from the first to the second and back.
// hour runs from 0 to 1 in this time. late moves a copy back, by a share of the round: with 0.25 and 8 minutes, it follows two minutes later.
export const slowly = asks('slowly', { late: 0 }, (closed, open, { late }) => live(c => {
  if (!c.clock) fail('E222', `part('${c.name}') uses slowly(), but it is not in a landmark`, "Emit it from landmark('…'). The clock belongs to the landmark.")
  const read = value => typeof value === 'function' ? value(c) : value
  return between(read(closed), read(open), opening(c.hour - read(late)))
}))
// How far open is it at this hour? 0 is closed, 1 is open. The movement begins and ends softly.
export const opening = hour => 0.5 - 0.5 * Math.cos(2 * Math.PI * hour)
const between = (a, b, share) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], share)) : mix(a, b, share)
// #endregion

// ---------------------------------------------------------------- the ground that belongs to it

// #region room
// Which room is the nearest one to a point, and how far away is its middle? where is a point, or a set of sites (chapter 3).
// With sites there are many rooms. who can then be a lambda that receives the column i and the row j of a site, and says what stands there.
const roomAt = (asker, who, where, soft = null) => {
  const spaceOf = (who, given) => { const s = spaceFrom(who, given); return soft === null ? s : { ...s, soft: length(who, 'soft', soft) } }
  if (kindOf(where) !== 'sites') {
    const [x, z, turn = 0] = spotOf(asker, where), space = spaceOf(asker, who)
    return (X, Z) => ({ x, z, turn, far: Math.hypot(X - x, Z - z), space })
  }
  const spaces = new Map(), spaceAt = site => { if (!spaces.has(site.id)) spaces.set(site.id, spaceOf(asker, typeof who === 'function' ? who(site) : who)); return spaces.get(site.id) }
  return (X, Z) => { const site = where.closest([X, Z]); return site && { ...site, space: spaceAt(site) } }
}
// 1 inside the radius and 0 beyond the soft edge. In between it falls from 1 to 0, slowly at first, then faster, and slowly again.
const shareOf = ({ far, space: { radius, soft } }) => soft ? 1 - ease(radius, radius + soft, far) : +(far <= radius)

export const roomOf = (who, where) => { const room = roomAt('roomOf()', who, where); return field(({ at: { x, z } }) => { const r = room(x, z); return r ? shareOf(r) : 0 }) }

// Land that has made room. Every point is a mixture of two heights: that of the old land, and that in the middle of the room, plus raise.
// raise is a number, or a lambda. It receives far, the distance to the middle, and turn, the direction in degrees. 0 is where the entrance is.
// Steep land needs wide edges. With soft, all rooms get an edge of this width, whatever the landmarks say.
export const makeRoom = asks('makeRoom', { soft: null }, (land, who, where, { soft }) => {
  const f = reader(land), room = roomAt('makeRoom()', who, where, soft)
  return field(({ at: { x, z } }) => {
    const r = room(x, z), share = r ? shareOf(r) : 0
    if (!share) return f(x, z)
    const { raise } = r.space, turn = ((Math.atan2(x - r.x, z - r.z) / TURN - r.turn) % 360 + 360) % 360
    return mix(f(x, z), f(r.x, r.z) + (typeof raise === 'function' ? raise({ far: r.far, turn }) : raise), share)
  })
})
// #endregion
const spaceFrom = (who, given) => given?.space ?? (kindOf(given) === 'object' && 'radius' in given ? roomy(given.radius, Object.fromEntries(Object.entries(given).filter(([k]) => k !== 'radius'))) : fail('E223', `${who} takes a landmark, or { radius, soft, level }, not a ${kindOf(given)}`, "Write landmark('…').room(14)."))

// ---------------------------------------------------------------- how it looks from outside

// The triangles of a part, without the guests of a landmark, as rows of nine numbers: three corners, each with x, y and z.
const measured = new Held(10, new WeakMap()), trianglesOf = made => measured.get(stateOf(made), () => measure(stateOf(made)))
function measure(s) {
  const body = part.from({ ...s, emits: s.emits.filter(e => !e.guest) }), found = []; let size = 0, q = 0
  compile(body, {}).each(n => { if (n.shape && n.paint.marks !== 'beam') { const mesh = n.shape.mesh(); found.push([n.matrix, mesh]); size += 3 * mesh.index.length } })
  const all = new Float32Array(size)
  for (const [m, { position: p, index }] of found) for (const i of index) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]
    for (let r = 0; r < 3; r++) all[q++] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]
  }
  return all
}
const boxOf = (t, turn = 0) => {
  const c = Math.cos(turn * TURN), s = Math.sin(turn * TURN), box = [Infinity, 0, -Infinity, 0]           // left, foot, right, top. What is below the ground does not count
  for (let i = 0; i < t.length; i += 3) { const x = t[i] * c - t[i + 2] * s, y = t[i + 1]; if (y < 0) continue; if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (y > box[3]) box[3] = y }
  return box
}
const sizes = new WeakMap()
const sizeOf = s => { if (!sizes.has(s)) { const [a, , b, high] = boxOf(trianglesOf(part.from(s))); sizes.set(s, { high, wide: b - a }) } return sizes.get(s) }

// #region silhouette
// The black shape of a part, seen from far away: a square of cells, each black or white. The shape stands on the lowest row and fills the square.
// Every cell is asked at 4 by 4 points. It is black if at least three of eight points are covered, so whatever is much thinner than a cell is lost.
export const silhouette = asks('silhouette', { cells: 24, turn: 0 }, (made, { cells, turn }) => {
  if (Array.isArray(made)) return shadow(made)                       // drawn by hand, as rows of '#' and '.'
  const t = trianglesOf(made), [left, , right, top] = boxOf(t, turn), N = cells * 4, scale = N / Math.max(right - left, top), shift = N / 2 - scale * (left + right) / 2
  const c = Math.cos(turn * TURN), s = Math.sin(turn * TURN), fine = new Uint8Array(N * N)
  const x = i => shift + scale * (t[i] * c - t[i + 2] * s), y = i => N - scale * t[i + 1]
  for (let i = 0; i < t.length; i += 9) cover(fine, N, x(i), y(i), x(i + 3), y(i + 3), x(i + 6), y(i + 6))
  const rows = Array.from({ length: cells }, (_, j) => Array.from({ length: cells }, (_, i) => { let sum = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) sum += fine[(4 * j + b) * N + 4 * i + a]; return sum >= 6 ? '#' : '.' }).join(''))
  return shadow(rows)
})
// #endregion
// Mark every point of the grid that lies in a triangle.
function cover(grid, N, x0, y0, x1, y1, x2, y2) {
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
  if (Math.abs(area) < 1e-9) return
  const a = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), b = Math.min(N - 1, Math.floor(Math.max(x0, x1, x2) - .5)), c = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), d = Math.min(N - 1, Math.floor(Math.max(y0, y1, y2) - .5))
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
    const px = i + .5, py = j + .5, u = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / area, v = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / area
    if (u >= 0 && v >= 0 && u + v <= 1) grid[j * N + i] = 1
  }
}

// #region unlike
// A black shape as a value. rows is a list of texts, '#' for black and '.' for white, the highest row first.
const shadow = api('silhouette', {
  start: rows => {
    if (!Array.isArray(rows) || !rows.every(r => typeof r === 'string' && r.length === rows.length)) fail('E224', 'silhouette() takes a part, or a square of rows', "For example silhouette(['.#.', '###', '#.#']).")
    return { rows }
  },
  methods: { mirror: s => ({ rows: s.rows.map(r => [...r].reverse().join('')) }) },
  gives: {
    rows: s => s.rows, cells: s => s.rows.length, black: s => count(s.rows, q => q === '#'),
    at: s => (i, j) => s.rows[j]?.[i] === '#', body: s => how => bodyOf(s.rows, how),
    // How different are two shapes? The cells that only one of them fills, divided by the cells that at least one of them fills.
    unlike: s => other => {
      const b = stateOf(other)?.rows
      if (b?.length !== s.rows.length) fail('E225', '.unlike() takes a silhouette with as many cells', 'Make both with the same { cells }.')
      let either = 0, only = 0
      s.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const p = r[i] === '#', q = b[j][i] === '#'; if (p || q) either++; if (p !== q) only++ } })
      return either ? only / either : 0
    },
  },
  docs: { $: 'A black shape in a square of cells', mirror: 'The same shape in a mirror', rows: "The rows as texts, '#' for black", cells: 'How many cells there are along each side', black: 'How many cells are black', at: 'Is the cell in column i and row j black?', body: 'A solid shape that has this silhouette, to be used in .shape(): { high, deep } in meters', unlike: 'How different another shape is, from 0 for the same to 1 for nothing in common' },
})
// #endregion
// #region body
// A solid thing that has this black shape. Between the middles of two squares, black goes over into white bit by bit. The thing is where it is more than half black.
// Its edge is thin, and four squares further in it is as thick as deep. The lowest row goes on into the ground.
const bodyOf = asks('body', { high: 20, deep: 4 }, (rows, { high, deep }) => shape('body', o => {
  const n = rows.length, side = high / n, fine = Math.max(1, Math.round(4 * Math.sqrt(o.share ?? 1))), M = (n + 2) * fine + 1
  const black = (i, j) => +(rows[Math.min(j, n - 1)]?.[i] === '#')
  const value = (x, y) => { const i = Math.floor(x - .5), j = Math.floor(y - .5), u = x - .5 - i, v = y - .5 - j; return mix(mix(black(i, j), black(i + 1, j), u), mix(black(i, j + 1), black(i + 1, j + 1), u), v) }
  // How far is it to the nearest white square, up to four squares?
  const inside = (x, y) => { let far = 4; for (let j = Math.floor(y) - 4; j <= y + 4; j++) for (let i = Math.floor(x) - 4; i <= x + 4; i++) if (!black(i, j)) far = Math.min(far, Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1))); return far }
  const s = new Sheet(), at = k => ({ x: (k % M) / fine - 1, y: Math.floor(k / M) / fine - 1 }), v = Array.from({ length: M * M }, (_, k) => value(at(k).x, at(k).y))
  const known = new Map(), vertex = (key, x, y, z) => { if (!known.has(key)) known.set(key, s.vertex([(x - n / 2) * side, (n - y) * side, z], 1 - y / n, x / n)); return known.get(key) }
  const thick = (x, y, v) => deep / 2 * Math.sqrt(clamp(4 * v - 2) * clamp(inside(x, y) / 4)) * (.8 + .4 * noise(x * .4, y * .4))
  const corner = (k, hand) => { const { x, y } = at(k); return vertex(`${k}/${hand}`, x, y, hand * thick(x, y, v[k])) }
  const edge = (p, q) => { const [a, b] = p < q ? [p, q] : [q, p], u = (.5 - v[a]) / (v[b] - v[a]), A = at(a), B = at(b); return vertex(`${a}-${b}`, mix(A.x, B.x, u), mix(A.y, B.y, u), 0) }
  // Cut the part off each triangle that is more white than black, and join what is left, in front and behind.
  const put = (...ks) => { for (const hand of [1, -1]) { const ring = ks.flatMap((k, i) => { const l = ks[(i + 1) % 3]; return [...v[k] > .5 ? [corner(k, hand)] : [], ...(v[k] > .5) !== (v[l] > .5) ? [edge(k, l)] : []] }); for (let i = 1; i < ring.length - 1; i++) s.index.push(ring[0], ...hand > 0 ? [ring[i], ring[i + 1]] : [ring[i + 1], ring[i]]) } }
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i; put(a, a + M, a + 1); put(a + 1, a + M, a + M + 1) }
  return s
}, undefined, { rows, high, deep }, 'body'))
// #endregion
const count = (rows, test) => rows.reduce((n, r) => n + [...r].filter(test).length, 0)

// ---------------------------------------------------------------- what can be seen from where

const seeing = { high: 20, eye: 1.6, step: 2 }
// #region sight
// How much of a thing that is this high can be seen from here, from 0 for nothing to 1 for all of it?
// Walk from the eye towards it, and keep the steepest slope that the land reaches on the way. Everything below this line is hidden.
export function share(f, [x, z], [X, Z], { high, eye, step }) {
  const far = Math.hypot(X - x, Z - z), from = f(x, z) + eye, foot = f(X, Z)
  let steepest = -Infinity
  for (let d = step; d < far; d += step) {
    const k = d / far, ground = f(mix(x, X, k), mix(z, Z, k))
    steepest = Math.max(steepest, (ground - from) / d)
  }
  if (far < step) return 1                               // whoever stands in it sees it
  const line = from + steepest * far                     // as high as the line of sight is when it arrives
  return clamp((foot + high - line) / high)
}
// The same for every point of the land, as a field. at is where the thing stands. With a set of sites (chapter 3), the nearest one counts.
export const sight = asks('sight', seeing, (land, at, how) => {
  const f = reader(land), many = kindOf(at) === 'sites', to = many ? null : spotOf('sight()', at)
  return field(({ at: { x, z } }) => { const [p] = many ? at.near([x, z]) : [{ x: to[0], z: to[1] }]; return p ? share(f, [x, z], [p.x, p.z], how) : 0 })
})
// The other way around: from how many of these points could it be seen, if it stood here? From 0 for none to 1 for all.
// The points are a list, such as a road, or a distance. A distance means twelve points on a circle around it.
export const seenFrom = asks('seenFrom', seeing, (land, eyes, how) => {
  const f = reader(land), circle = (r, x, z) => Array.from({ length: 12 }, (_, i) => [x + r * Math.sin(i * Math.PI / 6), z + r * Math.cos(i * Math.PI / 6)])
  if (typeof eyes !== 'number') { if (!Array.isArray(eyes) || !eyes.length) fail('E226', 'seenFrom() takes a list of points, or a distance', 'For example the list that route() returns, or 200.'); eyes.forEach(p => spotOf('seenFrom()', p)) }
  return field(({ at: { x, z } }) => {
    const from = typeof eyes === 'number' ? circle(eyes, x, z) : eyes
    return from.filter(p => share(f, p, [x, z], how) > .25).length / from.length          // a quarter of it is enough to be noticed
  })
})
// #endregion

// ---------------------------------------------------------------- the first look

// A spot for somebody of 1.2 meters in this picture: about an eighth of it high, beside its middle, and neither hidden by the ground nor cut off below.
// shift is how far to the right they stand, as a share of their distance.
function standIn(f, from, look, lens, shift) {
  const turn = Math.atan2(look[0] - from[0], look[2] - from[2]), up = Math.atan2(look[1] - from[1], Math.hypot(look[0] - from[0], look[2] - from[2])), usual = 4.8 / Math.tan(lens / 2 * TURN)
  const spots = [1, 1.15, 0.87, 1.3, 0.75, 1.5, 1.75, 2, 2.4].flatMap(k => [1, 0.6, 1.3, 0.3].map(j => {
    const far = k * usual, x = from[0] + far * Math.sin(turn) - j * shift * far * Math.cos(turn), z = from[2] + far * Math.cos(turn) + j * shift * far * Math.sin(turn), foot = f(x, z)
    const low = (Math.atan2(foot - from[1], far) - up) / TURN / (lens / 2), clear = share(f, [from[0], from[2]], [x, z], { high: 1.2, eye: from[1] - f(from[0], from[2]), step: 0.4 })
    return { x, z, good: clear > 0.95 && low > -0.88, much: clear + Math.min(0, low + 0.88) }
  }))
  const at = spots.find(q => q.good) ?? spots.reduce((a, b) => b.much > a.much ? b : a)
  return [at.x, at.z, turn / TURN]
}

const usual = ({ seen, free, tall, side, broad, front }) => seen * free * (Math.max(0, 1 - Math.abs(tall - 0.65) / 0.65) + side + broad + front) / 4
const view = { land: 0, trees: [], sun: [-66, 34], lens: 50, eye: 1.7, score: usual }
const slopeOf = lens => Math.tan(lens / 2 * TURN)
// How many cells are black from each of twelve directions? A wheel is a thin line from the side.
const twelve = new WeakMap()
// Trees are circles, [x, z, radius]. Look at sixteen points along the width of the landmark. How many of them does no tree cover?
const freeOf = (trees, x, z, X, Z, wide) => {
  if (!trees.length) return 1
  const far = Math.hypot(X - x, Z - z), sixteen = Array.from({ length: 16 }, (_, i) => { const w = ((i + 0.5) / 16 - 0.5) * wide; return [X - x + w * (Z - z) / far, Z - z - w * (X - x) / far] })
  return sixteen.filter(([a, b]) => trees.every(([p, q, r]) => { const k = clamp(((p - x) * a + (q - z) * b) / (a * a + b * b)); return Math.hypot(x + k * a - p, z + k * b - q) > r })).length / 16
}
const sidesOf = made => { const s = stateOf(made); if (!twelve.has(s)) twelve.set(s, Array.from({ length: 12 }, (_, q) => silhouette(made, { cells: 16, turn: 30 * q }).black)); return twelve.get(s) }

// #region look
// What does the picture look like that somebody at x, z has of a landmark? Seven numbers, and a score that is made of them.
// Its entrance looks along the third number of where. trees is a list of circles that stand in the way, as [x, z, radius].
export const lookFrom = asks('lookFrom', view, (made, where, [x, z], { land, trees, sun, lens, eye, score }) => {
  const [X, Z, turned = 0] = spotOf('lookFrom()', where), f = reader(land), { high } = made, black = sidesOf(made)
  const away = Math.hypot(x - X, z - Z), turn = Math.atan2(x - X, z - Z) / TURN              // how far away we stand, and in which direction
  const what = {
    seen: share(f, [x, z], [X, Z], { high, eye, step: 1 }),                       // how much of its height no hill hides
    free: freeOf(trees, x, z, X, Z, made.wide),                                   // how much of its width no tree hides
    tall: high / (2 * away * slopeOf(lens)),                                      // its height as a share of the height of the picture
    side: Math.abs(Math.sin((turn + sun[0]) * TURN)),                             // 1 if the light comes from the side
    against: Math.cos((turn + sun[0]) * TURN),                                    // 1 if we look into the light, -1 if it comes from behind us
    broad: black[((Math.round((turn - turned) / 30) % 12) + 12) % 12] / Math.max(...black),      // how much of its shape this side shows
    front: Math.max(0, Math.cos((turn - turned) * TURN)),                         // 1 if we look straight into the entrance
  }
  return { x, z, turn, away, ...what, score: score(what) }
})

// From where should somebody see it first? Try many spots around it, and keep the one with the highest score.
// near and far say how far away the spots are, counted in sizes of the landmark.
export const firstLook = asks('firstLook', { ...view, tries: 200, near: 1.1, far: 2.4 }, (made, where, { tries, near, far, ...how }) => {
  const [X, Z] = spotOf('firstLook()', where), size = Math.max(made.high, made.wide)
  const all = Array.from({ length: tries }, (_, i) => {
    const rng = random('where' + i), turn = rng(360) * TURN, away = size * rng(near, far)
    return lookFrom(made, where, [X + away * Math.sin(turn), Z + away * Math.cos(turn)], how)
  })
  const best = all.reduce((a, b) => b.score > a.score ? b : a)
  return { ...best, all, ...framed(made, where, best, how) }
})
// #endregion

// Everything around a landmark that is higher than a person, as circles for trees. node is the landmark in a graph.
// The land does not count, and nothing that belongs to the landmark itself.
export function inTheWay(graph, node, within = 70) {
  const list = []
  graph.each(({ shape, matrix: m, path }) => {
    if (!shape || shape.label === 'patch' || Math.hypot(m[12] - node.matrix[12], m[14] - node.matrix[14]) > within || path.startsWith(node.path)) return
    const [wide, high] = extentOf(shape), size = Math.hypot(m[4], m[5], m[6])
    if (size * high > 2.5 && size * wide < 12) list.push([m[12], m[14], size * wide + 0.5])
  })
  return list
}
// Half the width of a shape, and its height, at size 1.
const extents = new WeakMap()
const extentOf = shape => {
  if (!extents.has(shape)) { const p = shape.mesh().position; let wide = 0, high = 0; for (let i = 0; i < p.length; i += 3) { wide = Math.max(wide, Math.hypot(p[i], p[i + 2])); high = Math.max(high, p[i + 1]) } extents.set(shape, [wide, high]) }
  return extents.get(shape)
}

// The camera for a picture that is taken from this spot. The landmark stands on one third of the picture, and the sun is on the other side of it.
// So the camera looks past it, a sixth of the picture to the side.
export function framed(made, [X, Z], { x, z, turn, away }, { land, sun, lens, eye } = view) {
  const f = reader(land), c = Math.cos(turn * TURN), s = Math.sin(turn * TURN), hand = Math.sin((180 - sun[0] - turn) * TURN) > 0 ? 1 : -1, sixth = hand * slopeOf(lens) * 1.6 / 3
  const from = [x, f(x, z) + eye, z], look = [X + away * sixth * c, f(X, Z) + 0.36 * made.high, Z - away * sixth * s]
  return { lens, from, look, stand: standIn(f, from, look, lens, -sixth) }
}

// ---------------------------------------------------------------- from one place to the next

// #region pilgrim
// For .act(): walk from place to place. places is a set of sites with paths. Follow a path to its end, stay for a while,
// and then take the path whose other end was visited longest ago, or never. rest is how long to stay, in seconds.
// Whoever is led by a click or by the keys goes there first, and then comes back to the nearest path.
export const pilgrim = asks('pilgrim', { rest: 10, ahead: 3 }, (places, { rest, ahead }) => ({ self, dt, world, pointer }) => {
  if (world.calm) return
  if (pointer?.steer || self.goal && !self.goal.strolling) { self.rests = rest; self.way = null; return }
  if ((self.rests = (self.rests ?? 8) - dt) > 0) return                          // at the beginning, look around for some seconds
  const { x, z } = self.at, away = p => Math.hypot(p[0] - x, p[1] - z), go = p => { self.goal = { x: p[0], z: p[1], strolling: true } }
  self.way ??= nextWay(places, [x, z], self.heading ?? 0, self.visited ??= {}, self.blocked ??= new Set(), world.now)
  const { way } = self
  if (!way) return
  while (way.list.length && away(way.list[0]) < ahead) { way.list.shift(); way.least = Infinity }
  if (way.list.length) {
    const far = away(way.list[0])
    if (far < way.least - 0.05) { way.least = far; way.idle = 0 }
    // Four seconds without getting nearer: there is no way on, for example at a cliff. Take another road, and never this one again.
    else if ((way.idle += dt) > 4) { self.blocked.add(way.id); self.way = null; return }
    return go(way.list[0])
  }
  // The path ends here. Look at the place, and stay.
  const [place] = places.near([x, z], 60)
  if (place) go([x + (place.x - x) / place.far, z + (place.z - z) / place.far])
  self.visited[way.to] = world.now; self.way = null; self.rests = rest
})
// Of all paths that pass here, and of both their ends: which end was visited longest ago? Between equals, the one that is ahead wins, and then the nearer one.
function nextWay(places, here, heading, visited, blocked, now) {
  const far = p => Math.hypot(p[0] - here[0], p[1] - here[1]), ends = []
  const open = far => places.paths(here, far).filter(w => !blocked.has(w.id)), found = open(60)
  const ways = (found.length ? found : open(240)).map(({ id, list }) => { const k = list.reduce((a, p, i) => far(p) < far(list[a]) ? i : a, 0); return { id, ends: id.split('|'), list, k, far: far(list[k]) } })
  const least = Math.min(...ways.map(w => w.far))
  for (const { id, ends: [a, b], list, k, far: d } of ways) if (d < least + 4)
    for (const [to, rest] of [[a, list.slice(0, k + 1).reverse()], [b, list.slice(k)]]) {
      if (rest.length < 4) { visited[to] ??= now; continue }                       // we stand at this end
      const [p, q] = [rest[0], rest[3]], back = (q[0] - p[0]) * Math.sin(heading) + (q[1] - p[1]) * Math.cos(heading) < 0
      ends.push({ id, to, list: rest, wait: rest.length + (back ? 1000 : 0), least: Infinity, idle: 0 })
    }
  const when = e => visited[e.to] ?? -1
  return ends.sort((e, f) => when(e) - when(f) || e.wait - f.wait)[0]
}
// #endregion
