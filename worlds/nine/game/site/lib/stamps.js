// The small pictures on the shelf and in the field guide. Many of them lie on one sheet. This file is written by tools/stamps.py.
const SHEETS = {
  kit: [5, 4, 'arch boulder canopy fan fiddlehead fungus glider grass lantern lily medusa monolith moss pagoda pod reed toadstool traveler trumpet vine'],
  wilds: [8, 6, 'beacon bench boat camp capsule coneback cup curtain delver dish drowser elder ember fireplace garland harp hat hull husk ladder lodger mast nest nurselog offering pacer parasol pegs picker pipes print raincarrier ribs rootspan ropecoil sailer seedling shelf treefern waymark whirl'],
}
// One of them, as an element that can be made as large as one likes: stamp('kit', 'arch').
export function stamp(sheet, name) {
  const [wide, high, names] = SHEETS[sheet], i = names.split(' ').indexOf(name), e = document.createElement('i'); e.className = 'stamp'; e.setAttribute('aria-hidden', 'true')
  if (i >= 0) e.style.background = `url(posters/${sheet}.webp) ${100 * (i % wide) / (wide - 1)}% ${100 * Math.floor(i / wide) / (high - 1)}% / ${100 * wide}% ${100 * high}%`; return e
}
// The same for a drawing: inked('kit', () => flat.draw()) loads the sheet, and then ink(g, 'arch', x, y, w, h) puts one of them there. Before it has come, nothing is drawn.
export function inked(sheet, then) {
  const [wide, , names] = SHEETS[sheet], list = names.split(' '), all = new Image(); all.onload = then; all.src = `posters/${sheet}.webp`
  return (g, name, x, y, w, h) => { const i = list.indexOf(name), side = all.naturalWidth / wide; if (i < 0 || !all.complete || !side) return; g.drawImage(all, i % wide * side, Math.floor(i / wide) * side, side, side, x, y, w, h) }
}
