// The lens "Drawing": how the picture is drawn that fast. The renderer can look at itself (stage.lens), and the lens only asks for it, and counts.
import { el } from './lab.js'

const VIEWS = {
  forms: ['Forms', 'Red is the finest form of a thing, and blue the simplest one. Walk towards something blue: it changes its form, and without this lens you would not see it.'],
  cells: ['Squares', 'Everything that has grown lies in squares. Whatever square lies behind you is left out at once, with all that is in it.'],
  layers: ['Layers', 'Every layer of plants has a color of its own. Each of them has one rule that says where it grows, and nobody has put a single plant anywhere by hand.'],
  regions: ['Regions', 'Whatever stands in a region takes its colors. The same stone is another one on the other side of the border.'],
  net: ['Triangles', 'The land is a net of triangles. They are small where it bends, and large where it is even or far away.'],
}
const short = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n >= 1e4 ? `${Math.round(n / 1e3)},000` : Math.round(n).toLocaleString('en-US')

// #region count
// How much does the card get for this picture? Every mesh that is visible is one order, and its triangles are drawn once for every copy.
function counted(stage) {
  let orders = 0, triangles = 0; stage.scene.traverseVisible(m => { if (!m.isMesh || !m.geometry?.index) return; const g = m.geometry, n = g.isInstancedBufferGeometry ? Math.min(g.instanceCount ?? 1, 1e6) : 1, c = Math.min(g.drawRange?.count ?? Infinity, g.index.count); if (!n || !c) return; orders++; triangles += c / 3 * n })
  return { orders, triangles, plants: (stage.layers ?? []).reduce((s, l) => s + (l.count ?? 0), 0), layers: stage.layers?.length ?? 0 }
}
// #endregion

export const drawn = {
  key: 'drawn', title: 'Drawing', chapter: 26, icon: 'M9 2l7 4v6l-7 4-7-4V6zM2 6l7 4 7-4M9 10v6',
  says: 'Nobody could draw all of this anew for every picture. So each thing has several forms, and from far away the simplest one is good enough.',
  begin(k) { k.look ??= 'forms'; k.asked = -1e9; k.stage.lens = k.look },
  end(k) { k.stage.lens = null },
  draw(k) {
    const now = performance.now(); if (now - k.asked < 700 || !k.words) return; k.asked = now; const { orders, triangles, plants, layers } = counted(k.stage)
    k.words.replaceChildren(el('p', {}, VIEWS[k.look][1]), el('p', { class: 'x-by' }, el('b', {}, `${short(triangles)} triangles`), ` in ${short(orders)} orders for this picture. ${short(plants)} plants stand on the island, in ${layers} layers.`))
  },
  controls(k) {
    k.words = el('div', {}); const chips = Object.entries(VIEWS).map(([key, [name]]) => el('button', { type: 'button', class: 'x-pick', 'aria-pressed': String(key === k.look), onclick: () => { k.look = key; k.stage.lens = key; k.asked = -1e9; chips.forEach((c, i) => c.setAttribute('aria-pressed', String(Object.keys(VIEWS)[i] === key))); k.walk.actor.touch(); k.walk.hold() } }, name)); return el('div', { class: 'x-says' }, el('div', { class: 'x-picks', role: 'group', 'aria-label': 'What the colors say' }, ...chips), k.words)
  },
}
