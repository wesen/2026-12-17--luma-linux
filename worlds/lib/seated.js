// An island, seen from its shell. A plan (layout.js) lies on a map, somewhere on it stands a shell, and its ledge begins somewhere. On the large island the shell is the middle of all coordinates, and its ledge begins in the northwest.
// So the whole map is turned and moved until both are the same. Nothing else changes: what lies side by side still lies side by side, and the wind blows over the same regions as before. No drawing.
import { layout, USUAL_SHELL } from './layout.js'
import { TAU } from './earth.js'

export const BEGINS = 215          // the direction in which the ledge begins (whorl.js): 0 is south, 90 east, 180 north, 270 west
const AFTER = 34                   // it begins so many degrees behind the direction from which one comes
const directionOf = ([x, z]) => (Math.atan2(x, z) / TAU * 360 + 360) % 360, between = (a, b) => ((b - a) % 360 + 540) % 360 - 180

// #region family
// The islands on which one can walk: those of layout(), number for number. Only what somebody has changed has to be brought back. The gorge and the hollow have been built into the land of number 1, so as soon as its wind or its shape is another one, it does without them. And there is one shell that has been built (layout.js).
// plan: a layout that somebody has written, with regions, rules and a shape of his own. shape and wind are laid over it.
const ONLY = ['hollow', 'throat']
export function family({ plan = null, shape = null, wind = null } = {}) {
  let g = plan ?? layout(); const out = ONLY.filter(name => g.regions.includes(name)); if (out.length) g = g.without(...out); g = g.heart(USUAL_SHELL); if (shape) g = g.shape(shape); if (typeof wind === 'number') g = g.wind(wind); return g
}
// #endregion

// #region seated
// seated(plan) gives everything of a plan in the coordinates of the island: places, necks, isles, wonders, spring, start, wind, and the functions edge, region, nearest, part, close, fed and high.
// sheet: the same square on the map of the plan, [x, z] from the shell, for whoever draws the island as its plan lies (sheetOf in drawnmap.js).
// loop: the regions in the order in which one comes by, such that behind the shell one goes on to that side to which its ledge winds. at and reach: the square that holds all of its land. turn: by how many degrees the map has been turned. toMap and fromMap lead from one to the other.
export function seated(plan) {
  const [sx, sz] = plan.shell.at, of = key => plan.places.find(p => p.key === key), side = key => directionOf([of(key).at[0] - sx, of(key).at[1] - sz]); let { loop } = plan, back = false
  const ends = list => { const i = list.indexOf('whorl'), n = list.length; return [list[(i + n - 1) % n], list[(i + 1) % n]] }
  { const [a, b] = ends(loop); if (between(side(a), side(b)) < 0) { loop = [loop[0], ...loop.slice(1).reverse()]; back = true } }
  const [before, after] = ends(loop), turn = BEGINS - (side(before) + AFTER), c = Math.cos(turn / 360 * TAU), s = Math.sin(turn / 360 * TAU)
  const turned = ([x, z]) => [x * c + z * s, z * c - x * s], fromMap = ([x, z]) => turned([x - sx, z - sz]), toMap = ([x, z]) => [sx + x * c - z * s, sz + z * c + x * s], asked = f => (x, z) => f(sx + x * c - z * s, sz + z * c + x * s)
  // The square that holds all land. Its middle lies on even numbers, so that all tables have corners in common.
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
// #endregion
