// Those who clear away. Wherever somebody lies dead, small black ones come out of the grass, one after the other, from all sides. They stand around him in a dark ring. Then he begins to move, and it is they who carry him, to a place that they like better.
// There they dig the ground away below him, until nothing can be seen of him, and go home. Some minutes later a ring of mushrooms stands on that place, and some time later that is gone, too.
// All of it follows from one number: how many seconds ago he has died. So whoever comes too late finds the ring, and can work out what has happened here.
import { random } from './core.js'
import { orb, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { hold, soft, TAU } from './earth.js'

// #region clears
// In seconds after his death: the first one comes, all of them are there, they carry him, they dig, the last one has gone, the mushrooms come up, they stand, they wither, and nothing is left.
export const CLEARS = { comes: 82, there: 134, carry: 140, down: 168, digs: 174, under: 226, gone: 268, rises: 250, stands: 330, withers: 1240, ends: 1480, many: 84, ring: 17, places: 3 }
const C = CLEARS
// Where is he after so many seconds, how high do they hold him, and how much of him is below the ground? away: in which direction they carry him, as an angle, and how far.
export function cleared({ at: [x, z], turn, since: s, key = '' }, height = null) {
  const rng = random('cleared' + key), away = turn + Math.PI + rng(-.9, .9), far = 3.4 * soft(C.carry, C.down, s), out = { at: [x + far * Math.sin(away), z + far * Math.cos(away)], turn: turn + .5 * soft(C.carry, C.down, s), since: s, lift: .16 * soft(C.carry - 2, C.carry + 2, s) * soft(C.down + 2, C.down - 1, s), sunk: soft(C.digs, C.under, s) }
  if (height && height(...out.at) < .25) out.at = [x, z]; return out
}
// #endregion

// #region sextons
// The black ones with the pale belt. places: up to three at a time. The card works out where each of them is, tend(list) only tells it where somebody lies, and since when.
export function sextons({ seed = 1 } = {}) {
  const rng = random('sextons' + seed), many = C.many * C.places, luck = new Float32Array(4 * many); for (let i = 0; i < many; i++) luck.set([((i % C.many) * .618034 + rng(.02)) % 1, rng(), rng(), (Math.floor(i / C.many) + .5) / C.places], 4 * i)
  return { key: 'sextons', bodies: sextonBodies(), many, luck, motion: SEXTONS, casts: false }
}
export function ringOf({ seed = 1 } = {}) {
  const rng = random('ring of caps' + seed), many = C.ring * C.places, luck = new Float32Array(4 * many); for (let i = 0; i < many; i++) luck.set([(i % C.ring) / C.ring + rng(-.012, .012), rng(), rng(), (Math.floor(i / C.ring) + .5) / C.places], 4 * i)
  return { key: 'fairy ring', bodies: capBodies(), many, luck, motion: CAPS }
}
const WHEN = Object.entries(C).map(([k, v]) => `const float c_${k}=${v.toFixed(1)};`).join('')
// Where he lies: x, z, the seconds since then, and which way he looks. The grass on his back falls to his right side, so the ring stands around a point beside him.
const LIES = `${WHEN}uniform vec4 lies_[3];
vec2 middle_(vec4 q){return q.xy-vec2(cos(q.w),-sin(q.w))*.42;}`
export const SEXTONS = `${LIES}
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);vec4 q=lies_[int(luck.w*c_places)];float s=q.z;if(s<c_comes||s>c_gone+30.){b.show=0.;return b;}
  // On his way he goes in a bow, and nobody waits for anybody. In the ring he looks for a better place now and then.
  float a=luck.x*6.28318,sets=c_comes+luck.y*(c_there-c_comes-24.),lasts=24.+8.*luck.z,u=clamp((s-sets)/lasts,0.,1.),leaves=c_under+4.+luck.y*(c_gone-c_under-8.),v=clamp((s-leaves)/26.,0.,1.);
  float row=floor(luck.z*2.999),R=1.02+.17*row,dig=smoothstep(c_digs-3.,c_digs+9.,s)*(1.-step(.0001,v)),far=mix(15.+3.*luck.z,R,1.-pow(1.-u,1.25));if(v>0.)far=mix(.45,16.,v);else far=mix(far,mix(.95,.30,smoothstep(c_digs,c_under,s))+.32*sin(time*(.9+luck.z)+luck.y*40.),dig);
  a+=.55*sin(far*.42+luck.y*20.)*smoothstep(1.4,4.,far)+.22*sin(time*.31+luck.y*30.)*step(1.,u)*(1.-dig);vec2 d=vec2(sin(a),cos(a)),m=middle_(q),p=m+d*far*vec2(1.);
  float carry=smoothstep(c_carry-1.,c_carry+2.,s)*(1.-smoothstep(c_down-1.,c_down+1.,s)),goes=max(max(step(.001,u)*(1.-step(1.,u)),carry),max(dig*.7,step(.001,v)));
  vec2 f=v>0.?d:-d;f=mix(f,vec2(f.y,-f.x)*sign(luck.y-.5),.9*dig);f=normalize(f+.35*vec2(sin(time*1.1+luck.x*50.),cos(time*.9+luck.y*50.))*(1.-goes));
  b.size=(.80+.45*luck.z)*smoothstep(0.,.06,u)*(1.-smoothstep(.86,1.,v));b.show=step(.01,b.size)*step(sets,s)*step(v,.999);b.beat=time*(14.+4.*luck.y)*goes+luck.x*50.;float under=dig*smoothstep(.45,.9,sin(time*(.5+.4*luck.y)+luck.x*60.));
  b.at=vec3(p.x,land(p)+.055*b.size-.16*under+.012*abs(sin(b.beat*.5))*goes,p.y);face(b,vec3(f.x,0.,f.y),vec3(0.,1.,0.));b.pose=goes;b.fresh=0.;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float k=sin(b.beat)*(limb<1.5?1.:-1.),out_=smoothstep(.02,.12,abs(p.x));p.z+=.035*k*out_*b.pose;p.y+=.020*max(0.,cos(b.beat)*(limb<1.5?1.:-1.))*out_*b.pose;}
  else turned(p,n,hip,vec3(1.,0.,0.),.25*sin(time*3.1+luck.x*40.));
}`
// Six legs in two groups, a shell with a pale belt, and two feelers with a button at the end.
const legs = group => [1, -1].flatMap(s => [.07, 0, -.07].filter((_, i) => (i + (s > 0 ? 0 : 1)) % 2 === group).map(z => { const a = [.035 * s, .01, z], b = [.105 * s, .035, z * 1.5], c = [.135 * s, -.052, z * 1.9], w = .009; return [[a, [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w]], [[b[0], b[1], b[2] - w], c, [b[0], b[1], b[2] + w]]] }).flat())
const feelers = [1, -1].flatMap(s => { const a = [.02 * s, .03, .12], b = [.055 * s, .075, .19], w = .006; return [[a, [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]]], [[b[0] - .014, b[1] - .008, b[2]], [b[0] + .014, b[1] - .008, b[2]], [b[0], b[1] + .016, b[2] + .024]]] })
const SHELLS = [{ tint: 'ink', shade: 'ink', fade: 'stain', marks: 'plain', tone: 'strokes' }, { tint: 'light', shade: 'sun', fade: 'light', marks: 'plain', tone: 'white' }, { tint: 'ink', shade: 'ink', tone: 'black' }]
export const sextonBodies = () => [[9, 6, true], [5, 3, false]].map(([sides, rings, fine]) => bodyOf([
  { shape: turned([[0, -.17], [.062, -.13], [.080, -.05], [.074, .04], [.050, .10], [0, .13]]).sides(sides).steps(rings), tilt: 90, size: [1, 1, .80], dye: 0 },
  ...fine ? [{ shape: turned([[.0795, -.055], [.0835, -.03], [.0815, -.004]]).sides(sides).steps(2), tilt: 90, size: [1.02, 1, .83], dye: 1 }, { shape: orb({ size: .042, detail: 0 }), at: [0, .004, .135], dye: 2 }, { shape: feelers, limb: 3, hip: [0, .03, .12], dye: 1 }] : [],
  ...[0, 1].map(g => ({ shape: legs(g), limb: 1 + g, dye: 2 })),
], SHELLS))
// #endregion

// #region caps
// The ring of mushrooms. They come up one after the other, all around, and the largest stand where the ring began. Late in the evening they give a little light.
export const CAPS = `${LIES}
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);vec4 q=lies_[int(luck.w*c_places)];float s=q.z,k=fract(luck.x),starts=c_rises+k*(c_stands-c_rises-26.),up_=clamp((s-starts)/24.,0.,1.),old=clamp((s-c_withers-k*90.)/120.,0.,1.);if(s<starts||old>=1.){b.show=0.;return b;}
  float a=luck.x*6.28318+1.3,R=1.42+.16*sin(luck.y*40.);vec2 p=middle_(q)+vec2(sin(a),cos(a))*R;up_=1.-pow(1.-up_,3.);b.pose=up_;b.beat=old;b.size=(.72+.62*luck.y)*(.35+.65*up_)*(1.-.45*old);
  float bow=.10+.75*old;b.at=vec3(p.x,land(p)-.02-.10*(1.-up_),p.y);vec2 out_=vec2(sin(a),cos(a));face(b,vec3(sin(luck.z*6.28),0.,cos(luck.z*6.28)),normalize(vec3(out_.x*bow,1.,out_.y*bow)));b.glow=(1.-old)*max(smoothstep(18.6,20.5,hour_),1.-smoothstep(4.6,6.4,hour_));b.fresh=.55*fract(luck.z*7.);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float open=mix(.42,1.,smoothstep(.45,1.,b.pose));if(limb>1.5){p.xz*=open;p.y=hip.y+(p.y-hip.y)*mix(1.5,1.-.35*b.beat,open);}}`
export const capBodies = () => [[12, 6, 6, 3], [6, 3, 4, 2]].map(([sides, rings, around, long]) => bodyOf([
  { shape: tube([[0, 0, 0], [.012, .12, 0], [0, .27, .01]], u => .038 - .012 * Math.sin(Math.PI * u) + .012 * (1 - u) ** 3).sides(around).steps(long), limb: 1, dye: 0 },
  { shape: turned([[0, .355], [.085, .335], [.155, .275], [.175, .225], [.150, .222], [.05, .262], [.022, .27]]).sides(sides).steps(rings), limb: 2, hip: [0, .26, 0], dye: 1 },
], [{ marks: 'bark', tint: 'foam', shade: 'haze', fade: 'petal' }, { marks: 'cap', tint: 'petal', shade: 'flower', fade: 'light', glow: [0, .5] }]))
// #endregion
export const hidden = list => list.length < C.places ? [...list, ...Array.from({ length: C.places - list.length }, () => null)] : list.slice(0, C.places)
