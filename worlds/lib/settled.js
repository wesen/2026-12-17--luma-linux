// From a plan (layout.js) to the large island: every region of regions/ lies where the plan has put it. What it says in measures of its own turns and grows along with it.
// placesOf(plan) gives the same list as layOut() in atlas.js, and for number 1 the same numbers (checks/settled.mjs). Whoever has moved gets two functions more:
//   here(x, z)    where a point of the usual island lies now, if it belongs to this region. For whatever is written down in coordinates of that island, such as ways (net.js), views and stairs
//   usual(x, z)   the other way around: of which point of the usual island is this one a copy?
import { REGIONS } from './regions/index.js'
import { SLOTS } from './atlas.js'
import { made, luckOf, past } from './region.js'
import { fail } from './core.js'

const TAU = 2 * Math.PI, BLEW = [.977, .212], BEGAN = 215          // the wind of the usual island, and the direction in which the ledge of its shell begins
const frameOf = out => ({ out, along: [out[1], -out[0]] }), away = ([x, z]) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }

// What the large island knows about a region: one of the ten of regions/, the record of one that somebody has written (region.js), or one of the ten with something changed.
const knownOf = p => { const r = p.record, like = r ? r.like : p.name; if (r && !like) return r; const usual = REGIONS.find(q => q.key === like); if (!usual) fail('E656', `the plan has a region called '${p.name}', and nobody has written its land`, 'Write it with region(), as in region.js, or leave it out: layout().without(…).'); return r ? { ...usual, ...r, usual } : usual }
const turned = (names, copy) => copy ? names.map(k => `${k} ${copy + 1}`) : names

export function placesOf(plan, { seed = plan.seed } = {}) {
  // Dunes and swells lie across the wind. They read x and z of the usual island, so they get the point turned as the wind has turned.
  const by = Math.atan2(...BLEW) - Math.atan2(...plan.wind), c = Math.cos(by), s = Math.sin(by), { shell } = plan, taken = new Set()
  const places = plan.places.map((p, index) => {
    const r = knownOf(p), i = p.copy ?? 0, heart = p.kind === 'heart', slot = r.slot ? SLOTS[r.slot] : null, old = slot?.at ?? r.middle ?? [0, 100], own = !r.slot && !r.middle && !heart, [mx, mz] = p.at, { size } = p, { out, along } = frameOf(heart ? [0, 0] : p.out), was = frameOf(away(old)), make = r.land({ seed, i, at: [mx * c + mz * s, mz * c - mx * s] })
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
      height: slot || own ? (x, z) => make(...local(x, z), x * c + z * s, z * c - x * s) : (x, z) => make(...usual(x, z)),
    }
    return p.record ? filled({ ...it, ...lent(it, r, seed, shell.at) }, plan) : it
  })
  // Two landmarks never have the same name, and two views neither. Whatever a new region has brought gets the name of its region as well, if somebody else is called like that.
  const written = p => p.like !== undefined, named = [...places.filter(p => !written(p)), ...places.filter(written)], seen = new Set()
  for (const p of named) { for (const w of p.wonders ?? []) { if (written(p) && taken.has(w.key)) { const old = w.key; w.key = `${p.key} ${old}`; p.views = p.views?.map(v => v.look.wonder === old ? { ...v, look: { ...v.look, wonder: w.key } } : v) } taken.add(w.key) } for (const v of p.views ?? []) { if (written(p) && seen.has(v.key)) v.key = `${p.key} ${v.key}`; seen.add(v.key) } }
  return places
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
  if (!p.views) out.views = marks.length ? marks.map(w => seen(w.key, w.title, { wonder: w.key, up: .42 * w.high })) : [seen(p.key, `The Whorl from ${p.title}`, { at: null, up: 40 })]
  return out
}
