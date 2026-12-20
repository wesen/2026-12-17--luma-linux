import {build} from 'esbuild'
import {resolve} from 'node:path'

await build({
  entryPoints: {lab: 'ui/lab.tsx', view: 'ui/view.ts', camera: 'ui/camera.worker.ts'},
  bundle: true, minify: true, format: 'esm', target: 'chrome120', outdir: 'web/build',
  loader: {'.woff2': 'file'}, logLevel: 'warning',
  // The stereo renderer is shared with viture-web3d. Both must use one Three.js.
  alias: {three: resolve('node_modules/three')},
  define: {'process.env.NODE_ENV': '"production"'},
})
