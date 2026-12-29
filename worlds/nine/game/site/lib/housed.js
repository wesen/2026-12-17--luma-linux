// People who carry their house on their back. They are long, wet and soft, they lie in folds, and they walk on ten hands, which they put down carefully, one after the other. On the back stands a small house with a roof of straw, a door that slides and a light behind its window. They are slow: five meters in twenty seconds. But they know where they are going.
// When a light falls on one it pulls itself in under the house, fold by fold, and the hands last of all. One hears the door slide shut, and then there is a small crooked house in the lane, and somebody is at home.
//   housed([{ way: [[x, y, z], …] }], { world })
import { random } from './core.js'
import { shape, Sheet } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { handInto, Tool } from './figure.js'
import { FACEPAINTS, VISAGE, visagePieces } from './visage.js'
import { fewer } from './gaits.js'
import { raised } from './houses.js'
import { Joinery } from './joinery.js'
import { boundAt, hears, looks, looms, seenAt, stands, Waker, writes } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), near_ = (v, goal, most) => v + hold(goal - v, -most, most)
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
// Paints: those of the faces, gray for boards and straw, and yellow for the light in the window.
const PAINTS = [...FACEPAINTS, { tint: 'stone', shade: 'slate', tone: 'strokes' }, { tint: 'flower', shade: 'flower', glow: .85 }], OF = { black: 2, blank: 0, bone: 1, gray: 4, stone: 4, yellow: 5, bright: 1, red: 3 }
const FACE = { wide: 1.34, deep: 1.10, size: .46, old: .72, open: .42, brows: .3, smile: -.45, nose: .8, lips: 1.25, cheek: 1.5, ears: 1.15, hair: 'none', stump: .03, tilt: -9, seed: 61 }, HUT = .30, PAIRS = [-1.35, -.72, -.08, .56, 1.12]

// #region body
const house = (seed, fine) => {
  const { h, door, f } = raised('hut', { seed, lit: 1 }), wrong = fine ? .006 : .03, own = [...h.sheets].map(([look, sheet]) => ({ shape: fewer(shape(look, () => sheet).mesh(), wrong / HUT), dye: OF[look.split(' ')[0]] ?? 2, limb: 42, size: HUT })).filter(p => p.shape.index.length), d = new Joinery(), w = d.wall([-door.wide / 2, 0, 0], [door.wide / 2, 0, 0]); d.paper(w, 0, 0, door.wide, door.high, { cols: 3, rows: 4, foot: .5, lit: 0 })
  const at = f(door.at).map(v => v * HUT); return { pieces: [...own, ...[...d.sheets].map(([look, sheet]) => ({ shape: fewer(shape(look, () => sheet).mesh(), wrong / HUT), dye: OF[look.split(' ')[0]] ?? 2, limb: 43, size: HUT, at })).filter(p => p.shape.index.length)], slides: door.side * (door.wide - .12) * HUT }
}
export const housedBodies = seed => once('housed ' + seed, () => [1, 0].map(fine => {
  const s = new Sheet(), n = fine ? 96 : 34, m = fine ? 22 : 10; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, a = TAU * j / m; s.vertex([Math.sin(a), Math.cos(a), u], u, j / m); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } s.weave(0, n + 1, m + 1, false)
  const arm = new Sheet(), k = fine ? 7 : 3, q = fine ? 8 : 5; for (let i = 0; i <= k; i++) for (let j = 0; j <= q; j++) { const u = i / k, a = TAU * j / q, r = lerp(.074, .034, u) * (1 + .12 * Math.exp(-(((u - .5) / .14) ** 2))); arm.vertex([r * Math.sin(a), u, r * Math.cos(a)], u, j / q) } arm.weave(0, k + 1, q + 1, false)
  const hand = [1, -1].map(side => { const t = new Tool(); t.fine = fine ? .7 : .3; handInto(t, { size: .27, side, curl: .10, spread: .30, fine: fine ? .7 : .3 }); return t.sheets.get('skin') }), { pieces, slides } = house(seed, fine), P = [...pieces, { shape: shape('body', () => s), limb: 40, dye: 0 }, ...visagePieces(FACE, { skin: fine, eyes: fine }).map(p => ({ ...p, limb: p.limb || 20 }))]
  for (const z of PAIRS) for (const [i, side] of [1, -1].entries()) P.push({ shape: shape('arm', () => arm), limb: 44, hip: [side, z, 0], dye: 0 }, { shape: shape('hand', () => hand[i]), limb: 45, hip: [side, z, 0], dye: 0 }); return Object.assign(bodyOf(P, PAINTS), { slides })
}))
// rowA: x, z, which way, how high. rowB: how many steps it has made, how far the body is pulled in, how far the door is open, how far it leans over. rowC: how far the eyes are open, where they look, how far the hands are pulled in. rowD: size, how far the head is turned.
export const HOUSED = `${VISAGE}uniform float slides_;
float hi_(float z){return .38-.27*smoothstep(-.8,-1.95,z)+.62*pow(smoothstep(.62,1.62,z),1.6)+(1.-rowB.y)*.030*sin(6.2832*rowB.x-2.6*z);}
float ra_(float z){return .37*pow(smoothstep(-2.08,-.55,z),.75)*(1.-.62*smoothstep(.62,1.56,z))*(1.+(.040+.075*rowB.y)*sin(19.*z));}
vec3 mid_(float u){float z=mix(-1.98,1.62,u),i=rowB.y;return vec3(.05*sin(2.1*z-6.2832*rowB.x*.5)*(1.-i),mix(hi_(z),.26,i),z*(1.-.80*i)-.10*i);}
float top_(){return mix(hi_(-.1)+.33,.02,rowB.y);}
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowD.x;b.show=step(.01,b.size);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float i=rowB.y;
  if(limb<39.5){float s=mix(1.,.62,i)*step(i,.985);visage_(p,n,hip,limb,rowC.x,rowC.yz,0.);turned(p,n,vec3(0.),vec3(1.,0.,0.),.12-.3*i);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowD.y*(1.-i));vec3 o=mid_(1.);p=p*s+o+vec3(0.,.16*(1.-i),.10*(1.-i)+.10*i);return;}
  if(limb<40.5){float u=p.z,z=mix(-1.98,1.62,u),r=mix(ra_(z),min(ra_(z),.30),i);vec3 o=mid_(u),t=normalize(mid_(u+.01)-mid_(u-.01)+vec3(0.,0.,1e-5)),x=normalize(cross(vec3(0.,1.,0.),t)),y=cross(t,x);vec2 q=p.xy;p=o+(x*q.x*1.08+y*q.y*(q.y<0.?.86:1.))*r;p.y=max(p.y,.015);n=normalize(x*q.x+y*q.y);return;}
  if(limb<43.5){if(limb>42.5)p.x+=slides_*rowB.z;turned(p,n,vec3(0.),vec3(0.,0.,1.),rowB.w);turned(p,n,vec3(0.),vec3(1.,0.,0.),-.03*(1.-i));p+=vec3(0.,top_(),-.10);return;}
  float s=hip.x,z=hip.y,h=rowC.w,u=fract(rowB.x-.31*z+(s>0.?0.:.5)),t=clamp((u-.74)/.26,0.,1.),A=.17,go=u<.74?mix(A,-A,u/.74):mix(-A,A,t*t*(3.-2.*t)),up=u<.74?0.:sin(3.14159*t);
  vec3 o=mid_((z+1.98)/3.6),a=o+vec3(s*.24*(1.-.5*i),.02,0.),d=vec3(s*.66,.055+.16*up,z+go);d=mix(d,o+vec3(s*.12,-.06,.10),h);float k=1.-.92*h;
  if(limb<44.5){vec3 c=mix(a,d,.5)+vec3(s*.12,.24,-.04)*(1.-h);along_(p,n,a,c,d,k);return;}
  turned(p,n,vec3(0.),vec3(1.,0.,0.),.5*up);turned(p,n,vec3(0.),vec3(0.,1.,0.),s*.35);p=d+p*k;}`
// #endregion

// #region housed
// where: [{ way: [[x, y, z], …], from: a place on it between 0 and 1, seed }].
export function housedOn(stage, where, { seed = 1 } = {}) {
  const rng = random('housed ' + seed), list = where.map(({ way, from = rng(.3, .7), seed: own = 1 }, i) => {
    const far = [0]; for (let k = 1; k < way.length; k++) far.push(far[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][2] - way[k - 1][2])); const forms = housedBodies(own), t = new Throng(stage, { name: 'housed', bodies: forms, many: 1, motion: HOUSED, rows: 4, uniforms: { slides_: forms[0].slides } })
    return { t, way, far, long: far.at(-1), s: from * far.at(-1), dir: rng() < .5 ? 1 : -1, turn: null, v: 0, phase: rng(), in: 1, hands: 1, door: 0, wait: rng(3, 8), lean: rng(-.05, .05), yaw: 0, look: [0, 0], open: .4, wake: new Waker({ luck: 0, slow: 4.5 }), size: rng(.96, 1.05), rows: [0, 1, 2, 3].map(() => new Float32Array(4)), shut: true }
  }), at = (w, s) => { let a = 0, b = w.far.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (w.far[m] <= s) a = m; else b = m } const u = hold((s - w.far[a]) / (w.far[b] - w.far[a] || 1)), p = w.way[a], q = w.way[b]; return [...p.map((v, k) => lerp(v, q[k], u)), Math.atan2(q[0] - p[0], q[2] - p[2])] }
  return list.map(w => ({ t: w.t, who: w, tend(_, { t: time, dt: passed, fresh, dark, guest, says }) {
    const [x, y, z, a] = at(w, w.s), dx = guest.x - x, dz = guest.z - z, far = Math.hypot(dx, dz); if (far > 130) return { on: false }; const dt = hears(dark, x, z) ? 0 : passed, lit = Math.max(glares(dark.lamp) && far < 11 && (dark.lit?.(x, y + .7, z) ?? seenAt(x, y + .7, z, .8)) > .1 ? 1 : 0, dark.flare > .1 ? 1 : 0, boundAt(dark, x, y + .5, z)), state = w.wake.step(fresh ? 0 : dt, lit, Math.max(.2, dark.night ?? 1)), ahead = a + (w.dir < 0 ? Math.PI : 0); w.turn ??= ahead; w.wait -= dt
    if (state < .5) {          // it goes home
      w.v = 0; w.in = near_(w.in, 1, dt / 1.5); if (w.in > .62) w.hands = near_(w.hands, 1, dt / .7); if (w.hands > .98 && w.in > .98) { const was = w.door; w.door = near_(w.door, 0, dt / .55); if (was > .5 && w.door <= .5) { writes(dark, 'slide', [x, y + 1.0, z], { loud: .55, long: 1 }); says?.push(['slide', x, y + .6, z]) } }
    } else if (state > .95) {          // the door opens by a hand, somebody looks out, and then all of it comes
      if (w.door < 1) { const was = w.door; w.door = near_(w.door, 1, dt / 1.3); if (was < .1 && w.door >= .1) says?.push(['slide', x, y + .6, z]) } if (w.door > .98) { w.hands = near_(w.hands, 0, dt / 1.6); if (w.hands < .5) w.in = near_(w.in, 0, dt / 3.4) }
      const near = far < 5, off = short(ahead - w.turn); if (w.in < .02) { if (w.wait < -16) w.wait = rng(2, 7); const goes = w.wait < 0 && !near; w.turn += hold(off, -.22 * dt, .22 * dt); w.v = towards(w.v, goes && Math.abs(off) < .3 ? .25 : 0, dt, 1.4); w.s += w.v * w.dir * dt; if (w.s < 2.2 || w.s > w.long - 2.2) { w.s = hold(w.s, 2.2, Math.max(2.2, w.long - 2.2)); if (short(ahead - w.turn) < .1) { w.dir = -w.dir; w.wait = rng(1, 3) } } w.phase += dt * (w.v / .46 + (Math.abs(off) > .3 && goes ? .5 : 0)) }
    }
    const to = short(Math.atan2(dx, dz) - w.turn), sees = far < 8 && w.in < .4 && Math.abs(to) < 1.9; w.yaw = towards(w.yaw, sees ? hold(to, -.8, .8) : .25 * Math.sin(.21 * time), dt, 1.1); w.look[0] = towards(w.look[0], sees ? hold(to - w.yaw, -.5, .5) : 0, dt, 2); w.look[1] = towards(w.look[1], sees ? hold(-Math.atan2(guest.y - y - 1.2, far), -.4, .3) : .15, dt, 2); w.open = towards(w.open, Math.sin(.8 * time) > .985 ? 0 : sees ? .58 : .34, dt, 5); if (sees) looks(dark); if (far < 12 && w.in < .5) looms(dark, .4 * soft(12, 4, far))
    const c = Math.cos(w.turn), e = Math.sin(w.turn); for (const q of w.in > .6 ? [0] : [-1.1, -.3, .5, 1.3]) stands(dark, x + q * e, z + q * c, w.in > .6 ? .72 : .5, y - .5, y + 1.6)
    w.rows[0].set([x, z, w.turn, y]); w.rows[1].set([w.phase, soft(0, 1, w.in), soft(0, 1, w.door), w.lean + .045 * (1 - w.in) * Math.sin(TAU * w.phase) * hold(w.v * 5)]); w.rows[2].set([w.open, w.look[0], w.look[1], soft(0, 1, w.hands)]); w.rows[3].set([w.size, w.yaw, 0, 0]); w.t.put(w.rows, () => far < 14 ? 0 : 1); return { near: far < 16 }
  } }))
}
export const housed = (where, how = {}) => keeper('housed', stage => housedOn(stage, where, how), how.world)
// #endregion
