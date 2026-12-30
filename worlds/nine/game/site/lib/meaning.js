// What the words mean. This file looks at the language of the library from outside. It opens a scene on every level between its text and its
// picture, follows one copy or one value through all of them, and asks whether two ways to the same world agree. Chapter 21 explains it.
import { api, asks, part, live, arrangement, compile, stateOf, kindOf, resolve, reader, compose, multiply, identity, random, hash, noise, fail, nearest } from './core.js'
import { place, placed, Stage, ROWS } from './stage.js'
import { palettes } from './palettes.js'
import { partAndPlace } from './judge.js'
import { orb } from './shapes.js'
import { times } from './forms.js'
import { veins, rootwork } from './veins.js'

// ---------------------------------------------------------------- the meaning of a part, on one page

const BEFORE = { t: 0, pointer: { at: { x: 99, y: 0, z: 99 }, on: false }, near: () => [], noise }          // what a live lambda reads before the world runs
// #region unfold
// What a description means: a list of copies. This is the library once more, without everything that makes it fast: no sliders that move,
// no tiles, no land that a group follows.
//   frame, address         where this copy stands, and what it is called
//   fields, up, level, p   what comes down to it from above
//   spot                   its number i of n, and u, how far along the one that emits it
//   all                    everybody who stands there already, for over() and find()
// BEFORE is what a live lambda reads before anything has moved, and reader() makes a function of a field, a number or a lambda.
export function unfold(what, { frame = identity(), address = '/' + what.name, fields = {}, up = null, level = 0, p = {}, spot = { i: 0, n: 1 }, all = [], seed = 1 } = {}) {
  const s = stateOf(what), known = { ...fields, ...s.fields }, [x, y, z] = frame.slice(12), { i, n } = spot
  const at = new Proxy({ x, y, z }, { get: (here, name) => here[name] ?? reader(known[name])(x, z, y) })
  const around = { ...BEFORE, ...spot, part: what, at, up, level, p, k: n > 1 ? i / (n - 1) : 0, find: name => all.filter(c => c.name === name || c.alias === name) }
  if (s.state || s.acts.length) around.self = { at: { x, y, z }, velocity: { x: 0, y: 0, z: 0 }, ...s.state }

  // 1. Every setting becomes a value. A lambda gets random numbers that belong to this address and this setting.
  const say = key => resolve(s.set[key], { ...around, rng: random(`${seed}${address}:${key}`) })
  if (s.skips?.includes(i) || 'where' in s.set && !say('where')) return []
  const said = Object.fromEntries(Object.keys(s.set).map(key => [key, say(key)]))
  const { turn = 0, tilt = 0, roll = 0, lift = 0, push = 0, size = 1, follow } = said
  const start = follow ? multiply(frame, follow.length === 16 ? follow : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...follow, 1]) : frame          // follow is a whole frame of 16 numbers, or only a position

  // 2. This copy.
  const copy = { name: s.name, alias: s.alias ?? s.name, address, path: address, around, said, matrix: compose(start, turn, tilt, roll, lift, push, size), shape: said.shape, spine: said.shape?.spine }
  all.push(copy)

  // 3. Every line, and every spot of it. A line that looks for somebody waits until they stand there.
  const count = {}, lines = s.emits.map(({ child, where, configure }, j) => {
    let kid = kindOf(child) === 'string' ? above(around, child) : kindOf(child) === 'function' ? child({ ...around, rng: random(`${seed}${address}:child${j}`) }) : child
    if (configure) kid = configure(kid, around)
    const { alias = kid.name, limit } = stateOf(kid), again = kindOf(child) === 'string', { refs, frames } = stateOf(where)
    count[alias] = (count[alias] ?? 0) + 1
    return { kid, alias, limit, again, refs, frames, called: `${address}/${alias}${count[alias] > 1 ? '~' + count[alias] : ''}` }
  })
  return [copy, ...inTurn(lines).flatMap(({ kid, limit, again, frames, called }) => {
    const deep = again ? level + 1 : limit ? 0 : level
    if (again && deep > resolve(limit ?? 5, around)) return []
    const stream = key => random(`${seed}${called}:${key}`), find = name => name === copy.name || name === copy.alias ? [copy] : around.find(name)
    const spots = frames({ ...around, host: copy, find, stream, get rng() { return this.own ??= stream('count') } })
    return spots.flatMap(({ m, id, world, host, ...more }, i) => unfold(kid, {
      frame: world ? m : multiply(copy.matrix, m), address: `${called}#${id ?? i}`,
      fields: known, up: host?.around ?? around, level: deep, p, spot: { i, n: spots.length, ...more }, all, seed,
    }))
  })]
}
const above = (c, name) => { const { alias } = stateOf(c.part); return c.part.name === name || alias === name ? c.part : above(c.up, name) }
// Take whichever line is ready next: nobody whom it looks for may still be waiting.
function inTurn(lines) { const done = [], left = [...lines]; while (left.length) done.push(...left.splice(Math.max(0, left.findIndex(l => l.refs.every(r => !left.some(o => o.alias === r)))), 1)); return done }
// #endregion

// ---------------------------------------------------------------- a scene on all its levels

const FROM = Symbol('from'), round = v => typeof v === 'number' ? +v.toFixed(4) : v
const build = (s, values = {}, seed = s.where.state.seed) => { const w = s.where.state; return compile(s.part, { seed, ground: w.ground ?? w.base, habitat: w.habitat, values }) }
const graphOf = s => s.memo.graph ??= build(s, s.values)
const copies = g => { const all = []; if (g.tree) g.each(n => all.push(n)); return all }

// One entry for every surface: one order to the graphics card, with a row of numbers for every copy that has this surface.
const ordersOf = s => s.memo.orders ??= (() => { const all = new Map(); for (const n of copies(graphOf(s))) if (n.shape) { if (!all.has(n.shape)) all.set(n.shape, []); all.get(n.shape).push(n) } return [...all].map(([shape, nodes], k) => ({ number: k + 1, shape, nodes })) })()
const placeIn = (s, node) => { const o = ordersOf(s).find(o => o.shape === node.shape); return o ? [o.number, o.nodes.indexOf(node) + 1] : null }

// The row of a copy, exactly as the stage writes it: 31 numbers. The first twelve are its frame, line by line: x of the three arrows and of the middle, then y, then z.
const PARTS = { iA: 'x', iB: 'y', iC: 'z', iTint: 'tint', iShade: 'shade', iTip: 'fade', iData: 'marks', iSway: 'sway', iRise: 'rise' }
const rowOf = (s, node) => {
  const w = placed(s.where.state, { t: 0, p: graphOf(s).values }), paper = { palette: typeof w.palette === 'string' ? palettes[w.palette] ?? palettes['Spore Reach'] : w.palette }, desk = { moving: [], acting: [], bright: new Set() }
  for (const n of line(node)) Stage.prototype.prepare.call(desk, n)          // how much it bends in the wind comes from below
  const attributes = Object.fromEntries(ROWS.map(([name, size]) => [name, { array: new Float32Array(size) }]))
  Stage.prototype.row.call(null, { attributes }, 0, Stage.prototype.dress.call(paper, node))
  return Object.fromEntries(ROWS.map(([name]) => [PARTS[name], [...attributes[name].array].map(round)]))
}
// All rows, order after order: everything that the graphics card gets to know about the copies.
const rowsOf = s => ordersOf(s).flatMap(o => o.nodes.map(n => ({ address: n.path, order: o.number, row: rowOf(s, n) })))
const line = node => { const all = []; for (let n = node; n; n = n.up) all.unshift(n); return all }

// Who emitted this copy? The address says it: everything in front of the last name.
const emitterOf = address => { const k = address.lastIndexOf('/'); return k > 0 ? address.slice(0, k) : null }
const nodeAt = (s, address) => {
  const all = s.memo.by ??= new Map(copies(graphOf(s)).map(n => [n.path, n]))
  if (all.has(address)) return all.get(address)
  // Go down as far as the address is right, and then look for the nearest name.
  const words = String(address).split('/').slice(1); let good = ''
  for (const w of words) { if (!all.has(`${good}/${w}`)) break; good += '/' + w }
  const next = [...all.keys()].filter(a => emitterOf(a) === (good || null)).map(a => a.slice(good.length + 1)), wrong = words[good.split('/').length - 1] ?? '', near = nearest(wrong, next)
  fail('E153', `no copy has the address ${address}`, good ? near ? `Did you mean ${good}/${near}?` : `In ${good} there are ${next.slice(0, 8).join(', ')}${next.length > 8 ? ' …' : ''}.` : `Every address begins with ${[...all.keys()][0]}.`)
}

// Which line of the program has said this? The lab listens while it reads a program (scribe).
const saidAt = (state, word, nth = -1) => (state.said ?? []).filter(([w]) => w === word).at(nth)?.[1] ?? null
const textAt = (s, line) => line && s.text ? s.text.split('\n')[line - 1]?.trim() ?? null : null

// ---------------------------------------------------------------- one value

// #region ask
// Call a lambda once more for the same copy, with a context that writes down everything that is read.
function askedBy(lambda, node, key) {
  const c = node.context, read = new Set(); let draws = 0
  c.setting = key
  const under = (name, thing) => new Proxy(thing, { get: (o, word) => { if (typeof word === 'string') read.add(`${name}.${word}`); return o[word] } })
  const rng = Object.assign((...a) => { draws++; return c.rng(...a) }, { int: (...a) => { draws++; return c.rng.int(...a) }, pick: l => { draws++; return c.rng.pick(l) }, chance: q => { draws++; return c.rng.chance(q) } })
  const value = lambda(new Proxy(c, { get: (o, name) => {
    if (typeof name === 'symbol') return o[name]
    if (name === 'rng') return rng
    if (name === 'at' || name === 'p' || name === 'up' && o.up || name === 'tile') return under(name, o[name])
    read.add(name); return o[name]
  } }))
  return { value, read: [...read, ...draws ? ['rng'] : []], draws }
}
// #endregion

// Where does at.damp come from? From the nearest copy above that has brought the field along, or from the place.
const giver = (node, name) => { for (let a = node; a; a = a.up) if (name in a.part.fields) return a.path; return 'the place' }
const KINDS = { function: 'a lambda', field: 'a field', param: 'a slider', live: 'a live lambda', number: 'a number', string: 'a name', list: 'a list', shape: 'a surface', arrangement: 'an arrangement', boolean: 'yes or no' }
const plain = (v, deep = 0) => { const k = kindOf(v); return k === 'number' ? String(round(v)) : k === 'string' ? `'${v}'` : k === 'list' ? `[${v.slice(0, 4).map(q => plain(q, 1)).join(', ')}${v.length > 4 ? ', …' : ''}]` : k === 'function' ? String(v).replace(/\s+/g, ' ').slice(0, 90) : k === 'live' ? `live(${plain(stateOf(v).lambda)})` : k === 'param' ? `param('${v.name}')` : k === 'shape' ? `a ${stateOf(v).label ?? 'surface'}` : k === 'object' && v?.a !== undefined ? `blend(${plain(v.a)}, ${plain(v.b)}, ${round(v.t)})` : KINDS[k] ?? k }

// Which of its three arrows, and does its middle, depend on this word? Change the value a little and see what moves.
const MOVES = ['turn', 'tilt', 'roll', 'lift', 'push', 'size', 'follow'], ARROWS = ['right', 'up', 'front', 'middle'], arrow = (m, k) => [0, 1, 2].map(i => round(m[4 * k + i]))
const local = ({ turn = 0, tilt = 0, roll = 0, lift = 0, push = 0, size = 1 }) => compose(identity(), turn, tilt, roll, lift, push, size)
const moves = ({ move, matrix }, word) => {
  const v = move[word], one = local(move), two = local({ ...move, [word]: Array.isArray(v) ? v.map(x => x + .01) : v + .01 })
  return Object.fromEntries(ARROWS.map((name, k) => [name, k]).filter(([name, k]) => word === 'follow' ? v.length === 16 || name === 'middle' : [0, 1, 2].some(i => Math.abs(one[4 * k + i] - two[4 * k + i]) > 1e-9)).map(([name, k]) => [name, arrow(matrix, k)]))
}
const COLUMNS = { tint: ['tint'], shade: ['shade'], fade: ['fade'], glow: ['marks'], grain: ['marks'], marks: ['marks'], sway: ['sway'], tone: ['marks'], darker: ['marks'], wear: ['marks'] }
function why(s, address, word) {
  const node = nodeAt(s, address), { set } = node.part, all = [...Object.keys(set)]
  if (!(word in set)) fail('E154', `nobody has said anything about the ${word} of ${address}`, all.length ? nearest(word, all) ? `Did you mean ${nearest(word, all)}?` : `Its settings are ${all.join(', ')}.` : 'It has no settings at all.')
  const given = set[word], kind = kindOf(given), value = word === 'where' ? true : word in node.move ? node.move[word] : word === 'shape' ? node.shape : node.paint[word]
  const lambda = kind === 'function' ? given : kind === 'live' ? stateOf(given).lambda : null, asked = lambda ? askedBy(lambda, node, word) : { read: kind === 'param' ? [`p.${given.name}`] : kind === 'field' ? ['at.x', 'at.z'] : [], draws: 0 }
  const at = saidAt(node.part, word), from = Object.fromEntries(asked.read.filter(r => /^at\.(?![xyz]$)/.test(r)).map(r => [r, giver(node, r.slice(3))]))
  const columns = COLUMNS[word] ?? [], full = node.shape && columns.length ? rowOf(s, node) : null
  const row = full ? Object.fromEntries(columns.map(c => [c, full[c]])) : node.shape && MOVES.includes(word) ? moves(node, word) : null
  return told({
    address: node.path, word, value, kind: KINDS[kind] ?? kind, given: plain(given), line: at, text: textAt(s, at), read: asked.read, from, draws: asked.draws,
    random: asked.draws ? `${s.where.state.seed}${node.path}:${word}` : null, row,
  }, w => [
    `${w.word} of ${w.address} is ${plain(w.value)}`, `  said by    ${w.given}${w.line ? `, in line ${w.line}` : ''}`, w.read.length && `  has read   ${w.read.map(r => w.from[r] ? `${r} (from ${w.from[r]})` : r).join(', ')}`,
    w.random && `  has drawn  ${w.draws} random number${w.draws > 1 ? 's' : ''}, beginning at ${w.random}`, w.row && `  goes to    ${Object.entries(w.row).map(([c, v]) => `${c} ${v.join(' ')}`).join(', ')}`,
  ])
}
// An answer is plain data. .print() writes it down for a person.
const told = (data, lines) => Object.defineProperty(data, 'print', { value: () => lines(data).filter(Boolean).join('\n') })

// ---------------------------------------------------------------- one copy

function at(s, address) {
  const node = nodeAt(s, address), g = graphOf(s), up = emitterOf(node.path), emitter = up ? s.memo.by.get(up) : null, nth = node.line?.nth, said = emitter && nth !== undefined ? saidAt(emitter.part, 'emit', nth) : null, order = node.shape ? placeIn(s, node) : null, c = node.context
  const given = Object.keys(node.part.set).filter(k => k !== 'where')
  return told({
    address: node.path, name: node.alias, emitter: up, host: node.up && node.up.path !== up ? node.up.path : null, line: said, text: textAt(s, said), from: node.site?.id ?? null, i: c.i, n: c.n, level: c.level,
    stands: [12, 13, 14].map(k => round(node.matrix[k])), settings: Object.fromEntries(given.map(k => [k, k in node.move ? node.move[k] : k === 'shape' ? node.shape : node.paint[k]])), said: Object.fromEntries(given.map(k => [k, KINDS[kindOf(node.part.set[k])] ?? kindOf(node.part.set[k])])),
    fields: [...new Set(line(node).flatMap(a => Object.keys(a.part.fields)))], emits: node.lines.map(l => ({ line: l.site?.id ?? 'put there while it ran', copies: l.kids.length })), order, orders: ordersOf(s).length, row: node.shape ? rowOf(s, node) : null, node,
  }, w => [
    w.address, `  text        ${w.text ? `${w.line}: ${w.text}` : w.line ? `line ${w.line}` : 'not known'}`, `  description part('${node.name}')${given.map(k => ` .${k}(${plain(node.part.set[k])})`).join('')}`.slice(0, 200),
    `  copy        ${w.i + 1} of ${w.n}, emitted by ${w.emitter ?? 'nobody'}${w.host ? `, on ${w.host}` : ''}, stands at ${w.stands.join(', ')}`, w.order ? `  order       ${w.order[0]} of ${w.orders}, row ${w.order[1]}` : '  order       none, because it has no surface', w.row && `  row         ${Object.values(w.row).flat().join(' ')}`,
  ])
}

// ---------------------------------------------------------------- what depends on a slider

// #region reads
// Which lines have to run again when a slider moves, and why? Begin with those that read it, and go on until nothing new is found.
function readsOf(s, name) {
  const g = graphOf(s), { sites } = g
  if (!(name in g.values)) fail('E155', `no slider is called '${name}'`, Object.keys(g.values).length ? `The sliders are ${Object.keys(g.values).join(', ')}.` : 'This scene has no sliders.')
  const found = new Map(sites.filter(l => l.reads.has(name)).map(l => [l, { line: l.id, round: 1, because: `reads p.${name}` }]))
  for (let round = 2, grew = true; grew; round++) {
    grew = false; const known = [...found.keys()]
    for (const l of sites) {
      if (found.has(l)) continue
      const inside = known.find(d => d.id === l.up), host = known.find(d => l.refs.has(d.name) || d.makes.some(n => l.refs.has(n)))
      if (inside || host) { found.set(l, { line: l.id, round, because: inside ? `is inside of ${inside.id}` : `stands on ${host.name}` }); grew = true }
    }
  }
  return [...found.values()]
}
// #endregion

// ---------------------------------------------------------------- two ways to the same world

const lookOf = (k, v) => typeof v === 'function' ? 'ƒ' : v && typeof v === 'object' && !Array.isArray(v) && stateOf(v) ? kindOf(v) : v
const mark = (n, paint = n.paint, surface = true) => `${n.matrix.map(v => { const q = Math.round(v * 1e5) / 1e5; return q === 0 ? 0 : q })} ${JSON.stringify(Object.fromEntries(Object.entries(paint).filter(([k]) => k !== 'shape').sort(([a], [b]) => a < b ? -1 : 1)), lookOf)} ${surface && n.shape ? n.shape.mesh().index.length : ''}`
// Two lists of copies, compared address by address. Gives the first one that is different, or null.
function differ(a, b, of = mark) {
  const A = new Map(a.map(n => [n.path, n])), B = new Map(b.map(n => [n.path, n]))
  for (const [path, n] of A) { const m = B.get(path); if (!m) return { address: path, how: 'only on the first way' }; if (of(n) !== of(m)) return { address: path, how: 'not the same' } }
  for (const path of B.keys()) if (!A.has(path)) return { address: path, how: 'only on the second way' }
  return null
}
// Settings that are live belong to a moment, not to a build. They are left out of the comparison, with everything below them.
const still = g => { const all = [], go = n => { if (n.live.length) return; all.push(n); n.lines.forEach(l => l.kids.forEach(go)) }; if (g.tree) go(g.tree); return all }
const simple = g => !g.roaming.size && g.sites.every(l => !l.makes.length) && copies(g).every(n => !n.part.sockets && !n.part.seat && !n.part.clock && !n.part.set.line && !n.part.set.detail)

// #region agree
// Three squares. In each of them two ways lead to a world, and both have to arrive at the same one.
function agree(s, tries = 20) {
  const g = graphOf(s), params = Object.entries(g.params), rng = random('agree'), squares = []
  const square = (name, n, test) => { const q = { name, tried: 0, same: 0, first: null }; for (let k = 0; k < n; k++) { let d; try { d = test(k) } catch (e) { if (!q.tried && /small/.test(name)) return; throw e } q.tried++; if (d) { q.first ??= d; if (q.tried - q.same > 5) break } else q.same++ } squares.push(q) }
  // Build it twice. If something else comes out, a lambda has looked at more than its context.
  square('build it, and build it again', 1, () => differ(still(build(s, s.values)), still(g)))
  // Move a slider, or build a new world with this value.
  if (params.length) {
    const moved = build(s, s.values), values = { ...s.values }
    square('move a slider, or build anew with its value', tries, () => {
      const [name, p] = rng.pick(params), { min, max, step, options } = stateOf(p)
      values[name] = options ? rng.pick(options) : step ? min + step * rng.int(0, Math.floor((max - min) / step)) : +rng(min, max).toFixed(Number.isInteger(min) && Number.isInteger(max) && max - min > 2 ? 0 : 3)
      moved.update({ [name]: values[name] })
      const d = differ(still(moved), still(build(s, values))); return d && { ...d, values: { ...values } }
    })
  }
  // Ask the library, or ask the page of code above. Tiles, plants and machines are more than it knows.
  if (simple(g)) square('ask the library, or the small meaning', Math.min(tries, 5), k => {
    const seed = s.where.state.seed + k, habitat = s.where.state.habitat, one = compile(s.part, { seed, habitat, values: s.values ?? {} })
    const mine = unfold(s.part, { fields: habitat, p: one.values, seed })
    if (mine.some(c => ['lean', 'on', 'pose', 'piece', 'life', 'key'].some(k => k in c.around))) throw new Error('more than it knows')
    return differ(mine.map(c => ({ ...c, live: [], paint: { ...c.said, detail: undefined } })), copies(one), n => mark(n, n.said ? n.paint : Object.fromEntries(Object.keys(n.part.set).filter(k => k !== 'detail').map(k => [k, k in n.move ? n.move[k] : k === 'where' ? true : n.paint[k]])), false))
  })
  return told({ squares, same: squares.every(q => q.same === q.tried) }, w => w.squares.map(q => `${q.same} of ${q.tried} agree: ${q.name}${q.first ? `\n  first difference at ${q.first.address}: ${q.first.how}${q.first.values ? `, with ${JSON.stringify(q.first.values)}` : ''}` : ''}`))
}
// #endregion

// Do two descriptions make the same world: the same addresses, places and looks? Gives null, or the first copy that is different. Several seeds are tried, because a law holds for all of them.
function differs(s, other, seeds = 5) {
  const first = s.where.state.seed, two = { ...s, ...partAndPlace(other, s.where), memo: {} }
  for (let seed = first; seed < first + seeds; seed++) { const d = differ(still(build(s, s.values, seed)), still(build(two, s.values, seed)), n => mark(n)); if (d) return { ...d, seed } }
  return null
}

// ---------------------------------------------------------------- the lower levels, as descriptions again

const given = (nodes, more = () => ({})) => arrangement('given', () => nodes.map((n, k) => ({ m: n.matrix, world: true, ...more(n, k) })))
// #region flat
// The same picture as one flat list: a line for each surface, and in it a spot for each copy. Every value is known, and nobody knows why any more.
function flatOf(s, look = n => ({ ...n.paint, tone: n.wish?.tone ?? n.paint.tone })) {
  return ordersOf(s).reduce((all, { number, shape, nodes }) => {
    const looks = nodes.map(look), words = [...new Set(looks.flatMap(Object.keys))].filter(w => w !== 'shape' && looks.some(l => l[w] !== undefined && l[w] !== null))
    return all.emit(words.reduce((one, w) => one[w](({ i }) => looks[i][w]), part(`order ${number}`).shape(shape)), given(nodes))
  }, part('flat'))
}
// #endregion

// Colors that can be told apart, as many as are needed: around the wheel, each 137.5 degrees from the last.
export const hue = (k, light = .62, rich = .75) => { const h = (k * 137.508 + 24) % 360, f = n => { const q = (n + h / 30) % 12; return light - rich * Math.min(light, 1 - light) * Math.max(-1, Math.min(q - 3, 9 - q, 1)) }; return '#' + [f(0), f(8), f(4)].map(v => Math.round(255 * v).toString(16).padStart(2, '0')).join('') }
const BY = {
  line: s => { const ids = [...new Set(graphOf(s).sites.map(l => l.id))]; return n => ids.indexOf(n.site?.id) },
  order: s => { const number = new Map(ordersOf(s).map(o => [o.shape, o.number])); return n => number.get(n.shape) },
  level: () => n => n.path.split('/').length - 2,
  emitter: s => { const all = [...new Set(copies(graphOf(s)).map(n => emitterOf(n.path)))]; return n => all.indexOf(emitterOf(n.path)) },
}
function paintedBy(s, by) {
  if (!BY[by]) fail('E156', `.painted() knows nothing called '${by}'`, `It paints by ${Object.keys(BY).join(', ')}.`)
  const number = BY[by](s); return flatOf(s, n => ({ tint: hue(number(n)), fade: hue(number(n), .72), tone: n.paint.tone }))
}

// #region roots
// The description itself, laid over the land: from every copy that stands on the ground a root leads back to the copy that has emitted it.
// All roots of one line of the program have one color, and beads run along them. A color belongs to the name of a line, never to its number. The result is a part: garden.emit(meaning(garden, where).roots({ land })).
const rooted = asks('roots', { land: null, deep: 2, thick: .05, glow: .9, beads: 0, colors: null, save: .35, seed: 1 }, (s, { land, deep, thick, glow, beads, colors, save, seed }) => {
  const g = graphOf(s), w = s.where.state, floor = land ?? w.ground ?? w.base ?? 0, high = reader(floor), foot = n => [n.matrix[12], n.matrix[14]], low = n => Math.abs(n.matrix[13] - high(n.matrix[12], n.matrix[14])) < .8
  const lines = [], ways = []
  const go = (node, level) => { if (level < deep) for (const l of node.lines) { const kids = level && node.shape ? [] : l.kids.filter(low); if (kids.length && l.site) lines.push({ node, line: l, kids }); l.kids.forEach(k => go(k, level + 1)) } }
  if (g.tree) go(g.tree, 0)
  const ids = [...new Set(lines.map(l => l.line.site.id))], nameOf = id => id.split('/').at(-1), color = id => colors?.[nameOf(id)] ?? hue(hash(nameOf(id)))
  let all = part('roots')
  ids.forEach(id => {
    const made = lines.filter(l => l.line.site.id === id).map((l, q) => [l, rootwork(foot(l.node), l.kids.map(foot), { land: floor, thick: thick / (1 + .6 * (id.split('/').length - 3)), save, seed: `${seed} ${id} ${q}` })])
    for (const [l, r] of made) l.kids.forEach((_, i) => ways.push([r.way(i), color(id), l.kids[i].path]))
    all = all.emit(part(`root of ${nameOf(id)}`).shape(veins(made.flatMap(([, r]) => r.paths))).tint(color(id)).shade(color(id)).glow(glow))
  })
  if (!beads || !ways.length) return all
  // Where is a bead after so many meters?
  const long = ways.map(([way]) => way.reduce((sum, p, i) => i ? sum + Math.hypot(...p.map((v, k) => v - way[i - 1][k])) : 0, 0)), run = (way, far) => { for (let i = 1; i < way.length; i++) { const d = Math.hypot(...way[i].map((v, k) => v - way[i - 1][k])); if (far <= d) return way[i].map((v, k) => way[i - 1][k] + (v - way[i - 1][k]) * far / (d || 1)); far -= d } return way.at(-1) }
  // Every root draws a number that belongs to its own name, and the smallest ones get a bead. So a line that goes takes no bead away from the others.
  const own = ways.flatMap(([, , name], k) => Array.from({ length: Math.ceil(beads / ways.length) }, (_, n) => { const r = random(`bead ${n} ${seed} ${name}`); return { k, luck: r(), late: r(12) } })).sort((a, b) => a.luck - b.luck).slice(0, beads)
  return all.emit(part('bead').shape(orb({ size: .11, detail: 1 })).tint(({ i }) => ways[own[i].k][1]).glow(1.4)
    .follow(live(({ t, i }) => { const { k, late } = own[i], [x, y, z] = run(ways[k][0], ((t + late) * 1.1) % (long[k] + 2)); return [x, y + .05, z] })), times(beads))
})
// #endregion

// ---------------------------------------------------------------- the levels

const inText = what => { let parts = 0, emits = 0, settings = 0, lambdas = 0; const seen = new Set(), go = p => { const s = stateOf(p); if (!s?.emits || seen.has(s)) return; seen.add(s); parts++; for (const v of Object.values(s.set)) { settings++; if (['function', 'live'].includes(kindOf(v))) lambdas++ } for (const e of s.emits) { emits++; if (kindOf(e.child) === 'function') lambdas++; if (e.configure) lambdas++; go(e.child) } }; go(what); return { parts, emits, settings, lambdas } }
const levelsOf = s => {
  const g = graphOf(s), orders = ordersOf(s), d = inText(s.part), rows = orders.reduce((n, o) => n + o.nodes.length, 0), wide = ROWS.reduce((n, [, w]) => n + w, 0)
  return [
    ...s.text ? [{ name: 'text', size: s.text.length, of: 'characters' }] : [],
    { name: 'description', size: d.parts, of: 'parts', ...d, forgets: 'names of variables, loops and comments' },
    { name: 'copies', size: g.total, of: 'copies', lines: g.sites.length, forgets: 'nothing, because every copy keeps its part' },
    { name: 'orders', size: orders.length, of: 'orders', triangles: orders.reduce((n, o) => n + o.shape.mesh().index.length / 3 * o.nodes.length, 0), forgets: 'who has emitted whom, and all lambdas' },
    { name: 'rows', size: rows * wide, of: 'numbers', rows, wide, bytes: 4 * rows * wide, forgets: 'names' },
  ]
}

// #region meaning
export const meaning = api('meaning', {
  takes: [['part', 'scene']],
  start: (thing, where = place(), { text = null, values = {}, graph = null } = {}) => ({ ...partAndPlace(thing, where), text, values, memo: graph ? { graph } : {} }),          // graph: a world that runs already
  gives: {
    levels: levelsOf,
    at: s => address => at(s, address), why: s => (address, word) => why(s, address, word), reads: s => name => readsOf(s, name), agree: s => tries => agree(s, tries), differs: s => (other, seeds) => differs(s, other, seeds),
    copies: s => copies(graphOf(s)).map(n => n.path), named: s => name => graphOf(s).find(name).map(n => n.path), graph: graphOf, nodeAt: s => address => nodeAt(s, address), part: s => s.part, place: s => s.where,
    flat: s => flatOf(s), painted: s => by => paintedBy(s, by), orders: ordersOf, rows: rowsOf, roots: s => how => rooted(s, how),
    print: s => () => levelsOf(s).map(l => `${l.name.padEnd(12)} ${String(l.size).padStart(9)} ${l.of}`).join('\n'),
  },
  docs: {
    $: 'A scene, opened on all the levels between its text and its picture', levels: 'What the scene is on each level, and how large: description, copies, orders and rows, and the text if it is known',
    at: "One copy on all levels: .at('/garden/stone#3'). Its line, who emitted it, where it stands, its settings, its order and its row of numbers", why: "The way of one value: .why('/garden/stone#3', 'tint'). Who has said it, what the lambda has read, and where it goes",
    reads: "Which lines run again when a slider moves, and why: .reads('tall')", agree: 'Ask whether two ways to the same world agree: build it twice, move sliders or build anew, ask the library or a small interpreter. .agree(200) tries 200 times', differs: 'Does another description make the same world? Gives null, or the first copy that is different: { address, how, seed }. It tries five seeds, or as many as you say: .differs(other, 20)',
    copies: 'The addresses of all copies', named: 'The addresses of all copies with this name', graph: 'What compile() has made of it', nodeAt: 'The copy with this address, as compile() has made it', part: 'The part', place: 'The place', flat: 'The same picture as one flat list, with a line for each surface', painted: "The same copies, colored by 'line', 'order', 'emitter' or 'level' (how deep a copy is in the tree)", orders: 'The orders to the graphics card: number, shape and nodes', rows: 'The rows of all copies, order after order. Each has an address, the number of its order, and a row of 31 numbers', roots: 'A part: roots of light that lead from every copy on the ground to the one that has emitted it, with one color for each line. Options: land, deep, thick, glow, beads, save, seed, and colors by the name of the line: { stone: \'moss\' }', print: 'The levels as a small table',
  },
})
// #endregion

// The ear of the lab. While a program is read, it writes down which line has said which word about a part. first is the number of lines in front of the program.
export const scribe = (file, first = 1, most = 4000) => {
  const spot = new RegExp(file.replace(/[^\w]/g, '\\$&') + ':(\\d+)'); let n = 0
  return (word, state) => { if (n++ > most) return null; const m = new Error().stack?.match(spot); return m ? { said: [...state.said ?? [], [word, +m[1] - first]] } : null }
}
