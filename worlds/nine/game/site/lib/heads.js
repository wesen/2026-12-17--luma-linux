// Heads without anybody below them. Some hang in the Combed Wood by their own hair, which grows out of the branch: by lantern one takes them for fruit. Others have left their bodies for the night, and fly around the houses of the Village with their ears. What they do depends on the light and on where one looks (wake.js), and their faces come from visage.js.
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { FACEPAINTS, VISAGE, visagePieces } from './visage.js'
import { hears, looks, seenAt, shows, Waker, writes } from './wake.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), near_ = (v, goal, most) => v + hold(goal - v, -most, most)
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
const BODY = 'Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);'

// ---------------------------------------------------------------- heads in the trees

// #region fruit
// Four of them, and no two in a tree look the same, because their sizes and the way they hang differ as well. The last two bodies are for far away.
const RIPE = [{ wide: 1.14, cheek: 2.2, lips: 1.2, nose: .8, old: 0, seed: 3 }, { wide: 1.02, cheek: 1.4, nose: 1.1, old: .7, smile: .3, seed: 11 }, { wide: 1.2, cheek: 2.6, nose: .6, lips: 1.4, smile: .55, old: 0, seed: 23 }, { wide: .96, long: .16, nose: 1.25, old: .45, smile: -.2, seed: 31 }]
const fruitBodies = () => once('fruit', () => [...RIPE.map(o => bodyOf(visagePieces({ ...o, size: 1, hair: 'up', hang: 1, brows: .5, ears: .85, stump: 0 }, { skin: 1, eyes: 1 }), FACEPAINTS)), ...[RIPE[0], RIPE[1]].map(o => bodyOf(visagePieces({ ...o, size: 1, hair: 'up', hang: 1, brows: .6, ears: .85, stump: 0 }, { skin: 0 }).filter(p => ![24].includes(p.limb)), FACEPAINTS))])
// spots: [{ at: [x, y, z], hang, luck }]: where hair grows out of a branch, and how much of it there is by day. luck: 0 is awake in every night. When it is dark they come down, the nearest ones first, never more than two at once. Whoever is looked at stays where it is.
export const DOWN = { reach: 24, most: 2, least: 2.3, pace: .85, up: 3.6 }
export function fruitOn(stage, spots, { seed = 1 } = {}) {
  const rng = random('fruit ' + seed), who = spots.map(({ at: [x, y, z], hang = null, luck = null }, i) => ({ i, x, z, top: y, home: hang ?? rng(1.1, 3), len: 0, v: 0, turn: rng(TAU), spin: rng(-.2, .2), size: rng(.38, .62) * (rng() < .12 ? 1.5 : 1), open: 0, yaw: 0, pitch: 0, sway: [rng(-.03, .03), rng(-.03, .03)], pull: [0, 0], luck: luck ?? rng(), kind: i % 4, wake: null, comes: false, late: rng(0, 1.6), y: 0, far: 0, seen: false })), many = Math.max(1, who.length), rows = [0, 1, 2].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'fruit', bodies: fruitBodies(), many, motion: FRUIT, rows: 3 })
  for (const w of who) { w.wake = new Waker({ luck: w.luck }); w.len = w.home }
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest, eye, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    const lamp = glares(dark.lamp), order = who.map(w => [Math.hypot(w.x - guest.x, w.z - guest.z), w]).sort((a, b) => a[0] - b[0]); let any = false, down = 0
    for (const [far, w] of order) {
      w.far = far; w.seen = far < 130; if (!w.seen) continue; any = true; const lit = Math.max(lamp && far < 17 ? 1 : 0, dark.lit?.(w.x, w.y, w.z) ?? 0, dark.flare > .1 ? 1 : 0), state = w.wake.step(fresh ? 0 : dt, lit, dark.night ?? 1), S = w.size, low = guest.y + .10 * Math.sin(5 * w.i) - .129 * S
      w.comes = state > .9 && far < DOWN.reach && far > (w.comes ? .8 : DOWN.least) && w.top - low > 1.5 && down < DOWN.most; if (w.comes) { down++; w.late -= dt } else w.late = towards(w.late, 1.2 * w.luck, dt, 1); const goal = w.comes && w.late < 0 ? w.top - low - .8875 * S : w.home, away = goal - w.len, held = seenAt(w.x, w.y, w.z, .5 * S), pace = away > 0 ? DOWN.pace * (1 - soft(.45, .82, held)) : DOWN.up; w.v = fresh ? 0 : near_(w.v, hold(away * 1.6, -DOWN.up, pace), (away > 0 ? .9 : 9) * dt); if (fresh) w.len = goal; else w.len += w.v * dt
      if (away > 1.5 && w.v > .3 && !w.told) { w.told = true; says?.push(['pull', w.x, w.y, w.z]) } if (away < -1 && w.told) { w.told = false; says?.push(['snap', w.x, w.y, w.z]) }
      // It turns to him when it has arrived, and only then the eyes open.
      const at = Math.atan2(guest.x - w.x, guest.z - w.z), there = w.comes && Math.abs(away) < .35, off = short(at - w.turn); if (!fresh) w.turn += there ? hold(off, -1.1 * dt, 1.1 * dt) : (.10 * Math.sin(.23 * time + 9 * w.luck) + .25 * w.spin * soft(.2, 1.5, Math.abs(w.v))) * dt; const wide = there && Math.abs(off) < .5 ? .66 + .2 * w.luck : 0, blink = Math.sin(time * .9 + 20 * w.luck) > .985 ? 0 : 1; w.open = towards(w.open, wide * blink, dt, wide ? 2.6 : 14); w.yaw = towards(w.yaw, hold(off, -.6, .6), dt, 5); w.pitch = towards(w.pitch, hold(-Math.atan2(guest.y - w.y, Math.max(.5, far)), -.4, .4), dt, 5); if (w.open > .35 && far < 26) { looks(dark); shows(dark, 'fruit', [w.x, w.y, w.z], { r: .55 * S }) }
      // A pendulum. Whoever walks through them pushes them aside.
      const g = 9.8 / Math.max(1, w.len), dx = w.x - guest.x, dz = w.z - guest.z, push = far < 1.4 && Math.abs(w.y - guest.y) < 1.6 ? 5 * (1.4 - far) : 0; for (const k of [0, 1]) { const f = push * (k ? dz : dx) / (far || 1) / Math.max(1, w.len) + .010 * Math.sin((.5 + .2 * k) * time + 11 * w.luck + 3 * k); w.pull[k] += (-g * w.sway[k] - .5 * w.pull[k] + f) * dt; w.sway[k] += w.pull[k] * dt } const [a, b] = w.sway, c = Math.sqrt(Math.max(.2, 1 - a * a - b * b)); w.y = w.top - w.len * c - .8875 * S
      rows[0].set([w.x + a * w.len, w.z + b * w.len, w.turn, w.y], 4 * w.i); rows[1].set([w.len / S, S, -a, -b], 4 * w.i); rows[2].set([w.open, w.yaw, w.pitch, w.luck], 4 * w.i)
    }
    if (!any) return { on: false }; t.put(rows, i => !who[i].seen ? -1 : who[i].far < 9 ? who[i].kind : 4 + who[i].kind % 2); return { near: order[0]?.[0] < 20 }
  } }
}
// rowA: x, z, which way it looks, how high. rowB: how long the rope is, in sizes of the head, its size, and which way the rope leans. rowC: how far the eyes are open, where they look, luck.
const FRUIT = `${VISAGE}
Body live(){${BODY}b.size=rowB.y;b.show=step(.01,b.size);b.at=vec3(rowA.x,rowA.w,rowA.y);vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z));b.y=normalize(vec3(rowB.z,sqrt(max(.05,1.-dot(rowB.zw,rowB.zw))),rowB.w));b.x=normalize(cross(b.y,f));b.z=cross(b.x,b.y);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){if(limb>26.5){float u=clamp((p.y-hip.y)/${(1 / .24).toFixed(4)},0.,1.),k=1.+.12*u*rowB.x;p.xz=(p.xz-hip.xz)*k+hip.xz;p.y=hip.y+u*rowB.x;return;}visage_(p,n,hip,limb,rowC.x,rowC.yz,0.);}`
export const fruit = (spots, how = {}) => keeper('fruit', stage => [fruitOn(stage, spots, how)], how.world)
// #endregion

// ---------------------------------------------------------------- heads that have gone out for the night

// #region flyers
// Neatly combed, sleepy, very serious. Their ears are as long as a hand, and they fly with them, one behind the other, around one house: along the wall, and at every window each of them stops and looks in for a while. When a light comes they sit down on the ridge of the roof with their backs to it, and then one sees a row of dark pots.
// round: a closed way around the house, [[x, y, z], …]. windows: [[x, y, z, which way one looks in], …]. perches: [[x, y, z, which way], …].
const OUT_ = [{ hair: 'knot', nose: .9, old: 0, seed: 5 }, { hair: 'knot', old: .8, nose: 1.15, smile: -.2, seed: 13 }, { hair: 'cap', wide: 1.06, old: .5, smile: .1, seed: 29 }]
const flyerBodies = () => once('flyers', () => [...OUT_.map(o => bodyOf(visagePieces({ ...o, size: 1, ears: 2.5, stump: 0, brows: .6 }, { skin: 1, eyes: 1 }), FACEPAINTS)), bodyOf(visagePieces({ ...OUT_[0], size: 1, ears: 2.5, stump: 0 }, { skin: 0 }), FACEPAINTS)])
export function flyersOn(stage, { round, windows = [], perches = [], many = 5 }, { seed = 1 } = {}) {
  const rng = random('flyers ' + seed), n = round.length, far = [0]; for (let i = 0; i < n; i++) far.push(far[i] + Math.hypot(...[0, 1, 2].map(k => round[(i + 1) % n][k] - round[i][k]))); const L = far[n], at = s => { const q = ((s % L) + L) % L; let i = 0; while (i < n - 1 && far[i + 1] < q) i++; const u = (q - far[i]) / (far[i + 1] - far[i] || 1), a = round[i], b = round[(i + 1) % n]; return [0, 1, 2].map(k => lerp(a[k], b[k], u)) }
  const stops = windows.map(([x, y, z, turn]) => { let best = 0, least = 1e9; for (let s = 0; s < L; s += .25) { const p = at(s), d = Math.hypot(p[0] - x, p[2] - z); if (d < least) { least = d; best = s } } return { s: best, turn, y } }).sort((a, b) => a.s - b.s)
  const who = Array.from({ length: many }, (_, i) => ({ i, s: -2.4 * i, p: null, v: [0, 0, 0], turn: 0, phase: rng(), pace: rng(.95, 1.15), size: .24 * rng(.96, 1.12), luck: rng(), open: .3, ears: 0, wait: 0, stop: -1, tilt: 0, yaw: 0, pitch: 0, wake: new Waker({ luck: .1 * rng(), slow: .8 + 1.1 * i }), far: 0, seen: false })), rows = [0, 1, 2].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'flyers', bodies: flyerBodies(), many, motion: FLYERS, rows: 3 })
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    const [mx, , mz] = at(0), away = Math.hypot(mx - guest.x, mz - guest.z); if (away > 170) return { on: false }; const lamp = glares(dark.lamp)
    for (const w of who) {
      const perch = perches[w.i % Math.max(1, perches.length)] ?? [...at(w.i * 1.1), 0], p0 = w.p ?? [perch[0], perch[1], perch[2]], near = Math.hypot(p0[0] - guest.x, p0[2] - guest.z), state = w.wake.step(fresh ? 0 : dt, Math.max(lamp && near < 19 ? 1 : 0, dark.flare > .1 ? 1 : 0), Math.max(dark.night ?? 1, .15)); w.far = near; w.p ??= [...p0]; const flies = state > .5; let goal, turn, look = null
      if (flies) {
        const front = who[w.i - 1], gap = front ? ((front.s - w.s) % L + L) % L : 9, next = stops.find(q => { const d = ((q.s - w.s) % L + L) % L; return d < .3 && w.stop !== q }); if (next) { w.stop = next; w.wait = rng(2.6, 4.4) } w.wait -= dt; const goes = w.wait <= 0 && gap > 1.5; w.go = towards(w.go ?? 0, goes ? 1 : 0, dt, 2.2); w.s += 1.15 * w.pace * w.go * dt; if (w.stop && ((w.s - w.stop.s) % L + L) % L > .8 && ((w.s - w.stop.s) % L + L) % L < 3) w.stop = null; const [x, y, z] = at(w.s), [x2, , z2] = at(w.s + .8); goal = [x, y + .10 * Math.sin(TAU * w.phase) + .08 * Math.sin(.7 * time + 9 * w.luck), z]; turn = w.wait > 0 && w.stop ? w.stop.turn : Math.atan2(x2 - x, z2 - z)
        w.phase = (w.phase + dt * (1.05 + .35 * (1 - w.go))) % 1; w.ears = towards(w.ears, -1.35 - .52 * Math.sin(TAU * w.phase), dt, 16)
      } else { goal = perch.slice(0, 3); const off = Math.hypot(...goal.map((v, k) => v - w.p[k])); turn = off < 1 ? Math.atan2(w.p[0] - guest.x, w.p[2] - guest.z) : Math.atan2(goal[0] - w.p[0], goal[2] - w.p[2]); w.phase = (w.phase + dt * 2.6) % 1; w.ears = towards(w.ears, off > .25 ? -1.35 - .6 * Math.sin(TAU * w.phase) : -.05, dt, off > .25 ? 16 : 5); w.wait = 0 }
      if (fresh) { w.p = [...goal]; w.turn = turn } else for (const k of [0, 1, 2]) { w.v[k] += ((goal[k] - w.p[k]) * 9 - w.v[k] * 5.4) * dt; const most = flies ? 2.4 : 5.5; w.v[k] = hold(w.v[k], -most, most); w.p[k] += w.v[k] * dt } w.turn += hold(short(turn - w.turn) * 3.2, -2.6, 2.6) * dt; w.tilt = towards(w.tilt, flies ? .10 * w.go : 0, dt, 2)
      // Whoever stands still without a light is looked at, for a moment, by the one who is nearest.
      const g = Math.atan2(guest.x - w.p[0], guest.z - w.p[2]), off = short(g - w.turn), sees = flies && near < 9 && guest.still > 2 && Math.abs(off) < 1.2; w.yaw = towards(w.yaw, sees ? hold(off, -.6, .6) : 0, dt, 3); w.pitch = towards(w.pitch, sees ? .1 : w.wait > 0 ? 0 : .12, dt, 3); w.open = towards(w.open, !flies ? 0 : sees ? .85 : w.wait > 0 ? .72 : .34, dt, 4); if (sees) looks(dark); if (flies && !w.told) { w.told = true; says?.push(['flap', ...w.p]) } if (!flies) w.told = false
      w.seen = near < 130; rows[0].set([w.p[0], w.p[2], w.turn, w.p[1]], 4 * w.i); rows[1].set([w.ears, w.size, w.tilt, w.luck], 4 * w.i); rows[2].set([w.open, w.yaw, w.pitch, 0], 4 * w.i)
    }
    t.put(rows, i => !who[i].seen ? -1 : who[i].far < 11 ? i % 3 : 3); return { near: away < 24 }
  } }
}
const FLYERS = `${VISAGE}
Body live(){${BODY}b.size=rowB.y;b.show=step(.01,b.size);b.at=vec3(rowA.x,rowA.w+.32*b.size,rowA.y);vec3 f=vec3(sin(rowA.z),0.,cos(rowA.z));face(b,normalize(f-vec3(0.,sin(rowB.z),0.)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){visage_(p,n,hip,limb,rowC.x,rowC.yz,rowB.x);}`
export const flyers = (houses, how = {}) => keeper('flyers', stage => houses.map((h, i) => flyersOn(stage, h, { ...how, seed: (how.seed ?? 1) * 7 + i })), how.world)
// #endregion

// ---------------------------------------------------------------- faces on a tree

// #region blossoms
// A bare black tree with white wreaths, and in every wreath a face, on a neck as thin as a stalk. They are asleep. In the dark they turn to him, always the one at which he does not look just now. If he stands still under them for a while all of them open their eyes, and by lantern all of them shut them again at once.
// faces: [{ at: where the neck begins, up: which way it goes, out: where the face looks, size, luck }], as the tree has written them down (world.faces).
const KINDS = [{ old: 0, nose: .85, lips: 1.1, cheek: 1.4, seed: 3 }, { old: .5, nose: 1.1, smile: -.15, seed: 19 }, { old: .15, nose: .7, wide: 1.08, smile: .3, seed: 37 }], faceBodies = () => once('blossoms', () => [...KINDS.map(o => bodyOf(visagePieces({ ...o, size: 1, hair: 'none', ears: .8, brows: .5, neck: .024, stump: .16, open: 0 }, { skin: 1, eyes: 1 }).map(p => ({ ...p, limb: p.limb || 20 })), FACEPAINTS)), bodyOf(visagePieces({ ...KINDS[0], size: 1, hair: 'none', ears: .8, neck: .024, stump: .16, open: 0 }, { skin: 0 }).map(p => ({ ...p, limb: p.limb || 20 })), FACEPAINTS)])
export function blossomsOn(stage, faces, { seed = 1 } = {}) {
  const rng = random('blossoms ' + seed), many = faces.length, rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'blossoms', bodies: faceBodies(), many, motion: BLOSSOM, rows: 4 }), mid = [0, 1, 2].map(k => faces.reduce((s, f) => s + f.at[k], 0) / many), who = faces.map((f, i) => ({ i, ...f, yaw: 0, goal: 0, open: 0, look: [0, 0], wake: new Waker({ luck: .3 * (f.luck ?? rng()), slow: 1 + 5 * rng() }), late: rng(0, 2.4), kind: i % 3 })); let waits = 0
  return { t, who, tend(_, { t: time, dt: passed, fresh, dark, guest }) {
    const dx = guest.x - mid[0], dz = guest.z - mid[2], far = Math.hypot(dx, dz); if (far > 110) return { on: false }; const dt = hears(dark, ...[mid[0], mid[2]]) ? 0 : passed, lamp = glares(dark.lamp) && far < 17 || dark.flare > .1; waits = !lamp && far < 9.5 && guest.still > .8 ? waits + dt : 0; let any = 0
    for (const w of who) {
      const [x, y, z] = w.at, a = guest.x - x, c = guest.z - z, b = guest.y - y, d = Math.hypot(a, b, c), state = w.wake.step(fresh ? 0 : dt, lamp ? 1 : 0, Math.max(.3, dark.night ?? 1)), up = w.up, side = [up[1] * w.out[2] - up[2] * w.out[1], up[2] * w.out[0] - up[0] * w.out[2], up[0] * w.out[1] - up[1] * w.out[0]], to = Math.atan2(a * side[0] + b * side[1] + c * side[2], a * w.out[0] + b * w.out[1] + c * w.out[2]), seen = seenAt(x, y, z, .15)
      // Only the one at which he does not look turns.
      if (state > .6 && far < 30) { if (seen < .55) w.goal = hold(to, -1.5, 1.5) } else w.goal = .12 * Math.sin(.2 * time + 9 * w.late); w.yaw = towards(w.yaw, w.goal, dt, seen < .55 ? 1.6 : .25); const opens = waits > 4 + w.late; if (opens) any++; w.open = towards(w.open, opens ? .72 : 0, dt, opens ? 3 : 14); const off = short(to - w.yaw), down = b * up[0] * 0 + Math.asin(hold(-(b) / Math.max(.4, d), -1, 1)); w.look[0] = towards(w.look[0], hold(off, -.6, .6), dt, 5); w.look[1] = towards(w.look[1], hold(down, -.2, .5), dt, 5)
      rows[0].set([x, y, z, w.yaw], 4 * w.i); rows[1].set([...up, w.size], 4 * w.i); rows[2].set([...w.out, w.open], 4 * w.i); rows[3].set([...w.look, w.late, 0], 4 * w.i)
    }
    if (any) { looks(dark, any); const w = who.reduce((p, q) => seenAt(...q.at) > seenAt(...p.at) ? q : p, who[0]); shows(dark, 'blossoms', w.at, { r: .22 }) } t.put(rows, i => far < 14 ? who[i].kind : 3); return { near: far < 16 }
  } }
}
const BLOSSOM = `${VISAGE}
Body live(){${BODY}b.size=rowB.w;b.y=normalize(rowB.xyz);vec3 z=normalize(rowC.xyz-b.y*dot(rowC.xyz,b.y)),x=cross(b.y,z);float c=cos(rowA.w),s=sin(rowA.w);b.z=z*c+x*s;b.x=cross(b.y,b.z);b.at=rowA.xyz+b.y*b.size*(.62+.02*sin(.8*time+rowD.z*3.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){visage_(p,n,hip,limb,rowC.w,rowD.xy,0.);}`
export const blossoms = (faces, how = {}) => keeper('blossoms', stage => [blossomsOn(stage, faces, how)], how.world)
// #endregion
