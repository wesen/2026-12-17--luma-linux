// What flies and swims in the dark, and gives light: moths that eat it, sump-lights with trailing cables, slips, which are ribbons that fly in flocks, fish of light below the black water, and sparks around warm pipes.
// Each kind is one crowd in one or two orders (throng.js). Nearly everything follows from the time, so it costs the processor nothing. All of them go dark when the great lamp comes, and those who are near fear the lamp of the visitor, except the moths.
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { tube, turned } from './shapes.js'
import { glares, keeper, PINK } from './tenants.js'
import { handLight } from './dark.js'
import * as T from '../vendor/three.module.min.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
const even = (many, name) => { const rng = random(name), out = new Float32Array(4 * many); for (let i = 0; i < many; i++) out.set([rng(), rng(), rng(), (i + rng()) / many], 4 * i); return out }, left = t => t.map(([x, y, z]) => [-x, y, z])
// A closed way through points of any width, as a row of n + 1 points for the card.
const smooth = (way, n = 256) => { const at = (i, k) => way[((i % way.length) + way.length) % way.length][k] ?? 0; return Array.from({ length: n + 1 }, (_, q) => { const s = q / n * way.length, i = Math.floor(s), t = s - i, u = t * t, v = u * t; return [0, 1, 2, 3].map(k => .5 * (2 * at(i, k) + (at(i + 1, k) - at(i - 1, k)) * t + (2 * at(i - 1, k) - 5 * at(i, k) + 4 * at(i + 1, k) - at(i + 2, k)) * u + (3 * at(i, k) - at(i - 1, k) - 3 * at(i + 1, k) + at(i + 2, k)) * v)) }) }
// How bright may anybody be here now? Nobody shines against the great lamp, and a line of darkness runs ahead of it (awake, in dark.js).
const nights = (dark, x, z, luck) => 1 - .92 * soft(.1, .7, 1 - dark.awake(x, z, luck))
const B0 = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'

// #region moths
// Moths eat light. When the lamp of the visitor has been on for twenty seconds, one comes to it, later a second one, and a third, and each of them is gone again for a while. They stay at the edge of the light, to the left, to the right, or above, so that whatever he looks at is free. Where a lamp of the building burns, they go to that one. In its light their wings are white, and before it they are black.
// Around every lamp of the building there are some that have settled. All of them are there for whoever stands before it, nearer than NEAR. From farther away one sees so few that there are never more than three in a picture. Shortly before the great lamp comes, all of them rise.
// lamps: [[x, y, z], …], the lamps of the building. tend also writes lamp.dim: how much of the visitor's light they eat, from 0 to 1.
const NEAR = 5, FEW = 3
export function mothsOn(stage, lamps = [], { many = FEW, each = 5, seed = 1 } = {}) {
  const rng = random('moths ' + seed), all = many + lamps.length * each, rows = [0, 1].map(() => new Float32Array(4 * all)), t = new Throng(stage, { name: 'moths', bodies: MOTH, many: all, motion: MOTHS, rows: 2, casts: false })
  // side: where around the beam one keeps to, as an angle: 0 is to the right, a quarter of a turn above. off: how far from its middle, in radians. The beam ends at .64.
  const own = Array.from({ length: many }, (_, i) => ({ joins: 20 + 13 * i + rng(0, 6), side: [2.9, .35, 1.9][i % 3] + rng(-.2, .2), off: rng(.40, .47), x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, here: 0, luck: rng(), a: rng(TAU), far: rng(1.7, 3), pace: rng(.8, 1.3) * (rng() < .5 ? -1 : 1), size: .034 + .03 * rng() ** 2 })), still = lamps.flatMap((l, k) => Array.from({ length: each }, (_, n) => ({ k, n, here: 0, a: rng(TAU), r: rng(.12, .8) ** 1.3 + .05, pace: rng(.6, 2.6) * (rng() < .5 ? -1 : 1), y: rng(-.4, .3), sits: rng() < .35, size: .028 + .05 * rng() ** 2, luck: rng() }))), byLamp = lamps.map((_, k) => still.filter(m => m.k === k))
  let lit = 0, asked = -9, before = false
  return { t, own, still, tend(_, { t: time, dt, fresh, dark, eye, hour, guest }) {
    const { lamp } = dark, on = glares(lamp) && dark.flare < .1; lit = on ? lit + dt : Math.max(0, lit - 3 * dt); let n = 0, any = false; const [ax, ay, az] = eye, [bx, by, bz] = lamp.to, l = Math.hypot(bx, bz) || 1, rx = -bz / l, rz = bx / l, ux = -by * rz, uy = bx * rz - bz * rx, uz = by * rx          // to the right of the beam, and above it
    own.forEach((m, i) => {
      const comes = on && !before && lit > m.joins && fract((lit - m.joins) / 47 + .1 * m.luck) < .62; if (!comes && m.here <= 0) { m.shown = false; return } if (m.here <= 0) { const a = m.a + time, r = 9 + 5 * m.luck; m.x = ax + r * Math.sin(a); m.z = az + r * Math.cos(a); m.y = ay + 1 + 3 * m.luck; m.vx = m.vy = m.vz = 0 } m.here = comes ? Math.min(1, m.here + dt * .8) : m.here - dt * (.18 + .2 * m.luck)
      // It stays on its side of the beam, on a bow of its own that is never the same. When the light goes out it flies on for a while, up and away.
      const p = m.side + .55 * Math.sin(m.pace * time + 9 * m.luck) + .2 * Math.sin(2.7 * time + 20 * m.luck), off = m.off + .06 * Math.sin(1.7 * m.pace * time + 5 * m.luck), f = m.far * (1 + .22 * Math.sin(.7 * time + 5 * m.luck)), c = f * Math.cos(off), h = f * Math.sin(off) * Math.cos(p), v_ = f * Math.sin(off) * Math.sin(p) + .05 * Math.sin(9 * time + 30 * m.luck), gx = comes ? ax + bx * c + rx * h + ux * v_ : m.x + 6 * Math.sin(m.a), gy = comes ? ay + by * c + uy * v_ : m.y + 3, gz = comes ? az + bz * c + rz * h + uz * v_ : m.z + 6 * Math.cos(m.a)
      const k = comes ? 26 : 5, w = comes ? 5.5 : 2.4; if (!fresh) { m.vx += ((gx - m.x) * k - m.vx * w) * dt; m.vy += ((gy - m.y) * k - m.vy * w) * dt; m.vz += ((gz - m.z) * k - m.vz * w) * dt; const v = Math.hypot(m.vx, m.vy, m.vz), most = 9; if (v > most) { m.vx *= most / v; m.vy *= most / v; m.vz *= most / v } m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt } if (m.here > .5) n++
      m.shown = any = true; rows[0].set([m.x, m.y, m.z, m.size * hold(m.here * 3)], 4 * i); rows[1].set([Math.atan2(m.vx, m.vz), hold(m.vy * .25, -1, 1), 11 + 7 * m.luck, 0], 4 * i)
    }); lamp.dim = towards(lamp.dim ?? 0, .4 * hold(n / FEW), dt, .8)
    // Which of those at the lamps of the building does one see? Asked twice in a second: the nearest lamps first.
    if (fresh || Math.abs(time - asked) > .5) { asked = time; before = false; let left = FEW - own.filter(m => m.shown).length; for (const [d, k] of lamps.map(([x, y, z], k) => [Math.hypot(x - eye[0], y - eye[1], z - eye[2]), k]).sort((p, q) => p[0] - q[0])) { const seen = !guest || guest.ahead(...lamps[k]) > .55, most = d < NEAR ? each : d > 45 ? 0 : seen ? Math.min(2, Math.max(0, left)) : 1; if (d < NEAR && seen) before = true; for (const m of byLamp[k]) m.wanted = m.n < most; if (seen) left -= most } }
    const up = soft(9.95, 10.5, hour) * soft(13.7, 13.3, hour); still.forEach((m, j) => { const i = many + j, [x, y, z] = lamps[m.k]; m.here = fresh ? +!!m.wanted : towards(m.here, m.wanted ? 1 : 0, dt, 2.2); m.shown = m.here > .03; if (!m.shown) return; any = true; const rest = m.sits && fract(time / 31 + m.luck) < .6 ? 1 : 0, q = m.a + (rest ? 0 : m.pace * time), r = rest ? .09 : m.r * (1 + .3 * Math.sin(1.7 * time + 9 * m.luck)); rows[0].set([x + r * Math.sin(q), y + (rest ? -.02 : m.y + .3 * Math.sin(1.1 * time + 7 * m.luck)) + up * (6 + 22 * m.luck), z + r * Math.cos(q), m.here * m.size * (1 - up * .3)], 4 * i); rows[1].set([q + Math.PI / 2 * Math.sign(m.pace), 0, rest ? .6 : 13, rest], 4 * i) })
    if (!any) return { on: false }; t.put(rows, i => !(i < many ? own[i] : still[i - many]).shown ? -1 : Math.hypot(rows[0][4 * i] - eye[0], rows[0][4 * i + 1] - eye[1], rows[0][4 * i + 2] - eye[2]) < 7 ? 0 : 1); return {}
  } }
}
// rowA: x, y, z, size. rowB: which way it flies, how steeply, how fast it beats its wings, and whether it sits.
const MOTHS = `
Body live(){${B0}b.at=rowA.xyz;b.size=max(rowA.w,distance(b.at,eye)*perPixel*1.6);b.show=step(.004,rowA.w);b.beat=sin(time*rowB.z+rowA.w*900.);face(b,vec3(sin(rowB.x),rowB.y*.7+.35*b.beat*(1.-rowB.w),cos(rowB.x)),vec3(0.,1.,0.));b.glow=0.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){turned(p,n,vec3(0.),vec3(0.,0.,1.),(limb<1.5?-1.:1.)*(.25+1.05*b.beat));}`
const fan = (y, ...rim) => rim.slice(2).map((p, i) => [[rim[0][0], y, rim[0][1]], [rim[i + 1][0], y, rim[i + 1][1]], [p[0], y, p[1]]])
const FORE = fan(0, [0, .18], [.50, .60], [.98, .70], [.86, .16], [0, -.04]), TIP = fan(0, [.86, .16], [.98, .70], [1.16, .52], [1.10, .28]), HIND = fan(0, [0, 0], [.80, .06], [.84, -.34], [.55, -.74], [.24, -.60], [0, -.22]), EYE = [...fan(.02, [.60, .30], [.72, .40], [.76, .24]), ...fan(-.02, [.60, .30], [.72, .40], [.76, .24])], TRUNK = [[[0, 0, .42], [.08, 0, .1], [0, 0, -.52]], [[0, 0, .42], [0, 0, -.52], [-.08, 0, .1]], [[0, 0, .42], [0, .08, .1], [0, 0, -.52]]]
const both = (shape, dye) => [{ shape, limb: 2, dye }, { shape: shape.map(left), limb: 1, dye }]
const MOTHPAINT = [{ tint: 'sun', shade: 'foam', fade: 'foam', tone: 'white' }, { tint: 'slate', shade: 'ink', fade: 'slate', tone: 'black' }], MOTH = [bodyOf([...both([...FORE, ...HIND], 0), ...both([...TIP, ...EYE], 1), { shape: TRUNK, dye: 1 }], MOTHPAINT), bodyOf(both([...fan(0, [0, .3], [1.05, .66], [.9, -.1]), ...fan(0, [0, .15], [.85, -.1], [.4, -.75])], 0), MOTHPAINT)]
export const moths = (lamps = [], how = {}) => keeper('moths', stage => [mothsOn(stage, lamps, how)], how.world)
// #endregion

// #region sumplights
// They float above still water. Once they were lamps on cables, or the cables were threads: nobody knows which half came first. The bell opens and closes slowly, and beads of light run down the cables, which trail over the water. In the light of a lamp they close and sink. When the warm breath arrives, they rise.
// homes: [[x, y of the water, z, size], …]. breath(x, z, t): how strongly the breath is felt there, from 0 to 1.
const BELLS = ['flower', 'mint', PINK]
export function sumplightsOn(stage, homes, { seed = 1, breath = () => 0 } = {}) {
  const rng = random('sumplights ' + seed), many = homes.length, rows = [0, 1, 2].map(() => new Float32Array(4 * many)), who = homes.map(([x, y, z, size = 1], i) => ({ x, y, z, size: size * rng(.7, 1.25), hue: i % 3, a: rng(TAU), wide: rng(1, 3.2), pace: rng(.035, .07), high: rng(1.7, 4.6), luck: rng(), shut: 0 })), t = new Throng(stage, { name: 'sumplights', bodies: bellBodies(), many, motion: SUMPLIGHTS, rows: 3, casts: false })
  return { t, who, tend(_, { t: time, dt, fresh, dark, eye }) {
    let any = false; who.forEach((w, i) => {
      const q = w.a + w.pace * time, x = w.x + w.wide * Math.sin(q) + .5 * Math.sin(2.3 * q), z = w.z + w.wide * Math.cos(1.31 * q), up = breath(x, z, time), far = Math.hypot(x - eye[0], z - eye[2]); w.far = far; if (far > 210) return; any = true
      const bright = nights(dark, x, z, w.luck), day = 1.0870 * (1 - bright), lit = Math.max(dark.lamp.on ? handLight(dark.lamp, x, w.y + w.high, z) : 0, .3 * day); w.shut = fresh ? lit : towards(w.shut, soft(.05, .3, lit), dt, lit > w.shut ? 6 : .5); const y = w.y + w.high + .25 * Math.sin(.5 * time + w.a) + 5 * up * up - (.8 + .55 * day * w.high) * w.shut
      rows[0].set([x, y, z, w.size], 4 * i); rows[1].set([w.a + .2 * time * w.pace * 9, .12 * Math.sin(.43 * time + w.a) + .18 * up, w.shut, bright * (1 - .85 * w.shut)], 4 * i); rows[2].set([y - w.y, w.luck, w.hue, .5 + 1.1 * up], 4 * i)
    }); if (!any) return { on: false }; t.put(rows, i => who[i].far > 210 ? -1 : who[i].far < 26 ? 0 : 1); return {}
  } }
}
// rowA: x, y, z, size. rowB: turn, lean, how far it is shut, how bright. rowC: how high it is above the water, luck, hue, and how fast it beats.
const SUMPLIGHTS = `
#define WORN(d) (d<.5?rowC.z:d<1.5?rowC.z+3.:d)
Body live(){${B0}b.at=rowA.xyz;b.size=rowA.w;b.beat=sin(time*1.6*rowC.w+rowC.y*40.);b.pose=rowB.z;face(b,vec3(sin(rowB.x),0.,cos(rowB.x)),vec3(rowB.y,1.,.6*rowB.y));b.glow=rowB.w*(.72+.28*sin(time*.9+rowC.y*30.));return b;}
// A point of cable number k, u from the bell (0) to its end (1).
vec3 cable(float k,float u,float r,float size){float a=k*.8976+.4,q=.44*r*(1.+.12*sin(k*5.)),long_=(rowC.x/size+.15)*(.72+.34*fract(k*.618+rowC.y)),s=time*.9+k*1.7+rowC.y*20.;return vec3(sin(a)*q,-.10,cos(a)*q)+vec3(sin(s-u*3.2)*.20*u*1.6,-u*long_,cos(s*.83-u*2.7)*.20*u*1.6)+vec3(sin(a),0.,cos(a))*.44*u*(1.-u);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float r=1.+.10*b.beat-.45*b.pose;
  if(limb<1.5){p.xz*=mix(1.,r,smoothstep(.5,-.15,p.y));p.y*=1.-.12*b.beat+.35*b.pose;}
  else if(hip.x>.5){float u=fract(hip.x*.37+time*.16+limb*.21);p=cable(limb-2.,u,r,b.size)+p*.06*(1.-.5*u);}          // a bead that runs down the cable
  else{float u=p.y;p=cable(limb-2.,u,r,b.size)+vec3(p.x,0.,p.z)*(1.-.55*u);}
}`
const BEAD = [[[-1, 0, 0], [0, 1, 0], [1, 0, 0]], [[1, 0, 0], [0, -1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [0, 0, 1]], [[0, 0, 1], [0, -1, 0], [0, 0, -1]]]
const bellBodies = () => [[18, 9, 7, 9, 2], [9, 5, 4, 5, 1]].map(([sides, rings, cables, steps, beads]) => bodyOf([
  { shape: turned([[.13, .40], [.34, .33], [.52, .18], [.60, -.02], [.57, -.12], [.50, -.06]]).sides(sides).steps(rings), limb: 1, dye: 0 }, { shape: turned([[.02, .30], [.20, .22], [.24, .02], [.12, -.16], [.02, -.22]]).sides(Math.max(6, sides >> 1)).steps(Math.max(3, rings >> 1)), limb: 1, dye: 1 },
  ...Array.from({ length: cables }, (_, k) => ({ shape: tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], .016).sides(3).steps(steps), limb: 2 + k * (7 / cables), dye: 6 })), ...Array.from({ length: cables * beads }, (_, k) => ({ shape: { triangles: BEAD, along: () => 0 }, limb: 2 + (k % cables) * (7 / cables), hip: [1 + k, 0, 0], dye: 1 })),
], [...BELLS.map(tint => ({ tint, fade: tint, shade: tint, tone: 'dots', glow: [.08, .60] })), ...BELLS.map(tint => ({ tint, fade: tint, shade: tint, tone: 'white', glow: [.15, .85] })), { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }]))
export const sumplights = (homes, how = {}) => keeper('sumplights', stage => [sumplightsOn(stage, homes, how)], how.world)
// #endregion

// #region slips
// Ribbons of light. A flock of them flies along a closed way, and each ribbon follows its own head, so it draws the way behind it. They fly around whoever stands there, and where the way goes up over a warm shaft, they ride on it.
// way: points [x, y, z, how wide the flock is there], closed. Between two points the flock takes always the same time, so where they are far from each other it is fast. seconds: how long one round takes. long: how much of the way a ribbon covers.
// spread: over how much of the way the flock is spread out, 1: over all of it. when(t): for a flock that waits for something: at which share of the round its head has to be at this moment.
export function slipsOn(stage, way, { many = 160, seconds = 46, long = .035, wide = .05, spread = 1, when = null, seed = 1 } = {}) {
  let head = 0; const mid = [0, 1, 2].map(k => way.reduce((q, p) => q + p[k], 0) / way.length), reach = Math.max(...way.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2])))
  const t = new Throng(stage, { name: 'slips', bodies: [ribbon(10), ribbon(5)], many, luck: even(many, 'slips' + seed), motion: SLIPS, ways: [smooth(way)], casts: false, uniforms: { flight_: new T.Vector4(1 / seconds, long, wide, 1), flock_: new T.Vector2(0, spread) } })
  return { t, tend(_, { t: time, dt, fresh, dark, eye }) { if (when) { const goal = when(time); head = fresh ? goal : head + dt / seconds + hold(fract(goal - head - dt / seconds + .5) - .5, -.5 * dt / seconds, 8 * dt / seconds) } else head = time / seconds; t.U.flock_.value.x = fract(head) - (when ? spread : 0); const far = Math.hypot(mid[0] - eye[0], mid[1] - eye[1], mid[2] - eye[2]) - reach; const bright = nights(dark, mid[0], mid[2]); t.U.flight_.value.w = bright; return { on: far < 260 && bright > .12, form: far < 40 ? 0 : 1 } } }
}
const SLIPS = `
uniform vec4 flight_;uniform vec2 flock_;
vec3 along(float q,float w,vec3 o,float t){vec4 c=way(0.,fract(q)),d=way(0.,fract(q+.006));vec3 f=normalize(d.xyz-c.xyz+vec3(1e-5)),s=normalize(cross(vec3(0.,1.,0.),f)+vec3(1e-4)),u=cross(f,s);
  float a=t*.5+w*40.,r=.35+.65*fract(w*7.3);vec2 v=vec2(cos(a),sin(a*1.27))*r+.22*vec2(sin(t*1.9+w*90.),cos(t*2.3+w*70.));vec3 p=c.xyz+(s*v.x+u*v.y)*c.w;vec3 e=p-eye;float l=max(.2,length(e));return p+e/l*1.6*exp(-l*l/3.);}
Body live(){${B0}float lump=(luck.w+.03*sin(luck.w*37.))*flock_.y;b.at=along(lump+flock_.x,luck.x,luck.xyz,time);b.glow=flight_.w*(.70+.30*sin(time*2.+luck.y*40.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float lump=(luck.w+.03*sin(luck.w*37.))*flock_.y,u=p.z,lag=u*flight_.y*(.7+.7*luck.y),dt=lag/flight_.x,q=lump+flock_.x-lag;vec3 a=along(q,luck.x,luck.xyz,time-dt),c=along(q+.003,luck.x,luck.xyz,time-dt+.003/flight_.x),f=normalize(c-a+vec3(1e-5)),v=eye-a;float far_=length(v);
  float w=max(flight_.z*(.6+.8*luck.z),far_*perPixel*1.1)*(1.-u)*(.35+.65*smoothstep(0.,.12,u))*(1.+.25*sin(u*18.-time*9.+luck.x*20.))*smoothstep(.1,.5,flight_.w);vec3 s=normalize(cross(f,v)+vec3(1e-5));p=a+s*p.x*w-b.at;n=normalize(v);
}`
const ribbon = steps => bodyOf([{ shape: { triangles: Array.from({ length: steps }, (_, i) => { const a = i / steps, b = (i + 1) / steps; return i < steps - 1 ? [[[-1, 0, a], [1, 0, a], [1, 0, b]], [[-1, 0, a], [1, 0, b], [-1, 0, b]]] : [[[-1, 0, a], [1, 0, a], [0, 0, 1]]] }).flat(), along: ([, , z]) => 1 - z }, limb: 1, dye: 0 }], [{ tint: 'flower', fade: 'petal', shade: 'flower', tone: 'white', glow: [.10, .75] }])
export const slips = (way, how = {}) => keeper('slips', stage => [slipsOn(stage, way, how)], how.world)
// #endregion

// #region fish
// Lights below the black water. Schools go in rows, turn all at once, and are gone. When a light comes close to the water, the lamp of somebody on a pontoon or the one that a stilt lets down, they come to it from up to fourteen meters away, and turn below it as a ring. And one row that is as long as a bus glides along a way of its own: nobody has ever seen to whom it belongs.
// level: how high the water lies. pools: [[x, z, radius], …], where schools live. deep: points [x, z] of the closed way of the long one, or null.
export function fishOn(stage, { level = 0, pools = [], deep = null, each = 34, lights = 44, seconds = 150, seed = 1 } = {}) {
  const long = deep ? lights : 0, many = pools.length * each + long, rng = random('fish ' + seed), spots = Array.from({ length: 16 }, (_, k) => new T.Vector4(...pools[k] ?? [0, 0, 0], rng(TAU))), row = deep ? smooth(deep, 128) : [[0, 0, 0, 0], [1, 0, 0, 0]], round = deep ? row.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - row[i][0], p[1] - row[i][1]), 0) : 1
  const luck = even(many, 'fish' + seed); for (let i = 0; i < many; i++) luck[4 * i + 3] = i < long ? -(i + 1) : i - long; const paint = tint => ({ tint, fade: tint, shade: tint, tone: 'white', glow: [0, .9] }), t = new Throng(stage, { name: 'fish', bodies: [bodyOf([{ shape: { triangles: [[[-1, 0, 0], [0, .8, 0], [1, 0, 0]], [[-1, 0, 0], [1, 0, 0], [0, -.8, 0]]], along: () => 0 }, dye: 0 }], ['flower', 'mint', 'petal'].map(paint))], many, luck, motion: FISH, ways: [row], casts: false, uniforms: { pools_: spots, rings_: spots.map(() => new T.Vector4(0, 0, 1.6, 0)), sea_: new T.Vector4(level, each, 1 / seconds, round), bright_: 1 } })
  t.long = long          // the first ones belong to the long one, for whoever asks where everybody is (foodweb.js)
  return { t, tend(_, { dark, eye, dt, fresh }) { t.U.bright_.value = nights(dark, eye[0], eye[2]); const near = (stage.lentLast ?? []).filter(l => l[1] < level + 3.4 && l[3] > .2 && l[4] !== 'red'), taken = new Set()
    pools.forEach(([x, z, r], k) => { const g = t.U.rings_.value[k]; let best = null, far = r + 14; for (const l of near) { const d = Math.hypot(l[0] - x, l[2] - z); if (d < far && !taken.has(l)) { far = d; best = l } } if (best) { taken.add(best); if (g.w < .05) { g.x = best[0]; g.y = best[2] } g.x = towards(g.x, best[0], dt, 1.4); g.y = towards(g.y, best[2], dt, 1.4) } g.w = fresh ? best ? 1 : 0 : towards(g.w, best ? 1 : 0, dt, best ? .8 : .45) })
    const far = Math.min(1e9, ...pools.map(p => Math.hypot(p[0] - eye[0], p[1] - eye[2]) - p[2]), ...deep ? deep.map(p => Math.hypot(p[0] - eye[0], p[1] - eye[2]) - 20) : []); return { on: far < 130 } } }
}
const FISH = `
uniform vec4 pools_[16],rings_[16],sea_;uniform float bright_;
#define WORN(d) (luck.w<-.5?2.:step(.5,fract(floor(luck.w/sea_.y)*.5)))
Body live(){
  ${B0}vec2 p;float s=1.,dim_=1.;
  if(luck.w<-.5){float k=-luck.w-1.,u=fract(time*sea_.z-k*.42/sea_.w);vec4 c=way(0.,u),d=way(0.,fract(u+.004));vec2 f=normalize(d.xy-c.xy+vec2(1e-5));p=c.xy+vec2(f.y,-f.x)*.16*sin(time*1.3-k*.33);s=.055+.075*sin(3.1416*min(1.,k/43.*1.06+.03));dim_=(.55+.45*sin(time*2.2-k*.5))*smoothstep(.12,.3,fract(time*sea_.z*.5+.2))*smoothstep(1.,.86,fract(time*sea_.z*.5+.2));}
  else{                                                     // a school: rows that follow one leader, and all of them turn together
    float k=floor(luck.w/sea_.y),i=mod(luck.w,sea_.y);vec4 q=pools_[int(k)];float t=time*(.10+.05*fract(q.w*3.7))+q.w,row_=floor(i/5.),col=mod(i,5.)-2.,t2=t-row_*.030;vec2 c=vec2(sin(t2+q.w),cos(t2*1.37))*q.z*.72,d=vec2(sin(t2+.02+q.w),cos((t2+.02)*1.37))*q.z*.72,f=normalize(d-c+vec2(1e-5));p=q.xy+c+vec2(f.y,-f.x)*col*(.42+.2*sin(t*3.))+.14*vec2(sin(time*1.7+luck.x*40.),cos(time*1.5+luck.y*40.));s=.030+.030*luck.z;dim_=smoothstep(.05,.25,fract(t*.16+.1))*smoothstep(1.,.8,fract(t*.16+.1))*(.6+.4*sin(time*3.+luck.x*30.));
    vec4 g=rings_[int(k)];if(g.w>.01){float a=luck.x*6.2832+time*(.50+.14*luck.z),r=g.z*(.5+.7*luck.y);p=mix(p,g.xy+r*vec2(sin(a),cos(a)),g.w);dim_=mix(dim_,.75+.25*sin(time*3.+luck.x*30.),g.w);}}
  float ripple=.80+.35*sin(time*2.7+p.x*3.1)*sin(time*2.1+p.y*2.7);b.at=vec3(p.x,sea_.x+.03,p.y);vec3 v=eye-b.at;float far_=length(v);float lit_=bright_*dim_*ripple;b.size=max(s*ripple,far_*perPixel*1.15)*smoothstep(.05,.5,lit_);face(b,v*vec3(1.,.55,1.),vec3(0.,1.,0.));b.glow=.55+.45*lit_;b.show=step(.08,lit_);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export const fish = (how = {}) => keeper('fish', stage => [fishOn(stage, how)], how.world)
// #endregion

// #region sparks
// Midges, but one sees nothing of them except that they are warm. They dance around whatever gives off heat: a pipe, a vent, a sleeping machine. clouds: [[x, y, z, how wide, how high], …], at most sixteen.
export function sparksOn(stage, clouds, { each = 46, seed = 1 } = {}) {
  const few = Math.min(16, clouds.length), many = Math.max(1, few * each), t = new Throng(stage, { name: 'sparks', bodies: [bodyOf([{ shape: [[[-.9, -.5, 0], [.9, -.5, 0], [0, 1, 0]]], dye: 0 }], [{ tint: 'light', fade: 'light', shade: 'light', tone: 'white', glow: [0, .9] }])], many, luck: even(many, 'sparks' + seed), motion: SPARKS, casts: false, uniforms: { warm_: Array.from({ length: 16 }, (_, k) => new T.Vector4(...(clouds[k] ?? [0, -999, 0, 0]).slice(0, 4))), tall_: Array.from({ length: 16 }, (_, k) => clouds[k]?.[4] ?? 1), many2_: new T.Vector2(few, 1) } })
  return { t, tend(_, { dark, eye }) { t.U.many2_.value.y = nights(dark, eye[0], eye[2]); return { on: clouds.some(c => Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) < 90) } } }
}
const SPARKS = `
uniform vec4 warm_[16];uniform float tall_[16];uniform vec2 many2_;
Body live(){${B0}float w=luck.w*many2_.x*.9999;int k=int(w);vec4 c=warm_[k];float h=.5+.5*sin(time*(.3+.5*luck.x)+luck.z*60.),a=time*(.7+1.9*luck.x)*(luck.y<.5?-1.:1.)+luck.z*40.,r=c.w*(.2+.9*luck.y)*(.7+.3*sin(h*7.+time*.6));
  b.at=c.xyz+vec3(r*cos(a),h*tall_[k],r*sin(a))+.07*vec3(sin(time*6.1+luck.x*90.),1.4*cos(time*7.3+luck.y*70.),sin(time*5.7+luck.z*80.));vec3 v=eye-b.at;face(b,v,vec3(0.,1.,0.));float lit_=many2_.y*smoothstep(-.2,.7,sin(time*(2.+3.*luck.y)+luck.x*50.));b.size=max(.014,length(v)*perPixel*1.25)*(.4+.6*lit_);b.glow=.5+.5*lit_;b.show=step(.12,lit_);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export const sparks = (clouds, how = {}) => keeper('sparks', stage => [sparksOn(stage, clouds, how)], how.world)
// #endregion
