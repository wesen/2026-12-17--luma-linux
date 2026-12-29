import { layout, USUAL_SHELL } from './layout.js'
import { TAU } from './earth.js'

export const BEGINS = 215          // the direction in which the ledge begins (whorl.js): 0 is south, 90 east, 180 north, 270 west
const AFTER = 34                   // it begins so many degrees behind the direction from which one comes
const directionOf = ([x, z]) => (Math.atan2(x, z) / TAU * 360 + 360) % 360, between = (a, b) => ((b - a) % 360 + 540) % 360 - 180

const ONLY = ['throat']
export function family({ plan = null, shape = null, wind = null } = {}) {
  let g = plan ?? layout(); const out = ONLY.filter(name => g.regions.includes(name)); if (out.length) g = g.without(...out); g = g.heart(USUAL_SHELL); if (shape) g = g.shape(shape); if (typeof wind === 'number') g = g.wind(wind); return g
}

export function seated(plan) {
  const [sx, sz] = plan.shell.at, of = key => plan.places.find(p => p.key === key), side = key => directionOf([of(key).at[0] - sx, of(key).at[1] - sz]); let { loop } = plan, back = false
  const ends = list => { const i = list.indexOf('whorl'), n = list.length; return [list[(i + n - 1) % n], list[(i + 1) % n]] }
  { const [a, b] = ends(loop); if (between(side(a), side(b)) < 0) { loop = [loop[0], ...loop.slice(1).reverse()]; back = true } }
  const [before, after] = ends(loop), turn = BEGINS - (side(before) + AFTER), c = Math.cos(turn / 360 * TAU), s = Math.sin(turn / 360 * TAU)
  const turned = ([x, z]) => [x * c + z * s, z * c - x * s], fromMap = ([x, z]) => turned([x - sx, z - sz]), toMap = ([x, z]) => [sx + x * c - z * s, sz + z * c + x * s], asked = f => (x, z) => f(sx + x * c - z * s, sz + z * c + x * s)
  const box = () => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; return { put: ([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }, square: () => ({ at: [x0 + x1, z0 + z1].map(v => 2 * Math.round(v / 4)), reach: Math.max(plan.places.some(p => p.record) ? 120 : 200, 4 * Math.ceil((Math.max(x1 - x0, z1 - z0) / 2 + 12) / 4)) }) } }
  const own = box(), flat = box(); for (let x = -210; x <= 210; x += 5) for (let z = -210; z <= 210; z += 5) if (plan.edge(x, z) > -6) { own.put(fromMap([x, z])); flat.put([x - sx, z - sz]) }
  const { at: middle, reach } = own.square()
  const heart = p => p.kind === 'heart' ? { size: 1, radius: 50 } : {}
  return {
    kind: 'seated', plan, seed: plan.seed, shape: plan.shape, style: plan.style, says: plan.says, wind: turned(plan.wind), turn, at: middle, reach, sheet: flat.square(), loop, before, after, toMap, fromMap,
    shell: { ...plan.shell, at: [0, 0], hand: 1, from: BEGINS },
    places: plan.places.map(p => ({ ...p, at: fromMap(p.at), out: turned(p.out), flow: back ? -p.flow : p.flow, ...heart(p) })),
    necks: plan.necks.map(e => ({ ...e, line: e.line.map(fromMap) })), isles: plan.isles.map(q => ({ ...q, at: fromMap(q.at), long: q.long && turned(q.long) })),
    wonders: plan.wonders.map(w => ({ ...w, at: fromMap(w.at), turn: w.turn + turn })), spring: plan.spring && { ...plan.spring, line: plan.spring.line.map(fromMap) }, start: { ...plan.start, at: fromMap(plan.start.at), turn: plan.start.turn + turn },
    edge: asked(plan.edge), region: asked(plan.region), nearest: asked(plan.nearest), part: asked(plan.part), close: asked(plan.close), fed: asked(plan.fed), high: asked(plan.high),
  }
}
