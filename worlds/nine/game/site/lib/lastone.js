// The last one. From the front she is a woman in a dark kimono, with her hands in her sleeves, who goes home behind everybody else and does not hurry. She has no steps. From the belt on she goes over into a body that lies on the road, and it is so long that her end is still at the last corner while she is here.
// She follows a line, and every ring of her passes exactly where her belt has passed. She looks ahead with her eyes shut. Whoever is near is looked at, and she does not stop for it.
// In the light of a lantern a dark kimono lies on the road, and behind it a belt of fifteen meters, flat, and very carefully woven.
//   lastone({ path: [[x, y, z], …], pace })     she goes along it, once. y: how high the road is
import { bodyFor } from './figure.js'
import { FILM, filmOf } from './films.js'
import { shape, Sheet } from './shapes.js'
import { ALONG, headed, rimmed, wayFor } from './slide.js'
import { keeper } from './tenants.js'
import { bodyOf, Throng } from './throng.js'
import { FACEPAINTS } from './visage.js'
import { hears, looks, looms, seenAt, shows, Waker } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
export const LAST = { long: 15, belt: .92, rows: 1024, swing: .40, wave: 5.2 }

// #region her
// The pictures of the film are not moments but directions: in the middle she looks ahead and is asleep, a quarter further she looks to her left, wide awake, and three quarters further to her right.
const FRAMES = 12, LADY = { high: 1.68, wear: 'kimono', legs: 0, shoes: null, plain: false, dye: { robe: 'ink', fold: 'foam' }, face: { hair: 'long', hang: .58, open: 0, brows: .4, old: .05, smile: .35, nose: .8, lips: .8, long: .35, seed: 53 } }
const holds = u => { const s = Math.sin(TAU * u); return { hips: [0, .34, 0], lean: [5, 0], stoop: 7, look: [5, 82 * s, -7 * s], hands: [{ at: [-.075, .60, .175], points: [-1, -.05, .25], back: [0, .3, 1], curl: .35 }, { at: [.075, .575, .185], points: [1, -.05, .25], back: [0, .3, 1], curl: .35 }] } }
let lady = null; const her = () => lady ??= (() => { const f = filmOf(u => [LADY, holds(u)], { frames: FRAMES, forms: [.49, .28], more: headed(LADY.face, { open: f => Math.sin(TAU * f / FRAMES) ** 2 }) }), at = bodyFor(LADY, holds(0)).belt.at; return { ...f, belt: { x: at[0], y: at[1], z: at[2], isVector3: true } } })()
// The rest of her: rings with bent lines like scales, and at the same time the pattern of a belt.
const hose = (rings, sides) => shape('last', () => { const s = new Sheet(), { long } = LAST; for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const q = long * (i / rings) ** 1.12, a = TAU * j / sides; s.vertex([Math.sin(a), Math.cos(a), q], (q + .03 * Math.abs(Math.sin(5.5 * a))) / long, j / sides); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } s.weave(0, rings + 1, sides + 1, false); return s })
let rest = null; const tail = () => rest ??= [bodyOf([{ shape: hose(130, 14), limb: 1, dye: 0 }, { shape: rimmed(LAST.long, 46, 30, { power: 1.12 }), limb: 1, dye: 1 }], [FACEPAINTS[1], FACEPAINTS[2]]), bodyOf([{ shape: hose(54, 7), limb: 1, dye: 0 }, { shape: rimmed(LAST.long, 22, 11, { power: 1.12 }), limb: 1, dye: 1 }], [FACEPAINTS[1], FACEPAINTS[2]])]
export const lastBodies = () => [her(), tail()]          // they take a second: a page can make them before anybody needs them
// #endregion

// #region path
// The line on the road that she takes: from side to side, as whoever has no feet has to do it.
export const swinging = (points, { swing = LAST.swing, wave = LAST.wave } = {}) => { let s = 0; return points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, k = swing * Math.sin(TAU * s / wave), q = [p[0] + k * (b[2] - a[2]) / l, p[1], p[2] - k * (b[0] - a[0]) / l]; if (points[i + 1]) s += Math.hypot(points[i + 1][0] - p[0], points[i + 1][2] - p[2]); return q }) }
// #endregion

// #region last one
// Two crowds of one: she, and the rest of her. lay(points): the road from now on. put({ out, turn, fall, near }): how many meters she is along it, where she looks (-1 right, 0 ahead, 1 left), and how much of her is only cloth.
export function lastOn(stage, points = [[0, 0, 0], [0, 0, 1]]) {
  let way = wayFor(points, { rows: LAST.rows }); const f = her(), own = [0, 1].map(() => new Float32Array(4)), ring = [new Float32Array(4)], long = { value: way.long }
  const t = new Throng(stage, { name: 'the last one', bodies: f.bodies, many: 1, motion: SHE, rows: 2, ways: way.ways, uniforms: { ...f.uniforms, long_: way.long, belt_: f.belt } }), b = new Throng(stage, { name: 'the rest of her', bodies: tail(), many: 1, motion: REST, rows: 1, ways: way.ways, uniforms: { long_: way.long } })
  return { t, b, long, get way() { return way }, lay(list) { way = wayFor(list, { rows: LAST.rows }); for (const q of [t, b]) { q.map.image.data.set(way.ways.flat(2)); q.map.needsUpdate = true; q.U.long_.value = way.long } },
    put({ out, turn = 0, fall = 0, near = true, sways = 0 }) { const high = LAST.belt * (1 - .93 * fall); own[0].set([out, Math.asin(hold(turn, -1, 1)) / TAU, fall, high]); own[1].set([1, sways, 0, 0]); ring[0].set([out, high, fall, 1]); t.put(own, () => near ? 0 : 1); b.put(ring, () => near ? 0 : 1) } }
}
// She alone, on any road.
export function lastoneOn(stage, { path, pace = .9, wait = 6 }) {
  const her_ = lastOn(stage, swinging(path)), w = { out: LAST.long, turn: 0, fall: 0, wake: new Waker({ luck: 0, slow: 1.5 }), rests: wait }; let on = false
  return [{ t: her_.t, who: w, tend(_, { t: time, dt: passed, fresh, dark, guest }) {
    const dt = hears(dark, guest.x, guest.z) ? 0 : passed, p = her_.way.at(w.out), far = Math.hypot(p[0] - guest.x, p[2] - guest.z); if (!(on = far < 150)) return { on: false }; const lit = Math.max(dark.lit?.(p[0], p[1] + 1.1, p[2]) ?? 0, dark.flare > .1 ? 1 : 0), up = w.wake.step(fresh ? 0 : dt, lit, 1); w.fall = 1 - up; if (up > .95) { w.rests -= dt; if (w.rests < 0) w.out += pace * dt } if (w.out > her_.way.long - 2) { if (seenAt(p[0], p[1] + 1, p[2], 2) <= 0) { w.out = LAST.long; w.rests = 40 } else w.out = her_.way.long - 2 }
    const to = her_.way.to(w.out), at = short(Math.atan2(guest.x - p[0], guest.z - p[2]) - Math.atan2(to[0], to[2])), sees = far < 8 && up > .9 && Math.abs(at) < 2; w.turn = towards(w.turn, sees ? hold(Math.sign(at) * soft(.05, 1.3, Math.abs(at)), -1, 1) : 0, dt, 1.6); if (sees && Math.abs(w.turn) > .5) { looks(dark); shows(dark, 'last', [p[0], p[1] + 1.5, p[2]], { r: .3 }) } if (far < 12) looms(dark, .6 * soft(12, 3, far)); her_.put({ out: w.out, turn: w.turn, fall: w.fall, near: far < 22, sways: Math.sin(.7 * time) }); return { near: far < 20 }
  } }, { t: her_.b, tend: () => ({ on, near: true }) }]
}
const SELF = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'
// rowA: how far she is along the road, where she looks, how much of her is only cloth, how high her belt is. rowB: is she there, and how she sways.
const SHE = `${FILM}${ALONG}uniform vec3 belt_;
Body live(){${SELF}b.show=rowB.x;vec3 t=at_(rowA.x+1.3)-at_(rowA.x-1.3),f=normalize(vec3(t.x,0.,t.z)+vec3(1e-4,0.,0.)),s=vec3(f.z,0.,-f.x);float k=.035*rowB.y+.10*dot(normalize(at_(rowA.x+.3)-at_(rowA.x-.3)),s);b.y=normalize(vec3(0.,1.,0.)+s*k);b.x=normalize(cross(b.y,f));b.z=cross(b.x,b.y);b.beat=rowA.y;b.pose=rowA.z;b.at=at_(rowA.x)+vec3(0.,rowA.w,0.);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,b.beat,0.);p-=belt_;float d=b.pose;p=vec3(p.x*(1.+.35*d),p.y*(1.-.95*d),p.z*(1.+.35*d));}`
// rowA: how far her belt is along the road, how high it is, how much of her is only cloth, is she there?
const REST = `${ALONG}
Body live(){${SELF}b.show=rowA.w;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float q=p.z,h=rowA.y,f=rowA.z,r=.150+.045*smoothstep(0.,2.6,q)-.165*smoothstep(5.,15.,q);const float Q=1.75,D=1.05;vec2 w=p.xy,g=n.xy;vec3 m,k,X;float s=rowA.x-D-max(0.,q-Q);if(s<0.){p=at_(0.);return;}X=way(1.,clamp(s/long_,0.,1.)).xyz;
  if(q<Q){vec3 d=at_(rowA.x-D),e=normalize(at_(rowA.x-D+.2)-at_(rowA.x-D-.2)),a=at_(rowA.x)+vec3(0.,h,0.),B=a-vec3(0.,.62*h+.05,0.),C=d+e*.72;float u=q/Q,v=1.-u;m=v*v*v*a+3.*v*v*u*B+3.*v*u*u*C+u*u*u*d;k=-normalize(3.*v*v*(B-a)+6.*v*u*(C-B)+3.*u*u*(d-C));}
  else{m=at_(s);k=normalize(at_(s+.07)-at_(s-.07)+vec3(1e-5));}
  X=normalize(X-k*dot(X,k));vec3 Y=cross(k,X);float a=mix(1.,1.3,f),c=mix(1.,.08,f);m.y+=r*c*smoothstep(0.,Q,q);p=m+X*w.x*r*a+Y*w.y*r*c;n=normalize(X*g.x*c+Y*g.y*a);}`
export const lastone = (where, how = {}) => keeper('lastone', stage => lastoneOn(stage, where), how.world)
// #endregion
