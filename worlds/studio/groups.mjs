// Everything that grows, seen from above: the groups, the free lines of sight, and every plant that stands there in the running walk. The legend counts all kinds. From worlds/:
//   node studio/groups.mjs out.png from to       (or out.svg)
import './help.mjs'
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {sights} from './sights.mjs'
const load = f => import(pathToFileURL(resolve(f))), V = await load('luma/valley.js'), {grove, limit} = await load('luma/planting.js'), {COMPOSED} = await load('luma/compose.js'), {open} = await load('test/browser.mjs'), [out, from, to] = [process.argv[2], +process.argv[3], +process.argv[4]]
const b = await open({width: 640, height: 400}), stops = []; for (let m = from; m <= to; m += 30) stops.push(m)
const plants = await b.page.evaluate(async stops => {
  const s = await (await import('/test/spot.js')).spot('', stops, 'ink', { quick: true }), all = new Map(), view = {width: 640, height: 400, ipd: .063, x: 0, y: 0}
  for (const m of stops) { s.go(m, view, 1); for (const [key, look] of s.stage.scenery.looks) for (const o of look.list) all.set(key + o.x.toFixed(2) + o.z.toFixed(2), [s.stage.scenery.kinds[look.v.name]?.called ?? look.v.name, o.x, o.z, o.radius]) }
  return [...all.values()]
}, stops); await b.close()
const pts = []; for (let m = from; m <= to; m += 2) pts.push([m, V.wayAt(m)])
const pad = 40, x0 = Math.min(...pts.map(p => p[1].x)) - pad, x1 = Math.max(...pts.map(p => p[1].x)) + pad, z0 = Math.min(...pts.map(p => p[1].z)) - 12, z1 = Math.max(...pts.map(p => p[1].z)) + 12, k = 9, X = x => ((x - x0) * k).toFixed(1), Z = z => ((z - z0) * k).toFixed(1)
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0) * k}" height="${(z1 - z0) * k}" font-family="sans-serif" font-size="17"><rect width="100%" height="100%" fill="#d9c6cf"/>`
const step = 1; for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
  const g = V.groundAt(x, z); if (!g || g.beyond > .5) continue
  const c = g.shore < 0 ? [120, 170, 200] : [236, 232, 205].map((v, i) => v + ([120, 176, 130][i] - v) * grove(x, z)), l = limit(x, z) < 2 ? .5 : 0
  s += `<rect x="${X(x)}" y="${Z(z)}" width="${step * k + .5}" height="${step * k + .5}" fill="rgb(${c.map((v, i) => Math.round(v + ([255, 214, 120][i] - v) * l))})"/>`
}
s += `<polyline fill="none" stroke="#fffaf0" stroke-width="12" stroke-linejoin="round" points="${pts.map(([, p]) => X(p.x) + ',' + Z(p.z)).join(' ')}"/>`
const inside = plants.filter(([, x, z]) => x > x0 && x < x1 && z > z0 && z < z1).sort((a, b) => b[3] - a[3]), counted = {}, large = {}; for (const [kind, , , r] of inside) { counted[kind] = (counted[kind] ?? 0) + 1; large[kind] = Math.max(large[kind] ?? 0, r) }
const names = Object.keys(counted).sort((a, b) => large[b] - large[a]), hex = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(255 * c).toString(16).padStart(2, '0') }).join(''), hue = n => hex((names.indexOf(n) * 137.5) % 360, .55 + .2 * (names.indexOf(n) % 2), .34 + .12 * (names.indexOf(n) % 3)), size = r => r < .45 ? 1.3 : Math.max(2.6, Math.min(16, 1.4 + 3 * Math.sqrt(r)))
for (const [kind, x, z, r] of inside) s += `<circle cx="${X(x)}" cy="${Z(z)}" r="${size(r).toFixed(1)}" fill="${hue(kind)}" fill-opacity="${r > 3 ? .5 : r > .45 ? .9 : .45}" stroke="#fff" stroke-width="${r > .45 ? .6 : 0}"/>`
for (const [m, p] of pts) if (m % 20 === 0) s += `<text x="${+X(p.x) - 14}" y="${+Z(p.z) + 5}" fill="#5a3f73" font-weight="bold">${m}</text>`
for (const v of sights(COMPOSED, V, from, to)) s += `<line x1="${X(v.a[0])}" y1="${Z(v.a[1])}" x2="${X(v.b[0])}" y2="${Z(v.b[1])}" stroke="#fff" stroke-width="7" opacity=".75"/><line x1="${X(v.a[0])}" y1="${Z(v.a[1])}" x2="${X(v.b[0])}" y2="${Z(v.b[1])}" stroke="#5b2f9a" stroke-width="3" stroke-dasharray="12 7"/><text x="${X(v.at[0])}" y="${+Z(v.at[1]) - 8}" text-anchor="middle" fill="#3a1a70" font-weight="bold" paint-order="stroke" stroke="#fff" stroke-width="5">${v.says}</text>`
s += `<rect x="10" y="10" width="206" height="${names.length * 22 + 14}" rx="6" fill="#fffaf0" opacity=".93"/>`; names.forEach((n, i) => { s += `<circle cx="32" cy="${30 + 22 * i}" r="${Math.min(9, size(large[n]))}" fill="${hue(n)}"/><text x="52" y="${36 + 22 * i}" fill="#3a2850">${n} ${counted[n]}</text>` })
if (out.endsWith('.png')) { writeFileSync(out + '.svg', s + '</svg>'); execFileSync('convert', ['-density', '70', out + '.svg', '-resize', '1300x', out]); execFileSync('rm', [out + '.svg']) } else writeFileSync(out, s + '</svg>'); console.log(plants.length, 'things,', JSON.stringify(counted)); process.exit()
