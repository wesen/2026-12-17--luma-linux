// Inside the School: a corridor that has no end. In the dark everything in it comes back every 22 meters, the doors and the six hooks with their satchels. Only what hangs on the fourth hook is different every time. (nine/scenes/school.js is the drawing.)
// The first time it is a satchel like the others. The second time a little hair has come out under its flap, and the third time it hangs to the knee. Then there is only hair, and it grows until it reaches the floor. From the sixth time on there is one hook more, and it is free. It is as high as the shoulder of whoever comes past.
// Whoever stands still before the free hook for a while stays there. He goes on, and in the next piece of the corridor somebody stands in that place, with the face to the wall, as tall as he is, in his coat, and with hair down to the floor.
//   corridorIn(place, world)     for the moves of the School (regions/yard.js)
// By the light of a lantern, and in the morning, it is a corridor like any other: six satchels, and a wall at both ends (endless, in school.js).
// Nothing ever changes while somebody looks. The corridor is unrolled: the piece that lies k pieces ahead already shows what will hang there k times later, and the piece behind still shows what has hung there. So he who is put back by 22 meters (again, in school.js) sees the same picture as before, and whoever turns back finds the satchel again.
import { bodyOf, Throng } from './throng.js'
import { Heap } from './heap.js'
import { random } from './core.js'
import { finish } from './shapes.js'
import { personOf, standingOn } from './standing.js'
import { knows, lookOf, looksLike, stays, staysOf } from './stays.js'
import { keeper } from './tenants.js'
import { seenAt } from './wake.js'
import { CEILING, DOOR, END, endless, EVERY, FLOOR, HALF, HALL, rounds } from './school.js'

const TAU = 2 * Math.PI, RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t
// #region measures
// In meters, x along the corridor from the middle of the door, y from the floor. On the wall of the classrooms the hooks follow each other to the south of the door: HOOKS, and FREE the one that is there only later. PEG: how high they are. SHUT: the middle of a door that is closed, on the side of the yard.
// THICK: the floor lies so far above the ground. AHEAD: from so many meters on the corridor is drawn nearer than it is, and SPACE is as far as it may reach then. LONG: so far one sees, to both sides.
export const HOOKS = [-4.1, -5, -5.9, -6.8, -7.7, -8.6], FREE = -9.5, PEG = 1.42, SHUT = 8.2, THICK = .015
const [YARD, ROOMS] = HALL, HIGH = CEILING - FLOOR, AHEAD = 10, SPACE = 15.5, LONG = 330, EYES = 1.6, FOURTH = HOOKS[3]
// How often has somebody come past, before he comes past piece number m of the unrolled corridor? The first piece to the north and the first one to the south of the door are both the first time.
export const timeOf = m => m < 0 ? -m : m + 1
// #endregion

// #region endless
// The corridor is longer than the house, and still it has to lie inside it: the slope begins behind its walls. So everything that is more than ten meters away comes nearer, but only along the line on which one sees it. The picture stays the same, for each eye by itself, and nothing from outside can come in between.
// Straight lines stay straight in it. It depends only on how far away something is, so it does not change either when somebody is put back.
const f = v => v.toFixed(4), frame = ([x, y, z], turn) => { const s = Math.sin(turn), c = Math.cos(turn); return `
const vec3 o_=vec3(${f(x)},${f(y)},${f(z)}),x_=vec3(${f(c)},0.,${f(-s)}),z_=vec3(${f(s)},0.,${f(c)});
vec3 in_(vec3 w){w-=o_;return vec3(dot(w,x_),w.y,dot(w,z_));}
vec3 near_(vec3 p,vec3 e){float d=abs(p.x-e.x)-${f(AHEAD)};return d>0.?e+(p-e)/(1.+d/${f(SPACE)}):p;}
vec3 through_(vec3 w){vec3 p=near_(in_(w),in_(eye));return o_+x_*p.x+vec3(0.,p.y,0.)+z_*p.z;}` }
const HOUSE = `uniform float mirror;Body live(){return Body(o_,x_,vec3(0.,1.,0.),z_,1.,0.,step(.5,abs(mirror-1.)),0.,0.,0.);}`
const PAINTS = [{ tint: 'foam', shade: 'foam', fade: 'foam', tone: 'white' }, { tint: 'ink', shade: 'ink', fade: 'ink', tone: 'black' }], WHITE = 0, BLACK = 1
// What heap h has built, as pieces for a throng: white and black, all of it with the same numbers for the program.
const pieces = (build, limb, hip) => { const h = new Heap(); build(h); return [...h.sheets].map(([kind, s]) => ({ shape: finish(s, false), dye: kind === 'white' ? WHITE : BLACK, limb, hip })) }
// #endregion

// ---------------------------------------------------------------- the bare corridor

// #region hall
// Two walls, a floor and a ceiling, and a black line along both sides of the floor. A door is a line around it.
// A strip runs along the corridor from a to b. rows: two edges, [y, z] each. It has four columns, and the program says where they stand: at both ends, and ten meters before the eye and behind it, where the nearer half begins (limb 2).
const strip = (dye, [y0, z0], [y1, z1], n, a = -1e5, b = 1e5) => ({ dye, limb: 2, hip: [a, b, 0], shape: { position: Float32Array.from([0, 1, 2, 3].flatMap(k => [k, y0, z0, k, y1, z1])), normal: Float32Array.from(Array(8).fill(n).flat()), along: new Float32Array(8), across: new Float32Array(8).fill(.5), index: [0, 1, 2].flatMap(k => [2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3]) } })
const skirting = (z, s, ...ends) => [strip(BLACK, [0, z + .03 * s], [.10, z + .03 * s], [0, 0, s], ...ends), strip(BLACK, [.10, z + .03 * s], [.10, z], [0, 1, 0], ...ends)]
const edge = (z, s) => strip(BLACK, [HIGH - .008, z + .004 * s], [HIGH + .01, z + .004 * s], [0, 0, s])
const outline = (h, x, half, high) => h.pipe('black', [[x - half, 0, YARD - .008], [x - half, high, YARD - .008], [x + half, high, YARD - .008], [x + half, 0, YARD - .008]], .012, 6)
const hall = () => {
  const { half: w, high } = DOOR, out = [strip(WHITE, [0, YARD + .05], [0, ROOMS - .05], [0, 1, 0]), strip(WHITE, [HIGH, YARD + .05], [HIGH, ROOMS - .05], [0, -1, 0]), strip(WHITE, [-.05, ROOMS], [HIGH + .05, ROOMS], [0, 0, 1]), ...skirting(ROOMS, 1), edge(ROOMS, 1), edge(YARD, -1)]
  for (let j = -16; j <= 16; j++) {
    const x = EVERY * j, a = x + w, b = x + EVERY - w; out.push(strip(WHITE, [-.05, YARD], [HIGH + .05, YARD], [0, 0, -1], a, b), strip(WHITE, [high, YARD], [HIGH + .05, YARD], [0, 0, -1], x - w, x + w), ...skirting(YARD, -1, a, b))
    // The way in, and the same way in again and again. Only one of them is open. The others end behind the lining, where nobody can look.
    out.push(...pieces(h => { for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-.05, YARD] : [YARD, -.05]; h.quad('white', [x + s * w, 0, a], [x + s * w, 0, b], [x + s * w, high, b], [x + s * w, high, a]); h.box('black', [s < 0 ? x - w - .01 : x + w, 0, YARD - .03], [s < 0 ? x - w : x + w + .01, .10, YARD]) } h.quad('white', [x - w, high, YARD], [x + w, high, YARD], [x + w, high, -.05], [x - w, high, -.05]); h.quad('white', [x - w, 0, -.02], [x + w, 0, -.02], [x + w, 0, YARD], [x - w, 0, YARD]) }, 1, [x, 0, 0]))
    out.push(...pieces(h => h.quad('white', [x + w, 0, -.05], [x - w, 0, -.05], [x - w, high, -.05], [x + w, high, -.05]), 1, [x, 0, 1]))
    out.push(...pieces(h => outline(h, x, w + .012, high + .012), 1, [x, .012, 2]), ...pieces(h => outline(h, x + SHUT, .5, 2.05), 1, [x + SHUT, .012, 2]))
  }
  // A wall at both ends: near ones by lantern, and in the dark one that is so far away that it is only a point.
  for (const s of [-1, 1]) for (const [dye, y0, y1, in_] of [[WHITE, -.05, HIGH + .05, 0], [BLACK, 0, .10, .03]]) out.push({ dye, limb: 3, hip: [in_, 0, 0], shape: { position: Float32Array.from([s, y0, YARD, s, y0, ROOMS, s, y1, ROOMS, s, y1, YARD]), normal: Float32Array.from(Array(4).fill([-s, 0, 0]).flat()), along: new Float32Array(4), across: new Float32Array(4).fill(.5), index: [0, 1, 2, 0, 2, 3] } })
  return bodyOf(out, PAINTS)
}
// rowA.x: is it endless now? The things of a piece (limb 1) go along with the piece in which the eye is, so they are the same everywhere. hip: where the middle of the thing is, how thick its line is, and 1 for whatever closes a door, but not the real one, 2 for the line around a door: the last ones are so close together that they would only be a black spot.
const HALLS = `
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  bool on=rowA.x>.5;vec3 e=in_(eye);float home=on?${f(EVERY)}*floor(e.x/${f(EVERY)}+.5):0.,low=on?e.x-${f(LONG)}:-${f(END)},high=on?e.x+${f(LONG)}:${f(END)};
  if(limb<1.5){
    float c=home+hip.x,d=abs(c-e.x);if(c<low||c>high||hip.z==1.&&abs(c)<1.){p=vec3(c,0.,0.);n=vec3(0.,1.,0.);return;}
    p.x+=home;if(hip.y>0.){float pen=.6*perPixel*length(p-e),room=8.*max(.3,abs(e.z-p.z))/(d*d*perPixel);p+=n*max(0.,pen-hip.y);if(room<5.){p=vec3(c,0.,0.);return;}}
  }else if(limb<2.5){float k=p.x,x=k<.5?-1e6:k<1.5?e.x-${f(AHEAD)}:k<2.5?e.x+${f(AHEAD)}:1e6;p.x=clamp(clamp(x,home+hip.x,home+hip.y),low,high);}
  else p.x=p.x<0.?low+hip.x:high-hip.x;
  if(on)p=near_(p,e);
}`
// #endregion

// ---------------------------------------------------------------- what hangs there

// #region satchel
// A satchel on its hook: a strap, a black body, and a white line where its flap ends. z runs from the wall into the corridor.
const hook = (h, x, y = PEG) => h.lathe('black', [x, y, ROOMS - .01], [0, 0, 1], [[0, .019], [.016, .019], [.020, .014], [.020, 0]], 14).pipe('black', [[x, y, ROOMS], [x, y, ROOMS + .076], [x, y + .010, ROOMS + .094], [x, y + .030, ROOMS + .102], [x, y + .062, ROOMS + .102]], .009, 6)
const satchel = (h, x) => h.box('black', [x - .15, PEG - .58, ROOMS + .02], [x + .15, PEG - .22, ROOMS + .15])
const strap = (h, x) => h.pipe('black', [[x - .09, PEG - .24, ROOMS + .06], [x - .004, PEG + .009, ROOMS + .06], [x + .004, PEG + .009, ROOMS + .06], [x + .09, PEG - .24, ROOMS + .06]], .006, 6)
const flap = (h, x) => h.box('white', [x - .15, PEG - .405, ROOMS + .145], [x + .15, PEG - .395, ROOMS + .1525])
// #endregion

// #region hair
// How hair lies on the floor: in locks, and every lock in one bow. A strand comes down at x, z, and then it goes on into direction c for far meters. turn: how much it bends on this way, and back: it bends the other way at its end.
const lies = (pts, R, thick, [x, z], { c, far, turn, back = .5 }, put = p => p) => { const n = 7; for (let q = 0; q < n; q++) { const k = far / n * (q ? 1 : .5); x += k * Math.sin(c); z += k * Math.cos(c); c += turn / n * (q < n * back ? 1 : -.8); pts.push(put([x, q ? thick : .009, z])); R.push(thick * (q < n - 1 ? .9 : .3)) } }
// Hair without anybody: n strands, from a hook down to about y = low. All of them begin at one point, and they come apart slowly, so there is no crown and no shoulder in it, and nobody takes it for a head. Its lines are fine, and between them one sees the wall, but never what is behind it.
// It meets in locks, so its end is torn. down: how far its ends lie on the floor. thick: how thick a strand is, wide and deep: half of how broad the whole is, and how far it stands out from the wall. dense: which part of it lets no light through, from above.
const hank = (h, { seed = 'hank', n = 120, low = .48, torn = .16, thick = .0022, wide = .16, deep = .13, locks = 11, down = 0, dense = .15, top = PEG + .012 } = {}) => {
  const rng = random(`hair ${seed}`), L = Array.from({ length: locks }, (_, i) => ({ a: ((i + .5) / locks * 2 - 1) * 80 * RAD + rng(-.10, .10), off: rng(-1, .55), sway: rng(TAU), k: rng(.70, .97), r: rng(.90, 1.10), c: ((i + .5) / locks * 2 - 1) * .95 + rng(-.3, .3), far: rng(.35, 1), turn: rng(-1.5, 1.5) })), open = s => 1 - Math.exp(-s / .27), at = (a, s, r) => [wide * r * open(s) * Math.sin(a), .035 + deep * r * open(s) * Math.cos(a)]
  for (let i = 0; i < n; i++) {
    const a = ((i + rng()) / n * 2 - 1) * 88 * RAD, l = L[Math.min(locks - 1, Math.floor((a / (88 * RAD) + 1) / 2 * locks))], r = (i % 3 ? 1 : rng(.5, .95)) * l.r, loose = rng() < .09, end = low + torn * (l.off * .5 + rng(-.42, .30)) - (loose ? rng(.02, .08) : 0), long = top - Math.max(end, 0), rests = down && end < low + .3 * torn, pts = [], R = []
    for (let j = 0; j <= 8; j++) { const t = j / 8, s = long * (t < .5 ? .72 * t : mix(.36, 1, (t - .5) * 2)), q = loose ? 0 : l.k * soft(.45, 1, t) ** 1.2, [x0, z0] = at(a, s, loose ? r * mix(1, 1.18, soft(.1, .6, t)) : r), [x1, z1] = at(l.a, s, .93 * l.r), sway = .007 * Math.sin(5 * s + l.sway) * soft(.15, .6, t); pts.push([FOURTH + mix(x0, x1, q) + sway, top - s, ROOMS + mix(z0, z1, q)]); R.push(thick * (t < .97 ? mix(1.15, .85, t) : .35)) }
    // What is too long lies down, away from the wall.
    if (rests) { const p = pts.at(-1), g = rng() < .15 ? L[Math.floor(rng(locks))] : l; p[1] = .02; R[R.length - 1] = thick * .85; lies(pts, R, thick, [p[0], p[2]], { c: g.c + rng(-.16, .16), far: down * g.far * rng(.5, 1), turn: g.turn + rng(-.4, .4) }) }
    h.pipe('black', pts, R, 3, false)
  }
  const s = h.of('black'), first = s.along.length, m = 44, rows = 9; for (let j = 0; j < rows; j++) for (let i = 0; i <= m; i++) { const a = (i / m * 2 - 1) * 84 * RAD, c = Math.abs((i / m * locks) % 1 - .5) * 2, long = (top - low) * dense * mix(1, .55, c ** .7), [x, z] = at(a, long * j / (rows - 1), .88); s.vertex([FOURTH + x, top - long * j / (rows - 1), ROOMS + z]) } s.weave(first, rows, m + 1, false); return h
}
// Hair that has come out from under the flap of the fourth satchel, over its front and past its bottom.
const strands = (h, { seed, groups, low, thick = .0022, torn = .1 }) => {
  const rng = random(`strands ${seed}`), line = PEG - .392; for (const [x, n, half, k = 0] of groups) for (let i = 0; i < n; i++) { const w = rng(-1, 1), end = low + k + torn * rng(-.5, .5), z = ROOMS + .156 + rng(0, .012), x0 = x + half * w, x1 = x + half * mix(w, Math.round(2.2 * w) / 2.6, .75) + rng(-.008, .008), pts = [0, .12, .35, .6, .85, 1].map(t => [FOURTH + mix(x0, x1, t * t) + .004 * Math.sin(6 * t + i), mix(line, end, t), z - .012 * Math.exp(-14 * t)]); h.pipe('black', pts, [1, 1, 1, .95, .85, .3].map(v => v * thick), 3, false) } return h
}
// #endregion

// #region mane
// The hair of whoever has stayed. It belongs to him, but he stands with the face to the wall, so one sees nothing else of his head. It falls from the crown over his back, narrower than his coat, and then it lies on the floor behind him.
// Black before black is nothing, so it has a few lines of light, and one of them on each side. All of it in his own measures, for eyes that are 1.6 m high: x to his right hand, z to where he looks.
const STANDS = .33, own = ([x, y, z]) => [FREE - x, y, ROOMS + STANDS - z], over = (v, y, out = 0) => {
  const k = y > 1.6 ? Math.sqrt(Math.max(0, 1 - ((y - 1.6) / .134) ** 2)) : 1, a = v * 128 * RAD, low = soft(1.50, 1.26, y), b = v * 82 * RAD, wide = mix(.086, .122, soft(0, 1.2, y)); return [mix((.098 + out) * k * Math.sin(a), (wide + out) * Math.sin(b), low), y + (y > 1.6 ? out * (1 - k) : 0), mix(.040 - (.120 + out) * k * Math.cos(a), -.128 - (.036 + out) * Math.cos(b), low)]
}
const mane = (h, level) => {
  const rng = random('mane'), rows = [1.734, 1.728, 1.712, 1.685, 1.645, 1.58, 1.50, 1.42, 1.34, 1.26, 1.05, .82, .60, .42], m = [28, 16, 10][level], locks = 7, L = Array.from({ length: locks }, (_, i) => ({ c: ((i + .5) / locks * 2 - 1) * .55 + rng(-.22, .22), far: rng(.26, .62), turn: rng(-1.5, 1.5), back: rng(.4, .8) })), s = h.of('black'), first = s.along.length
  for (const [j, y] of rows.entries()) for (let i = 0; i <= m; i++) { const v = i / m * 2 - 1, c = Math.abs((i / m * locks) % 1 - .5) * 2; s.vertex(own(over(v, j === rows.length - 1 ? y - .24 * (1 - c ** .8) : y))) } s.weave(first, rows.length, m + 1, false)
  const n = [84, 36, 14][level], thick = [.0023, .0036, .006][level]; for (let i = 0; i < n; i++) {
    const v = (i + rng()) / n * 2 - 1, to = (Math.round(v * locks / 2 - .5) + .5) * 2 / locks, k = rng(.2, .85), pts = [], R = []; for (const [y, t] of [[.62, 0], [.45, .15], [.30, .4], [.16, .75], [.05, 1]]) { const q = over(mix(v, to, t * k), y); pts.push(own(q)); R.push(thick) }
    // Most of it lies straight behind him.
    const g = L[Math.min(locks - 1, Math.floor((v + 1) / 2 * locks))], [x, , z] = over(mix(v, to, k), 0); lies(pts, R, thick, [x, -z], { c: g.c + rng(-.10, .10), far: g.far * rng(.45, 1), turn: g.turn + rng(-.35, .35), back: g.back }, ([x, y, z]) => own([x, y, -z])); h.pipe('black', pts, R, 3, false)
  }
}
const lights = (h, level) => { const rng = random('lights'), n = [13, 7, 0][level]; for (let i = 0; i < n; i++) { const v = (i / (n - 1) * 2 - 1) * .97, side = i === 0 || i === n - 1, from = side ? 1.63 : rng() < .45 ? 1.725 : rng(1.0, 1.55), to = side ? .34 : rng(.30, .30 + .55 * (from - .3)), k = 16; h.pipe('white', Array.from({ length: k + 1 }, (_, j) => { const y = mix(from, to, j / k); return own(over(v + (side ? 0 : .035 * Math.sin(3.1 * y + 2 * i) * (y < 1.5 ? 1 : 0)), y, .0035)) }), Array.from({ length: k + 1 }, (_, j) => .0016 * Math.min(1, .25 + 6 * Math.min(j, k - j) / k)), 3, false) } }
// #endregion

// #region hung
// Everything on the wall, for every time. hip: from which time on it hangs there and until when, and how thick its line is. In a picture a line is never thinner than the pen. limb 2: the free hook, as high as rowA.z says. limb 3: the hair of whoever stands there.
// rowA: where the door of this piece is, the how-manieth time it is, how high the free hook is, or how large somebody is who stands there now, as a number below 0, or 0 if there is neither, and whether the corridor is endless now.
const hung = level => {
  const out = [], ever = [1, 9], many = [1, .42, .16][level], thin = .0022 / many ** .62, add = (build, [a, b] = ever, pen = 0, limb = 1) => out.push(...pieces(build, limb, [a, b, pen]))
  for (const x of HOOKS) { const when = x === FOURTH ? [1, 3] : ever; add(h => hook(h, x), ever, .009); add(h => satchel(h, x), when); add(h => strap(h, x), when, .006); if (!level) add(h => flap(h, x), when) }
  const some = v => Math.max(3, Math.round(v * many)); add(h => strands(h, { seed: 'two', thick: thin, low: .665, torn: .07, groups: [[.035, some(13), .035], [-.075, some(5), .012, .06]] }), [2, 2], thin); add(h => strands(h, { seed: 'three', thick: thin, low: .47, torn: .13, groups: [[0, some(96), .145]] }), [3, 3], thin)
  for (const [time, how] of [[4, { low: .52 }], [5, { low: .30 }], [6, { low: .03, torn: .2, down: .34, n: 150 }]]) add(h => hank(h, { thick: thin, dense: [.15, .3, .6][level], ...how, n: some(how.n ?? 120) }), [time, time === 6 ? 9 : time], thin); add(h => hook(h, FREE, 0), ever, .009, 2); add(h => mane(h, level), ever, .0023, 3); if (level < 2) add(h => lights(h, level), ever, .0016, 3); return bodyOf(out, PAINTS)
}
const HUNG = `
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  vec3 e=in_(eye);if(limb>2.5?rowA.z>=0.:limb>1.5?rowA.z<=0.:rowA.y<hip.x-.5||rowA.y>hip.y+.5){p=vec3(rowA.x,0.,0.);n=vec3(0.,1.,0.);return;}
  if(limb>2.5){vec3 at=vec3(${f(FREE)},0.,${f(ROOMS + STANDS)});p=at-(p-at)*rowA.z;}else if(limb>1.5)p.y+=rowA.z;
  p.x+=rowA.x;if(hip.z>0.)p+=n*max(0.,.6*perPixel*length(p-e)-hip.z);if(rowA.w>.5)p=near_(p,e);
}`
// #endregion

// ---------------------------------------------------------------- what the corridor knows

// #region here
let bodies = null, oneself = null
const WAIT = 3, SIDES = 14, PEOPLE = 7
export function corridorOn(stage, world, { at: [X, Z], y: Y, turn }) {
  const sn = Math.sin(turn), cs = Math.cos(turn), into = (x, y, z) => [(x - X) * cs - (z - Z) * sn, y - Y, (x - X) * sn + (z - Z) * cs], from = (u, w) => [X + u * cs + w * sn, Z - u * sn + w * cs], text = frame([X, Y, Z], turn), S = world.now.corridor = { u: 0, night: false, inside: false, high: EYES, hook: 0, since: 0, mine: null, all: null, there: new Set() }
  bodies ??= { hall: hall(), hung: [0, 1, 2].map(hung) }; oneself ??= personOf({ wear: 'coat', seed: 5 })
  // Once in every picture, before anything is drawn. o is the number of a door, and the hooks to the south of it are piece number o - 1.
  let last = null; const think = now => {
    if (last === now.t) return; last = now.t; const { guest: g, dt } = now, [u, y, w] = into(g.x, g.y, g.z), hall = Math.abs(u) < HALF - 1 && y > 0 && y < 3, inside = hall && w < -.1 && w > ROOMS - .3, R = world.now.rounds ?? rounds(), home = Math.round(u / EVERY), night = endless(), time = o => timeOf(o - 1 + R)
    Object.assign(S, { u, w, night, inside, R, home, time, far: Math.hypot(Math.max(0, Math.abs(u) - END), w) }); const dark = world.now.dark, dry = hall && w < 9 && w > ROOMS - 1 ? S.dry ??= { at: from(0, (YARD + ROOMS) / 2), turn, half: [30, (YARD - ROOMS) / 2 + .1], y: [Y - .3, Y + HIGH] } : null; if (dark && (dry || dark.dry === S.dry)) dark.dry = dry
    const mine = staysOf(world).yard ?? (world.now.stayed ? { high: EYES } : null); S.mine = mine; if (S.all === null || world.now.stayed) S.all = !!mine
    // Outside everything begins anew, like the rounds. Whoever has stayed once is there from the first time on.
    if (!hall || w > 1 || w < ROOMS - .4) { Object.assign(S, { hook: 0, since: 0, own: null, all: !!mine }); S.there.clear(); return } if (!night) { S.since = 0; return }
    if (inside) follows(now, u + EVERY * R, w); else Object.assign(P, { at: null, far: 0 })
    // His shoulder: a quarter of a meter below his eyes. The hook stays as high as it was when it could be seen for the first time.
    if (inside) { S.high = S.hook || S.since ? S.high : S.measured ? S.high + (hold(y, .9, 2.2) - S.high) * (1 - Math.exp(-dt / 1.5)) : hold(y, .9, 2.2); S.measured = true; if (!S.hook && [-2, -1, 0, 1, 2].some(k => time(home + k) >= 6)) S.hook = S.high - .25 }
    // Does he stand before the free hook?
    const o = Math.round((u - FREE) / EVERY), before = inside && !mine && S.hook && time(o) >= 6 && Math.abs(u - EVERY * o - FREE) < .75 && g.still > .5; S.since = before ? S.since + dt : 0; if (S.since > WAIT) { S.own = o - 1 + R; stays(world, 'yard', S.mine = { high: +hold(y, .9, 2.2).toFixed(2) }) }
    // From then on he stands there in every piece, as soon as nobody sees that place, or if it is so far away that nobody could tell. Where he has stood himself, he only stands when he has gone away.
    // In the moment in which somebody is put back nobody knows yet what he sees, so nothing happens in it.
    const first = now.fresh || S.all && !S.there.size, same = S.was === R; S.was = R; if (S.mine && (first || same)) for (let k = -PEOPLE; k <= PEOPLE; k++) { const m = home + k - 1 + R, d = Math.abs(EVERY * (home + k) + FREE - u); if (S.there.has(m) || !S.all && timeOf(m) < 6) continue; const [x, z] = from(EVERY * (home + k) + FREE, ROOMS + .3); if (d > 95 || d > (first || S.own !== m ? 2 : 7) && (first || seenAt(x, Y + 1, z, 1) < .02)) S.there.add(m) }
  }
  // Whoever walks in here and stops hears one more step, a moment later. It comes from where he has come from, and if he looks there, there is nothing. He is measured in the unrolled corridor, so nobody hears anything when he is put back.
  const P = { at: null, pace: 0, far: 0, due: 0, way: 1, rng: random('one more step') }, follows = ({ dt, guest: g, dark, says }, ...at) => {
    const [d, e] = P.at ? at.map((v, k) => v - P.at[k]) : [0, 0], l = Math.hypot(d, e); P.at = at; if (!dt || l > 3) return; P.pace += (l / dt - P.pace) * (1 - Math.exp(-8 * dt)); if (P.pace > .5) { P.far += l; P.due = P.rng(.3, .5); if (Math.abs(d) > .5 * l) P.way = Math.sign(d); return }
    if (P.far < 2.5 || (P.due -= dt) > 0) return; P.far = 0; const [x, z] = from(S.u - 2.3 * P.way, S.w); if (!dark?.followed && g.ahead(x, g.y, z) < .3) says?.push(['sole', x, Y + .05, z])
  }
  const A = new Float32Array(4), B = new Float32Array(4 * (2 * SIDES + 1)), bare = new Throng(stage, { name: 'corridor', bodies: [bodies.hall], many: 1, motion: text + HOUSE + HALLS, rows: 1, casts: false, body: false }), wall = new Throng(stage, { name: 'hooks', bodies: bodies.hung, many: 2 * SIDES + 1, motion: text + HOUSE + HUNG, rows: 1, casts: false, body: false })
  return [
    { t: bare, tend(_, now) { think(now); if (S.far > 140) return { on: false }; A[0] = S.night && S.inside ? 1 : 0; bare.put([A]); return { near: false } } },
    { t: wall, tend(_, now) {
      think(now); if (S.far > 60) return { on: false }; const on = S.night && S.inside, home = on ? S.home : 0; for (let i = 0; i <= 2 * SIDES; i++) { const o = home + i - SIDES, m = o - 1 + S.R; B.set([EVERY * o, S.night ? Math.min(6, timeOf(m)) : 1, !S.night ? 0 : S.mine && on && S.there.has(m) ? -S.mine.high / EYES : S.hook && timeOf(m) >= 6 && Math.abs(o - S.home) < 3 ? S.hook : 0, on ? 1 : 0], 4 * i) }
      wall.put([B], i => { const x = B[4 * i] - 7, d = Math.abs(x - S.u); return !on && (x < -END || x > END) ? -1 : d < 9 ? 0 : d < 27 ? 1 : 2 }); return { near: false }
    } },
    standingOn(stage, Array.from({ length: 2 * PEOPLE + 1 }, () => [X, Y, Z, 0, 0]), { person: oneself, name: 'stays yard', through: text, near: 9, middle: 24, does(q, now) {
      // Whoever stands in a piece keeps his number for as long as one sees him, so nothing about him changes while one walks.
      think(now); q.size = 0; if (!S.night || !S.inside || !S.mine) return; const m = S.home - 1 + S.R, n = 2 * PEOPLE + 1, k = ((q.i - m + PEOPLE) % n + n) % n - PEOPLE, o = S.home + k; if (!S.there.has(m + k)) return; const [x, z] = from(EVERY * o + FREE, ROOMS + STANDS); Object.assign(q, { x, y: Y, z, turn: turn + Math.PI, size: S.mine.high / EYES, far: Math.hypot(x - now.eye[0], z - now.eye[2]) })
    } }),
  ]
}
looksLike('yard', () => ({ mane: { far: 1 } }))
export function corridorIn(place, world) {
  const w = world.wonders?.find(q => q.key === 'tenpasttwo'); if (!w) return []; const [x, z] = w.at, y = w.y + world.options.water + FLOOR + THICK, sn = Math.sin(w.turn * RAD), cs = Math.cos(w.turn * RAD), before = ROOMS + .75
  knows(world, 'yard', { ...lookOf('yard'), at: [x + FREE * cs + before * sn, z - FREE * sn + before * cs], facing: w.turn * RAD + Math.PI })
  return [{ key: 'corridor', at: [x, z], y, turn: 0, part: keeper('corridor', stage => corridorOn(stage, world, { at: [x, z], y, turn: w.turn * RAD }), world) }]
}
// #endregion
