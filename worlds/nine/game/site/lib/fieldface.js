// The Big Field. In one of the flooded fields lies a face, just below the water, as large as the field. Whoever walks along its edge sees some pale lines and takes them for ripples. From one place on top of the wall they are the lines of a map, and the map is that of a face: a hill for the nose, two valleys, a long low ridge for the lips.
// It is drawn for this one place. What is far away from there is large and long, and what is near is small, so that from there, and only from there, everything has its right measure.
// It sleeps. Somebody who stands up there for a while, and looks, is looked at.
//   fieldface({ from: [x, y, z], turn }, { world })      from: the eye of somebody who stands on the wall. turn: which way he looks, in radians, 0 is south. level: how high the water stands
import { keeper } from './tenants.js'
import { Throng } from './throng.js'
import { mold, USUAL } from './visage.js'
import { drawnBody } from './lowfaces.js'
import { hears, looks, looms, OX, shows } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), short = a => Math.atan2(Math.sin(a), Math.cos(a)), near_ = (v, goal, most) => v + hold(goal - v, -most, most), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), lerp = (a, b, t) => a + (b - a) * t

// #region map
// Lines of equal height on the front of a head. heights: a table of the height at every point, in the measures of a head of 24 cm. What has been drawn already (eyes, mouth) keeps some room around it.
export function mapOf({ levels = [.020, .036, .049, .060, .069, .0760, .0818, .0862, .0900, .0985, .1080], columns = 74, rows = 104 } = {}) {
  const M = mold({ ...USUAL, fine: 1, nose: 1.15, old: .35, cheek: 1.4, lips: 1.1, seed: 3 }), X = i => lerp(-.0800, .0800, i / columns), Y = j => lerp(-.0730, .1580, j / rows), H = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: columns + 1 }, (_, i) => { const x = X(i), y = Y(j), wide = .0765 * Math.sqrt(Math.max(0, 1 - ((y - .045) / .122) ** 2)); if (Math.abs(x) > wide * .95) return NaN; const p = M.spot(x, y, 0); return Math.hypot(p[0] - x, p[1] - y) < .004 ? p[2] : NaN }))
  const out = []; for (const h of levels) {
    const ends = new Map(), key = p => `${p[0].toFixed(5)},${p[1].toFixed(5)}`, join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { const s = key(p); if (!ends.has(s)) ends.set(s, { p, to: [] }); ends.get(s).to.push(key(q)) } }, cut = (x0, y0, a, x1, y1, b) => { const t = (h - a) / (b - a); return [lerp(x0, x1, t), lerp(y0, y1, t)] }
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) { const c = [[X(i), Y(j), H[j][i]], [X(i + 1), Y(j), H[j][i + 1]], [X(i + 1), Y(j + 1), H[j + 1][i + 1]], [X(i), Y(j + 1), H[j + 1][i]]], P = []; if (c.some(q => !(q[2] > -1))) continue; for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; if ((a[2] > h) !== (b[2] > h)) P.push(cut(...a, ...b)) } for (let e = 0; e + 1 < P.length; e += 2) join(P[e], P[e + 1]) }
    const used = new Set(); for (const [s, n] of [...ends].sort((a, b) => a[1].to.length - b[1].to.length)) { if (used.has(s)) continue; const line = []; let at = s; while (at && !used.has(at)) { used.add(at); line.push(ends.get(at).p); at = ends.get(at).to.find(q => !used.has(q)) } if (line.length > 9) { if (n.to.length > 1 && Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < .006) line.push(line[0]); out.push(line.filter((_, i) => i % 2 === 0 || i === line.length - 1)) } }
  }
  // Around the eyes and the mouth there is room for what is drawn there.
  const free = ([x, y]) => Math.hypot((Math.abs(x) - .0315) / .0205, (y - .035) / .0105) > 1 && Math.hypot(x / .027, (y + .0225) / .0062) > 1, split = P => { const L = [[]]; for (const p of P) if (free(p)) L.at(-1).push(p); else if (L.at(-1).length) L.push([]); return L.filter(q => q.length > 5) }; return out.flatMap(split)
}
// Where the face ends there is one line around it, open at the crown.
const edge = Array.from({ length: 61 }, (_, i) => { const a = TAU * (.055 + .89 * i / 60); return [.0790 * Math.sin(a) * (1 - .10 * Math.max(0, -Math.cos(a))), .0430 + .1160 * Math.cos(a)] })
// #endregion

// #region fieldface
let body = null; const bodies = () => body ??= [drawnBody(1, { lines: [...mapOf().map(P => [P, .00098]), [edge, .0014]], ball: true, cheek: false, bold: 1.5 })]
// near, far: from where to where it lies on the water, in meters from him.
export function fieldfaceOn(stage, { from: [x, y, z], turn = -Math.PI / 2, level = 0, near = 10.5, far: end = 45 }) {
  const low = Math.atan((y - level) / near) / Math.PI * 180, high = Math.atan((y - level) / end) / Math.PI * 180, rows = [0, 1, 2].map(() => new Float32Array(4)), t = new Throng(stage, { name: 'face in a field', bodies: bodies(), many: 1, motion: FIELD, rows: 3, casts: false }), w = { open: 0, seen: 0, yaw: 0, pitch: 0, shut: 3 }, H = y - level, d = H / Math.tan((low + high) / 2 / 180 * Math.PI), mx = x + d * Math.sin(turn), mz = z + d * Math.cos(turn)
  return { t, who: w, tend(_, { dt: passed, dark, guest, hour }) {
    const dx = guest.x - mx, dz = guest.z - mz, far = Math.hypot(dx, dz), h = ((hour % 24) + 24) % 24, ox = h > OX[0] && h < OX[1]; if (far > 130) return { on: false }; const dt = hears(dark, mx, mz) ? 0 : passed, up = guest.y - level > 4.5, l = Math.hypot(far, guest.y - level), on = -(dx * guest.look[0] + (guest.y - level) * guest.look[1] + dz * guest.look[2]) / l > .80
    // Only from above does he see what it is, and only then does it see him.
    w.seen = up && on && far < 60 ? w.seen + dt : Math.max(0, w.seen - .8 * dt); w.shut -= dt; if (w.shut < -8) w.shut = .4; const goal = w.seen > 4.5 || ox && far < 60 ? w.shut > 0 && w.open > .5 ? .05 : .95 : 0; w.open = near_(w.open, goal, (goal > w.open ? .22 : .8) * dt); const side = (guest.x - x) * Math.cos(turn) - (guest.z - z) * Math.sin(turn); w.yaw = towards(w.yaw, hold(-side / 12, -1, 1), dt, 1.2); w.pitch = towards(w.pitch, hold((far - d) / -14 + .3, -1, 1), dt, 1.2); if (w.open > .3) { looks(dark, 3); looms(dark, 1); shows(dark, 'bigfield', [mx, level, mz], { r: 5 }) }
    rows[0].set([x, z, turn, H]); rows[1].set([w.open, w.yaw, w.pitch, level + .03]); rows[2].set([low / 180 * Math.PI, high / 180 * Math.PI, 0, 0]); t.put(rows); return { near: far < 60 }
  } }
}
// In the measures of the drawing x goes to the left of the face and y to its crown. Every point of it is a direction for the one who stands on the wall, and it lies where this direction meets the water. The water moves above it, so nothing on it is quite still.
const FIELD = `
Body live(){return Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);}
float upper_(float x){float u=clamp(x/.0172,-1.,1.);return mix(-.0036,.0088,rowB.x)*(1.-u*u);}
float lower_(float x){float u=clamp(x/.0172,-1.,1.);return mix(-.0038,-.0060,rowB.x)*(1.-u*u);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){n=vec3(0.,1.,0.);float up=0.;if(limb>1.5){
  if(limb<2.5){p.y+=upper_(p.x);up=.03;}else if(limb<3.5)p.y+=lower_(p.x);else if(limb>4.5&&limb<5.5){p.y=mix(lower_(p.x),upper_(p.x),p.y);up=.01;}else{p.x+=.0062*rowB.y;p.y+=.0014-.0034*rowB.z;p.y=clamp(p.y,lower_(p.x),upper_(p.x));up=.02;}p.xy+=hip.xy;}
  p.xy+=.00065*vec2(sin(.9*time+95.*p.y),cos(.7*time+80.*p.x+20.*p.y));
  float v=(p.y+.0730)/.2310,e=mix(rowC.x,rowC.y,clamp(v,-.05,1.05)),s=rowA.w/sin(e),d=rowA.w/tan(e),w=p.x/.2310*(rowC.x-rowC.y)*s;vec2 f=vec2(sin(rowA.z),cos(rowA.z)),r=vec2(-f.y,f.x);
  p=vec3(rowA.x+f.x*d-r.x*w,rowB.w+up,rowA.y+f.y*d-r.y*w);}`
export const fieldface = (where, how = {}) => keeper('fieldface', stage => [fieldfaceOn(stage, where)], how.world)
// #endregion
export { TAU }
