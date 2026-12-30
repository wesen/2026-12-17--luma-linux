// Who lives in the house at the end of the long steps (lookout.js). In the end it is whoever comes up.
// From below one sees a lit window, and in front of the black wall a face at the height of a face, so one takes it for somebody in black who waits at the door. Nearer, there is no body below it, only a neck that goes up into the window. When one has nearly arrived it goes back the way it came, up and in, and looks at one until the end.
// Upstairs there is nobody, only a cushion with two dents. Whoever stands there and looks out sees somebody come up the steps. It is he himself, exactly as he came: where he stood still, it stands still, and when he looked up at the window, it looks up. It goes around the corner of the house. Then there are steps on the stair, at the door, in the room, up to the place where he stands. Whoever turns round sees nobody, and as long as he looks, nobody takes a step.
// Then he has stayed. Whoever comes up the steps later sees himself leaning in the window. The neck goes up over the roof, and up there the head looks where he looks.
//   lookoutIn(housesOf, foot, head)   for the moves of the Village. foot, head: where the long steps begin and where they end, in the measures of the district
//   standOf(house, place, water) where that house stands: { at: [x, y, z], turn: in radians }
import * as T from '../vendor/three.module.min.js'
import { aloft, live, part } from './core.js'
import { filmOf, walking } from './films.js'
import { bonesOf } from './figure.js'
import { FACE, personWith } from './necks.js'
import { glow, lookout, ROOM, toWorld } from './lookout.js'
import { gazeFrom, turned } from './standing.js'
import { knows, lookOf, looksLike, stays, staysOf } from './stays.js'
import { keeper } from './tenants.js'
import { Throng } from './throng.js'
import { stands, unseen } from './wake.js'

const RAD = Math.PI / 180, KEY = 'terraces', EYES = 1.6, here = aloft([[0, 0, 0]]), hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const standOf = (q, place, water) => { const [x, z] = place.place(q.u, q.v); return { at: [x, q.y - water, z], turn: Math.atan2(...place.out) + q.turn * RAD } }

// #region leaner
// Somebody who leans on the cushion with both arms. DEEP: so far behind the front of the house are his feet. All that follows is measured from them: x to the side, y up, z out of the window.
const DEEP = .63, LEAN = { hips: [0, .87, -.16], feet: [[.12, 0, -.02, 8], [-.14, 0, -.24, -14]], lean: [32, 0], stoop: 16, look: [0, 16, 0], hands: [{ at: [-.16, .90, .60], points: [-1, -.05, .15], back: [0, 1, .1], curl: .3 }, { at: [.13, .94, .66], points: [1, -.05, .15], back: [0, 1, .1], curl: .3 }] }
// The two ways that his neck can take. DOWN: out, and down along the wall. The head hangs beside its end, where the head of somebody would be who stands before the house, and the neck comes up into it with a small bow. This bow goes with the head wherever it goes. OVER: out, past the eaves, and up over the roof.
const G = -ROOM.floor, DOWN = [[.03, 1.55, .66], [.15, 1.45, 1.02], [.34, .70, 1.10], [.50, -.35, 1.04], [.62, G + 1.43, .98]], OVER = [[.01, 1.50, .34], [.04, 1.70, .78], [.08, 2.02, 1.26], [.13, 2.55, 1.60], [.20, 3.4, 1.72], [.26, 4.4, 1.58], [.29, 5.05, 1.40], [.30, 5.50, 1.42]]
const smooth = points => { const out = []; for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(q => points[hold(q, 0, points.length - 1)]); out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))) } return [...out, points.at(-1)] }
const lineOf = points => { const P = smooth(points), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((v, k) => v - P[i - 1][k]))); return { long: L.at(-1), at(s) { s = hold(s, 0, L.at(-1)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return P[i].map((v, k) => mix(P[i - 1][k], v, t)) } } }
// The way of the neck is given to the program as POINTS places: ALONG of them along its way, three in the bow, one below the head and one in it. BESIDE: where the head is, seen from the lower end of the way. DEEP_: how far the bow goes below that.
const ALONG = 10, POINTS = ALONG + 5, BESIDE = [.36, .12, .22], DEEP_ = .27
const NECKED = `uniform vec3 base_,pivot_,way_[${POINTS}],head_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.x,.001);b.show=step(.01,rowB.x);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
vec3 round_(vec3 p,vec3 a){vec3 s=sin(a),c=cos(a);p.xy=vec2(p.x*c.z+p.y*s.z,p.y*c.z-p.x*s.z);p.yz=vec2(p.y*c.y-p.z*s.y,p.z*c.y+p.y*s.y);p.xz=vec2(p.x*c.x+p.z*s.x,p.z*c.x-p.x*s.x);return p;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,0.,0.);float w=hip.z;if(w==0.)return;if(w<0.){p=base_;return;}
  if(w>1.5){p=round_(p-pivot_,rowB.yzw)+head_;n=round_(n,rowB.yzw);return;}
  float s=min(w,.9999)*${POINTS - 1}.;int i=int(s);float f=s-float(i),f2=f*f,f3=f2*f;vec3 P=way_[i],Q=way_[i+1],a=.5*(Q-way_[max(i-1,0)]),c=.5*(way_[min(i+2,${POINTS - 1})]-P),m=(2.*f3-3.*f2+1.)*P+(f3-2.*f2+f)*a+(3.*f2-2.*f3)*Q+(f3-f2)*c,t=normalize((6.*f2-6.*f)*(P-Q)+(3.*f2-4.*f+1.)*a+(3.*f2-2.*f)*c+vec3(1e-6,1e-5,0.));
  vec3 q=normalize(mix(vec3(1.,0.,0.),vec3(0.,0.,1.),smoothstep(.45,.62,w))),e=normalize(q-t*dot(q,t)),r=cross(e,t),W=b.at+b.x*m.x+b.y*m.y+b.z*m.z;p*=max(1.,distance(W,eye)*perPixel*.8/.05);p=m+e*p.x+r*p.z;n=normalize(e*n.x+r*n.z);}`
const turnedBy = ([x, y, z], [yaw, nod, tilt]) => { let c = Math.cos(tilt), s = Math.sin(tilt); [x, y] = [x * c + y * s, y * c - x * s]; c = Math.cos(nod); s = Math.sin(nod); [y, z] = [y * c - z * s, z * c + y * s]; c = Math.cos(yaw); s = Math.sin(yaw); return [x * c + z * s, y, z * c - x * s] }
// q: which way is sideways, for what is round about the neck. It must never point along it. So it is x as long as the neck goes up, over and down, and z in the loop below the head. (Where it did, the neck had a crease.)
// Where the neck ends in the head, and where it is shortly before that.
const JOINT = [0, -.062, -.012], BELOW = [0, -.20, -.045]
// Somebody whose neck can take any way. way: POINTS places along it, and head: where the head is, all of them seen from his feet. A: where he stands, B: his size, and how far the head is turned, looks down and is tilted.
const wayOn = (stage, name, p) => { const way = Array.from({ length: POINTS }, () => new T.Vector3()), head = new T.Vector3(), [A, B] = [new Float32Array(4), new Float32Array(4)], t = new Throng(stage, { name, bodies: p.bodies, uniforms: { ...p.uniforms, way_: way, head_: head }, many: 1, motion: p.glsl + NECKED, rows: 2 }); return { t, way, head, A, B, put(form) { t.put([A, B], i => i || !B[0] ? -1 : form) } } }
let lean = null; const leaner = () => lean ??= personWith({ wear: 'coat', face: { ...FACE, seed: 12, open: .8 } }, 9, LEAN)
export function leanerOn(stage, name) {
  const p = leaner(), { t, way, head, A, B, put } = wayOn(stage, name, p)
  const base = p.base, home = [base[0], base[1] + .30, base[2] + .16], lines = [DOWN, OVER].map(l => lineOf([base, ...l]))
  // out: how much of the way the head has gone, from 0, where the head of an ordinary person is, to 1. over: it takes the way over the roof. sway: how far it moves by itself.
  return { t, home, way, head, reach: over => lines[+!!over].long, set({ x, y, z, turn, size = 1, out = 1, over = false, look = [0, 0, 0], sway = [0, 0] }) {
    const line = lines[+!!over], s = mix(.34, line.long, out), swing = q => { const k = (q / line.long) ** 2; return [sway[0] * k, 0, sway[1] * k] }, on = q => line.at(q).map((v, k) => v + swing(q)[k]), low = on(s)
    // bow: 1 where the neck comes down from above, 0 where it goes out or up, and then it comes to the head from behind.
    const bow = soft(.15, .85, (line.at(s - .14)[1] - line.at(s)[1]) / .14), end = low.map((v, k) => v + bow * BESIDE[k]), below = turnedBy(BELOW, look).map((v, k) => end[k] + v), last = s - .34 * (1 - bow), a = on(last)
    for (let i = 0; i < ALONG; i++) way[i].set(...on(last * i / (ALONG - 1)))
    for (let j = 1; j < 4; j++) { const w = j / 4, f = Math.PI * w, k = (1 - Math.cos(f)) / 2, straight = on(last + (s - last) * .6 * w).map((v, q) => mix(v, below[q], w * w)), round = [mix(a[0], below[0], k), mix(a[1], below[1], w * w) - DEEP_ * Math.sin(f), mix(a[2], below[2], k)]; way[ALONG - 1 + j].set(...straight.map((v, q) => mix(v, round[q], bow))) }
    way[POINTS - 2].set(...below); way[POINTS - 1].set(...turnedBy(JOINT, look).map((v, k) => end[k] + v)); head.set(...end)
    A.set([x, z, turn, y]); B.set([size, ...look]); const c = Math.cos(turn), n = Math.sin(turn); return { x: x + size * (end[0] * c + end[2] * n), y: y + size * end[1], z: z + size * (end[2] * c - end[0] * n) }
  }, put }
}
// #endregion

// #region oneself
// Somebody in a coat who walks, stands and looks around. He has no face: nobody knows how he looks to others. rowB: his place in the round of a walk, his size, how much he stands, how far his head is turned. rowC: how far he looks down.
const STEPS = 14, SELF = `uniform vec2 neck_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.y,.001);b.show=step(.01,rowB.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
vec3 round_(vec3 p,vec3 a){vec3 s=sin(a),c=cos(a);p.yz=vec2(p.y*c.y-p.z*s.y,p.z*c.y+p.y*s.y);p.xy=vec2(p.x*c.z+p.y*s.z,p.y*c.z-p.x*s.z);p.xz=vec2(p.x*c.x+p.z*s.x,p.z*c.x-p.x*s.x);return p;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float f=fract(rowB.x)*${STEPS}.,t=fract(f);int a=int(f)%${STEPS};vec4 q=cell_(a),r=cell_((a+1)%${STEPS}),s=cell_(${STEPS});p=mix(mix(q.xyz,r.xyz,t),s.xyz,rowB.z);n=normalize(mix(mix(unfold(q.w),unfold(r.w),t),unfold(s.w),rowB.z)+vec3(0.,1e-5,0.));
  float w=clamp(hip.z,0.,1.);if(w<=0.)return;vec3 e=vec3(rowB.w,rowC.x,0.)*w,o=vec3(0.,neck_.x,neck_.y);p=round_(p-o,e)+o;n=round_(n,e);}`
let self_ = null; const oneself = () => self_ ??= (() => { const how = { wear: 'coat', seed: 5, eyes: false }, B = bonesOf(how, walking(0)), from = B.neck[0][1] - .012, [, top, front] = B.head.at; return { ...filmOf((_, f) => [how, f < STEPS ? walking(f / STEPS) : {}], { frames: STEPS + 1, forms: [.9, .45, .25], tag: (name, x, y) => Math.abs(x) < .34 ? soft(from, top + .012, y) : 0 }), neck: new T.Vector2(top, front) } })()
// #endregion

// #region tape
// How somebody came: a list of moments [seconds, x, y of the ground, z, where he looks, how far down, did he look at the one in the window]. Nobody waits longer than PAUSE seconds in it, however long he really stood there.
const PAUSE = 5, EVERY = .12
export function tightened(tape) { const out = []; let cut = 0, since = null; for (const [i, q] of tape.entries()) { const p = tape[Math.max(0, i - 5)], still = Math.hypot(q[1] - p[1], q[3] - p[3]) < .06; since = still ? since ?? q[0] : null; if (since !== null && q[0] - since > PAUSE) { cut += q[0] - tape[i - 1][0]; continue } out.push([q[0] - tape[0][0] - cut, ...q.slice(1)]) } return out }
// Whoever has come another way has not left a tape. Then somebody comes up who has stood still twice and looked up.
// points: where he begins, then the steps with all their bends, and at the end the foot of the stair.
export function invented(points, high) {
  const out = [], last = points.length - 1, far = i => Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); let t = 0, all = 0, gone = 0; for (let i = 2; i < last; i++) all += far(i); const stops = [.34 * all, .72 * all]
  for (let i = 1; i <= last; i++) {
    const [a, b] = [points[i - 1], points[i]], l = far(i), n = Math.max(1, Math.round(l / .16)), steps = i > 1 && i < last, yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n); out.push([t, x, high(x, z), z, yaw, .12, i > 1]); t += l / n / 1.25
      if (steps && gone + l * k / n >= stops[0] - .08) { stops.shift(); for (let w = 0; w < 26; w++) { out.push([t, x, high(x, z), z, yaw, -.1, true]); t += EVERY } }
    } if (steps) gone += l
  }
  return out
}
export const momentOf = (tape, t, from = 1) => { let i = Math.max(1, from); while (i < tape.length - 1 && tape[i][0] < t) i++; const a = tape[i - 1], b = tape[i], k = hold((t - a[0]) / (b[0] - a[0] || 1)); return { i, x: mix(a[1], b[1], k), y: mix(a[2], b[2], k), z: mix(a[3], b[3], k), yaw: a[4] + k * turned(b[4] - a[4]), nod: mix(a[5], b[5], k), at: k < .5 ? a[6] : b[6], over: t >= tape.at(-1)[0] } }
// #endregion

// #region lookout
// steps: the long steps from below to above, in the world: two points, or more where the way has bends (village.js). SHY: so near nobody comes to that face. NEAR_START: so near to the foot of the steps his way begins anew.
const SHY = 11, NEAR_START = 11, STEP = .66
// now.bold: for pictures, the head stays that far out (1: all the way) and does not go in.
export function livingOn(stage, world, stand, steps) {
  const to = toWorld(stand), [X, Y, Z] = stand.at, s = Math.sin(stand.turn), c = Math.cos(stand.turn), into = (x, y, z) => [(x - X) * c - (z - Z) * s, y - Y, (x - X) * s + (z - Z) * c], F = ROOM.floor, [W, D] = ROOM.half, [lx, ly, lz] = to([0, F, D - DEEP]), high = world.tables.height.at, corner = to([ROOM.stair.x, 0, ROOM.stair.from + .8])
  const watcher = leanerOn(stage, 'the one in the window'), mine = leanerOn(stage, 'whoever has stayed'), man = oneself(), [A, B, C] = [0, 1, 2].map(() => new Float32Array(4)), walker = new Throng(stage, { name: 'oneself', bodies: man.bodies, uniforms: { ...man.uniforms, neck_: man.neck }, many: 1, motion: man.glsl + SELF, rows: 3 })
  const look = gazeFrom({ at: [X, Z], wide: 1e6 }, 0), face = { x: lx, y: ly, z: lz }, me = { x: X, y: Y, z: Z, on: false }, over = { x: lx, y: ly, z: lz }
  const S = world.now.lookout = { inside: false, mode: 'watch', out: 1, v: 0, low: 0, yaw: 0, nod: .1, rest: 0, high: EYES, tape: [], on: false, last: -1, play: null, looks: 0, done: false, gone: 0, my: 0, mn: 0 }
  const foot = steps[0], beside = (x, z) => { let d = Infinity; for (let i = 1; i < steps.length; i++) { const [a, b] = [steps[i - 1], steps[i]], p = b[0] - a[0], q = b[1] - a[1], t = hold(((x - a[0]) * p + (z - a[1]) * q) / (p * p + q * q)); d = Math.min(d, Math.hypot(x - a[0] - t * p, z - a[1] - t * q)) } return d }
  // Everything that is measured from the visitor, once for every moment.
  let last = null; const step = now => {
    if (last === now.t) return; last = now.t; const { guest: g, dt } = now, [x, y, z] = into(g.x, g.y, g.z), up = y - S.high > F - .7, inside = up && Math.abs(x) < W + .1 && Math.abs(z) < D + .1, there = inside && Math.abs(x) < 1.15 && z > D - 1.35, out = g.look[0] * s + g.look[2] * c > .35, dark = world.now.dark; Object.assign(S, { x, y, z, inside, there }); S.away = Math.hypot(x, z - D)
    // It is dry in the room.
    const dry = inside ? S.dry ??= { at: [X, Z], turn: stand.turn, half: [W, D], y: [Y + F - .3, Y + ROOM.high] } : null; if (dark && (dry || dark.dry === S.dry)) dark.dry = dry
    // How he comes. It begins at the foot of the steps, each time anew.
    const off = beside(g.x, g.z), low = Math.hypot(g.x - foot[0], g.z - foot[1]); if (!S.tapeDone) {
      if (low < NEAR_START && !S.low_) { S.tape = []; S.on = true } S.low_ = low < NEAR_START; if (S.low_ && dt) S.high = hold(g.y - high(g.x, g.z), .9, 2.2); if (S.on && !inside && off > 13 && S.away > 9) { S.on = false; S.tape = [] }
      if (S.on && dt && now.t - (S.tape.at(-1)?.[0] ?? -9) >= EVERY) { S.tape.push([now.t, g.x, g.y - S.high, g.z, Math.atan2(g.look[0], g.look[2]), Math.atan2(-g.look[1], Math.hypot(g.look[0], g.look[2])), g.ahead(face.x, face.y, face.z) > .955]); if (S.tape.length > 4000) S.tape.shift() }
    }
    // At the window. Whoever looks out for a moment sees somebody come. now.climbs: for pictures, he comes without anybody at the window, and is already so many seconds on his way.
    const test = world.now.climbs; S.looks = there && out || test ? S.looks + dt : 0; if (S.looks > 1.2 && !S.play && !S.done && !staysOf(world)[KEY]) {
      const real = S.tape.length > 40; S.on = false; let tape = tightened(real ? S.tape : invented([[foot[0] + 4, foot[1] + 3], ...steps, [corner[0], corner[2]]], (a, b) => high(a, b))), k = tape.findIndex(q => { const p = into(q[1], q[2], q[3]); return p[2] < D + .3 && Math.abs(p[0]) < W + 2 && p[1] > .5 }); if (k > 0) tape = tape.slice(0, k)
      // The stair, the door and the room up to the window he goes in his own time, whatever he has looked at there.
      const way = [[ROOM.stair.x, 0, ROOM.stair.from + .3], [ROOM.stair.x, F, ROOM.stair.to], [ROOM.stair.x, F, ROOM.door[2]], [-W + .3, F, ROOM.door[2]], [-1.3, F, -.6], [0, F, D - 1.0]]; let t = tape.at(-1)[0]; for (let i = 0; i < way.length; i++) { const p = to(way[i]), q = tape.at(-1), l = Math.hypot(p[0] - q[1], p[1] - q[2], p[2] - q[3]), n = Math.max(1, Math.round(l / .12)); for (let e = 1; e <= n; e++) { t += l / n / (i ? .95 : 1.2); tape.push([t, mix(q[1], p[0], e / n), mix(q[2], p[1], e / n), mix(q[3], p[2], e / n), Math.atan2(p[0] - q[1], p[2] - q[3]), 0, false]) } }
      S.play = { tape, t: 0, i: 1, far: 0, still: 0, beat: 0, head: 0, nod: 0, turn: tape[0][4], last: [tape[0][1], tape[0][2], tape[0][3]], lift: 0 }; if (+test > 1) { const m = momentOf(tape, +test); Object.assign(S.play, { t: +test, last: [m.x, m.y, m.z], turn: m.yaw }) } S.high = real ? S.high : hold(g.y - Y - F, .9, 2.2)
    }
    if (S.play) playing(now, x, z, out)
    // He has stayed as soon as he is away, and cannot see how he appears there.
    if (S.done && !staysOf(world)[KEY] && !up && S.away > 9 && unseen(lx, ly + 1.4, lz, 1)) stays(world, KEY, { high: +S.high.toFixed(2), yaw: 0 })
  }
  const playing = (now, x, z, out) => {
    const P = S.play, { guest: g, dt } = now, was = P.last, q0 = into(...was), house = q0[2] < D + .15; if (house && !out && !world.now.climbs) return          // nobody takes a step while he looks into the room
    P.t += dt; const m = momentOf(P.tape, P.t, P.i); P.i = m.i; const d = Math.hypot(m.x - was[0], m.y - was[1], m.z - was[2]), speed = dt ? Math.hypot(m.x - was[0], m.z - was[2]) / dt : 0; P.far += d; P.last = [m.x, m.y, m.z]; const k = 1 - Math.exp(-7 * dt), way = speed > .25 ? Math.atan2(m.x - was[0], m.z - was[2]) : P.turn; P.still += ((speed < .22 ? 1 : 0) - P.still) * k; P.turn += turned(way - P.turn) * (1 - Math.exp(-5 * dt)); P.beat += Math.hypot(m.x - was[0], m.z - was[2]) / (walking.stride() * S.high / EYES)
    if (Math.floor(P.far / STEP) !== Math.floor((P.far - d) / STEP)) now.says.push(['sole', m.x, m.y + .05, m.z])
    // When he looked at the one in the window, it looks at the one in the window.
    const e = [g.x - m.x, g.y - m.y - S.high, g.z - m.z], yaw = m.at ? Math.atan2(e[0], e[2]) : m.yaw, nod = m.at ? Math.atan2(-e[1], Math.hypot(e[0], e[2])) : m.nod; P.head += hold(5 * (hold(turned(yaw - P.turn), -1.35, 1.35) - P.head), -2.6, 2.6) * dt; P.nod += hold(5 * (hold(nod, -.9, .8) - P.nod), -1.6, 1.6) * dt
    const q = into(m.x, m.y, m.z); Object.assign(me, { x: m.x, y: m.y, z: m.z, on: q[2] > D + .15 }); if (m.over) { S.play = null; S.done = true; S.tapeDone = true; me.on = false }
  }
  return [
    { t: watcher.t, who: [face], tend(_, now) {
      step(now); const { dt, guest: g, eye } = now, far = Math.hypot(eye[0] - lx, eye[2] - lz), stayed = !!staysOf(world)[KEY] || !!world.now.stayed; if (stayed || far > 300 || S.mode === 'gone' && (S.rest += dt) < 25) return { on: false }
      if (S.mode === 'gone') { if (S.away < 58 || !unseen(lx, ly + 1, lz, 1)) return { on: false }; Object.assign(S, { mode: 'watch', out: 1, low: 0, v: 0, rest: 0 }) }
      if (world.now.bold) S.out = +world.now.bold; else if (S.mode === 'watch' && (S.away < SHY || S.y - S.high > F - 1 && S.away < 30)) S.mode = 'in'
      // Slowly at first. It never hurries, and it never takes its eyes off him.
      if (S.mode === 'in') { S.v += ((S.out > .02 ? 1.25 : 0) - S.v) * (1 - Math.exp(-1.6 * dt)); S.out = Math.max(0, S.out - S.v * dt * hold(.25 + 2.4 * S.out) / watcher.reach(false)); if (S.out < .015) S.low += (.25 + S.low) * 1.5 * dt; if (S.low > 1.5) { Object.assign(S, { mode: 'gone', rest: 0 }); return { on: false } } }
      const dx = g.x - face.x, dy = g.y - face.y, dz = g.z - face.z, yaw = turned(Math.atan2(dx, dz) - stand.turn), nod = hold(Math.atan2(-dy, Math.hypot(dx, dz)), -.7, 1.0); S.yaw = turned(S.yaw + hold(3 * turned(hold(yaw, -2.2, 2.2) - S.yaw), -1.2, 1.2) * dt); S.nod += hold(3 * (nod - S.nod), -1, 1) * dt
      Object.assign(face, watcher.set({ x: lx, y: ly - S.low, z: lz, turn: stand.turn, out: S.out, look: [S.yaw, S.nod, .05 * Math.sin(now.t * .31)], sway: [.05 * Math.sin(now.t * .37), .02 * Math.sin(now.t * .53)] })); watcher.put(far < 11 ? 0 : far < 30 ? 1 : 2); return { near: far < 24 }
    } },
    { t: mine.t, who: [over], tend(_, now) {
      step(now); const list = staysOf(world)[KEY], { dt, eye } = now, far = Math.hypot(eye[0] - lx, eye[2] - lz); if (!list && !world.now.stayed || far > 300) return { on: false }; const yaw = look(now, 1.2), size = (list?.high ?? EYES) / EYES, off = turned(turned((yaw ?? 0) - stand.turn) - S.my); S.my = turned(S.my + hold(4 * off, -2.2, 2.2) * dt); S.mn += hold(4 * (look.state.down - S.mn), -1.1, 1.1) * dt
      Object.assign(over, mine.set({ x: lx, y: ly, z: lz, turn: stand.turn, size: 1, over: true, look: [S.my, S.mn, 0], sway: [.10 * Math.sin(now.t * .29), .06 * Math.sin(now.t * .41)] })); void size; mine.put(far < 11 ? 0 : far < 30 ? 1 : 2); if (far < 6 && S.inside) stands(now.dark, lx, lz, .24, ly, ly + 1.5); return { near: far < 24 }
    } },
    { t: walker, who: [me], tend(_, now) {
      step(now); const P = S.play; if (!P || !me.on) return { on: false }; const far = Math.hypot(me.x - now.eye[0], me.z - now.eye[2]); A.set([me.x, me.z, P.turn, me.y]); B.set([P.beat, S.high / EYES, P.still, P.head]); C.set([P.nod, 0, 0, 0]); walker.put([A, B, C], i => i ? -1 : far < 9 ? 0 : far < 26 ? 1 : 2); return { near: far < 24 }
    } },
  ]
}
let made = null; const built = () => made ??= { house: lookout(), light: glow() }
// On the plain behind the mountain (farewell.js) there is no roof over which his neck could go, so it goes straight up. From the train one sees a coat, and above it a neck that leaves the window at the top.
// When he is nearly there, the head comes down from above to the window, looks who it is, as they do in the lanes, and goes along with the train for as long as the neck reaches. UP: how high his head is. DOWN_: so many meters before the window it begins to come down, and there it has arrived. NEAR: so far from one's eyes it stays. FOLLOWS: so far it goes along, and in LAST meters more it comes to rest.
const UP = 6.6, DOWN_ = [7.5, .9], NEAR = 1.25, FOLLOWS = 3.6, LAST = 1.7
// The neck comes down beside the head and goes up into it, in a loop that one can see. One that bends right below the chin looks as if it ended there. So the loop opens long before the head has arrived, and the places by which the program knows its way lie closer together there: CLOSE, in meters.
const CLOSE = .2
const bows = (stage, face) => {
  const p = personWith({ wear: 'coat', seed: 5, face }, 0), [bx, by, bz] = p.base, { t, way, head, A, B, put } = wayOn(stage, 'stayed, terraces', p)
  return { t, tend(_, { guest: g, eye }, { x, y, z, turn, ahead, high }) {
    const size = high / EYES, s = Math.sin(turn), c = Math.cos(turn), dx = g.x - x, dz = g.z - z, at = [(dx * c - dz * s) / size, (g.y - y) / size, (dx * s + dz * c) / size], k = soft(...DOWN_, ahead), goes = at[0] > -FOLLOWS ? at[0] : -FOLLOWS - LAST * (1 - Math.exp((at[0] + FOLLOWS) / LAST))
    // It comes down beside the middle of the window, so one sees past it how far away the coat is.
    const end = [mix(0, goes - .12, k), mix(UP, at[1] + .04, k), mix(-.35, at[2] - NEAR / size, k)], [u, v, w] = at.map((q, i) => q - end[i]), to = soft(.12, .72, k), look = [mix(-.96 * Math.PI, Math.atan2(u, w), to), mix(.04, hold(Math.atan2(-v, Math.hypot(u, w)), -.6, 1.15), to), .16 * soft(.82, 1, k)], [ex, ey, ez] = end, below = turnedBy(BELOW, look).map((q, i) => end[i] + q)
    const opens = soft(.02, .45, k), far = i => [bx, mix(by, UP - .3, i / 7), mix(bz, -.36, (i / 7) ** 2)], near = [[.03 * goes, at[1] + .80, .03], [.20 * goes, at[1] + 1.75, .32], [.62 * goes + .2, at[1] + 2.1, 1.02], [ex + .50, ey + 1.0, ez - .16], [ex + .49, ey + .02, ez - .10], [ex + .27, ey - .43, ez - .07]]
    const line = lineOf([p.base, ...near.map((q, i) => far(i + 1).map((o, j) => mix(o, q[j], i < 3 ? k : opens))), below, turnedBy(JOINT, look).map((q, i) => end[i] + q)]), last = Math.min(1, CLOSE * (POINTS - 1) / line.long); way.forEach((q, i) => { const e = i / (POINTS - 1); q.set(...line.at(line.long * (last * e + (1 - last) * (1 - (1 - e) * (1 - e))))) }); head.set(...end)
    A.set([x, z, turn, y]); B.set([size, ...look]); const away = Math.hypot(eye[0] - x, eye[2] - z); put(away < 12 ? 0 : away < 30 ? 1 : 2); return { near: away < 24 }
  } }
}
looksLike(KEY, () => ({ own: bows, up: UP }))
export const lookoutIn = (housesOf, ...steps) => (place, world) => {
  const q = housesOf(world).find(h => h.own === 'window'); if (!q) return []; const stand = standOf(q, place, world.options.water), [x, , z] = stand.at; knows(world, KEY, { ...lookOf(KEY), at: toWorld(stand)(ROOM.free).filter((_, i) => i !== 1), facing: stand.turn }); const { house, light } = built()
  return [{ key: 'lookout', at: [x, z], y: q.y, turn: stand.turn / RAD, part: part('lookout').emit(house, here).emit(part('window').size(live(() => world.now.lookout?.inside ? .0002 : 1)).emit(light, here), here) }, { key: 'whoever looks out', at: [x, z], y: q.y, turn: 0, part: keeper('lookout', stage => livingOn(stage, world, stand, q.steps ?? steps.map(p => place.place(...p))), world) }]
}
// #endregion
