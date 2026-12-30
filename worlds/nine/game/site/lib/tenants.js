// Who lives in the corners of a floor. Nobody has ever counted them. In the dark there are eyes in every niche: they look after whoever has passed, blink, and close as soon as a lamp hits them or somebody runs. Some of them belong to tenants, small and shy ones with a coat of lint and wire.
// Everybody here reacts to four numbers of the world, world.now.dark: is this place lit, is the great lamp here, how still is the visitor, and how loud. The lamp closes them, and the dark opens them.
import { aloft, part, random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { orb, tube, turned } from './shapes.js'
import { clockOf, gaze } from './giants.js'
import { DARK, handLight } from './dark.js'
import { filming } from './filming.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, fract = v => v - Math.floor(v), short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))

// #region dark
// The shared darkness of a floor (dark.js): lamp, flare, calm, noise, and the questions lit(x, y, z) and awake(x, z, luck).
export const darkOf = world => world?.now?.dark ?? DARK
// What everybody wants to know about whoever walks here: where he is, where he looks, how fast he goes, and for how many seconds he has stood still.
export class Guest {
  constructor() { Object.assign(this, { x: 1e6, y: 0, z: 1e6, look: [0, 0, 1], speed: 0, still: 0, here: null }) }
  step(from, look, dt) {
    const [x, y, z] = from; if (!this.here || dt <= 0 || Math.hypot(x - this.x, z - this.z) > 6) { this.still = this.here && dt <= 0 ? this.still : this.here ? 0 : 9; this.speed = 0; this.here = [x, z] } else this.speed = towards(this.speed, Math.hypot(x - this.x, z - this.z) / dt, dt, 5)
    if (Math.hypot(x - this.here[0], z - this.here[1]) > .3) { this.here = [x, z]; this.still = 0 } else this.still += dt; this.x = x; this.y = y; this.z = z; if (look) { const d = [look[0] - x, look[1] - y, look[2] - z], l = Math.hypot(...d) || 1; this.look = [d[0] / l, d[1] / l, d[2] / l] } return this
  }
  // How far in front of him is a point? 1: he looks straight at it, 0: it lies beside him, below 0: he has passed it.
  ahead(x, y, z) { const dx = x - this.x, dy = y - this.y, dz = z - this.z, d = Math.hypot(dx, dy, dz) || 1e-3; return (dx * this.look[0] + dy * this.look[1] + dz * this.look[2]) / d }
}
// What all of them hand over to the picture: lights that they carry (stage.lent), where they can be heard and how loud (heard = { grazers: [x, y, z, loud, high], … }), and what they have just said (says = [[word, x, y, z], …]). Whoever asks for a new moment first turns the page, and the last one can be read as a whole: lentLast, heardLast, saysLast.
export function swapped(stage, t) { if (stage.lentAt === t) return; stage.lentAt = t; stage.lentLast = stage.lent ?? []; stage.lent = []; stage.heardLast = stage.heardNow ?? {}; stage.saysLast = stage.saysNow ?? []; stage.heardNow = {}; stage.saysNow = [] }
// Behind a red glass a lamp frightens nobody, and it calls no moths either: they do not see red.
export const glares = lamp => lamp.on && !(lamp.red > .5)
// While a tone runs over the floor (dark.tone, for four seconds), nobody hears anything else, and nobody runs away. heeds: where it was struck. whole: the state itself, for whoever writes something into it.
const underTone = (dark, t) => { const n = dark.tone, age = n ? t - n.t : -1; return age >= 0 && age < 4 ? Object.assign(Object.create(dark), { noise: 0, heeds: n.at, whole: dark }) : dark }
// A part that stands nowhere. It keeps some crowds for the stage that shows it, and tells them the time. make(stage) gives [{ t: a throng, tend(t, now) }, …], and tend answers what Throng.tend wants to know. world: the floor, or nothing for a small scene.
export function keeper(name, make, world = null) {
  const made = new WeakMap()
  return part(name).state({ last: null }).act(({ self, world: session, t: own }) => {
    const stage = session.audience; if (!stage?.graph || !stage.scene) return; const t = clockOf(session, own); let mine = made.get(stage)
    if (mine?.graph !== stage.graph) { for (const { t: old } of mine?.list ?? []) old.dispose?.(); const guest = new Guest(), { x, z } = self.at; filming.at = x || z ? { x, z } : null; try { made.set(stage, mine = { graph: stage.graph, guest, last: null, list: make(stage) }) } finally { filming.at = null } if (world?.now) (world.now.who ??= {})[name] = mine.list.map(q => q.who) }          // who: where everybody is, for whoever wants to follow somebody with the eyes
    if (t === mine.last) return; const { from, look } = gaze(stage), gap = mine.last === null ? 9 : t - mine.last, fresh = gap < 0 || gap > 1, dt = fresh ? 0 : Math.min(gap, .1), m = stage.camera.matrixWorld.elements; mine.last = t
    mine.guest.step(from, look ?? [from[0] - m[8], from[1] - m[9], from[2] - m[10]], dt); swapped(stage, t); const now = { t, dt, fresh, eye: from, guest: mine.guest, dark: underTone(darkOf(world), t), hour: world?.now?.hour ?? stage.settings.hour ?? 0, world, stage, lights: stage.lent, heard: stage.heardNow, says: stage.saysNow }
    for (const { t: throng, tend } of mine.list) throng.tend({ hour: now.hour, guest: [from[0], from[1] - 1.6, from[2]], ...tend(throng, now) })
  })
}
export const here = aloft([[0, 0, 0]])
// #endregion

// ---------------------------------------------------------------- eyes

// #region eyes
// Pairs of eyes in niches. niches: [{ at: [x, y, z], out: [dx, dy, dz], wide, high, kind, region }]: a dark place, and the direction from which one looks into it. each: how many pairs live in one niche, at least one if it is not empty.
// Every pair has a size, a distance, a color and a temper of its own. One in sixty is so large that one asks oneself whose it is. And some are no pairs at all, but four small ones in an uneven row, three, or two of different size (kind 1 to 3): those are the tenants.
// Amber belongs to people and to what is warm. Eyes are mint, cyan, pink or pale violet.
export const PINK = '#ff9ccf', VIOLET = '#b8a8ff'
const HUES = ['mint', 'flower', PINK, VIOLET]
export function pairs(niches, { seed = 1, each = 1.7, most = 900 } = {}) {
  const rng = random('eyes ' + seed), out = []
  for (const [n, { at: [x, y, z], out: [dx, dy, dz], wide = 1, high = 1, kind: n_ }] of niches.entries()) {
    const l = Math.hypot(dx, dz) || 1, side = [dz / l, -dx / l], many = n_ === 'dead' ? 1 : Math.max(0, Math.round(rng(0, 2 * each) * Math.min(1.6, .5 + wide * .5)))
    for (let k = 0; k < many && out.length < most; k++) {
      const temper = rng(), large = wide > 2.2 && high > 1.2 && rng() < .05, size = large ? rng(.30, .42) : rng() < .3 ? rng(.05, .075) : rng(.085, .15), slim = rng() < .35 ? rng(.42, .55) : rng(.72, 1), gap = size * (large ? rng(3, 4) : rng(2.1, 3.4)), room = Math.max(0, wide - gap - 2 * size), mine = out.filter(q => q.n === n); let u = 0, v = 0, near = -1; for (let q = 0; q < 6; q++) { const a = rng(-.5, .5) * room, b = hold(rng(.12, .9), 1.1 * size / high, 1 - 1.1 * size / high) * high, d = Math.min(9, ...mine.map(o => Math.hypot((o.u - a) * .7, (o.v - b) * 1.5) - .5 * (o.gap + gap))); if (d > near) { near = d; u = a; v = b } } if (near < .04 && mine.length) continue
      out.push({ n, u, v, x: x + side[0] * u, y: y + v, z: z + side[1] * u, out: Math.atan2(dx, dz), size, slim, gap, kind: !large && rng() < .45 ? 1 + Math.floor(rng(0, 3)) : 0, hue: large ? 1 : [0, 0, 1, 1, 2, 3][Math.floor(rng(0, 6))], temper, luck: rng(), patience: rng(1.2, 6.5), pace: rng(38, 95), beat: rng(2.2, 6.5), large,
        open: 0, fear: 0, wait: rng(0, 2), yaw: 0, pitch: 0, lx: 0, ly: 0, next: 0, taken: false })
    }
  }
  return out
}
// rowA: x, y, z, size. rowB: which way they look (yaw, pitch), how far they are open, how slim they are. rowC: where the pupil is (x, y), how far apart they are, and hue + 10 times the kind.
// Where each of up to four eyes sits, in shares of the distance between them, and how large it is.
const SET = `vec3 seat(float kind,float k){return kind<.5?(k<1.5?vec3(k-.5,0.,1.):vec3(0.)):kind<1.5?(k<.5?vec3(-.80,.03,.55):k<1.5?vec3(-.24,.17,.84):k<2.5?vec3(.33,.04,.66):vec3(.80,-.09,.42)):kind<2.5?(k<.5?vec3(-.62,.02,.80):k<1.5?vec3(.02,.20,.52):k<2.5?vec3(.60,.0,.68):vec3(0.)):(k<.5?vec3(-.36,0.,1.05):k<1.5?vec3(.48,.10,.50):vec3(0.));}`
const EYES = SET + `
#define WORN(d) (d<.5?mod(rowC.w,10.):4.)
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.at=rowA.xyz;float open=rowB.z,far_=distance(b.at,eye);b.show=step(.02,open);if(b.show<=0.)return b;
  b.size=max(rowA.w,far_*perPixel*mix(3.1,1.2,smoothstep(20.,80.,far_)));vec3 f=vec3(sin(rowB.x)*cos(rowB.y),sin(rowB.y),cos(rowB.x)*cos(rowB.y));face(b,f,vec3(0.,1.,0.));b.glow=smoothstep(0.,.4,open);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  vec3 q=seat(floor(rowC.w*.1+.01),hip.x);if(q.z<=0.){p=vec3(0.,0.,-.02);return;}float open=rowB.z,gap=max(rowC.z,b.size*1.7)/b.size;
  if(limb>1.5)p.xy=p.xy*vec2(1.,open)+vec2(rowC.x*.34,rowC.y*.22*open);else p.y*=open;p.y*=rowB.w;p=vec3(q.xy*gap,0.)+p*q.z;n=vec3(0.,0.,1.);
}`
// An eye is a fan of triangles around its middle, which is brighter, and a slit in front of it.
const RIM = [[-1, 0], [-.60, .55], [-.14, .83], [.36, .81], [.78, .45], [1, .03], [.50, -.50], [-.08, -.66], [-.60, -.48]], ALMOND = RIM.map((p, i) => [[.03, .10, 0], [...p, 0], [...RIM[(i + 1) % RIM.length], 0]]), SLIT = [[[0, .72, .03], [-.23, .06, .03], [.23, .06, .03]], [[-.23, .06, .03], [0, -.58, .03], [.23, .06, .03]]]
const bright = ([x, y]) => x === .03 && y === .10 ? 1 : 0, PALE = { mint: '#8dfcd4', flower: '#6ae2f8', [PINK]: '#ffb9dd', [VIOLET]: '#cdc2ff' }
const eyePieces = (k, limb = 1) => [{ shape: { triangles: ALMOND, along: bright }, limb, hip: [k, 0, 0], dye: 0 }, { shape: { triangles: SLIT, along: () => 0 }, limb: limb + 1, hip: [k, 0, 0], dye: 4 }], EYEPAINTS = [...HUES.map(tint => ({ tint, fade: PALE[tint], shade: tint, tone: 'white', glow: [.55, .45] })), { tint: 'ink', shade: 'ink', fade: 'ink', tone: 'black' }]
const FAR = [[[-1, 0, 0], [0, .72, 0], [1, 0, 0]], [[-1, 0, 0], [1, 0, 0], [0, -.62, 0]]], eyeBodies = () => [bodyOf([0, 1, 2, 3].flatMap(k => eyePieces(k)), EYEPAINTS), bodyOf([0, 1].map(k => ({ shape: { triangles: FAR, along: () => .4 }, limb: 1, hip: [k, 0, 0], dye: 0 })), EYEPAINTS)]          // from sixteen meters on, two triangles are an eye

// One pair, for one picture. Whoever is near is alive: it is afraid, waits, opens, looks and blinks. Whoever is far away follows from the time.
export function watch(p, { t, dt, fresh, guest, dark }, near = 44) {
  // The ring of a tone goes by: everybody opens his eyes for a moment, and looks where it came from.
  const n = dark.tone, late = n ? t - n.t - Math.hypot(p.x - n.at[0], p.z - n.at[2]) / 20 : -1, called = late > 0 && late < 1 + p.temper && t - n.t < 5
  const dx = guest.x - p.x, dy = guest.y - p.y, dz = guest.z - p.z, d = Math.hypot(dx, dy, dz), awake = fract(t / p.pace + p.luck) < .62 ? 1 : 0, asleep = dark.flare > 0 && dark.awake(p.x, p.z, p.luck) < .5, shut = fract(t / p.beat + p.luck * 7) < .035 || p.luck > .5 && fract(t / p.beat + p.luck * 7 - .07) < .03 ? 0 : 1
  if (d > near) { p.fear = 0; p.open = called ? 1 : awake * (asleep ? 0 : 1) * shut; p.yaw = p.out + .5 * Math.sin(.11 * t + 20 * p.luck); p.pitch = 0; p.lx = p.ly = 0; return p }
  // What frightens it: light, the great lamp, somebody who runs, and somebody who comes too near.
  const lit = dark.lamp.on ? handLight(dark.lamp, p.x, p.y, p.z) : 0, scared = !called && (lit > .12 || asleep || dark.noise > .5 && d < 9 + 12 * dark.noise || d < (p.large ? 1.2 : 2.4) * (dark.lamp.on && !glares(dark.lamp) ? .4 : 1) && guest.still < 5); if (called) p.fear = 0; if (scared) { p.fear = 1; p.wait = 1.6 + 7 * p.temper } else if (p.fear) { p.wait -= dt; if (p.wait <= 0) p.fear = 0 }
  // And when does it open? When somebody has passed, when he stands still, or when he is still far away.
  const passed = guest.ahead(p.x, p.y, p.z) < .35, wants = called ? 1 : !p.fear && awake && (passed || guest.still > p.patience || d > 17 + 8 * p.temper) ? shut : 0; p.open = fresh ? wants : wants > p.open ? Math.min(1, p.open + dt * (p.open < .05 && shut ? 3 : 9)) : Math.max(0, p.open - 14 * dt)
  // It looks at him, and now and then beside him, as eyes do.
  if (t > p.next || fresh) { p.next = t + .5 + 2.3 * fract(p.luck * 91 + t * .37); const q = fract(t * 13.7 + p.luck * 50); p.lx = q < .7 ? 0 : (q - .85) * 5; p.ly = q < .8 ? 0 : (fract(q * 17) - .5) * .8 }
  const to = Math.atan2(dx, dz), turn = short(to - p.out), goal = p.out + hold(turn, -1.15, 1.15), up = hold(Math.atan2(dy, Math.hypot(dx, dz)), -.7, .7); p.yaw = fresh ? goal : p.yaw + short(goal - p.yaw) * (1 - Math.exp(-5 * dt)); p.pitch = fresh ? up : towards(p.pitch, up, dt, 5); p.px = hold(p.lx + hold(turn - hold(turn, -1.15, 1.15), -1, 1), -1, 1); return p
}
// All eyes of a floor, in one order.
export function eyesOn(stage, list, { near = 44, far = 230 } = {}) {
  const n = list.length, rows = [0, 1, 2].map(() => new Float32Array(4 * n)), t = new Throng(stage, { name: 'eyes', bodies: eyeBodies(), many: n, motion: EYES, rows: 3, casts: false })
  return { t, tend(t, now) {
    let any = false; list.forEach((p, i) => { const d = Math.hypot(p.x - now.eye[0], p.y - now.eye[1], p.z - now.eye[2]); p.seen = d < far && !p.taken; if (!p.seen) return; watch(p, now, near); if (p.open < .02) return p.seen = false; p.near = d < 16; any = true; rows[0].set([p.x, p.y, p.z, p.size], 4 * i); rows[1].set([p.yaw, p.pitch, p.open, p.slim], 4 * i); rows[2].set([p.px ?? 0, p.ly, p.gap, p.hue + 10 * p.kind], 4 * i) })
    if (!any) return { on: false }; t.put(rows, i => !list[i].seen ? -1 : list[i].near ? 0 : 1); return {}
  } }
}
// #endregion

// ---------------------------------------------------------------- tenants

// #region tenants
// To whom do the uneven eyes belong? Whoever stands still in the dark for eight seconds finds out. One of them comes out of its niche, stops, runs, stops, settles some meters away, and looks. It goes on four bent fingers, low like a hand. Its arms are longer than all the rest, and with them it carries things over its head: a crumb of light, a bolt, a cup. Its ears are aerials that turn towards every noise, and its tail is a cable that ends in a plug or in a small light.
// A step, a lamp, and they are gone. high(x, z): how high the ground lies there. many: so many of them come at most.
export const PATIENCE = 8
const RAN = 6, WALKS = 1.7
export function tenantsOf(stage, list, { seed = 1, many = 6, high = () => 0 } = {}) {
  const rng = random('tenants ' + seed), rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), who = Array.from({ length: many }, (_, i) => ({ i, does: 'hides', pair: null, x: 0, y: 0, z: 0, turn: 0, goal: null, wait: rng(0, 5), phase: rng(), step: 0, sit: 0, look: 0, open: 1, ear: 0, carries: 0, size: i % 3 === 2 ? rng(.16, .24) : rng(.34, .52), hue: 0, kind: 1, luck: rng() })), t = new Throng(stage, { name: 'tenants', bodies: tenantBodies(), many, motion: TENANT, rows: 4 })
  // From where can one come out here? A niche near the ground, some meters away from him, and best one that he can see.
  // walker: he goes there on foot, so there has to be a way for him.
  const pick = (guest, from, to, own = true, walker = null) => { let best = null, most = -1e9; for (const p of list) { if (own && !p.kind || p.taken || p.large) continue; const d = Math.hypot(p.x - guest.x, p.z - guest.z); if (d < from || d > to) continue; const ground = high(p.x + .5 * Math.sin(p.out), p.z + .5 * Math.cos(p.out)), up = p.y - ground; if (up > 1.3 || up < -.2 || ground < 0) continue; const q = 2 * guest.ahead(p.x, p.y, p.z) - .12 * d + 1.4 * rng() - .4 * up; if (q > most && (!walker || dryWay(walker.x, walker.z, p.x + .6 * Math.sin(p.out), p.z + .6 * Math.cos(p.out)))) { most = q; best = p } } return best }, at = w => ({ x: w.x, z: w.z, ahead: () => 0 })
  // Can one go there on dry ground, without a step that is too high for somebody so small?
  const dryWay = (ax, az, bx, bz) => { let was = high(ax, az); for (let k = 1; k < 9; k++) { const h = high(ax + (bx - ax) * k / 8, az + (bz - az) * k / 8); if (h < 0 || Math.abs(h - was) > 1.1) return false; was = h } return true }
  const moves = (w, home) => { if (home && home !== w.pair) { if (w.pair) w.pair.taken = false; w.pair = home; home.taken = true } }
  return { t, who, tend(_, now) {
    const { guest, dark, dt, fresh, t: time } = now, red = dark.lamp.on && !glares(dark.lamp), still = (red ? guest.speed < 1.7 : guest.still > PATIENCE && !dark.lamp.on) && dark.noise < (red ? .45 : .3), asleep = dark.flare > 0 && dark.awake(guest.x, guest.z) < .7, alarm = asleep || dark.noise > .45 || guest.speed > (red ? 2.2 : .8); let any = false
    for (const w of who) {
      w.wait -= dt; const far = Math.hypot(guest.x - w.x, guest.z - w.z)
      if (w.does === 'hides') {
        if (!still || w.wait > 0 || asleep) { if (!still && w.wait < .6) w.wait = .6 + 5 * w.luck * (w.i + 1) / many; continue } const p = guest.y - high(guest.x, guest.z) > 3 ? null : pick(guest, 3.6, 17); if (!p) { w.wait = 2; continue }
        Object.assign(w, { x: p.x, y: p.y, z: p.z, turn: p.out, does: 'peeps', wait: 1.1, hue: p.hue, kind: p.kind, open: 1, sit: 1, phase: 0, carries: rng() < .5 ? 1 + Math.floor(rng(0, 3)) : 0 }); moves(w, p)
      }
      if (w.does !== 'flees' && (alarm || dark.lamp.on && handLight(dark.lamp, w.x, w.y + .3, w.z) > .1 || far < (red ? .7 : 1.5) && guest.still < 2)) { moves(w, pick(at(w), 0, 12, false, w)); w.does = 'flees'; w.goal = [w.pair.x, w.pair.z]; w.wait = 4 }
      else if (w.does === 'peeps' && w.wait <= 0) {          // out of the niche, and then to a place at a distance, not straight at him
        const dx = w.x - guest.x, dz = w.z - guest.z, d = Math.hypot(dx, dz) || 1; let a = 0, r = 3; for (let k = 0; k < 6; k++) { a = Math.atan2(dx, dz) + rng(-.5, .5) * (1 + .3 * k); r = rng(2.6, Math.max(2.8, Math.min(6, .75 * d))); if (dryWay(w.x, w.z, guest.x + r * Math.sin(a), guest.z + r * Math.cos(a))) break; if (k === 5) { w.does = w.y - high(w.x, w.z) < .5 ? 'sits' : 'goes'; w.wait = 6; w.goal = [w.pair.x, w.pair.z] } } if (w.does !== 'peeps') continue; w.first = [w.pair.x + Math.sin(w.pair.out) * 1.1, w.pair.z + Math.cos(w.pair.out) * 1.1]; w.seat = [guest.x + r * Math.sin(a), guest.z + r * Math.cos(a)]; w.goal = w.first; w.does = 'comes'; w.wait = 0
      } else if (w.does === 'comes' && Math.hypot(w.goal[0] - w.x, w.goal[1] - w.z) < .15) { if (w.goal === w.first) { w.goal = w.seat; w.wait = .7 + rng() } else { w.does = 'sits'; w.wait = rng(9, 22) } }
      else if (w.does === 'sits' && w.wait <= 0) { moves(w, pick(at(w), 2, 16, true, w)); w.goal = [w.pair.x, w.pair.z]; w.does = 'goes' }
      if ((w.does === 'goes' || w.does === 'flees') && (Math.hypot(w.goal[0] - w.x, w.goal[1] - w.z) < .2 || w.does === 'flees' && w.wait < 0)) { const p = w.pair; p.taken = false; Object.assign(p, { open: 0, fear: 1, wait: 2 + 4 * w.luck }); Object.assign(w, { pair: null, does: 'hides', carries: 0, wait: rng(6, 18) }); continue }
      // They run in short dashes, and stop to listen.
      const dash = w.does === 'flees' ? 1 : w.does === 'comes' && !(w.wait > 0) || w.does === 'goes' ? (fract(time / 1.7 + w.luck) < .58 ? 1 : 0) : 0, v = dash * (w.does === 'flees' ? RAN : WALKS); let went = 0; if (v && !fresh) { const dx = w.goal[0] - w.x, dz = w.goal[1] - w.z, d = Math.hypot(dx, dz) || 1; went = Math.min(d, v * dt); w.x += dx / d * went; w.z += dz / d * went; w.turn += short(Math.atan2(dx, dz) - w.turn) * (1 - Math.exp(-14 * dt)) }
      const p = w.pair, near = Math.hypot(w.x - p.x, w.z - p.z), ground = high(w.x, w.z); w.y = lerp(Math.max(ground, p.y - .3 * w.size), ground, soft(.2, 1, near)); w.step = towards(w.step, v ? 1 : 0, dt, 14); w.phase = (w.phase + went / (.8 * w.size)) % 1; w.sit = towards(w.sit, w.does === 'sits' || w.does === 'peeps' ? 1 : 0, dt, 5)
      const to = Math.atan2(guest.x - w.x, guest.z - w.z); if (w.does === 'sits' && !fresh) w.turn += short(to + .7 * (w.luck - .5) - w.turn) * (1 - Math.exp(-3 * dt)); w.look = towards(w.look, w.does === 'flees' ? 0 : hold(short(to - w.turn), -1.3, 1.3), dt, 7); w.open = w.does === 'flees' ? towards(w.open, .25, dt, 12) : fract(time / (2.6 + 2 * w.luck) + w.luck) < .045 ? 0 : 1
      // The ears turn to where the noise comes from. Without one they search, each on its own.
      w.ear = towards(w.ear, dark.noise > .12 ? hold(short(to - w.turn), -1.6, 1.6) : .9 * Math.sin(.6 * time + 9 * w.luck) * Math.sin(.23 * time + 4 * w.luck), dt, dark.noise > .12 ? 12 : 3)
      any = true; rows[0].set([w.x, w.z, w.turn, w.y], 4 * w.i); rows[1].set([w.phase, w.step, w.sit, w.look], 4 * w.i); rows[2].set([w.open, w.carries, w.size * soft(0, .35, near + (w.does === 'peeps' ? .2 : .1)), w.hue + 10 * w.kind], 4 * w.i); rows[3].set([w.ear, w.luck, w.does === 'flees' ? .1 : 1, 0], 4 * w.i)
    }
    let runner = null, close = 15; for (const w of who) if (w.step > .5) { const d = Math.hypot(w.x - guest.x, w.z - guest.z); if (d < close) { close = d; runner = w } } if (runner) now.heard.tenants = [runner.x, runner.y, runner.z, .42 * (1 - close / 16)]; if (!any) return { on: false }; t.put(rows, i => who[i].does === 'hides' ? -1 : 0); return { near: true }
  } }
}
// rowA: x, z, which way, how high. rowB: the phase of the steps, how much it runs, how far it sits, where the head looks. rowC: how far the eyes are open, what it carries (1 a crumb of light, 2 a bolt, 3 a cup), size, and hue + 10 times the kind of its eyes. rowD: where the ears point, luck, and how bright the tail is.
export const TENANT = SET + `
#define WORN(d) (d<.5?mod(rowC.w,10.):d<4.5?4.:d>6.5&&d<7.5?mod(rowC.w,10.):d)
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowC.z;b.show=step(.02,b.size);b.beat=rowB.x*6.2832;b.at=vec3(rowA.x,rowA.w+.05*b.size*sin(b.beat*2.)*rowB.y-.035*b.size*rowB.z,rowA.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(.07*sin(b.beat)*rowB.y,1.,0.));b.glow=1.;return b;}
vec3 tail_(float u){float s=time*1.1+rowD.y*20.;return vec3(.16*sin(s-u*2.6)*u,.20+.10*u+.62*u*u*(1.-.25*rowB.y),-.30-.62*u+.38*u*u*u);}
void head_(inout vec3 p,inout vec3 n){vec3 neck=vec3(0.,.24,.26);turned(p,n,neck,vec3(0.,1.,0.),rowB.w);turned(p,n,neck,vec3(0.,0.,1.),.16*sin(time*.7+rowD.y*30.)*rowB.z);turned(p,n,neck,vec3(1.,0.,0.),-.10+.10*sin(time*1.3+rowD.y*9.)*rowB.z);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float sit=rowB.z,go=rowB.y;
  if(limb<2.5){vec3 q=seat(floor(rowC.w*.1+.01),hip.x);if(q.z<=0.){p=vec3(0.,.2,0.);return;}float slit=step(1.5,limb);p.xy*=vec2(.090,.086*rowC.x)*mix(1.,.9,slit)*q.z;p=vec3(q.x*.165,.286+q.y*.12,.472-.10*q.x*q.x)+vec3(p.x,p.y,.008*slit-.25*p.y);n=vec3(0.,0.,1.);head_(p,n);}
  else if(limb<3.5)head_(p,n);
  else if(limb<5.5){                                        // the arms: they feel their way over the ground, or hold something above the head
    float s=limb<4.5?1.:-1.,k=sin(b.beat+1.57*s);vec3 from=vec3(.15*s,.22,.20),to_=mix(vec3(.20*s,.02+.10*max(0.,k)*go,.60+.20*k*go),vec3(.10*s,.20+.05*sin(time*2.3+s),.62),sit*step(0.,s));if(rowC.y>.5)to_=vec3(.07*s,.62-.10*sit,.36);
    along_(p,n,from,mix(from,to_,.5)+vec3(.22*s,.20,.02),to_,1.);}
  else if(limb<9.5){                                        // four fingers on which it goes: up to the knee, and down again
    float i=limb-6.,s=i<1.5?1.:-1.,f=mod(i,2.)<.5?1.:-1.,k=sin(b.beat+(s*f>0.?0.:3.1416));vec3 from=vec3(.13*s,.17,.13*f),to_=vec3((.33+.05*sit)*s,.0+.10*max(0.,cos(b.beat+(s*f>0.?0.:3.1416)))*go,.24*f+.20*k*go);
    along_(p,n,from,mix(from,to_,.5)+vec3(.10*s,.17,.03*f),to_,1.);}
  else if(limb<11.5){float s=limb<10.5?1.:-1.;turned(p,n,vec3(.10*s,.30,.24),vec3(0.,1.,0.),rowD.x*(s>0.?1.:.8)+.25*sin(time*(1.1+.3*s)+rowD.y*40.));turned(p,n,vec3(.10*s,.30,.24),vec3(1.,0.,0.),-.45*go);head_(p,n);}
  else if(limb<12.5){vec3 a=tail_(p.y),c=tail_(p.y+.02),f=normalize(c-a),r=normalize(cross(f,vec3(.02,.03,1.))),u=cross(r,f);n=normalize(r*n.x+u*n.z);p=a+r*p.x+u*p.z;}
  else if(limb<13.5){vec3 f=normalize(tail_(1.)-tail_(.96)),r=normalize(cross(f,vec3(.02,.03,1.))),u=cross(r,f);p=tail_(1.)+r*p.x+f*p.y+u*p.z;if((rowD.y>.45)!=(hip.x>.5))p=tail_(1.);else if(hip.x>.5)p=tail_(1.)+(p-tail_(1.))*rowD.z;}
  else if(limb<14.5){float w=.5+.5*sin(time*2.+p.x*30.+p.z*20.);p.y+=.006*w;}
  else{if(rowC.y<.5||abs(rowC.y-hip.x)>.5){p=vec3(0.,.2,0.);return;}p+=vec3(0.,.70-.10*sit+.012*sin(time*3.),.36);}
}`
const stick = (r0, r1, sides, steps) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(steps)
// The coat: lint and the ends of wires, in tufts that stand off to all sides. Each of them is one long triangle.
const coat = (tufts, each, seed) => { const rng = random('coat' + seed), out = []; for (let i = 0; i < tufts; i++) { const a = i * 2.39996 + rng(-.4, .4), r = Math.sqrt((i + .5) / tufts), nx = r * Math.sin(a), nz = r * Math.cos(a), ny = Math.sqrt(Math.max(0, 1 - r * r)), at = [.19 * nx, .20 + .13 * ny, .26 * nz - .04], long = rng(.10, .27) * (.6 + .6 * ny), lx = rng(-.6, .6), lz = rng(-1.1, .05); for (let k = 0; k < each; k++) { const w = k < 2 ? rng(.018, .030) : rng(.006, .013), d = [nx * .8 + lx + rng(-.45, .45), ny * .9 + .25 + rng(-.1, .3), nz * .8 + lz + rng(-.45, .45)], l = Math.hypot(...d) || 1, h = long * rng(.6, 1.25), b = rng(TAU), s = [w * Math.sin(b), 0, w * Math.cos(b)], o = [rng(-.02, .02), 0, rng(-.02, .02)]; out.push([at.map((v, c) => v + s[c] + o[c]), at.map((v, c) => v - s[c] + o[c]), at.map((v, c) => v + o[c] + d[c] / l * h)]) } } return { triangles: out, along: ([, y]) => hold((y - .2) / .25) } }
// An ear is an aerial: a thin mast that has been bent more than once, with four short bars across it, and a dish as small as a coin at its foot.
const aerial = s => [{ shape: tube([[.10 * s, .29, .24], [.13 * s, .50, .20], [.21 * s, .68, .22], [.20 * s, .86, .13]], u => .012 - .006 * u).sides(4).steps(8), dye: 6 }, ...[[.135, .54, .20, .07], [.165, .62, .21, .055], [.206, .71, .205, .045], [.204, .79, .165, .03]].map(([x, y, z, w]) => ({ shape: tube([[x * s - w, y + .01, z], [x * s + w, y - .01, z]], .006).sides(3).steps(1), dye: 6 })), { shape: turned([[0, 0], [.026, .008], [.036, .024]]).sides(8).steps(2), at: [.12 * s, .345, .255], tilt: 60, dye: 6 }].map(q => ({ ...q, limb: s > 0 ? 10 : 11 }))
export const tenantBodies = () => [bodyOf([
  ...[0, 1, 2, 3].flatMap(k => eyePieces(k)),
  { shape: orb({ size: .34, detail: 2 }), size: [1.05, .72, 1.45], at: [0, .10, -.04], dye: 5 }, { shape: coat(34, 6, 3), limb: 14, dye: 5 },
  { shape: turned([[0, 0], [.11, .012], [.165, .045], [.15, .085], [.08, .11], [0, .115]]).sides(16).steps(7), size: [1.12, 1, .74], at: [0, .20, .335], limb: 3, dye: 5 }, { shape: turned([[0, 0], [.10, .004], [.12, .02], [0, .028]]).sides(12).steps(3), size: [1.1, 1, .7], at: [0, .188, .345], limb: 3, dye: 6 },
  ...aerial(1), ...aerial(-1), ...[4, 5].flatMap(limb => [{ shape: stick(.020, .011, 4, 7), limb, dye: 6 }]), ...[6, 7, 8, 9].map(limb => ({ shape: stick(.030, .014, 4, 6), limb, dye: 6 })), { shape: stick(.018, .010, 4, 9), limb: 12, dye: 6 },
  { shape: turned([[0, 0], [.035, 0], [.035, .06], [.022, .07], [0, .07]]).sides(8).steps(4), limb: 13, hip: [0, 0, 0], dye: 6 }, ...[1, -1].map(s => ({ shape: tube([[.014 * s, .065, 0], [.014 * s, .11, 0]], .006).sides(4).steps(1), limb: 13, hip: [0, 0, 0], dye: 5 })), { shape: orb({ size: .085, detail: 1 }), at: [0, -.02, 0], limb: 13, hip: [1, 0, 0], dye: 7 },
  { shape: orb({ size: .13, detail: 1 }), at: [0, -.03, 0], limb: 15, hip: [1, 0, 0], dye: 7 }, { shape: turned([[0, -.09], [.032, -.09], [.032, .05], [.066, .05], [.066, .10], [0, .10]]).sides(6).steps(5), tilt: 84, limb: 15, hip: [2, 0, 0], dye: 6 }, { shape: turned([[0, 0], [.055, 0], [.062, .10], [.052, .10], [.046, .015]]).sides(10).steps(4), limb: 15, hip: [3, 0, 0], dye: 5 },
], [...EYEPAINTS, { tint: 'stone', shade: 'ink', fade: 'foam', marks: 'skin', tone: 'strokes' }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }, { tint: 'light', shade: 'light', fade: 'light', tone: 'white', glow: .9 }])]
// Eyes and their owners together: show(part('all').emit(quay, here).emit(eyes(niches), here), …)
export const eyes = (niches, { seed = 1, each = 1.7, many = 6, high = () => 0, world = null } = {}) => keeper('eyes', stage => { const list = pairs(niches, { seed, each }); return [eyesOn(stage, list), tenantsOf(stage, list, { seed, many, high })] }, world)
// #endregion
