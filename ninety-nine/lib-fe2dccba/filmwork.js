import { bonesOf, figurePieces } from './figure.js'
import { bodyOf } from './body.js'
import { FACEPAINTS, visagePieces } from './visage.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, sub = (a, b) => a.map((v, i) => v - b[i])

const lidded = (b, v, a, open, o = [0, 0, 0]) => { const l = b.limb[4 * v + 3], p = [a[3 * v], a[3 * v + 1], a[3 * v + 2]]; if (l !== 21 && l !== 22) return p; const t = -(l === 21 ? lerp(-.122, .593, open) : lerp(-.122, -.349, open)), c = Math.cos(t), s = Math.sin(t), y = p[1] - o[1], z = p[2] - o[2]; return [p[0], o[1] + y * c - z * s, o[2] + z * c + y * s] }          // as VISAGE does it on the card
const REACH = { mouthline: .020, noseline: .0090, brows: .0085, hairline: .014, strands: .0044, nostrils: .0050, strokes: .0021, upper: .026, lower: .0022, pupil: .026, rings: .0006, ring: .0026 }
function penned({ name, dye, limb }, mesh) {
  const { along } = mesh, n = along.length, all = v => new Float32Array(n).fill(v), stroke = (what, kind = 2) => kind + 10 * REACH[what]; if (name === 'skin') return along.map(u => 16 * u < 3.15 ? 5 : 4); if (dye === 1) return all(name === 'hair' ? 1 : name === 'neck' ? 5 : 4);          // the head begins at the jaw. What is below it belongs to the neck, so nobody has a line around his throat
  if (name in REACH) return all(stroke(name)); if (name !== 'eye') return all(1); if (limb !== 23) return all(stroke(limb === 21 ? 'upper' : 'lower'))
  const part = partsOf(mesh), last = Math.max(...part); return Float32Array.from(part, k => stroke(k === 0 ? 'pupil' : k === last && k > 1 ? 'ring' : 'rings', 3))
}
function spread(P, index, N) {
  const at = v => [P[3 * v], P[3 * v + 1], P[3 * v + 2]], open = new Map(), out = new Map(); for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3], c = index[i + (k + 2) % 3], key = Math.min(a, b) * 1e6 + Math.max(a, b); open.set(key, open.has(key) ? null : [a, b, c]) }
  for (const e of open.values()) { if (!e) continue; const [a, b, c] = e.map(at), t = sub(b, a), l = Math.hypot(...t); if (l < 1e-7) continue; const m = a.map((v, k) => (v + b[k]) / 2 - c[k]), s = dot(m, t) / l ** 2, d = m.map((v, k) => v - s * t[k]), w = Math.hypot(...d); if (w < 1e-8) continue; for (const v of e.slice(0, 2)) out.set(v, (out.get(v) ?? [0, 0, 0]).map((q, k) => q + d[k] / w)) }
  for (const [v, d] of out) { const l = Math.hypot(...d); if (l > .1) N.set(d.map(q => q / l), 3 * v) }
}
export function headed(face, { open = () => face.open ?? 0 } = {}) {
  const made = new Map(), split = (b, pens) => FACEPAINTS.flatMap((paint, d) => [...new Set(pens)].map(pen => { const name = new Map(), index = []; for (let i = 0; i < b.index.length; i += 3) if (b.dye[b.index[i]] === d && pens[b.index[i]] === pen) for (let k = 0; k < 3; k++) { const v = b.index[i + k]; if (!name.has(v)) name.set(v, name.size); index.push(name.get(v)) } return { paint, pen, corners: [...name.keys()], index } })).filter(q => q.index.length)
  return Object.assign((body, fine, f = 0) => {
    const { at, look, up, size } = body.head, z = unit(look), x = unit(cross(up, z)), y = cross(z, x), k = fine > .4 ? 1 : 0, down = [-x[1], -y[1], -z[1]], key = `${k} ${face.hair === 'long' ? down.map(v => v.toFixed(1)) : ''}`; if (!made.has(key)) { const pieces = visagePieces({ ...face, fall: face.hair === 'long' ? down.map(v => +v.toFixed(1)) : null }, { skin: k, eyes: k, hair: k }), b = bodyOf(pieces, FACEPAINTS), pens = Float32Array.from(pieces.flatMap(p => [...penned(p, p.shape.mesh?.() ?? p.shape)])); spread(b.position, b.index.filter((_, i) => { const v = pens[b.index[i - i % 3]]; return v > 1.5 && v < 3.5 }), b.normal); made.set(key, { b, parts: split(b, pens) }) }
    const { b, parts } = made.get(key), s = size / .24, wide = open(f), to = (a, i, still) => { const q = lidded(b, i, a, wide, still ? undefined : [...b.limb.subarray(4 * i, 4 * i + 3)]); return [0, 1, 2].map(c => q[0] * x[c] + q[1] * y[c] + q[2] * z[c]) }; return parts.map(({ paint, pen, corners, index }) => { const n = corners.length, position = new Float32Array(3 * n), normal = new Float32Array(3 * n), along = new Float32Array(n), across = new Float32Array(n); corners.forEach((v, i) => { position.set(to(b.position, v).map((q, c) => at[c] + s * q), 3 * i); normal.set(to(b.normal, v, true), 3 * i); along[i] = b.raw[2 * v]; across[i] = b.raw[2 * v + 1] }); return { paint, pen, shape: { position, normal, along, across, index } } })
  }, { told: frames => ({ face, open: Array.from({ length: frames }, (_, f) => open(f)) }) })
}
export const ahead = (head, plus = [], also = null) => Object.assign((b, fine, f = 0) => [...head({ ...b, head: { ...b.head, look: [0, 0, 1], up: [0, 1, 0] } }, fine, f), ...plus, ...also?.(f, fine) ?? []], { told: (frames, forms) => ({ ...head.told(frames), ahead: true, plus, ...also && { extra: forms.map(fine => Array.from({ length: frames }, (_, f) => also(f, fine))) } }) })

export function partsOf({ along, index }) {
  const root = Uint32Array.from({ length: along.length }, (_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }; for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) { const a = find(index[i]), b = find(index[i + k]); root[Math.max(a, b)] = Math.min(a, b) }
  const names = new Map(); return Uint16Array.from(root, (_, i) => { const r = find(i); if (!names.has(r)) names.set(r, names.size); return names.get(r) })
}
const NAILS = 2 + 10 * .0013, skinned = (p, neck) => { if (p.name === 'line') return NAILS; if (p.name !== 'skin') return 1; const mesh = p.shape.mesh?.() ?? p.shape, part = partsOf(mesh), P = mesh.position; let x = 0, y = 0, n = 0; part.forEach((k, i) => { if (!k) { x += P[3 * i]; y += P[3 * i + 1]; n++ } }); const first = neck && Math.abs(x / n - neck[0]) < .06 && y / n > neck[1] - .06 ? 1 : 0; return (_x, _y, _z, i) => part[i] < first ? 5 : (part[i] - first) % 2 ? 4 : 5 }
const flatly = p => JSON.stringify(p), folded = ([x, y, z]) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; return Math.round((x * .5 + .5) * 4095) * 4096 + Math.round((y * .5 + .5) * 4095) }
export function shoot(make, { frames, forms, more = null }) {
  return forms.map((fine, q) => {
    let first = null, names = null, table = null
    for (let f = 0; f < frames; f++) {
      const [m, pose] = make(f / frames, f, fine, q), neck = first ? null : bonesOf(m, pose).neck?.[0], { pieces, paints, body: b } = figurePieces({ plain: true, steady: true, ...m, fine }, pose); for (const { paint, ...p } of more?.(b, fine, f, q) ?? []) { const want = flatly(paint); let k = paints.findIndex(q => flatly(q) === want); if (k < 0) k = paints.push(paint) - 1; pieces.push({ ...p, dye: k }) }
      const body = bodyOf(pieces.map(p => ({ ...p, limb: p.pen ?? (first ? 1 : skinned(p, neck)) })), paints, !!first), { position: P, normal: N } = body, n = P.length / 3; if (!first) { first = Object.assign(body, { corners: n }); names = pieces.map(p => [p.name ?? '', (p.shape.mesh?.() ?? p.shape).along.length]); table = new Float32Array(4 * n * frames) }
      if (n !== first.corners) throw new Error(`pose ${f} of a film has ${n} corners, and the first one has ${first.corners}`); for (let i = 0, o = 4 * n * f; i < n; i++, o += 4) { table[o] = P[3 * i]; table[o + 1] = P[3 * i + 1]; table[o + 2] = P[3 * i + 2]; table[o + 3] = folded([N[3 * i], N[3 * i + 1], N[3 * i + 2]]) }
    }
    return { body: first, names, table }
  })
}

const textOf = f => { const [, head, says] = String(f).match(/^\(?([^=]*?)\)?\s*=>\s*([^{\s][^]*)$/) ?? []; if (!says || says.includes('`')) return null; const given = new Set(head.match(/[A-Za-z_$][\w$]*/g)); return (says.replace(/'[^']*'|"[^"]*"/g, '0').replace(/\b\d[\w.]*|\.[A-Za-z_$][\w$]*/g, ' ').match(/[A-Za-z_$][\w$]*/g) ?? []).every(w => given.has(w) || w === 'Math') ? String(f) : null }
const NO = Symbol('no'), sent = v => { if (typeof v === 'function') { const text = textOf(v); if (!text) throw NO; return { lambda_: text } } if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) return v; if (Array.isArray(v)) return v.map(sent); if (Object.getPrototypeOf(v) !== Object.prototype) throw NO; return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, sent(q)])) }
const heard = v => !v || typeof v !== 'object' || ArrayBuffer.isView(v) ? v : Array.isArray(v) ? v.map(heard) : 'lambda_' in v ? new Function(`return (${v.lambda_})`)() : Object.fromEntries(Object.entries(v).map(([k, q]) => [k, heard(q)]))
export function toldOf(make, { frames, forms, more = null }) {
  if (more && !more.told) return null
  try { return { frames, forms, poses: sent(forms.map((fine, q) => Array.from({ length: frames }, (_, f) => make(f / frames, f, fine, q)))), more: more && sent(more.told(frames, forms)) } } catch (e) { if (e === NO) return null; throw e }
}
export function shot({ frames, forms, poses, more }) {
  const all = heard(poses), { face, open, ahead: straight, plus, second, extra } = heard(more) ?? {}, own = face && headed(face, { open: f => open[f] }), head = own && (straight ? ahead(own, plus) : own)
  return shoot((u, f, fine, q) => all[q][f], { frames, forms, more: more && ((b, fine, f, q) => [...second ? besides(second[0], second[1][q][f], fine) : [], ...head?.(b, fine, f) ?? [], ...extra?.[q][f] ?? []]) })
}
export const besides = (name, [m, pose], fine) => { const { pieces, paints } = figurePieces({ plain: true, steady: true, ...m, fine }, pose); return pieces.map(({ dye, name: own, ...p }) => ({ ...p, name: name + own, paint: paints[dye] })) }
export const listsOf = made => made.flatMap(({ body: b, table }) => { b.index = b.corners < 65535 ? Uint16Array.from(b.index) : Uint32Array.from(b.index); return [table, b.index, ...['position', 'normal', 'raw', 'pace', 'limb', 'dye'].map(k => b[k])].map(a => a.buffer) })
