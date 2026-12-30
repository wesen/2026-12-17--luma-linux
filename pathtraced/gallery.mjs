// Draws the pictures of the gallery (gallery.json) into out/gallery/: node gallery.mjs [paths=200] [wide=1920] [names …]
// show.mjs gives them out at /gallery. A picture that is there already stays until its better version is finished.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
const HERE = new URL('.', import.meta.url).pathname, [paths = '200', wide = '1920', ...only] = process.argv.slice(2), list = JSON.parse(readFileSync(HERE + 'gallery.json')).filter(p => !only.length || only.includes(p.name)), run = (what, ...how) => execFileSync(what, how, { cwd: HERE, stdio: ['ignore', 'pipe', 'inherit'] }).toString()
mkdirSync(HERE + 'out/gallery', { recursive: true }); run('./build.sh', ...list.map(p => p.name))
for (const p of list) {
  const at = `out/gallery/${p.name}`; const said = run('./trace', `scenes/${p.name}`, at, paths, `W=${wide}`, `H=${wide * 5 / 8}`, ...p.light)
  for (const [from, to] of [[at, at], [at + '-comic', at + '-ink']]) {
    run('./develop', from + '.light', from + '.ppm'); run('python3', '-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "JPEG", quality=93, subsampling=0)', HERE + from + '.ppm', HERE + to + '.new')
    renameSync(`${HERE}${to}.new`, `${HERE}${to}.jpg`); rmSync(`${HERE}${from}.light`); rmSync(`${HERE}${from}.ppm`)
  }
  console.log(p.name, said.trim().split('\n').pop())
}
