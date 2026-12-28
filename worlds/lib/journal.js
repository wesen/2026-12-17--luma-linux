// The journal of a journey. When a traveler reaches a landmark, a page is written: a picture of it, its name, and what was true at that moment.
// The picture is taken from the spot where firstLook() would have you see it for the first time, in the print that the reader has chosen.
import { reader } from './core.js'
import { landmark, firstLook, inTheWay } from './places.js'
import { el } from './lab.js'

const WIDE = 480, TALL = 300
const minutes = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`

// #region journal
export class Journal {
  // demo has a graph, a stage and a session. who is the name of the traveler.
  constructor(demo, who = 'traveler') {
    Object.assign(this, { demo, who, looks: new Map(), known: new Map() })
    this.pages = el('ol', { class: 'pages', 'aria-live': 'polite' })
    this.el = el('section', { class: 'journal', 'aria-label': 'The journal of this journey' }, this.hint = el('p', { class: 'say' }), this.pages)
    this.clear()
  }
  // The same program can be built again, because the page lets go of scenes that are far away. The traveler is at the start then, and the pages stay.
  begin(graph) {
    const { tabs, at } = this.demo, code = tabs?.[at]?.code
    if (code !== this.code) this.clear()
    Object.assign(this, { graph, code, gone: 0, at: null, since: 0, waits: 0 })
  }
  // The scene is let go. The pages stay, with their pictures.
  leave() { this.graph = null; this.known.clear() }
  clear() {
    this.looks.clear(); this.known.clear(); this.found = new Set()
    this.pages.replaceChildren(); this.hint.textContent = 'The journal is empty. A page is written for every landmark that the traveler reaches.'
  }

  // Once for every picture: how far has the traveler come, and is there a landmark close by?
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
      // The search for the first look takes a moment. It is done on the way there.
      if (!this.looks.has(node.path)) { this.looks.set(node.path, this.search(node)); return }
      if (far < reach) { this.found.add(node.path); this.write(node); return }
    }
  }
  // #region search
  // From where should somebody see this landmark for the first time? From 1.5 sizes away, all of it fits into the picture.
  search(node) {
    const { ground, base, sun } = this.demo.stage.settings, m = node.matrix, spot = [m[12], m[14], Math.atan2(m[8], m[10]) * 180 / Math.PI]
    const trees = inTheWay(this.graph, node)                 // tall things nearby, as circles: [x, z, radius]
    return firstLook(this.place(node), spot, { land: ground ?? base ?? 0, sun, trees, near: 1.5, tries: 80 })
  }
  // For measuring it, a quarter of its triangles is enough.
  place({ part }) { if (!this.known.has(part)) this.known.set(part, landmark.from(part).detail(0.25)); return this.known.get(part) }
  // #endregion

  write(node) {
    const place = this.place(node), first = this.looks.get(node.path), canvas = el('canvas', { width: WIDE, height: TALL, role: 'img', 'aria-label': `A picture of ${place.title}` })
    const { minutes: round, at } = node.part.clock, hour = ((this.demo.clock ?? 0) / 60 / round + at) % 1
    this.demo.stage.still(canvas, WIDE, TALL, first)
    const back = el('button', { type: 'button', class: 'push', onclick: () => this.return(first) }, 'Go back there')
    this.pages.append(el('li', {}, canvas, el('b', {}, place.title), el('p', {}, `${Math.round(place.high)} meters high. Its clock stood at ${hour.toFixed(2)} when you came. Reached after ${Math.round(this.gone)} meters, in ${minutes(this.since)}.`), back))
    this.hint.textContent = ''; this.gone = this.since = 0
    this.pages.scrollTo?.({ left: 1e6, behavior: 'smooth' })
  }
  // Put the traveler where the picture was taken from.
  return({ from, x, z, look }) {
    const { demo } = this, me = demo.graph.find(this.who)[0]?.self; if (!me) return
    const s = demo.stage.settings, floor = reader(s.ground ?? s.base ?? 0)
    Object.assign(me.at, { x, y: floor(x, z), z }); Object.assign(me, { goal: null, way: null, rests: 6, heading: Math.atan2(look[0] - from[0], look[2] - from[2]) })
    demo.stage.view = null; demo.stale = true; this.at = [x, z]
    demo.canvas.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }
}
// #endregion
