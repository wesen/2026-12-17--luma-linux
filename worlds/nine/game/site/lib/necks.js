// The long necks. Behind some houses of the Village somebody stands on the next ledge, in an ordinary coat and with his back to the way. His neck goes up and over the roof of the house below him, and there his head looks down into the lane. From far away one takes them for street lamps.
// One comes upon them from two sides: from the lane as a head above a roof, and from the ledge as a neck that goes by at the height of one's own eyes.
// They are shy. Whoever looks at one of them for longer than it is polite sees him sink behind the roof. But if somebody stands still down there and looks somewhere else, one of the heads comes down, without a sound, looks who it is, tilts a little, and goes up again. Nobody is ever touched.
//   necksIn(housesOf)      for the moves of a district. housesOf(world): its houses (village.js)
import * as T from '../vendor/three.module.min.js'
import { luck } from './earth.js'
import { filmOf } from './films.js'
import { bonesOf } from './figure.js'
import { ahead, headed } from './slide.js'
import { keeper } from './tenants.js'
import { Throng } from './throng.js'
import { stands } from './wake.js'

const TAU = 2 * Math.PI, RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turned = a => Math.atan2(Math.sin(a), Math.cos(a))

// #region people
// Three ordinary people with faces that one forgets at once. Everything about them is as it should be, except for the neck.
export const FACE = { hair: 'cap', open: .72, brows: .32, nose: .9, old: .10, smile: .06, seed: 3 }
const WHO = [{ wear: 'coat', face: { ...FACE } }, { wear: 'kimono', face: { ...FACE, hair: 'knot', nose: .7, old: .04, smile: .10, seed: 8 } }, { wear: 'coat', high: 1.62, face: { ...FACE, old: .34, brows: .5, seed: 21 } }]
// The neck itself: a thin tube that stands far above everything, so that the program can tell it from the rest. How high up in it a corner lies is its place along the neck, from 0 at the collar to 1 at the head.
const RINGS = 84, SIDES = 8, THICK = .050, ABOVE = 10, SKIN = { tint: 'foam', marks: 'plain', tone: 'white' }
const tube = (() => { let made = null; return () => made ??= (() => { const P = [], N = [], along = [], across = [], index = []; for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SIDES; j++) { const u = i / RINGS, a = j / SIDES * TAU, r = THICK * (1 + .30 * Math.exp(-28 * u) + .10 * Math.exp(-28 * (1 - u))); P.push(r * Math.sin(a), ABOVE + u, r * Math.cos(a)); N.push(Math.sin(a), 0, Math.cos(a)); along.push(u); across.push(j / SIDES) } for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; index.push(a, a + 1, b, b, a + 1, b + 1) } return { position: Float32Array.from(P), normal: Float32Array.from(N), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) } })() })()
// 2: his head and what he wears on it. Between 0 and 1: the long neck. -1: the neck that an ordinary person would have. 0: all the rest.
// pose: as for figure(). The head is made as if it looked straight ahead, whatever the body does, because the program turns it. It is closed below the jaw (stump), or its own piece of neck would lie around the long one like a band.
export const personWith = (m, k, pose = {}) => { const how = { plain: false, seed: 31 + k, ...m }, B = bonesOf(how, pose), base = B.neck[0], pivot = B.head.at, film = filmOf(() => [how, pose], { frames: 1, forms: [.9, .45, .25], more: ahead(headed({ ...m.face, stump: 0 }), [{ name: 'long neck', paint: SKIN, shape: tube() }]), tag: (name, x, y) => name === 'long neck' ? Math.max(.001, y - ABOVE) : ['skin', 'line'].includes(name) && y > base[1] - .03 && Math.abs(x) < .11 ? -1 : name === '' || y > pivot[1] + .01 ? 2 : 0 }); return { ...film, base, uniforms: { ...film.uniforms, base_: new T.Vector3(...base), pivot_: new T.Vector3(...pivot) } } }
let made = null; export const necked = () => made ??= WHO.map((m, k) => personWith(m, k))
// #endregion

// #region bow
// rowA: x, z, which way he faces, y. rowB: his size, and how far his head is turned, looks down and is tilted. rowC: where the head is, seen from his feet. rowD: the highest point of the neck, above the roof.
// The neck has two bows: from the collar to its highest point, and from there to the head. It always comes to a head from behind and from below, however deep that hangs. From far away it never gets thinner than a line that one can draw.
const NECK = `uniform vec3 base_,pivot_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.x,.001);b.show=step(.01,rowB.x);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
vec3 round_(vec3 p,vec3 a){vec3 s=sin(a),c=cos(a);p.xy=vec2(p.x*c.z+p.y*s.z,p.y*c.z-p.x*s.z);p.yz=vec2(p.y*c.y-p.z*s.y,p.z*c.y+p.y*s.y);p.xz=vec2(p.x*c.x+p.z*s.x,p.z*c.x-p.x*s.x);return p;}
vec3 bow_(vec3 a,vec3 b,vec3 c,vec3 d,float u,out vec3 t){float v=1.-u;t=normalize(v*v*(b-a)+2.*v*u*(c-b)+u*u*(d-c)+vec3(1e-6,1e-5,0.));return v*v*v*a+3.*v*v*u*b+3.*v*u*u*c+u*u*u*d;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,0.,0.);float w=hip.z;if(w==0.)return;if(w<0.){p=base_;return;}
  vec3 a=rowB.yzw,e=rowC.xyz,A=rowD.xyz;if(w>1.5){p=round_(p-pivot_,a)+e;n=round_(n,a);return;}
  vec3 up=round_(vec3(0.,1.,0.),a),ahead=round_(vec3(0.,0.,1.),a),o=e+round_(vec3(0.,-.062,-.012),a),f=o-A,F=normalize(vec3(f.x,0.,f.z)+vec3(0.,0.,1e-4)),t,m;float l=length(f.xz),far=length(f),deep=max(0.,-f.y);
  if(w<.5)m=bow_(base_,base_+vec3(0.,.35+.62*(A.y-base_.y),0.),A-F*.55*length(A.xz-base_.xz),A,2.*w,t);
  else m=bow_(A,A+F*l*(.5+.40*smoothstep(1.,5.,deep)),o-up*(.24+.10*min(far,3.)+.34*deep)-ahead*(.10+.11*min(far,9.)),o,2.*w-1.,t);
  vec3 s=normalize(vec3(1.,0.,0.)-t*t.x),r=cross(s,t),W=b.at+b.x*m.x+b.y*m.y+b.z*m.z;p*=max(1.,distance(W,eye)*perPixel*.8/.05);p=m+s*p.x+r*p.z;n=normalize(s*n.x+r*n.z);}`
// #endregion

// #region necks
// REACH: so far from the roof a head comes down. STILL: so many seconds somebody has to stand still for that. POLITE: so long one may look at them. NEAR: so far from his eyes the head stays, in meters.
const REACH = 12.5, STILL = 4, POLITE = 1.5, NEAR = 1.3
// list: [{ x, y, z, turn (degrees), over: [how far in front of him the ridge of the roof lies, how high above his feet], front: how far in front of him the eaves end }]
export function necksOn(stage, list, { far = 340, seed = 1 } = {}) {
  const S = { busy: null }, who = list.map((p, i) => ({ ...p, i, k: i % WHO.length, turn: p.turn * RAD, luck: luck(i, 2, seed + 61), e: null, A: null, v: [0, 0, 0], yaw: 0, nod: .4, tilt: 0, mode: 'over', seen: 0, wait: 0, rest: 6 * luck(i, 3, seed + 62), t: 0, met: 0, face: { x: p.x, y: p.y, z: p.z } }))
  // Where the head wants to be, and the highest point of the neck, both seen from his feet.
  const goalOf = q => { const [f, h] = q.over, sway = .10 * Math.sin(q.t_ * .23 + 9 * q.luck); return q.mode === 'shy' ? [[sway, h - .50, f - 1.0], [0, h - .62, f - 2.1]] : q.mode === 'near' ? [q.goal, [.12 * q.goal[0], h + .9, f + .3]] : [[sway, h + .60 + .10 * q.luck, f + .80], [0, h + .48, f - .45]] }
  const live = (q, now) => {
    const { guest: g, dt } = now, c = Math.cos(q.turn), s = Math.sin(q.turn), into = (x, z) => [x * c - z * s, x * s + z * c], [gx, gz] = into(g.x - q.x, g.z - q.z), gy = g.y - q.y, [f] = q.over; q.t_ = now.t; q.away = Math.hypot(gx, gz - f); if (!q.e) [q.e, q.A] = goalOf(q).map(p => [...p])
    const on = g.ahead(q.face.x, q.face.y, q.face.z), looked = on > Math.cos((q.mode === 'near' ? 24 : 7) * RAD), awake = q.away < 46; q.rest -= dt
    if (!awake) { if (S.busy === q) S.busy = null; q.mode = 'over'; q.seen = 0 }
    else if (q.mode === 'over') {
      q.seen = looked && q.away < 30 ? q.seen + dt : Math.max(0, q.seen - 2 * dt); if (q.seen > POLITE) { q.mode = 'shy'; q.wait = 3 + 4 * q.luck; q.seen = 0 }
      else if (!S.busy && q.rest < 0 && !looked && g.still > STILL && q.away < REACH && gz > q.front + .4) { S.busy = q; q.mode = 'near'; q.met = 0; q.began = now.t; q.from = [gx, gz]; q.close = 0; q.goal = [...q.e]; q.side = null }
    } else if (q.mode === 'shy') { if (!looked) q.wait -= dt; if (q.wait < 0) q.mode = 'over' }
    else {
      // Beside him, on the side of the house, where he does not look. If he does not notice it, the head comes slowly into the corner of his eye.
      const [lx, lz] = into(g.look[0], g.look[2]), a = Math.atan2(lx, lz), off = turned(Math.atan2(-gx, f - gz) - a); q.side ??= Math.sign(off) || 1; const near = now.t > q.began + 1 && Math.hypot(...q.e.map((v, k) => v - q.goal[k])) < .5; if (near) q.close += dt
      if (!looked) { const wide = 62 - 44 * hold((q.close - 2.5) / 4), at = a + (Math.abs(off) < wide * RAD ? off : q.side * wide * RAD); q.goal = [gx + NEAR * Math.sin(at), gy + .03, Math.max(q.front + .3, gz + NEAR * Math.cos(at))] }
      if (near && looked) q.met += dt; if (q.met > 3.4 || g.speed > 1.3 || Math.hypot(gx - q.from[0], gz - q.from[1]) > 1.1 || now.t - q.began > 40) { q.mode = 'over'; q.rest = 30 + 40 * q.luck; q.goal = q.side = null; if (S.busy === q) S.busy = null }
    }
    // It goes slowly at first and slowly at the end, and never faster than somebody walks.
    const [E, A] = goalOf(q), most = q.mode === 'near' ? 1.9 : 2.6, w = E.map((v, k) => 1.05 * (v - q.e[k])), l = Math.hypot(...w), m = l > most ? most / l : 1, ease = 1 - Math.exp(-2.4 * dt); for (let k = 0; k < 3; k++) { q.v[k] += (w[k] * m - q.v[k]) * ease; q.e[k] += q.v[k] * dt; q.A[k] += (A[k] - q.A[k]) * (1 - Math.exp(-.9 * dt)) }
    // They look at whoever comes, wherever he is, also when he stands behind them.
    const dx = gx - q.e[0], dy = gy - q.e[1], dz = gz - q.e[2], sees = awake && q.mode !== 'shy', yaw = sees ? Math.atan2(dx, dz) : .3 * Math.sin(now.t * .11 + 7 * q.luck), nod = sees ? hold(Math.atan2(-dy, Math.hypot(dx, dz)), -.6, 1.15) : .42, quick = q.mode === 'near' ? 2.6 : 1.1
    q.yaw = turned(q.yaw + hold(3 * turned(yaw - q.yaw), -quick, quick) * dt); q.nod += hold(3 * (nod - q.nod), -1, 1) * dt; q.tilt += hold(1.6 * ((q.mode === 'near' && q.met > .7 ? (q.luck < .5 ? .30 : -.30) : 0) - q.tilt), -.5, .5) * dt
  }
  const at = q => { const c = Math.cos(q.turn), s = Math.sin(q.turn), [x, y, z] = q.e; Object.assign(q.face, { x: q.x + x * c + z * s, y: q.y + y, z: q.z - x * s + z * c }) }
  return necked().map((person, k) => {
    const mine = who.filter(q => q.k === k), n = Math.max(1, mine.length), [A, B, C, D] = [0, 1, 2, 3].map(() => new Float32Array(4 * n)), t = new Throng(stage, { name: `necks ${k}`, bodies: person.bodies, uniforms: person.uniforms, many: n, motion: person.glsl + NECK, rows: 4 })
    return { t, who: mine.map(q => q.face), tend(_, now) {
      let close = 1e9; mine.forEach((q, i) => {
        live(q, now); at(q); q.far = Math.min(Math.hypot(q.x - now.eye[0], q.z - now.eye[2]), Math.hypot(q.face.x - now.eye[0], q.face.z - now.eye[2])); close = Math.min(close, q.far); const j = 4 * i; A.set([q.x, q.z, q.turn, q.y], j); B.set([1, q.yaw, q.nod, q.tilt], j); C.set([...q.e, 0], j); D.set([...q.A, 0], j); if (Math.hypot(q.x - now.eye[0], q.z - now.eye[2]) < 6) stands(now.dark, q.x, q.z, .22, q.y, q.y + 1.7)
      })
      if (close > far) return { on: false }; t.put([A, B, C, D], i => !mine[i] || mine[i].far > far ? -1 : mine[i].far < 9 ? 0 : mine[i].far < 28 ? 1 : 2); return { near: close < 16 }
    } }
  })
}
// #endregion

// #region where
// How high the ridge of each kind of house is, and how far its eaves reach to the front, in meters.
const TOPS = { thatch: [7.7, 4.4], tiles: [5.5, 4.0], tall: [7.5, 4.9] }, MANY = 12
// Behind which houses is there somebody? He needs firm ground on the next ledge, and he stands in nobody's way. Those near the way of the visitor come first.
export function placesOf(houses, place, world) {
  const high = world.tables.height.at, water = world.options.water, facing = Math.atan2(...place.out), ways = world.trails.all.flatMap(w => w.points.filter(p => !p.under && Math.hypot(p.x - place.middle[0], p.z - place.middle[1]) < 110)), out = []
  const inside = (x, z, room) => houses.some(h => { const [a, b] = place.place(h.u, h.v), t = facing + h.turn * RAD, dx = x - a, dz = z - b; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < h.solid[0] + room && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < h.solid[1] + room })
  for (const [i, h] of houses.entries()) {
    const top = TOPS[h.kind]; if (!top || h.own || h.how?.floors > 2) continue; const [x0, z0] = place.place(h.u, h.v), t = facing + h.turn * RAD, base = h.y - water
    for (let d = 4.9; d < 7.6; d += .3) { const x = x0 - d * Math.sin(t), z = z0 - d * Math.cos(t), y = high(x, z); if (y < base + 2.2 || y > base + 4.4 || [[.45, 0], [-.45, 0], [0, .45], [0, -.45]].some(([a, b]) => Math.abs(high(x + a, z + b) - y) > .3) || inside(x, z, .45)) continue; const away = Math.min(99, ...ways.map(p => Math.hypot(p.x - x, p.z - z))); if (away < .95) continue; out.push({ x, y, z, turn: t / RAD, over: [d, base + top[0] - y], front: d + top[1], away, name: h.name, house: i }); break }
  }
  return out.sort((a, b) => a.away - b.away).filter((p, i, all) => all.slice(0, i).every(q => Math.hypot(p.x - q.x, p.z - q.z) > 6)).slice(0, MANY)
}
export const necksIn = housesOf => (place, world) => {
  const list = placesOf(housesOf(world), place, world); if (!list.length) return []; const [x, z] = place.middle
  return [{ key: 'necks', at: [x, z], y: world.tables.height.at(x, z), turn: 0, part: keeper('necks', stage => necksOn(stage, list, { seed: world.options.seed ?? 1 }), world) }]
}
// #endregion
