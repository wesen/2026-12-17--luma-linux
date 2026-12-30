// Run a scene without drawing it: the same steps as Stage.tick, so that every copy has its frame at any moment.
// const w = play(code); w.run(5); w.graph.find('foot')[0].matrix
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { partAndPlace } from '../site/lib/judge.js'
R.mover.pace = 3          // a search in a scene (chapter 13) gets three tries in every picture, whatever the clock says
export { R }
export const source = name => fs.readFileSync(`src/demos/${name}.js`, 'utf8')
const MOVES = { turn: 1, tilt: 1, roll: 1, lift: 1, push: 1, size: 1, follow: 1 }, AWAY = { at: { x: 99, y: 0, z: 99 }, on: false }
const relative = (a, b) => { const l = [0, 4, 8].map(k => a[k] ** 2 + a[k + 1] ** 2 + a[k + 2] ** 2 || 1), d = [b[12] - a[12], b[13] - a[13], b[14] - a[14]], m = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const v = c < 3 ? [b[4 * c], b[4 * c + 1], b[4 * c + 2]] : d; m[4 * c + r] = (a[4 * r] * v[0] + a[4 * r + 1] * v[1] + a[4 * r + 2] * v[2]) / l[r] } m[15] = 1; return m }
const above = (node, set) => { for (let a = node.up; a; a = a.up) if (set.has(a)) return true; return false }

export function puppet(part, where, values = {}) {
  const s = where.state, graph = R.compile(part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, values })
  const session = new R.Session(graph, { height: R.reader(s.ground ?? s.base ?? 0), water: s.water ?? -Infinity })
  const w = { graph, session, where, t: 0, pointer: AWAY, moving: [], acting: [] }
  const list = () => { w.moving = []; w.acting = []; graph.each(n => { if (n.live.length) w.moving.push(n); if (n.part.acts.length || n.part.keeps.length) w.acting.push(n) }) }
  session.onChange = list; list()
  w.tick = dt => {
    w.t += dt; session.tick(dt, w.pointer)
    const moved = new Set(w.acting)
    for (const node of w.moving) {
      const c = node.context; c.t = w.t; c.since = w.t - (node.start ??= w.t); if (node.self) c.self = node.self; c.player = w.pointer; c.near = (name, within) => session.near({ at: { x: node.matrix[12], y: node.matrix[13], z: node.matrix[14] } }, name, within)
      for (const name of node.live) { c.setting = name; (name in MOVES ? node.move : node.paint)[name] = R.resolve(node.part.set[name], c) }
      moved.add(node)
    }
    const refresh = (node, from) => {
      if (from) node.from = from(node)
      const before = node.matrix
      node.matrix = graph.settle(node)
      for (const line of node.lines) for (const kid of line.kids) { if (!kid.pose) kid.local ??= relative(before, kid.from); refresh(kid, k => R.multiply(node.matrix, k.pose ? k.pose() : k.local)) }
      moved.delete(node)
    }
    for (const node of [...w.acting, ...w.moving]) if (moved.has(node) && !above(node, moved)) refresh(node)
  }
  w.run = (seconds, each = () => {}, step = 1 / 30) => { for (let k = 0; k < Math.round(seconds / step); k++) { w.tick(step); each(w.t) } return w }
  return w
}
export function play(code, values) {
  let shown
  new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (thing, where) => { shown = partAndPlace(thing, where) })
  return puppet(shown.part, shown.where, values)
}
