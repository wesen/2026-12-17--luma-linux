import { DARK } from './dark.js'
import { watches } from './rows.js'
import { helps, looks, shows, visitor, writes } from './wake.js'

const RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const inWorld = (c, [x, y, z]) => { const s = Math.sin((c.turn ?? 0) * RAD), k = Math.cos((c.turn ?? 0) * RAD), [X, Z] = c.at ?? [0, 0]; return [X + x * k + z * s, (c.base ?? 0) + y, Z + z * k - x * s] }
export const fromWorld = (c, [x, y, z]) => { const s = Math.sin((c.turn ?? 0) * RAD), k = Math.cos((c.turn ?? 0) * RAD), dx = x - (c.at?.[0] ?? 0), dz = z - (c.at?.[1] ?? 0); return [dx * k - dz * s, y - (c.base ?? 0), dx * s + dz * k] }
export const darkOf = c => c.dark?.() ?? DARK
export const litAt = (c, p) => darkOf(c).lit?.(...inWorld(c, p)) ?? 0, lampOn = c => !!darkOf(c).lamp?.on, calm = c => darkOf(c).calm ?? 0
export const listens = c => { const { rung: r, now = 0 } = darkOf(c); return r && now >= r.t && now - r.t < r.long && Math.hypot(r.at[0] - (c.at?.[0] ?? 0), r.at[2] - (c.at?.[1] ?? 0)) < 45 ? r : null }, sleeps = c => { const { hush: h, now = 0 } = darkOf(c); return !!h && now >= h.t && now - h.t < h.long }
const luck = c => { const [x, z] = c.at ?? [0, 0], s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return .02 + .1 * (s - Math.floor(s)) }
export const wake = (c, p) => { const d = darkOf(c), w = inWorld(c, p), was = c.woke ??= new Map(), key = p.join(); if (listens(c) && was.has(key)) return was.get(key); const v = d.night !== undefined && d.night < luck(c) || sleeps(c) || d.bound?.some(([x, y, z, r = 1.5]) => Math.hypot(w[0] - x, w[1] - y, w[2] - z) < r + 1) ? 0 : 1 - hold(4 * (d.lit?.(...w) ?? 0)) - (d.flare > .5 ? 1 : 0); was.set(key, v); return v }
export const ease = (self, name, goal, dt, up = .6, down = up) => { const v = self[name] ?? goal; return self[name] = goal > v ? Math.min(goal, v + dt / up) : Math.max(goal, v - dt / down) }
export const smooth = v => { const t = hold(v); return t * t * (3 - 2 * t) }
const guestOf = c => { const d = darkOf(c), rung = listens(c); if (rung) return { x: rung.at[0], y: rung.at[1], z: rung.at[2], look: visitor().look }; if (d.seen) { const { at: [x, y, z], look } = visitor(); return { x, y, z, look } } const l = d.lamp; return l?.at ? { x: l.at[0], y: l.at[1] + .4, z: l.at[2], look: l.to ?? [0, 0, -1] } : null }
export const guestIn = (c, within = 30) => { const g = guestOf(c); if (!g || !Number.isFinite(g.x)) return null; const [x, y, z] = fromWorld(c, [g.x, g.y, g.z]), far = Math.hypot(x, z); if (far > within) return null; const s = Math.sin((c.turn ?? 0) * RAD), k = Math.cos((c.turn ?? 0) * RAD), [a, b, d] = g.look ?? [0, 0, -1]; return { x, y, z, far, look: [a * k - d * s, b, a * s + d * k] } }
export const looksAt = (c, p, wide = 52, within = 60) => { if (listens(c)) return true; const g = guestOf(c); return g && Number.isFinite(g.x) ? watches(g, inWorld(c, p), { wide, within }) : false }
export const sounds = (c, word, p, loud = .5) => writes(darkOf(c), word, inWorld(c, p), { loud }), cut = (c, key, p, r = .3, shape = 'circle') => shows(darkOf(c), key, inWorld(c, p), { r, shape }), eyes = (c, many = 1) => looks(darkOf(c), many), kind = (c, much = .5) => helps(darkOf(c), much)
export const begins = (self, name, yes) => { const was = self[`was ${name}`]; self[`was ${name}`] = !!yes; return !!yes && was === false }
export const stateIn = (q, name, or = 0) => { let n = q.up ?? q; for (let i = 0; n && i < 8; i++, n = n.up) { const v = n.self?.[name] ?? n[name]; if (v !== undefined) return v } return or }
