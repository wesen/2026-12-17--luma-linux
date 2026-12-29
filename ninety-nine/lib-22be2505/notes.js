// A page has two halves. lamp: by lantern it is a thing. dark: without it, it is somebody. So a thing and whoever it is share a page: by lantern it is called `thing`, and once it has been seen in the dark, `title`.
import { called, everyCalled } from './register.js'
import { RULES } from './rulebook.js'

export const WORLD = 'Ninety-Nine'

const WHERE = { lives: 'lives', birds: 'lives', heard: 'lives', grows: 'grows', things: 'left' }
function pageFrom(e) {
  const thing = WHERE[e.group] === 'lives' ? called(e.key, 'things') : null, grown = e.group === 'grows', lamp = thing?.lamp ?? (grown ? e.told : e.lamp), told = grown ? null : e.told, { dark, does, word } = e
  return { key: e.key, group: WHERE[e.group], title: e.name, thing: thing?.name ?? null, word: word ?? thing?.word ?? null, told, lamp, dark, does: does ?? RULES.find(r => r.of === e.key)?.text ?? null, text: [told, lamp, dark].filter(Boolean).join(' ') }
}
const all = {}; for (const g in WHERE) for (const e of everyCalled(g)) all[e.key] ??= pageFrom(e)

const LIKE = { arm: 'below', arms: 'below', trace: 'behind', prints: 'behind', footprints: 'behind', moth: 'moths', frog: 'frogs', heron: 'herons', crow: 'crows', wardrobe: 'flat', veranda: 'underfloor', conductors: 'conductor', jizo: 'thousand', bib: 'thousand', futon: 'bedding', quilt: 'bedding', koto: 'zither', signpost: 'milestone', lilies: 'lily', kasa: 'umbrella', heads: 'fruit', passengers: 'waiting', bather: 'washer',
  hairrow: 'fieldhair', hairrack: 'fieldhair', hairstack: 'fieldhair', hairstubble: 'fieldhair', redlilies: 'lily', facetree: 'laughtree', eldest: 'combtree', wettree: 'combtree' }
const HOUSE = /^(?:thatch|tiles|tall|shed|hut) \d+\b/
export const noteOf = name => { const n = String(name ?? ''); if (HOUSE.test(n)) return null; return all[n] ?? all[LIKE[n]] ?? all[n.split(' ')[0]] ?? all[LIKE[n.split(' ')[0]]] ?? null }
export const notes = all, pagesOfKind = group => Object.values(all).filter(q => q.group === group)
