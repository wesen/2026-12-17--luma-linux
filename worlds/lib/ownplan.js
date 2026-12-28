// An island after a program that somebody has written himself: regions of his own, how many of each, and how they lie (region.js, layout.js).
// Or somebody lays a small page of his own over the island: lamps beside every way (systems.js).
// Such a program is made of lambdas, so it does not fit into a code, into an address or into a store. What the desk keeps is the text. It is run once, and what it hands to island({ … }) is the island. The sliders of the desk lie over it.
// No link brings a program along: whoever opens an address runs only what is in this book. A program comes to the desk only if somebody writes or pastes it there.
import { run } from './lab.js'
import { atlas } from './atlas.js'
import { region } from './region.js'
import { part } from './core.js'
import { place } from './stage.js'

// #region plans
// Programs to begin with. Two regions of one's own, each of them among the usual ones, then an island of nothing but these two, and the usual regions in other numbers. page: only a small page is laid over the island. face: its small picture.
const GLASS = `// Glass Flats: plates with the sea in their cracks, a ring that stands in
// the water, and medusas above it.
const hoop = wide => part('ring').shape(turned([[.39, .045], [.5, 0],
    [.39, -.045], [.37, 0], [.39, .045]]).sides(72)).size(wide)
  .lift(.42 * wide).tilt(90).tint('foam').shade('water')

const glass = region('Glass Flats').wants({ coast: 1, lee: -.5 })
  .rise(({ cell }) => {
    const { edge, luck, slant } = cell(13)
    return -.5 + (1.1 + 1.7 * luck + .06 * slant) * ease(0, 1.6, edge)
  })
  .ground({ soil: 'pearl', patch: 'sand' })
  .paint('#8fd0d6', '#d9f4ee').light('Glass Tundra')
  .says('Plates of white rock, with the sea in every crack.')
  .grows(biotope('Flats')
    .rocks(kit.monolith({ height: 5 }).size([.45, 1, .3]).tint('foam'),
      { apart: 7, patches: 24, share: .45, size: [.3, 1.2] })
    .herbs(kit.seedflower(), { apart: 1.6, patches: 9, share: .3 }))
  .landmark(({ i }) => hoop(16 - 2 * i), { title: 'The Ring', turn: 'shell',
    says: 'Whoever stands in the right place sees the shell in it.' })
  .lives(kit.medusa({ size: 2 }).lift(live(({ t, i }) =>
    Math.sin(t / 2 + 2 * i))), { many: 5, high: 6 })`, BELLS = `// Bell Wood: a hill, and flowers on it that are as high as trees.
const bow = [[0, 0, 0], [.02, .45, 0], [.06, .85, 0],
  [.17, 1, 0], [.28, .93, 0], [.32, .82, 0]]
const bell = part('bell').shape(turned([[.05, 0], [.32, -.1],
    [.5, -.5], [.62, -1.1], [.95, -1.5], [.86, -1.42], [.5, -.95]]))
  .size(.12).tint('flower').shade('wine').fade('petal').glow(.15).sway(.6)
const flower = high => part('bellflower')
  .shape(tube(bow, u => .02 - .012 * u)).size(high).tint('barkHi')
  .emit(bell, aloft([bow.at(-1)]))

const bells = region('Bell Wood').wants({ lee: 1 })
  .rise(({ far, noise }) => 9 + 7 * noise(26) - far / 9)
  .ground({ soil: 'litter', patch: 'moss' })
  .paint('#7a4b78', '#c77f9a').light('Violet Gorge')
  .says('Flowers as high as trees, and one of them is the oldest.')
  .grows(biotope('Bells')
    .giants(flower(12), { apart: 9, size: [.7, 1.3] })
    .trees(flower(5), { apart: 5, patches: 14 })
    .bushes(kit.fernlet(), { apart: 1.6 }))
  .landmark(flower(24), { title: 'The Oldest Bell',
    says: 'It hangs over all others and does not ring.' })`
const among = name => `const world = island({
  seed: 7,
  plan: layout().region(${name}),
})

show(...world.scene())`
export const PLANS = [
  { title: 'Glass Flats', face: 'figs/begin-glass.webp', says: 'One region of your own, among the usual ones', text: `${GLASS}\n\n${among('glass')}` },
  { title: 'Bell Wood', face: 'figs/begin-bell.webp', says: 'Another one', text: `${BELLS}\n\n${among('bells')}` },
  { title: 'Only these two', face: 'figs/begin-both.webp', says: 'An island of two kinds of regions. A lambda says how many there are of each, and another one where they lie', text: `${GLASS}\n\n${BELLS}

// How many of each, and where: like beads on a string that comes back to
// where it began. The shell stands at [0, 0].
const mine = layout().region(glass).region(bells)
  .rules({ island: ({ n }) => ['bell', 'bell', ...Array(n - 2).fill('glass')] })
  .shape(({ n }) => Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * (i + 1) / (n + 1), wide = 12 * (n + 1)
    return [wide * Math.sin(a), wide - wide * Math.cos(a), 40]
  }))

const world = island({
  seed: 12,
  plan: mine,
})

show(...world.scene())` },
  { title: 'Three forests', face: 'figs/begin-woods.webp', says: 'The usual regions, in other numbers', text: `// The usual regions, but three forests, and nobody has ever built a machine.
const woods = layout().often('forest', 3)
  .rules({ island: ['landing', 'forest', 'fen', 'forest', 'moor', 'forest'] })

const world = island({
  seed: 7,
  plan: woods,
})

show(...world.scene())` },
  { title: 'Lamps beside every way', page: true, face: 'figs/begin-lamps.webp', says: 'A small page, laid over the island. It asks how far it is to a way, and does not know who has made the ways', text: `// This page reads how far it is to a way, and it does not know who has
// made the ways.
const lamps = atlas('Lamps')
  .param('beside', 2.6, { min: 1.6, max: 9, step: .2 })
  .things('lamps', kit.lamp({ height: 2.2 }),
    ({ way, slope, height, beside }) =>
      way > 1.3 && way < beside && slope < .5 && height > .4,
    { apart: 3.6, turn: 'way' })

const world = island({
  hour: 19,
}).with(lamps)

show(world)` },
  { title: 'A herd that eats the moor', page: true, face: 'figs/begin-herd.webp', says: 'A page that writes a map, and the grass of the island reads it', text: `// A herd on the moor. It writes a map, and the grass of the island reads it.
const herd = atlas('Herd')
  .things('herd', kit.fanneck(), ({ x, z, region, slope, way }) =>
    region === 'moor' && slope < .3 && way > 3
      ? 60 - Math.hypot(x + 121, z - 22) : 0,
    { best: 8, apart: 4.2, size: [1.2, 1.7] })
  .param('hungry', 7, { min: 0, max: 40 })
  .map('grazed', ({ herd, hungry }) =>
    hungry ? ease(2 * hungry, hungry, herd.far) : 0)

const world = island({
  hour: 16,
}).with(herd)

show(world)` },
]
export const FIRST = PLANS[0].text
// #endregion

// #region asked
// Runs a program and gives what it asks for: { given, plan, over }. given: only what fits into a text. over: the pages that it has laid over the island, island({ … }).with(page). It throws whatever is wrong in the program, with its line.
export function asked(text) {
  let all = null, over = []
  // The island of the program answers whatever one asks it. Only its picture is not made here, because that takes some seconds, and the desk has a map.
  const asks = (given, pages) => {
    all = given; over = pages; const plain = atlas(given), world = pages.length ? plain.with(...pages) : plain
    const own = { kind: 'asked', scene: () => [part('world'), place()], view: () => it, with: (...more) => asks(given, [...pages, ...more]), change: next => asks({ ...given, ...next }, pages) }, it = new Proxy(world, { get: (w, name) => name in own ? own[name] : w[name] }); return it
  }
  const take = (given, ...more) => given !== undefined && (typeof given !== 'object' || given === null) ? atlas(given, ...more) : asks(given ?? {}, [])
  run(text, 'my-world', { atlas: Object.assign(take, atlas), island: Object.assign(take, atlas), region }, { silent: true }); if (!all) return null
  const { plan = null, ...rest } = all; return { given: JSON.parse(JSON.stringify(rest)), plan, over }
}
// The same text gives the same plan and the same pages, so that nothing of the island is made twice.
const programs = new Map()
export function programOf(text) { if (!programs.has(text)) { programs.set(text, asked(text) ?? { plan: null, over: [] }); if (programs.size > 12) programs.delete(programs.keys().next().value) } return programs.get(text) }
// The island that the desk describes. own: the text of such a program.
export const islandOf = ({ own = null, ...given }) => { const { plan, over } = own ? programOf(own) : { plan: null, over: [] }, world = atlas({ ...structuredClone(given), ...plan && { plan } }); return over.length ? world.with(...over) : world }
// A few letters for a text, for whoever has to tell islands apart.
export const markOf = text => { let h = 5381; for (const c of text) h = Math.imul(h, 33) ^ c.charCodeAt(0) | 0; return (h >>> 0).toString(36) }
// #endregion

// #region with
// A slider has moved, or somebody has chosen another shape, and the program shall say so as well: the value of one name in the call island({ … }), or a new line.
export function withOption(text, name, value) {
  const at = text.search(/\b(?:island|atlas)\(\s*\{/); if (at < 0) return text; const open = text.indexOf('{', at); let deep = 0, end = open; for (; end < text.length; end++) { if ('({['.includes(text[end])) deep++; else if (')}]'.includes(text[end]) && !--deep) break }
  let level = 0, found = null; for (let i = open; i < end; i++) { if ('({['.includes(text[i])) level++; else if (')}]'.includes(text[i])) level--; else if (level === 1 && /\w/.test(text[i]) && !/[\w.]/.test(text[i - 1])) { const m = text.slice(i, end).match(new RegExp(`^${name}:\\s*(?:-?[\\d.]+|'[^']*'|"[^"]*"|null)`)); if (m) { found = [i, m[0].length]; break } } }
  const own = `${name}: ${typeof value === 'number' ? +value.toFixed(3) : value === null || value === undefined ? 'null' : `'${value}'`}`; if (found) return text.slice(0, found[0]) + own + text.slice(found[0] + found[1]); const lines = /^\s*\n(\s*)/.exec(text.slice(open + 1)); return lines ? `${text.slice(0, open + 1)}\n${lines[1]}${own},${text.slice(open + 1)}` : `${text.slice(0, open + 1)} ${own},${text.slice(open + 1)}`
}
// Several values at once: whatever is not named goes back to its usual value, if the program says something about it.
export const withAll = (text, values, usual) => Object.keys(usual).reduce((t, n) => values[n] !== undefined ? withOption(t, n, values[n]) : new RegExp(`\\b${n}:`).test(t.slice(Math.max(0, t.search(/\b(?:island|atlas)\(\s*\{/)))) ? withOption(t, n, usual[n]) : t, text)
// The same for a param of a page that stands in the program: .param('beside', 2.6, …).
export const withParam = (text, name, value) => text.replace(new RegExp(`(\\.param\\(\\s*['"]${name}['"]\\s*,\\s*)-?[\\d.]+`), (_, before) => `${before}${+(+value).toFixed(3)}`)
// #endregion
