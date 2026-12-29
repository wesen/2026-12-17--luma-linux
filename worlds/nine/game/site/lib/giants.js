// Giants that walk by the clock. Their bodies come from the kit (wilds.js, wayfarers.js, coils.js), taken apart into a few pieces that never change their form: a body, a head, a thigh, a shin, a foot.
// Each piece is one cast, so a rain carrier with a garden is five orders, and a second one costs none. Where the pieces are follows from the time (stride.js): nobody works out a step that nobody sees.
import { part, aloft, arrangement, stateOf, kindOf, identity, points, random, fail, one } from './core.js'
import { cast } from './cast.js'
import { pair, polar, times } from './forms.js'
import { blade, turned } from './shapes.js'
import { blend } from './palettes.js'
import { bent, bow, put, seenFrom, stand, strider, within } from './stride.js'
import { hold, soft, TAU } from './earth.js'
import { chain } from './limbs.js'
import { stem } from './organs.js'
import * as kits from './kit.js'
import * as wilds from './wilds.js'
import * as wayfarers from './wayfarers.js'
import * as coils from './coils.js'
import * as voices from './voices.js'
import { swims } from './sands.js'
import { cap, plants } from './regions/shared.js'

// ---------------------------------------------------------------- who is looked at

// #region sight
// Whoever stands nowhere near the picture stays as he was, because his place follows from the time and not from his last step. The eye is the camera of the stage that shows this world. Without one, as in a test, everybody is awake.
// A little more than the picture counts, so that a shadow that falls into it from outside moves, too: whoever is nearer than close is always awake. null: farther away than most, and to be left out.
export function sight(world, x, y, z, size, close = 34, most = 400) {
  const stage = world?.audience, c = stage?.camera; if (!c) return true
  const { from: e, look } = gaze(stage), dx = x - e[0], dy = y - e[1], dz = z - e[2], far = Math.hypot(dx, dy, dz); if (far > most + size) return null; if (far < close + size) return true; if (far > c.far + size) return false
  let ax, ay, az; if (look) { ax = look[0] - e[0]; ay = look[1] - e[1]; az = look[2] - e[2]; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l } else { const m = c.matrixWorld.elements; ax = -m[8]; ay = -m[9]; az = -m[10] }
  const half = Math.atan(Math.tan((look ? stage.settings.lens ?? c.fov : c.fov) * TAU / 720) * Math.hypot(1, c.aspect)) + Math.asin(Math.min(1, size / far)) + .06; return (dx * ax + dy * ay + dz * az) / far > Math.cos(Math.min(Math.PI, half))
}
// Where does a stage look from, and where to? A visitor has eyes. A place has a camera, and before the first picture it only has the numbers that somebody has given. look: null if only the camera knows it.
const GAZE = { from: [0, 0, 0], look: null }
export function gaze(stage) {
  if (stage.seen?.from) return stage.seen.gaze ?? stage.seen; if (!stage.done) return stage.settings ?? GAZE
  const { x, y, z } = stage.camera.position; GAZE.from[0] = x; GAZE.from[1] = y; GAZE.from[2] = z; return GAZE
}
// The time of the picture. On a slow computer the steps of a session are shorter than the time between two pictures, and everything that follows from the time has to agree with everything else.
export const clockOf = (world, t) => world?.audience?.graph ? world.audience.time : t
// #endregion

// ---------------------------------------------------------------- a body in pieces

// #region puppet
// A copy whose pieces are placed by one function. pieces: [{ part, place(run, out) }], and place writes the frame of the piece into out, 16 numbers, as it is seen from the body.
// moment(t, run) says where the body is: it writes run.at (x, y, z, turn, up). size: how much larger everything is drawn. wide: how far it reaches, in meters, to know whether the picture shows it.
// far: from this distance on, the air or the trees hide it, and nobody draws it. coarse: from here on, pieces with only: 'near' go away, and those with only: 'far' come. Every kind of piece is an order of its own, and from far away nobody sees a neck turn.
// feel: what it does when it is looked at, as any other animal: it gets what .act gets, and run.
// heavy: how large its steps sound, where a traveler has 1. throat: how long its throat is, in meters, what it says, and after how many seconds.
export function puppet(name, { size = 1, wide = 10, far = 400, coarse = 90, moment, pieces, state = {}, feel = null, heavy = 0, throat = null }) {
  const run = { t: 0, at: { x: 0, y: 0, z: 0, turn: 0, up: [0, 1, 0] }, root: identity(), size, self: null, awake: true, odd: 1, away: 0 }, list = pieces.map(q => ({ ...q, frame: identity() }))
  const pose = t => { run.t = t; moment(t, run); stand(run.root, run.at, size); const only = run.away > coarse ? 'near' : 'far'; for (const q of list) if (q.only === only) nowhere(q.frame); else q.place(run, q.frame) }; pose(0)
  const spots = list.map((q, i) => ({ m: q.frame, i: q.i ?? i, n: list.length, id: i, part: q.part, pose: () => q.frame }))
  const act = c => {
    const { self, world } = c, t = clockOf(world, c.t), { at } = run; run.self = self; if (t === run.last) return; const dt = t - (run.last ?? t); run.last = t          // while a world gets ready, its clock stands still, and so does everybody here
    // Where would it be? The way to it is short, so this is asked for everybody. All the rest is only worked out for whoever is seen.
    moment(t, run); if (heavy && world.ear && dt > 0 && dt < .5) for (const f of at.feet ?? []) if (!f.air && f.since < dt) world.ear(self.node, 'tread', { x: f.x, y: f.y, z: f.z })          // whoever is not seen is heard all the same
    const eye = world.audience?.camera ? gaze(world.audience).from : null; run.away = eye ? Math.hypot(at.x - eye[0], at.y - eye[1], at.z - eye[2]) : 0; run.awake = sight(world, at.x, at.y + wide * .4, at.z, wide, 34, far); if (!run.awake) { self.away = true; if (run.awake === null && self.at.y > -300) self.at.y = -500; return }
    self.away = false; feel?.(c, run); pose(t); run.odd = -run.odd
    self.at.x = at.x; self.at.y = at.y + run.odd * 3e-6; self.at.z = at.z; self.heading = at.turn; self.up = at.up          // a hair up, a hair down: whoever stands still still moves its head
  }
  const { x, y, z, turn } = run.at
  let who = part(name).state({ look: 0, high: 0, feet: null, ...state }).act(act).size(size); if (heavy) who = who.voice('tread', ({ on }) => voices.step({ on, size: heavy })); if (throat) who = who.voice(voices.call({ long: throat[0], says: throat[1] }), { every: throat[2] })
  const made = who.emit(part('pieces'), arrangement.from({ label: 'pieces', refs: [], roams: null, makes: [...new Set(list.map(q => q.part.name))], frames: () => spots }))
  return { part: made, at: arrangement.from({ label: 'place', refs: [], roams: null, frames: () => [{ m: put(identity(), x, y, z, 0, 1, 0, Math.sin(turn), 0, Math.cos(turn)) }] }), run, pose, moment }
}
// #endregion

// A piece that is not wanted now waits far below the sea, where no picture shows it.
const nowhere = out => put(out, 0, -600, 0, 0, 1, 0, 0, 0, 1, .01)

// #region taken
// One piece of a part of the kit, by its name: something that it emits, or what a chain is dressed with.
export function taken(whole, name, nth = 0) {
  let left = nth; const seen = new Set(), look = p => { if (kindOf(p) !== 'part' || seen.has(stateOf(p))) return null; const s = stateOf(p); seen.add(s); const kids = [...(s.looks ?? []), ...s.last ? [s.last.part] : [], ...s.emits.map(e => e.child)].filter(k => kindOf(k) === 'part'); for (const k of kids) { const q = stateOf(k); if ((q.alias === name || q.name === name) && !left--) return k } for (const k of kids) { const found = look(k); if (found) return found } return null }
  return look(whole) ?? fail('E610', `there is no piece called '${name}' in '${whole.name}'`, 'Look at the part of the kit: the name may have changed.')
}
// A piece as one surface. It is made once, and everybody of this kind shares it.
export const shapes = new Map()          // all pieces of giants that somebody has asked for, by their names
export const poured = (key, triangles, make) => { if (!shapes.has(key)) shapes.set(key, part(key.split(' ').at(-1)).shape(cast(make(), { triangles }))); return shapes.get(key) }
// #endregion

const at = list => list.map(([x, , z]) => [x, z]), scaled = (list, k) => list.map(p => p.map(v => v * k))
const outside = ([x, , z], up = .5) => { const l = Math.hypot(x, z) || 1; return [x / l, up, z / l] }
// A frame that is only turned and tilted a little, at a height.
const swung = (out, y, turn, tilt, roll, wide = 1, tall = 1) => { const c = Math.cos(turn), s = Math.sin(turn), a = Math.sin(roll), b = Math.sin(tilt); put(out, 0, y, 0, ...unit(c * a + s * b, 1, c * b - s * a), s, 0, c); if (wide !== 1) for (const k of [0, 1, 2, 8, 9, 10]) out[k] *= wide; if (tall !== 1) for (const k of [4, 5, 6]) out[k] *= tall; return out }
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
const towards = (value, goal, dt, rate) => value + (goal - value) * (1 - Math.exp(-rate * dt)), short = a => Math.atan2(Math.sin(a), Math.cos(a))
// Somebody has come near: which way does the head turn? self.look goes there slowly, and back when he has gone. most: how far a neck turns.
const looks = (reach, most, rate = .8, idle = () => 0) => ({ self, near, dt, t }, run) => { const guest = near('traveler', reach)[0], want = guest ? hold(short(Math.atan2(guest.to.x, guest.to.z) - run.at.turn), -most, most) : idle(t, run); self.look = towards(self.look ?? 0, want, dt, rate); self.met = towards(self.met ?? 0, guest ? 1 : 0, dt, .7) }

// The legs of a walker: every foot stands where stride.js says, and the bones follow. bones: two lengths. thigh, shin and foot: the parts. thin: thigh and shin once more, for whoever is far away.
function legsOf({ hips, bones: [a, b], ankle, thigh, shin, foot, thin = null, up = .5 }) {
  const list = []; hips.forEach((hip, i) => {
    const side = outside(hip, up), t = identity(), s = identity(), p = [0, 0, 0]
    list.push({ part: thigh, i, ...thin && { only: 'near' }, place(run, out) { const f = run.at.feet[i]; seenFrom(run.root, f.x, f.y + ankle * run.size, f.z, p); bent(hip, p[0], p[1], p[2], a, b, side, t, s); copy(t, out) } }, { part: shin, i, ...thin && { only: 'near' }, place: (_, out) => copy(s, out) })
    if (thin) list.push({ part: thin[0], i, only: 'far', place(run, out) { const f = run.at.feet[i]; seenFrom(run.root, f.x, f.y + ankle * run.size, f.z, p); bent(hip, p[0], p[1], p[2], a, b, side, t, s); copy(t, out) } }, { part: thin[1], i, only: 'far', place: (_, out) => copy(s, out) })
    if (foot) list.push({ part: foot, i, only: 'near', place(run, out) { const turn = run.at.feet[i].turn - run.at.turn; put(out, p[0], p[1], p[2], 0, 1, 0, Math.sin(turn), 0, Math.cos(turn)) } })
  }); return list
}
const copy = (from, to) => { for (let k = 0; k < 16; k++) to[k] = from[k]; return to }

// #region ripples
// A ring on the water around every foot that has just come down. It grows for five seconds, and sinks. level: how high the water stands.
const ring = part('ripple').shape(turned([[.965, 0], [.99, .02], [1.015, 0]], { smooth: false }).sides(44).steps(2)).tint('foam').shade('haze').fade('foam').tone('white')
const ripples = (n, wide, level) => Array.from({ length: n }, (_, i) => ({ part: ring, i, only: 'near', place(run, out) {
  const f = run.at.feet[i], age = f.since, k = f.y < level - .1 && age < 5 ? wide * (.35 + .62 * Math.sqrt(age)) : 0, p = RING; if (!k) return nowhere(out); seenFrom(run.root, f.x, level + .03 - .07 * soft(3.4, 5, age), f.z, p); put(out, p[0], p[1], p[2], 0, 1, 0, 0, 0, 1, k); for (const q of [4, 5, 6]) out[q] = q === 5 ? 1 / run.size : 0
} }))
const RING = [0, 0, 0]
// #endregion

// ---------------------------------------------------------------- the rain carrier

// #region raincarrier
// Five legs, and a bowl with a garden between them. What it needs to know: its way, the ground, how high the water stands, and the breath.
export const FIVE = far => [36, 108, 180, 252, 324].map(turn => polar(turn, far))
// honors: [x, z], where one of them has died. Whoever stands still near that place turns its head there, and lowers it.
export function raincarrier({ size = 1.8, water = 0, breath = null, far = 120 + 170 * size, honors = null, ...walk }) {
  const kit = () => wilds.raincarrier(), dry = p => p.edit('drip', d => d.where(() => false)).lift(6.5).roll(0).tilt(0), part_ = (name, triangles, change = p => p) => poured('raincarrier ' + name, triangles, () => change(taken(kit(), name)))
  const hips = [36, 108, 180, 252, 324].map(turn => polar(turn, 1.9, 6.3)), feet = scaled(at(FIVE(4.6)), size)
  const steps = strider({ stride: 4.4 * size, duty: .72, lift: 1.5 * size, sway: .3, bob: .05 * size, lean: .15, ...walk, feet, hips: scaled(hips, size), most: 12.6 * size })
  return puppet('raincarrier', {
    size, wide: 11 * size, far, coarse: 24 + 14 * size, heavy: 3.4 * size, throat: [.9 * size, 'moan', 34], moment: (t, run) => steps.at(t, run.at.feet ? run.at : (run.at = steps.fresh())),
    feel: (c, run) => {
      const [dx, dz] = honors ? [honors[0] - run.at.x, honors[1] - run.at.z] : [1e6, 0], sad = soft(30, 22, Math.hypot(dx, dz)) * run.at.still; looks(30, 1.5, .8, t => sad > .1 ? hold(short(Math.atan2(dx, dz) - run.at.turn), -1.6, 1.6) : .7 * Math.sin(.23 * t))(c, run); c.self.high = breath ? breath.answer(run.at.x, run.at.z, run.t) : 0; c.self.high -= (c.self.sad = towards(c.self.sad ?? 0, sad, c.dt, .5)) * 2.6
    },
    pieces: [
      ...[['near', part_('bowl', 4900, dry)], ['far', poured('raincarrier whole', 2400, () => part('whole').emit(dry(taken(kit(), 'bowl'))).emit(taken(kit(), 'neck').turn(0)))]].map(([only, part]) => ({ part, only, place: (run, out) => swung(out, .05 * Math.sin(.45 * run.t), 0, .03 * Math.sin(.36 * run.t + 2), .03 * Math.sin(.32 * run.t)) })),
      { part: part_('neck', 1200, p => p.turn(0)), only: 'near', place: (run, out) => { const { look = 0, high = 0 } = run.self ?? {}; swung(out, 0, .8 * look, -.10 * high, 0) } },
      ...legsOf({ hips, bones: [4.4, 8.4], ankle: .2, thigh: part_('leg', 340), shin: part_('shin', 500), foot: part_('foot', 220), thin: ['leg', 'shin'].map((name, k) => poured('raincarrier thin ' + name, [120, 160][k], () => taken(kit(), name))) }),
      ...ripples(5, 1.1, water),
    ],
  })
}
// #endregion

// #region gourdmother
// A plant that walks through the shallow water with her fruit, from one shore to the other. Five legs of five bones, which bend in one bow. Her strings swing, each a little later than the one before it.
export function gourdmother({ size = 1, water = 0, breath = null, ...walk }) {
  const five = (far, high) => [36, 108, 180, 252, 324].map(turn => polar(turn, far, high)), bones = Array(5).fill(3.08), hips = five(.95, 10.3), feet = scaled(at(five(7.4, 0)), size)
  const steps = strider({ stride: 5.2 * size, duty: .72, lift: 3.2 * size, sway: .35, bob: .07 * size, lean: .1, ...walk, feet, hips: scaled(hips, size), most: 14.9 * size })
  const trunk = () => part('body').emit(wayfarers.belly().lift(9.6)).emit(wayfarers.greatleaf().lift(11.8).turn(({ i }) => 137.5 * i).size(({ i }) => 7.4 - .28 * i).tilt(({ i }) => 82 - 4.6 * i), times(15)), hung = () => chain(5, { long: .55, wide: [.11, .05] }).dress(stem()).end(wayfarers.fruit().size(1.15)).tilt(180), nape = () => chain(9, { long: .85, wide: [.75, .34] }).dress(wayfarers.stalk({ moss: 0 })).end(wayfarers.gourdhead()).pose([40, 18, 18, 18, 18, 14, 10, 4, 0])
  const strings = Array.from({ length: 9 }, (_, i) => polar(40 * i + 14, 2.5 + .5 * (i % 2), 10)), body = poured('mother body', 7600, trunk), string = poured('mother string', 420, hung), neck = poured('mother neck', 3000, nape), whole = poured('mother whole', 3200, () => part('whole').emit(trunk()).emit(nape(), aloft([[0, 11, .4]])).emit(hung(), aloft(strings)))
  const stalk = leaves => poured(`mother ${leaves ? 'leaf' : ''}stalk`, 320, () => chain([3.08], { wide: [1, .87] }).dress(wayfarers.stalk({ leaves, moss: 2 }))), foot = poured('mother foot', 700, () => wayfarers.rootfoot())
  const legs = hips.flatMap((hip, i) => {
    const frames = bones.map(identity), side = outside(hip), p = [0, 0, 0]
    return [...bones.map((_, b) => ({ part: stalk(b === 1 || b === 2 ? 2 : 0), i, place(run, out) {
      if (!b) { const f = run.at.feet[i]; seenFrom(run.root, f.x, f.y + .5 * run.size, f.z, p); bow(hip, p[0], p[1], p[2], bones, side, frames) }
      copy(frames[b], out); const k = 1.12 - .13 * b; for (const q of [0, 1, 2, 8, 9, 10]) out[q] *= k
    } })), { part: foot, i, only: 'near', place(run, out) { const turn = run.at.feet[i].turn - run.at.turn + hip[0]; put(out, p[0], p[1], p[2], 0, 1, 0, Math.sin(turn), 0, Math.cos(turn)) } }]
  })
  return puppet('gourdmother', {
    size, wide: 13 * size, heavy: 8 * size, throat: [2.2 * size, 'sigh', 31], moment: (t, run) => steps.at(t, run.at.feet ? run.at : (run.at = steps.fresh())),
    feel: (c, run) => { looks(34, 1.9, .5, t => .5 * Math.sin(.17 * t))(c, run); c.self.high = breath ? breath.answer(run.at.x, run.at.z, run.t) : 0 },
    pieces: [
      ...[['near', body], ['far', whole]].map(([only, part]) => ({ part, only, place: (run, out) => swung(out, .08 * Math.sin(.55 * run.t), 0, .02 * Math.sin(.36 * run.t + 2), .02 * Math.sin(.32 * run.t)) })),
      { part: neck, only: 'near', place: (run, out) => { const { look = 0, high = 0 } = run.self ?? {}; swung(out, 11, .75 * look, -.22 * high + .04 * Math.sin(.5 * run.t), .05 * Math.sin(.37 * run.t)); out[14] += .4 } },
      ...strings.map(([x, y, z], i) => { const k = .85 + .06 * (i * 5 % 9); return { part: string, i, only: 'near', place(run, out) { const q = TAU * run.at.gone / steps.step * 2.5 - .5 * i, much = .10 * (1 - run.at.still) + .03; swung(out, y, .4 * i, much * Math.sin(q), much * Math.cos(.7 * q)); out[12] = x; out[14] = z; for (const c of [0, 1, 2, 4, 5, 6, 8, 9, 10]) out[c] *= k } } }),
      ...legs, ...ripples(5, 1.5, water),
    ],
  })
}
// #endregion

// #region garland
// A rope of sisters in the air, each of them an animal of her own. The rope goes along a closed way that has a height at every point, and two waves run along it: one up and down, one from side to side.
export function garland({ size = 1, floats = 13, way, speed = 1.2, late = 0 }) {
  const gap = 2 * size, grown = i => .5 + .7 * Math.sin(Math.PI * (.12 + .8 * i / (floats - 1))), kit = () => taken(wilds.garland({ floats }), 'float').follow([0, 0, 0]).roll(0).size(1), only = i => part('one').emit(kit().without(...Array.from({ length: floats }, (_, k) => k).filter(k => k !== i)), times(floats))
  const forms = [poured('garland lead', 1100, () => only(0)), poured('garland float', 1300, () => only(6)), poured('garland young', 1500, () => only(floats - 2))], cord = poured('garland cord', 40, () => taken(wilds.garland({ floats }), 'cord').follow([0, 0, 0]).turn(0).tilt(0).size(1).where(() => true))
  const spot = { x: 0, y: 0, z: 0, turn: 0 }, where = Array.from({ length: floats }, () => [0, 0, 0, 0]), world = identity()
  const moment = (t, run) => {
    for (let i = 0; i < floats; i++) { const s = i * 2; way.at((t + late) * speed - i * gap, spot); const side = size * 1.6 * Math.sin(.19 * s + .17 * t), w = where[i]; w[0] = spot.x + side * Math.cos(spot.turn); w[1] = spot.y + size * (Math.sin(.3 * s - .28 * t) + .2 * Math.sin(.5 * t + i)); w[2] = spot.z - side * Math.sin(spot.turn); w[3] = spot.turn }
    const [x, y, z, turn] = where[0]; Object.assign(run.at, { x, y, z, turn })
  }
  return puppet('garland', { size: 1, wide: gap * floats, coarse: 110, moment, pieces: [
    ...where.flatMap((w, i) => { const own = i === 0 ? 0 : i > floats - 5 ? 2 : 1; return own === 1 ? [[w, i, 1]] : [[w, i, own, 'near'], [w, i, 1, 'far']] }).map(([w, i, own, only]) => ({ part: forms[own], i, only, place(run, out) { const k = size * grown(i), roll = .1 * Math.sin(.28 * run.t - .5 * i); put(world, w[0], w[1], w[2], roll * Math.sin(w[3]), 1, roll * Math.cos(w[3]), -Math.cos(w[3]), 0, Math.sin(w[3]), k); within(run.root, world, out) } })),
    // The cord between two sisters starts at one of them and points at the next.
    ...where.slice(1).map((b, i) => ({ part: cord, i, only: 'near', place(run, out) { const a = where[i], y = a[1] + .4 * size * grown(i), dx = b[0] - a[0], dy = b[1] + .4 * size * grown(i + 1) - y, dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1; put(world, a[0], y, a[2], dx / l, dy / l, dz / l, 0, 1, .1); for (const q of [4, 5, 6]) world[q] *= l; within(run.root, world, out) } })),
  ] })
}
// #endregion

// #region coneback
// A grazer. Two strong legs pull, and the stomach creeps behind on its broad foot. In a rest its head is down and sweeps the grass. When the breath comes by, it looks up. young: a small one with pale plates.
export function coneback({ size = 1.3, young = 0, breath = null, far = 62 + 26 * size, ...walk }) {
  const kind = young ? 'calf' : 'cow', kit = () => wilds.coneback({ young }), hips = [[.95, 2, 1.5], [-.95, 2, 1.5]], poses = (name, triangles, make) => poured(`${kind} ${name}`, triangles, make)
  // Four feet carry it, but only the two in front are legs. The others are the places below its belly where the ground counts.
  const feet = scaled([[1.45, 2], [-1.45, 2], [-.9, -2.8], [.9, -2.8]], size), steps = strider({ stride: 1.5 * size, duty: .62, lift: .5 * size, sway: .12, bob: .02 * size, lean: .85, slow: 2, ...walk, feet, lifts: [0, .5, .25, .75] })
  const beast = () => part('beast').emit(taken(kit(), 'body').lift(0)).emit(taken(kit(), 'hair'), times(92)), front = () => taken(kit(), 'head').follow([0, 0, 0]).tilt(0).turn(0), body = poses('body', young ? 2600 : 6500, beast), head = poses('head', young ? 900 : 1500, () => part('holder').emit(front())), whole = poses('whole', young ? 1400 : 1900, () => part('whole').emit(beast()).emit(front().tilt(10).follow([0, 2, 2.4]))), rad = TAU / 360
  return Object.assign(puppet('coneback', {
    size, wide: 6 * size, far, coarse: 34 + 16 * size, heavy: 2.4 * size, throat: young ? [.72 * size, 'ask', 13] : [.72 * size, 'moan', 26], state: { eating: 1 }, moment: (t, run) => steps.at(t, run.at.feet ? run.at : (run.at = steps.fresh())),
    feel: (c, run) => { looks(9, 1, 1.2, t => .35 * Math.sin(.31 * t + 2 * young))(c, run); const { self } = c, high = self.high = breath ? breath.answer(run.at.x, run.at.z, run.t) : 0; self.eating = (.15 + .85 * soft(.35, .9, run.at.still)) * (1 - Math.max(high, .8 * (self.met ?? 0))) },
    pieces: [
      ...[['near', body], ['far', whole]].map(([only, part]) => ({ part, only, place: (run, out) => { const q = Math.sin(.9 * run.t + 3 * young); swung(out, .03 * q, 0, 0, 0, 1 + .012 * q, 1 + .018 * q) } })),
      { part: head, only: 'near', place: (run, out) => { const { look = 0, high = 0, eating = .5 } = run.self ?? {}, sweep = .22 * Math.sin(.8 * run.t) * eating; swung(out, 2, look + sweep, rad * ((34 - 12 * young) * eating - 16 - 16 * high + 2 * Math.sin(2.07 * run.t)), 0); out[14] += 2.4 } },
      ...legsOf({ hips, bones: [1.08, 1.24], ankle: .2, thigh: poses('leg', 220, () => taken(kit(), 'leg')), shin: poses('shin', 420, () => taken(kit(), 'shin')), foot: poses('foot', 260, () => taken(kit(), 'foot')) }),
    ],
  }), { round: steps.round })
}
// #endregion

// #region coiler
// The long animal that swims in the dunes. Its body is a row of barrels, each drawn a little over the next one, and all of them go along one line that rises out of the sand and dives into it again.
// arches: how many times it comes up in a round. high: how far above the sand the middle of its back gets. Where it goes in and out, the sand stands up around it. swim: another way through the sand, such as the hunt of sands.js.
export function coiler({ size = 1, segments = 26, way, speed = 1.6, late = 0, arches = 4, high = 2.8, height = () => 0, far = 170, swim = swims(way, { size, speed, late, arches, high, height }) }) {
  const gap = 1.12 * size
  const wide = i => { const u = i / (segments - 1); return (i < 3 ? .74 + .09 * i : 1) * (1 - .82 * Math.max(0, (u - .3) / .7) ** 1.5) }, rad = TAU / 360
  // One barrel: narrow in front, where it slips under the one before, with two rows of scales, a fin on each side and a blade on its back. It lies along y, and its head end is up.
  const hide = p => p.marks('skin').tint('petal').shade('wine'), barrel = turned([[.2, -.12], [.74, -.06], [.94, .1], [.92, .5], [.82, 1], [.7, 1.34], [.2, 1.4]]).sides(20).steps(9)
  const scale = part('scale').shape(blade({ length: 1, width: .62, curl: .5, fold: .12, belly: .5 }).steps(4)).marks('leaf').tint(({ i, rng }) => blend('moss', 'petal', .35 + .3 * (i % 2) + rng(-.14, .14))).fade('light').shade('under')
  const row = (n, y, r, turn, k) => scale.size(k).follow(({ i }) => { const [x, , z] = polar(360 * i / n + turn, r); return [x, y, z] }).turn(({ i }) => 360 * i / n + turn).tilt(166)
  const ring = poured('coiler barrel', 560, () => hide(part('barrel').shape(barrel)).emit(row(11, 1.3, .74, 0, .8), times(11)).emit(row(11, .72, .9, 16, .8), times(11))
    .emit(part('fin').shape(blade({ length: 1.25, width: 1.1, curl: .35, fold: .06, belly: .4 }).steps(5)).marks('veil').tint('flower').fade('light').shade('red').sway(.25).follow(({ i }) => [i ? -.82 : .82, .55, -.1]).turn(({ i }) => i ? -90 : 90).tilt(112), times(2))
    .emit(part('blade').shape(blade({ length: 1, width: .8, curl: .3, fold: .1, belly: .45 }).steps(5)).marks('leaf').tint('flower').fade('light').shade('wine').follow([0, .7, .84]).tilt(152), one()))
  const head = poured('coiler head', 1700, () => part('holder').emit(taken(coils.coiler([[0, 0, 0], [0, 0, 4], [0, 0, 8]], { thick: 1 }), 'head').follow([0, 0, 0]).turn(0).tilt(0).size(1)))
  const heap = poured('coiler heap', 260, () => part('heap').shape(turned([[2.5, -.25], [1.75, .22], [1.25, .52], [1, .3], [.8, -.3]]).rough(.2, .5).sides(26).steps(8)).marks('stone').tone('rings').tint('wood').shade('stain').fade('foam'))
  const where = Array.from({ length: segments + 2 }, () => [0, 0, 0]), world = identity(), at_ = swim.at, { gates } = swim, body = segments * gap
  return puppet('coiler', { size: 1, wide: body, far, throat: [1.3, 'moan', 28], state: { awake: 1 }, moment: (t, run) => { const gone = run.gone = swim.gone(t), turn = at_(gone, where[0]); Object.assign(run.at, { x: where[0][0], y: where[0][1], z: where[0][2], turn }); if (run.awake) { at_(gone + gap, where[segments + 1]); for (let i = 1; i <= segments; i++) at_(gone - i * gap, where[i]) } }, feel: looks(16, .8, 1.5), pieces: [
    { part: head, place(run, out) { const a = where[segments + 1], b = where[1], w = where[0], dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], l = Math.hypot(dx, dy, dz) || 1, look = run.self?.look ?? 0, c = Math.cos(look), q = Math.sin(look), fx = dx / l * c + dz / l * q, fz = dz / l * c - dx / l * q; put(world, w[0] + dx / l * .7 * size, w[1] + dy / l * .7 * size, w[2] + dz / l * .7 * size, 0, 1, 0, fx, 0, fz, 1.45 * size); const tall = dy / l, flat = Math.sqrt(Math.max(0, 1 - tall * tall)); put(world, world[12], world[13], world[14], -fx * tall, flat, -fz * tall, fx, tall, fz, 1.45 * size); within(run.root, world, out) } },
    ...Array.from({ length: segments }, (_, i) => ({ part: ring, i, place(run, out) {
      const w = where[i + 1], a = where[i], dx = a[0] - w[0], dy = a[1] - w[1], dz = a[2] - w[2], l = Math.hypot(dx, dy, dz) || 1, k = size * 1.05 * wide(i) * (1 + .03 * Math.sin(.9 * run.t - .5 * i))
      put(world, w[0], w[1], w[2], dx / l, dy / l, dz / l, 0, 1, 0, k); for (const q of [4, 5, 6]) world[q] *= l / k / 1.0 * 1.02; within(run.root, world, out)
    } })),
    ...gates.map((g, i) => ({ part: heap, i, place(run, out) { const since = ((run.gone - g.s) % swim.long + swim.long) % swim.long, k = soft(-1, 3, since) * soft(body + 14, body, since) * size; put(world, g.x, g.y - .1 + .02 * Math.sin(9 * run.t + i), g.z, 0, 1, 0, 0, 0, 1, Math.max(1e-4, k)); within(run.root, world, out) } })),
  ] })
}
// #endregion

// #region drowser
// It lies still, and people take it for a hill. Its back rises and sinks with every breath. When the breath of the shell comes by, it draws a deep one of its own. An eye as large as a guest opens for whoever stands in front of it, and follows him.
export function drowser({ size = 1.1, x = 0, y = 0, z = 0, turn = 0, breath = null }) {
  const kit = () => wilds.drowser(), one_ = (name, triangles, make) => poured('drowser ' + name, triangles, make), held = (...list) => list.reduce((p, q) => p.emit(q), part('holder')), awake = run => hold((run.self?.met ?? 0) + .35 * (run.self?.high ?? 0)), rad = TAU / 360
  // Its back is one surface, and what grows on it is another one. So the hill keeps its outline from far away.
  const hide = () => stateOf(taken(kit(), 'back')).set.shape, hill = () => part('back').shape(hide()).marks('land').tint('lawn').shade('under').fade('stone'), growth = () => {
    const { position: P } = hide().mesh(), high = (x, z) => { let y = 0, far = 1; for (let k = 0; k < P.length; k += 3) { const d = Math.hypot(P[k] - x, P[k + 2] - z); if (d < .3 && P[k + 1] > y || d < far && !y) { far = d; y = Math.max(y, P[k + 1]) } } return y }, on = list => aloft(list.map(([x, z, turn = 0, down = .1]) => [x, high(x, z) - down, z, turn])), rng = random('grove'), wild = (n, r0, r1) => Array.from({ length: n }, () => { const a = rng(TAU), r = Math.sqrt(rng(r0, r1)); return [8 * r * Math.sin(a), 6.9 * r * Math.cos(a) - .4, rng(360)] })
    const caps = [[-2.7, -2.7, 5.4, 4.6], [.9, -3.6, 6.6, 5.2], [3.5, -1.9, 4.4, 3.6], [-4.4, -.4, 3, 2.6], [2.4, .8, 2.6, 2.3], [-1, -1, 3.4, 2.9], [4.9, -3.4, 2.4, 2.2]]
    return part('grove').emit(({ i }) => cap({ height: caps[i][2], wide: caps[i][3], tint: i % 3 === 1 ? 'petal' : 'flower', seed: i + 1 }), on(caps.map(([x, z], i) => [x, z, 70 * i]))).emit(plants.cushionPale, on(wild(13, .02, .6))).emit(plants.tubesBright, on(wild(6, .05, .5))).emit(plants.mossrock, on(wild(6, .3, .75))).emit(kits.cairn({ stones: 5, size: .8 }), on([[.6, -.6]]))
  }, limbs = () => part('arms').emit(taken(kit(), 'arm'), times(2)), nose = () => part('face').emit(taken(kit(), 'nostril'), pair([.62, .62, 6.35])).emit(taken(kit(), 'snout'), pair([.6, .88, 6.05]))
  const back = one_('back', 2600, hill), grove = one_('grove', 8200, growth), arms = one_('arms', 2600, limbs), face = one_('face', 500, nose), whole = one_('whole', 6000, () => part('whole').emit(hill()).emit(growth()).emit(limbs()).emit(nose()).emit(taken(kit(), 'lid').tilt(24), pair([2.7, 1.25, 5.6], 16)))
  const ball = one_('eye', 700, () => held(taken(kit(), 'ball'), taken(kit(), 'iris'), taken(kit(), 'pupil'))), lid = one_('lid', 560, () => held(taken(kit(), 'lid').tilt(0))), under = one_('underlid', 260, () => held(taken(kit(), 'underlid').tilt(0)))
  // Something at an eye, turned to the side and tipped forward by so many degrees.
  const tipped = (out, i, turn, tilt) => { const a = (i ? -16 : 16) * rad + turn, b = tilt * rad, s = Math.sin(a), c = Math.cos(a), u = Math.sin(b), v = Math.cos(b); put(out, i ? -2.7 : 2.7, 1.25, 5.6, s * u, v, c * u, s * v, -u, c * v) }, still = out => put(out, 0, 0, 0, 0, 1, 0, 0, 0, 1)
  return puppet('drowser', {
    size, wide: 10 * size, moment: (t, run) => { Object.assign(run.at, { x, y, z, turn }); run.high = breath ? breath.answer(x, z, t) : 0 },
    feel(c, run) {
      const { self, near, dt } = c, guest = near('traveler', 16 * size)[0], s = Math.sin(turn), q = Math.cos(turn), gx = guest ? guest.to.x * guest.far - 5.6 * size * s : 0, gz = guest ? guest.to.z * guest.far - 5.6 * size * q : 0, far = Math.hypot(gx, gz), ahead = guest ? (gx * s + gz * q) / (far || 1) : -1          // the way to him from between the eyes
      const close = ahead > .1 ? soft(8, 4, far / size) : 0; self.met = towards(self.met ?? 0, close, dt, close > (self.met ?? 0) ? .9 : .35); self.look = towards(self.look ?? 0, close ? hold(short(Math.atan2(gx, gz) - turn), -.6, .6) : 0, dt, 1.6); self.high = run.high
    },
    pieces: [
      ...[['near', back], ['near', grove], ['far', whole]].map(([only, part]) => ({ part, only, place: (run, out) => { still(out); out[5] = 1 + .022 * Math.sin(.5 * run.t) + .05 * run.high * Math.sin(.32 * run.t) } })), { part: arms, only: 'near', place: (_, out) => still(out) }, { part: face, only: 'near', place: (run, out) => { still(out); out[5] = 1 + .03 * Math.sin(.5 * run.t - .6) } },
      ...[0, 1].flatMap(i => [
        { part: ball, i, only: 'near', place: (run, out) => tipped(out, i, .7 * (run.self?.look ?? 0), 0) },
        { part: lid, i, only: 'near', place: (run, out) => tipped(out, i, 0, 24 - 34 * awake(run) + 26 * Math.max(0, Math.sin(.41 * run.t + 1.1 * i) - .985) / .015 * awake(run)) },          // now and then it blinks, one eye after the other
        { part: under, i, only: 'near', place: (run, out) => tipped(out, i, 0, 192 + 12 * awake(run)) },
      ]),
    ],
  })
}
// #endregion
