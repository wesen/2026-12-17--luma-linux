// The Thousand without a page and without a picture. Somebody walks up through their rows on his own feet, looks back now and then, and later goes towards the one who follows him.
// Does that one come nearer only while nobody sees him? Do the small ones stand between the two, shoulder to shoulder? Does he ever come nearer than four meters? Does somebody who hardly ever looks round see it, too? And does one stay on the free stone, if one has stood before it? Is it dry under the umbrella, and does the old woman look up once?
// node checks/thousand.mjs [nights, such as 1,7] [more]     more: tell everything that happens, with the time
const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) }
const { atlas } = await import('../site/lib/atlas.js'), { reader } = await import('../site/lib/reverie.js'), { Feet, solids, handholds } = await import('../site/lib/feet.js'), { inPicture, seenAt, visitor } = await import('../site/lib/wake.js'), { Guest } = await import('../site/lib/tenants.js'), { around, SLOPE } = await import('../site/lib/thousand.js'), { LEAST, STAGES, TALL } = await import('../site/lib/between.js'), { staysOf } = await import('../site/lib/stays.js'), { FREE, LAID } = await import('../site/lib/smallones.js')
const more = process.argv.includes('more'), nights = (process.argv.slice(2).find(a => /^\d/.test(a)) ?? '1,7').split(',').map(Number)
let failed = 0; const ok = (name, yes, says = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, says) }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) }
// What one sees at once: a window on a desk, and the glasses.
const VIEWS = { page: { high: .46, wide: .67 }, glasses: { high: .87, wide: .91 } }, EYES = 1.6, DT = 1 / 30

// #region walk
// A night, and somebody in it. go(): he walks to a point. looks: a lambda that says at which point he looks, or nothing: ahead.
class Walk {
  constructor(number, view = 'page') {
    const world = this.world = atlas(number > 1 ? { seed: number, shape: 'any' } : { seed: 1 }), place = this.place = world.places.find(p => (p.like ?? p.key) === 'moor'), dark = {}; world.now = { dark }; delete world.waiting
    place.moves(place, world); const all = this.all = world.waiting, stage = { graph: {}, scene: { add() {} }, camera: {}, settings: {} }, rocks = solids(world.grown.layers, world.trunks), height = this.height = reader(world.land)
    this.crowds = Object.values(all.makes).flatMap(make => make(stage)); for (const q of this.crowds) if (q.t) q.t.put = () => {}
    this.feet = new Feet({ land: world.land, height, level: 0, near: (x, z) => [...rocks(x, z), ...dark.stands ?? []], holes: world.holes, roof: world.roofs, holds: handholds(world) }); Object.assign(this, { dark, guest: new Guest(), t: 100, view: VIEWS[view], says: [], bad: [], came: [], least: 99, look: [0, 0, 1] })
  }
  // y: how high the way lies there. Where it goes over boards, nobody starts below them.
  at(x, z, y = this.height(x, z)) { this.feet.put(x, z, y + .3); this.guest = new Guest(); return this }
  // The way where it goes straight up through all rows, from ten meters before the first of them to behind the last one, in whatever direction it has been laid.
  get way() {
    if (this.way_) return this.way_; const here = p => this.world.region(p.x, p.z) === this.place.key, side = p => Math.abs(this.place.local(p.x, p.z)[0]); for (const w of this.world.ways) {
      let all = w.points.map(p => ({ x: p[0], z: p.at(-1), y: p.length > 2 ? p[1] : undefined })), i = all.findIndex(p => here(p) && side(p) < 9 && Math.abs(this.r(p) - 150) < 2); if (i < 0) continue; if (this.r(all[i + 4]) < this.r(all[i])) { all = all.reverse(); i = all.length - 1 - i }
      let a = i, b = i; while (a > 0 && this.r(all[a]) > SLOPE.foot + 1 && side(all[a]) < 9) a--; while (b < all.length - 1 && this.r(all[b]) < SLOPE.top - 2) b++; a = Math.max(0, a - 10); while (this.height(all[a].x, all[a].z) < 1) a++; return this.way_ = all.slice(a, b + 5)
    }
  }
  // A point straight up the slope, so far from the Heap.
  up(r) { const [x, z] = this.place.place(...around(r, 0)); return { x, z } }
  get x() { return this.feet.x } get z() { return this.feet.z }
  // One picture. Whoever has moved while somebody could have seen it is written down.
  step(vx = 0, vz = 0, at = null) {
    const { feet, dark, guest, all } = this, him = all.story.him; this.t += DT; feet.go(DT, vx, vz); const eye = [feet.x, feet.y + EYES, feet.z]; if (at) this.look = unit([at.x - eye[0], (at.y ?? eye[1]) - eye[1], at.z - eye[2]]); else if (Math.hypot(vx, vz) > .1) this.look = unit([vx, 0, vz])
    Object.assign(visitor(), { at: eye, look: this.look, fog: 200, ...this.view }); guest.step(eye, eye.map((v, i) => v + this.look[i]), DT)
    const was = { ...him }, small = all.who.map(q => [q.x, q.z, q.turn, q.y]), n = this.says.length, now = { t: this.t, dt: DT, fresh: false, eye, guest, says: this.says, dark, hour: 22, world: this.world, stage: {} }; dark.standing = []; for (const q of this.crowds) q.tend(q.t, now); dark.stands = dark.standing
    const body = (x, y, z) => { for (let h = 0; h <= TALL; h += .2) for (const s of [-.3, 0, .3]) if (inPicture(x + s, y + h, z, 0) || inPicture(x, y + h, z + s, 0)) return true; return false }, stone = (x, y, z) => [0, .25, .5].some(h => inPicture(x, y + h, z, 0)), says = (...q) => { this.bad.push(q.join(' ')); if (more) console.log('       !!', q.join(' ')) }, clock = `after ${(this.t - 100).toFixed(1)} s`
    if (him.size !== was.size || him.size && (him.x !== was.x || him.z !== was.z)) {
      if (was.size && body(was.x, was.y, was.z)) says('he left while one looked,', clock); if (him.size && body(him.x, him.y, him.z)) says('he came while one looked,', clock); if (him.size && seenAt(him.x, him.y + 2, him.z, .4) >= .02) says('he came where one nearly looked,', clock)
      if (him.size) this.came.push({ d: far(him, feet), stage: all.story.S.stage, t: this.t }); if (more) console.log(`       ${clock}: ${him.size ? `he stands ${far(him, feet).toFixed(1)} m away, step ${all.story.S.stage}` : 'he is gone'}, one is ${this.r().toFixed(0)} m from the Heap`)
    }
    if (him.size) this.least = Math.min(this.least, far(him, feet)); all.who.forEach((q, i) => { const [x, z, turn, y] = small[i]; if (q.x === x && q.z === z && q.turn === turn) return; if (stone(x, y, z) || stone(q.x, q.y, q.z)) says(`number ${i} moved while one looked, ${far(q, feet).toFixed(1)} m away,`, clock) }); void n; this.each?.(this); return this
  }
  r(p = this) { const [u, v] = this.place.local(p.x, p.z); return Math.hypot(u, v + 155) }
  wait(secs, at = null) { for (let i = 0; i < secs / DT; i++) this.step(0, 0, typeof at === 'function' ? at(i * DT) : at); return this }
  // It ends when he is there, or does not get any farther.
  go(to, { looks = () => null, speed = 1.5, most = 60, near = .3 } = {}) {
    let best = 1e9, since = 0, n = 0; while (far(this, to) > near && n < most / DT) { const d = far(this, to), k = speed / d; this.step((to.x - this.x) * k, (to.z - this.z) * k, looks(n * DT)); n++; if (far(this, to) < best - .05) { best = far(this, to); since = n } else if (n - since > 2 / DT) return false } return far(this, to) <= near
  }
  // Up through the rows, and now and then a look back.
  climb({ every = 6, lasts = 1.4, until = null, speed = 1.5 } = {}) {
    let n = 0; for (const goal of this.way.filter((p, i, l) => i % 2 === 0 || i === l.length - 1)) { if (!this.go(goal, { speed, looks: () => { const s = n++ * DT % every, him = this.all.story.him, foot = this.up(100); return s > every - lasts ? him.size ? { x: him.x, y: him.y + 3.4, z: him.z } : { x: foot.x, y: this.height(foot.x, foot.z) + 1, z: foot.z } : null } })) return false; if (until?.()) return true } return true
  }
}
// How do they stand between the two? In a line, each beside the next one, and with their backs to him. Whoever is just about to take half a step stands there, too.
function wallOf(w) {
  const { him, S } = w.all.story, d = far(him, w), f = [(him.x - w.x) / d, (him.z - w.z) / d], list = (S.wall ?? []).filter(q => q.to && Math.hypot(q.x - q.to.x, q.z - q.to.z) < .5).map(q => ({ t: (q.x - w.x) * f[0] + (q.z - w.z) * f[1], s: (q.x - w.x) * f[1] - (q.z - w.z) * f[0], back: Math.sin(q.turn) * f[0] + Math.cos(q.turn) * f[1] })).sort((a, b) => a.s - b.s)
  return { left: list[0]?.s ?? 0, right: list.at(-1)?.s ?? 0, back: Math.min(...list.map(q => q.back)), many: list.length, wants: STAGES[S.stage]?.n ?? 0, gap: Math.max(0, ...list.slice(1).map((q, i) => q.s - list[i].s)), covers: list.length > 1 && list[0].s < 0 && list.at(-1).s > 0, from: Math.min(...list.map(q => q.t)), to: Math.max(...list.map(q => q.t)), backs: list.every(q => q.back > .6), d }
}
// #endregion

for (const number of nights) for (const view of ['page', 'glasses']) {
  if (!atlas(number > 1 ? { seed: number, shape: 'any' } : { seed: 1 }).places.some(p => (p.like ?? p.key) === 'moor')) { if (view === 'page') console.log(`       night ${number}: the Thousand are not there`); continue }          // some nights do without them
  const w = new Walk(number, view), { all } = w, { story } = all, him = story.him, title = `night ${number}, ${view}: `
  // #region up
  // He goes up. In the beginning nobody is there. Later somebody comes, step by step.
  const foot = w.way[0], walls = []; w.at(foot.x, foot.z, foot.y).wait(3, w.up(150)); ok(title + 'at first nobody is there', !him.size && all.who.every(q => q.x === q.home.x && q.z === q.home.z))
  let looked = 0; w.each = () => { const { S } = story; if (S.seen > 0 && !looked && S.stage > 2 && S.stage < 6) (walls[S.stage] ??= wallOf(w)); looked = S.seen }          // what he sees when he looks back for the first time
  const top = w.climb(); ok(title + 'one gets up through all rows', top, `${w.r().toFixed(0)} m from the Heap after ${(w.t - 100).toFixed(0)} s`)
  // If the way has a bend in which one walks towards him, he begins anew after it.
  const steps = w.came.slice(w.came.findLastIndex((q, i, l) => q.stage === 1 && l[i - 1]?.stage !== 1)).filter((q, i, l) => q.stage !== l[i - 1]?.stage); ok(title + 'he comes nearer, step by step', steps.length > 2 && steps.every((q, i) => !i || q.d < steps[i - 1].d), steps.map(q => `${q.stage}: ${q.d.toFixed(1)} m`).join(', '))
  ok(title + 'they stand between the two', walls.filter(Boolean).length > 0 && walls.filter(Boolean).every(q => q.many >= q.wants - 1 && q.gap < .45 && q.covers && q.backs && q.from > .5 && q.to < q.d), walls.map((q, i) => q && `${i}: ${q.many} of ${q.wants}, ${q.from.toFixed(1)} of ${q.d.toFixed(1)} m away, from ${q.left.toFixed(1)} to ${q.right.toFixed(1)}, the widest gap is ${q.gap.toFixed(2)} m, least back ${q.back.toFixed(2)}`).filter(Boolean).join('; '))
  // From the last row he looks back.
  w.wait(4, w.up(SLOPE.top + 20)); w.wait(3, { ...w.up(140), y: w.feet.y - 6 }); const late = all.who.filter(q => q.x !== q.home.x || q.z !== q.home.z); ok(title + 'from the top nobody is there, and one of them is late', !him.size && late.length === 1, `${late.length} not at home${late[0] ? `, ${far(late[0], w).toFixed(0)} m away${late[0].red ? ', red' : ''}` : ''}`)
  // #endregion

  // #region hurried
  // Somebody else is in a hurry and never looks round. In the last third of the slope he does, for the first time, and sees how that one bends over all twenty of them.
  const fast = new Walk(number, view), tall = fast.all.story.him; fast.at(foot.x, foot.z, foot.y).wait(3, fast.up(150)); let low = false; const goes = fast.climb({ every: 1e9, lasts: 0, speed: 2.6, until: () => (low ||= fast.r() < 140) && fast.r() > 167 }); fast.wait(1.2, () => ({ x: tall.x, y: tall.y + 3.4, z: tall.z })); const twenty = wallOf(fast), { stage, seen } = fast.all.story.S
  ok(title + 'whoever turns round for the first time in the last third sees him bend over all of them', goes && stage === 5 && seen > .8 && twenty.covers && twenty.many >= twenty.wants - 1 && twenty.gap < .45, `step ${stage} at ${fast.r().toFixed(0)} m, he is ${far(tall, fast).toFixed(1)} m away and has been seen for ${seen.toFixed(1)} s, ${twenty.many} of ${twenty.wants} from ${twenty.left.toFixed(1)} to ${twenty.right.toFixed(1)}`)
  // #endregion

  // #region towards
  // Another time. When that one stands close behind him, somebody turns round and goes towards him, and does not take his eyes off him.
  const v = new Walk(number, view), S = v.all.story.S, h = v.all.story.him, begin = v.way[0]; v.at(begin.x, begin.z, begin.y).wait(2, v.up(150)); v.climb({ until: () => S.stage >= 4, every: 5 }); const from = S.stage, eyes = () => h.size ? { x: h.x, y: h.y + TALL - .3, z: h.z } : null
  v.wait(1.5, eyes); const got = v.go({ x: h.x, z: h.z }, { looks: eyes, most: 40 }), stood = far(v, h), wall = wallOf(v); ok(title + 'whoever goes towards him cannot go on while he is there', !got && h.size === 1 && stood > LEAST && wall.many > 9 && wall.from < 1.2, `from step ${from}: he stands ${stood.toFixed(1)} m away, and ${wall.many} of them are ${wall.from.toFixed(2)} m before one's feet`)
  // Then he looks for a way past them, and up again.
  const a = Math.atan2(h.x - v.x, h.z - v.z), goal = { x: h.x, z: h.z }, side = { x: v.x + 5 * Math.sin(a + 1.7), y: v.feet.y + .4, z: v.z + 5 * Math.cos(a + 1.7) }; v.wait(1, side); const gone = !h.size; v.wait(1.2, { x: goal.x, y: v.feet.y + 2, z: goal.z }); const passes = v.go(goal, { looks: () => ({ x: goal.x, y: v.feet.y + 1.4, z: goal.z }) })
  ok(title + 'when he looks to the side nobody is there any more, and they let him through', gone && passes, gone ? passes ? '' : `he stands ${far(v, goal).toFixed(1)} m before the place` : 'he is still there')
  // #endregion
  // #region free
  // Somebody comes to the free stone and stands still before it. As long as he is there nothing happens. When he has gone, somebody small stands on it.
  const f = new Walk(number, view), { free, who } = f.all, [sx, sz] = free.at, stone = who.find(q => q.home === free.spots[0]), me = who.find(q => q.home === free.spots[1]), a_ = free.spots[0].turn, before = m => ({ x: sx + m * Math.sin(a_), z: sz + m * Math.cos(a_) }), own = all.who.length; kept.clear(); void own
  const start = before(4.5); f.at(start.x, start.z).wait(1, { x: sx, z: sz }); const comes = f.go(before(.85), { looks: () => ({ x: sx, y: free.y + .2, z: sz }), near: .15 }); f.wait(1.5, { x: sx, y: free.y + .2, z: sz }); const short = !me.size && stone.form === LAID; f.wait(3, { x: sx, y: free.y + .2, z: sz }); const waits = !me.size && stone.form === LAID && !kept.size
  f.go(before(6), {}); const near = !me.size; f.go(before(11), {}); const there = me.size > .5 && me.red && stone.form === FREE && !!staysOf(f.world).moor && kept.size === 1; ok(title + 'whoever stands still before the free stone and goes away, stays', comes && short && waits && near && there, `${[comes, short, waits, near, there].map(q => q ? 'yes' : 'no')}, ${me.size.toFixed(2)} of its size`)
  // It looks where he looks, but it turns only while he does not see it. (step() writes down whoever turns while one looks.)
  const dirs = [.6, 2.2, -1.9]; let follows = true; for (const q of dirs) { const p = { x: f.x + 9 * Math.sin(q), z: f.z + 9 * Math.cos(q) }; f.wait(2.4, p); const seen = Math.abs(Math.atan2(sx - f.x, sz - f.z) - q); if (Math.cos(seen) < .3) follows &&= Math.cos(me.turn - q) > .9; const was = me.turn; f.wait(1.5, { x: sx, y: free.y + .4, z: sz }); follows &&= me.turn === was } ok(title + 'it looks where one looks, and turns only unseen', follows)
  // Another evening, the same night: it is still there. In another night it is not.
  const again = new Walk(number, view); again.at(start.x, start.z).wait(.3, { x: sx, z: sz }); const still = again.all.who.find(q => q.home === again.all.free.spots[1]); ok(title + 'it is remembered', still.size > .5 && !staysOf({ now: {}, seed: number + 1 }).moor); kept.clear()
  // #endregion

  // #region dry
  // Under the umbrella it does not rain, and not on the washing either. Farther away it rains everywhere.
  const d = new Walk(number, view), { roof, her } = d.all, dry = (x, y, z) => { const q = d.dark.dry; if (!q) return false; const s = Math.sin(q.turn), c = Math.cos(q.turn), a = x - q.at[0], b = z - q.at[1]; return Math.abs(a * c - b * s) < q.half[0] && Math.abs(a * s + b * c) < q.half[1] && y > q.y[0] && y < q.y[1] }, stand = (x, z) => { d.at(x, z).wait(.2); return dry(x, d.feet.y + EYES, z) }, [rx, rz] = roof.at
  const under = stand(rx + .5 * Math.sin(roof.turn), rz + .5 * Math.cos(roof.turn)), beside = dry(rx + 2 * Math.cos(roof.turn), roof.y + 1.6, rz - 2 * Math.sin(roof.turn)), distant = stand(d.up(125).x, d.up(125).z) || !!d.dark.dry; ok(title + 'it is dry under the umbrella, and only there', under && !beside && !distant, [under, !beside, !distant].map(q => q ? 'yes' : 'no').join(', '))
  // One walks down past the old woman, on the way. She looks up once, as long as one needs to nod, and then she goes on with her work.
  if (her) {
    const way = d.world.ways.map(q => q.points.map(p => ({ x: p[0], z: p.at(-1) }))).sort((a, b) => Math.min(...a.map(p => far(p, her))) - Math.min(...b.map(p => far(p, her))))[0], near = way.reduce((b, p, i) => far(p, her) < far(way[b], her) ? i : b, 0), S = d.crowds.find(q => q.S).S, path = way.slice(Math.max(0, near - 26), near + 27); if (d.r(path[0]) < d.r(path.at(-1))) path.reverse()
    let ups = 0, was = false, lasts = 0, rains = true; d.at(path[0].x, path[0].z).wait(.5); d.each = () => { if (S.looks && !was) ups++; was = S.looks; if (S.looks) lasts += DT; if (far(d, her) < 5) rains &&= dry(her.x, her.y + 1, her.z) }; let gets = true; for (const p of path.filter((q, i) => i % 2 === 0)) gets &&= d.go(p, { speed: 1.3 })
    ok(title + 'the old woman looks up once, and it does not rain on her washing', gets && ups === 1 && lasts > 2 && lasts < 5 && !S.looks && S.nod >= 1 && rains, `${ups} times, for ${lasts.toFixed(1)} s${gets ? '' : ', and one does not get past her'}${rains ? '' : ', and it rains'}`)
  } else console.log(`       ${title}nobody mends bibs`)
  // #endregion

  const least = Math.min(w.least, fast.least, v.least), bad = [...w.bad, ...fast.bad, ...v.bad, ...f.bad, ...d.bad]; ok(title + `he never comes nearer than ${LEAST} m`, least >= LEAST, `${least.toFixed(2)} m`); ok(title + 'nobody has moved while one looked', !bad.length, bad.length ? `${bad.length} times: ${bad.slice(0, 3).join('; ')}` : '')
}
console.log(failed ? `${failed} failed` : 'all fine'); process.exitCode = failed ? 1 : 0
