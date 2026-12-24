// Poses: how much every joint is bent, at every moment.
// A pose is a value, like a field. A field gives a number for every position, and a pose gives a bend for every joint and
// every time. So poses can be added, scaled and mixed, and none of this moves anything until somebody asks.
import { api, fail, kindOf, stateOf, resolve, mix } from './core.js'

const DEGREE = Math.PI / 180

// What a pose may be made from: a lambda, a list with one entry for each joint, one number for all joints, or another pose.
// The result is always a function that takes a joint and gives two numbers of degrees: forwards, and sideways, which is towards x.
export function bendOf(given) {
  const kind = kindOf(given)
  if (kind === 'pose') return stateOf(given).bend
  if (kind === 'live') return bendOf(stateOf(given).lambda)
  if (kind === 'number') return () => [given, 0]
  if (kind === 'param') return c => two(given, c)
  if (kind === 'list') return c => two(given[c.level] ?? 0, c)
  if (kind === 'function') return c => two(given(c), c)
  fail('E220', `a pose is made from a lambda, a list or a number, not from a ${kind}`, 'For example pose([30, -45, 10]), or pose(({ i, t }) => 8 * Math.sin(t - 0.5 * i)).')
}
// The numbers may come from sliders.
const read = (v, c) => typeof v === 'number' ? v : resolve(v, c)
const two = (v, c) => {
  const pair = Array.isArray(v) ? [read(v[0], c), read(v[1] ?? 0, c)] : [read(v, c), 0]
  if (!Number.isFinite(pair[0]) || !Number.isFinite(pair[1])) fail('E221', `a pose gives ${Array.isArray(v) ? `[${v}]` : v} for joint ${c.level}`, 'It has to be a number of degrees, or two of them: [forwards, sideways].')
  return pair
}
// Ask the same joint at another time.
const at = (c, t, bend) => { const now = c.t; c.t = t; const v = bend(c); c.t = now; return v }

// #region pose
export const pose = api('pose', {
  start: given => ({ bend: bendOf(given) }),
  methods: {
    plus: (s, other) => { const more = bendOf(other); return { bend: c => { const a = s.bend(c), b = more(c); return [a[0] + b[0], a[1] + b[1]] } } },
    times: (s, k) => ({ bend: c => { const a = s.bend(c), q = resolve(k, c); return [a[0] * q, a[1] * q] } }),
    // share is 0 for this pose, 1 for the other one. As a lambda it can differ from joint to joint.
    mix: (s, other, share) => { const goal = bendOf(other); return { bend: c => { const a = s.bend(c), b = goal(c), q = resolve(share, c); return [mix(a[0], b[0], q), mix(a[1], b[1], q)] } } },
    late: (s, seconds) => ({ bend: c => at(c, c.t - resolve(seconds, c), s.bend) }),
    // level is the number of the joint, counted from where the chain begins.
    lag: (s, seconds) => ({ bend: c => at(c, c.t - resolve(seconds, c) * c.level, s.bend) }),
  },
  gives: {
    // The bend of one joint at one time. n is how many joints there are.
    at: s => (joint, t = 0, n = 8) => { const [a, b] = s.bend({ i: joint, level: joint, n, k: joint / Math.max(1, n - 1), t }); return b ? [a, b] : a },
  },
  docs: {
    $: 'How much every joint is bent, at every moment: a lambda that gives degrees, or a list with one entry for each joint. It runs for every picture, without live()',
    plus: 'Add the bends of another pose', times: 'Every bend, multiplied by a number', mix: 'Go over to another pose, by a share from 0 to 1. As a lambda, the share can differ from joint to joint',
    late: 'The same pose, so many seconds later', lag: 'Every joint does what the joint before it did so many seconds ago', at: 'The bend of a joint at a time, in degrees: .at(joint, t)',
  },
})
// #endregion

// #region bent
// Bend a frame: its up leans forwards (towards z) and sideways (towards x), by degrees. Nothing turns around its own length.
export function bent(m, forwards, sideways) {
  const angle = Math.hypot(forwards, sideways)
  if (angle < 1e-9) return m
  const c = Math.cos(angle * DEGREE), s = Math.sin(angle * DEGREE), f = forwards / angle, r = sideways / angle, out = [...m]
  for (let k = 0; k < 3; k++) {
    const x = m[k], y = m[k + 4], z = m[k + 8], way = r * x + f * z        // way is the direction in which it leans
    const lost = (1 - c) * way + s * y
    out[k] = x - r * lost; out[k + 4] = c * y + s * way; out[k + 8] = z - f * lost
  }
  return out
}
// #endregion
