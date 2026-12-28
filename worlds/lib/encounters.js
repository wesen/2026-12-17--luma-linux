// Encounters: in every region of the island there is somebody whom one meets nowhere else, and each of them has thoughts of its own about visitors. They do not wait to be found, they go about their business, and what they do with us depends on how we behave: whether we walk, look, or keep still.
// The processor moves them, a few numbers for everybody, and only while somebody is near. The card draws them (throng.js), each kind with one order. Each of them is an object with a body, a motion, a place, and tend(now): one step.
import { random } from './core.js'
import { blade, orb, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { STEP } from './regions/terraces.js'
import { SPIRAL, inner, onLedge, outer, standing } from './whorl.js'

const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), steps = (v, goal, most) => v + hold(goal - v, -most, most), short = a => Math.atan2(Math.sin(a), Math.cos(a)), fract = v => v - Math.floor(v)
const straw = (r0, r1, sides, rings) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(rings)
// Rows for so many of them.
const rowsOf = n => ({ rowA: new Float32Array(4 * n), rowB: new Float32Array(4 * n) })

// ---------------------------------------------------------------- the visitor, as they see him

// #region visitor
// Where he stands, how fast he goes, for how many seconds he has kept still, and what he is looking at. sees(x, y, z): is this point in his picture, or nearly?
export class Visitor {
  constructor() { Object.assign(this, { x: 1e6, y: 0, z: 1e6, look: [0, 0, 1], wide: .9, speed: 0, still: 0, here: null }) }
  // eye, look: two points. at: where his feet are, if somebody knows it.
  step({ eye, look = null, lens = 55, aspect = 1.6, at = null }, dt) {
    const [x, , z] = at ?? eye; if (!this.here || dt <= 0 || Math.hypot(x - this.x, z - this.z) > 6) { this.still = this.here ? this.still : 0; this.speed = 0; this.here = [x, z] } else this.speed = towards(this.speed, Math.hypot(x - this.x, z - this.z) / dt, dt, 5)
    if (Math.hypot(x - this.here[0], z - this.here[1]) > .25) { this.here = [x, z]; this.still = 0 } else this.still += dt
    this.x = x; this.y = eye[1]; this.z = z; this.eye = eye; if (look) { const d = look.map((v, i) => v - eye[i]), l = Math.hypot(...d) || 1; this.look = d.map(v => v / l) } this.wide = Math.atan(Math.tan(lens * TAU / 720) * Math.hypot(1, aspect)); return this
  }
  far(x, z) { return Math.hypot(x - this.x, z - this.z) }
  sees(x, y, z, more = .14) { const [a, b, c] = this.eye, dx = x - a, dy = y - b, dz = z - c, l = Math.hypot(dx, dy, dz) || 1; return (dx * this.look[0] + dy * this.look[1] + dz * this.look[2]) / l > Math.cos(Math.min(3, this.wide + more)) }
}
// #endregion

// #region encountersOf
// All of them, for a world. Whoever needs a trunk or a level place looks for it once.
// Each of them belongs to a region. On an island without it, nobody of them is there.
// share: how many there are of each kind, compared with the usual island (sharesIn in world-life.js). Where the wood feeds nobody with a lantern, no row goes through it.
export const encountersOf = (world, { grown = null, breath, strand, bypass, near = null, share = {} }) => [[lanterns, LANTERNS.region], [strangers, STRANGERS.region], [echo, 'whorl'], [delvers, DELVERS.region], [scribe, SCRIBE.region]].map(([make, home], i) => world.places.some(p => p.key === home) ? make(world, { grown, breath, strand, bypass, near, share, seed: world.seed + i }) : null).filter(Boolean)
// #endregion

// How deep does the water of a terrace stand over land of this height? As in watersOf (world-scene.js).
const pooled = y => { const l = .3 + STEP * Math.floor((y - .4) / STEP + .3); return y < l && y > l - .62 ? l - y : 0 }
// #region spot
// A level place near a point [u, v] of a region: within `within` meters, so far from all ways, and as flat as it gets for `room` meters around it. Another seed has other hills, and then it lies somewhere else.
export function levelSpot(world, key, [u, v], { room = 4, within = 16, ways = [4, 14], wet = false } = {}) {
  const place = world.places.find(p => p.key === key), [cx, cz] = place.place(u, v), height = (x, z) => world.tables.height.at(x, z), all = world.ways.flatMap(w => w.points.filter((_, i) => i % 2 === 0)).filter(p => Math.hypot(p[0] - cx, p[2] - cz) < within + ways[1] + 4); let best = [cx, cz], least = 1e9
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const x = cx + i * within / 8, z = cz + j * within / 8, d = Math.hypot(x - cx, z - cz); if (d > within) continue; const y = height(x, z); let rough = 0; for (let k = 0; k < 10; k++) { const a = k * .628, r = k % 2 ? room : room * .55; rough = Math.max(rough, Math.abs(height(x + r * Math.sin(a), z + r * Math.cos(a)) - y)) }
    let way = 99; for (const p of all) way = Math.min(way, Math.hypot(p[0] - x, p[2] - z)); const price = 3 * rough + .03 * d + 2 * Math.max(0, ways[0] - way) + .6 * Math.max(0, way - ways[1]) + (wet ? 0 : 5 * Math.max(0, .35 - y) + 6 * soft(.3, .55, world.tables.wet.at(x, z))) + (Math.hypot(x, z) < 54 && key !== 'whorl' ? 5 : 0) + (world.chart && world.region(x, z) !== key ? 9 : 0); if (price < least) { least = price; best = [x, z] }
  }
  return best
}
// #endregion

// ---------------------------------------------------------------- the forest: those who carry the light

// #region lanterns
// A row of small ones with lanterns goes through the Old Dark, from a hole under one trunk to a door in another one. They cross the way, one behind the other. Whoever comes too near and does not stop finds only a row of toadstools:
// they sink into the ground up to their caps, and the lights are out. After a while one of them looks out, and then they go on. The last one waits at the door for a moment and looks back, before it goes in. Nobody comes out again.
// Once on their way they stop, where real toadstools stand beside the path. Those who are near enough bow, and eat of them. What they leave has grown again when the next row comes by.
export const LANTERNS = { region: 'forest', many: 13, speed: .5, gap: 1.35, stops: 13, toads: 6, way: [[-12.7, 24.7], [-15.4, 20.4], [-16.5, 13.7], [-18.9, 7.4], [-17.5, 3.2], [-14.2, -.9], [-11.4, -5.2], [-8.1, -8.8], [-5.6, -11]] }
export function lanterns(world, { grown = null, seed = 1, strand, bypass, near = null, share = {} }) {
  const n = Math.round(LANTERNS.many * Math.min(1.5, share.lantern ?? 1)); if (n < 1) return null
  const place = world.places.find(p => p.key === LANTERNS.region), rng = random('lanterns' + seed), points = LANTERNS.way.map(([u, v]) => place.place(u, v)), trunks = []; for (const l of grown?.layers ?? []) if (l.size === 'giant') for (let i = 0; i < l.rows.length; i += 10) { const r = (l.solids?.[l.rows[i + 7]] ?? l.solid ?? 0) * l.rows[i + 6]; if (r > 1) trunks.push([l.rows[i], l.rows[i + 2], r]) }
  // Both ends lie at the foot of a trunk: the nearest one, on the side from which they come.
  const foot = ([x, z], [a, b]) => { let near = null, far = 13; for (const t of trunks) { const d = Math.hypot(t[0] - x, t[1] - z) - t[2]; if (d < far) { far = d; near = t } } if (!near) return [x, z]; const d = Math.hypot(a - near[0], b - near[1]) || 1; return [near[0] + (a - near[0]) / d * near[2] * .96, near[1] + (b - near[1]) / d * near[2] * .96] }
  points[0] = foot(points[0], points[1]); points[points.length - 1] = foot(points.at(-1), points.at(-2))
  const { long, list } = strand(bypass(points, near), 400), { speed, gap, stops } = LANTERNS, cycle = (long + n * gap) / speed + 34 + stops, door = points.at(-1), rows = rowsOf(n), who = Array.from({ length: n }, (_, i) => ({ p: -1, hidden: 0, fear: 0, wait: 0, step: 0, phase: rng(), brave: rng(.4, 2.6), look: 0, x: 0, z: 0, turn: 0, size: i === n - 1 ? .72 : rng(.86, 1.12), side: rng(-.12, .12) }))
  const spot = (s, o) => { const q = hold(s / long) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(q)), f = q - i, [a, b] = list[i], [c, d] = list[i + 1]; o.x = a + (c - a) * f; o.z = b + (d - b) * f; o.turn = Math.atan2(c - a, d - b); return o }, here = { x: 0, z: 0, turn: 0 }
  // Where do they stop to eat? In the second half of the way, on the side with more room, about a meter beside it.
  const meal = (() => { let best = null; for (let s = .56 * long; s < Math.min(.8 * long, long - 5); s += .6) for (const side of [1, -1]) { spot(s, here); const c = Math.cos(here.turn), q = Math.sin(here.turn), x = here.x + 1.15 * side * c, z = here.z - 1.15 * side * q, y = world.tables.height.at(x, z), price = 6 * (near?.(x, z, .75).length ?? 0) + 2 * Math.abs(y - world.tables.height.at(here.x, here.z)) + (y < .2 ? 9 : 0) + .02 * s; if (!best || price < best.price) best = { s, x, z, price } } return best })(), halts = (meal.s + gap) / speed          // then the second one stands right beside it
  // Its toadstools: where each of them stands, how large it is, and how much of it is there now.
  const toads = Array.from({ length: LANTERNS.toads }, (_, i) => { const a = i * 2.39996, r = .13 + .105 * i; return { x: meal.x + r * Math.sin(a), z: meal.z + r * Math.cos(a), size: 1.02 - .085 * i, turn: a * 3, left: 1 } }), stand = rowsOf(toads.length)
  // How far would number i have come, if nobody had disturbed them? All of them stand still while they eat, and the last one stops before the door for five seconds.
  const plan = (i, t) => { const q = ((t % cycle) + cycle) % cycle, s = speed * (q < halts ? q : Math.max(halts, q - stops)) - i * gap; if (i < n - 1) return s; const stop = long - 1.1; return s < stop ? s : Math.max(stop, s - 5 * speed) }
  const middle = spot(long * .5, { x: 0, z: 0, turn: 0 })
  return {
    key: 'lanterns', of: LANTERNS.region, bodies: walkerBodies(), many: n, motion: WALKERS, luck: Float32Array.from(who.flatMap((w, i) => [rng(), rng(), w.size, i / n])), reach: 62, wide: 22, at: [middle.x, middle.z], door, long, cycle, plan, who, list,
    tend({ t, dt, fresh, guest, lights }) {
      let scare = 1e9; if (guest.speed > .7 || guest.still < .8) for (const w of who) if (w.on) scare = Math.min(scare, guest.far(w.x, w.z)); const alarm = scare < 5.2; let shown = 0, before = 1e9
      const q0 = ((t % cycle) + cycle) % cycle, halted = q0 > halts + .6 && q0 < halts + stops - .9; let eats = 0; if (fresh) for (const m of toads) m.left = q0 < halts ? 1 : hold(.35 + (q0 - halts - stops) / 90)
      who.forEach((w, i) => {
        const s = plan(i, t); if (fresh || s < w.p - 4 || s < 0) { w.p = s; w.hidden = 0; w.fear = 0; w.wait = 0; w.bow = 0 }
        const far = guest.far(w.x, w.z); if (alarm && far < 13 && w.on && !w.fear) { w.wait = .05 + .09 * Math.max(0, far - scare); w.fear = 1 } if (w.wait > 0) w.wait -= dt          // the fright runs along the row
        if (w.fear && w.wait <= 0) { w.hidden = steps(w.hidden, 1, 4.5 * dt); if (!alarm && (w.calm = (w.calm ?? 0) + dt) > 2.4 + w.brave) { w.fear = 0; w.calm = 0 } } else if (!w.fear) w.hidden = steps(w.hidden, w.hidden > .52 && (w.peek = (w.peek ?? 0) + dt) < 1.6 ? .5 : 0, .8 * dt); if (alarm) w.calm = 0; if (w.hidden < .05) w.peek = 0
        // Whoever has lost time hurries, but nobody overtakes.
        const go = w.hidden < .15 ? speed * (s - w.p > .4 ? 2.1 : 1) : 0, next = Math.min(s, w.p + go * dt, before - gap * .7), v = dt > 0 ? (next - w.p) / dt : 0; w.p = fresh ? s : Math.max(w.p, next); before = w.p; w.on = w.p > 0 && w.p < long; spot(w.p, here)
        const c = Math.cos(here.turn), q = Math.sin(here.turn), wob = w.side + .1 * Math.sin(.7 * w.p + i); let x = here.x + wob * c, z = here.z - wob * q; const e = guest.far(x, z); if (e < .8) { x += (x - guest.x) / (e || 1) * (.8 - e); z += (z - guest.z) / (e || 1) * (.8 - e) } w.x = x; w.z = z
        const back = i === n - 1 && long - w.p < 1.25 && long - w.p > .9 ? 1 : 0; w.look = towards(w.look, back ? hold(short(Math.atan2(guest.x - x, guest.z - z) - here.turn), -2.6, 2.6) : 0, dt, 3); w.step = towards(w.step, soft(.05, .4, v), dt, 9); w.phase = (w.phase + v * dt / .62) % 1; const there = halted && w.on && w.hidden < .1 && v < .05 && Math.hypot(meal.x - x, meal.z - z) < 1.95, way = there ? Math.atan2(meal.x - x, meal.z - z) : here.turn; w.turn = fresh ? way : w.turn + short(way - w.turn) * (1 - Math.exp(-(there ? 3 : 6) * dt)); w.bow = towards(w.bow ?? 0, there ? .62 + .38 * Math.sin(2.3 * t + 2 * i) : 0, dt, 5)
        if (there && w.bow > .5) { eats++; const m = toads.reduce((a, b) => b.left > .3 && Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) + 9 * (a.left <= .3) ? b : a); m.left = Math.max(.3, m.left - .13 * dt) }
        const size = w.size * soft(0, .5, w.p) * soft(long, long - .45, w.p); rows.rowA.set([x, z, w.turn, w.hidden > .02 ? w.hidden : -w.bow], 4 * i); rows.rowB.set([w.phase, w.step, (1 - soft(.1, .4, w.hidden)) * (back ? 1.3 : 1), w.on ? size : 0], 4 * i); rows.look = w.look
        if (w.on && i % 4 === 1 && shown < 3 && w.hidden < .4) { shown++; lights.push([x + .3 * c + .2 * q, world.tables.height.at(x, z) + .78 * size, z - .3 * q + .2 * c, .85 * (1 - w.hidden)]) }
      })
      toads.forEach((m, k) => { if (!eats && !halted) m.left = Math.min(1, m.left + .011 * dt); stand.rowA.set([m.x, m.z, m.turn, 1], 4 * k); stand.rowB.set([0, 0, 0, m.size * m.left], 4 * k) }); rows.eats = eats
      return rows
    },
    // The toadstools look just like somebody who hides. But they never look out.
    toads: { ...stand, many: toads.length, luck: Float32Array.from(toads.flatMap((m, k) => [(k * .618) % 1, (k * .414) % 1, m.size, k / toads.length])), at: [meal.x, world.tables.height.at(meal.x, meal.z) + .3, meal.z] },
  }
}
const WALKERS = `
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.w;b.show=step(.02,b.size);b.pose=rowA.w;b.beat=rowB.x*6.2832;float g=land(rowA.xy);
  b.at=vec3(rowA.x,g+b.size*(-.40*smoothstep(0.,1.,b.pose)+.03*abs(sin(b.beat))*rowB.y),rowA.y);face(b,vec3(sin(rowA.z),-.95*max(0.,-rowA.w),cos(rowA.z)),vec3(.07*sin(b.beat)*rowB.y*cos(rowA.z),1.,-.07*sin(b.beat)*rowB.y*sin(rowA.z)));b.glow=rowB.z;b.fresh=.45*step(.5,luck.x);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float s=limb<1.5?1.:-1.,k=sin(b.beat)*s;p.z+=.085*k*rowB.y;p.y+=.05*max(0.,cos(b.beat)*s)*rowB.y;}
  else if(limb<3.5){float a=.16*sin(time*2.1+luck.y*20.)+.12*sin(b.beat)*rowB.y,in_=smoothstep(.15,.6,b.pose);turned(p,n,hip,vec3(1.,0.,0.),a-1.3*in_);p=mix(p,vec3(0.,.4,0.),smoothstep(.45,.8,b.pose));}
  else if(limb<4.5){if(b.pose>.72)p=vec3(0.,.45,0.);float s=step(.965,sin(time*.8+luck.x*40.));p.y=mix(p.y,hip.y,s);}
  else if(limb<5.5)turned(p,n,vec3(0.,.52,0.),vec3(1.,0.,0.),.07*sin(time*1.3+luck.y*30.)-.12*smoothstep(.3,.5,b.pose)*(1.-smoothstep(.55,.8,b.pose)));
  else p.xz*=mix(1.,.45,smoothstep(.3,1.,b.pose));
}`
const walkerBodies = () => [[14, 7, 9, 4], [8, 4, 5, 2]].map(([sides, rings, around, long]) => bodyOf([
  { shape: turned([[0, .42], [.13, .455], [.31, .43], [.335, .475], [.27, .60], [.14, .70], [0, .735]]).sides(sides).steps(rings), limb: 5, marks: 'cap', tint: 'red', shade: 'wine', fade: 'foam' },
  { shape: straw(.075, .06, Math.min(6, around), 2), size: .52, at: [0, .06, 0], tint: 'foam', shade: 'stain', fade: 'petal' },
  { shape: turned([[.20, .07], [.19, .13], [.13, .30], [.075, .46]]).sides(around).steps(long).ridges(around > 6 ? 5 : 0, .08), limb: 6, marks: 'leaf', tint: 'moss', shade: 'deep', fade: 'mint' },
  ...[1, -1].map((s, i) => ({ shape: orb({ size: .13, detail: 0 }), at: [.075 * s, .02, .02], limb: 1 + i, tint: 'stain', shade: 'ink', tone: 'black' })),
  ...[1, -1].map(s => ({ shape: orb({ size: .05, detail: 0 }), at: [.062 * s, .375, .105], limb: 4, hip: [0, .375, 0], tint: 'light', fade: 'light', glow: .95 })),
  { shape: tube([[.13, .28, .06], [.24, .34, .16], [.27, .62, .20], [.24, .82, .28], [.24, .78, .36]], .014).sides(3).steps(long + 2), limb: 3, hip: [.13, .3, .06], tint: 'ink', shade: 'ink', tone: 'black' },
  { shape: orb({ size: .15, detail: sides > 9 ? 1 : 0 }), at: [.24, .67, .36], limb: 3, hip: [.13, .3, .06], tint: 'sun', shade: 'flower', fade: 'light', glow: [.12, .95] },
]))
// #endregion

// ---------------------------------------------------------------- the Hollow: those who stand still

// #region strangers
// Seven of them stand along the walls, tall, without a face, with one large eye. While somebody looks at them, they do not move at all. As soon as he looks away, they come nearer. Every time he turns around they stand somewhere else, and closer.
// And when they are so near that he could touch them, and he has looked away once more, a small light lies on the ground before him, and all of them are back at the wall. That is all they wanted.
export const STRANGERS = { region: 'hollow', many: 7, near: [9.5, 6.4, 4.2, 2.6] }
export function strangers(world, { seed = 1 }) {
  const place = world.places.find(p => p.key === STRANGERS.region), [cx, cz] = place.middle, n = STRANGERS.many, rng = random('strangers' + seed), height = (x, z) => world.tables.height.at(x, z), rows = rowsOf(n), floor = height(cx + 9.5, cz)
  // Homes: as far out as the floor goes, in a ring around the pond.
  const homes = Array.from({ length: n }, (_, i) => { const a = TAU * (i + .5) / n + rng(-.2, .2); let r = 8; while (r < 19 && Math.abs(height(cx + (r + .8) * Math.sin(a), cz + (r + .8) * Math.cos(a)) - floor) < 1.4) r += .4; r -= .9; return [cx + r * Math.sin(a), cz + r * Math.cos(a), a + Math.PI] })
  const who = homes.map(([x, z, a], i) => ({ x, z, turn: a, home: [x, z, a], lean: 0, yaw: 0, pitch: 0, blink: 0, size: rng(.88, 1.18), own: TAU * i / n + rng(-.3, .3) })), s = { stage: 0, back: 0, last: -9, gift: null, given: false }
  return {
    key: 'strangers', of: STRANGERS.region, bodies: strangerBodies(), many: n, motion: STRANGE, luck: Float32Array.from(who.flatMap(w => [rng(), rng(), w.size, 0])), reach: 46, wide: 22, at: [cx, cz], homes, who, state: s,
    tend({ t, dt, fresh, guest, lights }) {
      const inside = guest.far(cx, cz) < 21 && guest.y < floor + 7; if (fresh) { Object.assign(s, { stage: 0, back: 0, last: -9 }); for (const w of who) { [w.x, w.z, w.turn] = w.home; w.away = 0; w.moved = 0 } }
      // Who is in his picture? Whoever has come a good deal nearer since he saw it the last time makes them all bolder.
      const seen = who.map(w => guest.sees(w.x, height(w.x, w.z) + 1.4, w.z, .10) && guest.far(w.x, w.z) < 40); let found = false, close = 0; who.forEach((w, i) => { if (seen[i]) { if (w.moved > 1.5) found = true; w.away = w.moved = 0 } else w.away += dt; if (guest.far(w.x, w.z) < 5.2) close += seen[i] ? -9 : 1 })
      if (found && inside && !s.given && t - s.last > 1.6) { s.last = t; s.stage = Math.min(STRANGERS.near.length, s.stage + 1) } if (!inside) s.stage = Math.max(0, s.stage - dt * .05)
      // The last time that he looks away, they put down what they have brought.
      s.back = inside && !s.given && s.stage >= STRANGERS.near.length && close >= 3 ? s.back + dt : 0; if (s.back > .9) { s.given = true; const [dx, , dz] = guest.look, l = Math.hypot(dx, dz) || 1; s.gift = [guest.x - dx / l * 1.5, guest.z - dz / l * 1.5]; s.since = 0 }
      const ring = STRANGERS.near[Math.min(STRANGERS.near.length - 1, Math.floor(s.stage))]
      who.forEach((w, i) => {
        // Where would it like to stand? On a circle around him, behind his back, each of them in a direction of its own. Or at home.
        const back = Math.atan2(-guest.look[0], -guest.look[2]), a = back + short(w.own) * .42, come = inside && !s.given, goal = come ? [guest.x + ring * (1 + .16 * (i % 3)) * Math.sin(a), guest.z + ring * (1 + .16 * (i % 3)) * Math.cos(a)] : w.home
        if (!seen[i] && w.away > .35) {
          const dx = goal[0] - w.x, dz = goal[1] - w.z, d = Math.hypot(dx, dz), go = Math.min(d, (s.given ? 9 : 4.2) * dt), x = w.x + dx / (d || 1) * go, z = w.z + dz / (d || 1) * go; if (Math.abs(height(x, z) - height(w.x, w.z)) < .45 * Math.max(.05, go) + .12 && height(x, z) > -.35 && who.every((o, j) => j === i || Math.hypot(o.x - x, o.z - z) > 1.1 || Math.hypot(o.x - w.x, o.z - w.z) < Math.hypot(o.x - x, o.z - z))) { w.moved += Math.hypot(x - w.x, z - w.z); w.x = x; w.z = z }
          const face = inside ? Math.atan2(guest.x - w.x, guest.z - w.z) : w.home[2]; w.turn += short(face - w.turn) * (1 - Math.exp(-5 * dt)); w.lean = towards(w.lean, come ? hold(1.15 - .12 * guest.far(w.x, w.z)) : 0, dt, 3); w.yaw = 0; w.pitch = inside ? Math.atan2(guest.y - height(w.x, w.z) - 2, Math.max(1, guest.far(w.x, w.z))) : 0; w.blink = 0
        } else { w.yaw = towards(w.yaw, inside ? hold(short(Math.atan2(guest.x - w.x, guest.z - w.z) - w.turn), -1.3, 1.3) : 0, dt, s.given ? 2 : .45); w.blink = towards(w.blink, Math.sin(.31 * t + 2 * i) > .97 ? 1 : 0, dt, 9) }          // only the eye goes with him, very slowly. When all is done, it hurries more
        rows.rowA.set([w.x, w.z, w.turn, w.lean], 4 * i); rows.rowB.set([w.yaw, hold(w.pitch, -.7, .5), w.blink, 1], 4 * i)
      })
      if (s.gift) { s.since += dt; lights.push([s.gift[0], height(...s.gift) + .16 + .03 * Math.sin(1.3 * t), s.gift[1], .75 * soft(0, 1.5, s.since)]) }
      return rows
    },
  }
}
const STRANGE = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=luck.z;b.at=vec3(rowA.x,land(rowA.xy)-.03,rowA.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));b.pose=rowA.w;b.glow=1.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb>1.5&&limb<4.5){
    if(limb>3.5)turned(p,n,vec3(0.),vec3(1.,0.,0.),1.25*rowB.z);turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowB.y);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.x);p+=hip;
  }
  float h=max(0.,p.y)/2.;p.z+=.62*b.pose*h*h;p.y-=.16*b.pose*h*h;p.x+=.05*sin(luck.x*9.+h*3.)*h;if(limb>4.5)p.z+=.34*b.pose*smoothstep(1.35,.75,p.y);
}`
// A round eye, nearly flat: a disc that looks ahead.
const disc = (r, sides) => ({ triangles: Array.from({ length: sides }, (_, i) => { const at = k => [r * Math.sin(TAU * k / sides), r * Math.cos(TAU * k / sides), 0]; return [[0, 0, .10 * r], at(i + 1), at(i)] }), along: ([x, y]) => Math.hypot(x, y) / r })
const strangerBodies = () => [[14, 13, 2, 11], [8, 7, 1, 6]].map(([sides, rings, detail, folds]) => bodyOf([
  { shape: turned([[.34, 0], [.30, .10], [.24, .5], [.23, .9], [.25, 1.25], [.17, 1.55], [.085, 1.78], [.07, 1.9]]).sides(sides).steps(rings).ridges(5, .07, .8), limb: 1, marks: 'skin', tint: 'deep', shade: 'ink', fade: 'under', tone: 'strokes' },
  { shape: orb({ size: .52, detail }), limb: 2, hip: [0, 2.06, .02], marks: 'skin', tint: 'deep', shade: 'ink', fade: 'deep', tone: 'strokes' },
  { shape: disc(.205, sides), at: [0, .01, .212], limb: 2, hip: [0, 2.06, .02], tint: 'light', fade: 'foam', shade: 'petal', tone: 'white', glow: .85 }, { shape: disc(.135, sides), at: [0, .01, .238], limb: 2, hip: [0, 2.06, .02], tint: 'flower', fade: 'sun', shade: 'wine', marks: 'agate', grain: .5, glow: .5 },
  { shape: disc(.066, 8), at: [0, .01, .256], limb: 2, hip: [0, 2.06, .02], tint: 'ink', shade: 'ink', tone: 'black' },
  { shape: turned([[.275, -.02], [.27, .06], [.21, .18], [.11, .255], [0, .275]]).sides(sides).steps(4), tilt: -34, limb: 4, hip: [0, 2.06, .02], marks: 'skin', tint: 'deep', shade: 'ink', fade: 'deep' },
  ...[1, -1].map(s => ({ shape: tube([[.2 * s, 1.3, .02], [.3 * s, 1.0, .06], [.27 * s, .66, .12], [.22 * s, .42, .2]], u => .034 - .02 * u).sides(4).steps(folds >> 1), limb: 5, tint: 'deep', shade: 'ink', tone: 'black' })),
]))
// #endregion

// ---------------------------------------------------------------- the shell: whoever goes ahead

// #region echo
// On the ledge of the shell somebody walks ahead of us, always just where the wall takes him away: a hat, a coat, a staff with a lamp. Who stops, sees him come back a few steps and look. Who hurries, sees him hurry. Nobody has ever reached him. He looks very much like us.
// Seen from below, or by nobody, he walks up and down the shell by the clock, and his lamp is the light that one sees at night.
export function echo(world) {
  const down = -world.options.water, low = .32, high = 3.36, s = { t: 1, v: 0, turn: 0, phase: 0, step: 0, raised: 0, on: false }, rows = rowsOf(1), usual = t => lerp(low, high, .5 - .5 * Math.cos(TAU * t / 620)), where = (k, far = .58) => onLedge(k, far)
  return {
    key: 'echo', of: 'whorl', bodies: echoBodies(), many: 1, motion: ECHO, luck: Float32Array.of(.3, .6, 1.12, 0), reach: 260, wide: 3, at: [0, 0], state: s, usual, where,
    tend({ t, dt, fresh, guest, lights }) {
      const up = standing(guest.x, guest.z), here = up && Math.abs(up.y + down - (guest.y - 1.6)) < 4 && up.t < SPIRAL.turns - .02 ? up.t : null; if (fresh) { s.t = usual(t); s.v = 0 }
      const mid = (inner(s.t) + outer(s.t)) / 2, round = TAU * mid; let goal = usual(t), most = 2.2, peeks = 0
      if (here !== null) {
        // The wall hides whoever is about a fifth of a turn away. He stays where one can just see him, and goes on as soon as we come.
        peeks = soft(7, 9, guest.still); goal = here + (s.goes ? .235 : lerp(.158, .118, peeks)); const gap = s.t - here; if (gap < .134 && guest.still < 4) s.goes = true; if (gap > .222) s.goes = false; most = s.goes ? 4.6 : 2.6; if (gap < -.05 || gap > .7) { s.t = here + .25 }          // he has come from another part of the shell, while nobody could see it
        if (goal > high) { goal = high + .3; most = 5 }
      }
      const v = hold((goal - s.t) * round * .9, -most, most); s.v = towards(s.v, Math.abs(goal - s.t) * round < .15 ? 0 : v, dt, 3); s.t = Math.max(low, s.t + s.v * dt / round); s.on = s.t < high + .08; const [x, , z] = where(s.t), [a, , b] = where(s.t + .004), ahead = Math.atan2(a - x, b - z), walks = Math.abs(s.v) > .25, face = walks ? ahead + (s.v < 0 ? Math.PI : 0) : here !== null && peeks > .3 ? Math.atan2(guest.x - x, guest.z - z) : ahead
      s.turn = fresh ? face : s.turn + short(face - s.turn) * (1 - Math.exp(-3.5 * dt)); s.phase = (s.phase + Math.abs(s.v) * dt / 1.3) % 1; s.step = towards(s.step, soft(.1, 1, Math.abs(s.v)), dt, 6); s.raised = towards(s.raised, here !== null && !walks ? peeks : 0, dt, 2); s.x = x; s.z = z
      rows.rowA.set([x, z, s.turn, s.raised], 0); rows.rowB.set([s.phase, s.step, 1, s.on ? 1 : 0], 0); if (s.on) lights.push([x + .42 * Math.cos(s.turn), world.tables.height.at(x, z) + 1.62 + .3 * s.raised, z - .42 * Math.sin(s.turn), 1]); return rows
    },
  }
}
const ECHO = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=luck.z*rowB.w;b.show=step(.02,b.size);b.beat=rowB.x*6.2832;b.at=vec3(rowA.x,land(rowA.xy)+.045*abs(sin(b.beat))*rowB.y,rowA.y);float a=.05*sin(b.beat)*rowB.y;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(a*cos(rowA.z)+.10*rowB.y*sin(rowA.z),1.,-a*sin(rowA.z)+.10*rowB.y*cos(rowA.z)));b.pose=rowA.w;b.glow=1.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<1.5){float h=1.-smoothstep(0.,.7,p.y);p.z-=.16*h*h*rowB.y*(1.+.4*sin(b.beat));p.x+=.03*h*sin(time*1.4+p.z*5.);}
  else{turned(p,n,hip,vec3(1.,0.,0.),-.12*rowB.y*sin(b.beat)-.10*b.pose);p.y+=.26*b.pose;if(limb>2.5)p.xz+=.03*vec2(sin(time*2.3),cos(time*1.9));}
}`
const echoBodies = () => [bodyOf([
  { shape: turned([[.05, 0], [.27, .02], [.25, .2], [.17, .52], [.13, .68], [.09, .76]]).ridges(7, .07).sides(21).steps(10), limb: 1, marks: 'skin', tone: 'strokes', tint: 'flower', shade: 'wine', fade: 'petal' },
  { shape: orb({ size: .2, detail: 1 }), at: [0, .74, 0], tint: 'ink', shade: 'ink', tone: 'black' }, { shape: turned([[.42, .0], [.40, .03], [.2, .12], [.06, .25], [0, .3]]).ridges(9, .03).sides(27).steps(6), at: [0, .86, 0], tilt: -6, marks: 'agate', tint: 'straw', shade: 'stain', fade: 'light' },
  { shape: tube([[-.17, 0, 0], [.17, 0, 0]], .085).sides(8).steps(2), at: [0, .56, -.2], marks: 'bark', tint: 'mint', shade: 'under' }, { shape: tube([[.34, 0, 0], [.36, .8, 0], [.34, 1.45, .02], [.34, 1.55, .14]], .017).sides(5).steps(8), limb: 2, hip: [.34, .5, 0], tint: 'bark', shade: 'ink', tone: 'black' },
  { shape: orb({ size: .15, detail: 1 }), at: [.34, 1.40, .14], limb: 3, hip: [.34, .5, 0], tint: 'flower', fade: 'light', glow: 1 },
])]
// #endregion

// ---------------------------------------------------------------- the terraces: those who dig

// #region delvers
// Nine holes in a level place, and five who live in them. They hold their crowns into the wind and catch what falls. Whoever comes near sees them go down, one after the other, and then they come up again: behind him. Wherever he looks, they are not.
// Whoever keeps still for a while has all of them around him, in a ring, with their crowns wide open.
export const DELVERS = { region: 'terraces', near: [-30, 14], holes: 9, many: 5 }
export function delvers(world, { seed = 1, breath }) {
  const height = (x, z) => world.tables.height.at(x, z), [cx, cz] = levelSpot(world, DELVERS.region, DELVERS.near, { room: 5, within: 22, ways: [3.5, 9] }), n = DELVERS.holes, rng = random('delvers' + seed), rows = rowsOf(n), holes = Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + rng(-.25, .25), r = i ? 1.6 + 1.25 * Math.sqrt(i) : 0; return [cx + r * Math.sin(a), cz + r * Math.cos(a)] }), deep = holes.map(([x, z]) => pooled(height(x, z) + world.options.water))          // some of the holes lie in a pool, and their rims look out of the water
  const who = Array.from({ length: DELVERS.many }, (_, i) => ({ hole: (i * 2 + 1) % n, up: 1, wait: 0, seen: 0, turn: rng(TAU), brave: rng(.5, 1.6), crown: .7 }))
  return {
    key: 'delvers', of: DELVERS.region, bodies: delverBodies(), many: n, motion: DIGS, luck: Float32Array.from(holes.flatMap(() => [rng(), rng(), rng(.85, 1.2), 0])), reach: 58, wide: 9, at: [cx, cz], holes, who,
    tend({ t, dt, fresh, guest }) {
      const calm = guest.still > 9 && guest.far(cx, cz) < 9, taken = h => who.some(w => w.hole === h), wide = breath.answer(cx, cz, t)
      who.forEach((w, i) => {
        const [x, z] = holes[w.hole], far = guest.far(x, z), looked = guest.sees(x, height(x, z) + .6, z, -.42) && far < 11; w.seen = looked ? w.seen + dt : Math.max(0, w.seen - 2 * dt)
        const hides = !calm && (far < 3.4 || far < 9.5 && w.seen > .5 * w.brave + .25) && guest.still < 9; if (fresh) { w.up = 1; w.wait = 0 }
        if (w.wait > 0) {          // below the ground, on the way to another hole
          w.wait -= dt; w.up = 0; if (w.wait <= 0) {
            const free = holes.map((_, h) => h).filter(h => !taken(h)), price = h => { const [a, b] = holes[h], d = guest.far(a, b), back = guest.sees(a, height(a, b) + .5, b, .1); return calm ? d + (d < 1.4 ? 20 : 0) : (back ? 30 : 0) + Math.abs(d - 5) + (d < 3.8 ? 12 : 0) + rng() }; free.sort((a, b) => price(a) - price(b)); w.hole = free[0] ?? w.hole; w.seen = 0; const [a, b] = holes[w.hole]; w.turn = Math.atan2(guest.x - a, guest.z - b)
          }
        } else if (hides) { w.up = steps(w.up, 0, 5.5 * dt); if (w.up <= 0) w.wait = .9 + w.brave }
        else { const [a, b] = holes[w.hole], own = calm && w.up > .9 && guest.far(a, b) > 6.5 && i % 2 === Math.floor(t) % 2; if (own) { w.wait = .8; w.up = 0 } w.up = steps(w.up, 1, (calm ? .9 : .55) * w.brave * dt) }
        w.crown = towards(w.crown, Math.max(calm ? 1.25 : .62, 1.1 * wide), dt, 1.6); const near = far < 14 || calm, face = near ? Math.atan2(guest.x - holes[w.hole][0], guest.z - holes[w.hole][1]) : 1.36 + .2 * Math.sin(.2 * t + i); w.turn += short(face - w.turn) * (1 - Math.exp(-2.2 * dt))          // into the wind, or towards us
      })
      holes.forEach(([x, z], h) => { const w = who.find(q => q.hole === h); rows.rowA.set([x, z, w?.turn ?? 0, w ? soft(0, 1, w.up) : 0], 4 * h); rows.rowB.set([w?.crown ?? .5, w && w.up > .95 ? 1 : 0, deep[h], 1], 4 * h) }); return rows
    },
  }
}
const DIGS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=luck.z*1.15;b.at=vec3(rowA.x,land(rowA.xy)+rowB.z,rowA.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));b.pose=rowA.w;b.beat=.08*sin(time*.9+luck.x*20.);b.glow=1.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float down=1.-b.pose,sway=b.beat*b.pose;
  if(limb>1.5&&limb<2.5){float a=p.y,w=hip.x;p-=vec3(0.,1.02,.2);p.y+=1.02;p.z+=.2;vec3 o=vec3(0.,1.04,.16),q=p-o;float l=length(q.xz);vec2 d=l>1e-4?q.xz/l:vec2(0.,1.);float open=mix(.22,1.,clamp(rowB.x,0.,1.3)*b.pose),r=length(q);float up_=q.y;q.xz=d*l*open;q.y=up_*(1.35-.35*open);p=o+q;p.x+=.05*sin(time*2.6+w*3.+luck.y*9.)*l;}
  float h=max(0.,p.y);p.x+=sway*h;p.z+=.12*sin(time*.7+luck.y*20.)*h*h*.3*b.pose;p.y-=1.75*down*down;if(p.y<-.10&&limb>.5){p=vec3(0.,-.12,0.);}
}`
const delverBodies = () => [[12, 7, 11, 5], [7, 4, 7, 3]].map(([sides, rings, feathers, around]) => bodyOf([
  { shape: turned([[.80, -.55], [.60, -.06], [.46, .08], [.24, .19], [.15, .15], [.11, -.10]]).rough(.2, .12).sides(sides).steps(6), marks: 'stone', tint: 'petal', shade: 'stain', fade: 'foam' },
  { shape: tube([[0, -.2, 0], [.03, .1, 0], [-.04, .52, -.10], [.02, .92, 0], [0, 1.03, .14], [0, .98, .30]], u => .095 - .035 * u + .055 * Math.max(0, u - .8)).ridges(3, .05, 12).sides(around + 2).steps(rings * 2), limb: 1, marks: 'agate', grain: .6, tint: 'mint', shade: 'deep', fade: 'petal' },
  ...Array.from({ length: feathers }, (_, i) => ({ shape: blade({ length: .62, width: .17, curl: .8, belly: .6, fold: .1 }).steps(sides > 9 ? 4 : 2), at: [0, 1.02, .06], turn: 360 * i / feathers, tilt: 48 + 16 * (i % 2), limb: 2, hip: [i, 0, 0], dye: 2, marks: 'veil', tint: 'flower', shade: 'red', fade: 'light' })),
  ...[1, -1].map(s => ({ shape: orb({ size: .10, detail: 0 }), at: [.085 * s, 1.08, .20], limb: 3, dye: 3, tint: 'light', fade: 'light', glow: .8 })),
], [{ marks: 'stone', tint: 'petal', shade: 'stain', fade: 'foam' }, { marks: 'agate', grain: .6, tint: 'mint', shade: 'deep', fade: 'petal' }, { marks: 'veil', tint: 'flower', shade: 'red', fade: 'light' }, { tint: 'light', fade: 'light', glow: .8 }]))
// #endregion

// ---------------------------------------------------------------- the landing: the one who draws

// #region scribe
// Between two breaths somebody small draws a spiral into the sand: three and a half turns, and every turn smaller than the last one, always by the same share. It carries a shell on its back that looks the same. When it has come to the middle it sits there and looks at the mountain. Then the breath comes, the wind smooths the sand, and it goes on elsewhere.
// Whoever steps on the drawing sees it draw in its legs. Whoever stands still for a while gets a circle around his own feet.
export const SCRIBE = { region: 'landing', spots: [[9.6, 6.6], [18.5, 3], [14, -5.5]], wide: 3.5, turns: 3.5, shrink: .7, many: 300 }
const COILS = u => { const t = SCRIBE.turns * u, r = SCRIBE.wide * SCRIBE.shrink ** t, a = 4.1 + TAU * t; return [r * Math.sin(a), r * Math.cos(a), r, a] }
export function scribe(world, { seed = 1, breath }) {
  const spots = SCRIBE.spots.map(at => levelSpot(world, SCRIBE.region, at, { room: 3.6, within: 7, ways: [4.6, 30] })), height = (x, z) => world.tables.height.at(x, z), rows = rowsOf(1), s = { p: 0, x: 0, z: 0, turn: 0, hidden: 0, phase: 0, step: 0, ring: null, spot: 0, look: 0 }
  // How long is the line up to a share u of all turns? It goes at the same speed everywhere.
  const table = [0]; for (let i = 1; i <= 400; i++) { const a = COILS((i - 1) / 400), b = COILS(i / 400); table.push(table[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])) } const long = table[400], share = m => { let i = 1; while (i < 400 && table[i] < m) i++; return (i - 1 + (m - table[i - 1]) / (table[i] - table[i - 1])) / 400 }
  const sketch = { drawn: 0, fades: 0, at: [0, 0], ring: [0, 0, 0, 0] }, plan = t => { const gone = breath.out(t), since = gone > 1e5 ? t + breath.every - breath.first : gone; return { since: ((since % breath.every) + breath.every) % breath.every, spot: Math.floor((t - breath.first) / breath.every + 1) } }
  return {
    key: 'scribe', of: SCRIBE.region, bodies: scribeBodies(), many: 1, motion: CRAWLS, luck: Float32Array.of(.4, .3, 1, 0), reach: 64, wide: 3, at: spots[0], spots, state: s, sketch, share, long,
    tend({ t, dt, fresh, guest }) {
      const { since, spot } = plan(t), k = ((spot % 3) + 3) % 3, [cx, cz] = spots[k], due = long * hold((since - 34) / (breath.every - 34 - 26)); if (fresh || k !== s.spot) { s.spot = k; s.p = due; const [a, b] = COILS(share(due)); s.x = cx + a; s.z = cz + b; s.ring = null; sketch.ring[3] = 0 }
      const far = guest.far(s.x, s.z), scared = far < 2.6 && guest.still < 1; s.hidden = steps(s.hidden, scared ? 1 : 0, (scared ? 6 : .5) * dt); let gx, gz, fast = .46
      // Somebody stands there and does not move. That is something new, and it gets a line, too.
      if (!s.ring && guest.still > 8 && guest.far(cx, cz) < 7.5 && s.hidden < .1 && since > 34) { s.ring = { at: [guest.x, guest.z], a: Math.atan2(s.x - guest.x, s.z - guest.z), done: 0 }; sketch.ring = [guest.x, guest.z, s.ring.a, 0] } if (s.ring && s.ring.done < 1 && guest.far(...s.ring.at) > .9) s.ring = { ...s.ring, done: 1, left: true }
      if (s.ring && s.ring.done < 1) { const { at, a, done } = s.ring, q = a + TAU * done, r = 1.12, tx = at[0] + r * Math.sin(q), tz = at[1] + r * Math.cos(q); if (Math.hypot(tx - s.x, tz - s.z) < .12 && s.hidden < .2) s.ring.done = Math.min(1, done + .42 * dt / (TAU * r)); gx = tx; gz = tz; fast = .62; sketch.ring[3] = s.ring.done }
      else { const [a, b] = COILS(share(s.p)); gx = cx + a; gz = cz + b; const near = Math.hypot(gx - s.x, gz - s.z) < .15; if (near && s.hidden < .2) s.p = Math.min(due, s.p + (due - s.p > .5 ? .7 : .4) * dt); if (due - s.p > .5 || !near) fast = .72 }
      const dx = gx - s.x, dz = gz - s.z, d = Math.hypot(dx, dz), go = s.hidden < .2 ? Math.min(d, fast * dt) : 0; if (d > 1e-4) { s.x += dx / d * go; s.z += dz / d * go } const v = dt > 0 ? go / dt : 0, ends = s.p > long - .05 && !(s.ring && s.ring.done < 1)
      const face = ends ? Math.atan2(-s.x, -s.z) : d > .01 ? Math.atan2(dx, dz) : s.turn; s.turn += short(face - s.turn) * (1 - Math.exp(-(ends ? 1.4 : 5) * dt)); s.phase = (s.phase + v * dt / .34) % 1; s.step = towards(s.step, soft(.02, .2, v), dt, 8); s.look = towards(s.look, far < 7 && !ends ? hold(short(Math.atan2(guest.x - s.x, guest.z - s.z) - s.turn), -1.2, 1.2) : 0, dt, 2)
      sketch.drawn = share(s.p); sketch.fades = since < 34 ? soft(0, 30, since) : 0; if (since < 34) { sketch.drawn = 1; const before = spots[((k - 1) % 3 + 3) % 3]; sketch.at = before } else sketch.at = [cx, cz]; if (since < 30) sketch.ring[3] = Math.max(0, sketch.ring[3] - dt * .05)
      rows.rowA.set([s.x, s.z, s.turn, s.hidden], 0); rows.rowB.set([s.phase, s.step, s.look, ends ? 1 : 0], 0); return rows
    },
  }
}
const CRAWLS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=.95;b.pose=rowA.w;b.beat=rowB.x*6.2832;vec2 f=vec2(sin(rowA.z),cos(rowA.z));float g=land(rowA.xy),s=(land(rowA.xy+f*.3)-land(rowA.xy-f*.3))/.6;b.at=vec3(rowA.x,g+b.size*(.012*abs(sin(b.beat*2.))*rowB.y-.13*b.pose),rowA.y);face(b,vec3(f.x,s,f.y),vec3(0.,1.,0.));b.glow=1.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float s=limb<1.5?1.:-1.,k=sin(b.beat)*s,far=smoothstep(.12,.42,abs(p.x));p.z+=.07*k*far*rowB.y;p.y+=.06*max(0.,cos(b.beat)*s)*far*rowB.y;p.xz*=mix(1.,.45,b.pose);}
  else if(limb<3.5){float h=smoothstep(.1,.5,p.y);turned(p,n,vec3(0.,.1,.3),vec3(0.,1.,0.),rowB.z*h);turned(p,n,vec3(0.,.1,.3),vec3(1.,0.,0.),-.30*rowB.w+.08*sin(time*1.7+p.x*9.));p=mix(p,vec3(0.,.12,.12),smoothstep(.1,.8,b.pose));}
  else if(limb<4.5)p.x+=.05*sin(time*3.+p.z*8.)*max(0.,-p.z-.2);
  else turned(p,n,vec3(0.,.1,0.),vec3(1.,0.,0.),-.06-.05*sin(b.beat)*rowB.y);
}`
const scribeBodies = () => { const tier = (r, y, h, x, z) => ({ shape: turned([[r * .82, 0], [r * 1.06, h * .10], [r * .96, h * .5], [r * .90, h * .86], [r * 1.04, h * .98], [r * .7, h * 1.04], [0, h]]).ridges(9, .03, 2).sides(16).steps(8), at: [x, y, z], tilt: -8, limb: 5, dye: 0 }), leg = (s, z) => { const a = [.14 * s, .13, z], b = [.33 * s, .24, z * 1.3], c = [.46 * s, 0, z * 1.6], w = .026; return [[a, [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w]], [[b[0], b[1], b[2] - w], c, [b[0], b[1], b[2] + w]]] }
  return [bodyOf([
    tier(.36, .12, .24, 0, -.04), tier(.26, .35, .20, .012, -.075), tier(.17, .54, .16, .02, -.105), { shape: turned([[.09, 0], [.05, .10], [0, .15]]).sides(8).steps(2), at: [.024, .69, -.125], tilt: -8, limb: 5, dye: 0 },
    { shape: orb({ size: .42, detail: 1 }), at: [0, .13, .06], size: [.82, .5, 1.35], dye: 1 }, ...[[1, .17, 1], [1, -.02, 2], [1, -.2, 1], [-1, .17, 2], [-1, -.02, 1], [-1, -.2, 2]].map(([s, z, limb]) => ({ shape: leg(s, z), limb, dye: 2 })),
    ...[1, -1].flatMap(s => [{ shape: tube([[.05 * s, .14, .28], [.09 * s, .32, .36], [.10 * s, .46, .37]], .018).sides(4).steps(3), limb: 3, dye: 1 }, { shape: orb({ size: .085, detail: 0 }), at: [.10 * s, .48, .375], limb: 3, dye: 3 }]),
    { shape: tube([[0, .14, -.22], [0, .10, -.42], [.02, .02, -.62], [0, 0, -.72]], u => .045 - .03 * u).sides(5).steps(6), limb: 4, dye: 1 },
  ], [{ tint: 'petal', shade: 'range', fade: 'foam', marks: 'stone', tone: 'rings' }, { tint: 'flower', shade: 'wine', fade: 'petal', marks: 'skin' }, { tint: 'wine', shade: 'ink', tone: 'black' }, { tint: 'light', fade: 'light', glow: .7 }])] }
// The line: small ridges of dark sand, one behind the other, along the spiral and along the circle. Where they are follows from their numbers, and how many of them are there from two uniforms.
export const LINE = `
uniform vec4 sketch_,ring_;uniform vec2 fades_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float u,r,a,there,next;bool round_=luck.w>.86;vec2 c;
  if(round_){u=(luck.w-.86)/.14;r=1.12;a=ring_.z+6.28319*u;c=ring_.xy;there=smoothstep(u-.01,u+.01,ring_.w);next=7.04/(many_*.14);}
  else{u=clamp(-log(1.-luck.w/.86*.71302)/1.248362,0.,1.);r=3.5*exp(-1.248362*u);a=4.1+21.99115*u;c=sketch_.xy;there=smoothstep(u-.002,u+.002,sketch_.z)*(1.-fades_.x);next=43.96/(many_*.86);}          // the same distance from ridge to ridge, although every turn is shorter
  vec2 w=c+r*vec2(sin(a),cos(a));b.at=vec3(w.x,land(w)+.004,w.y);b.size=1.;b.show=step(.02,there)*step(distance(b.at,eye),60.);vec3 up_=normalize(vec3(land(w-vec2(.3,0.))-land(w+vec2(.3,0.)),.6,land(w-vec2(0.,.3))-land(w+vec2(0.,.3))));face(b,vec3(cos(a),0.,-sin(a)),up_);b.pose=there;b.beat=next;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){p.z*=b.beat*1.35;p.x*=.75+.5*luck.x;p.y*=b.pose*(.7+.6*luck.y);}`
export const lineBody = () => { const w = .085, h = .055, at = (x, y, z) => [x, y, z]; return [bodyOf([{ shape: [[at(-w, -.01, -.5), at(0, h, .5), at(0, h, -.5)], [at(-w, -.01, -.5), at(-w, -.01, .5), at(0, h, .5)], [at(0, h, -.5), at(0, h, .5), at(w, -.01, .5)], [at(0, h, -.5), at(w, -.01, .5), at(w, -.01, -.5)]], limb: 1, tint: 'stain', shade: 'wine', fade: 'stain', tone: 'specks' }])] }
// #endregion
