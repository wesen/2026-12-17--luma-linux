// Somebody who goes ahead. He knows every way that one can see, and at every fork he takes the branch that has been walked least, so nobody is led along the same round twice. He stops where something can be seen,
// goes to the end of a way that ends somewhere, and comes back from there. A way that is hidden he shows only to those who have found it. Boats and baskets on ropes he takes, too. No drawing.
const PACE = { path: 1.9, stair: 1.25, boards: 1.6, bridge: 1.7, tunnel: 1.6, pipe: 1.6, stones: 1.2, cave: 1.4, log: 1.1, ride: 5 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
const nearestOn = (points, [x, y, z], high = 1) => { let best = 0, least = Infinity; for (let i = 0; i < points.length; i++) { const p = points[i], d = Math.hypot(p[0] - x, p[2] - z) + high * Math.abs(p[1] - y); if (d < least) { least = d; best = i } } return { i: best, far: least } }

// #region guide
export class Guide {
  // been: which ways have been walked (been.js). speed: 1 is somebody who has time. chance: numbers from 0 to 1.
  constructor(world, been, { speed = 1, chance = Math.random } = {}) {
    Object.assign(this, { world, been, speed, chance, way: null, i: 0, dir: 1, stays: 0, look: null, gone: 0, since: 0, last: null, lately: [], aside: [0, 0, 0] }); this.by = new Map(world.ways.map(w => [w.key, w])); this.marks = new Map(world.ways.map(w => [w.key, []])); const ends = w => [w.points[0], w.points.at(-1)]
    // On every way: where it can be left, and where something can be seen from it.
    for (const f of world.forks ?? []) for (const key of new Set([f.on, ...f.branches.map(b => b.way)])) { const w = this.by.get(key); if (!w) continue; const q = nearestOn(w.points, f.at); if (q.far < 5) this.marks.get(key).push({ i: q.i, fork: f }) }
    // Where a trail or a hidden way touches another one, one can go over as well, although no sign says so.
    for (const w of world.ways) { if (w.kind !== 'trail' && w.kind !== 'hidden') continue; for (const end of ends(w)) { let best = null; for (const o of world.ways) { if (o === w || o.kind === 'ride') continue; const q = nearestOn(o.points, end); if (q.far < 5 && (!best || q.far < best.far)) best = { ...q, o } } if (!best) continue; const fork = { key: `${w.key} ${end === w.points[0] ? 'start' : 'end'}`, at: end, on: best.o.key, branches: [{ way: w.key, says: w.clue }] }; this.marks.get(best.o.key).push({ i: best.i, fork }); this.marks.get(w.key).push({ i: end === w.points[0] ? 0 : w.points.length - 1, fork }) } }
    for (const v of world.vistas ?? []) { const w = this.by.get(v.way ?? 'ring'); if (!w) continue; const q = nearestOn(w.points, [v.from[0], v.from[1] - 1.6, v.from[2]]); if (q.far < 4) this.marks.get(w.key).push({ i: q.i, view: v }) }
    // Small places: one stops where they can be seen, and says nothing about them.
    for (const f of world.finds ?? []) for (const [spot, stays] of [[f.seen, 3.2], [f.front, 6.5]]) { if (!spot) continue; for (const w of world.ways) { if (w.kind === 'ride') continue; let best = -1, least = spot === f.front ? 4.5 : 2; w.points.forEach((p, i) => { const d = Math.hypot(p[0] - spot[0], p[2] - spot[1]); if (d < least) { least = d; best = i } }); if (best >= 0) this.marks.get(w.key).push({ i: best, find: f, stays }) } }
    this.ends = new Map(world.ways.map(w => [w.key, ends(w)])); this.seen = new Map()
  }
  // Begin where somebody stands: on the nearest way that he can see. Gives how far away that is.
  begin(at) { let best = null; for (const w of this.world.ways) { if (w.kind === 'ride' || !this.may(w)) continue; const q = nearestOn(w.points, at, 1.5); if (!best || q.far < best.far) best = { ...q, w } } Object.assign(this, { way: best.w, i: best.i, dir: this.better(best.w, best.i), stays: 0, look: null, last: null, since: 40, only: false, aside: [0, 0, 0] }); return best.far }
  // Get onto a raft, or into a basket: along this way from one end to the other, and then it is over. A raft is slower.
  ride(way, from) { Object.assign(this, { way, calm: way.points.every(p => p[1] < 1) ? .3 : 1, i: from ? way.points.length - 1 : 0, dir: from ? -1 : 1, only: true, stays: 0, look: null, over: false, aside: [0, 0, 0] }) }
  may(w) { return w.kind === 'trodden' || w.kind === 'ride' || w.kind === 'trail' || this.been.knows(w.key) }
  // How often has the guide come by here, and has the visitor been there without him? The less, the better.
  worn(w, i = null, dir = 1) { const e = this.been.ways.get(w.key); if (!e) return 0; if (i === null || w.points.length < 260) return this.been.share(w.key) + 1.6 * e.led; let n = 0; for (let k = 1; k <= 14; k++) n += e.done[clamp(Math.floor(i / 8) + k * dir, 0, e.n - 1)]; return n / 14 + (this.seen.get(`${w.key} ${Math.floor(i / 100)} ${dir}`) ?? 0) }
  better(w, i) { const last = w.points.length - 1; if (i < 8) return 1; if (i > last - 8) return w.ring ? 1 : -1; return this.worn(w, i, 1) <= this.worn(w, i, -1) + (w.ring ? .5 : 0) ? 1 : -1 }
  get at() { const P = this.way.points, k = Math.floor(clamp(this.i, 0, P.length - 1)), n = Math.min(P.length - 1, k + 1), t = this.i - k; return [0, 1, 2].map(q => P[k][q] + (P[n][q] - P[k][q]) * t) }
  // Where the way will be after so many meters.
  ahead(far) { const P = this.way.points; let i = this.i, left = far, here = this.at; while (left > 0) { const n = i + this.dir; if (n < 0 || n > P.length - 1) { if (!this.way.ring) break; i = n < 0 ? P.length - 1 : 0; here = P[Math.round(i)]; continue } const q = P[Math.round(n)], d = flat(q, here); left -= d; here = q; i = n } return here }

  // So many seconds later. Gives { at: [x, y, z], ahead: a point to look towards, look: something to look at or null, says: what the fork that was just decided promises, rides }.
  step(dt, slow = 1) {
    let says = null; const P = this.way.points, last = P.length - 1; if (this.stays > 0) { this.stays -= dt; if (this.stays <= 0) this.look = null; return this.tell(null) }
    const how = this.way.how[Math.round(clamp(this.i, 0, last))] ?? 'path'; let left = dt * (PACE[how] ?? 1.8) * this.speed * slow * (this.only ? this.calm ?? 1 : 1); this.since += left; this.gone += left; const from = this.i; { const l = Math.hypot(...this.aside), k = l > 1e-3 ? Math.max(0, 1 - 1.2 * dt / l) : 0; this.aside = this.aside.map(v => v * k) }          // from one way over to the next one he walks, too
    while (left > 1e-4) { const k = this.dir > 0 ? Math.min(last, Math.floor(this.i + 1e-6) + 1) : Math.max(0, Math.ceil(this.i - 1e-6) - 1); if (Math.abs(k - this.i) < 1e-6) break; const d = Math.max(.02, flat(this.at, P[k])), part = Math.min(1, left / d); this.i += (k - this.i) * part; left -= d * part }
    const ends = this.dir > 0 ? this.i >= last - 1e-3 : this.i <= 1e-3
    // What lies at this piece of the way? Something to see first, and then the fork.
    for (const m of this.marks.get(this.way.key)) {
      if (m === this.last || !(this.dir > 0 ? m.i > from - 1e-6 && m.i <= this.i + (ends ? 1 : 0) : m.i < from + 1e-6 && m.i >= this.i - (ends ? 1 : 0))) continue
      if (m.view && !this.only) { if (this.gone - (this.seen.get(m.view.key) ?? -1e9) < 600) continue; this.seen.set(m.view.key, this.gone); this.last = m; this.stays = 7.5; this.look = m.view.look; return { ...this.tell(null), view: m.view } }
      if (m.find && !this.only) { const { key, at: [x, z] } = m.find; if (this.gone - (this.seen.get(key + m.stays) ?? -1e9) < 500) continue; this.seen.set(key + m.stays, this.gone); this.last = m; this.stays = m.stays; this.look = [x, null, z]; return this.tell(null) }
      if (m.fork && !this.only && m.fork !== this.from) { this.from = m.fork; const chosen = this.choose(m.fork, ends); if (chosen) { says = chosen.says; return this.tell(says) } }
    }
    if (this.from && Math.hypot(this.from.at[0] - this.at[0], this.from.at[2] - this.at[2]) > 9) this.from = null
    if (ends) {
      if (this.only) { this.over = true; return this.tell(null) } if (this.way.ring) { this.i = this.dir > 0 ? 0 : last; return this.tell(null) }
      // The way ends here. One stays for a while, and goes back.
      this.been.ways.get(this.way.key).led++; this.dir = -this.dir; this.stays = 6; this.from = null; this.look = null
    }
    return this.tell(says)
  }
  tell(says) { return { at: this.at.map((v, i) => v + this.aside[i]), ahead: this.ahead(5.5), look: this.look, says, rides: this.way.how[Math.round(clamp(this.i, 0, this.way.points.length - 1))] === 'ride', way: this.way } }
  // At a fork: go on, or take a branch? The longer one has gone straight on, the more a branch is wanted.
  choose(fork, ends) {
    const list = []; const here = this.way; if (!ends) list.push({ w: here, i: this.i, dir: this.dir, much: (here.ring ? 1 : 1.3) / (1 + 2.4 * this.worn(here, this.i, this.dir)) })
    for (const { way: key, says } of [{ way: fork.on }, ...fork.branches]) {
      const w = this.by.get(key); if (!w || w === here && !ends || !this.may(w) || list.some(q => q.w === w && q.says)) continue; const { i, far } = nearestOn(w.points, fork.at); if (far > 6) continue; const last = w.points.length - 1
      const tempt = (w.kind === 'trail' ? .95 : w.kind === 'hidden' ? .7 : w.kind === 'ride' ? .55 : w.ring ? .8 : 1.15) * (ends ? 1 : .45 + .75 * Math.min(1, this.since / 130)) * (this.lately.includes(key) ? .05 : 1) / (1 + 2.4 * this.worn(w, i, 1))
      if (w === here) { list.push({ w, i, dir: -this.dir, much: .12 }); continue } if (i < 12) list.push({ w, i, dir: 1, much: tempt, says }); else if (i > last - 12 && !w.ring) list.push({ w, i, dir: -1, much: tempt, says }); else { const dir = this.better(w, i); list.push({ w, i, dir, much: tempt, says: w.ring ? null : says }) }
    }
    if (!list.length) return null; let luck = this.chance() * list.reduce((s, q) => s + q.much, 0), pick = list.at(-1); for (const q of list) { luck -= q.much; if (luck <= 0) { pick = q; break } }
    if (pick.w === here && pick.dir === this.dir) { if (here.ring) this.seen.set(`ring ${Math.floor(this.i / 100)} ${this.dir}`, 1); return { says: null } }
    if (here !== pick.w) { const e = this.been.ways.get(here.key); if (ends && e) e.led++; this.since = 0; if (!pick.w.ring) { this.lately.push(pick.w.key); if (this.lately.length > 7) this.lately.shift() } } const was = this.at.map((v, i) => v + this.aside[i]); Object.assign(this, { way: pick.w, i: pick.i, dir: pick.dir, last: null }); const now = this.at; this.aside = was.map((v, i) => v - now[i]); return pick
  }
}
// #endregion
