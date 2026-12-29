// What is large and slow. Stilts wade through the Sump under a roof of cloth, with a light below it. Carriers are beds on eight legs, and a garden grows on each. Grazers are cages of slats, and what they have eaten shines out between them. The hunter has no light at all, so one sees only what it hides. Somebody lies in the Nave, asleep, and the ears on all the walls look like his.
// The large walkers are worked out by the card: a way is a row of points, somebody has gone so many meters along it, and from that follows where every foot stands. The processor only says how far, and what they think of a visitor.
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { orb, tube, turned } from './shapes.js'
import { keeper, PINK, VIOLET } from './tenants.js'
import { grassbacks } from './herd.js'
export { grassbacks }
import { stalker, STALKER, stalkerBodies } from './stalker.js'
import { handLight, HEART } from './dark.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, fract = v => v - Math.floor(v), short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
const stick = (r0, r1, sides, steps) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(steps), dim = (dark, x, z, luck) => dark.flare > 0 ? dark.awake(x, z, luck) : 1

// #region loft
// A surface through rings, with soft edges. at(u, v): a point of it, u along it and v around it, both from 0 to 1. For whoever is no tube and has not been turned either.
export function loft(at, rings, sides, { closed = true } = {}) {
  const position = [], normal = [], along = [], across = [], index = [], P = (i, j) => at(i / rings, j / sides), sub = (a, b) => a.map((v, k) => v - b[k])
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const p = P(i, j), e = .004, a = sub(at(Math.min(1, i / rings + e), j / sides), at(Math.max(0, i / rings - e), j / sides)), b = sub(at(i / rings, closed ? j / sides + e : Math.min(1, j / sides + e)), at(i / rings, closed ? j / sides - e : Math.max(0, j / sides - e))), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; position.push(...p); normal.push(...n.map(v => v / l)); along.push(i / rings); across.push(j / sides) }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) }
}
// #endregion

// ---------------------------------------------------------------- how the card walks

// #region gait
// ways: closed ways [[x, z], …]. tableOf gives them as rows for the card, with the height of the ground at every point, and how long they are.
export function tableOf(ways, high, n = 320) {
  const longs = [], rows = ways.map(way => {
    const m = way.length, at = (i, k) => way[((i % m) + m) % m][k], fine = Array.from({ length: 8 * n + 1 }, (_, q) => { const s = q / (8 * n) * m, i = Math.floor(s), t = s - i, u = t * t, v = u * t; return [0, 1].map(k => .5 * (2 * at(i, k) + (at(i + 1, k) - at(i - 1, k)) * t + (2 * at(i - 1, k) - 5 * at(i, k) + 4 * at(i + 1, k) - at(i + 2, k)) * u + (3 * at(i, k) - at(i - 1, k) - 3 * at(i + 1, k) + at(i + 2, k)) * v)) }), far = [0]; for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
    const long = far.at(-1); longs.push(long); let i = 1; return Array.from({ length: n + 1 }, (_, q) => { const s = q / n * long; while (i < fine.length - 1 && far[i] < s) i++; const u = hold((s - far[i - 1]) / (far[i] - far[i - 1] || 1)), x = lerp(fine[i - 1][0], fine[i][0], u), z = lerp(fine[i - 1][1], fine[i][1], u); return [x, z, high(x, z), 0] })
  }); return { rows, longs: Array.from({ length: 8 }, (_, k) => longs[k] ?? 1), at(k, s) { const long = longs[k], q = (((s / long) % 1) + 1) % 1 * n, i = Math.min(n - 1, Math.floor(q)), a = rows[k][i], b = rows[k][i + 1], u = q - i; return [lerp(a[0], b[0], u), lerp(a[2], b[2], u), lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])] } }
}
// rowA: which way, how many meters it has gone, its size, luck. The motion says how it is built: hipOf and what hangs on it.
const GAIT = `
uniform float longs_[8];
vec3 road(float k,float s){return way(k,fract(s/longs_[int(k)])).xyz;}
vec2 course(float k,float s){return normalize(road(k,s+.7).xy-road(k,s-.7).xy+vec2(1e-5));}
vec3 spot(float k,float s,vec2 o){vec2 f=course(k,s+o.y);vec3 p=road(k,s+o.y);vec2 q=p.xy+vec2(f.y,-f.x)*o.x;return vec3(q.x,sheet.w<.5?p.z:land(q),q.y);}
// Where a foot is when the body has gone s meters. o: where it belongs, to the side and ahead. phase: when its turn comes. gait: how long a step is, which share of it the foot stands, how high it is lifted, and how much it walks.
vec3 footAt(float k,float s,vec2 o,float phase,vec4 gait){
  float c=s/gait.x+phase,n=floor(c),f=c-n,u=smoothstep(0.,1.,clamp((f-gait.y)/(1.-gait.y),0.,1.)),s0=(n-phase+.5*gait.y)*gait.x;vec3 a=spot(k,s0,o);if(u<=0.)return a;return mix(a,spot(k,s0+gait.x,o),u)+vec3(0.,gait.z*gait.w*sin(3.1416*u),0.);
}
// Two bones from a hip to a foot. The knee goes to where pole points.
vec3 knee_(vec3 h,inout vec3 f,vec3 pole,float a,float b){vec3 d=f-h;float l=max(.01,length(d)),m=(a+b)*.996;if(l>m){f=h+d/l*m;d=f-h;l=m;}float q=(a*a-b*b+l*l)/(2.*l),r=sqrt(max(0.,a*a-q*q));return h+d/l*q+normalize(pole-d*dot(pole,d)/(l*l)+vec3(1e-4))*r;}
void bone(inout vec3 p,inout vec3 n,vec3 a,vec3 b,float thick){vec3 t=normalize(b-a),s=normalize(cross(t,vec3(.02,.03,1.))),r=cross(s,t);n=normalize(s*n.x+r*n.z+t*n.y*.3);p=mix(a,b,p.y)+(s*p.x+r*p.z)*thick;}
vec3 inside_(vec3 w,Body b){vec3 d=(w-b.at)/b.size;return vec3(dot(d,b.x),dot(d,b.y),dot(d,b.z));}
vec3 faces_(vec3 n,Body b){return vec3(dot(n,b.x),dot(n,b.y),dot(n,b.z));}
vec3 outside_(vec3 p,Body b){return b.at+b.size*(b.x*p.x+b.y*p.y+b.z*p.z);}
`
// Somebody who walks along a way, and rests now and then. wary: how near a stranger may come before it stands still.
const walker = (rng, k, long, how) => ({ k, s: rng(0, long), long, size: how.size ?? 1, speed: how.speed, luck: rng(), rests: how.rests ?? [rng(24, 46), rng(8, 15)], until: rng(10, 40), rest: false, go: 1, open: 1, dip: 0, x: 0, y: 0, z: 0, turn: 0, far: 1e9, base: null, wait: 0 })
function goes(w, table, { dt, fresh, guest, dark, t }, wary) {
  const [x, y, z, turn] = table.at(w.k, w.s); Object.assign(w, { x, z, turn, far: Math.hypot(x - guest.x, z - guest.z) }); w.base = w.base === null || fresh ? y : towards(w.base, y, dt, .6); w.y = w.base
  const lit = dark.lamp.on ? handLight(dark.lamp, x, guest.y, z) : 0, afraid = dim(dark, x, z, w.luck) < .5 || lit > .08 || w.far < wary && (guest.speed > 1.4 || dark.noise > .45); if (afraid) w.wait = 5 + 5 * w.luck; else w.wait = Math.max(0, w.wait - dt); w.until -= dt; if (w.until < 0) { w.rest = !w.rest; w.until = w.rests[w.rest ? 1 : 0] * (.7 + .6 * fract(w.luck * 13 + t * .01)) }
  const shut = w.wait > 0; w.go = fresh ? 1 : towards(w.go, shut || w.rest ? 0 : 1, dt, 1.1); w.open = fresh ? 1 : towards(w.open, shut ? 0 : 1, dt, shut ? 2.4 : .5); w.dip = towards(w.dip, w.rest && !shut ? 1 : 0, dt, .5); if (!fresh) w.s += w.speed * w.go * dt; return w
}
// #endregion

// ---------------------------------------------------------------- stilts

// #region stilts
// Six thin legs, and between their thighs a cloth, so it looks like a parasol that has learned to wade. Its light hangs below the cloth. When it rests, it lowers the light to the water and waits. In front of a lamp it closes: it stands up on the tips of its feet, folds its cloth, puts out the light, and is one more post in the water.
// ways: closed ways through shallow water. level: how high the water lies.
export function stiltsOn(stage, ways, { seed = 1, level = 0, high = () => level - .6, each = 1, sizes = [1, .72, 1.22] } = {}) {
  const rng = random('stilts ' + seed), table = tableOf(ways, (x, z) => high(x, z)), who = ways.flatMap((_, k) => Array.from({ length: each }, (_, j) => walker(rng, k, table.longs[k], { size: sizes[(k + j) % sizes.length], speed: rng(.7, 1), rests: [rng(30, 60), rng(10, 18)] }))), many = Math.max(1, who.length), rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'stilts', bodies: stiltBodies(), many, motion: STILTS, rows: 2, ways: table.rows, uniforms: { longs_: table.longs } })
  return { t, who, tend(_, now) {
    let any = false, close = false; const { eye, lights, t: time } = now; who.forEach((w, i) => {
      goes(w, table, now, 14); if (w.far > 230) return; any = true; if (w.far < 34) close = true; const tall = Math.max(w.base, level - 1.6)
      rows[0].set([w.k, w.s, w.size, w.luck], 4 * i); rows[1].set([w.open, w.go, w.dip, tall], 4 * i); const y = tall + w.size * (6.4 - 2.0 - 2.9 * w.dip), b = w.open * dim(now.dark, w.x, w.z, w.luck); if (b > .05 && w.far < 90) lights.push([w.x, Math.max(level + .5, y), w.z, 1.5 * b * (.8 + .2 * Math.sin(.9 * time + 9 * w.luck)), i % 3 === 1 ? 'mint' : 'flower'])
      const steps = Math.floor(w.s / (2.7 * w.size) * 3); if (steps !== w.steps && w.steps !== undefined && w.far < 60) { if (steps % 23 === 0 && w.far < 48) now.says.push(['creak', w.x, tall + 5 * w.size, w.z]); now.dark.ring?.(w.x + 2.6 * w.size * Math.sin(steps * 2.1), w.z + 2.6 * w.size * Math.cos(steps * 2.1), 1.2) } w.steps = steps; if (w.far < 40 && !(now.heard.stilts?.[3] > 1 - w.far / 40)) now.heard.stilts = [w.x, level + .5, w.z, 1 - w.far / 40]
    }); if (!any) return { on: false }; t.put(rows, i => who[i].far > 230 ? -1 : who[i].far < 42 ? 0 : 1); return { near: close }
  } }
}
// rowB: how far it is open, how much it walks, how deep the light hangs, and how high the ground is.
const STILTS = GAIT + `
#define WORN(d) (d<.5&&fract(rowA.w*7.)>.6?1.:d)
const vec4 STEP=vec4(2.7,.74,.95,1.);
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowA.z;b.pose=rowB.x;float s=rowA.y;vec3 p=road(rowA.x,s);vec2 f=course(rowA.x,s);b.at=vec3(p.x,rowB.w+b.size*(mix(8.15,6.4,b.pose)+.10*sin(s*2.327*2.)*rowB.y+.05*sin(time*.7+rowA.w*20.)),p.y);b.at.xz+=vec2(f.y,-f.x)*.16*sin(s*2.327)*rowB.y*b.size;face(b,vec3(f.x,0.,f.y),vec3(.02*sin(time*.5+rowA.w*9.),1.,.03*sin(time*.41)));b.glow=b.pose*(.86+.14*sin(time*.9+rowA.w*30.));return b;}
// Leg number i, from the hip over the knee to the foot. All in the world.
void legOf(float i,Body b,out vec3 h,out vec3 k,out vec3 f){float a=(i+.5)*1.0472,s=sin(a),c=cos(a);h=outside_(vec3(.36*s,.02,.36*c),b);f=footAt(rowA.x,rowA.y,vec2(s,c)*2.9*b.size,fract(i*.5+floor(i/2.)*.1667),vec4(STEP.x*b.size,STEP.y,STEP.z*b.size,rowB.y));vec3 o=b.x*s+b.z*c;k=knee_(h,f,o-vec3(0.,.30,0.),3.5*b.size,5.2*b.size);}
vec3 light_(Body b){return vec3(.18*sin(time*.6+rowA.w*9.),-1.75-2.9*rowB.z+.10*sin(time*.8),.18*cos(time*.47)+.10*sin(rowA.y*2.3)*rowB.y);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  vec3 h,k,f;
  if(limb<2.5){legOf(hip.x,b,h,k,f);if(limb<1.5)bone(p,n,h,k,b.size);else bone(p,n,k,f,b.size);p=inside_(p,b);n=faces_(n,b);}
  else if(limb<4.5){                                        // the cloth: from rib to rib, and what hangs from its hem
    vec3 h2,k2,f2;legOf(hip.x,b,h,k,f);legOf(mod(hip.x+1.,6.),b,h2,k2,f2);float u=limb<3.5?p.x:hip.y,v=limb<3.5?p.y:1.,sag=sin(3.1416*u);vec3 a=mix(h,k,v),c=mix(h2,k2,v),m=.5*(h+h2);
    vec3 q=mix(a,c,u);q=mix(q,m,.17*sag*v);q.y+=b.size*.62*sin(3.1416*v)*(.75+.25*b.pose);q.y-=b.size*(.34+.20*(1.-b.pose))*sag*v+.05*b.size*sin(time*1.7+u*7.+v*5.+hip.x)*sag*v;n=normalize(cross(c-a,k-h));if(n.y<0.)n=-n;
    if(limb>3.5){float w=time*1.1+hip.x*3.+hip.y*9.;vec3 e=vec3(.10*sin(w-p.y*2.),-p.y*hip.z,.10*cos(w*.8-p.y*2.))*b.size;q+=e+(b.x*p.x+b.z*p.z)*b.size;q.y-=0.;}p=inside_(q,b);n=faces_(n,b);
  }
  else if(limb<5.5){vec3 e=light_(b);p=mix(vec3(0.,-.05,0.),e+vec3(0.,.42,0.),p.y)+vec3(p.x,0.,p.z);}                       // the cord
  else if(limb<6.5)p+=light_(b);
  else if(limb<7.5){float y=max(0.,p.y-.4);p.x+=.09*y*y*sin(time*.9+rowA.w*20.);p.z-=.07*y*y;}
}`
const cloth = (u, v) => { const out = []; for (let k = 0; k < 6; k++) for (let i = 0; i < u; i++) for (let j = 0; j < v; j++) { const a = [i / u, .10 + .90 * j / v, 0], b = [(i + 1) / u, .10 + .90 * j / v, 0], c = [(i + 1) / u, .10 + .90 * (j + 1) / v, 0], d = [i / u, .10 + .90 * (j + 1) / v, 0]; out.push({ k, t: [[a, b, c], [a, c, d]] }) } return [0, 1, 2, 3, 4, 5].map(k => ({ shape: { triangles: out.filter(q => q.k === k).flatMap(q => q.t), along: ([, y]) => 1 - y }, limb: 3, hip: [k, 0, 0], dye: 2 })) }
const LINE = [[[-.012, 0, 0], [.012, 0, 0], [.006, 1, 0]], [[-.012, 0, 0], [.006, 1, 0], [-.006, 1, 0]]], DROP = y => [[[-.045, y, 0], [0, y + .07, 0], [.045, y, 0]], [[-.045, y, 0], [.045, y, 0], [0, y - .05, 0]]]
const GLOWS = [{ tint: 'flower', shade: 'flower', fade: 'petal', tone: 'white', glow: [.0, .95] }, { tint: 'mint', shade: 'mint', fade: 'mint', tone: 'white', glow: [.0, .95] }]
const stiltBodies = () => [[7, 5, 5, 5, 14, 3], [4, 2, 2, 3, 7, 1]].map(([sides, legs, cu, cv, round, few], far) => bodyOf([
  { shape: turned([[0, .62], [.05, .60], [.12, .50], [.34, .30], [.46, .10], [.44, -.02], [.24, -.12], [0, -.14]]).sides(round).steps(far ? 4 : 9), dye: 3 }, { shape: tube([[0, .5, 0], [.02, 1.3, -.02], [.05, 2.2, -.10]], u => .035 - .022 * u).sides(4).steps(6), limb: 7, dye: 3 }, ...far ? [] : [[1.45, .22], [1.75, .16], [2.0, .10]].map(([y, w]) => ({ shape: tube([[-w, y, -.03], [w, y + .02, -.03]], .010).sides(3).steps(1), limb: 7, dye: 3 })), { shape: orb({ size: .11, detail: 0 }), at: [.05, 2.17, -.10], limb: 7, dye: 0 },
  ...[0, 1, 2, 3, 4, 5].flatMap(k => [{ shape: stick(.075, .055, legs, 2), limb: 1, hip: [k, 0, 0], dye: 3 }, { shape: tube([[0, 0, 0], [0, .03, 0], [0, .06, 0], [0, .5, 0], [0, .97, 0], [0, 1, 0]], u => .058 + .05 * Math.exp(-(((u - .0) / .06) ** 2)) - .026 * u + .06 * soft(.95, 1, u)).sides(legs).steps(far ? 2 : 9), limb: 2, hip: [k, 0, 0], dye: 3 }]), ...cloth(cu, cv),
  ...[0, 1, 2, 3, 4, 5].flatMap(k => Array.from({ length: few }, (_, i) => { const u = (i + .5 + .3 * Math.sin(5 * k + 3 * i)) / few, long = .7 + 1.1 * fract(k * .37 + i * .61); return [{ shape: { triangles: LINE, along: ([, y]) => y }, limb: 4, hip: [k, u, long], dye: 3 }, { shape: { triangles: DROP(1), along: () => 0 }, limb: 4, hip: [k, u, long], dye: 0 }] }).flat()),
  { shape: stick(.014, .014, 3, 2), limb: 5, dye: 3 }, { shape: turned([[0, .44], [.07, .42], [.16, .30], [.22, .28], [.20, .24], [.12, .22]]).sides(round).steps(far ? 3 : 6), limb: 6, dye: 3 }, { shape: turned([[0, -.62], [.14, -.56], [.34, -.24], [.36, .04], [.20, .24], [0, .28]]).sides(round).steps(far ? 3 : 7), limb: 6, dye: 0 },
], [...GLOWS, { tint: '#1f6f80', shade: '#0b2f3a', fade: '#2f93a6', marks: 'veil', tone: 'strokes', glow: [.02, .34] }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }]))
export const stilts = (ways, how = {}) => keeper('stilts', stage => [stiltsOn(stage, ways, how)], how.world)
// #endregion

// ---------------------------------------------------------------- carriers

// #region carriers
// A bed on eight legs. Everything that needs no light grows on it, because it goes where it is damp. In front it has two feelers, with which it knocks on the ground like somebody who does not see. Under the bed hang threads with beads, and whoever lets it pass over him stands in the middle of them.
export function carriersOn(stage, ways, { seed = 1, high = () => 0, each = 1, sizes = [1, .8, 1.15] } = {}) {
  const rng = random('carriers ' + seed), table = tableOf(ways, high), who = ways.flatMap((_, k) => Array.from({ length: each }, (_, j) => walker(rng, k, table.longs[k], { size: sizes[(k + j) % sizes.length], speed: rng(.42, .55), rests: [rng(40, 70), rng(12, 20)] }))), many = Math.max(1, who.length), rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'carriers', bodies: carrierBodies(), many, motion: CARRIERS, rows: 2, ways: table.rows, uniforms: { longs_: table.longs } })
  return { t, who, tend(_, now) {
    let any = false, close = false; const { lights, dark } = now; who.forEach((w, i) => {
      goes(w, table, now, 5); if (w.far > 200) return; any = true; if (w.far < 30) close = true; rows[0].set([w.k, w.s, w.size, w.luck], 4 * i); rows[1].set([w.open, w.go, w.dip, w.base], 4 * i)
      const b = w.open * dim(dark, w.x, w.z, w.luck), s = Math.sin(w.turn), c = Math.cos(w.turn); if (w.far < 60 && b > .05) { lights.push([w.x + 1.8 * s * w.size, w.base + 3.9 * w.size, w.z + 1.8 * c * w.size, .8 * b, 'mint'], [w.x - 1.4 * s * w.size, w.base + 1.6 * w.size, w.z - 1.4 * c * w.size, .55 * b, 'petal']) }
      const tap = Math.floor(now.t * 1.5 / Math.PI + w.luck); if (tap !== w.tap && tap % 3 === 0 && w.far < 45 && w.go > .3) now.says.push(['knock', w.x + 6.5 * s * w.size, w.base + .2, w.z + 6.5 * c * w.size]); w.tap = tap; if (w.far < 26 && !now.heard.carriers) now.heard.carriers = [w.x, w.base + .3, w.z, w.go]
    }); if (!any) return { on: false }; t.put(rows, i => who[i].far > 200 ? -1 : who[i].far < 30 ? 0 : 1); return { near: close }
  } }
}
const CARRIERS = GAIT + `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowA.z;b.pose=rowB.x;float s=rowA.y;vec3 p=road(rowA.x,s);vec2 f=course(rowA.x,s);b.at=vec3(p.x,rowB.w+b.size*(2.55-.55*rowB.z+.05*sin(s*7.)*rowB.y+.03*sin(time*.8)),p.y);face(b,vec3(f.x,.015*sin(s*3.5)*rowB.y,f.y),vec3(.02*sin(s*3.5+1.)*rowB.y,1.,0.));b.glow=mix(.12,1.,b.pose)*(.88+.12*sin(time*.6+rowA.w*30.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<3.5){                                             // hip: x and z of the leg, and its phase
    vec3 h=outside_(vec3(hip.x*.86,-.12,hip.y),b),f=footAt(rowA.x,rowA.y,vec2(hip.x*1.42,hip.y*1.04)*b.size,hip.z,vec4(1.5*b.size,.76,.42*b.size,rowB.y)),t=vec3(0.,.16*b.size,0.),g=f+t,k=knee_(h,g,b.x*sign(hip.x)+vec3(0.,.85,0.)+b.z*.15*sign(hip.y),1.55*b.size,1.95*b.size);
    if(limb<1.5)bone(p,n,h,k,b.size);else if(limb<2.5)bone(p,n,k,g,b.size);else p=g+vec3(p.x,p.y-.16,p.z)*b.size;p=inside_(p,b);if(limb<2.5)n=faces_(n,b);}
  else if(limb<4.5){float y=max(0.,p.y-hip.y);p.x+=y*y*.10*sin(time*1.1+hip.x*4.+hip.z*2.+rowA.y*2.);p.z+=y*y*.10*cos(time*.9+hip.x*3.)-.03*y*rowB.y;p.y=hip.y+(p.y-hip.y)*mix(.55,1.,b.pose);}                      // what grows on it. When it is afraid, it ducks
  else if(limb<5.5){float u=clamp(hip.y-p.y,0.,3.);p.x+=.09*u*sin(time*1.2+hip.x*5.+hip.z*3.-u*1.5);p.z+=.09*u*cos(time*.95+hip.x*4.-u*1.3)-.10*u*u*rowB.y*.3;}                                                      // what hangs below it
  else{float side=hip.x,q=time*1.5+side*1.57,down=.5+.5*sin(q);vec3 a=vec3(.8*side,.05,4.2),d=vec3((1.15+.55*sin(q*.53))*side,-2.35+.75*down+.25*rowB.z,7.1),c=vec3(1.1*side,1.35,5.7);along_(p,n,a,c,d,1.);}
}`
const garden = (n, seed) => {          // three kinds of plants, as few triangles as possible, on the bed
  const rng = random('garden ' + seed), out = [], spot = () => [rng(-1.45, 1.45), rng(-3.7, 3.7)]
  for (let i = 0; i < n; i++) { const [x, z] = spot(), kind = rng() < .55 ? 0 : rng() < .6 ? 1 : 2, y = .28, high = kind === 0 ? rng(.5, 1.25) : kind === 1 ? rng(.5, 1.1) : rng(.25, .5), hue = kind === 0 ? 0 : kind === 1 ? (rng() < .5 ? 1 : 2) : 0, t = [], b = []
    if (kind === 0) for (let k = 0; k < 6; k++) { const a = TAU * k / 6 + rng(-.4, .4), s = Math.sin(a), c = Math.cos(a), w = .05, r = high * rng(.45, .7); t.push([[x - c * w, y, z + s * w], [x + c * w, y, z - s * w], [x + s * r * .55, y + high * .8, z + c * r * .55]]); b.push([[x + s * r * .40 - c * w, y + high * .62, z + c * r * .40 + s * w], [x + s * r * .40 + c * w, y + high * .62, z + c * r * .40 - s * w], [x + s * r, y + high * rng(.82, 1), z + c * r]]) }          // a fern whose tips glow
    if (kind === 1) { const r = rng(.12, .24); t.push([[x - .02, y, z], [x + .02, y, z], [x, y + high, z]]); for (let k = 0; k < 6; k++) { const a = TAU * k / 6, e = TAU * (k + 1) / 6; b.push([[x, y + high - .05, z], [x + r * Math.sin(a), y + high + .10, z + r * Math.cos(a)], [x + r * Math.sin(e), y + high + .10, z + r * Math.cos(e)]]) } }          // a dish on a stalk
    if (kind === 2) for (let k = 0; k < 4; k++) { const a = TAU * k / 4 + rng(), e = a + 1.9, r = high * .7; b.push([[x + r * Math.sin(a), y, z + r * Math.cos(a)], [x + r * Math.sin(e), y, z + r * Math.cos(e)], [x, y + high * .7, z]]) }          // a cushion
    const hip = [x, y, z]; if (t.length) out.push({ shape: { triangles: t, along: ([, h]) => hold((h - y) / high) }, limb: 4, hip, dye: 4 }); out.push({ shape: { triangles: b, along: ([, h]) => 1 - hold((h - y) / high) }, limb: 4, hip, dye: hue }) }
  return out
}
const curtain = (n, seed) => { const rng = random('curtain ' + seed), out = []; for (let i = 0; i < n; i++) { const rim = i < n * .6, x = rim ? (i % 2 ? 1 : -1) * rng(1.45, 1.68) : rng(-1.2, 1.2), z = rng(-3.9, 3.9), long = rng(.5, 1.55), y = -.22, hip = [x, y, z]; out.push({ shape: { triangles: [[[x - .010, y, z], [x + .010, y, z], [x, y - long, z]]], along: () => 0 }, limb: 5, hip, dye: 4 }, { shape: { triangles: Array.from({ length: 1 + Math.floor(long * 2.4) }, (_, k) => { const h = y - long + .24 * k * long; return [[[x - .03, h, z], [x, h + .045, z], [x + .03, h, z]], [[x - .03, h, z], [x + .03, h, z], [x, h - .045, z]]] }).flat(), along: () => 0 }, limb: 5, hip, dye: rng() < .7 ? 0 : 1 }) } return out }
const slab = (() => { const B = [[1.55, -.30], [1.72, -.14], [1.74, .10], [1.60, .26], [1.20, .30]], L = 4.2; return (sides = 3) => loft((u, v) => { const a = v * TAU, z = L * Math.cos(Math.PI * (1 - u)), e = Math.sqrt(Math.max(0, 1 - (z / L) ** 8)), c = Math.cos(a), s = Math.sin(a), p = (q, m) => Math.sign(q) * Math.abs(q) ** m; return [1.72 * p(s, .35) * (.25 + .75 * e), .0 + .27 * p(c, .55) * (.4 + .6 * e), z] }, 6 + 4 * sides, 8 + 4 * sides) })()
const EIGHT = [-3.2, -1.05, 1.05, 3.2].flatMap((z, i) => [[1.65, z, fract(.25 * i + .0)], [-1.65, z, fract(.25 * i + .5)]])
const carrierBodies = () => [[6, 7, 46, 44, 3], [3, 2, 16, 14, 1]].map(([sides, rings, plants, hung, fine], far) => bodyOf([
  { shape: slab(fine), dye: 3 }, { shape: { triangles: [[-1.45, .235, -3.8, 1.45, .235, -3.8, 1.45, .235, 3.8], [-1.45, .235, -3.8, 1.45, .235, 3.8, -1.45, .235, 3.8]].map(q => [q.slice(0, 3), q.slice(3, 6), q.slice(6, 9)]), along: () => .5 }, dye: 4 },
  ...EIGHT.flatMap(hip => [{ shape: tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => .17 - .05 * u).ridges(far ? 0 : 5, .12).sides(sides + 2).steps(far ? 1 : 3), limb: 1, hip, dye: 5 }, { shape: tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => .135 - .045 * u + .03 * Math.exp(-((u / .08) ** 2))).ridges(far ? 0 : 5, .12).sides(sides + 2).steps(far ? 1 : 5), limb: 2, hip, dye: 5 }, ...far ? [] : [{ shape: turned([[0, .24], [.10, .22], [.15, .14], [.30, .05], [.33, 0], [0, 0]]).sides(10).steps(5), limb: 3, hip, dye: 5 }]]),
  ...garden(plants, 3), ...curtain(hung, 5), ...[1, -1].map(s => ({ shape: stick(.045, .014, far ? 3 : 5, far ? 4 : 10), limb: 6, hip: [s, 0, 0], dye: 5 })), ...[-2.4, -1.2, 0, 1.2, 2.4].map(z => ({ shape: { triangles: [[[-.16, -.275, z - .05], [.16, -.275, z - .05], [.16, -.275, z + .05]], [[-.16, -.275, z - .05], [.16, -.275, z + .05], [-.16, -.275, z + .05]]], along: () => 0 }, dye: 0 })),
], [{ tint: 'mint', shade: 'mint', fade: 'mint', tone: 'white', glow: [.0, .9] }, { tint: PINK, shade: PINK, fade: PINK, tone: 'white', glow: [.0, .85] }, { tint: 'flower', shade: 'flower', fade: 'petal', tone: 'white', glow: [.0, .85] }, { tint: 'stone', shade: 'ink', fade: 'foam', marks: 'stone', tone: 'strokes' }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }, { tint: 'slate', shade: 'ink', fade: 'stone', marks: 'bark', tone: 'strokes' }]))
export const carriers = (ways, how = {}) => keeper('carriers', stage => [carriersOn(stage, ways, how)], how.world)
// #endregion

// ---------------------------------------------------------------- grazers, and the hunter

// #region grazers
// The herd of the Quiet Floor. Each is a cage of slats on six short legs, and what it has eaten shines out between them. In front it has a comb as wide as itself. Where it has been, the grass is dark. When a lamp comes, or a noise, all of them close, sit down, and are one more dead machine in the row.
// The way of the herd and what it thinks of a visitor come from herd.js, and the hunter from stalker.js. floor: the world, or the few things of it that they ask for.
export function grazersOn(stage, floor, { seed = 1, many = 26, hunted = true, near = () => [] } = {}) {
  const herd = grassbacks(floor, { many, seed }), hunter = hunted ? stalker(floor, herd, { near, seed, wind: 1.2 }) : null, rows = [herd.rowA, herd.rowB, new Float32Array(4 * many)], own = herd.herd.map(m => ({ open: 1, wait: 0, full: .35 + .65 * m.luck, luck: m.luck })), t = new Throng(stage, { name: 'grazers', bodies: grazerBodies(), many, motion: GRAZERS, rows: 3, luck: herd.luck }), seen = { x: 0, z: 0, speed: 0, still: 0, far: (x, z) => Math.hypot(x - seen.x, z - seen.z) }
  const h = hunter && new Throng(stage, { name: 'hunters', bodies: hunterBodies(), many: 1, motion: STALKER, rows: 3, casts: false }), hides = { t: h, tend(_, now) {
    const { guest, dark, t: time, dt, fresh } = now, says = hides.says; Object.assign(seen, { x: guest.x, z: guest.z, speed: guest.speed, still: guest.still }); const r = hides.rows; if (!r || dim(dark, r.rowA[0], r.rowA[1]) < .4) return { on: false }
    // Two red points, if it looks at one. In the light of a lamp it is simply not there any more: it lies flat, and nobody has seen how.
    const d = seen.far(r.rowA[0], r.rowA[1]), lit = dark.lamp.on ? handLight(dark.lamp, r.rowA[0], guest.y - 1, r.rowA[1]) : 0; hides.red = fresh ? 0 : towards(hides.red ?? 0, d < 46 && guest.still > 1 && fract(time / 11) < .55 || d < 16 ? 1 : 0, dt, 3); r.rowC[2] = hides.red * (fract(time / 4.3) < .04 ? 0 : 1); if (lit > .05) r.rowA[3] = Math.min(r.rowA[3], .02); if (d > 170) return { on: false }; h.put([r.rowA, r.rowB, r.rowC], () => d < 26 ? 0 : 1); return {}
  } }
  return [{ t, herd, own, hunter, tend(_, now) {
    const { t: time, dt, fresh, guest, dark, eye, lights, heard, hour } = now, [mx, , mz] = herd.middle(time), far = Math.hypot(mx - eye[0], mz - eye[2]); const clock = hour > 18 && hour < 23.5 ? 23 : 12; herd.evening.step(time, clock); if (hunter) { const r = hunter.tend({ t: time, dt, fresh, guest: seen, hour: clock }); hides.rows = r; hides.says = r.herd }
    if (far > 190) return { on: false }; herd.tend({ t: time, guest: [guest.x, guest.y, guest.z], hunter: hides.says ?? null }); let best = null, close = false
    herd.herd.forEach((m, i) => { const o = own[i], d = Math.hypot(m.x - guest.x, m.z - guest.z), lit = dark.lamp.on ? handLight(dark.lamp, m.x, guest.y - .8, m.z) : 0; if (lit > .06 || dim(dark, m.x, m.z, o.luck) < .5 || dark.noise > .4 && d < 30 * dark.noise) o.wait = 3 + 6 * o.luck; else o.wait = Math.max(0, o.wait - dt); const wants = o.wait > 0 ? 0 : 1; o.open = fresh ? wants : towards(o.open, wants, dt, wants ? .7 : 7); o.full = hold(o.full + dt * (m.neck < .3 && m.up > .6 ? .004 : -.0012), .3, 1); rows[2].set([o.open, o.full, 0, 0], 4 * i); if (d < 26) close = true; if (d < 22 && (!best || d < best.d)) best = { d, m, o } })
    const eat = herd.herd.filter((m, i) => own[i].open > .5 && m.up > .6 && Math.hypot(m.x - eye[0], m.z - eye[2]) < 60); if (eat.length) heard.grazers = [mx, high_(floor, mx, mz) + .4, mz, hold(eat.length / 9)]; if (hides.rows) heard.hunter = soft(30, 9, seen.far(hides.rows.rowA[0], hides.rows.rowA[1])); if (best && best.o.open > .1) lights.push([best.m.x, high_(floor, best.m.x, best.m.z) + .7, best.m.z, .55 * best.o.open * best.o.full, 'mint']); t.put(rows, i => { const d = Math.hypot(herd.herd[i].x - eye[0], herd.herd[i].z - eye[2]); return d < 17 ? 0 : d < 150 ? 1 : -1 }); return { near: close }
  } }, ...h ? [hides] : []]
}
const high_ = (floor, x, z) => floor.tables.height.at(x, z)
// rowA: x, z, which way, how far it stands up. rowB: phase, how much it walks, which way the head turns, how high it is. rowC: how far the slats are open, and how full it is.
const GRAZERS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float up_=clamp(rowA.w,0.,1.)*rowC.x,dead=clamp(-rowA.w,0.,1.);b.size=luck.z;b.show=1.-step(.999,max(0.,-rowA.w-1.));vec2 f=vec2(sin(rowA.z),cos(rowA.z));float g=land(rowA.xy),slope=(land(rowA.xy+f*.6)-land(rowA.xy-f*.6))/1.2;b.pose=up_;b.at=vec3(rowA.x,g+b.size*(mix(-.26,.0,up_)+.018*sin(rowB.x*12.566)*rowB.y),rowA.y);face(b,vec3(f.x,slope,f.y),mix(vec3(.03*sin(rowB.x*6.283)*rowB.y,1.,0.),vec3(f.y,.2,-f.x),dead));b.glow=rowC.x*rowC.y*(.85+.15*sin(time*1.1+luck.x*40.))*(1.-dead);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<6.5){float i=limb-1.,q=fract(rowB.x*1.5+mod(i,2.)*.5+floor(i*.5)*.17),s=q<.6?.5-q/.6:-.5+smoothstep(0.,1.,(q-.6)/.4),lift=q<.6?0.:sin(3.1416*(q-.6)/.4),side=sign(hip.x);vec3 foot=vec3(hip.x*1.55,.0,hip.z+s*.36*rowB.y),w=b.at+b.size*(b.x*foot.x+b.z*foot.z);foot.y=(land(w.xz)-b.at.y)/b.size+.02+.12*lift*rowB.y;vec3 k=mix(hip,foot,.5)+vec3(side*.20,.16,0.);along_(p,n,hip,k,foot,1.);}
  else if(limb<7.5){                                        // the comb: it goes over the ground from side to side, and up when somebody listens
    float up_=rowB.w,a=.34*sin(time*1.05+luck.x*30.)*(1.-up_)*b.pose+.8*rowB.z*up_;vec3 neck=vec3(0.,.55,.62);turned(p,n,neck,vec3(1.,0.,0.),mix(.10,-.62,up_)*b.pose);turned(p,n,neck,vec3(0.,1.,0.),a);}
  else if(limb<8.5){float close_=1.-rowC.x;p.z+=hip.z*close_*.0;p.xy=vec2(p.x*mix(1.,1.03,close_),p.y);turned(p,n,vec3(0.,hip.y,hip.z),vec3(1.,0.,0.),1.05*close_);}                                              // the slats lie down over the light
  else{float k=.30+.70*rowC.y;p=vec3(p.x,.62+(p.y-.62)*k,p.z)*vec3(k,1.,1.)*1.;p.y+=.02*sin(time*1.1+luck.x*40.);}
}`
const slats = (n, thin) => Array.from({ length: n }, (_, i) => { const z = -.62 + 1.24 * i / (n - 1), e = 1 - .22 * (2 * i / (n - 1) - 1) ** 4, w = .43 * e, h = .55 * e, rim = [[-w, .36], [-w * 1.04, .36 + .55 * h], [-w * .80, .36 + .93 * h], [0, .36 + 1.08 * h], [w * .80, .36 + .93 * h], [w * 1.04, .36 + .55 * h], [w, .36]], half = thin ? .05 : .058, out = []; for (let k = 0; k < rim.length - 1; k++) { const [a, b] = rim[k], [c, d] = rim[k + 1]; out.push([[a, b, z - half], [c, d, z - half], [c, d, z + half]], [[a, b, z - half], [c, d, z + half], [a, b, z + half]]) } return { shape: { triangles: out, along: ([x]) => Math.abs(x) }, limb: 8, hip: [0, .62, z], dye: 1 } })
const grazerBodies = () => [[7, 9, 5, 4, 9], [5, 5, 3, 1, 4]].map(([ribs, round, sides, steps, teeth], far) => bodyOf([
  { shape: loft((u, v) => { const a = v * TAU, q = Math.sin(Math.PI * hold(u, .02, .98)) ** .45; return [.33 * q * Math.sin(a), .62 + .22 * q * Math.cos(a), .60 * Math.cos(Math.PI * (1 - u))] }, far ? 4 : 8, round), limb: 9, dye: 0 }, ...slats(ribs, far), { shape: loft((u, v) => { const a = v * TAU, p = (q, m) => Math.sign(q) * Math.abs(q) ** m, e = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 6)); return [.40 * p(Math.sin(a), .5) * e, .36 + .07 * p(Math.cos(a), .5), .74 * (2 * u - 1)] }, far ? 3 : 8, far ? 6 : 12), dye: 2 },
  ...[[.30, .33, .50], [-.30, .33, .50], [.32, .33, 0], [-.32, .33, 0], [.30, .33, -.50], [-.30, .33, -.50]].map((hip, i) => ({ shape: stick(.045, .024, sides, 2 + steps), limb: 1 + i, hip, dye: 2 })),
  { shape: tube([[0, .55, .62], [0, .60, .82], [0, .42, 1.02]], u => .075 - .02 * u).sides(sides).steps(2 + steps), limb: 7, dye: 2 }, { shape: tube([[-.52, .22, .98], [0, .36, 1.06], [.52, .22, .98]], .045).sides(sides).steps(3 + steps), limb: 7, dye: 1 }, ...Array.from({ length: teeth }, (_, i) => { const x = -.48 + .96 * i / (teeth - 1), y = .36 - .14 * (x / .52) ** 2; return { shape: [[[x - .022, y, 1.0], [x + .022, y, 1.0], [x, .02, 1.06]]], limb: 7, dye: 2 } }),
  ...[[.40, .33, 1.075, .045], [-.42, .32, 1.07, .032], [-.30, .355, 1.085, .024]].map(([x, y, z, r]) => ({ shape: { triangles: [[[x - r, y, z], [x, y - .8 * r, z], [x + r, y, z]], [[x - r, y, z], [x + r, y, z], [x, y + .8 * r, z]]], along: () => 0 }, limb: 7, dye: 3 })),
], [{ tint: 'mint', shade: 'mint', fade: 'mint', tone: 'dots', glow: [0, .8] }, { tint: 'stone', shade: 'ink', fade: 'foam', marks: 'metal', tone: 'strokes' }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }, { tint: 'mint', shade: 'mint', fade: 'mint', tone: 'white', glow: [0, .9] }]))
// The hunter: the body of stalker.js without anything that grows on it. It gives off black: whatever glows gets no line and no mist, so what remains is a hole in the picture.
const only = (b, keeps) => { const index = []; for (let i = 0; i < b.index.length; i += 3) if (keeps(b.dye[b.index[i]], b.limb[4 * b.index[i] + 3])) index.push(b.index[i], b.index[i + 1], b.index[i + 2]); return { ...b, index, triangles: index.length / 3 } }
const hunterBodies = () => { const hole = { tint: '#000000', shade: '#000000', fade: '#000000', tone: 'white', glow: .5 }, paints = [hole, hole, hole, { tint: 'red', shade: 'red', fade: 'red', tone: 'white', glow: [0, 1] }]; return stalkerBodies().slice(0, 2).map(b => ({ ...only(b, (dye, limb) => dye !== 1 && limb !== 7 && limb !== 8), paints })) }
export const grazers = (floor, how = {}) => keeper('grazers', stage => grazersOn(stage, floor, how), how.world ?? floor)
// #endregion

// ---------------------------------------------------------------- ears and watchers

// #region ears
// Small dishes on bent stalks, on walls and pillars. They look about, each on its own. When something makes a noise, all of them turn there. walls: [{ at, out, size }], at: the foot of the stalk, out: away from the wall.
export function earsOn(stage, walls, { seed = 1 } = {}) {
  const rng = random('ears ' + seed), many = Math.max(1, walls.length), rows = [0, 1].map(() => new Float32Array(4 * many)), who = walls.map(({ at: [x, y, z], out: [dx, , dz], size = 1 }) => ({ x, y, z, out: Math.atan2(dx, dz), size: size * rng(.22, .42) * (rng() < .08 ? 1.9 : 1), luck: rng(), yaw: 0, pitch: 0, heard: 0 })), t = new Throng(stage, { name: 'ears', bodies: [earBody(12, 4, 7), earBody(6, 2, 3)], many, motion: EARS, rows: 2, casts: false })
  return { t, who, tend(_, { t: time, dt, fresh, guest, dark, eye }) {
    let any = false; who.forEach((w, i) => {
      const q = dark.heeds, dx = (q ? q[0] : guest.x) - w.x, dy = (q ? q[1] : guest.y - .8) - w.y, dz = (q ? q[2] : guest.z) - w.z, d = Math.hypot(guest.x - w.x, guest.y - w.y, guest.z - w.z); w.far = d; if (d > 75) return; any = true; const loud = q ? .7 : dark.noise * soft(46, 12, d); w.heard = fresh ? 0 : loud > .1 ? Math.max(w.heard, hold(loud * 1.6)) : Math.max(0, w.heard - dt * .16)
      const asks = w.heard > .08, idle = 1.0 * Math.sin(.21 * time + 9 * w.luck) * Math.sin(.083 * time + 5 * w.luck), yaw = asks ? hold(short(Math.atan2(dx, dz) - w.out), -1.35, 1.35) : idle, pitch = asks ? hold(Math.atan2(dy, Math.hypot(dx, dz)), -1.1, 1.1) : .3 * Math.sin(.17 * time + 7 * w.luck), rate = asks ? 5 + 5 * w.luck : 1.2; w.yaw = fresh ? yaw : towards(w.yaw, yaw, dt, rate); w.pitch = fresh ? pitch : towards(w.pitch, pitch, dt, rate)
      rows[0].set([w.x, w.y, w.z, w.size], 4 * i); rows[1].set([w.out, w.yaw, w.pitch, (.18 + .82 * w.heard) * dim(dark, w.x, w.z, w.luck)], 4 * i)
    }); if (!any) return { on: false }; t.put(rows, i => who[i].far > 75 ? -1 : who[i].far < 14 ? 0 : 1); return {}
  } }
}
const EARS = `
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),rowA.w,rowB.w,1.,0.,0.,0.);face(b,vec3(sin(rowB.x),0.,cos(rowB.x)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowB.z);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.y);p+=vec3(0.,.35,1.05);}`
// A dish: a shallow bowl with a fold on one side, so that it is an ear after all, and in the middle a small light on three wires.
const dishOf = (sides, steps) => ({ shape: loft((u, v) => { const a = v * TAU, r = u * (1 + .16 * Math.cos(a) - .10 * Math.cos(2 * a + .6)), fold = .20 * soft(.7, 1, u) * soft(.35, .9, Math.sin(a + .5)); return [r * Math.sin(a) * (1 - fold), r * Math.cos(a) * 1.12 + .06, .42 * u * u - .30 * fold * u] }, steps, sides), limb: 1, dye: 0 })
const earBody = (sides, steps, long) => bodyOf([dishOf(sides, steps), { shape: orb({ size: .20, detail: 0 }), at: [0, 0, .34], limb: 1, dye: 1 }, ...[0, 1, 2].map(k => { const a = k * TAU / 3; return { shape: tube([[.62 * Math.sin(a), .62 * Math.cos(a) + .06, .17], [0, .10, .44]], .02).sides(3).steps(1), limb: 1, dye: 2 } }), { shape: tube([[0, -.35, 0], [0, -.42, .45], [.03, -.10, .85], [0, .33, 1.02]], u => .13 - .05 * u).sides(5).steps(long), dye: 2 }, { shape: turned([[.26, 0], [.24, .06], [.12, .12], [0, .13]]).sides(sides > 8 ? 8 : 5).steps(3), at: [0, -.35, 0], tilt: 90, dye: 2 }], [{ tint: 'stone', shade: 'ink', fade: 'foam', marks: 'skin', tone: 'strokes' }, { tint: 'mint', shade: 'mint', fade: 'mint', tone: 'white', glow: [0, .9] }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }])
export const ears = (walls, how = {}) => keeper('ears', stage => [earsOn(stage, walls, how)], how.world)
// #endregion

// #region watchers
// A tube with one red light, high up on a wall. It looks after the visitor, as long as he looks elsewhere. As soon as he looks at it, it turns away, and seems to have looked at something else all the time.
export function watchersOn(stage, walls, { seed = 1 } = {}) {
  const rng = random('watchers ' + seed), many = Math.max(1, walls.length), rows = [0, 1].map(() => new Float32Array(4 * many)), who = walls.map(({ at: [x, y, z], out: [dx, , dz], size = 1 }) => ({ x, y, z, out: Math.atan2(dx, dz), size: size * rng(.42, .62), luck: rng(), yaw: 0, pitch: 0, shy: 0, away: rng() < .5 ? 1 : -1 })), t = new Throng(stage, { name: 'watchers', bodies: [watcherBody(10), watcherBody(5)], many, motion: WATCHERS, rows: 2, casts: false })
  return { t, who, tend(_, { t: time, dt, fresh, guest, dark, lights }) {
    let any = false; who.forEach((w, i) => {
      const dx = guest.x - w.x, dy = guest.y - w.y, dz = guest.z - w.z, d = Math.hypot(dx, dy, dz); w.far = d; if (d > 190) return; any = true; const seen = guest.ahead(w.x, w.y, w.z) > .955; w.shy = fresh ? 0 : seen ? Math.min(3.2, w.shy + 6 * dt) : Math.max(0, w.shy - dt)
      const to = short(Math.atan2(dx, dz) - w.out), shy = w.shy > .5, yaw = shy ? hold(to + 1.9 * w.away, -1.9, 1.9) : hold(to, -1.45, 1.45), pitch = shy ? -.5 : hold(Math.atan2(dy, Math.hypot(dx, dz)), -1.2, .8), rate = shy ? 9 : 1.6; w.yaw = fresh ? yaw : towards(w.yaw, yaw, dt, rate); w.pitch = fresh ? pitch : towards(w.pitch, pitch, dt, rate)
      const on = dim(dark, w.x, w.z, w.luck) * (fract(time / 7 + w.luck) < .03 ? .1 : 1); rows[0].set([w.x, w.y, w.z, w.size], 4 * i); rows[1].set([w.out, w.yaw, w.pitch, on], 4 * i); if (d < 18 && !shy) lights.push([w.x + .5 * Math.sin(w.out), w.y, w.z + .5 * Math.cos(w.out), .28 * on, 'red'])
    }); if (!any) return { on: false }; t.put(rows, i => who[i].far > 190 ? -1 : who[i].far < 24 ? 0 : 1); return {}
  } }
}
const WATCHERS = `
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),rowA.w,rowB.w,1.,0.,0.,0.);face(b,vec3(sin(rowB.x),0.,cos(rowB.x)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowB.z);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.y);p+=vec3(0.,0.,1.1);}`
const watcherBody = sides => bodyOf([{ shape: turned([[0, -.42], [.18, -.40], [.24, -.30], [.24, .26], [.30, .34], [.31, .52], [.25, .52], [.22, .36], [0, .35]]).sides(sides).steps(sides > 6 ? 9 : 5), tilt: 90, limb: 1, dye: 0 }, { shape: turned([[0, .06], [.12, .045], [.20, 0]]).sides(sides).steps(2), tilt: 90, at: [0, 0, .37], limb: 1, dye: 1 }, { shape: [[[-.10, .24, .30], [.10, .24, .30], [.16, .30, .80]], [[-.10, .24, .30], [.16, .30, .80], [-.16, .30, .80]]], limb: 1, dye: 0 }, { shape: tube([[0, -.3, 0], [0, -.35, .5], [0, -.18, 1.0]], .075).sides(4).steps(5), dye: 2 }, { shape: turned([[.22, 0], [.20, .07], [0, .08]]).sides(5).steps(2), at: [0, -.3, 0], tilt: 90, dye: 2 }], [{ tint: 'stone', shade: 'ink', fade: 'foam', marks: 'metal', tone: 'strokes' }, { tint: 'red', shade: 'red', fade: 'red', tone: 'white', glow: [0, 1] }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }])
export const watchers = (walls, how = {}) => keeper('watchers', stage => [watchersOn(stage, walls, how)], how.world)
// #endregion

// ---------------------------------------------------------------- the sleeper

// #region sleeper
// Somebody lies on his side, and is twenty-two meters long. One sees his back, the back of his head, an ear, and a hand that lies open behind him. Cables go in along his spine and up into the dark. He breathes once in nine seconds, like the whole building, and with every breath a slow wave of color goes over his skin, from the head to the feet. His ear is a dish. It turns when somebody makes a noise.
// Whoever stands still in his open hand for a while notices that the fingers have come nearer.
// at: the middle of his bed, [x, y, z]. turn: where his head lies, in radians. 0: it points towards +z, and his back towards +x. flip: his back towards -x. rim: if his bed is a basin, how far away and how high its rim is: his hand hangs out of the bed and lies on the floor there.
export function sleeperOn(stage, { at = [0, 0, 0], turn = 0, size = 1, cables = 24, flip = false, rim = [0, 0] } = {}) {
  const rows = [0, 1].map(() => new Float32Array(4)), t = new Throng(stage, { name: 'sleepers', bodies: [sleeperBody(1, rim), sleeperBody(0, rim)], many: 1, motion: SLEEPER, rows: 2, uniforms: { up_: [cables, flip ? -1 : 1] } }), s = { ear: 0, hand: 0, awake: 0, breath: 0 }, [x, y, z] = at, back = (dx, dz) => { const c = Math.cos(turn), n = Math.sin(turn); return [(dx * c - dz * n) / size * (flip ? -1 : 1), (dx * n + dz * c) / size] }
  return { t, state: s, tend(_, { t: time, dt, fresh, guest, dark, lights, heard }) {
    const [u, v] = back(guest.x - x, guest.z - z), far = Math.hypot(u, v); if (far > 170) return { on: false }; const loud = dark.noise * soft(40, 10, far * size), held = Math.hypot(u - HAND[0] - rim[0], v - HAND[2]) < 2.2 && guest.still > 4 ? 1 : 0; s.awake = fresh ? 0 : towards(s.awake, loud > .15 ? 1 : 0, dt, loud > .15 ? 2.5 : .12); s.hand = fresh ? 0 : towards(s.hand, held, dt, held ? .16 : .4)
    const q = dark.heeds, [eu, ev] = q ? back(q[0] - x, q[2] - z) : [u, v]; s.ear = fresh ? 0 : towards(s.ear, s.awake > .2 || q ? hold(short(Math.atan2(eu - EAR[0], ev - EAR[2]) - 1.2), -1, 1) : .12 * Math.sin(.2 * time), dt, 2); s.breath = fract(time / HEART.every); heard.sleeper = [x, y + 2.5, z, 1 - .97 * soft(.35, .7, s.awake)]; const night = dim(dark, x, z); rows[0].set([x, y, z, turn]); rows[1].set([s.ear, s.hand, s.awake, night]); t.put(rows, () => far * size < 30 ? 0 : 1)
    if (far * size < 70) for (const [k, q] of [[0, 9], [1, 2.5], [2, -5]]) { const b = Math.exp(-(((s.breath - .16 - .22 * k) / .13) ** 2)), c = Math.cos(turn), n = Math.sin(turn); const m = flip ? -4.6 : 4.6; lights.push([x + size * (m * c + q * n), y + 3.2, z + size * (-m * n + q * c), (.25 + 1.1 * b) * night, ['petal', 'flower', VIOLET][k]]) } return { near: far * size < 45 }
  } }
}
const HAND = [7.0, .55, 1.6], EAR = [.12, 3.62, 8.6]
// The outline of somebody who lies on his side: how high he is at a place, and how far he reaches to the front and to the back. s: from the crown of the head (11) to the feet (-11).
const mix3 = (list, s) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] > s) i++; const [a, b] = [list[i], list[i + 1]], u = hold((a[0] - s) / (a[0] - b[0])), v = u * u * (3 - 2 * u); return a.slice(1).map((p, k) => p + (b[k + 1] - p) * v) }
const BODY = [[7.4, 1.9, .9, .9, 1.3], [6.4, 3.3, 1.7, 1.5, 1.9], [5.0, 5.35, 2.5, 2.2, 2.7], [3.6, 5.3, 2.7, 2.5, 2.8], [1.4, 4.4, 2.5, 2.4, 2.3], [-.6, 4.0, 2.4, 2.5, 2.1], [-2.6, 5.2, 2.5, 3.2, 2.6], [-4.0, 5.3, 2.4, 4.4, 2.7], [-6.0, 4.2, 1.9, 4.9, 2.2], [-8.6, 2.9, 1.4, 3.6, 1.5], [-10.4, 2.1, 1.3, 2.3, 1.1], [-11.2, .9, .8, 1.2, .5]]          // s, top, to the back, to the front, how high the widest place is
const hide = grow => (u, v) => { const s = lerp(7.4, -11.2, u), in_ = soft(-1.2, -3, s), [top, back, front, mid] = mix3(BODY, s).map((v, i) => v * (1 - [.10, .24, .24, .16][i] * in_)), a = v * TAU, x = Math.sin(a), y = Math.cos(a), e = soft(0, .03, u) * soft(1, .985, u), w = (x > 0 ? back : front) + grow, p = Math.sign(x) * Math.abs(x) ** .85; return [w * p * (.2 + .8 * e), y > 0 ? mid + (top + grow - mid) * y ** .9 * e : mid - (mid + .1) * Math.abs(y) ** .6 * e, s] }
const BLANKET = (u, v) => { const s = lerp(-1.3, -11.9, u), [top, back, front, mid] = mix3(BODY, Math.max(-11.1, s)), a = (v - .5) * Math.PI * 1.02, x = Math.sin(a), y = Math.cos(a), hem = soft(.80, 1, Math.abs(2 * v - 1)), fold = .13 * Math.sin(17 * v + 5 * Math.sin(3 * u)) * (.3 + u) + .16 * Math.sin(9 * u + 8 * v) * u; return [((x > 0 ? back : front) + .22 + fold + .9 * hem) * Math.sign(x) * Math.abs(x) ** .9, Math.max(.04, y > 0 ? mid * soft(0, .5, y) + (top + .20 + fold - mid) * y ** .9 : 0), s + .35 * Math.sin(6 * v + 1) * (1 - u)] }
const SPINE = Array.from({ length: 13 }, (_, i) => { const s = lerp(6.2, -1.2, i / 12), [top, back, , mid] = mix3(BODY, s), a = .98; return [back * Math.sin(a) ** .85 + .02, mid + (top - mid) * Math.cos(a) ** .9, s] })
// His hair is cables. It falls over the back of his head and lies on the floor, as somebody's hair does who has turned over many times.
const hair = (many, steps) => { const rng = random('hair'), out = []; for (let i = 0; i < many; i++) { const u = rng(), a = lerp(.12, 2.35, u), z0 = lerp(10.6, 7.7, rng()), r = 1.72 * Math.sqrt(Math.max(.05, 1 - ((z0 - 8.95) / 2.2) ** 2)), x0 = -.25 + 1.08 * r * Math.sin(a), y0 = 1.78 + r * Math.cos(a), far = rng(1.2, 4.6), away = rng(-.25, .75) + (z0 - 9) * .35, w = rng(.018, .045), b = rng(-.8, .8), pts = [[x0 * .95, y0, z0], [x0 + .16, y0 * .80, z0 + .1 * away], [x0 + .34, y0 * .42 + .06, z0 + .35 * away], [x0 + .62 + .10 * far, .10 + .12 * rng(), z0 + .7 * away], [x0 + .8 + .38 * far, .05 + .06 * rng(), z0 + 1.2 * away + .5 * b], [x0 + .8 + .7 * far, .05 + .05 * rng(), z0 + 1.7 * away - .35 * b], [x0 + .8 + far, .04, z0 + 2.3 * away + .8 * b]]; out.push({ shape: tube(pts, q => w * (1 - .45 * q)).sides(3).steps(steps), limb: 1, dye: rng() < .12 ? 5 : 3 }) } return out }
const FINGERS = [[.55, 1.55, 1.05, .205], [.62, .98, 1.22, .22], [.62, .38, 1.16, .215], [.52, -.18, .92, .185]]
const sleeperBody = (fine, [ox, oy]) => bodyOf([
  { shape: loft(hide(0), fine ? 40 : 16, fine ? 28 : 12), limb: 1, dye: 0 }, { shape: loft(BLANKET, fine ? 28 : 10, fine ? 40 : 16, { closed: false }), limb: 2, dye: 2 },
  { shape: loft((u, v) => { const a = v * TAU, q = Math.sin(Math.PI * hold(u, .005, .995)), z = Math.cos(Math.PI * u); const back = Math.max(0, Math.sin(a)); return [-.30 + (1.62 + .22 * back) * q * Math.sin(a) * (1 + .14 * z), 1.78 + 1.70 * q * Math.cos(a) * (1 + .05 * z), 8.9 + 2.05 * z - .20 * q * Math.cos(a) + .25 * back * q] }, fine ? 26 : 10, fine ? 28 : 12), limb: 1, dye: 0 }, { shape: tube([[-.1, 1.75, 8.0], [.1, 2.05, 7.0], [.1, 2.5, 5.6]], u => .98 + .72 * u * u).sides(fine ? 20 : 9).steps(6), limb: 1, dye: 0 },
  // The arm that lies on top goes back over his side, and the hand lies on the floor behind him, open.
  { shape: tube([[.4, 4.75, 5.0], [1.9, 4.95, 3.7], [3.4 + .2 * ox, 3.9 + .35 * oy, 2.2], [4.5 + .5 * ox, 2.3 + .75 * oy, 1.4], [5.7 + .85 * ox, .95 + oy, 1.2], [6.5 + ox, .62 + oy, 1.35]], u => 1.02 - .30 * soft(0, .45, u) + .10 * Math.exp(-(((u - .55) / .1) ** 2)) - .32 * soft(.6, .95, u)).sides(fine ? 18 : 8).steps(fine ? 26 : 8), limb: 1, dye: 0 },
  { shape: loft((u, v) => { const a = v * TAU, q = Math.sin(Math.PI * hold(u, .01, .99)) ** .6; return [ox + 6.2 + 1.75 * u, oy + .42 + .30 * q * Math.cos(a) - .16 * Math.max(0, Math.cos(a)) * q, 1.45 + (.62 + .32 * u) * q * Math.sin(a)] }, fine ? 12 : 5, fine ? 16 : 8), limb: 1, dye: 0 }, ...FINGERS.map(([dx, z, long, r], i) => ({ shape: tube([[ox + 7.75 - .2 * Math.abs(i - 1.3), oy + .40, z + .72 * .3 + .25], [ox + 7.75 + .55 * long, oy + .46, z + .5], [ox + 7.8 + 1.0 * long, oy + .72, z + .52], [ox + 7.7 + 1.28 * long, oy + 1.12, z + .52]], u => r * (1 - .28 * u + .10 * Math.exp(-(((u - .36) / .07) ** 2)) + .08 * Math.exp(-(((u - .70) / .06) ** 2)))).sides(fine ? 9 : 5).steps(fine ? 14 : 4), limb: 5, hip: [ox + 7.8, oy + .42, z + .5], dye: 0 })), { shape: tube([[ox + 6.7, oy + .45, .75], [ox + 7.2, oy + .62, .10], [ox + 7.75, oy + .95, -.10], [ox + 8.1, oy + 1.30, .05]], u => .27 * (1 - .32 * u)).sides(fine ? 9 : 5).steps(fine ? 12 : 4), limb: 5, hip: [ox + 6.8, oy + .45, .7], dye: 0 },
  // The spine: a socket for every cable, and the cables go up to where nobody has ever looked.
  ...SPINE.flatMap(([x, y, s], i) => [{ shape: turned([[.30, 0], [.32, .07], [.24, .15], [.17, .17], [.15, .32], [0, .33]]).sides(fine ? 10 : 5).steps(fine ? 6 : 3), at: [x - .05, y - .05, s], turn: 90, tilt: 52, limb: 1, dye: 3 }, { shape: tube([[0, 0, 0], [0, .02, 0], [0, .08, 0], [0, .3, 0], [0, .65, 0], [0, 1, 0]], .062).sides(fine ? 5 : 3).steps(fine ? 16 : 7), limb: 3, hip: [x + .20, y + .16, s], dye: 3 }, ...fine ? [0, 1].map(k => ({ shape: { triangles: [[[-1, 0, 0], [0, 1.6, 0], [1, 0, 0]], [[1, 0, 0], [0, -1.6, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1.6, 0], [0, 0, 1]], [[0, 0, 1], [0, -1.6, 0], [0, 0, -1]]], along: () => 0 }, limb: 4 + .1 * k, hip: [x + .20, y + .16, s], dye: 4 })) : []]),
  ...hair(fine ? 96 : 26, fine ? 9 : 4), { shape: tube([[.02, 2.9, 8.6], [.12, 3.35, 8.6], [.13, 3.7, 8.6]], u => .50 - .28 * u).sides(fine ? 8 : 4).steps(4), limb: 1, dye: 3 },
  { ...dishOf(fine ? 22 : 9, fine ? 7 : 3), size: .92, limb: 6, dye: 1 }, { shape: orb({ size: .20, detail: 1 }), at: [0, 0, .30], limb: 6, dye: 4 },
], [{ tint: 'slate', shade: 'ink', fade: 'petal', marks: 'skin', grain: 2.4, tone: 'dots', glow: [0, .9] }, { tint: 'stone', shade: 'ink', fade: 'petal', marks: 'skin', grain: 1.6, tone: 'strokes', glow: [0, .5] }, { tint: 'stone', shade: 'ink', fade: 'foam', marks: 'skin', grain: 2.2, tone: 'strokes' }, { tint: 'slate', shade: 'ink', fade: 'stone', marks: 'metal', tone: 'black' }, { tint: 'petal', shade: 'petal', fade: 'petal', tone: 'white', glow: .9 }, { tint: 'flower', shade: 'flower', fade: 'petal', tone: 'white', glow: [.12, .8] }])
// rowA: the middle of the bed, and where the head lies. rowB: where the ear points, how far the hand has closed, how much he has heard, and how dark it is. Here the glow belongs to every corner, not to the whole body, so bend writes it.
const SLEEPER = `
uniform vec2 up_;
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);face(b,vec3(sin(rowA.w),0.,cos(rowA.w)),vec3(0.,1.,0.));b.x*=up_.y;b.beat=fract(time/${HEART.every.toFixed(1)});b.pose=.5-.5*cos(b.beat*6.2832);return b;}
vec3 rises(vec3 p,Body b){float s=p.z,k=exp(-pow((s-3.2)/3.4,2.));p.y*=1.+.045*k*b.pose;p.x+=.10*k*b.pose*step(.5,p.x);p.y+=.03*sin(time*.35+s)*step(1.,p.y);return p;}
// The wave: it begins at the head when he has breathed in, and two weaker ones follow it.
float wave_(vec3 p,Body b){float q=(11.-p.z)/22.+.05*sin(p.y*1.7+p.x*.9),a=0.;for(int i=0;i<3;i++){float d=q-(b.beat*1.5-.18-float(i)*.34);a+=exp(-d*d*(150.-40.*float(i)))*(1.-.30*float(i));}float v=.55+.45*sin(p.y*3.1+p.z*2.3+sin(p.x*2.7)*1.7);return a*v*rowB.w;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,inout Body b){
  if(limb<1.5){float w=wave_(p,b);p=rises(p,b);b.glow=w;b.fresh=clamp(w*1.3,0.,1.);}
  else if(limb<2.5)p=rises(p,b);
  else if(limb<3.5){vec3 a=rises(hip,b);float u=p.y;vec3 c=vec3(.9*sin(hip.z*.9)*u+1.6*u*(1.-u)*(1.+.3*sin(time*.23+hip.z)),0.,.7*cos(hip.z*1.3)*u);c.y=u*up_.x-1.1*sin(3.1416*min(1.,u*3.))*(1.-u);p=a+c+vec3(p.x,0.,p.z);}
  else if(limb<4.9){float k=floor((limb-4.)*10.+.5),u=fract(-b.beat+.5*k+.09*hip.z);u=pow(1.-u,1.6);vec3 a=rises(hip,b);vec3 c=vec3(.9*sin(hip.z*.9)*u+1.6*u*(1.-u)*(1.+.3*sin(time*.23+hip.z)),0.,.7*cos(hip.z*1.3)*u);c.y=u*up_.x-1.1*sin(3.1416*min(1.,u*3.))*(1.-u);p=a+c+p*.10*rowB.w;b.glow=1.;}
  else if(limb<5.5){float a=clamp((distance(p,hip)-.1)/1.4,0.,1.);turned(p,n,hip,vec3(0.,0.,1.),(.55*rowB.y+.03*sin(time*.7))*a);float w=wave_(p,b);b.glow=w;b.fresh=clamp(w*1.3,0.,1.);}
  else{turned(p,n,vec3(0.),vec3(1.,0.,0.),-.55);turned(p,n,vec3(0.),vec3(0.,1.,0.),1.1+rowB.x);p+=rises(vec3(${EAR.map(v => v.toFixed(2)).join(',')}),b);b.glow=.15+.85*rowB.z;b.fresh=.2*rowB.z;}
}`
export const sleeper = (how = {}) => keeper('sleeper', stage => [sleeperOn(stage, how)], how.world)
// #endregion

// ---------------------------------------------------------------- what swims in the dust

// #region dustback
// A back of plates, thirty meters long. It comes out of the iron dust, goes on for a while, and sinks again, and where it goes below the dust, a low hill goes with it. In the seams between the plates it glows: violet, as everything here in which nobody knows which half is in charge.
// Whoever makes a noise is told so: it goes down at once, and stays below until it is quiet. way: a closed way through the dust, [[x, z], …]. Where it is stands in world.now.dustback = { at: [x, z], up: 0 to 1, turn }, for the spikes that lean after it.
export function dustbackOn(stage, way, { seed = 1, high = () => 0, size = 1, arches = 3, speed = 2.1, plates = 17 } = {}) {
  const table = tableOf([way], high), long = table.longs[0], gap = 1.62 * size, rows = [0, 1].map(() => new Float32Array(4 * plates)), t = new Throng(stage, { name: 'dustbacks', bodies: dustBodies(), many: plates, motion: DUSTBACK, rows: 2 }), it = { s: 0, down: 0, wait: 0, forms: new Int8Array(plates) }, wide = i => i === 0 ? .74 : i === 1 ? .9 : i > plates - 6 ? 1 - .13 * (i - plates + 6) : 1
  // How high its middle is above the dust, s meters along the way.
  const rises = s => { const c = fract(s / long * arches); return lerp(-3.3, 1.15, soft(.02, .26, c) * soft(.66, .40, c) * (1 - it.down)) * size }
  return { t, it, tend(_, { t: time, dt, fresh, guest, dark, heard, lights, world }) {
    if (!fresh) it.s += speed * dt; else it.s = speed * time; let any = false, close = false, best = [-9, 0, 0, 0]; const [hx, , hz] = table.at(0, it.s - 12 * gap), far = Math.hypot(hx - guest.x, hz - guest.z), night = dim(dark, hx, hz); if (dark.noise > .42 && far < 30 + 30 * dark.noise || night < .5) it.wait = 14; else it.wait = Math.max(0, it.wait - dt); it.down = fresh ? 0 : towards(it.down, it.wait > 0 ? 1 : 0, dt, it.wait > 0 ? 1.5 : .3)
    for (let i = 0; i < plates; i++) {
      const s = it.s - i * gap, [x, g, z, turn] = table.at(0, s), up = rises(s), pitch = Math.atan2(rises(s + .5 * gap) + table.at(0, s + .5 * gap)[1] - rises(s - .5 * gap) - table.at(0, s - .5 * gap)[1], gap), d = Math.hypot(x - guest.x, z - guest.z), k = size * wide(i), top = up + 1.9 * k; if (top > best[0]) best = [top, x, z, turn]; it.forms[i] = d > 210 || top < -1.5 * size ? -1 : top < .12 ? 2 : d < 44 ? 0 : 1; if (it.forms[i] < 0) continue; any = true; if (d < 44) close = true
      if (it.forms[i] === 2) { rows[0].set([x, g, z, k], 4 * i); rows[1].set([turn, 0, i, soft(-1.5, .1, top / size)], 4 * i) } else { rows[0].set([x, g + up, z, k], 4 * i); rows[1].set([turn, pitch, i, night * (.75 + .25 * Math.sin(.8 * time - .5 * i))], 4 * i); if (i % 5 === 2 && d < 60) lights.push([x, g + up + 2.2 * k, z, .8 * night, VIOLET]) }
    }
    if (world?.now) world.now.dustback = { at: [best[1], best[2]], up: hold(best[0] / (3 * size)), turn: best[3] }; if (!any) return { on: false }; heard.dustback = [best[1], .5, best[2], .25 + .75 * hold(best[0] / (3 * size))]; t.put(rows, i => it.forms[i]); return { near: close }
  } }
}
// rowA: where the plate is, and its size. rowB: which way, how steep, its number, and how strongly the seams glow, or how high the hill is.
const DUSTBACK = `
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),rowA.w,rowB.w,1.,0.,0.,0.);face(b,vec3(sin(rowB.x)*cos(rowB.y),sin(rowB.y),cos(rowB.x)*cos(rowB.y)),vec3(.06*sin(time*.9-rowB.z*.6),1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float s=limb<1.5?1.:-1.,q=time*1.7-rowB.z*.62+(s>0.?0.:1.57);turned(p,n,vec3(1.62*s,-.35,0.),vec3(0.,1.,0.),.62*sin(q)*s);turned(p,n,vec3(1.62*s,-.35,0.),vec3(0.,0.,1.),(.30*cos(q)-.35)*s);}
  else if(limb<3.5){if(rowB.z>.5)p=vec3(0.);}
  else{p.y=p.y*rowB.w*1.15-.05+.03*sin(time*2.3+p.x*3.+p.z*2.);}
}`
const plate_ = (rings, sides) => loft((u, v) => { const a = (v - .5) * Math.PI * 1.36, z = lerp(-1.18, 1.05, u), r = 1.86 - .26 * u + .05 * Math.sin(u * 9), crest = .20 * Math.exp(-((a / .16) ** 2)) * (1 - .4 * u), rib = .04 * Math.exp(-(((Math.abs(a) - .95) / .07) ** 2)); return [(r + crest + rib) * Math.sin(a), (r + crest + rib) * Math.cos(a), z - .16 * Math.cos(2 * a) * (1 - u)] }, rings, sides, { closed: false })
const dustBodies = () => [...[[6, 22, 14], [2, 8, 7]].map(([rings, sides, round], far) => bodyOf([
  { shape: plate_(rings, sides), dye: 0 }, { shape: turned([[1.50, -1.0], [1.50, 1.2]]).sides(round).steps(1), tilt: 90, dye: 2 }, { shape: turned([[1.60, -.05], [1.66, 0], [1.60, .05]]).sides(round).steps(2), tilt: 90, at: [0, 0, 1.10], dye: 1 }, ...far ? [] : Array.from({ length: 9 }, (_, k) => { const a = (k - 4) * .47, r = 1.90 + .2 * Math.exp(-((a / .16) ** 2)); return { shape: orb({ size: .13, detail: 0 }), at: [r * Math.sin(a), r * Math.cos(a) - .06, -.92 - .14 * Math.cos(2 * a)], dye: 2 } }),
  ...[1, -1].map((s, i) => ({ shape: loft((u, v) => { const a = v * TAU, w = .34 * Math.sin(Math.PI * (.12 + .8 * u)); return [s * (1.55 + 1.75 * u), -.35 - .5 * u * u + .05 * Math.cos(a), w * Math.sin(a) - .5 * u * u] }, far ? 2 : 5, far ? 4 : 6), limb: 1 + i, dye: 0 })),
  { shape: loft((u, v) => { const a = v * TAU, q = Math.sqrt(Math.max(0, 1 - u ** 2.4)); return [1.72 * q * Math.sin(a), 1.60 * q * Math.cos(a) * (Math.cos(a) > 0 ? 1 : .7) - .35 * u, 1.0 + 1.9 * u] }, far ? 3 : 7, round), limb: 3, dye: 0 }, ...[-1, 0, 1].map(k => ({ shape: { triangles: [[[.48 * k - .15, .30, 2.42], [.48 * k + .15, .30, 2.42], [.48 * k + .10, .56, 2.26]], [[.48 * k - .15, .30, 2.42], [.48 * k + .10, .56, 2.26], [.48 * k - .10, .56, 2.26]]], along: () => 0 }, limb: 3, dye: 1 })),
], DUSTPAINTS)), bodyOf([{ shape: loft((u, v) => { const a = v * TAU, r = 2.9 * u; return [r * Math.sin(a), Math.cos(Math.PI / 2 * u) ** 1.4 + .10 * Math.sin(5 * a + 3 * u) * u * (1 - u), .85 * r * Math.cos(a)] }, 5, 14), limb: 5, dye: 3 }], DUSTPAINTS)]
const DUSTPAINTS = [{ tint: 'stone', shade: 'ink', fade: 'foam', marks: 'metal', tone: 'strokes' }, { tint: VIOLET, shade: VIOLET, fade: VIOLET, tone: 'white', glow: [0, .95] }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }, { tint: 'slate', shade: 'ink', fade: 'stone', marks: 'land', tone: 'strokes' }]
export const dustback = (way, how = {}) => keeper('dustback', stage => [dustbackOn(stage, way, how)], how.world)
// #endregion

// ---------------------------------------------------------------- the Ear

// #region great
// The same dish as on the walls and on the head of the one who sleeps, but as large as a house. It stands in the open and turns, slowly, towards whoever has made a noise. When it has found him, its light goes on. Then it listens for a while. at: [x, y, z] of its foot.
export function greatEarOn(stage, { at: [x, y, z] = [0, 0, 0], turn = 0, size = 1 } = {}) {
  const rows = [0, 1].map(() => new Float32Array(4)), t = new Throng(stage, { name: 'greatears', bodies: [greatBody(1), greatBody(0)], many: 1, motion: GREATEAR, rows: 2 }), s = { yaw: turn, pitch: .5, v: 0, goal: turn, high: .5, asks: 0, light: 0, next: 0 }
  return { t, state: s, tend(_, { t: time, dt, fresh, guest, dark, heard, lights }) {
    const dx = guest.x - x, dz = guest.z - z, d = Math.hypot(dx, dz); if (d > 330) return { on: false }; const night = dim(dark, x, z), loud = dark.heeds ? soft(200, 100, d) : dark.noise * soft(130, 30, d); if (loud > .12) { s.goal = Math.atan2(dx, dz); s.high = hold(Math.atan2(guest.y - y - 10.5 * size, d), -.5, .6); s.asks = 14 } else { s.asks = Math.max(0, s.asks - dt); if (!s.asks && time > s.next) { s.next = time + 21 + 13 * fract(time * .37); s.goal = s.yaw + 1.7 * Math.sin(time * 1.3); s.high = .15 + .5 * fract(time * .19) } }
    const off = short(s.goal - s.yaw), most = s.asks ? .34 : .12, want = hold(off * .8, -most, most); s.v = fresh ? 0 : towards(s.v, want, dt, .9); s.yaw += s.v * dt; s.pitch = fresh ? s.high : towards(s.pitch, s.high, dt, .5); const found = s.asks > 0 && Math.abs(off) < .10 && d < 150 ? 1 : 0; s.light = fresh ? .2 : towards(s.light, found ? 1 : .22, dt, found ? 3 : .35)
    rows[0].set([x, y, z, turn]); rows[1].set([s.yaw - turn, s.pitch, s.light * night, size]); t.put(rows, () => d < 60 ? 0 : 1); heard.ear = [x, y + 10 * size, z, hold(Math.abs(s.v) * 4)]; if (d < 90) lights.push([x + 5 * size * Math.sin(s.yaw), y + 11 * size, z + 5 * size * Math.cos(s.yaw), 1.6 * s.light * night, 'mint']); return { near: d < 60 }
  } }
}
const GREATEAR = `
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),rowB.w,rowB.z,1.,0.,0.,0.);face(b,vec3(sin(rowA.w),0.,cos(rowA.w)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){if(limb<1.5){turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowB.y);p+=vec3(0.,0.,1.6);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.x);p.y+=10.6;}else if(limb<2.5)turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.x);}`
const beam = (a, b, r, sides = 4) => ({ shape: tube([a, b], r).sides(sides).steps(1), dye: 2 })
const greatBody = fine => { const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (k, y) => { const w = lerp(3.1, 1.25, y / 8.2); return [L[k % 4][0] * w, y, L[k % 4][1] * w] }, floors = fine ? [0, 1.9, 3.7, 5.3, 6.8, 8.2] : [0, 4.1, 8.2]; return bodyOf([
  { ...dishOf(fine ? 40 : 14, fine ? 9 : 3), size: 6.6, limb: 1, dye: 0 }, ...fine ? Array.from({ length: 12 }, (_, k) => { const a = TAU * k / 12; return { shape: tube([[1.1 * Math.sin(a), 1.1 * Math.cos(a), -.25], [4 * Math.sin(a), 4 * Math.cos(a) * 1.1 + .3, .85], [6.3 * Math.sin(a), 6.3 * Math.cos(a) * 1.12 + .4, 2.35]], .10).sides(4).steps(4), limb: 1, dye: 2 } }) : [], { shape: orb({ size: 1.25, detail: fine ? 2 : 1 }), at: [0, -.35, 3.1], limb: 1, dye: 1 }, ...[0, 1, 2].map(k => { const a = k * TAU / 3 + .5; return { shape: tube([[4.3 * Math.sin(a), 4.3 * Math.cos(a) + .3, 1.15], [0, .25, 3.6]], .09).sides(4).steps(1), limb: 1, dye: 2 } }), { shape: tube([[0, 0, -.2], [0, 0, 3.4]], u => .5 - .32 * u).sides(fine ? 10 : 5).steps(3), limb: 1, dye: 2 }, { shape: turned([[0, -1.5], [.9, -1.35], [1.25, -.7], [1.1, 0], [.7, .3]]).sides(fine ? 14 : 7).steps(6), tilt: 90, limb: 1, dye: 0 },
  { shape: tube([[-1.5, 8.6, 0], [-1.65, 9.6, .8], [-1.3, 10.6, 1.6]], .30).sides(fine ? 7 : 4).steps(4), limb: 2, dye: 0 }, { shape: tube([[1.5, 8.6, 0], [1.65, 9.6, .8], [1.3, 10.6, 1.6]], .30).sides(fine ? 7 : 4).steps(4), limb: 2, dye: 0 }, { shape: turned([[0, 8.2], [1.9, 8.2], [1.95, 8.35], [1.95, 8.65], [1.6, 8.8], [0, 8.85]]).sides(fine ? 24 : 9).steps(6), limb: 2, dye: 0 },
  ...floors.slice(1).flatMap((y, i) => [0, 1, 2, 3].flatMap(k => [beam(at(k, floors[i]), at(k, y), .17), beam(at(k, y), at(k + 1, y), .10), beam(at(k, floors[i]), at(k + 1, y), .07, 3), ...fine ? [beam(at(k + 1, floors[i]), at(k, y), .07, 3)] : []])), ...[0, 1, 2, 3].map(k => ({ shape: turned([[0, 0], [1.05, 0], [1.05, .55], [.8, .7], [0, .72]]).sides(4).steps(4), at: [L[k][0] * 3.1, 0, L[k][1] * 3.1], turn: 45, dye: 0 })), ...fine ? [[2.3, .4], [-1.9, 2.1]].map(([a, b]) => ({ shape: tube([[a * .3, 8.3, b * .3], [a * .7, 5.2, b], [a * 1.3, 1.2, b * 1.6], [a * 2.6, .08, b * 2.4], [a * 4.4, .06, b * 2.9]], .13).sides(6).steps(18), dye: 2 })) : [],
], [{ tint: 'stone', shade: 'ink', fade: 'foam', marks: 'metal', tone: 'strokes' }, { tint: 'mint', shade: 'mint', fade: 'mint', tone: 'white', glow: [.05, .95] }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }]) }
export const greatEar = (how = {}) => keeper('greatear', stage => [greatEarOn(stage, how)], how.world)
// #endregion
