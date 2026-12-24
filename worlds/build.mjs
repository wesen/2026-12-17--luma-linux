// Builds the page in the glasses. The library reads the text of lambdas, and it names things after themselves,
// so nothing may be renamed or shortened: no minify.
import {cp} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
process.chdir(import.meta.dirname)
await build({
  entryPoints: {world: 'luma/world.ts'}, bundle: true, minify: false, keepNames: false, format: 'esm', target: 'chrome120', outdir: 'web/build', logLevel: 'warning',
  alias: {three: resolve('vendor/three.module.min.js')},
})
await cp('luma/world.css', 'web/build/world.css'); await cp('../viture-web3d/web/optics.css', 'web/build/optics.css')
