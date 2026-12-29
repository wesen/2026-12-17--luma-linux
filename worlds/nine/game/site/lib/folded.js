// Whoever lives on the Heap is folded. They lie where people keep what they do not need just now: in a suitcase, in a drawer, in a washtub. Nobody has thrown them away. They have put themselves there, very neatly, and they wait until somebody needs them.
// The farther up one comes, the less one sees of them. In the suitcase lies all of somebody. Out of the drawer looks half of somebody, as if from a train. Of the third one there are only two hands on a rim, and two eyes.
// All of them turn their head to whoever goes by, and each nods once. When one has passed and does not look, the lid falls shut behind one's back, and from then on there is only a closed suitcase on the way.
// At the very top stands a small house with four lit windows, and nobody in it. In its light lies an open suitcase, and it is empty: the free place of the Heap. Whoever stands still in it stays there, folded, and looks out over the whole valley.
//   foldedHere(place, world)   for the moves of the Heap. SPOTS: where everything stands
import * as T from '../vendor/three.module.min.js'
import { live, part } from './core.js'
import { bonesOf } from './figure.js'
import { filmOf } from './films.js'
import { FACE as SEEN } from './hillface.js'
import { Joinery } from './joinery.js'
import { kept } from './midden.js'
import { FACE } from './necks.js'
import { headed } from './slide.js'
import { staysAt } from './stays.js'
import { here, keeper } from './tenants.js'
import { Throng } from './throng.js'
import { seenAt } from './wake.js'
import { axis, onLedge, SPIRAL } from './whorl.js'

const RAD = Math.PI / 180, TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

// #region spots
// A place on the way up: t turns after its beginning, far from the foot of the heap (0) to the edge (1). Its front looks down the way, at whoever comes up. slope: so many meters the way falls for every meter in that direction.
const beside = (t, far, turn = 0) => { const at = onLedge(t, far), a = onLedge(t - .01, far), b = onLedge(t + .01, far), long = Math.hypot(b[0] - a[0], b[2] - a[2]); return { at, turn: Math.atan2(a[0] - b[0], a[2] - b[2]) + turn * RAD, slope: (b[1] - a[1]) / long } }
const [AX, AZ] = axis(SPIRAL.top)
export const SPOTS = {
  suitcase: beside(.25, .80), drawer: beside(1.13, .16, -28), tub: beside(1.74, .74),
  // The house with the light, and the free place in front of it. facing: over the fields, to where the train stands.
  light: { at: [AX + .85, SPIRAL.top, AZ - .95], turn: -14 * RAD }, free: { at: [AX - .85, SPIRAL.top, AZ + 1.55], turn: -20 * RAD },
}
// Nothing else lies there (midden.js).
kept.keeps = (x, y, z) => SEEN.keeps(x, y, z) || Object.values(SPOTS).some(({ at }) => Math.abs(y - at[1]) < 4 && Math.hypot(x - at[0], z - at[2]) < 2.6)
// #endregion

// #region things
const once = new Map(), thing = (name, make) => () => { if (!once.has(name)) once.set(name, make().made(name)); return once.get(name) }
// A case of one meter: as large as somebody who has taken trouble to fold himself. lined: white inside, so that one sees at once that it is empty.
const W = .50, D = .32, H = .20, T_ = .03, tipped = (h, slope) => { const a = Math.atan(slope), c = Math.cos(a), s = Math.sin(a); return slope ? h.bent(([x, y, z]) => [x, y * c - z * s, z * c + y * s]) : h }
const handle = (h, y, z) => { h.box('bone', [-.09, y - .010, z], [.09, y + .010, z + .012]); for (const x of [-.34, .34]) h.box('bone', [x - .022, y - .022, z], [x + .022, y + .022, z + .010]) }
const openCase = (slope, lined) => {
  const h = new Joinery(), inside = lined ? 'bone' : 'black'; h.box('black', [-W, 0, -D], [W, T_, D]); h.box('black', [-W, T_, D - T_], [W, H, D]); h.box('black', [-W, T_, -D], [W, H, T_ - D]); h.box('black', [-W, T_, -D], [T_ - W, H, D]); h.box('black', [W - T_, T_, -D], [W, H, D]); handle(h, .115, D)
  const x = W - T_ - .002, z = D - T_ - .002, y0 = T_ + .003, y1 = H - .012; h.face(inside, [[-x, y0, -z], [x, y0, -z], [x, y0, z], [-x, y0, z]], [0, 1, 0]); h.face(inside, [[-x, y0, -z], [x, y0, -z], [x, y1, -z], [-x, y1, -z]], [0, 0, 1]); h.face(inside, [[-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z]], [0, 0, -1]); for (const q of [-1, 1]) h.face(inside, [[q * x, y0, -z], [q * x, y0, z], [q * x, y1, z], [q * x, y1, -z]], [-q, 0, 0])
  // The lid leans back a little, and its lining is white in any case.
  h.at({ at: [0, H, -D - .01], tilt: -9 }, h => { h.box('black', [-W, 0, -.045], [W, .64, 0]); h.face('bone', [[-W + T_, T_, .004], [W - T_, T_, .004], [W - T_, .64 - T_, .004], [-W + T_, .64 - T_, .004]], [0, 0, 1]) }); return tipped(h, slope)
}
const shutCase = slope => { const h = new Joinery(); h.box('black', [-W, 0, -D], [W, .27, D]); for (const [a, b] of [[[-W, D], [W, D]], [[W, -D], [-W, -D]], [[-W, -D], [-W, D]], [[W, D], [W, -D]]]) h.wall([a[0], 0, a[1]], [b[0], 0, b[1]]).box('bone', 0, H - .005, Math.hypot(b[0] - a[0], b[1] - a[1]), H + .005, 0, .004, 'lr'); handle(h, .115, D); return tipped(h, slope) }
// A chest with four drawers, black with white fronts. out: how far the third one has been pulled out.
const C = { wide: .98, deep: .50, rows: [.05, .34, .63, .92, 1.21], out: .40, sits: .655 }
const chest = out => {
  const h = new Joinery(), a = C.wide / 2, d = C.deep, R = C.rows, top = R[4]; h.box('black', [-a, -.35, -d], [a, R[0], 0]); h.box('black', [-a - .02, top, -d - .02], [a + .02, top + .045, .03]); h.box('black', [-a, 0, -d], [a, top, -d + .02]); for (const x of [-a, a - .035]) h.box('black', [x, 0, -d], [x + .035, top, 0])
  for (let k = 0; k < 4; k++) {
    const y0 = R[k] + .010, y1 = R[k + 1] - .010, z = k === 2 ? out : 0, b = a - .042; h.box('black', [-a, y1, -d], [a, y1 + .020, 0]); h.box('bone', [-b, y0, z - .022], [b, y1, z]); for (const x of [-.24, .24]) h.lathe('black', [x, (y0 + y1) / 2, z], [0, 0, 1], [[0, .010], [.012, .012], [.016, .026], [.030, .024], [.034, 0]], 12)
    if (!z) continue; const w = [[-b, y0, -d + .03], [-b, y0, z - .02], [-b, y1 - .05, z - .02], [-b, y1 - .05, -d + .03]]; for (const q of [-1, 1]) { h.box('black', [q > 0 ? b - .016 : -b, y0, -d + .03], [q > 0 ? b : -b + .016, y1 - .03, z - .02]); void w } h.box('black', [-b, y0, -d + .03], [b, y0 + .014, z - .02])
  } return h
}
// A round tub of white staves with two black hoops, full of black water. shut: with a lid of boards on it.
const R0 = .43, R1 = .485, HIGH = .62, staves = shut => {
  const h = new Joinery(), at = y => R0 + (R1 - R0) * y / HIGH, n = 18; h.lathe('bone', [0, -.25, 0], [0, 1, 0], [[0, R0 - .02], [.25, R0], [.25 + HIGH, R1], [.25 + HIGH, R1 - .032], [.25 + HIGH - .16, at(HIGH - .16) - .032]], 36)
  for (const y of [.10, .47]) h.lathe('black', [0, y, 0], [0, 1, 0], [[0, at(y)], [0, at(y) + .006], [.036, at(y) + .008], [.036, at(y)]], 36); for (let i = 0; i < n; i++) { const a = TAU * (i + .3 * Math.sin(i * 7)) / n, s = Math.sin(a), c = Math.cos(a); h.beam('black', [s * (R0 - .001), 0, c * (R0 - .001)], [s * (R1 - .001), HIGH, c * (R1 - .001)], .009, .006) }
  if (!shut) h.lathe('black', [0, HIGH - .11, 0], [0, 1, 0], [[0, at(HIGH - .11) - .03], [.002, 0]], 36)
  else for (let i = 0; i < 6; i++) { const x0 = -R1 - .02 + (2 * R1 + .04) * i / 6 + .004, x1 = x0 + (2 * R1 + .04) / 6 - .008, z = Math.sqrt(Math.max(.02, (R1 + .02) ** 2 - Math.min(x0 * x0, x1 * x1))); h.box('bone', [x0, HIGH + .002, -z], [x1, HIGH + .026, z]) } if (shut) for (const z of [-.2, .2]) h.box('black', [-R1 * .86, HIGH + .026, z - .025], [R1 * .86, HIGH + .05, z + .025]); return h
}
// The house with the light: as high as somebody with his arm held up, and no larger than a telephone booth. Four windows without a curtain, a black foot, a roof that goes far out. One can look into it from every side, and there is nothing in it but light.
export const WINDOW = 1.62
const lit = () => {
  const h = new Joinery(), a = .74, b = .62, y0 = 1.18, y1 = 2.06, y2 = 2.20, sides = [[[-a, b], [a, b]], [[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]]]; h.box('black', [-a - .05, -.4, -b - .05], [a + .05, .10, b + .05]); h.box('black', [-a, .1, -b], [a, y0, b]); h.box('black', [-a, y1, -b], [a, y2, b])
  for (const [p, q] of sides) { const w = h.wall([p[0], 0, p[1]], [q[0], 0, q[1]]), l = w.long; w.quad('gold', 0, y0, l, y1, -.03).box('black', -.01, y0 - .03, l + .01, y0 + .02, -.03, .035, 'lr').box('black', 0, y0, .07, y1, -.03, .012, 'ud').box('black', l - .07, y0, l, y1, -.03, .012, 'ud').box('black', l / 2 - .018, y0, l / 2 + .018, y1, -.03, .004, 'ud') }
  // The roof, in two bows, and a cap on it.
  const ring = (x, z, y) => [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], A = [ring(a + .46, b + .44, y2 - .02), ring(a + .48, b + .46, y2 + .05), ring(a + .10, b + .06, y2 + .20), ring(.34, .20, y2 + .46), ring(.30, .10, y2 + .60)]; h.loft('black', A, { top: true, low: true }); h.box('black', [-.46, y2 + .56, -.07], [.46, y2 + .68, .07]); return h
}
// #endregion

// #region people
// Each knee and each elbow goes the other way than the last one, like the joints of a carpenter's rule.
const zigzag = ({ i }) => i % 2 ? 1 : -1, FOLDED = { knees: 3, elbows: 1, bends: { leg: zigzag, arm: zigzag }, shoes: 'sock' }
const rim = (x, y, z, out) => [1, -1].map(q => ({ at: [q * x, y, z], points: [q * out, -.25, 1], back: [0, 1, .3], curl: .5 }))
const WHO = {
  // He lies on his side as things lie in a suitcase, and only his face looks up. seen: how high above him there is something to look at. most: so far he turns his head, in degrees.
  suitcase: { m: { ...FOLDED, wear: 'uniform', elbows: 3, flat: .55, seed: 34, face: { ...FACE, open: .86 } }, most: 46, y: 0, pose: { hips: [.30, .11, -.04], chest: [-.18, .12, -.04], belly: [0, 1, 0], crown: [-1, .15, 0], look: [0, -84, 0], feet: [[.30, .12, .20, 100, 0], [.29, .12, .08, 80, 0]], knees: [[0, 0, 1], [0, 0, 1]], hands: [{ at: [.02, .235, -.02], points: [.8, 0, .5], back: [0, 1, 0], curl: .1 }, { at: [.04, .245, .06], points: [.8, 0, -.4], back: [0, 1, 0], curl: .1 }] } },
  // She sits in the drawer and holds on to its front with both hands.
  drawer: { m: { ...FOLDED, wear: 'coat', seed: 8, face: { ...FACE, hair: 'knot', nose: .7, old: .04, smile: .10, open: .82, seed: 8 } }, most: 80, y: C.sits, z: .17, pose: { hips: [0, .10, -.05], chest: [0, .50, 0], crown: [0, .94, .03], belly: [0, 0, 1], feet: [[.14, .04, .04, 20], [-.14, .04, .04, -20]], knees: [[.4, .1, .6], [-.4, .1, .6]], hands: rim(.21, .245, .235, .1) } },
  // Of the third one there is not much to see.
  tub: { m: { ...FOLDED, wear: 'coat', seed: 11, face: { ...FACE, old: .30, brows: .5, open: .90, seed: 21 } }, most: 70, y: 0, pose: { hips: [0, .02, -.10], chest: [0, .44, -.08], crown: [0, .88, -.04], belly: [0, 0, 1], feet: [[.16, .04, .1, 20], [-.16, .04, .1, -20]], knees: [[.5, .1, .6], [-.5, .1, .6]], hands: rim(.26, HIGH + .035, .40, .2) } },
}
// The head is made as if it looked straight ahead, and the program turns it around the end of the neck: rowB.xyz is where the face looks, rowC.xyz where the crown is, both in the measures of the body.
const people = new Map(), personFor = key => {
  if (!people.has(key)) { const { m, pose } = WHO[key], how = { plain: false, ...m }, { at, look, up } = bonesOf(how, pose).head, face = headed(m.face), film = filmOf(() => [how, pose], { frames: 1, forms: [.9, .45, .25], more: (b, ...a) => face({ ...b, head: { ...b.head, look: [0, 0, 1], up: [0, 1, 0] } }, ...a), tag: name => name === '' ? 1 : 0 }); people.set(key, { ...film, at, look: unit(look), up: unit(up), uniforms: { ...film.uniforms, pivot_: new T.Vector3(...at) } }) }
  return people.get(key)
}
// rowA: x, z, which way the thing faces, y. rowB.w: how large he is (0: nobody). rowC.w: how steep the way falls below him.
const TURNS = `uniform vec3 pivot_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.w,.001);b.show=step(.01,rowB.w);face(b,normalize(vec3(sin(rowA.z),-rowC.w,cos(rowA.z))),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,0.,0.);if(hip.z<.5)return;vec3 f=normalize(rowB.xyz),u=normalize(rowC.xyz-f*dot(f,rowC.xyz)),r=cross(u,f);p-=pivot_;p=pivot_+r*p.x+u*p.y+f*p.z;n=normalize(r*n.x+u*n.y+f*n.z);}`
const spun = (v, r) => { const a = Math.hypot(...r); if (a < 1e-5) return v; const k = r.map(q => q / a), c = Math.cos(a), s = Math.sin(a), w = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + w[i] * s + k[i] * d) }

// NEAR: from so far away he looks at whoever comes. GONE: so far one has to have passed him before he is put away.
const NEAR = 15, GONE = 6
const SHUTS = { suitcase: ['clap'], drawer: ['slide', 'push'], tub: ['clapper'] }
export const putAway = world => world.now.folded ??= {}
export function livesIn(stage, world, key, spot) {
  const man = personFor(key), { most, y = 0, z = 0 } = WHO[key], [X, Y, Z] = spot.at, c = Math.cos(spot.turn), s = Math.sin(spot.turn), feet = [X + z * s, Y - world.options.water + y, Z + z * c], head = [feet[0] + man.at[0] * c + man.at[2] * s, feet[1] + man.at[1], feet[2] + man.at[2] * c - man.at[0] * s]
  const [A, B, C_] = [0, 1, 2].map(() => new Float32Array(4)), t = new Throng(stage, { name: `folded in the ${key}`, bodies: man.bodies, uniforms: man.uniforms, many: 1, motion: man.glsl + TURNS, rows: 3 }), S = { r: [0, 0, 0], seen: 0, near: 0, met: false, nod: -1 }
  return { t, who: [{ x: head[0], y: head[1], z: head[2] }], tend(_, now) {
    const { guest: g, dt } = now, gone = putAway(world), far = Math.hypot(g.x - head[0], g.z - head[2]), ahead = g.ahead(...head); if (gone[key] || world.now.folded === 'shut') return { on: false }
    // Somebody has met him who has looked at him from nearby. When that one has passed and does not look any more, there is only a closed suitcase.
    S.seen = far < 4.6 && ahead > .8 ? S.seen + dt : Math.max(0, S.seen - dt); if (S.seen > .8) S.met = true; S.near = far < 2.9 && ahead > .86 ? S.near + dt : 0
    if (S.met && far > GONE && seenAt(feet[0], feet[1] + .5, feet[2], .9) < .02) { gone[key] = true; for (const word of SHUTS[key]) now.says.push([word, ...head]); return { on: false } }
    // Where the visitor is, seen from him, and by how much the head would have to turn for that. A neck does not turn farther than a neck turns.
    // Who lies turns it the shortest way (S.r: around which axis, and how far). Who sits turns it to the side and up or down, and holds it there when somebody is behind him.
    const dx = g.x - head[0], dz = g.z - head[2], to = unit([dx * c - dz * s, g.y - head[1], dx * s + dz * c]), lies = man.look[1] > .7, side = Math.atan2(to[0], to[2]), a = Math.acos(hold(dot(man.look, to), -1, 1)); let goal = [0, 0, 0]
    if (far < NEAR) goal = lies ? unit(cross(man.look, to)).map(v => v * Math.min(a, most * RAD)) : [hold(-Math.asin(to[1]), -.62, .5), Math.abs(side) > 2.5 ? S.r[1] : hold(side, -most * RAD, most * RAD), 0]
    const rate = now.fresh ? 1 : 1 - Math.exp(-2.6 * dt), step = S.r.map((v, i) => (goal[i] - v) * rate), l = Math.hypot(...step), slow = now.fresh ? 1 : Math.min(1, 1.5 * dt / Math.max(l, 1e-6)); S.r = S.r.map((v, i) => v + step[i] * slow)
    // He nods, once. It is a greeting, as one gives it to somebody whose name one has forgotten.
    if (S.near > 1.5 && S.nod < 0) S.nod = 0; const turn = v => lies ? spun(v, S.r) : spun(spun(v, [S.r[0], 0, 0]), [0, S.r[1], 0]); let f = turn(man.look), u = turn(man.up); if (S.nod >= 0 && S.nod < 1) { S.nod += dt / .95; const right = unit(cross(u, f)), n = 15 * RAD * Math.sin(Math.PI * hold(S.nod)) ** 1.5; f = spun(f, right.map(v => v * n)); u = spun(u, right.map(v => v * n)) }
    A.set([feet[0], feet[2], spot.turn, feet[1]]); B.set([...f, 1]); C_.set([...u, key === 'suitcase' ? spot.slope : 0]); t.put([A, B, C_], i => i ? -1 : far < 7 ? 0 : far < 22 ? 1 : 2); return { near: far < 16 }
  } }
}
// #endregion

// #region here
// What stands on the way is there twice, open and shut, and only one of the two has its size.
const thingFor = { suitcase: [slope => openCase(slope, false), shutCase], drawer: [() => chest(C.out), () => chest(0)], tub: [() => staves(false), () => staves(true)] }
// The one who stays sits in the case as in a small boat, with his hands on its sides.
const SITS = { hips: [0, .14, -.10], chest: [0, .60, -.02], crown: [0, 1.02, .02], belly: [0, 0, 1], feet: [[.20, .05, .02, 20], [-.20, .05, .02, -20]], knees: [[.5, .3, .6], [-.5, .3, .6]], hands: [1, -1].map(q => ({ at: [q * .40, .22, .26], points: [q * .3, 0, 1], back: [0, 1, 0], curl: .3 })) }
export function foldedHere(place, world) {
  const is = (key, shut) => live(() => (putAway(world) === 'shut' || !!putAway(world)[key]) === shut ? 1 : .0002), out = []
  for (const key of ['suitcase', 'drawer', 'tub']) {
    const spot = SPOTS[key], [open, shut] = thingFor[key], [x, y, z] = spot.at; out.push({ key, at: [x, z], y, turn: spot.turn / RAD, part: part(key).emit(part(`${key}, open`).size(is(key, false)).emit(thing(`${key}, open`, () => open(spot.slope))(), here), here).emit(part(`${key}, shut`).size(is(key, true)).emit(thing(`${key}, shut`, () => shut(spot.slope))(), here), here) })
    out.push({ key: `folded in the ${key}`, at: [x, z], y, turn: 0, part: keeper(`folded in the ${key}`, stage => [livesIn(stage, world, key, spot)], world) })
  }
  const { light, free } = SPOTS; out.push({ key: 'the light', at: [light.at[0], light.at[2]], y: light.at[1], turn: light.turn / RAD, part: thing('the house with the light', lit)() }, { key: 'the free case', at: [free.at[0], free.at[2]], y: free.at[1], turn: free.turn / RAD, part: thing('the free case', () => openCase(0, true))() })
  const mine = staysAt(world, { key: 'whorl', at: [free.at[0], free.at[2]], y: free.at[1] - world.options.water, facing: free.turn, pose: SITS, measure: { ...FOLDED, knees: 5, leg: 1.1 }, size: () => 1, wide: .60 }); out.push({ ...mine, y: free.at[1] }); return out
}
// Nobody walks through them: [x, z, how thick].
export const solidHere = () => [['suitcase', .46], ['drawer', .52], ['tub', .50], ['light', .80]].map(([key, r]) => [SPOTS[key].at[0], SPOTS[key].at[2], r])
// #endregion
