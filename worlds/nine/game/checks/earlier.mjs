// Who stands on the white plain from all the other nights (site/lib/earlier.js)? Without a page and without a picture: we fill what a browser keeps, get on the last train, and look after each of them until the last light is out.
// Everybody has his spot for good, nobody from this night is among them, whatever is broken or absurd gives nobody, and their heads turn round once, from the oldest night to the newest. From nine/game:
//   node checks/earlier.mjs
let kept = null; Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { if (kept === 'refuses') throw Error('this browser keeps nothing'); return kept === 'missing' ? undefined : { getItem: k => k === 'ninety-nine-stays' ? kept : null, setItem(_, v) { kept = v } } } })
import * as T from '../site/vendor/three.module.min.js'
import { APART, asideOf, BEHIND, fromOtherNights, FRONT, NIGHTS, othersOf, ROWS, spotOf } from '../site/lib/earlier.js'
import { REGIONS } from '../site/lib/regions/index.js'
import { carOf, carried, PLAIN } from '../site/lib/ride.js'
import { lookOf, stays, staysOf } from '../site/lib/stays.js'
import { Guest } from '../site/lib/tenants.js'

let failed = 0; const ok = (name, yes, says = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, says) }, nights = Array.from({ length: NIGHTS }, (_, i) => i + 1), near = (a, b, e = 1e-6) => Math.abs(a - b) < e
const worldOf = (seed, now = {}) => ({ seed, now, options: {}, wonders: [{ key: 'train', at: [30, -12], turn: 25, y: 2 }] }), everywhere = () => Object.fromEntries(ROWS.map(k => [k, { high: 1.6, yaw: .2, place: 2 }])), full = Object.fromEntries(nights.map(n => [n, everywhere()]))

// #region spots
kept = JSON.stringify(full); { const all = nights.map(n => othersOf(worldOf(n))), at = new Map(), moved = []; for (const list of all) for (const p of list) { const id = `${p.night} ${p.key}`, was = at.get(id) ?? p.at; if (!near(was[0], p.at[0]) || !near(was[1], p.at[1])) moved.push(id); at.set(id, p.at) }
  ok('98 full nights: one from every place in every night', all.every(l => l.length === 98 * 11), `${all[98].length} people`); ok('nobody from this night is among them', all.every((l, i) => !l.some(p => p.night === i + 1)))
  ok('the same one has the same spot in every night', !moved.length && at.size === 99 * 11, moved[0] ?? `${at.size} spots`); ok('no two of them have the same spot', new Set([...at.values()].map(String)).size === at.size); ok('a night is a column and a place is a row', nights.every(n => ROWS.every((k, r) => near(spotOf(n, k)[0], APART * n) && near(spotOf(n, k)[1], FRONT + BEHIND * r))))
  ok('and the train stops somewhere else, but the columns do not move', nights.every(n => near(asideOf(worldOf(n), 60) - asideOf(worldOf(n), 10), 50 * APART))); const SEES = 36 * Math.PI / 180, last = n => Math.atan2(asideOf(worldOf(n), n - 1), FRONT); ok('whoever is from last night can be seen when the train stands, in every night', nights.slice(1).every(n => Math.abs(last(n)) < SEES), [2, 16, 25, 41, 57, 99].map(n => `night ${n}: ${(last(n) * 180 / Math.PI).toFixed(0)} degrees`).join(', '))
}
ok('every district says how somebody looks who has stayed there', REGIONS.every(r => ROWS.includes(r.key) && Object.keys(lookOf(r.key)).length) && ROWS.length === REGIONS.length + 1, REGIONS.filter(r => !Object.keys(lookOf(r.key)).length).map(r => r.key).join())
// #endregion

// #region rubbish
const one = { high: 1.6 }, NOTHING = ['missing', 'refuses', null, '', '{', 'null', '5', 'true', '"fen"', '[]', '[[{"high":1.6}]]', '[0,{"fen":{"high":1.6}}]', '{}', '{"3":5}', '{"3":null}', '{"3":"fen"}', '{"3":[{"high":1.6}]}', '{"3":{"fen":1.6}}', '{"3":{"fen":null}}', '{"3":{"fen":[1.6]}}', '{"3":{"fen":{}}}', '{"3":{"fen":{"high":"1.6"}}}', '{"3":{"fen":{"high":null}}}', '{"3":{"fen":{"high":1e999}}}', '{"3":{"fen":{"high":[1.6]}}}',
  ...[{ 0: { fen: one } }, { 100: { fen: one } }, { '-3': { fen: one } }, { 3.5: { fen: one } }, { '03': { fen: one } }, { 3: { nobody: one, constructor: one, toString: one } }, { constructor: { fen: one } }, { fen: one }, { 7: everywhere() }].map(v => JSON.stringify(v)), '{"__proto__":{"3":{"fen":{"high":1.6}}}}', '{"3":{"__proto__":{"fen":{"high":1.6}}}}']
{ const wrong = []; for (const v of NOTHING) { kept = v; try { const l = othersOf(worldOf(7)); if (l.length) wrong.push(`${v} gives ${l.length}`) } catch (e) { wrong.push(`${v}: ${e.message}`) } } ok('a storage that is empty, missing, broken or absurd gives nobody', !wrong.length, wrong[0] ?? `${NOTHING.length} of them`) }
kept = JSON.stringify({ 3: { fen: one, nobody: one, sands: 5 }, 4: 'x', 5: { rails: { high: 1e9 }, yard: { high: -4 } }, 100: { fen: one } }); { const l = othersOf(worldOf(7)); ok('and whoever stands between the rubbish is still found', l.map(p => p.night + p.key).join() === '3fen,5rails,5yard' && l.every(p => p.high >= .9 && p.high <= 2.2), l.map(p => `${p.key} ${p.high} m`).join(', ')) }
// Whoever stays is kept, whatever has been there before. Once a single number in it was enough, and nobody could stay any more, for good.
{ const wrong = []; for (const v of NOTHING.filter(v => v !== 'refuses' && v !== 'missing')) { kept = v; const w = worldOf(3), before = Object.values(staysOf(w)).filter(me => !Number.isFinite(me?.high)).length; stays(w, 'yard', { high: 1.7 }); const now = othersOf(worldOf(8)).filter(p => p.night === 3 && p.key === 'yard'); if (before || now.length !== 1 || !staysOf(w).yard) wrong.push(v) } ok('whoever stays is kept, whatever was in the storage before', !wrong.length, wrong[0] ?? '') }
kept = JSON.stringify({ 3: { fen: one, sands: 5 }, 4: 'x', 9: { moor: one } }); { stays(worldOf(3), 'yard', { high: 1.7 }); const l = othersOf(worldOf(8)); ok('and nobody who was there before is lost', l.map(p => p.night + p.key).join() === '3fen,3yard,9moor', l.map(p => p.night + p.key).join()) }
// #endregion

// #region ride
// One sits in the train from the first moment on. In every picture: where they stand, and where they look. Whatever is asked of them is asked in the same order as in the game (tenants.js).
const angle = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); function ride(seed, now = {}) {
  const world = worldOf(seed, { ...now, stays: {}, ride: 1 }); world.now.train = { here: true, back: true, x: 0, y: 0, v: 0 }; const car = carOf(world), stage = { scene: new T.Scene(), graph: {}, U: { eye: { value: new T.Vector3() }, perPixel: { value: .001 } } }, [them] = fromOtherNights(world, car, .4)(stage), DT = 1 / 36, saw = { most: 0, seen: 0, moved: 0, early: 0, turned: new Map(), began: new Map(), nan: 0, stopped: null, dark: null, before: 0, first: null }, guest = new Guest(); let was = null
  const look = eye => { them.tend(them.t, { eye, guest, hour: 22, dt: DT, t: 0, fresh: false, dark: {}, world, says: [] }); return them.who.filter(q => q.size > .01) }; for (let t = 0; t < 400; t += DT) {
    const c = carried(world, DT), R = world.now.ride, list = look(c.eye); saw.made = them.who.length; if (R.phase !== 'plain' && R.phase !== 'stands' && R.phase !== 'out') { saw.before = Math.max(saw.before, list.length); continue } saw.first ??= list.length; saw.most = Math.max(saw.most, list.length)
    for (const q of list) if (![q.x, q.y, q.z, q.turn, q.yaw, q.size].every(Number.isFinite)) saw.nan++; const [u, v] = list[0] ? car.off(list[0].x, list[0].z) : [0, 0]; if (list[0]) saw.away = Math.max(saw.away ?? 0, ...(R.phase === 'plain' ? list : []).map(q => { const [a, b] = car.off(q.x, q.z), p = spotOf(q.night, q.key), o = spotOf(list[0].night, list[0].key); return Math.hypot(a - u - (p[0] - o[0]), b - p[1]) + Math.abs(q.y - car.base - PLAIN - .4) }))
    if (R.phase === 'plain') { if (R.glide > 1) saw.early += list.filter(q => q.yaw || angle(q.turn - car.turn) > 1e-6).length; continue } saw.stopped ??= t; const s = t - saw.stopped; if (R.out < 5) for (const q of list) { const off = angle(Math.atan2(c.eye[0] - q.x, c.eye[2] - q.z) - q.turn - q.yaw), id = `${q.night} ${q.key}`; if (!saw.began.has(id) && (q.yaw || angle(q.turn - car.turn) > 1e-6)) saw.began.set(id, s); if (off < .1 && !saw.turned.has(id)) saw.turned.set(id, s); q.off = off } else { saw.dark ??= s; break }
  }
  saw.off = Math.max(0, ...them.who.map(q => q.off ?? 9)); them.t.dispose(); return saw
}
kept = null; { const r = ride(1); ok('whoever plays for the first time rides over an empty plain', !r.made && !r.most, `${r.made} made`) }
for (const [what, seed, now, many] of [['one night', 2, { earlier: 1 }], ['four nights', 5, { earlier: 4 }], ['forty nights', 41, { earlier: 40 }], ['ninety-eight nights', 99, { earlier: 98 }], ['ninety-eight others in the middle', 41, { earlier: 98 }], ['98 full nights', 99, {}, 98 * 11]]) {
  kept = many ? JSON.stringify(full) : '{'; const all = othersOf(worldOf(seed, { ...now })), n = all.length, r = ride(seed, now), rows = ROWS.map(k => all.filter(p => p.key === k).map(p => r.began.get(`${p.night} ${k}`))), last = Math.max(...r.turned.values())
  ok(`${what}: everybody stands there when the train comes out of the tunnel`, r.first === n && r.most === n && !r.before && (many ? n === many : n >= 3 * now.earlier && n <= 6 * now.earlier), `${n} people`); ok('   each on his own spot, and nobody moves', r.away < 1e-6 && !r.nan); ok('   nobody turns his head before the train stands', !r.early)
  ok('   then they turn round, from the oldest night to the newest', r.began.size === n && rows.every(l => l.every((t, i) => !i || t >= l[i - 1] - 1e-9)), `the first one begins after ${Math.min(...r.began.values()).toFixed(1)} s, and the last one looks here after ${last.toFixed(1)} s`); ok('   and all of them look here before the last light is out', r.turned.size === n && r.off < .05 && last < r.dark - 1.5, `it is out after ${r.dark?.toFixed(1)} s`)
}
kept = JSON.stringify(Object.fromEntries(nights.map(n => [n, Object.fromEntries(ROWS.map((k, i) => [k, { high: [1e9, -1, 1.6][(n + i) % 3], place: ['x', null, {}, -1e9][(n + i) % 4], yaw: 'x', at: 'x' }]))]))); { const r = ride(50); ok('absurd numbers about somebody make him neither a giant nor a hole in the picture', !r.nan && r.most === 98 * 11) }
// #endregion
console.log(failed ? `${failed} wrong` : 'all right'); process.exit(failed ? 1 : 0)
