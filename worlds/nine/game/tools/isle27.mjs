// The three maps in "An island of your own" (src/ch27/large.html): two new regions, first among ours, then with a rule for their number, and at last with a shape for their places.
// node tools/isle27.mjs writes site/figs/isle27.webp. The regions come from the program of the scene (src/demos/isle27-3.js), so run it again when that has changed. No island is made, only plans. Some seconds.
import '../site/lib/even.js'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import * as R from '../site/lib/reverie.js'
const { layout, drawnPlan } = R, SIDE = 480, GAP = 14
// What the program hands to island({ … }).
export function given(file = new URL('../src/demos/isle27-3.js', import.meta.url)) { let got = null; const all = { ...R, island: o => { got = o; return {} } }; new Function(...Object.keys(all), 'show', `{${fs.readFileSync(file, 'utf8')}\n}`)(...Object.values(all), () => {}); return got }
export function maps() {
  const { plan, seed } = given(), first = among(plan); return [first.at(seed), first.rules({ island: plan.table.island }).at(seed), plan.at(seed)]
}
// The same regions in the usual family: no rule and no shape of their own.
const among = plan => plan.regions.filter(name => !layout().regions.includes(name)).reduce((g, name) => g.region(plan.of(name)), layout())
if (process.argv[1]?.endsWith('isle27.mjs')) {
  const W = 3 * SIDE + 2 * GAP, px = Buffer.alloc(W * SIDE * 3, 255); maps().forEach((p, k) => { console.log(k + 1, p.places.map(q => q.key).join(' '), p.shape); const m = drawnPlan(p, { width: SIDE, spring: false, drift: .55 }); for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) for (let c = 0; c < 3; c++) px[3 * (y * W + k * (SIDE + GAP) + x) + c] = m.px[4 * (y * SIDE + x) + c] })
  const raw = `/tmp/isle27-${process.pid}.raw`; fs.writeFileSync(raw, px); execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nim=Image.frombytes("RGB",(int(sys.argv[2]),int(sys.argv[3])),open(sys.argv[1],"rb").read())\nim.save(sys.argv[4],quality=88,method=6)', raw, `${W}`, `${SIDE}`, new URL('../site/figs/isle27.webp', import.meta.url).pathname]); fs.unlinkSync(raw)
}
