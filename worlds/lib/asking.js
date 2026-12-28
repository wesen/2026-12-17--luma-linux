// "Why is this here?" Somebody points at a thing of the island and asks. The answer is a chain of reasons, and nobody has written it down as a chain: it is the graph of the world, walked backwards (systems.js).
// Here a thing that one can point at is turned into a question to the world, and what the world answers into sentences with places. A world that does not know its own graph yet is asked in a simpler way: for the rule of a layer, for what is around a spot, and for its history.
import { factsAt } from './reasons.js'
import { breathOf } from './breath.js'
import { pageOf, BUILT } from './logbook.js'
import { nameOf } from './lenskit.js'
import { WHO, arrowsOf, called, foodSpot, kindOfThing, lifeOf, saysOf, whereabouts, withoutThem } from './foodweb.js'
import { lifeOn } from './islandlife.js'
import { pastOf, reasons } from './whatwas.js'
import { sideOf } from './deskplan.js'

const Up = s => s[0].toUpperCase() + s.slice(1), dot = s => /[.!?]$/.test(s) ? s : s + '.', near = (list, [x, , z], far) => list.map(q => [Math.hypot((q.at[0]) - x, (q.at.length > 2 ? q.at[2] : q.at[1]) - z), q]).filter(([d]) => d < far).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null
const share = v => v > .75 ? 'nearly as much as anywhere' : v > .45 ? 'a lot' : v > .18 ? 'some' : v > .05 ? 'a little' : 'nearly nothing'

// #region question
// What is asked? hit: whom somebody points at (aiming.js). Gives { name, says, at: [x, y, z], kind, key, node }.
// spot: the point of the land that was meant, or of the thing, if it is as large as the scene.
export function questionOf(walk, hit, spot) {
  const { world } = walk; if (hit?.who) return { kind: 'animal', key: hit.who, name: Up(WHO[hit.who].one), says: '', at: hit.at, high: 1.4, who: hit.who }; if (hit?.thing) {
    const { node, name } = hit.thing, page = pageOf(name), m = node.matrix, ball = node.grown ? null : walk.ballOf(node), at = node.grown ? [m[12], m[13], m[14]] : [ball.at[0], ball.at[1] - ball.r * .5, ball.at[2]], wonder = world.wonders.find(w => walk.nodeOf(w) === node)
    const found = [...world.finds ?? [], ...world.secrets ?? []].length ? near(world.reasons ?? [], at, 7) : null; if (wonder) return { kind: 'wonder', key: wonder.key, name: wonder.title, says: wonder.says, at: [wonder.at[0], wonder.y, wonder.at[1]], high: Math.min(9, wonder.high * .5), wonder }
    if (node.grown) return { kind: 'plant', key: node.name, name: nameOf(hit.thing), says: page?.text ?? '', at, high: Math.min(5, node.high * .6), node }
    if (found?.why) return { kind: found.kind, key: found.key, name: found.title, says: '', at: found.at, high: 2, found }
    if (page?.group === 'lives') return { kind: 'animal', key: name, name: nameOf(hit.thing), says: page.text, at, high: Math.min(6, ball.r * 1.6), node, who: kindOfThing(name) }
    if (BUILT[name] && spot) return { kind: 'built', key: name, name: nameOf(hit.thing), says: BUILT[name].text, at: spot, high: .6, node }
    return { kind: BUILT[name] ? 'built' : 'thing', key: name, name: nameOf(hit.thing), says: BUILT[name]?.text ?? page?.text ?? '', at, high: Math.min(6, ball.r * 1.2), node }
  }
  if (!spot || hit?.kind === 'sky') return { kind: 'sky', key: 'sky', name: 'The sky', says: '', at: null }
  return { kind: hit?.kind === 'water' ? 'water' : 'land', key: 'land', name: hit?.kind === 'water' ? 'Water' : 'The land', says: '', at: spot.slice(0, 3), high: 1.4 }
}
// #endregion

// #region answers
// What the world itself says (because.js): a sentence, a place, and because, the list of its reasons with the best one first. Every one of them becomes one step of a chain (chain.js).
// turn, of: it is one of several reasons. change: with these options it would be different, and then(world) says whether it is.
const topOf = ({ layer, i, name }) => layer ? Math.min(5, .6 * (layer.looks?.[layer.rows[i + 7]]?.top ?? 2) * layer.rows[i + 6]) : name === 'plan' ? 8 : name === 'drift' ? 14 : 1.7
const stepOf = (all, turn, asks = false) => { if (typeof all[turn] === 'function') all[turn] = all[turn](); const node = all[turn]; return { says: dot((node.says || `${Up(node.name)} is ${node.value} here.`).replace(/^(Stand|Grow|Hang|Lie|Lean)s\b/, (_, w) => `It ${w.toLowerCase()}s`)), small: node.small || '', at: node.where ?? null, high: topOf(node), node, all, turn, of: all.length, asks, change: node.change ?? null, then: node.then ?? null } }
// Which line of the island stands behind such a step? Its name, as the graph on the desk knows it (deskgraph.js), or null for something that no line says.
export const lineOf = ({ node, event, trace }) => event !== undefined || trace !== undefined ? 'past' : node?.kind === 'life' ? 'life' : node?.name ?? null
// One question can be several. Whoever points at the land may want to know what it is made of, why it is so high, or why nothing grows there. walk.quick: the plants are not there yet, and nobody wants to wait for them (deskwhy.js).
function headsOf(walk, { kind, key, at, who, says }) {
  const { world } = walk, spot = at && [at[0], at[2]], ask = (what, where = spot) => where && world.why(what, where), list = kind === 'plant' ? [ask('plant')] : kind === 'wonder' ? [ask('wonder', key)] : kind === 'find' || kind === 'secret' ? [ask('find', key)] : kind === 'water' ? [ask('water')] : kind === 'region' ? [ask('region', key)] : kind === 'animal' ? [who && alive(walk, who, at)] : kind === 'built' ? [(w => w && { name: key, kind: 'once', says: `${says.match(/^[^.]*\./)[0]}`, small: '', where: at, because: [w] })(ask('way'))] : kind === 'land' ? [ask('soil'), ask('land'), ...walk.quick ? [] : (n => n && !n.layer ? [n] : [])(ask('plant'))] : [ask(kind)]
  const said = new Set(); return list.filter(n => n && !said.has(n.says) && said.add(n.says))
}
// Why does somebody live here? The sums of the island know it (ecology.js): what he eats, who hunts him, and what one would have to choose so that he were not there. A reason that costs some work is a lambda, and is worked out when somebody asks for it.
const point = (world, [x, , z]) => [x, Math.max(0, world.tables.height.at(x, z)), z], best = (list, at) => list?.map(q => [Math.hypot(q.at[0] - at[0], q.at[2] - at[2]), q.at]).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null
const FALLS = { nectar: 'Cups and flowers grow here, and there is nectar in them.', litter: 'Leaves fall from the trees, and what falls is not lost.', dead: 'Whoever dies on this island is food for somebody else. Nothing is thrown away.', wrack: 'The sea washes ashore what they live on, with every tide.' }
function alive(walk, kind, at, deep = 5) {
  const { world } = walk, life = lifeOf(world), [many, eats] = saysOf(life, kind), all = arrowsOf(life), one = (life.count()[kind] ?? 0) < 1.6, they = one ? 'it' : 'them', here = deep > 0 ? whereabouts(walk) : {}, ask = (what, p) => { try { return world.why(what, [p[0], p[2]]) } catch { return null } }
  const foods = all.filter(a => a.to === kind).map(({ from }) => () => {
    const { food, grown } = WHO[from]; if (!food) { const near = best(here[from], at); return { ...alive(walk, from, near ?? at, deep - 1), ...near ? {} : { where: null } } } if (food === 'air') { const d = ask('drift', at); return { name: from, kind: 'map', says: `What the shell breathes out comes down here, and ${one ? 'it lives' : 'they live'} on it.`, small: d?.says ?? '', where: at, because: d?.because ?? [] } }
    const spot = grown && foodSpot(world, from, at, 6) || null; return { name: from, kind: 'map', says: FALLS[from] ?? `${Up(called(from))} ${/s$/.test(called(from)) && from !== 'grass' && from !== 'nectar' ? 'grow' : 'grows'} here.`, small: '', where: spot ?? point(world, at), because: [from === 'wrack' ? ask('water', at) : from === 'dead' ? null : spot && ask('plant', spot)].filter(Boolean) }
  })
  const hunters = all.filter(a => a.from === kind).map(({ to }) => () => { const { says } = withoutThem(life, to), alone = (life.count()[to] ?? 0) < 1.6; return { name: to, kind: 'life', says: `${alone ? `The ${WHO[to].one} eats` : `${Up(called(to))} eat`} ${they}.`, small: says.find(s => s.includes(called(kind))) ?? 'But that changes little.', where: best(here[to], at), because: leversOf(world, to).slice(0, 1) } })
  return { name: kind, kind: 'life', says: [many, eats].filter(Boolean).join(' '), small: '', where: at, because: [...foods, ...deep > 0 ? [...hunters, ...leversOf(world, kind)] : []] }
}
const LEVERS = new WeakMap()
// Each slider of the desk on which somebody hangs: how far down until nobody of them is left? The ten rows of numbers say it quickly, and the maps of the island have the last word.
function leversOf(world, kind) {
  if (!world.change) return []; const { growth, swarms, giants, seed } = world.options, known = LEVERS.get(world) ?? LEVERS.set(world, new Map()).get(world); if (known.has(kind)) return known.get(kind); const then = w => (lifeOf(w).count()[kind] ?? 0) < .5, list = [['growth', growth, .3, .05, 'Growth'], ['swarms', swarms, 0, .1, 'The slider for swarms'], ['giants', giants, 0, .1, 'The slider for giants']].filter(([name, now, least]) => now > least && (lifeOn({}, { growth, swarms, giants, seed, [name]: least }).count()[kind] ?? 0) < .5).map(([name, now, least, step, title]) => () => {
    let v = null; for (let k = 1; now - k * step > least - 1e-6; k++) { const to = +(now - k * step).toFixed(2); if ((lifeOn({}, { growth, swarms, giants, seed, [name]: to }).count()[kind] ?? 0) < .5) { v = to; break } } while (v !== null && !then(world.change({ [name]: v }))) { v = +(v - step).toFixed(2); if (v < least - 1e-6) v = null }
    return { name, kind: 'param', says: Math.abs(now - 1) < .01 ? `${title} stands at its usual value.` : `${title} stands at ${+now.toFixed(2)}. Somebody has chosen that.`, small: v !== null ? `At ${v}, no ${WHO[kind].one} would live here.` : `Even if somebody turned it down as far as it goes, ${called(kind)} would still live here.`, where: null, because: [], ...v !== null && { change: { [name]: v }, then } }
  }); known.set(kind, list); return list
}
// next: the best reason for the last sentence. other: another one, in place of the last sentence.
const fromGraph = heads => ({
  next: told => { const last = told.at(-1); if (!last) return stepOf(heads, 0, true); return last.node.because?.length ? stepOf(last.node.because, 0) : null },
  other: told => { const last = told.at(-1); return last && last.of > 1 ? stepOf(last.all, (last.turn + 1) % last.of, last.asks) : null },
})
// Around whom does something grow? A layer says it in its rule, and then the nearest one of those is asked next.
const hostOf = (world, why, [x, y, z]) => { const names = why?.match(/(?:around|on top of|the edge of) ([\w ]+?)(?:, not farther|, in patches|\.|$)/)?.[1]?.split(' and ') ?? []; let best = null, least = 30; void y; for (const l of world.grown?.layers ?? []) if (names.includes(l.name)) for (let i = 0; i < l.rows.length; i += 10) { const d = Math.hypot(l.rows[i] - x, l.rows[i + 2] - z); if (d < least) { least = d; best = { layer: l, at: [l.rows[i], l.rows[i + 1], l.rows[i + 2]] } } } return best }
const ruleOf = why => { const w = (why ?? '').replace(/\s*How dense:.*$/s, '').replace(/\.\s*$/, ''); return w ? `It ${w[0].toLowerCase()}${w.slice(1)}.`.replace(/^It at least/, 'They keep apart: at least').replace(/^It stands/, 'It stands') : 'It grows wherever its rule lets it.' }

// Without a graph: what one can know about the spot, from the nearest reason to the farthest one.
function* simply(walk, q) {
  const { world } = walk, F = q.at ? factsAt(world, [q.at[0], q.at[2]]) : null, R = F && world.regions.find(r => r.key === F.region), B = breathOf(world); let deep = false
  if (q.kind === 'sky') { yield { says: 'The sky is no thing. Every point of it is worked out from where one looks and from the hour.', at: null }; yield { says: `It is ${Math.floor(walk.hour)} o'clock on this island, and you can turn that at the sun on the upper right.`, at: null, end: true }; return }
  if (q.kind === 'plant') {
    const layer = q.node.layer ?? world.grown.layers.find(l => l.name === q.node.name && l.of === q.node.region); yield { says: ruleOf(layer?.why), at: q.at, high: q.high, small: q.says.match(/^[^.]*\./)?.[0] ?? '' }
    let host = hostOf(world, layer?.why, q.at); for (let k = 0; host && k < 3; k++) { yield { says: `${Up(nameOf({ name: host.layer.name }))} is here for a reason of its own. ${ruleOf(host.layer.why)}`, at: host.at, high: 4 }; host = hostOf(world, host.layer.why, host.at) } deep = true
  } else if (q.found) yield { says: dot(q.found.why), at: q.at, high: q.high }
  else if (q.kind === 'wonder') { yield { says: q.says, at: q.at, high: q.high }; if (world.options.wonders?.[q.key]) { yield { says: 'It stands exactly here because somebody has carried it here, on the map of the desk.', at: q.at, high: q.high, end: true }; return } if (R) yield { says: `${R.title} has kept this spot free for it: nothing grows close to it, and the land below it is level, so that one sees it from the way.`, at: R.at, high: 8, end: true }; return }
  else if (q.kind === 'animal') { yield { says: q.says.match(/^[^.]*\./)?.[0] ?? 'It lives here.', at: q.at, high: q.high }; yield { says: R ? `It lives in this region, because the region has asked for it: ${R.title}.` : 'It lives here.', at: R ? R.at : q.at, high: 8 }; deep = true }
  else if (q.kind === 'water') { yield { says: 'Wherever the land lies lower than the sea, there is water.', at: q.at }; const up = world.options.water; yield { says: up ? `The sea stands ${Math.abs(up)} m ${up > 0 ? 'higher' : 'lower'} than usual. Somebody has chosen that on the desk.` : 'The sea stands as high as usual. On the desk one can raise it, and then the map changes at once.', at: null, end: true }; return }
  else if (q.kind === 'land') { yield { says: `It is ${Math.max(0, F.height).toFixed(1)}\u00a0m high here${F.hill > 1.2 ? ', on a rise' : F.hill < -1.2 ? ', in a hollow' : ''}. Every point of the land is a mixture of the regions around it.`, at: q.at }; if (R) yield { says: `Here ${R.title} counts most. ${R.says}`, at: R.at, high: 8 } ; deep = true }
  else yield { says: q.says || 'A line in the description of this world has put it here.', at: q.at, high: q.high }
  // What people have left has reasons in what has happened here, and those are the matter of another lens.
  if (!deep || !F) { if (!['wonder', 'water'].includes(q.kind)) yield { says: 'Behind that lies what has happened on this island. The lens “Story” knows more about it.', at: null, end: true }; return }
  // For whatever grows and lives, the last reasons are the same: what falls here, who breathes it out, and who has chosen the wind.
  const lee = F.drift >= .18, { wind } = world.options; yield { says: `Of what the shell breathes out, ${share(F.drift)} comes down here${lee ? ', and whatever grows here lives on it' : ''}.`, at: q.at, high: 2 }
  yield { says: lee ? `Seen from the wind, this place lies behind the shell, ${F.shell}\u00a0m away from its middle.` : 'This is the side from which the wind comes, and what the shell breathes out goes the other way.', at: [0, 30, 0], high: 30 }
  yield { says: wind === 0 ? 'There is no wind at all. Somebody has chosen that on the desk.' : `The wind comes from the ${sideOf(world.chart?.plan?.from ?? 270)}${wind > 1.4 ? ', and it is strong' : ''}. ${wind === 1 ? 'How strong it is, one can choose on the desk.' : 'Somebody has chosen on the desk how strong it is.'}`, at: [-190 * B.wind.to[0], null, -190 * B.wind.to[1]], high: 12, end: true }
}
// What people have left has its reasons in what has happened here (whatwas.js). Whoever asks about a thing beside which something of it lies has seen it now, as with the lens "Story". Then the chain goes on through the events, as far as he knows them.
function history(walk, q) {
  const { world, book, explore } = walk; if (!book || !['thing', 'built'].includes(q.kind) || !q.at) return null; const h = pastOf(world), [far, i] = h.traces.map((t, i) => [Math.hypot(t.at[0] - q.at[0], t.at[1] - q.at[2]), i]).sort((a, b) => a[0] - b[0])[0] ?? [99]; if (far > 8) return null
  const seen = book.traces(explore.place); if (!seen.has(i)) { seen.add(i); book.store() } const next = reasons(h, seen, h.traces[i]), first = { says: dot(q.says.match(/^[^.]*\./)?.[0] ?? (q.says || q.name)), at: q.at, high: q.high }; return { next: told => told.length ? next(told.slice(1)) : first }
}
// One sentence after the other, for a chain (chain.js).
export function answersTo(walk, q) {
  const { world } = walk; if (world.why && q.kind !== 'sky') try { const heads = headsOf(walk, q); if (heads.length) return fromGraph(heads) } catch (e) { console.warn('the world does not know why:', e.message) }
  try { const past = history(walk, q); if (past) return past } catch (e) { console.warn(e.message) }
  const source = simply(walk, q), all = []; return { next: told => { while (all.length <= told.length) { const { value, done } = source.next(); if (done) return null; all.push(value) } return all[told.length] } }
}
// #endregion
