// Bends down to one of your things and looks at it from close, from the trail. From worlds/:  node studio/bend.mjs <name> ...
// <name> is a name in the `things` of a chapter. If there are several with this name, it looks at all of them. The picture is ../tmp/bend.jpg.
// Nobody has to work out where a camera stands and where it looks. Somebody who picks things up does not think about that either.
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, rmSync} from 'node:fs'
import {places} from '../luma/places/index.js'

const names = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, tmp = root + '../tmp', out = tmp + '/bend'
const all = Object.values(places).flatMap(p => (p.things ?? []).map(([name, [m, a]]) => ({name, m, a}))), found = names.flatMap(n => { const ones = all.filter(t => t.name === n); if (!ones.length) console.log(`There is no '${n}' in the things of any chapter.`); return ones })
if (!found.length) { console.log('usage: node studio/bend.mjs <name of a thing> ...'); process.exit(1) }
const EYES = 1.65, LOW = .75          // how far one bends down
const poses = found.map(({m, a}) => {
  const me = Math.max(-.7, Math.min(.7, a)), at = m - 1.5, far = Math.hypot(1.5, a - me), deg = x => (x * 180 / Math.PI).toFixed(0)
  return [at.toFixed(1), deg(Math.atan2(a - me, 1.5)), deg(-Math.atan2(EYES - LOW - .15, far)), me.toFixed(2), -LOW].join(':')
})
mkdirSync(tmp, {recursive: true}); rmSync(out, {recursive: true, force: true})
const said = execFileSync('node', ['studio/look.mjs', out, '--friend', ...poses], {cwd: root, encoding: 'utf8'}); if (/FAILED/.test(said)) { console.log(said); process.exit(1) }
const labels = found.flatMap((t, i) => ['-label', `${t.name}, at ${t.m}`, `${out}/${poses[i].replaceAll(':', '_')}.jpg`]).filter(f => !f.endsWith('.jpg') || existsSync(f))
execFileSync('montage', [...labels, '-tile', found.length > 4 ? '4x' : '2x', '-geometry', found.length > 4 ? '560x350+4+4' : '900x563+4+4', '-background', '#222', '-fill', 'white', '-quality', '88', tmp + '/bend.jpg'])
console.log('Look at it: ../tmp/bend.jpg')
