// The lens "Who eats whom": arrows between those whom one sees, as thick as the food that goes along them, and on the card the whole web of the region.
// Where an arrow ends follows from the sums of the island (ecology.js), and where it is in the picture from the animals themselves (foodweb.js). Turn the sun, and others are awake.
import { el, calm } from './lab.js'
import { pointed, cross } from './aiming.js'
import { WHO, arrowsOf, during, foodSpot, kindOfThing, lifeOf, saysOf, whereabouts, withoutThem } from './foodweb.js'
import { web, signFor, thick, hueOf } from './websheet.js'
import { inked, round, clamp, mix, INK, PAPER, SUN, PINK } from './lenskit.js'
import { clockOf } from './logbook.js'

const Up = s => s[0].toUpperCase() + s.slice(1), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// #region flow
// One arrow through the picture, from the food to whoever eats it: a bow that gets wider, a head at its end, and points of light that go along it. Gives false if one cannot see it.
function flow(k, g, from, to, wide, color, { alpha = 1, time = 0 } = {}) {
  const l = far(from, to), up = clamp(l * .16, .3, 9), n = 26, P = []; for (let i = 0; i <= n; i++) { const u = i / n, p = k.paper([mix(from[0], to[0], u), mix(from[1], to[1], u) + 4 * up * u * (1 - u), mix(from[2], to[2], u)]); if (p[2] < .4) { if (P.length) break; continue } P.push(p) }
  if (P.length < 4) return false; const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = s.at(-1); if (all < 34) return false
  const at = q => { let i = 1; while (i < s.length - 1 && s[i] < q) i++; const t = (q - s[i - 1]) / (s[i] - s[i - 1] || 1), a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mix(a[0], b[0], t), mix(a[1], b[1], t), -(b[1] - a[1]) / d, (b[0] - a[0]) / d] }
  const a = Math.min(12, all * .12), e = all - Math.min(16, all * .14), head = 7 + wide * 1.5, neck = Math.max(a + 4, e - head), m = Math.max(4, Math.round((neck - a) / 12)), left = [], right = []; for (let i = 0; i <= m; i++) { const [x, y, u, v] = at(mix(a, neck, i / m)), w = wide * mix(.28, .5, i / m); left.push([x + u * w, y + v * w]); right.push([x - u * w, y - v * w]) }
  const [hx, hy, hu, hv] = at(neck), [tx, ty] = at(e), r = 4 + wide * .95; g.save(); g.globalAlpha *= alpha; g.beginPath(); left.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineTo(hx + hu * r, hy + hv * r); g.lineTo(tx, ty); g.lineTo(hx - hu * r, hy - hv * r); right.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = color; g.fill()
  g.fillStyle = PAPER; const gap = 46, shift = calm ? .5 * gap : time * 38 % gap; for (let q = a + shift; q < neck - 3; q += gap) { const [x, y] = at(q); g.beginPath(); g.arc(x, y, clamp(wide * .24, 1.3, 3), 0, 7); g.fill() } g.restore(); return true
}
// Somebody who belongs to it is outside of the picture. A plate at the edge says who, in which direction, and how far away.
function edge(k, g, kind, [x, y, z], words) {
  const { walk, W, H } = k, { at: v } = walk, [px, py, d] = k.paper([x, y, z]), a = Math.atan2(x - v.x, z - v.z) - v.turn, side = Math.atan2(Math.sin(a), Math.cos(a)), left = d > .4 ? px < W / 2 : side > 0, Y = clamp(d > .4 ? py : H * .42, 130, H - 210), X = left ? 34 : W - 34
  const [a0, b0, w, h] = k.tag(g, Up(WHO[kind].one ?? WHO[kind].many), X, Y, { size: 14, align: left ? 'left' : 'right', small: words, sign: signFor(kind) }), u = left ? -1 : 1, q = left ? a0 - 5 : a0 + w + 5; g.beginPath(); g.moveTo(q + 13 * u, b0 + h / 2); g.lineTo(q, b0 + h / 2 - 9); g.lineTo(q, b0 + h / 2 + 9); g.closePath(); g.fillStyle = PINK; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke()
}
// #endregion

// #region pairs
// Which arrows can be drawn now? Ten times in a second: for everybody in the picture what he eats, if he is awake, and for somebody who has been chosen everything that belongs to him, wherever that is.
function pairs(k) {
  const { walk, world, life } = k, { hour } = walk, here = k.here = whereabouts(walk), eye = k.eye, out = [], rest = [], near = new Map(), of = kind => near.get(kind) ?? near.set(kind, (here[kind] ?? []).map(q => ({ ...q, d: far(q.at, eye), p: k.paper(q.at) })).sort((a, b) => a.d - b.d)).get(kind), inside = q => q.d < 170 && q.p[2] > .5 && q.p[0] > -20 && q.p[0] < k.W + 20 && q.p[1] > -20 && q.p[1] < k.H + 20
  // What does not run away is looked for once, and again only when he has gone on.
  const spot = (a, q, i) => { const id = `${a.key} ${i}`, old = k.spots.get(id); if (old && far(old.to, q.at) < 3) return old.at; const tall = q.node ? 3 : 1, off = Math.max(1.6 * tall, .13 * q.d) * (a.from === 'dead' ? -1 : 1), at = foodSpot(world, a.from, q.at, Math.max(tall, .07 * q.d)) ?? [q.at[0] + off, Math.max(k.level, k.ground(q.at[0] + off, q.at[2] + .5 * off)) + .1, q.at[2] + .5 * off]; k.spots.set(id, { to: q.at, at }); return at }
  for (const a of k.all) {
    const mine = k.focus && (a.from === k.focus || a.to === k.focus), runs = during(a.hours, hour); if (k.focus ? !mine : !runs) continue; const { food } = WHO[a.from], eaters = of(a.to), seen = eaters.filter(inside)
    if (food) { seen.slice(0, 3).forEach((q, i) => out.push({ a, from: spot(a, q, i), to: q.at, d: q.d, runs })); if (mine && !seen.length && eaters[0] && a.to !== k.focus) rest.push({ kind: a.to, at: eaters[0].at, runs, d: eaters[0].d }); continue }
    const prey = of(a.from), pair = []; for (const q of seen.slice(0, 2)) { let best = null, least = mine ? 1e9 : 60; for (const p of prey) { const l = far(p.at, q.at); if (l < least) { least = l; best = p } } if (best) pair.push([best, q]) } if (!seen.length && mine) for (const p of prey.filter(inside).slice(0, 1)) if (eaters[0]) pair.push([p, eaters[0]])
    for (const [p, q] of pair) { const both = inside(p) && inside(q); if (both || mine) out.push({ a, from: p.at, to: q.at, d: Math.min(p.d, q.d), runs, half: !both }); if (!both) { const o = inside(p) ? q : p, kind = inside(p) ? a.to : a.from; rest.push({ kind, at: o.at, runs, d: o.d }) } }
    if (mine && !pair.length) { const kind = a.from === k.focus ? a.to : a.from, [o] = of(kind); if (o) rest.push({ kind, at: o.at, runs, d: o.d }); else { const r = world.regions.find(r => r.key === a.at.find(q => q !== 'all')); if (r) rest.push({ kind, at: [r.at[0], k.ground(r.at[0], r.at.at(-1)) + 2, r.at.at(-1)], runs, d: far([r.at[0], eye[1], r.at.at(-1)], eye), about: r.title.replace(/^The /, 'the ') }) } }
  }
  k.pairs = out.sort((a, b) => b.d - a.d).slice(-16); const once = new Map(); for (const r of rest) if (!once.has(r.kind) || once.get(r.kind).d > r.d) once.set(r.kind, r); k.rest = [...once.values()].slice(0, 5); k.near = near
}
// #endregion

// #region eats
export const eats = {
  key: 'eats', title: 'Who eats whom', short: 'Food', chapter: 27, icon: 'M4 14c4 0 9-1 9-8M13 6l-3 2M13 6l1.600 3M3.500 3.500h3M3.500 6.500h2',
  says: 'Everybody here lives on somebody or something else. An arrow goes where the food goes, and the thicker it is, the more goes there in a year. Click on somebody.',
  begin(k) { const { world, walk } = k; k.life = lifeOf(world); k.all = arrowsOf(k.life); k.spots = new Map(); k.focus = k.lost = null; k.whole = false; k.pairs = []; k.rest = []; void walk },
  controls(k) {
    const push = (words, act) => el('button', { type: 'button', class: 'x-push', onclick: () => { act(); k.walk.hold() } }, words); k.sheet = el('div', { class: 'x-websheet' }); k.words = el('p', {}); k.less = push('Without them', () => this.without(k)); k.wide = push('The whole island', () => { k.whole = !k.whole; this.show(k) }); k.back = push('Everybody', () => this.choose(k, null))
    const box = el('div', { class: 'x-says x-eats' }, k.sheet, k.words, el('div', { class: 'x-acts' }, k.less, k.back, k.wide)); this.show(k); return box
  },
  choose(k, kind) { k.focus = kind === k.focus ? null : kind; k.lost = null; k.sheet.closest('.x-card')?.classList.toggle('x-telling', !!k.focus); this.show(k); k.asked = -1e9; k.walk.actor.touch() },
  without(k) { k.lost = k.lost ? null : { kind: k.focus, ...withoutThem(k.life, k.focus) }; this.show(k); k.walk.actor.touch() },
  // The card: the web of the region where one stands, or of the whole island, and what one can say about somebody.
  show(k) {
    const { walk, world, life } = k, r = world.regions.find(q => q.key === (k.region = world.region(walk.at.x, walk.at.z))), own = r ? arrowsOf(life, r.key) : [], belongs = !k.focus || own.some(a => a.from === k.focus || a.to === k.focus), whole = k.whole || own.length < 2 || !belongs, list = whole ? k.all : own, small = innerWidth < 700, hour = k.hour = Math.floor(walk.hour)
    k.sheet.replaceChildren(web(list, { wide: 396, high: small ? whole ? 210 : 158 : whole ? 268 : 212, size: whole ? 27 : 36, hour: walk.hour, focus: k.focus, lost: k.lost, pick: kind => { this.choose(k, kind); walk.hold() }, label: `Who eats whom ${whole ? 'on the whole island' : `in ${r.title}`}` }))
    const runs = list.filter(a => during(a.hours, walk.hour)).length, place = whole ? 'on the whole island' : `in ${r.title}`; k.words.textContent = k.lost ? k.lost.says.join(' ') : k.focus ? saysOf(life, k.focus).join(' ') : `${own.length < 2 && !k.whole && r ? `Hardly anybody lives in ${r.title}. ` : ''}${Up(place)}, ${runs} of ${list.length} arrows run at ${clockOf(walk.hour)}. Whoever is pale sleeps now.`
    k.less.hidden = !k.focus || !!WHO[k.focus].food; k.less.textContent = k.lost ? 'With them again' : 'Without them'; k.back.hidden = !k.focus; k.wide.textContent = k.whole ? 'Only here' : 'The whole island'; k.wide.hidden = own.length < 2 || !belongs; void hour
  },
  draw(k, g) {
    const { walk, W, H } = k, now = performance.now(); if (now - (k.asked ?? -1e9) > 100) { k.asked = now; pairs(k); if (Math.floor(walk.hour) !== k.hour || k.world.region(walk.at.x, walk.at.z) !== k.region) this.show(k) }
    // Everybody moves on between two answers, so the ends of an arrow follow slowly.
    const eased = (k.ends ??= new Map()), used = new Set(), glide = (id, p) => { used.add(id); const old = eased.get(id); if (!old || far(old, p) > 6) { eased.set(id, [...p]); return p } for (let i = 0; i < 3; i++) old[i] += (p[i] - old[i]) * .16; return old }
    const brings = new Map(); k.pairs.forEach((q, i) => { const id = `${q.a.key} ${i}`, to = k.paper(q.to), hidden = !q.half && k.before(to, 3) !== null; flow(k, g, glide(id + ' a', q.from), glide(id + ' b', q.to), thick(q.a.kg) * clamp(30 / Math.max(6, q.d), .5, 1.35), hueOf(q.a), { alpha: (q.runs ? 1 : .4) * (hidden ? .45 : 1), time: now / 1000 }) && WHO[q.a.from].food && !hidden && brings.set(q.a.from, q) }); for (const id of eased.keys()) if (!used.has(id)) eased.delete(id)
    for (const [kind, q] of brings) { const p = k.paper(q.from), to = k.paper(q.to); if (p[2] > .5) k.tag(g, null, p[0] + (p[0] < to[0] ? -26 : 26), p[1] + (p[1] < to[1] ? -12 : 12), { size: 13, small: WHO[kind].short ?? WHO[kind].many }) }
    // Names for whoever is in the picture, the nearest one of every kind. They stand below him if the arrow comes from above, and otherwise above him.
    const hit = pointed(k), over = hit?.thing ? kindOfThing(hit.thing.name) : null; let n = 0; if (hit?.thing && over) { const line = k.outline(hit.thing.node, 10); if (line.length > 3) inked(g, 2.4, k.focus === over ? PINK : SUN, g => round(g, line)) }
    for (const [kind, list] of k.near ?? []) { const q = list.find(q => q.d < 120 && q.p[2] > .5 && k.before(q.p, 3) === null && q.p[0] > 20 && q.p[0] < W - 20 && q.p[1] > 60 && q.p[1] < H - 60); if (!q || n > 5) continue; n++; const p = k.paper(q.at), sleeps = !k.all.some(a => a.to === kind && during(a.hours, walk.hour)), next = sleeps && k.all.find(a => a.to === kind); k.tag(g, Up(WHO[kind].one), p[0], p[1] + (p[1] > H * .66 || k.pairs.some(o => o.a.to === kind && far(o.to, q.at) < 1 && k.paper(o.from)[1] > p[1] + 24) ? -1 : 1) * clamp(q.node ? 700 / q.d : 260 / q.d, 24, 80) + 6, { size: 14, sign: signFor(kind), small: next ? `eats from ${clockOf(next.hours[0])}` : null }) }
    for (const r of k.rest) edge(k, g, r.kind, r.at, `${r.about ? `lives in ${r.about}` : `${Math.round(r.d)} m`}${r.runs ? '' : ', not at this hour'}`); cross(k, g)
  },
  // A click on somebody: a copy of the scene, or the nearest one of a crowd around the pointer.
  click(k) {
    const hit = pointed(k), [x, y] = k.aim; let kind = hit?.thing ? kindOfThing(hit.thing.name) : null; if (!kind) { let least = 60; for (const [name, list] of k.near ?? []) for (const q of list) { const p = k.paper(q.at), d = Math.hypot(p[0] - x, p[1] - y); if (p[2] > .5 && d < least) { least = d; kind = name } } }
    if (!kind && hit?.thing) kind = Object.keys(WHO).find(n => WHO[n].grown?.test(hit.thing.node.name ?? '')) ?? null; this.choose(k, kind && k.all.some(a => a.from === kind || a.to === kind) ? kind : null); return true
  },
}
// #endregion
