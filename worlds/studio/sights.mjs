// Every line of sight that passes through a stretch of the way, also those that begin in another chapter. For the two maps, plan.mjs and groups.mjs.
// (Once a line from the Dark kept the roof of a thicket open that stands sixty meters farther on. Two people tried everything else first, because neither map showed it.)
export function sights(COMPOSED, V, from, to) {
  const way = []; for (let m = from; m <= to; m += 3) way.push(V.wayAt(m))
  return Object.entries(COMPOSED).flatMap(([part, c]) => (c.views ?? []).flatMap(v => {
    const a = V.spotOf(...v.from), k = (v.turn ?? 0) * Math.PI / 180, b = v.to ? V.spotOf(...v.to) : [a[0] + (v.long ?? 0) * Math.sin(k), a[1] - (v.long ?? 0) * Math.cos(k)]; let least = 26, at = null
    for (let t = 0; t <= 1; t += .01) { const x = a[0] + t * (b[0] - a[0]), z = a[1] + t * (b[1] - a[1]); for (const w of way) { const d = Math.hypot(w.x - x, w.z - z); if (d < least) { least = d; at = [x, z] } } }
    if (!at) return []
    // The words stand where it is well inside of the stretch.
    const mid = V.wayAt((from + to) / 2); let best = 1e9; for (let t = 0; t <= 1; t += .01) { const x = a[0] + t * (b[0] - a[0]), z = a[1] + t * (b[1] - a[1]), d = Math.hypot(mid.x - x, mid.z - z); if (d < best) { best = d; at = [x, z] } }
    return [{ a, b, at, part, wide: v.wide, high: v.high, says: v.from[0] < from || v.from[0] > to || v.from[0] < c.from || v.from[0] > c.to ? `from ${Math.round(v.from[0])} m (${part}): nothing above ${v.high} m` : '' }]          // whoever finds it in their own file needs no words
  }))
}
