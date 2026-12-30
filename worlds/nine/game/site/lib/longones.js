// The long ones. Nothing about them is strange but one measure, and that one is very wrong.
//   upper(windows, { world })      somebody in a white robe stands in the lane and looks in at a window of the upper floor. windows: [[x, y, z, dx, dz], …], the middle of each window and the way out of it, in meters of the world
//   fishers(spots, { world, dry, seat }) the two who fish for shadows. spots: [[x, z], …], where they can stand. One has the legs, the other the arms. dry: there is no water, and they fish all the same. Rings spread around them on the stones
//                                  seat: { at, by, turn, takes }: a free place. If somebody stands still in it, they come by these points, stand behind him, fish for his shadow, and lay it there
//   lightAt([x, y, z, dx, dz])     the light in such a window
// Both are films (films.js): poses that have been worked out once with all their folds, and the processor only says which two of them are mixed now.
// By lantern she is a robe that somebody has hung on a pole to dry, and they are two poles in the water. Without it they mind their own business. Whoever stands below her is looked at for a while, and then she goes on looking in upstairs.
import { aloft, part } from './core.js'
import { bodyFor, USUAL } from './figure.js'
import { filmOf, walking } from './films.js'
import { besides } from './filmwork.js'
import { headed } from './slide.js'
import { glares, keeper } from './tenants.js'
import { Throng } from './throng.js'
import { boundAt, hears, looks, looms, seenAt, shows, stands, Waker, writes } from './wake.js'
import { inked } from './inked.js'

const TAU = 2 * Math.PI, RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, most) => v + hold(goal - v, -most, most)
// Two poses of a film, by their numbers, and how far it is from one to the other.
const MIXED = `void mixed_(inout vec3 p,inout vec3 n,float a,float b,float t){vec4 q=cell_(int(a+.5)),r=cell_(int(b+.5));p=mix(q.xyz,r.xyz,t);n=normalize(mix(unfold(q.w),unfold(r.w),t)+vec3(0.,1e-5,0.));}
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.pose=rowB.w;b.show=step(rowB.w,1.5);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
`

// ---------------------------------------------------------------- the upper window

// #region her
// HIGH: how high the middle of a window lies above the lane, and OUT: how far from the wall she stands. Her poses: she looks in in the middle, on the left and on the right, then she turns her head to the lane, in three steps to her left, and in three to her right, and in the last one her sleeves hang down.
export const HIGH = 4.2, OUT = .86
const FACE = { hair: 'long', hang: .95, open: .74, eye: 1.08, brows: .25, nose: .8, old: .02, smile: .04, long: .10, seed: 23 }, SHE = { high: 1.7, leg: 2.95, arm: .80, neck: .25, necks: 2, wear: 'kimono', shoes: 'clog', cut: { hem: 2.86, flare: .02, folds: 4 }, plain: false, face: FACE }
const pane = (x, y, side, z = OUT - .05) => ({ at: [x, y, z], points: [-.30 * side, .92, .25], back: [.55 * side, .1, -.8], curl: .06, spread: .22 }), inside = side => ({ at: [side * .27, 2.76, .10], points: [0, -1, .1], back: [side, 0, .3], curl: .3 })
const looksIn = x => ({ lean: [9, 24 * x], stoop: 18, look: [-24 * x, 6, 16 * x], hands: [pane(x + .23, 4.06 - .10 * x, 1), pane(x - .23, 4.06 + .10 * x, -1)] }), away = (deg, down, back) => ({ lean: [9 - back, 0], stoop: 18 - 1.4 * back, look: [deg, down, 0], hands: [pane(.23, 4.06, 1), pane(-.23, 4.06, -1)] })
const HERS = [looksIn(0), looksIn(-.30), looksIn(.30), ...[1, -1].flatMap(s => [away(48 * s, 12, 2), away(98 * s, 26, 5), away(146 * s, 40, 8)]), { lean: [3, 0], stoop: 6, look: [0, 12, 0], hands: [inside(1), inside(-1)] }].map(q => ({ feet: [[.12, 0, .03, 4], [-.11, 0, -.05, -4]], ease: .985, ...q }))
const LEFT = [0, 3, 4, 5], RIGHT = [0, 6, 7, 8], HANGS = 9
// What belongs to what: 1 the head and all of its hair, 2 the hands, 3 the feet, 0 the robe.
const tagOf = (name, x, y, z) => name === '' ? 1 : ['skin', 'line'].includes(name) ? (y < 3.2 ? 3 : z < .32 && Math.abs(x) < .10 && y > 3.45 ? 1 : 2) : ['sock', 'wood', 'band'].includes(name) ? 3 : 0
let her = null; const herFilm = () => her ??= (() => { const face = headed(FACE); return { ...filmOf((_, f) => [SHE, HERS[f]], { frames: HERS.length, forms: [.5, .26], more: face, tag: tagOf }), nape: bodyFor(SHE, HERS[HANGS]).head.at } })()
// rowB: from which pose, to which, how far, and b.pose: how much of a robe on a pole she is.
const HUNG = `${MIXED}uniform vec3 nape_;
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){mixed_(p,n,rowB.x,rowB.y,rowB.z);float s=smoothstep(0.,1.,b.pose);if(s<=0.)return;
  if(hip.z>2.5)p=mix(p,vec3(p.x*.16,p.y,nape_.z*.25+p.z*.16),s);else if(hip.z>1.5)p=mix(p,vec3(sign(p.x)*.33+.05*p.x,2.95+.05*(p.y-3.),nape_.z*.8),s);else if(hip.z>.5)p=mix(p,nape_+vec3(.2*p.x,-.10+.02*(p.y-nape_.y),.1*(p.z-nape_.z)),s);
  else{float low=1.-smoothstep(.1,2.6,p.y),c=nape_.z*mix(.25,.95,smoothstep(0.,3.6,p.y));p=mix(p,vec3(p.x*(1.+.12*low),p.y+.62*low-.03,c+(p.z-c)*.42+.03*sin(p.y*2.1)*low),s);}}`
// #endregion

// #region upper
// How long she looks at one part of the room, how near he may come before she minds him (NEAR), and from how far away she can be somewhere else when he looks again.
const NEAR = 11, ELSE = 13
export function upperOn(stage, windows, { seed = 1 } = {}) {
  const film = herFilm(), [x_, y_, z_] = film.nape, A = new Float32Array(4), B = new Float32Array(4), t = new Throng(stage, { name: 'upper', bodies: film.bodies, uniforms: { ...film.uniforms, nape_: { x: x_, y: y_, z: z_, isVector3: true } }, many: 1, motion: film.glsl + HUNG, rows: 2 }), wake = new Waker({ luck: 0, slow: 1.1 }), rng = (() => { let q = seed * 7919 % 1e4; return (a = 1, b = null) => { q = (q * 48271 + 11) % 2147483647; const r = q / 2147483647; return b === null ? r * a : lerp(a, b, r) } })()
  const S = { i: 0, list: [0, 0], u: 1, pace: 1, wait: 3, mind: 0, calm: 0, met: false, unseen: 0, hung: 0, looks: null, thing: 0 }, go = (list, pace) => Object.assign(S, { list, u: 0, pace })
  return { t, who: S, tend(_, { dt: passed, fresh, guest, dark, says }) {
    let [x, y, z, dx, dz] = windows[S.i]; let sx = x + dx * OUT, sz = z + dz * OUT, far = Math.hypot(guest.x - sx, guest.z - sz); const dt = hears(dark, sx, sz) ? 0 : passed
    const lit = Math.max(glares(dark.lamp) && Math.max(dark.lit?.(sx, y - 2.6, sz) ?? 0, dark.lit?.(sx, y - .9, sz) ?? 0) > .2 ? 1 : 0, dark.flare > .5 ? 1 : 0, boundAt(dark, sx, y - 2.8, sz)), awake = wake.step(fresh ? 9 : dt, lit, Math.max(.05, dark.night ?? 1)); if (fresh) wake.state = lit ? 0 : 1; const was = S.thing; S.thing = 1 - awake; if (was < .4 && S.thing >= .4 && far < 20) says?.push(['flap', sx, y - 1, sz])
    const seen = seenAt(sx, y - 1.4, sz, 1.9); S.unseen = seen > 0 ? 0 : S.unseen + dt
    // Nobody sees her, he is not near, and she has already looked at him once: then it is another window.
    if (S.met && S.unseen > 1.5 && far > ELSE && windows.length > 1) { const next = windows.map((w, i) => [i, Math.hypot(w[0] - guest.x, w[2] - guest.z), seenAt(w[0], w[1] - 1.4, w[2], 1.9)]).filter(([i, d, s]) => i !== S.i && d > ELSE + 2 && s <= 0).sort((a, b) => a[1] - b[1])[0]; if (next) { Object.assign(S, { i: next[0], met: false, unseen: 0, list: [0, 0], u: 1, wait: rng(2, 5), looks: null, mind: 0 }); [x, y, z, dx, dz] = windows[S.i]; sx = x + dx * OUT; sz = z + dz * OUT; far = Math.hypot(guest.x - sx, guest.z - sz) } }
    const turn = Math.atan2(-dx, -dz), side = Math.sin(short(Math.atan2(guest.x - sx, guest.z - sz) - turn)) > 0 ? LEFT : RIGHT, last = S.list.at(-1); S.wait -= dt; S.calm -= dt
    if (awake > .95) {
      if (S.u >= 1) {
        if (S.looks) { looks(dark, 2); shows(dark, 'upper', [sx, y - .1, sz], { r: .34 }); if (S.wait < 0) { go([...S.looks].reverse(), .62); S.looks = null; S.wait = rng(2, 4); S.calm = rng(14, 24); S.met = true } }
        else { S.mind = far < NEAR && S.calm < 0 ? S.mind + dt * (guest.speed > 2 ? 2 : 1) : Math.max(0, S.mind - dt); if (S.mind > 1.3) { if (last === 0) { go(side, .85); S.looks = side; S.wait = 1 / .85 * 3 + rng(3.5, 5.5); S.mind = 0 } else if (S.wait < 1e9) go([last, 0], .5) } else if (S.wait < 0) { const to = last === 0 ? (rng() < .5 ? 1 : 2) : 0; go([last, to], .34); S.wait = rng(5, 10) } }
      } else S.u = Math.min(1, S.u + dt * S.pace / (S.list.length - 1))
    }
    if (far < 14) looms(dark, .5 * soft(14, 5, far) * awake); if (far < 30) stands(dark, sx, sz, .3, y - 4.6, y - 2)
    const v = S.u * (S.list.length - 1), k = Math.min(S.list.length - 2, Math.floor(v)), e = v - k, ease = S.list.length > 2 ? e : soft(0, 1, e); A.set([sx, sz, turn, y - HIGH]); if (S.thing > .01) { S.from ??= e > .5 ? S.list[k + 1] : S.list[k]; B.set([S.from, HANGS, soft(0, .55, S.thing), soft(.15, 1, S.thing)]) } else { if (S.from !== undefined) { S.from = undefined; Object.assign(S, { list: [0, 0], u: 1, looks: null, wait: 2 }) } B.set([S.list[k], S.list[k + 1], ease, 0]) } t.put([A, B], () => far < 22 ? 0 : 1); return far > 150 ? { on: false } : { near: far < 24 }
  } }
}
export const upper = (windows, how = {}) => keeper('upper', stage => [upperOn(stage, windows, how)], how.world)
// The light in her window: flat yellow, three bars and a rail.
const SHINES = { wide: 1.36, high: 1.12 }, shine = () => inked('light in a window', p => { const w = SHINES.wide / 2, h = SHINES.high / 2, q = p.of('yellow'), o = q.along.length; for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]]) q.vertex([a, b, 0], 0, 0); q.index.push(o, o + 1, o + 2, o, o + 2, o + 3); for (const a of [-w, -w / 2.05, .01, w / 1.95, w]) p.box('black', [a - .018, a + .018], [-h - .03, h + .03], [.004, .03], { wild: 0 }); for (const b of [-h, .12 * h, h]) p.box('black', [-w - .03, w + .03], [b - .018, b + .018], [.004, .03], { wild: 0 }) }, { seed: 3 })
export const lightAt = ([x, y, z, dx, dz]) => part('light').emit(shine(), aloft([[x + .06 * dx, y, z + .06 * dz, Math.atan2(dx, dz) / RAD]]))
// #endregion

// ---------------------------------------------------------------- the two who fish

// #region pair
// One of them stands in the water on legs four meters long, with a hat of straw. On his shoulders sits the other, and his arms reach down to the ground. FISH: so many poses for one round of fishing, and WADE: so many for one round of walking, in which the hands go as well, like the front legs of an animal.
const FISH = 20, WADE = 12, STEP = { step: 1.9, duty: .62 }, LOWER = { wear: 'work', leg: 4.1, wide: ({ part }) => part === 'leg' ? 1.3 : 1, hat: 'straw', cut: { folds: 3 } }, UPPER = { wear: 'work', arm: 6.5, elbows: 2, seed: 4, wide: ({ part }) => part === 'arm' ? 1.15 : 1, dye: { robe: 'ink', fold: 'foam', collar: 'foam' } }
const holds = y => [1, -1].map(s => ({ at: [s * .19, y + .95, .30], points: [-.7 * s, .5, .5], back: [.4 * s, .1, .9], curl: .5 })), hand = (side, at, points = [0, -.75, .6], curl = .3) => ({ at, points, back: [.15 * side, .6, .7], curl, elbow: [side, .2, -.2] })
// Where his left hand is at u: it feels about on the ground, here and there, finds something, and waits a moment. Then it brings it up, he looks at it, holds it away from himself, and lets it sink again. FOUND: when it has found something, and SEAT: where it does, seen from between his feet.
const FOUND = .30, SEAT = [.95, 3.15], WAY = [[0, 1.35, .07, 2.7], [.05, 1.0, .06, 2.95], [.10, 1.5, .07, 3.25], [.15, .85, .06, 2.8], [.20, 1.30, .07, 2.7], [.25, 1.05, .06, 3.1], [FOUND, .95, .06, 3.15], [.35, .95, .06, 3.15], [.46, 1.0, 1.9, 2.95], [.58, .46, 5.30, 1.30], [.72, .42, 5.36, 1.25], [.81, 1.3, 4.5, 2.2], [.91, 1.0, 1.7, 3.0], [.97, .95, .25, 3.15], [1, 1.35, .07, 2.7]]
const along = (T, u) => { let i = 1; while (i < T.length - 1 && T[i][0] < u) i++; const t = soft(0, 1, (u - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return [1, 2, 3].map(k => lerp(T[i - 1][k], T[i][k], t)) }
const fishing = u => { const s = Math.sin(TAU * u), up = soft(.38, .56, u) * soft(.90, .76, u), feels = u < FOUND ? .18 + .30 * (Math.round(u * FISH) % 2) : .62; return { lower: { feet: [[.62, 0, .55, 14], [-.52, 0, -.75, -18]], ease: .972 + .004 * s, hands: 'holds', lean: [9, .8 * s], look: [6 + 10 * s, 30 - 14 * up, 0] }, left: along(WAY, u), feels, sways: along(WAY, Math.min(1, u + .015)).map((v, k) => (v - along(WAY, Math.max(0, u - .015))[k]) / .03), right: [-.95 - .25 * s, .06, 3.1 + .3 * Math.cos(TAU * u)], lean: 28 - 16 * up, look: [12 * up, 46 - 36 * up, 0], holds: up } }
const wading = u => { const q = walking(u, { ...STEP, leg: LOWER.leg, lift: .62, wide: .62, turn: 6, toe: 24, heel: 6, sway: .13, lean: [8, 0], stoop: 12, look: [0, 16, 0], ease: .975, hands: () => null }), paw = (phase, side) => { const f = ((phase % 1) + 1) % 1, go = f >= STEP.duty, t = go ? (f - STEP.duty) / (1 - STEP.duty) : 0; return [side * 1.05, (go ? .8 * Math.sin(Math.PI * t) : 0) + .06, 2.5 + STEP.step * (go ? soft(0, 1, t) - .5 : .5 - f / STEP.duty)] }; return { lower: { ...q, hands: 'holds' }, left: paw(u + .28, 1), right: paw(u + .78, -1), lean: 24, look: [0, 34, 0], holds: 0, feels: .3 } }
const poseOf = f => f < FISH ? fishing(f / FISH) : wading((f - FISH) / WADE)
// Both of them for one pose. The upper one sits on the shoulders of the lower one, wherever those are.
function pair(f) {
  const q = poseOf(f), hips = bodyFor({ ...LOWER, fine: .2 }, { ...q.lower, hands: undefined }).B.hips, low = { ...q.lower, hands: holds(hips[1]) }, B = bodyFor({ ...LOWER, fine: .2 }, low), [, y, z] = B.shoulders[0], x = (B.shoulders[0][0] + B.shoulders[1][0]) / 2
  return { low, up: { hips: [x, y + .16, z - .02], feet: [[x + .15, y - .66, z + .28, 5, 25], [x - .15, y - .66, z + .28, -5, 25]], hands: [hand(1, q.left, q.holds > .4 ? [-.35, -.35, .8] : [-.1, -.42, .9], q.feels), hand(-1, q.right, [.12, -.42, .9], .22)], lean: [q.lean, 0], stoop: 22, look: q.look }, thing: q.left, sways: q.sways, holds: q.holds }
}
// What he has found: a shadow, as long as somebody, black and wet. He holds it by its head, and it hangs down from there. OUTLINE: its pieces from above to below, each a list of [how far down, how far to the side, half of its width]. It comes out of the ground, for as long as his hand lies there it is below it.
export const OUTLINE = [[[0, 0, .015], [.03, 0, .070], [.09, 0, .098], [.15, 0, .094], [.20, 0, .068], [.235, 0, .042], [.28, 0, .044], [.31, 0, .13], [.345, 0, .205], [.42, 0, .20], [.60, 0, .160], [.78, 0, .150], [.92, 0, .172], [.97, 0, .165]],
  ...[1, -1].map(s => [[.345, .165 * s, .040], [.50, .218 * s, .040], [.70, .250 * s, .034], [.90, .262 * s, .028], [.97, .268 * s, .038], [1.05, .262 * s, .010]]), ...[1, -1].map(s => [[.93, .088 * s, .082], [1.20, .098 * s, .062], [1.50, .108 * s, .046], [1.62, .112 * s, .044], [1.68, .130 * s, .066], [1.71, .135 * s, .030]])]
// The same, with so many centimeters between two rows, and round where a body is round.
export const smoothed = (pieces, step) => pieces.map(piece => { const out = []; for (let i = 0; i < piece.length - 1; i++) { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => piece[hold(k, 0, piece.length - 1)]), n = Math.max(1, Math.round((c[0] - b[0]) / step)); for (let k = 0; k < n; k++) { const t = k / n; out.push([lerp(b[0], c[0], t), ...[1, 2].map(q => { const m0 = (c[q] - a[q]) / Math.max(.01, c[0] - a[0]) * (c[0] - b[0]), m1 = (d[q] - b[q]) / Math.max(.01, d[0] - b[0]) * (c[0] - b[0]), s = t * t, u = s * t; return (2 * u - 3 * s + 1) * b[q] + (u - 2 * s + t) * m0 + (3 * s - 2 * u) * c[q] + (u - s) * m1 })]) } } out.push(piece.at(-1)); return out }), rounded = new Map(), roundly = step => { if (!rounded.has(step)) rounded.set(step, smoothed(OUTLINE, step)); return rounded.get(step) }
export const shadowed = roundly
function shadow([x, y, z], [vx, , vz] = [0, 0, 0], paint, fine = .45) {
  const P = [], N = [], along_ = [], across = [], index = [], c = .75, s = .66; for (const piece of roundly(fine > .6 ? .02 : .08)) { const o = along_.length; piece.forEach(([down, side, half], j) => { const far = down / 1.7, back = .020 * far * far; for (let i = 0; i < 3; i++) { const a = side + half * (i - 1), wave = .055 * far * Math.sin(3.4 * down + 5 * side) + .02 * Math.sin(7 * a); P.push(x + a * c - wave * s - back * vx, y - .03 - down, z + a * s + wave * c - back * vz); N.push(-s, 0, c); along_.push(far); across.push(i / 2) } }); for (let j = 0; j < piece.length - 1; j++) for (let i = 0; i < 2; i++) { const q = o + 3 * j + i; index.push(q, q + 3, q + 1, q + 1, q + 3, q + 4) } }
  return { paint, name: 'shadow', shape: { position: Float32Array.from(P), normal: Float32Array.from(N), along: Float32Array.from(along_), across: Float32Array.from(across), index: Uint32Array.from(index) } }
}
// What stands on the shoulders of the lower one in pose number f, and the shadow in his hand, black like his robe: a body has room for eight colors. told: the same for a helper (filmwork.js).
const pairs = new Map(), both_ = f => { if (!pairs.has(f)) pairs.set(f, pair(f)); return pairs.get(f) }; let black = null; const found = (f, fine) => { const q = both_(f); return shadow(q.thing, q.sways, black ??= besides('', [UPPER, both_(0).up], .2).find(p => p.name === 'robe').paint, fine) }
const above = Object.assign((_, fine, f) => [...besides('upper ', [UPPER, both_(f).up], fine), found(f, fine)], { told: (frames, forms) => { const all = Array.from({ length: frames }, (_, f) => f); return { second: ['upper ', forms.map(() => all.map(f => [UPPER, both_(f).up]))], extra: forms.map(fine => all.map(f => [found(f, fine)])) } } })
let both = null; const pairFilm = () => both ??= filmOf((_, f) => [{ ...LOWER, eyes: true }, both_(f).low], { frames: FISH + WADE, forms: [.8, .45, .25], tag: (name, x, y) => name === 'shadow' ? 4 : y < 4.05 && ['robe', 'trousers', 'skin', 'line', 'shoe', 'sock', 'fold', 'wood', 'band', 'dark'].includes(name) && Math.abs(x) < 1 ? 3 : 0, more: above })
// By lantern: two poles in the water, and nothing on top of them. rowA.w: how high the ground is on which he stands, b.pose: how much of them is only poles.
const POLES = `${MIXED}void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){mixed_(p,n,rowB.x,rowB.y,rowB.z);float s=smoothstep(0.,1.,b.pose);if(s>0.&&hip.z<2.5)p=mix(p,vec3(p.x*.03,4.05,p.z*.03),s);if(hip.z>3.5&&s>.02)p=vec3(0.,4.,0.);}`
// #endregion

// #region fishers
// They stay at one place for a while. If somebody comes nearer than FEAR, or has looked at them for LONG seconds, they wade to another one.
// Whoever stands still in the free place is what they have been looking for. They come, and stop behind him. As soon as he steps out of it on their way, they turn back. If he stays, the hand comes down beside his feet, and from then on nothing stops it.
const FEAR = 9, LONG = 90, ROUND = 21, STRIDE = STEP.step / STEP.duty
export function fishersOn(stage, spots, { seed = 1, floor = () => 0, toward = null, dry = false, seat = null } = {}) {
  const film = pairFilm(), A = new Float32Array(4), B = new Float32Array(4), t = new Throng(stage, { name: 'fishers', bodies: film.bodies, uniforms: film.uniforms, many: 1, motion: film.glsl + POLES, rows: 2 }), wake = new Waker({ luck: 0, slow: .6 }); let q = seed * 7331 % 9973; const rng = (a, b) => { q = (q * 48271 + 11) % 2147483647; return lerp(a, b, q / 2147483647) }
  // Where they stand so that the hand comes down right before his feet.
  const stand = seat && (([a, b], s, c) => [seat.at[0] - a * c - b * s, seat.at[1] - b * c + a * s])([SEAT[0], SEAT[1] + .42], Math.sin(seat.turn), Math.cos(seat.turn))
  const S = { i: 0, x: spots[0][0], z: spots[0][1], turn: 0, mode: 'fish', u: .1, wade: 0, mix: 0, seen: 0, stay: rng(70, 130), to: null, way: [], past: [], v: 0, drip: 0, leg: 0, left: 0, sits: false, taken: !!seat?.full, at: .0 }, face = () => { const [a, b] = toward ?? [S.x + 1, S.z]; return Math.atan2(a - S.x, b - S.z) + .9 }; S.turn = face()
  const goes = (to, way) => Object.assign(S, { to, way, mode: 'up', mix: 0, wade: .1, left: 0 }), home = () => { const back = [...S.past].reverse(), [a, b] = back.at(-1) ?? [S.x, S.z], i = spots.map(([x, z], i) => [i, Math.hypot(x - a, z - b)]).sort((o, p) => o[1] - p[1])[0][0]; return [{ i }, [...back, spots[i]]] }
  return { t, who: S, tend(_, { dt: passed, fresh, guest, dark, says }) {
    const far = Math.hypot(guest.x - S.x, guest.z - S.z); if (far > 170) return { on: false }; const y = floor(S.x, S.z), dt = hears(dark, S.x, S.z) ? 0 : passed, lit = Math.max(glares(dark.lamp) && (dark.lit?.(S.x, y + 1.4, S.z) ?? 0) > .15 ? 1 : 0, dark.flare > .5 ? 1 : 0, boundAt(dark, S.x, y + 1, S.z)), awake = S.sits ? 1 : wake.step(fresh ? 9 : dt, lit, Math.max(.05, dark.night ?? 1)); if (fresh) wake.state = lit ? 0 : 1
    const seen = seenAt(S.x, y + 4, S.z, 2.4); S.seen = seen > .3 && far < 60 ? S.seen + dt : Math.max(0, S.seen - .3 * dt); const sin = Math.sin(S.turn), cos = Math.cos(S.turn), ring = ([a, , b], much) => dark.ring?.(S.x + a * cos + b * sin, S.z + b * cos - a * sin, dry ? -much : much), plop = () => { if (far < 60) says?.push(['plop', S.x, y, S.z]) }; let from = 0, to = 0, e = 0
    const inSeat = seat && !S.taken ? Math.hypot(guest.x - seat.at[0], guest.z - seat.at[1]) : 99
    if (awake > .9) {
      if (S.mode === 'fish') {
        S.drip -= dt; if (S.drip < 0) { S.drip = 1.5; S.leg = 1 - S.leg; ring(S.leg ? [.62, 0, .55] : [-.52, 0, -.75], 1) }          // the water moves around a leg that stands in it
        S.stay -= dt; const was = S.u; S.u += dt / ROUND; const past = m => was < m && S.u >= m; if (past(.38) || past(.96)) { ring(along(WAY, S.u % 1), 1.6); plop() }
        if (S.sits) { if (past(.975) && S.at > .5) { S.taken = true; seat.takes?.(guest.y - floor(guest.x, guest.z)) } S.at += dt / ROUND; if (S.u >= 1) S.u -= 1; if (S.taken && S.u < .5 && S.u > .04) { S.sits = false; goes(...home()) } }          // he has laid it down, and his hand stays there for a moment
        else {
          if (S.u >= 1) S.u -= 1; const between = S.u % (1 / FISH) * FISH > .5
          if (inSeat < .85 && guest.still > .9 && between) goes({ seat: true }, [...seat.by, stand])
          else if (far < FEAR || S.seen > LONG || S.stay < 0) { const others = spots.map(([a, b], i) => ({ i, a, b, d: Math.hypot(a - S.x, b - S.z), g: Math.hypot(a - guest.x, b - guest.z) })).filter(o => o.i !== S.i && o.d > 6 && o.g > FEAR + 5).sort((o, p) => (far < FEAR ? p.g - o.g : o.d - p.d)); if (others[0] && between) goes({ i: others[0].i }, [spots[others[0].i]]); else if (!others[0]) { S.stay = rng(20, 40); S.seen = 0 } }
        }
      } else if (S.mode === 'up') { S.mix += dt / 1.3; if (S.mix >= 1) { S.mode = 'wade'; S.v = 0 } }
      else if (S.mode === 'wade') {
        // He has changed his mind: they turn back on the way on which they have come.
        if (S.to.seat) { S.left = inSeat > 1.8 ? S.left + dt : 0; if (S.left > 1.5) { [S.to, S.way] = home(); S.past = []; S.left = 0 } }
        const [gx, gz] = S.way[0], last = S.way.length === 1, a = Math.atan2(gx - S.x, gz - S.z), off = short(a - S.turn), left = Math.hypot(gx - S.x, gz - S.z), pace = S.to.seat ? 2.2 : S.to.i !== undefined && far < FEAR ? 1.5 : S.past.length ? 1.5 : .95
        S.turn += hold(off, -.6 * dt, .6 * dt); S.v = towards(S.v, last && left < 1 ? 0 : last && left < 3 ? Math.min(pace, .8) : (Math.abs(off) > .9 ? .35 : 1) * pace, .7 * dt); const step = S.v * dt; S.x += step * Math.sin(S.turn); S.z += step * Math.cos(S.turn); const was = S.wade; S.wade += Math.max(step, .1 * dt) / STRIDE; for (const [m, side] of [[.0, 1], [.5, -1]]) if (Math.floor(was + m) !== Math.floor(S.wade + m)) { ring([side * .3, 0, 1], 1.3); plop() }
        if (!last && left < 2.2) { if (S.to.seat) S.past.push(S.way[0]); S.way.shift() }
        else if (last && (left < .5 || S.v < .02 && left < 1.2)) { S.mode = 'down'; S.mix = 0; if (S.to.seat) { S.goal = seat.turn; S.sits = true; S.u = 0 } else { S.i = S.to.i; S.goal = face(); S.u = 0; S.past = [] } }
      } else {          // they stand, and turn to where they want to fish. For whoever stands in the free place it is exactly there
        S.mix += dt / (S.sits ? 3.4 : 1.6); const off = short(S.goal - S.turn); S.turn += hold(off, -.55 * dt, .55 * dt); if (S.sits) { S.x = towards(S.x, stand[0], .5 * dt); S.z = towards(S.z, stand[1], .5 * dt) } if (S.mix >= 1 && Math.abs(off) < .06) Object.assign(S, { mode: 'fish', at: 0, stay: rng(70, 130), seen: 0 })
      }
    }
    if (S.mode === 'fish') { const v = S.u * FISH; from = Math.floor(v) % FISH; to = (from + 1) % FISH; e = v - Math.floor(v) } else { const v = ((S.wade % 1) + 1) % 1 * WADE, w = Math.floor(v) % WADE; if (S.mode === 'wade') { from = FISH + w; to = FISH + (w + 1) % WADE; e = v - Math.floor(v) } else if (S.mode === 'up') { from = Math.floor(S.u * FISH + 1) % FISH; to = FISH + w; e = soft(0, 1, S.mix) } else { from = FISH + w; to = Math.round(S.u * FISH) % FISH; e = soft(0, 1, S.mix) } }
    if (far < 32) looms(dark, .4 * soft(32, 14, far) * awake); if (far < 40 && seen > .5 && S.mode === 'fish' && S.u > .56 && S.u < .74) shows(dark, 'fishers', [S.x + .5 * sin, y + 5.5, S.z + .5 * cos], { r: .9 })
    if (far < 20) for (const [a, b] of [[.62, .55], [-.52, -.75]]) stands(dark, S.x + a * cos + b * sin, S.z + b * cos - a * sin, .13, y, y + 4)
    A.set([S.x, S.z, S.turn, y]); B.set([from, to, e, soft(0, 1, 1 - awake)]); t.put([A, B], () => far < 10 ? 0 : far < 34 ? 1 : 2); return { near: far < 30 }
  } }
}
export const fishers = (spots, how = {}) => keeper('fishers', stage => [fishersOn(stage, spots, how)], how.world)
// #endregion
void [USUAL, writes]
