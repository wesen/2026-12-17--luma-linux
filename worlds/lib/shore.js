// The edge of the sea at the landing. Small waves run up the sand and back again. Each of them leaves tiny ones behind who want to be in the wet sand before the next one comes, and gliders walk along the edge of the water and pick them up: on two thin legs, down behind the wave that goes, and up again before the one that comes, as if they did not want to get wet feet.
// When somebody comes too near, all of them fly up as one, out over the water in a bow, and come down farther along. Whoever stands still has them around his feet after a while.
// extent() says for every place and every moment how far the water reaches. The card draws the waves with it, the tiny ones hide from it, and the gliders run from it.
import { random } from './core.js'
import { orb, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { MARCHES } from './marcher.js'
import { hold, lerp, soft, TAU } from './earth.js'

const fract = v => v - Math.floor(v), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), short = a => Math.atan2(Math.sin(a), Math.cos(a)), steps = (v, goal, most) => v + hold(goal - v, -most, most)

// #region beach
// The line where the land goes into the sea, as points with equal steps: x, z, and the way up the beach. It is looked for from the middle of the region outwards. from, to: how far along the region, in meters. null: this coast is a cliff.
export const BEACH = { region: 'landing', from: -44, to: 42 }
export function beachOf(world, { n = 256 } = {}) {
  const place = world.places.find(p => p.key === BEACH.region); if (!place?.place) return null; const high = (x, z) => world.tables.height.at(x, z), rough = []
  for (let u = BEACH.from; u <= BEACH.to; u += 1) { let v = 62, at = null; while (v > -12) { const [x, z] = place.place(u, v); if (high(x, z) > .02) { at = [x, z, v]; break } v -= .25 } if (at && at[2] < 60 && (!rough.length || Math.hypot(at[0] - rough.at(-1)[0], at[1] - rough.at(-1)[1]) < 6)) rough.push(at.slice(0, 2)); else if (rough.length > 40) break; else rough.length = 0 }
  if (rough.length < 40) return null; let line = rough; for (let k = 0; k < 6; k++) line = line.map((p, i) => i && i < line.length - 1 ? [0, 1].map(c => (line[i - 1][c] + 2 * p[c] + line[i + 1][c]) / 4) : p)
  const sum = [0]; for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = sum.at(-1), rows = []; let j = 1
  for (let k = 0; k < n; k++) { const s = long * k / (n - 1); while (j < line.length - 1 && sum[j] < s) j++; const t = (s - sum[j - 1]) / (sum[j] - sum[j - 1] || 1); rows.push([lerp(line[j - 1][0], line[j][0], t), lerp(line[j - 1][1], line[j][1], t)]) }
  // Which way is up the beach? Across the line, to the side where the land rises.
  const table = rows.map(([x, z], k) => { const a = rows[Math.max(0, k - 4)], b = rows[Math.min(n - 1, k + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (high(x + 2 * nx, z + 2 * nz) < high(x - 2 * nx, z - 2 * nz)) { nx = -nx; nz = -nz } return [x, z, nx, nz] })
  const at = (s, up, out = [0, 0]) => { const q = hold(s / long) * (n - 1), i = Math.min(n - 2, Math.floor(q)), f = q - i, a = table[i], b = table[i + 1]; out[0] = lerp(a[0], b[0], f) + up * lerp(a[2], b[2], f); out[1] = lerp(a[1], b[1], f) + up * lerp(a[3], b[3], f); return out }
  // The nearest place of the line for a point, and how far up the beach it is.
  const seen = (x, z) => { let best = 0, least = 1e9; table.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < least) { least = d; best = i } }); const p = table[best]; return { s: long * best / (n - 1), up: (x - p[0]) * p[2] + (z - p[1]) * p[3], far: least } }
  return { long, table, at, seen, middle: table[n >> 1] }
}
// #endregion

// #region waves
// How many meters up the beach does the water reach, at the place s and the moment t? It runs up quickly, and back slowly. No wave is as large as the last one, and none arrives everywhere at once.
const EVERY = 6.4, lot = k => fract(Math.sin(k * 12.9898) * 43758.547)
export const extent = (s, t) => { const q = t / EVERY + .55 * Math.sin(s * .043) + .16 * Math.sin(s * .19 + 1.3), k = Math.floor(q), f = q - k, big = .9 + 1.9 * lot(k + 17) + .35 * Math.sin(s * .31 + k * 2.4), run = f < .27 ? Math.sin(Math.PI / 2 * f / .27) : Math.cos(Math.PI / 2 * Math.min(1, (f - .27) / .58)) ** 1.3; return Math.max(0, big * run) }
const WAVES = `
uniform vec4 beach_;
float lot(float k){return fract(sin(k*12.9898)*43758.547);}
float extent(float s,float t){float q=t/${EVERY.toFixed(1)}+.55*sin(s*.043)+.16*sin(s*.19+1.3),k=floor(q),f=q-k,big=.9+1.9*lot(mod(k+17.,512.))+.35*sin(s*.31+k*2.4),run=f<.27?sin(1.5708*f/.27):pow(max(0.,cos(1.5708*min(1.,(f-.27)/.58))),1.3);return max(0.,big*run);}
vec3 up_the(float s,float a){vec4 c=way(0.,s/beach_.x);vec2 w=c.xy+c.zw*a;return vec3(w.x,max(land(w),0.),w.y);}`
// A thin sheet of water that lies on the sand, with a white edge.
export const SURF = WAVES + `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float s=p.x*beach_.x,e=extent(s,time)+.10*sin(s*2.7+time*.9)+.06*sin(s*7.1-time*1.7),a=mix(-.85-.25*sin(s*.8+time*.5),max(.02,e),p.z);p=up_the(s,a);p.y+=limb>1.5?.05:.034;n=vec3(0.,1.,0.);}`
const strip = (long, rows) => { const at = (i, j) => [i / long, 0, rows[j]], out = []; for (let i = 0; i < long; i++) for (let j = 0; j < rows.length - 1; j++) out.push([at(i, j), at(i, j + 1), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i + 1, j)]); return { triangles: out, along: ([, , z]) => z } }
export const surfBodies = () => [170, 60].map(n => bodyOf([{ shape: strip(n, [0, .5, .93]), limb: 1, tint: 'mint', fade: 'water', shade: 'deep', marks: 'veil' }, { shape: strip(n, [.93, 1]), limb: 2, tint: 'foam', fade: 'foam', shade: 'haze', tone: 'white', glow: .2 }]))
// Tiny ones that the wave has left behind. They run after it for a moment, and then they dig themselves in.
export const CRUMBS = WAVES + `
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float s=luck.w*beach_.x,q=time/${EVERY.toFixed(1)}+.55*sin(s*.043)+.16*sin(s*.19+1.3),k=floor(q),f=q-k,most=.9+1.9*lot(mod(k+17.,512.))+.35*sin(s*.31+k*2.4),a=most*(.25+.65*luck.x),e=extent(s,time);
  float free=e<a&&f>.27?1.:0.,ran=max(0.,f-.27-.58*(luck.x*-.55+.72))*${EVERY.toFixed(1)};b.show=free*step(ran,2.6+luck.y)*step(lot(k+luck.z*91.),.7);if(b.show<=0.)return b;
  vec3 w=up_the(s+.4*sin(luck.z*40.+ran*2.),a-.55*ran*(.4+.6*luck.y));b.at=w+vec3(0.,.012-.05*smoothstep(2.,2.6+luck.y,ran),0.);vec4 c=way(0.,luck.w);face(b,vec3(-c.z,0.,-c.w)+.7*vec3(sin(ran*3.+luck.x*9.),0.,cos(ran*3.+luck.y*9.)),vec3(0.,1.,0.));b.size=.13+.07*luck.y;b.glow=.4;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export const crumbBodies = () => [bodyOf([{ shape: [[[0, .5, 0], [.4, .05, .5], [-.4, .05, .5]], [[0, .5, 0], [-.4, .05, .5], [-.3, .05, -.5]], [[0, .5, 0], [-.3, .05, -.5], [.3, .05, -.5]], [[0, .5, 0], [.3, .05, -.5], [.4, .05, .5]]], tint: 'flower', shade: 'wine', fade: 'light', glow: [0, .4] }])]
// #endregion

// ---------------------------------------------------------------- the gliders

// #region gliders
// A small flock. Each of them wants to be where the water has just been. What they do as a flock is one decision: whether to stay or to go.
export function gliders(world, beach, { many = 9, seed = 1 } = {}) {
  const rng = random('gliders' + seed), rows = [0, 1, 2].map(() => new Float32Array(4 * many)), height = (x, z) => Math.max(0, world.tables.height.at(x, z)), who = Array.from({ length: many }, (_, i) => ({ off: (i - (many - 1) / 2) * 1.5 + rng(-.8, .8), lag: rng(0, .55), own: rng(TAU), size: rng(.88, 1.12), luck: rng(), s: 0, a: 0, x: 0, z: 0, y: 0, turn: 0, phase: rng(), step: 0, neck: 0, wing: 0, bank: 0 })), spot = [0, 0]
  const g = { s: 0, go: 1, mode: 'walks', from: 0, to: 0, begun: 0, calm: 0 }, plan = t => { const span = beach.long - 26, q = (t * .16 + 40 * seed) % (2 * span); return 13 + (q < span ? q : 2 * span - q) }          // up and down the beach, if nobody disturbs them
  // food: something better than tiny ones lies on the beach, at this place.
  function tend({ t, dt, fresh, guest, food = null }) {
    const goal = food === null ? plan(t) : hold(food, 8, beach.long - 8); if (fresh) { g.s = goal; g.mode = 'walks'; for (const w of who) { w.s = hold(g.s + w.off, 1, beach.long - 1); w.a = extent(w.s, t) + .4; w.step = w.wing = w.neck = 0; beach.at(w.s, w.a, spot);[w.x, w.z] = spot; w.y = 0 } }
    let near = 1e9, first = 0; who.forEach((w, i) => { const d = guest.far(w.x, w.z); if (d < near) { near = d; first = i } })
    if (g.mode === 'walks') {
      const dir = food === null ? Math.sign(plan(t + .5) - plan(t)) || 1 : 0; g.s = towards(g.s, goal, dt, food === null ? .02 : .12) + dir * .1 * dt; g.s = hold(g.s, 8, beach.long - 8)
      if (near < 7.5 && guest.speed > .6 && guest.still < 2 || near < 1.4 && guest.still < 6) {          // too near: away from him, but not beyond the end of the beach
        const at = beach.seen(guest.x, guest.z).s, side = g.s === at ? 1 : Math.sign(g.s - at); let to = g.s + side * 27; if (to < 9 || to > beach.long - 9) to = at - side * 26; g.from = g.s; g.to = hold(to, 9, beach.long - 9); g.mode = 'flies'; g.begun = t; for (const w of who) { w.s0 = w.s; w.a0 = w.a; w.wait = .05 + .055 * Math.hypot(w.x - who[first].x, w.z - who[first].z) + .12 * w.lag }
      }
    }
    const lasts = 5.6; if (g.mode === 'flies' && t - g.begun > lasts + 1.2) { g.mode = 'walks'; g.s = g.to } const flown = g.mode === 'flies'
    who.forEach((w, i) => {
      const ox = w.x, oz = w.z, oy = w.y; let bank = 0, wing = 0, neck = 0
      const q = flown ? hold((t - g.begun - w.wait) / lasts) : 0
      if (flown && q > 0) {
        // Out over the water and back to the sand, everybody on the same bow, a little apart.
        const s1 = hold(g.to + w.off, 1, beach.long - 1), k = q * q * (3 - 2 * q); w.s = lerp(w.s0, s1, k); w.a = lerp(w.a0, extent(s1, g.begun + w.wait + lasts) + .5, k) - (8.5 + .9 * Math.sin(w.own)) * Math.sin(Math.PI * k); w.y = (2.6 + .7 * w.luck) * Math.sin(Math.PI * q) ** .7 + .25 * Math.sin(2.1 * t + w.own) * Math.sin(Math.PI * q); wing = soft(0, .05, q) * soft(1, .955, q); bank = -.75 * Math.sin(TAU * q) * Math.sign(g.to - g.from || 1); w.step = 0
      } else if (!flown || q === 0) {
        // Where will the water be in a moment? Up before it, down behind it, and it never hurries more than it has to.
        const dir = .5 * Math.sin(.23 * t + w.own), s = hold(g.s + w.off + 1.1 * dir, 1, beach.long - 1), edge = Math.max(extent(w.s, t + .15), extent(w.s, t + .55 + .3 * w.lag)), falls = extent(w.s, t + .3) < extent(w.s, t), want = edge + .22 + .4 * w.luck, run = want > w.a ? 3.1 : 1.5; w.a = steps(w.a, want, run * dt); w.s = steps(w.s, s, .8 * dt); w.y = 0
        neck = falls && Math.abs(want - w.a) < .5 ? soft(.35, .75, Math.sin((3.1 + .9 * w.luck) * t + 7 * w.own)) : 0
      }
      beach.at(w.s, w.a, spot); w.x = spot[0]; w.z = spot[1]; const e = guest.far(w.x, w.z); if (!flown && e < .8) { w.x += (w.x - guest.x) / (e || 1) * (.8 - e); w.z += (w.z - guest.z) / (e || 1) * (.8 - e) }
      const vx = dt > 0 && !fresh ? (w.x - ox) / dt : 0, vz = dt > 0 && !fresh ? (w.z - oz) / dt : 0, v = Math.hypot(vx, vz), vy = dt > 0 && !fresh ? (w.y - oy) / dt : 0; if (v > .12) w.turn += short(Math.atan2(vx, vz) - w.turn) * (1 - Math.exp(-(flown ? 9 : 7) * dt))
      w.step = towards(w.step, w.y > .05 ? 0 : soft(.1, 1.2, v), dt, 10); w.phase = fract(w.phase + v * dt / .42); w.neck = towards(w.neck, neck, dt, 13); w.wing = towards(w.wing, wing, dt, 11); w.bank = towards(w.bank, bank, dt, 5)
      rows[0].set([w.x, w.z, w.turn, w.y], 4 * i); rows[1].set([w.phase, w.step, w.neck, w.wing], 4 * i); rows[2].set([w.bank, hold(vy / Math.max(1.5, v), -.8, .8), w.size, w.own], 4 * i)
    }); return { rowA: rows[0], rowB: rows[1], rowC: rows[2], flown }
  }
  return { key: 'gliders', of: BEACH.region, bodies: gliderBodies(), many, motion: GLIDERS, rows: 3, luck: null, who, state: g, tend, plan, height }
}
export const GLIDERS = `
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowC.z;float s=rowB.x*6.2832,g=max(land(rowA.xy),0.);b.at=vec3(rowA.x,g+rowA.w+b.size*(.40+.018*abs(sin(s))*rowB.y-.10*rowB.z),rowA.y);
  vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z));f.y=mix(-.06-.30*rowB.z,rowC.y,rowB.w);vec3 side=vec3(f.z,0.,-f.x);face(b,f,vec3(0.,1.,0.)+side*rowC.x*rowB.w);b.beat=sin(time*(17.+2.*sin(rowC.w))+rowC.w*5.);b.pose=rowB.w;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float k=limb<1.5?0.:.5,q=fract(rowB.x+k),w=q<.55?.5-q/.55:-.5+(q-.55)/.45,up=q<.55?0.:sin(3.1416*(q-.55)/.45);vec3 foot=vec3(hip.x*1.25,-.40+.10*up*rowB.y+.10*rowB.z,hip.z+.17*w*rowB.y),knee=mix(hip,foot,.5)+vec3(0.,.02,-.07);foot=mix(foot,vec3(hip.x*.6,-.02,-.42),b.pose);knee=mix(knee,vec3(hip.x*.6,-.05,-.22),b.pose);along_(p,n,hip,knee,foot,1.);}
  else if(limb<4.5){float s=limb<3.5?1.:-1.,open=b.pose,a=mix(1.36,.18-.72*b.beat*open,open),far=abs(p.x);turned(p,n,hip,vec3(0.,0.,1.),s*a);if(open<.5){p.x*=.55;p.z-=.14*far*(1.-open);}p.z-=.10*far*far*open;}
  else if(limb<5.5){float d=rowB.z*(1.-b.pose);vec3 h=vec3(0.,mix(mix(.27,-.30,d),.03,b.pose),mix(mix(.17,.30,d),.42,b.pose));if(hip.y>.5){along_(p,n,vec3(0.,.05,.13),mix(vec3(0.,.05,.13),h,.5)+vec3(0.,.02,mix(.07,-.02,b.pose)),h,1.);}else{turned(p,n,vec3(0.),vec3(1.,0.,0.),mix(.15+1.15*d,0.,b.pose));p+=h;}}
  else p.y+=.10*b.pose*b.beat*max(0.,-p.z-.2)*-.4;
}`
const straw = (r0, r1, sides, rings) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(rings)
const wingOf = s => { const q = [[.03, .02, .16], [.34, .03, .22], [.74, 0, .02], [.40, .01, -.12], [.04, .02, -.14]].map(([x, y, z]) => [s * x, y, z]); return { triangles: [[q[0], q[1], q[4]], [q[1], q[3], q[4]], [q[1], q[2], q[3]]], along: ([x]) => hold(Math.abs(x) / .74) } }
export const gliderBodies = () => [[9, 7, 5, 4, 1], [5, 4, 3, 2, 0]].map(([sides, rings, thin, long, detail]) => bodyOf([
  { shape: tube([[0, .03, .2], [0, .04, .08], [0, .02, -.12], [0, .0, -.30], [0, .0, -.52]], u => .012 + .085 * Math.sin(Math.PI * Math.min(1, u * 1.35 + .1))).sides(sides).steps(rings), limb: 6, marks: 'skin', tint: 'foam', shade: 'slate', fade: 'flower' },
  ...[[.045, -.03, .0], [-.045, -.03, 0]].map((hip, i) => ({ shape: straw(.011, .007, 3, long), limb: 1 + i, hip, dye: 1, tint: 'red', shade: 'wine', tone: 'black' })),
  ...[1, -1].map((s, i) => ({ shape: wingOf(s), at: [0, 0, 0], limb: 3 + i, hip: [.04 * s, .07, 0], dye: 2, marks: 'leaf', tint: 'petal', fade: 'red', shade: 'wine', tone: 'strokes' })),
  { shape: straw(.034, .020, thin, long), limb: 5, hip: [0, 1, 0], dye: 0, tint: 'foam' }, { shape: orb({ size: .085, detail }), size: [.8, .9, 1.25], limb: 5, hip: [0, 0, 0], dye: 0, tint: 'foam' }, { shape: turned([[.017, 0], [.010, .09], [0, .20]]).sides(4).steps(2), tilt: 96, at: [0, -.01, .04], limb: 5, hip: [0, 0, 0], dye: 1, tint: 'red' },
], [{ marks: 'skin', tint: 'foam', shade: 'slate', fade: 'flower' }, { tint: 'red', shade: 'wine', tone: 'black' }, { marks: 'leaf', tint: 'petal', fade: 'red', shade: 'wine', tone: 'strokes' }]))
// #endregion

// ---------------------------------------------------------------- what the sea has brought

// #region stranded
// In the night the sea lays medusas on the sand that have drifted too far out. The gliders are there first, and then the marchers come out of the water, one after the other. They stand around it in a ring, and each of them goes back with a crumb. Before noon there is nothing left but threads.
export const lies = hour => soft(4.4, 5.3, hour) * soft(10.8, 6.2, hour)          // how much of it is left at this hour
export function stranded(beach, { many = 3, each = 24, seed = 1 } = {}) {
  const rng = random('stranded' + seed), spots = Array.from({ length: many }, (_, i) => ({ s: beach.long * (.17 + .33 * i + rng(-.05, .05)), a: rng(2.9, 3.8), size: rng(.75, 1.15), turn: rng(TAU) }))
  return { spots, many, each, at: spots.map(q => beach.at(q.s, q.a)), luck: Float32Array.from(spots.flatMap(q => [q.turn / TAU, q.size, q.a, q.s / beach.long])), eaters: Float32Array.from(Array.from({ length: many * each }, (_, i) => [rng(), rng(), rng(), i % many]).flat()) }
}
// luck of a medusa: how the wave has turned it, how large it is, how far up the beach, and where along it.
// The bell has sunk in, and its four loops show through. The threads lie the way the water has gone. Whoever eats begins at the edge.
export const STRANDED = WAVES + `
uniform float lies_;
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);vec3 w=up_the(luck.w*beach_.x,luck.z);float e=.4;vec3 up_=normalize(vec3(land(w.xz-vec2(e,0.))-land(w.xz+vec2(e,0.)),2.*e,land(w.xz-vec2(0.,e))-land(w.xz+vec2(0.,e))));vec4 c=way(0.,luck.w);float a=atan(-c.z,-c.w)+(luck.x-.5)*1.1;b.at=w-up_*.02;face(b,vec3(sin(a),0.,cos(a)),up_);b.z=normalize(b.z-up_*dot(b.z,up_));b.x=cross(up_,b.z);b.y=up_;b.size=luck.y;b.pose=lies_;b.glow=(.25+.75*smoothstep(7.5,4.6,hour_))*(.7+.3*sin(time*.7+luck.x*9.));b.show=step(.02,lies_);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float k=b.pose,a=atan(p.x,p.z),r=length(p.xz);
  if(limb>2.5){p.xz*=smoothstep(.0,.25,k)*(.55+.45*k);p.y+=.012;return;}
  float bite=(1.-k)*(.46+.26*sin(a*4.+luck.x*20.)+.20*sin(a*9.+luck.x*50.)),keeps=max(.04,1.-bite);
  float folds=1.+.16*sin(a*3.+luck.x*30.)*smoothstep(.2,.9,r)-.10*sin(a*7.+luck.x*11.)*smoothstep(.4,1.,r);p.y=p.y*(.30+.70*k)*folds;p.xz*=keeps*(1.+.05*sin(a*5.+luck.x*17.));if(limb>1.5)p.y+=.010+.02*k;
}`
export const strandedBodies = () => [[28, 9, 7, 1], [12, 5, 4, .7]].map(([sides, rings, steps, share]) => {
  const top = r => .27 + .10 * soft(.05, .32, r) - .36 * soft(.30, 1.04, r) ** 1.4, loop = i => { const m = TAU * (i / 4 + .125), at = u => { const q = (u - .5) * 4.9, R = .36 + .17 * Math.cos(q), da = .52 * Math.sin(q); return [R * Math.sin(m + da), R * Math.cos(m + da)] }, wide = .034, out = []; for (let j = 0; j < 2 * steps; j++) { const [a, b] = [j, j + 1].map(v => { const [x, z] = at(v / (2 * steps)), [x1, z1] = at(v / (2 * steps) + .01), l = Math.hypot(x1 - x, z1 - z) || 1, nx = (z1 - z) / l * wide, nz = -(x1 - x) / l * wide; return [[x - nx, top(Math.hypot(x - nx, z - nz)), z - nz], [x + nx, top(Math.hypot(x + nx, z + nz)), z + nz]] }); out.push([a[0], a[1], b[1]], [a[0], b[1], b[0]]) } return out }
  // A thread: from the edge of the bell down the beach, in slow bows, and thinner towards its end.
  const thread = i => { const a = -1.25 + 2.5 * ((i * 7) % 13) / 12, long = .8 + 1.5 * ((i * 5) % 13) / 12, bow = i % 2 ? 1 : -1, at = u => { const x = .94 * Math.sin(a) * (1 - .25 * u) + bow * .20 * Math.sin(3.6 * u + i), z = .94 * Math.cos(a) + long * u; return [x, .022 + .004 * (i % 4), z] }, out = []; for (let j = 0; j < steps; j++) { const u = j / steps, v = (j + 1) / steps, p = at(u), q = at(v), w = .030 * (1 - u) + .008, y = .030 * (1 - v) + .008; out.push([[p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + y, q[1], q[2]]], [[p[0] - w, p[1], p[2]], [q[0] + y, q[1], q[2]], [q[0] - y, q[1], q[2]]]) } return out }
  return bodyOf([
    { shape: turned([[0, .27], [.16, .30], [.34, .37], [.56, .33], [.80, .19], [.96, .07], [1.02, .02], [1.0, -.03]]).ridges(16, .04).sides(sides).steps(rings), limb: 1, marks: 'film', tint: 'petal', fade: 'foam', shade: 'water', glow: [.05, .25] },
    { shape: [0, 1, 2, 3].flatMap(loop), limb: 2, tint: 'flower', shade: 'wine', fade: 'light', glow: [.15, .85] },
    { shape: Array.from({ length: Math.round(13 * share) }, (_, i) => thread(i)).flat(), limb: 3, tint: 'foam', shade: 'petal', fade: 'light', tone: 'white', glow: [0, .3] },
  ])
})
// Whoever eats there. It stands in the ring for a while, takes a crumb to the water, and comes back with empty hands. spots_: s, how far up the beach, how large.
export const EATERS = WAVES + `
uniform vec4 spots_[4];uniform float lies_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);vec4 c=spots_[int(luck.w+.5)];float here=smoothstep(5.+1.3*luck.x,5.1+1.3*luck.x,hour_)*(1.-smoothstep(9.6+1.6*luck.z,9.8+1.6*luck.z,hour_))*step(.02,lies_);b.show=step(.5,here);if(b.show<=0.)return b;
  float u=fract(time/27.+luck.x*3.+luck.z),a=6.2832*fract(luck.x*7.+luck.w*.3),r=c.z*(.5+.5*lies_)+.24+.12*luck.z,goes=smoothstep(.44,.66,u)*(1.-smoothstep(.70,.94,u)),back=step(.68,u);
  vec2 ring=vec2(c.x+r*sin(a),c.y+r*cos(a)),sea=vec2(c.x+(luck.y*31.-floor(luck.y*31.)-.5)*3.2,-.55);vec2 q=mix(ring,sea,goes),q2=mix(ring,sea,clamp(goes+(back>.5?-.03:.03),0.,1.));q+=.07*vec2(sin(time*1.3+luck.x*50.),cos(time*1.1+luck.z*50.))*(1.-goes);
  float moves=step(.004,goes)*step(goes,.996);vec3 w=up_the(q.x,q.y),v=moves>.5?up_the(q2.x,q2.y):up_the(c.x,c.y);b.at=w;b.at.y-=.3*smoothstep(.90,1.,goes);face(b,vec3(v.x-w.x,0.,v.z-w.z)+vec3(1e-4,0.,0.),vec3(0.,1.,0.));b.size=(.5+.4*luck.z*luck.z)*(1.-smoothstep(.93,1.,goes));b.beat=time*(moves>.5?9.:1.2)+luck.x*40.;b.glow=1.;b.fresh=.5*luck.z;return b;
}
${MARCHES}`
// #endregion
