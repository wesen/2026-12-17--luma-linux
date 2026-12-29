import { aloft, compile, kindOf, part, point, stateOf } from './core.js'
import { keeper } from './tenants.js'
import { TAU } from './earth.js'
import { FAN, fanAt } from './colossi.js'

const known = new WeakMap(), one = aloft([[0, 0, 0]])
export function lampsIn(thing) {
  if (kindOf(thing) !== 'part') return []; const key = stateOf(thing); if (known.has(key)) return known.get(key); const out = []; known.set(key, out)
  compile(part('here').emit(thing, one), { seed: 1 }).each(node => {
    if (!node.shape) return; const made = node.shape.label === 'cast' && stateOf(node.shape).made; if (made) { for (const [x, y, z, glow, tint] of lampsIn(made)) out.push([...point(node.matrix, [x, y, z]), glow, tint]); return }
    if (node.name !== 'lamp' && node.alias !== 'lamp' && node.part?.name !== 'lamp') return; const glow = typeof node.paint.glow === 'number' ? node.paint.glow : .8; if (glow < .05) return; const P = node.shape.mesh().position; let y = 0; for (let i = 1; i < P.length; i += 3) y += P[i]; out.push([...point(node.matrix, [0, y / (P.length / 3), 0]), Math.min(1, glow), typeof node.paint.tint === 'string' ? node.paint.tint.split('@')[0] : 'sun'])
  }); return out
}
const floors = new WeakMap()
export function standingLamps(world) {
  if (floors.has(world)) return floors.get(world); const out = [], { height } = world.tables, { water } = world.options
  for (const p of world.places) for (const [, who, , , spots, { aged = null } = {}] of p.stands ?? []) {
    if (aged || !who) continue; const forms = [who].flat(), lamps = forms.map(lampsIn); if (!lamps.some(l => l.length)) continue; const facing = Math.atan2(...p.out), free = typeof spots === 'function'
    const all = free ? spots(p, world).map(([x, y, z, a, k = 1]) => [x, y - water, z, a, k]) : spots.map(([u, v, turn, k = 1]) => { const [x, z] = p.place(u, v); return [x, height.at(x, z), z, facing + (turn === 'way' ? 0 : turn) / 360 * TAU, k] })
    all.forEach(([x, y, z, a, k], i) => { const s = Math.sin(a), c = Math.cos(a); for (const [lx, ly, lz, glow, tint] of lamps[free ? i % forms.length : 0]) out.push([x + k * (lx * c + lz * s), y + k * ly, z + k * (lz * c - lx * s), glow, tint, p.key]) })
  } floors.set(world, out); return out
}
const NEAR = 64
export const lamplight = world => { const all = standingLamps(world), wheels = wheelsOf(world); return keeper('lamplight', () => [{ t: { tend() {} }, tend(_, { lights, eye, t }) { for (const [x, y, z, glow, tint] of [...all, ...wheels.flatMap(w => patchesOf(w, t))]) { const d = Math.hypot(x - eye[0], z - eye[2]); if (d < NEAR) lights.push([x, y, z, glow * Math.min(1, (NEAR - d) / 12), tint]) } return { on: false } } }], world) }
const wheelsOf = world => world.wonders.filter(w => w.key === 'falls').map(w => ({ at: w.at, y: Math.max(0, world.tables.height.at(...w.at)), turn: w.turn / 360 * TAU }))
export function patchesOf({ at: [X, Z], y, turn }, t, { half = 12.5, ahead = 8 } = {}) {
  const out = [], c = Math.cos(turn), s = Math.sin(turn)
  for (let k = 0; k < 6; k++) {
    const a = (fanAt(t) + 60 * k + 30) / 360 * TAU, dx = -Math.sin(a), dy = Math.cos(a), on = Math.min(1, (.45 - dy) / .3); if (on <= 0) continue
    const far = Math.min(half / Math.max(.01, Math.abs(dx)), dy < 0 ? (FAN.y - 1.3) / -dy : 99), x = dx * far, z = ahead * (dy < -.8 ? 1.2 : 1); out.push([X + x * c + z * s, y + FAN.y + dy * far, Z + z * c - x * s, .9 * on, 'sun'])
  } return out
}
