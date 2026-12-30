// From a plan (layout.js) to the large island: every region of regions/ lies where the plan has put it. What it says in measures of its own turns and grows along with it.
// placesOf(plan) gives the same list as layOut() in atlas.js, and for number 1 the same numbers (checks/settled.mjs). Whoever has moved gets two functions more:
//   here(x, z)    where a point of the usual island lies now, if it belongs to this region. For whatever is written down in coordinates of that island, such as ways (net.js), views and stairs
//   usual(x, z)   the other way around: of which point of the usual island is this one a copy?
import { REGIONS } from './regions/index.js'
import { SLOTS, groundwork } from './atlas.js'
import { made, luckOf, past } from './region.js'
import { fail } from './core.js'
import { squared } from './earth.js'
import { FOOT, SAYS } from './landmarks.js'
import { LANDMARKS } from './layout.js'
import { NET } from './net.js'
import { axisOf } from './valley.js'

const TAU = 2 * Math.PI, BLEW = [.977, .212], BEGAN = 215          // the wind of the usual island, and the direction in which the ledge of its shell begins
const frameOf = to => { const out = squared(to); return { out, along: [out[1], -out[0]] } }          // what a district has built lies along x and z, on every floor

// What the large island knows about a region: one of the ten of regions/, the record of one that somebody has written (region.js), or one of the ten with something changed.
const knownOf = p => { const r = p.record, like = r ? r.like : p.name; if (r && !like) return r; const usual = REGIONS.find(q => q.key === like); if (!usual) fail('E656', `the plan has a region called '${p.name}', and nobody has written its land`, 'Write it with region(), as in region.js, or leave it out: layout().without(…).'); return r ? { ...usual, ...r, usual } : usual }
const turned = (names, copy) => copy ? names.map(k => `${k} ${copy + 1}`) : names

export function placesOf(plan, { seed = plan.seed } = {}) {
  // Dunes and swells lie across the wind. They read x and z of the usual island, so they get the point turned as the wind has turned.
  const by = Math.atan2(...BLEW) - Math.atan2(...plan.wind), c = Math.cos(by), s = Math.sin(by), { shell } = plan, taken = new Set()
  const places = plan.places.map((p, index) => {
    const r = knownOf(p), i = p.copy ?? 0, heart = p.kind === 'heart', slot = r.slot ? SLOTS[r.slot] : null, old = slot?.at ?? r.middle ?? [0, 100], own = !r.slot && !r.middle && !heart, [mx, mz] = p.at, { size } = p, { out, along } = frameOf(heart ? [0, 0] : p.out), was = frameOf(old), make = r.land({ seed, i, size, at: [mx * c + mz * s, mz * c - mx * s] })
    const local = (x, z) => { const dx = (x - mx) / size, dz = (z - mz) / size; return [dx * along[0] + dz * along[1], dx * out[0] + dz * out[1]] }, place = (u, v) => [mx + size * (u * along[0] + v * out[0]), mz + size * (u * along[1] + v * out[1])]
    // The shell turns so that its ledge begins where the plan says, and if it winds to the other side, it is a mirror image.
    const t = heart ? (BEGAN - shell.hand * shell.from) / 360 * TAU : 0, C = Math.cos(t), S = Math.sin(t), k = shell.hand
    const usual = heart ? (x, z) => { const dx = k * (x - mx) / size, dz = (z - mz) / size; return [old[0] + dx * C + dz * S, old[1] + dz * C - dx * S] } : (x, z) => { const [u, v] = local(x, z); return [old[0] + u * was.along[0] + v * was.out[0], old[1] + u * was.along[1] + v * was.out[1]] }
    const here = heart ? (x, z) => { const a = x - old[0], b = z - old[1]; return [mx + size * k * (a * C - b * S), mz + size * (b * C + a * S)] } : (x, z) => { const a = x - old[0], b = z - old[1]; return place(a * was.along[0] + b * was.along[1], a * was.out[0] + b * was.out[1]) }
    const far = slot || own ? (x, z) => Math.hypot(x - mx, z - mz) - p.radius : (x, z) => size * r.measure(...usual(x, z))
    const it = {
      ...r, key: p.key, name: p.name, index, i, flow: p.flow, home: r.slot ?? null, slot: r.slot ?? null, middle: [...p.at], radius: p.radius, out, along, size, local, place, here, usual,
      // Whoever does not live within twenty meters has no say here, even if the numbers say so: there is water in between.
      measure: (x, z) => far(x, z) + (plan.close(x, z) >> index & 1 ? 0 : 80),
      height: slot || own ? (x, z) => make(...local(x, z), x * c + z * s, z * c - x * s, x, z) : (x, z) => make(...usual(x, z)),
    }
    if (typeof it.posts === 'function') it.posts = it.posts(seed); return p.record ? filled({ ...it, ...lent(it, r, seed, shell.at) }, plan) : it
  })
  // The plan puts landmarks where one sees them best, and some of them no district has brought along (layout.js, LANDMARKS). They stand here because of the number of this floor, and on no other floor at the same place.
  // If there are fewer than four of them, the number chooses more, each for a district that suits it and still has room.
  const has = key => places.some(q => q.wonders?.some(w => w.key === key)), far = at => Math.min(99, ...places.flatMap(q => (q.wonders ?? []).filter(w => !w.shell).map(w => { const [x, z] = w.world ? q.usual ? q.here(...w.world) : w.world : q.place(...w.at ?? [0, 0]); return Math.hypot(x - at[0], z - at[1]) })))
  if (!plan.wonders?.some(o => o.home)) {
    const real = groundwork(Object.assign([...places], { chart: plan }), { seed }), ground = (x, z) => real(x, z).y, nets = linesOf(places, ground), luck = luckOf('landmarks', seed)
    const out = p => Math.atan2(...p.out) / TAU * 360, spotOf = w => p => ({ at: p.place(...w.at), turn: out(p) + (w.turn ?? 0) })
    const stands = (key, p, o) => { const foot = FOOT[key], spot = spotFor(p, foot, o, shell.at, nets, ground); if (!spot || far(p.place(...spot.at)) < foot.room + 14) return false; p.wonders = [...p.wonders ?? [], { key, ...SAYS[key], high: foot.high, near: foot.near, room: foot.room, keep: foot.room + 1, chapter: 8, ...spot }]
      // What reaches farther than its room keeps the ways off by itself (feet, in its own measures: [to the side, ahead, how far]).
      const t = (spot.turn + out(p)) / 360 * TAU, [x, z] = p.place(...spot.at); if (foot.feet) p.posts = [...p.posts ?? [], ...foot.feet.map(([a, b, r]) => [...p.local(x + a * Math.cos(t) + b * Math.sin(t), z - a * Math.sin(t) + b * Math.cos(t)), r / p.size])]; return true }
    const loose = w => { const foot = FOOT[w.key]; return foot && !foot.on && !foot.stays && !w.world && !w.shell && !w.scales && !w.own && w.y === undefined }
    // On half of the floors another landmark that suits the district stands where it has put its own. So the Village has its bell in one night, and in the next one a tree full of umbrellas stands there. The one that had to go is free for another district.
    const gone = places.flatMap(p => p.record ? [] : (p.wonders ?? []).filter(w => loose(w) && luck(`${p.key} ${w.key} goes`) < .5).map(w => ({ p, w }))); for (const { p, w } of gone) p.wonders = p.wonders.filter(q => q !== w)
    const suited = key => { const suits = LANDMARKS[key]?.in ?? {}; return places.filter(p => !p.shell && suits[p.name] >= .4).sort((a, b) => suits[b.name] + luck(key + b.key) - suits[a.name] - luck(key + a.key)) }, tried = key => suited(key).some(p => stands(key, p, { at: p.middle, turn: 90 * Math.floor(4 * luck(key + ' turn')) }))
    for (const { p, w } of gone) { const wish = key => (LANDMARKS[key]?.in?.[p.name] ?? 0) + 1.1 * luck(`${key} in ${p.key}`), list = Object.keys(FOOT).filter(key => key !== w.key && !FOOT[key].on && !has(key) && (LANDMARKS[key]?.in?.[p.name] ?? 0) >= .3).sort((a, b) => wish(b) - wish(a)); if (!list.some(key => stands(key, p, spotOf(w)(p))) && !has(w.key)) p.wonders = [...p.wonders, w] }
    // What a district has brought itself stands where its author wants it. But if on this floor the water is there, or a cliff, or a way, it moves to the nearest place that suits it.
    // If a district has two of them and here is not enough room for both, the number says which one stays. The other one looks for a district of its own further down.
    for (const p of places) (p.wonders ?? []).filter(loose).sort((a, b) => luck(p.key + a.key) - luck(p.key + b.key)).forEach((w, nth) => {
      const foot = FOOT[w.key], rest = { ...p, wonders: p.wonders.filter(q => q !== w) }, o = spotOf(w)(p), dry = ground(...o.at) > .2; if (foot.stays && dry) return
      const spot = spotFor(rest, foot, o, shell.at, nets, ground, { here: true }) ?? spotFor(rest, foot, o, shell.at, nets, ground, { least: nth ? -6 : -14 }); if (spot || nth || !dry) p.wonders = p.wonders.flatMap(q => q !== w ? [q] : spot ? [{ ...w, ...spot }] : [])
    })
    for (const o of plan.wonders ?? []) { const p = FOOT[o.key] && !o.own && !o.with && !has(o.key) && places.find(p => p.key === o.region); if (p && !p.shell) stands(o.key, p, o) } let many = Object.keys(FOOT).filter(has).length
    for (const key of Object.keys(FOOT).sort((a, b) => luck(a) - luck(b))) { if (many >= 6) break; if (!has(key) && tried(key)) many++ }
  }
  // Two landmarks never have the same name, and two views neither. Whatever a new region has brought gets the name of its region as well, if somebody else is called like that.
  const written = p => p.like !== undefined, named = [...places.filter(p => !written(p)), ...places.filter(written)], seen = new Set()
  for (const p of named) { for (const w of p.wonders ?? []) { if (written(p) && taken.has(w.key)) { const old = w.key; w.key = `${p.key} ${old}`; p.views = p.views?.map(v => v.look.wonder === old ? { ...v, look: { ...v.look, wonder: w.key } } : v) } taken.add(w.key) } for (const v of p.views ?? []) { if (written(p) && seen.has(v.key)) v.key = `${p.key} ${v.key}`; seen.add(v.key) } }
  return places
}
// Where can such a landmark stand in its district? As near as possible to where the plan wants it, on ground that is dry and nearly level, with room to every other landmark, beside the composed way, and not where somebody wants to look through. Gives { at: [u, v], turn, … }, or nothing.
// What was built lies on the grid, so its front looks along x or z. on: 'way' stands over the way, and one goes through it. None of the smaller ways (nets) leads through it, whoever they belong to.
const linesOf = (places, ground) => places.flatMap(q => {
  if (!q.here) return []; const lines = new Map([['ring', (q.route ?? []).map(at => q.place(...at))]]), ways = (NET[q.name] ?? []).filter(w => w.kind !== 'ride')
  for (const w of ways) lines.set(w.key, w.legs.flatMap(([word, points]) => (word === 'helix' ? [points.at] : Array.isArray(points) && word !== 'around' && word !== 'column' ? points : []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([x, z]) => q.here(x, z))))
  if (lines.has('axis')) { const { from, to } = axisOf(q); lines.set('axis', [from, to]) }          // it goes straight to the Heap, wherever this is
  // From its first and its last point somebody walks straight to the way on which it begins and ends. If this way is not there on some floor, he walks to the ring. Points that lie in the water there are left out of it (fitting in trails.js), so it can be shorter than here.
  const on = (key, [x, z]) => { const line = lines.get(key) ?? []; let best = [x, z], most = Infinity; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < most) { most = d; best = p } } return best }
  const all = ways.flatMap(w => { const line = lines.get(w.key), low = w.legs.some(([, , how]) => how?.wet === 'stones') || ['fen', 'landing'].includes(q.name) ? -2.2 : -.6, some = line.filter(([x, z]) => ground(x, z) > low), whole = line => line.length ? [[on(w.ends?.[0], line[0]), ...line, on(w.ends?.[1], line.at(-1))], ...[line[0], line.at(-1)].filter((_, i) => w.ends?.[i] !== 'ring' && lines.has(w.ends?.[i])).map(at => [on('ring', at), at])] : []; return [...whole(line), ...some.length < line.length ? whole(some) : []] })
  return q.name === 'forest' ? [...all, ...ELDERS.map(at => [q.place(...at), q.place(...at)])] : all
})
// Around one of these places in the wood a stair goes up to the ledge (elsewhere in trails.js).
const ELDERS = [[3, -53], [-18, -46], [22, -46], [-34, -34], [38, -34]]
const beside = (way, u, v) => { let d = 99; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((u - a[0]) * (b[0] - a[0]) + (v - a[1]) * (b[1] - a[1])) / l)); d = Math.min(d, Math.hypot(a[0] + (b[0] - a[0]) * t - u, a[1] + (b[1] - a[1]) * t - v)) } return d }
// here: only this one place, if it is good enough, and otherwise nothing (null, so that whoever asks can go on with ??). least: how bad may it be, if there is no better one? A step of one meter counts as much as a detour of twenty, or as a way that comes one meter nearer than it should. Whoever says in FOOT how uneven its ground may be (level) has the land made for it, like the hole of the Way Down, and every way passes it at least two meters beside its edge.
function spotFor(p, foot, o, [sx, sz], nets, ground, { here = false, least = -7 } = {}) {
  const { on, free } = foot, room = foot.room / p.size, near = nets.map(line => line.map(q => p.local(...q))), [u0, v0] = p.local(...o.at), way = p.route ?? [], out = Math.atan2(...p.out) / TAU * 360, reach = p.radius / p.size, others = (p.wonders ?? []).map(w => [...w.world ? p.local(...w.world) : w.at ?? [0, 0], (w.room || 6) + 7]), keep = [...others, ...(p.glades ?? []).map(([u, v, r]) => [u, v, r])], quarter = d => 90 * Math.round(d / 90)
  const besides = (u, v) => beside(way, u, v), crossed = (u, v) => .8 * Math.max(0, room + 1 - near.reduce((d, line) => Math.min(d, beside(line, u, v)), 99))
  const good = (u, v) => { if (Math.hypot(u, v) > reach - .8 * room || keep.some(([a, b, r]) => Math.hypot(a - u, b - v) < r + room)) return -Infinity; let low = Infinity, high = -Infinity; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const y = ground(...p.place(u + .9 * a * room, v + .9 * b * room)); low = Math.min(low, y); high = Math.max(high, y) } return low < (foot.least ?? -.2) || high - low > (foot.level ?? 99) || foot.level !== undefined && crossed(u, v) > 1.6 ? -Infinity : -.04 * Math.hypot(u - u0, v - v0) - .9 * (high - low) - (low < .2 ? 5 : 0) - crossed(u, v) }
  let best = null, most = least
  const facing = at => { const [x, z] = p.place(...at), t = foot.faces === 'shell' ? Math.atan2(sx - x, sz - z) / TAU * 360 : o.turn; return { at, turn: (free || foot.faces === 'shell' ? t : quarter(t)) - out } }
  if (here) return good(u0, v0) > -4.5 && besides(u0, v0) > .8 * room ? facing([u0, v0]) : null
  if (on === 'way') { for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [x0, z0] = p.place(...a), [x1, z1] = p.place(...b), t = Math.atan2(x0 - x1, z0 - z1) / TAU * 360, off = Math.abs(t - quarter(t)), s = good(...at) + .1 * Math.min(l, 24) - .06 * off; if (l > 9 && off < 14 && s > most) { most = s; best = { at, turn: quarter(t) - out, keep: 0 } } } return best }
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const u = u0 + 5 * i, v = v0 + 5 * j, w = besides(u, v); if (w < room + 3.5) continue; const s = good(u, v) - .05 * Math.max(0, w - 30); if (s > most) { most = s; best = { at: [u, v] } } }
  return best && facing(best.at)
}
// What belongs to one region only, and to no other one of its kind (region.js, made).
function lent(it, r, seed, shell) {
  const told = { i: it.i, luck: luckOf(it.key, seed) }, marks = r.marks?.(told) ?? r.wonders, more = { ...r.grow && { grow: () => r.grow(Object.assign({}, it, told, r.usual?.grow && { usual: r.usual.grow(it) })) } }
  if (r.living) more.living = r.living.map(l => ({ ...l, thing: made(l.thing, told) }))
  // Whatever shall look at the shell is turned there, from the place where it stands.
  const toShell = at => { const [x, z] = it.place(...at), [sx, sz] = shell; return (Math.atan2(sx - x, sz - z) - Math.atan2(...it.out)) / TAU * 360 }
  if (marks) more.wonders = marks.map(w => ({ ...w, ...w.turn === 'shell' && { turn: toShell(w.at), faces: 'shell' }, key: turned([w.key], it.i)[0] })); if (r.views) more.views = r.views.map(v => ({ ...v, key: turned([v.key], it.i)[0], look: v.look.wonder ? { ...v.look, wonder: turned([v.look.wonder], it.i)[0] } : v.look })); return more
}
// A region may be smaller than it was meant to be, and then its [u, v] count less than a meter. Its landmarks are as large as ever.
// What nobody has said about a region follows from its place and from what stands there: a way from where one comes in to where one goes on, past everything that is large, and for each large thing the place on this way from which one sees it best.
const USUAL = { rock: .2, shore: 16, rhythm: [.7], ground: { soil: 'turf' }, says: '' }
function filled(p, plan) {
  const out = { ...p }, r = p.radius / p.size, marks = p.wonders ?? [], large = marks.map(w => ({ ...w, near: w.near / p.size, high: w.high / p.size })); for (const k in USUAL) out[k] ??= USUAL[k]
  const { loop, necks, places } = plan, k = loop.indexOf(p.key), n = loop.length, first = k === 0
  const side = key => { const e = necks.find(e => [e.from, e.to].includes(key) && [e.from, e.to].includes(p.key)), at = e ? e.from === p.key ? e.line[0] : e.line.at(-1) : places.find(q => q.key === key).at, [u, v] = p.local(...at), l = Math.hypot(u, v) || 1, far = Math.min(l, .84 * r); return [u / l * far, v / l * far] }
  if (!p.route || first && !p.back) {
    // One arrives in the first region, so its way begins at the shore, and in the end one comes back there.
    const home = side(loop[(k + n - 1) % n]), from = first ? p.local(...plan.start.at) : home, line = p.route ? p.flow < 0 ? [...p.route].reverse() : p.route : past(from, side(loop[(k + 1) % n]), large, r)
    // route and back are written for whoever walks towards larger u. Whoever comes the other way around takes them in turn, and from behind.
    if (!first) out.route = p.flow < 0 ? line.reverse() : line; else { const back = [home, from]; [out.route, out.back] = p.flow < 0 ? [back.reverse(), line.reverse()] : [line, back] }
  }
  // from: null, because the best place to look from is known only when the ways are there (viewsOf in island.js).
  const seen = (key, title, look) => ({ key, title, from: null, look, lens: null, shape: '', frame: '', calm: null })
  if (!p.views) out.views = marks.length ? marks.map(w => seen(w.key, w.title, { wonder: w.key, up: .42 * w.high })) : [seen(p.key, `The Heap from ${p.title}`, { at: null, up: 40 })]
  return out
}
