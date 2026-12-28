// "Why?" at the desk: somebody clicks on a region, a wonder or any point of the map, and asks. It is the same chain as in the walk (chain.js, asking.js).
// Only the map is larger here, so the numbers and the threads lie on it. And whatever can be tried is tried at once: the slider moves, and the map is drawn again.
import { el } from './lab.js'
import { Chain } from './chain.js'
import { answersTo, lineOf } from './asking.js'
import { INK, SUN } from './lenskit.js'

// #region deskwhy
export class DeskWhy {
  constructor(desk) { this.desk = desk; this.ink = el('canvas', { class: 'x-ink x-asks', 'aria-hidden': 'true' }); desk.sheet.el.insertBefore(this.ink, desk.sheet.marks) }
  // Is the land worked out? Every answer stands on it, so a question has to wait for it, and in the meantime the page goes on.
  get ready() { const { lines } = this.desk.world; return !lines || lines.values.has('ground') }
  // q: { kind, key, name, at }, as in asking.js. Gives an element for a card.
  ask(q) {
    const { desk } = this, { world } = desk; this.q = q; clearTimeout(this.waits); const box = this.box = el('div', { class: 'x-asked-here' }), lines = el('p', { hidden: '' }, el('button', { type: 'button', class: 'x-link', onclick: () => desk.behind(this.chain.told.map(lineOf)) }, 'Show these reasons in the program')), begin = () => {
      const walk = { world, quick: true, hour: desk.given.hour ?? 9, hold() {}, actor: { touch() {} }, leadTo: at => { this.at = at; this.draw() } }; this.chain = new Chain(walk, { ask: 'And why is that?', map: false, leads: 'Show it on the map', told: () => { this.draw(); lines.hidden = !world.lines?.graph || !this.chain?.told.some(lineOf) }, attempt: step => { this.said = step.small || step.says; desk.change(step.change); this.after(q) } }); box.replaceChildren(this.chain.el, lines); this.at = q.at; this.chain.begin(answersTo(walk, q)); this.draw()
    }
    if (!world.why) return box; if (this.ready) begin(); else { box.replaceChildren(el('p', {}, 'The land is still being worked out. A moment, and it will know.')); this.chain = null; this.at = q.at; this.draw(); desk.view.prepare(() => {}); const wait = () => { if (this.box !== box || !box.isConnected) return; if (desk.world === world && this.ready) begin(); else this.waits = setTimeout(wait, 200) }; this.waits = setTimeout(wait, 200) } return box
  }
  // It has been tried. The card says what the map shows now.
  after(q) { const { said } = this; this.box?.replaceChildren(el('p', {}, el('b', {}, `${said} `), 'The map shows this island now. The sliders say what has been changed.')); this.chain = null; this.at = q.at; this.draw() }
  stop() { clearTimeout(this.waits); this.box = this.chain = this.at = null; this.draw() }
  draw() {
    const { sheet } = this.desk, c = this.ink, k = Math.min(globalThis.devicePixelRatio || 1, 2), W = sheet.el.clientWidth; if (!W) return; if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, W); if (!this.at) return
    const at = ([x, y, z]) => { const [u, v] = sheet.at([x, z ?? y]); return [u * W, v * W] }, [x, y] = at(this.at); for (const [w, s] of [[6, INK], [3, SUN]]) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.lineWidth = w; g.strokeStyle = s; g.stroke() } this.chain?.paint(g, at, 11)
  }
}
// #endregion
