// Long ones. Their bodies follow exactly the way that their heads have gone, so every ring of them passes the same stone. One is a neck that comes out of an upper window, goes around a post, through the next house and over the lane, and at its end somebody is asleep. The other one is a back at the river, with long hair in the water, and what one took for the edge of the bank is the rest of her.
// The way is worked out once (wayFor), and the card lays the body along it.
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { cloth, FACEPAINTS, joined, VISAGE, visagePieces } from './visage.js'
import { bodyFor } from './figure.js'
import { FILM, filmOf, partsOf } from './films.js'
import { Sheet, shape } from './shapes.js'
import { hears, looks, looms, seenAt, shows, Waker } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }

// #region way
// A smooth way through points, as two rows for the card: where it is, and which way is to its left. The second one turns as little as it can, so a body on it never twists. at(s): [x, y, z] after s meters. to(s): the direction there.
export function wayFor(points, { rows = 256, up = [0, 1, 0] } = {}) {
  const n = points.length - 1, P = s => { const i = Math.min(n - 1, Math.floor(s)), t = s - i, q = k => points[hold(i + k, 0, n)], [a, b, c, d] = [q(-1), q(0), q(1), q(2)]; return [0, 1, 2].map(k => b[k] + .5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))) }, fine = 24 * n, list = [P(0)], far = [0]; for (let i = 1; i <= fine; i++) { const p = P(i / 24); far.push(far[i - 1] + Math.hypot(...sub(p, list[i - 1]))); list.push(p) } const long = far[fine]
  const at = s => { const q = hold(s, 0, long); let lo = 0, hi = fine; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (far[m] <= q) lo = m; else hi = m } const u = (q - far[lo]) / (far[hi] - far[lo] || 1); return list[lo].map((v, k) => lerp(v, list[hi][k], u)) }, to = s => unit(sub(at(s + .05), at(s - .05))), A = [], B = []; let x = unit(cross(up, to(0))); if (!(Math.hypot(...x) > .5)) x = [1, 0, 0]
  for (let i = 0; i < rows; i++) { const s = long * i / (rows - 1), t = to(s); x = unit(sub(x, t.map(v => v * dot(x, t)))); const level = cross(up, t), l = Math.hypot(...level); if (l > .25) { const g = level.map(v => v / l), k = .25 * soft(.25, .7, l); x = unit(x.map((v, j) => lerp(v, g[j] * (dot(g, x) < 0 ? -1 : 1), k))) } A.push([...at(s), s]); B.push([...x, 0]) } return { long, at, to, ways: [A, B] }
}
// The same for the card: a ring of the body at s meters.
export const ALONG = `uniform float long_;
vec3 at_(float s){return way(0.,clamp(s/long_,0.,1.)).xyz;}
void ring_(inout vec3 p,inout vec3 n,float s){vec3 t=normalize(at_(s+.07)-at_(s-.07)+vec3(1e-5)),x=normalize(way(1.,clamp(s/long_,0.,1.)).xyz),y=cross(t,x);vec2 q=p.xy,m=n.xy;p=at_(s)+x*q.x+y*q.y;n=normalize(x*m.x+y*m.y+t*n.z*.3);}`
const STILL = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'
// A tube whose third number is not a place, but how far it is from the front end, in meters. r(q): how thick it is there.
const hose = (name, long, rings, sides, r, { flat = 1, tint } = {}) => shape(name, () => { const s = new Sheet(); for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const q = long * (i / rings) ** 1.15, a = TAU * j / sides, k = r(q, a); s.vertex([k * Math.sin(a), k * flat * Math.cos(a), q], q / long, j / sides); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } s.weave(0, rings + 1, sides + 1, false); return s })
// #endregion

// ---------------------------------------------------------------- the neck

// #region neck
// path: the way of the neck, from inside the window to where she can get at most. stops: where she stays for a while and sniffs, in meters along it. She drinks the oil of lamps, so lamps and windows are good places. In the light of a lantern the neck runs back like a tape, and the window shuts. Nobody walks into her face: if he comes too near, she draws back a little. She is asleep all the time, except when somebody runs beside her.
const DOZES = { hair: 'knot', open: 0, smile: .5, old: .55, nose: .95, brows: .5, ears: .95, stump: .04, wide: .96, seed: 17 }, NECK = { thick: .043, size: .26 }
// The pieces of a head that do not move by themselves have no number, and then the card would leave them where they are. Here they follow the neck, so they get one.
const carried = pieces => pieces.map(p => ({ ...p, limb: p.limb || 20 }))
const neckBodies = long => once('neck' + Math.round(long), () => [bodyOf([...carried(visagePieces({ ...DOZES, size: NECK.size }, { skin: 2, eyes: 1, hair: 1 })), { shape: hose('neck', long, Math.min(240, Math.round(long * 11)), 12, () => 1), limb: 1, dye: 1 }], FACEPAINTS), bodyOf([...carried(visagePieces({ ...DOZES, size: NECK.size }, { skin: 0 })), { shape: hose('neck', long, Math.min(110, Math.round(long * 5)), 6, () => 1), limb: 1, dye: 1 }], FACEPAINTS)])
export function neckOn(stage, { path, stops = [], seed = 1 }) {
  const rng = random('neck ' + seed), way = wayFor(path), t = new Throng(stage, { name: 'necks', bodies: neckBodies(way.long), many: 1, motion: NECKS, rows: 3, ways: way.ways, uniforms: { long_: way.long } }), rows = [0, 1, 2].map(() => new Float32Array(4)), marks = [...stops, way.long - .1].sort((a, b) => a - b)
  const w = { out: 0, v: 0, wake: new Waker({ luck: 0, slow: 2 }), wait: 4, next: 0, back: false, open: 0, turn: 0, nod: 0, scared: 0, shut: true, swallow: -1, hush: 0 }
  return { t, who: w, way, tend(_, { t: time, dt: passed, fresh, dark, guest, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    const head = way.at(w.out), far = Math.hypot(head[0] - guest.x, head[2] - guest.z), [ax, , az] = way.at(0); if (Math.hypot(ax - guest.x, az - guest.z) > 130) return { on: false }; const lamp = glares(dark.lamp); let near = far; for (let s = .5; s < w.out; s += .8) { const p = way.at(s); near = Math.min(near, Math.hypot(p[0] - guest.x, p[2] - guest.z) + .5 * Math.abs(p[1] - guest.y)) }
    const state = w.wake.step(fresh ? 0 : dt, Math.max(lamp && near < 8 ? 1 : 0, dark.flare > .1 ? 1 : 0), Math.max(.3, dark.night ?? 1)); if (guest.speed > 3 && far < 5 && w.out > 1 && !(w.scared > 0)) { w.scared = 1.1; says?.push(['open', ...head]) } if (w.scared > 0) w.scared -= dt; w.hush = Math.max(0, w.hush - dt)
    const flees = state < .5 && w.out > .05 || w.scared > 0 && w.scared < .7 || w.flees; if (flees) { w.flees = w.out > .06; w.v = Math.max(-17, w.v - 9 * dt * (1 + Math.abs(w.v) * .35)); if (!w.flees) { w.v = 0; w.shut = true; w.hush = rng(16, 34); w.next = 0; w.back = false; w.scared = 0; says?.push(['slide', ax, way.at(0)[1], az]) } }
    else if (state > .9 && w.hush <= 0) {
      if (w.shut && w.out < .1) { w.shut = false; says?.push(['slide', ax, way.at(0)[1], az]); w.wait = 1.6 } w.wait -= dt; const goal = w.back ? marks[0] ?? 1 : marks[w.next] ?? way.long - .1, gap = goal - w.out; if (Math.abs(gap) < .06 && w.wait <= 0 && !w.rests) { w.rests = true; w.wait = rng(3.5, 7.5) } if (w.rests && w.wait <= 0) { w.rests = false; if (w.back) { w.back = false; w.next = 1 } else if (w.next >= marks.length - 1) w.back = true; else w.next++ } const before = far < 1.5 ? -.5 : 1, pace = before < 0 ? before : w.rests || w.wait > 0 ? 0 : hold(gap * 1.4, -.62, .46); w.v = towards(w.v, pace, dt, 1.6)
    } else w.v = towards(w.v, 0, dt, 3)
    if (!fresh) w.out = hold(w.out + w.v * dt, 0, way.long); const sniffs = w.rests ? 1 : 0; w.turn = towards(w.turn, sniffs ? .45 * Math.sin(.6 * time) : .14 * Math.sin(.31 * time), dt, 1.4); w.nod = towards(w.nod, sniffs ? .22 + .10 * Math.sin(2.1 * time) : .06 * Math.sin(.47 * time), dt, 2); w.open = towards(w.open, w.scared > 0 ? 1 : 0, dt, w.scared > 0 ? 20 : 6); if (w.swallow > w.out) w.swallow = -1; if (w.swallow < 0 && w.rests && w.wait < 2 && rng() < .02) w.swallow = 0; if (w.swallow >= 0) w.swallow += 2.2 * dt; if (w.open > .3) { looks(dark); shows(dark, 'neck', [head[0], head[1] + .1, head[2]], { r: .22 }) } if (far < 12 && w.out > .5) looms(dark, .7 * soft(12, 4, far))
    if (w.out < .05) return { on: false }; rows[0].set([w.out, w.turn, w.nod, NECK.thick]); rows[1].set([w.open, 0, 0, w.swallow]); rows[2].set([NECK.size, w.v, 0, 0]); t.put(rows, () => far < 26 ? 0 : 1); return { near: near < 20 }
  } }
}
// rowA: how far the head is out, how far it turns and nods, how thick the neck is. rowB: how far the eyes are open, and where she is swallowing just now.
const NECKS = `${ALONG}${VISAGE}
Body live(){${STILL}b.show=step(.05,rowA.x);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float out_=rowA.x,S=rowC.x;vec3 at=at_(out_),t=normalize(at-at_(out_-.5)+vec3(1e-4)),f=normalize(vec3(t.x,0.,t.z)+vec3(1e-4,0.,0.));float c=cos(rowA.y),s=sin(rowA.y);f=vec3(f.x*c+f.z*s,0.,f.z*c-f.x*s);vec3 y=normalize(vec3(0.,1.,0.)*cos(rowA.z)+f*sin(rowA.z)),x=normalize(cross(y,f)),z=cross(x,y);vec3 o=at+vec3(0.,.42*S,0.);
  if(limb<.5||limb>1.5){visage_(p,n,hip,limb,rowB.x,rowB.yz,0.);p=o+x*p.x+y*p.y+z*p.z;n=x*n.x+y*n.y+z*n.z;return;}
  float q=p.z,r=rowA.w*(1.+.28*exp(-q*q/.018))*(rowB.w<0.?1.:1.+.55*exp(-pow((out_-q-rowB.w)/.16,2.)));p.xy*=r;
  if(q<.46){vec3 a=o+y*(-.43*S)+z*(-.03*S),d=at_(out_-.46),e=normalize(d-at_(out_-.60)+vec3(1e-4));float u=q/.46,v=1.-u;vec3 b1=a-y*.13,b2=d+e*.16,m=v*v*v*a+3.*v*v*u*b1+3.*v*u*u*b2+u*u*u*d,k=-normalize(3.*v*v*(b1-a)+6.*v*u*(b2-b1)+3.*u*u*(d-b2)),X=way(1.,clamp((out_-.46)/long_,0.,1.)).xyz;X=normalize(X-k*dot(X,k));vec3 Y=cross(k,X);vec2 w=p.xy,g=n.xy;p=m+X*w.x+Y*w.y;n=normalize(X*g.x+Y*g.y);return;}
  float w=out_-q;if(w<0.){p=at_(0.);return;}ring_(p,n,w);}`
export const neck = (spots, how = {}) => keeper('neck', stage => [spots].flat().map((q, i) => neckOn(stage, { seed: i + 1, ...q })), how.world)
// #endregion

// ---------------------------------------------------------------- the woman at the river

// #region headed
// A real head (visage.js) for a figure in a film: numbers for the face, and it sits on the neck in every pose. The hair falls down, wherever the head looks. open(f): how far its eyes are open in pose number f.
const lidded = (b, v, a, open, o = [0, 0, 0]) => { const l = b.limb[4 * v + 3], p = [a[3 * v], a[3 * v + 1], a[3 * v + 2]]; if (l !== 21 && l !== 22) return p; const t = -(l === 21 ? lerp(-.122, .593, open) : lerp(-.122, -.349, open)), c = Math.cos(t), s = Math.sin(t), y = p[1] - o[1], z = p[2] - o[2]; return [p[0], o[1] + y * c - z * s, o[2] + z * c + y * s] }          // as VISAGE does it on the card
// REACH: how wide the pen may be, in meters at the face, before it leaves a stroke out (PENNED, in throng.js). At a distance of four meters it is about four millimeters wide. rings: the fine ones in an iris. ring: its edge.
const REACH = { mouthline: .020, noseline: .0090, brows: .0085, hairline: .014, strands: .0044, nostrils: .0050, strokes: .0021, upper: .026, lower: .0022, pupil: .026, rings: .0006, ring: .0026 }
// The number for the pen, for each corner of a piece of the head.
function penned({ name, dye, limb }, mesh) {
  const { along } = mesh, n = along.length, all = v => new Float32Array(n).fill(v), stroke = (what, kind = 2) => kind + 10 * REACH[what]; if (name === 'skin') return along.map(u => 16 * u < 3.15 ? 5 : 4); if (dye === 1) return all(name === 'hair' ? 1 : name === 'neck' ? 5 : 4);          // the head begins at the jaw. What is below it belongs to the neck, so nobody has a line around his throat
  if (name in REACH) return all(stroke(name)); if (name !== 'eye') return all(1); if (limb !== 23) return all(stroke(limb === 21 ? 'upper' : 'lower'))
  // The rings of an iris hang together only within themselves, and the first one is the pupil.
  const part = partsOf(mesh), last = Math.max(...part); return Float32Array.from(part, k => stroke(k === 0 ? 'pupil' : k === last && k > 1 ? 'ring' : 'rings', 3))
}
// Which way does each corner of a stroke go when the stroke gets wider? Away from the triangle that lies behind each of its open edges.
function spread(P, index, N) {
  const at = v => [P[3 * v], P[3 * v + 1], P[3 * v + 2]], open = new Map(), out = new Map(); for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3], c = index[i + (k + 2) % 3], key = Math.min(a, b) * 1e6 + Math.max(a, b); open.set(key, open.has(key) ? null : [a, b, c]) }
  for (const e of open.values()) { if (!e) continue; const [a, b, c] = e.map(at), t = sub(b, a), l = Math.hypot(...t); if (l < 1e-7) continue; const m = a.map((v, k) => (v + b[k]) / 2 - c[k]), s = dot(m, t) / l ** 2, d = m.map((v, k) => v - s * t[k]), w = Math.hypot(...d); if (w < 1e-8) continue; for (const v of e.slice(0, 2)) out.set(v, (out.get(v) ?? [0, 0, 0]).map((q, k) => q + d[k] / w)) }
  for (const [v, d] of out) { const l = Math.hypot(...d); if (l > .1) N.set(d.map(q => q / l), 3 * v) }
}
export function headed(face, { open = () => face.open ?? 0 } = {}) {
  const made = new Map(), split = (b, pens) => FACEPAINTS.flatMap((paint, d) => [...new Set(pens)].map(pen => { const name = new Map(), index = []; for (let i = 0; i < b.index.length; i += 3) if (b.dye[b.index[i]] === d && pens[b.index[i]] === pen) for (let k = 0; k < 3; k++) { const v = b.index[i + k]; if (!name.has(v)) name.set(v, name.size); index.push(name.get(v)) } return { paint, pen, corners: [...name.keys()], index } })).filter(q => q.index.length)
  return (body, fine, f = 0) => {
    const { at, look, up, size } = body.head, z = unit(look), x = unit(cross(up, z)), y = cross(z, x), k = fine > .4 ? 1 : 0, down = [-x[1], -y[1], -z[1]], key = `${k} ${face.hair === 'long' ? down.map(v => v.toFixed(1)) : ''}`; if (!made.has(key)) { const pieces = visagePieces({ ...face, fall: face.hair === 'long' ? down.map(v => +v.toFixed(1)) : null }, { skin: k, eyes: k, hair: k }), b = bodyOf(pieces, FACEPAINTS), pens = Float32Array.from(pieces.flatMap(p => [...penned(p, p.shape.mesh?.() ?? p.shape)])); spread(b.position, b.index.filter((_, i) => { const v = pens[b.index[i - i % 3]]; return v > 1.5 && v < 3.5 }), b.normal); made.set(key, { b, parts: split(b, pens) }) }
    const { b, parts } = made.get(key), s = size / .24, wide = open(f), to = (a, i, still) => { const q = lidded(b, i, a, wide, still ? undefined : [...b.limb.subarray(4 * i, 4 * i + 3)]); return [0, 1, 2].map(c => q[0] * x[c] + q[1] * y[c] + q[2] * z[c]) }; return parts.map(({ paint, pen, corners, index }) => { const n = corners.length, position = new Float32Array(3 * n), normal = new Float32Array(3 * n), along = new Float32Array(n), across = new Float32Array(n); corners.forEach((v, i) => { position.set(to(b.position, v).map((q, c) => at[c] + s * q), 3 * i); normal.set(to(b.normal, v, true), 3 * i); along[i] = b.raw[2 * v]; across[i] = b.raw[2 * v + 1] }); return { paint, pen, shape: { position, normal, along, across, index } } })
  }
}
// #endregion

// #region washer
// Somebody kneels at the bank and washes her long hair. She is an ordinary woman in a white kimono, down to the belt. What lies along the edge of the water behind her, and what one has taken for the edge, is the rest of her: twenty meters, and as thick as a child is wide. It moves once, by the width of a hand, and lies still again.
// She does nothing to anybody. Whoever comes close to any part of her is looked at, and then all of her goes into the river, and there are only rings.
const RIVER_ = { long: 21.5, sits: 0, belt: null }
const thickAt = q => .155 + .085 * soft(0, 3.2, q) - .20 * soft(8, 21, q) - .02 * soft(20, 21.5, q)
// The pen follows rings that are bent like scales, row behind row.
const scaled = (long, rings, sides) => shape('scales', () => { const s = new Sheet(); for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const q = long * (i / rings) ** 1.1, a = TAU * j / sides; s.vertex([Math.sin(a), Math.cos(a), q], (q + .028 * Math.abs(Math.sin(5.5 * a))) / long, j / sides); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } s.weave(0, rings + 1, sides + 1, false); return s })
// On the white body there is one black line for every row of scales: thin, bent, and only on its back.
export const rimmed = (long, rows, sides, { wide = .013, wave = .034, power = 1.1 } = {}) => shape('rows', () => { const s = new Sheet(); for (let k = 1; k < rows; k++) { const q0 = long * (k / rows) ** power, first = s.along.length, gap = long * power * (k / rows) ** (power - 1) / rows; for (let j = 0; j <= sides; j++) for (const e of [-1, 1]) { const a = TAU * (j / sides - .5) * .84, q = q0 + .30 * gap * Math.abs(Math.sin(5.5 * a)) + (void wave, 0) + e * wide * (1 - .5 * (2 * j / sides - 1) ** 2); s.vertex([1.012 * Math.sin(a), 1.012 * Math.cos(a), q], q / long, j / sides); s.given.push([s.along.length - 1, [Math.sin(a), Math.cos(a), 0], 1]) } for (let j = 0; j < sides; j++) { const v = first + 2 * j; s.index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2) } } return s })
const BONE = { tint: 'foam', tone: 'white' }, WASHES = { high: 1.66, wear: 'kimono', dye: { robe: BONE, collar: BONE }, legs: 0, shoes: null, plain: false, face: { hair: 'long', hang: 1.15, open: .10, brows: .45, old: .08, smile: .05, nose: .85, seed: 41 } }, washing = u => { const s = Math.sin(TAU * u), c = Math.cos(TAU * u); return { hips: [0, .34, 0], lean: [31 + 2 * s, 9], stoop: 26, look: [10, 34, 12], hands: [{ at: [.16, .62 + .10 * s, .56 + .02 * c], points: [-.5, -.5, .6], back: [.7, .3, .4], curl: .5 }, { at: [.03, .50 - .10 * s, .55 - .02 * c], points: [.5, -.6, .5], back: [-.5, .3, .7], curl: .5 }] } }
let film = null; const bather = () => film ??= (() => { const f = filmOf(u => [WASHES, washing(u)], { frames: 8, forms: [.49, .28], more: headed(WASHES.face) }), b = bodyFor(WASHES, washing(0)).belt; return { ...f, belt: b } })()
const lying = () => once('scales', () => [1, 0].map(k => bodyOf([{ shape: scaled(RIVER_.long, k ? 150 : 60, k ? 16 : 8), limb: 1, dye: 0 }, { shape: rimmed(RIVER_.long, k ? 62 : 26, k ? 32 : 11), limb: 1, dye: 1 }], [FACEPAINTS[1], FACEPAINTS[2]])))
// path: from the end of her tail along the bank to where she kneels, and on from there into the river and along its ground. kneels: the point of it at which her belt is while she kneels. to: which way the water is, in radians.
export function washerOn(stage, { path, kneels, to, seed = 1 }) {
  const rng = random('washer ' + seed), way = wayFor(path, { rows: 320 }), sits = (() => { let best = 0, least = 1e9; for (let s = 0; s < way.long; s += .02) { const d = Math.hypot(...sub(way.at(s), kneels)); if (d < least) { least = d; best = s } } return best })(), f = bather(), own = [0, 1].map(() => new Float32Array(4)), coil = [0].map(() => new Float32Array(4)), t = new Throng(stage, { name: 'bather', bodies: f.bodies, many: 1, motion: BATHER, rows: 2, ways: way.ways, uniforms: { ...f.uniforms, long_: way.long, belt_: { x: f.belt.at[0], y: f.belt.at[1], z: f.belt.at[2], isVector3: true } } }), b = new Throng(stage, { name: 'scales', bodies: lying(), many: 1, motion: SCALES, rows: 1, ways: way.ways, uniforms: { long_: way.long } })
  const w = { out: sits, v: 0, gone: false, wave: -1, next: rng(9, 16), phase: 0, seen: 0, look: 0, away: 0, wake: new Waker({ luck: 0, slow: 0 }) }; let half = { on: false }
  const tend = (_, { t: time, dt: passed, fresh, dark, guest, says }) => {
    const dt = hears(dark, guest.x, guest.z) ? 0 : passed, [x, y, z] = way.at(sits), far = Math.hypot(x - guest.x, z - guest.z); if (far > 120) return half = { on: false }; let near = far; for (let s = Math.max(0, w.out - RIVER_.long); s < w.out; s += 1.2) { const p = way.at(s); if (p[1] > -.3) near = Math.min(near, Math.hypot(p[0] - guest.x, p[2] - guest.z)) }
    const seen = seenAt(x, y + .8, z, .8); w.seen = seen > .3 && far < 45 ? w.seen + dt : Math.max(0, w.seen - .5 * dt); if (near < 26) looms(dark, .5 * soft(26, 8, near))
    // It moves once while he looks: a wave, from her down to the end of the tail. After that he waits for a long time.
    if (!w.gone) { w.phase += dt * (w.look > .5 ? .05 : .155); if (w.wave < 0) { if (w.seen > 2.5) w.next -= dt; if (w.next < 0) { w.wave = 0; w.next = rng(35, 70); says?.push(['scales', x, y, z]) } } else { w.wave += dt / 3.4; if (w.wave > 1) w.wave = -1 } }
    if (near < 3.4 && !w.gone && !fresh) { w.look += dt; looks(dark, 2); shows(dark, 'washer', [x, y + .85, z], { r: .35 }); if (w.look > .9) { w.gone = true; w.v = 0; says?.push(['dive', x, y, z]) } } else if (!w.gone) w.look = Math.max(0, w.look - dt)
    if (w.gone) { w.v = Math.min(9, w.v + 6.5 * dt); w.out = Math.min(way.long, w.out + w.v * dt); if (w.out >= way.long - .01) { w.away += dt; if (w.away > 70 && far > 30 && seen <= 0) Object.assign(w, { gone: false, out: sits, v: 0, away: 0, look: 0, wave: -1 }) } }
    const lean = soft(sits + .1, sits + 1.6, w.out), there = w.out < way.long - .05 ? 1 : 0; own[0].set([w.out, lean, to, w.phase]); own[1].set([there, 0, 0, 0]); coil[0].set([w.out, w.wave < 0 ? 0 : Math.sin(Math.PI * w.wave) ** .5 * .12, 9 * w.wave, there]); t.put(own, () => far < 24 ? 0 : 1); b.put(coil, () => near < 24 ? 0 : 1); return half = { near: near < 20 }
  }
  return [{ t, who: w, way, tend }, { t: b, tend: () => half }]
}
const HERSELF = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'
// rowA: how far she is along the way, how far she lies on it, which way she looks, where her hands are. rowB: is she there?
const BATHER = `${FILM}${ALONG}uniform vec3 belt_;
Body live(){${HERSELF}b.show=rowB.x;vec3 t=normalize(at_(rowA.x+.12)-at_(rowA.x-.25)),f=vec3(sin(rowA.z),0.,cos(rowA.z));b.y=normalize(mix(vec3(0.,1.,0.),t,rowA.y));b.x=normalize(cross(b.y,f)+vec3(1e-4,0.,0.));b.z=cross(b.x,b.y);b.beat=rowA.w;b.at=at_(rowA.x);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,b.beat,0.);p-=belt_;}`
// rowA: how far her belt is along the way, how far the wave moves her to the side, where the wave is, is she there?
const SCALES = `${ALONG}
Body live(){${STILL}b.show=rowA.w;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float q=p.z,s=rowA.x+.10-q,r=.155+.085*smoothstep(0.,3.2,q)-.20*smoothstep(8.,21.,q)-.02*smoothstep(20.,21.5,q);p.xy*=r;if(s<0.){p=at_(0.);return;}float w=rowA.y*smoothstep(.5,3.,q)*sin(.9*q-6.28318*rowA.z/9.*3.)*exp(-pow((q-2.4*rowA.z)/5.,2.));vec3 k=normalize(way(1.,clamp(s/long_,0.,1.)).xyz);ring_(p,n,s);p+=k*w;}`
export const washer = (where, how = {}) => keeper('washer', stage => washerOn(stage, where), how.world)
// #endregion
