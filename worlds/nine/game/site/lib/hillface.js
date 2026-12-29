// From one place, and only from there, the whole hill is a face. This place is half way over the water, where somebody has been standing under an umbrella for a long time and looks up.
// Everything it consists of is there all the time: a row of paper doors above the foot of the hill, one more row below it, and two round things farther up that one takes for the lids of something. The eyes are shut, two thin lines. Whoever stands beside the one with the umbrella for a moment sees them open, and they look at him, and follow him until he goes.
//   hillface(world)     all of it as one part, for the first night (world-scene.js)
//   FACE                where it is: STAND, the place from which one sees it, and what must stay free of other things: [degrees, height, radius] (midden.js)
import { aloft, live, part } from './core.js'
import { hold, luck, soft, TAU } from './earth.js'
import { built } from './steel.js'
import { B, D, W, cast, kept } from './midden.js'
import { hill } from './whorl.js'
import { MORNING, looks, looms, shared, shows, writes } from './wake.js'

const once = aloft([[0, 0, 0]])

// #region where
// Everything is placed as it is seen from there: [degrees to the right of north, degrees above the horizon], and stands where the line of sight meets the hill.
export const STAND = [0, 118], EYE = 2.4
const HIT = (az, el) => { const a = az / 360 * TAU, e = el / 360 * TAU, d = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; for (let t = 48; t < 170; t += .2) { const p = [STAND[0] + d[0] * t, EYE + d[1] * t, STAND[1] + d[2] * t], h = hill(p[0], p[2]); if (h > p[1]) return p } return null }
const EYES = [[-5.2, 18.2, 1.22], [7.9, 18.9, 1.36]]          // the right one is a little larger and higher
// The two rows of the mouth: how high they are in the middle, how much they rise to the right, how much both ends hang down, and how large their doors are.
const ROWS = [[8.2, .035, -.0022, 1.12]], MANY = 35
const teeth = () => ROWS.flatMap(([el, up, bow, size], k) => Array.from({ length: MANY }, (_, i) => { const n = i - (MANY - 1) / 2; if (luck(i, k, 61) > .955) return null; const p = HIT(1.4 + .87 * n, el + up * n + bow * n * n + .10 * (luck(i, k, 62) - .5)); return p && { p, size: size * (.92 + .20 * luck(i, k, 63)), roll: 4 * (luck(i, k, 64) - .5), late: luck(i, k, 67), black: luck(i, k, 65) > .96 } }).filter(Boolean))
export const FACE = { keeps: (x, y, z) => { const a = Math.atan2(x - STAND[0], STAND[1] - z) / TAU * 360, e = Math.atan2(y - EYE, Math.hypot(x - STAND[0], z - STAND[1])) / TAU * 360; return z > 0 && (EYES.some(([u, v]) => Math.hypot(a - u, e - v) < 6.2) || Math.abs(a - 1.4) < 18.5 && e > 4 && e < 12.6) } }
// #endregion

kept.keeps = FACE.keeps

// #region parts
// A door of paper that leans on the slope. Seen from there it is a tooth.
const tooth = (black = false) => cast('tooth', (k, share) => {
  const near = share > .5, c = Math.cos(.5), s = Math.sin(.5), at = (x, y, o) => [x, y * c + o * s, -y * s + o * c], face = (t, x0, y0, x1, y1, o) => k.in(t).quad(at(x0, y0, o), at(x1, y0, o), at(x1, y1, o), at(x0, y1, o))
  face(B, -.56, 0, .56, 2.3, 0); if (!near) { face(black ? D : W, -.50, .08, .50, 2.22, .02); return } for (const [x0, x1] of [[-.56, -.50], [.50, .56]]) face(B, x0, 0, x1, 2.3, .05)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) face(black ? D : W, -.49 + .333 * i, .52 + .342 * j, -.49 + .333 * i + .31, .52 + .342 * j + .32, .02); face(black ? D : W, -.49, .08, .49, .46, .02)
}, [[.4, 30]], { keep: true })
// The eye: something round and black, as large as a house, that lies on the slope. White opens in it, and in the white a ring in a ring.
const disc = (name, tint, r, { sides = 28, flat = 1, tone = 'black', ring = 0 } = {}) => part(name).shape(built(`${name} ${r} ${ring} ${flat}`, k => { const P = (i, q) => { const a = i / sides * TAU; return [q * Math.sin(a), q * Math.cos(a) * flat, 0] }; k.in(tint); for (let i = 0; i < sides; i++) ring ? k.quad(P(i, r - ring), P(i, r), P(i + 1, r), P(i + 1, r - ring)) : k.quad([0, 0, 0], P(i, r), P(i + 1, r), [0, 0, 0]) }, [tint])).marks('plain').tint(tint).shade(tint).tone(tone)
const WIDE = 3.9, lid = x => 1 - (x / WIDE) ** 2, white = part('white').shape(built('the white of an eye', k => { const n = 16; k.in(W); for (let i = 0; i < n; i++) { const x = -WIDE + 2 * WIDE * i / n, X = x + 2 * WIDE / n; k.quad([x, -1.35 * lid(x), 0], [X, -1.35 * lid(X), 0], [X, 2.1 * Math.max(0, lid(X)) ** .8, 0], [x, 2.1 * Math.max(0, lid(x)) ** .8, 0]) } }, [W])).marks('plain').tint(W).shade(W).tone('white')
const shutLine = part('shut').shape(built('a shut eye', k => { const n = 14; k.in(W); for (let i = 0; i < n; i++) { const x = -WIDE + 2 * WIDE * i / n, X = x + 2 * WIDE / n, y = q => -.9 * lid(q), t = q => .02 + .12 * lid(q); k.quad([x, y(x) - t(x), 0], [X, y(X) - t(X), 0], [X, y(X) + t(X), 0], [x, y(x) + t(x), 0]) } }, [W])).marks('plain').tint(W).shade(W).tone('white')
// #endregion

// #region together
export function hillface(world) {
  if (world.chart) return part('hillface'); const down = -world.options.water, seen = { open: globalThis.hillAwake ?? 0, since: 0, on: false, blink: 4, eyes: [] }, all = teeth(), toward = p => Math.atan2(STAND[0] - p[0], STAND[1] - p[2]) / TAU * 360
  const row = (thing, list) => part('row').emit(thing.size(live(({ i }) => Math.max(.001, list[i].size * there(list[i])))).roll(({ i }) => list[i].roll), aloft(list.map(({ p }) => { const a = toward(p), s = .75; return [p[0] + s * Math.sin(a / 360 * TAU), p[1] + .1 + down, p[2] + s * Math.cos(a / 360 * TAU), a] })))
  // From the halt nothing is to be seen of it. While one goes over the water, one door after the other is there, and whoever stands at the foot of the hill sees nothing but doors.
  const there = q => { const g = seen.at; return globalThis.hillAwake !== undefined ? 1 : g ? Math.max(soft(96, 88, Math.hypot(g.x, g.z)), Math.abs(g.x) < 20 ? soft(0, 2.5, 143 - 13 * q.late - g.z) : 0) : 0 }
  // The two lids come last of all, when one has nearly arrived. In the morning the hill is as white as the fog, and then they hang there by themselves, for everybody.
  const lids = () => { const g = seen.at; return globalThis.hillAwake !== undefined || seen.day ? 1 : g ? Math.max(soft(96, 88, Math.hypot(g.x, g.z)), Math.abs(g.x) < 24 ? soft(129, 123, g.z) : 0) : 0 }
  let face = part('hillface').emit(row(tooth(), all.filter(q => !q.black)), once); const dark = all.filter(q => q.black); if (dark.length) face = face.emit(row(tooth(true), dark), once)
  // They open only for whoever stands at this place, slowly, and shut at once when he leaves it.
  face = face.act(({ dt, world: w }) => {
    const g = w?.guest?.at, far = g ? Math.hypot(g.x - STAND[0], g.z - STAND[1]) : 99, h = (((world.now?.hour ?? 20) % 24) + 24) % 24, day = h > MORNING[0] && h < MORNING[1]; seen.at = g ?? null; seen.on = !day && far < (seen.on ? 15 : 7); seen.day = day; if (seen.open > .4 && shared.dark) { looks(shared.dark, 2); looms(shared.dark, .7) } seen.since = seen.on ? seen.since + dt : 0; seen.blink -= dt; if (seen.blink < 0) seen.blink = 5 + 6 * luck(Math.round(seen.since * 10), 3, 66)
    seen.open = hold(seen.open + (seen.since > 1.6 ? dt / 2.6 : -dt / .4))
    // The page shows one of them from near, and when both are open, nothing can be heard any more, once.
    const dark = world.now?.dark; if (!dark || !seen.eyes.length) return; if (seen.open > .4) shows(dark, 'the hill', seen.eyes[0], { r: 5, shape: 'strip' }); if (seen.open >= 1 && !seen.told) { seen.told = true; writes(dark, 'hush', seen.eyes[0].map((v, k) => (v + seen.eyes.at(-1)[k]) / 2 + (k === 1 ? 14 : 0)), { loud: 1, long: 2.8, size: 9 }) }
  })
  for (const [k, [az, el, size]] of EYES.entries()) {
    const p = HIT(az, el); if (!p) continue; const turn = toward(p), a = turn / 360 * TAU, tilt = .44, n = [Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)], at = [p[0] + n[0] * 2.3, p[1] + n[1] * 2.3 + down, p[2] + n[2] * 2.3], r = [Math.cos(a), 0, -Math.sin(a)], u = [-Math.sin(a) * Math.sin(tilt), Math.cos(tilt), -Math.cos(a) * Math.sin(tilt)]
    seen.eyes.push(at); const wide = () => { const q = soft(0, 1, seen.open); return Math.max(.012, q * (seen.blink < .16 && seen.open > .99 ? .06 : 1)) }, look = () => { const g = seen.at; if (!g) return [0, .55]; const d = [g.x - at[0], g.y + 1.5 - at[1], g.z - at[2]], l = Math.hypot(...d) || 1, on = v => (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / l; return [hold(2.6 * on(r), -1.5, 1.5), .5 + hold(1.2 * (on(u) + .55), -.5, .35)] }
    const iris = part('iris').emit(disc('ring', B, 1.5), once).emit(disc('ring', W, 1.28, { tone: 'white', ring: .05 }), aloft([[0, 0, .03]])).emit(disc('ring', W, 1.02, { tone: 'white', ring: .045 }), aloft([[0, 0, .03]])).emit(disc('ring', W, .78, { tone: 'white', ring: .04 }), aloft([[0, 0, .03]])).emit(disc('light', W, .17, { tone: 'white', sides: 12 }), aloft([[-.42, .5, .04]]))
    const eye = part('eye').emit(disc('socket', B, 4.7), once).emit(shutLine.size(live(() => { const q = lids(); return [Math.max(.001, q), Math.max(.001, q * (1 - .98 * soft(0, .3, seen.open))), 1] })), aloft([[0, 0, .10]])).emit(white.size(live(() => { const q = lids() > .01; return [q ? 1 : .001, q ? wide() : .001, 1] })), aloft([[0, 0, .14]])).emit(iris.follow(live(() => { const [x, y] = look(); return [x, y * wide(), .22] })).size(live(() => { const q = wide(); return q < .12 ? [.001, .001, 1] : [1, q, 1] })), once)
    // The way up the hill goes right through both of them. A snail draws its eyes in when somebody comes near, and so does the hill: whoever walks up there sees something black and round grow smaller before him, and behind his back it is there again.
    const near = () => { const g = seen.at; return g ? soft(8, 27, Math.hypot(g.x - at[0], g.y + 1.5 - at[1], g.z - at[2])) : 1 }
    face = face.emit(eye.size(live(() => Math.max(.001, size * near()))).tilt(-tilt / TAU * 360), aloft([[...at, turn]])); void k
  }
  return face
}
// #endregion
