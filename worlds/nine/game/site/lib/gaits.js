// Things on legs, many at once. A thing from the shelf (wares.js, household.js) gets legs, an eye and a way to go, and becomes one body of a crowd. One program moves all of them, whatever they are.
//   const kinds = kindsOf([{ thing: cup(), size: 2.2, gait: 'waddle', legs: 2 }, …])      { bodies, list }: two bodies for each kind, one for near and one for far
//   new Throng(stage, { bodies: kinds.bodies, motion: GAIT, rows: 4, … })                  and in every picture four rows of numbers for each of them (below)
// gait: hop (one leg, lands, sways), waddle (two short legs, and it tips from side to side), scuttle (quick, and level), drift (it floats and never quite touches), patter (a pair of shoes: left, right), push (nothing but the way moves)
import { shape, Sheet } from './shapes.js'
import { simpler } from './simpler.js'
import { bodyOf } from './throng.js'
import { figurePieces, footInto, Tool } from './figure.js'
import { cloth, eyePieces, FACEPAINTS, VISAGE, visagePieces } from './visage.js'
import { recordOf } from './wrongs.js'
import { LOOKS } from './wares.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t
export const PAINTS = [...FACEPAINTS, { tint: 'stone', shade: 'stone', fade: 'stone', tone: 'white' }], WAYS = ['hop', 'waddle', 'scuttle', 'drift', 'patter', 'push']
// Which of the five paints does a surface of a thing wear? 0 paper with lines, 1 blank, 2 black, 3 red, 4 gray.
const dyeOf = look => { const k = LOOKS[look] ?? {}; return ['ink', 'dark', 'stain'].includes(k.tint) || k.tone === 'black' ? 2 : k.tint === 'red' ? 3 : k.tint === 'stone' || k.tint === 'slate' ? 4 : k.tone === 'white' || k.tone === 'bare' ? 1 : 0 }

// #region fewer
// The same surface with fewer triangles: it may lie so many meters beside the true one, and what is smaller than twice that is left out.
export function fewer(mesh, wrong) {
  if (!(wrong > 0)) return mesh; const P = [], N = [], A = [], C = [], I = []; for (const piece of simpler(mesh)) { if (piece.size < 2.4 * wrong) continue; const q = piece.at(wrong), first = A.length; if (!q.index.length) continue; for (const c of q.corners) { P.push(mesh.position[3 * c], mesh.position[3 * c + 1], mesh.position[3 * c + 2]); N.push(mesh.normal[3 * c], mesh.normal[3 * c + 1], mesh.normal[3 * c + 2]); A.push(mesh.along[c]); C.push(mesh.across[c]) } for (const i of q.index) I.push(first + i) }
  return { position: Float32Array.from(P), normal: Float32Array.from(N), along: Float32Array.from(A), across: Float32Array.from(C), index: Uint32Array.from(I) }
}
// All surfaces of a thing as pieces for bodyOf, one for each of the five paints, and how large it is.
const meshes = new WeakMap(), meshOf = (look, sheet) => { if (!meshes.has(sheet)) meshes.set(sheet, shape(look, () => sheet).mesh()); return meshes.get(sheet) }
export function piecesOf(thing, { wrong = 0, limb = 70, size = 1 } = {}) {
  const r = recordOf(thing), by = new Map(), box = r.box; for (const b of r.bodies) for (const [look, sheet] of b.skins) { const m = fewer(meshOf(look, sheet), wrong / size), d = dyeOf(look); if (m.index.length) by.set(d, [...by.get(d) ?? [], m]) }
  const joined = list => { const n = list.reduce((s, m) => s + m.along.length, 0), out = { position: new Float32Array(3 * n), normal: new Float32Array(3 * n), along: new Float32Array(n), across: new Float32Array(n), index: [] }; let at = 0; for (const m of list) { out.position.set(m.position, 3 * at); out.normal.set(m.normal, 3 * at); out.along.set(m.along, at); out.across.set(m.across, at); for (const i of m.index) out.index.push(at + i); at += m.along.length } return out }
  return { box, pieces: [...by].map(([dye, list]) => ({ shape: joined(list), dye, limb, size })) }
}
// #endregion

// #region kinds
const feet = new Map(), footOf = (long, fine) => { const key = `${long.toFixed(3)} ${fine}`; if (!feet.has(key)) { const t = new Tool(); t.fine = fine ? .6 : .3; footInto(t, { size: long, kind: 'sock', at: [0, 0, -.10 * long], out: [0, 0, 1] }); feet.set(key, shape('foot', () => t.sheets.get('sock'))) } return feet.get(key) }
const legOf = (r, fine) => cloth('leg', (u, v) => { const a = -TAU * v, k = r * (1 + .5 * (1 - u) ** 3 + .16 * Math.exp(-(((u - .5) / .12) ** 2))); return [k * Math.sin(a), 1 - u, k * Math.cos(a)] }, fine ? 6 : 2, fine ? 7 : 4, { closed: true })
// { thing, size, gait, legs, long, foot, eye, extra }: long: how long the legs are, foot: how long a foot is, both in meters. eye: its width, as a share of the thing, 0 for none. head: a head (visage.js) instead of a thing. extra(fine): more pieces.
function kindOf_(k, near) {
  const { size = 1, legs = 0, gait = 'waddle' } = k, wrong = k.wrong?.[near ? 0 : 1] ?? (near ? .006 : .034), pieces = [], numbers = { way: WAYS.indexOf(gait), long: 0, wide: .2, high: .4, stride: k.stride ?? .3, legs }
  const far = list => near ? list : list.filter(p => ![21, 22, 31, 32].includes(p.limb)).map(p => ({ ...p, shape: fewer(p.shape.mesh(), .016 / (p.size ?? 1)) })).filter(p => p.shape.index.length)          // from far away an eye is a ball with a ring
  if (k.head) { pieces.push(...far(visagePieces({ size, stump: 0, ...k.head }, { skin: near ? 1 : 0, eyes: 0 })).map(p => ({ ...p, limb: p.limb || 70 }))); numbers.wide = .4 * size; numbers.high = size }
  if (k.thing) {
    const { box, pieces: own } = piecesOf(k.thing, { wrong, size }), [w, h, d] = box.size.map(v => v * size), low = box.lo[1] * size; numbers.wide = w / 2; numbers.high = h; pieces.push(...gait === 'patter' ? own.map(p => ({ ...p, limb: x => x > 0 ? 79 : 80 })) : own)
    // The eye sits in front, where the thing comes out farthest.
    if (k.eye) { const s = k.eye * Math.min(w, h), y = low + (k.eyeAt ?? .62) * h; let z = -9; for (const { shape: m } of own) for (let i = 0; i < m.along.length; i++) if (Math.abs(m.position[3 * i] * size) < .12 * w + .3 * s && Math.abs(m.position[3 * i + 1] * size - y) < .10 * h + .3 * s) z = Math.max(z, m.position[3 * i + 2] * size); pieces.push(...far(eyePieces({ at: [k.eyeSide ?? 0, y, z - .04 * s], size: s, upright: !!k.upright }, near ? 1 : 0))) }
    if (legs) { const r = k.thick ?? .10 * (k.long ?? .5 * h) + .006, long = numbers.long = k.long ?? .5 * h, f = k.foot ?? 1.0 * long, at = legs === 1 ? [[0, 0]] : legs === 2 ? [[.27, 0], [-.27, 0]] : [[.36, .30], [-.36, .30], [.36, -.30], [-.36, -.30]]; at.forEach(([x, z], i) => { const n = legs === 4 ? [0, 1, 1, 0][i] : i, hip = [x * w, low + .04 * h, z * d]; if (long > .02) pieces.push({ shape: legOf(r, near), limb: 71 + n, hip, dye: 0 }); pieces.push({ shape: footOf(f, near), limb: 75 + n, hip, dye: 0 }) }) }
  } if (k.extra) pieces.push(...k.extra(near))
  return { body: bodyOf(pieces, PAINTS), numbers }
}
// One after the other, for a page that has to go on in between: yields after each kind, and gives the same in the end.
export function* kindsSlowly(list) { const bodies = [], out = []; for (const k of list) { const a = kindOf_(k, true), b = kindOf_(k, false); bodies.push(a.body, b.body); out.push({ ...k, ...a.numbers, triangles: [a.body.triangles, b.body.triangles] }); yield } return { bodies, list: out } }
export function kindsOf(list) { const g = kindsSlowly(list); let r = g.next(); while (!r.done) r = g.next(); return r.value }
// #endregion

// #region program
// rowA: x, z, which way it goes, how high the ground is. rowB: how many steps it has made, its gait, how far it has fallen over (0 to 1, a little more while it rocks), size.
// rowC: how far its eyes are open, where they look, to the side and down, how much it is somebody (0: neither legs nor eyes). rowD: half of its width (and to which side it falls: the sign), how long its legs are, half a stride, how high it hops or floats.
export const GAIT = `${VISAGE}
float ride_(){float g=rowB.y,u=fract(rowB.x),k=6.28318*rowB.x,a=rowC.w,o=0.;if(g<.5){float q=clamp((u-.24)/.52,0.,1.);o=rowD.w*4.*q*(1.-q);}else if(g<1.5)o=.06*rowD.y*abs(sin(k));else if(g<2.5)o=.05*rowD.y*abs(sin(2.*k));else if(g<3.5)o=rowD.w*(1.+.10*sin(.5*k+6.*luck.x));return a*(o+rowD.y);}
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float g=rowB.y,u=fract(rowB.x),k=6.28318*rowB.x,a=rowC.w;b.size=rowB.w;b.show=step(.01,b.size);
  if(g<.5){b.beat=.05*sin(k);b.pose=.16*(smoothstep(.0,.2,u)-smoothstep(.2,.34,u))-.10*sin(3.14159*clamp((u-.24)/.52,0.,1.));}else if(g<1.5){b.beat=.13*sin(k);b.pose=.03*sin(2.*k);}else if(g<2.5){b.beat=.03*sin(k+1.);b.pose=.05*sin(2.*k);}else if(g<3.5){b.beat=.07*sin(.5*k+6.*luck.y);b.pose=.10+.04*sin(k);}b.beat*=a;b.pose*=a;
  vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z)),x=vec3(f.z,0.,-f.x),y=vec3(0.,1.,0.);float s=sign(rowD.x+1e-4),r=s*1.52*rowB.z,c=cos(r),e=sin(r);vec3 X=x*c-y*e,Y=x*e+y*c;b.x=X;b.y=Y;b.z=f;vec3 q=x*s*abs(rowD.x);b.at=vec3(rowA.x,rowA.w,rowA.y)+b.size*(q-X*s*abs(rowD.x));return b;}
vec2 step_(float o){float u=fract(rowB.x+o),t=clamp((u-.6)/.4,0.,1.),A=rowD.z;return u<.6?vec2(mix(A,-A,u/.6),0.):vec2(mix(-A,A,t*t*(3.-2.*t)),sin(3.14159*t));}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float a=rowC.w,up=ride_();
  if(limb>70.5){
    if(limb>78.5){vec2 w=step_(limb<79.5?0.:.5);turned(p,n,vec3(0.,.02,-.08),vec3(1.,0.,0.),a*.5*w.y);p.z+=a*w.x;p.y+=a*.10*w.y;return;}
    float j=limb<74.5?limb-71.:limb-75.;bool one=rowB.y<.5;vec2 w=one?vec2(0.):step_(j<.5?0.:.5);vec3 h=hip;turned(h,n,vec3(0.),vec3(0.,0.,1.),b.beat);h.y+=up;vec3 d=one?vec3(hip.x,up-rowD.y,hip.z):vec3(hip.x,hip.y*.0+.55*rowD.y*w.y*a,hip.z+w.x*a);
    if(limb>74.5){p=d+p*a;return;}vec3 m=mix(h,d,.5)+vec3(0.,0.,.16*rowD.y*(.6+w.y));along_(p,n,d,m,h,a);return;}
  if(limb<69.5){float o=max(a,1e-3);if(limb<24.||limb>30.)p=hip+(p-hip)*o;visage_(p,n,hip,limb,rowC.x,rowC.yz,-1.3-.55*sin(18.85*rowB.x));}
  turned(p,n,vec3(0.),vec3(0.,0.,1.),b.beat);turned(p,n,vec3(0.),vec3(1.,0.,0.),b.pose);p.y+=up;}`
// #endregion
export { figurePieces, hold, lerp }
