// Builds the page in the glasses. The library reads the text of lambdas, and it names things after themselves,
// so nothing may be renamed or shortened: no minify.
//   node build.mjs [folder]             the page in the glasses
//   node build.mjs --page [file.html]   the same program as one file, for a window: no glasses, no server, no network
import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import {dirname, resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
process.chdir(import.meta.dirname)
const PAGE = process.argv[2] === '--page', OUT = process.argv[PAGE ? 3 : 2] ?? (PAGE ? 'dist/the-long-waking.html' : 'web/build')                    // another folder keeps the page that somebody is using as it is
const {outputFiles} = await build({
  entryPoints: {world: 'luma/world.ts', ...(!PAGE && {visits:'luma/visits.js', options:'luma/visit-options.js'})}, bundle: true, minify: false, keepNames: false, format: 'esm', target: 'chrome120', outdir: PAGE ? 'dist' : OUT, write: !PAGE, logLevel: 'warning',
  plugins: PAGE ? [] : [{name:'shared-three',setup(b) {
    b.onResolve({filter:/^(three|.*\/three\.module\.min\.js)$/}, () => ({path:'./visits/vendor/three.module.min.js',external:true}))
  }}],
  alias: {three: resolve('vendor/three.module.min.js')},
})
if (PAGE) {
  const text = file => readFile(file, 'utf8'), [html, css, code, mine, three] = [await text('web/window.html'), await text('luma/window.css'), outputFiles[0].text, await text('../LICENSE'), await text('licenses/three.txt')]
  let built = ''; try { built = execFileSync('git', ['log', '-1', '--format=%cI'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim() } catch { /* Without git, the title says nothing about the version. */ }
  // Inside a page, the end of a script is found by its letters alone, wherever they are.
  const parts = {built, css, code: code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'), cover: 'data:image/jpeg;base64,' + (await readFile('web/cover.jpg')).toString('base64'), licenses: [mine, 'three.js\n' + three, 'compiler-toolkit: MIT, the same terms as above. https://github.com/go-go-golems/compiler-toolkit'].join('\n\n').replace(/--+>?/g, '-')}
  await mkdir(dirname(resolve(OUT)), {recursive: true}); await writeFile(OUT, html.replace(/\{\{(\w+)\}\}/g, (_, name) => parts[name]))
  console.log(`${resolve(OUT)}: ${((await readFile(OUT)).length / 1e6).toFixed(1)} MB`)
} else {
  await mkdir(OUT+'/visits/vendor',{recursive:true})
  await cp('vendor/three.module.min.js',OUT+'/visits/vendor/three.module.min.js')
  // The visits to the book load the library file by file, because its workers and its sound have addresses of their own.
  await cp('vendor/ctk.min.js',OUT+'/visits/vendor/ctk.min.js')
  await rm(OUT+'/visits/lib',{recursive:true,force:true}); await cp('lib',OUT+'/visits/lib',{recursive:true})
  await cp('luma/window.css',OUT+'/window.css')
  await cp('luma/world.css', OUT + '/world.css'); await cp('../viture-web3d/web/optics.css', OUT + '/optics.css') }
