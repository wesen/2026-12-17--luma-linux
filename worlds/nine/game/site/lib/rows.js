// Rows and crowds, and the one too many.
// Whatever stands in a row in this valley has one that is not like the others: it looks the other way, it is dry, it is warm, it comes a moment later, or it was not there before. Nobody says so.
// Whoever notices it has found more than that: the odd one looks towards something hidden (toward). That holds for umbrellas, shoes, gates and stone figures alike, so all rows of the valley are signposts for whoever has understood it.
//   oneTooMany([[x, y, z, turn], …], { seed })                       a list of places comes back, with one more, and one of them is odd
//   part('row').emit(oddOne(umbrella(), umbrella({ dry: true })), ring(9))       the same for an arrangement: one of the children is another one
//   const u = unwatched(); u.may(dark, [x, y, z], dt)                it moves only while nobody looks
import { aloft, kindOf, random } from './core.js'

const RAD = Math.PI / 180, short = a => Math.atan2(Math.sin(a), Math.cos(a))

// #region kinds
// In how many ways can one of them be different? Each of these gets a place { x, y, z, turn, size } and changes it, or it only leaves a word for whoever builds the thing (wet, warm, late, awake).
export const ODD = {
  turned: { says: 'It looks the other way.', does: (p, { to }) => ({ turn: to ?? p.turn + 180 }) },
  closer: { says: 'It has come half a step out of the row.', does: (p, { to, step = .28 }) => ({ x: p.x + step * Math.sin((to ?? p.turn) * RAD), z: p.z + step * Math.cos((to ?? p.turn) * RAD) }) },
  taller: { says: 'It is a little longer than the one before it.', does: p => ({ size: p.size * 1.14 }) },
  smaller: { says: 'It is the size of a hand smaller.', does: p => ({ size: p.size * .84 }) },
  dry: { says: 'It is dry.', does: () => ({ wet: 0 }) },
  wet: { says: 'It is wet.', does: () => ({ wet: 1 }) },
  warm: { says: 'It is warm.', does: () => ({ warm: 1 }) },
  late: { says: 'It moves a moment later than the others.', does: () => ({ late: .7 }) },
  awake: { says: 'Its eyes are open, also in the light.', does: () => ({ awake: 1 }) },
  new: { says: 'It was not there before.', does: () => ({ hidden: 1 }) },          // it comes as soon as somebody has looked away once (unwatched)
}
// #endregion

// #region oneTooMany
// places: [[x, y, z, turn], …], or [[x, z, turn], …], or objects with these names. Every place comes back as { x, y, z, turn, size, i, n, odd, wet, warm, late, awake, hidden }. odd: null, or how this one is different.
//   how      a name from ODD, a list of names, or a lambda ({ i, n, rng }) => name. Without it, luck decides between turned, closer and taller
//   more     true: there is one more than there should be. It stands where the row goes on, or, in a circle or a crowd, in the largest gap
//   toward   [x, z]: where something is hidden. The odd one looks there, if it looks anywhere
//   which    its number, if somebody wants to choose. Usually it is never the first or the last one, because one would see it at once
export function oneTooMany(places, { seed = 1, how = null, more = true, toward = null, which = null, ring = null } = {}) {
  const rng = random(`one too many ${seed}`), P = places.map(p => Array.isArray(p) ? p.length > 3 ? { x: p[0], y: p[1], z: p[2], turn: p[3] } : { x: p[0], y: 0, z: p[1], turn: p[2] ?? 0 } : { x: p.x ?? p.at?.[0] ?? 0, y: p.y ?? 0, z: p.z ?? p.at?.at(-1) ?? 0, turn: p.turn ?? 0, ...p }).map(p => ({ size: 1, wet: null, warm: 0, late: 0, awake: 0, hidden: 0, odd: null, ...p }))
  if (!P.length) return P
  const added = more ? next(P, ring ?? closes(P)) : null; if (added) P.splice(added.at, 0, { ...P[Math.min(added.at, P.length - 1)], ...added.p, added: true })
  const n = P.length, k = which ?? (n > 4 ? 1 + Math.floor(rng() * (n - 2)) : Math.floor(rng() * n)), kinds = kindOf(how) === 'function' ? [how({ i: k, n, rng })] : how ? [how].flat() : ['turned', 'turned', 'closer', 'taller'], name = kinds[Math.floor(rng() * kinds.length)], p = P[k], to = toward ? Math.atan2(toward[0] - p.x, toward[1] - p.z) / RAD : null
  P[k] = { ...p, ...ODD[name].does(p, { to }), odd: name }; return P.map((q, i) => ({ ...q, i, n }))
}
// Do they stand around something, so that the row comes back to its beginning?
const closes = P => { if (P.length < 5) return false; const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), step = P.slice(1).reduce((s, p, i) => s + d(p, P[i]), 0) / (P.length - 1); return d(P[0], P.at(-1)) < 1.7 * step }
// Where would one more of them stand? In the widest gap, if there is room for it. Else at the end, as far from the last one as that one is from its neighbor.
function next(P, round) {
  const n = P.length; if (n === 1) return { at: 1, p: { x: P[0].x + .6 * Math.cos(P[0].turn * RAD), z: P[0].z - .6 * Math.sin(P[0].turn * RAD) } }
  const gap = i => Math.hypot(P[(i + 1) % n].x - P[i].x, P[(i + 1) % n].z - P[i].z), all = Array.from({ length: round ? n : n - 1 }, (_, i) => gap(i)), usual = [...all].sort((a, b) => a - b)[all.length >> 1], wide = all.indexOf(Math.max(...all)), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, turn: a.turn + short((b.turn - a.turn) * RAD) / RAD / 2 })
  if (all[wide] > 1.6 * usual) return { at: wide + 1, p: mid(P[wide], P[(wide + 1) % n]) }
  if (round) { const a = P[wide], b = P[(wide + 1) % n], m = mid(a, b), r = P.reduce((s, p) => [s[0] + p.x / n, s[1] + p.z / n], [0, 0]), l = Math.hypot(m.x - r[0], m.z - r[1]) || 1; return { at: wide + 1, p: { ...m, x: m.x + .12 * usual * (m.x - r[0]) / l, z: m.z + .12 * usual * (m.z - r[1]) / l } } }
  const a = P[n - 2], b = P[n - 1]; return { at: n, p: { x: 2 * b.x - a.x, y: 2 * b.y - a.y, z: 2 * b.z - a.z, turn: b.turn } }
}
export const asPlaces = list => aloft(list.map(p => [p.x, p.y, p.z, p.turn]))
// #endregion

// #region oddOne
// For arrangements: a lambda that gives every child the usual part, and one of them the other one. usual and other: parts, or lambdas that return one.
export const oddOne = (usual, other, { seed = 1, which = null } = {}) => c => { const n = c.n ?? 1, k = which ?? (n > 4 ? 1 + Math.floor(random(`odd ${seed} ${n}`)() * (n - 2)) : Math.floor(random(`odd ${seed} ${n}`)() * n)), is = c.i === k, p = is ? other : usual; return typeof p === 'function' && kindOf(p) === 'function' ? p(c) : p }
// How many are there? For a sentence beside it: count(40) says "Forty-one." and how many there should be.
const ONES = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
export const inWords = n => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n < 1000 ? `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ' and ' + inWords(n % 100) : ''}` : `${inWords(Math.floor(n / 1000))} thousand${n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + inWords(n % 1000) : ''}`
// #endregion

// #region unwatched
// The second law: it moves only while nobody looks. Somebody is watched as long as he is in the picture, and for a moment after it. Everybody who follows this law asks here, so all of them agree.
//   may(dark, at, dt)   true, if nobody has seen this place for some time, so that it may change now
//   within              from so far away nobody sees whether it moves, and it does as it likes. Nearer than close he would hear it
export const watches = (guest, [x, y, z], { wide = 58, within = 90 } = {}) => { const dx = x - guest.x, dy = y - guest.y, dz = z - guest.z, d = Math.hypot(dx, dy, dz); if (d > within) return false; const f = guest.look; return (dx * f[0] + dy * f[1] + dz * f[2]) / (d || 1) > Math.cos(wide * RAD) }
export function unwatched({ rest = .9, wide = 58, within = 90 } = {}) { let gone = 0; return { get gone() { return gone }, may(guest, at, dt) { if (watches(guest, at, { wide, within })) { gone = 0; return false } gone += dt; return gone > rest } } }
// #endregion

// #region elsewhere
// Where is the next hidden place that he has not found yet? The odd ones look there. world.hidden: [{ key, at: [x, z] }, …] (secrets.js), found: a set of keys.
export function hiddenNear(world, [x, z], { found = null, least = 6 } = {}) {
  const has = found ?? world?.now?.found, list = world?.hideouts ?? world?.hidden ?? []; let best = null, most = Infinity
  for (const h of list) { const [a, b] = h.at?.length > 2 ? [h.at[0], h.at[2]] : h.at ?? [h.x, h.z], d = Math.hypot(a - x, b - z) + (has?.has?.(h.key) ? 1e4 : 0); if (d > least && d < most) { most = d; best = [a, b] } } return best
}
// #endregion
