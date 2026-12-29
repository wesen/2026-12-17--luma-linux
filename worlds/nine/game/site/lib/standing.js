// People who stand, each at a place of his own, and turn their heads: a village, a queue, somebody who has stayed.
//   standingOn(stage, [[x, y, z, turn], …], { person: personOf({ wear: 'coat', arm: 1.3 }), does: (q, now) => { q.yaw = … } })
// A film (films.js) with one pose costs hardly anything, and the head turns in the program of the surface, as far around as somebody wants. So a hundred of them can look at a hundred points.
import * as T from '../vendor/three.module.min.js'
import { filmOf } from './films.js'
import { bonesOf, USUAL } from './figure.js'
import { Throng } from './throng.js'
import { stands } from './wake.js'

const RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, fraction = v => v - Math.floor(v)
export const turned = a => Math.atan2(Math.sin(a), Math.cos(a))          // an angle, the short way around

// #region person
// One person in all the finenesses that a crowd needs. m: the measures, as for figure(). pose: as for figure(), looking straight ahead. lifts: how many poses there are between arms that hang down and arms that are held up, or 0 if these arms only hang.
// more: a head with a real face, headed(m.face) of slide.js, together with plain: false in m. Without it the head is a simple one.
// The corners of the head carry a 1, those of the shoulders a 0, and the neck lies between them. The program turns each corner as far as its number says. A collar stays with its coat, and a hat goes with the head: so somebody can look straight backwards.
const NECK = new Set(['skin', 'line', 'hair'])
export function personOf(m = {}, { pose = {}, lifts = 0, forms = [.9, .45, .25], more = null } = {}) {
  const B = bonesOf(m, pose), from = B.neck[0][1] - .012, [, top, front] = B.head.at, [, hip, back] = pose.hips ?? [0, .92 * (m.high ?? 1.7) / 1.7, 0], k = (m.high ?? 1.7) / 1.7, film = filmOf((_, f) => [{ eyes: false, ...m }, f ? { ...pose, hands: raised(m, B, f / lifts, k) } : pose], { frames: lifts + 1, forms, ...more && { more }, tag: (name, x, y) => name === 'mane' ? 1 : Math.abs(x) > .34 * k ? 0 : name === '' ? 1 : NECK.has(name) ? soft(from, top + .012, y) : y > top + .02 * k ? 1 : 0 })
  return { ...film, high: top + .19 * k, uniforms: { ...film.uniforms, neck_: new T.Vector2(top, front), hip_: new T.Vector4(hip, back, hip + .16 * k, hip + .60 * k) } }
}
// Both arms go up in front of him and then to the side, as if he greeted somebody far away. Each of them is as long as it is.
const raised = (m, B, e, k) => B.arms.map(({ side, i }) => { const [x, y, z] = B.shoulders[i], long = (typeof m.arm === 'function' ? m.arm({ side, i, usual: USUAL.arm * k }) : m.arm ?? USUAL.arm * k) + .1 * k, a = mix(-86, 78, e) * RAD, out = mix(.10, .34, Math.sin(Math.PI * Math.min(1, .6 * e))); return { at: [x + side * out * long, y + .97 * long * Math.sin(a), z + .97 * long * Math.cos(a) * (1 - .35 * e)], points: [side * .15, Math.sin(a), Math.cos(a)], back: [side * .4, .2, 1 - 2 * e], curl: .22 } })
// #endregion

// #region standing
// rowA: x, z, which way he faces, y. rowB: how large he is (0: nobody), how far his head is turned, and how high his left and his right arm are held. rowC: how far he looks down, how far his head leans to his left, in radians, and how thin he is: 0 as usual, .8 only a fifth as wide from shoulder to shoulder, and from the side one sees nothing of it. A head never gets quite as narrow, or nobody would know it for a face. And how far he bends forward from his hips, in radians. rowD: so many meters more all around his body and his limbs: the print draws a white line inside of the outline of everybody, and from far away nothing would be left of a thin leg.
// The water shows the mountain and the sky, but not them (mirror).
const STANDS = `uniform vec2 neck_;uniform vec4 hip_;uniform float mirror;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.x,.001);b.show=step(.01,rowB.x)*step(.5,abs(mirror-1.));face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
vec3 round_(vec3 p,vec3 a){vec3 s=sin(a),c=cos(a);p.yz=vec2(p.y*c.y-p.z*s.y,p.z*c.y+p.y*s.y);p.xy=vec2(p.x*c.z+p.y*s.z,p.y*c.z-p.x*s.z);p.xz=vec2(p.x*c.x+p.z*s.x,p.z*c.x-p.x*s.x);return p;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float up=p.x>0.?rowB.z:rowB.w;filmed(p,n,clamp(up,0.,1.)*(frames_-1.)/frames_*.9999,0.);float w=clamp(hip.z,0.,1.);p+=n*rowD.x*(1.-w);if(w>0.){vec3 a=vec3(rowB.y,rowC.xy)*w,o=vec3(0.,neck_.x,neck_.y);p=round_(p-o,a)+o;n=round_(n,a);}if(rowC.z>0.){float k=max(.02,1.-rowC.z*(1.-.21*w));p.x*=k;n=normalize(vec3(n.x/k,n.yz));}if(rowC.w!=0.){float l=rowC.w*smoothstep(hip_.z,hip_.w,p.y),s=sin(l),c=cos(l);p.yz-=hip_.xy;p.yz=vec2(p.y*c-p.z*s,p.z*c+p.y*s)+hip_.xy;n.yz=vec2(n.y*c-n.z*s,n.z*c+n.y*s);}
#ifdef THROUGH
  vec3 w_=through_(b.at+b.size*(b.x*p.x+b.y*p.y+b.z*p.z))-b.at;p=vec3(dot(w_,b.x),dot(w_,b.y),dot(w_,b.z))/b.size;
#endif
}`
// spots: [[x, y, z, turn in degrees, size], …]. does(q, now) may change everything about number q.i in every picture: x, y, z, turn, size, yaw, nod, tilt, left, right, thin, lean, stout. solid: nobody walks through them, or solid(q): how thick each of them is for whoever walks there.
// through: a piece of program with vec3 through_(vec3 w), for a place that is drawn elsewhere than where it is (corridor.js).
export function standingOn(stage, spots, { person, does = null, far = 340, near = 8, middle = 24, solid = true, name = 'standing', through = '' } = {}) {
  const who = spots.map(([x, y, z, a = 0, size = 1], i) => ({ i, x, y, z, turn: a * RAD, size, yaw: 0, nod: 0, tilt: 0, left: 0, right: 0, thin: 0, lean: 0, stout: 0, far: 1e9 })), n = Math.max(1, who.length), [A, B, C, D] = [0, 1, 2, 3].map(() => new Float32Array(4 * n)), t = new Throng(stage, { name, bodies: person.bodies, uniforms: person.uniforms, many: n, motion: person.glsl + (through && `#define THROUGH\n${through}`) + STANDS, rows: 4, luck: Float32Array.from({ length: 4 * n }, (_, k) => fraction((k >> 2) * .618034 + .37 * (k & 3) + .11)) })
  return { t, who, tend(_, now) {
    let close = 1e9; for (const q of who) {
      q.far = Math.hypot(q.x - now.eye[0], q.z - now.eye[2]); does?.(q, now); if (q.size > .01) close = Math.min(close, q.far); const k = 4 * q.i
      A.set([q.x, q.z, q.turn, q.y], k); B.set([q.size, q.yaw, q.left, q.right], k); C.set([q.nod, q.tilt, q.thin, q.lean], k); D[k] = q.stout; const thick = typeof solid === 'function' ? solid(q) : solid ? .19 : 0; if (thick && q.size > .01 && q.far < 6 && q.far > .3) stands(now.dark, q.x, q.z, thick, q.y, q.y + person.high * q.size)
    }
    if (close > far) return { on: false }; t.put([A, B, C, D], i => who[i].size < .01 || who[i].far > far || i >= who.length ? -1 : who[i].far < near ? 0 : who[i].far < middle ? 1 : 2); return { near: close < 16 }
  } }
}
// #endregion

// #region gaze
// Where does the visitor look who stands in the free place, and where has he looked a moment ago? place: { at: [x, z], wide, facing: in radians }. after: so long he has to stand still before it counts.
// Gives a function of the moment and of how many seconds ago. It answers with an angle from the direction in which all of them face, or null while nobody stands there. How far down he has looked at that moment stands in state.down.
export function gazeFrom({ at, wide = .62, facing = 0 }, after = 1.1) {
  const past = []; let last = null, since = 0; const S = { inside: false, since: 0, down: 0 }
  return Object.assign((now, late = 0) => {
    if (now.t !== last) { const g = now.guest; last = now.t; const here = Math.hypot(g.x - at[0], g.z - at[1]) < (S.inside ? 1.5 : 1) * wide; since = here ? since + now.dt : 0; S.inside = here && (S.inside || since > after); S.since = S.inside ? S.since + now.dt : 0; past.push([now.t, S.inside ? turned(Math.atan2(g.look[0], g.look[2]) - facing) : null, S.inside ? Math.atan2(-g.look[1], Math.hypot(g.look[0], g.look[2])) : 0]); while (past.length > 2 && past[1][0] < now.t - 6) past.shift() }
    let i = past.length - 1; while (i > 0 && past[i][0] > now.t - late) i--; S.down = hold(past[i]?.[2] ?? 0, -.6, .8); return past[i]?.[1] ?? null
  }, { state: S })
}
// #endregion
