// The plan of a chapter seen from above, as SVG: the way with its meters, the heights, single things, and the line of the sun. From worlds/:
//   node studio/plan.mjs out.svg from to [sun]        sun: direction in degrees, 0 is where the picture has its upper edge, 90 to the right. Or @180: the sun of somebody who stands at 180 m, and in yellow the places that it reaches at the height of a knee
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const V = await import(pathToFileURL(resolve('luma/valley.js'))), [out, from, to, wish] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]]
const at = wish?.[0] === '@' ? +wish.slice(1) : null, sky = at === null ? null : V.skyAt(V.wayAt(at).part), sun = sky ? sky.sun[0] : wish; let ridge = null
if (sky) { const {Ridge} = await import(pathToFileURL(resolve('luma/ridge.js'))), w = V.wayAt(at); ridge = new Ridge(V.planned); ridge.look(w.x, w.z, sky.sun[0] * Math.PI / 180, sky.sun[1] * Math.PI / 180) }
const pts = []; for (let m = from; m <= to; m += 2) pts.push([m, V.wayAt(m)])
const pad = 46, x0 = Math.min(...pts.map(p => p[1].x)) - pad, x1 = Math.max(...pts.map(p => p[1].x)) + pad, z0 = Math.min(...pts.map(p => p[1].z)) - pad / 2, z1 = Math.max(...pts.map(p => p[1].z)) + pad / 2, k = 6, X = x => ((x - x0) * k).toFixed(1), Z = z => ((z - z0) * k).toFixed(1)
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0) * k}" height="${(z1 - z0) * k}" font-family="sans-serif" font-size="13"><rect width="100%" height="100%" fill="#efe7dc"/>`
const step = 2; for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const h = V.planned(x, z), h2 = V.planned(x - 1.5, z - 1.5), lit = Math.max(-1, Math.min(1, (h - h2) * .28)); let c
  if (h < 0) c = [96, 160, 190]; else { const t = Math.min(1, h / 26), a = [150, 190, 170], b = [214, 196, 214]; c = a.map((v, i) => v + (b[i] - v) * t) } if (ridge) { const l = ridge.light(x, Math.max(h, 0) + .5, z); c = c.map((v, i) => v * (.62 + .38 * l) + l * [40, 26, -50][i]) } c = c.map(v => Math.max(0, Math.min(255, v * (1 - .38 * lit)))); s += `<rect x="${X(x)}" y="${Z(z)}" width="${step * k + .5}" height="${step * k + .5}" fill="rgb(${c.map(Math.round)})"/>` }
s += `<polyline fill="none" stroke="#fff6e6" stroke-width="8" stroke-linejoin="round" points="${pts.map(([, p]) => X(p.x) + ',' + Z(p.z)).join(' ')}"/>`
for (const [m, p] of pts) if (m % 10 === 0) s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="3.4" fill="#5a3f73"/><text x="${+X(p.x) + 9}" y="${+Z(p.z) + 4}" fill="#3a2850">${m}</text>`
if (sun !== undefined) { const g = V.wayAt(at ?? 164), a = +sun * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a); s += `<line x1="${X(g.x - 60 * dx)}" y1="${Z(g.z - 60 * dz)}" x2="${X(g.x + 150 * dx)}" y2="${Z(g.z + 150 * dz)}" stroke="#e8861a" stroke-width="3" stroke-dasharray="12 7"/>`; for (const w of [-7.4, 7.4]) { const b = w * .58 * Math.PI / 180; s += `<line x1="${X(g.x)}" y1="${Z(g.z)}" x2="${X(g.x + 150 * Math.sin(a + b))}" y2="${Z(g.z - 150 * Math.cos(a + b))}" stroke="#e8861a" stroke-width="1.4"/>` } }
let marks = []; try { marks = (await import(pathToFileURL(resolve('luma/cast.js')))).FIXED.filter(f => f.meters >= from && f.meters <= to && !['mossrock', 'fernlet', 'ivy', 'cairn'].includes(f.kind)).map(f => [f.kind, f.at]) } catch {}
for (const [n, [x, z]] of marks) s += `<rect x="${+X(x) - 5}" y="${+Z(z) - 5}" width="10" height="10" fill="#b0304a"/><text x="${+X(x) - 8}" y="${+Z(z) + 4}" text-anchor="end" fill="#7a1a30" font-weight="bold">${n}</text>`
writeFileSync(out, s + '</svg>')
