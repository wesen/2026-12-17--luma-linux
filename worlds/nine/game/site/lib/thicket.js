// Thickets. What has grown is a long list of rows: a hundred thousand plants, stones and leaves. This file decides which of them are drawn for a camera, and in which of their forms.
// The rows are sorted into square cells of the map once. For a picture, whole cells are left out if they lie behind us or too far away, and only the rows of the others are looked at.
// It works on lists of numbers and makes no objects, so it takes less than a millisecond. It knows nothing about the graphics card: stage.js draws what is chosen here, and a check can count it without a card.
import { fail, kindOf } from './core.js'
import { cast, upTo, FINE, EYE, parcelOf, adopt, isMade } from './cast.js'
import { helpers, help } from './helpers.js'
import { listsOf } from './crowd.js'
import { trunkOf } from './feet.js'

// #region usual
// What is usual for each size: how many triangles its best form may have, how large its cells are, and how far away it still throws a shadow.
export const SIZES = {
  giant: { triangles: 15000, cell: 48, shade: 200 }, tree: { triangles: 5000, cell: 24, shade: 90 }, rock: { triangles: 1100, cell: 24, shade: 60 }, bush: { triangles: 1200, cell: 16, shade: 26 },
  hanging: { triangles: 900, cell: 16, shade: 26 }, herb: { triangles: 560, cell: 12, shade: 12 }, cover: { triangles: 300, cell: 8, shade: 0 },
}
export const ORDER = Object.keys(SIZES)
// How far from a lamp in somebody's hand it still throws a shadow. There it is dark, so the shadow of a leaf counts more than in the sun.
const LAMPED = { giant: 40, tree: 34, rock: 26, bush: 22, hanging: 24, herb: 13, cover: 5 }
// #endregion
export const WIDE = 12                                         // a row on its way to the card: x, y, z, size | three numbers for the way it is turned, how fine it is at most | its number, its region, its tone, its reach
const ALIKE = 40                                               // whoever is smaller than so many pixels in the picture may take the form of another variant of the same plant. Nobody sees the change then
const STEP = 10                                                // a row as it has grown: x, y, z, turn, leanX, leanZ, scale, form, tone, region (biotope.js)
const luck = n => { let h = Math.imul(n ^ 0x5bd1e995, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296 }

// In so many milliseconds something grows out of the ground. It goes a little too far, and comes back.
const GROWS = 640, swell = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2
const numbers = new WeakMap(); let known = 0; const numberOf = form => numbers.get(form) ?? (numbers.set(form, ++known), known)          // the same form is always the same object
// A copy that is turned by an angle and then leans, as three numbers: the axis of the turn, as long as the sine of half of its angle. The fourth number of this quaternion is never below zero, so the card can work it out.
function turned(turn, lx, lz) {
  const ly = Math.sqrt(Math.max(0, 1 - lx * lx - lz * lz)), w = Math.sqrt((1 + ly) / 2) || 1e-6, ax = lz / (2 * w), az = -lx / (2 * w), s = Math.sin(turn / 2), c = Math.cos(turn / 2)          // first the turn around up, then the shortest way from up to the direction in which it leans
  let x = ax * c - az * s, y = w * s, z = az * c + ax * s, q = w * c; if (q < 0) { x = -x; y = -y; z = -z } return [x, y, z]
}

// #region bed
// One layer. Its rows stand in the order of their cells, ready for the card.
class Bed {
  constructor(layer, first, usual) {
    const { rows, forms, name, size = 'herb' } = layer, n = rows.length / STEP, how = SIZES[size] ?? fail('E550', `the layer '${name}' has the size '${size}'`, `There are ${ORDER.join(', ')}.`), side = how.cell, reach = layer.reach ?? 200
    Object.assign(this, { layer, name, size, kind: ORDER.indexOf(size), first, n, side, reach, shade: layer.shadow === false ? 0 : how.shade, on: true, made: new Array(forms.length).fill(null), most: Math.round((layer.triangles ?? how.triangles) * usual.detail) })
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < rows.length; i += STEP) { x0 = Math.min(x0, rows[i]); z0 = Math.min(z0, rows[i + 2]); x1 = Math.max(x1, rows[i]); z1 = Math.max(z1, rows[i + 2]) } x0 = Math.floor(x0 / side) * side; z0 = Math.floor(z0 / side) * side
    const across = Math.max(1, Math.floor((x1 - x0) / side) + 1), down = Math.max(1, Math.floor((z1 - z0) / side) + 1), cellOf = i => Math.floor((rows[i + 2] - z0) / side) * across + Math.floor((rows[i] - x0) / side), many = new Int32Array(n ? across * down + 1 : 1)
    for (let i = 0; i < n; i++) many[cellOf(i * STEP) + 1]++; for (let c = 1; c < many.length; c++) many[c] += many[c - 1]
    const at = many.slice(), order = new Uint32Array(n); for (let i = 0; i < n; i++) order[at[cellOf(i * STEP)]++] = i
    // Cells: from which row to which, and the box around their roots.
    const cells = []; for (let c = 0; c + 1 < many.length; c++) if (many[c + 1] > many[c]) cells.push(c); this.cells = new Float32Array(cells.length * 8)
    const R = this.rows = new Float32Array(n * WIDE), F = this.form = new Uint8Array(n), O = this.order = order
    for (let k = 0; k < n; k++) {
      const i = order[k], q = i * STEP, o = k * WIDE, [a, b, c] = turned(rows[q + 3], rows[q + 4], rows[q + 5]); F[k] = rows[q + 7]
      R[o] = rows[q]; R[o + 1] = rows[q + 1]; R[o + 2] = rows[q + 2]; R[o + 3] = rows[q + 6]; R[o + 4] = a; R[o + 5] = b; R[o + 6] = c; R[o + 7] = 0; R[o + 8] = first + i; R[o + 9] = (layer.region ?? rows[q + 9]) + 64 * this.kind; R[o + 10] = rows[q + 8]
      R[o + 11] = reach >= 150 ? reach : reach * (.5 + .5 * Math.sqrt(luck(layer.begun ? Math.round(R[o] * 64) * 7919 + Math.round(R[o + 2] * 64) : first + i)))          // small things do not end all at the same distance, or one would walk in a circle of them
    }
    cells.forEach((c, k) => { const from = many[c], to = many[c + 1], o = k * 8, B = this.cells; let a = Infinity, b = Infinity, d = Infinity, e = -Infinity, f = -Infinity, g = -Infinity; for (let r = from; r < to; r++) { const q = r * WIDE; a = Math.min(a, R[q]); d = Math.min(d, R[q + 1]); b = Math.min(b, R[q + 2]); e = Math.max(e, R[q]); g = Math.max(g, R[q + 1]); f = Math.max(f, R[q + 2]) } B[o] = (a + e) / 2; B[o + 1] = d; B[o + 2] = (b + f) / 2; B[o + 3] = g; B[o + 4] = Math.hypot(e - a, f - b) / 2; B[o + 5] = from; B[o + 6] = to })
    // How far may its things reach up, to the sides, and below their foot? What a biotope has made has been measured. About all others we know nothing.
    const large = rows.reduce((m, v, q) => q % STEP === 6 && v > m ? v : m, 0), looks = layer.kinds ? layer.looks : null; this.top = looks ? 1 + 1.15 * large * Math.max(...looks.map(l => l.top)) : 30; this.broad = looks ? .5 + 1.15 * large * Math.max(...looks.map(l => Math.max(l.crown, l.foot ?? 0))) : 20; this.under = size === 'hanging' ? 14 : looks ? 1 : 6
    // Variants of one plant look alike from far away, so there they all take the forms of the first of them. kinds: which plant each form belongs to.
    this.kin = layer.kinds ? layer.kinds.map(k => layer.kinds.indexOf(k)) : null
  }
  // The cast of a form. It is made when somebody sees it for the first time.
  thing(k) { const { forms, seeds } = this.layer, thing = forms[k]; return (this.things ??= [])[k] ??= kindOf(thing) === 'shape' && thing.label === 'cast' ? thing : cast(thing, { triangles: this.most, seed: seeds?.[k] ?? 1, ...this.layer.near && { near: this.layer.near } }) }
  cast(k) {
    if (this.made[k]) return this.made[k]; const c = this.thing(k), levels = c.levels
    const m = this.made[k] = { cast: c, levels, size: c.size, high: c.high, low: c.low, wide: c.wide, finest: FINE * levels.near / c.size, far: Float32Array.from(levels, l => l.far), alike: Math.max(c.high - c.low, c.wide) / (FINE * ALIKE) }
    // From now on the rows of this form carry its size. The card multiplies the corners, which lie between -1 and 1, with it.
    for (let r = 0; r < this.n; r++) if (this.form[r] === k) { this.rows[r * WIDE + 3] *= m.size; this.rows[r * WIDE + 7] = m.finest }
    return m
  }
}
// #endregion

// #region order
// One order for the card: a form at one of its levels, and the rows that are drawn with it.
class Order {
  constructor(bed, form, level) { Object.assign(this, { bed, form, level, rows: new Float32Array(16 * WIDE), n: 0, near: Infinity, least: Infinity, news: 0 }) }
  put(from, o, near, far) {
    if (this.n * WIDE === this.rows.length) { const more = new Float32Array(this.rows.length * 2); more.set(this.rows); this.rows = more }
    const to = this.rows, q = this.n++ * WIDE; for (let c = 0; c < WIDE; c++) to[q + c] = from[o + c]; if (near < this.near) this.near = near; if (far < this.least) this.least = far
  }
  get made() { return this.bed.made[this.form].levels[this.level] }
  // Pieces that are gone for everybody in this order do not have to be drawn.
  get corners() { return upTo(this.made.form, this.least) }
}
// #endregion

export class Thicket {
  // detail: 1 is as usual, .5 makes all forms with half of the triangles.
  constructor(grown, { detail = 1 } = {}) {
    if (!Array.isArray(grown?.layers)) fail('E550', 'this is nothing that has grown', "What grows is made by growing(biotope, land), or by .grow() of a place.")
    let first = 0; this.beds = grown.layers.filter(l => l.rows.length && !l.loose).map(l => { const bed = new Bed(l, first, { detail }); first += bed.n; return bed }); this.beds.forEach((b, i) => { b.number = i }); this.count = first; this.grown = grown; this.sent = {}; this.orders = {}; this.sets = new Map(); this.turn = 0
  }

  // #region renewed
  // The same place a moment later, with other plants: a page whose params have been turned (sceneof.js). Most of its rows are where they were, and nothing happens to them. Whoever is new grows out of the ground,
  // and whoever is gone goes back into it. begun: for each row the moment at which it begins to grow, in milliseconds, or to go, if the number is below zero. 0: it has stood there for long.
  // The forms, and the orders in which the card gets them, are those of the old one.
  renewed(grown, { detail = 1 } = {}) {
    const now = performance.now(), calm = this.calm, key = l => [l.name, ...l.forms.map(numberOf)].join(' '), spot = (R, i) => (Math.round(R[i] * 256) + 131072) * 262144 + Math.round(R[i + 2] * 256) + 131072, was = new Map(this.beds.map(b => [key(b.layer), b.layer]))
    const wave = (x, z) => 520 * Math.min(1, Math.hypot(x, z) / 50) + 200 * luck(Math.round(x * 64) * 7919 + Math.round(z * 64)), layers = grown.layers.filter(l => l.rows.length || was.has(key(l))).map(l => {
      const old = was.get(key(l)), n = l.rows.length / STEP, living = old ? old.living ?? old.rows.length / STEP : 0; was.delete(key(l)); const rows = l.rows, begun = new Float64Array(n), there = new Map(); if (old) for (let i = 0; i < living; i++) there.set(spot(old.rows, i * STEP), i)
      for (let i = 0; i < n; i++) { const k = spot(rows, i * STEP), o = there.get(k); if (o === undefined) begun[i] = calm ? 0 : now + wave(rows[i * STEP], rows[i * STEP + 2]); else { begun[i] = old.begun?.[o] ?? 0; there.delete(k) } }
      return gone({ ...l, begun, living: n }, old, there)
    })
    for (const old of was.values()) if (old.forms) { const n = old.living ?? old.rows.length / STEP; if (n && !calm) layers.push(gone({ ...old, rows: new Float32Array(0), begun: new Float64Array(0), living: 0 }, old, new Map(Array.from({ length: n }, (_, i) => [i, i])))) }
    function gone(l, old, there) {
      if (calm || !there.size) return l; const from = l.living, rows = new Float32Array((from + there.size) * STEP), begun = new Float64Array(from + there.size); rows.set(l.rows); begun.set(l.begun); let k = from; for (const i of there.values()) { rows.set(old.rows.subarray(i * STEP, i * STEP + STEP), k * STEP); begun[k++] = -(now + .6 * wave(old.rows[i * STEP], old.rows[i * STEP + 2])) }
      return { ...l, rows, begun }
    }
    const next = new Thicket({ ...grown, layers }, { detail }); next.sets = this.sets; next.orders = this.orders; next.calm = this.calm; next.news = this.news; next.growing = true; next.renews = true; this.gone = true; return next
  }
  // #endregion

  // #region choose
  // Who is drawn? view holds
  //   planes   the six sides of the space that the camera sees, as 24 numbers: a point lies inside if a * x + b * y + c * z + d is not below zero
  //   eye      where the visitor stands. Distances count from here, also for the pictures of the sun and of the mirror
  //   ratio    how much coarser the picture is than the one for which the forms were made: 1 for 800 pixels and a lens of 55 degrees, .5 for twice as many pixels
  //   pass     'eye', 'sun', 'lamp' or 'mirror'. coarse: how much coarser this pass may be. reach: how much of their reach small things get
  //   apart    true: every layer gets orders of its own. Usually, the same plant is one order, whichever layers it stands in
  //   spare    so many meters, and such a share of the distance, beyond the sides, because the camera may turn a little before somebody chooses again
  //   mist     how thick the air is (place.mist). What stands behind much of it may be coarser
  choose(view) { return this.grown.choose ? this.chosen(view) : this.sorted(view) }
  sorted({ planes: Q, eye: [ex, ey, ez], mist = 0, ratio = 1, pass = 'eye', coarse = 1, reach = 1, apart = false, spare = [.8, .04] }) {
    this.turn++; const all = this.orders[pass] ??= [], list = [], now = performance.now(); let triangles = 0, looked = 0; if (pass === 'eye') { this.growing = false; this.last = { reach, ratio, mist } } ratio *= coarse; const [more, share] = spare, r2 = ratio * ratio, U = [0, 4, 8, 12, 16, 20].map(s => Math.abs(Q[s + 1])), W = [0, 4, 8, 12, 16, 20].map(s => Math.hypot(Q[s], Q[s + 2]))          // how far does a side lean up, and how far along the ground?
    for (const o of all) { o.n = 0; o.near = o.least = Infinity }
    for (const bed of this.beds) {
      if (!bed.on || pass === 'sun' && !bed.shade || pass === 'lamp' && bed.layer.shadow === false) continue; const { cells: B, rows: R, form: F, made } = bed, begun = bed.layer.begun, most = (pass === 'sun' ? Math.min(bed.shade, bed.reach) : pass === 'lamp' ? Math.min(LAMPED[bed.size], bed.reach) : bed.reach) * reach, far_ = bed.reach >= 150
      for (let c = 0; c < B.length; c += 8) {
        const cx = B[c], cz = B[c + 2], half = B[c + 4], dx = cx - ex, dz = cz - ez, d = Math.sqrt(dx * dx + dz * dz); if (d - half > most) continue
        // An upright can around the cell, wide and high enough for the largest thing that stands at its edge. Does it reach into the view, or lie in it altogether?
        const low = B[c + 1] - bed.under, tall = (B[c + 3] + bed.top - low) / 2, y = low + tall, wide_ = half + bed.broad + more + share * d; let inside = true, seen = true
        for (let s = 0, k = 0; k < 6; s += 4, k++) { const q = Q[s] * cx + Q[s + 1] * y + Q[s + 2] * cz + Q[s + 3], r = U[k] * tall + W[k] * wide_; if (q < -r) { seen = false; break } if (q < r) inside = false }
        if (!seen) continue
        for (let r = B[c + 5], to = B[c + 6]; r < to; r++) {
          const o = r * WIDE, k = F[r], m = made[k] ?? this.ask(bed, k, Math.hypot(R[o] - ex, R[o + 2] - ez)); if (!m || !m.far.length) continue; const x = R[o], y0 = R[o + 1], z = R[o + 2], ux = x - ex, uz = z - ez, dd = Math.sqrt(ux * ux + uz * uz), scale = R[o + 3] / m.size; looked++
          if (dd > (far_ ? most : Math.min(most, R[o + 11] * reach))) continue
          // An upright can around the plant: does it reach into the view? A ball around a tree would have to be much wider than the tree.
          if (!inside) { const r_ = more + share * dd, half = (m.high - m.low) * .5 * scale, wide = m.wide * scale, my = y0 + (m.high + m.low) * .5 * scale; let hit = true; for (let s = 0, k = 0; k < 6; s += 4, k++) if (Q[s] * x + Q[s + 1] * my + Q[s + 2] * z + Q[s + 3] < -(U[k] * half + W[k] * wide + r_)) { hit = false; break } if (!hit) continue }
          // Which form? The forms were made for an eye that is not higher than EYE above the foot. For any other one, the nearest of its pieces decides.
          const near = ratio * (mist > .01 ? hazeAt(dd, mist) : dd) / scale, a = (ey - y0) / scale, H = m.high, g = H > EYE ? r2 * (H - a) * (H - a) - (H - EYE) * (H - EYE) : 0, up = a > EYE ? r2 * (a - EYE) * (a - EYE) : 0, q = near * near + (g < 0 ? g : 0) * (a > EYE || ratio < 1 ? 1 : 0) + 0 * up, far = q > 0 ? Math.sqrt(q) : 0
          let l = m.far.length - 1; while (l > 0 && m.far[l] > far) l--
          let f = k, one = m; if (near > m.alike && bed.kin && bed.kin[k] !== k) { const first_ = made[bed.kin[k]] ?? this.ask(bed, bed.kin[k], dd); if (first_) { f = bed.kin[k]; one = first_; l = one.far.length - 1; while (l > 0 && one.far[l] > far) l-- } }
          // In a place that is renewed, every row has a moment of its own, at which it begins to grow, or to go.
          let grown_ = 1; if (begun) { const v = begun[bed.order[r]]; if (v) { const age = (now - Math.abs(v)) / GROWS; if (age < 1) { this.growing = true; grown_ = v > 0 ? swell(age) : 1 - swell(age) } else if (v > 0) begun[bed.order[r]] = 0; else grown_ = 0; if (grown_ < .01) continue } }
          const set = apart ? one.own ??= {} : one.sets ??= this.sets.get(one.levels) ?? this.sets.set(one.levels, {}).get(one.levels), at = set[pass] ??= []; let order = at[l]; if (!order) all.push(order = at[l] = new Order(bed, f, l)); order.put(R, o, dd, far); if (grown_ < 1) order.rows[(order.n - 1) * WIDE + 3] *= grown_
          if (m.born) { const age = (now - m.born) / (700 + 90 * (r & 7)); if (age < 1) { order.rows[(order.n - 1) * WIDE + 3] *= Math.max(.02, age * age * (3 - 2 * age)); this.growing = true } else if (age > 2) m.born = 0 }          // whoever has just been made by a helper grows out of the ground
        }
      }
    }
    for (const o of all) if (o.n) list.push(o)
    list.sort((a, b) => a.near - b.near); for (const o of list) { o.length = o.corners; triangles += o.length / 3 * o.n; o.news++ }
    this.sent[pass] = { triangles: Math.round(triangles), orders: list.length, looked, rows: list.reduce((n, o) => n + o.n, 0) }
    return list
  }
  // #endregion

  // A crowd has a chooser of its own (crowd.js). It says which numbers are drawn in which form, and everything else is as usual.
  chosen({ planes: Q, eye: [x, y, z], pass = 'eye' }) {
    const [bed] = this.beds, { forms } = bed.layer, all = this.orders[pass] ??= [], list = [], place = bed.place ??= bed.order.reduce((to, i, k) => { to[i] = k; return to }, new Uint32Array(bed.n)); let triangles = 0
    const sees = ([a, b, c], r = 0) => { for (let s = 0; s < 24; s += 4) if (Q[s] * a + Q[s + 1] * b + Q[s + 2] * c + Q[s + 3] < -r) return false; return true }, lists = listsOf(this.grown.choose({ eye: { x, y, z }, sees }), forms.length, bed.n)
    const first = bed.cast(0).size; lists.forEach((those, k) => { const m = bed.cast(k), o = all[k] ??= new Order(bed, k, 0); o.shown = k; o.n = 0; o.near = Infinity; o.least = 0; for (const i of those ?? []) { const r = place[i] * WIDE; o.put(bed.rows, r, Math.hypot(bed.rows[r] - x, bed.rows[r + 2] - z), 0); const q = (o.n - 1) * WIDE; o.rows[q + 3] *= m.size / first; o.rows[q + 7] = m.finest } if (o.n) { o.length = o.corners; o.news++; triangles += o.length / 3 * o.n; list.push(o) } })
    this.sent[pass] = { triangles: Math.round(triangles), orders: list.length, looked: bed.n, rows: list.reduce((n, o) => n + o.n, 0) }; return list
  }

  // Somebody needs a form that is not there yet. If there are helpers, one of them makes it, and until then nobody of this form is drawn. news is called when it has come.
  // d: how far away the nearest one stands, as far as this picture knows. The helpers make first whatever is nearest, plants and all other things alike (helpers.js).
  ask(bed, k, d = 0) {
    if (!helpers.many || helpers.broken || isMade(bed.thing(k))) return bed.cast(k); const asked = bed.asked ??= [], far = bed.afar ??= [], when = bed.asks ??= []; far[k] = when[k] === this.turn ? Math.min(far[k], d) : d; when[k] = this.turn; if (asked[k]) return null; asked[k] = true; this.waiting = (this.waiting ?? 0) + 1
    help(() => this.gone || isMade(bed.thing(k)) ? null : parcelOf(bed.thing(k)), made => { this.waiting--; if (this.gone) return; if (made) adopt(bed.thing(k), made); bed.cast(k).born = this.calm ? 0 : performance.now(); this.news?.() }, bed.thing(k), true, () => far[k]); return null
  }
  // Everybody whose form will be needed sooner or later, those first that stand nearest to this point. Whoever walks on finds everything there.
  foresee(at) { if (!helpers.many || helpers.broken) return; this.prepare(at, 0, null, true); for (const { bed, k, d } of this.queue.splice(0)) if (!bed.made[k]) { const m = this.ask(bed, k, d); void m } }
  // Make the forms, those first that stand nearest to this point. tell gets the share that is done. It stops after so many milliseconds, and says whether there is more to do.
  prepare([x, z] = [0, 0], ms = Infinity, tell = null, only = false) {
    if (!this.queue) { this.queue = []; for (const bed of this.beds) { const near = new Float32Array(bed.made.length).fill(Infinity); for (let r = 0; r < bed.n; r++) { const o = r * WIDE, d = Math.hypot(bed.rows[o] - x, bed.rows[o + 2] - z); if (d < near[bed.form[r]]) near[bed.form[r]] = d } near.forEach((d, k) => { if (d < Infinity) this.queue.push({ bed, k, d }) }) } this.queue.sort((a, b) => a.d - b.d); this.all = this.queue.length } if (only) return true
    const begun = performance.now(); while (this.queue.length) { const { bed, k } = this.queue.shift(); bed.cast(k); tell?.(1 - this.queue.length / this.all); if (performance.now() - begun > ms) return true }
    return false
  }
  // Everything that true light has to know (trace.js), seen from a point, each with its frame: whatever the drawn picture would show from there, in the same forms, and in all directions, because
  // a visitor may turn around, and because what stands behind him throws its shadow into the picture, too. most: so many things at most. If there are more, those stay that look largest from here.
  near([x, z], most = 24000) {
    const { reach, ratio, mist } = this.last ?? { reach: 1, ratio: 1, mist: 0 }, found = []
    for (const bed of this.beds) {
      if (!bed.on) continue; const { cells: B, rows: R, form: F, made } = bed, end = bed.reach * reach, far_ = bed.reach >= 150
      for (let c = 0; c < B.length; c += 8) {
        if (Math.hypot(B[c] - x, B[c + 2] - z) - B[c + 4] > end) continue
        for (let r = B[c + 5], to = B[c + 6]; r < to; r++) {
          const o = r * WIDE, d = Math.hypot(R[o] - x, R[o + 2] - z); if (d > (far_ ? end : Math.min(end, R[o + 11] * reach))) continue
          let one = made[F[r]] ?? bed.cast(F[r]); if (!one.far.length) continue; const far = ratio * (mist > .01 ? hazeAt(d, mist) : d) * one.size / R[o + 3], formOf = m => { let l = m.far.length - 1; while (l > 0 && m.far[l] > far) l--; return l }; let l = formOf(one)
          if (far > one.alike && bed.kin && bed.kin[F[r]] !== F[r]) { one = made[bed.kin[F[r]]] ?? bed.cast(bed.kin[F[r]]); l = formOf(one) }
          found.push({ R, o, one, l, big: R[o + 3] / (d + 1) })
        }
      }
    }
    if (found.length > most) { found.sort((a, b) => b.big - a.big); found.length = most }
    return found.map(({ R, o, one, l }) => {
      const k = R[o + 3] / one.size, a = R[o + 4], b = R[o + 5], c = R[o + 6], w = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c))
      return { parts: one.cast.parted(l), region: R[o + 9] % 64, number: R[o + 8], m: [k * (1 - 2 * (b * b + c * c)), 2 * k * (a * b + w * c), 2 * k * (a * c - w * b), 0, 2 * k * (a * b - w * c), k * (1 - 2 * (a * a + c * c)), 2 * k * (b * c + w * a), 0, 2 * k * (a * c + w * b), 2 * k * (b * c - w * a), k * (1 - 2 * (a * a + b * b)), 0, R[o], R[o + 1], R[o + 2], 1] }
    })
  }
  // #region aside
  get solid() { return this.beds.some(b => b.layer.solid > .12 || b.layer.solids?.some(r => r > .12)) }
  // Trunks and rocks are solid. Whoever stands at (x, z), and is so wide, is pushed to the side of what stands there. All round feet of the world lie in a table with cells of 4 meters, so only a few of them are asked.
  aside(x, z, room = .3, y = null) {
    const side = 4, key = (i, j) => i * 73856093 ^ j * 19349663
    if (!this.feet) {
      this.feet = new Map(); for (const { layer, n } of this.beds) for (let r = 0; r < n; r++) {
        const q = r * STEP, R = layer.rows, wide = trunkOf(layer, R[q + 7]) * R[q + 6]; if (!(wide > .12)) continue; if (layer.living !== undefined && r >= layer.living) break; const foot = [R[q], R[q + 2], wide, R[q + 1]], a = wide + .6
        for (let j = Math.floor((foot[1] - a) / side); j <= Math.floor((foot[1] + a) / side); j++) for (let i = Math.floor((foot[0] - a) / side); i <= Math.floor((foot[0] + a) / side); i++) { const k = key(i, j); if (!this.feet.has(k)) this.feet.set(k, []); this.feet.get(k).push(foot) }
      }
    }
    for (let turn = 0; turn < 3; turn++) {          // whoever is pushed away from one of them may stand in the next one
      let moved = false; for (const [a, b, wide, high] of this.feet.get(key(Math.floor(x / side), Math.floor(z / side))) ?? []) { if (y !== null && Math.abs(y - high) > 5) continue; const dx = x - a, dz = z - b, d = Math.hypot(dx, dz), least = wide + room; if (d >= least) continue; if (d < 1e-4) { x = a + least; moved = true; continue } x = a + dx / d * least; z = b + dz / d * least; moved = true }
      if (!moved) break
    }
    return [x, z]
  }
  // #endregion
  // Who is this? Every row has a number, and the hidden pictures of the stage know it.
  whose(number) { const bed = this.beds.findLast(b => b.first <= number); if (!bed || number >= bed.first + bed.n) return null; const row = number - bed.first, r = bed.layer.rows.subarray(row * STEP, row * STEP + STEP); return { layer: bed.layer, form: r[7], row, at: [r[0], r[1], r[2]] } }
  // How many of a layer are there?
  bed(name) { return this.beds.find(b => b.name === name) }
}
// How far away something seems to be, if the air in front of it counts as well (planted.js has the same formula for the card).
export const hazeAt = (d, mist) => { if (!(mist > .01 && d > 7)) return d; const a = 1 - Math.exp(-mist * ((d - 7) * .026) ** 1.5); return d * (1 + 1.6 * a * a * a) }
// The six sides of the space that a camera sees, from its two matrices multiplied with each other, column by column.
export function sidesOf(v, out = new Float64Array(24)) { let k = 0; for (const [sign, r] of [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]]) { const a = v[3] + sign * v[r], b = v[7] + sign * v[4 + r], c = v[11] + sign * v[8 + r], d = v[15] + sign * v[12 + r], l = Math.hypot(a, b, c) || 1; out[k++] = a / l; out[k++] = b / l; out[k++] = c / l; out[k++] = d / l } return out }
