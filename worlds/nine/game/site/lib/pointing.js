// A note points at its thing. A thin line runs from the note to it, and a small ring, which is not quite closed, stays around it for a moment. Both follow the thing, and both are only there while it is in the picture.
//   walk.pointing.at(note, of)     note: the element from which the line starts. of: { at: [x, y, z], r }, or a function that says it anew for every picture (null: it is gone). It is told whether the line has reached the thing already
import { Kit, clamp, ease } from './lenskit.js'

const LINE = 2.7, RING = 3.6          // so many seconds the line stays, and the ring
export class Pointing {
  constructor(walk) { this.walk = walk; this.kit = new Kit(walk); this.list = [] }
  fit() { const { house } = this.walk; Object.assign(this.kit, { W: house.clientWidth, H: house.clientHeight }) }
  // Where in the picture is it, and how large? [x, y, meters away, pixels of its radius], or null: it lies outside, or behind the visitor. edge: how much of the picture at its rim does not count.
  spot({ at, r = 1 }, edge = .03) { const { kit } = this, [x, y, d] = kit.paper(at); if (!(d > .3) || x < edge * kit.W || x > (1 - edge) * kit.W || y < edge * kit.H || y > (1 - edge) * kit.H) return null; const [, top, e] = kit.paper([at[0], at[1] + r, at[2]]); return [x, y, d, e > .3 ? Math.abs(top - y) : 20] }
  // Can the visitor see it now? It is in the picture, large enough to be known again (least: so much of the height of the picture), and nothing stands in front of it.
  sees(of, { least = .012, hidden = true } = {}) { this.fit(); const q = this.spot(of, .05); return !!q && q[3] > least * this.kit.H && !(hidden && this.kit.before([q[0], q[1], q[2]], 1.5 + (of.r ?? 1)) !== null) }
  at(note, of) { if (!note || !of) return; this.list = this.list.filter(q => q.note !== note).slice(-1); this.list.push({ note, of: typeof of === 'function' ? of : () => of, t: 0, out: 0, waits: 0, last: null }) }
  end() { this.list.length = 0 }
  draw(g, W, H, dt) {
    const home = this.walk.house.getBoundingClientRect(), bright = !!this.walk.bright_, [light, dark] = bright ? ['#000000', '#ffffff'] : ['#f4f7f6', '#000000']; Object.assign(this.kit, { W, H })
    for (const q of this.list) {
      const now = q.of(!!q.last), s = now && this.spot(now); if (!s && !q.last && (q.waits += dt) < 1.2 && q.note.isConnected) continue; q.t += dt; if (s) { q.last = s; q.out = 0 } else q.out += dt; if (!q.last || !q.note.isConnected || q.t > RING || q.out > .35) { q.over = true; continue }
      const [x, y, , r_] = q.last, R = clamp(r_ * 1.15, 11, 34), fade = 1 - ease(0, .3, q.out), b = q.note.getBoundingClientRect(), left = b.left - home.left, top = b.top - home.top, right = left + b.width, low = top + b.height
      // The line leaves the note on the side that is nearest to the thing.
      const from = x > right + 12 ? [right, clamp(y, top + 8, low - 8)] : x < left - 12 ? [left, clamp(y, top + 8, low - 8)] : [clamp(x, left + 12, right - 12), y < top ? top : low], a = Math.atan2(from[1] - y, from[0] - x), far = Math.hypot(from[0] - x, from[1] - y) - R, grown = ease(.08, .42, q.t), closed = ease(.36, .72, q.t), line = fade * (1 - ease(LINE - .5, LINE, q.t)), ring = fade * (1 - ease(RING - .6, RING, q.t))
      if (far > 6 && line > .01) { const end = [from[0] + (x + R * Math.cos(a) - from[0]) * grown, from[1] + (y + R * Math.sin(a) - from[1]) * grown]; drawn(g, 1.15, light, dark, g => { g.moveTo(...from); g.lineTo(...end) }, line) }
      if (closed > 0 && ring > .01) drawn(g, 1.5, light, dark, g => g.arc(x, y, R, a, a + 5.7 * closed), ring)
    }
    this.list = this.list.filter(q => !q.over)
  }
}
const drawn = (g, wide, light, dark, path, alpha) => { g.save(); g.globalAlpha *= alpha; for (const [w, c] of [[wide + 2.4, dark], [wide, light]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); path(g); g.stroke() } g.restore() }
