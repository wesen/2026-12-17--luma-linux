// A crowd without a card. A throng (throng.js) has nothing but a text for the card that says where every corner of everybody is. Here this text is read by shrink.js, written down again as JavaScript, and asked for each corner.
//   baked({ name, motion, bodies, many, … })   an ordinary part, which test/peek.mjs and tour pictures in Node can draw
//   corners(throng, 3)                          the corners of some members of a throng that lives in a (made up) stage, for checks: is everything a number, and is everybody where he should be?
// It is a thousand times slower than a card, so 13 people of a thousand triangles take a second. But one sees a crowd without waiting for a browser, and a mistake in it has a name.
import * as S from '../site/lib/shrink.js'
import * as T from '../site/lib/throng.js'
import * as R from '../site/lib/reverie.js'
import { Sheet, shape } from '../site/lib/shapes.js'

const FIELDS = ['at', 'x', 'y', 'z', 'size', 'glow', 'show', 'beat', 'pose', 'fresh'], ROWS = ['rowA', 'rowB', 'rowC', 'rowD'], TABLES = /float land\(vec2 p\)\{[\s\S]*?\n  return mix[^\n]*\n/

// #region machine
// The program of a motion as a machine with levers: V holds all uniforms and all numbers of one member and one corner, and ask() gives [x, y, z, is he there].
const machines = new Map()
export function machineOf(motion, lane, ground, set) {
  const key = motion + lane + ground; if (!machines.has(key)) {
    let text = T.programOf(motion, lane); text = text.slice(text.indexOf('in vec3 position_')); text = text.slice(0, text.indexOf('void main()')).replace(/#ifndef WORN\n#define WORN\(d\) d\n#endif\n/, '').replace(/^#define WORN.*$/gm, '')
    text = text.replace(/\bin (vec\d|float) /g, 'uniform $1 ').replace(/uniform highp sampler2D/g, 'uniform sampler2D').replace(TABLES, own => ground === null ? own : `float land(vec2 p){${ground}}\n`)
    if (lane) text = text.replace(/vec4 luck;const vec4 rowA/, 'uniform float member_;vec4 luck;const vec4 rowA')
    text += `\nlayout(location=0) out highp vec4 o;\nvoid main(){${lane ? 'luck=lucky(member_);' : ''}Body b=live();if(b.show<=0.){o=vec4(0.);return;}vec3 p=position_,n=normal_;if(limb_.w>.5)bend(p,n,limb_.xyz,limb_.w,b);vec3 w=b.at+b.size*(b.x*p.x+b.y*p.y+b.z*p.z);o=vec4(w,1.);}`
    // shrink.js does not know how a struct is made in one go, so its fields are set one by one.
    for (let i; (i = text.indexOf('Body b=Body(')) >= 0;) { let j = i + 12, deep = 0, from = j; const args = []; for (;; j++) { const c = text[j]; if (c === '(') deep++; else if (c === ')') { if (!deep) { args.push(text.slice(from, j)); break } deep-- } else if (c === ',' && !deep) { args.push(text.slice(from, j)); from = j + 1 } } text = text.slice(0, i) + 'Body b;' + FIELDS.map((f, k) => `b.${f}=${args[k]};`).join('').slice(0, -1) + text.slice(j + 1) }
    machines.set(key, S.inScript(S.treeOf(text)))
  }
  const V = { time: 0, perPixel: .002, region_of: 0, many_: 1, fine_: 1, gone_: 1e6, hour_: 12, first_: 0, skip_: 1, eye: [0, 2, 9], guest_: [1e6, 0, 1e6], lit_: [1, 1, 1], dyes: [], hows: [], heights: null, sheet: [0, 0, 1, 0], ways_: null, dye_: 0, raw_: [0, 0], pace_: [1, 1], member_: 0, ...Object.fromEntries(['luck', ...ROWS].map(n => [n, [0, 0, 0, 0]])), position_: [0, 0, 0], normal_: [0, 1, 0], limb_: [0, 0, 0, 0], ...set }
  const run = machines.get(key), made = lane ? null : run(V); return { V, ask: () => (made ?? run(V)).draw(0, 0) }          // in a lane, the number of the member is one of the uniforms, and those are read when the machine is made
}
const put = (to, from, i, n) => { for (let k = 0; k < n; k++) to[k] = from[n * i + k] }
function cornersOf(m, body) { const { V, ask } = m, out = []; for (let v = 0; v < body.position.length / 3; v++) { put(V.position_, body.position, v, 3); put(V.normal_, body.normal, v, 3); put(V.limb_, body.limb, v, 4); out.push(ask()) } return out }
// #endregion

// #region corners
const plain = v => v?.isVector2 ? [v.x, v.y] : v?.isVector3 ? [v.x, v.y, v.z] : v?.isVector4 ? [v.x, v.y, v.z, v.w] : v?.image ? { wide: v.image.width, data: v.image.data } : Array.isArray(v) ? v.map(plain) : v
// many: how many members of each body that is drawn now. The answer has a list of corners for each of them.
export function corners(t, many = 3, { ground = 'return 1.;', time = 0, eye = [0, 2, 9] } = {}) {
  const set = { ...Object.fromEntries(Object.entries(t.U).map(([k, u]) => [k, plain(u.value)]).filter(([, v]) => v !== null && v !== undefined)), time, eye, many_: t.many }, out = []
  t.bodies.forEach((body, k) => {
    const there = t.sizes[k], some = [...new Set([0, there >> 1, there - 1])].slice(0, Math.min(many, there)); for (const n of some) {
      const i = t.lane ? (t.first[k].value + n * t.skip[k].value) % t.many : n, m = machineOf(t.motion, !!t.lane, ground, { ...set, member_: i }); if (t.lists) for (const [name, a] of t.lists[k]) put(m.V[name], a.array, n, 4); else if (t.luck) put(m.V.luck, t.luck, n, 4); out.push(cornersOf(m, body))
    }
  }); return out
}
// #endregion

// #region baked
// ground: the text of `float land(vec2 p)`, for example 'return .5;'. set: uniforms by name. luck and rows: lists of four numbers for each member. form(i): which body he wears, or -1. ways: the table for way(k, u).
export function baked({ name = 'crowd', motion, bodies, many, lane = false, ground = 'return 0.;', set = {}, luck = null, rows = [], form = () => 0, ways = null }) {
  const worn = /#define WORN\(d\) (.*)/.exec(motion)?.[1], sheets = new Map(), full = { ...set, many_: many, ...ways && { ways_: { wide: ways[0].length, data: ways.flat(2) } } }, one = lane ? null : machineOf(motion, false, ground, full)
  const wear = (d, V) => worn ? new Function('d', 'floor', 'fract', 'step', 'rowD', 'luck', `return ${worn.replace(/\b(rowD|luck)\.([xyzw])/g, (_, r, k) => `${r}[${'xyzw'.indexOf(k)}]`)}`)(d, Math.floor, v => v - Math.floor(v), (a, b) => b < a ? 0 : 1, V.rowD, V.luck) : d
  for (let i = 0; i < many; i++) {
    const f = form(i); if (f < 0) continue; const b = bodies[Math.min(f, bodies.length - 1)], m = one ?? machineOf(motion, true, ground, { ...full, member_: i }), { V } = m; if (luck) put(V.luck, luck, i, 4); rows.forEach((r, k) => put(V[ROWS[k]], r, i, 4)); const at = cornersOf(m, b)
    const bad = at.findIndex(o => !o.every(Number.isFinite)); if (bad >= 0) throw new Error(`${name}: corner ${bad} of number ${i} (limb ${b.limb[4 * bad + 3]}) is at ${at[bad]}`); if (!at.some(o => o[3] > 0)) continue; const map = new Map()
    for (let t = 0; t < b.index.length; t += 3) {
      const q = [b.index[t], b.index[t + 1], b.index[t + 2]]; if (!q.every(v => at[v][3] > 0)) continue; const [p, r, s] = q.map(v => at[v]), area = Math.hypot(...[1, 2, 0].map((a, k) => { const c = (a + 1) % 3; return (r[a] - p[a]) * (s[c] - p[c]) - (r[c] - p[c]) * (s[a] - p[a]) })); if (area < 1e-9) continue; const d = Math.round(wear(b.dye[q[0]], V)); if (!sheets.has(d)) sheets.set(d, new Sheet()); const sheet = sheets.get(d)
      sheet.index.push(...q.map(v => { const k = d + ':' + v; if (!map.has(k)) map.set(k, sheet.vertex(at[v], b.raw[2 * v], b.raw[2 * v + 1])); return map.get(k) }))
    }
  }
  let all = R.part(name); for (const [d, sheet] of sheets) { const p = bodies[0].paints[d], g = typeof p.glow === 'number' ? p.glow : p.glow[0] + Math.abs(p.glow[1]); let q = R.part(name + d).shape(shape(`baked ${name} ${d} ${made++}`, () => sheet)).tint(p.tint); for (const k of ['shade', 'fade', 'tone']) if (p[k]) q = q[k](p[k]); if (p.marks && p.marks !== 'plain') q = q.marks(p.marks); if (g) q = q.glow(Math.min(1, g)); all = all.emit(q) } return all
}
let made = 0
// #endregion
