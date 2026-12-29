import { asks } from './core.js'

export const hangsOn = asks('hangsOn', { of: null, steps: 12, exact: 6 }, (world, question, { of, steps, exact }) => [...hangsOnSteps(world, question, { of, steps, exact })].at(-1))
export function* hangsOnSteps(world, question, { of = null, steps = 12, exact = 6 } = {}) {
  const now = question(world), out = [], params = Object.values(world.lines).filter(l => l.kind === 'param' && (of ? of.includes(l.name) : true) && typeof world.get(l.name) === 'number' && l.how.min !== null && l.how.max !== null)
  for (const { name, how: { min, max } } of params) {
    const is = world.get(name), found = { param: name, is, below: null, above: null }; out.push(found)
    for (const [side, end] of [['below', min], ['above', max]]) {
      const other = v => question(world.change({ [name]: v })) !== now; let last = is, hit = null
      for (let k = 1; k <= steps && hit === null; k++) { const v = is + (end - is) * k / steps; if (v === is) break; if (other(v)) hit = v; else last = v; yield out }
      if (hit === null) continue; for (let k = 0; k < exact; k++) { const m = (last + hit) / 2; if (other(m)) hit = m; else last = m; yield out } found[side] = hit
    }
  }
  yield out
}
