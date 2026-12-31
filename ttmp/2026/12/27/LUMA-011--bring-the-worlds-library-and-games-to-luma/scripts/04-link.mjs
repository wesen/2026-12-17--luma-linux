// Run from repo root with the extracted worlds-workspace as argument.
// Temporary tree only. Compare the real world.ts entry with a substituted lib.
import {mkdtempSync, cpSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {createRequire} from 'node:module'
const {build} = createRequire(resolve('worlds/package.json'))('esbuild')
const temp=mkdtempSync(join(tmpdir(),'luma011-'))
try {
  for (const p of ['worlds/luma','worlds/vendor','reverie/luma','viture-web3d/web/xr.js'])
    cpSync(p,join(temp,p),{recursive:true})
  for (const app of ['local','book','understorey','ninety-nine']) {
    const lib=join(temp,'worlds/lib')
    cpSync(app==='local'?'worlds/lib':resolve(process.argv[2],'source',app,'site/lib'),lib,{recursive:true})
    try {
      const r=await build({absWorkingDir:temp,entryPoints:['worlds/luma/world.ts'],format:'esm',bundle:true,write:false,target:'chrome120',logLevel:'silent',alias:{three:join(temp,'worlds/vendor/three.module.min.js')}})
      console.log(app,r.outputFiles[0].contents.length,'bytes',r.warnings.length,'warnings')
      for (const w of r.warnings) console.log(w.location?.file,w.text)
    } catch(e) {
      if (!e.errors) throw e
      for(const error of e.errors) console.log(app,error.location?.file,error.text)
    }
    rmSync(lib,{recursive:true})
  }
} finally {rmSync(temp,{recursive:true})}
