// Builds the two pages: the view in the glasses and the remote on the laptop.
// Reverie's engine is a set of source fragments. They are joined here the way
// ../build.mjs does it, and exported as one module.
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'

process.chdir(import.meta.dirname)
const read = name => readFile(`../src/${name}.js`, 'utf8')
const parts = ['base', 'world', 'geography', 'genes', 'skin', 'lifeplan', 'scene', 'haven', 'gait', 'body', 'experiment', 'tail']
const joined = (await Promise.all(parts.map(read))).join('\n')
if (!joined.includes('/*__EYES__*/')) throw Error('tail.js has no place for eyes.js')
const eyes = await read('eyes')
await mkdir('.build', {recursive: true})
await writeFile('.build/engine.js', joined.replace('/*__EYES__*/', () => eyes) + '\nexport {createReverieEngine, recipe, invent, lands}\n')
await build({
  entryPoints: {world: 'world.ts', remote: 'remote.ts'},
  bundle: true, minify: true, format: 'esm', target: 'chrome120', outdir: 'web/build', logLevel: 'warning',
  alias: {three: resolve('../src/three.cjs'), engine: resolve('.build/engine.js')},
})
await cp('../src/fonts.css', 'web/build/fonts.css')
for (let n = 0; n < 10; n++) await cp(`../art/w${n}.webp`, `web/build/w${n}.webp`)
