// What the rules of planting know, seen from above, as SVG: the groups, the free lines of sight, and every plant that stands there in the running walk. From worlds/:
//   node studio/groups.mjs out.png from to       (or out.svg)
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const load = f => import(pathToFileURL(resolve(f))), V = await load('luma/valley.js'), {grove, limit} = await load('luma/planting.js'), {open} = await load('test/browser.mjs'), [out, from, to] = [process.argv[2], +process.argv[3], +process.argv[4]]
const b = await open({width: 640, height: 400}), stops = []; for (let m = from; m <= to; m += 30) stops.push(m)
const plants = await b.page.evaluate(async stops => {
  const s = await (await import('/test/spot.js')).spot('', stops), all = new Map(), view = {width: 640, height: 400, ipd: .063, x: 0, y: 0}
  for (const m of stops) { s.go(m, view, 1); for (const [key, look] of s.stage.scenery.looks) for (const o of look.list) all.set(key + o.x.toFixed(2) + o.z.toFixed(2), [String(key), o.x, o.z, o.radius]) }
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
const DOT = {tussock: ['#7aa35a', 2.4], fernlet: ['#2f7f6d', 3.4], broadleaf: ['#1f5f7a', 4.6], thicket: ['#123f5c', 7], fernpalm: ['#0d2f3f', 10], umbel: ['#8a2f3f', 9], blooms: ['#e0453f', 4.4], oats: ['#c99a3f', 3], reedbed: ['#6b2f4f', 4.4], ledgerock: ['#8d7ba0', 11], mossrock: ['#9b8fa8', 5.5], pebble: ['#b7a9b9', 2.6], mosscushion: ['#8fbf4f', 3.4]}, counted = {}
for (const [key, x, z] of plants) { const kind = Object.keys(DOT).find(n => key.includes(n)); if (!kind || x < x0 || x > x1 || z < z0 || z > z1) continue; counted[kind] = (counted[kind] ?? 0) + 1; s += `<circle cx="${X(x)}" cy="${Z(z)}" r="${DOT[kind][1]}" fill="${DOT[kind][0]}" stroke="#fff" stroke-width=".6"/>` }
for (const [m, p] of pts) if (m % 20 === 0) s += `<text x="${+X(p.x) - 14}" y="${+Z(p.z) + 5}" fill="#5a3f73" font-weight="bold">${m}</text>`
let i = 0; const kinds = Object.entries(DOT); s += `<rect x="10" y="10" width="182" height="${kinds.length * 24 + 14}" rx="6" fill="#fffaf0" opacity=".93"/>`; for (const [n, [c, r]] of kinds) { s += `<circle cx="32" cy="${32 + 24 * i}" r="${r}" fill="${c}"/><text x="52" y="${38 + 24 * i}" fill="#3a2850">${n} ${counted[n] ?? 0}</text>`; i++ }
if (out.endsWith('.png')) { writeFileSync(out + '.svg', s + '</svg>'); execFileSync('convert', ['-density', '70', out + '.svg', '-resize', '1300x', out]); execFileSync('rm', [out + '.svg']) } else writeFileSync(out, s + '</svg>'); console.log(plants.length, 'things,', JSON.stringify(counted)); process.exit()
