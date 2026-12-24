// How do the head's pitch and roll depend on where it looks? Listens to the running bridge and sends nothing. Turn your head slowly, and keep it level.
//   node test/poses.mjs [seconds] [file to keep the poses in]
// If roll swings from plus to minus as the head turns, the tracker's upward direction is wrong. If pitch and roll stay the same all around, it is right,
// and what is left is how the glasses sit on the nose.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {inverse, rotate, times, turnY, yawOf} from '../../reverie/luma/pilot.ts'

const [seconds = 20, file] = process.argv.slice(2), D = 180 / Math.PI
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true})
const page = await browser.newPage(); await page.goto('http://127.0.0.1:8000/build/world.css')           // the bridge talks only to pages of its own
const all = await page.evaluate(s => new Promise((done, fail) => {
  const all = [], ws = new WebSocket('ws://127.0.0.1:8765'); ws.onerror = () => fail(Error('no tracking'))
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'pose') all.push(m) }
  setTimeout(() => { ws.close(); done(all) }, s * 1000)
}), Number(seconds))
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))])
if (file) writeFileSync(file, JSON.stringify(all))
const angles = q => { const f = rotate(q, [0, 0, -1]), side = rotate(q, [1, 0, 0]), up = rotate(q, [0, 1, 0]); return [yawOf(q) * D, Math.asin(f[1]) * D, Math.atan2(side[1], up[1]) * D] }
const heads = all.map(({q: [w, x, y, z]}) => [x, y, z, w]), bins = new Map()
for (const q of heads) { const [yaw, pitch, roll] = angles(q), k = Math.round(yaw / 10) * 10; if (!bins.has(k)) bins.set(k, []); bins.get(k).push([pitch, roll]) }
console.log(`${all.length} poses, ${all.filter(m => m.s).length} unsteady`)
for (const [k, v] of [...bins].sort((a, b) => a[0] - b[0])) if (v.length > 20) console.log(`${String(k).padStart(5)} degrees: pitch ${(v.reduce((a, r) => a + r[0], 0) / v.length).toFixed(1).padStart(6)}, roll ${(v.reduce((a, r) => a + r[1], 0) / v.length).toFixed(1).padStart(6)}   (${v.length})`)
process.exit(0)
