// What somebody sees of the life of the island while he walks through it: the small ones that go about in crowds, and who eats whom. Both go into the journal (webpage.js).
// The picture cannot be asked for a crowd as it is asked for a tree, because the card draws it. But the crowds know where they are (foodweb.js), and the last glance knows what stands in front of a point.
import { Kit } from './lenskit.js'
import { WHO, arrowsOf, during, eatsOf, foodSpot, lifeOf, whereabouts } from './foodweb.js'
import { signFor } from './websheet.js'
import { pageOf } from './logbook.js'
import { livingIn } from './world-life.js'

// From how far away can one recognize somebody, in meters? And how large is he, more or less?
const FAR = { midge: 40, moth: 25, medusa: 70, garland: 150, flock: 150, moorling: 65, stalker: 90, coneback: 80, carrier: 110, gourdmother: 90, marcher: 24, glider: 55, coiler: 75, sexton: 9, mushroom: 14, lantern: 45 }, TALL = { medusa: 1.6, garland: 4, carrier: 9, gourdmother: 5, coneback: 4, coiler: 3, moorling: 1.4 }
// The journal knows those of the crowds by these names.
export const PAGES = { flock: 'flock', moorling: 'moorling', marcher: 'marcher', lantern: 'lanterns', midge: 'midge', moth: 'moth', stalker: 'stalker', sexton: 'sexton', glider: 'glider' }

// How far away is the nearest of a crowd that the processor moves?
const nearest = (t, { x, z }) => { let d = Infinity; t.each((a, b) => { d = Math.min(d, Math.hypot(a - x, b - z)) }); return d }

export class Meals {
  constructor(walk) { this.walk = walk; this.kit = new Kit(walk); this.seen = new Map() }
  // Does the visitor see this point? How far away it is, or null: it lies outside of the picture, too far, or behind something.
  sees([x, y, z], far) { const [u, v, d] = this.kit.paper([x, y, z]); return d > .3 && d < far && u > .03 && u < .97 && v > .04 && v < .96 && this.kit.before([u, v, d], 2.5) === null ? d : null }
  // Something counts only if it is there twice in a row, so a glance over the shoulder is not enough.
  twice(key, now) { const last = this.seen.get(key); this.seen.set(key, now); return last !== undefined && now - last < 2600 }
  // Once in a second.
  step(now) {
    const { walk } = this, { book, world, hour } = walk; if (now - (this.last ?? -1e9) < 900 || !walk.stage.eyes || walk.shows || walk.lenses.active?.key === 'growth') return; this.last = now
    const here = whereabouts(walk), life = lifeOf(world), show = {}; for (const kind in here) { const far = FAR[kind] ?? 40; let best = null; for (const q of here[kind]) { const d = this.sees(q.at, far); if (d !== null && (!best || d < best.d)) best = { ...q, d } } if (best) show[kind] = best; const page = PAGES[kind]; if (page && here[kind].some(q => Math.hypot(q.at[0] - walk.at.x, q.at[2] - walk.at.z) < 60)) book.meets(page) }
    // Whoever is near counts as an inhabitant, also those who eat nothing that we know of.
    for (const { t } of livingIn(walk.stage).crowds?.list ?? []) if (t.on && pageOf(t.kind)?.group === 'lives' && nearest(t, walk.at) < 60) book.meets(t.kind)
    // Somebody of a crowd, for the first time.
    for (const kind in show) { const page = PAGES[kind]; if (!page || book.has('things', page) || show[kind].d > (FAR[kind] ?? 40) * .7 || now - (walk.wrote ?? -1e9) < 3600 || !this.twice(kind, now)) continue; const { at } = show[kind], p = pageOf(page), r = { flock: 14, moorling: 5, marcher: 1.4, lantern: 1.6, midge: 2, moth: 1.2 }[kind] ?? 2; book.add('things', page, { region: world.region(at[0], at[2]), hour, at: [at[0], at[2]], picture: walk.snap({ at, r }, 1.15) }); walk.line(p.sign, p.title, p.text); walk.wrote = now; break }
    // Who eats whom? The world says it itself (world.now.meals), or it is worked out: he is in the picture, he is awake, and what he eats is beside him.
    const note = (a, at) => { if (a && !book.eaten[a.key] && this.twice(a.key, now)) { book.add('eaten', a.key, { region: world.region(at[0], at[2]), hour, at: [at[0], at[2]] }); walk.line(signFor(a.to), eatsOf(life, a), 'It is in your journal.') } }, all = this.arrows ??= arrowsOf(life)
    for (const m of world.now.meals ?? []) if (this.sees(m.at, FAR[m.to] ?? 40) !== null) note(all.find(a => a.from === m.from && a.to === m.to), m.at)
    for (const a of all) { const q = show[a.to]; if (!q || book.eaten[a.key] || !during(a.hours, hour) || world.now.meals?.some(m => m.to === a.to)) continue; if (this.beside(a, q.at, here)) note(a, q.at) }
  }
  // Is what he eats beside him?
  beside({ from, to }, at, here) {
    const { world } = this.walk, { food } = WHO[from], tall = TALL[to] ?? .6; if (!food) return (here[from] ?? []).some(q => Math.hypot(q.at[0] - at[0], q.at[1] - at[1], q.at[2] - at[2]) < 5 + 3 * tall)
    if (food === 'air') return to === 'garland' || (world.now.breath ?? 0) > .12; if (food === 'sea') return world.tables.height.at(at[0], at[2]) < 1.3; if (from === 'dead') return world.wonders.some(w => w.key === 'ribs' && Math.hypot(w.at[0] - at[0], w.at[1] - at[2]) < 26)
    const s = foodSpot(world, from, at, tall); return !!s && Math.hypot(s[0] - at[0], s[2] - at[2]) < 3 + 3 * tall
  }
}
