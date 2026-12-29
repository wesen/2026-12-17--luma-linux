// Finished prints for scenes that show an exposure: trace each of them with the processor, develop it, and save it as its poster.
// node test/finish.mjs name name …      PATHS=112 (for each place where light is followed), EVERY=1.5, WIDTH=1200, KEEP=1 (develop light that has been traced before), HIDDEN=1 (the same, but with new hidden pictures, after a change of the strokes. That takes seconds)
// This takes minutes for each picture. A log says how long, and test/trace.mjs says more about the way.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
const names = process.argv.slice(2), W = +(process.env.WIDTH ?? 1200), H = Math.round(W * .625), PATHS = +(process.env.PATHS ?? 112), raw = process.env.RAW ?? path.join(os.tmpdir(), 'true-light/final'), out = path.join(raw, 'png')
fs.mkdirSync(raw, { recursive: true })
// The light of one file, and the hidden pictures of another one.
export const mixed = (light, own) => { const a = fs.readFileSync(light), b = fs.readFileSync(own), end = f => 16 + 48 * f.readInt32LE(0) * f.readInt32LE(4); return Buffer.concat([a.subarray(0, end(a)), b.subarray(end(b))]) }
const walks = JSON.parse(fs.readFileSync('test/walks.json'))
const ready = names.filter(n => {
  const have = fs.existsSync(`${raw}/${n}.out`), only = process.env.HIDDEN && have, to = only ? path.join(raw, 'hidden') : raw; if (process.env.KEEP && have) return true
  const t = Date.now(), walk = walks[n], r = spawnSync('node', ['test/trace.mjs', path.join(raw, 'last.png'), String(W), String(only ? 1 : PATHS), '1', `src/demos/${n}.js${walk?.orbit?.turn ? ':' + walk.orbit.turn + ':' + (walk.orbit.tilt ?? 0) : ''}`], { env: { ...process.env, RAW: to, T: process.env.T ?? '1.7', EVERY: process.env.EVERY ?? '1.5' }, encoding: 'utf8', maxBuffer: 1e8 })
  const line = r.stdout.split('\n').find(l => l.startsWith(n)) ?? r.stderr.slice(-400); console.log(line, `(${Math.round((Date.now() - t) / 1000)} s)`); if (only && !/FAILED/.test(line)) fs.writeFileSync(`${raw}/${n}.out`, mixed(`${raw}/${n}.out`, `${to}/${n}.out`)); return !/FAILED/.test(line) && fs.existsSync(`${raw}/${n}.out`)
})
if (ready.length) {
  console.log(execFileSync('node', ['test/develop.mjs', raw, path.join(raw, 'all.png'), process.env.PRESS ?? 'own', ready.join()], { env: { ...process.env, ONE: out }, encoding: 'utf8' }).split('\n').filter(l => /paths|error|page/.test(l)).join('\n'))
  for (const n of ready) { execFileSync('python3', ['-c', `from PIL import Image;import os;i=Image.open('${out}/${n}.png').convert('RGB');f='site/posters/${n}.webp';i.save(f,quality=84,method=6);os.path.getsize(f)>210000 and i.save(f,quality=66,method=6)`]); console.log(n, fs.statSync(`site/posters/${n}.webp`).size >> 10, 'KB') }
}
