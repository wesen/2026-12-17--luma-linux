// One of the Thousand: a child of stone, half a meter high. Its head is much too large, its eyes are two short lines, and it holds its hands in front of it. (nine/scenes/thousand.js are the drawings.)
// It is white, and the pen goes around it once. Everything else in it is a stroke: two eyes, a mouth, two hands, and behind the neck the bow with which its bib is tied. By the bow one knows a back, also from a distance.
// Whatever is black is somebody. They are not, so nothing in them is black, and they get paler with the distance instead of darker. Hardly any of them has a red bib.
//   const all = crowdOf(stage, 400, { name: 'the small ones' });  all.set(i, { x, y, z, turn, size, red, crack, … });  all.t.put(all.rows, i => form)
import { gridOf, Tool } from './figure.js'
import { SMALL } from './ninetynine.js'
import { shape } from './shapes.js'
import { bodyOf, Throng } from './throng.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sub = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

// #region stone
// Two stones, one on top of the other: [how high, half the width, half the depth, how far forwards]. Both are nearly boxes with round corners. The lower one goes into the ground, because they stand on a slope.
export const HIGH = .5
const ROBE = [[-.05, .094, .079, 0], [-.004, .095, .080, 0], [.012, .098, .083, 0], [.07, .096, .081, 0], [.14, .090, .076, 0], [.20, .089, .074, .001], [.242, .095, .072, .002], [.268, .091, .066, .002], [.287, .073, .056, .003], [.300, .049, .044, .004], [.316, .034, .034, .004]]
const HEAD = [[.303, .034, .033, .004], [.308, .056, .053, .005], [.321, .077, .072, .006], [.343, .0905, .084, .007], [.374, .0975, .090, .007], [.405, .0990, .092, .006], [.435, .0970, .0905, .004], [.462, .0890, .084, .002], [.482, .0735, .070, .001], [.495, .0510, .049, 0], [.501, .0240, .023, 0]]
const BOXY = 2.5, at_ = (T, y) => { let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i], t = hold((y - a[0]) / (b[0] - a[0])); return a.map((v, k) => lerp(v, b[k], t)) }
// A place on a stone, by its height and by the angle from its front, and the way out of it.
const on = (T, y, a, lift = 0) => { const [, w, d, z] = at_(T, y), s = Math.sin(a), c = Math.cos(a), r = (Math.abs(s / w) ** BOXY + Math.abs(c / d) ** BOXY) ** (-1 / BOXY); return [(r + lift) * s, y, (r + lift) * c + z] }
const outOf = (T, y, a) => { const e = .004, p = on(T, y, a), u = sub(on(T, y, a + .02), p), v = sub(on(T, y + e, a), on(T, y - e, a)), n = unit(cross(v, u)); return n[0] * Math.sin(a) + n[2] * Math.cos(a) < 0 ? n.map(q => -q) : n }
// The same place by how far it lies to the side. back: on the side to which it turns its back.
const angleAt = (T, y, x, back = false) => { const [, w, d] = at_(T, y), q = hold(Math.abs(x / w), 0, .999), z = d * (1 - q ** BOXY) ** (1 / BOXY), a = Math.atan2(x, z); return back ? Math.PI - a : a }
// (skin: rows of points around one of the stones, from below upwards.)
const skin = (T, sides, rows) => gridOf(rows.map(y => Array.from({ length: sides }, (_, i) => on(T, y, TAU * (.5 - i / sides)))), rows)
// #endregion

// #region strokes
// A stroke is as wide as the pen, wherever one stands, and it is left out where there is no room for it (PENNED, throng.js). gone: so wide the pen may become. what: [0 on the robe or 1 on the head, 0 always, 1 a crack, 2 only with a red bib, 3 only without one].
const stroke = (pts, gone, what, { wide = .0011 } = {}) => {
  const n = pts.length, position = [], normal = [], along = [], across = [], index = []
  pts.forEach(([p, out], i) => { const d = unit(sub(pts[Math.min(n - 1, i + 1)][0], pts[Math.max(0, i - 1)][0])), s = unit(cross(out, d)), end = i ? i === n - 1 ? .8 : 0 : -.8; for (const e of [-1, 1]) { position.push(...p.map((v, k) => v + e * .5 * wide * s[k] + .0012 * out[k])); normal.push(...unit(s.map((v, k) => e * v + end * d[k]))); along.push(i / (n - 1)); across.push(.5 + .5 * e) } })
  for (let i = 0; i < n - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  return { shape: { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) }, limb: 2 + 10 * gone, hip: [...what, 0], dye: 1 }
}
// Points between which the pen does not stop.
const smooth = (P, n) => { const L = P.length - 1; return Array.from({ length: n + 1 }, (_, k) => { const s = L * k / n, i = Math.min(L - 1, Math.floor(s)), t = s - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(q => P[hold(q, 0, L)]); return a.map((_, x) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)) }) }
const across = (T, P, back = false, n = 0) => (n ? smooth(P, n) : P).map(([x, y]) => { const a = angleAt(T, y, x, back); return [on(T, y, a), outOf(T, y, a)] })
// The bow: two loops and two ends, tied behind the neck. All of it lies a little off the stone.
const LOOPS = [[[-.004, .003], [-.024, .016], [-.045, .020], [-.047, .004], [-.039, -.012], [-.022, -.008], [-.004, -.002]], [[-.005, -.003], [-.013, -.024], [-.017, -.050], [-.030, -.046], [-.021, -.022], [-.008, .000]]], BOW = [0, .268]
const bowAt = ([x, y], s = 1) => { const q = [BOW[0] + s * x, BOW[1] + y], a = angleAt(ROBE, q[1], q[0], true); return [on(ROBE, q[1], a, .006), outOf(ROBE, q[1], a)] }
function strokes(form) {
  const all = [], put = (...q) => all.push(stroke(...q)), fine = form < 1
  // Closed eyes: they lie low, and not far from each other. All that is large about this face is the room around it.
  for (const s of [-1, 1]) put(across(HEAD, [[s * .0165, .3965], [s * .0300, .3958], [s * .0440, .3970]]), .030, [1, 0]); put(across(HEAD, [[-.0105, .3585], [0, .3578], [.0105, .3590]]), .013, [1, 0], { wide: .0008 })
  // Two hands, one beside the other, in the ends of two sleeves.
  for (const s of [-1, 1]) {
    put(across(ROBE, [[s * .0025, .101], [s * .0020, .124], [s * .0090, .141], [s * .0215, .146], [s * .0335, .137], [s * .0375, .119], [s * .0330, .103], [s * .0190, .097], [s * .0025, .101]], false, fine ? 18 : 9), .0065, [0, 0], { wide: .0008 })
    if (fine) for (const x of [.0125, .0235]) put(across(ROBE, [[s * x, .100], [s * (x - .0008), .1175]]), .0034, [0, 0], { wide: .0006 })
    put(across(ROBE, [[s * .0720, .232], [s * .0755, .200], [s * .0690, .170], [s * .0530, .151], [s * .0390, .143]], false, fine ? 10 : 6), .0075, [0, 0], { wide: .0008 })
  }
  for (const s of [-1, 1]) for (const loop of LOOPS) put((fine ? smooth(loop, 14) : loop).map(p => bowAt(p, s)), .0085, [0, 3], { wide: .0008 })
  // The crack: through one eye, and down to where the mouth ends.
  put(across(HEAD, [[.058, .4560], [.047, .4310], [.0395, .4170], [.0430, .3960], [.0350, .3720], [.0375, .3520], [.0330, .3400]]), .011, [1, 1], { wide: .0009 })
  return all
}
// #endregion

// #region bodies
// form 0: from an arm's length, 1: from four meters on, 2: from twelve, 3: from thirty. A bib is a piece of cloth that gets wider downwards and lies over the hands of nobody.
const FORMS = [[18, 11, 20, 11], [12, 7, 14, 8], [8, 5, 9, 6], [6, 3, 7, 4]], some = (T, n) => n >= T.length ? T.map(q => q[0]) : Array.from({ length: n }, (_, i) => T[Math.round(i * (T.length - 1) / (n - 1))][0])
const BIB = u => ({ y: lerp(.290, .1525, u), half: lerp(.80, 1.36, u ** .8), lift: .003 + .009 * u })
function cloth(form) {
  const c = new Tool(), q = c.of('bib'), n = [16, 8, 4, 3][form], m = [6, 3, 2, 1][form], first = q.along.length
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const { y, half, lift } = BIB(j / m), v = 2 * i / n - 1; q.vertex(on(ROBE, y + .022 * (j / m) ** 3 * v * v, v * half, lift + (form ? 0 : .0025 * (j / m) * Math.cos(11 * v))), j / m, i / n) } q.weave(first, m + 1, n + 1, false)
  // The red bow is not a stroke, but cloth.
  for (const s of [-1, 1]) for (const loop of LOOPS) { const p = loop.map(v => bowAt(v, s)[0]), k = q.along.length; p.forEach((v, i) => q.vertex(v, i / p.length, 0)); for (let i = 1; i < p.length - 1; i++) q.index.push(k, k + i, k + i + 1) } return shape('bib', () => q)
}
// 4 and 5 are the numbers of the head and of what is below it: no fold in them is drawn, and between the two there is a line.
export const RED = '#d8231a', PAINTS = [{ tint: 'foam', shade: 'foam', fade: 'foam', tone: 'white', darker: SMALL }, { tint: 'ink', shade: 'ink', fade: 'ink', tone: 'black' }, { tint: RED, shade: RED, fade: RED, tone: 'white', darker: SMALL }]
// The stone in one of their rows on which nobody stands (freestone.js). It belongs to the same crowd, so the same pen goes around it. LAID: with a bib on it, washed and folded, and FREE: without. TOP: how high it is.
export const TOP = .165, LAID = FORMS.length, FREE = LAID + 1
const LOW = [[-.09, .176, .152, 0], [0, .178, .154, 0], [.05, .176, .152, 0], [.115, .166, .144, 0], [.147, .150, .130, 0], [.160, .126, .108, 0], [.165, .080, .070, 0]]
function lowStone(laid) {
  const T = new Tool(), cloth_ = new Tool(), q = cloth_.of('laid'); T.grid('stone', skin(LOW, 24, LOW.map(r => r[0])), { ends: [null, 'flat'] })
  // Two layers, the upper one a little smaller, and nobody has laid it quite straight. One end of its string hangs over the edge.
  const quad = (...P) => { const k = P.map(p => q.vertex(p)); q.index.push(k[0], k[1], k[2], k[0], k[2], k[3]) }, layer = (w, d, a, b, turn, x = 0, z = 0) => { const s = Math.sin(turn), c = Math.cos(turn), P = (i, j, y, k = 1) => [x + k * (i * w * c + j * d * s), y, z + k * (j * d * c - i * w * s)], R = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let i = 0; i < 4; i++) { const [m, n] = [R[i], R[(i + 1) % 4]]; quad(P(...m, a), P(...n, a), P(...n, b), P(...m, b)) } quad(...R.map(r => P(...r, b))) }
  layer(.104, .074, TOP - .004, TOP + .017, .07); layer(.090, .062, TOP + .017, TOP + .036, .02, .003, -.004); const hem = [[.050, TOP + .0375, .02], [.062, TOP + .030, .078], [.070, TOP + .004, .100], [.074, TOP - .030, .142], [.071, TOP - .066, .153]]; for (let i = 1; i < hem.length; i++) { const [a, b] = [hem[i - 1], hem[i]], e = .007; quad([a[0] - e, a[1], a[2]], [b[0] - e, b[1], b[2]], [b[0] + e, b[1], b[2]], [a[0] + e, a[1], a[2]]) }
  const line = (...P) => stroke(P.map(p => [p, [0, .96, .28]]), .006, [0, 0], { wide: .0008 }); return bodyOf([{ shape: shape('stone', () => T.sheets.get('stone')), limb: 5, hip: [0, 0, 0], dye: 0 }, ...laid ? [{ shape: shape('laid', () => q), limb: 5, hip: [0, 0, 0], dye: 2 }, line([-.085, TOP + .0365, .014], [0, TOP + .0368, .017], [.090, TOP + .0365, .012]), line([-.030, TOP + .0365, -.062], [-.028, TOP + .0368, 0], [-.031, TOP + .0365, .056])] : []], PAINTS)
}
let made = null
export const smallBodies = () => made ??= [...FORMS.map(([a, b, c, d], form) => { const T = new Tool(); T.grid('robe', skin(ROBE, a, some(ROBE, b))); T.grid('head', skin(HEAD, c, some(HEAD, d)), { ends: [null, 'flat'] }); const of = name => shape(name, () => T.sheets.get(name)); return bodyOf([{ shape: of('robe'), limb: 5, hip: [0, 0, 0], dye: 0 }, { shape: of('head'), limb: 4, hip: [1, 0, 0], dye: 0 }, { shape: cloth(form), limb: 5, hip: [0, 2, 0], dye: 2 }, ...form < 3 ? strokes(form) : []], PAINTS) }), lowStone(true), lowStone(false)]
// #endregion

// #region motion
// No two of them are alike, and a few are very different. rowA: x, z, which way it looks, how high it stands. rowB: how large it is (0: nobody), 1 a red bib + 2 a crack, how far it nods, how far its head leans to the side. rowC: how far it leans, how wide it is, how heavy its head is, and which shoulder is the higher one.
const MOTION = `#define PENS
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=max(rowB.x,.001);b.show=step(.01,rowB.x);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  bool red=mod(rowB.y+.1,2.)>1.,cracked_=rowB.y>1.5;if(hip.y>.5&&!(hip.y<1.5?cracked_:hip.y<2.5?red:!red)){p=vec3(0.,.2,0.);return;}
  float up=clamp(p.y/.30,0.,1.2);
  if(hip.x>.5){vec3 neck=vec3(0.,.306,.004);p=(p-neck)*vec3(rowC.z,rowC.z,rowC.z)+neck;turned(p,n,neck,vec3(1.,0.,0.),rowB.z);turned(p,n,neck,vec3(0.,0.,1.),rowB.w);p.x+=rowC.x;}
  else{p.x*=rowC.y;float side=smoothstep(.10,.26,p.y)*(1.-smoothstep(.27,.31,p.y));p.y+=side*rowC.w*p.x;p.x+=side*rowC.w*.45*abs(p.x);p.x+=rowC.x*up*up;}
}`
// #endregion

// #region crowd
// Everybody of a crowd has a few numbers of his own. set() writes them down, and put() hands them to the card.
export function crowdOf(stage, many, { name = 'the small ones', region = 0 } = {}) {
  const [A, B, C] = [0, 1, 2].map(() => new Float32Array(4 * Math.max(1, many))), t = new Throng(stage, { name, bodies: smallBodies(), many: Math.max(1, many), motion: MOTION, rows: 3, region, body: false })
  return { t, rows: [A, B, C], set(i, { x, y, z, turn = 0, size = 1, red = false, crack = false, nod = 0, tilt = 0, lean = 0, wide = 1, heavy = 1, side = 0 }) { const k = 4 * i; A[k] = x; A[k + 1] = z; A[k + 2] = turn; A[k + 3] = y; B[k] = size; B[k + 1] = (red ? 1 : 0) + (crack ? 2 : 0); B[k + 2] = nod; B[k + 3] = tilt; C[k] = lean; C[k + 1] = wide; C[k + 2] = heavy; C[k + 3] = side } }
}
export const formAt = d => d < 4 ? 0 : d < 12 ? 1 : d < 30 ? 2 : 3
// What is its own about one of them. luck: a lambda that gives numbers from 0 to 1. One in twelve is not like the others at all: long and thin, short and wide, or about to fall over.
export function oneOf(luck) {
  const r = (a, b) => lerp(a, b, luck()), q = { size: r(.86, 1.12), lean: r(-.016, .016), wide: r(.93, 1.09), heavy: r(.94, 1.07), side: r(-.13, .13), tilt: r(-.05, .05), nod: r(-.02, .10), crack: luck() < .07, red: false }, odd = luck()
  return odd < .03 ? { ...q, size: r(1.18, 1.30), wide: r(.78, .86), heavy: r(.90, .95) } : odd < .06 ? { ...q, size: r(.74, .82), wide: r(1.14, 1.24), heavy: r(1.06, 1.12) } : odd < .085 ? { ...q, lean: Math.sign(q.lean) * r(.030, .044), tilt: Math.sign(q.lean) * r(.08, .18) } : q
}
// #endregion
