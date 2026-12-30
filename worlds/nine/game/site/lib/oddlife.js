// What the odd plants do (oddgreen.js), as crowds of the card. All of it is small, and none of it happens while somebody looks straight at it for the first time.
//   lotus       leaves on black water. They rise and sink together by a finger, once in nine seconds. When somebody comes they hold their breath. Without a light near them they come up on their stalks, and stay there
//   lidded      the lids of the mushrooms. In the dark they open, one after the other, and look at him
//   crossed     a tree that sits on its roots, one leg over the other. Whenever nobody has looked for a while, the other leg is on top
import { random, clamp } from './core.js'
import { add, unit, cross, golden, TAU } from './undergrowth.js'
import { tube } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'
import { seenAt, Waker } from './wake.js'
import { bend } from './hair.js'

const INK = { tint: 'ink', shade: 'ink', fade: 'ink' }, FOAM = { tint: 'foam', shade: 'foam', fade: 'foam' }, WHITE = { ...FOAM, tone: 'white' }          // white in every light, as eyes are
const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), B0 = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'

// #region lotus
// A leaf of size 1 (its radius), with its veins, and a stalk that reaches down to y = -1. limb 1: the leaf, 2: the stalk.
const leafBody = fine => {
  const n = fine ? 22 : 9, m = fine ? 17 : 9, leaf = [], veins = [], P = (a, r, h = 0) => [r * Math.sin(a), .10 * (r * r - .25) + .06 * r ** 3 * Math.sin(5 * a) + h, r * Math.cos(a)]
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (t, r) => P(t, r * (r > .5 ? 1 + .04 * Math.sin(3 * t) : 1)); leaf.push([P(0, 0), q(a, .42), q(b, .42)], [q(a, .42), q(a, 1), q(b, .42)], [q(b, .42), q(a, 1), q(b, 1)]) }
  for (let i = 0; i < m; i++) { const a = i / m * TAU + .05 * Math.sin(5 * i), w = fine ? .022 : .05, s = [Math.cos(a) * w, 0, -Math.sin(a) * w], b = P(a, .06, .018), e = P(a, .86, .024); veins.push([add(b, s, -1), e, add(b, s)]) }
  return bodyOf([{ shape: { triangles: leaf, along: p => Math.hypot(p[0], p[2]) }, dye: 0, limb: 1 }, { shape: { triangles: veins, along: p => Math.hypot(p[0], p[2]) }, dye: 1, limb: 1 }, { shape: tube([[0, -1, 0], [.05, -.5, 0], [0, 0, 0]], .035).sides(4).steps(3), dye: 0, limb: 2 }], [INK, FOAM])
}
// rowA: x, y of the water, z, turn. rowB: radius, how high it stands now, how far it is tipped, and to which side.
const LOTUS = `Body live(){${B0}b.at=vec3(rowA.x,rowA.y+rowB.y,rowA.z);b.size=rowB.x;float c=cos(rowA.w),s=sin(rowA.w);vec3 t=vec3(sin(rowB.w),0.,cos(rowB.w))*rowB.z;b.y=normalize(vec3(0.,1.,0.)+t);b.x=normalize(cross(b.y,vec3(s,0.,c)));b.z=cross(b.x,b.y);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){if(limb>1.5&&p.y<-.001){float down=(rowB.y+.5)/rowB.x;p.y*=down;}}`
// spots: [[x, y, z, turn, size, high], …]: size is how wide a leaf is, and high how far above the water it stands anyway, in meters.
export function lotusOn(stage, spots, { seed = 1 } = {}) {
  const rng = random('lotus ' + seed), many = Math.max(1, spots.length), rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'lotus', bodies: [leafBody(1), leafBody(0)], many, motion: LOTUS, rows: 2, casts: false }), who = spots.map(([x, y, z, turn = 0, size = .8, high = 0], i) => ({ x, y, z, turn, r: size / 2, high, luck: rng(), up: 0, side: rng(TAU), near: 99, waker: new Waker({ luck: .15 + .5 * rng() }) })), mid = [0, 1, 2].map(k => spots.reduce((s, p) => s + p[k], 0) / many); let phase = 0, held = 0
  return { t, who, tend(_, { dt, fresh, guest, dark }) {
    const far = Math.hypot(guest.x - mid[0], guest.z - mid[2]); if (far > 110) return { on: false }; held = towards(held, far < 7 + Math.sqrt(many) ? 1 : 0, dt, 1.4); phase += dt * (1 - held) * TAU / 9; const breath = .5 - .5 * Math.cos(phase)
    who.forEach((l, i) => { const lit = dark.lit?.(l.x, l.y + .2, l.z) ?? 0, awake = l.waker.step(dt, lit, dark.night ?? 0); l.up = fresh ? 0 : towards(l.up, awake * (.22 + .34 * l.luck), dt, awake ? .5 : .9); const y = .014 + l.high + .035 * breath * (.8 + .4 * l.luck) + l.up; rows[0].set([l.x, l.y, l.z, l.turn], 4 * i); rows[1].set([l.r, y, (l.high ? .16 : .02) + .10 * l.up, l.side], 4 * i) }); t.put(rows, i => i < spots.length ? Math.hypot(who[i].x - guest.x, who[i].z - guest.z) < 14 ? 0 : 1 : -1); return { near: far < 30 }
  } }
}
export const lotus = (spots, how = {}) => keeper('lotus', stage => [lotusOn(stage, spots, how)], how.world)
// #endregion

// #region lids
// What lies under a lid: a white lens, a ring, a pupil, and the edge of the upper lid, which goes up. All of it is flat and lies on the cap. Width 1, and y is a share of how far it is open.
const eyeBody = () => {
  const n = 12, h = x => .24 * Math.sqrt(Math.max(0, 1 - (2 * x) ** 2)) * (1 + .15 * x), white = [], ring = [], pupil = [], lid = [], X = i => -.5 + i / n
  for (let i = 0; i < n; i++) { const [a, b] = [X(i), X(i + 1)]; white.push([[a, -h(a), 0], [b, -h(b), 0], [b, h(b), 0]], [[a, -h(a), 0], [b, h(b), 0], [a, h(a), 0]]); lid.push([[a, h(a), .012], [b, h(b), .012], [b, h(b) + .035, .012]], [[a, h(a), .012], [b, h(b) + .035, .012], [a, h(a) + .035, .012]]) }
  const m = 14, C = (i, r, z) => [r * Math.cos(i / m * TAU), r * Math.sin(i / m * TAU), z]; for (let i = 0; i < m; i++) { ring.push([C(i, .150, .006), C(i + 1, .150, .006), C(i + 1, .172, .006)], [C(i, .150, .006), C(i + 1, .172, .006), C(i, .172, .006)]); pupil.push([[0, 0, .008], C(i, .070, .008), C(i + 1, .070, .008)]) }
  const flat = (triangles, dye, limb) => ({ shape: { triangles, along: p => p[0] + .5 }, dye, limb }); return bodyOf([flat(white, 1, 1), flat(ring, 0, 2), flat(pupil, 0, 2), flat(lid, 0, 1)], [INK, WHITE])
}
// rowA: x, y, z, width. rowB: the direction out of the cap, and how far it is open. rowC: where it looks, to the side and up.
const LIDS = `Body live(){${B0}b.at=rowA.xyz;b.size=rowA.w;b.show=step(.03,rowB.w);face(b,rowB.xyz,vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float o=rowB.w;if(limb>1.5){p.xy+=rowC.xy*vec2(.20,.08);float h=.24*sqrt(max(0.,1.-4.*p.x*p.x))*o;p.y=clamp(p.y,-h,h);}else p.y*=o;p.z-=.55*p.x*p.x;n=vec3(0.,0.,1.);}`
// places: [{ at: [x, y, z], out: [dx, dy, dz], wide }], in the world.
export function liddedOn(stage, places, { seed = 1 } = {}) {
  const rng = random('lids ' + seed), many = Math.max(1, places.length), rows = [0, 1, 2].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'lidcaps', bodies: [eyeBody()], many, motion: LIDS, rows: 3, casts: false }), who = places.map(q => ({ ...q, open: 0, blink: rng(2, 7), waker: new Waker({ luck: rng(.05, .6), slow: rng(.6, 4) }) }))
  return { t, who, tend(_, { t: time, dt, guest, dark, eye }) {
    let near = 99; who.forEach((l, i) => { const [x, y, z] = l.at, d = Math.hypot(guest.x - x, guest.z - z); near = Math.min(near, d); const lit = dark.lit?.(x, y, z) ?? 0, on = d < 40 ? l.waker.step(dt, lit, dark.night ?? 0) : 0; l.blink -= dt; const shut = l.blink < .16 ? 1 - Math.abs(l.blink - .08) / .08 : 0; if (l.blink < 0) l.blink = 2.5 + 6 * rng(); l.open = towards(l.open, on, dt, on ? 3 : 9)
      const o = unit(l.out), side = unit(cross([0, 1, 0], o)), up = cross(o, side), to = unit([eye[0] - x, eye[1] - y, eye[2] - z]), dot = a => a[0] * to[0] + a[1] * to[1] + a[2] * to[2]; rows[0].set([...l.at, l.wide], 4 * i); rows[1].set([...o, l.open * (1 - clamp(shut)) * (.8 + .2 * Math.sin(i + .3 * time))], 4 * i); rows[2].set([clamp(dot(side), -1, 1), clamp(dot(up), -1, 1), 0, 0], 4 * i) })
    t.put(rows, i => i < places.length ? 0 : -1); if (dark.eyes !== undefined && who.some(l => l.open > .5)) dark.eyes = Math.max(dark.eyes, .5); return { on: near < 45, near: false }
  } }
}
export const lidded = (places, how = {}) => keeper('lidcaps', stage => [liddedOn(stage, places, how)], how.world)
// #endregion

// #region crossed
// An old trunk that leans back a little, as somebody does who has been sitting for a long time. Two roots, each as thick as a thigh, go out to the knees and cross in front. limb 1: the legs. Whoever mirrors them has crossed them the other way.
const sitting = fine => {
  const sides = fine ? 9 : 5, steps = fine ? 26 : 9, pieces = [{ shape: tube([[0, -.2, 0], [0, .45, -.03], [.06, 1.4, -.20], [-.04, 2.5, -.42], [.10, 3.6, -.50], [.02, 4.5, -.72]], u => (.52 - .30 * u) * (1 + .07 * Math.sin(19 * u)) + .22 * Math.exp(-9 * u)).sides(sides + 2).steps(steps), dye: 0 }]
  // Arms, or branches. The lower two hang down, and lie on the knees.
  for (const s of [-1, 1]) { pieces.push({ shape: tube([[.10 * s, 2.35, -.38], [.62 * s, 2.25, -.22], [.98 * s, 1.62, .10], [.92 * s, .98, .62], [.80 * s, .80, .92]], u => .135 * (1 - .62 * u) + .02 * Math.sin(23 * u)).sides(sides).steps(steps), dye: 0 }); for (let q = 0; q < 4; q++) pieces.push({ shape: tube([[.80 * s, .80, .92], [(.70 + .07 * q) * s, .77, 1.04], [(.66 + .09 * q) * s, .66, 1.12]], u => .034 * (1 - .6 * u)).sides(4).steps(4), dye: 0 }) }
  const crown = random('crossed'), up = [[.02, 4.4, -.7]]; for (let q = 0; q < (fine ? 9 : 5); q++) { const a = q * golden, l = 1.1 + .8 * crown(), y0 = 3.2 + .15 * q, p = [.07, y0, -.47], k = [Math.sin(a) * l * .5, y0 + .25 * l, -.5 + Math.cos(a) * l * .5], e = [Math.sin(a + .3) * l, y0 + .5 * l + .2, -.5 + Math.cos(a + .3) * l]; pieces.push({ shape: tube([p, k, e], u => .085 * (1 - .82 * u)).sides(4).steps(fine ? 8 : 3), dye: 0 }); for (let i = 0; i < (fine ? 4 : 1); i++) { const b = a + 1.4 * (i - 1.5), f = add(k, [0, 0, 0]); pieces.push({ shape: tube([f, add(f, [.30 * Math.sin(b), .22, .30 * Math.cos(b)]), add(f, [.66 * Math.sin(b + .4), .30 + .12 * i, .66 * Math.cos(b + .4)])], u => .030 * (1 - .75 * u)).sides(3).steps(3), dye: 0 }) } }
  // The upper leg: hip, knee, over the other one, and a foot with five toes. The lower one passes under it.
  const leg = (pts, foot) => { pieces.push({ shape: tube(bend(pts, 8), u => (.245 - .165 * u) * (1 + .16 * Math.exp(-(((u - .40) / .10) ** 2)) + .05 * Math.sin(31 * u))).sides(sides).steps(steps), dye: 0, limb: 1 }); const [a, d] = foot; for (let q = 0; q < 5; q++) { const s = (q - 2) * .062, l = .46 + .10 * Math.sin(3 * q); pieces.push({ shape: tube([[a[0] - d[0] * .05, a[1], a[2] - d[2] * .05], [a[0] + d[0] * .20 + s * d[2], a[1] + .02, a[2] + d[2] * .20 - s * d[0]], [a[0] + d[0] * l * .7 + 2.0 * s * d[2], a[1] - .10, a[2] + d[2] * l * .7 - 2.0 * s * d[0]], [a[0] + d[0] * l + 2.6 * s * d[2], Math.min(a[1] - .22, .04), a[2] + d[2] * l - 2.6 * s * d[0]]], u => .052 * (1 - .72 * u)).sides(4).steps(6), dye: 0, limb: 1 }) } }
  leg([[.22, .30, .05], [.78, .42, .36], [1.18, .46, .86], [.72, .56, 1.20], [.02, .58, 1.24], [-.52, .44, 1.16]], [[-.60, .40, 1.14], [-.97, 0, -.24]]); leg([[-.22, .28, .05], [-.80, .34, .34], [-1.16, .30, .84], [-.70, .24, 1.10], [.0, .16, 1.06], [.50, .10, 1.0]], [[.60, .09, .98], [.97, 0, -.22]])
  for (let q = 0; q < 6; q++) { const a = Math.PI + (q - 2.5) * .5, l = 1 + .4 * (q % 2); pieces.push({ shape: tube([[.2 * Math.sin(a), .22, .2 * Math.cos(a)], [.6 * Math.sin(a), .10, .6 * Math.cos(a)], [l * Math.sin(a + .2), -.06, l * Math.cos(a + .2)]], u => .13 * (1 - .8 * u)).sides(5).steps(5), dye: 0 }) }
  return bodyOf(pieces.map(p => ({ ...p })), [{ ...INK, marks: 'bark' }])
}
const CROSSED = `Body live(){${B0}b.at=rowA.xyz;float c=cos(rowA.w),s=sin(rowA.w);b.x=vec3(c,0.,-s);b.z=vec3(s,0.,c);b.size=rowB.y;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){p.x*=rowB.x;n.x*=rowB.x;}`
// spots: [[x, y, z, turn, size], …].
export function crossedOn(stage, spots) {
  const many = Math.max(1, spots.length), rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'crossroots', bodies: [sitting(1), sitting(0)], many, motion: CROSSED, rows: 2 }), who = spots.map(([x, y, z, turn = 0, size = 1]) => ({ x, y, z, turn, size, side: 1, away: 0, had: false }))
  return { t, who, tend(_, { dt, guest }) { let near = 999; who.forEach((l, i) => { const d = Math.hypot(guest.x - l.x, guest.z - l.z), sees = seenAt(l.x, l.y + 1.2, l.z, 2.2) > 0; near = Math.min(near, d); if (sees && d < 26) l.had = true; l.away = sees ? 0 : l.away + dt; if (l.had && l.away > 1.6 && d < 60) { l.side = -l.side; l.had = false } rows[0].set([l.x, l.y, l.z, l.turn], 4 * i); rows[1].set([l.side, l.size, 0, 0], 4 * i) }); t.put(rows, i => i < spots.length ? near < 18 ? 0 : 1 : -1); return { on: near < 260, near: near < 40 } } }
}
export const crossed = (spots, how = {}) => keeper('crossroots', stage => [crossedOn(stage, spots)], how.world)
export const crossBody = sitting
// #endregion
export const MOTIONS = { LOTUS, LIDS, CROSSED }
