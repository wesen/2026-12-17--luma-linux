// Light, air, water and sky as lambdas. Each of them runs on the graphics card, once for every pixel.
//
// A lambda is called once, in JavaScript, with pictures in place of numbers, as the lambdas of a press are (press.js explains how).
// What it leaves behind is written as a function for the card, and stage.js puts this function into its programs.
// This file knows nothing about drawing. It also holds what happens in the course of a day: timetable() and the usual day.
import { fail, nearest, kindOf } from './core.js'
import { palettes, NAMES, color } from './palettes.js'
import { box, boxOf, leftBy, picture, program, runner, cardHash, ELSEWHERE } from './press.js'

// ---------------------------------------------------------------- what a pixel knows

// #region facts
// The pictures that a lambda can ask for. `card` is the text with which the graphics card finds one. p is the point that is seen at this
// pixel, eye is where we stand, n is the way that the surface faces, v is the way from the point to the eye, and d the way that we look.
const POINT = {
  far:     { card: () => 'length(p - eye)',                     doc: 'How far away the point is, in meters' },
  sunward: { card: () => 'dot(normalize(p - eye), sunDir)',     doc: 'How much we look towards the sun, from -1 to 1' },
  'at.x':  { card: () => 'p.x', doc: 'Where the point lies: meters to the right' },
  'at.y':  { card: () => 'p.y', doc: 'Where the point lies: meters up' },
  'at.z':  { card: () => 'p.z', doc: 'Where the point lies: meters towards us' },
  t:       { card: () => 'time', doc: 'The time in seconds' },
}
export const KNOWS = {
  light: {
    ...POINT,
    tint:   { wide: 3, given: true, doc: 'The color of the surface in the light, with its marks' },
    shade:  { wide: 3, given: true, doc: 'The color of the surface in the shadow, with its marks' },
    facing: { card: () => 'dot(n, sunDir)',                     doc: 'How much the surface faces the sun: 1 straight at it, 0 along the light, -1 away from it' },
    sunlit: { card: () => 'reached(p, n)',                      doc: '1 where the sun reaches this point, and 0 where something stands in the way' },
    right:  { card: () => 'n.x', doc: 'How much the surface faces to the right, from -1 to 1' },
    top:    { card: () => 'n.y', doc: 'How much the surface faces up, from -1 to 1. A floor has 1' },
    front:  { card: () => 'n.z', doc: 'How much the surface faces towards us, from -1 to 1' },
    aslant: { card: () => '1. - abs(dot(n, v))',                doc: 'How much we look along the surface: 0 straight at it, and 1 at the outline of a form' },
    lamps:  { wide: 3, given: true, doc: 'The light that falls on this point from the lamps near it' },
    grain:  { given: true, doc: 'A little unevenness of the surface, from -1 to 1' },
    usual:  { wide: 3, given: true, doc: 'The color that the library would give this pixel' },
  },
  air: {
    ...POINT,
    usual:  { given: true, doc: 'How much air the library would put in front of this point, from 0 to 1' },
  },
  haze: {
    ...POINT,
    share:  { given: true, doc: 'How much air there is in front of this point, from 0 to 1' },
    beyond: { wide: 3, card: () => 'skyColor(normalize(p - eye))', doc: 'The color of the sky behind this point' },
    usual:  { wide: 3, given: true, doc: 'The color that the library would give the air here' },
  },
  water: {
    ...POINT,
    deep:   { given: true, doc: 'How deep the water is here, in meters' },
    aslant: { card: () => '1. - abs(v.y)',                      doc: 'How much we look along the water: 0 straight down, and 1 along its surface' },
    usual:  { wide: 3, given: true, doc: 'The color that the library would give the water here' },
  },
  sky: {
    turn:   { card: () => 'degrees(atan(d.x, -d.z))',           doc: 'The direction in which we look, in degrees: 0 straight ahead, 90 to the right. The sun has such a number too' },
    height: { card: () => 'degrees(asin(clamp(d.y, -1., 1.)))', doc: 'How high we look, in degrees: 0 at the horizon, 90 straight up' },
    fromSun: { card: () => 'degrees(acos(clamp(dot(d, sunDir), -1., 1.)))', doc: 'How many degrees this direction is away from the middle of the sun' },
    t:      POINT.t,
    usual:  { wide: 3, given: true, doc: 'The color that the library would give the sky here' },
  },
}
// #endregion

// Functions that a lambda finds beside its pictures. Each entry says it twice, for the card and for JavaScript.
const turns = Math.PI / 180, wayTo = (turn, height) => { const a = turn * turns, h = height * turns; return [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)] }
const DOES = {
  luck:   { args: [0, 0], card: (x, y) => `hash(floor(vec2(${x}, ${y})) + .5)`, here: (x, y) => cardHash(Math.floor(x) + .5, Math.floor(y) + .5), doc: 'luck(x, y): a random number from 0 to 1, the same for the whole cell in which x and y lie' },
  mirror: { args: [0, 0], wide: 3, card: (x, y) => `texture(reflection, clamp(uv + vec2(${x}, ${y}) / vec2(1000., 625.), .002, .998)).rgb`, here: () => [0, 0, 0], doc: 'mirror(x, y): the world as it is seen from below the surface, read x units further to the right and y units further up' },
  bottom: { args: [0, 0], wide: 3, card: (x, y) => `texture(under, clamp(here + vec2(${x}, ${y}) / vec2(1000., 625.), .002, .998)).rgb`, here: () => [0, 0, 0], doc: 'bottom(x, y): what lies below the surface, read x units further to the right and y units further up' },
  across: { card: (turn, height) => `degrees(atan(dot(d, rightOf(${turn})), dot(d, wayTo(${turn}, ${height}))))` },
  upward: { card: (turn, height) => `degrees(atan(dot(d, aboveOf(${turn}, ${height})), dot(d, wayTo(${turn}, ${height}))))` },
}
const HELPS = { light: ['luck'], air: ['luck'], haze: ['luck'], water: ['luck', 'mirror', 'bottom'], sky: ['luck'] }
export const LIGHT_TOOLS = { ...Object.fromEntries(Object.entries(DOES).filter(([, d]) => d.doc).map(([k, d]) => [k, d.doc])), from: 'from(turn, height): the way from this direction of the sky to the pixel, as { x, y } in degrees, to the right and up' }

// The programs of the card, and the lambdas that are taken for each.
const SHAPES = {
  light: { wide: 3, who: '.light()', head: 'vec3 lightOf(vec3 p, vec3 n, vec3 v, vec3 tint, vec3 shade, vec3 lamps, float grain, vec3 usual)', list: 'ofLight' },
  air:   { wide: 1, who: '.air()',   head: 'float airOf(vec3 p, float usual)', list: 'ofAir' },
  haze:  { wide: 3, who: 'the color of .air()', head: 'vec3 hazeOf(vec3 p, float share, vec3 usual)', list: 'ofHaze' },
  water: { wide: 3, who: '.water()', head: 'vec3 waterOf(vec3 p, vec3 v, vec2 uv, vec2 here, float deep, vec3 usual)', list: 'ofWater' },
  sky:   { wide: 3, who: '.sky()',   head: 'vec3 skyOf(vec3 d, vec3 usual)', list: 'ofSky' },
}
// What record() shall understand as well.
for (const kind of Object.keys(KNOWS)) for (const [name, fact] of Object.entries(KNOWS[kind])) if (name !== 'usual') ELSEWHERE[name] ??= { ...fact, card: fact.card ?? (() => name) }

// The list that holds the numbers of each program.
export const LISTS = Object.fromEntries(Object.entries(SHAPES).map(([kind, s]) => [kind, s.list]))
// The sliders of the scene, for the settings of a place that are lambdas.
export const slidersOf = (values = {}) => new Proxy(values, { get(o, name) { if (typeof name === 'symbol' || name in o) return o[name]; const near = nearest(name, Object.keys(o)); fail('E113', `the place reads p.${name}, but no param has that name`, near ? `Did you mean p.${near}?` : 'Add it to the part that is shown, with .params(…).') } })

// The object that a lambda receives.
function givenFor(kind) {
  const facts = KNOWS[kind], made = {}, { who } = SHAPES[kind]
  const fact = name => made[name] ??= picture(box('fact', [], facts[name].wide ?? 1, { name }))
  const does = (name, ...args) => picture(box(name, args.map(v => boxOf(v, `${name}(…)`)), DOES[name].wide ?? 1))
  const tools = {
    ...Object.fromEntries(HELPS[kind].map(name => [name, (...args) => does(name, ...DOES[name].args.map((usual, i) => args[i] ?? usual))])),
    noise: (x, y) => picture(box('noise', [boxOf(x, 'noise(…)'), boxOf(y, 'noise(…)')])),
    p: new Proxy({}, { get: (_, name) => typeof name === 'symbol' ? undefined : picture(box('slider', [], 1, { name, factor: 1 })) }),
    ...'at.x' in facts ? { at: { x: fact('at.x'), y: fact('at.y'), z: fact('at.z') } } : {},
    ...kind === 'sky' ? { from: (turn, height) => ({ x: does('across', turn, height), y: does('upward', turn, height) }) } : {},
  }
  const names = [...Object.keys(facts).filter(n => !n.includes('.')), ...Object.keys(tools)]
  return new Proxy({}, { get(_, name) {
    if (typeof name === 'symbol') return undefined
    if (name in tools) return tools[name]
    if (Object.hasOwn(facts, name)) return fact(name)
    const near = nearest(name, names), elsewhere = Object.keys(KNOWS).find(k => Object.hasOwn(KNOWS[k], name) || HELPS[k].includes(name))
    fail('E218', `${who} asks for '${name}', and no picture has that name`, near ? `Did you mean '${near}'?` : elsewhere ? `Only ${SHAPES[elsewhere].who} knows it. Here there are ${names.join(', ')}.` : `There are ${names.join(', ')}.`)
  } })
}

// #region written
// Turn a lambda into a function for the card. Its numbers go along in a list, so that a number can be changed without writing the program again.
const kept = new WeakMap()
export function written(kind, lambda) {
  const old = kept.get(lambda)?.[kind]
  if (old) return old
  const { wide, who, head, list } = SHAPES[kind], end = leftBy(lambda, () => givenFor(kind), who)
  if (wide === 1 && end.wide === 3) fail('E213', `${who} needs a gray picture, and got colors`, 'It says how much air there is, from 0 to 1. The color comes second: .air(lambda, color).')
  const numbers = [], taken = Object.fromEntries(Object.entries(KNOWS[kind]).filter(([, f]) => f.given).flatMap(([name]) => [[name + '@0,0', name], [name, name]]))
  const made = of => program([end], { ...of, taken, table: KNOWS[kind], more: DOES, linear: true })
  const { lines, results, names } = made({ numbers, list }), plain = made({}), value = end.wide === wide ? results[0] : `vec3(${results[0]})`
  const out = { kind, numbers, end, asks: new Set([...names.keys()].map(b => b.op === 'fact' ? b.name : b.op)), text: `uniform float ${list}[${Math.max(1, numbers.length)}];\n${head}{\n  ${[...lines, `return ${value};`].join('\n  ')}\n}`, shown: [...plain.lines, `return ${plain.results[0]};`].join('\n') }
  if (typeof lambda === 'function') kept.set(lambda, { ...kept.get(lambda), [kind]: out })
  return out
}
// #endregion

// The same lambda in JavaScript. scene holds what is the same for all pixels: palette, values and t. The result is a function that takes what one pixel
// knows, and returns its value. way is the direction in which this pixel looks, for from().
export const inScript = (kind, lambda, scene = {}) => {
  let facts
  const aside = i => ({ here: (turn, height) => asideOf(facts.way, turn, height)[i] }), run = runner(written(kind, lambda).end, { ...scene, linear: true, more: { ...DOES, across: aside(0), upward: aside(1), ...scene.more } })
  return known => { facts = known; const v = run(name => facts[name] ?? 0); return SHAPES[kind].wide === 3 && !Array.isArray(v) ? [v, v, v] : v }
}
// The same for one pixel that somebody describes: trial('air', lambda, { far: 30, at: { y: 8 } }). A name that no picture has is refused, and so is a pixel
// that does not say everything the lambda asks for.
export function trial(kind, lambda, facts = {}, scene = {}) {
  const knows = KNOWS[kind] ?? fail('E251', `trial() does not know '${kind}'`, `The first value is ${Object.keys(KNOWS).map(k => `'${k}'`).join(', ')}.`), tells = {}, own = {}
  for (const [name, value] of Object.entries(facts)) {
    if (name === 'at' && 'at.x' in knows) for (const k in value) tells[`at.${k}`] = value[k]
    else if (kind === 'water' && ['mirror', 'bottom'].includes(name)) own[name] = { here: () => value }
    else tells[name] = value
  }
  const names = [...new Set([...Object.keys(knows).map(n => n.split('.')[0]), ...kind === 'water' ? ['mirror', 'bottom'] : []])]
  for (const name in tells) if (!(name in knows)) { const near = nearest(name, names); fail('E251', `trial('${kind}', …) is told '${name}', and no picture has that name`, near ? `Did you mean '${near}'?` : `There are ${names.join(', ')}.`) }
  const asks = written(kind, lambda).asks, needs = [...asks].flatMap(n => n === 'across' || n === 'upward' ? ['turn', 'height'] : n in knows && n !== 't' ? [n] : [])
  for (const name of needs) if (!(name in tells)) { const [a, b] = name.split('.'); fail('E214', `to know the value, the pixel needs '${name}'`, `Write ${b ? `{ ${a}: { ${b}: … } }` : `{ ${name}: … }`}.`) }
  if (kind === 'sky') tells.way = wayTo(tells.turn ?? 0, tells.height ?? 0)
  return inScript(kind, lambda, { ...scene, more: { ...scene.more, ...own } })(tells)
}
const asideOf = (d, turn, height) => { const a = turn * turns, h = height * turns, dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0), to = dot(d, wayTo(turn, height)); return [[Math.cos(a), 0, Math.sin(a)], [-Math.sin(a) * Math.sin(h), Math.cos(h), Math.cos(a) * Math.sin(h)]].map(q => Math.atan2(dot(d, q), to) / turns) }
// Directions of the sky, for the card.
export const DIRECTIONS = `
vec3 wayTo(float turn,float height){float a=radians(turn),h=radians(height);return vec3(sin(a)*cos(h),sin(h),-cos(a)*cos(h));}
vec3 rightOf(float turn){float a=radians(turn);return vec3(cos(a),0.,sin(a));}
vec3 aboveOf(float turn,float height){float a=radians(turn),h=radians(height);return vec3(-sin(a)*sin(h),cos(h),cos(a)*sin(h));}`

// ---------------------------------------------------------------- layers that can be left out

export const LAYERS = ['light', 'shadows', 'lamps', 'air', 'water', 'shine', 'sky']
export const layer = name => LAYERS.includes(name) ? name : fail('E219', `there is no layer called '${name}'`, `Did you mean '${nearest(String(name), LAYERS) ?? 'light'}'? A place has ${LAYERS.join(', ')}.`)
// What is left of a surface, of the water and of the sky without them.
export const BARE = { light: ({ tint }) => tint, water: () => 'water', sky: () => 'haze' }

// ---------------------------------------------------------------- the course of a day

// #region timetable
// Values at certain hours. Between two hours the value is a mixture: of numbers, of lists of numbers, of colors, or of whole palettes.
// After the last hour comes the first one of the next day.
export const timetable = (table, day = 24) => {
  const rows = Object.entries(table).map(([hour, value]) => [+hour, value]).sort((a, b) => a[0] - b[0])
  return hour => {
    const h = ((hour % day) + day) % day, next = rows.findIndex(r => r[0] > h), [a, b] = [rows.at(next < 0 ? -1 : next - 1), rows[Math.max(0, next)]]
    const long = (b[0] - a[0] + day) % day || day, share = ((h - a[0] + day) % day) / long
    return mixture(a[1], b[1], share)
  }
}
function mixture(a, b, t) {
  if (a === b || t === 0) return typeof a === 'string' && Object.hasOwn(palettes, a) ? palettes[a] : a
  if (typeof a === 'number') return a + (b - a) * t
  if (Array.isArray(a)) return a.map((v, i) => mixture(v, b[i], t))
  if (a in palettes && b in palettes) return Object.fromEntries(NAMES.map(n => [n, mixture(color(n, palettes[a]), color(n, palettes[b]), t)]))
  return { a, b, t }                                           // two colors, as blend() writes them
}
// #endregion

// #region day
// The usual day. The sun rises at 6, stands highest at 12:30 and sets at 19. A third number says how strong its light is, from 0 to 1.
// From 20 to 5 the moon takes its place. In between, nothing throws a shadow.
const rise = 6, set = 19, soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const path = (hour, from, to, high, left, right) => { const k = (hour - from) / (to - from); return [left + (right - left) * k, high * Math.sin(Math.PI * k)] }
export const usualSun = hour => {
  const h = ((hour % 24) + 24) % 24
  if (h > rise - 1 && h < set + 1) { const [turn, height] = path(h, rise, set, 58, -48, 72); return [turn, height, soft(-1.5, 5, height)] }
  const [turn, height] = path(h < 12 ? h + 24 : h, set + .5, rise + 23.5, 40, -44, 30); return [turn, height, .4 * soft(1, 8, height)]
}
export const usualDay = {
  colors: timetable({ 4.5: 'Night Bloom', 6.2: 'Opal Shallows', 9: 'Spore Reach', 12.5: 'Glass Tundra', 15.5: 'Pollen Noon', 18: 'Coral Sky', 19.3: 'Ultraviolet Dune', 20.5: 'Lantern Marsh', 22: 'Night Bloom' }),
  sun: usualSun,
  mist: timetable({ 0: 1.2, 5.5: 2.2, 8.5: 1.1, 12.5: .6, 17: .9, 20: 1.2 }),
}
// #endregion
