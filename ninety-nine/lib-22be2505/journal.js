import { reader } from './core.js'
import { landmark, firstLook, inTheWay } from './places.js'
import { el } from './lab.js'

const WIDE = 480, TALL = 300
const minutes = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`

export class Journal {
  constructor(demo, who = 'traveler') {
    Object.assign(this, { demo, who, looks: new Map(), known: new Map() })
    this.pages = el('ol', { class: 'pages', 'aria-live': 'polite' })
    this.el = el('section', { class: 'journal', 'aria-label': 'The journal of this journey' }, this.hint = el('p', { class: 'say' }), this.pages)
    this.clear()
  }
  begin(graph) {
    const { tabs, at } = this.demo, code = tabs?.[at]?.code
    if (code !== this.code) this.clear()
    Object.assign(this, { graph, code, gone: 0, at: null, since: 0, waits: 0 })
  }
  leave() { this.graph = null; this.known.clear() }
  clear() {
    this.looks.clear(); this.known.clear(); this.found = new Set()
    this.pages.replaceChildren(); this.hint.textContent = 'The journal is empty. A page is written for every large thing that somebody reaches.'
  }

  look(dt) {
    const { demo } = this, graph = demo.graph
    if (graph !== this.graph) this.begin(graph)
    const me = graph?.find(this.who)[0]?.self; if (!me) return
    const { x, z } = me.at
    if (this.at) { this.gone += Math.min(1, Math.hypot(x - this.at[0], z - this.at[1])); this.since += dt } this.at = [x, z]
    if ((this.waits -= dt) > 0) return
    this.waits = 0.5
    for (const node of graph.find('landmark')) {
      const m = node.matrix, far = Math.hypot(m[12] - x, m[14] - z), reach = node.part.space.radius + 9
      if (this.found.has(node.path) || far > 90) continue
      if (!this.looks.has(node.path)) { this.looks.set(node.path, this.search(node)); return }
      if (far < reach) { this.found.add(node.path); this.write(node); return }
    }
  }
  search(node) {
    const { ground, base, sun } = this.demo.stage.settings, m = node.matrix, spot = [m[12], m[14], Math.atan2(m[8], m[10]) * 180 / Math.PI]
    const trees = inTheWay(this.graph, node)                 // tall things nearby, as circles: [x, z, radius]
    return firstLook(this.place(node), spot, { land: ground ?? base ?? 0, sun, trees, near: 1.5, tries: 80 })
  }
  place({ part }) { if (!this.known.has(part)) this.known.set(part, landmark.from(part).detail(0.25)); return this.known.get(part) }

  write(node) {
    const place = this.place(node), first = this.looks.get(node.path), canvas = el('canvas', { width: WIDE, height: TALL, role: 'img', 'aria-label': `A picture of ${place.title}` })
    const { minutes: round, at } = node.part.clock, hour = ((this.demo.clock ?? 0) / 60 / round + at) % 1
    this.demo.stage.still(canvas, WIDE, TALL, first)
    const back = el('button', { type: 'button', class: 'push', onclick: () => this.return(first) }, 'Go back there')
    this.pages.append(el('li', {}, canvas, el('b', {}, place.title), el('p', {}, `${Math.round(place.high)} meters high. Its clock stood at ${hour.toFixed(2)} when you came. Reached after ${Math.round(this.gone)} meters, in ${minutes(this.since)}.`), back))
    this.hint.textContent = ''; this.gone = this.since = 0
    this.pages.scrollTo?.({ left: 1e6, behavior: 'smooth' })
  }
  return({ from, x, z, look }) {
    const { demo } = this, me = demo.graph.find(this.who)[0]?.self; if (!me) return
    const s = demo.stage.settings, floor = reader(s.ground ?? s.base ?? 0)
    Object.assign(me.at, { x, y: floor(x, z), z }); Object.assign(me, { goal: null, way: null, rests: 6, heading: Math.atan2(look[0] - from[0], look[2] - from[2]) })
    demo.stage.view = null; demo.stale = true; this.at = [x, z]
    demo.canvas.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }
}
