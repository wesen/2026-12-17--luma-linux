// Who eats whom, for somebody who walks through it. The sums are made elsewhere (ecology.js, islandlife.js), and so are the animals (world-life.js).
// Here stands how one calls everybody, whom of the picture is meant by it, where he is now, and what would happen without him. Nothing in here draws.
import { dwellers, lifeOn } from './islandlife.js'
import { livingIn } from './world-life.js'
import { mothSpots } from './moths.js'

// ---------------------------------------------------------------- names

// #region who
// one, many: how a sentence calls them. of: names of copies in the scene, or layers of what has grown. food: it does not have to be caught.
export const WHO = {
  midge: { one: 'midge', many: 'midges' }, moth: { one: 'moth', many: 'moths' }, medusa: { one: 'medusa', many: 'medusas', of: ['medusa'] }, garland: { one: 'garland', many: 'garlands', of: ['garland'] },
  flock: { one: 'slip', many: 'slips' }, moorling: { one: 'moorling', many: 'moorlings' }, stalker: { one: 'stalker', many: 'stalkers' }, coneback: { one: 'coneback', many: 'conebacks', of: ['coneback'] },
  carrier: { one: 'rain carrier', many: 'rain carriers', of: ['raincarrier'] }, gourdmother: { one: 'gourd mother', many: 'gourd mothers', of: ['gourdmother'] }, marcher: { one: 'marcher', many: 'marchers' }, glider: { one: 'glider', many: 'gliders' },
  coiler: { one: 'coiler', many: 'coilers', of: ['coiler'] }, sexton: { one: 'sexton', many: 'sextons' }, mushroom: { one: 'mushroom', many: 'mushrooms', grown: /toadring|caps|toadstool|lamp fungi/ }, lantern: { one: 'lantern bearer', many: 'lantern bearers' },
  dust: { many: 'what the shell breathes out', short: 'drift', food: 'air' }, leaves: { many: 'leaves', food: 'green', grown: /greattree|crown trees|oldest tree|umbrella|broadleaf|fernpalm|stilttree/ }, grass: { many: 'grass', food: 'green', grown: /tussock|oats|heath|grass/ }, reeds: { many: 'reeds', food: 'green', grown: /reed/ },
  nectar: { many: 'the nectar of the cups', short: 'nectar', food: 'green', grown: /cups|lampflower|blooms/ }, wrack: { many: 'what the sea washes ashore', short: 'from the sea', food: 'sea' }, litter: { many: 'fallen leaves', food: 'dead', grown: /litter|nurse log|fallenbranch|stump/ }, dead: { many: 'what has died', short: 'the dead', food: 'dead' },
}
const SCENE = Object.fromEntries(Object.entries(WHO).flatMap(([k, w]) => (w.of ?? []).map(n => [n, k])))
// Under which name does the journal know a kind of the sums, and the other way around?
export const kindOfThing = name => SCENE[name] ?? (WHO[name] ? name : null)
const Up = s => s[0].toUpperCase() + s.slice(1), list = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`
export const called = kind => WHO[kind]?.many ?? kind
const weight = kg => kg >= 1500 ? `${+(kg / 1000).toFixed(kg < 9950 ? 1 : 0)} tons` : kg >= 10 ? `${Math.round(kg)} kilograms` : kg >= 1 ? `${+kg.toFixed(1)} kilograms` : `${Math.max(1, Math.round(1000 * kg))} grams`
export const many = n => n >= 1500 ? `about ${(+n.toPrecision(2)).toLocaleString('en-US')}` : n >= 10 ? String(Math.round(n)) : n >= 1.6 ? String(Math.round(n)) : n >= .5 ? 'one' : 'none'
// Does somebody eat at this hour? hours: from when until when, also over midnight.
export const during = ([a, b], hour) => { const h = ((hour % 24) + 24) % 24; return b - a >= 24 || (a <= b ? h >= a && h < b : h >= a || h < b) }
// #endregion

// ---------------------------------------------------------------- the sums of this island

// #region life
const known = new WeakMap()
// The life of an island, from its own maps. An island that cannot be asked gets the usual ten rows of numbers.
export function lifeOf(world) {
  if (known.has(world)) return known.get(world); const { growth = 1, swarms = 1, giants = 1, seed = 1 } = world.options ?? {}; let life = null
  try { life = world.lines?.lines.life ? world.get('life') : world.with?.(dwellers()).get('life') ?? null } catch (e) { console.warn('the maps of this island do not say who lives there:', e.message) } life ??= lifeOn({}, { growth, swarms, giants, seed }); known.set(world, life); return life
}
// The arrows of a region, or of the whole island (null). There, the same arrow of several regions is one: { from, to, kg, at: [regions], hours }.
export function arrowsOf(life, region = null) {
  const here = region && life.count(region), all = new Map(); for (const a of life.arrows) { if (region && (a.at === 'all' ? !(here[a.to] > .02) || !(here[a.from] >= .5) : a.at !== region) || a.kg < (region ? .5 : .05)) continue; const id = `${a.from}>${a.to}`, old = all.get(id); if (old) { old.kg += a.kg; old.at.push(a.at) } else all.set(id, { ...a, key: id, at: [a.at] }) } return [...all.values()].sort((a, b) => b.kg - a.kg)
}
// When is somebody awake? As long as he eats somewhere.
export const awake = (life, kind, hour) => WHO[kind]?.food ? true : life.arrows.some(a => a.to === kind && during(a.hours, hour))
// Who stands above whom: level 0 has to be caught by nobody, and everybody else stands above the highest one that he eats. Gives { nodes: [{ kind, level }], links }.
export function levelsOf(arrows) {
  const eats = new Map(); for (const a of arrows) (eats.get(a.to) ?? eats.set(a.to, []).get(a.to)).push(a.from); const level = new Map(), of = (k, deep = 0) => { if (level.has(k)) return level.get(k); const l = !eats.has(k) || WHO[k]?.food || deep > 8 ? 0 : 1 + Math.max(...eats.get(k).map(f => of(f, deep + 1))); level.set(k, l); return l }
  return { nodes: [...new Set(arrows.flatMap(a => [a.from, a.to]))].map(kind => ({ kind, level: of(kind) })), links: arrows }
}
// #endregion

// #region says
// Of some there is only one on the whole island, and then a sentence says "the stalker".
const single = (life, kind) => !WHO[kind].food && (life.count()[kind] ?? 0) < 1.6, the = (life, kind) => single(life, kind) ? `the ${WHO[kind].one}` : called(kind)
// What one can say about somebody: how many there are, whom they eat and who eats them. About food, only who lives on it.
export function saysOf(life, kind) {
  const all = arrowsOf(life), eaten = all.filter(a => a.to === kind), by = all.filter(a => a.from === kind), n = life.count()[kind] ?? 0, eaters = [...new Set(by.map(a => the(life, a.to)))], one = single(life, kind)
  if (WHO[kind].food) return [`${Up(called(kind))} ${/s$/.test(called(kind)) && kind !== 'grass' && kind !== 'nectar' ? 'feed' : 'feeds'} ${eaters.length ? list(eaters) : 'nobody'}.`]
  const out = [n < .3 ? `Nobody of this kind lives here now.` : one ? `There is only one ${WHO[kind].one} on this island.` : `There are ${many(n)} ${called(kind)} on this island.`]
  if (eaten.length) out.push(`In a year ${one ? 'it eats' : 'they eat'} ${list(eaten.slice(0, 3).map(a => `${weight(a.kg)} of ${called(a.from)}`))}.`); out.push(eaters.length ? `${Up(list(eaters))} ${eaters.length > 1 || /s$/.test(eaters[0]) ? 'eat' : 'eats'} ${one ? 'it' : 'them'}.` : `Nobody eats ${one ? 'it' : 'them'}.`); return out
}
// "Moorlings eat grass."
export const eatsOf = (life, { from, to }) => { const who = the(life, to); return `${Up(who)} ${/s$/.test(who) && !single(life, to) ? 'eat' : 'eats'} ${WHO[from].food ? called(from) : the(life, from)}.` }
// The same island without somebody. change: how many there are then, compared with now. gone: whoever cannot live there any more.
export function withoutThem(life, kind) {
  const then = life.without(kind), a = life.count(), b = then.count(), change = {}, gone = [], it = single(life, kind) ? 'it' : 'them'; for (const k in a) { if (k === kind || !(a[k] >= .5)) continue; const n = (b[k] ?? 0) / a[k]; if ((b[k] ?? 0) < .5) gone.push(k); else if (n > 1.1 || n < .9) change[k] = n } for (const g of then.gone ?? []) if (g.kind !== kind && !gone.includes(g.kind) && a[g.kind] >= .5) { gone.push(g.kind); delete change[g.kind] }
  const sorted = more => Object.keys(change).filter(k => change[k] > 1 === more).sort((p, q) => Math.abs(Math.log(change[q])) - Math.abs(Math.log(change[p]))).slice(0, 2).map(k => `${many(b[k])} ${called(k)} instead of ${many(a[k])}`), more = sorted(true), less = sorted(false), out = []
  if (gone.length) out.push(`Without ${it}, ${list(gone.map(k => the(life, k)))} could not stay.`); if (more.length) out.push(`${gone.length ? 'There' : `Without ${it} there`} would be ${list(more)}.`); if (less.length) out.push(`${gone.length + more.length ? 'There' : `Without ${it} there`} would be only ${list(less)}.`)
  return { change, gone, says: out.length ? out : [`Without ${it}, nearly nothing would change for all others.`] }
}
// #endregion

// ---------------------------------------------------------------- where everybody is

// #region whereabouts
const spotsOf = new WeakMap()
// Crowds that the processor moves say where each of their animals is. Here stands which kind they are, and how high above the ground one points at one of them. air: the last number of a row says how high it flies.
const ROWS = { grassbacks: ['moorling', 1.3], stalker: ['stalker', .6], gliders: ['glider', .5], lanterns: ['lantern', .5], cupmoths: ['moth', 0], toadstools: ['mushroom', .3] }
// Those whom only the card moves are asked there.
const CARD = { sextons: 'sexton', 'fairy ring': 'mushroom', stranded: 'dead', eaters: 'marcher' }
// Everybody whom one could see now, by kind: { moorling: [{ at: [x, y, z], node }, …] }. The large ones are copies of the scene, and the small ones are drawn by the card, but their crowds know where they are.
export function whereabouts(walk) {
  const { world, stage } = walk, out = {}, H = walk.height, put = (kind, at, node = null) => { if (at.every(Number.isFinite) && at[1] > -20) (out[kind] ??= []).push({ at, node }) }, heard = world.now.heard ?? {}, crowds = livingIn(stage).crowds
  for (const q of walk.creatures_()) if (SCENE[q.name]) put(SCENE[q.name], q.at, q.n)
  if (heard.midges?.[3] > .1) put('midge', heard.midges.slice(0, 3)); if (heard.marchers?.[3] > .15) put('marcher', heard.marchers.slice(0, 3)); if (!out.coiler && heard.coiler?.[3] > .05) put('coiler', heard.coiler.slice(0, 3))
  if (!crowds) return out; crowds.band?.forEach((p, i) => i % 6 === 3 && put('flock', p.slice(0, 3)))
  for (const { t } of crowds.list) { const how = ROWS[t.name], kind = CARD[t.name]; if (how) t.each((x, z, a, b) => put(how[0], [x, how[1] ? H(x, z) + how[1] : b, z])); else if (kind) { const all = t.where(); for (let i = 0; i < all.length; i += 4) put(kind, [all[i], all[i + 1] + .2 * all[i + 3], all[i + 2]]) } }
  // Whoever is too far away to be drawn is somewhere all the same: the herd, and the gliders of the shore.
  if (!out.moorling && crowds.grass) { const [x, , z] = crowds.grass.middle(walk.actor.who.clock); put('moorling', [x, H(x, z) + 1.3, z]) } if (!out.glider && heard.gliders) put('glider', heard.gliders.slice(0, 3))
  // Moths dance in the light, by day in the shafts of the wood, and at night around the lamps of the village.
  let spots = spotsOf.get(world); if (!spots) spotsOf.set(world, spots = mothSpots(world, H)); const h = walk.hour; for (const p of h > 19.4 || h < 5.8 ? spots.night : spots.day) put('moth', p.slice(0, 3)); return out
}
// Where is the nearest of what somebody eats, if it does not run away? [x, y, z], or null. tall: how large he is.
export function foodSpot(world, kind, [x, y, z], tall = 1) {
  const { grown, food } = WHO[kind]; if (food === 'air') return [x + 1.5 * tall, y + 3.2 * tall, z + .8 * tall]; if (!grown) return null; let best = null, least = 14 + 4 * tall
  for (const l of world.grown.layers) if (grown.test(l.name)) for (let i = 0; i < l.rows.length; i += 10) { const d = Math.hypot(l.rows[i] - x, l.rows[i + 2] - z); if (d < least && d > .5 * tall) { least = d; best = [l.rows[i], l.rows[i + 1] + (kind === 'leaves' ? .55 * (l.looks?.[l.rows[i + 7]]?.top ?? 6) * l.rows[i + 6] : .3), l.rows[i + 2]] } }
  return best
}
// #endregion
