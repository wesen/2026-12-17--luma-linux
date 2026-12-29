// The smallest rule of this valley. Red lilies make no seed, so somebody has planted every one of them. Whoever puts his lantern out somewhere and stands still for a while has been noticed: when he has gone on and does not look back, one lily stands where he has stood.
// They stay there. Whoever comes back into the same night finds a red line that shows where he has been.
//   rule     the lantern is out, he stands still for STAYS seconds on dry ground, and no other lily stands within ROOM meters
//   when     he is farther away than LEAVES, and nobody looks at the place
import { compile, random, stateOf } from './core.js'
import { redlily } from './lilies.js'
import { bodyOf, Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { seenAt } from './wake.js'

export const RULE = { stays: 4, room: 2.6, leaves: 3.5, most: 48, nights: 6 }
const KEY = 'ninety-nine-lilies', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }, write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }

// #region remembered
// The places of one night: [[x, z], …]. Only the last few nights are kept.
export const codeOf = world => `${world.options?.seed ?? world.seed ?? 1} ${world.options?.shape ?? ''}`.trim()
export const plantedIn = code => read()[code]?.at ?? []
export function remember(code, at) { const all = read(); all[code] = { at: at.map(p => p.map(v => Math.round(v * 100) / 100)), when: Date.now() }; for (const [k] of Object.entries(all).sort((a, b) => b[1].when - a[1].when).slice(RULE.nights)) delete all[k]; write(all) }
export const forget = () => { try { localStorage.removeItem(KEY) } catch {} }
// #endregion

// #region body
// The same flower as everywhere (lilies.js), in two pieces: the stalk, and what is red. detail: as in the kit.
const halves = (k, detail) => {
  const plant = redlily({}), V = stateOf(plant).set.shape.variants; let mesh = null; compile(plant.shape(V[k]).detail(detail), { seed: 1 }).each(q => { if (q.shape) mesh = q.shape.mesh() }); const { position: P, index: I, hue } = mesh, n = hue.list.length, red = hue.list.indexOf('red'), out = [[], []], at = i => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]
  for (let t = 0; t < I.length; t += 3) out[hue.share[I[t] * n + red] > .5 ? 1 : 0].push([at(I[t]), at(I[t + 1]), at(I[t + 2])]); return out
}
const PAINTS = [{ tint: 'ink', shade: 'ink', fade: 'ink', tone: 'bare' }, { tint: 'red', shade: 'red', fade: 'red', tone: 'bare' }]
let made = null; const bodies = () => made ??= [[0, 1], [1, 1], [2, .5]].map(([k, d]) => bodyOf(halves(k, d).map((triangles, dye) => ({ shape: { triangles, along: p => p[1] }, dye })), PAINTS))
// #endregion

// #region planted
// rowA: x, y, z, turn. rowB: how far it has come out of the ground, its size, and how it leans.
const MOTION = `Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.at=rowA.xyz;b.size=rowB.x*rowB.y;b.show=step(.02,b.size);float c=cos(rowA.w),s=sin(rowA.w),w=.05*sin(.9*time+rowA.x*2.);b.y=normalize(vec3(rowB.z+w,1.,rowB.w));b.x=normalize(cross(b.y,vec3(s,0.,c)));b.z=cross(b.x,b.y);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export function plantedOn(stage, { world, code = codeOf(world) }) {
  const many = RULE.most, rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'lilies', bodies: bodies(), many, motion: MOTION, rows: 2, casts: false }), H = (x, z) => world.tables.height.at(x, z), sea = world.options.water
  const flower = ([x, z], out = 1) => { const rng = random(`lily ${x.toFixed(1)} ${z.toFixed(1)}`); return { x, z, y: H(x, z) + sea, out, turn: rng(7), size: rng(.92, 1.18), lean: [rng(-.07, .07), rng(-.07, .07)], kind: rng() < .5 ? 0 : 1 } }
  const s = { all: plantedIn(code).slice(-many).map(p => flower(p)), waits: null, dark: 0 }, free = (x, z) => s.all.every(q => Math.hypot(q.x - x, q.z - z) > RULE.room) && H(x, z) > .25
  return { t, state: s, tend(_, { dt, guest, dark }) {
    s.dark = glares(dark.lamp) || (dark.lit?.(guest.x, guest.y, guest.z) ?? 0) > .3 ? 0 : s.dark + dt
    // He has been noticed. Nothing happens as long as he is there, or looks.
    if (!s.waits && s.dark > RULE.stays && (guest.still ?? 0) > RULE.stays && Math.abs(H(guest.x, guest.z) + sea - guest.y) < .8 && free(guest.x, guest.z)) s.waits = [guest.x, guest.z]
    if (s.waits && Math.hypot(s.waits[0] - guest.x, s.waits[1] - guest.z) > RULE.leaves && !(seenAt(s.waits[0], H(...s.waits) + sea + .4, s.waits[1], .5) > 0)) { if (s.all.length >= many) s.all.shift(); s.all.push(flower(s.waits)); s.waits = null; remember(code, s.all.map(q => [q.x, q.z])) }
    if (!s.all.length) return { on: false }; let near = false; s.all.forEach((q, i) => { rows[0].set([q.x, q.y - .02, q.z, q.turn], 4 * i); rows[1].set([q.out, q.size, ...q.lean], 4 * i); q.far = Math.hypot(q.x - guest.x, q.z - guest.z); near ||= q.far < 40 }); t.put(rows, i => { const q = s.all[i]; return !q || q.far > 90 ? -1 : q.far < 5 ? q.kind : 2 }); return { near }
  } }
}
export const planted = how => keeper('lilies', stage => [plantedOn(stage, how)], how.world)
// #endregion
