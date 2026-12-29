// More birds of Ninety-Nine, one of each. An owl on a post has a second face on the back of its head, and that one is asleep. A crane in the dry river opens its wings, and they are umbrellas. On the ropes of the bridge sit small round birds that hold on with their hands. And far away above the Heap a flock turns and turns, and for a moment it is one large eye.
//   owls([{ at: [x, y, z], turn }])   cranes([{ at, range }])   holders([{ places: [[x, y, z, turn], …] }])   flock({ at: [x, y, z], wide })
import { random } from './core.js'
import { shape, Sheet } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { cloth, FACEPAINTS, joined, VISAGE, visagePieces } from './visage.js'
import { handInto, Tool } from './figure.js'
import { boundAt, hears, looks, shows, Waker } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }, along = (rows, u) => { let i = 1; while (i < rows.length - 1 && rows[i][0] < u) i++; const t = hold((u - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])); return rows[i].slice(1).map((v, k) => lerp(rows[i - 1][k + 1], v, t * t * (3 - 2 * t))) }
// The paints: those of the faces (0 paper with lines, 1 blank, 2 black, 3 red), gray and yellow.
const PAINTS = [...FACEPAINTS, { tint: 'stone', shade: 'stone', tone: 'strokes' }, { tint: 'flower', shade: 'flower', tone: 'white' }], here = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'
const both = (name, at, rows, cols) => joined(name, [cloth(name, at, rows, cols), cloth(name, (u, v) => at(u, 1 - v), rows, cols)]), disc = (at, r, rows = 1, cols = 14, up = 1) => cloth('disc', (u, v) => { const a = -TAU * v, k = r * (1 - u); return [at[0] + k * Math.sin(a) * up, at[1] + k * Math.cos(a), at[2] + .10 * r * u] }, rows, cols, { closed: true })

// ---------------------------------------------------------------- the owl

// #region owl
// 62 cm high. The feathers of its back lie like scales, and the lines of the pen follow them. Its head turns all the way round. In front are two flat yellow eyes. Behind is a small tired face, which has shut its eyes because it wants to sleep.
const owlBody = fine => once('owl ' + fine, () => {
  const m = [10, 20][fine], n = [7, 16][fine], girth = u => along([[0, .060, .050], [.14, .125, .105], [.42, .165, .150], [.72, .150, .140], [.92, .118, .118], [1, .095, .100]], u), P = [{ shape: cloth('trunk', (u, v) => { const a = -TAU * v, [w, d] = girth(u); return [w * Math.sin(a), .02 + .40 * u, -.02 + d * Math.cos(a) - .03 * Math.max(0, .3 - u)] }, n, m, { closed: true, ink: (p, u, v) => hold(u * .94 + .024 * Math.abs(Math.sin(9.5 * TAU * v))) }), dye: 0 }]
  for (const s of [1, -1]) P.push({ shape: both('wing', (u, v) => { const q = 1 - u, a = s * lerp(.62, 2.5, v), [w, d] = girth(hold(.92 - .86 * q)); return [(w * 1.05 + .008) * Math.sin(a) * (1 - .25 * q ** 4), .02 + .40 * (.92 - .98 * q) + .02 * Math.sin(5 * v) * q, -.02 + (d * 1.05 + .008) * Math.cos(a)] }, [4, 8][fine], [4, 8][fine]), dye: 4 }, { shape: joined('claws', [-.5, 0, .5].map(a => both('claw', (u, v) => [s * .055 + (v - .5) * .022 * (1.2 - u) + .05 * Math.sin(a) * u, .012 - .03 * u * u, .045 + .055 * u], 2, 1))), dye: 2 })
  P.push({ shape: both('tail', (u, v) => [(v - .5) * lerp(.10, .13, u), .05 - .20 * u, -.085 - .05 * u], 2, 3), dye: 2 })
  // The head: a skull with a face behind, and the mask of an owl before it. All of it turns together.
  const own = visagePieces({ size: .285, wide: 1.22, deep: 1.0, hair: 'none', nose: .5, old: .75, brows: .3, ears: 0, lips: .9, smile: -.12, open: 0, stump: 0, eye: 1.05, seed: 13 }, { skin: fine, eyes: fine }).map(p => ({ ...p, turn: (p.turn ?? 0) + 180, at: [-(p.at?.[0] ?? 0), (p.at?.[1] ?? 0) + .455, -(p.at?.[2] ?? 0) - .012], hip: p.hip ? [-p.hip[0], p.hip[1] + .455, -p.hip[2] - .012] : undefined, limb: p.limb || 20 })); P.push(...own)
  const mask = (u, v) => { const a = -TAU * v, r = .176 * (1 - u), dip = .022 * Math.abs(Math.sin(a)); return [r * 1.06 * Math.sin(a), .494 + r * .98 * Math.cos(a) - dip * (1 - u), .102 + .034 * Math.sqrt(hold(u * 1.6)) - .10 * (1 - u) ** 5] }; P.push({ shape: cloth('mask', mask, [3, 7][fine], [14, 32][fine], { closed: true, ink: (p, u) => u }), limb: 71, dye: 0 }); for (const s of [1, -1]) P.push({ shape: disc([s * .064, .500, .132], .050, 1, [10, 22][fine]), limb: 71, dye: 2 }, { shape: disc([s * .064, .500, .1345], .043, 1, [10, 22][fine]), limb: 71, dye: 5 }, { shape: disc([s * .064, .500, .1375], .0175, 1, [8, 16][fine]), limb: 72, hip: [s * .064, .500, .138], dye: 2 }, { shape: both('tuft', (u, v) => [s * (.085 + .055 * u) + (v - .5) * .040 * (1 - u), .630 + .085 * u, .085 - .03 * u], 2, 1), limb: 71, dye: 2 })
  P.push({ shape: cloth('beak', (u, v) => { const a = -TAU * v, k = 1 - u; return [.013 * k * Math.sin(a),   .484 - .058 * u, .134 + .012 * k * Math.cos(a) + .016 * Math.sin(Math.PI * u)] }, 3, [5, 9][fine], { closed: true }), limb: 71, dye: 2 }); return bodyOf(P, PAINTS)
})
const OWL = `${VISAGE}
Body live(){${here}b.size=rowB.w;b.show=step(.01,b.size);b.at=vec3(rowA.x,rowA.w,rowA.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){vec3 c=vec3(0.,.43,-.01);
  if(limb>71.5)p=hip+(p-hip)*vec3(rowC.x,rowC.x,1.)+vec3(rowC.y*.018,rowC.z*.014,0.);else if(limb<69.5){vec3 h=hip;h.xz=-h.xz;p.xz=-p.xz;n.xz=-n.xz;visage_(p,n,h,limb,rowB.z,vec2(0.,.1),0.);p.xz=-p.xz;n.xz=-n.xz;}
  turned(p,n,c,vec3(0.,0.,1.),rowB.y);turned(p,n,c,vec3(0.,1.,0.),rowB.x);}`
// where: [{ at: the top of its post, turn: which way the body looks }].
export function owlsOn(stage, where, { seed = 1 } = {}) {
  const rng = random('owls ' + seed), many = where.length, rows = [0, 1, 2].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'owls', bodies: [owlBody(1), owlBody(0)], many, motion: OWL, rows: 3 }), who = where.map(({ at: [x, y, z], turn = 0 }, i) => ({ i, x, y, z, turn, yaw: 0, roll: 0, open: 0, size: rng(.96, 1.08), wake: new Waker({ luck: 0, slow: 2.2 }), still: 0, blink: 3, far: 0, pupil: 1 }))
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest }) {
    const lamp = glares(dark.lamp); let any = false; for (const w of who) { const dx = guest.x - w.x, dz = guest.z - w.z, far = w.far = Math.hypot(dx, dz); w.seen = far < 90; if (!w.seen) continue; any = true; const dt = hears(dark, w.x, w.z) ? 0 : passed, state = w.wake.step(fresh ? 0 : dt, Math.max(lamp && far < 14 ? 1 : 0, dark.flare > .1 ? 1 : 0, boundAt(dark, w.x, w.y, w.z)), Math.max(.2, dark.night ?? 1)), to = short(Math.atan2(dx, dz) - w.turn)
      // By lantern the owl looks at him. In the dark its head goes round, without a sound and without an end, and then it is the other one who has him before it.
      const goal = state > .5 ? to + Math.PI : to, off = short(goal - w.yaw), near = far < 24; w.yaw += near ? hold(off * 1.9, -1.5, 1.5) * dt : .1 * Math.sin(.3 * time) * dt; w.roll = towards(w.roll, state < .5 && near ? .30 * Math.sin(.42 * time) : .06 * Math.sin(.23 * time), dt, 1.4); w.still = state > .5 && far < 6.5 && guest.still > 1.6 && Math.abs(off) < .3 ? w.still + dt : Math.max(0, w.still - 2 * dt); w.open = towards(w.open, w.still > 1 ? .62 : 0, dt, w.still > 1 ? 1.1 : 6); if (w.open > .2 || state < .5 && near) looks(dark, w.open > .2 ? 2 : 1); if (w.open > .3) shows(dark, 'owl', [w.x, w.y + .45, w.z], { r: .2 }); w.pupil = towards(w.pupil, lamp ? .55 : 1.7, dt, 5)
      rows[0].set([w.x, w.z, w.turn, w.y], 4 * w.i); rows[1].set([w.yaw, w.roll, w.open, w.size], 4 * w.i); rows[2].set([w.pupil, hold(off, -1, 1), hold((guest.y - w.y - .5) / Math.max(1, far), -1, 1), 0], 4 * w.i) }
    if (!any) return { on: false }; t.put(rows, i => !who[i].seen ? -1 : who[i].far < 13 ? 0 : 1); return { near: who.some(w => w.far < 15) }
  } }
}
export const owls = (where, how = {}) => keeper('owls', stage => [owlsOn(stage, where, how)], how.world)
// #endregion

// ---------------------------------------------------------------- small ones that hold on

// #region holders
// As large as an orange, round, with a black cap. Where other birds have feet they have hands, with four fingers and a thumb, and they hold on with them. By lantern they put them before their eyes.
const holderBody = fine => once('holder ' + fine, () => {
  const m = [8, 16][fine], n = [5, 10][fine], ball = (u, v, more = 0) => { const a = -TAU * v, b = Math.PI * (u - .5), r = .062 + more; return [r * 1.02 * Math.cos(b) * Math.sin(a), .068 + r * Math.sin(b), r * 1.10 * Math.cos(b) * Math.cos(a)] }, P = [{ shape: cloth('ball', ball, n, m, { closed: true }), dye: 0 }, { shape: cloth('cap', (u, v) => ball(lerp(.70, 1, u), v, .0022), [2, 4][fine], m, { closed: true }), dye: 2 }, { shape: cloth('beak', (u, v) => { const a = -TAU * v, k = 1 - u; return [.0085 * k * Math.sin(a), .072 + .007 * k * Math.cos(a) - .004 * u, .062 + .024 * u] }, 1, [5, 9][fine], { closed: true }), dye: 2 }, { shape: both('tail', (u, v) => [(v - .5) * .022, .052 - .016 * u, -.060 - .050 * u], 1, 1), dye: 2 }]
  for (const s of [1, -1]) { P.push({ shape: disc([s * .0275, .0905, .0545], .0105, 1, [7, 14][fine]), dye: 1 }, { shape: disc([s * .0275, .0905, .0558], .0055, 1, [6, 12][fine]), dye: 2 }); const t = new Tool(); t.fine = fine ? .7 : .3; handInto(t, { size: .046, side: s, curl: .95, spread: .10, fine: fine ? .7 : .3 }); P.push({ shape: shape('hand', () => t.sheets.get('skin')), limb: s > 0 ? 81 : 82, dye: 0 }, { shape: cloth('arm', (u, v) => { const a = -TAU * v; return [.0052 * Math.sin(a), 1 - u, .0052 * Math.cos(a)] }, [2, 4][fine], [4, 6][fine], { closed: true }), limb: s > 0 ? 83 : 84, dye: 0 }, { shape: both('wing', (u, v) => [s * .135 * u, lerp(.028, -.050 * (1 - .6 * u * u), s > 0 ? v : 1 - v), 0], [3, 5][fine], 2), limb: s > 0 ? 85 : 86, dye: 2 }) }
  return bodyOf(P, PAINTS)
})
// rowB: how much it hides its face, how much it flies, where the wings are, size. rowC: how far it leans forwards and to the side.
const HOLDER = `
Body live(){${here}b.size=rowB.w;b.show=step(.01,b.size);b.at=vec3(rowA.x,rowA.w,rowA.y);vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z));face(b,normalize(f-vec3(0.,sin(rowC.x),0.)),normalize(vec3(0.,1.,0.)+vec3(f.z,0.,-f.x)*rowC.y));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float s=(limb<81.5||limb>82.5&&limb<83.5||limb>84.5&&limb<85.5)?1.:-1.;
  vec3 low=vec3(s*.024,.004-.016*rowB.y,.010-.02*rowB.y),up=vec3(s*.022,.094,.074),w=mix(low,up,rowB.x)+vec3(s*.016,0.,.02)*sin(3.14159*rowB.x);
  if(limb<82.5){turned(p,n,vec3(0.),vec3(1.,0.,0.),mix(.35,-1.25,rowB.x));turned(p,n,vec3(0.),vec3(0.,1.,0.),-s*mix(.1,.5,rowB.x));p+=w;return;}
  if(limb<84.5){vec3 a=vec3(s*.030,.046,.030),m=mix(a,w,.5)+vec3(s*.014,-.004,.012)*(.4+rowB.x);along_(p,n,w,m,a,1.);return;}
  float o=smoothstep(.05,.4,rowB.y),x=abs(p.x)/.135,f=(.9*sin(rowB.z-1.6*x)+.15)*(.5+.8*x);vec3 r=vec3(s*.050,.078,-.004);p=r+o*(vec3(s,0.,0.)*x*.135*cos(f)+vec3(0.,1.,0.)*x*.135*sin(f)+vec3(0.,0.,1.)*p.y);n=vec3(0.,1.,0.);}`
export function holdersOn(stage, { places, many = 5 }, { seed = 1 } = {}) {
  const rng = random('holders ' + seed), n = Math.min(many, places.length), rows = [0, 1, 2].map(() => new Float32Array(4 * n)), t = new Throng(stage, { name: 'holders', bodies: [holderBody(1), holderBody(0)], many: n, motion: HOLDER, rows: 3 }), free = places.map((_, i) => i).sort(() => rng() - .5), who = Array.from({ length: n }, (_, i) => { const at = free.pop(), [x, y, z, a] = places[at]; return { i, at, p: [x, y, z], v: [0, 0, 0], turn: a + (rng() < .5 ? 1 : -1) * TAU / 4, hides: 0, fly: 0, flap: rng(TAU), size: rng(.92, 1.15), wait: rng(1, 4), goal: 0, lean: 0, luck: rng(), air: null, far: 9 } }), mid = [0, 1, 2].map(k => places.reduce((s, p) => s + p[k], 0) / places.length)
  return { t, who, tend(_, { t: time, dt: passed, dark, guest, says }) {
    if (Math.hypot(guest.x - mid[0], guest.z - mid[2]) > 70) return { on: false }; const dt = hears(dark, guest.x, guest.z) ? 0 : passed, lamp = glares(dark.lamp); for (const w of who) {
      const dx = guest.x - w.p[0], dz = guest.z - w.p[2], far = w.far = Math.hypot(dx, dz); if (!w.air && far < 1.5 && guest.speed > .3 && w.hides < .5) { const best = [...free].sort((a, b) => Math.hypot(places[b][0] - guest.x, places[b][2] - guest.z) - Math.hypot(places[a][0] - guest.x, places[a][2] - guest.z)).slice(0, 4), to = best[Math.floor(rng() * best.length)]; if (to !== undefined) { free.splice(free.indexOf(to), 1); free.push(w.at); w.at = to; w.air = { t: 0 }; says?.push(['flap', ...w.p]) } }
      if (w.air) { w.air.t += dt; const g = places[w.at], d = [g[0] - w.p[0], g[1] + (w.air.t < .8 ? .9 : 0) - w.p[1], g[2] - w.p[2]], l = Math.hypot(...d) || 1, most = Math.min(4.6, .7 + 2.4 * l); for (const k of [0, 1, 2]) { w.v[k] += (d[k] / l * most - w.v[k]) * Math.min(1, 5 * dt); w.p[k] += w.v[k] * dt } w.turn += hold(short(Math.atan2(w.v[0], w.v[2]) - w.turn), -7 * dt, 7 * dt); w.fly = towards(w.fly, 1, dt, 9); w.flap += 62 * dt; w.hides = towards(w.hides, 0, dt, 8); if (l < .10 && w.air.t > .8) { w.air = null; w.p = g.slice(0, 3); w.v = [0, 0, 0]; w.lean = .5; w.turn = [g[3] + TAU / 4, g[3] - TAU / 4].sort((a, b) => Math.abs(short(a - w.turn)) - Math.abs(short(b - w.turn)))[0] } }
      else { const lit = lamp && far < 9; w.fly = towards(w.fly, 0, dt, 10); w.hides = towards(w.hides, lit ? 1 : 0, dt, lit ? 9 - 5 * w.luck : 2.2); w.lean = towards(w.lean, .06 * Math.sin(2.1 * time + 9 * w.luck), dt, 5); w.wait -= dt; if (w.wait < 0) { w.wait = rng(.8, 4); const side = places[w.at][3] + (Math.cos(places[w.at][3] + TAU / 4 - Math.atan2(dx, dz)) > 0 ? TAU / 4 : -TAU / 4); w.goal = !lit && far < 12 ? side + hold(short(Math.atan2(dx, dz) - side), -.7, .7) : side + rng(-.5, .5) } w.turn += hold(short(w.goal - w.turn) * 14, -9, 9) * dt; if (far < 7 && !lit) looks(dark, .5) }
      rows[0].set([w.p[0], w.p[2], w.turn, w.p[1]], 4 * w.i); rows[1].set([w.hides, w.fly, w.flap, w.size], 4 * w.i); rows[2].set([w.lean, 0, 0, 0], 4 * w.i)
    } t.put(rows, i => who[i].far < 7 ? 0 : 1); return { near: true }
  } }
}
export const holders = (where, how = {}) => keeper('holders', stage => [where].flat().map((q, i) => holdersOn(stage, q, { ...how, seed: (how.seed ?? 1) * 3 + i })), how.world)
// #endregion

// ---------------------------------------------------------------- the flock

// #region flock
// Two hundred and forty birds, very far away, of whom one sees no more than a stroke. They turn like smoke. When somebody has looked at them for some seconds they draw together, and there is an eye: a lid above, a lid below, a ring and a point. It looks at him, blinks once, and is birds again. The card alone knows where each of them is.
const bird = () => once('stroke of a bird', () => { const s = new Sheet(); for (const e of [1, -1]) { const a = s.vertex([0, 0, .16], 0, 0), b = s.vertex([0, 0, -.10], 0, 1), c = s.vertex([e * .5, 0, -.12], 1, .5); s.index.push(a, e > 0 ? c : b, e > 0 ? b : c) } return bodyOf([{ shape: shape('bird', () => s), limb: 1, dye: 0 }], [{ tint: 'foam', shade: 'foam', tone: 'white' }]) })          // white, because the sky is dark
const FLOCK = `uniform vec4 middle_,toward_;uniform float eye_,shut_;
Body live(){${here}float a=luck.x,c=luck.y,d=luck.z,t=time,k=smoothstep(.0,1.,clamp(eye_*1.5-.5*luck.w,0.,1.));float w=.23+.09*d,q=6.28318*(a*7.+t*w*.35),r=.35+.65*sqrt(c),h=.5*sin(.31*t+5.*a+3.*sin(.11*t))+.35*sin(.47*t+9.*c);
  vec3 s=vec3(sin(q)*r*(1.+.35*sin(.23*t+4.*d)),.42*h,cos(q)*r*.8);vec3 z=normalize(toward_.xyz),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);
  float u=a*2.-1.,o=1.-shut_;vec2 e;if(c<.36)e=vec2(u,.46*o*(1.-u*u)-.02);else if(c<.60)e=vec2(u,-.34*o*(1.-u*u)-.03);else if(c<.90){float v=6.28318*(a+.02*t);e=vec2(.33*cos(v),.33*sin(v));e.y=clamp(e.y,-.34*o*(1.-e.x*e.x)-.03,.46*o*(1.-e.x*e.x)-.02);}else{float v=6.28318*a;e=vec2(.11*cos(v),.11*sin(v))*sqrt(d);e.y*=o;}
  vec3 p=mix(s,x*e.x+y*e.y,k),m=mix(vec3(cos(q),.1*cos(.31*t+5.*a),-sin(q)),x*(c<.60?1.:.3)+y*.1,k);b.at=middle_.xyz+middle_.w*p;b.size=toward_.w*(.8+.5*d);b.beat=t*(9.+5.*d)+20.*a;face(b,normalize(m+vec3(1e-4)),mix(vec3(0.,1.,0.),z,.75*k));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){p.y+=abs(p.x)*.9*sin(b.beat);}`
export function flockOn(stage, { at, wide = 34, large = 2.1, many = 240 }, { seed = 1 } = {}) {
  const rng = random('flock ' + seed), t = new Throng(stage, { name: 'flock', bodies: [bird()], many, motion: FLOCK, luck: Float32Array.from({ length: 4 * many }, () => rng()), uniforms: { middle_: { x: at[0], y: at[1], z: at[2], w: wide, isVector4: true }, toward_: { x: 0, y: 0, z: 1, w: large, isVector4: true }, eye_: 0, shut_: 0 } }), S = { eye: 0, seen: 0, goes: 0, wait: rng(14, 30), out: 1 }
  return { t, S, tend(_, { dt: passed, dark, guest, hour }) {
    const h = ((hour % 24) + 24) % 24, dt = passed, dx = guest.x - at[0], dy = guest.y - at[1], dz = guest.z - at[2], far = Math.hypot(dx, dy, dz), day = h > 9.8 && h < 14.6; S.out = towards(S.out, day ? 0 : 1, dt, .4); if (S.out < .03 || far > 420) return { on: false }; const seen = Math.acos(hold((-dx * guest.look[0] - dy * guest.look[1] - dz * guest.look[2]) / far, -1, 1)) < .52; S.wait -= dt; S.seen = seen ? S.seen + dt : 0
    if (S.goes <= 0 && S.wait < 0 && S.seen > 2.4) S.goes = 7.5; if (S.goes > 0) { S.goes -= dt; if (S.goes <= 0) S.wait = rng(60, 130) } const u = 7.5 - S.goes, on = S.goes > 0 && u < 5.6 ? 1 : 0; S.eye = towards(S.eye, on, dt, on ? 1.5 : .8); if (on && u > 2) looks(dark, 3); const { middle_, toward_, eye_, shut_ } = t.U; eye_.value = S.eye; shut_.value = on ? Math.exp(-(((u - 4.1) / .22) ** 2)) : 0; Object.assign(toward_.value, { x: dx / far, y: dy / far, z: dz / far, w: large * S.out }); void middle_; return { near: true }
  } }
}
export const flock = (where, how = {}) => keeper('flock', stage => [flockOn(stage, where, how)], how.world)
// #endregion
