// Prints. A press turns a scene into ink on paper: it says how wide the pen is, what the paper looks like,
// and then, plate after plate, which ink goes where.
//
// The lambdas of a press run on the graphics card, once for every pixel. JavaScript calls each of them only once,
// with pictures in place of numbers. A picture remembers what is done to it, and so the lambda leaves a graph behind.
// The graph is then written out as a program for the card. This file knows nothing about drawing: stage.js does that.
import { api, asks, fail, nearest, kindOf, stateOf } from './core.js'
import { NAMES, palettes, color } from './palettes.js'

// ---------------------------------------------------------------- how a surface wants its shadows to be drawn

export const MARKS = { plain: 0, stone: 1, bark: 2, leaf: 3, skin: 4, cap: 5, land: 6, opal: 7, agate: 8, film: 9, metal: 10, veil: 11, mossy: 12, beam: 13, iron: 14, glass: 15, crown: 16, wall: 17, floor: 18, steel: 19, sign: 20, hair: 21, eyes: 22, blisters: 23, folds: 24, lit: 25 }
// Every tone has a number, because a surface can hand only numbers to the printer. 9 is for flat land, and 10 to 15 are for tones that a press adds.
export const TONES = { dots: 1, lines: 2, rings: 3, strokes: 4, cross: 5, specks: 6, black: 7, white: 8, bare: 9 }          // bare: no strokes and no outline either, for whatever is only drawn on something else (gloom.js)
// Whoever has a body (throng.js): near by it is drawn with strokes, and farther away it is one filled shape with a clear outline, so that one sees at forty meters who stands there (gloom.js).
// Whoever is somebody: .printed({ darker: SOMEBODY }), or contoured(thing) of ninetynine.js. How a surface is printed fits into sixteen numbers, and one of them was free.
export const SOMEBODY = 9, darkerOf = d => d >= 8 ? 8 : (Math.round(Math.min(1, Math.max(-1, d)) * 7) + 16) % 16
export const FIGURE = 15
// Every kind of surface has a usual tone. Land decides by its slope.
export const USUAL = { stone: 'rings', agate: 'rings', bark: 'strokes', mossy: 'strokes', leaf: 'dots', cap: 'dots', skin: 'dots', metal: 'lines', iron: 'lines', veil: 'white', film: 'white' }

const added = {}                                               // the names of added tones, and their numbers
const toneNumber = name => TONES[name] ?? added[name]
const addTone = name => { if (!toneNumber(name)) { const n = 10 + Object.keys(added).length; if (n > 13) fail('E211', 'there is room for four tones of your own', 'Give an old name to a new tone, and it takes its place.'); added[name] = n } }
// The number for .tone(…) of a part. 0 means that the part said nothing, and the press decides.
export function toneOf(name) {
  if (name === undefined || name === null) return 0
  if (toneNumber(name)) return toneNumber(name)
  const all = [...Object.keys(TONES), ...Object.keys(added)], near = nearest(String(name), all)
  throw Object.assign(new Error(`there is no tone called '${name}'`), { code: 'E163', hint: near ? `Did you mean '${near}'?` : `Shadows can be drawn as ${all.join(', ')}. A press can add more, with .tone(name, lambda).` })
}

// ---------------------------------------------------------------- what can be done to a picture

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const lum = c => typeof c === 'number' ? c : .3 * c[0] + .59 * c[1] + .11 * c[2]

// #region operations
// Everything that can be done to a picture. Each entry says it twice: `card` writes it for the graphics card, and `here`
// does it in JavaScript, for one pixel. `usual` holds the values that are taken for what is left out.
const OPERATIONS = {
  plus:    { card: (a, b) => `${a} + ${b}`,          here: (a, b) => a + b },
  minus:   { card: (a, b) => `${a} - ${b}`,          here: (a, b) => a - b },
  times:   { card: (a, b) => `${a} * ${b}`,          here: (a, b) => a * b },
  per:     { card: (a, b) => `${a} / ${b}`,          here: (a, b) => a / b },
  over:    { card: (a, b) => `max(${a}, ${b})`,      here: Math.max },
  under:   { card: (a, b) => `min(${a}, ${b})`,      here: Math.min },
  apart:   { card: (a, b) => `abs(${a} - ${b})`,     here: (a, b) => Math.abs(a - b) },
  flip:    { card: a => `1. - ${a}`,                 here: a => 1 - a },
  root:    { card: a => `sqrt(max(${a}, 0.))`,       here: a => Math.sqrt(Math.max(a, 0)) },
  power:   { card: (a, k) => `pow(max(${a}, 0.), ${k})`, here: (a, k) => Math.max(a, 0) ** k },
  doubled: { card: a => `exp2(${a})`,                here: a => 2 ** a },
  whole:   { card: a => `floor(${a})`,               here: Math.floor },
  rest:    { card: a => `fract(${a})`,               here: a => a - Math.floor(a) },
  wave:    { card: a => `sin(6.2832 * ${a})`,        here: a => Math.sin(2 * Math.PI * a) },
  exp:     { card: a => `exp(${a})`,                 here: Math.exp },
  fold:    { card: (a, k) => `${k} - abs(${a})`,     here: (a, k) => k - Math.abs(a), usual: [0] },
  clamp:   { card: (a, lo, hi) => `clamp(${a}, ${lo}, ${hi})`, here: (a, lo, hi) => clamp(a, lo, hi), usual: [0, 1] },
  band:    { card: (a, lo, hi) => `band(${a}, ${lo}, ${hi})`,  here: (a, lo, hi) => smooth(lo, hi, a) },
  ramp:    { card: (a, lo, hi) => `ramp(${a}, ${lo}, ${hi})`,  here: (a, lo, hi) => clamp((a - lo) / (hi - lo), 0, 1) },
  terrace: { card: (a, high, flat) => `terrace(${a}, ${high}, ${flat})`, here: (a, high, flat) => { const n = a / high, i = Math.floor(n), k = Math.min(flat, .999) / 2; return high * (i + smooth(k, 1 - k, n - i)) }, usual: [.25, .8] },
  below:   { card: (a, b) => `below(${a}, ${b})`,    here: (a, b) => a < b ? 1 : 0 },
  above:   { card: (a, b) => `below(${b}, ${a})`,    here: (a, b) => a > b ? 1 : 0 },
  mix:     { card: (a, x, y) => `mix(${x}, ${y}, ${a})`, here: (a, x, y) => x + (y - x) * a, colors: true },
  gray:    { card: a => `lum(${a})`,                 here: lum, from: 3, gives: 1 },
  richer:  { card: (a, k) => `mix(vec3(lum(${a})), ${a}, ${k})`, here: (a, k) => a, from: 3 },
  red:     { card: a => `${a}.r`,                    here: c => c[0], from: 3, gives: 1 },
  green:   { card: a => `${a}.g`,                    here: c => c[1], from: 3, gives: 1 },
  blue:    { card: a => `${a}.b`,                    here: c => c[2], from: 3, gives: 1 },
}
// #endregion
const BOTH = new Set(['plus', 'minus', 'times', 'per', 'over', 'under', 'flip', 'mix', 'power', 'clamp'])      // these work on colors too, for red, green and blue at once
const DOCS = {
  $: 'One number, or one color, for every pixel of the picture. It is computed on the graphics card',
  plus: 'Add a number or another picture', minus: 'Subtract a number or another picture', times: 'Multiply by a number or by another picture', per: 'Divide by a number or by another picture',
  over: 'The larger of the two values', under: 'The smaller of the two values', apart: 'How far two values are from each other, without a sign', flip: '1 minus the value: black becomes white, and white becomes black', root: 'The square root', power: 'The value to the power of k', doubled: '2 to the power of the value: 0 becomes 1, 1 becomes 2, 2 becomes 4',
  whole: 'The whole number below the value', rest: 'What is left over behind the whole number: 2.7 becomes 0.7', wave: 'A wave between -1 and 1, once for every whole number', exp: 'What Math.exp does: 1 at 0, and smoothly towards 0 for negative values',
  fold: 'Turn every distance from zero into a fall', clamp: 'Keep the values between two limits, usually 0 and 1', band: 'Rise smoothly from 0 to 1 between two values', ramp: 'Rise from 0 to 1 in a straight line between two values', terrace: 'Flatten the values into steps: the height of a step, then the share of it that is flat',
  below: '1 where the value is lower than this, and 0 elsewhere', above: '1 where the value is higher than this, and 0 elsewhere', mix: 'Where the value is 0 take the first, where it is 1 take the second: two numbers or two colors',
  gray: 'How light a color is, from 0 to 1', red: 'How much red light is in a color, from 0 to 1', green: 'How much green light is in a color, from 0 to 1', blue: 'How much blue light is in a color, from 0 to 1', richer: 'Make the colors stronger, or weaker below 1', beside: 'The same picture, read this many units further to the right, and up. On a small screen it goes at least to the next pixel',
  map: 'Fields have it, pictures do not: its lambda would want a number, and a picture has none yet', warp: 'Fields have it, pictures do not. .beside(dx, dy) reads a picture at another place',
  at: 'The value for one pixel, computed in JavaScript: .at({ gray: 0.3 })', shader: 'The program that is written for the graphics card', formula: 'The graph, as one line of text', steps: 'The graph, as a list of its boxes',
}

// #region record
// A box of the graph. op is what is done, and args are the boxes that it needs.
// wide is 3 for a color, and 1 for a number.
export const box = (op, args, wide = 1, more = {}) => ({ op, args, wide, ...more })

// Doing something to a picture makes a new box, and the new box points to the old one.
// Nothing is computed.
function step(op, first, given) {
  const { usual = [], here } = OPERATIONS[op]
  const wanted = here.length - 1, missing = wanted - usual.length
  // What stands in the brackets becomes boxes, too. For what is left out there is a usual value.
  const rest = Array.from({ length: wanted },
    (_, i) => boxOf(given[i] ?? usual[i - missing], `.${op}(…)`))
  const args = [first, ...rest]
  return box(op, args, widthOf(op, args))
}

// Whatever stands in the brackets of a method, or comes out of a lambda, becomes a box.
export function boxOf(value, who) {
  const kind = kindOf(value), held = stateOf(value)
  if (kind === 'picture') return held.box
  if (kind === 'number' && Number.isFinite(value)) return box('number', [], 1, { value })
  if (kind === 'string') return inkOf(value)                        // 'flower', or '#1c4a8c'
  if (kind === 'param') return box('slider', [], 1, { name: held.name, factor: held.factor })
  if (kind === 'live') return box('live', [], 1, { lambda: held.lambda })
  if (isBlend(value)) return mixtureOf(value, who)
  return refuse(value, kind, who)
}
// #endregion
const isBlend = value => value?.a !== undefined && value?.b !== undefined
const mixtureOf = ({ a, b, t }, who) => box('mix', [box('number', [], 1, { value: clamp(t, 0, 1) }), boxOf(a, who), boxOf(b, who)], 3)
// How many numbers has the result, and does the operation work on colors at all?
function widthOf(op, args) {
  const { from, gives, colors } = OPERATIONS[op], [first, ...rest] = args
  if (from === 3 && first.wide !== 3) fail('E213', `.${op}() needs a picture in color`, `${nameOf(first)} is gray already.`)
  if (!BOTH.has(op) && from !== 3 && args.some(a => a.wide === 3)) fail('E213', `.${op}() works on gray pictures, and ${nameOf(args.find(a => a.wide === 3))} is in color`, 'Take .gray() first: it says how light the color is.')
  return gives ?? Math.max(...(colors ? rest : args).map(a => a.wide))
}
function refuse(value, kind, who) {
  if (kind === 'function') fail('E212', `${who} was given a function in place of a value`, 'Call it, with its brackets.')
  fail('E212', `${who} needs a picture or a number, and got ${value === undefined ? 'nothing' : `a ${kind}`}`, value === undefined ? 'A lambda with braces needs the word return.' : 'A lambda of a press works with the pictures it is given, such as gray or edge.')
}
// A box as somebody would have written it. What is long is left out.
const asCode = b => { const text = b.op === 'fact' ? b.name : b.op === 'slider' ? `p.${b.name}` : b.op === 'number' ? String(+b.value.toFixed(3)) : b.op in OPERATIONS ? `${asCode(b.args[0])}.${b.op}(${b.args.slice(1).map(asCode).join(', ')})` : b.name ? `'${b.name}'` : `${b.op}(…)`; return text.length > 44 ? '(…)' : text }
const inkOf = name => { if (name[0] === '#') return box('hex', [], 3, { hex: name }); if (!NAMES.includes(name)) color(name, palettes['Spore Reach']); return box('ink', [], 3, { name }) }      // color() answers a misspelled name
const nameOf = b => b.op === 'fact' ? `'${b.name}'` : b.op === 'number' ? String(b.value) : b.op === 'slider' ? `p.${b.name}` : `the result of .${b.op}()`

// The same graph, read at another place of the paper. Only its beginnings change.
const moved = (b, dx, dy, done = new Map()) => { if (done.has(b)) return done.get(b); const n = b.op === 'fact' ? { ...b, dx: (b.dx ?? 0) + dx, dy: (b.dy ?? 0) + dy } : b.args.length ? { ...b, args: b.args.map(a => moved(a, dx, dy, done)) } : b; done.set(b, n); return n }

export const picture = api('picture', {
  start: b => ({ box: b }),
  methods: {
    ...Object.fromEntries(Object.keys(OPERATIONS).map(op => [op, (s, ...given) => ({ box: step(op, s.box, given) })])),
    beside: (s, dx, dy = 0) => { if (typeof dx !== 'number' || typeof dy !== 'number') fail('E212', '.beside() takes plain numbers', 'How many units to the right, and how many up.'); return { box: moved(s.box, dx, dy) } },
    map: () => fail('E217', 'a picture has no .map()', 'The lambda of .map() wants a number, and a picture has none yet. Write the same with .times(), .plus(), .root() and so on.'),
    warp: () => fail('E217', 'a picture has no .warp()', 'To read it at another place, write .beside(dx, dy) with plain numbers.'),
  },
  gives: {
    at: s => facts => valueOf(s.box, name => {
      const [a, b] = name.split('.'), v = facts[name] ?? (b ? facts[a]?.[b] : undefined)
      if (v === undefined) fail('E214', `to know the value, the pixel needs '${name}'`, `Write .at({ ${b ? `${a}: { ${b}: … }` : `${a}: …`} }).`)
      return v
    }),
    shader: s => () => program([s.box]).lines.join('\n'), formula: s => formula(s.box), steps: s => stepsOf(s.box),
  },
  docs: DOCS,
  born: made => watch ? watch(made) : made,
  plain: ({ box: b }, wanted) => fail('E210', `${nameOf(b)} is a picture and has no number yet`, wanted === 'string' ? 'It cannot become a piece of text.' : 'JavaScript wanted one for +, -, *, <, > or Math. Use .plus(), .minus(), .times(), .below(), .above(), .over(), .under() or .root(). In place of an if, use .mix().'),
})

// ---------------------------------------------------------------- what a press knows about a pixel

// #region facts
// The pictures that a lambda can ask for. `card` says where the graphics card finds one: `read` gives the four numbers of a hidden
// picture at this pixel, `ask` gives another fact, and `p` is the place on the paper. The paper is 1000 units wide and 625 high.
export const FACTS = {
  color:  { wide: 3, card: q => `smoothed(${q.p})`,               doc: 'The scene in color, with light, shadow and air' },
  gray:   { card: q => `lum(${q.ask('color')})`,                  doc: 'How light the picture is, from 0 for black to 1 for white' },
  exposed: { wide: 3, card: q => `exposedOf(${q.ask('color')})`,  doc: 'The scene in color, made lighter or darker until its average is a middle gray' },
  measured: { card: q => `levelOf(${q.ask('gray')}, ${q.read('hints')}.r)`, doc: 'How much lighter than the average of the picture, counted in spreads' },
  dark:   { card: q => `darkOf(${q.ask('measured')})`,               doc: 'How much ink this place needs, compared with the rest of the picture: 0 is white paper, 1 is solid black' },
  solid:  { card: q => `solidOf(${q.ask('dark')}, ${q.read('hints')}.r)`, doc: '1 where nothing but ink is left, or where a surface asks for black' },
  shadow: { card: q => `shadowOf(${q.read('hints')})`,            doc: 'How far a surface is turned away from the light, or how deep it is in the shadow of something, from 0 to 1' },
  edge:   { card: q => `band(texture(colors, uvOf(${q.p})).a, .16, .42)`,       doc: '1 on the outline of things, as wide as the pen' },
  crease: { card: q => `creased(${q.p})`,                         doc: '1 where a surface turns sharply' },
  far:    { card: q => `${q.read('shapes')}.w`,                   doc: 'How far away it is, in meters. The hall is 1000 meters away' },
  who:    { card: q => `${q.read('shapes')}.z`,                   doc: 'A random number from 0 to 1 for every copy, made from its address' },
  sky:    { card: q => `step(500., ${q.read('shapes')}.w)`,       doc: '1 where there is nothing but the hall' },
  right:  { card: q => `${q.read('shapes', 'faceOf')}.x`,         doc: 'How much the surface faces to the right, along x, from -1 to 1. The hall faces nowhere and has 0' },
  top:    { card: q => `${q.read('shapes', 'faceOf')}.y`,         doc: 'How much the surface faces up, along y, from -1 to 1. A floor has 1' },
  front:  { card: q => `${q.read('shapes', 'faceOf')}.z`,         doc: 'How much the surface faces to the front, along z, from -1 to 1. That is towards us, as long as nobody turns the picture' },
  'at.x': { card: q => `${q.point()}.x`,                          doc: 'Where the surface is in the world, in meters, as in every other lambda: at.x, at.y and at.z' },
  'at.y': { card: q => `${q.point()}.y`,                          doc: 'How high the surface is, in meters' },
  'at.z': { card: q => `${q.point()}.z`,                          doc: 'Where the surface is in the world, in meters, along z' },
  accent: { card: q => `accentOf(${q.ask('color')})`,             doc: '1 where the picture has much more of the spot color than elsewhere' },
  x:      { card: q => `${q.p}.x`,                                doc: 'The place on the paper: from 0 at the left edge to 1000' },
  y:      { card: q => `${q.p}.y`,                                doc: 'The place on the paper: from 0 at the lower edge up' },
  amount: { card: () => null,                                     doc: 'The slider that belongs to this print, from 0 to 1' },
  way:    { card: q => `wayOf(${q.read('hints')}.r)`,             hidden: true },
  ruled:  { card: q => `${q.read('hints')}.g`,                    hidden: true },
}
// #endregion
// What the programs for light, air, water and sky know about a pixel. light.js fills this table, so that record() understands their lambdas too.
export const ELSEWHERE = {}
const EARLY = ['far', 'who', 'sky', 'right', 'top', 'front', 'at.x', 'at.y', 'at.z', 'shadow', 'x', 'y', 'amount']      // the pen is drawn before there is a picture whose light could be measured

// Patterns that turn a darkness into black and white. Each covers the share of the paper that it is given.
const PATTERNS = {
  dots:    { usual: { size: 4.35, angle: 45 },  doc: 'dots(k, { size, angle }): a screen of dots that covers the share k of the paper' },
  lines:   { usual: { size: 4.35, angle: -30 }, doc: 'lines(k, { size, angle }): straight lines that cover the share k of the paper' },
  specks:  { usual: { size: 2.9 },              doc: 'specks(k, { size }): loose points that cover the share k of the paper' },
  hatch:   { usual: {},                         doc: 'hatch(k): pen strokes that follow the form of each thing and cover the share k of it. The thing decides which way they run: around it, along it, or both' },
  tone:    { usual: { size: 4.35, angle: 45, steps: 0 }, doc: 'tone(k, { size, angle, steps }): the pattern that each surface asks for. With steps: 4, dots and straight lines come in four strengths' },
}
export const TOOLS = { ...Object.fromEntries(Object.entries(PATTERNS).map(([k, v]) => [k, v.doc])), brush: 'brush({ size }): the scene in brush strokes, in color', noise: 'noise(x, y): smooth random numbers from 0 to 1' }

const whole = names => [...new Set(names.map(n => n.split('.')[0]))]      // at.x, at.y and at.z are found under at
// The object that a lambda of a press receives.
function factsFor(who, names, own, more = {}) {
  const made = {}, fact = name => made[name] ??= picture(box('fact', [], (FACTS[name] ?? more[name]).wide ?? 1, { name })), b = name => boxOf(fact(name))
  const pattern = name => { const { usual } = PATTERNS[name], keys = Object.keys(usual); return asks(name, usual, (k, how) => picture(box(name, [boxOf(k, `${name}(…)`), b('x'), b('y'), b('ruled'), ...keys.map(o => boxOf(how[o], `${o} of ${name}()`)), ...(name === 'tone' ? [b('way')] : [])]))) }
  const tools = {
    ...Object.fromEntries(Object.keys(PATTERNS).filter(n => n !== 'tone').map(n => [n, pattern(n)])),
    // The pattern of each surface. A tone that this press has added takes the place of the built-in one where a surface asks for it.
    tone: asks('tone', PATTERNS.tone.usual, (k, how) => {
      let all = pattern('tone')(k, how)
      for (const [name, lambda] of Object.entries(own)) all = picture(box('wanted', [boxOf(all), boxOf(lambda(picture(boxOf(k, 'tone(…)')), given), `.tone('${name}')`), b('way')], 1, { number: toneNumber(name) }))
      return all
    }),
    brush: asks('brush', { size: 5.3 }, how => picture(box('brush', [b('x'), b('y'), boxOf(how.size, 'size of brush()')], 3))),
    at: { get x() { return fact('at.x') }, get y() { return fact('at.y') }, get z() { return fact('at.z') } },
    noise: (x, y) => picture(box('noise', [boxOf(x, 'noise(…)'), boxOf(y, 'noise(…)')])),
    p: new Proxy({}, { get: (_, name) => typeof name === 'symbol' ? undefined : picture(box('slider', [], 1, { name, factor: 1 })) }),
  }
  const given = new Proxy({}, { get(_, name) {
    if (typeof name === 'symbol') return undefined
    if (name in tools) return tools[name]
    if (names.includes(name) || name in more) return fact(name)
    if (name in FACTS && !FACTS[name].hidden) fail('E215', `the pen does not know '${name}'`, `It is drawn before the light is measured. It knows ${whole(names).join(', ')}.`)
    const all = [...new Set([...whole([...names, ...Object.keys(more)]), ...Object.keys(tools)])], near = nearest(String(name), all)
    fail('E215', `${who} asks for '${String(name)}', and no picture has that name`, near ? `Did you mean '${near}'?` : `There are ${all.join(', ')}.`)
  } })
  return given
}
const SEEN = Object.keys(FACTS).filter(n => !FACTS[n].hidden)

// #region judged
// Call a lambda once, with pictures, and return the box that it leaves behind. facts makes the object that it receives.
//
// JavaScript never says that somebody has asked whether a picture is true. In an if, a ? :, an && and a !, a picture counts as true, because it is an
// object. So we find out in another way. A picture that was asked for, or made, and that leads to nothing, is suspicious. The lambda is called again
// with something else in the place of this one picture: false, true, 0 or 1. If that changes what the lambda does, it has looked at the picture itself.
let watch = null                                               // while a lambda runs, every new picture is reported here
export function leftBy(lambda, facts, who) {
  if (kindOf(lambda) !== 'function') return boxOf(lambda, who)
  if (watch) return boxOf(lambda(facts()), who)                // a lambda inside of another one
  const run = (number, stand) => {
    const made = []
    watch = value => made.push(stateOf(value).box) - 1 === number ? stand : value
    try { return { made, end: boxOf(lambda(facts()), who) } } catch (fault) { return { made, fault } } finally { watch = null }
  }
  const first = run()
  if (first.fault) throw first.fault
  const led = new Set([first.end]), follow = b => b.args.forEach(a => { if (!led.has(a)) { led.add(a); follow(a) } })
  first.made.forEach(follow); follow(first.end)
  if (first.made.every(b => led.has(b))) return first.end
  const trace = tracer(), before = trace(first)
  if (trace(run()) === before) first.made.forEach((b, i) => {  // a lambda that does something else every time cannot be judged
    if (!led.has(b)) for (const stand of [false, true, 0, 1]) {
      const again = run(i, stand)
      if (again.fault ? again.fault.code : trace(again) !== before) fail('E250', `the condition ${asCode(b)} is always true`, `It is a picture, and in JavaScript every object is true. A lambda ${/^\./.test(who) ? `for ${who} ` : ''}is called only once, so an if, a ? : or an && cannot decide for each pixel. Write ${asCode(b)}.mix(no, yes) in place of ${asCode(b)} ? yes : no.`)
    }
  })
  return first.end
}
// What a lambda has done, as a text: the number of every box that it has made. Two boxes have the same number if they do the same with the same.
function tracer() {
  const numbers = new Map(), known = new Map()
  const number = b => {
    if (known.has(b)) return known.get(b)
    const words = [b.op, b.name, b.value, b.hex, b.dx, b.dy, b.number, b.factor, b.lambda, ...b.args.map(number)].join('|')
    if (!numbers.has(words)) numbers.set(words, numbers.size)
    known.set(b, numbers.get(words))
    return numbers.get(words)
  }
  return ({ made, end, fault }) => fault ? String(fault) : [...made, end].map(number).join()
}
// #endregion
// Call a lambda with pictures, to look at what it leaves behind.
export const record = lambda => picture(leftBy(lambda, () => factsFor('record()', SEEN, {}, ELSEWHERE), 'record()'))

// ---------------------------------------------------------------- one pixel, in JavaScript

export const cardHash = (x, y) => hash(x, y)
const hash = (x, y) => { let q = [x, y, x].map(v => v * .1031 - Math.floor(v * .1031)); const d = q[0] * (q[1] + 33.33) + q[1] * (q[2] + 33.33) + q[2] * (q[0] + 33.33); q = q.map(v => v + d); const v = (q[0] + q[1]) * q[2]; return v - Math.floor(v) }
const cardNoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v }
const root5 = (k, [a, b, c, d, e]) => { const r = Math.sqrt(k); return r * (a + r * (b + r * (c + r * (d + r * e)))) }

// #region law
// The law of a tone: it covers the share of the paper that it is given. Each pattern has a height at
// every point, and there is ink where the height is above a limit. These functions give the limit.
export const limits = {
  // The heights of lines and of hatching fall evenly from 1 to 0. So 30% of them lie above 0.7.
  lines: k => 1 - k,
  hatch: k => 1 - k,
  // The heights of dots do not. We counted, and this curve goes through the results.
  // Above one half it is the same curve, turned round.
  dots: k => {
    const s = Math.min(k, 1 - k)
    const t = 1 - s * (1.5831 - s * (1.4250 - s * (1.1767 - s * 1.3183)))
    return k < 0.5 ? t : 1 - t
  },
}
// The height of a screen of dots: two waves, one across the other. Their sum runs from -2 to 2, and
// here it is brought to the range from 0 to 1. A sum of 0.53 is a height of 0.63.
export const heightOfDots = (x, y, size, angle) => {
  const a = angle * Math.PI / 180
  const u = (x * Math.cos(a) + y * Math.sin(a)) / size
  const v = (y * Math.cos(a) - x * Math.sin(a)) / size
  return 0.5 + 0.25 * (Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v))
}
// #endregion
const heightOfLines = (x, y, size, angle) => { const a = angle * Math.PI / 180, u = (y * Math.cos(a) - x * Math.sin(a)) / size; return 1 - 2 * Math.abs(u - Math.floor(u) - .5) }
const loose = (px, py, cell, t) => { for (let i = 0; i < 9; i++) { const u = Math.floor(px / cell) + i % 3 - 1, v = Math.floor(py / cell) + Math.floor(i / 3) - 1; if (hash(u + .5, v + .5) > t * 1.3) continue; if (Math.hypot(px - (u + .5 + .8 * (hash(u + 7.3, v + 7.3) - .5)) * cell, py - (v + .5 + .8 * (hash(u + 13.7, v + 13.7) - .5)) * cell) < cell * (.20 + .34 * t)) return 1 } return 0 }
const ink = {
  dots: (k, x, y, _, size, angle) => k <= 0 ? 0 : k >= 1 ? 1 : +(heightOfDots(x, y, size, angle) > limits.dots(k)),
  lines: (k, x, y, _, size, angle) => +(heightOfLines(x, y, size, angle) > limits.lines(k)),
  hatch: (k, x, y, ruled) => +(ruled > limits.hatch(clamp(k, 0, 1))),
  specks: (k, x, y, _, size) => loose(x, y, size, SPECKS(clamp(k, 0, 1))),
  tone: (k, x, y, ruled, size, angle, steps, way) => { const s = steps ? OPERATIONS.terrace.here(k, 1 / steps, .6) : k; return way === 2 ? ink.lines(s, x, y, 0, size, angle - 75) : way > 2 && way < 6 ? ink.hatch(k, x, y, ruled) : way === 6 ? ink.specks(k, x, y, 0, size * .66) : way === 7 ? +(k > .25) : way === 8 ? 0 : ink.dots(s, x, y, 0, size, angle) },
}
const SPECKS = k => clamp(root5(k, [.2306, 3.2985, -3.7565, -1.6006, 3.4306]), 0, 1.5)              // how many points, and how large, for the share k
// Prepare a graph for pixels in JavaScript: its boxes, each after those that it needs. The result computes one pixel. read(name, dx, dy) gives the facts.
// scene holds what is the same for all pixels. light.js works with amounts of light (linear) and has functions of its own (more).
export function runner(end, scene = {}) {
  const list = [], at = new Map(), visit = b => { if (at.has(b)) return; b.args.forEach(visit); at.set(b, list.length); list.push(b) }
  visit(end)
  const seen = q => scene.linear ? q : q ** (1 / 2.2), wide = f => (...v) => v.some(Array.isArray) ? [0, 1, 2].map(i => f(...v.map(q => Array.isArray(q) ? q[i] : q))) : f(...v)
  const steps = list.map(b => {
    const [i, j, k] = b.args.map(a => at.get(a)), all = b.args.map(a => at.get(a)), same = value => () => value, with_ = f => v => f(...all.map(q => v[q]))
    if (b.op === 'number') return same(b.value)
    if (b.op === 'fact') return (v, read) => read(b.name, b.dx ?? 0, b.dy ?? 0)
    if (b.op === 'slider') return same(scene.values?.[b.name] * b.factor)
    if (b.op === 'live') return same(b.lambda({ t: scene.t ?? 0 }))
    if (b.op === 'ink') return same(color(b.name, scene.palette ?? palettes['Spore Reach']).map(seen))
    if (b.op === 'hex') return same(color(b.hex).map(seen))
    if (scene.more?.[b.op]) return with_(scene.more[b.op].here)
    if (b.op === 'noise') return v => cardNoise(v[i], v[j])
    if (b.op === 'wanted') return v => v[k] === b.number ? v[j] : v[i]
    if (b.op in ink) return with_(ink[b.op])
    if (['gray', 'red', 'green', 'blue'].includes(b.op)) return v => OPERATIONS[b.op].here(v[i])
    if (b.op === 'richer') return v => { const l = lum(v[i]); return v[i].map(q => l + (q - l) * v[j]) }
    const f = OPERATIONS[b.op].here
    return b.args.some(a => a.wide === 3) ? with_(wide(f)) : all.length === 1 ? v => f(v[i]) : all.length === 2 ? v => f(v[i], v[j]) : v => f(v[i], v[j], v[k])
  }), v = []
  return read => { for (let q = 0; q < steps.length; q++) v[q] = steps[q](v, read); return v[steps.length - 1] }
}
const valueOf = (end, read, scene) => runner(end, scene)(read)
export const pixel = (value, read, scene) => valueOf(boxOf(value), read, scene)

// ---------------------------------------------------------------- the graph as a program

const inWords = { number: b => String(+b.value.toFixed(4)), fact: b => b.dx || b.dy ? `${b.name} beside (${b.dx}, ${b.dy})` : b.name, slider: b => `p.${b.name}`, live: () => 'live', ink: b => b.name, hex: b => b.hex }
const patternArgs = b => b.op in PATTERNS ? b.args.filter((_, i) => i === 0 || i > 3 && !(b.op === 'tone' && i === b.args.length - 1)) : b.op === 'brush' ? b.args.slice(2) : b.args      // place and kind of surface go without saying
const formula = b => inWords[b.op]?.(b) ?? `${b.op}(${patternArgs(b).map(formula).join(', ')})`
// Which value is shown as white when a box is shown as a picture? Most pictures hold numbers from 0 to 1, but meters and sizes are larger.
const whiteOf = b => b.op === 'fact' ? { far: 60, x: 1000, y: 1000, 'at.x': 20, 'at.y': 10, 'at.z': 20 }[b.name] ?? 1 : b.op === 'mix' && b.wide === 1 ? Math.max(1, ...b.args.slice(1).map(a => a.op === 'number' ? a.value : 1)) : b.op === 'times' && b.args[1].op === 'number' ? Math.max(1, b.args[1].value) : 1
// The boxes of a graph, each after the boxes that it needs.
function stepsOf(end) { const list = [], seen = new Set(), visit = b => { if (seen.has(b)) return; seen.add(b); patternArgs(b).forEach(visit); list.push(b) }; visit(end); return list.map(b => ({ op: b.op, words: inWords[b.op]?.(b) ?? b.op, wide: b.wide, white: whiteOf(b), needs: patternArgs(b).map(a => list.indexOf(a)), value: b.value, box: b })) }

const written = v => { const s = String(+(+v).toPrecision(7)); return /[.e]/.test(s) ? s : s + '.' }              // the card tells 2 and 2. apart
// #region write
// Write a graph as a program for the card: one line for each box, and each box after those that it needs.
// A box that is needed twice is written once. That is why it has a name.
// The programs of light.js are written in the same way. They have facts and functions of their own (table, more), and colors as amounts of light (linear).
export function program(ends, { numbers = null, names = {}, taken = {}, table = FACTS, more = {}, linear = false, list = 'k' } = {}) {
  const lines = [], done = new Map(), reads = new Map(Object.entries(taken)), inks = new Set(), facts = new Set()
  let count = 0
  const line = (type, name, text) => { lines.push(`${type} ${name} = ${text};`); return name }
  const once = (key, type, name, text) => { if (!reads.has(key)) reads.set(key, line(type, name + (reads.has(name) ? ++count : ''), text())); if (!reads.has(name)) reads.set(name, name); return reads.get(key) }

  // A fact is read from a hidden picture, or worked out from another fact.
  const fact = (name, dx = 0, dy = 0) => {
    if (name === 'amount') return name                          // the same for every pixel, and known already
    const tag = name.replace('.', '_'), key = `${name}@${dx},${dy}`, p = dx || dy ? `(p + away(vec2(${written(dx)}, ${written(dy)})))` : 'p'
    facts.add(name)
    const known = table[name] ?? ELSEWHERE[name]
    return once(key, known.wide === 3 ? 'vec3' : 'float', tag, () => known.card({
      p, ask: other => fact(other, dx, dy),
      point: () => once(`point@${dx},${dy}`, 'vec3', 'point', () => `pointOf(${once(`shapes@${dx},${dy}`, 'vec4', 'shape', () => `texture(shapes, uvOf(${p}))`)}, uvOf(${p}))`),
      read: (from, through) => { const four = once(`${from}@${dx},${dy}`, 'vec4', from.slice(0, -1), () => `texture(${from}, uvOf(${p}))`); return through ? once(`${through}@${dx},${dy}`, 'vec3', 'face', () => `${through}(${four})`) : four },
    }))
  }
  const value = b => numbers ? `${list}[${numbers.push(b) - 1}]` : inWords[b.op](b)
  const visit = b => {
    if (done.has(b)) return done.get(b)
    let name
    if (b.op === 'number') name = numbers ? value(b) : written(b.value)
    else if (b.op === 'slider' || b.op === 'live') name = value(b)
    else if (b.op === 'fact') name = fact(b.name, b.dx, b.dy)
    else if (b.op === 'ink') { inks.add(b.name); name = linear ? `c_${b.name}` : `ink_${b.name}` }
    else if (b.op === 'hex') name = numbers ? `vec3(${[0, 1, 2].map(i => value({ op: 'hex', hex: b.hex, i, linear })).join(', ')})` : `vec3(${color(b.hex).map(q => written(+(linear ? q : q ** (1 / 2.2)).toFixed(3))).join(', ')})`
    else {
      const a = b.args.map(visit), wide = b.args.map((q, i) => b.wide === 3 && q.wide === 1 && (b.op !== 'mix' || i) && b.op !== 'richer' && b.op !== 'brush' ? `vec3(${a[i]})` : a[i])
      const text = b.op in more ? more[b.op].card(...a) : b.op === 'noise' ? `noise(vec2(${a}))` : b.op === 'wanted' ? `(abs(${a[2]} - ${b.number}.) < .5 ? ${a[1]} : ${a[0]})` : b.op === 'brush' ? `brush(vec2(${a[0]}, ${a[1]}), ${a[2]})`
        : b.op in PATTERNS ? `${b.op}(${[a[0], `vec2(${a[1]}, ${a[2]})`, a[3], ...a.slice(4)].join(', ')})` : OPERATIONS[b.op].card(...wide)
      name = line(b.wide === 3 ? 'vec3' : 'float', b.op + ++count, text)
    }
    names[formula(b)] ??= name; done.set(b, name)
    return name
  }
  const results = ends.map(visit)
  return { lines, results, inks: [...inks], facts, names: done }
}
// #endregion

// ---------------------------------------------------------------- the press

const choice = (who, given, all) => { for (const k in given) if (!(k in all)) { const near = nearest(k, Object.keys(all)); fail('E216', `${who} knows no surface called '${k}'`, near ? `Did you mean '${near}'?` : `There are ${Object.keys(all).join(', ')}.`) } }

// What can be turned at every press, whatever it prints. light makes the scene lighter or darker before it is printed. All others are factors.
export const SETTINGS = { light: 0, lines: 1, size: 1, colors: 1, grain: 1, corners: 1 }
// #region press
export const press = api('press', {
  start: (name = 'A print') => ({ name, paper: '#faf6ec', look: { tooth: .03, corners: .1, screen: 0, rich: 1 }, pen: ({ far }) => far.band(3, 26).mix(1.25, .65), strength: 0, hatch: 0, gap: 4.17, plates: [], tones: {}, own: {}, spot: 'flower', slider: null, turns: {} }),
  methods: {
    paper: asks('paper', { tooth: .03, corners: .1, screen: 0, rich: 1 }, (s, value, look) => ({ paper: value, look })),
    pen:   asks('pen', { strength: 0 }, (s, width, { strength }) => ({ pen: width, strength })),
    hatch: (s, amount) => ({ hatch: amount }),
    gap:   (s, units) => ({ gap: units }),
    plate: asks('plate', { clear: false, shift: [0, 0] }, (s, ink, where, how) => ({ plates: [...s.plates, { ink, where, ...how }] })),
    spot:  (s, ink) => ({ spot: ink, plates: [...s.plates, { ink, where: ({ accent }) => accent, clear: false, shift: [0, 0] }] }),
    tones: (s, table) => { choice('.tones()', table, MARKS); return { tones: { ...s.tones, ...table } } },
    tone:  (s, name, lambda) => { if (kindOf(lambda) !== 'function') fail('E216', `.tone('${name}') of a press needs a lambda`, 'It receives a darkness from 0 to 1, and the pictures: (k, { x, y }) => …'); addTone(name); return { own: { ...s.own, [name]: lambda } } },
    slider: (s, name, value = .5) => ({ slider: [name, value] }),
    set:   asks('set', SETTINGS, (s, turned) => { for (const k in turned.given) if (kindOf(turned.given[k]) !== 'number') fail('E218', `${k} of .set() has to be a number`, SETTINGS[k] ? '1 leaves everything as it is.' : '0 leaves everything as it is.'); return { turns: { ...s.turns, ...turned.given } } }),
    look:  asks('look', { tooth: .03, corners: .1, screen: 0, rich: 1 }, (s, look) => ({ look: { ...s.look, ...look.given } })),
    ink:   (s, n, ink) => { if (!s.plates[n - 1]) fail('E219', `'${s.name}' has no plate ${n}`, s.plates.length ? `Its plates are 1 to ${s.plates.length}.` : 'It prints the scene in color, without any ink.'); return { plates: s.plates.map((q, i) => i === n - 1 ? { ...q, ink } : q) } },
    as:    (s, name) => ({ name }),
  },
  gives: { name: s => s.name, state: s => s, shader: s => () => engrave(s).shown },
  docs: {
    $: 'A way to print: paper, and plates that put ink on it', 
    paper: 'What is there before any ink: a color, or a lambda that returns the scene in color. Options: tooth (how rough it is), corners (how dark the corners are), screen (fine dots where it is dark), rich (how strong the colors are)',
    pen: 'How wide the outlines are, in units: a number or a lambda. With strength: 1 they are also drawn into the scene in color', hatch: 'Draw strokes into the shadows of the scene, in a darker shade of its colors, from 0 to 1', gap: 'The distance between two pen strokes, in units',
    plate: 'Put an ink on the paper. The lambda says how much of it, from 0 to 1. Options: clear (what is below shines through), shift (move the plate, in units)', spot: 'A plate for one strong color, which goes to what has more of it than the rest of the scene',
    tones: "Which tone each kind of marks gets in this print, such as { stone: 'dots' }", tone: 'Teach this press a tone of your own, which parts can then ask for, or draw an old one in another way', slider: 'A name and a value for a slider that belongs to this print. Lambdas read it as amount', as: 'Another name for this print',
    set: 'What can be turned at every press: light (lighter or darker, from -1 to 1), and as factors lines (their width), size (of dots, strokes and everything else on the paper), colors, grain and corners', look: 'Change only the options of the paper: tooth, corners, screen, rich', ink: 'Another ink for a plate: .ink(1, color) for the first one',
    shader: 'The program that is written for the graphics card',
  },
})
// #endregion

// #region engrave
// Turn a press into programs for the card: one draws the lines, and one puts paper and ink together. Every number goes along in a
// list, k, so that a number can be changed without writing the program again.
const engraved = new WeakMap()
export function engrave(given) {
  const s = stateOf(given) ?? given                            // a press, or what it holds
  if (engraved.has(s)) return engraved.get(s)
  const early = () => factsFor('.pen()', EARLY, {}), late = () => factsFor(`the print '${s.name}'`, SEEN, s.own), gray = (value, who, from) => { const b = leftBy(value, from, who); if (b.wide === 3) fail('E213', `${who} needs a gray picture, and got colors`, 'Take .gray() first: it says how light the color is.'); return b }
  const pen = { numbers: [] }, first = program([gray(s.pen, '.pen()', early), gray(s.strength, 'strength of .pen()', early), gray(s.hatch, '.hatch()', early)], { numbers: pen.numbers, taken: { 'shapes@0,0': 's', shape: 's' } })
  pen.text = `uniform float k[${Math.max(1, pen.numbers.length)}];uniform float amount,unit;\nvec2 uvOf(vec2 p){return p*unit/size;}\n${AWAY}\nvec3 penOf(vec4 s){\n  vec2 p = xy * size / unit;\n  ${first.lines.join('\n  ')}\n  return vec3(${first.results.join(', ')});\n}`

  const paper = leftBy(s.paper, late, '.paper()'), look = ['screen', 'tooth', 'rich', 'corners'].map(n => boxOf(s.look[n], n))
  const plates = s.plates.map((q, i) => { const who = `plate ${i + 1} of '${s.name}'`, move = b => q.shift[0] || q.shift[1] ? moved(b, -q.shift[0], -q.shift[1]) : b; return { ink: move(leftBy(q.ink, late, who)), where: move(gray(q.where, who, late)), clear: q.clear } })
  const ends = [paper, ...look, ...plates.flatMap(q => [q.ink, q.where])], put = (w, results) => {
    const color3 = (b, name) => b.wide === 3 ? name : `vec3(${name})`, [sheet, screen, tooth, rich, corners] = results
    w.lines.push(`vec3 sheet = ${color3(paper, sheet)};`)
    plates.forEach((q, i) => { const ink = color3(q.ink, results[5 + 2 * i]), where = `clamp(${results[6 + 2 * i]}, 0., 1.)`; w.lines.push(q.clear ? `sheet *= mix(vec3(1.), ${ink}, ${where});` : `sheet = mix(sheet, ${ink}, ${where});`) })
    return [screen, tooth, rich, corners]
  }
  const numbers = [], w = program(ends, { numbers }), finish = put(w, w.results), plain = program(ends)
  put(plain, plain.results)
  const need = n => w.facts.has(n), out = {
    pen, numbers, inks: w.inks, meter: ['measured', 'exposed', 'accent'].some(need), spot: boxOf(s.spot, '.spot()'), usual: Array.from({ length: 16 }, (_, n) => { const marks = Object.keys(MARKS).find(m => MARKS[m] === n); return s.tones[marks] !== undefined ? toneOf(s.tones[marks]) : n === MARKS.land ? 0 : toneOf(USUAL[marks] ?? 'dots') }), gap: s.gap,
    text: `${head(numbers.length, w.inks)}\nvoid main(){\n  vec2 p = placeOf(xy);\n  ${w.lines.join('\n  ')}\n  o = vec4(finish(sheet, ${finish.join(', ')}), 1.);\n}`,
    shown: plain.lines.join('\n'),
  }
  engraved.set(s, out)
  return out
}
// #endregion

// A program that can show every box of a graph as a picture. `which` chooses the box.
const proofs = new WeakMap()
export function proof(value) {
  const end = boxOf(value)
  if (proofs.has(end)) return proofs.get(end)
  const steps = stepsOf(end), numbers = [], w = program(steps.map(q => q.box), { numbers })
  const out = { numbers, inks: w.inks, meter: ['measured', 'exposed', 'accent'].some(n => w.facts.has(n)), spot: inkOf('flower'), text: `${head(numbers.length, w.inks)}\nuniform int which;\nvoid main(){\n  vec2 p = placeOf(xy);\n  ${w.lines.join('\n  ')}\n  vec3 c = vec3(0.);\n  ${steps.map((q, i) => `if (which == ${i}) c = ${q.wide === 3 ? w.results[i] : `vec3(${q.white === 1 ? w.results[i] : q.white === 60 ? `sqrt(clamp(${w.results[i]} / 60., 0., 1.))` : `${w.results[i]} / ${written(q.white)}`})`};`).join('\n  ')}\n  o = vec4(c, 1.);\n}` }
  proofs.set(end, out)
  return out
}
// The program of a picture, line by line, and for every box the line that computes it.
export function listing(value) {
  const end = boxOf(value), w = program([end])
  return { lines: w.lines, at: stepsOf(end).map(s => w.lines.findIndex(l => l.split(' ')[1] === w.names.get(s.box))) }
}
// A program that somebody has written by hand. It finds the facts under their names, and leaves its result in ink.
export const byHand = body => ({ numbers: [], inks: [], meter: false, spot: inkOf('flower'), text: `${head(0, [])}
void main(){
  vec2 p = placeOf(xy);vec4 shape = texture(shapes, uvOf(p)), hint = texture(hints, uvOf(p));
  float gray = lum(smoothed(p)), edge = band(texture(colors, uvOf(p)).a, .16, .42), crease = creased(p), far = shape.w, who = shape.z, shadow = shadowOf(hint), x = p.x, y = p.y, ink = 0.;
  ${body}
  o = vec4(mix(vec3(.98, .965, .925), vec3(.09, .08, .11), clamp(ink, 0., 1.)), 1.);
}` })
// A whole press that somebody has written by hand: pen says how wide the outlines are, how dark, and how strong the strokes, and body makes the color of a pixel. usual: which tone each kind of marks gets (gloom.js).
export function handmade(name, { pen, body, gap = 4.17, usual = null }) {
  const own = press(name), out = { pen: { numbers: [], text: `uniform float k[1];uniform float amount,unit;\nvec2 uvOf(vec2 p){return p*unit/size;}\n${AWAY}\nvec3 penOf(vec4 s){vec2 p=xy*size/unit;float far=s.w;${pen}}` }, numbers: [], inks: [], meter: false, spot: inkOf('flower'), gap, shown: body,
    usual: usual ?? Array.from({ length: 16 }, (_, n) => { const marks = Object.keys(MARKS).find(m => MARKS[m] === n); return n === MARKS.land ? 0 : toneOf(USUAL[marks] ?? 'dots') }), text: `${head(0, [])}\nvoid main(){vec2 p=placeOf(xy);${body}}` }
  engraved.set(stateOf(own), out); return own
}
// The values of the list, for one picture.
export const listOf = (numbers, scene) => numbers.map(b => {
  if (b.op === 'number') return b.value
  if (b.op === 'hex') return b.linear ? color(b.hex)[b.i] : color(b.hex)[b.i] ** (1 / 2.2)
  if (b.op === 'live') return +b.lambda({ t: scene.t ?? 0 })
  if (!(b.name in (scene.values ?? {}))) { const all = Object.keys(scene.values ?? {}), near = nearest(b.name, all); fail('E113', `a print reads p.${b.name}, but no param has that name`, near ? `Did you mean p.${near}?` : 'Add it to the part that is shown, with .params(…).') }
  return scene.values[b.name] * b.factor
})

// ---------------------------------------------------------------- the part of the program that never changes

// The way to a neighbor. On a small screen a unit is less than a pixel. A pixel would only find itself there, so the way is made longer.
const AWAY = `vec2 away(vec2 d){return d*max(1.,1./(unit*max(max(abs(d.x),abs(d.y)),1e-6)));}`
// Small functions that all these programs use. The first four are also needed for light and air.
export const BASE = `
float band(float v,float a,float b){float t=clamp((v-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float ramp(float v,float a,float b){return clamp((v-a)/(b-a),0.,1.);}
float below(float a,float b){float d=b-a,w=.7*fwidth(d)+1e-6;return smoothstep(-w,w,d);}
float terrace(float v,float high,float flat_){float n=v/high,i=floor(n),k=min(flat_,.999)*.5;return high*(i+smoothstep(k,1.-k,n-i));}
`
// #region onlyMarks
// The program of a surface knows all marks. Whoever wears only one or two of them, such as a moth, gets a program that knows no others: every question whose answer is known beforehand is replaced by its answer, and the card leaves out whatever hangs on it. So it is ready in a fraction of the time.
const ASKS_ = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }
export const onlyMarks = (text, marks) => settled(text.replace(/\blook(==|!=|<=|>=|<|>)(\d+\.?\d*)/g, (whole, how, n) => { const said = new Set(marks.map(m => ASKS_[how](m, +n))); return said.size === 1 ? `${[...said][0]}` : whole }))
// What stands behind if(false) is taken out, so the card does not even have to read it.
function settled(text) {
  let t = text.replace(/\((?:false\|\|)+/g, '(').replace(/(?:\|\|false\b)+/g, '').replace(/(?:&&true\b)+/g, '').replace(/\b(?:true&&)+/g, '')
  for (let from = 0; ;) {
    const m = /\b(else\s*)?if\(false\)\s*/g; m.lastIndex = from; const q = m.exec(t); if (!q) return t; let i = q.index + q[0].length, depth = 0; const block = t[i] === '{'
    for (; i < t.length; i++) { const c = t[i]; if (c === '/' && t[i + 1] === '/') { i = t.indexOf('\n', i); continue } if (c === '{' || c === '(') depth++; else if (c === '}' || c === ')') { if (!--depth && block && c === '}') break } else if (c === ';' && !depth && !block) break }
    let to = i + 1; if (!q[1]) { const more = /^\s*else\b\s*/.exec(t.slice(to)); if (more) to += more[0].length } t = t.slice(0, q.index) + t.slice(to); from = Math.max(0, q.index - 1)
  }
}
// And every function that nobody calls any more is left out, before the card has to read it. It starts at whatever stands outside of the functions, and at main, and goes from call to call.
const HEAD_ = /^\s*(?:(?:highp|mediump|lowp)\s+)?\w+\s+(\w+)\s*\([^=;{}]*\)\s*$/, wordsOf = text => new Set(text.replace(/\/\/[^\n]*/g, '').match(/[A-Za-z_]\w*/g) ?? [])
export function pruned(text) {
  const pieces = []; let depth = 0, start = 0, open = 0; const piece = (end, to) => { const m = text.slice(start, end).replace(/\/\/[^\n]*/g, '').match(HEAD_); if (m) pieces.push({ name: m[1], from: start, to }); start = to }, line = i => { const e = text.indexOf('\n', i); return e < 0 ? text.length : e }
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '/' && text[i + 1] === '/') i = line(i); else if (c === '#' && !depth) { i = line(i); start = i + 1 } else if (c === '{') { if (!depth++) open = i } else if (c === '}') { if (!--depth) piece(open, i + 1) } else if (c === ';' && !depth) piece(i, i + 1) }
  let rest = '', at = 0; for (const p of pieces) { rest += text.slice(at, p.from); at = p.to } rest += text.slice(at)
  const by = new Map(); for (const p of pieces) by.set(p.name, [...by.get(p.name) ?? [], p]); const kept = new Set(), ways = [...wordsOf(rest), 'main']
  while (ways.length) { const name = ways.pop(); if (kept.has(name) || !by.has(name)) continue; kept.add(name); for (const p of by.get(name)) ways.push(...wordsOf(text.slice(p.from, p.to))) }
  let out = ''; at = 0; for (const p of pieces) if (!kept.has(p.name)) { out += text.slice(at, p.from); at = p.to } return out + text.slice(at)
}
// #endregion
export const SMALL = BASE + `float wayOf(float r){return mod(floor(r*255.+.5),16.);}
float moreOf(float r){float m=floor(floor(r*255.+.5)/16.);return m>7.5?m-16.:m;}
float shadowOf(vec4 h){return clamp(h.b+moreOf(h.r)/14.,0.,1.);}
uniform mat3 world;
vec3 faceOf(vec4 s){return s.w>500.?vec3(0.):world*unpack(s.xy);}
vec3 pointOf(vec4 s,vec2 uv){return eye+world*vec3((uv*2.-1.)*tanHalf*s.w,-s.w);}                // the place on the paper gives the ray, and the distance says how far to go along it
`
// How much of a pixel do the strokes cover, if they get the share k of the paper? ruled is 1 in the middle of a stroke, and from there it falls evenly to 0.
// The four neighbors say how fast it falls, and so how many pixels wide a stroke is and how far away its middle. A stroke that is thinner than a pixel
// is drawn paler. Otherwise it would be a row of dots, and many of them a pattern that nobody has drawn.
export const STROKE = `float stroked(float k,vec2 q,float ruled){
  vec2 e=1./size,a=vec2(texture(hints,q+vec2(e.x,0.)).g,texture(hints,q-vec2(e.x,0.)).g),b=vec2(texture(hints,q+vec2(0.,e.y)).g,texture(hints,q-vec2(0.,e.y)).g);a=abs(a-ruled);b=abs(b-ruled);
  float falls=clamp(length(vec2(max(a.x,a.y),max(b.x,b.y))),.02,1.4),share=min(k,1.-k),far_=k<.5?1.-ruled:ruled;      // where more than half is black, this measures the white between the strokes
  float cover=clamp(min(2.*share/falls,.5+(share-far_)/falls),0.,1.);return k<.5?cover:1.-cover;
}`
const NOISE = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.1+7.)+.13*noise(p*4.3+3.)+.05*noise(p*9.+1.);}`
// size is the picture in pixels, unit is one unit of the paper in pixels, and part is the piece of the paper that is printed.
const HEAD = `precision highp float;in vec2 xy;out vec4 o;
uniform highp sampler2D colors,shapes,hints,meter;uniform vec2 size;uniform vec4 part;uniform float unit,amount;uniform vec4 turned;uniform vec3 spot,eye;uniform vec2 tanHalf;
${NOISE}
vec2 placeOf(vec2 q){return (part.xy+q*part.zw)*size/unit;}
vec2 uvOf(vec2 p){return p*unit/size;}
${AWAY}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float lum(float c){return c;}
vec3 unpack(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
${SMALL}
// #region measured
// What counts as dark depends on the picture: a night scene keeps white paper, a bright one keeps black ink.
vec2 seenOf(){                                                 // the mean of the picture, and its spread
  vec3 seen=textureLod(meter,vec2(.5),8.).rgb;                 // the mean, the mean of the squares, and how much there is of the spot color
  float spread=clamp(sqrt(max(seen.g-seen.r*seen.r,0.)),.10,.26);
  return vec2(mix(seen.r,.5,.25)-turned.x*spread,spread);      // turned.x: whoever wants a lighter print pretends that the picture was darker
}
float levelOf(float gray,float r){vec2 seen=seenOf();return (gray-seen.x)/seen.y-moreOf(r)/5.;}
vec3 exposedOf(vec3 c){vec2 seen=seenOf();float g=lum(c);return clamp(c*clamp(.56+.21*(g-seen.x)/seen.y,0.,1.)/max(g,.04),0.,1.);}
float darkOf(float level){float white=mix(-1.2,1.7,amount),solid=mix(-3.2,-.35,amount);return (white-level)/(white-solid);}
float solidOf(float dark,float r){return max(band(dark,.94,1.06),abs(wayOf(r)-7.)<.5?band(dark,.34,.40):0.);}
float accentOf(vec3 c){float bar=.10+textureLod(meter,vec2(.5),8.).b*.95;vec3 a=c-lum(c),b=spot-lum(spot);return smoothstep(.80,.93,dot(normalize(a+1e-4),normalize(b)))*smoothstep(bar,bar+.11,length(a));}
// #endregion
// A surface has a crease where its direction differs from the direction one unit further on.
float creased(vec2 p){
  vec4 s=texture(shapes,uvOf(p));if(s.w>500.)return 0.;vec3 n=unpack(s.xy);float sum=0.;
  for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 t=texture(shapes,uvOf(p+away(vec2(cos(a),sin(a)))));if(t.z==s.z)sum+=smoothstep(.06,.34,1.-dot(n,unpack(t.xy)));}
  return smoothstep(.4,2.6,sum);
}
vec3 smoothed(vec2 p){                                         // the scene in color, without the staircase along slanted lines
  vec2 q=uvOf(p),e=1./size;vec3 m=texture(colors,q).rgb,nw=texture(colors,q-e).rgb,ne=texture(colors,q+vec2(e.x,-e.y)).rgb,sw=texture(colors,q+vec2(-e.x,e.y)).rgb,se=texture(colors,q+e).rgb;
  float a=lum(nw),b=lum(ne),c=lum(sw),d=lum(se),lo=min(lum(m),min(min(a,b),min(c,d))),hi=max(lum(m),max(max(a,b),max(c,d)));
  vec2 g=vec2(-(a+b-c-d),a+c-b-d);g=clamp(g/(min(abs(g.x),abs(g.y))+.01),-6.,6.)*e;
  vec3 A=.5*(texture(colors,q+g*(-1./6.)).rgb+texture(colors,q+g/6.).rgb),B=A*.5+.25*(texture(colors,q-g*.5).rgb+texture(colors,q+g*.5).rgb);
  return lum(B)<lo||lum(B)>hi?A:B;
}
// #region dots
// A screen of dots. Two waves cross each other, and there is ink where they are high. The limit is chosen so that the share k is covered.
// The edge of a dot is soft, or it would look like a staircase. On small dots this adds ink, and the last term takes it away again.
float limitOf(float k,float soft){float s=min(k,1.-k),t=1.-s*(1.5831-s*(1.4250-s*(1.1767-s*1.3183)))+.45*soft*soft*(1.-2.*s);return k<.5?t:1.-t;}
float dots(float k,vec2 p,float ruled,float cell,float angle){
  cell=max(cell,4./unit);k=clamp(k,0.,1.);float a=radians(angle),soft=2.2/(cell*unit);
  vec2 g=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(6.2832/cell);
  return max(smoothstep(-soft,soft,.5+.25*(cos(g.x)+cos(g.y))-limitOf(k,soft))*smoothstep(.015,.06,k),smoothstep(.95,.99,k));
}
// #endregion
float lines(float k,vec2 p,float ruled,float cell,float angle){
  cell=max(cell,4./unit);k=clamp(k,0.,1.);float a=radians(angle),soft=2.2/(cell*unit);
  float e=max(soft-min(k,1.-k),0.)/(2.*soft),more=2.*soft*e*e*e*(1.-.5*e)/(1.-e*e*(3.-2.*e)),w=k<.5?k-more:k+more;      // more: the ink that soft edges add
  return max(smoothstep(-soft,soft,w-2.*abs(fract(dot(p,vec2(-sin(a),cos(a)))/cell)-.5))*smoothstep(.015,.06,k),smoothstep(.95,.99,k));
}
// #region hatch
${STROKE}
// Pen strokes that follow the form. ruled comes from the surface: 1 in the middle of every line, and from there it falls evenly to 0.
float hatch(float k,vec2 p,float ruled){k=clamp(k,0.,1.);return max(stroked(k,uvOf(p),ruled)*smoothstep(.01,.05,k),smoothstep(.95,.99,k));}
// #endregion
float loose(vec2 p,float cell,float t){
  float s=0.;for(int i=0;i<9;i++){vec2 u=floor(p/cell)+vec2(i%3,i/3)-1.;float h=hash(u+.5),r=cell*(.20+.34*t);s=max(s,step(h,t*1.3)*smoothstep(r+.6,r-.6,length(p-(u+.5+.8*(vec2(hash(u+7.3),hash(u+13.7))-.5))*cell)));}return s;
}
float specks(float k,vec2 p,float ruled,float cell){float r=sqrt(clamp(k,0.,1.));return loose(p*unit,max(cell*unit,2.6),clamp(r*(.2306+r*(3.2985+r*(-3.7565+r*(-1.6006+r*3.4306)))),0.,1.5))*smoothstep(.01,.05,k);}
// #region tone
// The pattern that a surface has asked for. steps is the number of strengths in which dots and straight lines come.
float tone(float k,vec2 p,float ruled,float cell,float angle,float steps,float way){
  float flat_=steps>.5?terrace(clamp(k,0.,1.),1./steps,.6):k;
  if(way<1.5||way>8.5)return dots(flat_,p,ruled,cell,angle);
  if(way<2.5)return lines(flat_,p,ruled,cell,angle-75.);
  if(way<5.5)return hatch(k,p,ruled);                        // rings, strokes and crossed strokes: the surface has already chosen the direction
  if(way<6.5)return specks(k,p,ruled,cell*.66);
  if(way<7.5)return band(k,.22,.30);                           // black: all or nothing
  return 0.;                                                   // white
}
// #endregion
// #region brush
// Eight wedges around the pixel. The calmest wedges win, so color gathers into strokes, and they are longer along the form.
vec3 brush(vec2 p,float R){
  R*=unit;vec2 at=p*unit,wob=(vec2(fbm(at/34.),fbm(at/34.+50.))-.5)*R*1.5;
  float turn=texture(hints,uvOf(p)).a*3.14159;mat2 run=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  vec3 sum=vec3(0.);float total=0.;
  for(int w=0;w<8;w++){vec3 m=vec3(0.),v=vec3(0.);
    for(int i=0;i<7;i++){float r=R*sqrt((float(i)+.4)/7.),a=(float(w)+fract(float(i)*.618))*.7854;vec3 c=texture(colors,uvOf(p)+(run*(vec2(cos(a),sin(a))*r*vec2(1.7,.62))+wob)/size).rgb;m+=c;v+=c*c;}
    m/=7.;v=abs(v/7.-m*m);float k=1./(1.+pow(900.*(v.r+v.g+v.b),4.));sum+=m*k;total+=k;}
  vec3 k=sum/total;vec2 q=at*(960./size.x);                    // then hairs of the brush, pigment that pools, and canvas
  float hair=fbm(q*vec2(.10,.75)+fbm(q*.02)*9.),weave=.5+.5*sin(q.x*2.1)*sin(q.y*2.1);
  k*=.93+.14*hair;k=mix(k,k*k*1.25+.02,.18);
  return k+.018*(weave-.5)+.02*(hash(q)-.5);
}
// #endregion
vec3 finish(vec3 k,float screen,float tooth,float rich,float corners){
  rich*=turned.y;tooth=tooth*min(turned.z,1.)+.05*max(turned.z-1.,0.);corners=corners*min(turned.w,1.)+.2*max(turned.w-1.,0.);
  vec2 q=(part.xy+xy*part.zw)*size*(960./size.x),c=part.xy+xy*part.zw;
  float cell=max(4.,floor(size.x/412.+.5));vec2 m=(part.xy+xy*part.zw)*size*(3.14159/cell);screen*=clamp(size.x/412.-2.5,0.,1.);      // these dots stand a whole number of pixels apart, or they would make rings. A small picture has no room for them
  k*=1.-screen*smoothstep(.45,.9,sin(m.x+m.y)*cos(m.x-m.y))*(1.-smoothstep(.25,.75,lum(k)));
  k+=tooth*(.56*(noise(q*.9)-.5)+.44*(hash(q)-.5));
  k=mix(vec3(lum(k)),k,rich);
  return k*(1.-corners*smoothstep(.42,.95,length((c-vec2(.5,.52))*vec2(1.05,1.))));
}`
const head = (n, inks) => `${HEAD}\nuniform float k[${Math.max(1, n)}];${inks.map(name => `\nuniform vec3 ink_${name};`).join('')}`
