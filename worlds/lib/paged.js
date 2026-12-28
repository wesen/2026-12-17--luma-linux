// A page in the view of an instrument. It can be changed while one looks at it: other values for its params, other lines, or another page. The new world is worked out in small steps between the pictures,
// and until it is there, the old one can be seen. Then everything that is new grows out of the ground (sceneof.js). lab.js does the same for the programs of a chapter.
import { part, aloft } from './core.js'
import { isPage, scenesOf, worldOf } from './sceneof.js'
import { Glance, owners, isLand, isWater, SKY } from './glance.js'

const here = aloft([[0, 0, 0]])
export class Paged {
  // place: light, air and camera, as show() takes it. turned(world): called when another world can be seen.
  constructor(view, { place = null, turned = null } = {}) { Object.assign(this, { view, place, turned, made: null, where: null, marks: null, work: null, next: null, glance: new Glance(9, 9) }) }
  get world() { return this.made && worldOf(this.made) }
  // Another world: a page, or a world that was made from one. now: all at once, for the first picture.
  show(of, { now = !this.made } = {}) {
    if (!isPage(of)) throw new Error('Paged.show() takes a page or a world'); if (this.work) { this.next = of; return this } this.work = scenesOf(of, this.place, { was: this.made, values: this.values ?? {} }); if (now) this.step(Infinity); return this
  }
  // Other values for some params of this world.
  change(values) { this.values = { ...this.values, ...values }; this.wish = true; if (!this.work) this.wished(); return this }
  wished() { this.wish = false; const w = this.world, own = Object.fromEntries(Object.entries(this.values).filter(([n]) => w.lines[n]?.kind === 'param')); if ('wind' in own && this.view.stage) this.view.stage.source.windy = this.view.stage.settings.windy = own.wind; if (Object.entries(own).some(([n, v]) => w.get(n) !== v)) this.show(w.change(own)) }
  // For the ticks of an instrument: work for so many milliseconds. true: there is more to do.
  step(ms = 12) {
    if (!this.work) return false; const end = performance.now() + ms
    for (;;) { const s = this.work.next(); if (s.done) { this.work = null; [this.made, this.where] = s.value; this.draw(); this.turned?.(this.world); if (this.next) { const of = this.next; this.next = null; this.show(of) } else if (this.wish) this.wished(); return !!this.work } if (performance.now() > end) return true }
  }
  // Something that belongs to the instrument and not to the world, such as a line on the ground. It is a part that stands in the scene like all others.
  mark(thing) { this.marks = thing; if (this.made) this.draw(true); return this }
  draw(same = false) { const all = part('page').emit(this.made, here); this.view.show(this.marks ? all.emit(this.marks, here) : all, same ? this.where : this.where); if (same) this.view.play.stale = true }

  // #region who
  // Who is drawn at this point of the picture, given from 0 to 1 across and down? The answer comes some pictures later: { name, at: [x, y, z], thing, land, water }, or null for the sky.
  // name: the line of the page to which it belongs, or null. thing: the entry in the list of this line, so that one can ask the page about it.
  ask(u, v) { this.wanted = [u, v]; return new Promise(done => { this.heard = done }) }
  listen() {
    const { view: { stage }, glance: g } = this; if (!stage) return false
    if (this.wanted && !g.asked) { const [u, v] = this.wanted, w = 9 / stage.drawn.w, h = 9 / stage.drawn.h; if (g.ask(stage, [u - w / 2, 1 - v - h / 2, w, h])) { this.wanted = null; this.spot = [u, v] } return true }
    const s = g.answer; if (!s) return !!g.asked || !!this.wanted; const done = this.heard; this.heard = null; done?.(this.found(s)); return false
  }
  // A thin stalk is hard to hit, so everything within four pixels counts, the nearest to the middle first.
  found({ who, far, wide, view }) {
    const { stage } = this.view, order = [...who.keys()].sort((a, b) => off(a, wide) - off(b, wide)), things = owners(stage, new Set(who)), mid = order[0], k = order.find(q => far[q] < SKY && things.has(who[q])) ?? mid; if (!(far[k] < SKY)) return null
    const z = far[k], [u, v] = this.spot, { p, m } = view, X = (2 * u - 1) / p[0] * z, Y = (1 - 2 * v) / p[5] * z, at = [0, 1, 2].map(i => view.from[i] + m[4 * i] * X + m[4 * i + 1] * Y - m[4 * i + 2] * z), it = things.get(who[k])
    if (!it) return { name: null, at, land: isLand(who[k]), water: isWater(who[k]) }
    const lines = this.world.lines, named = n => lines[n]?.kind === 'things' ? n : null; if (it.grown) { const name = named(it.name), thing = name ? this.world.get(name)[it.row] ?? null : null; return { name, plant: it.name, thing, at: [it.matrix[12], it.matrix[13], it.matrix[14]] } }
    for (let n = it; n; n = n.up) { const name = named(n.name) ?? named(n.alias); if (name) { const list = this.world.get(name), thing = list.reduce((a, b) => !a || Math.hypot(b.x - at[0], b.z - at[2]) < Math.hypot(a.x - at[0], a.z - at[2]) ? b : a, null); return { name, thing, at: thing ? [thing.x, at[1], thing.z] : at } } }
    return { name: null, at, land: true }
  }
  // #endregion
}
const off = (k, wide) => { const m = (wide - 1) / 2; return Math.hypot(k % wide - m, Math.floor(k / wide) - m) }
