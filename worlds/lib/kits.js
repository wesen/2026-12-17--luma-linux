// Kits. A kit is a set of parts that fit each other, and that somebody can use who has never read their programs.
//   const tin = kit('Tin')
//     .materials({ wall: { marks: 'metal', tint: 'slate' } })
//     .thing('drum', ({ high = 0.9 }) => part('drum')…, { says: 'Somebody has cut a window into it.', tags: ['vessel'] })
//     .role('bush', ['drum', 'crate'])
//   tin.drum({ high: 1.2, worn: 0.6 })          a part, as always
//   show(bare.valley().in(tin))                 a whole place, made of this kit (bare.js)
// An asset is one of these parts, with everything that one has to know about it. Whatever can be measured, it measures itself. No drawing.
import { api, part, compile, hash, resolve, kindOf, stateOf, fail, nearest, clamp, ease, arrangement, aloft, over } from './core.js'
import * as ready from './kit.js'
import { blend, NAMES, palettes } from './palettes.js'
import { cast } from './cast.js'
import { groundOf } from './soils.js'
import { orb } from './shapes.js'
import { showing } from './judge.js'
import { place } from './stage.js'
import { usualSun } from './light.js'
import { MARKS } from './press.js'
import { MATTERS } from './trace.js'
import { ROLES, spoken } from './roles.js'

const hint = (name, names) => { const near = nearest(String(name), names); return near ? `Did you mean '${near}'?` : `There are ${names.slice(0, 24).join(', ')}.` }
const round = (v, k = 100) => Math.round(v * k) / k

// #region spelled
// Is every name on this surface one that somebody knows? The renderer would notice a wrong color only when it draws it, and a wrong material nobody would notice at all: the thing would just stay pale.
const colorsIn = v => typeof v === 'string' ? [v] : v && typeof v === 'object' && !Array.isArray(v) ? [v.shadow, v.a, v.b].flatMap(colorsIn) : []
const spelled = (paint, who, materials = {}) => {
  for (const k of ['tint', 'shade', 'fade']) for (const c of colorsIn(paint[k])) { const name = c.split('@')[0]; if (name[0] !== '#' && !NAMES.includes(name)) fail('E161', `${who}: there is no color called '${name}'`, hint(name, NAMES)) }
  if (typeof paint.marks === 'string' && !(paint.marks in MARKS)) fail('E162', `${who}: there are no marks called '${paint.marks}'`, hint(paint.marks, Object.keys(MARKS)))
  if (typeof paint.matter === 'string' && !(paint.matter in MATTERS) && !(paint.matter in materials)) { const own = Object.keys(materials); fail('E680', `${who}: there is no material called '${paint.matter}'`, `${hint(paint.matter, [...own, ...Object.keys(MATTERS)])} ${own.length ? 'The materials of a kit stand in its table' : 'A kit says what the names of its materials mean'}: .materials({ ${paint.matter}: { tint: 'stone' } }).`) }
}
// #endregion

// ---------------------------------------------------------------- choosing, so that the world keeps still

// #region winner
// Who stands here? Every name draws a number of its own for this place, and the highest one wins. If somebody new comes along, he can only win places for himself: all others keep theirs.
// address: a text that belongs to the place. weight(name): 1 is usual, 2 wins twice as often, and 0 never. It can depend on the place, and then it is a habit.
export function winner(names, address, weight = () => 1) {
  let best = null, most = -Infinity
  for (const name of names) {
    const w = weight(name); if (!(w > 0)) continue
    const luck = (hash(`${address} ${name}`) + .5) / 2 ** 32          // from 0 to 1
    const mark = Math.log(luck) / w                                   // from far below 0 up to 0. A larger weight brings it closer to 0
    if (mark > most) { most = mark; best = name }
  }
  return best
}
// #endregion

// #region among
// A part that is somebody else at every spot: .emit(among([crate, drum, stool]), scatter(40)). likes: { crate: 2 } for one that comes twice as often, or a lambda of the spot.
export const among = (list, likes = {}) => {
  const named = kindOf(list) === 'object' ? Object.entries(list) : [list].flat().map(p => [nameOf(p), p]), who = Object.fromEntries(named), names = Object.keys(who)
  if (!names.length) fail('E660', 'among() chooses from a list of parts, and this one is empty', 'For example among([kit.boulder(), kit.stump()]).')
  for (const k in likes) if (!names.includes(k)) fail('E660', `among() is told how much it likes '${k}', and nobody in its list has this name`, hint(k, names))
  return part('among').emit(c => given(who[winner(names, c.path, name => { const w = likes[name] ?? 1; return typeof w === 'function' ? +w(c) : w }) ?? names[0]]))
}
// #endregion
// A part, an asset, or a function that gives one of them.
const given = p => kindOf(p) === 'part' ? p : ['asset', 'function'].includes(kindOf(p)) ? given(p()) : fail('E661', `a ${kindOf(p)} stands where a part is expected`, "A part, an asset, or a function that gives one, such as () => part('box').shape(box()).")
const nameOf = p => kindOf(p) === 'asset' ? p.name : kindOf(p) === 'part' ? stateOf(p).alias ?? stateOf(p).name : p?.name || fail('E662', 'this function has no name, so nobody can ask for it', "Write it as { crate: () => part('crate')… }, and it is called crate.")

// ---------------------------------------------------------------- a part and all its pieces

// #region everywhere
// Change every piece of a part, however deep it lies: change(piece) gives the new one. Pieces that a lambda makes only at a spot are changed as soon as they are there.
export function everywhere(made, change) {
  const s = stateOf(made), deeper = p => kindOf(p) === 'part' ? everywhere(p, change) : p
  const emits = s.emits.map(e => ({
    child: typeof e.child === 'string' ? e.child : typeof e.child === 'function' && kindOf(e.child) === 'function' ? c => deeper(e.child(c)) : deeper(kindOf(e.child) === 'asset' ? e.child() : e.child),
    where: e.where && arrangement.from({ ...stateOf(e.where), frames: c => stateOf(e.where).frames(c).map(f => f.part ? { ...f, part: deeper(f.part) } : f) }),
    configure: e.configure && ((p, c) => deeper(e.configure(p, c))),
  }))
  return change(part.from({ ...s, emits }))
}
// #endregion

// ---------------------------------------------------------------- what can be measured

// #region measured
// What does one have to know about a part to put it somewhere? Three copies of it are made, with three seeds, and every corner of their surfaces is looked at.
//   high, low      its highest and its lowest point, in meters
//   wide, deep     how far it goes from left to right, and from the front to the back
//   foot, reach    how far from its middle it stands on the ground, and how far it reaches anywhere
//   solid          how far from its middle somebody runs into it: between the knee and the head
//   middle         where the middle of its foot lies, as [x, z]
//   flats          level places on it, on which something else can stand: [{ at: [x, y, z], room }], the largest first
//   round          whether it looks about the same from all sides
//   triangles, orders, copies      what one of them costs
//   glows, moves, kinds            whether it shines, whether it moves by itself, and how many of the three copies differ
//   mark           a text for all of this and every corner. If anything about it is different, the text is another one
const KNEE = .3, known = new WeakMap()
const corners = (made, seed, visit) => compile(part('one').emit(made), { seed, ground: () => 0 }).each(n => { if (n.shape && n.paint.marks !== 'beam') visit(n) })
export function measured(made) {
  if (known.has(stateOf(made))) return known.get(stateOf(made))
  const all = { high: -Infinity, low: Infinity, foot: 0, reach: 0, triangles: 0, orders: 0, copies: 0, glows: 0, moves: false, hexes: new Set(), flats: [], round: true, kinds: 0 }, box = [Infinity, -Infinity, Infinity, -Infinity], marks = [], highs = []
  for (const seed of [1, 2, 3]) {
    const body = [], ground = [], shapes = new Set(), text = [], level = new Map(), sides = Array.from({ length: 5 }, () => new Float32Array(16).fill(-Infinity)); let n = 0, triangles = 0, glows = 0, high = -Infinity, low = Infinity; const list = []
    corners(made, seed, node => { list.push(node) }); const many = list.length > 900 ? 3 : 1          // of a plant with thousands of leaves, every third one is enough
    // Where does every corner stand? Then its lowest and its highest point are known, and one can ask what is near the ground.
    const placed = list.map(({ shape, matrix: m }, k) => {
      if (k % many) return null; const { position: p } = shape.mesh(), W = new Float32Array(p.length)
      for (let i = 0; i < p.length; i += 3) { const y = W[i + 1] = m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13]; W[i] = m[0] * p[i] + m[4] * p[i + 1] + m[8] * p[i + 2] + m[12]; W[i + 2] = m[2] * p[i] + m[6] * p[i + 1] + m[10] * p[i + 2] + m[14]; if (y > high) high = y; if (y < low) low = y }
      return W
    }), knee = Math.max(0, low) + Math.min(KNEE, .25 * (high - Math.max(0, low)))
    list.forEach((node, k) => {
      const { shape, paint } = node; n++; shapes.add(shape); if (node.live.length || node.part.acts.length) all.moves = true; if ((paint.glow ?? 0) > .05) glows++; spelled(paint, nameOf(made)); for (const c of ['tint', 'shade', 'fade']) if (typeof paint[c] === 'string' && paint[c][0] === '#') all.hexes.add(paint[c])
      if (k % many) return; const { index } = shape.mesh(), W = placed[k]; triangles += many * index.length / 3
      for (let i = 0; i < W.length; i += 3) {
        const x = W[i], y = W[i + 1], z = W[i + 2], r = Math.hypot(x, z)
        if (r > all.reach) all.reach = r; if (x < box[0]) box[0] = x; if (x > box[1]) box[1] = x; if (z < box[2]) box[2] = z; if (z > box[3]) box[3] = z; if (y > KNEE && y < 1.8) body.push(r); if (y < knee) ground.push(x, z, r)
      }
      // A level triangle belongs to all others that lie equally high.
      if (seed === 1) for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[c] - W[a], vy = W[c + 1] - W[a + 1], vz = W[c + 2] - W[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, l = Math.hypot(X, Y, Z); if (Y < .97 * l || l < 1e-9) continue; const y = (W[a + 1] + W[b + 1] + W[c + 1]) / 3, key = Math.round(y / .04), f = level.get(key) ?? { area: 0, x: 0, y: 0, z: 0 }; f.area += l / 2; f.x += l / 2 * (W[a] + W[b] + W[c]) / 3; f.z += l / 2 * (W[a + 2] + W[b + 2] + W[c + 2]) / 3; f.y += l / 2 * y; level.set(key, f) }
      text.push(node.name, JSON.stringify(paint, (key, v) => key === 'shape' ? undefined : v), index.length, ...[0, .2, .4, .6, .8].map(q => Math.round(1e3 * W[Math.floor(q * W.length)])))
    })
    if (!n) fail('E663', `nothing can be measured on '${nameOf(made)}', because it has no surface`, 'Give it, or something that it emits, a .shape().')
    // From sixteen directions, at five heights: how far does it reach?
    if (seed === 1) for (const W of placed) if (W) for (let i = 0; i < W.length; i += 9) { const b = Math.min(4, Math.max(0, Math.floor(5 * (W[i + 1] - low) / (high - low || 1)))); for (let d = 0; d < 16; d++) { const v = W[i] * Math.sin(d * Math.PI / 8) + W[i + 2] * Math.cos(d * Math.PI / 8); if (v > sides[b][d]) sides[b][d] = v } }
    if (seed === 1) { all.round = sides.every(s => Math.max(...s) === -Infinity || Math.max(...s) - Math.min(...s) < .16 * all.reach); all.flats = [...level.values()].filter(f => f.area > .02).map(f => ({ at: [f.x, f.y, f.z].map(v => round(v / f.area)), room: round(Math.sqrt(f.area / Math.PI)) })).filter(f => f.at[1] > .15).sort((a, b) => b.room - a.room).slice(0, 4); Object.assign(all, { triangles: Math.round(triangles), orders: shapes.size, copies: n, glows }) }
    all.high = Math.max(all.high, high); all.low = Math.min(all.low, low); highs.push(high); marks.push(hash(text.join()).toString(16).padStart(8, '0'))
    const far = list => list.length ? list.sort((a, b) => a - b)[Math.floor(.98 * (list.length - 1))] : 0, rs = ground.filter((_, i) => i % 3 === 2); all.foot = Math.max(all.foot, far(rs)); if (seed === 1) { all.solid = body.length ? body.sort((a, b) => a - b)[Math.floor(.6 * (body.length - 1))] : 0; const xs = ground.filter((_, i) => i % 3 === 0), zs = ground.filter((_, i) => i % 3 === 1); all.middle = xs.length ? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2] : [0, 0] }
  }
  const out = { ...all, high: round(all.high), low: round(all.low), wide: round(box[1] - box[0]), deep: round(box[3] - box[2]), left: round(box[0]), right: round(box[1]), back: round(box[2]), front: round(box[3]), foot: round(all.foot), reach: round(all.reach), solid: round(all.solid), middle: all.middle.map(v => round(v)), hexes: [...all.hexes], highs: highs.map(v => round(v)), kinds: new Set(marks).size, mark: marks[0] }
  known.set(stateOf(made), out); return out
}
// #endregion

// ---------------------------------------------------------------- what every asset promises

// #region promises
// What a user of an asset may rely on. Each promise looks at the measures and gives true, or a sentence about what is wrong. null: nobody can know that by measuring, so the author has to say it, and the third sentence asks him.
//   roles     the roles that it plays, with what they ask for: [{ role: 'seat', high: [0.28, 1.1] }]
//   sizes     what its own brackets say about its size: { high: 0.9 }
export const PROMISES = {
  stands: ['It stands where one puts it down.', (m, a) => a.on === 'wall' ? Math.abs(m.back) < .06 || `its back lies ${Math.abs(m.back)} m ${m.back > 0 ? 'before' : 'behind'} the wall` : a.on === 'ceiling' ? Math.abs(m.high) < .15 || `it begins ${Math.abs(m.high)} m ${m.high > 0 ? 'above' : 'below'} the ceiling` : a.on === 'air' || a.on === 'water' ? true : m.low > .03 ? `it floats ${m.low} m above the ground` : m.low < -Math.max(.5, .5 * m.high) ? `it lies ${-m.low} m deep in the ground` : true],
  middle: ['It turns around its own middle.', (m, a) => ['air', 'ceiling', 'wall'].includes(a.on) || Math.hypot(...m.middle) <= Math.max(.15, .5 * m.foot) || `the middle of its foot lies ${round(Math.hypot(...m.middle))} m beside the point where one puts it down`],
  size: ['It is as large as it says.', (m, a) => {
    for (const k in a.fits) { const [lo, hi] = Array.isArray(a.fits[k]) ? a.fits[k] : [.97 * a.fits[k], 1.03 * a.fits[k]]; if (m[k] < lo - .005 || m[k] > hi + .005) return `it should be ${[a.fits[k]].flat().join(' to ')} m ${LONG[k]}, and it is ${m[k]} m` }
    for (const k in a.sizes) if (Math.abs(m[k] - a.sizes[k]) > Math.max(.02, .05 * a.sizes[k])) return `its brackets say ${k} = ${a.sizes[k]}, and it is ${m[k]} m ${LONG[k]}`
    const wrong = a.roles.filter(({ high: h }) => h && (m.high < h[0] - .02 * Math.abs(h[0]) || m.high > h[1] + .02 * Math.abs(h[1])))
    return wrong.length ? wrong.map(({ role, high }) => `as '${role}' it should be ${high.join(' to ')} m high`).join(', ') + `, and it is ${m.high} m` : a.fits || a.shares || Object.keys(a.sizes).length || a.roles.some(r => r.high) || ['wall', 'ceiling', 'air'].includes(a.on) ? true : null
  }, m => `It is ${m.high} m high. Is that right? .fits({ high: ${m.high} }) says yes, and with another number it is scaled.`],
  front: ['It looks along z.', (m, a) => m.round || a.front !== undefined || null, () => 'It is not round. Which side is its front? .front(0) says that it looks along z already, .front(90) that it looks to the right, and .front(null) that it has no front.'],
  colors: ['Its colors are names.', m => !m.hexes.length || `it has ${m.hexes.length === 1 ? 'a color' : `${m.hexes.length} colors`} of its own, ${m.hexes.slice(0, 3).join(', ')}, and no palette can change ${m.hexes.length === 1 ? 'it' : 'them'}`],
  cost: ['It costs less from afar.', (m, a) => m.triangles < 1000 || a.moves || (far => (k => k <= .5 || `${m.triangles.toLocaleString('en-US')} triangles from nearby, and still ${Math.round(100 * k)}% of them from ${far} m away`)(a.left(far) / m.triangles))(Math.round(Math.max(40, 25 * m.high) / 10) * 10)],
  same: ['It is the same tomorrow.', (m, a) => a.same || 'every time it is another one. Does it ask Math.random()?'],
  says: ['It can be found.', (m, a) => !!a.says || null, () => "What is it? One sentence for whoever looks for it: .says('Three legs and a seat')."],
}
// Only some roles ask for a light, and then it is a ninth promise.
const LIGHT = ['It shines.', (m, a) => m.glows > 0 || `as '${a.roles.find(r => r.shines).role}' it should shine, and no piece of it has a glow`]
// #endregion
const LONG = { high: 'high', wide: 'wide', deep: 'deep', reach: 'from its middle to its rim' }
// How one puts it right, and the same questions in short, for the list of a whole kit.
const MENDS = { stands: ".stands() puts it onto the ground. If it flies, hangs or swims, say so: .on('air'), .on('ceiling') or .on('water')", middle: '.centered() moves it there', colors: ".paints({ '#d23a22': 'red' }) gives them names", cost: 'as a cast it has forms for afar: part(…).shape(cast(…))', light: 'Give the piece that is its light a .glow(1), or its material a glow',
  size: (m, a) => { const all = a.roles.map(r => r.high).filter(Boolean), lo = Math.max(...all.map(h => h[0])), hi = Math.min(...all.map(h => h[1])), h = a.sizes.high ?? (!all.length || lo > hi ? null : m.high > hi ? hi : m.high < lo ? lo : null); return h ? `.fits({ high: ${h} }) scales it` : lo > hi ? 'No height fits all of these roles, so give one of them to somebody else' : null } }
const ASKS = { size: 'How high should it be?', front: 'Which side is its front?', says: 'What is it?' }

// ---------------------------------------------------------------- asset()

// The names and usual values that stand in the brackets of a lambda: ({ high = 0.9, lit = true }) => … gives { high: 0.9, lit: true }.
const value = text => { const t = text.trim(); if (/^-?[\d.]+(e-?\d+)?$/.test(t)) return +t; if (/^(true|false|null)$/.test(t)) return { true: true, false: false, null: null }[t]; if (/^'[^']*'$|^"[^"]*"$|^`[^`$]*`$/.test(t)) return t.slice(1, -1); if (/^\[.*\]$/s.test(t)) { const list = t.slice(1, -1).split(',').filter(q => q.trim()).map(value); return list.includes(undefined) ? undefined : list } return undefined }
export function optionsIn(make) {
  if (make.options) return make.options; const text = String(make), open = text.indexOf('('), arrow = text.indexOf('=>'), from = arrow >= 0 && arrow < open ? null : text.slice(open).match(/^\(\s*\{/); if (!from) return {}
  let i = open + from[0].length, deep = 0, now = ''; const list = []
  for (; i < text.length; i++) { const c = text[i]; if (c === '}' && !deep) break; if ('[{('.includes(c)) deep++; if (')}]'.includes(c)) deep--; if (c === ',' && !deep) { list.push(now); now = '' } else now += c } list.push(now)
  const all = list.map(q => q.replace(/\/\/.*$/gm, '').trim()).filter(q => q && !q.startsWith('...')).map(q => { const k = q.indexOf('='); return k < 0 ? [q.replace(/:.*/s, '').trim(), undefined, true] : [q.slice(0, k).replace(/:.*/s, '').trim(), value(q.slice(k + 1))] })
  return Object.defineProperty(Object.fromEntries(all), 'without', { value: all.filter(q => q[2]).map(q => q[0]) })
}

// #region looks
// What can be done to any part, whoever has made it. Each of them gets the part, how much, and the measures of the part.
export const LOOKS = {
  worn:      ['How much time has worked on it, from 0 to 1', (p, k) => part('worn').wear(k).emit(everywhere(p, q => { const { set: { wear, ...own }, ...rest } = stateOf(q), faded = (color, to, much) => c => blend(typeof color === 'function' ? color(c) : color, to, much * (c.up?.wear ?? 0)); return own.shape ? part.from({ ...rest, set: { ...own, tint: faded(own.tint ?? 'stone', 'stain', .4), fade: faded(own.fade ?? own.tint ?? 'stone', 'moss', .3) } }) : q }))],
  leaned:    ['How far it leans to its side, in degrees. It sinks a little, so that its foot stays on the ground', (p, k, m) => part('leaned').roll(k).lift(typeof k === 'function' ? c => { c.setting = 'roll'; const v = k(c); c.setting = 'lift'; return -sunk(v, m) } : -sunk(k, m)).emit(p)],
  sunk:      ['Which share of it is in the ground, from 0 to 1', (p, k, m) => part('sunk').lift(typeof k === 'function' ? c => -k(c) * m.high : -k * m.high).emit(p)],
  broken:    ['Which share is missing of everything that it has several of, from 0 to 1', (p, k) => missing(p, k)],
  overgrown: ['How much has grown on it, from 0 to 1', (p, k, m, { cover }) => part('overgrown').emit(p.as('below')).emit(cover().size(.8), over('overgrown/below', c => Math.round((typeof k === 'number' ? k : k(c)) * clamp(5 * (m.wide + m.deep) * (m.high + 1), 4, 60)), { face: 'up', inside: true }))],
  lit:       ['How bright a light it has inside, from 0 to 1', (p, k, m) => part('lit').emit(p).emit(part('light').shape(orb({ size: Math.min(.5, .3 * Math.min(m.wide, m.deep, m.high)), detail: 2 })).tint('light').shade('light').glow(k), aloft([[...m.middle, 0].slice(0, 1).concat(.55 * m.high, m.middle[1])]))],
}
const sunk = (degrees, m) => Math.sin(Math.abs(degrees) * Math.PI / 180) * Math.min(m.foot, .5 * m.wide)
// Whatever stands there several times, such as planks or petals, can miss some. What is there only once carries the rest, so it stays.
const missing = (made, k) => { const s = stateOf(made); return part.from({ ...s, emits: s.emits.map(e => ({ ...e, child: kindOf(e.child) === 'part' ? missing(e.child, k) : e.child, where: arrangement.from({ ...stateOf(e.where), frames: c => { const all = stateOf(e.where).frames(c); return all.length < 3 ? all : all.map((f, i) => ({ id: i, ...f })).filter((_, i) => c.stream('broken' + i)() >= (typeof k === 'number' ? k : k(c))) } }) })) }) }
// #endregion

// The measures of the kit, for the second pair of brackets of a lambda: ({ long = 1 }, { span, storey }) => …
const measuresOf = (table, who, kit, read = null) => new Proxy(table, { get: (t, k) => k in t || typeof k === 'symbol' ? (read?.add(k), t[k]) : fail('E669', `${who} asks for the measure '${k}', and ${kit ? `'${kit}' has not said how much that is` : 'it belongs to no kit'}`, Object.keys(t).length ? hint(k, Object.keys(t)) : `Say it in the kit: .measures({ ${k}: 1.4 }).`) })
const NOTHING = { materials: {}, measures: {}, title: null, looks: LOOKS, cover: () => ready.moss({ size: .35 }), who: name => name }
// The part of an asset, with the options that somebody has given.
function partOf(s, options = {}) {
  const about = s.kit ?? NOTHING, who = about.who(s.name); if (options && typeof options === 'object' && 'rng' in options && 'path' in options) options = {}          // emitted as it is, without brackets
  if (kindOf(options) !== 'object') fail('E142', `${who}() takes its options in braces`, `For example ${who}({ ${Object.keys(s.options)[0] ?? 'worn'}: … }).`)
  const own = {}, looks = {}, names = [...Object.keys(s.options), ...Object.keys(about.looks)]
  for (const k in options) if (k in s.options) own[k] = options[k]; else if (k in about.looks) looks[k] = options[k]; else fail('E141', `${who}() has no option called '${k}'`, hint(k, names))
  const read = new Set(); let p = kindOf(s.make) === 'part' ? s.make : s.make(own, measuresOf(about.measures, who, about.title, read)); if (kindOf(p) !== 'part') fail('E661', `${who} gives a ${kindOf(p)} and not a part`, "Its lambda has to end with a part, such as ({ high = 1 }) => part('post').shape(…).")
  p = set(wearing(p, about.materials, s.colors, who), s); const bare = stateOf(p).name === s.name ? p : p.as(s.name)
  let out = bare, m = null; const facts = new Proxy({}, { get: (_, k) => (m ??= measured(bare))[k] })
  for (const k in about.looks) if (looks[k] !== undefined && looks[k] !== 0 && looks[k] !== false) { out = about.looks[k][1](out, looks[k] === true ? 1 : looks[k], facts, about); if (kindOf(out) !== 'part') fail('E661', `the look '${k}' gives ${out === undefined ? 'nothing' : `a ${kindOf(out)}`} and not a part`, `It gets a part and gives another one: (thing, k) => part('${k}').emit(thing)`) }
  if (out !== bare) out = out.as(s.name); stateOf(out).maker = who; if (read.size) reads.add(stateOf(out)); return out
}
const reads = new WeakSet()          // the parts whose size follows from the measures of their kit
// With its usual options, an asset always gives the same part. So it is made, measured and cast only once, however many kits and places ask for it.
const plain = new WeakMap(), plainOf = s => { if (!plain.has(s)) plain.set(s, partOf(s)); return plain.get(s) }
// Put right what the author has only said: how high it should be, where its front is, that it stands on the ground.
// A part that draws lots has other numbers wherever it stands. So it is measured where it will stand in the end, one step deeper, and not before. And whoever says how large it should be does not want it to draw its size.
function set(p, { name, fits, front, stands, centered }) {
  if (!fits && !front && !stands && !centered) return p; const { size } = stateOf(p).set; if (stateOf(p).name !== name) p = p.as(name); const right = (m, k) => { const [lo, hi = lo] = [fits[k]].flat(); return m[k] >= lo - .005 && m[k] <= hi + .005 }
  if (!front && !stands && !centered && Object.keys(fits).every(k => right(measured(p), k))) return p
  const own = fits && typeof size === 'function' && kindOf(size) === 'function' ? p.size(1) : p, placed = (k, turn, at) => part(name).emit(part('set').size(k).turn(turn).emit(own, aloft([at]))), m = measured(placed(1, 0, [0, 0, 0])), turn = -(front || 0); let k = 1
  if (fits) { const n = turn ? measured(placed(1, turn, [0, 0, 0])) : m; for (const q in fits) { const [lo, hi = lo] = [fits[q]].flat(), v = q === 'high' && stands ? m.high - m.low : n[q]; if (k * v < lo || k * v > hi) k = (k * v < lo ? lo : hi) / v } }
  const at = k => [centered ? -m.middle[0] : 0, stands ? -m.low - (stands === true ? 0 : stands) / k : 0, centered ? -m.middle[1] : 0]
  // What lies on its surface can lie elsewhere when it is larger. So it is measured once more, and put right if it has to be.
  if (fits && k !== 1) for (let n = 0; n < 3; n++) { const now = measured(placed(k, turn, at(k))), q = Object.keys(fits).find(q => !right(now, q)); if (!q) break; const [lo, hi = lo] = [fits[q]].flat(); k *= (now[q] < lo ? lo : hi) / now[q] }
  return placed(k, turn, at(k))
}
// #region wearing
// A piece says of what it is made: .matter('wall'). What that means stands in the table of the kit, once for all its parts. Whatever the piece has said itself holds.
const MADE = ['marks', 'tint', 'shade', 'fade', 'tone', 'grain', 'wear', 'glow', 'sway', 'darker', 'matter']
const asksFor = made => { const { set: { matter }, emits } = stateOf(made); return typeof matter === 'string' && !(matter in MATTERS) || emits.some(({ child }) => kindOf(child) === 'part' && asksFor(child)) }
function wearing(made, materials, colors, who) {
  if (!Object.keys(materials).length && !colors && !asksFor(made)) return made
  const named = v => typeof v === 'function' && kindOf(v) === 'function' ? c => named(v(c)) : colors && typeof v === 'string' && v in colors ? colors[v] : v
  return everywhere(made, p => {
    const s = stateOf(p), { matter } = s.set, own = typeof matter === 'string' && matter in materials ? materials[matter] : null, all = { ...s.set }; if (!own && matter !== undefined) spelled({ matter }, who, materials)
    if (own) { delete all.matter; for (const k in own) if (all[k] === undefined) all[k] = own[k] }
    if (colors) for (const k of ['tint', 'shade', 'fade']) if (all[k] !== undefined) all[k] = named(all[k])
    return own || colors ? part.from({ ...s, set: all }) : p
  })
}
// #endregion

const ON = ['floor', 'wall', 'ceiling', 'water', 'air', 'table'], number = (who, v) => typeof v === 'number' && Number.isFinite(v) ? v : fail('E664', `.${who}() takes a number, not ${v === undefined ? 'nothing' : `a ${kindOf(v)}`}`, '')
const MEASURES = ['high', 'low', 'wide', 'deep', 'foot', 'reach', 'solid', 'middle', 'round', 'flats', 'triangles', 'orders', 'copies', 'glows', 'kinds', 'mark', 'highs']
// #region asset
const assets = api('asset', {
  start: s => s,
  // An asset can be called, like a function of the kit. The value that the api makes stands behind it.
  born: a => new Proxy(() => {}, { apply: (_, self, [options]) => options === undefined ? plainOf(stateOf(a)) : partOf(stateOf(a), options), get: (_, name) => a[name], has: (_, name) => typeof name === 'symbol' && a[name] !== undefined }),
  methods: {
    says: (s, says) => typeof says === 'string' && says.trim() ? { says } : fail('E664', '.says() takes a sentence', ".says('Three legs and a seat')"),
    tags: (s, ...tags) => ({ tags: [...new Set([...s.tags, ...tags.flat()])] }),
    on: (s, on) => ON.includes(on) ? { on } : fail('E664', `.on() does not know '${on}'`, hint(on, ON)),
    front: (s, degrees) => ({ front: degrees === null ? null : number('front', degrees) }),
    fits: (s, fits) => { for (const k in fits) if (!['high', 'wide', 'deep', 'reach'].includes(k)) fail('E664', `.fits() knows no measure called '${k}'`, hint(k, ['high', 'wide', 'deep', 'reach'])); return { fits: { ...s.fits, ...fits } } },
    stands: (s, deep = true) => ({ stands: deep }), centered: (s, yes = true) => ({ centered: yes }),
    paints: (s, colors) => { for (const c of Object.values(colors)) if (typeof c === 'string' && c[0] !== '#' && !NAMES.includes(c)) fail('E161', `the palette has no color '${c}'`, hint(c, NAMES)); return { colors: { ...s.colors, ...colors } } },
    was: (s, ...names) => ({ was: [...s.was, ...names] }), holds: (s, holds) => ({ holds: { ...s.holds, ...holds } }), promise: (s, name, words, test) => ({ own: { ...s.own, [name]: [words, test] } }), called: (s, name) => ({ name, was: s.name === name ? s.was : [...s.was, s.name] }),
  },
  gives: {
    name: s => s.name, options: s => s.options, part: s => plainOf(s), make: s => s.make, about: s => ({ name: s.name, says: s.says, tags: s.tags, on: s.on, was: s.was }), sentence: s => s.says, seat: s => s.on, tagged: s => s.tags, earlier: s => s.was, oldest: s => s.was.at(0) ?? s.name, faces: s => s.front,
    measures: s => measured(plainOf(s)), ...Object.fromEntries(MEASURES.map(k => [k, s => measured(plainOf(s))[k]])), moves: s => measured(plainOf(s)).moves, spots: s => ({ ...(f => f ? { top: [f.at[0], f.at[1], f.at[2], f.room] } : {})(measured(plainOf(s)).flats[0]), ...s.holds }),
    left: s => meters => { const c = castOf(s); return c ? c.left(meters) : measured(plainOf(s)).triangles },
    cast: s => (triangles, seed = 1) => cast(partOf(s), { triangles, seed }),
    // roles: the same with the roles that it plays: chair.check({}, [{ role: 'seat', high: [0.28, 1.1] }])
    check: s => (more = {}, roles = []) => checked(s, more, roles),
  },
  docs: {
    $: 'A part that others can use: with a name, with words, and with everything that one has to know to put it somewhere. Call it, and it gives a part', says: 'One sentence about it, for whoever looks for it', tags: "Words by which one finds it, for whatever nobody can measure: .tags('vessel', 'old')", on: "What it stands on: 'floor', 'wall', 'ceiling', 'water', 'air' or 'table'",
    front: 'Which side is its front, in degrees: 0 is along z, 90 to the right. The asset turns itself, so that its front looks along z. null: it has no front', fits: 'How large it should be: .fits({ high: 0.46 }), or between two numbers: .fits({ high: [0.4, 0.5] }). It is scaled until it is', stands: 'Put its lowest point on the ground, or so many meters below it', centered: 'Put the middle of its foot where one puts it down',
    paints: "Give names to its own colors: .paints({ '#d23a22': 'red' })", was: 'Names that it has had before. They still work, and nothing changes its place', holds: 'Places on it where something else can stand or hang: .holds({ top: [0, 0.8, 0, 0.4] }), as x, y, z and how much room there is', promise: "One more promise: .promise('low', 'One can see over it', ({ high }) => high < 1.4)", called: 'The same asset with another name',
    check: 'Does it keep its promises? A list, with what is wrong and how to mend it', measures: 'Everything that can be measured on it', left: 'left(60): how many triangles are left of it from 60 meters away', cast: 'The asset as one surface, with simpler forms for afar', part: 'The part that it gives with its usual options', spots: 'Where something else can stand on it', options: 'What one can say in its brackets, with the usual values', high: 'Its height in meters', wide: 'From left to right, in meters', deep: 'From front to back, in meters', foot: 'How far from its middle it stands on the ground, in meters',
  },
})
export const asset = (name, make, about = {}) => {
  if (typeof name !== 'string') { about = make ?? {}; make = name; name = nameOf(make) }
  if (kindOf(make) === 'asset') return told(make.called(name), about); if (!['part', 'function'].includes(kindOf(make))) fail('E661', `asset('${name}') is made from a part, or from a lambda that gives one, not from ${make === undefined ? 'nothing' : `a ${kindOf(make)}`}`, `asset('${name}', ({ high = 1 }) => part('${name}')…)`)
  const options = kindOf(make) === 'part' ? {} : optionsIn(make), [empty] = options.without ?? []; if (empty) fail('E681', `'${name}' has an option '${empty}' without a usual value`, `Write it into the brackets: ({ ${empty} = 1 }) => … It holds whenever nobody says anything else.`)
  return told(assets({ name, make, options, says: null, tags: [], on: 'floor', front: undefined, was: [], own: {}, kit: null }), about)
}
// #endregion
// What stands in the braces behind an asset is the same as its methods: { says: '…', tags: ['vessel'], on: 'wall' }.
const SAID = ['says', 'tags', 'on', 'front', 'fits', 'stands', 'centered', 'paints', 'was', 'holds']
const told = (a, about) => { for (const k in about) { if (!SAID.includes(k)) fail('E141', `an asset has no '${k}'`, hint(k, SAID)); a = Array.isArray(about[k]) && ['tags', 'was'].includes(k) ? a[k](...about[k]) : a[k](about[k]) } return a }
const casts = new WeakMap(), castOf = s => { if (!casts.has(s)) casts.set(s, (() => { const p = plainOf(s); if (measured(p).moves) return null; try { return cast(p, {}) } catch { return null } })()); return casts.get(s) }

// Is every promise kept? With options, or as it usually is. roles: what the roles ask for that it plays.
function checked(s, options, roles = []) {
  const p = partOf(s, options), m = measured(p), again = () => { const q = partOf(s, options); return q === p ? m.mark : measured(q).mark }, sizes = kindOf(s.make) === 'function' && s.make.options ? {} : Object.fromEntries(['high', 'wide', 'deep'].map(k => [k, options?.[k] ?? s.options[k]]).filter(([, v]) => typeof v === 'number'))
  // Who comes from another kit has said there how large he is, even if he does not play his role here. And another version of a thing is not asked again.
  const facts = { ...s, ...m, front: s.front, roles, sizes, shares: reads.has(stateOf(p)) || !!s.from || !!s.version, get same() { return again() === m.mark }, left: far => { const c = castOf(s); return c ? c.left(far) : m.triangles } }, mend = name => typeof MENDS[name] === 'function' ? MENDS[name](m, facts) : MENDS[name] ?? null
  const list = Object.entries({ ...PROMISES, ...roles.some(r => r.shines) && { light: LIGHT }, ...s.own }).map(([name, [promise, test, asks]]) => { const got = test(m, facts); return { name, promise, ok: got === true ? true : got === null ? null : false, says: got === true ? null : got === null ? asks(m) : typeof got === 'string' ? got : 'it does not', mend: got === true || got === null ? null : mend(name) } })
  return Object.assign(list, { ok: list.every(q => q.ok), faults: list.filter(q => q.ok === false), questions: list.filter(q => q.ok === null), text: list.map(q => q.ok ? `✓ ${q.promise}` : q.ok === null ? `? ${q.says}` : `✗ ${sentence(q.says)}${q.mend ? ` ${sentence(q.mend)}` : ''}`).join('\n') })
}
const sentence = t => (t[0] === '.' ? t : t[0].toUpperCase() + t.slice(1)) + (/[.?!)]$/.test(t) ? '' : '.')

// ---------------------------------------------------------------- kit()

// A palette of one's own: { like: 'Night Bloom', lawn: '#3d4d85' } is that one with another lawn.
const toned = ({ like = 'Spore Reach', ...own }) => { if (!(like in palettes)) fail('E653', `.light({ like: '${like}' }) names no palette`, hint(like, Object.keys(palettes))); return { ...palettes[like], ...Object.fromEntries(Object.entries(own).map(([n, c]) => [NAMES.includes(n) ? n : fail('E161', `a palette has no color '${n}'`, hint(n, NAMES)), String(c).replace('#', '')])) } }
// Whoever only names a palette gets thin mist with it, so that one sees across a valley of a hundred meters.
const AIR = .3, LOOK = p => p.mist(AIR), light = how => typeof how === 'function' ? how : typeof how === 'string' ? how in palettes ? p => p.palette(how).mist(AIR) : fail('E653', `.light() asks for the palette '${how}'`, hint(how, Object.keys(palettes))) : kindOf(how) === 'object' ? (own => p => p.palette(own).mist(AIR))(toned(how)) : fail('E665', `.light() takes the name of a palette, or a lambda from a place to a place, not a ${kindOf(how)}`, ".light('Lantern Marsh'), or .light(p => p.palette('Lantern Marsh').sun(150, 20).mist(1.2))")
// Who can play a role: names, names with weights, or a lambda that chooses for every spot.
const players = (s, role, who) => {
  if (!spoken.has(role)) fail('E679', `there is no role called '${role}', so nobody will ever ask for it`, `${hint(role, [...spoken])} A role of your own begins with the place that asks for it: bare('Yard').role('${role}', { says: '…', high: [1, 2] }).`)
  if (typeof who === 'function' && kindOf(who) === 'function') return { ask: who }
  if (kindOf(who) === 'asset' || kindOf(who) === 'part') fail('E666', `.role('${role}') takes names of this kit, not a ${kindOf(who)}`, `Put it into the kit first: .thing('${nameOf(who)}', …).role('${role}', '${nameOf(who)}')`)
  const likes = kindOf(who) === 'object' ? who : Object.fromEntries([who].flat().map(n => [n, 1])); for (const n in likes) if (!(n in s.things)) fail('E667', `the role '${role}' is given to '${n}', and '${s.name}' has nothing of this name`, hint(n, Object.keys(s.things)))
  return { likes }
}
const mustHave = (s, name, who) => name in s.things ? name : Object.keys(s.things).find(n => s.things[n].was.includes(name)) ?? fail('E667', `${who} speaks of '${name}', and '${s.name}' has nothing of this name`, hint(name, Object.keys(s.things)))
// Another version of a thing under its old name: what somebody has said about the old one still holds, until he says something else. The old one had turned its front to z already.
const again = (s, name, make) => { const now = stateOf(kindOf(make) === 'asset' ? make.name === name ? make : make.called(name) : asset(name, make)), old = s.things[name]; return !old || kindOf(make) === 'asset' ? now : { ...now, says: old.says, tags: old.tags, on: old.on, was: old.was, holds: old.holds, front: old.front === undefined || old.front === null ? old.front : 0, version: true } }
const isKit = (other, who) => kindOf(other) === 'kit' ? stateOf(other) : fail('E682', `${who} takes a kit, not ${other === undefined ? 'nothing' : other === kit ? 'the collection of this book' : `a ${kindOf(other)}`}`, "A kit begins with kit('Mine'), and reed, paper and tin are ready.")
// What would be missing if these things were gone? The roles, the habits and the other things that speak of them.
const speaksOf = (s, name) => [...Object.entries(s.roles).filter(([, r]) => r.likes && name in r.likes).map(([role]) => `the role '${role}'`), ...Object.keys(s.habits).filter(h => h !== name && new RegExp(`\\b${name}\\b`).test(String(s.habits[h].wish))).map(h => `the habit of '${h}'`)]

// #region kit
const kits = api('kit', {
  start: name => typeof name === 'string' && name.trim() ? { name, things: {}, roles: {}, habits: {}, materials: {}, measures: {}, looks: LOOKS, light: LOOK, ground: null, says: null, promises: {} } : fail('E665', 'kit() takes a name', "kit('Tin')"),
  // tin.drum gives the asset called drum. Everything else is a word of the kit.
  born: k => new Proxy({}, { get: (_, name) => { const s = stateOf(k); if (typeof name === 'string') { const own = name in s.things ? name : Object.keys(s.things).find(n => s.things[n].was.includes(name)); if (own) return assetIn(s, own); if (!WORDS.has(name) && !(s.uses ?? []).some(f => name in f.methods)) fail('E667', `'${s.name}' has nothing called '${name}'`, hint(name, [...Object.keys(s.things), ...WORDS])) } return k[name] }, has: (_, name) => typeof name === 'string' ? name in stateOf(k).things : k[name] !== undefined, ownKeys: () => Object.keys(stateOf(k).things), getOwnPropertyDescriptor: (_, name) => name in stateOf(k).things ? { configurable: true, enumerable: true, value: assetIn(stateOf(k), name) } : undefined }),
  methods: {
    says: (s, says) => ({ says }),
    thing: (s, name, make, about = {}) => {
      if (typeof name !== 'string') { about = make ?? {}; make = name; name = nameOf(make) } if (WORDS.has(name)) fail('E668', `a kit has a word of its own called '${name}', so nothing in it can have this name`, `Another name for it, such as '${name}s' or 'old${name}'.`)
      if (kindOf(name) === 'string' && !/^[a-zA-Z_]\w*$/.test(name)) fail('E668', `'${name}' cannot be the name of a thing`, 'Letters and digits, without spaces, because one writes it behind a dot.'); return { things: { ...s.things, [name]: stateOf(told(assets(again(s, name, make)), about)) } }
    },
    things: (s, list) => ({ things: { ...s.things, ...Object.fromEntries(Object.entries(kindOf(list) === 'object' ? list : fail('E665', `.things() takes a table of names, not a ${kindOf(list)}`, '.things({ crate, stool })')).map(([name, make]) => { if (WORDS.has(name)) fail('E668', `a kit has a word of its own called '${name}', so nothing in it can have this name`, `Another name for it, such as 'old${name}'.`); return [name, again(s, name, make)] })) } }),
    // What one has to know about its things, all in one table: .about({ lamp: { says: 'A lit bell on a stalk', tags: ['light'], front: 0 } }).
    about: (s, table) => ({ things: { ...s.things, ...Object.fromEntries(Object.entries(table).map(([name, about]) => [mustHave(s, name, '.about()'), stateOf(told(assets(s.things[name]), about))])) } }),
    // What the names of its materials mean, and which measures all of its parts share.
    materials: (s, table) => { for (const [name, m] of Object.entries(table)) { for (const k in kindOf(m) === 'object' ? m : fail('E665', `the material '${name}' is a table of settings, not a ${kindOf(m)}`, "{ wall: { marks: 'metal', tint: 'slate' } }")) if (!MADE.includes(k)) fail('E665', `the material '${name}' has a '${k}', and no surface knows that`, hint(k, MADE)); spelled(m, `the material '${name}'`) } return { materials: { ...s.materials, ...table } } },
    measures: (s, table) => ({ measures: { ...s.measures, ...table } }),
    // One more thing that can be done to all of its parts, or another way to do one of the usual ones.
    look: (s, name, how, words = null) => ({ looks: { ...s.looks, [name]: [words ?? s.looks[name]?.[0] ?? name, how] } }),
    role: (s, role, who) => ({ roles: { ...s.roles, [role]: players(s, role, who) } }), roles: (s, table) => ({ roles: { ...s.roles, ...Object.fromEntries(Object.entries(table).map(([role, who]) => [role, players(s, role, who)])) } }),
    // Where does it like to be? wish: a number from 0 to 1, or a lambda of the spot. how: what it stands on, whom it looks at, how many keep together.
    habit: (s, name, wish, how = {}) => { mustHave(s, name, '.habit()'); if (kindOf(wish) === 'object') { how = wish; wish = 1 } for (const k in how) if (!HABIT.includes(k)) fail('E141', `.habit() has no option called '${k}'`, hint(k, HABIT)); return { habits: { ...s.habits, [name]: { wish, ...how } } } },
    // One light for all hours, or a table of hours, and at which of them one should see it first: .light({ 13: day, 20: evening }, 20).
    light: (s, how, hour = null) => { if (kindOf(how) !== 'object' || !Object.keys(how).every(h => +h >= 0 && +h <= 24)) return { light: light(how), hours: null, hour }; const table = Object.fromEntries(Object.entries(how).map(([h, f]) => [h, light(f)])), first = hour ?? +Object.keys(table)[0]; return { hours: table, hour: first } },
    ground: (s, soil) => { groundOf(soil); return { ground: soil } },
    // Everything of another kit as well. Where both have something, the other one wins.
    with: (s, other) => { const o = isKit(other, '.with()'); return { things: { ...s.things, ...o.things }, roles: { ...s.roles, ...o.roles }, habits: { ...s.habits, ...o.habits }, materials: { ...s.materials, ...o.materials }, measures: { ...s.measures, ...o.measures }, looks: { ...s.looks, ...o.looks } } },
    // Whatever this kit does not have comes from the other one: its things, whoever plays the roles for which nobody is here, and the materials and measures of which this kit says nothing. Light and ground stay.
    or: (s, other) => {
      const o = isKit(other, '.or()'), things = {}, roles = {}, habits = {}, take = (n, as = n) => { things[as] = as === n ? lentBy(o.things[n], o.name) : { ...lentBy(o.things[n], o.name), name: as, was: [...o.things[n].was, n] }; if (o.habits[n]) habits[as] = o.habits[n]; return as }
      for (const n in o.things) if (!(n in s.things)) take(n)
      // Whoever plays a borrowed role comes along with it. If this kit has something else of the same name, he gets a longer one: reedlantern.
      const own = n => !(n in s.things) || s.things[n] === o.things[n] || s.things[n].from === o.name ? n : take(n, `${o.name.toLowerCase().replace(/\W/g, '')}${n}`)
      for (const [role, r] of Object.entries(o.roles)) if (!(role in s.roles)) roles[role] = r.likes ? { likes: Object.fromEntries(Object.entries(r.likes).map(([n, w]) => [own(n), w])) } : r
      return { things: { ...things, ...s.things }, roles: { ...roles, ...s.roles }, habits: { ...habits, ...s.habits }, materials: { ...o.materials, ...s.materials }, measures: { ...o.measures, ...s.measures } }
    },
    only: (s, ...tags) => { const keep = Object.keys(s.things).filter(n => tags.includes(n) || s.things[n].tags.some(t => tags.includes(t))); if (!keep.length) fail('E667', `nothing in '${s.name}' is called '${tags.join(`' or '`)}', or has such a tag`, hint(tags[0], [...new Set(Object.values(s.things).flatMap(t => t.tags)), ...Object.keys(s.things)])); return pared(s, keep) },
    without: (s, ...names) => { names.forEach(n => mustHave(s, n, '.without()')); return pared(s, Object.keys(s.things).filter(n => !names.includes(n))) },
    change: (s, name, how) => { const own = mustHave(s, name, '.change()'), now = how(assets(s.things[own])); return { things: { ...s.things, [own]: again(s, own, now) } } },
    promise: (s, name, words, test) => ({ promises: { ...s.promises, [name]: [words, test] } }),
  },
  gives: {
    name: s => s.name, names: s => Object.keys(s.things), list: s => Object.keys(s.things).map(n => assetIn(s, n)), cast: s => Object.keys(s.roles), sentence: s => s.says, measure: s => new Proxy(s.measures, { get: (t, k) => k in t || typeof k === 'symbol' || k === 'toJSON' ? t[k] : fail('E669', `'${s.name}' has no measure called '${k}'`, Object.keys(t).length ? hint(k, Object.keys(t)) : `It says its measures like this: .measures({ ${k}: 1.4 }).`) }), place: s => (hour = null) => lightOf(s, hour), soil: s => s.ground,
    // Whoever has these measures, tags, words or this role: tin.find({ role: 'bush', high: [0.8, 1.2] }).
    find: s => (wish = {}) => found(s, wish),
    // Who plays this role at this spot? Gives the asset, or null.
    who: s => (role, address = '', facts = {}) => playing(s, role, address, facts), plays: s => role => playersOf(s, role),
    sheet: s => how => showing.kit(kits.from(s), null, how), uses: s => name => speaksOf(s, name), check: s => (roles = null) => kitChecked(s, roles), print: s => () => Object.fromEntries(Object.keys(s.things).map(n => [n, assetIn(s, n).mark])), changed: s => before => { const now = Object.fromEntries(Object.keys(s.things).map(n => [n, assetIn(s, n).mark])); return { new: Object.keys(now).filter(n => !(n in before)), gone: Object.keys(before).filter(n => !(n in now)), other: Object.keys(now).filter(n => n in before && before[n] !== now[n]) } },
  },
  docs: {
    $: 'A set of parts that fit each other, with names, measures, materials, roles and habits. kit(…).crate({ worn: 0.5 }) gives a part of it', says: 'One sentence about the kit', thing: "Put something in: .thing('crate', ({ high = 1 }) => part('crate')…, { says: '…', tags: ['vessel'] })", things: 'Put several things in, by name: .things({ crate, stool })', about: "What one has to know about its things, in one table: .about({ lamp: { says: 'A lit bell', front: 0 } })",
    materials: "What the names of its materials mean: .materials({ wall: { marks: 'metal', tint: 'slate' } }). A part of the kit says .matter('wall')", measures: 'Measures that all of its parts share, in meters: .measures({ span: 1.4 }). A thing reads them from its second pair of brackets: ({ long = 1 }, { span }) => …', measure: 'These measures, for reading: paper.measure.span', look: "What can be done to all of its parts: .look('frozen', (part, k, measures) => …). worn, leaned, sunk, broken, overgrown and lit are there already",
    role: "Who plays a role in a place: .role('tree', 'pylon'), .role('bush', { drum: 2, crate: 1 }), or a lambda of the spot that gives a name", roles: 'The same for several roles', habit: "Where something likes to be: .habit('cup', ({ edge }) => 1 - edge, { on: 'table', many: 3 }). The lambda gets facts about a spot and gives a number from 0 to 1", light: "The light of the kit: the name of a palette, or a lambda from a place to a place. Or a table of hours, and at which hour one should see it first: .light({ 13: 'Glass Tundra', 20: 'Night Bloom' }, 20)", ground: 'What the ground looks like: a soil, as in a biotope', with: 'Everything of another kit as well', or: 'Whatever is missing here comes from another kit', only: 'Only things with these names or tags', without: 'Without these things', change: "Another version of one thing: .change('drum', drum => drum.fits({ high: 1 }))", promise: 'One more promise that all of its things have to keep',
    names: 'The names of its things', list: 'Its things', find: "Its things by role, tag, words or measures: .find({ tag: 'furniture', high: [0.8, 1.2], glows: true })", who: 'Who plays this role at this place?', plays: 'Everybody who can play this role', check: 'Does everything keep its promises, and fit its roles? .text is a list for reading, .ok says whether all is well', print: 'print(): one short text for every thing. Keep it, and changed() says tomorrow what is different', changed: 'What is new, gone or different since a print', uses: 'Which roles and habits speak of this thing', sheet: 'A page that shows everything in it: show(...tin.sheet({ columns: 6 })). show(tin) does the same', cast: 'The roles for which somebody is here', soil: 'What its ground looks like', place: 'A place in the light of this kit, for a scene of your own: paper.place().ground(0). paper.place(13) at one o\'clock',
  },
})
// #endregion
const HABIT = ['on', 'faces', 'many', 'apart', 'by', 'leans'], WORDS = new Set([...Object.keys(kits.methods), ...Object.keys(kits.gives), 'doc', 'use', 'describe', 'then', 'toJSON', 'state', 'path'])
const pared = (s, keep) => { const things = Object.fromEntries(keep.map(n => [n, s.things[n]])), roles = {}; for (const [role, r] of Object.entries(s.roles)) { if (!r.likes) { roles[role] = r; continue } const likes = Object.fromEntries(Object.entries(r.likes).filter(([n]) => keep.includes(n))); if (Object.keys(likes).length) roles[role] = { likes } } return { things, roles, habits: Object.fromEntries(Object.entries(s.habits).filter(([n]) => keep.includes(n))) } }
// An asset as a member of its kit: it takes the materials, the measures and the looks of the kit. If it comes from another kit, it brings its own along, and where both have something of the same name, the new kit wins.
// Two kits that differ only in their roles, habits or light share their members, and so does whoever borrows a thing.
const members = new WeakMap(), SHARED = ['name', 'materials', 'measures', 'looks'], assetIn = (s, name) => {
  const thing = s.things[name]; let list = members.get(thing); if (!list) members.set(thing, list = []); const old = list.find(q => SHARED.every(k => q.of[k] === s[k]) && q.name === name); if (old) return old.asset
  const { materials, measures } = thing.kit ?? NOTHING, made = assets({ ...s.things[name], kit: { materials: { ...materials, ...s.materials }, measures: { ...measures, ...s.measures }, title: s.name, looks: s.looks, cover: () => { const [a] = playersOf(s, 'cover'); return a ? a() : ready.moss({ size: .35 }) }, who: n => `${s.name[0].toLowerCase()}${s.name.slice(1).replace(/\W/g, '')}.${n}` } })
  list.push({ of: s, name, asset: made }); if (list.length > 8) list.shift(); return made
}
const lent = new WeakMap(), lentBy = (t, from) => { if (t.from) return t; if (!lent.has(t)) lent.set(t, { ...t, from }); return lent.get(t) }
const playersOf = (s, role) => { const r = s.roles[role]; return r?.likes ? Object.keys(r.likes).map(n => assetIn(s, n)) : r ? [...new Set([.1, .3, .5, .7, .9].map(luck => r.ask({ luck, i: Math.floor(10 * luck), n: 10, slope: 0, water: 9, way: 9, wall: 9, trunk: 9, shade: 0, near: () => [], room: 1, high: 1 })))].filter(n => n in s.things).map(n => assetIn(s, n)) : [] }
// #region playing
// Who plays this role at this spot? How much each of them wants to be there is his habit. Then everybody draws his number, and the highest one wins.
// The number belongs to the oldest name of a thing. So one can give it a better name later, and nothing moves.
// anywhere: nobody has said yet where he will stand, so his habit has no say in whether he comes. It says later where he goes (settle, in bare.js).
function playing(s, role, address, facts, more = facts.anywhere) {
  const r = s.roles[role]; if (!r) return null
  if (r.ask) { const name = r.ask({ luck: hash(`${address} luck`) / 2 ** 32, ...facts }), own = kindOf(name) === 'asset' ? name.name : name; return own === null || own === undefined ? null : assetIn(s, mustHave(s, own, `the role '${role}'`)) }
  const oldest = new Map(Object.keys(r.likes).map(n => [s.things[n].was.at(0) ?? n, n]))
  const wish = old => { const name = oldest.get(old), { wish = 1 } = s.habits[name] ?? {}; return r.likes[name] * (more ? 1 : typeof wish === 'function' ? +wish(facts) : wish) }
  const name = winner([...oldest.keys()], address, wish); return name === null ? null : assetIn(s, oldest.get(name))
}
// #endregion
// #region found
const between = (v, wish) => Array.isArray(wish) ? v >= wish[0] && v <= wish[1] : typeof wish === 'boolean' ? !!v === wish : typeof v === 'number' ? Math.abs(v - wish) < .05 * Math.max(1, wish) : v === wish
const FINDS = ['role', 'tag', 'words', 'on', ...MEASURES, 'moves']
function found(s, wish) {
  for (const k in wish) if (!FINDS.includes(k)) fail('E141', `.find() cannot look for '${k}'`, hint(k, FINDS)); if (wish.role !== undefined && !spoken.has(wish.role)) fail('E679', `there is no role called '${wish.role}'`, hint(wish.role, [...spoken]))
  return Object.keys(s.things).map(n => assetIn(s, n)).filter(a => { const t = stateOf(a); return Object.entries(wish).every(([k, v]) => k === 'role' ? playersOf(s, v).some(p => p.name === a.name) : k === 'tag' ? [v].flat().every(q => t.tags.includes(q)) : k === 'words' ? String(v).toLowerCase().split(/\s+/).every(w => `${a.name} ${t.says ?? ''} ${t.tags.join(' ')}`.toLowerCase().includes(w)) : k === 'on' ? t.on === v : between(a[k], v)) })
}
// #endregion
const FILL = ['tree', 'rock', 'bush', 'herb', 'cover', 'swarm', 'step', 'hanging', 'lamp']          // nobody asks these where their front is
// Every thing, one after the other. roles: what a place asks of whoever plays them, such as { seat: { high: [0.35, 0.55] } } (bare.js). Of all others, what they usually ask for.
function kitChecked(s, roles) {
  const asked = Object.entries({ ...Object.fromEntries(Object.keys(s.roles).filter(r => r in ROLES).map(r => [r, ROLES[r]])), ...roles }), plays = new Map(Object.keys(s.roles).map(role => [role, new Set(playersOf(s, role).map(p => p.name))])), lines = [], faults = [], questions = [], open = {}, wide = Math.max(...Object.keys(s.things).map(n => n.length), 0)
  for (const name of Object.keys(s.things)) {
    const a = assetIn(s, name), own = [...plays].filter(([, who]) => who.has(name)).map(([role]) => role), fills = own.length && own.every(role => FILL.includes(role)), mine = asked.filter(([role]) => own.includes(role)).map(([role, r]) => ({ role, ...r }))
    const got = checked({ ...stateOf(a), ...fills && a.faces === undefined && { front: null }, own: { ...s.promises, ...stateOf(a).own } }, undefined, mine)
    for (const q of got.faults) faults.push({ ...q, name, check: q.name }); for (const q of got.questions) { questions.push({ ...q, name, check: q.name, short: ASKS[q.name] ?? q.says }); (open[name] ??= []).push(q.name) }
    lines.push(got.ok ? `✓ ${name}` : `${got.faults.length ? '✗' : '?'} ${name.padEnd(wide)}  ${[...got.faults.map(q => `${sentence(q.says)}${q.mend ? ` ${sentence(q.mend)}` : ''}`), ...got.questions.map(q => ASKS[q.name] ?? q.says)].join(' ')}`)
  }
  const [one] = Object.keys(open).sort((a, b) => open[b].length - open[a].length), answer = one && `The answers belong into .about({ ${one}: { ${open[one].map(q => ({ front: 'front: 0', says: "says: '…'", size: 'fits: { high: 1 }' })[q] ?? `${q}: …`).join(', ')} } }).`
  return { ok: !faults.length && !questions.length, faults, questions, text: [...lines, ...answer ? [answer] : []].join('\n') }
}

// #region light
// The light of a kit at an hour. If the kit has a table of hours, one light goes over into the next, and the sun stands where it usually stands.
function lightOf(s, hour) {
  const table = s.hours, day = s.light(place()); if (!table && hour === null) return day; const at = hour ?? s.hour, now = c => resolve(at, c), sun = c => usualSun(now(c)); if (!table) return typeof at === 'number' ? day.sun(...usualSun(at)) : day.sun(sun)
  if (typeof at === 'number') return mixedAt(table, at)
  const rows = Object.entries(table).map(([h, f]) => [+h, f(place()).sun(sun)]).sort((a, b) => a[0] - b[0]), last = rows.at(-1)
  return rows.reduce((p, [h, light], i) => { const before = i ? rows[i - 1][0] : last[0] - 24; return p.mix(light, c => { const x = ((now(c) % 24) + 24) % 24; return ease(before, h, !i && x >= last[0] ? x - 24 : x) }) }, last[1])
}
const mixedAt = (table, at) => { const rows = Object.entries(table).map(([h, f]) => [+h, f]).sort((a, b) => a[0] - b[0]), n = rows.length, next = rows.findIndex(r => r[0] >= at), [b, B] = rows[next < 0 ? 0 : next], [a, A] = rows[next < 0 ? n - 1 : (next + n - 1) % n], long = (b - a + 24) % 24 || 24, share = ease(0, long, (at - a + 24) % 24), sun = usualSun(at); return share < 1 ? A(place()).sun(...sun).mix(B(place()).sun(...sun), share) : B(place()).sun(...sun) }
// #endregion

// #region begin
// kit('Tin') begins a kit. kit.lamp() is a part of the kit that comes with this book, as it has been since the first chapter.
export const kit = Object.assign(name => kits(name), ready); delete kit.name; delete kit.length
// #endregion
// Whoever writes kit.check() means his own kit. The collection has no roles, no words and no checks.
for (const word of ['things', 'thing', 'about', 'role', 'roles', 'materials', 'measures', 'habit', 'light', 'or', 'with', 'only', 'without', 'change', 'find', 'check', 'print', 'changed', 'names']) if (!(word in ready)) Object.defineProperty(kit, word, { enumerable: false, configurable: true, get: () => fail('E683', `kit.${word} is asked of the collection of this book, and that is only a shelf of parts`, `A kit of your own begins with const mine = kit('Mine'), and then it is mine.${word}.`) })

export { ready, hint, round, given, nameOf, castOf, assets, assetIn, playersOf }
