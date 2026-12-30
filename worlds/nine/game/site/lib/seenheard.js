// Sounds that one sees, panels that cut in, and a mirror.
//   new Words(walk).draw(g, W, H, dt)     whatever stands in world.now.dark.words (wake.js, writes()) is drawn where it can be heard: large, slanted and shaky, as on the page of a manga, and small below it how one reads it
//   new CutIn(walk).step(dt)              whatever stands in world.now.dark.cuts (wake.js, shows()): { key, at, r, shape }. Now and then one of them is shown from near, in one panel with a clean pale edge, for a second. At most once in a minute, and never twice for the same thing
//   new Behind(walk).step(dt)             a round mirror, as long as world.now.dark.behind is true (gifts.js)
import { el, calm } from './lab.js'
import { Kit } from './lenskit.js'
import { random } from './core.js'
import { DRAWN } from './drawnwords.js'
import { INK, PAPER } from './inkpen.js'
import { SET } from './settings.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), DEGREE = Math.PI / 180

// #region words
// how: what the letters of a word are like: how wide they are, how far apart, how they grow, and how much they shake.
const HOW = { thin: { wide: .74, apart: .86, grows: 0, shakes: .5 }, heavy: { wide: 1.12, apart: .90, grows: -.05, shakes: 1.5 }, wet: { wide: 1, apart: .92, grows: .03, shakes: .7 }, wide: { wide: 1, apart: 1.16, grows: .10, shakes: 1 } }
export class Words {
  constructor(walk) { this.walk = walk; this.kit = new Kit(walk) }
  get list() { return this.walk.world?.now?.dark?.words ?? [] }
  get active() { return this.list.length > 0 && !this.walk.el.classList.contains('x-wordless') }
  draw(g, W, H) {
    const { walk, kit } = this, dark = walk.world.now.dark, bright = !!walk.bright_, red = (dark.oxen ?? 0) > .5; Object.assign(kit, { W, H }); for (const w of this.list) this.word(g, w, W, H, (dark.now ?? 0) - w.t, red ? PAPER : INK, red ? INK : PAPER, bright)
  }
  // A sound that is not in the picture comes from its edge, half of it outside.
  word(g, { word, at, loud = .5, t, long, lean, size: own = null }, W, H, age, ink, edge) {
    const D = DRAWN[word] ?? { word: String(word).toUpperCase(), kana: null, how: 'heavy', long: 1.2, lean: 0, size: .5 }, last = long ?? D.long; if (age < 0 || age > last) return; const how = HOW[D.how] ?? HOW.heavy, { at: v } = this.walk, [px, py, m] = this.kit.paper(at), far = Math.max(.8, Math.hypot(at[0] - v.x, at[1] - v.y, at[2] - v.z)), signs = [...(D.kana ?? D.word)], n = signs.length, vertical = n > 2 && D.how !== 'thin' && how !== HOW.heavy, units = signs.reduce((s, _, i) => s + how.apart * (1 + how.grows * i), 0), size = clamp((own ?? D.size) * (.6 + .8 * loud) / far * H * 1.05, 30, Math.min(.30 * H, .74 * (vertical ? H : W) / units)), out = !(m > .2) || px < -.1 * W || px > 1.1 * W, side = Math.sin(Math.atan2(at[0] - v.x, at[2] - v.z) - v.turn) < 0 ? 1 : -1
    const x = out ? W * (side > 0 ? .97 : .03) : clamp(px, .06 * W, .94 * W), y = out ? H * .46 : clamp(py, (vertical ? .5 * size * units : size) + .04 * H, .94 * H - (vertical ? .5 * size * units : size)), beat = Math.floor(age * 11), rng = random(`${word} ${Math.round(t * 10)}`), shake = random(`${word} ${beat}`), come = clamp(age / .11), whole = size * units
    g.save(); g.translate(x, y); g.rotate(-(lean || D.lean) * DEGREE * 1.6); g.scale(.55 + .45 * come + .10 * Math.sin(come * Math.PI), .55 + .45 * come + .10 * Math.sin(come * Math.PI)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let far_ = -whole / 2
    signs.forEach((c, i) => {
      const s = size * (1 + how.grows * i) * (1 + .10 * (rng() - .5)), step = s * how.apart; far_ += step / 2; const gone = age > last - .26 * (1 - i / n) - .02, a = far_, q = .5 * how.shakes * s * .035; far_ += step / 2; if (gone) return; g.save(); g.translate((vertical ? .10 * a : a) + q * (shake() - .5) * 2, (vertical ? a : .06 * s * (rng() - .5)) + q * (shake() - .5) * 2); g.rotate((rng() - .5) * .20 + (shake() - .5) * .025 * how.shakes); g.transform(how.wide, 0, -.10, 1, 0, 0); g.font = `400 ${s}px Cut,serif`
      g.strokeStyle = edge; g.lineWidth = clamp(.13 * s, 4, 15); g.strokeText(c, 0, 0); g.fillStyle = ink; g.fillText(c, 0, 0)
      if (D.how === 'wet') { g.fillStyle = ink; for (let k = 0; k < 2; k++) { const dx = (rng() - .5) * .5 * s, long = (.18 + .30 * rng()) * s * clamp(age / last * 2.4); g.fillRect(dx, .30 * s, .030 * s, long); g.beginPath(); g.arc(dx + .015 * s, .30 * s + long, .030 * s, 0, 7); g.fill() } } g.restore()
    })
    // Small, for whoever cannot read the signs.
    if (D.kana && size > 40 && age < last - .2) { g.font = `italic 500 ${clamp(size * .17, 13, 22)}px Literata,serif`; const [a, b] = vertical ? [size * .95, whole * .36] : [whole * .30, size * .82]; g.strokeStyle = edge; g.lineWidth = 4; g.strokeText(D.word.toLowerCase(), a, b); g.fillStyle = ink; g.fillText(D.word.toLowerCase(), a, b) } g.restore()
  }
}
// #endregion

// #region cut
const PAUSE = 60, STAYS = 1.25, STEPS = [1, .84, .72]          // seconds between two panels, how long one stays, and how near the camera is in each of its three pictures
export class CutIn {
  constructor(walk) { Object.assign(this, { walk, shown: new Set(), rest: 12, t: 0, on: null }); this.sheet = el('canvas'); this.el = el('div', { class: 'n-cut', hidden: '', 'aria-hidden': 'true' }, el('div', {}, this.sheet)); this.kit = new Kit(walk) }
  // A panel is only for what one could have seen: it is not farther away than thirty meters, and something as large as a house not farther than its own size twenty-two times, unless it says so itself (reach).
  fits({ key, at, r = .5, reach = 30 }) { const { walk } = this, { at: v } = walk, d = Math.hypot(at[0] - v.x, at[1] - v.y, at[2] - v.z); return !this.shown.has(key) && d > 2.2 * r && d < Math.max(reach, 22 * r) }
  step(dt) {
    const { walk } = this, dark = walk.world?.now?.dark; if (!dark) return; if (this.on) { this.t += dt; const n = Math.min(STEPS.length - 1, Math.floor(this.t / STAYS * STEPS.length)); if (n !== this.n) { this.n = n; this.draws() } if (this.t > STAYS) { this.on = null; this.el.hidden = true; this.rest = PAUSE } return }
    const list = dark.cuts; if (this.rest > 0) this.rest -= dt; if (!list?.length) return; const q = this.rest <= 0 && !calm && !SET.calm && !walk.papers && !walk.shows && walk.mode === 'walk' && !walk.title.classList.contains('on') ? list.find(c => this.fits(c)) : null; dark.cuts = []; if (q) this.cut(q)
  }
  // near: how much of the thing fills the panel. shape: 'circle', or 'strip', a slanted band. It lies on the other side of the picture than the thing itself.
  cut({ key, at, r = .5, shape = 'circle' }) {
    const { walk, kit } = this, W = walk.house.clientWidth, H = walk.house.clientHeight; Object.assign(kit, { W, H }); const [x, , m] = kit.paper(at), left = m > .2 ? x > W / 2 : Math.random() < .5; this.shown.add(key); this.on = { at, r, shape }; this.t = 0; this.n = 0; const size = shape === 'strip' ? [Math.min(.40 * W, .62 * H), Math.min(.18 * W, .28 * H)] : [Math.min(.46 * H, .40 * W), Math.min(.46 * H, .40 * W)]; this.size = size
    this.el.className = `n-cut n-cut-${shape}`; this.el.style.cssText = `width:${size[0]}px;height:${size[1]}px;${left ? 'left' : 'right'}:${.06 * W}px;top:${.13 * H}px`; this.draws(); this.el.hidden = false
  }
  // The same thing three times, each time a little nearer. That is enough to see that it moves.
  draws() {
    const { walk, on, sheet, size, n } = this, { at, r } = on, { at: v } = walk, eye = [v.x, v.y, v.z], d = at.map((q, k) => eye[k] - q), far = Math.max(.1, Math.hypot(...d)), lens = 30, want = Math.min(far, STEPS[n] * r * 1.25 / Math.tan(lens / 2 * DEGREE)), from = at.map((q, k) => q + d[k] / far * want); from[1] = Math.max(from[1] + .06 * want, walk.height(from[0], from[2]) + .25)
    const k = Math.min(1.5, devicePixelRatio || 1); try { walk.stage.still(sheet, Math.round(size[0] * k), Math.round(size[1] * k), { from, look: at, lens: lens * Math.min(1, size[1] / size[0] * 1.6) }); walk.actor.touch() } catch (e) { console.warn(e.message); this.on = null; this.el.hidden = true }
  }
  end() { this.el.remove(); this.on = null }
}
// #endregion

// #region mirror
// A hand mirror: as long as somebody holds it up (world.now.dark.behind), a round picture shows what is behind him, from the same eye, and mirrored. It is drawn a dozen times in a second, which is enough for a small mirror that is a little late.
const LATE = .085
export class Behind {
  constructor(walk) { this.walk = walk; this.sheet = el('canvas'); this.el = el('div', { class: 'n-cut n-cut-circle n-behind', hidden: '', role: 'img', 'aria-label': 'What is behind you' }, el('div', {}, this.sheet)); this.t = 9 }
  step(dt) {
    const { walk } = this, on = !!walk.world?.now?.dark?.behind && !walk.papers && !walk.shows; if (this.el.hidden === on) this.el.hidden = !on; if (!on) { this.t = 9; return } if ((this.t += dt) < LATE) return; this.t = 0
    const { at: v } = walk, side = Math.round(Math.min(230, .34 * walk.house.clientHeight) * Math.min(1.5, devicePixelRatio || 1)), tilt = v.tilt * .4; try { walk.stage.still(this.sheet, side, side, { from: [v.x, v.y, v.z], look: [v.x - Math.sin(v.turn) * Math.cos(tilt), v.y + Math.sin(tilt), v.z - Math.cos(v.turn) * Math.cos(tilt)], lens: 58 }); walk.actor.touch() } catch (e) { console.warn(e.message); this.el.hidden = true }
  }
  end() { this.el.remove() }
}
// #endregion
