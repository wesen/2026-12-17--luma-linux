const {open}=await import(process.argv[2]+'/test/browser.mjs'),b=await open()
try{console.log(await b.page.evaluate(async()=>{const{spot}=await import('/test/spot.js'),s=await spot('',[164]),{V,stage}=s,view={width:960,height:600,ipd:.063,x:0,y:0};s.go(164,view,.5);const out=[]
for(const start of [-1.5,-.75,0,.75,1.5])for(const dir of [1,-1]){let a=V.wayAt(dir>0?145:183),x=a.x+start*Math.cos(a.turn),z=a.z-start*Math.sin(a.turn),worst=0,m=dir>0?145:183,stuck=0
for(let k=0;k<2000&&(dir>0?m<183:m>145);k++){const t=V.wayAt(m+dir*2.5),tx=t.x+start*Math.cos(t.turn),tz=t.z-start*Math.sin(t.turn),l=Math.hypot(tx-x,tz-z);let nx=x+(tx-x)/l*.05,nz=z+(tz-z)/l*.05;for(const [p,q,r] of stage.scenery.solid(nx,nz)){const d=Math.hypot(nx-p,nz-q);if(d<r&&d>1e-6){worst=Math.max(worst,r-d);nx=p+(nx-p)*r/d;nz=q+(nz-q)*r/d}}
stuck+=Math.hypot(nx-x,nz-z)<.02;x=nx;z=nz;if(l<2.6||Math.hypot(V.wayAt(m+dir*.05).x-x,V.wayAt(m+dir*.05).z-z)<Math.hypot(V.wayAt(m).x-x,V.wayAt(m).z-z))m+=dir*.05}
out.push(`${dir>0?'forward':'back'} ${start}: reached ${m.toFixed(0)}, pushed ${worst.toFixed(2)} m, held ${stuck} steps`)}
return out.join('\n')}));console.log(b.wrong)}catch(e){console.log('FAILED',e.message.slice(0,600))}finally{await b.close()}process.exit()
