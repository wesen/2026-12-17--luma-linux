// Who eats whom, as a drawing for a card and for the journal: at the bottom whatever nobody has to catch, above it whoever eats it, and the hunters on top.
// An arrow goes where the food goes, and the thicker it is, the more of it goes there in a year. Nobody has put anybody at his place by hand: how high somebody stands follows from what he eats.
import { WHO, levelsOf, during, called } from './foodweb.js'
import { signOf, shapeOf } from './logbook.js'
import { random } from './core.js'

const NS = 'http://www.w3.org/2000/svg', make = (name, attrs = {}, ...kids) => { const e = document.createElementNS(NS, name); for (const k in attrs) if (attrs[k] !== null) e.setAttribute(k, attrs[k]); e.append(...kids); return e }
// Whose sign is it? Some kinds of the sums have another name in the journal.
const SIGN = { carrier: 'raincarrier', mushroom: 'toadstool', reeds: 'reedbed', lantern: 'lanterns' }
export const signFor = kind => signOf(SIGN[kind] ?? kind)
// What somebody lives on in the end gives an arrow its color: what is green, what the shell breathes out, what the sea brings, what has died, and other animals.
export const HUES = { green: '#3f9a74', air: '#e39a1c', sea: '#3f86c4', dead: '#8a7f9c', life: '#dc4f85' }, hueOf = a => HUES[WHO[a.from].food ?? 'life']
// How thick is an arrow? Ten times as much food makes it two and a half units thicker.
export const thick = kg => Math.min(11, 1.6 + 2.3 * Math.log10(1 + kg))

// #region places
// Everybody gets a place: the row by what he eats, and within the row as near as possible to those with whom he has to do.
function placesOf(arrows, wide, high, size) {
  const { nodes, links } = levelsOf(arrows), rows = []; for (const n of nodes) (rows[n.level] ??= []).push(n); const R = rows.filter(Boolean), at = new Map()
  // A row that is too full for its width goes in a zigzag, so that nobody covers his neighbor.
  const room = 1.22 * size, lean = row => { const s = wide / (row.length + 1); return s < room ? .5 * Math.sqrt(room * room - s * s) : 0 }, low = lean(R[0] ?? []), step = R.length > 1 ? (high - size - 6 - low - lean(R.at(-1))) / (R.length - 1) : 0
  // Everybody goes to the middle of those with whom he has to do, again and again, row by row. That ends somewhere, but not always at the best place, so it is done from forty beginnings, and the one with the fewest crossings is taken.
  R.forEach((row, r) => row.forEach(n => { n.y = high - size / 2 - 3 - low - r * step; at.set(n.kind, n) })); if (R.length === 1) R[0].forEach(n => { n.y = high / 2 }); const rng = random('web'), even = row => row.forEach((n, i) => { n.x = (i + 1) / (row.length + 1) }), ends = links.map(l => [at.get(l.from), at.get(l.to)]); let best = null
  for (let turn = 0; turn < 40; turn++) {
    for (const row of R) { for (const n of row) n.want = turn ? rng() : n.kind < 'm' ? 0 : 1; row.sort((a, b) => a.want - b.want); even(row) }
    for (let k = 0; k < 10; k++) for (const row of k % 2 ? R : [...R].reverse()) { for (const n of row) { let s = 0, c = 0; for (const [a, b] of ends) { if (a === n) { s += b.x; c++ } else if (b === n) { s += a.x; c++ } } n.want = c ? s / c : n.x } row.sort((a, b) => a.want - b.want); even(row) }
    let cost = 0; ends.forEach(([a, b], i) => { cost += Math.abs(a.x - b.x); for (let j = 0; j < i; j++) { const [c, d] = ends[j]; if ((a.x - c.x) * (b.x - d.x) < -1e-9 && Math.min(a.y, c.y) > Math.max(b.y, d.y)) cost += .7 } }); if (!best || cost < best.cost - 1e-9) best = { cost, x: new Map(nodes.map(n => [n.kind, n.x])) }
  } for (const n of nodes) n.x = best.x.get(n.kind)
  for (const n of nodes) { n.x *= wide; n.r = size / 2 } for (const row of R) { const d = lean(row); if (d) [...row].sort((a, b) => a.x - b.x).forEach((n, i) => { n.y += i % 2 ? -d : d }) } return { nodes, links, at }
}
// #endregion

// #region web
// arrows: as from arrowsOf(). hour: whoever sleeps now is pale. seen(arrow): only those that somebody has seen are drawn in full. focus: one kind, with everything that belongs to it. lost: { kind, change, gone }, what would be different without somebody. pick(kind): somebody has been clicked.
export function web(arrows, { wide = 396, high = 216, size = 36, hour = null, seen = null, focus = null, lost = null, pick = null, label = 'Who eats whom' } = {}) {
  const { nodes, links, at } = placesOf(arrows, wide, high, size), svg = make('svg', { viewBox: `0 0 ${wide} ${high}`, class: 'x-web', role: 'group', 'aria-label': label }), under = make('g', { fill: 'none', 'stroke-linecap': 'butt' }), over = make('g'); svg.append(under, over)
  const mine = a => !focus || a.from === focus || a.to === focus, up = kind => hour === null || WHO[kind].food || arrows.some(a => a.to === kind && during(a.hours, hour)), dead = kind => lost && (kind === lost.kind || lost.gone.includes(kind))
  for (const a of [...links].sort((p, q) => mine(p) - mine(q) || p.kg - q.kg)) {
    const p = at.get(a.from), q = at.get(a.to), w = thick(a.kg), saw = !seen || seen(a), runs = hour === null || during(a.hours, hour), side = Math.sign(q.x - p.x) * Math.min(size * .3, Math.abs(q.x - p.x) * .18), x0 = p.x + side, y0 = p.y - size * .5, x1 = q.x - side, y1 = q.y + size * .56, head = 3.4 + w * 1.05, dy = Math.max(12, (y0 - y1) * .5), pale = !saw ? .5 : dead(a.from) || dead(a.to) ? .12 : !mine(a) ? .13 : runs ? 1 : .3
    const flat = p.level === q.level, between = nodes.find(n => n.level > p.level && n.level < q.level && Math.abs(n.x - (x0 + x1) / 2) < size * .85), middle = (x0 + x1) / 2, gap = between ? wide / (nodes.filter(n => n.y === between.y).length + 1) / 2 : 0, bow = between ? (between.x + (middle < between.x ? -gap : gap) - middle) / .75 : 0, d = bow ? `M${x0} ${y0}C${x0 + bow} ${y0 - dy * .9} ${x1 + bow} ${y1 + dy * .9 + head} ${x1} ${y1 + head * .8}` : flat ? `M${p.x} ${y0}C${p.x} ${y0 - 22} ${q.x} ${y0 - 26} ${q.x} ${y0 - 6}` : `M${x0} ${y0}C${x0} ${y0 - dy} ${x1} ${y1 + dy + head} ${x1} ${y1 + head * .8}`, g = make('g', { opacity: pale, 'data-arrow': a.key }); under.append(g)
    if (!saw) { g.append(make('path', { d, stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-dasharray': '2 6', opacity: .55 })); continue }
    const color = hueOf(a), tip = flat ? null : `M${x1} ${y1}L${x1 - head * .75} ${y1 + head * 1.15}L${x1 + head * .75} ${y1 + head * 1.15}Z`; g.append(make('path', { d, stroke: '#1d1838', 'stroke-width': w + 2 }), ...tip ? [make('path', { d: tip, fill: color, stroke: '#1d1838', 'stroke-width': 1.4, 'stroke-linejoin': 'round' })] : [], make('path', { d, stroke: color, 'stroke-width': w }))
    if (runs && !dead(a.from) && !dead(a.to)) g.append(make('path', { d, class: 'x-goes', stroke: '#fffdf4', 'stroke-width': Math.max(1.4, w * .34) }))
  }
  for (const n of nodes) {
    const { kind } = n, saw = !seen || arrows.some(a => (a.from === kind || a.to === kind) && seen(a)), belongs = !focus || kind === focus || arrows.some(a => mine(a) && (a.from === kind || a.to === kind)), path = signFor(kind), change = lost?.change[kind], g = make('g', { class: 'x-node', 'data-kind': kind, opacity: !belongs ? .25 : up(kind) ? 1 : .42, transform: `translate(${(n.x - size / 2).toFixed(1)} ${(n.y - size / 2).toFixed(1)})` })
    if (pick && saw) { g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', called(kind)); g.setAttribute('aria-pressed', String(kind === focus)); g.addEventListener('click', () => pick(kind)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(kind) } }) }
    g.append(make('title', {}, saw ? called(kind) : 'not seen yet'), make('circle', { cx: size / 2, cy: size / 2, r: size * .56, class: kind === focus ? 'x-focus' : 'x-back' }))
    if (saw && path) { const s = shapeOf(path, {}, true); for (const [k, v] of Object.entries({ x: size * .11, y: size * .11, width: size * .78, height: size * .78, overflow: 'visible' })) s.setAttribute(k, v); g.append(s) } else g.append(make('text', { x: size / 2, y: size * .68, 'text-anchor': 'middle', class: 'x-who-is' }, '?'))
    if (dead(kind)) g.append(make('path', { d: `M${size * .1} ${size * .9}L${size * .9} ${size * .1}`, stroke: '#d23a22', 'stroke-width': 4 }), make('path', { d: `M${size * .1} ${size * .1}L${size * .9} ${size * .9}`, stroke: '#d23a22', 'stroke-width': 4 }))
    // More of them, or fewer: a triangle, the larger the more.
    if (change) { const t = Math.min(size * .34, size * (.16 + .16 * Math.abs(Math.log2(change)))), x = size * .98, y = size * .16, u = change > 1 ? -1 : 1; g.append(make('path', { d: `M${x} ${y + u * t}L${x - t} ${y - u * t * .7}L${x + t} ${y - u * t * .7}Z`, fill: change > 1 ? '#3f9a74' : '#d23a22', stroke: '#1d1838', 'stroke-width': 1.6 })) } over.append(g)
  } return svg
}
// #endregion
