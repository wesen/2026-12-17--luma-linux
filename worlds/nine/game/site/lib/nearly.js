// Houses that are nearly somebody. There are three of them in the whole village, each has one thing that a house should not have, and by the light of a lantern all of them are houses.
//   lids     Two window lids at the end of the upper steps. In the dark they go up. What looks out from below them blinks, and then one hears wood on wood.
//   teeth    A veranda. Its boards end in a row, and in the dark they are longer, and from below come others.
//   paper    A door with light behind it, close to the lane. The paper goes out and in, slowly. Whoever looks at it: it holds its breath as long as it can.
// And one ordinary house has a door that opens while nobody looks:
//   slide    It stands open by as much as somebody needs who wants to look out. Whoever looks at it: it does not move.
//   nearly(housesOf)(place, world)    what the district has to move (moves). Which house it is stands in village.js (own: 'lids' …)
//   acted('lids', { open: 1 })        one of them by itself, for a picture
import { part, aloft, live } from './core.js'
import { here } from './heap.js'
import { Joinery, lerp, plus, hold, soft } from './joinery.js'
import { house, plan } from './houses.js'
import { seenAt, visitor, looks, writes, shows, boundAt, Waker } from './wake.js'

const known = new Map(), once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }, DEG = Math.PI / 180, sin = d => Math.sin(d * DEG), cos = d => Math.cos(d * DEG)
// How it stands: a turn around its height, out of the way it looks.
const turnOf = out => Math.atan2(out[0], out[2]) / DEG
// One step for every new time, however many ask.
const stepped = f => { let last = null, v; return t => { if (t !== last) { const dt = last === null ? 0 : Math.min(.2, Math.abs(t - last)); last = t; v = f(dt, t, v) } return v } }

// #region world
// What a house knows of the world: how much of a somebody it is now (0 to 1), whether he sees it, how far away he is, and from which side he comes.
function sense(world, stand, at, { slow = 1, luck = .01, up = 0 } = {}) {
  const spot = stand.to(at), waker = new Waker({ luck, slow }), dark = () => world.now.dark, seen = () => (dark()?.seen ?? seenAt)(...spot), from = () => { const [x, y, z] = visitor().at, a = x - spot[0], b = z - spot[2], c = cos(stand.turn), s = sin(stand.turn); return [a * c - b * s, y - spot[1], a * s + b * c] }
  return { spot, dark, seen, from, far: () => { const [a, , b] = from(); return Math.hypot(a, b) }, awake: stepped(dt => { const d = dark(); return waker.step(dt, !d?.lit ? 1 : Math.max(d.lit(spot[0], spot[1] + up, spot[2]), d.flare ?? 0, boundAt(d, ...spot)), d?.night ?? 1) }) }
}
// #endregion

// #region lids
// The eye in a window: the window is its white, and in it lies the iris, rings around a small pupil, as with all eyes here. The board above it is its lid.
const IRIS = [[0, .085], [.135, .16], [.205, .225], [.268, .283], [.32, .36]]
const ballWork = q => { const h = new Joinery(), a = q.wide / 2, b = q.high / 2; h.quad('bone', [-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]); return h }, irisWork = () => { const h = new Joinery(); h.lathe('bone', [0, 0, 0], [0, 0, 1], [[0, .36], [.004, 0]], 28); for (const [a, b] of IRIS) h.lathe('black', [0, 0, .008], [0, 0, 1], [[0, b], [0, a]], 28); h.lathe('bone', [-.03, .035, .014], [0, 0, 1], [[0, .026], [0, 0]], 8); return h }
const boardWork = (wide, high) => { const h = new Joinery(), w = h.wall([-wide / 2, -high, 0], [wide / 2, -high, 0]), n = 4; w.box('black', 0, 0, wide, high, 0, .03); h.face('black', [[-wide / 2, -high, 0], [wide / 2, -high, 0], [wide / 2, 0, 0], [-wide / 2, 0, 0]], [0, 0, -1]); w.box('bone', 0, 0, wide, .03, .03, .034, 'lrud'); return h }
// open(i): how far the lid of eye i is up. gaze(): where it looks, [to the side, up], from -1 to 1.
function lidded(p, open, gaze) {
  const eyes = plan(p.kind, p.how).places.flat.filter(q => q.kind === 'eye'), move = v => typeof v === 'function' ? live(v) : v; let all = part('lids').emit(house(p.kind, p.how), here)
  for (const [i, q] of eyes.entries()) { const spot = aloft([[...plus(q.at, q.out, .05), turnOf(q.out)]]), wide = q.wide + .16, high = q.high + .1; all = all.emit(once(`ball ${q.wide.toFixed(2)}`, () => ballWork(q).made('eyeball')), spot)
    all = all.emit(part('iris').emit(once('iris', () => irisWork().made('iris')), here).follow(typeof gaze === 'function' ? live(c => { const [a, b] = gaze(c.t); return [.36 * a, .045 * b, .012] }) : [.36 * gaze[0], .045 * gaze[1], .012]), spot)
    all = all.emit(part('lid').emit(once(`board ${wide.toFixed(2)}`, () => boardWork(wide, high).made('lid')), here).tilt(typeof open === 'function' ? live(c => -5 - 63 * open(i, c.t)) : -5 - 63 * open), aloft([[...plus(plus(q.at, [0, 1, 0], q.high / 2 + .05), q.out, .09), turnOf(q.out)]])) }
  return all
}
function watching(p, world, stand) {
  const eyes = plan(p.kind, p.how).places.flat.filter(q => q.kind === 'eye'), mid = plus(eyes[0].at, eyes[1].at).map(v => v / 2), me = sense(world, stand, mid, { slow: 1.6 }); let held = [0, 0], since = 0, clapped = -1
  // It blinks every seven seconds, not quite evenly, and one lid is a little later than the other one.
  const blink = (t, i) => { const u = t % 7.3 - (i ? .07 : 0), v = t % 23 > 15.5 ? (t % 7.3) - .42 - (i ? .07 : 0) : 9, shut = q => soft(0, .09, q) * (1 - soft(.13, .32, q)); return Math.max(shut(u), shut(v)) }
  const step = stepped((dt, t) => { const k = me.awake(t), d = me.dark(), far = me.far(); if (k > .5 && d && far < 60) { looks(d, 2); if (k < 1) shows(d, 'lids', me.spot, { r: 2.4, shape: 'strip' }); const n = Math.floor(t / 7.3); if (n !== clapped && t % 7.3 < .2) { if (clapped >= 0 && far < 34) writes(d, 'clapper', me.spot, { loud: .5 }); clapped = n } }
    const [a, b, c] = me.from(), to = [hold(Math.atan2(a, c) / DEG / 48, -1, 1), hold(b / Math.max(4, c) * 2.4, -1, 1)]; since += dt; if (Math.hypot(to[0] - held[0], to[1] - held[1]) > .1 || since > 2.6) { held = to; since = 0 } return k })
  const look = stepped((dt, t, v = [0, 0]) => { step(t); const f = 1 - Math.exp(-15 * dt); return [v[0] + (held[0] - v[0]) * f, v[1] + (held[1] - v[1]) * f] })
  // The second lid goes up when the first one is already open.
  return lidded(p, (i, t) => { const k = step(t); return soft(0, 1, hold(1.5 * k - .5 * i)) * (1 - blink(t, i)) * .94 }, look)
}
// #endregion

// #region teeth
// The ends of the boards, each by itself. In the dark they are as long as teeth. low: those from below, a little smaller, and each stands in the gap of two others.
const toothRow = (line, low) => { const h = new Joinery(), [a, b, c] = line, long = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.round(long / .25), P = t => t < .5 ? a.map((v, i) => lerp(v, b[i], 2 * t)) : b.map((v, i) => lerp(v, c[i], 2 * t - 1)), wild = i => { const s = Math.sin(i * 12.9898 + (low ? 4 : 1)) * 43758.5453; return s - Math.floor(s) }, y0 = low ? 0 : a[1]
  for (let i = 0; i < n - (low ? 1 : 0); i++) { const t = (i + (low ? 1 : .5)) / n, m = P(t), w = long / n * (.46 - .05 * wild(i)), high = (low ? .36 : .44) * (.9 + .2 * wild(i + 50)) * (1 - .35 * Math.abs(2 * t - 1) ** 3), s = low ? 1 : -1, along = [(c[0] - a[0]) / long, 0, (c[2] - a[2]) / long], out = [-along[2], 0, along[0]], q = (x, y, z) => [m[0] + along[0] * x + out[0] * z, (low ? 0 : m[1] - y0) + s * y, m[2] + along[2] * x + out[2] * z], ring = [[-w, 0], [-.97 * w, .66 * high], [-.72 * w, .92 * high], [-.28 * w, high], [.28 * w, high], [.72 * w, .92 * high], [.97 * w, .66 * high], [w, 0]]
    for (const [a, b, c, e] of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) h.face('bone', [ring[a], ring[b], ring[c], ring[e]].map(([x, y]) => q(x, y, .012)), out); for (let k = 0; k + 1 < ring.length; k++) h.face('black', [q(...ring[k], .012), q(...ring[k + 1], .012), q(...ring[k + 1], -.05), q(...ring[k], -.05)], [0, s, 0]) } return h }
// grown: how far the boards have become teeth. gape: how far the lower ones have gone down again.
function toothed(p, grown, gape) {
  const line = plan(p.kind, p.how).places.edge.find(q => q.kind === 'veranda').line.map(q => plus(q, [0, .05, .012])), key = `${p.kind} ${p.how.seed}`, up = once('upper ' + key, () => toothRow(line, false).made('boards')), low = once('lower ' + key, () => toothRow(line, true).made('others')), k = t => typeof grown === 'function' ? grown(t) : grown, g = t => typeof gape === 'function' ? gape(t) : gape, still = typeof grown !== 'function'
  return part('teeth').emit(house(p.kind, p.how), here).emit(up.size(still ? [1, lerp(.27, 1, grown), 1] : live(c => [1, lerp(.27, 1, k(c.t)), 1])), aloft([[0, line[0][1], 0]])).emit(part('others').emit(low, here).lift(still ? lerp(-.46, .03, grown) - .2 * gape : live(c => lerp(-.46, .03, k(c.t)) - .2 * g(c.t))), here)
}
function biting(p, world, stand) {
  const line = plan(p.kind, p.how).places.edge.find(q => q.kind === 'veranda').line, me = sense(world, stand, line[1], { slow: 2.2, up: .4 }); const grown = stepped((dt, t) => { const k = me.awake(t), d = me.dark(); if (k > .5 && d && me.far() < 30) { looks(d, 1); if (k < 1) shows(d, 'teeth', me.spot, { r: 2, shape: 'strip' }) } return soft(0, 1, k) })
  // While nobody looks, they come apart a little. As soon as he looks, they are together again.
  return toothed(p, grown, stepped((dt, t, v = 0) => { const goal = grown(t) > .9 && me.seen() < .3 ? 1 : 0; return goal > v ? Math.min(1, v + dt / 2.5) : Math.max(0, v - dt / .25) }))
}
// #endregion

// #region paper
// Two sliding doors of eight by six panes, and each pane is a thing of its own. They lie on a cushion of air, and its edge does not move.
const DOOR = { cols: 8, rows: 6, foot: .3, gap: .026 }, paneWork = (w, h_) => { const h = new Joinery(); h.quad('yellow', [-w / 2, -h_ / 2, 0], [w / 2, -h_ / 2, 0], [w / 2, h_ / 2, 0], [-w / 2, h_ / 2, 0]); return h }
function breathed(p, air) {
  const q = plan(p.kind, p.how).places.flat.find(q => q.kind === 'paper'), { cols, rows, foot, gap } = DOOR, W = q.wide - .2, H = q.high - .2 - foot, w = W / cols, k = H / rows, pane = once(`pane ${w.toFixed(3)}`, () => paneWork(w - gap, k - gap).made('pane')), list = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) list.push([(i + .5) * w - W / 2 + (i < cols / 2 ? -.02 : .02), (j + .5) * k - H / 2 + foot / 2])
  // How far a pane is out, and how it lies there. In the middle most of all.
  const bulge = (x, y) => (1 - (2 * x / (W + .1)) ** 2) * (1 - (2 * y / (H + .1) - foot / H) ** 2), pose = (n, a) => { const [x, y] = list[n], b = bulge(x, y), e = .01, dx = (bulge(x + e, y) - bulge(x - e, y)) / (2 * e), dy = (bulge(x, y + e) - bulge(x, y - e)) / (2 * e), much = .30 * a, X = (x, y) => x * (1 + .26 * a * bulge(x, y)), Y = (x, y) => y + (y - .1) * .2 * a * bulge(x, y); return { at: [X(x, y), Y(x, y), .05 + Math.max(-.02, much * b)], turn: Math.atan(-much * dx) / DEG, tilt: Math.atan(much * dy) / DEG, size: [(X(x + w / 2, y) - X(x - w / 2, y) - gap) / (w - gap), (Y(x, y + k / 2) - Y(x, y - k / 2) - gap) / (k - gap), 1] } }
  const still = typeof air !== 'function', spots = aloft(list.map(() => [0, 0, 0])), one = still ? null : pane.follow(live(c => pose(c.i, air(c.t)).at)).turn(live(c => pose(c.i, air(c.t)).turn)).tilt(live(c => pose(c.i, air(c.t)).tilt)).size(live(c => pose(c.i, air(c.t)).size)); let door = part('paper'); if (still) for (let n = 0; n < list.length; n++) { const a = pose(n, air); door = door.emit(pane.turn(a.turn).tilt(a.tilt).size(a.size), aloft([a.at])) } else door = door.emit(one, spots)
  return part('breath').emit(house(p.kind, p.how), here).emit(door, aloft([[...plus(q.at, q.out, .01), turnOf(q.out)]]))
}
function breathing(p, world, stand) {
  const q = plan(p.kind, p.how).places.flat.find(q => q.kind === 'paper'), me = sense(world, stand, q.at, { slow: 1.2, up: .4 }); let phase = 0, held = 0
  // In, a short stop, out, and a longer one. As long as he looks at it, it stops at the next full breath. After six seconds it has to let go, and then all of it comes at once.
  const wave = u => u < .36 ? soft(0, .36, u) : u < .44 ? 1 : u < .84 ? 1 - soft(.44, .84, u) : 0
  return breathed(p, stepped((dt, t, v = 0) => { const k = me.awake(t), d = me.dark(), stares = me.seen() > .8 && me.far() < 14; if (k > .5 && d && me.far() < 16) looks(d, .5); const u = phase % 1, full = u > .36 && u < .44; if (stares && full && held < 6) held += dt; else { if (held >= 6 && !full) held = u > .9 ? 0 : held; if (!stares) held = 0; phase += dt / (held >= 6 ? 2.6 : 5.4) } return hold(k * (wave(phase % 1) - .06 + (held > 0 ? .18 * hold(held / 6) * (.9 + .1 * Math.sin(31 * t)) : 0)), -.1, 1.25) }))
}
// #endregion

// #region slide
// Two doors of blank paper in the dark front of an ordinary house, and behind them it is black. open: by how many meters.
const SLAB = [1.16, 1.98], slabWork = () => { const h = new Joinery(), w = h.wall([-SLAB[0] / 2, 0, 0], [SLAB[0] / 2, 0, 0]); w.quad('blank', 0, .46, SLAB[0], SLAB[1], .012); w.quad('black', 0, 0, SLAB[0], .46, .012); for (const u of [0, SLAB[0] / 3, 2 * SLAB[0] / 3, SLAB[0]]) w.box('black', Math.max(0, u - .02), 0, Math.min(SLAB[0], u + .02), SLAB[1], .012, .03, 'ud'); for (let j = 0; j <= 5; j++) { const v = lerp(.46, SLAB[1], j / 5); w.box('black', 0, Math.min(v, SLAB[1] - .03), SLAB[0], Math.min(v, SLAB[1] - .03) + .026, .012, .03, 'lr') } return h }
const doorway = p => { const { f, solid: [w, d] } = plan(p.kind, p.how), u = -w + 1.9, at = f([u, .14, d + .02]), out = f([u, .14, d + .12]).map((v, i) => v - at[i]); return { at, turn: turnOf(out) } }
export function sliding(p, open) {
  const { at, turn } = doorway(p), slab = once('slab', () => slabWork().made('slab')), h = once('sill', () => { const h = new Joinery(), W = SLAB[0]; h.box('black', [-W - .1, SLAB[1], 0], [W + .1, SLAB[1] + .07, .12]); h.box('bone', [-W - .06, -.05, 0], [W + .06, -.005, .13]); for (const x of [-W - .1, W + .02]) h.box('black', [x, -.05, 0], [x + .08, SLAB[1] + .05, .12]); return h.made('sill') })
  return part('slide').emit(h, aloft([[...at, turn]])).emit(part('doors').emit(slab, aloft([[SLAB[0] / 2 - .02, 0, .02]])).emit(part('door').emit(slab, here).follow(typeof open === 'function' ? live(c => [-SLAB[0] / 2 + .02 + open(c.t), 0, .055]) : [-SLAB[0] / 2 + .02 + open, 0, .055]), here), aloft([[...at, turn]]))
}
function opening(p, world, stand) {
  const { at } = doorway(p), me = sense(world, stand, plus(at, [0, 1, 0])); let goal = 0, quiet = 0, moved = false
  // It opens behind his back when he has come by, and closes when he has gone. A look stops it at once.
  return sliding(p, stepped((dt, t, v = 0) => { const seen = me.seen(), far = me.far(); quiet = seen > 0 ? 0 : quiet + dt; if (quiet > .5) goal = far < 7.5 ? .62 : far > 11 ? 0 : goal; const go = quiet > .5 && Math.abs(goal - v) > .005; if (go && !moved && me.dark() && far < 20) writes(me.dark(), 'slide', me.spot, { loud: goal ? .7 : .45, long: 1.4 }); moved = go; return go ? v + Math.sign(goal - v) * Math.min(Math.abs(goal - v), .55 * dt) : v }))
}
// #endregion

// #region nearly
const LIVES = { lids: watching, teeth: biting, paper: breathing, slide: opening }, STILLS = { lids: p => lidded(p, 0, [0, 0]), teeth: p => toothed(p, 0, 0), paper: p => breathed(p, 0), slide: p => sliding(p, 0) }
// The same without a world: how far it has gone is a number.
export const acted = (own, { open = 1, gape = 0, look = [0, 0], house: p = USUAL[own] } = {}) => ({ lids: () => lidded(p, open, look), teeth: () => toothed(p, open, gape), paper: () => breathed(p, open), slide: () => part('house').emit(house(p.kind, p.how), here).emit(sliding(p, open), here) })[own]()
export const USUAL = { lids: { kind: 'tiles', how: { seed: 5, lit: 0, floors: 2, focus: 'lids', lean: .5 } }, teeth: { kind: 'thatch', how: { seed: 9, lit: 0, floors: 2, focus: 'teeth' } }, paper: { kind: 'tiles', how: { seed: 3, lit: 0, floors: 2, focus: 'paper', lean: .5 } }, slide: { kind: 'tall', how: { seed: 4, lit: 0, floors: 2 } } }
export const nearly = housesOf => (place, world) => housesOf(world).filter(p => LIVES[p.own]).map(p => { const [x, z] = place.place(p.u, p.v), turn = Math.atan2(...place.out) / DEG + p.turn, y = p.y - world.options.water, stand = { turn, to: ([a, b, d]) => [x + a * cos(turn) + d * sin(turn), y + b, z + d * cos(turn) - a * sin(turn)] }; return { key: p.own, at: [x, z], y: p.y, turn, part: LIVES[p.own](p, world, stand), still: STILLS[p.own](p) } })
// #endregion
