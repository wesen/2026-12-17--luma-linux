// From worlds/, draw the same complete set of tiles before and after. Leave the input demos alone.
// --base checks against 2963983 with the same drawing order. Otherwise use the old book like pixels.mjs.
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {open,root} from '../../../../../../worlds/test/browser.mjs'
const args=process.argv.slice(2), base=args[0]==='--base'
if(base)args.shift()
const b=await open({old:base?root:args.shift()})
try{
  if(base)await b.page.route('**/old/lib/stage.js',r=>r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','2963983:worlds/lib/stage.js'])}))
  await b.page.evaluate(async ()=>{
    for (const lib of ['/lib','/old/lib']){
      const {Tiler}=await import(lib+'/tiles.js'), original=Tiler.prototype.step
      Tiler.prototype.step=function(){return original.call(this,Infinity)}
    }
  })
  for(const path of args) {
    const result=await b.page.evaluate(async ([code,base])=>{
      const b=window.bench
      async function draw(lib,ordered){
        const one=await b.build(code,{lib})
        try {
          const pixels=b.picture(one,960,600,ordered).slice()
          return {pixels,tiles:one.session.tiler?.count,waiting:one.session.tiler?.waiting}
        }finally{b.drop(one)}
      }
      const a=await draw('/lib',true),z=await draw('/old/lib',base)
      return {tiles:[a.tiles,z.tiles],waiting:[a.waiting,z.waiting],changedBytes:a.pixels.reduce((n,q,i)=>n+(q!==z.pixels[i]),0),...b.differ(a.pixels,z.pixels)}
    },[await readFile(path,'utf8'),base])
    console.log(path,result)
    if(result.share>.002 || base && result.changedBytes)process.exitCode=1
  }
  if(b.wrong.length)throw Error(b.wrong.join('\n'))
}finally{await b.close()}
process.exit()
