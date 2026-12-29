import { handInto, reach, Tool } from './figure.js'
import { shape, Sheet } from './shapes.js'
import { keeper } from './tenants.js'
import { bodyOf, Throng } from './throng.js'
import { FACEPAINTS } from './visage.js'
import { looks, looms, shows } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = a => Math.hypot(...a), unit = a => { const l = size(a) || 1; return a.map(v => v / l) }, mix = (a, b, t) => a.map((v, k) => lerp(v, b[k], t))
const ROWS = 120, USUAL = .212

const FAR = 170, tube = (name, from, to, rings, r, sides = 12) => shape(name, () => { const s = new Sheet(); for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const a = TAU * j / sides, k = typeof r === 'function' ? r(i / rings) : r; s.vertex([k * Math.sin(a), k * Math.cos(a), lerp(from, to, i / rings)], i / rings, j / sides); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } s.weave(0, rings + 1, sides + 1, false); return s })
let arm = null; const arms = () => arm ??= (() => { const t = new Tool(); handInto(t, { size: USUAL, side: -1, curl: ({ finger, joint }) => finger === 0 ? .03 : finger === 4 ? .85 : [.86, .92, .7][joint] ?? .8, spread: .05, look: 'glove', ink: 'line' }); const glove = [...t.sheets].filter(([, s]) => s.index.length).map(([look, s]) => ({ shape: shape(`glove ${look}`, () => s), limb: 2, dye: look === 'line' ? 2 : 1 }))
  return [bodyOf([{ shape: tube('sleeve', 0, FAR, 170, 1), limb: 1, dye: 2 }, { shape: tube('mouth of the sleeve', 0, 0, 1, u => u), limb: 1, dye: 2 }, { shape: tube('stripe', .9, 1.35, 1, 1.03), limb: 1, dye: 1 }, { shape: tube('stripe', 2.0, 2.45, 1, 1.03), limb: 1, dye: 1 }, ...glove], FACEPAINTS)] })()
export const countingBodies = () => arms()
export function boned(joints, { rows = ROWS, round = 2.6, thick = [2.9, 2.3, 1.95, 1.55] } = {}) {
  const n = joints.length - 1, L = joints.slice(1).map((p, i) => size(sub(p, joints[i]))), long = L.reduce((a, b) => a + b, 0), D = joints.slice(1).map((p, i) => unit(sub(p, joints[i]))), A = [], B = [], ends = L.reduce((a, l) => [...a, a.at(-1) + l], [0]); let x = null
  for (let k = 0; k < rows; k++) {
    const s = long * k / (rows - 1); let i = 0; while (i < n - 1 && ends[i + 1] < s) i++; let p = joints[i].map((v, c) => v + D[i][c] * (s - ends[i])), d = D[i], near = 9
    for (let e = 1; e < n; e++) { const o = s - ends[e], w = Math.min(round, .45 * L[e - 1], .45 * L[e]); near = Math.min(near, Math.abs(o)); if (Math.abs(o) < w) { const t = .5 + .5 * o / w, a = joints[e].map((v, c) => v - D[e - 1][c] * w), b = joints[e].map((v, c) => v + D[e][c] * w); p = joints[e].map((v, c) => (1 - t) ** 2 * a[c] + 2 * t * (1 - t) * v + t * t * b[c]); d = unit(mix(D[e - 1], D[e], t)) } }
    if (!x) x = unit(cross(Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], d)); x = unit(sub(x, d.map(v => v * dot(x, d)))); A.push(...p, s); const u = s / long * n, j = Math.min(n - 1, Math.floor(u)); B.push(...x, lerp(thick[j], thick[j + 1], u - j) * (1 + .20 * Math.exp(-((near / 2.4) ** 2))))
  } return { long, rows: A.concat(B) }
}

export function countingOn(stage, { base, hides, rises, bones = [60, 50, 45], hand = 10, back = 32, high = 21, before = 27 }) {
  const t = new Throng(stage, { name: 'the one who counts', bodies: arms(), many: 1, motion: COUNTS, rows: 4, ways: [Array(ROWS).fill([0, 0, 0, 0]), Array(ROWS).fill([1, 0, 0, 1])], casts: false }), rows = [0, 1, 2, 3].map(() => new Float32Array(4)), w = { u: 0, gone: 0, nod: 0, aim: null, over: 0, mark: null, at: null, leans: 0 }
  return { t, who: w, tend(_, { dt, dark, guest, hour, says }) {
    const q = dark.parade, h = ((hour % 24) + 24) % 24, ox = h > 3 && h < 5; if (q) w.mark = w.mark && w.u > 0 ? w.mark.map((v, k) => towards(v, q.mark[k], dt, .8)) : [...q.mark]; w.over = q && q.gone >= q.many ? w.over + dt : 0
    const up = q && ox && (q.soon ?? 0) > -before && w.over < 3; dark.counting = w.u; w.u = hold(w.u + (up ? dt / 24 : -dt / 11), 0, 1); if (w.u <= 0) { w.aim = w.at = null; w.gone = 0; if (!q) w.mark = null; return { on: false } }
    const him = q && (q.halt || q.down || q.stops); w.leans = towards(w.leans, him ? 1 : 0, dt, .7); const b_ = back - 9 * w.leans, d = unit([w.mark[0] - rises[0], 0, w.mark[2] - rises[2]]), stays = [w.mark[0] - b_ * d[0], w.mark[1] + high - 6 * w.leans, w.mark[2] - b_ * d[2]], far = size(sub(stays, base)), k = Math.max(1, 1.12 * far / bones.reduce((a, b) => a + b, 0)), over = [lerp(rises[0], stays[0], .42), Math.max(rises[1], stays[1]) + 7, lerp(rises[2], stays[2], .42)], P = [hides, rises, over, stays], T = [0, .36, .64, 1]; let i = 0; while (i < 2 && T[i + 1] < w.u) i++
    const v = soft(0, 1, (w.u - T[i]) / (T[i + 1] - T[i])) * .5 + .5 * (w.u - T[i]) / (T[i + 1] - T[i]), c = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(3, i + 2)]], goal = [0, 1, 2].map(a => c[1][a] + .5 * v * (c[2][a] - c[0][a] + v * (2 * c[0][a] - 5 * c[1][a] + 4 * c[2][a] - c[3][a] + v * (3 * (c[1][a] - c[2][a]) + c[3][a] - c[0][a])))); w.at = w.at ? w.at.map((q, a) => towards(q, goal[a], dt, 2.5)) : goal
    const full = soft(.80, 1, w.u), aims = him ? [guest.x, guest.y - .5, guest.z] : [w.mark[0], w.mark[1] + .6, w.mark[2]]; w.aim = w.aim ? w.aim.map((v, a) => towards(v, aims[a], dt, him ? 1.5 : 2.2)) : [...aims]; if (q && q.gone > w.gone && full > .9 && !him) { w.nod = 1; says?.push(['counts', ...w.aim]) } w.gone = q ? q.gone : w.gone; w.nod = Math.max(0, w.nod - dt / .42)
    const straight = [0, 1, 0], ahead = unit([d[0], -.15, d[2]]), at = unit(sub(w.aim, w.at)), bow = soft(.30, .66, w.u); let z = unit(mix(mix(straight, ahead, bow), at, full)); const s = Math.sin(Math.PI * w.nod) * .13, y0 = [-d[0], 1, -d[2]], y = unit(sub(y0, z.map(v => v * dot(y0, z)))); z = unit(z.map((v, a) => v - y[a] * s)); const y1 = unit(sub(y0, z.map(v => v * dot(y0, z)))), grows = lerp(.14, .44, soft(0, .36, w.u)) + .56 * soft(.34, .66, w.u)
    const line = reach(base, w.at, bones.map(b => b * k * grows), [-.6 * d[0], 1, -.6 * d[2]], () => 1), { long, rows: data } = boned(line); t.map.image.data.set(data); t.map.needsUpdate = true
    rows[0].set([...w.at, hand / USUAL]); rows[1].set([long, w.nod, 0, 1]); rows[2].set([...z, 0]); rows[3].set([...y1, 0]); t.put(rows); const near = Math.hypot(w.at[0] - guest.x, w.at[2] - guest.z); looms(dark, him ? 1 : .8 * soft(120, 40, near)); if (him) looks(dark, 4); if (w.u > .24 && w.u < .40) shows(dark, 'counting', [w.at[0], w.at[1] + .5 * hand, w.at[2]], { r: 1.1 * hand }); return { near: true }
  } }
}
const COUNTS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.show=rowB.w;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb>1.5){vec3 z=rowC.xyz,y=rowD.xyz,x=cross(y,z);p=rowA.xyz+(x*p.x+y*p.y+z*p.z)*rowA.w;n=normalize(x*n.x+y*n.y+z*n.z);return;}
  float u=clamp(1.-p.z/rowB.x,0.,1.),e=.5/119.;vec4 a=way(0.,u),w=way(1.,u);vec3 t=normalize(way(0.,min(1.,u+e)).xyz-way(0.,max(0.,u-e)).xyz+vec3(1e-5)),x=normalize(w.xyz-t*dot(w.xyz,t)),y=cross(t,x);float r=w.w;vec2 q=p.xy;p=a.xyz+(x*q.x+y*q.y)*r;n=normalize(x*n.x+y*n.y+t*n.z*.3);}`
export const counting = (where, how = {}) => keeper('counting', stage => [countingOn(stage, where)], how.world)
