// What does something hang on? A question about a whole world, such as "is there a lamp?", cannot be asked at one place, as World.why does it. But a page can be worked out again with another value of a param, and then one sees whether the answer is another one.
// hangsOn(world, question) does this for every param, away from the value that it has, until the answer changes, and then it looks for the exact point between the last two tries. What does not hang on the param is not made again.
import { asks } from './core.js'

// #region hangsOn
export const hangsOn = asks('hangsOn', { of: null, steps: 12, exact: 6 }, (world, question, { of, steps, exact }) => [...hangsOnSteps(world, question, { of, steps, exact })].at(-1))
// The same in small steps, for a page that wants to go on in between. Each step gives what is known so far.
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
// #endregion
