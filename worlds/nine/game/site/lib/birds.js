// The birds of Ninety-Nine. Every one of them is an ordinary bird, and one thing about it is not: a heron stands in the field like somebody in a coat, and its neck has a joint too many. The crows on the wire have small, very good teeth.
//   herons([{ at: [x, y, z], range }])           each has a field to itself
//   crows([{ places: [[x, y, z, turn], …] }])    a row on a wire (wire()), with more places than birds
// By lantern they are birds. In the dark they look at him, and while nobody looks at the heron it comes nearer, one step at a time.
import { aloft, asks, part, random } from './core.js'
import { shape, Sheet, tube } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { cloth, joined } from './visage.js'
import { hears, looks, seenAt, Waker } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), along = (rows, u) => { let i = 1; while (i < rows.length - 1 && rows[i][0] < u) i++; const t = hold((u - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])); return rows[i].slice(1).map((v, k) => lerp(rows[i - 1][k + 1], v, t * t * (3 - 2 * t))) }
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
const WHITE = { tint: 'foam', shade: 'stone', tone: 'strokes' }, PLAIN = { tint: 'foam', shade: 'foam', tone: 'white' }, BLACK = { tint: 'ink', shade: 'ink', tone: 'black' }, GRAY = { tint: 'stone', shade: 'stone', tone: 'white' }
const BODY = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'
// A round thing around an axis that goes up: r(u) gives [half width, half depth, how far to the front].
const round = (name, y0, y1, r, rows, cols, ink = (p, u) => u) => cloth(name, (u, v) => { const a = -TAU * v, [w, d, z = 0] = r(u); return [w * Math.sin(a), lerp(y0, y1, u), z + d * Math.cos(a)] }, rows, cols, { closed: true, ink })
const pipe = (name, points, thick, sides = 5, steps = 6) => tube(points, thick).sides(sides).steps(steps)
// A flat feather or a wing: at(u, v) from its root to its tip, seen from both sides.
const both = (name, at, rows, cols) => joined(name, [cloth(name, at, rows, cols), cloth(name, (u, v) => at(u, 1 - v), rows, cols)])

// ---------------------------------------------------------------- the heron

// #region heron
// It stands 1.6 m high, and drawn up to its full length it is 2.1 m. Two long bones for each leg, and four for the neck, where three would do. A: the direction of its back, from the tail up to where the neck begins.
const HERON = { neck: [.25, .23, .22, .19], root: [0, 1.23, .12], thigh: .46, shin: .50 }, A = [0, .772, .636], E2 = [0, -.636, .772]
const heronBody = fine => once('heron ' + fine, () => {
  const n = [6, 10][fine], m = [8, 16][fine], back = u => [0, .70 + .56 * u, -.34 + .47 * u], girth = u => along([[0, .012, .010], [.15, .062, .036], [.35, .118, .100], [.6, .150, .148], [.8, .135, .142], [.93, .085, .092], [1, .046, .046]], u), ring = (u, a, k = 1, off = 0) => { const [w, d] = girth(hold(u)), c = back(u), x = (w * k + off) * Math.sin(a), e = (d * k + off) * Math.cos(a); return [x, c[1] + E2[1] * e, c[2] + E2[2] * e] }
  const P = [{ shape: cloth('trunk', (u, v) => ring(u, -TAU * v), n, m, { closed: true }), ...WHITE }]
  // The wings lie on its back like a coat that is too large. Its hem is black, and it opens a little over the tail.
  const coat = (s, a, b) => cloth('coat', (u, v) => { const q = lerp(a, b, u), up = Math.max(q, .10), open = lerp(2.75, 1.02, soft(-.30, .46, q)), t = lerp(open, Math.PI + .05, s > 0 ? v : 1 - v) * s, p = ring(up, t, 1.05, .012), l = Math.min(0, q - .10) * .73; return [p[0] + s * .012 * (q < .2 ? 1 : 0), p[1] + A[1] * l, p[2] + A[2] * l] }, [4, 8][fine], [4, 7][fine])
  for (const s of [1, -1]) P.push({ shape: coat(s, .10, .93), limb: 57, hip: [0, 1.0, -.08], ...GRAY }, { shape: coat(s, -.34, .10), limb: 57, hip: [0, 1.0, -.08], ...BLACK })
  HERON.neck.forEach((l, i) => P.push({ shape: round('bone', -.01, l + .01, u => { const r = lerp(.034, .023, (i + u) / 4) * (1 - .14 * Math.sin(Math.PI * u)); return [r, r] }, fine ? 3 : 1, m >> 1), limb: 41 + i, ...WHITE }, ...i ? [{ shape: round('joint', -.034, .034, u => { const r = .036 * Math.sqrt(Math.max(.02, 1 - (2 * u - 1) ** 2)); return [r, r] }, fine ? 4 : 2, m >> 1), limb: 41 + i, ...WHITE }] : []))
  // The head: a long beak, a crest of two feathers, and round eyes that never close.
  P.push({ shape: cloth('head', (u, v) => { const a = -TAU * v, [r, h] = along([[0, .004, .004], [.2, .034, .034], [.5, .041, .042], [.8, .028, .029], [1, .012, .012]], 1 - u); return [r * Math.sin(a), .012 + h * Math.cos(a), lerp(.105, -.055, u)] }, [4, 7][fine], m >> 1, { closed: true }), limb: 45, ...WHITE }, { shape: joined('beak', [[.010, .004], [-.006, -.003]].map(([y, d]) => cloth('half', (u, v) => { const a = -TAU * v, k = 1 - u; return [.013 * k * Math.sin(a), y + d * u + .009 * k * Math.cos(a), .085 + .20 * u] }, 1, [4, 6][fine], { closed: true }))), limb: 45, ...BLACK })
  P.push({ shape: joined('crest', [-.5, .5].map(s => both('feather', (u, v) => [s * (.012 + .02 * u) + (v - .5) * .016 * (1 - u), .040 - .06 * u * u, -.030 - .24 * u], [3, 5][fine], 1))), limb: 45, ...BLACK }); for (const s of [1, -1]) P.push({ shape: cloth('eye', (u, v) => { const a = -TAU * v * s, r = .016 * (1 - u); return [s * (.0385 + .004 * u), .020 + r * Math.sin(a), .032 + r * Math.cos(a)] }, 1, [6, 12][fine], { closed: true }), limb: 45, ...PLAIN }, { shape: cloth('pupil', (u, v) => { const a = -TAU * v * s, r = .0065 * (1 - u); return [s * (.0432 + .001 * u), .020 + r * Math.sin(a), .033 + r * Math.cos(a)] }, 1, [5, 8][fine], { closed: true }), limb: 45, ...BLACK })
  for (const [k, s] of [[46, 1], [51, -1]]) P.push({ shape: round('hose', -.20, .03, u => { const r = lerp(.017, .055, u ** .7); return [r, r * 1.1] }, fine ? 3 : 1, m >> 1), limb: k, ...WHITE }, { shape: round('thigh', -HERON.thigh, 0, () => [.010, .010], 1, 5), limb: k, ...BLACK }, { shape: round('shin', -HERON.shin, .014, u => { const r = u > .9 ? .017 : .0085; return [r, r] }, fine ? 3 : 1, 5), limb: k + 1, ...BLACK }, { shape: joined('toes', [[-.6, .12], [0, .14], [.6, .12], [Math.PI, .07]].map(([a, l]) => both('toe', (u, v) => [Math.sin(a + s * .1) * l * u + (v - .5) * .014 * (1.2 - u), .012 * (1 - u), Math.cos(a + s * .1) * l * u], 1, 1))), limb: k + 2, ...BLACK })
  // Open wings, for the air. They are no larger than anybody's. x: from the shoulder to the tip, y: along the back.
  const edge = q => [lerp(.05, -.02, q) + .07 * Math.sin(Math.PI * q), -.40 * (1 - .55 * q ** 2.2) - .02]; for (const s of [1, -1]) { const sail = (q0, q1, fingers) => both('wing', (u, v) => { const q = lerp(q0, q1, u), [f, b] = edge(q), t = s > 0 ? v : 1 - v, cut = fingers ? .10 * Math.abs(Math.sin(5.5 * Math.PI * t)) * u : 0; return [s * 1.02 * (q - cut), lerp(f, b, t), 0] }, [3, 5][fine], [3, 6][fine]); P.push({ shape: sail(0, .62), limb: s > 0 ? 55 : 56, ...GRAY }, { shape: sail(.62, 1, true), limb: s > 0 ? 55 : 56, ...BLACK }) }
  return bodyOf(P)
})
// rowA: x, z, which way it looks, how high. rowB: how far the neck is up, and where the head looks: to the side, down, tilted. rowC: where its feet are, seen from the body: left to the front, left up, right to the front, right up. rowD: how much it flies, where the wings are, size.
const HERONS = `
Body live(){${BODY}float f=rowD.x*1.02,c=cos(f),s=sin(f);b.size=rowD.z;b.show=step(.01,b.size);vec3 g=vec3(sin(rowA.z),0.,cos(rowA.z));b.x=vec3(g.z,0.,-g.x);b.y=vec3(0.,1.,0.)*c+g*s;b.z=g*c-vec3(0.,1.,0.)*s;b.at=vec3(rowA.x,rowA.w,rowA.y)+b.size*(vec3(0.,1.,0.)-b.y);return b;}
float len_(float i){return i<.5?.25:i<1.5?.23:i<2.5?.22:.19;}
float bow_(float i){return mix(i<.5?.62:i<1.5?-1.12:i<2.5?1.02:-.55,i<.5?.20:i<1.5?-.16:i<2.5?.22:-.10,rowB.x)-rowD.x*(i<.5?.1:i<1.5?1.7:i<2.5?.3:1.)*1.02;}
void bone_(inout vec3 p,inout vec3 n,vec3 a,vec3 b,vec3 f){vec3 y=normalize(a-b),x=normalize(cross(y,f)),z=cross(x,y);p=a+x*p.x+y*p.y+z*p.z;n=x*n.x+y*n.y+z*n.z;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<45.5){float k=limb-41.;vec3 o=vec3(0.,1.23,.12);for(float i=0.;i<3.5;i+=1.){if(i>k-.5)break;float a=bow_(i);o+=len_(i)*vec3(0.,cos(a),sin(a));}
    if(limb<44.5){turned(p,n,vec3(0.),vec3(1.,0.,0.),bow_(k));p+=o;return;}
    turned(p,n,vec3(0.),vec3(0.,0.,1.),rowB.w);turned(p,n,vec3(0.),vec3(1.,0.,0.),rowB.z-rowD.x*1.02);turned(p,n,vec3(0.),vec3(0.,1.,0.),rowB.y);p+=o;return;}
  if(limb<53.5){bool l=limb<50.;float s=l?1.:-1.,j=limb-(l?46.:51.);vec3 a=vec3(s*.060,.93,-.03),c=mix(vec3(s*.060,.012+(l?rowC.y:rowC.w),l?rowC.x:rowC.z),vec3(s*.05,.24,-.70),rowD.x),v=a-c;float d=min(length(v),.955),u=(d*d+.46*.46-.50*.50)/(2.*d),h=sqrt(max(0.,.46*.46-u*u));vec3 y=normalize(v),q=normalize(vec3(0.,0.,-1.)+y*y.z),k=a-y*u+q*h;c=a-y*d;
    if(j<.5)bone_(p,n,a,k,vec3(0.,0.,1.));else if(j<1.5)bone_(p,n,k,c,vec3(0.,0.,1.));else p+=c;return;}
  if(limb<56.5){float s=limb<55.5?1.:-1.,o=smoothstep(.06,.6,rowD.x),x=abs(p.x),w=rowD.y-1.1*x,f=(.62*sin(w)+.10)*(.45+.55*x);vec3 A=vec3(0.,.772,.636),D=vec3(0.,.636,-.772),r=vec3(s*.09,1.12,.02);p=r+o*(vec3(s,0.,0.)*x*cos(f)+D*x*sin(f)+A*p.y);n=normalize(D*cos(f)-vec3(s,0.,0.)*sin(f))*sign(n.z+1e-4);return;}
  p=mix(p,hip+(p-hip)*vec3(.8,.72,.72),smoothstep(.05,.5,rowD.x));}`
// spots: [{ at: [x, y, z], range, keep }]. range: how far from there it goes. keep: nearer than that it does not come, and lets nobody come. high(x, z): how high the ground is.
export function heronsOn(stage, spots, { seed = 1, high = null } = {}) {
  const rng = random('herons ' + seed), many = spots.length, t = new Throng(stage, { name: 'herons', bodies: [heronBody(1), heronBody(0)], many, motion: HERONS, rows: 4 }), rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many))
  const who = spots.map(({ at: [x, y, z], range = 16, keep = 8.5, turn = null }, i) => ({ i, x, y, z, ground: y, home: [x, z], range, keep, turn: turn ?? rng(TAU), goal: 0, rise: 0, yaw: 0, pitch: 0, roll: 0, fly: 0, flap: 0, feet: [[0, 0], [0, 0]], swing: -1, step: 0, last: 1, wait: rng(2, 6), unseen: 0, air: null, wake: new Waker({ luck: 0, slow: 1.4 }), size: rng(.98, 1.1), far: 0, seen: false, calm: 0 }))
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    let any = false; const lamp = glares(dark.lamp)
    for (const w of who) {
      const dx = guest.x - w.x, dz = guest.z - w.z, far = w.far = Math.hypot(dx, dz); w.seen = far < 170; if (!w.seen) continue; any = true; const state = w.wake.step(fresh ? 0 : dt, Math.max(lamp && far < 15 ? 1 : 0, dark.flare > .1 ? 1 : 0), Math.max(.2, dark.night ?? 1)), g = high ? high(w.x, w.z) : w.ground, seen = seenAt(w.x, w.y + 1, w.z, .8); w.unseen = seen > 0 ? 0 : w.unseen + dt; const to = short(Math.atan2(dx, dz) - w.turn)
      if (w.air) {          // to another place in the same field, low, with slow wings, and its legs behind it
        const a = w.air; a.t += dt; const u = hold(a.t / a.long), k = soft(0, 1, u), turn = Math.atan2(a.to[0] - a.from[0], a.to[1] - a.from[1]); w.x = lerp(a.from[0], a.to[0], k); w.z = lerp(a.from[1], a.to[1], k); w.y = g + a.high * Math.sin(Math.PI * k) ** .8; w.turn += hold(short(turn - w.turn), -2.4 * dt, 2.4 * dt); w.fly = soft(0, .12, u) * soft(1, .90, u); w.flap += dt * TAU * (u > .75 ? .7 : 1.15); w.rise = towards(w.rise, 0, dt, 3); w.yaw = towards(w.yaw, 0, dt, 3); w.pitch = towards(w.pitch, 0, dt, 3); w.roll = towards(w.roll, 0, dt, 3); if (u >= 1) { w.air = null; w.fly = 0; w.y = g; w.feet = [[w.x, w.z], [w.x, w.z]]; w.wait = rng(5, 9); w.swing = -1 }
      } else {
        w.y = g; if (fresh || w.feet[0][0] === 0 && w.feet[0][1] === 0) w.feet = [[w.x + .10 * Math.sin(w.turn), w.z + .10 * Math.cos(w.turn)], [w.x - .06 * Math.sin(w.turn), w.z - .06 * Math.cos(w.turn)]]
        if (!fresh && (far < w.keep * .72 || far < w.keep * 1.6 && guest.speed > 3.4)) { const a = Math.atan2(-dx, -dz) + rng(-.7, .7), d = rng(.8, 1.3) * w.range; let nx = w.x + d * Math.sin(a), nz = w.z + d * Math.cos(a); const o = Math.hypot(nx - w.home[0], nz - w.home[1]); if (o > w.range) { nx = w.home[0] + (nx - w.home[0]) * w.range / o; nz = w.home[1] + (nz - w.home[1]) * w.range / o } if (Math.hypot(nx - guest.x, nz - guest.z) < w.keep) { nx = 2 * w.home[0] - guest.x + rng(-3, 3); nz = 2 * w.home[1] - guest.z + rng(-3, 3) } const l = Math.hypot(nx - w.x, nz - w.z); w.air = { from: [w.x, w.z], to: [nx, nz], t: 0, long: 1.6 + l / 5.2, high: 1.6 + .10 * l }; says?.push(['clap', w.x, w.y + 1, w.z]); continue }
        // Nobody looks: one step. It stops with the foot in the air if he looks up.
        const goes = state > .5 && w.unseen > .35 && far > w.keep + .6 && far < 60; if (w.swing < 0 && goes) { w.wait -= dt; if (w.wait <= 0) { w.swing = w.last = 1 - w.last; w.step = 0; w.turn += hold(to, -.5, .5); const s = w.swing ? -1 : 1, l = .34; w.goal = [w.x + l * Math.sin(w.turn), w.z + l * Math.cos(w.turn)]; w.from = [...w.feet[w.swing]]; w.start = [w.x, w.z]; void s } }
        if (w.swing >= 0 && w.unseen > 0) { w.step = Math.min(1, w.step + dt / .62); const k = soft(0, 1, w.step); w.feet[w.swing] = [lerp(w.from[0], w.goal[0], k), lerp(w.from[1], w.goal[1], k)]; w.x = lerp(w.start[0], w.goal[0], .5 * k + .0); w.z = lerp(w.start[1], w.goal[1], .5 * k); if (w.step >= 1) { w.swing = -1; w.wait = rng() < .2 ? rng(1, 3) : .06 } }
        const sees = state > .5 && far < 34, up = sees && seen > .3 ? 1 : state > .5 ? .22 : 0; w.rise = towards(w.rise, up, dt, up > w.rise ? .9 : 1.6); w.calm -= dt; if (w.calm < 0) { w.calm = rng(1.6, 5); w.look = [rng(-.9, .9), rng(-.1, .3)] } const [ya, pi] = sees ? [hold(to, -2.5, 2.5), .02 - .10 * w.rise] : w.look ?? [0, 0]; w.yaw = towards(w.yaw, ya, dt, 7); w.pitch = towards(w.pitch, pi, dt, 5); w.roll = towards(w.roll, sees && w.rise > .8 ? .42 * Math.sign(Math.sin(.31 * time + w.i)) : 0, dt, 1.4); if (sees && seen > .3) looks(dark)
      }
      const f = [Math.sin(w.turn), Math.cos(w.turn)], S = w.size, at = q => ((w.feet[q][0] - w.x) * f[0] + (w.feet[q][1] - w.z) * f[1]) / S, lift = q => w.swing === q ? .17 * Math.sin(Math.PI * w.step) : 0; rows[0].set([w.x, w.z, w.turn, w.y], 4 * w.i); rows[1].set([w.rise, w.yaw, w.pitch, w.roll], 4 * w.i); rows[2].set([at(0), lift(0), at(1), lift(1)], 4 * w.i); rows[3].set([w.fly, w.flap, S, 0], 4 * w.i)
    }
    if (!any) return { on: false }; t.put(rows, i => !who[i].seen ? -1 : who[i].far < 24 ? 0 : 1); return { near: who.some(w => w.far < 20) }
  } }
}
export const herons = (spots, how = {}) => keeper('herons', stage => [heronsOn(stage, spots, how)], how.world)
// #endregion

// ---------------------------------------------------------------- crows on a wire

// #region wire
// Two posts and a wire between them that hangs through a little. at(u): a point of it, and which way it runs. from and to stand on the ground.
export const wireAt = ({ from, to, high = 6.2, sag = .035 }) => { const l = Math.hypot(to[0] - from[0], to[2] - from[2]), turn = Math.atan2(to[0] - from[0], to[2] - from[2]); return { long: l, turn, at: u => [lerp(from[0], to[0], u), lerp(from[1] + high, to[1] + high, u) - 4 * sag * l * u * (1 - u), lerp(from[2], to[2], u)] } }
export const wire = asks('birds.wire', { from: [0, 0, 0], to: [18, 0, 0], high: 6.2, sag: .035, seed: 1 }, o => {
  const w = wireAt(o), rng = random('wire ' + o.seed), black = p => p.tint('ink').shade('ink').tone('black'), here = aloft([[0, 0, 0]]), s = [Math.cos(w.turn), -Math.sin(w.turn)]; let all = part('wire').emit(black(part('line').shape(tube([0, .12, .25, .37, .5, .63, .75, .88, 1].map(w.at), .013).sides(4).steps(26))), here)
  for (const [p, k] of [[o.from, 0], [o.to, 1]]) { const lean = [rng(-.12, .12), rng(-.12, .12)], top = w.at(k); all = all.emit(black(part('post').shape(tube([[p[0] + lean[0], p[1] - .4, p[2] + lean[1]], [(p[0] + top[0]) / 2 + .3 * lean[0], p[1] + .5 * o.high, (p[2] + top[2]) / 2 + .3 * lean[1]], [top[0], top[1] + .55, top[2]]], u => .115 - .035 * u).sides(9).steps(10))), here).emit(black(part('arm').shape(tube([[top[0] - .8 * s[0], top[1] + .02, top[2] - .8 * s[1]], [top[0], top[1] + .05, top[2]], [top[0] + .8 * s[0], top[1] + .0, top[2] + .8 * s[1]]], .05).sides(6).steps(3))), here) } return all
})
// #endregion

// #region crows
// 58 cm long, which is a little too large. Its beak closes over two rows of small teeth, and they are in perfect order.
const crowBody = fine => once('crow ' + fine, () => {
  const m = [7, 18][fine], girth = u => along([[0, .010, .008], [.12, .040, .016], [.34, .070, .062], [.62, .088, .092], [.84, .070, .078], [1, .038, .040]], u), P = [{ shape: cloth('trunk', (u, v) => { const a = -TAU * v, [w, d] = girth(u), y = .10 + .24 * u, z = -.13 + .25 * u; return [w * Math.sin(a), y - .72 * d * Math.cos(a), z + .69 * d * Math.cos(a)] }, [6, 14][fine], m, { closed: true }), ...BLACK }]
  P.push({ shape: both('tail', (u, v) => [(v - .5) * lerp(.05, .11, u), .115 - .13 * u, -.115 - .20 * u], 2, 3), ...BLACK }, { shape: joined('legs', [1, -1].flatMap(s => [round('leg', 0, .13, () => [.006, .006], 1, 4), ...[-.5, 0, .5].map(a => both('toe', (u, v) => [Math.sin(a) * .05 * u + (v - .5) * .010, .006 - .012 * u, .012 + Math.cos(a) * .05 * u], 1, 1))].map(f => shift(f, [s * .034, 0, .0])))), limb: 64, ...BLACK })
  // The head turns around the end of the neck, and the lower half of the beak around the corner of the mouth.
  P.push({ shape: cloth('head', (u, v) => { const a = -TAU * v, [r] = along([[0, .036], [.35, .050], [.7, .044], [.9, .026], [1, .004]], u); return [r * Math.sin(a), -.03 + .10 * u, r * 1.08 * Math.cos(a) + .012 * Math.sin(Math.PI * u)] }, [4, 11][fine], m, { closed: true }), limb: 61, hip: [0, .335, .125], at: [0, .335, .125], ...BLACK })
  const jaw = (up, limb) => cloth('beak', (u, v) => { const a = -TAU * v, k = (1 - u) ** .65, y = up ? .012 + .016 * k * Math.max(0, Math.cos(a)) - .012 * u * u : .004 - .013 * k * Math.max(0, -Math.cos(a)) - .004 * u; return [.019 * k * Math.sin(a), y, .040 + .098 * u] }, [3, 5][fine], [6, 10][fine], { closed: true }); for (const [up, limb] of [[true, 61], [false, 62]]) P.push({ shape: jaw(up), limb, hip: [0, .335, .125], at: [0, .335, .125], ...BLACK })
  if (fine) for (const [up, limb] of [[true, 61], [false, 62]]) P.push({ shape: joined('teeth', [1, -1].flatMap(s => Array.from({ length: 8 }, (_, i) => { const u = .05 + .098 * i, z = .042 + .098 * u, x = s * .0168 * (1 - u) ** .65, h = lerp(.0165, .0090, u) * (up ? -1 : 1), y = up ? .012 - .012 * u * u : .005, w = .0046; return both('tooth', (a, b) => [x + s * .0015, y + h * a, z + (b - .5) * 2 * w * (1 - .25 * a)], 1, 1) }))), limb, hip: [0, .335, .125], at: [0, .335, .125], ...PLAIN })
  for (const s of [1, -1]) P.push({ shape: cloth('eye', (u, v) => { const a = -TAU * v * s, r = .0085 * (1 - u); return [s * (.0475 + .002 * u), .026 + r * Math.sin(a), .022 + r * Math.cos(a)] }, 1, [5, 9][fine], { closed: true }), limb: 61, hip: [0, .335, .125], at: [0, .335, .125], ...PLAIN }, { shape: cloth('pupil', (u, v) => { const a = -TAU * v * s, r = .0032 * (1 - u); return [s * (.0497 + .001 * u), .026 + r * Math.sin(a), .023 + r * Math.cos(a)] }, 1, [4, 6][fine], { closed: true }), limb: 61, hip: [0, .335, .125], at: [0, .335, .125], ...BLACK })
  for (const s of [1, -1]) P.push({ shape: both('wing', (u, v) => { const q = u, f = .04 + .05 * Math.sin(Math.PI * q), b = -.17 * (1 - .4 * q * q), t = s > 0 ? v : 1 - v; return [s * .47 * (q - .10 * Math.abs(Math.sin(4.5 * Math.PI * t)) * soft(.6, 1, q)), lerp(f, b, t), 0] }, [4, 6][fine], [3, 6][fine]), limb: s > 0 ? 65 : 66, ...BLACK })
  return bodyOf(P)
})
const shift = (f, by) => shape('shift', o => { const m = f.mesh(), s = new Sheet(); for (let i = 0; i < m.along.length; i++) s.vertex([m.position[3 * i] + by[0], m.position[3 * i + 1] + by[1], m.position[3 * i + 2] + by[2]], m.along[i], m.across[i]); s.index.push(...m.index); return s })
// rowA: x, z, which way it looks, how high. rowB: where the head looks, to the side and down, tilted, how far the beak is open. rowC: how much it flies, where the wings are, how far it leans, size.
const CROWS = `
Body live(){${BODY}float f=.55*rowC.x+rowC.z,c=cos(f),s=sin(f);b.size=rowC.w;b.show=step(.01,b.size);vec3 g=vec3(sin(rowA.z),0.,cos(rowA.z));b.x=vec3(g.z,0.,-g.x);b.y=vec3(0.,1.,0.)*c+g*s;b.z=g*c-vec3(0.,1.,0.)*s;b.at=vec3(rowA.x,rowA.w,rowA.y);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<62.5){if(limb>61.5)turned(p,n,hip+vec3(0.,.010,.035),vec3(1.,0.,0.),rowB.w);turned(p,n,hip,vec3(0.,0.,1.),rowB.z);turned(p,n,hip,vec3(1.,0.,0.),rowB.y-.55*rowC.x-rowC.z);turned(p,n,hip,vec3(0.,1.,0.),rowB.x);return;}
  if(limb<64.5){float o=1.-.85*smoothstep(.05,.3,rowC.x);p=mix(vec3(p.x,.13,-.02),p,o);if(rowC.x<.05)turned(p,n,vec3(0.,.0,0.),vec3(1.,0.,0.),-rowC.z);return;}
  float s=limb<65.5?1.:-1.,o=smoothstep(.04,.4,rowC.x),x=abs(p.x),w=rowC.y-2.2*x,f=(.85*sin(w)+.12)*(.35+1.35*x);vec3 A=vec3(0.,.69,.72),D=vec3(0.,.72,-.69),r=vec3(s*.05,.27,.03);p=r+o*(vec3(s,0.,0.)*x*cos(f)+D*x*sin(f)+A*p.y);n=normalize(D*cos(f)-vec3(s,0.,0.)*sin(f))*sign(n.z+1e-4);}`
// rows: [{ places: [[x, y, z, which way the wire runs], …], many }]. There are more places than birds, so that they can sit down somewhere else.
export function crowsOn(stage, { places, many = 7 }, { seed = 1 } = {}) {
  const rng = random('crows ' + seed), n = Math.min(many, places.length), t = new Throng(stage, { name: 'crows', bodies: [crowBody(1), crowBody(0)], many: n, motion: CROWS, rows: 3 }), rows = [0, 1, 2].map(() => new Float32Array(4 * n)), mid = [0, 1, 2].map(k => places.reduce((s, p) => s + p[k], 0) / places.length), free = places.map((_, i) => i).sort((a, b) => rng() - .5 || a - b)
  const who = Array.from({ length: n }, (_, i) => { const at = free.pop(), [x, y, z, a] = places[at]; return { i, at, p: [x, y, z], v: [0, 0, 0], turn: a + (rng() < .5 ? 1 : -1) * TAU / 4, yaw: 0, pitch: 0, roll: 0, gape: 0, goal: [0, 0, 0], wait: rng(.4, 2.5), fly: 0, flap: rng(TAU), lean: 0, size: rng(.95, 1.12), air: null, late: 0, luck: rng(), eye: .8 } }), wake = new Waker({ luck: 0, slow: 1.2 }); let away = 0, was = false
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    const dx = guest.x - mid[0], dz = guest.z - mid[2], far = Math.hypot(dx, dz); if (far > 190) return { on: false }; const lamp = glares(dark.lamp), lit = lamp && far < 13 || dark.flare > .1, state = wake.step(fresh ? 0 : dt, lit ? 1 : 0, Math.max(.2, dark.night ?? 1)), sees = state > .6 && far < 32
    // They all go up at once if somebody runs below them, or if a light goes on right under them.
    const scared = far < 9 && guest.speed > 3 || lit && !was && far < 11; was = lit; if (scared && away <= 0) { away = rng(9, 15); for (const w of who) if (!w.air) { w.air = { t: -rng(0, .7), a: rng(TAU), r: rng(8, 16), h: rng(4, 9), s: rng() < .8 ? 1 : -1 }; free.push(w.at) } says?.push(['clap', ...mid]) } else if (!scared) away -= dt
    for (const w of who) {
      if (w.air) {
        const a = w.air; a.t += dt; if (a.t < 0) continue; let goal; if (away > 0 || far < 7 && a.to === undefined) { a.a += a.s * dt * 7.5 / a.r; goal = [mid[0] + a.r * Math.sin(a.a), mid[1] + a.h + 1.2 * Math.sin(.8 * time + 9 * w.luck), mid[2] + a.r * Math.cos(a.a)] } else { if (a.to === undefined) { a.to = free.splice(Math.floor(rng() * free.length), 1)[0]; w.at = a.to } goal = places[a.to] }
        const d = [0, 1, 2].map(k => goal[k] - w.p[k]), l = Math.hypot(...d) || 1, most = a.to === undefined ? 8.2 : Math.min(7.5, 1.2 + 1.7 * l); for (const k of [0, 1, 2]) { w.v[k] += (d[k] / l * most - w.v[k]) * Math.min(1, 2.8 * dt); w.p[k] += w.v[k] * dt } const g = Math.atan2(w.v[0], w.v[2]), off = short(g - w.turn); w.turn += hold(off, -4 * dt, 4 * dt); w.fly = towards(w.fly, 1, dt, 7); w.flap += dt * TAU * (w.v[1] > .3 || a.to !== undefined && l < 4 ? 4.4 : 2.9); w.lean = 0; w.yaw = towards(w.yaw, 0, dt, 6); w.pitch = towards(w.pitch, 0, dt, 6); w.gape = towards(w.gape, 0, dt, 6)
        if (a.to !== undefined && l < .22) { w.air = null; w.p = places[a.to].slice(0, 3); w.v = [0, 0, 0]; const r = places[a.to][3]; w.turn = [r + TAU / 4, r - TAU / 4].sort((p, q) => Math.abs(short(p - w.turn)) - Math.abs(short(q - w.turn)))[0]; w.lean = .45; w.wait = rng(.3, 1) }
      } else {
        w.fly = towards(w.fly, 0, dt, 9); w.lean = towards(w.lean, 0, dt, 4); w.wait -= dt; const px = guest.x - w.p[0], pz = guest.z - w.p[2], at = short(Math.atan2(px, pz) - w.turn), down = Math.atan2(w.p[1] + .3 - guest.y, Math.hypot(px, pz)); if (w.wait < 0) { w.wait = sees ? rng(1.5, 4) : rng(.5, 3.2); w.goal = sees ? [at, down, rng() < .4 ? rng(-.5, .5) : 0] : [rng(-1.8, 1.8), rng(-.2, .4), 0]; w.eye = at > 0 ? -.8 : .8 } if (sees) { w.goal[0] = at + w.eye; w.goal[1] = .5 * down; looks(dark, .5) }          
        // A bird looks with one eye, so one sees its beak from the side. Its neck turns in jerks. With teeth like these one shows them, one bird after the other.
        w.yaw = towards(w.yaw, hold(w.goal[0], -2.9, 2.9), dt, 17); w.pitch = towards(w.pitch, hold(w.goal[1], -.6, 1.0), dt, 17); w.roll = towards(w.roll, w.goal[2], dt, 14); const shows = sees && far < 16 && guest.still > .8 && Math.sin(.5 * time - .7 * w.i) > .2; w.gape = towards(w.gape, shows ? .62 : 0, dt, 5)
      }
      rows[0].set([w.p[0], w.p[2], w.turn, w.p[1]], 4 * w.i); rows[1].set([w.yaw, w.pitch, w.roll, w.gape], 4 * w.i); rows[2].set([w.fly, w.flap, w.lean, w.size], 4 * w.i)
    }
    t.put(rows, () => far < 17 ? 0 : 1); return { near: far < 20 }
  } }
}
export const crows = (all, how = {}) => keeper('crows', stage => [all].flat().map((q, i) => crowsOn(stage, q, { ...how, seed: (how.seed ?? 1) * 5 + i })), how.world)
// #endregion
