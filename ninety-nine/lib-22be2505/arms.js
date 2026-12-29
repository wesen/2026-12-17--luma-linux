// The arms of the one who lives under the black fields. Nobody has seen more of him. One takes them for roots at first, then for reeds, until all of them bend the same way, against the wind.
// They are smooth and black, with one thin line of light along the outer side, and on the inner side two rows of suckers, each like a button, with four small holes. The end of an arm is nearly always rolled up.
// An arm slides out of the water along its own line, the rolled-up end first, and goes back the same way. So a pose is a line, and out says how much of the arm lies on it already.
import { asks, mix, clamp, random } from './core.js'
import { plant, add, unit, cross, TAU } from './undergrowth.js'
import { tube } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'

// #region pose
// One arm: at: where it comes out of the water, [x, y, z]. turn: which way it reaches, in radians. far and high: where its hand would be, if it had one, seen from there. arch: how high it rises in between. long: from the bottom to the tip, thick: its radius where it is thickest.
// curl: how often the end is rolled up. sway: how lively it is, from 0 to 1. phase: a number of its own. hand: at this share of its length the end begins that can roll up.
export const HAND = .60
const bez = (a, b, c, d, v) => { const w = 1 - v; return w * w * w * a + 3 * w * w * v * b + 3 * w * v * v * c + v * v * v * d }, slope = (a, b, c, d, v) => { const w = 1 - v; return 3 * w * w * (b - a) + 6 * w * v * (c - b) + 3 * v * v * (d - c) }
// An arch below 0 means that it stands upright, as a young shoot does, and its end rolls inwards from there.
const line = (o, v) => { const tall = o.arch < 0, X = tall ? [0, 0, .6 * o.far, o.far] : [0, -.10 * o.far, .92 * o.far, o.far], Y = tall ? [0, .35 * o.high, .70 * o.high, o.high] : [0, 1.10 * o.arch, o.high + 1.05 * o.arch, o.high]; if (v <= 0) return [0, v * (o.hand ?? HAND) * o.long, 0, 1]; const tx = slope(...X, v), ty = slope(...Y, v), l = Math.hypot(tx, ty) || 1; return [bez(...X, v), bez(...Y, v), tx / l, ty / l] }
// How high must it rise, so that its length fits between the water and this place? It has no bones, but it does not get longer.
export function archOf(long, far, high, hand = HAND) { let a = 0, b = long; const of = arch => { let s = 0, x = 0, y = 0; for (let i = 1; i <= 24; i++) { const [p, q] = line({ far, high, arch, long, hand }, i / 24); s += Math.hypot(p - x, q - y); x = p; y = q } return s }; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (of(m) < hand * long) a = m; else b = m } return (a + b) / 2 }
// The middle of the arm at u, 0 at the bottom and 1 at the tip, at this time.
export function middle(o, u, time = 0) {
  const { at, turn, out = 1, long, sway = .3, phase = 0, hand = HAND } = o, live = { ...o, arch: o.arch * (1 + .07 * sway * Math.sin(.7 * time + phase)) }, k = Math.max(.05, (o.curl ?? .9) + .16 * sway * Math.sin(.5 * time + 2 * phase)); let x, y
  if (u <= hand) [x, y] = line(live, (u - 1 + out) / hand)
  else { const [cx, cy, tx, ty] = line(live, (hand - 1 + out) / hand), w = (u - hand) / (1 - hand), less = .8 * Math.min(1, k), r0 = (1 - hand) * long / (TAU * k * (1 - less / 2)), a = TAU * k * w, r = r0 * (1 - less * w), nx = ty, ny = -tx; x = cx + nx * r0 - nx * r * Math.cos(a) + tx * r * Math.sin(a); y = cy + ny * r0 - ny * r * Math.cos(a) + ty * r * Math.sin(a) }
  const side = .055 * sway * long * u * u * (Math.sin(5 * u - 1.1 * time + phase) - .5 * Math.sin(phase - 1.1 * time)), s = Math.sin(turn), c = Math.cos(turn); return [at[0] + x * s + side * c, at[1] + y, at[2] + x * c - side * s]
}
// How thick it is there. It gets thinner evenly, and a slow swelling goes along it, as when somebody swallows.
export const girth = (o, u, time = 0) => o.thick * (Math.max(0, 1 - u) ** .74 * (1 + .05 * (o.sway ?? .3) * Math.sin(17 * u - 1.6 * time + (o.phase ?? 0))) + .02)
// The middle, the way it goes, across (n) and towards the inner side (q). Whoever wants to put something into its rolled-up end asks for u = .93.
export function frameAt(o, u, time = 0) { const p = middle(o, u, time), e = .004, d = unit(add(middle(o, Math.min(1, u + e), time), middle(o, Math.max(0, u - e), time), -1)), N = [Math.cos(o.turn), 0, -Math.sin(o.turn)], k = N[0] * d[0] + N[1] * d[1] + N[2] * d[2], n = unit(add(N, d, -k)); return { p, d, n, q: cross(n, d), r: girth(o, u, time) } }
// #endregion

// #region body
// The arm, stretched out: y goes from 0 to 1 along it, and x and z are shares of its thickness. +z is the inner side. fine: 2 for whoever stands before it, 1, or 0 for the far side of a field.
// Along the outer side lies the line of light, a little to one side, and it is a thing of its own, so that it never breaks.
const RATIO = .036, thin = u => Math.max(0, 1 - u) ** .74 + .02
function buttons(n, corners, holes) {
  const list = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const u = mix(.16, .975, ((i + (s > 0 ? .5 : 0)) / n) ** .92), a = s * .42, size = .36 * (1 - .25 * u), d = [Math.sin(a), Math.cos(a)], e = [Math.cos(a), -Math.sin(a)], P = (x, y, h) => [d[0] * (1 + h) + e[0] * x * size, u + y * size * thin(u) * RATIO, d[1] * (1 + h) + e[1] * x * size], ring = (r, h) => Array.from({ length: corners }, (_, q) => P(r * Math.cos(q / corners * TAU), r * Math.sin(q / corners * TAU), h)), rim = ring(1, .02), top = ring(.86, .15), low = ring(.60, .10), mid = P(0, 0, .10)
    for (let q = 0; q < corners; q++) { const j = (q + 1) % corners; if (holes) { list.push([1, rim[q], rim[j], top[q]], [1, rim[j], top[j], top[q]], [1, top[q], top[j], low[q]], [1, top[j], low[j], low[q]]); list.push([1, low[q], low[j], mid]) } else list.push([1, rim[q], rim[j], mid]) }
    if (holes) for (let q = 0; q < 4; q++) { const b = q * TAU / 4 + .78, x = .26 * Math.cos(b), y = .26 * Math.sin(b), h = .115, w = .10; list.push([0, P(x - w, y - w, h), P(x + w, y - w, h), P(x + w, y + w, h)], [0, P(x - w, y - w, h), P(x + w, y + w, h), P(x - w, y + w, h)]) }
  } return list
}
const light = n => Array.from({ length: n }, (_, j) => { const [a, b] = [.02 + .95 * j / n, .02 + .95 * (j + 1) / n], w = .055, c = Math.PI + .62, P = (v, u) => [1.03 * Math.sin(c + v), u, 1.03 * Math.cos(c + v)]; return [[P(-w, a), P(w, a), P(w, b)], [P(-w, a), P(w, b), P(-w, b)]] }).flat()
const PAINTS = [{ tint: 'ink', shade: 'ink', fade: 'ink' }, { tint: 'straw', shade: 'stain', fade: 'straw' }, { tint: 'foam', shade: 'foam', fade: 'foam', tone: 'white' }]          // tone white: the line is there in every light (ninetynine.js)
const pieces = fine => { const all = [[], []]; for (const [d, ...t] of fine > 1 ? buttons(17, 9, true) : fine ? buttons(12, 5, false) : []) all[d].push(t); return [{ shape: tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], () => 1).sides([5, 7, 11][fine]).steps([14, 32, 68][fine]), dye: 0, limb: 1 }, ...all.map((t, dye) => ({ shape: { triangles: t, along: p => p[1] }, dye, limb: 1 })).filter(p => p.shape.triangles.length), { shape: { triangles: light([12, 28, 60][fine]), along: p => p[1] }, dye: 2, limb: 1 }] }
export { PAINTS }
export const armBody = fine => bodyOf(pieces(fine), PAINTS)
// #endregion

// #region one
// One arm as a thing for the shelf. It lies in this pose until somebody gives it another one.
// grow: this pose as a surface, for a sheet (undergrowth.js). fine: 2, 1 or 0.
export function grow(bed, pose, fine, time = 0) {
  const b = typeof fine === 'number' ? armBody(fine) : fine, n = b.position.length / 3, frames = new Map(), at = u => { const key = Math.round(u * 4096); if (!frames.has(key)) frames.set(key, frameAt(pose, key / 4096, time)); return frames.get(key) }, first = bed.along.length
  for (let i = 0; i < n; i++) { const [x, u, z] = b.position.subarray(3 * i, 3 * i + 3), f = at(clamp(u)); bed.dye(['ink', 'straw', 'foam'][b.dye[i]]).vertex(add(add(f.p, f.n, x * f.r), f.q, z * f.r), b.raw[2 * i] * pose.long, b.raw[2 * i + 1]) } for (const i of b.index) bed.index.push(first + i)
}
export const arm = asks('kit.arm', { long: 6, thick: .20, far: 2.2, high: 1.0, curl: 1.1, out: 1, sway: .35 }, o => plant('arm', 3, o, (bed, k) => {
  const pose = { at: [0, 0, 0], turn: 0, far: o.far, high: o.high, long: o.long, thick: o.thick, curl: o.curl * bed.rng(.85, 1.15), out: o.out, sway: o.sway, phase: k * 2.1 }; pose.arch = archOf(o.long, o.far, o.high); grow(bed, pose, [2, 1, 0, 0][bed.level])
}, p => p.marks('plain').tint('ink').shade('ink').sway(0)))
// #endregion

// #region card
// The same lines once more for the card. rowA: at, turn. rowB: far, high, arch, out. rowC: long, thick, curl, phase. rowD: sway, how much of it lies in the light, and where its end begins (hand).
const ARMS = `
#define HAND_ rowD.z
const float TAU_=6.2831853;
float bez_(vec4 p,float v){float w=1.-v;return dot(p,vec4(w*w*w,3.*w*w*v,3.*w*v*v,v*v*v));}
float slope_(vec4 p,float v){float w=1.-v;return 3.*w*w*(p.y-p.x)+6.*w*v*(p.z-p.y)+3.*v*v*(p.w-p.z);}
vec4 line_(float arch,float v){if(v<=0.)return vec4(0.,v*HAND_*rowC.x,0.,1.);bool tall=arch<0.;vec4 X=tall?vec4(0.,0.,.6*rowB.x,rowB.x):vec4(0.,-.10*rowB.x,.92*rowB.x,rowB.x),Y=tall?vec4(0.,.35*rowB.y,.70*rowB.y,rowB.y):vec4(0.,1.10*arch,rowB.y+1.05*arch,rowB.y);return vec4(bez_(X,v),bez_(Y,v),normalize(vec2(slope_(X,v),slope_(Y,v))+vec2(1e-6)));}
vec3 middle_(float u){
  float w_=rowD.x,ph=rowC.w,arch=rowB.z*(1.+.07*w_*sin(.7*time+ph)),k=max(.05,rowC.z+.16*w_*sin(.5*time+2.*ph)),L=rowC.x;vec2 m;
  if(u<=HAND_)m=line_(arch,(u-1.+rowB.w)/HAND_).xy;
  else{vec4 c=line_(arch,(HAND_-1.+rowB.w)/HAND_);float w=(u-HAND_)/(1.-HAND_),less=.8*min(1.,k),r0=(1.-HAND_)*L/(TAU_*k*(1.-.5*less)),a=TAU_*k*w,r=r0*(1.-less*w);vec2 n=vec2(c.w,-c.z);m=c.xy+n*r0-n*r*cos(a)+c.zw*r*sin(a);}
  float side=.055*w_*L*u*u*(sin(5.*u-1.1*time+ph)-.5*sin(ph-1.1*time)),s=sin(rowA.w),c=cos(rowA.w);return vec3(m.x*s+side*c,m.y,m.x*c-side*s);
}
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.at=rowA.xyz;if(rowB.w<.02)b.show=0.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float u=clamp(p.y,0.,1.),e=.004,r=rowC.y*(pow(max(0.,1.-u),.74)*(1.+.05*rowD.x*sin(17.*u-1.6*time+rowC.w))+.02);vec3 N=vec3(cos(rowA.w),0.,-sin(rowA.w)),d=normalize(middle_(min(1.,u+e))-middle_(max(0.,u-e))),s=normalize(N-d*dot(N,d)),q=cross(s,d);
  // The line of light is never thinner than a point of the picture.
  float far_=length(b.at+vec3(0.,1.,0.)-eye),wide=1.;if(dye_>1.5)wide=max(1.,.9*perPixel*far_/max(.055*r,1e-4));vec2 c=p.xz;if(wide>1.){vec2 m=normalize(vec2(sin(3.7615927),cos(3.7615927)))*1.03;c=m+(c-m)*min(wide,9.);}
  p=middle_(u)+(s*c.x+q*c.y)*r;n=normalize(s*n.x+q*n.z+d*n.y);
}`
// #endregion

// #region arms
const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), turnTo = (a, b) => ((b - a + 3 * Math.PI) % TAU + TAU) % TAU - Math.PI
// Many arms, in one order for each of three distances. comes: such an arm stays under the water until somebody is nearer than so many meters. spots: [{ at: [x, y, z], turn, far, high, long, thick, curl, out }]: at lies on the surface of the water, and the rest is the pose to which an arm always goes back.
// Every arm has goals, and it goes there slowly: arm.to = { turn, far, high, curl, out, sway }. Whoever gives them a will writes these (behave(arm, { … }), for every arm that is near). Without a will they do what they do by themselves:
//   they sway, all of them alike. Light makes them roll up and slide back, very slowly, and in the dark they come again. Somebody who stands still in the dark for a while has all of them bent towards him, against the wind.
// reach(arm, [x, y, z]): the beginning of the rolled-up end goes there, as far as its length allows. hold(arm): where something lies that it holds, { p, d, n, q, r } in the world.
// bodies and name: the same lines carry other bodies as well, such as the shoots of a fern (oddgreen.js).
export function armsOn(stage, spots, { seed = 1, behave = null, bodies = null, name = 'arms', rate = 1 } = {}) {
  const rng = random('arms ' + seed), many = Math.max(1, spots.length), rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name, bodies: bodies ?? [2, 1, 0].map(armBody), many, motion: ARMS, rows: 4 }); let clock = 0
  const list = spots.map(s => { const o = { turn: rng(TAU), far: 1.4, high: .9, long: 5, thick: .16, curl: rng(.8, 1.4), out: 1, sway: .35, phase: rng(-.4, .4), hand: HAND, ...s }; return { ...o, home: { turn: o.turn, far: o.far, high: o.high, curl: o.curl, out: o.out, sway: o.sway }, to: {}, arch: o.tall ? -1 : archOf(o.long, o.far, o.high, o.hand), out: 0, lit: 0, wait: rng(2, 9), slow: rng(.8, 1.2), near: 1e9 } })
  // A small bell: everybody within hearing holds still and listens (dark.rung, gifts.js). After somebody has combed her, all of them sleep under the water for a minute (dark.hush).
  const own = (a, { t: time, dt, guest, dark }) => {
    const f = a.out > .1 ? middle(a, Math.max(.05, 1 - .8 * a.out), clock) : a.at; a.lit = towards(a.lit, dark?.lit?.(...f) ?? 0, dt, 2.5); a.wait = a.lit > .25 ? 4 + 5 * a.slow : Math.max(0, a.wait - dt); const still = (guest.still ?? 0) > 3 && a.lit < .1 && a.near < 26, side = Math.atan2(guest.x - a.at[0], guest.z - a.at[2])
    const r = dark?.rung, listens = r && time - r.t < r.long && time >= r.t && Math.hypot(a.at[0] - r.at[0], a.at[2] - r.at[2]) < 45, sleeps = dark?.hush && time - dark.hush.t < dark.hush.long && time >= dark.hush.t
    if (a.comes && a.near > a.comes) { Object.assign(a.to, a.home, { out: 0 }); return }          // nobody is near, so nobody has to see them
    Object.assign(a.to, a.home, { out: a.lit > .25 ? .12 * a.home.out : a.wait > 0 ? Math.min(a.out, a.home.out) : a.home.out, curl: a.home.curl + .7 * a.lit, turn: still || listens ? side : a.home.turn, sway: still || listens ? .04 : a.home.sway }); if (sleeps) a.to.out = 0
  }
  return { t, list, reach(a, [x, y, z]) { const dx = x - a.at[0], dz = z - a.at[2]; a.to.turn = Math.atan2(dx, dz); a.to.far = Math.min(Math.hypot(dx, dz), .55 * a.long); a.to.high = clamp(y - a.at[1], -.5, .5 * a.long) }, hold: (a, u = .93) => frameAt(a, u, clock), tend(_, { t: time, dt, fresh, guest, dark }) {
    clock = time; let near = false; list.forEach((a, i) => {
      a.near = Math.hypot(a.at[0] - guest.x, a.at[2] - guest.z); if (a.near < 90) { own(a, { t: time, dt, guest, dark }); behave?.(a, { t: time, dt, fresh, guest, dark }); const k = fresh ? 1 : 0, go = (name, pace) => { a[name] = k ? a.to[name] : towards(a[name], a.to[name], dt, pace * a.slow * rate) }; a.turn += turnTo(a.turn, a.to.turn) * (k || 1 - Math.exp(-.35 * dt)); go('out', a.to.out < a.out ? .55 : .22); go('curl', .8); go('sway', .7); const was = a.far + 7 * a.high; go('far', .5); go('high', .5); if (!a.tall && (k || Math.abs(a.far + 7 * a.high - was) > 1e-4)) a.arch = archOf(a.long, a.far, a.high, a.hand) }
      if (a.near < 40) near = true; rows[0].set([...a.at, a.turn], 4 * i); rows[1].set([a.far, a.high, a.arch, a.out], 4 * i); rows[2].set([a.long, a.thick, a.curl, a.phase], 4 * i); rows[3].set([a.sway, a.lit, a.hand, 0], 4 * i)
    }); t.put(rows, i => { const a = list[i]; return !a || a.near > 260 ? -1 : a.near < 9 + 40 * a.thick ? 0 : a.near < 34 + 60 * a.thick ? 1 : 2 }); return { near }
  } }
}
// The same as a part of the world. how: { behave, world }.
export const arms = (spots, how = {}) => keeper(how.name ?? 'arms', stage => [armsOn(stage, spots, how)], how.world)
// #endregion
export const works = { arm }
