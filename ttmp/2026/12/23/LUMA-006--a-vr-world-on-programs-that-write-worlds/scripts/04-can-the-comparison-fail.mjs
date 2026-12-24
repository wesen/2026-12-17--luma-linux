import {readFile, writeFile} from 'node:fs/promises'
import {open, root} from '/home/manuel/code/wesen/2026-12-17--luma-linux/worlds/test/browser.mjs'
const b=await open(); const code=await readFile(root+'/scenes/garden23-1.js','utf8')
const r=await b.page.evaluate(async code=>{const B=window.bench,o=await B.build(code),A=B.picture(o,960,600,true).slice();const url=o.canvas.toDataURL('image/jpeg',.9)
  let mean=0;for(let i=0;i<A.length;i+=4)mean+=A[i+1];mean/=A.length/4
  // break the depths a little: everything 5 cm nearer
  const keep=o.stage.depth.vertexShader;o.stage.depth.vertexShader=keep.replace('gl_Position=','gl_Position=vec4(0.,0.,-.0005,0.)+');o.stage.depth.needsUpdate=true
  const broken=B.differ(A,B.picture(o,960,600,true));return {mean,broken,url}},code)
await writeFile('/tmp/claude-1000/s/612255036389/scratchpad/sweep/garden.jpg',Buffer.from(r.url.split(',')[1],'base64'))
console.log('mean',r.mean,'with broken depths',r.broken,b.wrong);await b.close();process.exit(0)
