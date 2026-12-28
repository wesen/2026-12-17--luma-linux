// The plan of a chapter seen from above, as SVG: the way with its meters, the heights, single things, landmarks and animals, what is composed (groves, clearings, mounds, lines of sight), and the line of the sun. From worlds/:
//   node studio/plan.mjs out.png from to [sun]       (or out.svg)        sun: a direction in degrees, 0 is where the picture has its upper edge, 90 to the right, and it goes through the middle. 11@164: through the place at 164 m. @180: the sun of somebody who stands at 180 m, and in yellow the places that it reaches at the height of a knee
import './help.mjs'
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const load = f => import(pathToFileURL(resolve(f))), V = await load('luma/valley.js'), {FIXED, PLACES} = await load('luma/cast.js'), {COMPOSED} = await load('luma/compose.js'), [out, from, to, wish] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]]
const at = wish?.[0] === '@' ? +wish.slice(1) : null, [line, through = (from + to) / 2] = (wish ?? '').split('@').map(Number), sky = at === null ? null : V.skyAt(V.wayAt(at).part), sun = sky ? sky.sun[0] : wish === undefined ? undefined : line; let ridge = null
if (sky) { const {Ridge} = await load('luma/ridge.js'), w = V.wayAt(at); ridge = new Ridge(V.planned); ridge.look(w.x, w.z, sky.sun[0] * Math.PI / 180, sky.sun[1] * Math.PI / 180) }
const pts = []; for (let m = from; m <= to; m += 2) pts.push([m, V.wayAt(m)])
const pad = 46, x0 = Math.min(...pts.map(p => p[1].x)) - pad, x1 = Math.max(...pts.map(p => p[1].x)) + pad, z0 = Math.min(...pts.map(p => p[1].z)) - pad, z1 = Math.max(...pts.map(p => p[1].z)) + pad, k = 6, X = x => ((x - x0) * k).toFixed(1), Z = z => ((z - z0) * k).toFixed(1)
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0) * k}" height="${(z1 - z0) * k}" font-family="sans-serif" font-size="13"><rect width="100%" height="100%" fill="#efe7dc"/>`
const step = 2; for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const h = V.planned(x, z), h2 = V.planned(x - 1.5, z - 1.5), lit = Math.max(-1, Math.min(1, (h - h2) * .28)); let c
  if (h < 0) c = [96, 160, 190]; else { const t = Math.min(1, h / 26), a = [150, 190, 170], b = [214, 196, 214]; c = a.map((v, i) => v + (b[i] - v) * t) } if (ridge) { const l = ridge.light(x, Math.max(h, 0) + .5, z); c = c.map((v, i) => v * (.62 + .38 * l) + l * [40, 26, -50][i]) } c = c.map(v => Math.max(0, Math.min(255, v * (1 - .38 * lit)))); s += `<rect x="${X(x)}" y="${Z(z)}" width="${step * k + .5}" height="${step * k + .5}" fill="rgb(${c.map(Math.round)})"/>` }
s += `<polyline fill="none" stroke="#fff6e6" stroke-width="8" stroke-linejoin="round" points="${pts.map(([, p]) => X(p.x) + ',' + Z(p.z)).join(' ')}"/>`
const taken = []; for (const [m, p] of pts) if (m % 10 === 0) { s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="3.4" fill="#5a3f73"/><text x="${+X(p.x) + 9}" y="${+Z(p.z) + 4}" fill="#3a2850">${m}</text>`; taken.push([+X(p.x) + 9, +Z(p.z) + 4, String(m).length * 7]) }
if (sun !== undefined) { const g = V.wayAt(at ?? through), a = +sun * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a); s += `<line x1="${X(g.x - 60 * dx)}" y1="${Z(g.z - 60 * dz)}" x2="${X(g.x + 150 * dx)}" y2="${Z(g.z + 150 * dz)}" stroke="#e8861a" stroke-width="3" stroke-dasharray="12 7"/>`; for (const w of [-7.4, 7.4]) { const b = w * .58 * Math.PI / 180; s += `<line x1="${X(g.x)}" y1="${Z(g.z)}" x2="${X(g.x + 150 * Math.sin(a + b))}" y2="${Z(g.z - 150 * Math.cos(a + b))}" stroke="#e8861a" stroke-width="1.4"/>` } }
if (at !== null) { const p = V.wayAt(at); s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="13" fill="#fff" stroke="#b0304a" stroke-width="5"/><circle cx="${X(p.x)}" cy="${Z(p.z)}" r="5" fill="#b0304a"/>` }          // the visitor
// What an artist has composed in this stretch. Groves and clearings are circles, mounds carry their height, views are lines.
const TEAL = '#1f5a6b', GREEN = '#3f7a4a', OCHRE = '#8a6a2b', VOID = '#5b4780', RED = '#b0304a', HALO = 'paint-order="stroke" stroke="#efe7dc" stroke-width="3.4" stroke-linejoin="round"'
const ring = (x, z, r, col, extra = '') => { s += `<circle cx="${X(x)}" cy="${Z(z)}" r="${(r * k).toFixed(1)}" fill="${col}" fill-opacity=".06" stroke="${col}" stroke-width="1.7" ${extra}/>` }
const inRange = m => m >= from && m <= to, mark = (x, y, text, col, place = 'middle', size = 13, weight = '600') => {
  const tx = +X(x), ty = +Z(y) + 4, wide = text.length * size * .56, shift = place === 'middle' ? tx - wide / 2 : place === 'end' ? tx - wide : tx
  let y_ = ty; while (taken.some(([a, b, w]) => shift < a + w && shift + wide > a && Math.abs(b - y_) < 17)) y_ += 16
  taken.push([shift, y_, wide]); s += `<text x="${tx}" y="${y_}" text-anchor="${place}" font-size="${size}" font-weight="${weight}" fill="${col}" ${HALO}>${text}</text>`
}
for (const c of Object.values(COMPOSED)) if (c.from < to && c.to > from) {
  for (const v of c.views ?? []) { const fm = v.from[0], tm = v.to?.[0]; if (!inRange(fm) && !(tm !== undefined && inRange(tm))) continue; const a = V.spotOf(...v.from), kk = (v.turn ?? 0) * Math.PI / 180, b = v.to ? V.spotOf(...v.to) : [a[0] + (v.long ?? 0) * Math.sin(kk), a[1] - (v.long ?? 0) * Math.cos(kk)]; s += `<line x1="${X(a[0])}" y1="${Z(a[1])}" x2="${X(b[0])}" y2="${Z(b[1])}" stroke="${VOID}" stroke-width="1.8" stroke-dasharray="7 5" opacity=".82"/>` }
  for (const g of c.groves ?? []) if (inRange(g.at[0])) ring(...V.spotOf(...g.at), g.r, GREEN)
  for (const o of c.open ?? []) if (inRange(o.at[0])) ring(...V.spotOf(...o.at), o.r, OCHRE, 'stroke-dasharray="4 3"')
  for (const m of c.mounds ?? []) if (inRange(m.at[0])) { const [mx, mz] = V.spotOf(...m.at); ring(mx, mz, m.r, OCHRE); mark(mx, mz - m.r * .78, `${m.high} m high`, OCHRE, 'middle', 12, 'normal') }
}
// Landmarks and animals: thin circles with their radius and their name.
for (const p of PLACES) if (inRange(p.meters)) { const [x, z] = p.at; ring(x, z, p.radius, TEAL); mark(x, z, p.name, TEAL) }
let marks = []; try { marks = FIXED.filter(f => f.meters >= from && f.meters <= to && !['mossrock', 'fernlet', 'ivy', 'cairn'].includes(f.kind)).map(f => [f.kind, f.at]) } catch {}
for (const [n, [x, z]] of marks) { let ty = +Z(z) + 4; while (taken.some(([a, b, w]) => Math.abs(a - (+X(x) - n.length * 6.8)) < 90 && Math.abs(b - ty) < 14)) ty += 14; taken.push([+X(x) - n.length * 6.8, ty, n.length * 6.8]); s += `<rect x="${+X(x) - 5}" y="${+Z(z) - 5}" width="10" height="10" fill="${RED}"/><text x="${+X(x) - 8}" y="${ty}" text-anchor="end" fill="#7a1a30" font-weight="bold" ${HALO}>${n}</text>` }
// A small legend, quiet, for the signs that are not the land itself.
{ const rows = [[RED, 'square', 'single thing'], [TEAL, 'ring', 'landmark, animal'], [GREEN, 'ring', 'grove'], [OCHRE, 'dashring', 'open (dashed), mound (height)'], [VOID, 'line', 'line of sight']], h = rows.length * 20 + 14, w = 222; s += `<g transform="translate(10 10)"><rect width="${w}" height="${h}" rx="6" fill="#fffaf0" opacity=".88"/>`; rows.forEach(([col, kind, text], i) => { const y = 22 + 20 * i; s += kind === 'square' ? `<rect x="14" y="${y - 9}" width="10" height="10" fill="${col}"/>` : kind.endsWith('ring') ? `<circle cx="19" cy="${y - 4}" r="6" fill="${col}" fill-opacity=".08" stroke="${col}" stroke-width="1.5"${kind === 'dashring' ? ' stroke-dasharray="3 2"' : ''}/>` : `<line x1="10" y1="${y - 4}" x2="28" y2="${y - 4}" stroke="${col}" stroke-width="1.6" stroke-dasharray="5 4"/>`; s += `<text x="38" y="${y}" fill="#3a2850" font-size="12">${text}</text>` }); s += '</g>' }
save(out, s + '</svg>')
function save(out, svg) { if (!out.endsWith('.png')) return writeFileSync(out, svg); writeFileSync(out + '.svg', svg); execFileSync('convert', ['-density', '70', out + '.svg', '-resize', '1100x', out]); execFileSync('rm', [out + '.svg']) }
