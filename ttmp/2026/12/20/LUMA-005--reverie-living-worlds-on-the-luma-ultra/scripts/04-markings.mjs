import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/sensor-lab/node_modules/playwright-core/index.mjs'
import {writeFileSync} from 'node:fs'
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true, args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
for (const [label,port] of [['before',8131],['after',8132]]) {
  const p = await browser.newPage({viewport:{width:900,height:600}}); p.on('pageerror',e=>console.log('PAGEERROR',e.message)); p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))console.log(label,m.text().slice(0,400))})
  await p.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:813\d|data:|blob:)/.test(r.request().url())?r.continue():r.abort())
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(()=>window.__spike?.engine); await p.waitForTimeout(500)
  const r = await p.evaluate(async () => {
    const res=[],strip=[]
    for (const realm of [0,1]) {
      Reverie.visit(realm); await new Promise(r=>setTimeout(r,500)); const E=__spike.engine,s={...__spike.state}; for(let i=0;i<400&&(i<3||E.loading);i++)E.ensure(s)
      E.draw(s,10,__spike.poseFor(s,640,360),640,360)
      const pick=new Map(); if(realm===0)E.sightings.slice(0,2).forEach((c,i)=>c.members.slice(0,2).forEach((b,j)=>pick.set('animal '+i+j,b.rig.mesh)))
      E.world.traverse(m=>{if(m.isMesh&&['Radial canals · trailing silk','Swept fins','Pith','Calyx'].includes(m.name)&&![...pick.keys()].includes(m.name))pick.set(m.name,m)})
      for (const [name,m] of pick) {
        const a=E.alone(m,[500,3,500]),b=E.alone(m,[500.43,3,500.29]); let lit=0,moved=0,sum=0
        for(let i=0;i<a.length;i+=4){if(a[i]+a[i+1]+a[i+2]+b[i]+b[i+1]+b[i+2]===0)continue;lit++;const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));sum+=d;if(d>12)moved++}
        res.push(`${name}: ${(100*moved/lit).toFixed(1)}% of pixels changed, mean ${(sum/lit).toFixed(1)}`)
        if(name==='animal 00'||name==='animal 01')strip.push(a,b)
      }
    }
    const c=document.createElement('canvas');c.width=360*strip.length;c.height=360;const x=c.getContext('2d')
    strip.forEach((a,i)=>{const im=x.createImageData(360,360);for(let j=0;j<360;j++)im.data.set(a.subarray(j*1440,(j+1)*1440),(359-j)*1440);for(let k=3;k<im.data.length;k+=4)im.data[k]=255;x.putImageData(im,360*i,0)})
    return {res,png:c.toDataURL('image/jpeg',.92)}
  })
  console.log(label+'\n  '+r.res.join('\n  ')); writeFileSync(`${process.argv[2]}/pin-${label}.jpg`,Buffer.from(r.png.split(',')[1],'base64')); await p.close()
}
await browser.close()
