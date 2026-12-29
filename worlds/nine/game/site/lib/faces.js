// Somebody with a face of his own, who sits, lies or stands somewhere, and whose head turns after whoever goes by. He is made once, in one pose, and only his head moves.
//   posed(key, m, pose)                                      the person. m and pose: as for figure() (figure.js), and m.face: numbers for a head (visage.js)
//   watching(stage, posed(…), { at, turn, … }, each)          one of them at a place, for a keeper (tenants.js). each(S, now) is asked before every picture and may answer false: then he is not there
// Whoever has something to do with his hands is made in several poses, and only his head has to stay where it is: posed(key, m, u => pose, { frames: 8 }), and does(S, now) in watching() says where in the round he is, from 0 to 1. (washing.js)
// Whoever lies turns his head the shortest way. Whoever sits or stands turns it to the side and up or down, and holds it there while somebody is behind him.
import * as T from '../vendor/three.module.min.js'
import { bonesOf } from './figure.js'
import { filmOf } from './films.js'
import { headed } from './slide.js'
import { Throng } from './throng.js'

const RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
// Each knee and each elbow goes the other way than the last one, like the joints of a carpenter's rule: for whoever is folded.
export const zigzag = ({ i }) => i % 2 ? 1 : -1

// #region posed
// more(u, fine): pieces that belong to a pose as well, for example a thread. Each needs a name, or it would go along with the head.
// The head is made as if it looked straight ahead, and the program turns it around the end of the neck: rowB.xyz is where the face looks, rowC.xyz where the crown is, both in the measures of the body.
const people = new Map()
export function posed(key, m, pose, { frames = 1, more = null } = {}) {
  if (!people.has(key)) { const how = { plain: false, ...m }, one = typeof pose === 'function' ? pose : () => pose, { at, look, up } = bonesOf(how, one(0)).head, face = headed(m.face), film = filmOf(u => [how, one(u)], { frames, forms: [.9, .45, .25], more: (b, fine, f) => [...face({ ...b, head: { ...b.head, look: [0, 0, 1], up: [0, 1, 0] } }, fine, f), ...more?.(f / frames, fine) ?? []], tag: name => name === '' ? 1 : 0 }); people.set(key, { ...film, at, look: unit(look), up: unit(up), uniforms: { ...film.uniforms, pivot_: new T.Vector3(...at) } }) }
  return people.get(key)
}
// rowA: x, z, which way he faces, y. rowB.w: how large he is (0: nobody). rowC.w: how steep the ground falls below him.
const TURNS = `uniform vec3 pivot_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.w,.001);b.show=step(.01,rowB.w);face(b,normalize(vec3(sin(rowA.z),-rowC.w,cos(rowA.z))),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,0.,0.);if(hip.z<.5)return;vec3 f=normalize(rowB.xyz),u=normalize(rowC.xyz-f*dot(f,rowC.xyz)),r=cross(u,f);p-=pivot_;p=pivot_+r*p.x+u*p.y+f*p.z;n=normalize(r*n.x+u*n.y+f*n.z);}`
const spun = (v, r) => { const a = Math.hypot(...r); if (a < 1e-5) return v; const k = r.map(q => q / a), c = Math.cos(a), s = Math.sin(a), w = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + w[i] * s + k[i] * d) }
// #endregion

// #region watching
// at: where he is, [x, y, z] with y above the water. turn: which way he faces, in radians. most: so far he turns his head, in degrees. near: from so many meters away he looks at whoever comes, and nods: from so close, once, after a while (0: he never does). nods: a greeting, as one gives it to somebody whose name one has forgotten.
// does(S, now): where he is in the round of his poses, from 0 to 1. Whoever has it can also be made a little thicker all around, S.stout, in meters: thin arms vanish in the distance (standing.js).
// S, for each(): looks (it may be set to false: then he does not look at the visitor), far (how far away the visitor is), ahead (does the visitor look at him), met (has the visitor looked at him from nearby), head (where his head is).
export function watching(stage, man, { at: [X, Y, Z], turn = 0, size = 1, slope = 0, most = 75, near = 15, nods = 2.9, does = null, name = 'somebody who watches' }, each = null) {
  const c = Math.cos(turn), s = Math.sin(turn), a_ = man.at.map(v => v * size), head = [X + a_[0] * c + a_[2] * s, Y + a_[1], Z + a_[2] * c - a_[0] * s], lies = man.look[1] > .7, low = does ? Math.asin(hold(-man.look[1])) : 0          // whoever is bent over his work has to lift his head first
  const [A, B, C, D] = [0, 1, 2, 3].map(() => new Float32Array(4)), t = new Throng(stage, { name, bodies: man.bodies, uniforms: man.uniforms, many: 1, motion: man.glsl + (does ? TURNS.replace('filmed(p,n,0.,0.);', 'filmed(p,n,rowD.x,0.);if(hip.z<.5)p+=n*rowD.y;') : TURNS), rows: does ? 4 : 3 }), S = { looks: true, r: [0, 0, 0], seen: 0, near: 0, met: false, nod: -1, head, far: 99, ahead: 0 }
  return { t, S, who: [{ x: head[0], y: head[1], z: head[2] }], tend(_, now) {
    const { guest: g, dt } = now; S.far = Math.hypot(g.x - head[0], g.z - head[2]); S.ahead = g.ahead(...head); S.seen = S.far < 4.6 && S.ahead > .8 ? S.seen + dt : Math.max(0, S.seen - dt); if (S.seen > .8) S.met = true; S.near = S.far < nods && S.ahead > .86 ? S.near + dt : 0; if (each?.(S, now) === false) return { on: false }
    const dx = g.x - head[0], dz = g.z - head[2], to = unit([dx * c - dz * s, g.y - head[1], dx * s + dz * c]), side = Math.atan2(to[0], to[2]), a = Math.acos(hold(dot(man.look, to), -1, 1)); let goal = [0, 0, 0]
    if (S.far < near && S.looks) goal = lies ? unit(cross(man.look, to)).map(v => v * Math.min(a, most * RAD)) : [hold(-Math.asin(to[1]) - low, -.62 - low, .5), Math.abs(side) > 2.5 ? S.r[1] : hold(side, -most * RAD, most * RAD), 0]
    // A head turns, and slows down before it is there.
    const rate = now.fresh ? 1 : 1 - Math.exp(-2.6 * dt), step = S.r.map((v, i) => (goal[i] - v) * rate), l = Math.hypot(...step), slow = now.fresh ? 1 : Math.min(1, 1.5 * dt / Math.max(l, 1e-6)); S.r = S.r.map((v, i) => v + step[i] * slow)
    if (S.near > 1.5 && S.nod < 0) S.nod = 0; const turned = v => lies ? spun(v, S.r) : spun(spun(v, [S.r[0], 0, 0]), [0, S.r[1], 0]); let f = turned(man.look), u = turned(man.up); if (S.nod >= 0 && S.nod < 1) { S.nod += dt / .95; const right = unit(cross(u, f)), n = 15 * RAD * Math.sin(Math.PI * hold(S.nod)) ** 1.5; f = spun(f, right.map(v => v * n)); u = spun(u, right.map(v => v * n)) }
    A.set([X, Z, turn, Y]); B.set([...f, size]); C.set([...u, slope]); if (does) { D[0] = does(S, now); D[1] = S.stout ?? 0 } t.put(does ? [A, B, C, D] : [A, B, C], i => i ? -1 : S.far < 7 ? 0 : S.far < 22 ? 1 : 2); return { near: S.far < 16 }
  } }
}
// #endregion
