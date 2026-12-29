// Works: from a purpose to a machine.
// A plan is a list of modules, each with the reason why it is there. A body puts them on sockets. The result is an ordinary
// grammar, so it can be printed, changed, grown old and crossed like every other one.
import { asks, fail, nearest, stateOf, random } from './core.js'
import { rules } from './grow.js'
import * as gear from './gear.js'

const cap = name => name[0].toUpperCase() + name.slice(1)
const CATALOG = ['footing', 'hub', 'tank', 'truss', 'coil', 'bellows', 'cabin', 'halo', 'dish', 'horn', 'organ', 'vane', 'pane', 'signal', 'cup', 'gauge', 'ladder']
const known = () => CATALOG.map(name => { const s = stateOf(gear[name]()); return { name, gives: s.provides, needs: s.wants } })

// #region plan
// What is missing? Take one need after another and add a module that gives it. Then the needs of that module are missing as well.
export function plan(wants, { modules = known(), choose = able => able[0] } = {}) {
  const list = [], missing = wants.map(need => ({ need, who: null }))
  while (missing.length) {
    const { need, who } = missing.shift(), there = list.find(m => m.gives.includes(need))
    if (there) { there.reasons.push({ need, who }); continue }                       // somebody gives it already
    const able = modules.filter(m => m.gives.includes(need))
    if (!able.length) { const words = [...new Set(modules.flatMap(m => m.gives))], near = nearest(need, words); fail('E210', `no module gives '${need}'`, near ? `Did you mean '${near}'?` : `They give ${words.join(', ')}.`) }
    const m = choose(able, need)
    list.push({ ...m, reasons: [{ need, who }] })
    for (const next of m.needs) missing.push({ need: next, who: m.name })
  }
  return list
}
// #endregion

const reason = m => m.reasons.map(({ need, who }) => who ? `the ${who} needs ${need}` : `it was asked for ${need}`).join(', and ')
// What carries stands in this order, from the ground up. Heavy things are low.
const ORDER = ['tank', 'cabin', 'bellows', 'coil', 'truss', 'halo'], CROWNS = ['dish', 'horn', 'organ']

// #region machine
// A machine for a purpose, such as machine(['hearing', 'light'], { seed: 3 }). legs is how many legs it stands on, and 0 gives it a block.
// The plan says which modules there are. Where they go is tried out: if two of them pass through each other, other places are drawn.
export const machine = asks('machine', { seed: 1, legs: null }, (wants, { seed, legs }) => {
  const rng = random('machine/' + seed), stands = legs ?? rng.pick([0, 0, 3]), list = plan([...new Set(['ground', ...wants])], { choose: (able, need) => need === 'ground' ? able[stands ? 1 : 0] : rng.pick(able) })
  let best = null, least = Infinity
  for (let k = 0; k < 60 && least; k++) {
    const made = assemble(list, stands, k ? random(`machine/${seed}/${k}`) : rng, k > 0), lost = made.tree().length - made.solid().tree().length
    if (lost < least) { best = made; least = lost }
  }
  return best
})
// #endregion

// Put the modules of a plan on sockets. free: also try other directions, a wider deck, and a post that lifts what is above it.
function assemble(list, stands, rng, free) {
  const nodes = {}, add = (key, options, why) => { let name = cap(key), n = 2; while (nodes[name]) name = cap(key) + n++; return nodes[name] = { name, key, options, why, on: [] } }
  const has = name => list.find(m => m.name === name), hang = (node, socket, kids, how = {}) => node.on.push({ socket, kids, how }), any = free ? () => ({ turn: rng.int(0, 7) * 45 }) : () => ({})
  const paints = rng.pick([['flower', 'petal'], ['petal', 'straw'], ['straw', 'red'], ['mint', 'flower'], ['water', 'petal'], ['red', 'straw']])

  // From the ground up: the base, then everything that carries.
  const base = stands ? add('hub', { legs: stands, high: rng.pick([3, 3.5, 4]) }, 'everything else needs ground') : add('footing', { wide: rng.pick([2.25, 2.5, 3]) }, 'everything else needs ground')
  if (stands) hang(base, 'hip', add('leg', { high: base.options.high, reach: rng.pick([1.75, 2.25, 2.75]) }, 'the hub cannot stand by itself').name)
  let top = base, height = stands ? base.options.high + .9 : .75
  const lift = (key, options, why, high) => { const node = add(key, options, why); hang(top, 'top', node.name, any()); top = node; node.foot = height; height += high; return node }
  const trunk = ORDER.filter(has), sizes = {
    tank: () => { const high = rng.pick([2, 2.5, 3]); return [{ wide: rng.pick([1.75, 2, 2.5]), high }, high] }, cabin: () => [{ paint: paints[0] }, 2.25], bellows: () => [{ high: 1.5, paint: paints[1] }, 1.5],
    coil: () => { const high = rng.pick([1.25, 1.75]); return [{ high, paint: paints[1] }, high] }, truss: () => { const high = rng.pick([2, 2.5, 3, 3.5]); return [{ high, end: rng.pick([.8, 1]) }, high] }, halo: () => [{ wide: rng.pick([3.5, 4.5]), paint: paints[1] }, .75],
  }
  for (const key of trunk) { const [options, high] = sizes[key](); lift(key, options, reason(has(key)), high) }

  // Small things that need height or sun stand on a deck. A single one gets by with an arm.
  const small = ['vane', 'pane', 'signal', 'cup'].filter(has), sides = Object.values(nodes).filter(n => ['tank', 'truss', 'cabin'].includes(n.key)).map(n => ({ n, free: n.key === 'cabin' ? [0, 1, 2] : [0, 1, 2, 3] }))
  const beside = (key, options, why, low) => { const place = (low ? sides : [...sides].reverse()).find(s => s.free.length); if (!place) return false; const k = place.free.splice(rng.int(0, place.free.length - 1), 1)[0], node = add(key, options, why); hang(place.n, `side#${k}`, node.name); node.foot = place.n.foot; return node }
  const own = { vane: () => ({ wide: rng.pick([1.75, 2.25]), paint: paints[1] }), pane: () => ({}), signal: () => ({}), cup: () => ({ paint: paints[0] }) }, crowns = CROWNS.filter(has)
  if (small.length > 1 || small.length && !sides.length) {
    const deck = lift('deck', { wide: free ? rng.pick([3.5, 4.5, 5]) : 3.5 }, `it holds the ${small.join(' and the ')} up where they can work`, .75), names = small.map(key => add(key, own[key](), reason(has(key))).name)
    const rim = small.length === 2 ? [names[0], null, names[1]] : names.length === 3 ? names : [names[0], names[1], null, names[2], names[3], null], first = free ? rng.int(0, 5) : 0
    if (free) names.forEach((name, i) => hang(deck, `rim#${(first + Math.round(i * 6 / names.length)) % 6}`, name, { turn: rng.int(0, 11) * 30 })); else hang(deck, 'rim', rim)
    if (free && crowns.length && rng.chance(.6)) lift('truss', { high: rng.pick([2, 2.5, 3]), end: .8 }, `it lifts the ${crowns[0]} above the ${small.join(' and the ')}`, 2)
  } else for (const key of small) { const arm = beside('arm', free ? { long: rng.pick([.75, 1.25]) } : {}, `it leads the pipe of the ${key} upwards`); hang(arm, 'end', add(key, own[key](), reason(has(key))).name, free ? { turn: rng.int(0, 11) * 30 } : key === 'vane' ? { turn: 180 } : {}) }                     // the tail of a vane points away from the tower
  if (has('gauge')) { const tank = sides.find(s => s.n.key === 'tank'); hang(tank.n, `side#${tank.free.shift()}`, add('gauge', {}, reason(has('gauge'))).name) }
  if (has('ladder')) { const room = sides.find(s => s.n.key === 'cabin'), k = room.free.pop(); hang(room.n, `side#${k}`, add('ladder', { high: Math.max(1, room.n.foot + .75) }, reason(has('ladder'))).name) }

  // What the machine was built for comes last, and highest.
  const crown = (key, carrier, socket) => {
    if (key === 'organ') return hang(carrier, socket, add('organ', { pipes: rng.pick([7, 9, 11]), high: rng.pick([3, 3.5, 4]) }, reason(has('organ'))).name)
    const fork = add('yoke', {}, `the ${key} has to turn, and hangs in a pin`), head = add(key, key === 'dish' ? { wide: rng.pick([3.5, 4, 4.5]) } : { long: rng.pick([2.5, 3]), wide: rng.pick([2, 2.5]), paint: paints[0] }, reason(has(key)))
    hang(carrier, socket, fork.name, any()); hang(fork, 'axle', head.name, { tilt: rng.pick([25, 40, 55]), turn: rng.pick([0, 45, -45]) })
  }
  if (crowns.length === 1) crown(crowns[0], top, 'top')
  else if (crowns.length > 1) { const bar = lift('crossbar', { long: 4.5 }, `there is room for the ${crowns[0]} and the ${crowns[1]}`, 1); crown(crowns[0], bar, 'end#0'); crown(crowns[1], bar, 'end#1'); if (crowns[2]) crown(crowns[2], bar, 'top'); else hang(bar, 'top', add('cap', { paint: paints[0] }, 'it keeps the rain out').name) }
  else hang(top, 'top', add('cap', { paint: paints[0] }, 'it keeps the rain out').name)

  // Every node becomes a rule, and every rule can be printed.
  const show = v => Array.isArray(v) ? `[${v.map(show).join(', ')}]` : typeof v === 'string' ? `'${v}'` : String(v), braces = o => { const e = Object.entries(o).filter(([k, v]) => v !== null && v !== undefined && !(k === 'turn' && !v)); return e.length ? `{ ${e.map(([k, v]) => `${k}: ${show(v)}`).join(', ')} }` : '' }
  const table = Object.fromEntries(Object.values(nodes).map(({ name, key, options, on }) => {
    const lines = on.map(({ socket, kids, how }) => ({ socket, kids, how, why: nodes[[kids].flat()[0]].why }))
    const rule = it => lines.reduce((p, { socket, kids, how, why }) => p.attach(socket, kids, { ...how, why }), it.build(gear[key](options)))
    rule.text = `it => it.build(gear.${key}(${braces(options)}))${lines.map(({ socket, kids, how }) => `\n    .attach('${socket}', ${show(kids)}${braces(how) && ', ' + braces(how)})`).join('')}`
    return [name, rule]
  }))
  return rules(base.name, table).limit(20)
}
