const icons={"down": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"m6 9 6 6 6-6\"/></svg>", "left": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"m14.5 5-7 7 7 7\"/></svg>", "right": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"m9.5 5 7 7-7 7\"/></svg>", "sliders": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M3 7h3m5 0h10M3 17h10m5 0h3\"/><circle cx=\"8.5\" cy=\"7\" r=\"2.5\"/><circle cx=\"15.5\" cy=\"17\" r=\"2.5\"/></svg>", "dice": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><g transform=\"rotate(-17 12 12)\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"3\"/><g stroke=\"none\" fill=\"currentColor\"><circle cx=\"8\" cy=\"8\" r=\"1.4\"/><circle cx=\"16\" cy=\"16\" r=\"1.4\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\"/></g></g></svg>", "pause": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><g fill=\"currentColor\" stroke=\"none\"><rect x=\"6.5\" y=\"5\" width=\"3.8\" height=\"14\" rx=\"1.2\"/><rect x=\"13.7\" y=\"5\" width=\"3.8\" height=\"14\" rx=\"1.2\"/></g></svg>", "play": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M7 5v14l12-7Z\"/></svg>", "camera": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a1 1 0 0 1 1-1Z\"/><circle cx=\"12\" cy=\"13\" r=\"4\"/></svg>", "max": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5\"/></svg>", "min": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M9 4v5H4m11-5v5h5m-5 11v-5h5M4 15h5v5\"/></svg>", "reset": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M3 4v6h6M4 9a8.5 8.5 0 1 1 .1 7\"/></svg>", "menu": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M3 7h18M3 12h18M3 17h18\"/></svg>", "orbit": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><ellipse cx=\"12\" cy=\"12\" rx=\"10\" ry=\"4.6\" transform=\"rotate(-33 12 12)\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/></svg>", "close": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M6 6l12 12M6 18 18 6\"/></svg>", "book": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1v14\"/></svg>", "code": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"m7 6-5 6 5 6M17 6l5 6-5 6M14 3l-4 18\"/></svg>", "pen": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"m4 20 3-11 9-3 3 3-4 9-11 2 6-6m4-9 3-3 5 5-3 3\"/><circle cx=\"11.5\" cy=\"12.5\" r=\"2\"/></svg>", "soft": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M5 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M3 17a8 8 0 0 1 7-13\"/><path d=\"M6 14q6-7 14-4\"/></svg>", "up": "<svg viewBox=\"0 0 24 24\" class=\"ic\" aria-hidden=\"true\"><path d=\"M12 20V4m-7 7 7-7 7 7\"/></svg>"};

// The main canvas always uses Three.js. The grammar below it has its own small sketches.
let study=null,startView=vista(0);
const initial=recipe();
let state={...initial},clock=4.8,paused=RM,heroVisible=true,dirty=true,animLast=0,engine=null;
const atlas=$('#top'),screen=$('#world'),panel=$('#controls'),menu=$('#index'),edit=$('#seed-editor');
let roam=false,held=new Set(),lookPointers=new Map(),stick={x:0,z:0,id:null},walkTimer;
const touchUI=matchMedia('(any-pointer:coarse)').matches;
let phase=0,headBob=0;
let buildDue=0,terrainChanged=true,failed=false;
const height=1.89205;
function setup(){
 try{
    const context=screen.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
    if(!context)throw new Error('WebGL 2 unavailable');
    engine=createReverieEngine(window.THREE,screen,context);
 }catch(e){console.error(e);showFailure()}
}
function showFailure(){
  failed=true;$('#no-gpu').hidden=false;$('#explore').disabled=true;
}
screen.addEventListener('webglcontextlost',e=>{e.preventDefault();stopMotion();failed=true;report('Graphics paused. Waiting for WebGL…')});
screen.addEventListener('webglcontextrestored',()=>{if(engine){failed=false;engine.restore();terrainChanged=dirty=true;$('#no-gpu').hidden=true}});
function setSize(cv,w,h){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function buttonIcon(b,ic,name,shortcut){
  if(b.dataset.icon!==ic){b.innerHTML=icons[ic];b.dataset.icon=ic}
  b.setAttribute('aria-label',name);b.title=name+(shortcut?' ('+shortcut+')':'')
}
function report(s){const n=$('#toast');n.textContent=s;n.hidden=false;clearTimeout(n.timer);n.timer=setTimeout(()=>n.hidden=true,2000)}
function hint(s,duration=3500){
  const n=$('#tips');n.textContent=s;n.classList.add('show');clearTimeout(walkTimer);
  walkTimer=setTimeout(()=>n.classList.remove('show'),duration)
}
function changed(){
  return state.fly||['x','z','yaw','tilt','zoom','fov'].some(k=>abs(state[k]-startView[k])>.00002)
}
function updateViewButtons(){
   $('#home').hidden=!changed()&&!roam;
   $('#land').hidden=!state.fly;
   $('#walktext').textContent=roam?(state.fly?'Exit flight':'Exit walk'):'Walk';
   $('#walkkey').textContent=roam?'Esc':'WASD';
   $('#explore').setAttribute('aria-pressed',roam);
   $('#explore').title=roam?'Exit exploration (Esc)':'Explore in first person (Enter)';
   atlas.classList.toggle('roaming',roam)
}
function poseFor(s,w,h,bob=0){
  const f=2*Math.atan(Math.tan(s.fov*Math.PI/360)*max(1,1.32*h/max(w,1)))*180/Math.PI;
  return {x:s.x,y:s.y+bob,z:s.z,yaw:s.yaw,tilt:s.tilt,fov:min(102,f)}
}
let cap=touchUI?1160:1920,lag=0;
function dimensions(){
 const w=screen.clientWidth||innerWidth||960,h=screen.clientHeight||innerHeight||540;
 const scale=min(max(1.2,devicePixelRatio||1),cap/max(w,h),sqrt(2740000/(w*h)));
 return [max(2,Math.round(scale*w)),max(2,Math.round(scale*h))]
}
function prepareTerrain(){
  if(!engine||failed)return;
  engine.ensure(state);
  if(terrainChanged){
    if(!state.fly){
      const y=engine.floorY(state.x,state.z)+height;
      [state.x,state.z]=engine.constrain(state.x,state.z,y);
      state.y=engine.floorY(state.x,state.z)+height;
    }
    terrainChanged=false
  }
}
function drawMain(time){
  if(study&&!study.body){
     // Follow the moving colony only while observing an ecology study.
     // Free look remains under the visitor's control. Walk here releases it.
     const a=study.site,c=a.center;
     const gap=max(0,time-(study.followAt??time));study.followAt=time;
     const alpha=1-Math.exp(-min(gap,.16)*2.57);
     const angle=state.yaw,depth=5.47;
     state.x=mix(state.x,c.x+sin(angle)*depth,alpha);
     state.z=mix(state.z,c.z+cos(angle)*depth,alpha);
     state.y=mix(state.y,max(engine.floorY(state.x,state.z)+.65,c.y+2.65),alpha)
  }
  const [w,h]=dimensions();
  const pose=poseFor(state,w,h,headBob);
  if(study?.body)engine.plate(state,time,pose,w,h,study.site,study.orbit);
  else engine.draw(state,time,pose,w,h);
  if(study&&performance.now()-study.last>167)updateFacts();
  dirty=false
}
function invalidate(){dirty=true}

const pixels=new Map();
function stock(scale,style,mood){
 const key=[scale,style,mood].join();
 if(pixels.has(key))return pixels.get(key);
 const tile=surface(240,240),c=tile.getContext('2d'),im=c.createImageData(240,240),r=random(7385),b=style==='soft';
 for(let i=0;i<im.data.length;i+=4){
   const v=(r()+r()-1),y=v>0;
   im.data[i]=y?255:9;im.data[i+1]=y?247:12;im.data[i+2]=y?212:35;
   im.data[i+3]=abs(v)*(b?13:36)
 }
 c.putImageData(im,0,0);
 if(!b){
   const step=scale===2?5:4;
   c.fillStyle=mood===1?'#22053543':'#14203916';
   for(let y=0;y<240;y+=step)for(let x=0;x<240;x+=step){
     c.beginPath();c.arc(x+(y% (step*2)?step*.5:0),y,mood===1?1.03:.71,0,TAU);c.fill()
   }
 }
 pixels.set(key,tile);return tile
}
function paper(c,o){
 const cv=c.canvas,i=pid(o.mood),k=cv.width>1700?2:1;
 c.save();c.resetTransform();c.fillStyle=c.createPattern(stock(k,o.style,i===1?1:0),'repeat');c.fillRect(0,0,cv.width,cv.height);
 const grad=c.createRadialGradient(.51*cv.width,.39*cv.height,.15*cv.height,.5*cv.width,.48*cv.height,max(cv.width*.66,cv.height*.77));
 grad.addColorStop(0,'#ffefbf04');grad.addColorStop(.57,'#14283700');grad.addColorStop(1,'#020d234c');
 c.fillStyle=grad;c.fillRect(0,0,cv.width,cv.height);c.restore()
}
function hue(t,trip){return trip*(13*sin(t*.27)+4.5*sin(t*.83))}
function updateRange(el,decimals=2){
  el.style.setProperty('--part',100*(el.value-el.min)/(el.max-el.min)+'%');
  const out=document.getElementById(el.id.replace(/^h-/,'o-').replace(/^t-/,'ot-'));
  if(out)out.textContent=(+el.value).toFixed(decimals)+(el.id==='h-zoom'?'×':'')
}
function sync(){
  const i=pid(state.mood),m=palettes[i];
  $('#journey').textContent=lands[state.realm].name;$('#order').textContent=String(walked.size||1).padStart(2,'0');$('#name').textContent=m.name;
  $('#name').classList.toggle('long',m.name.length>12);
  $('#seed b').textContent=String(state.seed).padStart(4,'0');
  $('#seed b').style.fontSize=state.seed>999999?'11px':'';
  screen.setAttribute('aria-label','Explore '+m.name+' in 3D. '+(touchUI?'Use the left stick to walk and drag to look around.':'Press WASD to walk. Drag or use arrows to look. Press zero to return.'));
  $$('.thumb').forEach((e,n)=>e.setAttribute('aria-pressed',n===i));
  $$('[data-style]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===state.style));
  $$('input',panel).forEach(el=>{const k=el.id.slice(2);el.value=state[k];updateRange(el,k==='fireflies'?0:2)});
  updateViewButtons();
  buttonIcon($('#pause'),paused?'play':'pause',paused?'Play animation':'Pause animation','Space')
}

const limits={realm:[0,9],strain:[0,4294967295],tide:[-.6,1.3],relief:[.25,1.85],flux:[.3,2],branching:[0,1],seed:[0,4294967295],tempo:[.06,1.1],travel:[0,1.8],fireflies:[0,800],growth:[0,1],wind:[0,1],trip:[0,1],tilt:[-1.562,1.562],zoom:[.7,1.92],yaw:[-1e6,1e6],x:[-1000000,1000000],y:[.29,38],z:[-1000000,1000000],fov:[24,95]};
function normalize(patch){
 if(!patch||typeof patch!=='object')throw new TypeError('Supply settings as an object');
 const out={};
 for(let [k,v] of Object.entries(patch)){
   if(k==='pitch')k=v>1.57?'y':'tilt';
   if(k==='mood'){
     if(typeof v==='number'&&palettes[v])v=slug(palettes[v].name);
     if(typeof v!=='string'||pid(v)<0)throw new RangeError('Unknown atmosphere '+v)
   }else if(k==='style'){
     if(!['ink','soft'].includes(v))throw new RangeError('Choose ink or soft')
   }else if(k==='fly'){
     if(typeof v!=='boolean')throw new TypeError('fly is a boolean')
   }else if(Object.hasOwn(limits,k)){
     if(!Number.isFinite(v))throw new TypeError(k+' requires a finite number');
     v=sat(v,...limits[k]);if(['seed','strain','realm','fireflies'].includes(k))v=Math.round(v)
   }else throw new RangeError('Unknown parameter '+k);
   out[k]=v
 }
 if('y' in out&&!('fly' in out))out.fly=true;
 return out
}
function tune(patch,quick=false){
   const changes=normalize(patch);
   if('realm' in changes)startView=vista(changes.realm);
   if(['seed','growth',...Object.keys(baseLaw)].some(k=>k in changes&&changes[k]!==state[k])){
      terrainChanged=true;buildDue=quick?performance.now()+145:0
   }
   if(['x','y','z','fly'].some(k=>k in changes))terrainChanged=true;
   Object.assign(state,changes);
   loadNotes();state.mood=slug(palettes[worldBook().at(state.x,state.z).kind].name);
   if('mood' in changes&&!('x' in changes||'z' in changes)&&changes.mood!==state.mood)markBiome(pid(changes.mood));
   if('fov' in changes)settleFov=false;
   sync();invalidate();stereoNeeded=true;
   return Object.freeze({...state})
}
function home(){if(study){finishStudy(true);return}stopMotion();endWalk();removeBearing();tune(startView)}
function toggle(){paused=!paused;sync();if(study)updateFacts();dirty=true}
function reseed(){
 if(study)finishStudy(true);
 let v=floor(Math.random()*9999);if(v===state.seed)v=(v+1)%10000;
 tune({seed:v});report('Seed '+v);if(!RM&&$('#reroll svg')?.animate)$('#reroll svg').animate([{rotate:'0deg'},{rotate:'180deg'}],{duration:360})
}
function codeFor(s){
 const {mood,seed,style,x,y,z,yaw,tilt,zoom,fov,fly,...params}=s;
 const k=n=>+n.toFixed(6);
 return "Reverie.world()\n  .seed("+seed+")\n  .style('"+style+"')\n  .params("+JSON.stringify(params)+")\n  .camera("+JSON.stringify({x:k(x),y:k(y),z:k(z),yaw:k(yaw),tilt:k(tilt),fov:k(fov),zoom:k(zoom),fly})+")\n  .run()"
}


async function copyText(t){
 try{await navigator.clipboard.writeText(t);return true}catch(e){
   const el=document.createElement('textarea');el.value=t;el.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.append(el);
   el.select();let success=false;try{success=document.execCommand('copy')}catch{}el.remove();return success
 }
}

// Reuse a single context for all renditions, then restore the visitor's view.
function blit(cv,s,t,pose=null,left=0,width=cv.width){
 if(!engine||failed)throw new Error('WebGL 2 required');
 if(!width||!cv.height||cv===screen)throw new TypeError('Supply a separate nonempty canvas');
 const c=cv.getContext('2d');
 if(!c)throw new TypeError('Target requires a 2D canvas');
 engine.ensure(s);
 if(!pose&&!s.fly)s.y=engine.floorY(s.x,s.z)+height;
 engine.draw(s,t,pose||poseFor(s,width,cv.height),width,cv.height);
 c.save();c.resetTransform();c.drawImage(screen,left,0,width,cv.height);c.restore()
}
function renderTo(cv,settings={},time=0){
 const s={...initial,...normalize(settings)};
 try{blit(cv,s,time)}finally{if(engine&&!failed){prepareTerrain();drawMain(clock)}}
 return cv
}
async function capture(){
 if(failed||!engine)return;
 const s={...state},w=screen.clientWidth,h=screen.clientHeight,ratio=min(3,3000/max(1,w,h)),t=clock;
 report('Rendering frame…');
 await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
 try{
   const out=surface(w*ratio,h*ratio);
   if(study?.body){
     engine.plate(s,t,poseFor(s,out.width,out.height),out.width,out.height,study.site,study.orbit);
     out.getContext('2d').drawImage(screen,0,0);drawMain(t)
   }else renderTo(out,s,t);
   const blob=await new Promise(ok=>out.toBlob(ok,'image/png'));
   if(!blob){report('This browser could not export a PNG.');return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Reverie-'+s.mood+'-'+s.seed+'.png';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);report('Frame saved · '+out.width+' × '+out.height);return blob
 }catch(e){console.error(e);report('Frame export unavailable')}
}
function builder(s,regionName=null){
   const next=patch=>builder({...s,...normalize(patch)},patch.mood??regionName);
   return Object.freeze({
     seed:value=>next({seed:value}),atmosphere:mood=>next({mood}),style:style=>next({style}),
     params:next,camera:next,compile:()=>Object.freeze({...s}),
     run:()=>{visitSettings(s);if(regionName!==null)markBiome(pid(regionName));atlas.scrollIntoView();return window.Reverie}
   })
}
window.Reverie=Object.freeze({
  world:(mood=null)=>mood===null?builder({...initial}):builder({...initial,...normalize({mood})},mood),
  presets:Object.freeze(palettes.map(p=>slug(p.name))),get:()=>Object.freeze({...state}),
  worlds:Object.freeze(lands.map(a=>Object.freeze({...a}))),
  studies:Object.freeze(lessons.map(([title,key,min,max,step],i)=>Object.freeze({id:i+1,title,key,min,max,step,realm:cases[i].realm,x:cases[i].x,z:cases[i].z}))),
  visit:(realm=0,seed)=>visitSettings(recipe(realmNumber(realm),seed)),
  invent:(seed=newNumber(),fixed)=>invent(normalize({seed}).seed,fixed===undefined?-1:realmNumber(fixed)),
  generate:(seed,fixed)=>visitSettings(window.Reverie.invent(seed,fixed)),
  study:(id,value,target)=>openStudy(id,value,target),walkHere:()=>walkStudy(),
  get specimen(){return study?JSON.parse(JSON.stringify(study.site.members[study.member].plan)):null},
  set:patch=>{normalize(patch);finishStudy();return tune(patch)},reset:()=>{visitSettings(initial);return window.Reverie.get()},home,pause:()=>{if(!paused)toggle()},play:()=>{if(paused)toggle()},
  toCode:()=>codeFor(state),save:capture,renderTo,
  biomeAt:(x=state.x,z=state.z)=>{const c=worldBook().at(x,z);return Object.freeze({name:palettes[c.kind].name,x,z,elevation:engine&&engine.geography?.stamp===landKey(state)?engine.floorY(x,z):c.y,weights:c.w})},
  find:(mood)=>{const v=normalize({mood}).mood,o=worldBook().find(state.x,state.z,pid(v));return o?Object.freeze({x:o.x,z:o.z,name:palettes[o.kind].name}):null},
  mark:setBearing,clearMarker:removeBearing,
  get waypoint(){return targetPoint?Object.freeze({...targetPoint}):null},
  lifeAt(x=state.x,z=state.z){
    if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('Use finite world coordinates.');
    return designColony(worldBook(),floor(x/16),floor(z/16))
  },
  get nearby(){
    return (engine?.sightings||[]).map(a=>{
       const {plan,stage,edge,observed}=a,ox=16*plan.i+8,oz=16*plan.j+8;
       const toWorld=q=>({x:q.x+ox,y:q.y,z:q.z+oz});
       return {x:a.center.x,z:a.center.z,home:{x:plan.X,z:plan.Z},key:a.key,network:plan.network,stage,edge,exchanges:observed,visits:{...a.visits},distance:a.contact,
         members:a.members.map(b=>({name:b.plan.name,id:b.plan.s,position:toWorld(b.position),organ:toWorld(b.socket),action:b.action,activity:b.task,velocity:{x:b.velocity.x,z:b.velocity.z},
           anatomy:{...b.rig.stats},reserves:Object.fromEntries(plan.goods.map((g,j)=>[g.name,b.charge[j]]))})),
         relationships:plan.relationships.map((r,k)=>({...r,...a.flows[k],resource:plan.goods[r.offer].name,receivedBy:plan.species[r.to].name}))}
    }).sort((a,b)=>hypot(a.x-state.x,a.z-state.z)-hypot(b.x-state.x,b.z-state.z))
  },
  get journal(){return JSON.parse(JSON.stringify(recent))},
  get stream(){return engine?.stats},
  get scene(){return engine?.world},get camera(){return engine?.camera}
});

let openPanel=null,opener=null;
function show(el=null,btn=null){
  let old=openPanel;
  if(old===shelf)$$('[data-launch]').forEach(b=>b.setAttribute('aria-expanded','false'));
  if(old){old.hidden=true;opener?.setAttribute('aria-expanded','false')}
  openPanel=el===old?null:el;opener=btn;
  if(openPanel){stopMotion();openPanel.hidden=false;btn?.setAttribute('aria-expanded','true')}
  $('#tips').classList.remove('show')
}
for(let [id,el] of [['#tune',panel],['#seed',edit],['#examples',menu],['#menubtn',menu]])$(id).onclick=e=>{
  show(el,e.currentTarget);
  if(openPanel===edit){$('#seed-val').value=state.seed;$('#seed-val').select()}
};
document.addEventListener('pointerdown',e=>{if(openPanel&&!openPanel.contains(e.target)&&!opener?.contains(e.target))show()});
$('#close-tune').onclick=()=>{show();$('#tune').focus()};
$$('a',atlas).forEach(a=>a.addEventListener('click',()=>show()));
$('#seed-editor').onsubmit=e=>{e.preventDefault();if(study)finishStudy(true);tune({seed:Number($('#seed-val').value)});show()};
$('#reroll').onclick=reseed;
$('#shuffleWorld').onclick=()=>{show();reseed()};
$('#editWorld').onclick=()=>{show();$('#seed').click()};
$('#pause').onclick=toggle;
$('#capture').onclick=capture;
$('#defaults').onclick=()=>tune({growth:1,fireflies:500,wind:.35,trip:.35,tempo:.31,travel:1,style:'ink',zoom:1});
$('#copy-code').onclick=async()=>report(await copyText(codeFor(state))?'Scene code copied':'Clipboard unavailable');
$('#home').onclick=home;
$$('input',panel).forEach(el=>{el.oninput=()=>tune({[el.id.slice(2)]:+el.value},true)});
$$('[data-style]').forEach(b=>b.onclick=()=>tune({style:b.dataset.style}));
$('#run-world').onclick=()=>Reverie.world().seed(42).style('ink').params({realm:2,wind:.62,fireflies:640}).camera({x:1.5,z:7.7,yaw:-.56,tilt:-.06,fov:60}).run();
let idle;
function activity() {
  if(atlas.classList.contains('immersive')){
    atlas.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>atlas.classList.add('idle'),2350)
  }
}
function immerse(on){
  atlas.classList.toggle('immersive',on);atlas.classList.toggle('full',on&&!document.fullscreenElement);
  document.body.style.overflow=on?'hidden':'';
  buttonIcon($('#expand'),on?'min':'max',on?'Exit full screen':'Full screen','F');if(on)activity()
}
async function fullscreen(){
  show();
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(atlas.classList.contains('immersive')){immerse(false);return}
  try{await atlas.requestFullscreen()}catch{}immerse(true)
}
document.addEventListener('fullscreenchange',()=>immerse(!!document.fullscreenElement));
$('#expand').onclick=fullscreen;
atlas.addEventListener('pointermove',activity);atlas.addEventListener('pointerdown',activity);

// Field tools only observe the landscape. Chart markers supply a bearing,
// never a change of camera or a world swap.
const field=$('#field'),chart=$('#chart'),mapBtn=$('#mapButton'),journalBtn=$('#journalButton');
let loggedSeed=null,recent=[],catalog=new Map(),walked=new Set(),targetPoint=null,eventTimer,lastEvent=0,paperMap=null,fieldMode='',pendingRegion=-1;
let bookGeo=null,visitedName='',focusAnimal=null,studiedAt=0;
const offsetText=(x,z)=>Math.round(abs(x))+(x<0?' W':' E')+'  ·  '+Math.round(abs(z))+(z>0?' S':' N');
function worldBook(){
 if(bookGeo?.stamp!==landKey(state))bookGeo=geography(state.seed,state);
 return bookGeo
}
function journalKey(){return 'reverie.worlds.v2.'+landKey(state)}
function saveNotes(){
 // Keep the notes longer than the paintings and bound retained memory.
 if(recent.length>360)catalog.delete(recent.pop().key);
 for(let i=35;i<recent.length;i++)recent[i].plates=null;
 for(let n of [35,8,0]){
   try{
      const notes=recent.map((m,i)=>i<n?m:{...m,plates:null});
      localStorage.setItem(journalKey(),JSON.stringify({recent:notes,walked:[...walked]}));return
   }catch{}
 }
}
function loadNotes(){
  if(loggedSeed===landKey(state))return;
  focusAnimal=null;targetPoint=null;paperMap=null;loggedSeed=landKey(state);recent=[];walked=new Set();visitedName='';catalog.clear();
  try{
    const item=JSON.parse(localStorage.getItem(journalKey()));
    if(item?.recent&&Array.isArray(item.recent)){
       recent=item.recent.filter(a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&palettes[a.biome]&&typeof a.name==='string'&&typeof a.detail==='string'&&typeof a.key==='string'&&Array.isArray(a.forms)&&a.forms.length>=2&&a.forms.length<=5&&a.forms.every(q=>typeof q?.name==='string'&&typeof q.habit==='string'&&typeof q.anatomy==='string')&&Array.isArray(a.links)&&a.links.every(q=>typeof q?.text==='string')).slice(0,360);
       walked=new Set(item.walked.filter(k=>Number.isInteger(k)&&k>=0&&k<8))
    }
  }catch{}
  for(let n of recent)catalog.set(n.key,n);
  $('#count').textContent=recent.length;
  $('#sighted').hidden=true
}
function sketch(data,alt=''){
 const img=document.createElement('img');
 if(typeof data==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(data)){
    img.src=data;img.alt=alt;return img
 }
 const shape=document.createElement('span');
 shape.innerHTML='<svg viewBox="0 0 48 48" class="glyph" fill="none" stroke="#f4db99" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45" aria-hidden="true"><path d="M2 34l14-22 7 11 8-16 15 27ZM13 18l3 3 3-4m7 1 6 2 4-3M6 39h36m-27 5h16"/></svg>';
 return shape
}
function note(title,name,data){
 const el=$('#sighted');$('#sketch').replaceChildren(sketch(data));
 $('#eventTitle').textContent=title;$('#observation').textContent=name;
 el.hidden=false;clearTimeout(eventTimer);eventTimer=setTimeout(()=>{el.hidden=true},2540);lastEvent=performance.now()
}
function fieldRecord(site){
 const {plan,homeX:x,homeZ:z,biome,key,detail,name}=site;
 const forms=site.members.map(({plan:p,rig})=>{
    const anatomy=rig.stats.joints+' joints · '+rig.stats.forks+' forks · '+rig.stats.organs+' tips';
    const needs=p.needs.map(i=>plan.goods[i].name).join(', ');
    return {name:p.name,anatomy,habit:'Produces '+plan.goods[p.offer].name+'. Takes in '+needs+'. Its motor circuit has '+p.controller.net.length+' cells.'}
 });
 const plates=site.members.map(b=>{
    try{return engine.portrait(b.rig.mesh)}catch{return null}
 });
 return {name,key,x,z,detail,biome,forms,plates,links:[],count:plan.relationships.length}
}
function recordGift(record,site,index,now){
 const {relationships,species,goods}=site.plan;
 const edge=relationships[index],gift=goods[edge.offer],a=species[edge.from],b=species[edge.to];
 const line=a.name+' sends '+gift.name+' to '+b.name+(edge.how==='thread'?' through a feeding thread.':' in a cloud of spores.');
 record.links.push({index,from:a.name,to:b.name,resource:gift.name,method:edge.how,text:line});
 saveNotes();
 if(now-lastEvent>2580){
    const done=record.links.length===record.count;
    note(done?'All links seen  ·  J':'Exchange  ·  '+record.links.length+' / '+record.count,
        b.name+' receives '+gift.name,record.plates?.[edge.to])
 }
}

function setBearing(x,z,name='Waypoint',quiet=false){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('A waypoint requires two coordinates');
  targetPoint={x,z,name:String(name)};
  if(openPanel===field)show();
  updateNeedle();
  if(!quiet)screen.focus({preventScroll:true});
  return Object.freeze({...targetPoint})
}
function removeBearing(){
 targetPoint=null;$('#bearing').hidden=true;
 if(openPanel===field&&fieldMode==='map')showChart()
}
function markBiome(i){
 const a=worldBook().find(state.x,state.z,i);if(!a)return;
 return setBearing(a.x,a.z,palettes[i].name)
}
function updateNeedle(){
 const el=$('#bearing');el.hidden=!targetPoint;
 if(!targetPoint)return;
 const live=targetPoint.colony&&engine?.sightings.find(s=>s.key===targetPoint.colony);
 if(live){targetPoint.x=live.center.x;targetPoint.z=live.center.z}
 const dx=targetPoint.x-state.x,dz=targetPoint.z-state.z,dist=hypot(dx,dz);
 if(dist<3.3){report('Reached '+targetPoint.name);removeBearing();return}
 $('#needle').style.transform='rotate('+(Math.atan2(dx,-dz)+state.yaw)+'rad)';
 $('#meters').textContent=Math.round(dist)+' m';
 if($('#toward').textContent!==targetPoint.name)$('#toward').textContent=targetPoint.name
}
function survey(){
   loadNotes();updateNeedle();
   const c=engine.region(state.x,state.z),id=c.kind,name=palettes[id].name;
   const previous=pid(state.mood);
   if(previous!==id){state.mood=slug(name);sync()}
   if(!walked.has(id)){walked.add(id);saveNotes()}
   $('#order').textContent=String(walked.size).padStart(2,'0');
   if(c.w[id]>.58&&visitedName!==name){
      if(visitedName&&!openPanel)note('Entering',name,8);visitedName=name
   }

   if(openPanel||(!roam&&!changed()))return;
   const now=performance.now(),P=engine.camera.position,dir=new THREE.Vector3(),point=new THREE.Vector3();
   engine.camera.getWorldDirection(dir);
   let nearest=null,best=-1;
   function visible(x,y,z){
      point.set(x,y,z).sub(P);const d=point.length();if(d>9.4||d<.093)return -1;
      const dot=point.dot(dir)/d;if(dot<.53)return -1;
      point.set(x,y,z).project(engine.camera);
      if(abs(point.x)>.989||abs(point.y)>.973||point.z>1)return -1;
      for(let k=1;k<8;k++){
         const v=k/8;
         if(engine.floorY(mix(P.x,x,v),mix(P.z,z,v))>mix(P.y,y,v)+.08)return -1
      }
      return dot-.023*d
   }
   for(let a of engine.sightings){
      if(hypot(a.center.x-P.x,a.center.z-P.z)>14)continue;
      const item=catalog.get(a.key);
      if(item){
         if(item.links.length===item.count)continue;
         const completed=a.lastGift?.index,rel=a.plan.relationships[a.edge];
         const onView=index=>{
            const q=a.members[index].socket;
            return visible(a.plan.i*16+8+q.x,q.y,a.plan.j*16+8+q.z)>0
         };
         if(a.stage==='exchange'&&onView(rel.from)&&onView(rel.to))a.witnessed=a.observed;
         if(completed!==undefined&&a.witnessed===a.observed-1&&a.clock-a.lastGift.at<.52&&!item.links.some(r=>r.index===completed)){
            recordGift(item,a,completed,now)
         }
      }else{
         let score=visible(a.x,a.y,a.z);
         if(score>best){nearest=a;best=score}
      }
   }
   if(!nearest){focusAnimal=null;return}
   if(focusAnimal!==nearest.key){focusAnimal=nearest.key;studiedAt=now;return}
   if(now-studiedAt<290)return;
   const item=fieldRecord(nearest);
   catalog.set(item.key,item);recent.unshift(item);$('#count').textContent=recent.length;saveNotes();
   note('Colony '+String(recent.length).padStart(2,'0')+'  ·  '+item.forms.length+' species',item.name,item.plates[0])
}
function showJournal(){
 const el=$('#observations');el.replaceChildren();
 const intro=document.createElement('p');
 const found=recent.reduce((n,a)=>n+a.forms.length,0);
 intro.textContent=recent.length?found+' species across '+recent.length+' '+(recent.length===1?'colony':'colonies')+'. Select a portrait to inspect a partner. Watch both feeding organs to record an exchange.':'Walk close to a life form and watch it for a moment. Stay to see what its partners bring. Look for a long-legged strider in the shallows to the right of the tree.';
 el.append(intro);
 for(let item of recent.slice(0,360)){
   const row=document.createElement('article');
   row.innerHTML='<div class="site"><small></small><button type="button" class="retrace"></button></div><div class="plates"></div><div class="specimen"><strong></strong><small></small><p></p></div><div class="network"><small></small></div>';
   $('.site small',row).textContent=palettes[item.biome].name+'  ·  '+offsetText(item.x,item.z);
   const investigate=document.createElement('button');investigate.className='investigate';investigate.textContent='Study this partner';$('.specimen',row).append(investigate);
   let btn=$('.retrace',row);btn.textContent='Mark  ·  '+Math.round(hypot(state.x-item.x,state.z-item.z))+' m ↗';
   btn.title='Set a bearing to '+item.name;
   btn.onclick=()=>{setBearing(item.x,item.z,item.name);if(targetPoint)targetPoint.colony=item.key};
   const plates=$('.plates',row);
   function inspect(i){
      const f=item.forms[i];
      investigate.onclick=()=>openStudy(1,undefined,{x:item.x,z:item.z,member:i});
      for(let b=0;b<plates.children.length;b++)plates.children[b].setAttribute('aria-pressed',String(b===i));
      $('strong',row).textContent=f.name;
      $('.specimen small',row).textContent=f.anatomy;
      $('.specimen p',row).textContent=f.habit
   }
   item.forms.forEach((f,i)=>{
      const b=document.createElement('button');b.type='button';b.title=f.name;b.setAttribute('aria-label',f.name);
      if(item.plates?.[i])b.append(sketch(item.plates[i],f.name));
      else b.textContent=f.name;
      b.onclick=()=>inspect(i);plates.append(b)
   });
   inspect(0);
   const list=$('.network',row);
   $('small',list).textContent=(item.links.length===item.count?'All links seen':'Exchanges observed')+'  ·  '+item.links.length+' / '+item.count;
   for(let link of item.links.slice().sort((a,b)=>a.index-b.index)){
      const text=document.createElement('p');text.textContent=link.text;list.append(text)
   }
   el.append(row)
 }
}

const washes=['#599e80','#cf6277','#8a98aa','#86a95f','#42648b','#abccda','#de9476','#dfbd71'];
function showChart(){
  const geo=worldBook(),X=state.x,Z=state.z,W=chart.width,H=chart.height,scale=W/282;
  $('#positionText').textContent=offsetText(X,Z);$('#where').textContent=palettes[geo.at(X,Z).kind].name;
  const c=chart.getContext('2d'),w=W/3,h=H/3,pic=surface(w,h),ink=pic.getContext('2d');
  const map=ink.createImageData(w,h),colors=washes.map(v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)));
  const rng=random(state.seed),dx=x=>W*.5+(x-X)*scale,dz=z=>H*.5+(z-Z)*scale;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let u=X+(i*3-W/2)/scale,v=Z+(j*3-H/2)/scale,o=geo.at(u,v),k=(i+j*w)*4;
    const Y=hypot(u,v)<3.68?.28:o.y;
    const weight=(Y<0?.72:1)+sat(Y*.062,-.05,.21)+rng()*.099-.056-(Y>0&&Y%.9<.085?.136:0);
    for(let m=0;m<3;m++){
       let l=0;for(let n=0;n<8;n++)l+=o.w[n]*colors[n][m];
       if(Y<0)l=mix(l,[11,77,82][m],.7);
       map.data[k+m]=mix(l*weight,[255,238,174][m],o.trail*.63)
    }map.data[k+3]=255
  }
  ink.putImageData(map,0,0);c.drawImage(pic,0,0,W,H);
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle='#19414d33';c.lineWidth=1.6;
  for(let i=-6;i<=6;i++){
    let a=dx((Math.round(X/25)+i)*25),b=dz((Math.round(Z/25)+i)*25);
    c.beginPath();c.moveTo(a,0);c.lineTo(a,H);c.moveTo(0,b);c.lineTo(W,b);c.stroke()
  }
  for(let a of recent){
    c.beginPath();c.arc(dx(a.x),dz(a.z),6,0,TAU);c.fillStyle='#ffecc6';c.fill();c.strokeStyle='#122933';c.lineWidth=2.5;c.stroke()
  }
  if(targetPoint){
    c.save();c.strokeStyle='#fff2a5';c.setLineDash([10,10]);c.lineWidth=4;c.beginPath();c.moveTo(W/2,H/2);c.lineTo(dx(targetPoint.x),dz(targetPoint.z));c.stroke();c.restore();
    c.beginPath();c.arc(dx(targetPoint.x),dz(targetPoint.z),30,0,TAU);c.strokeStyle='#fff6b4';c.lineWidth=5;c.stroke()
  }
  c.font='bold 23px Arial';
  for(let a of geo.near(X,Z,3)){
    const x=dx(a.x),z=dz(a.z);if(x<18||z<18||x>W-18||z>H-18)continue;
    c.beginPath();c.arc(x,z,18,0,TAU);c.fillStyle='#11282a';c.fill();c.strokeStyle='#f6ecbe';c.lineWidth=2;c.stroke();
    c.fillStyle='#fff5ce';c.fillText(String(a.kind+1),x,z+1)
  }
  c.fillStyle='#12292b';c.fillText('N',W-32,59);c.fillRect(22,H-31,25*scale,4);c.fillText('25 m',65,H-51);
  c.beginPath();c.moveTo(W-32,9);c.lineTo(W-42,39);c.lineTo(W-32,33);c.lineTo(W-22,39);c.closePath();c.fill();
  c.translate(W/2,H/2);c.rotate(-state.yaw);c.beginPath();c.moveTo(0,-27);c.lineTo(-16,17);c.lineTo(0,10);c.lineTo(16,17);c.closePath();
  c.lineWidth=5;c.strokeStyle='#0f2227';c.stroke();c.fillStyle='#ffe88b';c.fill();c.restore();
  paperMap={X,Z,scale};const rows=$('#regions');rows.replaceChildren();
  for(let i=0;i<8;i++){
    let o=geo.find(X,Z,i);if(!o)continue;
    const b=document.createElement('button');b.innerHTML='<i style="background:'+washes[i]+'">'+(i+1)+'</i>'+palettes[i].name+'<span>'+Math.round(hypot(o.x-X,o.z-Z))+' m</span>';
    if(o.x===targetPoint?.x&&o.z===targetPoint.z)b.className='tracking';
    b.onclick=()=>markBiome(i);rows.append(b)
  }
  $('#clearPath').hidden=!targetPoint
}
function openField(mode){
  if(locked())endWalk();
  if(openPanel===field){const last=fieldMode;show();if(mode===last)return}
  loadNotes();fieldMode=mode;
  const map=mode==='map';show(field,map?mapBtn:journalBtn);field.scrollTop=0;
  $('#fieldHeading').textContent=map?'Local map':'Field journal';$('#mapView').hidden=!map;$('#observations').hidden=map;
  if(map)showChart();else showJournal()
}
chart.onclick=e=>{
  if(!paperMap)return;
  const b=chart.getBoundingClientRect(),x=paperMap.X+((e.clientX-b.left)/b.width-.5)*chart.width/paperMap.scale,z=paperMap.Z+((e.clientY-b.top)/b.height-.5)*chart.height/paperMap.scale;
  const c=worldBook().at(x,z);
  if(c.d<7.9)setBearing(c.o.x,c.o.z,palettes[c.kind].name);else setBearing(x,z)
};
mapBtn.onclick=()=>openField('map');journalBtn.onclick=()=>openField('journal');
$('#close-field').onclick=()=>show();$('#unpin').onclick=$('#clearPath').onclick=removeBearing;


const keyGuide=$('#guide-keys');
$('#help').onclick=e=>show(keyGuide,e.currentTarget);
$('#close-keys').onclick=()=>{show();$('#help').focus()};
let settleFov=false;
const locked=()=>document.pointerLockElement===screen;
function stopMotion(){
 held.clear();lookPointers.clear();stick.x=stick.z=0;stick.id=null;
 $('#stick>div').style.transform='';
 if(headBob){headBob=0;dirty=true}
}
function endWalk(){
 roam=false;stopMotion();
 if(locked())document.exitPointerLock();
 atlas.classList.remove('locked');
 $('#tips').classList.remove('show');
 updateViewButtons();dirty=true
}
function lockError(){
 if(roam&&!locked())hint('Drag to look   ·   WASD to walk   ·   M for map   ·   Esc to exit')
}
async function startWalk(mouse=false){
 if(failed)return;
 const starting=!roam;
 if(starting){
   if(openPanel)show();
   roam=true;updateViewButtons();
   if(!atlas.classList.contains('immersive')&&window.scrollY>2)atlas.scrollIntoView({behavior:'instant'});
   screen.focus({preventScroll:true});
   settleFov=abs(state.fov-startView.fov)<.001;
   hint(touchUI?'Left thumb to walk · Drag to look · Pinch to zoom':
     'WASD to walk   ·   '+(mouse?'Mouse':'Drag')+' to look   ·   M for map   ·   J for journal   ·   Esc to exit',4000)
 }
 if(mouse&&!locked()){
    if(!screen.requestPointerLock){lockError();return}
    try{await screen.requestPointerLock()}catch(e){lockError()}
 }
}
function switchFlight(on=!state.fly){
 if(on===state.fly)return;
 if(!roam)startWalk();
 state.fly=on;updateViewButtons();dirty=true;headBob=0;
 if(!on&&engine)[state.x,state.z]=engine.constrain(state.x,state.z,engine.floorY(state.x,state.z)+height);
 hint(on?(touchUI?'Hold the arrows to change altitude':'Flying   ·   E / Q to rise and descend   ·   V to walk'):'Walking',2650)
}
$('#explore').onclick=e=>roam?endWalk():startWalk(!touchUI);
document.addEventListener('pointerlockchange',()=>{
  atlas.classList.toggle('locked',locked());
  if(locked()&&!roam)document.exitPointerLock();
  if(!locked()&&roam)endWalk()
});
document.addEventListener('pointerlockerror',lockError);
function turn(dx,dy){
 if(study?.body){const v=study.orbit;v.angle+=dx*2.65;v.pitch=sat(v.pitch+dy*2.25,-1.57,1.57);dirty=true;return}
 state.yaw-=dx;state.tilt=sat(state.tilt-dy,...limits.tilt);dirty=true;
 $('#home').hidden=false;stereoNeeded=true
}
document.addEventListener('mousemove',e=>{if(locked()&&roam)turn(e.movementX*.00218/state.zoom,e.movementY*.00218/state.zoom)});
let drag=null;
const gap=()=>{const [a,b]=[...lookPointers.values()];return b?hypot(a.x-b.x,a.y-b.y):0};
function anchor(){
 const [a]=lookPointers.values();drag=a?{...a,gap:gap(),zoom:state.zoom}:null
}
screen.addEventListener('pointerdown',e=>{
  if(e.button>0||locked()||lookPointers.size>=2)return;
  screen.focus({preventScroll:true});screen.setPointerCapture(e.pointerId);
  lookPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});anchor()
});
screen.addEventListener('pointermove',e=>{
  if(!lookPointers.has(e.pointerId)||locked())return;
  lookPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(lookPointers.size===1){
    const k=(touchUI?2.36/max(392,min(665,screen.clientWidth)):2.6/max(430,min(1300,screen.clientWidth)))/state.zoom;
    turn((e.clientX-drag.x)*k,(e.clientY-drag.y)*k);
    anchor()
  }else if(drag.gap>0)tune({zoom:drag.zoom*gap()/drag.gap})
});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(ev,e=>{if(lookPointers.delete(e.pointerId))anchor()});
screen.addEventListener('dblclick',()=>{if(!roam&&!touchUI)home()});
screen.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||window.scrollY>4&&!atlas.classList.contains('immersive'))return;
  if(e.deltaY>0&&state.zoom<=.701&&!atlas.classList.contains('immersive')&&!roam)return;
  e.preventDefault();tune({zoom:state.zoom*Math.exp(-sat(e.deltaY*(e.deltaMode?12:1),-200,200)*.0013)})
},{passive:false});
function operateStick(e){
 const box=$('#stick').getBoundingClientRect();
 const radius=box.width*.318;
 const x=(e.clientX-box.left-box.width*.5)/radius,z=(e.clientY-box.top-box.height*.5)/radius;
 const d=hypot(x,z),speed=sat((d-.09)/.91)/max(d,.001);
 stick.x=x*speed;stick.z=z*speed;
 $('#stick>div').style.transform='translate('+(stick.x*radius)+'px,'+(stick.z*radius)+'px)'
}
$('#stick').onpointerdown=e=>{if(stick.id!==null)return;stick.id=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);operateStick(e)};
$('#stick').onpointermove=e=>{if(stick.id===e.pointerId)operateStick(e)};
$('#stick').onpointercancel=$('#stick').onpointerup=$('#stick').onlostpointercapture=e=>{if(stick.id===e.pointerId){stick.id=null;stick.x=stick.z=0;$('#stick>div').style.transform=''}};
for(const [id,key] of [['ascend','e'],['descend','q']]){
 const btn=$('#'+id);
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);held.add(key);switchFlight(true)};
 btn.onpointercancel=btn.onpointerup=btn.onlostpointercapture=()=>held.delete(key)
}
$('#land').onclick=()=>switchFlight(false);
const moveKeys=new Set(['w','a','s','d','q','e','shift','arrowleft','arrowright','arrowup','arrowdown']);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
   if(openPanel){opener?.focus();show()}
   else if(study)finishStudy(true);
   else if(roam)endWalk();
   else if(atlas.classList.contains('full'))immerse(false);
   return
 }
 if(e.target.matches('input,textarea,select,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey||atlas.getBoundingClientRect().bottom<innerHeight*.48)return;
 const key=e.key.toLowerCase();
 if((key===' '||key==='enter')&&e.target.closest('button,a'))return;
 if(openPanel===shelf||openPanel===composer)return;
 if(key==='g'&&!e.repeat){drawer(0);return}
 if(study){
    if(key===' '){e.preventDefault();toggle()}
    if(key==='enter'||'wasd'.includes(key)){e.preventDefault();walkStudy();if(key!=='enter')held.add(key)}
    return
 }
 if(moveKeys.has(key)){
   if(openPanel){if(openPanel===keyGuide||openPanel===field)show();else return}
   if(key!=='shift'){e.preventDefault();if(!roam)startWalk()}
   if(key==='e'||key==='q')switchFlight(true);
   held.add(key);return
 }
 if(e.repeat)return;
 const actions={enter:()=>locked()?endWalk():startWalk(true),m:()=>openField('map'),j:()=>openField('journal'),'0':home,r:reseed,p:capture,f:fullscreen,' ':toggle,
   '?':()=>{if(locked())endWalk();show(keyGuide,$('#help'))},v:()=>switchFlight(),
   '+':()=>tune({zoom:state.zoom+.1}),'-':()=>tune({zoom:state.zoom-.1}),'=':()=>tune({zoom:state.zoom+.1})};
 if(/^[1-8]$/.test(key)){e.preventDefault();markBiome(+key-1)}
 else if(Object.hasOwn(actions,key)){e.preventDefault();actions[key]()}
});
document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
window.addEventListener('blur',stopMotion);
document.addEventListener('visibilitychange',()=>{stopMotion();last=0;dirty=true});
function stepNavigation(dt){
 const key=k=>Number(held.has(k));
 const f=key('w')-key('s')-stick.z,b=key('d')-key('a')+stick.x,climb=key('e')-key('q');
 const yaw=(key('arrowright')-key('arrowleft')),pitch=key('arrowdown')-key('arrowup');
 if(yaw||pitch)turn(yaw*dt*1.88/state.zoom,pitch*dt*1.46/state.zoom);
 if(roam&&settleFov){
   const target=touchUI?59:65;
   state.fov=mix(state.fov,target,RM?1:1-Math.exp(-dt*6));
   if(abs(state.fov-target)<.1){state.fov=target;settleFov=false}
   dirty=true
 }
 let moving=abs(f)+abs(b)+abs(climb)>.031;
 const speed=(state.fly?4.72:3.13)*(key('shift')?2.14:1),length=speed*dt/max(1,hypot(f,b,climb));
 if(moving){
   const n=max(1,ceil(speed*dt/.104)),k=length/n;
   for(let i=0;i<n;i++){
      const c=cos(state.yaw),u=sin(state.yaw),fw=f*(state.fly?cos(state.tilt):1);
      let x=state.x+(b*c-fw*u)*k,z=state.z-(fw*c+b*u)*k;
      if(state.fly){
         
         state.y=sat(state.y+k*(climb+f*sin(state.tilt)),engine.floorY(x,z)+.39,38)
      }else [x,z]=engine.constrain(x,z,state.y);
      state.x=x;state.z=z
   }
   phase+=length*3.49;
   dirty=true;stereoNeeded=true
 }
 if(!state.fly){
    const floor=engine.floorY(state.x,state.z)+height;
    if(abs(floor-state.y)>.001){
       state.y=mix(state.y,floor,RM?1:1-Math.exp(-dt*13));dirty=true
    }
    if(!RM&&(moving||abs(headBob)>.00015)){
       headBob=mix(headBob,moving?.023*sin(phase)*min(1,hypot(f,b)):0,1-Math.exp(-dt*18));
       dirty=true
    }
 }
 return moving||yaw||pitch||lookPointers.size>0
}
/*__SHELF_AND_STUDIES__*/
new ResizeObserver(()=>invalidate()).observe(screen);
setup();loadNotes();sync();

let stereoNeeded=false;
launchWorld();
if(touchUI&&!study&&!roam&&!openPanel&&!failed&&!localFile&&!location.hash&&location.pathname.includes('/walk'))startWalk(false);
window.addEventListener('orientationchange',()=>{stopMotion();invalidate()});

const demoSettings={density:.6,glow:1,wind:.3};
const studies=new Map();
const watch=new IntersectionObserver(entries=>{
 for(const e of entries){
   if(e.target===screen){heroVisible=e.isIntersecting;if(heroVisible)dirty=true;else if(roam)endWalk();continue}
   const s=studies.get(e.target);if(!s)continue;
   s.live=e.isIntersecting;
   if(s.live)s.redraw=true;else{s.env=null;s.fade=null}
 }
});
watch.observe(screen);
const studyResize=new ResizeObserver(entries=>{
 for(let {target} of entries){let s=studies.get(target);if(s){s.redraw=true;s.env=null}}
});
for(const el of $$('.sk')){
 const mode=el.id.slice(3),cv=$('canvas',el),ov=$('.ov',el),
    hud=document.createElement('div'),b=document.createElement('button');
 const s={mode,el,cv,ov,hud,b,paused:RM,live:false,t:RM?9:0,last:0,env:null,redraw:true};
 hud.className=mode==='agent'?'log':mode==='docs'?'dcard':'hud';
 hud.hidden=true;ov.append(hud);b.className='rnd miniPause';el.append(b);
 const updateIcon=()=>buttonIcon(b,s.paused?'play':'pause',s.paused?'Play example':'Pause example');updateIcon();
 b.onclick=()=>{s.paused=!s.paused;updateIcon();s.redraw=true};
 if(mode==='eyes')for(let k of [0,1]){
   const e=document.createElement('span');e.className='lb';e.style.left=(k*50+3)+'%';e.textContent=k?'Right eye':'Left eye';ov.append(e)
 }
 studies.set(el,s);watch.observe(el);studyResize.observe(el)
}
for(const el of $$('#sliders input')){
  updateRange(el);
  el.oninput=()=>{
   updateRange(el);const k=el.id.slice(2);demoSettings[k]=+el.value;
   const s=studies.get($('#sk-tuned'));s.redraw=true;if(k==='density')s.env=null;
   $('#t-status').textContent=({density:'Seeded '+Math.round(500*demoSettings.density)+' ferns from the build lambda.',glow:'Live update to glowcap light.',wind:'Live update to reed sway.'})[k]
  }
}
function guideFrame(s){
 const {mode,cv,t,hud}=s,w=min(1080,max(2,Math.round(s.el.clientWidth*min(1.6,devicePixelRatio||1)))),h=max(2,Math.round(w*s.el.clientHeight/max(2,s.el.clientWidth)));
 setSize(cv,w,h);
 const o={mode,mood:({garden:2,mega:2,sym:1,meadow:7,frag:4,docs:4,pond:4}[mode]??0),seed:7,pitch:4.4,zoom:1.1,fireflies:96,wind:.46,trip:.35,style:'ink'};
 let step=0,info='',cycle=false;
 switch(mode){
  case 'first':o.zoom=1.13;break;
  case 'moods':step=floor(t/4)%4;o.mood=[0,4,1,5][step];cycle=true;info=palettes[o.mood].name;break;
  case 'ink':step=floor(t/5)%2;o.style=step?'ink':'soft';info=step?'Ink · contour and grain':'Soft · colour washes';break;
  case 'tuned':Object.assign(o,demoSettings);o.pitch=6.96;o.zoom=1.57;o.target=1.06;break;
  case 'hollow':o.pitch=9.3;o.target=.18;o.yaw=.19;break;
  case 'pond':o.fireflies=500;o.pitch=6.45;o.zoom=1.21;o.target=1.1;break;
  case 'garden':o.zoom=1.44;o.target=2.15;break;
  case 'mega':o.zoom=1.21;break;
  case 'meadow':o.pitch=7.82;o.target=.79;break;
  case 'sym':o.zoom=1;o.trip=.6;break;
  case 'docs':o.zoom=1.37;o.target=1.74;break;
  case 'frag':o.zoom=1.42;o.target=1.73;info=['Plain glowcaps','+ bioluminescence','+ seasons · '+['spring','summer','autumn','winter'][floor((t%5)*.8)]][floor(t%15/5)];break;
  case 'agent':o.pitch=6.3;o.target=.58;o.zoom=1.22;break;
  case 'walk':step=floor(t/8)%3;o.mood=[0,5,1][step];cycle=true;o.pitch=2;o.target=1.5;break;
  case 'eyes':{
    stereoNeeded=false;
    if(!engine||failed||heroVisible)return;
    prepareTerrain();
    const width=floor(w/2);
    for(let i=0;i<2;i++){
       const view=poseFor(state,width,h);
       const offset=i?.032:-.032;
       view.x+=cos(view.yaw)*offset;view.z-=sin(view.yaw)*offset;
       blit(cv,state,t,view,width*i,width)
    }
    dirty=true;return
  }
 }
 if(!s.env||s.step!==step){
   if(cycle&&s.env&&!RM){
     s.fade=surface(w,h);s.fade.getContext('2d').drawImage(cv,0,0);s.when=t
   }
   s.env=illustrate(surface(w,h),o);s.step=step
 }
 const z=s.env.live(cv,t,o);if(z)info=z;
 const c=cv.getContext('2d');paper(c,o);
 if(s.fade){let k=t-s.when;if(k>1)s.fade=null;else{c.save();c.resetTransform();c.globalAlpha=1-smooth(k);c.drawImage(s.fade,0,0);c.restore()}}
 if(info){
   hud.hidden=false;
   if(Array.isArray(info)){
      let markup='<b>'+info[0]+'</b><p>'+info[1]+'</p><span class="tg">'+info[2]+'</span>';
      if(hud.innerHTML!==markup)hud.innerHTML=markup
   }else if(hud.textContent!==info)hud.textContent=info
 }
 if(mode==='sym')cv.style.filter='hue-rotate('+hue(t,.6)+'deg)'
}

let last=0;
function tick(now){
 const elapsed=last?(now-last)*.001:0,dt=sat(elapsed,0,.083);last=now;
 if(!document.hidden&&heroVisible&&!failed&&now>=buildDue&&openPanel!==shelf){
    const loading=terrainChanged;
    try{
      if(loading)prepareTerrain();
      stepNavigation(dt);
      if(!paused)clock+=dt;
      if(dirty||engine.loading||!paused&&now-animLast>31){
         drawMain(clock);if(!study)survey();animLast=now;
         if(!loading&&elapsed>0){
            // Keep the viewport responsive during long walks on integrated graphics.
            lag=elapsed>.052?min(18,lag+(elapsed>.16?5:1)):max(0,lag-2);
            if(lag===18&&cap>(touchUI?746:870)){
               cap=max(touchUI?746:870,Math.round(cap*(elapsed>.16?.68:.84)));lag=0;dirty=true
            }
         }
      }
    }catch(err){console.error(err);showFailure()}
 }
 for(let s of studies.values()){
    if(!s.live||document.hidden)continue;
    if(!s.paused)s.t+=dt;
    if(s.redraw||s.mode==='eyes'&&stereoNeeded||!s.paused&&now-s.last>(s.mode==='eyes'?83:53)){
       guideFrame(s);s.redraw=false;s.last=now
    }
 }
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick);


}
