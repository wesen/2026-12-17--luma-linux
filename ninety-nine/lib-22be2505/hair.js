// Hair: a black mass, and a few thin lines of light cut out of it. Trees are made of it here, fields are planted with it, and heads hang from it.
// This file has two halves. The first one draws: how light is a point of hair? The second one builds: locks, braids, cords around them, and wooden combs.
//   along    meters along the strand            across   which strand it is, in meters across the lock, plus a number of its own for each lock (own)
// A strand never ends at the side of a lock. Where a lock gets thinner, its strands come closer together, and at its tip all of them meet.
import { mix, clamp } from './core.js'
import { add, unit, cross, TAU } from './undergrowth.js'

// ---------------------------------------------------------------- how it is drawn

// #region lines
// The lines of light. T: the direction of the strand, n: which way the surface looks, v: towards the eye, l: towards the light, all of them of length 1. g: by how much across changes from one pixel to the next.
// The card knows the direction only triangle by triangle, so it is laid down onto the smooth surface first. Otherwise the bands of light would break at every edge.
// Lines lie about SPACE pixels apart, at any distance. From farther away every second one gets thinner and is gone, so nothing jumps. Each of them has a luck of its own: where it begins, where it ends, and how wide it is in between.
// The length of a light goes with the distance, too (LONG). From afar there are a few large ones, and from near many fine ones.
// A lock is lightest where it lies across the line between eye and light. This is the band that one sees on every head of black hair.
export const SPACE = 5.5
const LONG = .055
export const HAIR = `
#define LONG_ ${LONG}
float luck1_(float a){return fract(sin(a*91.3458)*47453.5453);}
float wave1_(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(luck1_(i),luck1_(i+1.),f);}
float strand_(float id,float s,float F,float f,vec3 T,vec3 n,vec3 h,float lit,float d,float w){
  float a=luck1_(id),b=luck1_(id+17.31);vec3 t=normalize(T+n*(a-.5)*.62);float c=abs(dot(t,h)),m=mix(wave1_(s*F+b*53.),wave1_(s*F*2.+b*53.),f),band=(1.-smoothstep(.0,.50,c))*lit*(.56+.80*m),thin=step(.90,b)*smoothstep(.44,.62,m)*.62;
  float wide=max((band-.30-.42*b)*3.4,thin)*w;return wide<=.02?0.:(1.-smoothstep(wide-.45,wide+.55,d))*min(1.,wide*2.2);
}
// q: along and across. The answer is 0 where there is only ink, and 1 where a line of light has been cut out.
float combed(vec2 q,vec3 T,vec3 n,vec3 v,vec3 l,float g){
  T=normalize(T-n*dot(T,n));vec3 h=normalize(l+v);float lit=smoothstep(-.15,.75,dot(n,l)),r=log2(1./(max(g,1e-6)*${SPACE.toFixed(1)})),k=floor(r),f=r-k;if(r<-1.)return .16*lit*(1.-smoothstep(0.,.5,abs(dot(T,h))));
  float N=exp2(k),x=q.y*N,i=floor(x+.5),light=strand_(i/N,q.x,N*LONG_,f,T,n,h,lit,abs(x-i)/(g*N),1.);
  N*=2.;x=q.y*N;i=floor(x+.5);if(mod(i,2.)>.5)light=max(light,strand_(i/N,q.x,N*LONG_,0.,T,n,h,lit,abs(x-i)/(g*N),f));
  return light;
}`
// The same in JavaScript, for sketches and for whoever asks how light a point is.
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const luck1 = a => fract(Math.sin(a * 91.3458) * 47453.5453), wave1 = x => { const i = Math.floor(x), f = x - i; return mix(luck1(i), luck1(i + 1), f * f * (3 - 2 * f)) }
const strand = (id, s, F, f, T, n, h, lit, d, w) => {
  const a = luck1(id), b = luck1(id + 17.31), t = unit(add(T, n, (a - .5) * .62)), c = Math.abs(dot(t, h)), m = mix(wave1(s * F + b * 53), wave1(s * F * 2 + b * 53), f), band = (1 - step(0, .50, c)) * lit * (.56 + .80 * m), thin = b > .90 ? step(.44, .62, m) * .62 : 0
  const wide = Math.max((band - .30 - .42 * b) * 3.4, thin) * w; return wide <= .02 ? 0 : (1 - step(wide - .45, wide + .55, d)) * Math.min(1, wide * 2.2)
}
export function combed([along, across], T, n, v, l, g) {
  T = unit(add(T, n, -dot(T, n))); const h = unit(add(l, v)), lit = step(-.15, .75, dot(n, l)), r = Math.log2(1 / (Math.max(g, 1e-6) * SPACE)), k = Math.floor(r), f = r - k; if (r < -1) return .16 * lit * (1 - step(0, .5, Math.abs(dot(T, h))))
  let N = 2 ** k, x = across * N, i = Math.floor(x + .5), light = strand(i / N, along, N * LONG, f, T, n, h, lit, Math.abs(x - i) / (g * N), 1)
  N *= 2; x = across * N; i = Math.floor(x + .5); if (((i % 2) + 2) % 2 > .5) light = Math.max(light, strand(i / N, along, N * LONG, 0, T, n, h, lit, Math.abs(x - i) / (g * N), f)); return light
}
// #endregion

// ---------------------------------------------------------------- how it is built

// #region lines through points
// A smooth line through points in space, n pieces of it. And which way does it go at each of its points?
export const curve = (n, at) => Array.from({ length: n + 1 }, (_, j) => at(j / n))
export const bend = (P, n) => curve(n, u => { const t = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => P[clamp(i + k, 0, P.length - 1)]); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)) })
const ways = pts => pts.map((_, j) => unit(add(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)], -1)))
export const lengthOf = pts => pts.reduce((sum, p, j) => j ? sum + Math.hypot(...p.map((v, k) => v - pts[j - 1][k])) : 0, 0)
// How many pieces, and how many corners around, for this level. near: whoever stands before it.
const fine = (bed, n, least) => Math.max(least, Math.round(n * [1, .6, .34, .2][bed.level]))
// Every lock has a number of its own, so that no two show the same lines. It stays small, because the card keeps only few digits.
export const own = i => 2.6 * ((i * 5) % 6)
// #endregion

// #region lock
// A lock of hair: thick in its middle, flat at both sides, and pointed at its end. pts: the line in its middle. wide and thick: in meters, numbers or lambdas from 0 to 1 along it. face: which way its broad side looks, a direction or a lambda.
// Where it gets narrow, it gets thin as well.
// open: only the broad side is drawn, for a lock that lies on something. Its strands are as many as fit into its widest place, and even a thin lock has some (fine), so that it is black as soon as it is only a few points wide, and not white by chance.
export function lock(bed, pts, wide, thick, face, { i = 0, sides = 6, open = false, from = 0, fine: least = 1.6 } = {}) {
  const n = pts.length - 1, D = ways(pts), W = typeof wide === 'function' ? wide : () => wide, H = typeof thick === 'function' ? thick : () => thick, F = typeof face === 'function' ? face : () => face, m = open ? Math.max(2, fine(bed, sides, 2)) : Math.max(3, fine(bed, sides, 3)), first = bed.along.length
  let most = 0, gone = from; for (let j = 0; j <= n; j++) most = Math.max(most, W(j / n)); const all = Math.max(least, open ? most : 2.2 * most)
  for (let j = 0; j <= n; j++) {
    const u = j / n, d = D[j], f0 = F(u), s = unit(cross(f0, d)), f = unit(cross(d, s)), w = W(u) / 2, h = Math.min(H(u), 1.1 * w); if (j) gone += Math.hypot(...pts[j].map((v, k) => v - pts[j - 1][k]))
    for (let q = 0; q <= m; q++) { const a = open ? Math.PI * (q / m) : TAU * q / m, c = -Math.cos(a), e = Math.sin(a), up = open ? h * e ** .8 : h * Math.sign(e) * Math.abs(e) ** .9; bed.vertex(add(add(pts[j], s, w * c), f, up), gone, own(i) + all * q / m) }
  }
  for (let j = 0; j < n; j++) for (let q = 0; q < m; q++) { const a = first + j * (m + 1) + q, b = a + m + 1; bed.index.push(a, b, a + 1, a + 1, b, b + 1) }
  return pts[n]
}
// How wide is a lock along its length? It begins narrow, or already wide (root), and runs out into a point. blunt: it is cut off, because it goes on as something else.
export const swell = (wide, { root = .35, belly = .35, blunt = 0 } = {}) => u => wide * (u < belly ? mix(root, 1, Math.sin(Math.PI / 2 * u / belly)) : mix(blunt, 1, Math.max(0, Math.cos(Math.PI / 2 * (u - belly) / (1 - belly))) ** .75))
// #endregion

// #region braid
// Three strands, each of them once over and once under. axis: points in its middle, wide: how wide the whole braid is, face: which way its flat side looks. turns: how many crossings there are in a meter.
export function braid(bed, axis, wide, face, { i = 0, turns = null, pieces = 9, taper = null, sides = 7, phase = 0, from = 0 } = {}) {
  const W = typeof wide === 'function' ? wide : () => wide, F = typeof face === 'function' ? face : () => face, long = lengthOf(axis), mean = (W(0) + W(.5) + W(1)) / 3, rounds = turns === null ? long / (2.5 * mean) : turns * long, n = Math.max(3, Math.round(rounds * fine(bed, pieces, 4))), at = u => { const t = u * (axis.length - 1), k = Math.min(axis.length - 2, Math.floor(t)), f = t - k; return axis[k].map((v, q) => mix(v, axis[k + 1][q], f)) }
  for (let s = 0; s < 3; s++) {
    const p = u => TAU * (u * rounds + s / 3 + phase), e = 1e-3, pts = curve(n, u => { const c = at(u), d = unit(add(at(Math.min(1, u + e)), at(Math.max(0, u - e)), -1)), f0 = F(u), side = unit(cross(f0, d)), f = unit(cross(d, side)), w = W(u); return add(add(c, side, .29 * w * Math.sin(p(u))), f, .17 * w * Math.sin(2 * p(u))) })
    lock(bed, pts, u => .54 * W(u) * (taper ? taper(u) : 1), u => .235 * W(u) * (taper ? taper(u) : 1), F, { i: i + s, sides, from })
  }
}
// #endregion

// #region cords
// White paper cords around a bundle of hair, close together and none of them quite level, and a knot with two stiff ends. ring(a): how far the surface is from the middle there. at: the middle.
export function cords(bed, at, ring, { count = 5, thick = .06, gap = 2.1, tilt = [0, 0], ends = 1.2, turn = 0, dye = 'foam' } = {}) {
  bed.dye(dye); const n = [24, 16, 9, 6][bed.level], many = bed.level > 1 ? 1 : count, wide = bed.level > 1 ? thick * count * .9 : thick
  for (let k = 0; k < many; k++) { const y = (k - (many - 1) / 2) * gap * (bed.level > 1 ? wide : thick), pts = Array.from({ length: n + 1 }, (_, j) => { const a = turn + j / n * TAU, r = ring(a, y) + .6 * thick; return [at[0] + r * Math.sin(a), at[1] + y + tilt[0] * r * Math.sin(a) + tilt[1] * r * Math.cos(a) + .4 * thick * Math.sin(3 * a + 2 * k), at[2] + r * Math.cos(a)] }); bed.stem(pts, wide, { sides: 4, along: [0, 6] }) }
  if (bed.level > 2 || !ends) return; const r = ring(turn, 0) + 1.6 * thick, p = [at[0] + r * Math.sin(turn), at[1] + (tilt[0] * Math.sin(turn) + tilt[1] * Math.cos(turn)) * r, at[2] + r * Math.cos(turn)], out = [Math.sin(turn), 0, Math.cos(turn)], side = [out[2], 0, -out[0]]
  bed.spun(p, [[0, -2.2 * thick], [2.1 * thick, -1.2 * thick], [2.3 * thick, .9 * thick], [0, 2.1 * thick]], { sides: 7 })
  for (const s of [-1, 1]) for (const [q, l] of bed.level ? [[0, 1]] : [[0, 1], [.35, .8]]) bed.stem(bend([p, add(add(p, side, s * ends * .34 * l), out, .10), add(add(add(p, side, s * ends * (.62 + q) * l), out, .16), [0, -.30 * ends, 0]), add(add(add(p, side, s * ends * (.70 + q) * l), out, .08), [0, -.95 * ends * l, 0])], 6), thick * .8, { sides: 4, along: [0, 2] })
}
// #endregion

// #region comb
// A wooden comb, a half moon with teeth, as one has worn them for a thousand years. wide in meters. It stands on the tips of its teeth, looks to +z, and o puts it where it belongs: at, and the three directions side, up and out.
export function comb(bed, { at = [0, 0, 0], side = [1, 0, 0], up = [0, 1, 0], out = [0, 0, 1], wide = 2, teeth = 26, dye = 'straw', edge = 'foam' } = {}) {
  const P = (x, y, z) => add(add(add(at, side, x * wide), up, y * wide), out, z * wide), T = .030, n = [18, 12, 8, 5][bed.level], quad = (a, b, c, d, u = 0) => { const v = [a, b, c, d].map((p, k) => bed.vertex(p, u + (k > 1 ? .3 : 0), k % 3 ? 1 : 0)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }
  // Its back is an arch, the teeth begin on a flatter one, and at both sides there is a broad tooth that protects the others.
  const top = x => .34 + .30 * Math.sqrt(Math.max(0, 1 - (2.02 * x) ** 2)), low = x => .30 + .13 * Math.sqrt(Math.max(0, 1 - (2.2 * x) ** 2)), X = Array.from({ length: n + 1 }, (_, i) => mix(-.49, .49, i / n))
  bed.dye(dye); for (const s of [1, -1]) { const g = X.map(x => [bed.vertex(P(x, low(x), s * T), low(x) * 3, x + .5), bed.vertex(P(x, mix(low(x), top(x), .6), s * T * 1.12), .9, x + .5), bed.vertex(P(x, top(x), s * T * .35), 1.5, x + .5)]); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const [a, b, c, d] = [g[i][k], g[i + 1][k], g[i][k + 1], g[i + 1][k + 1]]; s > 0 ? bed.index.push(a, b, c, b, d, c) : bed.index.push(a, c, b, b, c, d) } }
  bed.dye(edge); for (let i = 0; i < n; i++) quad(P(X[i], top(X[i]), T * .35), P(X[i + 1], top(X[i + 1]), T * .35), P(X[i + 1], top(X[i + 1]), -T * .35), P(X[i], top(X[i]), -T * .35)); for (const s of [-1, 1]) quad(P(.49 * s, 0, s * T), P(.49 * s, 0, -s * T), P(.49 * s, top(.49), -s * T * .4), P(.49 * s, top(.49), s * T * .4))
  const m = bed.level > 2 ? 0 : bed.level > 1 ? 9 : bed.level ? 16 : teeth; bed.dye(dye); if (!m) { for (const s of [1, -1]) quad(P(-.45 * s, 0, s * T * .4), P(.45 * s, 0, s * T * .4), P(.45 * s, .32, s * T), P(-.45 * s, .32, s * T)); return }
  for (let i = 0; i <= m; i++) { const x = mix(-.46, .46, i / m), w = (i === 0 || i === m ? .030 : .42 / m), y = low(x) + .01; for (const s of [1, -1]) quad(P(x - s * w * .45, 0, s * T * .35), P(x + s * w * .45, 0, s * T * .35), P(x + s * w, y, s * T), P(x - s * w, y, s * T)); if (bed.level < 1) for (const s of [1, -1]) quad(P(x + s * w * .45, 0, s * T * .35), P(x + s * w * .45, 0, -s * T * .35), P(x + s * w, y, -s * T), P(x + s * w, y, s * T)) }
}
// #endregion
