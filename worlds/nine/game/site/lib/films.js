// Films: how a crowd of figures moves without costing the processor anything.
// A figure (figure.js) is worked out anew for every pose, with all its folds, and that takes some milliseconds. So a round of a walk is made once, as twelve or sixteen poses, and all of them are put into one table on the card: one row of numbers for every corner in every pose.
// In the picture each of a hundred people reads his place in the round, and the card mixes the two poses beside it. As every pose is a whole figure, everything goes along: cloth, hands, a bent back, eleven elbows.
//   const walk = filmOf(u => [{ wear: 'coat', high: 1.7 }, walking(u)], { frames: 14 })
//   new Throng(stage, { bodies: walk.bodies, uniforms: walk.uniforms, motion: walk.glsl + '…', rows: 2, … })     in bend(): filmed(p, n, u), u from 0 to 1
//   walkers([{ way, … }], { film, … })                                                                                a crowd that walks along lines
import * as T from '../vendor/three.module.min.js'
import { clamp, mix, random } from './core.js'
import { bonesOf, figurePieces, USUAL } from './figure.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'
import { lineOf } from './lampfolk.js'
import { watches } from './rows.js'

const TAU = 2 * Math.PI, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v)

// ---------------------------------------------------------------- ways to go

// #region walking
// One pose of a walk, for a place u in the round, from 0 to 1. He stays where he is, and the ground goes by below him: how far in one round is walking.stride(how).
//   step: how long one step is, in meters. lift: how high a foot comes. bob: whether the knees give way. arms: how far they swing, or null, if the hands have something else to do. lean, stoop: as in a pose. duty: the share of the round in which a foot stands. turn: how far the toes point outwards
const WALK = { step: .58, lift: .075, duty: .6, arms: .24, lean: [4, 0], stoop: 10, wide: .19, turn: 7, heel: 14, toe: 38, leg: USUAL.leg, high: 1.7, sway: .022, hands: null, look: [0, 6, 0], ease: .985 }
const usual = how => { const k = (how.high ?? 1.7) / 1.7, w = { ...WALK, ...how }; for (const n of ['step', 'lift', 'arms', 'wide', 'leg', 'sway']) if (how[n] === undefined && w[n]) w[n] *= k; return { ...w, k } }
export function walking(u, how = {}) {
  const w = usual(how), { step, lift, duty, k } = w, ball = .11 * k, foot = (phase, side) => {
    const q = fract(phase), stands = q < duty, t = stands ? 0 : (q - duty) / (1 - duty)
    const z = step * (stands ? .5 - q / duty : soft(0, 1, t) - .5), tilt = stands ? -w.heel * (1 - soft(0, .16, q / duty)) + w.toe * soft(.62, 1, q / duty) : mix(w.toe, -w.heel, soft(0, .75, t)), rise = stands ? 0 : lift * Math.sin(Math.PI * t) ** .8, a = tilt * Math.PI / 180
    return [side * w.wide * .5, rise + (tilt > 0 ? ball * Math.sin(a) : .07 * k * Math.sin(-a)), z + (tilt > 0 ? ball * (1 - Math.cos(a)) : 0), side * w.turn, tilt]
  }, L = foot(u, 1), R = foot(u + .5, -1), s = Math.sin(TAU * (u - .04)), c = Math.cos(TAU * (u + .04))
  // The hips lie over the foot that carries him, as high as this leg allows, and twice in every round a little lower.
  const carries = fract(u) < .5 ? L : R, dz = carries[2], ankle = USUAL.ankle * k + carries[1], y = ankle + Math.sqrt(Math.max(.01, (w.ease * w.leg) ** 2 - dz * dz)) + .01 * k, hips = [w.sway * s, y, .02 * k]
  const hang = side => { const a = side * c * w.arms, long = USUAL.arm * k * .96; return [side * (.225 * k + .012), y + .42 * k - long * Math.cos(a / long) - .04 * k, a + .06 * k] }
  return { feet: [L, R], hips, twist: -5 * c, lean: w.lean, stoop: w.stoop, look: w.look, hands: w.hands?.(u, { y, k }) ?? (w.arms ? [{ at: hang(1), points: [0, -1, .25 + .3 * c], back: [1, 0, .3], curl: .32 }, { at: hang(-1), points: [0, -1, .25 - .3 * c], back: [-1, 0, .3], curl: .32 }] : undefined), head: w.head?.(u, { y, k }) }
}
// How far he comes in one round: two steps, and what he covers while no foot of his stands still.
walking.stride = (how = {}) => { const { step, duty } = usual(how); return step / duty }
// Other ways to go. shuffle: on high clogs, with small steps. stride: on legs that are far too long. creep: low, with the hands near the ground. dance: both hands go up to one side and then to the other, and every fourth step goes back.
export const GAITS = {
  walk: {}, shuffle: { step: .30, lift: .03, toe: 14, heel: 3, duty: .66, arms: null, stoop: 14, turn: -4 }, stride: { step: 1.5, lift: .30, stoop: 18, duty: .58, arms: .4 },
  creep: { step: .46, lift: .05, ease: .74, lean: [46, 0], stoop: 34, arms: .3, look: [0, -10, 0] },
  dance: { step: .34, lift: .14, duty: .56, arms: null, hands: (u, { y, k }) => { const s = Math.sin(TAU * u), up = side => ({ at: [(.20 * side + .20 * s) * k, y + (.62 + .10 * Math.sin(TAU * 2 * u + side)) * k, .26 * k], points: [.45 * s, .8, .4], back: [0, .3, 1], curl: .2 }); return [up(1), up(-1)] } },
}
// #endregion

// ---------------------------------------------------------------- the film

// #region film
// make(u, f, fine) gives [measures, pose] for a place in the round, or for pose number f. forms: how fine each of the bodies is (figure.js, fine), the finest first. Every pose of a form has the same corners in the same order, so only their places are stored.
// The table is a picture on the card with four numbers in each point: where a corner is, and which way it faces, folded into the fourth. One film for all forms: limb_ says to the program where its own part begins.
const WIDE = 2048, folded = ([x, y, z]) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; return Math.round((x * .5 + .5) * 4095) * 4096 + Math.round((y * .5 + .5) * 4095) }
// more(body, fine, f): pieces that belong to pose number f as well, each with its own paint, for example a head with a real face (headed, in slide.js). pen: what the pen does with a piece (PENNED, in throng.js), or 1 for an ordinary one.
// tag(name, x, y, z): a number for a corner, worked out in the first pose, for whoever wants to move some of them by himself: name is the piece (coat, trousers, skin), and the number stands in hip.z of bend().
// partsOf(mesh): of which separate parts a surface consists. One number for each corner, 0 for the part that comes first.
export function partsOf({ along, index }) {
  const root = Uint32Array.from({ length: along.length }, (_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }; for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) { const a = find(index[i]), b = find(index[i + k]); root[Math.max(a, b)] = Math.min(a, b) }
  const names = new Map(); return Uint16Array.from(root, (_, i) => { const r = find(i); if (!names.has(r)) names.set(r, names.size); return names.get(r) })
}
// What the pen does with the skin of a figure (PENNED, in throng.js). It stays blank, like a face. Of two fingers side by side each has a number of its own, so there is one line between them and nothing else. The small lines at joints and nails are there for whoever is near enough to count them.
const NAILS = 2 + 10 * .0013, skinned = (p, neck) => { if (p.name === 'line') return NAILS; if (p.name !== 'skin') return 1; const mesh = p.shape.mesh?.() ?? p.shape, part = partsOf(mesh), P = mesh.position; let x = 0, y = 0, n = 0; part.forEach((k, i) => { if (!k) { x += P[3 * i]; y += P[3 * i + 1]; n++ } }); const first = neck && Math.abs(x / n - neck[0]) < .06 && y / n > neck[1] - .06 ? 1 : 0; return (_x, _y, _z, i) => part[i] < first ? 5 : (part[i] - first) % 2 ? 4 : 5 }
export function filmOf(make, { frames = 14, forms = [.45, .2], more = null, tag = null } = {}) {
  const parts = [], bodies = forms.map(fine => {
    let first = null; const at = parts.reduce((n, p) => n + p.length / 4, 0)
    for (let f = 0; f < frames; f++) { const [m, pose] = make(f / frames, f, fine), neck = first ? null : bonesOf(m, pose).neck?.[0], { pieces, paints, body: b } = figurePieces({ plain: true, steady: true, ...m, fine }, pose); for (const { paint, ...p } of more?.(b, fine, f) ?? []) { let k = paints.findIndex(q => JSON.stringify(q) === JSON.stringify(paint)); if (k < 0) k = paints.push(paint) - 1; pieces.push({ ...p, dye: k }) } const body = bodyOf(pieces.map(p => ({ ...p, limb: p.pen ?? (first ? 1 : skinned(p, neck)) })), paints), n = body.position.length / 3; if (tag && !first) { const own = body.tags = new Float32Array(n); let i = 0; for (const p of pieces) { const m = p.shape.mesh?.() ?? p.shape, N = m.along.length; for (let k = 0; k < N; k++, i++) own[i] = tag(p.name ?? '', body.position[3 * i], body.position[3 * i + 1], body.position[3 * i + 2]) } } first ??= Object.assign(body, { corners: n }); if (n !== first.corners) throw new Error(`pose ${f} of a film has ${n} corners, and the first one has ${first.corners}`); const out = new Float32Array(4 * n); for (let i = 0; i < n; i++) { out.set(body.position.subarray(3 * i, 3 * i + 3), 4 * i); out[4 * i + 3] = folded(body.normal.subarray(3 * i, 3 * i + 3)) } parts.push(out) }
    for (let i = 0; i < first.corners; i++) first.limb.set([at, first.corners, first.tags?.[i] ?? 0, first.limb[4 * i + 3]], 4 * i); return first
  })
  const cells = parts.reduce((n, p) => n + p.length / 4, 0), high = Math.ceil(cells / WIDE), table = new Float32Array(4 * WIDE * high); let o = 0; for (const p of parts) { table.set(p, o); o += p.length }
  const film = new T.DataTexture(table, WIDE, high, T.RGBAFormat, T.FloatType); film.minFilter = film.magFilter = T.NearestFilter; film.needsUpdate = true
  return { bodies, frames, table, uniforms: { film_: film, frames_: frames }, glsl: FILM, bytes: table.byteLength }
}
// filmed(p, n, u) puts a corner where it is at the place u of the round. drawn: so many pictures in a round, if it shall look as if somebody had drawn each of them, or 0.
export const FILM = `
#define PENS
uniform highp sampler2D film_;uniform float frames_;
vec3 unfold(float w){vec2 q=vec2(floor(w/4096.),mod(w,4096.))/4095.*2.-1.;vec3 n=vec3(q,1.-abs(q.x)-abs(q.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
vec4 cell_(int f){int i=int(limb_.x+.5)+f*int(limb_.y+.5)+gl_VertexID;return texelFetch(film_,ivec2(i%${WIDE},i/${WIDE}),0);}
void filmed(inout vec3 p,inout vec3 n,float u,float drawn){float f=fract(u)*frames_;if(drawn>0.)f=floor(fract(u)*drawn)/drawn*frames_;int N=int(frames_+.5),a=int(f)%N;vec4 q=cell_(a),r=cell_((a+1)%N);float t=fract(f);p=mix(q.xyz,r.xyz,t);n=normalize(mix(unfold(q.w),unfold(r.w),t)+vec3(0.,1e-5,0.));}
`
// #endregion

// ---------------------------------------------------------------- people who walk

// #region walkers
// ways: [{ way: [[x, z] or [x, z, y], …], closed, from, many, gap, speed: 1 }]. film: from filmOf(), and stride: meters in one round (walking.stride). They go one behind the other, each at his own place in the round.
// state(w, now): 1 somebody is there, 0 nobody (then he is not drawn), if somebody wants to decide it. size, turn: small differences between them.
const WALKS = `Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.y;b.beat=rowB.x;b.show=step(.01,rowB.z);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,b.beat,DRAWN_);}`
export function walkersOn(stage, ways, { film, stride = walking.stride(), seed = 1, speed = 1, high = () => 0, far = 160, near = 13, drawn = 0, state = () => 1, name = 'walkers' } = {}) {
  const rng = random(`walkers ${seed}`), lines = ways.map(w => ({ ...w, line: lineOf(w.way, { closed: w.closed, high }) })), who = lines.flatMap((w, g) => Array.from({ length: w.many ?? 1 }, (_, k) => ({ g, k, w, late: k * (w.gap ?? 1.4) + rng(-.15, .15), side: rng(-.18, .18), size: rng(.94, 1.06), luck: rng(), seen: false, near: false }))), n = Math.max(1, who.length), A = new Float32Array(4 * n), B = new Float32Array(4 * n), t = new Throng(stage, { name, bodies: film.bodies, uniforms: film.uniforms, many: n, motion: film.glsl + WALKS.replace('DRAWN_', drawn.toFixed(1)), rows: 2 })
  return { t, who, tend(_, now) {
    let any = false; who.forEach((q, i) => { const { line, from = 0, speed: own = 1 } = q.w, s = from + now.t * speed * own - q.late, [x, y, z, a] = line.at(q.w.closed ? s : ((s % line.long) + line.long) % line.long), on = state(q, now), px = x + q.side * Math.cos(a), pz = z - q.side * Math.sin(a), d = Math.hypot(px - now.eye[0], pz - now.eye[2]); q.seen = on > 0 && d < far; if (!q.seen) return; any = true; q.near = d < near; q.at = [px, y, pz]; A.set([px, pz, a, y], 4 * i); B.set([fract(s / (stride * q.size) + q.luck), q.size, on, q.luck], 4 * i) }); if (!any) return { on: false }; t.put([A, B], i => !who[i].seen ? -1 : who[i].near ? 0 : 1); return { near: true }
  } }
}
export const walkers = (ways, how) => keeper(how.name ?? 'walkers', stage => [walkersOn(stage, ways, how)], how.world)
// #endregion

// ---------------------------------------------------------------- people who stay where they are

// #region groups
// A group in which everybody has the same poses, and each of them has his own place between the first and the last one. spots: [[x, y, z, turn], …]. film: made of the poses, for example two: he looks at the wall, and he looks at us. does(q, now): the place of number q.i, from 0 (the first pose) to 1 (the last one).
const STAYS = `Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.y;b.beat=rowB.x;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,b.beat*(frames_-1.)/frames_*.9999,0.);}`
export function groupOn(stage, spots, { film, does = () => 0, seed = 1, far = 90, near = 9, same = false, name = 'group' } = {}) {
  const rng = random(`group ${seed}`), who = spots.map(([x, y, z, a = 0], i) => ({ i, n: spots.length, x, y, z, turn: a * Math.PI / 180, luck: rng(), size: same ? 1 : rng(.95, 1.05), gone: 9, at: 0 })), n = Math.max(1, who.length), A = new Float32Array(4 * n), B = new Float32Array(4 * n), t = new Throng(stage, { name, bodies: film.bodies, uniforms: film.uniforms, many: n, motion: film.glsl + STAYS, rows: 2 })
  who.forEach((q, i) => A.set([q.x, q.z, q.turn, q.y], 4 * i)); return { t, who, tend(_, now) { let any = false; who.forEach((q, i) => { q.far = Math.hypot(q.x - now.eye[0], q.z - now.eye[2]); if (q.far > far) return; any = true; q.at = does(q, now); B.set([q.at, q.size, 0, q.luck], 4 * i) }); if (!any) return { on: false }; t.put([A, B], i => who[i].far > far ? -1 : who[i].far < near ? 0 : 1); return { near: true } } }
}
export const group = (spots, how) => keeper(how.name ?? 'group', stage => [groupOn(stage, spots, how)], how.world)
// Everybody sits on a bench and looks at the wall. All of them have the same neck and the same hair, and their knees bend the wrong way. While nobody looks, one after the other turns his head, and only his head, and there is no face. In light they look at the wall again as soon as one looks away.
let SITS = null
export const sitsAtWall = () => SITS ??= filmOf((u, f) => [{ wear: 'coat', eyes: false, bends: { leg: -1 } }, { hips: [0, .56, -.14], feet: [[.10, 0, .36, 2], [-.10, 0, .36, -2]], hands: [{ at: [.115, .655, .16], points: [-.08, -.12, 1], back: [0, 1, .1], curl: .12 }, { at: [-.115, .655, .16], points: [.08, -.12, 1], back: [0, 1, .1], curl: .12 }], lean: [1, 0], stoop: 3, look: [f ? 174 : 0, f ? 6 : 2, 0] }], { frames: 2, forms: [.6, .3] })
export const seated = (spots, how = {}) => group(spots, { film: sitsAtWall(), same: true, name: 'waiters at the wall', ...how, does: (q, { guest, dark, dt }) => {
  const seen = watches(guest, [q.x, q.y + 1.2, q.z], { wide: 50 }); if (seen) { q.gone = 0; return q.at } q.gone += dt; const lit = dark.lamp?.on || dark.flare > .5; return q.gone > .5 + 1.5 * q.luck ? (lit ? 0 : 1) : q.at
} })
// #endregion
