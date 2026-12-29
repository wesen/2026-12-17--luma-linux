// Faces in the fog above the roofs. There is no head, no hair and no outline: only what a pen would draw of a face, as wide as three houses. By day and in the dark there is nothing but two shut lids, and one takes them for folds in a cloud.
// It turns, slowly, to whoever has a light. When he has had it for a while the lids go up, and then it looks at him, and does nothing. Whoever puts his light out is let go.
//   lowfaces([{ at: [x, y, z], size: 70 }], { world })
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { shape, Sheet } from './shapes.js'
import { hears, looks, looms, OX } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, short = a => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), near_ = (v, goal, most) => v + hold(goal - v, -most, most)
// #region drawing
// The face as single strokes on a surface that is bent a little, in the measures of a head of 24 cm. Each stroke is a ribbon of a certain width in its middle, and it ends in points. The numbers of what moves: 2 the upper lid and the fold above it, 3 the lower lid, 4 the iris, which the lids cut off.
// By night the sky is dark, so the pen has white ink. 5: the white of an eye, 6: a ring in it, which is black. lines: more lines that somebody wants to have, [[[x, y], …], width] in the same measures. ball: are the eyes filled? cheek: with the shade on one side.
export const EYE = { x: .0315, y: .034, wide: .0172 }, INKS = [{ tint: 'foam', shade: 'foam', tone: 'white' }, { tint: 'ink', shade: 'ink', tone: 'black' }]
export function drawing(fine, { lines = [], ball = false, cheek = true, bold = 1 } = {}) {
  const s = new Sheet(), limb = [], n = fine ? 18 : 9, bent = (x, y) => [x, y, -3.4 * x * x - 1.2 * (y - .01) ** 2], ribbon = (at, wide, k = 1, hip = [0, 0], { taper = true, steps = n } = {}) => { let last = null; for (let i = 0; i <= steps; i++) { const u = i / steps, p = at(u), q = at(Math.min(1, u + .02)), o = at(Math.max(0, u - .02)), d = [q[0] - o[0], q[1] - o[1]], l = Math.hypot(...d) || 1, w = bold * wide * (taper ? Math.sin(Math.PI * hold(.03 + .94 * u)) ** .7 : 1), row = [1, -1].map(e => { const x = p[0] - e * w * d[1] / l, y = p[1] + e * w * d[0] / l; limb.push([hip[0], hip[1], k]); return s.vertex(k === 1 ? bent(x, y) : [x, y, 0], u, .5 + .5 * e) }); if (last) s.index.push(last[0], row[0], last[1], row[0], row[1], last[1]); last = row } }
  for (const e of [1, -1]) {
    const hip = [e * EYE.x, EYE.y], line = u => [(2 * u - 1) * EYE.wide, 0]; ribbon(line, .00115, 2, hip); ribbon(u => [(1.76 * u - .88) * EYE.wide, .0052], .00045, 2, hip); ribbon(u => [(1.7 * u - .85) * EYE.wide, 0], .00042, 3, hip); ribbon(u => [(1.3 * u - .60) * EYE.wide, -.0046], .00030, 3, hip); if (fine) for (let k = 0; k < 9; k++) { const x = lerp(-.75, .95, k / 8) * EYE.wide; ribbon(v => [x + e * .0016 * v * v + .0012 * (k - 4) / 4 * v, .0040 * v * (.6 + .4 * Math.sin(k * 2.4))], .00026, 2, hip, { steps: 3 }) }
    if (ball) { const at = [0, 1].map(v => Array.from({ length: n + 1 }, (_, i) => { limb.push([hip[0], hip[1], 5]); return s.vertex([(2 * i / n - 1) * EYE.wide, v, 0], i / n, v) })); for (let i = 0; i < n; i++) s.index.push(at[0][i], at[0][i + 1], at[1][i], at[1][i], at[0][i + 1], at[1][i + 1]) }
    for (const [r0, r1] of [[0, .0021], [.0030, .0035], [.0043, .0047], [.0055, .0058], [.0064, .0070]]) ribbon(u => { const a = TAU * u, r = (r0 + r1) / 2; return [r * Math.cos(a), r * Math.sin(a)] }, (r1 - r0) / 2 / bold, ball ? 6 : 4, hip, { taper: false, steps: 2 * n })
    ribbon(u => [e * lerp(.0125, .052, u), .0525 + .0075 * Math.sin(Math.PI * hold(.12 + .8 * u))], .0016); ribbon(u => [e * lerp(.0058, .0098, Math.sin(Math.PI * u)), lerp(.0060, -.0030, u)], .00050); ribbon(u => [e * (.0052 + .0021 * Math.cos(TAU * u * .5)), -.0030 + .0010 * Math.sin(TAU * u * .5)], .0009)
  }
  // The mouth is one long line and a shadow below it. And on the side that lies in the shade, five lines that follow the cheek.
  ribbon(u => { const x = 2 * u - 1; return [.0235 * x, -.0215 - .0011 * Math.exp(-((x / .2) ** 2)) + .0014 * x * x] }, .00085); ribbon(u => { const x = 2 * u - 1; return [.0095 * x, -.0300 + .0008 * x * x] }, .00062); if (cheek) for (let k = 0; k < 6; k++) ribbon(u => [lerp(.040, .064, u) - .0024 * k * (1 - u), .0135 - .0072 * k + lerp(-.0030, .0040, u * u)], .00034)
  for (const [P, wide] of lines) { const last = P.length - 1; ribbon(u => { const q = u * last, i = Math.min(last - 1, Math.floor(q)), t = q - i; return [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)] }, wide, 1, [0, 0], { taper: Math.hypot(P[0][0] - P[last][0], P[0][1] - P[last][1]) > .004, steps: last }) }
  return { shape: shape('low face', () => s), limb }
}
// The same as a body for a crowd of one. What is black in an eye has the second paint.
export function drawnBody(fine, how) { const { shape: form, limb } = drawing(fine, how), b = bodyOf([{ shape: form, limb: 1, dye: 0 }], INKS); limb.forEach((l, i) => { b.limb.set([l[0], l[1], 0, l[2]], 4 * i); if (l[2] === 6) b.dye[i] = 1 }); return b }
let body = null; const bodies = () => body ??= [1, 0].map(fine => drawnBody(fine))
// #endregion
// #region lowfaces
// Nobody sees it come: it is there, or not there, only after he has looked away. From the halt it is never there.
// faces: [{ at: the middle of the face, size: how large a whole head would be, in meters }].
export function lowfacesOn(stage, faces, { seed = 1 } = {}) {
  const rng = random('low faces ' + seed), many = faces.length, rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'low faces', bodies: bodies(), many, motion: LOW, rows: 2 }), who = faces.map(({ at, size = 70, turn = 0 }, i) => ({ i, at, size, turn, yaw: 0, pitch: 0, open: 0, lit: 0, up: 0, luck: rng(), shut: 0 }))
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest, hour }) {
    const h = ((hour % 24) + 24) % 24, dt = hears(dark, guest.x, guest.z) ? 0 : passed, lamp = glares(dark.lamp), day = h > 9.6 && h < 15 || h > OX[0] && h < OX[1]; let any = false
    for (const w of who) {
      const [x, y, z] = w.at, dx = guest.x - x, dz = guest.z - z, far = Math.hypot(dx, dz), to = Math.atan2(dx, dz), sees = lamp && far < 150 && !day; w.lit = sees ? w.lit + dt : Math.max(0, w.lit - 2.5 * dt); w.turn = fresh ? to + .9 : w.turn + hold(short(to - w.turn), sees ? -.055 * dt : -.006 * dt, sees ? .055 * dt : .006 * dt)          // it takes a quarter of a minute for the turn of a head
      const off = short(to - w.turn), front = Math.abs(off) < .55; w.shut -= dt; if (w.shut < -9 - 7 * w.luck) w.shut = .35; const open = w.lit > 7 && front ? (w.shut > 0 ? .05 : .74) : 0; w.open = near_(w.open, open, open > w.open ? .16 * dt : .55 * dt); w.yaw = towards(w.yaw, front ? hold(off, -.6, .6) : 0, dt, .8); w.pitch = towards(w.pitch, .55 * Math.atan2(y - guest.y, Math.max(10, far)), dt, .5); const there = !day && far < (w.up ? 225 : 205), sees_ = Math.acos(hold((-dx * guest.look[0] - (guest.y - y) * guest.look[1] - dz * guest.look[2]) / Math.hypot(far, guest.y - y), -1, 1)) < .8; if (there !== !!w.up && (!sees_ || fresh)) w.up = there ? 1 : 0; if (w.up) any = true; if (w.open > .25) { looks(dark, 3); looms(dark, .9) }
      rows[0].set([x + 1.6 * Math.sin(.05 * time + 9 * w.luck), z, w.turn, y + 1.1 * Math.sin(.07 * time + 4 * w.luck)], 4 * w.i); rows[1].set([w.open, w.yaw, w.pitch, w.size * w.up], 4 * w.i)
    }
    if (!any) return { on: false }; t.put(rows, i => Math.hypot(who[i].at[0] - guest.x, who[i].at[2] - guest.z) < 170 ? 0 : 1); return { near: true }
  } }
}
// rowA: x, z, which way it looks, how high. rowB: how far the eyes are open, where they look, how large it is.
const LOW = `
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.w/.24;b.show=step(.5,rowB.w);vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z));face(b,normalize(f-vec3(0.,.42,0.)),vec3(0.,1.,0.));return b;}
float upper_(float x){float u=clamp(x/.0172,-1.,1.);return mix(-.0036,.0082,rowB.x)*(1.-u*u);}
float lower_(float x){float u=clamp(x/.0172,-1.,1.);return mix(-.0038,-.0052,rowB.x)*(1.-u*u);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){n=vec3(0.,0.,1.);if(limb<1.5)return;
  if(limb<2.5)p.y+=upper_(p.x);else if(limb<3.5)p.y+=lower_(p.x);else{p.x+=.0075*rowB.y;p.y+=.0016-.006*rowB.z;p.y=clamp(p.y,lower_(p.x),upper_(p.x));}
  p.xy+=hip.xy;p.z=-3.4*p.x*p.x-1.2*(p.y-.01)*(p.y-.01);}`
export const lowfaces = (faces, how = {}) => keeper('low faces', stage => [lowfacesOn(stage, faces, how)], how.world)
// #endregion

// #region beyond
// Behind the last ridge there is one more. Somebody sits there, and what looks like a pass is the parting in his hair. Whenever nobody has looked in that direction for a while, he has come up a little: first one sees hair, the next time a forehead, and once two eyes. If one looks into them for some seconds he is gone the next time, and it begins anew.
// Nobody can go there, so he is drawn where the ridges are drawn, in the sky (ninetynine.js): world.now.dark.beyond = { turn, up, open, look }. turn: in which direction, in radians, 0 is south and a quarter turn is east. up: how much of him one sees, 0 to 1 (.35 hair, .6 forehead, .9 eyes). open: how far his eyes are open. look: -1 to 1, to which side they look.
export function beyond(world, { turn = 2.62, every = 46 } = {}) {
  const rng = random('beyond ' + (world.seed ?? 1)), w = { up: 0, unseen: 0, wait: every, met: 0, open: 0 }; return keeper('beyond', () => [{ t: { tend() {} }, tend(_, { dt, dark, guest, hour, fresh }) {
    const h = ((hour % 24) + 24) % 24, day = h > 9.8 && h < 15, off = Math.acos(hold(guest.look[0] * Math.sin(turn) + guest.look[2] * Math.cos(turn), -1, 1)), sees = off < .85; w.unseen = sees ? 0 : w.unseen + dt; if (fresh) return { on: false }
    if (!sees && w.unseen > 2.5) { w.wait -= dt; if (w.wait < 0) { w.wait = every * rng(.7, 1.5); if (w.met > 2.5 || day) { w.up = 0; w.met = 0; w.open = 0 } else w.up = w.up < .3 ? .35 : w.up < .5 ? .60 : .92 } }
    if (sees && w.up > .8 && off < .35) { w.met += dt; looms(dark, .8); looks(dark, 2) } w.open = w.up > .8 ? towards(w.open, w.met > .4 && w.met < 6 ? .8 : .3, dt, 1.2) : 0; const to = Math.sin(turn) * guest.z - Math.cos(turn) * guest.x; dark.beyond = w.up > 0 ? { turn, up: w.up, open: w.open, look: hold(-to / 160, -1, 1) } : null; return { on: false }
  } }], world)
}
// #endregion
export { TAU }
