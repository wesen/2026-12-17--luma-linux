// The pages of the register, as whoever builds the journal asks for them. What stands on them comes from register.js.
//   noteOf('umbrella')      { key, group, title, thing, word, told, lamp, dark, does, text }, or null: nobody has written about this
//   pagesOfKind('lives')    all pages of one kind: 'lives', 'grows', 'left' (things that are nobody, as far as one knows)
// A page has two halves. lamp: by lantern it is a thing. dark: without it, it is somebody. So a thing and whoever it is share a page: by lantern it is called `thing`, and once it has been seen in the dark, `title`.
// does: what one does then. It is written when the page of the small book has been found (rulebook.js), or when somebody has done it.
import { called, everyCalled } from './register.js'
import { RULES } from './rulebook.js'

// Whoever builds the journal asks for this name, so that no page of another world gets into it.
export const WORLD = 'Ninety-Nine'

// #region pages
const WHERE = { lives: 'lives', birds: 'lives', heard: 'lives', grows: 'grows', things: 'left' }
function pageFrom(e) {
  const thing = WHERE[e.group] === 'lives' ? called(e.key, 'things') : null, grown = e.group === 'grows', lamp = thing?.lamp ?? (grown ? e.told : e.lamp), told = grown ? null : e.told, { dark, does, word } = e
  return { key: e.key, group: WHERE[e.group], title: e.name, thing: thing?.name ?? null, word: word ?? thing?.word ?? null, told, lamp, dark, does: does ?? RULES.find(r => r.of === e.key)?.text ?? null, text: [told, lamp, dark].filter(Boolean).join(' ') }
}
const all = {}; for (const g in WHERE) for (const e of everyCalled(g)) all[e.key] ??= pageFrom(e)
// #endregion

// #region noteOf
// Other names for the same thing: the forms that the makers of the valley give to their parts. Whoever has a new one writes it down here. Hair alone is not in it: every head has some.
const LIKE = { arm: 'below', arms: 'below', trace: 'behind', prints: 'behind', footprints: 'behind', moth: 'moths', frog: 'frogs', heron: 'herons', crow: 'crows', wardrobe: 'flat', veranda: 'underfloor', conductors: 'conductor', jizo: 'thousand', bib: 'thousand', futon: 'bedding', quilt: 'bedding', koto: 'zither', signpost: 'milestone', lilies: 'lily', kasa: 'umbrella', heads: 'fruit', passengers: 'waiting', bather: 'washer',
  hairrow: 'fieldhair', hairrack: 'fieldhair', hairstack: 'fieldhair', hairstubble: 'fieldhair', redlilies: 'lily', facetree: 'laughtree', eldest: 'combtree', wettree: 'combtree' }
// Houses have a number behind their kind ('tall 2'), and 'tall' alone is somebody. Nobody has written about a single house.
const HOUSE = /^(?:thatch|tiles|tall|shed|hut) \d+\b/
// A name may carry what it is like: 'umbrella red', 'jar tall'. Then its first word counts.
export const noteOf = name => { const n = String(name ?? ''); if (HOUSE.test(n)) return null; return all[n] ?? all[LIKE[n]] ?? all[n.split(' ')[0]] ?? all[LIKE[n.split(' ')[0]]] ?? null }
export const notes = all, pagesOfKind = group => Object.values(all).filter(q => q.group === group)
// #endregion
