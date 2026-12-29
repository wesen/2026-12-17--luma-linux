// Iron dust. Where a field goes through it, it stands up in spikes along the lines of the field, and here all of them lean towards the Stem. Whoever comes near disturbs the field: then the dust rises around him, and points at him.
//   spike({ n, high })       a bunch of spikes that leans along +z, for a rule of growth (regions/sands.js)
//   mites(ways, { world })   the smallest masons, no longer than a hand, in columns: one way with a grain of dust on the back, the other way without. Each has one white light
//   quills(world)            those that rise around a visitor, and around what swims in the dust. They are always the same ones at the same place, and as high as he is near
import { part, asks, random, arrangement, identity } from './core.js'
import { Heap } from './heap.js'
import { put } from './stride.js'
import { poured } from './giants.js'
import { luck, soft, TAU } from './earth.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'

const sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU)
// A cone with four sides, from p along d, so long.
const cone = (h, kind, p, d, l, r, turn = 0) => { const s = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], q = Math.hypot(...x), X = x.map(v => v / q), Y = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]], at = a => p.map((v, i) => v + r * (X[i] * cos(a) + Y[i] * sin(a))), top = p.map((v, i) => v + d[i] * l); for (let i = 0; i < 4; i++) h.tri(kind, at(90 * i + turn), at(90 * i + 90 + turn), top) }
const DUST = { dust: { marks: 'iron', tint: 'wood', shade: 'range', wear: 0 } }
export const spike = asks('filings.spike', { n: 9, high: .7, wide: .34, lean: 24, seed: 1 }, ({ n, high, wide, lean, seed }) => poured(`spike ${n} ${high} ${wide} ${lean} ${seed}`, 90, () => {
  const h = new Heap(), rng = random('spike' + seed); for (let i = 0; i < n; i++) { const a = i * 137.5, r = wide * Math.sqrt(i / n), k = 1 - .62 * r / wide, tilt = lean + rng(-7, 7), side = sin(a) * 9 * r / wide + rng(-4, 4), d = [sin(side), cos(tilt), sin(tilt) + .12 * cos(a) * r / wide], l = Math.hypot(...d); cone(h, 'dust', [r * sin(a), -.06, r * cos(a)], d.map(v => v / l), high * k * rng(.7, 1.1), high * (.055 + .05 * k), rng(90)) }
  return h.made('spike', DUST)
}))
// One that stands alone, for the crowd below: a meter long, along y.
const lone = () => poured('quill', 12, () => { const h = new Heap(); cone(h, 'dust', [0, 0, 0], [0, 1, 0], 1, .085, 20); return h.made('quill', DUST) })

// #region quills
// The dust is divided into squares of .62 meters, and in each of them there is one spike that nobody sees. SIDE x SIDE of them are drawn, around whoever comes near: when he goes on, those that he leaves behind take over the squares in front of him, while they are still flat.
const CELL = .62, SIDE = 17, REACH = CELL * SIDE / 2 - .2
export function quills(world, { region = 'sands', source = 0 } = {}) {
  const height = (x, z) => world.tables.height.at(x, z), water = world.options.water, mine = (x, z) => world.region(x, z) === region, n = SIDE * SIDE, spots = Array.from({ length: n }, () => ({ i: NaN, j: NaN, x: 0, y: 0, z: 0, high: 0, own: false })), frames = spots.map(() => identity()), NOWHERE = put(identity(), 0, -900, 0, 0, 1, 0, 0, 0, 1, .01), who = { x: 0, z: 0, much: 0 }
  // Whom does the dust feel? The visitor, or the one who swims in it.
  const find = () => { const { at, guest, dustback } = world.now ?? {}; if (source) { if (!dustback || !(dustback.up > .02)) { who.much = 0; return } who.x = dustback.at[0]; who.z = dustback.at.at(-1); who.much = dustback.up } else { const p = at ?? guest, x = Array.isArray(p) ? p[0] : p?.x, z = Array.isArray(p) ? p.at(-1) : p?.z; if (!Number.isFinite(x)) { who.much = 0; return } who.x = x; who.z = z; who.much = 1 } if (!mine(who.x, who.z)) who.much *= .999 }
  let last = -1; const place = t => {
    if (t === last) return; last = t; find(); const ci = Math.round(who.x / CELL), cj = Math.round(who.z / CELL), h = SIDE >> 1; if (who.much <= 0) { for (const f of frames) for (let k = 0; k < 16; k++) f[k] = NOWHERE[k]; return }
    for (let q = 0; q < n; q++) {
      const a = q % SIDE, b = Math.floor(q / SIDE), i = ci - h + ((a - (ci - h)) % SIDE + SIDE) % SIDE, j = cj - h + ((b - (cj - h)) % SIDE + SIDE) % SIDE, s = spots[q], f = frames[q]
      if (s.i !== i || s.j !== j) { s.i = i; s.j = j; s.x = (i + .8 * (luck(i, j, 5) - .5)) * CELL; s.z = (j + .8 * (luck(i, j, 6) - .5)) * CELL; s.own = mine(s.x, s.z); s.y = s.own ? height(s.x, s.z) + (world.places ? 0 : water) : -900; s.high = .16 + .62 * luck(i, j, 7) ** 2 }
      const dx = who.x - s.x, dz = who.z - s.z, d = Math.hypot(dx, dz), near = soft(REACH, .9, d) * soft(.15, .75, d) * who.much, up = s.high * near; if (!s.own || up < .015) { for (let k = 0; k < 16; k++) f[k] = NOWHERE[k]; continue }
      // Far from him it leans towards the Stem, as all the others do. The nearer he is, the more it leans towards him.
      const w = soft(REACH, 2, d), r = Math.hypot(s.x, s.z) || 1, lx = (1 - w) * -s.x / r + w * dx / (d || 1), lz = (1 - w) * -s.z / r + w * dz / (d || 1), lean = .42 + .5 * w, ux = lx * lean, uz = lz * lean, l = Math.hypot(ux, 1, uz); put(f, s.x, s.y - .03, s.z, ux / l, 1 / l, uz / l, 0, 0, 1); const wide = .5 + .5 * near; for (const k of [0, 1, 2, 8, 9, 10]) f[k] *= wide; for (const k of [4, 5, 6]) f[k] *= up
    }
  }
  let odd = 1; const one = lone(), shown = frames.map((m, i) => ({ m, i, n, id: i, part: one, pose: () => m }))
  return part('quills').follow(({ i }) => [0, i * 0, 0]).act(({ self, t }) => { place(t); odd = -odd; self.at.y = odd * 3e-6 }).emit(part('pieces'), arrangement.from({ label: 'quills', refs: [], roams: null, makes: [one.name], frames: () => shown }))
}
// #endregion

// #region mites
// The smallest masons. The first one was as large as a church, and the smallest are no longer than a hand. They take from it what they need: one grain each. A column of them is one crowd (throng.js), so that hundreds cost no more than one.
// ways: closed lines of points [x, z], there and back. The first half of the way they carry something. gap: meters from one to the next. high(x, z): the ground.
export function mitesOn(stage, ways, { gap = .34, speed = .2, size = .17, seed = 1, high = () => 0 } = {}) {
  const N = 512, rng = random('mites ' + seed), rows = [], longs = [], luck_ = []; ways.slice(0, 8).forEach((list, k) => {
    const far = [0]; for (let i = 1; i <= list.length; i++) { const a = list[i - 1], b = list[i % list.length]; far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])) } const long = far.at(-1); longs.push(long)
    rows.push(Array.from({ length: N + 1 }, (_, q) => { const s = long * q / N; let i = 1; while (i < far.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / Math.max(1e-6, far[i] - far[i - 1]), a = list[i - 1], b = list[i % list.length], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, high(x, z), z, 0] })); const n = Math.floor(long / gap); for (let i = 0; i < n; i++) luck_.push(rng(), rng(), rng(), k + (i + .5 + rng(-.22, .22)) / n * .9999)
  }); while (longs.length < 8) longs.push(1)
  const many = Math.max(1, luck_.length / 4), t = new Throng(stage, { name: 'mites', bodies: miteBodies(), many, luck: Float32Array.from(luck_), motion: MITES, ways: rows, casts: false, uniforms: { file_: [speed, size, 1, 0], longs_: longs } }), { file_ } = t.U
  return { t, tend(_, { eye }) { let near = 1e9; for (const r of rows) for (let q = 0; q <= N; q += 8) { const d = Math.hypot(r[q][0] - eye[0], r[q][1] - eye[1], r[q][2] - eye[2]); if (d < near) near = d } void file_; return { on: near < 190, form: near < 11 ? 0 : 1 } } }
}
const MITES = `
uniform vec4 file_;uniform float longs_[8];
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float k=floor(luck.w),l=longs_[int(k)],s=time*file_.x+.05*sin(time*.7+luck.z*40.),u=fract(luck.w+s/l);vec4 c=way(k,u),d=way(k,fract(u+.25/l));
  vec2 f=normalize(d.xz-c.xz+vec2(1e-5)),r=vec2(f.y,-f.x)*((luck.x-.5)*.16+.03*sin(time*1.1+luck.y*30.));b.at=vec3(c.x+r.x,c.y+.006*sin(time*17.+luck.z*30.),c.z+r.y);b.size=file_.y*(.8+.45*luck.y);
  face(b,vec3(f.x,(d.y-c.y)/.25,f.y),vec3(.06*sin(time*8.+luck.z*30.),1.,0.));b.pose=u<.5?1.:0.;b.beat=time*9.+luck.z*40.;b.glow=.8+.2*sin(time*3.+luck.y*60.);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<1.5){float q=b.beat+hip.z*6.2832,k=clamp((.40-p.y)/.40,0.,1.);p.z+=k*.20*sin(q);p.y+=k*.17*max(0.,cos(q));}          // a leg. hip.z: when it is its turn
  else if(limb<2.5){if(b.pose<.5)p=vec3(0.,.4,0.);}          // what it carries
  else{float s=max(1.,length(b.at-eye)*perPixel*1.5/(b.size*.07));p=hip+(p-hip)*s;}          // its light is never smaller than a point
}`
const block = (a, b, more) => ({ shape: { triangles: (([x0, y0, z0], [x1, y1, z1]) => { const P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], q = (a, b, c, d) => [[P(...a), P(...b), P(...c)], [P(...a), P(...c), P(...d)]]; return [...q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]), ...q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]), ...q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]), ...q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]), ...q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0])] })(a, b), along: () => .5 }, ...more })
const SIX = [[.3, 0], [0, .5], [-.3, .25]].flatMap(([z, late]) => [[1, z, late], [-1, z, (late + .5) % 1]])
const miteBodies = () => [false, true].map(far => bodyOf([
  block([-.2, .34, -.5], [.2, .46, .5], { dye: 0 }), ...far ? [] : [block([-.1, .28, -.3], [.1, .34, .3], { dye: 1 })],
  ...SIX.flatMap(([s, z, late]) => { const w = .035, hip = [s * .2, .4, z], knee = [s * .46, .68, z * 1.15], foot = [s * .6, 0, z * 1.4], quad = (a, b, w0, w1) => [[[a[0], a[1], a[2] - w0], [a[0], a[1], a[2] + w0], [b[0], b[1], b[2] + w1]], [[a[0], a[1], a[2] - w0], [b[0], b[1], b[2] + w1], [b[0], b[1], b[2] - w1]]]; return [{ shape: { triangles: [...far ? [] : quad(hip, knee, w, w * .8), ...quad(far ? hip : knee, foot, w * (far ? 1.6 : .8), w * .4)], along: () => .4 }, limb: 1, hip: [0, 0, late], dye: 1 }] }),
  { shape: { triangles: (() => { const c = [0, .62, -.04], P = [[.22, 0, 0], [0, 0, .2], [-.2, .02, 0], [0, 0, -.22]].map(q => q.map((v, i) => v + c[i])), T = [.03, .84, 0], B = [0, .44, 0]; return P.flatMap((p, i) => far ? [[p, P[(i + 1) % 4], T]] : [[p, P[(i + 1) % 4], T], [P[(i + 1) % 4], p, B]]) })(), along: () => .5 }, limb: 2, dye: 2 },
  { shape: { triangles: (() => { const c = [0, .38, .53], r = .07, X = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]].map(q => q.map((v, i) => v + c[i])), up = [0, .38 + r, .53], low = [0, .38 - r, .53]; return X.flatMap((p, i) => [[p, X[(i + 1) % 4], up], [X[(i + 1) % 4], p, low]]) })(), along: () => 0 }, limb: 3, hip: [0, .38, .53], dye: 3 },
], [{ tint: 'stone', shade: 'ink', fade: 'foam', tone: 'strokes' }, { tint: 'slate', shade: 'ink', fade: 'stone', tone: 'black' }, { tint: 'wood', shade: 'range', fade: 'stone', tone: 'strokes' }, { tint: 'sun', shade: 'sun', fade: 'sun', tone: 'white', glow: [0, .95] }]))
// There and back along the same line: two lanes, so many meters apart.
export const lanes = (line, apart = .5) => { const side = (i, s) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [line[i][0] + s * apart / 2 * (b[1] - a[1]) / l, line[i][1] - s * apart / 2 * (b[0] - a[0]) / l] }; return [...line.map((_, i) => side(i, 1)), ...line.map((_, i) => side(line.length - 1 - i, -1))] }
export const mites = (ways, how = {}) => keeper('mites', stage => [mitesOn(stage, ways, how)], how.world)
// Every district says itself where its columns go (files, in the measures of the district).
export const mitesOf = world => { const high = (x, z) => world.tables.height.at(x, z), fine = list => list.flatMap((p, i) => { const q = list[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]) }), ways = world.places.flatMap(p => (p.files ?? []).map(line => lanes(fine(line.map(([u, v]) => p.place(u, v)))))); return ways.length ? mites(ways, { world, high }) : null }
// #endregion
