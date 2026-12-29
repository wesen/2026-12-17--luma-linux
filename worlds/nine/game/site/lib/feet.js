// How somebody on foot goes over rough land: over steps, down slopes, through water, around trunks, onto low rocks, and with a small jump over what is in the way. The game view uses it (wander.js).
// Also Net, which finds a way to somewhere. Both know nothing about a page or a picture, so checks/feet.mjs can walk through the whole world with them in some seconds. No drawing.
import { floorBelow } from './ways.js'
import { field, stateOf, kindOf } from './core.js'

// All in meters: how high a step may be, how steep the land (so many meters up for every meter), and how deep the water in which one still stands. In deeper water one swims.
// From an edge that is not deeper than EDGE one walks down by oneself, and whoever jumps, jumps down as far as DEEP. A foot is no point: it stands as long as something carries it that is not farther away than HAND.
const STEP = .66, STEEP = 1.25, HIPS = .95, EDGE = 1.15, LOWER = 1.9, BRINK = 2.1, DEEP = 6.5, LEAP = 4.1, FALL = 12.5, WIDE = .32, HAND = .34, TIGHT = .82, TALL = 1.78, CLIMB = 1.35, NOBODY = [], AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]

// Nothing that carries is only a picture. A deck, a step or an edge that is not higher than LIFT above the feet, or above the water for whoever swims, lifts whoever comes against it, in HOIST seconds. And an edge holds whoever walks:
// one has to jump over it, or to run against it (faster than RUN) for half a second. Water is deep for an edge from WET on.
const LIFT = 1.28, HOIST = .5, RUN = 3.4, WET = .6
// So far one can swim away from the last place where one gets out of the water. Behind it a slow current carries everybody back (wayOut).
const NEAR = 12

// #region solids
// How wide is the trunk of a plant for whoever walks into it? A palm lets its fronds hang down to the ground, and nobody bumps into those: a trunk is not much wider at the height of a chest than at its foot.
export const trunkOf = (layer, k) => { const wide = layer.solids?.[k] ?? layer.solid ?? 0, foot = layer.size === 'tree' || layer.size === 'giant' ? layer.looks?.[k]?.foot : 0; return foot > 0 ? Math.min(wide, 1.6 * foot + .15) : wide }
// Trunks and rocks, out of what has grown (biotope.js), in cells of six meters, so that only a few of them are asked. more: others, as [x, z, radius], or with two heights, from where to where. Gives a function of x and z.
export function solids(layers, more = []) {
  const cells = new Map(), put = q => { const a = q.wide + .8; for (let j = Math.floor((q.z - a) / 6); j <= Math.floor((q.z + a) / 6); j++) for (let i = Math.floor((q.x - a) / 6); i <= Math.floor((q.x + a) / 6); i++) { const k = i * 4096 + j; cells.has(k) ? cells.get(k).push(q) : cells.set(k, [q]) } }
  for (const [x, z, wide, y = -1e9, top = 1e12] of more) put({ x, z, wide, y, top, hard: true })          // higher than anybody who is put down from above, and nobody ever gets through
  for (const l of layers) for (let q = 0; q < l.rows.length; q += 10) { const R = l.rows, k = R[q + 6], wide = trunkOf(l, R[q + 7]) * k; if (wide > .12) put({ x: R[q], z: R[q + 2], wide, y: R[q + 1], top: R[q + 1] + (l.looks?.[R[q + 7]]?.top ?? 9) * k }) }
  return (x, z) => cells.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6)) ?? NOBODY
}
// #endregion

export class Feet {
  // holes: where the land is left out, because a cave comes out of it (holes.js): [x, y, z, half of the width, x, y, z, height of the room]. There one stands on the floor of the cave, whatever the land says.
  // roof(x, z, y): how high lies whatever hangs above feet at this height there? null: nothing.
  // leads(x, z, y): does a way go past there, at this height? (waysOver) On a way, a step may be as high as a man, up and down.
  // land: a field, with decks or without (ways.js). level: how high the water stands. near: what solids gives. holds(x, z): can one hold on to something there, and climb?
  // out(x, z): where does somebody who swims there get out of the water, and how far is it? (wayOut) Whoever swims out too far is slowly carried back.
  constructor({ land, height, level = -1e9, near = () => NOBODY, holds = () => false, find = () => undefined, holes = [], roof = null, leads = () => false, out = null }) { Object.assign(this, { land, height, level: level ?? -1e9, near, holds, find, roof, leads, out, holes: holes ?? [], x: 0, z: 0, y: 0, air: false, rise: 0, dip: 0, slip: [0, 0], side: 1, wing: null, low: 0, tried: 0, frees: 0, hangs: false, spot: [0, 0], hoist: null, leans: 0, edge: false, presses: 0, lets: 0 }); this.cut() }
  // A world has hundreds of decks. So the land is kept once for every square of eight meters, with only those decks that reach into it. Decks that move belong to every square.
  cut() {
    if (this.holes.length) { this.gaps = new Map(); for (const q of this.holes) { const r = q[3] + .1; for (let j = Math.floor((Math.min(q[2], q[6]) - r) / 8); j <= Math.floor((Math.max(q[2], q[6]) + r) / 8); j++) for (let i = Math.floor((Math.min(q[0], q[4]) - r) / 8); i <= Math.floor((Math.max(q[0], q[4]) + r) / 8); i++) { const k = i * 4096 + j; this.gaps.has(k) ? this.gaps.get(k).push(q) : this.gaps.set(k, [q]) } } }
    const s = kindOf(this.land) === 'field' ? stateOf(this.land) : null; this.squares = new Map(); if (!s?.decks) return; const lists = new Map()
    // The floor of a cave begins one pace before its mouth. Otherwise the last hand's breadth of the hill would stand in the door.
    const caves = s.decks.filter(d => d.under && typeof d.from?.[0] === 'number'), free = (p, d) => !caves.some(o => o !== d && Math.min(Math.hypot(o.from[0] - p[0], o.from[2] - p[2]), Math.hypot(o.to[0] - p[0], o.to[2] - p[2])) < .7), longer = d => { const l = Math.hypot(d.to[0] - d.from[0], d.to[2] - d.from[2]) || 1, u = d.to.map((v, i) => (v - d.from[i]) / l * 1.3); return { ...d, from: free(d.from, d) ? d.from.map((v, i) => v - u[i]) : d.from, to: free(d.to, d) ? d.to.map((v, i) => v + u[i]) : d.to } }
    // In the same way, a stair or a bridge begins a little before its first board: there the edge of the land has often fallen away already.
    const ends = new Map(), cell = p => `${Math.round(p[0])} ${Math.round(p[2])}`, steps = []; for (const d of s.decks) if (typeof d.from?.[0] === 'number') for (const p of [d.from, d.to]) { const k = cell(p); ends.has(k) ? ends.get(k).push([p, d]) : ends.set(k, [[p, d]]) }
    const alone = (p, d) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const [q, o] of ends.get(`${Math.round(p[0]) + a} ${Math.round(p[2]) + b}`) ?? []) if (o !== d && Math.hypot(q[0] - p[0], q[2] - p[2]) < .8 && Math.abs(q[1] - p[1]) < .8) return false; return true }
    for (const d of s.decks) { if (typeof d.from?.[0] !== 'number' || d.under) continue; const l = Math.hypot(d.to[0] - d.from[0], d.to[2] - d.from[2]) || 1, u = [(d.to[0] - d.from[0]) / l, 0, (d.to[2] - d.from[2]) / l]; for (const [p, way] of [[d.from, -1], [d.to, 1]]) if (alone(p, d)) steps.push({ ...d, from: p, to: p.map((v, i) => v + u[i] * way * .75) }) }
    for (const it of [...s.decks, ...steps]) { const d = it.under && typeof it.from?.[0] === 'number' ? longer(it) : it; const name = d.name ?? (typeof d.from?.[0] !== 'number' && 'moves'); if (name) { (this.loose ??= []).push(d); continue } const r = (d.wide ?? 2) + 1; for (let j = Math.floor((Math.min(d.from[2], d.to[2]) - r) / 8); j <= Math.floor((Math.max(d.from[2], d.to[2]) + r) / 8); j++) for (let i = Math.floor((Math.min(d.from[0], d.to[0]) - r) / 8); i <= Math.floor((Math.max(d.from[0], d.to[0]) + r) / 8); i++) { const k = i * 4096 + j; lists.has(k) ? lists.get(k).push(d) : lists.set(k, [d]) } }
    for (const [k, decks] of lists) this.squares.set(k, field.from({ ...s, decks: [...decks, ...this.loose ?? []] })); this.bare = field.from({ ...s, decks: this.loose ?? [] })
  }
  // The floor in the mouth of a cave, if feet at this height are in one.
  mouth(x, z, feet) { for (const q of this.gaps?.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? NOBODY) { const dx = q[4] - q[0], dz = q[6] - q[2], on = ((x - q[0]) * dx + (z - q[2]) * dz) / (dx * dx + dz * dz || 1), t = Math.min(1, Math.max(0, on)), f = q[1] + Math.min((q[5] - q[1]) * t, (q[5] - q[1]) * Math.min(2, Math.max(-1, on))); if (Math.hypot(x - q[0] - dx * t, z - q[2] - dz * t) < q[3] && feet > f - STEP - .5 && feet < f + q[7]) return f } }
  // The floor right there: the land, whatever lies over it, or a rock that is low enough to stand on.
  point(x, z, feet) {
    const cave = this.mouth(x, z, feet); let { y, deck } = this.built(x, z, feet); if (cave !== undefined) return deck?.under ? Math.max(cave, y) : cave          // behind its mouth the floor may go on upwards
    for (const q of this.near(x, z)) { if (q.top > feet + STEP + .1 || q.top < y) continue; const d = Math.hypot(x - q.x, z - q.z) / (q.wide * 1.12); if (d < 1) y = Math.max(y, q.y + (q.top - q.y) * Math.sqrt(1 - d ** 4)) } return y
  }
  // Is there a floor that somebody has built, a little below? At the corner of a steep stair one goes down more than one step at a time.
  deck(x, z) { return floorBelow(this.squares.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? this.bare ?? this.land, x, z, this.y, this.find).on }
  // What feet at this height find there. Over a gap that is not wider than a foot they stand on its rim.
  ground(x, z, feet = this.y) { const y = this.point(x, z, feet); if (y > feet - STEP) return y; let rim = -Infinity; for (const [a, b] of AROUND) { const q = this.point(x + a * HAND, z + b * HAND, feet); if (q > rim && q > feet - STEP && q < feet + .12) rim = q } return Math.max(y, rim) }
  // How much room is above the feet? Boards, bridges and roofs that hang low: whoever goes below them bends down, and where there is less than half of his height he does not fit.
  room(x = this.x, z = this.z, y = this.y) {
    let least = 9; const land = this.squares.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); for (const d of land ? stateOf(land).decks : NOBODY) { if (d.under || typeof d.from?.[0] !== 'number') continue; const dx = d.to[0] - d.from[0], dz = d.to[2] - d.from[2], l = dx * dx + dz * dz || 1, t = ((x - d.from[0]) * dx + (z - d.from[2]) * dz) / l; if (t < -.05 || t > 1.05 || Math.abs((x - d.from[0]) * dz - (z - d.from[2]) * dx) / Math.sqrt(l) > (d.wide ?? 2) / 2) continue; const high = d.from[1] + (d.to[1] - d.from[1]) * t - .22 - y; if (high > STEP - .2 && high < least) least = high }
    const roof = this.roof?.(x, z, y); return roof == null ? least : Math.min(least, roof - y)
  }
  // The same, but nobody goes under in deep water.
  floor(x, z, feet) { return Math.max(this.ground(x, z, feet), this.level - HIPS) }
  get swims() { return !this.air && this.y < this.level - HIPS + .02 }
  put(x, z, feet = 1e9) { Object.assign(this, { x, z, air: false, rise: 0, dip: 0, slip: [0, 0], wing: null, hangs: false, hoist: null, leans: 0, presses: 0, lets: 0 }); this.y = this.floor(x, z, feet); return this }
  jump() { if (this.hoist) return false; if (this.hangs) { this.hangs = false; this.air = true; this.rise = 1.5; return true } if (this.air || this.level - this.y > .7) return false; this.air = true; this.rise = LEAP; return true }

  // #region go
  // Go on for so many seconds, with the speed that somebody wishes, in meters per second to the east and to the south.
  go(dt, east, south) {
    // Whoever tries for two seconds and does not come away from the spot gets through: for a moment no rock pushes him, and he climbs over what is lower than his chest.
    if (Math.hypot(east, south) < .5 || Math.hypot(this.x - this.spot[0], this.z - this.spot[1]) > .6) { this.tried = 0; this.spot = [this.x, this.z] } else if ((this.tried += dt) > 2) { this.tried = 0; this.frees = 1.2 } this.frees = Math.max(0, this.frees - dt)
    this.dip *= Math.exp(-5.5 * dt); const { slip } = this, bent = this.air ? 0 : Math.min(this.swims ? .5 : TALL - TIGHT, Math.max(0, TALL - Math.min(this.room(), this.room(this.x + Math.sign(east) * .5, this.z + Math.sign(south) * .5)))); this.bends = bent > 0; this.low += (bent - this.low) * (1 - Math.exp(-7 * dt)); if (this.low > .2) { east *= .62; south *= .62 }
    if (this.out && this.swims) { const to = this.out(this.x, this.z); if (to && to[2] > NEAR) { const k = Math.min(1, (to[2] - NEAR) / 6), away = Math.min(0, east * to[0] + south * to[1]) * k; east += to[0] * (3 * k - away); south += to[1] * (3 * k - away) } }          // the water takes away what leads farther out, and carries
    const wish = Math.hypot(east, south); this.lets = Math.max(0, this.lets - dt)
    for (let left = dt; left > 1e-5; left -= .025) {
      const t = Math.min(left, .025); let x = east, z = south; if (this.hoist) { this.hoisted(t); continue } this.edge = false; const from = [this.x, this.z]
      if (this.lifts(t, east, south)) continue
      if (!this.air) {
        const [gx, gz, steep] = this.slope(), fast = Math.hypot(x, z), climb = fast > .01 ? (gx * x + gz * z) / fast : 0, k = Math.min(1, Math.max(.35, 1 - .6 * Math.max(0, this.level - this.y))) / (1 + 1.1 * Math.max(0, climb - .15)); x *= k; z *= k
        if (steep > STEEP && !this.holds(this.x, this.z)) { const g = Math.hypot(gx, gz), pull = 9.8 * (steep - .8 * STEEP) / Math.hypot(1, steep), up = (x * gx + z * gz) / (g * g); if (up > 0) { x -= gx * up; z -= gz * up } slip[0] -= gx / g * pull * t; slip[1] -= gz / g * pull * t }
        const l = Math.hypot(...slip), rub = Math.exp(-(steep > STEEP ? .7 : 6) * t) * (l > 6.5 ? 6.5 / l : 1); slip[0] *= rub; slip[1] *= rub; x += slip[0]; z += slip[1]
      }
      x *= t; z *= t; if (!this.air && (x || z) && this.clings(x, z, t)) continue; if (this.shut(x, z)) { if (!this.air && this.climb(x, z)) continue; [x, z] = this.along(x, z) }
      let [X, Z] = this.aside(this.x + x, this.z + z); if (!this.air && (x || z) && !this.keeps(X, Z, x, z)) { if (this.climb(x, z)) continue; this.edge = true; slip[0] = slip[1] = 0; [X, Z] = this.beside(x, z) }
      const g = this.air ? 0 : this.floor(X, Z), pushed = Math.hypot(X - this.x, Z - this.z) >= Math.hypot(x, z) + .01; if (this.air || Math.abs(g - this.y) < 1 || this.lets || !pushed && !(g < this.y - LOWER && Math.hypot(...slip) < 1.5)) { this.x = X; this.z = Z }
      // Whoever runs straight against an edge, and does not stop, wants to go over it.
      if (this.edge && wish > RUN && Math.hypot(this.x - from[0], this.z - from[1]) < .7 * wish * t) { if ((this.presses += t) > .5) { this.presses = 0; this.lets = .5 } } else this.presses = Math.max(0, this.presses - t)
      this.stand(t)
    }
  }
  // What stands ahead, too high for a step and not higher than a chest: a low deck, a stair from its side, a quay, an edge of the land. Gives the place where one would stand on it. Nobody comes up through boards that he is standing below, and where the land goes up like that all the way, it is a slope and no edge.
  ledge(x, z) {
    const l = Math.hypot(x, z), u = x / l, w = z / l, most = Math.max(this.y, this.level - .3) + LIFT, least = this.y + (this.slope()[2] > STEEP ? .3 : STEP + .5 * this.swims); let under = null
    for (const far of [.4, .62]) {
      const X = this.x + u * far, Z = this.z + w * far, { y: a, deck } = this.built(X, Z, most - .7); if (a <= least || a > most || deck?.under || this.mouth(X, Z, this.y) !== undefined || this.mouth(this.x, this.z, this.y) !== undefined) continue
      if (!deck && Math.max(Math.abs(this.height(X + u * .35, Z + w * .35) - a), Math.abs(this.height(X + w * .3, Z - u * .3) - a), Math.abs(this.height(X - w * .3, Z + u * .3) - a)) > .34) continue
      under ??= this.room(); if (under < a - this.y + .6 || this.room(X, Z, a) < TIGHT + .1) continue; const [p, q] = this.aside(X, Z, a); if (Math.hypot(p - X, q - Z) < .2) return [p, a, q]
    } return null
  }
  // The land and whatever is built over it, without the rocks.
  built(x, z, feet) { return floorBelow(this.squares.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? this.bare ?? this.land, x, z, feet, this.find) }
  // One leans against it for a moment, and then the hands do the rest. Whoever jumps gets hold of it, too.
  lifts(t, east, south) {
    if (Math.hypot(east, south) < .4 || this.hangs || this.air && this.rise > 1) { this.leans = 0; return false } const to = this.ledge(east, south); if (!to) { this.leans = 0; return false }
    if (!this.air && !this.swims && (this.leans += t) < .1) return false; this.haul(to); return true
  }
  haul([x, y, z], long = HOIST) { this.hoist = { from: [this.x, this.y, this.z], to: [x, y, z], t: 0, long }; Object.assign(this, { air: false, rise: 0, leans: 0, presses: 0, lets: 0 }); this.slip[0] = this.slip[1] = 0 }
  // First up, then forward. The eyes sink a little before they rise.
  hoisted(t) {
    const H = this.hoist, soft = v => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q) }; H.t += t; const k = H.t / H.long, up = soft(k / .78), on = soft((k - .3) / .7); this.x = H.from[0] + (H.to[0] - H.from[0]) * on; this.z = H.from[2] + (H.to[2] - H.from[2]) * on; this.y = H.from[1] + (H.to[1] - H.from[1]) * up
    this.dip = Math.max(this.dip, .15 * Math.sin(Math.PI * Math.min(1, k))); if (k >= 1) { this.hoist = null; this.y = this.floor(this.x, this.z, H.to[1] + .1) }
  }
  // Would feet still stand there, or be let down as far as one step? A rim carries only whoever goes over a gap: half a pace farther on there has to be a floor again. And boards over deep water are an edge, however low they lie.
  keeps(X, Z, x, z) {
    if (this.lets || Math.hypot(...this.slip) >= 1.5) return true; const { y, level } = this, fine = a => a >= y - EDGE && !(a < level - WET && y - a > .5 && y > level - .4 && this.boards), a = Math.max(this.point(X, Z, y), level - HIPS); if (fine(a)) return true
    if (a < y - EDGE && a > y - TALL - .3 && this.leads(X, Z, a)) return true; const l = Math.hypot(x, z) || 1; return fine(this.floor(X, Z)) && fine(Math.max(this.point(X + x / l * .5, Z + z / l * .5, y), level - HIPS))
  }
  // Do the feet stand on something that somebody has built, or on its rim?
  get boards() { const { x, z, y } = this, q = this.built(x, z, y); return !!q.deck && !q.deck.under || q.y < y - .3 }
  // An edge: go along it, or stop.
  beside(x, z) {
    for (const turn of [.35, -.35, .75, -.75, 1.15, -1.15, 1.45, -1.45]) { const v = turn * this.side, c = Math.cos(v), d = Math.sin(v), p = (x * c - z * d) * c, q = (x * d + z * c) * c; if (this.shut(p, q)) continue; const [X, Z] = this.aside(this.x + p, this.z + q); if (this.keeps(X, Z, p, q)) { if (turn < 0) this.side = -this.side; return [X, Z] } } return [this.x, this.z]
  }
  // The slope under the feet, to the east and to the south, and how steep the land is there. Both sides have to be steep, the one that goes up and the one that goes down: at the foot of a wall and on the rim of a ledge one stands. On boards, on rocks and in the mouth of a cave one stands, too.
  slope() {
    const { x, z, y, height: h } = this; if (Math.abs(h(x, z) - y) > .12 || this.mouth(x, z, y) !== undefined) return [0, 0, 0]
    const gx = (h(x + .4, z) - h(x - .4, z)) / .8, gz = (h(x, z + .4) - h(x, z - .4)) / .8, g = Math.hypot(gx, gz); if (g < STEEP * .8) return [gx, gz, g]; if (this.built(x, z, y).deck) return [0, 0, 0]
    const a = gx / g * .45, b = gz / g * .45; return [gx, gz, Math.max(0, Math.min(h(x + a, z + b) - y, y - h(x - a, z - b)) / .45)]
  }
  // Can one not go there? Some inches ahead no step may be too high, a pace ahead no wall may rise, and before a deep edge one stops. Whoever slides is not stopped any more, and whoever swims pulls himself out.
  shut(x, z) {
    const l = Math.hypot(x, z); if (l < 1e-7) return false; const { y, swims } = this, u = x / l, w = z / l, a = this.floor(this.x + u * .33, this.z + w * .33)
    if (this.air) return a > y + .35 || a < y - DEEP - 1
    if (this.low > .1 || this.bends) { const r = this.room(this.x + u * .4, this.z + w * .4, Math.max(a, y)); if (r < (swims ? 1.45 : TIGHT) && r < this.room() - .02) return true } if (this.lets) return a > y + STEP || a < y - DEEP
    if (a < y - EDGE && a > y - TALL - .3 && this.leads(this.x + u * .33, this.z + w * .33, a)) return false
    if (this.frees && a < y + 1.3 && a > y - EDGE) return false
    if (a > y + STEP + .5 * swims && !this.holds(this.x + u * .33, this.z + w * .33)) return true
    const b = this.floor(this.x + u * .95, this.z + w * .95, Math.max(a, y)); if (a > y + .1 && b > y + STEEP * .95 + .15 && !this.holds(this.x + u * .6, this.z + w * .6)) return true
    if (Math.hypot(...this.slip) >= 1.5) return false; const deep = a < y - EDGE ? a < y - LOWER || !this.deck(this.x + u * .5, this.z + w * .5) : b < y - BRINK && a < y - .1; if (deep) this.edge = true; return deep
  }
  // Where something climbs on a wall, a visitor can do the same: slowly up as long as he pushes against it, and down again if he backs off. A jump lets go. holds(x, z) says where that is.
  clings(x, z, t) {
    const l = Math.hypot(x, z), X = this.x + x / l * .45, Z = this.z + z / l * .45, a = this.point(X, Z, this.y + 1.2); if (a > this.y + STEP && this.holds(X, Z)) { this.hangs = true; this.slip[0] = this.slip[1] = 0; this.y = Math.min(a, this.y + CLIMB * t); return this.y < a - STEP }
    if (!this.hangs) return false; if (a < this.y - 1) { this.y -= 1.3 * CLIMB * t; const f = this.floor(this.x, this.z); if (this.y <= f + .05) { this.y = f; this.hangs = false } return true } return false
  }
  // Hands help on a way: whoever stands below its next board, not deeper than a man is tall, pulls himself up. Far from every way nothing like that happens.
  climb(x, z) {
    const l = Math.hypot(x, z); if (l < 1e-7) return false
    for (const far of [.35, .7]) { const X = this.x + x / l * far, Z = this.z + z / l * far; for (const high of [.8, 1.6]) { const a = this.ground(X, Z, this.y + high); if (a > this.y + .3 && a < this.y + TALL + .4 && this.leads(X, Z, a)) { this.haul([X, a, Z], .3 + .2 * (a - this.y)); return true } } } return false
  }
  // Something is in the way: go along it. If the land says in which direction it falls, that is known at once, and otherwise one feels for it to both sides.
  along(x, z) {
    const l = Math.hypot(x, z), X = this.x + x / l * .33, Z = this.z + z / l * .33, a = (this.ground(X + .3, Z) - this.ground(X - .3, Z)) / .6, b = (this.ground(X, Z + .3) - this.ground(X, Z - .3)) / .6, s = a * a + b * b
    if (s > .04) { const into = (x * a + z * b) / s, p = x - a * into, q = z - b * into; if (Math.hypot(p, q) > .2 * l && !this.shut(p, q)) return [p, q] }
    for (const turn of [.5, -.5, 1, -1, 1.45, -1.45]) { const v = turn * this.side, c = Math.cos(v), d = Math.sin(v), p = (x * c - z * d) * c, q = (x * d + z * c) * c; if (!this.shut(p, q)) { if (turn < 0) this.side = -this.side; return [p, q] } }
    this.slip[0] = this.slip[1] = 0; return [0, 0]
  }
  // #region soar
  // Under a large leaf. turn and tilt: where one looks. air(x, y, z): the wind there in meters per second, to the east, upwards and to the south. Looking down makes one faster, looking up slower and higher, and whoever gets too slow sinks until he is fast again.
  // Gives true as long as one flies. Then speed says how fast one was, to the east and to the south.
  soar(dt, turn, tilt, air) {
    const W = this.wing ??= { fast: Math.max(4.4, this.fast ?? 0), path: Math.min(.55, Math.max(-.7, Math.atan2(this.rise, 4.4))), turn, lean: 0 }
    for (let left = dt; left > 1e-5; left -= .02) {
      const t = Math.min(left, .02), held = Math.min(1, Math.max(0, (W.fast - 2.6) / 1.8)), want = held * Math.min(.5, Math.max(-1.05, tilt * .95 - .2)) - (1 - held) * .8; W.path += (want - W.path) * (1 - Math.exp(-2.6 * t)); W.fast = Math.max(1.5, W.fast + (-5.4 * Math.sin(W.path) - .0225 * W.fast * W.fast) * t)
      let off = (turn - W.turn) % (2 * Math.PI); if (off > Math.PI) off -= 2 * Math.PI; if (off < -Math.PI) off += 2 * Math.PI; W.lean = off; W.turn += off * (1 - Math.exp(-2.1 * t)); const [wx, wy, wz] = air(this.x, this.y, this.z), flat = W.fast * Math.cos(W.path), east = Math.sin(W.turn) * flat + wx, south = Math.cos(W.turn) * flat + wz, up = Math.sin(W.path) * W.fast + wy
      const l = Math.hypot(east, south) || 1, X = this.x + east / l * .7, Z = this.z + south / l * .7, a = this.ground(X, Z, this.y + .3), inside = (x, z) => this.height(x, z) > this.y + .4
      // A wall stops him, and so does the skin of a hill: into its rooms, and out of them, one comes only through a mouth.
      if (a > this.y + 1.25 || inside(this.x, this.z) !== inside(X, Z) && this.mouth(X, Z, this.y) === undefined && this.mouth(this.x, this.z, this.y) === undefined) { W.fast = Math.max(1.6, W.fast * .82); W.turn += (this.side || 1) * 2.4 * t; this.y -= .8 * t } else { [this.x, this.z] = this.aside(this.x + east * t, this.z + south * t); if (a > this.y + .3) this.y = a + .02 }
      this.y = Math.min(150, this.y + up * t); this.rise = up; this.speed = [east, south]; const f = this.floor(this.x, this.z, this.y + .2); if (this.y <= f && up > .4 && W.path > .1) this.y = f + .02; else if (this.y <= f) { this.y = f; this.air = false; this.rise = 0; this.wing = null; this.dip = Math.min(.3, .06 + Math.abs(up) * .035); this.slip[0] = this.slip[1] = 0; return false }
    } return true
  }
  // Let go of the leaf, and fall on.
  fold() { this.wing = null }
  // #endregion
  // Around trunks, and around rocks that are too high to step on them.
  aside(x, z, y = this.y) {
    let way; for (let turn = 0; turn < 3; turn++) { let moved = false; for (const q of this.near(x, z)) { if (this.frees && !q.hard || q.top < y + STEP + .1 || q.y > y + 2.2) continue; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), want = q.wide + WIDE; if (d >= want || d < 1e-5) continue; way ??= this.leads(x, z, y); if (way && !q.stands && Math.hypot(way[0] - q.x, way[2] - q.z) < want + .1) continue;          // a way goes through there, so there is room, for example around a mast that leans
      x = q.x + dx / d * want; z = q.z + dz / d * want; moved = true } if (!moved) break } return [x, z]
  }
  // Stand, or fall and land.
  stand(t) {
    if (this.hangs) { const f = this.floor(this.x, this.z); this.y = Math.max(f, this.y); if (this.y < f + .12 || !this.holds(this.x, this.z)) this.hangs = false; else return }
    if (!this.air) { const f = this.floor(this.x, this.z); if (f >= this.y - STEP) this.y = f; else if (f >= this.y - EDGE - .05 && !this.lets) this.y -= 6 * t; else { this.air = true; this.rise = 0 } return }          // from a low edge one steps down, and does not fly over the next one
    this.rise -= FALL * t; this.y += this.rise * t; const f = this.floor(this.x, this.z, this.y - (this.rise > 0 ? STEP : 0)); if (this.y > f) return
    this.dip = Math.min(.42, -this.rise * .055); this.y = f; this.air = false; this.rise = 0; this.slip[0] = this.slip[1] = 0
  }
  // #endregion
}

// ---------------------------------------------------------------- the way to somewhere

// Where can one hold on? Where a layer of plants or of rocks sits on steep places or hangs over an edge, and is strong enough: climbers, creepers, curtains, steps and ledges. And where somebody has put rungs or a ladder. One sees where that is.
export function handholds(world, { far = 1.5, who = /climber|creeper|curtain|step|ledge|root|hosevine|rungs|ladder/ } = {}) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 3) * 4096 + Math.floor(z / 3); for (const l of world.grown?.layers ?? []) { if (!who.test(l.name) || !/^(Sits on steep|Hangs over|One can climb)/.test(l.why ?? '')) continue; for (let i = 0; i < l.rows.length; i += 10) { const k = key(l.rows[i], l.rows[i + 2]), p = [l.rows[i], l.rows[i + 2]]; cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]) } }
  return (x, z) => { for (let b = -3; b <= 3; b += 3) for (let a = -3; a <= 3; a += 3) for (const p of cells.get(key(x + a, z + b)) ?? NOBODY) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < far * far) return true; return false }
}
// #region wayout
// Out of the water: to a bank that is no wall, onto boards that lie low, or up rungs. Gives a function of x and z: [direction to the east, direction to the south, how many meters], or null where nobody swims. The whole water is looked at once, in squares of two meters, when somebody swims for the first time.
export function wayOut(world, height, { level = 0, cell = 2 } = {}) {
  let made = null; const R = world.reach, n = Math.ceil(2 * R / cell), of = (x, z) => { const i = Math.floor((x + R) / cell), j = Math.floor((z + R) / cell); return i < 1 || j < 1 || i > n - 2 || j > n - 2 ? -1 : j * n + i }, at = q => [(q % n + .5) * cell - R, (Math.floor(q / n) + .5) * cell - R]
  const make = () => {
    const wet = new Uint8Array(n * n), low = new Uint8Array(n * n), far = new Float32Array(n * n).fill(Infinity), to = new Int32Array(n * n).fill(-1), queue = [], put = q => { if (q >= 0 && wet[q] && far[q]) { far[q] = 0; queue.push(q) } }
    for (let q = 0; q < n * n; q++) { const y = height(...at(q)) - level; wet[q] = y < -HIPS + .1 ? 1 : 0; low[q] = !wet[q] && y < LIFT - .3 ? 1 : 0 } const SIDES = [1, -1, n, -n]; for (let q = n; q < n * n - n; q++) if (wet[q] && SIDES.some(d => low[q + d])) put(q)
    for (const d of (kindOf(world.land) === 'field' ? stateOf(world.land).decks : null) ?? []) { if (d.under || typeof d.from?.[0] !== 'number') continue; const dx = d.to[0] - d.from[0], dz = d.to[2] - d.from[2], l = Math.hypot(dx, dz) || 1, m = Math.max(1, Math.round(l / cell)); for (let k = 0; k <= m; k++) { const t = k / m, y = d.from[1] + (d.to[1] - d.from[1]) * t - level; if (y > -.4 && y < LIFT - .35) for (const s of [-1, 0, 1]) { const w = s * (d.wide / 2 + .6); put(of(d.from[0] + dx * t + w * dz / l, d.from[2] + dz * t - w * dx / l)) } } }
    for (const l of world.grown?.layers ?? []) if (/rungs|ladder/.test(l.name) && /^One can climb/.test(l.why ?? '')) for (let i = 0; i < l.rows.length; i += 10) for (const a of [-1, 1]) for (const b of [-1, 1]) put(of(l.rows[i] + a, l.rows[i + 2] + b))
    for (let k = 0; k < queue.length; k++) { const q = queue[k]; for (const [d, s] of [[1, 1], [-1, 1], [n, 1], [-n, 1], [n + 1, 1.414], [n - 1, 1.414], [-n + 1, 1.414], [-n - 1, 1.414]]) { const p = q + d; if (p < 0 || p >= n * n || !wet[p]) continue; const f = far[q] + s * cell; if (f < far[p] - .01) { far[p] = f; to[p] = q; queue.push(p) } } }
    return { far, to }
  }
  return (x, z) => { made ??= make(); const q = of(x, z); if (q < 0 || !Number.isFinite(made.far[q]) || !made.far[q]) return null; let p = q; for (let k = 0; k < 4 && made.to[p] >= 0; k++) p = made.to[p]; const [a, b] = at(p), l = Math.hypot(a - x, b - z) || 1; return [(a - x) / l, (b - z) / l, made.far[q]] }
}
// #endregion
// Does one of the ways go past a place, at a height? Gives a point of it, or false. For the steps that somebody has to take who follows it.
export function waysOver(world) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2); for (const { points } of world.ways ?? []) for (const p of points) { const k = key(p[0], p[2]); cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]) }
  return (x, z, y) => { for (let b = -2; b <= 2; b += 2) for (let a = -2; a <= 2; a += 2) for (const p of cells.get(key(x + a, z + b)) ?? NOBODY) if (Math.abs(p[1] - y) < .85 && Math.hypot(p[0] - x, p[2] - z) < .95) return p; return false }
}
// #region net
// A net over the whole world for whoever looks for a way (chapter 3): a square every three meters with the height of the land, and beside it the points of all ways with their own heights, because a bridge is not where the land is.
// Two of them are joined where one can step from one to the other. Steep land costs more, water costs much more, and a way costs half.
export class Net {
  // near: what solids gives. The lights go around trunks and rocks, as feet do.
  constructor(world, height, near = () => NOBODY, cell = 3) {
    const n = Math.ceil(2 * world.reach / cell), nodes = this.nodes = [], at = this.at = new Map(), level = world.level ?? 0; Object.assign(this, { R: world.reach, cell, n, height, level, near, high: new Float32Array(n * n).fill(NaN), rims: new Float32Array(n * n).fill(NaN) })
    for (const { points, how } of world.ways ?? []) { let before = null; for (let i = 0; i < points.length; i += i + 2 < points.length && (how?.[i] ?? 'path') === 'path' && how?.[i + 1] === how?.[i] ? 2 : 1) { const [x, y, z] = points[i], me = { x, y, z, to: [], k: n * n + nodes.length, rides: how?.[i] === 'ride', of: points, i, land: Math.abs(height(x, z) - y) < .75 }; if (before) { before.to.push(me); me.to.push(before) } before = me; nodes.push(me); const c = this.cellOf(x, z); at.has(c) ? at.get(c).push(me) : at.set(c, [me]) } }
    // Where two ways cross, one can go over from one to the other, but not across the corner of a stair. And only where a way lies on the land one can leave it.
    for (const q of nodes) for (const o of this.around(q.x, q.z)) if (o.k > q.k && (o.of !== q.of || Math.abs(o.i - q.i) > 14) && !q.to.includes(o) && Math.hypot(o.x - q.x, o.z - q.z) < 2.4 && Math.abs(o.y - q.y) < .8) { q.to.push(o); o.to.push(q) }
  }
  cellOf(x, z) { const { n, R, cell } = this, clip = v => Math.min(n - 1, Math.max(0, Math.floor((v + R) / cell))); return clip(z) * n + clip(x) }
  around(x, z, reach = 1) { const out = [], c = this.cellOf(x, z), { n, at } = this; for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) { const l = at.get(c + b * n + a); if (l) out.push(...l) } return out }
  spot(k) { const { n, R, cell, nodes, high, height } = this; if (k >= n * n) { const q = nodes[k - n * n]; return [q.x, q.y, q.z] } const x = (k % n + .5) * cell - R, z = (Math.floor(k / n) + .5) * cell - R; if (Number.isNaN(high[k])) high[k] = height(x, z); return [x, high[k], z] }
  // How bad is it to go past there? From 0 to 1: how much of the land falls away right beside this square. Whoever follows the lights does not set his feet exactly where they were, so they keep away from every rim. And 3 more where the land is so steep to any side that he would slide.
  rim(k) {
    const { rims, height: h } = this; if (!Number.isNaN(rims[k])) return rims[k]; const [x, y, z] = this.spot(k), g = Math.hypot(h(x + .6, z) - h(x - .6, z), h(x, z + .6) - h(x, z - .6)) / 1.2
    return rims[k] = AROUND.reduce((sum, [a, b]) => sum + (h(x + 1.7 * a, z + 1.7 * b) < y - 2.2 ? .125 : 0), 0) + 3 * Math.min(1, Math.max(0, (g - .9) / .3))
  }
  // The way from one place to another, as points [x, y, z]. near: how near one has to come, in meters, and high: how much higher or lower the end may be. null: there is none.
  way([x, y, z], goal, { near = 4, high = 6 } = {}) {
    const { n, cell, level, nodes, height } = this, N = n * n, cost = new Map(), back = new Map(), done = new Set(), heap = [], [gx, gy, gz] = goal, guess = p => .45 * Math.max(0, Math.hypot(p[0] - gx, p[2] - gz) - near)
    const push = q => { heap.push(q); for (let i = heap.length - 1; i;) { const p = (i - 1) >> 1; if (heap[i][0] >= heap[p][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p } }
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m } } return top }
    const try_ = (k, to, price) => { const c = cost.get(k) + price; if (!done.has(to) && c < (cost.get(to) ?? Infinity)) { cost.set(to, c); back.set(to, k); push([c + guess(this.spot(to)), to]) } }
    // What it costs to go over the land. Between two points of the net there can be a wall or a ravine, so wherever the slope says nothing about it, the land is looked at every 35 centimeters. A step of half a meter is one that nobody takes.
    const wall = (a, b, far) => { const n = Math.ceil(far / .35); let y = a[1]; for (let i = 1; i <= n; i++) { const t = i / n, q = i === n ? b[1] : height(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t); if (Math.abs(q - y) > 1.2 * far / n + .1) return true; y = q } return false }
    // Does something stand between them? A slice of a piano is only as thick as a hand, and still nobody walks through it.
    const stands = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, hits = q => { if (q.top < Math.max(a[1], b[1]) + STEP || q.y > Math.max(a[1], b[1]) + 2) return false; const t = Math.min(1, Math.max(0, ((q.x - a[0]) * dx + (q.z - a[2]) * dz) / l2)); return Math.hypot(q.x - a[0] - dx * t, q.z - a[2] - dz * t) < q.wide + WIDE }, at = this.near(b[0], b[2]), from = this.near(a[0], a[2]); return at.some(hits) || from !== at && from.some(hits) }
    const over = (a, b) => { const far = Math.hypot(a[0] - b[0], a[2] - b[2]) || .1, deep = Math.max(0, level - b[1]); let slope = Math.abs(a[1] - b[1]) / far; if (slope < 1.15 && wall(a, b, far)) slope = 1.5; return far * (1 + 5 * slope * slope + (slope > 1.15 ? 200 : 0) + 30 * Math.max(0, deep - .3) + 6 * this.rim(this.cellOf(b[0], b[2]))) + (stands(a, b) ? 25 : 0) }
    // One begins at the nearest point of a way, if one stands on it, and otherwise on the land.
    let start = this.cellOf(x, z), least = 3; for (const q of this.around(x, z)) { const d = Math.hypot(q.x - x, q.z - z) + 2 * Math.abs(q.y - y); if (d < least) { least = d; start = q.k } } cost.set(start, 0); push([0, start]); let end = null
    while (heap.length) {
      const [, k] = pop(); if (done.has(k)) continue; done.add(k); const p = this.spot(k); if (Math.hypot(p[0] - gx, p[2] - gz) < near && Math.abs(p[1] - gy) < high) { end = k; break }
      if (k >= N) { const q = nodes[k - N]; for (const o of q.to) try_(k, o.k, Math.hypot(o.x - q.x, o.z - q.z) * (q.rides && o.rides ? 1.6 : .45) + .1 * Math.abs(o.y - q.y)); if (q.land) { const c = this.cellOf(q.x, q.z), s = this.spot(c); if (Math.abs(s[1] - q.y) < 1.1) try_(k, c, over(p, s) + 1) } continue }
      const i = k % n, j = (k - i) / n; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= n || j + b >= n) continue; const to = (j + b) * n + i + a; try_(k, to, over(p, this.spot(to))) }
      for (const q of this.at.get(k) ?? []) if (q.land && Math.abs(q.y - p[1]) < 1.1) try_(k, q.k, over(p, [q.x, q.y, q.z]) + 1)
    }
    if (end === null) return null; const list = [], free = []; for (let k = end; k !== undefined; k = back.get(k)) { list.unshift(this.spot(k)); free.unshift(k < N) } list[0] = [x, y, z]; if (list.length === 1) list.push([gx, gy, gz])
    // Over land the corners of the net go, except where there is a wall behind the corner. On a stair they stay.
    const clear = (a, b) => !wall(a, b, Math.hypot(a[0] - b[0], a[2] - b[2]) || .1) && !stands(a, b); for (let pass = 0; pass < 2; pass++) for (let i = 1; i < list.length - 1; i++) if (free[i]) { const [a, m, b] = list.slice(i - 1, i + 2), x = (a[0] + 2 * m[0] + b[0]) / 4, z = (a[2] + 2 * m[2] + b[2]) / 4, q = [x, height(x, z), z]; if (clear(a, q) && clear(q, b)) list[i] = q }
    return list.map(p => p[1] < level - .9 ? [p[0], level - .9, p[2]] : p)          // whoever cannot stand there any more swims, and the lights fly above the water and not along the bottom
  }
}
// #endregion
