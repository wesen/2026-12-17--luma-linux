import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(resolve('package.json'))('playwright-core')
const [file,library]=process.argv.slice(2)
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true})
try{
 const p=await b.newPage()
 await p.addScriptTag({path:library})
 await p.evaluate(()=>mermaid.initialize({startOnLoad:false}))
 for(const [i,match] of [...readFileSync(file,'utf8').matchAll(/```mermaid\n([\s\S]*?)```/g)].entries()){
   const size=await p.evaluate(async ([code,id])=>{
     const {svg}=await mermaid.render(id,code)
     document.body.innerHTML=svg
     return document.querySelector('svg').getAttribute('viewBox')
   },[match[1],'diagram'+i])
   console.log(match[1].split('\n')[0],size)
 }
}finally{await b.close()}
