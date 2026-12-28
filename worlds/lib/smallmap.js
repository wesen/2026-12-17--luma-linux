// The island as large as a coin, for the card of a lens: sea, land and shell from above, with north at the top. A lens draws its own things on it.
import { INK, RED, mix } from './lenskit.js'
import { sheetOf } from './drawnmap.js'

const TAU = 2 * Math.PI, sheets = new WeakMap()
export class SmallMap {
  // more(g, at, scale): what a lens wants to have on the sheet itself, which is drawn only once.
  constructor(world, label, { size = 132, more = null, key = 'plain' } = {}) {
    const q = this.q = Math.min(devicePixelRatio || 1, 2), { middle: [mx, mz], reach, lies, stands, turn } = sheetOf(world), s = this.scale = (size / 2 - 3) / (reach * .95); Object.assign(this, { world, size, lies, turn: turn * TAU / 360 }); this.el = Object.assign(document.createElement('canvas'), { className: 'x-rose', width: size * q, height: size * q }); this.el.setAttribute('role', 'img'); this.el.setAttribute('aria-label', label); this.at = (x, z) => { const [a, b] = lies([x, z]); return [size / 2 + (a - mx) * s, size / 2 + (b - mz) * s] }; this.from = (i, j) => stands([(i - size / 2) / s + mx, (j - size / 2) / s + mz])          // which place of the island is drawn there?
    const all = sheets.get(world) ?? sheets.set(world, {}).get(world), name = `${key} ${size} ${q}`; this.sheet = all[name] ??= this.drawn(more)
  }
  land(x, z) { const { world } = this; return world.region(x, z) !== null && world.sketch.height.at(x, z) > (world.options?.water ?? 0) }
  drawn(more) {
    const { size: S, q, scale: s } = this, o = Object.assign(document.createElement('canvas'), { width: S * q, height: S * q }), g = o.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.fillStyle = '#cfe6e2'; g.fill(); g.save(); g.clip(); g.fillStyle = '#f3ecd9'
    for (let j = 0; j < S; j += 1.5) for (let i = 0; i < S; i += 1.5) if (this.land(...this.from(i, j))) g.fillRect(i, j, 2, 2); more?.(g, this); g.restore()
    // The shell, seen from above: a spiral of one line.
    const [cx, cy] = this.at(0, 0); g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * TAU * 2.6, r = mix(1, 40 * s, u ** 1.3); g[i ? 'lineTo' : 'moveTo'](cx + r * Math.sin(a), cy + r * Math.cos(a)) } g.lineWidth = 1.7; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke(); return o
  }
  // act(g): what changes from picture to picture. It stays inside of the coin. me: [x, z, turn] of the visitor.
  draw(act, me = null, over = null) {
    const { el, q, size: S } = this, g = el.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); g.drawImage(this.sheet, 0, 0); g.setTransform(q, 0, 0, q, 0, 0); g.lineJoin = g.lineCap = 'round'; g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip(); act?.(g, this); g.restore()
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); over?.(g, this)
    if (me) { const [x, y] = this.at(me[0], me[1]); g.save(); g.translate(x, y); g.rotate(Math.PI - me[2] + this.turn); g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.closePath(); g.fillStyle = RED; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.restore() }
  }
}
