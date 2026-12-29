// An island after a program that somebody has written himself: regions of his own, how many of each, and how they lie (region.js, layout.js).
// Or somebody lays a small page of his own over the valley: lights beside every way (systems.js).
// Such a program is made of lambdas, so it does not fit into a code, into an address or into a store. What the desk keeps is the text. It is run once, and what it hands to island({ … }) is the island. The sliders of the desk lie over it.
// No link brings a program along: whoever opens an address runs only what is in this book. A program comes to the desk only if somebody writes or pastes it there.
import { run } from './lab.js'
import { atlas } from './atlas.js'
import { region } from './region.js'
import { part } from './core.js'
import { place } from './stage.js'

// #region plans
// Programs to begin with. Two districts of one's own, each of them among the usual ones, then a valley of nothing but these two, and the usual districts in other numbers. page: only a small page is laid over the valley.
const BANK = `// The Lily Bank: red lilies in rows. Where a row stands, there was a way.
const bank = region('Lily Bank').wants({ coast: 1, lee: -.5 })
  .rise(({ v }) => 1.2 + .05 * Math.max(0, v))
  .ground({ soil: 'tufts' })
  .says('Red lilies in rows. Nobody has planted them.')
  .grows(biotope('Bank')
    .herbs(kit.redlilies(), { apart: 1.3, patches: 14, share: .35 }))
  .landmark(kit.persimmon({ height: 9 }), { title: 'The Last Fruit',
    says: 'One is always left. It is not for you.' })`, GROVE = `// The Knuckle Grove: it grows at night, on steps, and one hears it.
const grove = region('Knuckle Grove').wants({ calm: .5, high: .5 })
  .rise(({ v }) => 3 + 1.4 * Math.floor(Math.max(0, v + 24) / 12))
  .ground({ soil: 'tufts', patch: 'wetland' })
  .says('It grows at night. One hears the knuckles.')
  .grows(biotope('Grove')
    .trees(kit.fingergrove(), { apart: 7, patches: 26, share: .5 })
    .herbs(kit.fernshoots(), { apart: 2.4, patches: 9, share: .3 }))`
const among = name => `const world = night({
  seed: 7,
  plan: layout().region(${name}),
})

show(...world.scene())`
export const PLANS = [
  { title: 'A bank of lilies', says: 'One district of your own, among the usual ones', text: `${BANK}\n\n${among('bank')}` },
  { title: 'A grove of knuckles', says: 'Another one', text: `${GROVE}\n\n${among('grove')}` },
  { title: 'Only these two', says: 'A valley of two kinds of districts. A lambda says how many there are of each, and another one where they lie', text: `${BANK}\n\n${GROVE}

// How many of each, and where: like beads on a string that comes back to
// where it began. The Heap stands at [0, 0].
const mine = layout().region(bank).region(grove)
  .rules({ valley: ({ n }) =>
    ['knuckle', 'knuckle', ...Array(n - 2).fill('lily')] })
  .shape(({ n }) => Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * (i + 1) / (n + 1), wide = 12 * (n + 1)
    return [wide * Math.sin(a), wide - wide * Math.cos(a), 40]
  }))

const world = night({
  seed: 12,
  plan: mine,
})

show(...world.scene())` },
  { title: 'Three woods', says: 'The usual districts, in other numbers', text: `// The usual districts, but three heads of hair, and nobody has ever
// built a school.
const woods = layout().often('forest', 3)
  .rules({ valley: ['landing', 'forest', 'fen', 'forest', 'moor', 'forest'] })

const world = night({
  seed: 7,
  plan: woods,
})

show(...world.scene())` },
  { title: 'A light beside every way', page: true, says: 'A small page, laid over the valley. It asks how far it is to a way, and does not know who has made the ways', text: `// Paper lights on sticks. The page reads how far it is to a way, and it
// does not know who has made the ways.
const light = part('light')
  .shape(box({ width: .05, height: .9, depth: .05 })).tint('wood')
  .emit(part('paper').shape(box({ width: .24, height: .34, depth: .24 }))
    .tint('flower').glow(.85), aloft([[0, .9, 0]]))

const lights = atlas('Lights')
  .param('beside', 2.6, { min: 1.6, max: 9, step: .2 })
  .things('lights', light, ({ way, slope, height, beside }) =>
    way > 1.3 && way < beside && slope < .5 && height > .4,
    { apart: 12, turn: 'way' })

const world = night({
  seed: 7,
}).with(lights)

show(world)` },
  { title: 'Eleven lilies', page: true, says: 'A page that looks for the eleven best places, far from every way', text: `// Eleven tufts of lilies, where it is flat, near the water, and far from
// any way.
const lilies = atlas('Lilies')
  .things('lilies', kit.redlilies(), ({ slope, height, way }) =>
    slope < .1 && height > .5 && height < 7 && way > 6 ? 20 - way : 0,
    { best: 11, apart: 18 })

const world = night({
  seed: 7,
}).with(lilies)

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
  run(text, 'my-world', { atlas: Object.assign(take, atlas), island: Object.assign(take, atlas), night: Object.assign(take, atlas), floor: Object.assign(take, atlas), region }, { silent: true }); if (!all) return null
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
  const at = text.search(/\b(?:night|floor|island|atlas)\(\s*\{/); if (at < 0) return text; const open = text.indexOf('{', at); let deep = 0, end = open; for (; end < text.length; end++) { if ('({['.includes(text[end])) deep++; else if (')}]'.includes(text[end]) && !--deep) break }
  let level = 0, found = null; for (let i = open; i < end; i++) { if ('({['.includes(text[i])) level++; else if (')}]'.includes(text[i])) level--; else if (level === 1 && /\w/.test(text[i]) && !/[\w.]/.test(text[i - 1])) { const m = text.slice(i, end).match(new RegExp(`^${name}:\\s*(?:-?[\\d.]+|'[^']*'|"[^"]*"|null)`)); if (m) { found = [i, m[0].length]; break } } }
  const own = `${name}: ${typeof value === 'number' ? +value.toFixed(3) : value === null || value === undefined ? 'null' : `'${value}'`}`; if (found) return text.slice(0, found[0]) + own + text.slice(found[0] + found[1]); const lines = /^\s*\n(\s*)/.exec(text.slice(open + 1)); return lines ? `${text.slice(0, open + 1)}\n${lines[1]}${own},${text.slice(open + 1)}` : `${text.slice(0, open + 1)} ${own},${text.slice(open + 1)}`
}
// Several values at once: whatever is not named goes back to its usual value, if the program says something about it.
export const withAll = (text, values, usual) => Object.keys(usual).reduce((t, n) => values[n] !== undefined ? withOption(t, n, values[n]) : new RegExp(`\\b${n}:`).test(t.slice(Math.max(0, t.search(/\b(?:night|floor|island|atlas)\(\s*\{/)))) ? withOption(t, n, usual[n]) : t, text)
// The same for a param of a page that stands in the program: .param('beside', 2.6, …).
export const withParam = (text, name, value) => text.replace(new RegExp(`(\\.param\\(\\s*['"]${name}['"]\\s*,\\s*)-?[\\d.]+`), (_, before) => `${before}${+(+value).toFixed(3)}`)
// #endregion
