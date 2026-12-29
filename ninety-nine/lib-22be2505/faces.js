import * as T from '../vendor/three.module.min.js'
import { bonesOf } from './figure.js'
import { filmOf } from './films.js'
import { ahead, headed } from './slide.js'
import { Throng } from './throng.js'

const RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
export const zigzag = ({ i }) => i % 2 ? 1 : -1

const people = new Map()
export function posed(key, m, pose, { frames = 1, more = null } = {}) {
  if (!people.has(key)) { const how = { plain: false, ...m }, one = typeof pose === 'function' ? pose : () => pose, { at, look, up } = bonesOf(how, one(0)).head, film = filmOf(u => [how, one(u)], { frames, forms: [.9, .45, .25], more: ahead(headed(m.face), [], more && ((f, fine) => more(f / frames, fine))), tag: name => name === '' ? 1 : 0 }); people.set(key, { ...film, at, look: unit(look), up: unit(up), uniforms: { ...film.uniforms, pivot_: new T.Vector3(...at) } }) }
  return people.get(key)
}
const TURNS = `uniform vec3 pivot_;
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.w,.001);b.show=step(.01,rowB.w);face(b,normalize(vec3(sin(rowA.z),-rowC.w,cos(rowA.z))),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,0.,0.);if(hip.z<.5)return;vec3 f=normalize(rowB.xyz),u=normalize(rowC.xyz-f*dot(f,rowC.xyz)),r=cross(u,f);p-=pivot_;p=pivot_+r*p.x+u*p.y+f*p.z;n=normalize(r*n.x+u*n.y+f*n.z);}`
const spun = (v, r) => { const a = Math.hypot(...r); if (a < 1e-5) return v; const k = r.map(q => q / a), c = Math.cos(a), s = Math.sin(a), w = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + w[i] * s + k[i] * d) }

export function watching(stage, man, { at: [X, Y, Z], turn = 0, size = 1, slope = 0, most = 75, near = 15, nods = 2.9, does = null, name = 'somebody who watches' }, each = null) {
  const c = Math.cos(turn), s = Math.sin(turn), a_ = man.at.map(v => v * size), head = [X + a_[0] * c + a_[2] * s, Y + a_[1], Z + a_[2] * c - a_[0] * s], lies = man.look[1] > .7, low = does ? Math.asin(hold(-man.look[1])) : 0          // whoever is bent over his work has to lift his head first
  const [A, B, C, D] = [0, 1, 2, 3].map(() => new Float32Array(4)), t = new Throng(stage, { name, bodies: man.bodies, uniforms: man.uniforms, many: 1, motion: man.glsl + (does ? TURNS.replace('filmed(p,n,0.,0.);', 'filmed(p,n,rowD.x,0.);if(hip.z<.5)p+=n*rowD.y;') : TURNS), rows: does ? 4 : 3 }), S = { looks: true, r: [0, 0, 0], seen: 0, near: 0, met: false, nod: -1, head, far: 99, ahead: 0 }
  return { t, S, who: [{ x: head[0], y: head[1], z: head[2] }], tend(_, now) {
    const { guest: g, dt } = now; S.far = Math.hypot(g.x - head[0], g.z - head[2]); S.ahead = g.ahead(...head); S.seen = S.far < 4.6 && S.ahead > .8 ? S.seen + dt : Math.max(0, S.seen - dt); if (S.seen > .8) S.met = true; S.near = S.far < nods && S.ahead > .86 ? S.near + dt : 0; if (each?.(S, now) === false) return { on: false }
    const dx = g.x - head[0], dz = g.z - head[2], to = unit([dx * c - dz * s, g.y - head[1], dx * s + dz * c]), side = Math.atan2(to[0], to[2]), a = Math.acos(hold(dot(man.look, to), -1, 1)); let goal = [0, 0, 0]
    if (S.far < near && S.looks) goal = lies ? unit(cross(man.look, to)).map(v => v * Math.min(a, most * RAD)) : [hold(-Math.asin(to[1]) - low, -.62 - low, .5), Math.abs(side) > 2.5 ? S.r[1] : hold(side, -most * RAD, most * RAD), 0]
    const rate = now.fresh ? 1 : 1 - Math.exp(-2.6 * dt), step = S.r.map((v, i) => (goal[i] - v) * rate), l = Math.hypot(...step), slow = now.fresh ? 1 : Math.min(1, 1.5 * dt / Math.max(l, 1e-6)); S.r = S.r.map((v, i) => v + step[i] * slow)
    if (S.near > 1.5 && S.nod < 0) S.nod = 0; const turned = v => lies ? spun(v, S.r) : spun(spun(v, [S.r[0], 0, 0]), [0, S.r[1], 0]); let f = turned(man.look), u = turned(man.up); if (S.nod >= 0 && S.nod < 1) { S.nod += dt / .95; const right = unit(cross(u, f)), n = 15 * RAD * Math.sin(Math.PI * hold(S.nod)) ** 1.5; f = spun(f, right.map(v => v * n)); u = spun(u, right.map(v => v * n)) }
    A.set([X, Z, turn, Y]); B.set([...f, size]); C.set([...u, slope]); if (does) { D[0] = does(S, now); D[1] = S.stout ?? 0 } t.put(does ? [A, B, C, D] : [A, B, C], i => i ? -1 : S.far < 7 ? 0 : S.far < 22 ? 1 : 2); return { near: S.far < 16 }
  } }
}
