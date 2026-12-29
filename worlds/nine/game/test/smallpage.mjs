// A small page for checks/elsewhere.mjs. A helper has to load it as well, so it stands in a file of its own. Its lines answer in every way that there is.
import { atlas } from '../site/lib/systems.js'
import { share } from '../site/lib/elsewhere.js'

const here = globalThis.onmessage === undefined          // a helper listens to messages, and this program does not
export const page = atlas('Small').size(40, 41).param('high', 3).param('odd', null)
  .map('hill', ({ x, z, high }) => high * Math.exp(-(x * x + z * z) / 90))
  .once('list', ({ hill }) => Array.from(hill.v).filter((_, i) => i % 7 === 0).map((v, i) => ({ i, v })), { elsewhere: true })
  .once('reads', ({ hill, high }) => ({ at: (x, z) => hill.at(x, z) + high, v: hill.v.map(v => v + 1) }), { elsewhere: { send: q => ({ v: q.v }), take: ({ hill, high }, q) => ({ at: (x, z) => hill.at(x, z) + high, v: q.v }) } })
  .once('sums', ({ list }) => [0, 1, 2].map(k => list.filter(q => q.i % 3 === k).reduce((s, q) => s + q.v, 0)), { elsewhere: { parts: () => [0, 1, 2], part: ({ list }, k) => { if (k === 1 && !here) throw new Error('this helper does not know how'); return list.filter(q => q.i % 3 === k).reduce((s, q) => s + q.v, 0) }, join: ({ list }, sums) => sums.map((s, k) => s ?? list.filter(q => q.i % 3 === k).reduce((s, q) => s + q.v, 0)) } })
  .once('both', ({ list, reads, sums }) => ({ n: list.length, at: reads.at(2, 3), sum: sums[0] + sums[1] + sums[2] }), { elsewhere: true })
share('small', page, import.meta.url)
