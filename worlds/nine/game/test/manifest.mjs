// Which files of dist/ have changed since the last publish? (node build.mjs, node pack.mjs)
// node test/manifest.mjs          lists them as arguments for the publish
// node test/manifest.mjs save     remembers the present state as published
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
const now = Object.fromEntries(walk('dist').map(f => [path.relative('dist', f), createHash('sha256').update(fs.readFileSync(f)).digest('hex')])), file = 'test/published.json'
const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}
if (process.argv[2] === 'save') { fs.writeFileSync(file, JSON.stringify(now, null, 1)); console.log('remembered', Object.keys(now).length, 'files') }
else {
  const changed = Object.keys(now).filter(f => now[f] !== before[f]), gone = Object.keys(before).filter(f => !now[f])
  console.log(JSON.stringify(changed.map(f => ({ as: f, path: path.resolve('dist', f) })))); console.log('remove', JSON.stringify(gone)); console.log(changed.length, 'changed,', gone.length, 'gone,', (changed.reduce((s, f) => s + fs.statSync(path.join('dist', f)).size, 0) / 1e6).toFixed(1) + ' MB')
}
