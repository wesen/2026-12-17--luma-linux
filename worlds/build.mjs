// Builds the page in the glasses. The library reads the text of lambdas, and it names things after themselves,
// so nothing may be renamed or shortened: no minify.
import {cp} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
process.chdir(import.meta.dirname)
const OUT = process.argv[2] ?? 'web/build'                    // another folder keeps the page that somebody is using as it is
await build({
  entryPoints: {world: 'luma/world.ts'}, bundle: true, minify: false, keepNames: false, format: 'esm', target: 'chrome120', outdir: OUT, logLevel: 'warning',
  alias: {three: resolve('vendor/three.module.min.js')},
})
await cp('luma/world.css', OUT + '/world.css'); await cp('../viture-web3d/web/optics.css', OUT + '/optics.css')
