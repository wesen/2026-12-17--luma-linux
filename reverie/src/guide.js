

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,ss=x=>{x=clamp(x);return x*x*(3-2*x)};

/* ---------- code highlighting and copy ---------- */
const HL=/(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(import|from|export|default|const|let|await|async|return|new|if|else|for|of|true|false|null|undefined|throw)\b|(\b\d+(?:\.\d+)?\b)|\.([A-Za-z_]\w*)(?=\s*\()/g;
const hl=src=>{let out='',last=0,m;HL.lastIndex=0;while((m=HL.exec(src))){out+=esc(src.slice(last,m.index));if(m[1])out+=`<span class="c">${esc(m[1])}</span>`;else if(m[2])out+=`<span class="s">${esc(m[2])}</span>`;else if(m[3])out+=`<span class="k">${m[3]}</span>`;else if(m[4])out+=`<span class="n">${m[4]}</span>`;else if(m[5])out+=`.<span class="m">${m[5]}</span>`;last=HL.lastIndex}return out+esc(src.slice(last))};
$$('pre code').forEach(c=>{c.innerHTML=hl(c.textContent)});
$$('.cp').forEach(b=>b.addEventListener('click',async()=>{const t=b.closest('.code').querySelector('code').textContent;try{if(!await copyText(t))throw Error();b.textContent='Copied'}catch(e){b.textContent='Copy blocked'}setTimeout(()=>{b.textContent='Copy'},1600)}));

/* ---------- a real, tiny proxy implementation for the diagnostics console ---------- */
class RvError extends Error{constructor(code,msg,hint,level='error'){super(msg);this.code=code;this.hint=hint;this.level=level}}
const lev=(a,b)=>{const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]};
const near=(k,list)=>[...new Set(list)].map(x=>[x,lev(k,x)]).filter(([x,d])=>d<=Math.max(1,Math.floor(x.length/3))).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
const FRAG={bioluminescent:['glow','pulse'],seasons:['blooms','turns']};
const fragOf=m=>Object.keys(FRAG).find(f=>FRAG[f].includes(m));
const SPEC={flora:{count:'count',size:'build',where:'build',tint:'build',grow:'any',scatter:'any',as:'any',doc:'any',use:'use'},fauna:{count:'count',body:'any',behave:'behave',as:'any',doc:'any',use:'use'}};
const LIVE_ONLY=['t','dt','self','player','world'];
let WARN=[];
const probe=(where,fn)=>{
  const P={density:.6,glow:1,wind:.3};
  const p=new Proxy(P,{get(o,k){if(typeof k!=='string')return undefined;if(k in o)return o[k];const c=near(k,Object.keys(o));WARN.push(new RvError('W210',`param "${k}" is not declared (read in ${where})`,(c.length?`did you mean p.${c[0]}? `:'')+`declared: ${Object.keys(o).join(', ')}`,'warning'));return 0}});
  const A={x:0,z:0,height:1,slope:.1,moisture:.5,normal:[0,1,0],shore:2};
  const at=new Proxy(A,{get(o,k){if(typeof k!=='string')return undefined;if(k in o)return o[k];const c=near(k,Object.keys(o));throw new RvError('E112',`at has no field "${k}" (in ${where})`,(c.length?`did you mean at.${c[0]}? `:'')+`fields here: ${Object.keys(o).join(', ')}`)}});
  const X={at,p,rng:{range:a=>a,chance:()=>true},noise:{fbm:()=>.5},i:0,n:1,seed:7};
  const ctx=new Proxy(X,{get(o,k){if(typeof k!=='string')return undefined;if(LIVE_ONLY.includes(k))throw new RvError('E301',`${k} is runtime-only, but ${where} runs at build time`,`wrap the lambda: ${where.replace(/\(\)$/,'')}(live(({ ${k} }) => …))`);if(k in o)return o[k];const c=near(k,Object.keys(o));throw new RvError('E110',`the build context has no "${k}"`,c.length?`did you mean ${c[0]}?`:`available: ${Object.keys(o).join(', ')}`)}});
  fn(ctx);
};
const check=(kind,name,m,type,args)=>{
  const a=args[0],where=`${kind}('${name}').${m}()`;
  if(type==='count'&&typeof a==='number'&&(!Number.isInteger(a)||a<0))throw new RvError('E120',`${where} expects a whole number of at least 0, got ${a}`,'pass a count, or a build lambda that returns one');
  if(type==='behave')args.forEach(b=>{if(typeof b==='function'&&b.factory)throw new RvError('E205',`${where} got the factory ${b.factory}, not a behavior`,`call it: ${b.factory}()  or  ${b.factory}({ speed: 0.6 })`)});
  if(typeof a==='function'&&!a.factory)probe(where,a);
};
const node=(kind,name,st={frags:[]})=>{const spec=SPEC[kind];return new Proxy({},{get(_,key){
  if(typeof key!=='string'||key==='then')return undefined;
  const own=spec[key],fr=fragOf(key);
  if(own||(fr&&st.frags.includes(fr)))return(...args)=>{check(kind,name,key,own||'any',args);return node(kind,name,key==='use'?{frags:[...st.frags,...args.map(x=>x.fragment)]}:st)};
  if(fr)throw new RvError('E106',`.${key}() comes from fragment ${fr}, which isn't installed on ${kind}('${name}')`,`add .use(${fr}) before it, or install it world-wide with world().use(${fr})`);
  const mine=[...Object.keys(spec),...st.frags.flatMap(f=>FRAG[f])],c=near(key,[...mine,...Object.values(FRAG).flat()]);
  const tag=x=>{const f=fragOf(x);return f?` (fragment ${f}${st.frags.includes(f)?'':', not installed'})`:''};
  throw new RvError('E104',`${kind}('${name}') has no method .${key}()`,c.length?'did you mean '+c.slice(0,2).map(x=>'.'+x+'()'+tag(x)).join(' or ')+'?':'available: '+mine.map(x=>'.'+x+'()').join(' '));
}})};
const flora=n=>node('flora',n),fauna=n=>node('fauna',n);
const wander=Object.assign(o=>({behavior:'wander',o}),{factory:'wander'});
const bioluminescent={fragment:'bioluminescent'};
const MIS=[
  ['Unknown method',"flora('willow').bloom(3)",()=>flora('willow').bloom(3)],
  ['Fragment not installed',"flora('glowcap').pulse(0.2)",()=>flora('glowcap').pulse(.2)],
  ['Typo in a fragment method',"flora('glowcap').use(bioluminescent).puls(0.2)",()=>flora('glowcap').use(bioluminescent).puls(.2)],
  ['Runtime value read at build time',"flora('moss').size(({ t }) => 1 + Math.sin(t))",()=>flora('moss').size(({t})=>1+Math.sin(t))],
  ['Misspelt context field',"flora('reed').where(({ at }) => at.moisure > 0.5)",()=>flora('reed').where(({at})=>at.moisure>.5)],
  ['Undeclared param',"flora('fern').count(({ p }) => p.densty * 400)",()=>flora('fern').count(({p})=>p.densty*400)],
  ['Factory instead of behavior',"fauna('deer').behave(wander)",()=>fauna('deer').behave(wander)],
  ['Out-of-range value',"flora('fern').count(-20)",()=>flora('fern').count(-20)],
  ['Correct',"flora('glowcap').use(bioluminescent).pulse(0.2).where(({ at }) => at.moisture > 0.55)",()=>flora('glowcap').use(bioluminescent).pulse(.2).where(({at})=>at.moisture>.55)],
];
{const list=$('#mis'),out=$('#diag-out');if(list&&out){
  list.innerHTML=MIS.map((m,i)=>`<button type="button" id="mis-${i}" data-i="${i}" aria-pressed="false"><span>${esc(m[0])}</span><code>${esc(m[1])}</code></button>`).join('');
  const run=i=>{WARN=[];let lines=[];try{MIS[i][2]()}catch(e){if(!(e instanceof RvError))throw e;lines.push(e)}lines=lines.concat(WARN);
    out.innerHTML=`<div class="src">&gt; ${esc(MIS[i][1])}</div>`+(lines.length?lines.map(e=>`<div class="ln ${e.level}"><b>${e.level} ${e.code}</b>${esc(e.message)}<br><span>${esc(e.hint)}</span></div>`).join(''):`<div class="ln ok"><b>ok</b>defined flora('glowcap') with fragment bioluminescent; probe passed, 0 warnings</div>`);
    $$('button',list).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)))};
  list.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)run(+b.dataset.i)});run(0)}}

/* ---------- the DAG diagram ---------- */
{const svg=$('#dag-svg');if(svg){const NH=46;
  const DN=[['density','param:density',16,30,150,'param'],['seed','seed',16,160,150,'param'],['wind','param:wind · live',16,286,150,'live'],['ground','terrain#ground',210,96,170,'build'],['atmo','atmosphere',210,286,170,'live'],['willows','flora#willows',420,96,170,'build'],['fire','swarm:firefly',630,30,160,'build'],['deer','fauna:deer',630,190,160,'build'],['out','out',830,160,60,'out']];
  const DE=[['seed','ground'],['seed','willows'],['density','willows'],['ground','willows'],['ground','deer'],['willows','fire'],['willows','deer'],['willows','out'],['fire','out'],['deer','out'],['wind','atmo',1],['atmo','out',1]];
  const N={};DN.forEach(([id,l,x,y,w,k])=>{N[id]={x,y,w}});
  svg.innerHTML=DE.map(([a,b,l])=>{const A=N[a],B=N[b],x1=A.x+A.w,y1=A.y+NH/2,x2=B.x,y2=B.y+NH/2,mx=(x1+x2)/2;return`<path class="e${l?' lv':''}" data-a="${a}" data-b="${b}" d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>`}).join('')+DN.map(([id,l,x,y,w,k])=>`<g class="nd ${k}" data-id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${NH}" rx="12"/><text x="${x+w/2}" y="${y+NH/2+5}" text-anchor="middle">${esc(l)}</text></g>`).join('');
  const DIRTY={density:['density','willows','fire','deer','out'],seed:['seed','ground','willows','fire','deer','out'],wind:['wind','atmo','out']};
  const ST={density:'Density is read only by flora#willows, so 3 nodes rebuild (willows, then the fireflies and deer that ref them) and out re-links. terrain#ground and atmosphere stay cached. Lit nodes recompute.',seed:'Every node that draws random numbers depends on the seed: terrain, willows, fireflies and deer rebuild. The atmosphere stays cached.',wind:'Wind is a live param, so nothing rebuilds. The new value streams into the atmosphere’s wind uniform on the next frame (shown in blue).'};
  const setD=k=>{const set=DIRTY[k],u=k==='wind';$$('.nd',svg).forEach(g=>{const on=set.includes(g.dataset.id);g.classList.toggle('dirty',on&&!u);g.classList.toggle('uni',on&&u)});$$('.e',svg).forEach(p=>{const on=set.includes(p.dataset.a)&&set.includes(p.dataset.b);p.classList.toggle('dirty',on&&!u);p.classList.toggle('uni',on&&u)});$('#dag-st').textContent=ST[k];$$('.dagb button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))};
  $$('.dagb button').forEach(b=>b.addEventListener('click',()=>setD(b.dataset.k)));setD('density')}}

// Illustrated grammar notes. World units are metres, Y points up.
// The palette stores the light and shadow colours of each material independently.
/*__SHARED_PALETTES__*/function camera(W,H,o) {
  const a=o.yaw||0, u=cos(a),v=sin(a),r=o.radius||17.5, high=o.pitch??3.8, target=o.target??2.28;
  const l=hypot(r,high-target),c=r/l,s=(high-target)/l;
  const focal=min(H*1.255,W*(o.mode==="eyes"?1.04:1.33))*(o.zoom||1);
  function project(x,y,z) {
    const d=r-(x*v+z*u), h=y-high, depth=d*c-h*s, k=focal/max(depth,.02);
    return {x:W*.5+(x*u-z*v)*k,y:H*.5-(h*c+d*s)*k,k,depth};
  }
  const local=(x,y,z)=>[x*u+z*v,y,z*u-x*v];
  const depth=(x,z)=>x*v+z*u;
  return {project,local,depth,c,s,u,v,r,high,focal,horizon:H*.5-focal*s/c};
}
// The moving camera uses a small cache of plant illustrations. Only their
// local linework is cached. Projection, tangents and depth order stay live.
const brushCache=new Map();
function illustrate(canvas,opts={}) {
 const H=960, W=canvas.width*H/canvas.height,px=canvas.height/H,
   opt={mood:0,seed:42,growth:1,style:'ink',...opts},
   id=pid(opt.mood), p={...palettes[id]}, seed=opt.seed|0, g=opt.growth,
   soft=opt.style==='soft', dune=id===1,ice=id===5, night=id===4, ash=id===2,
   simple=opt.fast||canvas.width<440, small=canvas.width<800, mode=opt.mode||'world',
   cam=camera(W,H,opt), {project:P,depth:Z,local:L,horizon:hz}=cam,
   A=(x,y,z)=>P(...L(x,y,z)), center=P(0,0,0),sw=(small?1.27:1)*sat(W/884,.66,1), N=p.ink;
 let ctx=canvas.getContext('2d'),r=random(seed);
 function reset(cx){ctx=cx;ctx.setTransform(px,0,0,px,0,0);ctx.lineCap='round';ctx.lineJoin='round'}
 reset(ctx);
 function stamp(key,x,y,s,fn){
   if(s<.4||x+1.8*s<0||x-1.8*s>W||y-1.8*s>H||y+1.8*s<0)return;
   key=seed+'|'+id+'|'+soft+'|'+key;
   let paper=brushCache.get(key);
   if(!paper) {
     if(brushCache.size>176)brushCache.clear();
     paper=surface(160,160);
     let save=ctx,old=r;
     ctx=paper.getContext('2d');ctx.lineJoin='round';ctx.lineCap='round';
     ctx.translate(80,80);r=random(seed+key.split('').reduce((n,c)=>n*37+c.charCodeAt(0)|0,0));
     fn();
     ctx=save;r=old;brushCache.set(key,paper);
   }
   ctx.drawImage(paper,x-1.9*s,y-1.9*s,3.8*s,3.8*s)
 }
 const rnd=(l=0,h=1)=>mix(l,h,r()), pick=a=>a[floor(r()*a.length)],
   chance=n=>r()<n, seedAt=k=>{r=random(seed+Math.imul(k|0,1580030173))};
 function grad(x,y,b,d,...colors){const gr=ctx.createLinearGradient(x,y,b,d);colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));return gr}
 const vertical=(y,h,...cs)=>grad(0,y,0,y+h,...cs);
 function stroke(c,w=1){if(!w||!c)return;ctx.strokeStyle=c;ctx.lineWidth=w*sw;ctx.stroke()}
 function finish(c,weight=1,ink=N){if(c){ctx.fillStyle=c;ctx.fill()}if(weight>0&&!soft)stroke(ink,weight)}
 function path(arr,close=false){ctx.beginPath();ctx.moveTo(arr[0][0],arr[0][1]);for(let i=1;i<arr.length;i++)ctx.lineTo(arr[i][0],arr[i][1]);if(close)ctx.closePath()}
 function poly(arr,c,w=1,ink=N){if(arr.length<2)return;path(arr,true);finish(c,w,ink)}
 function line(arr,c=N,w=1){path(arr);stroke(c,w)}
 function arc(x,y,a,b,c,w=0,ink=N,rot=0){if(!(a>0&&b>0))return;ctx.beginPath();ctx.ellipse(x,y,a,b,rot,0,TAU);finish(c,w,ink)}
 function dot(x,y,a,c=N){ctx.fillStyle=c;ctx.fillRect(x-a*.5,y-a*.5,a,a)}
 function glaze(x,y,size,c){const gr=ctx.createRadialGradient(x,y,0,x,y,size);gr.addColorStop(0,c);gr.addColorStop(1,c.slice(0,7)+'00');arc(x,y,size,size,gr)}
 function curve(x,y,b,d,i,j,c,w){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(b,d,i,j);stroke(c,w)}
 function fade(f,fn){if(f<.01)return;const a=ctx.globalAlpha;ctx.globalAlpha=a*min(f,1);fn();ctx.globalAlpha=a}
 const twig=(x,y,b,d,w,h,c)=>{let dx=d-y,dy=x-b,n=hypot(dx,dy)||1;dx/=n;dy/=n;poly([[x+w*dx,y+w*dy],[b+dx*h,d+dy*h],[b-dx*h,d-dy*h],[x-w*dx,y-w*dy]],c,0)};
 // A broken pen contour. Coordinates stay fixed between frames.
 function blob(x,y,a,b,rough=.08,n=36,tilt=0) {
   let arr=[],ph=r()*TAU;
   for(let i=0;i<n;i++){let t=TAU*i/n,m=1+rough*(.55*sin(t*3+ph)+.22*cos(t*8)+rnd(-.45,.45));arr.push([x+cos(t)*a*m,y+b*sin(t)*m+tilt*cos(t)])}
   return arr
 }
 function hatches(x,y,w,h,num,c=N,len=6) {
   if(simple||soft)return;
   ctx.beginPath();
   for(let i=0;i<num;i++){const a=x+r()*w,b=y+r()*h,l=len*r();ctx.moveTo(a,b);ctx.lineTo(a+l*.6,b-l*.9)}
   stroke(c,.8)
 }
 function scar(x,y,w,h,c,weight=.9) {
   if(simple||soft)return;
   let a=x,b=y,pts=[[x,y]];
   for(let i=1;i<=6;i++){
     let t=i/6,k=rnd(-.07,.07),X=x+t*w+k*h,Y=y+t*h-k*w;
     if(i===3&&chance(.6))line([[X,Y],[X+w*.2+h*.15,Y+h*.17-w*.2],[X+w*.31+h*.23,Y+h*.21-w*.35]],c,.65);
     pts.push([X,Y]);a=X;b=Y
   }line(pts,c,weight)
 }
 // Catmull–Rom centreline with a radius at each knot. The projected normals
 // form a continuous tapered silhouette, even on curved and forked branches.
 function spline(pts,n=6){
   const out=[];
   for(let i=0;i<pts.length-1;i++){
     const a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(i+2,pts.length-1)];
     for(let j=0;j<n;j++){const t=j/n,u=t*t,v=u*t;
       out.push(b.map((B,k)=>B+.5*((c[k]-a[k])*t+(2*a[k]-5*B+4*c[k]-d[k])*u+(3*(B-c[k])+d[k]-a[k])*v)))}
   }out.push(pts.at(-1));return out
 }
 function tube(knots,col,lit,settings={}){
   const {weight=1.35,rough=.04,steps=5,shadow=p.dark,edge=N,detail=0,round=0}=settings;
   const a=spline(knots,steps).map(([x,y,z,w])=>{const q=P(x,y,z);q.w=w*q.k;return q});
   for(let j=0;j<a.length;j++){
     const b=a[max(0,j-1)],c=a[min(a.length-1,j+1)],q=a[j],dx=c.x-b.x,dy=c.y-b.y,len=hypot(dx,dy)||1;
     q.nx=dy/len;q.ny=-dx/len;q.l=rnd(1-rough,1+rough);q.r=rnd(1-rough,1+rough)
   }
   const off=(q,f)=>[q.x+q.w*f*q.nx,q.y+q.w*f*q.ny];
   const side=a.map(q=>off(q,q.l)),other=a.map(q=>off(q,-q.r)).reverse(),shape=side.concat(other);
   poly(shape,col,0);
   if(lit){
     let litEdge=a.map((q,i)=>off(q,sat(-.48*q.nx-.82*q.ny,-1,1)*-.52+.18+.08*sin(i*.56)+rnd(-.06,.06))).reverse();
     poly(side.concat(litEdge),lit,0);
     poly(other.concat(a.map((q,i)=>off(q,-.76+.14*sin(i*.39)+rnd(-.05,.05)))),shadow,0)
   }
   if(!soft&&!simple&&detail){
     for(let j=0;j<detail;j++){
       let i=floor(r()*(a.length-2)),q=a[i],f=rnd(-.94,.95),[x,y]=off(q,f);
       if(q.w<3)continue;
       let l=abs(f)>.72?.8:.55;
       if(chance(.18)){
         const [u,v]=off(a[i+1],f+rnd(-.65,.65));scar(x,y,u-x,v-y,edge+'cc',l);
       }else{
         const [u,v]=off(a[i+1],f+rnd(-.14,.14));
         if(chance(.48))line([[x,y],[mix(x,u,.44)+rnd(-1,1),mix(y,v,.44)],[u,v]],edge+'99',l);
         else dot(x,y,rnd(.6,2.2),edge+'b0')
       }
     }
   }
   if(!soft){path(side);stroke(edge,weight);path(other);stroke(edge,weight*.88)}
   if(round)arc(a[0].x,a[0].y,a[0].w,a[0].w,col,0);
   return {a,off}
 }
 // Stone, moss and fronds share a local frame at each projected anchor.
 function puff(x,y,a,b,c,d,outlined=1,detail=1,edge=N){
   if(a<1||b<1)return;
   if(opt.fast){arc(x,y,a,b,c,outlined,edge);return}
   const n=simple?12:min(68,ceil(16+a*.48)),s=blob(x,y,a,b,.108,n);
   poly(s,b>8?vertical(y-b,2*b,c,d):c,outlined*1.03,edge);
   if(simple||a<6||!detail||soft)return;
   const m=min(a*1.4,84)*detail;
   ctx.beginPath();
   for(let j=0;j<m;j++){
     const t=rnd(-3.27,.48),q=s[(floor((t/TAU+1)*n))%n],k=pow(r(),3)*.21,u=mix(q[0],x,k),v=mix(q[1],y,k),l=rnd(.45,1.65);
     ctx.moveTo(u,v);ctx.lineTo(u+l,v-l*rnd(.25,2.1))
   }stroke(edge+'c5',.88);
   for(let j=0;j<m*.22;j++){
     const t=rnd(-3,-.4),k=rnd(.67,.95);
     dot(x+a*cos(t)*k,y+b*sin(t)*k,rnd(1,2.8),p.sun+'8c')
   }
 }
 function moss(x,y,s,k=0,inside=false){
   if(opt.fast&&!inside)return stamp('moss'+k,x,y,s,()=>moss(0,0,42,k,true));
   const cols=[[p.moss,p.turf],[p.turf,p.deep],[p.under,p.deep],[p.deep,p.dark],[p.lawn,p.under]][k];
   for(let i=0;i<7;i++){let u=rnd(-1,1),a=s*rnd(.21,.55);puff(x+u*s,y-rnd(.02,.7)*s*(1-u*u),a,a*rnd(.71,1.12),...cols,1,.65)}
 }
 function leaf(x,y,dx,dy,w,c,d,edge=N,lw=1) {
   const L=hypot(dx,dy)||1,nx=-dy/L*w,ny=dx/L*w,ex=x+dx,ey=y+dy,bend=rnd(-.6,.6);
   const ax=x+dx*.4+nx*(1.32+bend),ay=y+dy*.4+ny*(1.32+bend),bx=x+dx*.64+nx*(bend-1.06),by=y+dy*.64+ny*(bend-1.06);
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(ax,ay,ex,ey);ctx.quadraticCurveTo(bx,by,x,y);finish(c,lw,edge);
   if(d&&w>3){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(ax,ay,ex,ey);ctx.quadraticCurveTo(x+dx*.54+nx*bend,y+dy*.54+ny*bend,x,y);finish(d,0)}
   if(!simple&&!soft&&w>10)curve(x,y,x+dx*.54+nx*bend,y+dy*.54+ny*bend,ex,ey,edge+'88',.8)
 }
 function agave(x,y,s,k=1,n=13,inside=false) {
   if(opt.fast&&!inside)return stamp('agave'+k+n,x,y,s,()=>agave(0,0,42,k,n,true));
   const [a,b,d]=[[p.moss,p.turf,p.under],[p.turf,p.under,p.deep],[p.under,p.deep,p.dark],[p.deep,p.dark,N],[p.mint,p.lawn,p.turf]][k];
   for(let i=0;i<n;i++){
     const t=(i%2?1:-1)*(i/n*1.27+rnd(-.24,.22)),l=rnd(.57,1.15)*s,w=l*rnd(.11,.29);
     leaf(x+rnd(-.1,.1)*s,y+rnd(-.04,.03)*s,l*sin(t),-l*cos(t),w,vertical(y-l,l,i<n*.6?a:b,d),i<n*.6?b:d,N,s>60?1.45:.84)
   }
 }
 function fern(x,y,s,c,d,inside=false){
   if(opt.fast&&!inside)return stamp('fern'+c,x,y,s,()=>fern(0,0,42,c,d,true));
   for(let i=0;i<5;i++){
     const t=(i-2)*.59+rnd(-.24,.24),l=rnd(.58,1.1)*s,dx=sin(t)*l,dy=-l*cos(t);
     curve(x,y,x+dx*.45,y+dy*.5-l*.25,x+dx,y+dy,d,max(.72,l*.029));
     for(let j=1;j<=8;j++){
       const k=j/8,u=x+dx*k,v=y+dy*k-l*.5*k*(1-k),w=l*(1.3-k)*.19;
       for(const dir of [-1,1])leaf(u,v,w*(sin(t)*.6+dir*cos(t)),w*(-cos(t)*.8+dir*sin(t)),w*.33,c,null,d,.46)
     }
   }
 }
 function plumes(x,y,h,color=p.straw,num=3,wind=0,inside=false) {
   if(opt.fast&&!inside)return stamp('plume'+num+color,x,y,h,()=>plumes(0,0,42,color,num,0,true));
   for(let i=0;i<num;i++){
     let l=h*rnd(.54,1.13),dx=(i%2?-1:1)*rnd(.02,.35)*l+wind*l, X=x+dx,Y=y-l,a=l*.26,w=a*.14;
     curve(x,y,x+dx*.57,y-l*.63,X,Y,N,max(2,h*.017));curve(x,y,x+dx*.57,y-l*.63,X,Y,color,max(.85,h*.008));
     ctx.save();ctx.translate(X,Y);ctx.rotate(dx/l*1.5);
     let arr=[];
     for(let s of [-1,1]){for(let j=0;j<=36;j++){let t=s===-1?j/36:1-j/36,hair=j%2?rnd(0,.72):rnd(.55,1.25);
       arr.push([s*w*pow(max(0,sin(t*Math.PI)),.74)*(.66+hair),a*(.4-t)-hair*w])}}
     poly(arr,vertical(-a*.7,a,color,paint(color,p.stain,.42)),1.05);
     if(!simple&&!soft)for(let j=0;j<14;j++){let t=rnd(-.3,.33),s=chance(.5)?1:-1;line([[0,t*a],[w*s*rnd(.12,.85),t*a-w*.7]],N+'b0',.86)}
     ctx.restore()
   }
 }
 function stone(x,y,w,h,c=p.stone,d=p.slate,weight=1.2) {
   const top=blob(x,y-h*.74,w,h*.34,.135,26,-h*.08);
   const wall=top.slice(0,14).map(([a,b],i)=>[x+(a-x)*1.07,b+h*rnd(.54,.67)]).reverse();
   poly(top.slice(0,14).concat(wall),d,weight);
   if(!simple&&!soft&&w>8){
     for(let j=0;j<w*.41;j++){
       const i=floor(rnd(1,13)),t=r(),[X,Y]=top[i],u=mix(X,top[i+1][0],t),v=mix(Y,top[i+1][1],t);
       line([[u,v],[u+(u-x)*.06+rnd(-1,1),v+h*rnd(.07,.54)]],chance(.5)?N+'ab':c,.83)
     }
   }
   poly(top,c,weight);
   if(w>19&&!simple){scar(x+w*.55,y-h*.78,-w*.25,h*.18,d);hatches(x-w*.59,y-h*.82,w*.42,h*.15,5,d,3)}
 }


 // Landscape • a belt of wind-carved mesas surrounds the clearing.
 function sky(){
   ctx.fillStyle=vertical(0,max(170,hz*1.23),p.sky,p.haze,p.far);ctx.fillRect(0,0,W,H);
   const sun=P(dune?-17:12,dune?19:W<745?36:23,-95),u=sun.x,y=sun.y,a=(dune?184:94)*sat(cam.focal/1100,.5,1.25);
   if(sun.depth>0&&u>-a*2&&u<W+a*2){
     glaze(u,y,a*2.55,p.sun+'9f');
     if(dune){
       ctx.save();ctx.translate(u,y);ctx.rotate(-.32);arc(0,0,a,a,vertical(-a,2*a,p.sun,p.petal,p.red),1.8);
       ctx.save();ctx.clip();
       for(let j=0;j<52;j++){let v=rnd(-a,a);ctx.fillStyle=pick([p.red,p.sun,p.petal,p.flower])+'65';ctx.fillRect(-a,v,2*a,rnd(1,13))}
       ctx.restore();
       for(let i=0;i<16;i++){ctx.beginPath();ctx.ellipse(0,0,a*(1.37+.04*i),a*(.19+.007*i),0,-.98,Math.PI+.98);stroke(i%4?p.sun:p.petal,rnd(1,4))}
       ctx.restore()
     }else{arc(u,y,a,a,p.sun);arc(u,y,a+5,a+5,null,.76,p.sun)}
     arc(u-173,y-62,night?22:12,night?p.straw:p.sun+'c0');
   }
   const shift=opt.yaw||0;
   for(let i=0;i<(night?230:46);i++){
     const x=((r()*W-shift*cam.focal)%W+W)%W,Y=r()*max(70,hz);arc(x,Y,rnd(.4,1.6),1,p.sun+'b5')
   }
   for(let i=0;i<(night?10:25);i++){
     const x=((r()*W-shift*cam.focal)%W+W)%W,Y=r()*max(70,hz),s=rnd(60,390);
     poly(blob(x,Y,s,s*rnd(.003,.027),.25,26),p.sun+'35',0)
   }
   if(ice)for(let i=0;i<3;i++){
     for(let x=0;x<W;x+=2){
       let y=110+38*sin(x*.006+i+shift)+25*sin(x*.014+shift)+i*30;
       ctx.fillStyle=vertical(y-140,140,p.mint+'00',p.mint+'85');ctx.fillRect(x,y-140,2,143)
     }
   }
 }
 function mesa(x,y,w,h,f,tier,detail) {
   const t=y-h,lean=rnd(-.26,.26), l=w*rnd(.55,1.06),u=x+lean*w;
   const edge=paint(f,p.ridge,tier===0?.22:.44);
   let side=[[x-w,y],[x-w*.87,t+h*.72],[u-l*.8,t+h*.4],[u-l,t+h*.16],[u-l*.94,t+h*.081],[u-l*.65,t+h*.02],[u-l*.28,t],[u+l*.66,t+h*.026],[u+l*.95,t+h*.09],[u+l,t+h*.2],[u+l*.73,t+h*.57],[x+w*.98,y]];
   let arr=spline(side,6).map(([a,b])=>[a+rnd(-1.5,1.5),b+rnd(-1.1,1.1)]);
   poly(arr,vertical(t,h,f,paint(f,p.far,.24)),tier<1?.55:.91,edge);
   if(!soft&&!opt.fast){
     ctx.save();ctx.clip();
     poly([[u-l*.3,t-2],[u-l*.17,t+h*.17],[u-l*.35,t+h*.3],[x-l*.6,y],[x-w*2,y],[x-w*2,t-2]],edge+'5f',0);
     for(let i=0;i<36;i++){const v=rnd(-.9,.9),a=u+v*l,b=t+h*rnd(.14,.75);line([[a,b],[mix(a,x+v*w,.45),b+h*rnd(.05,.58)]],edge+'45',rnd(.4,3.8))}
     for(let i=0;i<6;i++){scar(u+l*rnd(-1,1),t+h*rnd(.04,.74),rnd(-.6,.6)*l,h*.17,edge)}
     for(let i=0;i<28;i++){const a=u+l*rnd(-1,1),b=t+h*rnd(.08,.72);arc(a,b,rnd(2,10),rnd(2,10),p.far+'72',.6,edge)}
     ctx.restore()
   }
   if(detail){
     for(let i=0;i<16;i++){
       let X=u+l*rnd(-.7,.64),Y=t+h*.046,B=Y-rnd(.02,.25)*w;
       if(chance(.42)){line([[X,Y],[X+2,B]],edge,1.1);arc(X+2,B,3,8,edge)}
       else arc(X,Y,rnd(4,17),rnd(4,26),edge)
     }
   }
 }
 function landscape(){
   for(let j=0;j<(dune?2:3);j++){
     let count=[51,32,20][j],rad=[115,66,37][j],pts=[];
     for(let i=0;i<count;i++){
       seedAt(i+j*71+50);
       let t=TAU*(i+rnd(-.19,.19))/count, R=rad*rnd(.84,1.17),x=R*sin(t),z=-R*cos(t),a=P(x,0,z);
       if(a.depth<6)continue;
       const w=R*rnd(.09,.21)*a.k;
       let size=R*rnd(.092,.367)*(dune?.62:1);
       if(i===0)size*=.32;
       if(j>0&&i===1)size*=.61;
       if(a.x+w*2<0||a.x-w*2>W)continue;
       pts.push({i,x:a.x,y:a.y+60,w,h:size*a.k+60,d:a.depth})
     }
     for(let q of pts.sort((a,b)=>b.d-a.d)){
       seedAt(q.i+j*71+75);let f=paint([p.far,p.cliff,p.range][j],p.haze,rnd(.03,.25));
       mesa(q.x,q.y,q.w,q.h,f,j,j>0)
     }
     ctx.fillStyle=vertical(hz-140,280,p.haze+'00',p.haze+['83','77','52'][j]);ctx.fillRect(0,0,W,H)
   }
   if(dune)return;
   // Forest receding through the blue-green haze.
   for(let j=0;j<3;j++){
     const rr=27-j*6,n=120-j*24;
     for(let i=0;i<n;i++){
       seedAt(528+i+j*334);const t=i*TAU/n,rad=rr*rnd(.81,1.1),X=sin(t)*rad,Z=-cos(t)*rad,a=P(X,0,Z);
       let h=a.k*rnd(1.5,4.8),w=rnd(.22,.88)*h;
       if(a.depth<cam.r+5||a.x+w<0||a.x-w>W)continue;
       let c=paint([p.range,p.ridge,p.under][j],p.far,rnd(.06,.46));
       if(chance(.44)){
         for(let k=0;k<8;k++){let x=a.x+rnd(-w,w);
           leaf(x,a.y,rnd(-w*.26,w*.26),-h*rnd(.4,1.25),w*rnd(.12,.45),c,null,paint(c,p.dark,.35),.61)}
       }else puff(a.x,a.y-h*.25,w*.86,h*.69,c,paint(c,p.ridge,.65),.73,.28,paint(c,p.dark,.46))
     }
   }
 }
 function cord(x,y,len,dx,c,leafy=false,thick=1.4) {
    const bend=rnd(-.07,.07)*len,xy=t=>[x+t*dx+bend*sin(t*4),y+len*t],a=[];
    for(let i=0;i<=18;i++)a.push(xy(i/18));
    line(a,c,thick);
    if(leafy)for(let j=0;j<9;j++){
      const k=r(),[u,v]=xy(k),s=rnd(.04,.18)*len;
      leaf(u,v,(j%2?1:-1)*s*.7,s,s*.25,chance(.4)?p.turf:c,null,c,.65)
    }
    if(chance(.27))arc(...xy(1),2.6,7,p.straw,1,c)
 }
 function arch(t,rad,h,span,foot,kind,i){
   seedAt(i*191+613);
   let xa=sin(t),za=-cos(t),z0=Z(xa*rad,za*rad),s=span*.5;
   if(z0>1.2||!g||kind<2&&z0<-rad*.76)return;
   const pt=(x,y,w,n=0)=>[(rad+n)*xa-x*za,y*g,(rad+n)*za+x*xa,w*pow(g,.5)];
   let a=pt(-s,0,foot),b=pt(s,0,foot);
   if(P(...a).depth<2||P(...b).depth<2)return;
   let skew=rnd(-.23,.19),ctrl=[pt(-s,-1,foot*1.24),pt(-s*.89,h*.26,foot*.83,rnd(-.8,.8)),pt(-s*.61,h*rnd(.55,.85),foot*.62),pt(s*skew,h,foot*.52,rnd(-2,2)),pt(s*.46,h*.88,foot*.54),pt(s*.84,h*.53,foot*.68,rnd(-2,1)),pt(s,.1,foot),pt(1.05*s,-2,foot*1.29)];
   if(kind===2)ctrl=[pt(-s,-2,foot*1.28),pt(-s*.99,h*.22,foot*1.06),pt(-s*.78,h*.68,foot*.76,-1.1),pt(-s*.43,h*.87,foot*.68),pt(.09*s,h,foot*.51,-2),pt(.49*s,h*.86,foot*.58),pt(.69*s,h*.63,foot*.64),pt(s*.87,h*.36,foot*.93,1),pt(s,.12,foot),pt(s*1.04,-2,foot*1.65)];
   let c=kind===2?p.bark:kind===1?paint(p.bark,p.range,.35):paint(p.ridge,p.cliff,.26),
       d=kind===2?p.barkHi:paint(c,p.cliff,.21),edge=kind===2?N:paint(c,N,.6);
   const coords=spline(ctrl,12).map(([x,y,z,w])=>{const a=P(x,y,z);a.w=w*a.k;return a});
   const get=t=>coords[floor(sat(t)*(coords.length-1))];
   for(let j=0;j<33;j++){
     const t=rnd(.19,.79),q=get(t),size=q.w*rnd(.6,3.4)+12;
     if(chance(.48)){
       let q2=get(t+rnd(.02,.1));curve(q.x,q.y,(q.x+q2.x)*.5+rnd(-25,25),max(q.y,q2.y)+size*2.2,q2.x,q2.y,edge,rnd(.95,3.4))
     }else cord(q.x,q.y,size,rnd(-.14,.14)*size,edge,chance(.21),rnd(.86,2.7))
     if(kind!==2&&chance(.43))twig(q.x,q.y,q.x+size*.14,q.y+size*1.7,q.w*.36,1.2,c)
   }
   const {a:arr,off}=tube(ctrl,c,d,{weight:kind===2?2:1.3,rough:.068,shadow:paint(c,p.dark,.52),steps:11,edge,detail:kind?195:24});
   for(let j=6;j<arr.length-3;j+=floor(rnd(6,13))){
     const q=arr[j],[x,y]=off(q,.97),q2=arr[j+2],[a,b]=off(q2,-.95);
     if(!simple&&!soft){scar(x,y,a-x,b-y,edge,kind===2?1.52:.97);scar(x+(a-x)*.46,y+(b-y)*.46,q.w*.48,-q.w*.19,edge)}
   }
   seedAt(i*519+508);
   for(let j=0;j<(kind===2?15:7);j++){
     const t=rnd(.12,.86),q=get(t),s=q.w*(kind===2?.39:.66);
     if(t>.3&&t<.66&&chance(.58)){moss(q.x,q.y-q.w*.66,s*1.7,2);continue}
     const x=q.x+rnd(-.46,.46)*q.w,y=q.y+rnd(-.5,.5)*q.w;
     const f=kind===2?(chance(.53)?p.stain:p.red):p.ridge;
     for(let k=0;k<11;k++){
       let l=rnd(.06,.53)*s,u=x+rnd(-1,1)*s,b=y+rnd(-.72,.72)*s;
       poly(blob(u,b,l,l*rnd(.56,1.48),.16,11),paint(f,c,rnd(.1,.64)),1.05,edge);
       if(l>5)arc(u-l*.31,b-l*.45,l*.4,l*.1,p.petal+'a9')
     }
   }
 }
 function ruins(){
    for(let j=0;j<11;j++){let a=j*TAU/11-.17;arch(a,21,6.5+sin(j*6)*3,17.5,2.2,0,j+1)}
    if(dune||id===6||id===7||ice)return;
    for(let j=0;j<5;j++){
      let a=j*TAU/5+.42;
      arch(a,13,6.65+cos(j*7.08)*1.6,16.5,1.59,1,j+31)
    }
    for(let j=0;j<3;j++){
      let a=j*TAU/3-.011;
      if(cos((opt.yaw||0)+a)>.37)arch(a,5.8,11.7,23.4,2.26,2,j+68)
    }
 }
 function monolith(x,y,w,h,shade=0) {
    let col=paint(p.stone,p.range,shade),b=paint(p.slate,p.ridge,shade);
    const l=w*rnd(-.29,.29),top=y-h;
    let knots=[[x-w,y],[x-w*.91+l,top+h*.18],[x-.81*w+l,top+h*.05],[x+l-.33*w,top],[x+l+w*.43,top+.02*h],[x+l+w*.84,top+h*.11],[x+l+w*.95,top+.34*h],[x+w,y]];
    const arr=spline(knots,6).map(([u,v])=>[u+rnd(-.98,.98),v+rnd(-1,1)]);
    poly(arr,vertical(top,h,col,paint(col,b,.25),b),1.37);
    ctx.save();ctx.clip();
    poly([[x-w+l,top],[x+l-w*.66,top],[x+l-w*.42,top+h*.32],[x-w*.63,y-.2*h],[x-w*.2,y],[x-2*w,y]],b+'83',0);
    for(let i=0;i<10;i++){let u=x+w*rnd(-1,1),v=y-h*rnd(.03,.98);
      scar(u,v,rnd(-.9,.9)*w,rnd(.13,.4)*w,N+'a7');hatches(u,v,w*.15,w*.06,6,b,3)}
    for(let j=0;j<18;j++){
      const a=rnd(0,1),u=x-w*.8+l+.84*w*a+rnd(-.29,.26)*w,v=y-a*h*.7;
      let s=rnd(.02,.24)*w;puff(u,v,s,s,p.moss,p.turf,1,.4)
    }
    ctx.restore()
 }
 function banks(){
    let things=[];
    for(let i=0;i<220;i++){
      seedAt(i+500);let t=TAU*i/220,rad=rnd(8.3,15.3),x=rad*sin(t),z=-rad*cos(t),q=P(x,0,z);
      if(q.depth<cam.r-.1||q.x<-290||q.x>W+290)continue;
      things.push({...q,i,rad})
    }
    for(let i=0;i<10;i++){
      let t=i*TAU/10+.11,x=11*sin(t),z=-11*cos(t),q=P(x,0,z);
      if(q.depth<cam.r+.01||q.x<-290||q.x>W+290)continue;
      things.push({...q,i:i+340,monolith:true})
    }
    things.sort((a,b)=>b.depth-a.depth).forEach(({x,y,k,i,monolith:m})=>{
      seedAt(i+280);
      if(m&&i!==340){
        if(dune||ice){
          for(let j=0;j<6;j++){const dx=k*rnd(-.8,.83),h=k*rnd(1.2,5),col=ice?p.stone:p.bark;
            poly([[x+dx,y],[x+dx*1.5-k*.32,y-h],[x+dx*1.54+k*.08,y-h-k*.25],[x+dx+k*.52,y-.2*k]],col,1.3);
            poly([[x+dx,y],[x+dx*1.54+k*.08,y-h-k*.25],[x+dx+k*.52,y-.2*k]],ice?p.cliff:p.barkHi,1)
          }
        }else {
          monolith(x,y,k*rnd(.46,1.6),k*rnd(2.4,6.7),rnd(.01,.3));moss(x,y,k*1.75,0)
        }
        return
      }
      let s=k*rnd(.6,2.12)*(.29+g*.71),a=r();
      if(a<.23)agave(x,y,s*rnd(.8,1.82),pick([0,1,1,2]),9);
      else if(a<.49)moss(x,y,s,pick([0,1,1,2,2,4]));
      else if(a<.71)puff(x,y-s*.52,s*.85,s*.94,pick([p.lawn,p.moss,p.turf]),p.deep,1,.68);
      else if(a<.89)plumes(x,y,s*1.21,p.straw,3);
      else stone(x,y,s,s*.61,p.slate,p.ridge);
    })
 }


 function sunshine(){
   const x=P(12,23,-95).x;
   if(x<-W||x>W*2)return;
   const gl=night?p.foam:p.sun;
   if(!dune&&!night){
     glaze(x,173,min(540,W*.5),gl+'ad');
     for(let i=0;i<7;i++){
       const u=x+rnd(-205,310),d=rnd(6,i%3?55:167),s=i%3?'27':'3d';
       poly([[u,0],[u+d,0],[u+d-423,725],[u-467,725]],vertical(0,710,gl+s,gl+'00'),0)
     }
   }
 }
 function shore(rad,h,phase,steps=150) {
    let arr=[];
    for(let j=0;j<steps;j++){
      const t=TAU*(j/steps-.25),a=rad*(1+.036*sin(t*6+phase)+.022*cos(t*11-phase)+.013*sin(t*19));
      let q=P(a*sin(t),h,a*cos(t));arr.push([q.x,q.y])
    }return arr
 }
 function grass(x,y,w,num,color,d){
    if(simple)return;
    ctx.beginPath();
    for(let k=0;k<num;k++){
      let X=x+w*rnd(-1,1),Y=y+rnd(-.22,.22)*w,l=rnd(.11,.44)*w;
      const b=rnd(.22,1)*l;
      ctx.moveTo(X,Y);ctx.quadraticCurveTo(X+l*.47,Y-b,X+l,Y-b*.68)
    }stroke(color,d)
 }
 function humus(rad1,rad2,num,front=false){
   if(simple)return;
   ctx.beginPath();
   for(let j=0;j<num;j++){
     let t=rnd(0,TAU),R=rnd(rad1,rad2),a=A(sin(t)*R,.018,cos(t)*R);
     if(a.x<-20||a.x>W+20||a.y>H+12||a.depth<1)continue;
     const w=a.k*rnd(.01,.14);
     ctx.moveTo(a.x,a.y);ctx.lineTo(a.x+w,a.y+rnd(-1,1))
   }stroke(N+'87',front?1.1:.8);
   for(let j=0;j<num*.24;j++){
     let t=rnd(0,TAU),R=rnd(rad1,rad2),a=A(sin(t)*R,.018,cos(t)*R);
     if(a.x<-40||a.x>W+40||a.y>H+12||a.depth<1)continue;
     if(chance(.55))grass(a.x,a.y,a.k*rnd(.025,.15),6,N+'b5',.84);
     else arc(a.x,a.y,rnd(.012,.069)*a.k,.01*a.k,p.mint+'b7')
   }
 }
 function ground(){
   const on=A(0,0,-9).y;
   ctx.fillStyle=vertical(on-14,max(H-on,10),p.deep,p.turf,p.under);ctx.fillRect(0,on-12,W,H);
   seedAt(147);
   for(let i=0;i<330;i++){
     let a=rnd(0,TAU),b=rnd(7.6,14.3),q=A(b*sin(a),.006,b*cos(a));
     if(q.y>H+10||q.x< -240||q.x>W+240)continue;
     poly(blob(q.x,q.y,q.k*rnd(.4,1.5),q.k*rnd(.035,.24),.36,21),pick([p.dark,p.turf,p.moss,p.lawn])+'43',0)
   }
   humus(7.6,12.7,3900,true)
 }
 function reflect(cv,y0,top,bottom,opacity,phase=0){
   if(bottom<top||bottom<0||top>H)return;
   ctx.save();ctx.globalAlpha*=opacity;
   if(!opt.ripple){
     ctx.translate(0,y0*2);ctx.scale(1,-1);ctx.drawImage(cv,0,0,W,H)
   }else for(let y=top;y<bottom;){
     let h=rnd(1.75,6.5),dx=(sin(y*.3+phase)+rnd(-.8,.8))*(2+(y-top)*.041);
     let v=(y0*2-y-h+rnd(-1,1))*px;
     if(v>0)ctx.drawImage(cv,0,v,cv.width,h*px,dx,y,W,h+.65);
     y+=h
   }ctx.restore()
 }
 function pond(){
    const back=A(0,0,-7.6).y,near=A(0,0,7.6).y;
    seedAt(7780);
    const outline=shore(7.84,.001,.4);
    ctx.save();path(outline,true);ctx.clip();
    const src=simple?null:surface(canvas.width,canvas.height);
    if(src)src.getContext('2d').drawImage(canvas,0,0);
    ctx.fillStyle=vertical(back,near-back,p.deep,p.water,paint(p.water,p.foam,.35),p.water,p.deep);
    ctx.fillRect(0,0,W,H);
    if(src)reflect(src,back+12,back,near+45,.4);
    ctx.fillStyle=vertical(back,max(1,near-back),p.deep+'80',p.foam+'31',p.deep+'6d');ctx.fillRect(0,0,W,H);
    const sh=shore(4.16,.01,.5);
    poly(sh,p.deep+'a0',0);
    if(!simple)for(let j=0;j<1200;j++){
      let xx=rnd(-8.1,8.1),zz=rnd(-8.1,8.1),q=A(xx,.001,zz);
      if(q.y<back-9||q.y>near+30||q.x>W+50||q.x<-50)continue;
      let w=q.k*rnd(.055,.75),color=pick([p.sun+'8c',p.foam+'94',p.deep+'78',p.water+'9d']);
      poly([[q.x-w*.6,q.y],[q.x,q.y-rnd(.42,2)],[q.x+w,q.y],[q.x-w*.25,q.y+.92]],color,0)
    }
    for(let i=0;i<6;i++){
      let a=shore(7.4+rnd(-.55,.47),.006,i);line(a,p.foam+'ae',.98)
    }
    ctx.restore();path(outline,true);stroke(N,1.44);
    seedAt(74);
    if(dune||ice)return;
    for(let i=0;i<17;i++){
      seedAt(601+i);let t=rnd(-3.14,3.14),s=rnd(5.2,7.2);
      for(let j=0;j<12;j++){
        const a=t+rnd(-.16,.16),b=s+rnd(-.61,.61),q=P(b*sin(a),.022,b*cos(a));
        if(q.x<-50||q.x>W+50)continue;
        let w=q.k*rnd(.037,.21);
        arc(q.x,q.y+1.4,w*1.31,w*.36,p.dark+'8d');
        arc(q.x,q.y,w,w*.33,pick([p.moss,p.turf,p.mint]),.77);
        if(j===0||chance(.04))bud(q.x,q.y,max(3,w*.61),p.wood,p.petal);
      }
    }
 }
 function bud(x,y,s,c,d,n=7){
    for(let i=0;i<n;i++){
      let a=(i-(n-1)*.5)*2.47/n;
      leaf(x,y,s*sin(a),-s*cos(a)*rnd(.85,1.35),s*.39,i%2?c:d,null,N,.72)
    }
 }
 function mushroom(x,y,s,k=1) {
   ctx.save();ctx.translate(x,y);ctx.rotate(rnd(-.32,.32));
   let h=s*rnd(.64,1.45),w=s*rnd(.44,.87);
   poly([[-s*.16,0],[-s*.06,-h],[s*.07,-h],[s*.15,0]],p.stone,.8);
   const c=k?p.flower:p.light;
   ctx.beginPath();ctx.moveTo(-w,-h);ctx.bezierCurveTo(-w,-h-s*.86,w,-h-s*.83,w,-h);ctx.bezierCurveTo(w,-h+s*.2,-w,-h+s*.2,-w,-h);finish(vertical(-h-s*.58,s*.64,k?p.petal:p.sun,c),.96);
   arc(-.23*w,-h-s*.33,w*.15,w*.085,p.sun);
   arc(.26*w,-h-s*.22,w*.11,w*.13,p.sun);ctx.restore()
 }
 function colony(x,y,s,n=8,inside=false){
    if(opt.fast&&!inside)return stamp('caps'+n,x,y,s,()=>colony(0,0,42,n,true));
    for(let i=0;i<n;i++)mushroom(x+rnd(-1,1)*s,y+rnd(-.12,.1)*s,rnd(.25,.84)*s,chance(.85)?1:0)
 }
 function stepping(){
   let list=[];
   for(let j=0;j<7;j++){
     let t=.13+j*.091+sin(j*1.2)*.11,R=3.12+j*.79;
     const q=P(sin(t)*R,0,cos(t)*R);list.push({...q,j})
   }
   list.sort((a,b)=>b.depth-a.depth);
   for(const q of list){
     seedAt(q.j+835);let w=q.k*rnd(.55,.94);
     arc(q.x,q.y,w*1.23,w*.27,p.deep+'d9');
     arc(q.x,q.y,w*1.39,w*.34,null,.92,p.foam+'ca');
     stone(q.x,q.y,w,w*rnd(.23,.35));
     for(let i=0;i<6;i++)arc(q.x+rnd(-.65,.65)*w,q.y-w*rnd(.17,.27),.023*w,.012*w,p.slate,.49)
   }
 }
 function island(){
    const shape=shore(3.67,.26,.16,142),a=shore(3.84,.022,.16,142);
    poly(a,p.slate,1.55);
    for(let i=0;i<142;i++){
      let j=(i+1)%142,q=shape[i],b=shape[j];
      if(i%4===0){let Q=shape[(i+4)%142],B=a[(i+4)%142];
        poly([q,Q,B,a[i]],pick([p.slate,p.slate,p.range,p.slate]),.79)}
      if(!simple)for(let n=0;n<6;n++){
        const f=r(),X=mix(q[0],b[0],f),Y=mix(q[1],b[1],f);
        line([[X,Y],[X+(a[i][0]-q[0])*rnd(.37,1)+rnd(-2,2),Y+center.k*rnd(.032,.23)]],pick([N,p.stone,p.stone])+'bc',rnd(.5,1.16))
      }
    }
    poly(shape,vertical(center.y-84,154,p.moss,p.lawn,p.turf),1.3);
    ctx.save();ctx.clip();humus(.3,3.75,1280);
    for(let i=0;i<63;i++){
      let t=r()*TAU,R=rnd(.7,3.41),q=P(R*sin(t),.28,R*cos(t));
      poly(blob(q.x,q.y,q.k*rnd(.23,.64),q.k*rnd(.031,.115),.44,17),pick([p.deep,p.lawn,p.under,p.mint])+'6d',0)
    }
    let a0=P(-.75,.31,0);
    poly(blob(a0.x,a0.y,2.53*a0.k,.39*a0.k,.22,57),p.deep+'87',0);
    ctx.restore();
    for(let i=0;i<52;i++){
      seedAt(i+1256);let t=TAU*i/52,rad=3.34+rnd(-.3,.23),x=rad*sin(t),z=rad*cos(t);
      const q=P(x,.246,z),{x:u,y:v,k}=q;
      if(Z(x,z)>1.7&&abs(q.x-center.x)<2.7*k)continue;
      if(i%3===0)stone(u,v,k*rnd(.23,.61),k*rnd(.12,.34));
      if(i%5===1)moss(u,v,k*rnd(.21,.41),0);
      if(i%4===1)agave(u,v,k*rnd(.21,.94)*g,0,9);
      if(i%7===0&&!ice&&i!==21)plumes(u,v,k*rnd(.69,1.3)*g,p.straw,4);
      if(i%6===1)colony(u,v,k*.31)
    }
 }
 // The crown is grown outwards from a twisted trunk. Umbels overlap in
 // depth order. Their seeds hang from small forks in each flower head.
 function tassel(x,y,w,len,k){
   const n=simple?2:max(2,ceil(w/4)),d=k?p.wine:p.red;
   for(let i=0;i<n;i++){
     const dx=rnd(-.9,.9)*w,l=len*rnd(.51,1.1)*(1-abs(dx/w)*.43),b=rnd(-.08,.08)*l;
     curve(x+dx,y,x+dx+b*.8,y+l*.5,x+dx+b,y+l,N,1.1);
     for(let j=0;j<(simple?3:7);j++){
       let t=j/(simple?3:7),a=x+dx+b*t,u=y+l*t,sz=rnd(.095,.22)*len*(1-t*.52);
       if(sz>0)leaf(a,u,sz*rnd(-.66,.66),sz,sz*.64,pick([d,p.red,p.flower,p.petal,p.flower]),null,p.wine,.76)
     }
     arc(x+dx+b,y+l,1.2,2.1,p.petal,.6,p.wine)
   }
 }
 function florets(q,shade,index){
   const {x,y,k}=P(q[0],q[1],q[2]),w=k*q[3];
   seedAt(5698+q.variant);
   if(opt.fast)return stamp('umbel'+shade+q.variant%9,x,y,w,()=>umbel(0,0,42,shade));
   umbel(x,y,w,shade);
   if(!shade&&q.variant%2===0&&w>6)hanging.push([x,y,w,q.variant])
 }
 function umbel(x,y,w,shade){
   const h=w*rnd(.25,.46);
   if(x<-2*w||x>W+2*w||w<1)return;
   const a=shade?p.flower:p.petal,b=shade?p.wine:p.red;
   for(let i=0;i<6;i++){
     const dx=rnd(-.95,.95),s=w*(.18+.52*(1-abs(dx)));
     let u=x+dx*w,v=y+rnd(-1,.68)*h;
     puff(u,v,s,h*rnd(.36,.71),a,b,1,.11,p.wine)
   }
   for(let i=0;i<5;i++){
     const dx=rnd(-.97,.97),u=x+dx*w,v=y+h*(.36+sin(4*dx)*.25),s=w*rnd(.051,.21);
     if(chance(.89))tassel(u,v,s,rnd(.32,1.29)*w,shade)
   }
   for(let i=0;i<(simple?10:27);i++){
     const t=rnd(-.96,.96),v=rnd(-1.14,.63),u=x+t*w,Y=y+h*(v+abs(t)*.44),s=w*rnd(.032,.23);
     const hue=v<-.52?pick([p.petal,p.flower,p.petal]):pick([p.flower,p.red,p.flower,a,b]);
     let arr=blob(u,Y,s*.74,s*rnd(.61,1.29),.24,17);
     poly(arr,hue,chance(.81)?.8:0,p.wine);
     if(chance(.7))arc(u-s*.28,Y-s*.38,s*.35,s*.19,pick([p.wood,p.petal]));
   }
   if(!simple)for(let i=0;i<38;i++){
     let a=rnd(-1.2,1.2),b=rnd(-1.61,.57),u=x+a*w,v=y+b*h;
     dot(u,v,rnd(.76,2.41),pick([p.sun,p.red,p.wine,p.petal]));
   }
 }
 function tree(ox,oz,height=1,age=1,rotate=0){
   if(age<.012)return;
   seedAt(943);
   const ax=cos(rotate),az=sin(rotate);
   function grow(x,y,z,w=0){
     const h=height*age;
     return [ox+(ax*x-az*z)*h,.29+y*h,oz+(az*x+ax*z)*h,w*height*sqrt(age)]
   }
   const bark=(arr,n=10,lw=1.25,c=p.stain,hi=p.wood)=>tube(arr.map(a=>grow(...a)),c,hi,{rough:.1,detail:n,weight:lw,shadow:p.wine,steps:5});
   let heads=[],branches=[];
   // Primary branches are distributed in three dimensions, at several heights.
   for(let i=0;i<12;i++){
     const t=TAU*i/12+rnd(-.15,.15),d=rnd(3.2,4.5),x=cos(t)*d,z=sin(t)*d*.76,
       X=x+1.04,y=rnd(3.72,4.9),bend=rnd(-.67,.42),Y=y-3.29;
     const branch=[[.12,2.99,0,.235],[.74,3.39,.07,.205],[1.01+x*.37,3.58+Y*.21,z*.4,.149],[1.02+x*.67,3.58+Y*.54,z*.71,.125],[1+x*.82,y-.04,z*.92,.077],[X,y+.17,z,.023]];
     if(x<-.62){branch[0]=[.13,2.83,.03,.19];branch[1]=[.02,3.39,.03,.17];branch[2]=[.44+x*.33,3.57+Y*.24,z*.44,.137]}
     for(let j=0;j<3;j++){
       let off=rnd(-.74,.85),xx=X+rnd(-.79,.8),zz=z+off,yy=y+rnd(.02,.59);
       let a=branch.slice(3,5).map(a=>[...a.slice(0,3),.067]);
       a.push([xx*.93,yy-.13,zz*.94,.044],[xx,yy,zz,.012]);branches.push(a);
       heads.push(grow(xx,yy,zz,rnd(.56,1.05)))
     }
     branches.push(branch)
   }
   // A second, uplifted spray leaves an asymmetric opening above the trunk.
   const B=[[.28,2.91,.18,.24],[.93,3.8,-.04,.22],[.58,4.24,-.27,.161],[.11,4.75,-.14,.135],[.39,5.38,.04,.078],[1.23,5.92,.16,.035]];
   for(let i=0;i<9;i++){
     let t=TAU*i/9,x=rnd(1.45,2.84)*cos(t)-.04,y=5.66+rnd(-.11,.72),z=1.46*sin(t);
     branches.push([[.18,4.75,-.14,.119],[x*.32,5.22,z*.36,.09],[x*.82,y-.25,z,.058],[x,y,z,.019]]);
     heads.push(grow(x,y,z,rnd(.62,1.08)))
   }
   const byDepth=(a,b)=>Z(a[0],a[2])-Z(b[0],b[2]);
   heads.forEach((q,i)=>q.variant=i);
   heads.sort(byDepth);
   const cut=Z(ox,oz)-.16;
   const back=a=>{const [x,,z]=grow(...a.at(-1));return Z(x,z)<cut};
   branches.filter(back).forEach(a=>bark(a,3,1.1));
   heads.forEach((q,i)=>{if(Z(q[0],q[2])<cut)florets(q,true,i)});
   seedAt(7145);
   for(let j=0;j<13;j++){
     const t=j*TAU/13,dx=cos(t),dz=sin(t),l=rnd(.87,2.71);
     bark([[0,.66,0,.26],[dx*.46,.24,dz*.36,.205],[dx*l*.66,.11,dz*l*.48,.108],[dx*l,.021,dz*l*.7,.013]],9)
   }
   bark(B,29,1.38);
   const trunk=[[0,.06,0,.66],[.13,.52,-.14,.48],[.74,1.24,-.08,.41],[.8,1.73,.08,.33],[.23,2.56,0,.31],[.05,3.11,0,.245],[-.7,3.71,-.31,.12],[-1.33,4.11,-.68,.012]];
   bark(trunk,70,1.74);
   bark([[-.51,.04,.34,.25],[.08,.32,.38,.186],[.59,.98,.32,.17],[.99,1.56,.1,.13],[.84,2.14,.04,.039]],21,1.12);
   bark([[.21,1.02,.1,.082],[.57,1.65,.41,.145],[.34,2.26,.32,.14],[-.19,2.82,.02,.12],[-.24,3.25,-.11,.065]],35,1.12);
   branches.filter(a=>!back(a)).forEach(a=>bark(a,4,.99));
   for(let i=0;i<31;i++) {
     let z=rnd(.27,1.55),x=.39+sin(z*5.78)*.39,y=rnd(.09,1.85);
     let n=P(...grow(x*.75+.32*y,y,z*.32));
     if(i%2){const w=rnd(.02,.07)*n.k*height*age;arc(n.x,n.y,w,w*.72,p.stain,.77)}
   }
   heads.forEach((q,i)=>{if(Z(q[0],q[2])>=cut)florets(q,false,i)});
   let a=P(ox,.29,oz);
   moss(a.x-a.k*.45,a.y,a.k*.54*height*age,1);
   colony(a.x+a.k*.23,a.y+3,a.k*.36*height*age);
 }


 function beetle(x,y,s,dir=-1,t=0){
    ctx.save();ctx.translate(x,y);ctx.scale(dir*s/40,s/40);
    arc(1,1,25,5,N+'b6');
    for(let i=0;i<6;i++){const l=i*6-13;line([[l*.72,-15],[l,-7],[l*1.48+3*sin(i*3+t*6),0]],N,2)}
    ctx.beginPath();ctx.moveTo(-20,-9);ctx.quadraticCurveTo(-12,-46,-2,-47);ctx.bezierCurveTo(10,-50,15,-42,19,-12);ctx.quadraticCurveTo(2,-4,-20,-9);finish(vertical(-45,40,p.barkHi,p.dark),1.8);
    arc(11,-29,3.2,4.7,p.flower,1.45);arc(5,-24,1.86,2.4,p.straw,1.21);
    arc(13,-19,1,2,p.red);line([[-12,-14],[-9,-20]],N,1.27);
    ctx.restore()
 }
 function deer(x,y,h,dir=1,grazing=0,step=0,c=p.barkHi){
   ctx.save();ctx.translate(x,y);ctx.scale(dir*h/120,h/120);
   arc(0,1,43,5,N+'84');
   const bone=paint(c,p.ink,.3),lit=paint(c,p.wood,.42);
   for(let i=0;i<4;i++){
     const w=i<2?-1:1,d=(i%2)*9-4,f=sin(step+Math.PI*(i%2))*8*w,l=step===0?0:max(0,cos(step+Math.PI*(i%2)))*7;
     const xx=18*w+d;
     line([[xx,-45],[xx-w*6+f*.36,-23-l],[xx+f,-2-l]],N,5);
     line([[xx,-45],[xx-w*6+f*.36,-23-l],[xx+f,-2-l]],i%2?c:bone,2.5);
   }
   leaf(-27,-51,-16,-12,7,p.wood,c,N,1.25);
   arc(0,-49,35,16,c,1.68);arc(-8,-54,22,8,lit,0);
   for(let j=0;j<6;j++)arc((j-2)*5-4,-54+sin(j*3.4)*4,1.42,1.7,p.wood);
   ctx.translate(21,-49);ctx.rotate(grazing*1.93);
   poly([[-11,2],[13,-39],[24,-38],[9,6]],c,1.5);
   ctx.translate(21,-39);ctx.rotate(-grazing*1.13);
   leaf(-4,-6,-15,-10,7,c,lit,N);leaf(3,-8,4,-13,5,c,lit);
   for(let i=0;i<2;i++){
     let u=i?3:-3;line([[0,-5],[u*2,-18],[u*3,-21],[u*4,-32]],p.stone,2.3);line([[u*2,-18],[u*2,-28]],p.stone,1.7);line([[u*3,-21],[u*5,-24]],p.stone,1.5)
   }
   arc(3,-1,13,9,c,1.38,N,.14);
   arc(14,3,6,4.6,lit,1.16,N,.41);arc(5,-2,2,2,N);arc(19,2,2,2,N);
   ctx.restore()
 }
 function giant(x,y,h,dir=1,t=0,style=0){
   ctx.save();ctx.translate(x,y);ctx.scale(dir*h/220,h/220);
   arc(0,0,84,9,p.dark+'76');
   for(let i=0;i<4;i++){
     let k=i<2?-1:1,off=(i%2)*25,angle=t*1.8+Math.PI*i*.5,dx=sin(angle)*16,up=max(0,cos(angle))*15;
     const joints=[[k*26,-145],[k*58+off-11+dx,-84-up],[k*46+off-6+dx,-7-up]];
     line(joints,N,6);line(joints,p.stone,2.3);
     arc(...joints[1],5.4,7,p.red,1.4);arc(...joints[2],10,5,p.stone,1.7);
   }
   ctx.translate(0,-144+sin(t*3.6)*3);
   arc(0,0,50,27,p.wine,1.74);
   arc(-5,-14,57,35,p.red,1.97);
   for(let j=0;j<7;j++){let k=-1+j/3;leaf(k*46,0,-12+k*18,-52+abs(k)*18,22,j%3===0?p.petal:p.flower,p.red,N,1.41)}
   arc(38,-3,23,13,p.stone,1.6,N,.12);
   arc(48,-8,3.5,3.5,p.ink);
   for(let i=-1;i<=1;i++)curve(54,0,75+i*6,9,61+i*13,49+i*3,N,1.5);
   for(let j=0;j<4;j++){const u=j*6+20;curve(u,-21,u+23,-44,u+18,-68+j*4,N,2);arc(u+18,-68+j*4,4,4,p.light,1.4)}
   ctx.restore()
 }
 function hull(x,y,k){
   ctx.save();ctx.translate(x,y);ctx.scale(k/105,k/105);ctx.rotate(-.1);
   arc(0,-53,162,116,p.slate,2.3);
   poly([[-161,-61],[-143,-95],[-108,-135],[-5,-157],[116,-130],[149,-76],[144,-8],[-149,-4]],p.stone,1.83);
   for(let j=0;j<16;j++){
     let xx=j*16-122;line([[xx,-71],[xx+4,-17]],p.slate,2.4);
     if(j%4===2)scar(xx,-64,-17,-23,N);
   }
   for(let j=-1;j<=1;j++){arc(j*68,-88,25,26,p.slate,2);arc(j*68,-87,19,20,p.dark,1.6);arc(j*68-4,-92,12,8,p.range)}
   for(let j=0;j<8;j++)moss((j-3.5)*44,-15,rnd(19,42),1);
   ctx.restore()
 }
 function framing(){
   for(let s of [-1,1]){
     seedAt(s*325);
     let base=(s===-1?0:W)+cam.focal*sin(opt.yaw||0)*.071,m=min(1,W/1340),h=H*(s===-1?.61:.59),k=m*(opt.zoom||1)**.5;
     for(let j=0;j<6;j++){
       seedAt(j+325*s);let x=base-s*rnd(-40,239)*m,y=h+rnd(-6,99),size=rnd(44,110)*k;
       if(j%2===1)moss(x,y,size,j===1?1:2);
       if(j%2===0)agave(x,y,size*1.47,2);
       else stone(x,y,size*1.15,size*.46,p.slate,p.ridge)
     }
     for(let j=0;j<8;j++){
       let x=base-s*rnd(-40,191)*m,y=h+rnd(61,148),size=rnd(45,127)*k;
       moss(x,y,size,2);
       if(j%3===1)colony(x,y,size*.48)
     }
     for(let j=0;j<4;j++){
       let x=base-s*rnd(44,277)*m,y=h+rnd(12,137),size=rnd(57,166)*k;
       if(j===1)fern(x,y,size,p.turf,p.deep);
       else if(j===0)plumes(x,y,size*1.61,p.straw,3)
     }
   }
 }
 function foreground(){
    const arr=[];
    for(let i=0;i<193;i++){
      seedAt(6001+i);const t=TAU*i/193,s=rnd(8.05,11.89),x=sin(t)*s,z=cos(t)*s,q=P(x,.031,z);
      if(q.depth>cam.r+1.6||q.depth<1||q.x<-340||q.x>W+340||q.y>H+340)continue;
      arr.push({...q,i})
    }
    arr.sort((a,b)=>b.depth-a.depth);
    for(let {x,y,k,i} of arr){
      seedAt(7422+i);let size=k*rnd(.38,1.18),focus=sat(abs(x-W*.5)/(W*.5),0,1);
      if(focus<.61&&y<H*.82)continue;
      size*=.34+smooth(focus)*.81;
      arc(x,y,size*1.24,size*.15,p.dark+'80');
      let n=r();
      if(n<.14)stone(x,y,size,size*.63,p.slate,p.ridge);
      else if(n<.31)moss(x,y,size,pick([0,1,2,2]));
      else if(n<.52)agave(x,y,size*1.44,pick([0,1,2,3]));
      else if(n<.62)fern(x,y,size*1.3,p.turf,p.dark);
      else if(n<.75)colony(x,y,size*.69);
      else if(n<.81)plumes(x,y,size*1.45,p.straw,3);
      else grass(x,y,size*.62,21,p.dark,1.63);
    }
    // Near leaves frame the lens. The closest boughs move fastest on a turn.
    let k=min(W/1520,1.22);
    for(let s of [-1,1]){
       seedAt(99*s);let base=(s===-1?0:W)+sin((opt.yaw||0)*2)*61*k;
       for(let i=0;i<6;i++){
         seedAt(9443*s+i);let x=base-s*rnd(-41,266)*k,y=H+rnd(-88,107),size=rnd(131,264)*k;
         if(i%2===0)fern(x,y,size,p.deep,p.ink);
         else agave(x,y,size,pick([2,3,3]))
       }
       let h=(s===-1?1:.61)*k;
       for(let i=0;i<6;i++){
         let x=base-s*i*46*h,y=-21+h*(6-i)*rnd(7,17),size=rnd(50,102)*h+1;
         if(i<4)cord(x,y*.25,rnd(110,372)*h,-s*32*h,p.dark,chance(.5),rnd(1.7,4.3));
         if(i%2===1){ctx.save();ctx.translate(x,y);ctx.rotate(3.35);agave(0,0,size*1.44,3,9);ctx.restore()}
         moss(x,y,size,3)
       }
    }
 }


 function shards(x,z,h,w,angle,slope) {
   const dx=sin(angle)*slope,dz=cos(angle)*slope;
   const pt=(t,f,b)=>P(x+h*f*dx+cos(t)*w*b,.25+h*f,z+h*f*dz+sin(t)*w*b);
   const sp=pt(0,1,0),faces=[];
   for(let j=0;j<6;j++){
     let u=j*TAU/6,v=u+TAU/6;
     let a=pt(u,0,.93),b=pt(v,0,.93),c=pt(v,.8,1),d=pt(u,.8,1);
     let rgb=pick([p.mint,p.cliff,p.slate,p.foam,p.stone]);
     faces.push({z:a.depth+b.depth,draw(){
       const path=arr=>arr.map(q=>[q.x,q.y]);
       poly(path([a,b,c,d]),vertical(c.y,a.y-c.y,rgb,p.range),1.03,p.ridge);
       poly(path([d,c,sp]),paint(rgb,p.sun,.4),1.03,p.ridge);
       line(path([a,d,sp]),p.sun+'a8',1.9);
       line(path([pt(u,.31,.97),pt(v,.48,.97),pt(v,.53,.97)]),p.sun+'91',1.1)
     }})
   }
   faces.sort((a,b)=>b.z-a.z).forEach(q=>q.draw())
 }
 function wyrm(x,z,h,rot=0,willow=true) {
    if(h<.05)return;
    const q=(x0,y0,z0,w)=>[x+h*(x0*cos(rot)+z0*sin(rot)),.24+h*y0,z+h*(z0*cos(rot)-x0*sin(rot)),w*h];
    const wood=(a,d=14)=>tube(a,p.bark,p.barkHi,{rough:.095,detail:d,weight:1.58});
    const child=(t,l,i)=>{
      const A=t+rot,u=cos(t),v=sin(t),m=rnd(.54,.87),Y=l+rnd(.04,.14);
      const arr=[q(.03,.42,0,.045),q(u*.12,m*.64,v*.11,.038),q(u*.28,m*.86,v*.23,.023),q(u*.37,Y,v*.36,.007)];
      wood(arr);
      for(let j=0;j<4;j++){
        const a=t+rnd(-.62,.66),L=rnd(.26,.45),end=q(cos(a)*L,Y+rnd(-.01,.13),sin(a)*L,.002);
        wood([[...arr[2].slice(0,3),h*.022],q(cos(a)*L*.91,Y,sin(a)*L*.91,.011),end],3);
        if(!willow)continue;
        let {x:X,y:Y0,k}=P(...end),size=h*k*rnd(.038,.166);
        for(let n=0;n<11;n++){
          let b=X+size*rnd(-.86,.86),e=Y0+h*k*rnd(.1,.42);
          curve(b,Y0,b-size*.34,mix(Y0,e,.52),b+size*.09,e,p.under,1.32);
          if(n%2===1)leaf(b,Y0,b*.001,e-Y0,size*.17,p.turf,p.under,p.deep,.89)
        }
        puff(X,Y0,size,size*rnd(.5,.83),chance(.6)?p.mint:p.moss,p.under,1,.3)
      }
    };
    for(let j=0;j<8;j++)child(j*TAU/8,rnd(.68,.89),j);
    wood([q(.01,0,.01,.122),q(-.04,.23,.01,.068),q(.05,.47,-.03,.062),q(0,.72,0,.035),q(-.09,.96,.05,.009)],67);
    for(let i=0;i<7;i++){
      let u=cos(i*.94),v=sin(i*.94);
      wood([q(-.03,.21,0,.054),q(u*.08,.047,v*.07,.032),q(u*.25,.01,v*.23,.002)],7)
    }
 }
 function moonflower(x,y,s,open=1,detail=46){
   if(s<1)return;
   const a=s*(.23+.77*open);
   for(let j=0;j<12;j++){
     let t=j*2.39996,h=j<7?1:.68;
     leaf(x,y,cos(t)*a*h,sin(t)*a*.75*h-(1-open)*s*.72,s*.33,j%2?p.wood:p.sun,p.petal,p.wine,.91)
   }
   arc(x,y,s*.29,s*.24,p.red,1.15);
   for(let j=0;j<detail;j++){
     const t=j*2.39996,k=sqrt(j/detail)*s*.26;arc(x+cos(t)*k,y+sin(t)*k*.85,s*.24/sqrt(detail),s*.21/sqrt(detail),j%5?p.light:p.petal)
   }
 }
 function jelly(x,y,h,t,i) {
    if(h<1)return;
    const l=1+.08*sin(t*1.9-i);
    ctx.save();ctx.translate(x,y);ctx.rotate(.07*sin(t+i));
    for(let j=0;j<18;j++){
      const f=(j-8.5)/10,a=f*h*.42,d=h*(1-abs(f)*.5)*(.75+.24*sin(j*32.3)),b=.12*h*sin(t*1.1+j);
      ctx.beginPath();ctx.moveTo(a,0);ctx.bezierCurveTo(a+b,d*.4,a-.07*h,d*.74,a+b,d);stroke(j%4?p.wood:p.wine,h*(j%2?.007:.0035))
    }
    ctx.scale(1,l);
    ctx.beginPath();ctx.moveTo(-h*.49,0);ctx.bezierCurveTo(-h*.49,-h*.58,h*.49,-h*.63,h*.49,0);ctx.quadraticCurveTo(0,h*.14,-h*.49,0);
    finish(vertical(-h*.47,h*.59,p.sun,p.petal,p.flower),1.47,p.wine);
    for(let j=-4;j<=4;j++){let u=h*.112*j,v=h*.045*(1-j*j*.0625);curve(h*.02,-h*.39,u*1.12,-h*.34,u,v,p.sun+'b3',max(.72,h*.005));arc(u,v,h*.046,h*.061,j%2?p.wood:p.petal,.67,p.wine)}
    arc(-h*.13,-h*.23,h*.116,h*.047,p.sun+'9f',0,N,-.43);
    ctx.restore()
 }
 function lantern(x,y,h,t) {
   const c=p.straw;
   glaze(x,y,h*2.5,c+'61');
   ctx.save();ctx.translate(x,y);ctx.rotate(.09*sin(t+x*.01));
   let n=8;poly(blob(0,0,h*.42,h*.6,.015,12),vertical(-.6*h,h*1.2,p.red,p.petal,p.sun),1,p.wine);
   for(let j=-2;j<=2;j++)curve(j*h*.079,-h*.52,j*h*.32,0,j*h*.096,h*.52,p.red+'b0',.86);
   line([[-h*.19,-h*.54],[h*.19,-h*.54]],p.bark,2.4);line([[-h*.2,h*.54],[h*.2,h*.54]],p.wine,2.37);
   line([[0,h*.6],[0,h*.88]],p.straw,1.5);ctx.restore()
 }
 function ring(t){
   const h=4.89,rr=4.25;
   for(let j=0;j<4;j++){
     const rad=rr-j*.25,d=h+j*.12;
     for(let i=0;i<72;i++){
       const u=i*TAU/72+t*.05+j*.11,v=u+(j===0?.063:.025);
       let a=P(sin(u)*rad,d,cos(u)*rad),b=P(sin(v)*rad,d,cos(v)*rad);
       line([[a.x,a.y],[b.x,b.y]],p.light,j===0?2:1)
     }
   }
   for(let i=0;i<9;i++){
     const a=i*TAU/9+t*.129,k=2.95,x=sin(a)*k,z=cos(a)*k,h=4.93+.24*sin(3*a+t);
     let q=P(x,h,z),w=q.k*.29;
     ctx.save();ctx.translate(q.x,q.y);ctx.rotate(sin(a)*.25);
     poly([[-w,-w*2.82],[.74*w,-w*3.39],[w,w*2.16],[.17*w,w*2.91],[-.8*w,w*2.26]],p.bark,1.58);
     poly([[-.66*w,-w*2.89],[w*.74,-3.39*w],[0,w*1.82]],p.barkHi,0);
     arc(0,-w,w*.3,w*.44,null,2,p.light);line([[0,-w*.49],[0,w]],p.light,1.46);
     ctx.restore()
   }
 }
 function rays(t) {
   for(let i=0;i<5;i++){
     const a=i*1.18+t*.18,x=6*cos(a),z=5*sin(a)-1.3,y=5.9+.61*sin(a*2+t*.72),q=P(x,y,z),f=q.k*.8;
     ctx.save();ctx.translate(q.x,q.y);ctx.scale(sin(a)>.1?-1:1,1);ctx.rotate(.14*sin(t*.82+i));
     curve(-.74*f,0,-1.2*f,-.08*f,-2.3*f,-.29*f*sin(t*2+i),p.wine,1.94);
     for(let j of [-1,1]){let d=(j===1?.34:.91)*f*(.62+.46*cos(i+t*3));
       ctx.beginPath();ctx.moveTo(f*.53,0);ctx.quadraticCurveTo(f*.35,-d*.8,-f*.6,-d);ctx.quadraticCurveTo(-f*.24,-d*.41,-f*.93,0);ctx.quadraticCurveTo(-f*.04,.31*f,f*.53,0);finish(j<0?p.wine:p.bark,1.3)}
     arc(.29*f,0,1.82,1.82,p.sun);ctx.restore()
   }
 }
 function visitors(t,opt) {
    let nodes=[];
    if(dune) {
      rays(t);ring(t);
      for(let j=0;j<3;j++){
        const a=t*.16+j*TAU/3,k=2.06;
        for(let n=0;n<8;n++){
          let angle=a-n*.11,q=P(k*sin(angle),.28,k*cos(angle));
          if(n)fade(1-n/8,()=>bud(q.x,q.y,q.k*(.08+.04*n),p.light,p.petal))
        }
        const q=P(k*sin(a),.28,k*cos(a));nodes.push([q.depth,()=>giant(q.x,q.y,q.k*(j?2.26:3.14),cos(a)>0?1:-1,t+j)])
      }
      nodes.sort((a,b)=>b[0]-a[0]).forEach(n=>n[1]())
    }
    if(id===6){
      for(let j=0;j<12;j++){
        const a=t*.09+j*TAU/12,k=j===0?1.2:5.9,z=k*cos(a),h=3.87+sin(t*.72+j)*.4+sin(j*9)*2.38;
        const q=P(k*sin(a),h,z);jelly(q.x,q.y,q.k*(j===0?3:j%3?.75:1.34)*g,t,j)
      }
    }
    if(night){
      for(let i=0;i<16;i++){
        const u=2.4*i+t*.071,v=5.84+.54*sin(i*8),q=P(sin(u)*v,1.65+sin(t*.92+i*4)*.27+1.05*cos(i*5.31),cos(u)*v);
        lantern(q.x,q.y,q.k*(.32+.15*sin(i)),t)
      }
    }
    if(id===3||id===7){
      for(let j=0;j<3;j++){
        let a=t*.095+j*TAU/3,q=P(1.94*sin(a),.26,1.84*cos(a));
        deer(q.x,q.y,q.k*(j===0?1.6:1.33),cos(a)>0?1:-1,smooth(sin(t*.54+j*2)*2-1),2.6*t+j)
      }
    }
    if(id===0||ash||ice||night||id===6) {
       if(id===0||ash){
         const n=P(1.92,.272,1.61);
         beetle(n.x,n.y,n.k*.37,-1,t);
         const e=P(.38,.29,1.96);
         curve(e.x,e.y,e.x-4,e.y-e.k*.25,e.x-9,e.y-e.k*.37,p.ink,1.52);
         moonflower(e.x-9,e.y-e.k*.37,e.k*.162,.77+.19*sin(t*1.24),14);
       }
    }
    if(id===0||ash||dune)for(let j=0;j<14;j++){
      const a=-1.14-(t*.069-j*.056)%TAU;
      let q=P(8.18*sin(a),.05,8.18*cos(a));
      if(q.depth>cam.r||q.x<0||q.x>W||abs(q.x-W*.5)>W*.39)continue;
      beetle(q.x,q.y+sin(t*6+j)*1.26,q.k*(j===0?.414:.284),-1,t)
    }
 }

 // Parallel ridges replace the wetland in the dune basin. March the
 // heightfield in world space so the coloured strata track the camera.
 function drifts(){
   const arr=[];
   for(let j=0;j<12;j++){
     const pts=[],shadow=[],z=-37+j*2.65;
     for(let i=0;i<=144;i++){
       const x=(i-72)*.73,[a,,b]=L(x,0,z),h=(12-j)*.39+.84*cos(.29*a+z*.4)+1.23*sin(.156*a+.259*b+seed*.05)+.48*sin(a*.41+b*.13+1);
       const q=A(x,h,z),s=A(x-.5,h-.71,z);
       pts.push([q.x,q.y]);shadow.push([s.x,s.y])
     }
     const a0=pts[0][0],b0=pts.at(-1)[0],f=paint(p.red,p.wine,.68),col=paint(p.flower,p.turf,.41);
     const tint=paint(p.range,j%3===1?col:p.moss,.05+j*.075);
     poly(pts.concat([[b0,H],[a0,H]]),vertical(hz-88,303,tint,j%2?p.stain:f),1.13,paint(tint,p.wine,.72));
     if(!simple){
       for(let n=0;n<5;n++){
         let a=pts.map(([x,y],i)=>[x,y+n*2*sin(i*.11+j)+n*3+2]);
         line(a,n===0?p.sun+'c5':p.light+'52',n===0?2.42:.88)
       }
     }
   }
   const y=A(0,0,-10).y;
   ctx.fillStyle=vertical(y-52,H-y+52,p.turf+'00',p.moss,p.lawn);ctx.fillRect(0,y-52,W,H-y+80);
   for(let i=0;i<160;i++){
     let a=rnd(-3.14,3.14),R=rnd(8.3,11.1),q=A(sin(a)*R,.024,cos(a)*R);
     poly(blob(q.x,q.y,q.k*rnd(.11,1.48),q.k*rnd(.01,.061),.35,14),pick([p.petal,p.sun,p.stain,p.under])+'86',0)
   }
   for(let i=0;i<32;i++){
     seedAt(383+i);let t=i*TAU/32,rad=rnd(12,27),x=rad*sin(t),z=rad*cos(t),q=P(x,-.8,z);
     if(q.depth<cam.r||abs(q.x-W*.5)<W*.28||q.x<-130||q.x>W+130)continue;
     const h=rnd(2,8)*q.k,w=rnd(.35,1.37)*q.k;
     ctx.save();ctx.translate(q.x,q.y);ctx.rotate(rnd(-.24,.18));
     poly([[-w,0],[-w*.62,-h],[.32*w,-h-w*.39],[w,0]],p.bark,1.38);
     poly([[-w*.62,-h],[-w*.35,-h*.41],[.48*w,0],[w,0],[.32*w,-h-w*.39]],p.ridge,1.14);
     for(let j=0;j<14;j++)scar(w*rnd(-.64,.59),-h*rnd(.26,.8),w*.41,-w*.13,p.dark);
     ctx.restore()
   }
 }
 function border(near){
    // Low occluders carry the terrain through the frame at either elevation.
    for(let s of [-1,1]){
       seedAt(666*s);let x=s===-1?0:W,k=min(W/1440,1.26);
       if(!near){
         for(let j=0;j<7;j++){
           const a=150*k*rnd(.5,1.2),b=x-s*rnd(-16,241)*k;
           const y=A(0,0,-5).y+65+rnd(-25,21);
           if(ice||dune)stone(b,y,a,a*rnd(.46,1.19),ice?p.stone:p.bark,ice?p.range:p.ridge);
           else moss(b,y,a*.74,2)
         }
       }else{
         const c=ice?p.stone:p.barkHi,d=ice?p.cliff:p.bark;
         for(let j=0;j<12;j++){
           const a=170*k*rnd(.5,1.15),b=x-s*rnd(-8,331)*k,y=H-rnd(-38,88)*k;
           stone(b,y,a,a*rnd(.44,.93),d,p.dark);
           const h=rnd(96,314)*k,u=rnd(.06,.46)*s;
           ctx.save();ctx.translate(b,y);ctx.rotate(u);
           poly([[-a*.23,0],[-a*.18,-h*.8],[a*.09,-h],[a*.22,-h*.73],[a*.26,0]],d,1.28);
           poly([[-a*.18,-h*.8],[a*.09,-h],[0,-h*.72],[0,-h*.16]],c,1.49);
           poly([[0,-h*.72],[a*.09,-h],[a*.22,-h*.73],[a*.26,0]],p.ridge,1);
           if(ice)line([[a*.06,-h*.93],[0,-h*.72],[0,-.28*h]],p.sun,1.84);
           ctx.restore()
         }
       }
    }
 }


 function build(){
   sky();landscape();
   if(!dune)ruins();
   if(dune){drifts();border(false)}else{ground();banks();sunshine()}
   if(mode!=='meadow'&&mode!=='agent'&&mode!=='hollow'&&mode!=='walk'&&mode!=='first'){
     pond();stepping();island();
   }
   seedAt(91);
   let q=P(0,.29,0);
   if(mode==='world'||mode==='eyes'||mode==='ink'||mode==='moods'){
     if(ice){
       let pts=[];
       for(let i=0;i<30;i++){
         const t=i*2.39996,R=.11+i*.079,x=R*sin(t)-.4,z=R*cos(t)-.5;
         pts.push([x,z,max(.24,(7-2.6*R)*rnd(.58,1.23))*g,rnd(.22,.79)*g,t,rnd(.03,.19)*R])
       }
       pts.sort((a,b)=>Z(a[0],a[1])-Z(b[0],b[1])).forEach(q=>shards(...q))
     }else if(id===3){
       wyrm(-1.71,-1.31,8.19*g);wyrm(1.89,-1.62,6.26*g,2);wyrm(-.18,.05,4.49*g,1)
     }else if(id===7){
       for(let i=0;i<37;i++){
         let t=rnd(0,TAU),a=3.01,u=P(cos(t)*a,.24,sin(t)*a);
         if(Z(cos(t),sin(t))<.28){
           let b=rnd(.6,3.14)*u.k*g;
           plumes(u.x,u.y,b,p.straw,7);if(i%3===1){line([[u.x,u.y],[u.x,u.y-b]],p.ridge,2.4);moonflower(u.x,u.y-b,b*.18,1)}
         }
       }
       wyrm(-1.86,-1.2,4.75*g,0);
     }else if(id===6){
       for(let i=0;i<18;i++){
          const a=i*TAU/18,k=rnd(1.1,2),q=P(2.64*sin(a),.25,2.64*cos(a));
          if(i===1||i===2)continue;
          agave(q.x,q.y,k*q.k*g,1,9);plumes(q.x,q.y,k*q.k*g*1.3,p.straw,4)
       }
     }else if(!dune){
       if(ash){let a=P(-1.64,-.01,-.54);hull(a.x,a.y,a.k*1.22)}
       tree(-.72,-.51,ash?.92:1,g,ash?.44:0);
       if(night)glaze(q.x,q.y-2.37*q.k,q.k*2.2,p.straw+'33')
     }
   }else buildLesson(q);
   if(dune||ice){border(true)}
   else{
     if(mode!=='walk')framing();
     foreground()
   }
 }
 // Live pass. Static contours stay cached while wildlife, wind and water move.
 const swarms=[], reeds=[], drift=[],ripples=[],hanging=[];
 seedAt(987);
 for(let j=0;j<800;j++){
   const t=rnd(0,TAU),d=sqrt(r())*9.1;
   swarms.push([d*sin(t),rnd(.17,4.7),d*cos(t),rnd(0,TAU),rnd(.6,2.1)])
 }
 for(let j=0;j<65;j++)drift.push([rnd(-5,4.61),rnd(-2.8,2.5),rnd(0,1),rnd(.16,.34),rnd(.02,.071)]);
 for(let j=0;j<41;j++){
   const a=j*TAU/41,d=rnd(4.46,7.31);
   ripples.push([d*sin(a),d*cos(a),r(),rnd(.08,.34)])
 }
 for(let j=0;j<55;j++){
   const a=j*TAU/55,d=rnd(8,8.5);reeds.push([d*sin(a),d*cos(a),rnd(.39,1.8),r()])
 }
 function atmosphere(t,settings){
   const wind=settings.wind??.35,sway=wind*sin(.8*t),n=settings.fireflies??500;
   if(mode!=='meadow'&&mode!=='agent'&&mode!=='hollow'&&mode!=='walk'&&mode!=='first'){
     for(let i=0;i<ripples.length;i++){
       const [x,z,b,f]=ripples[i],a=(b+t*f)%1,q=P(x,.042,z),size=q.k*(.14+.65*a);
       if(q.y<center.y-3||q.x<-50||q.x>W+50)continue;
       fade(.72*sin(a*Math.PI),()=>{
         ctx.beginPath();ctx.ellipse(q.x,q.y,size,.16*size,0,.32,2.82);stroke(p.foam,1.4);
         line([[q.x-.37*size,q.y],[q.x+.43*size,q.y]],p.sun,1.1)
       })
     }
   }
   for(const [x,y,w,j] of hanging){
     seedAt(j+2382);
     const h=w*rnd(.41,1.04),angle=wind*(sin(t*1.74+j)*.126+.094*sin(t*2.73+j*.4));
     ctx.save();ctx.translate(x,y+w*.14);ctx.rotate(angle);
     let last=[0,0];
     for(let k=1;k<7;k++){
       const u=h*.045*sin(k*.78+j)+angle*h*(k*k/40),v=h*k/6;
       line([last,[u,v]],p.wine,1.14);last=[u,v];
       leaf(u,v,(k%2?1:-1)*w*.086,w*rnd(.048,.17),w*.083,k%2?p.flower:p.petal,null,p.wine,.87)
     }
     ctx.restore()
   }
   if(id!==1&&id!==6&&mode!=='walk'){
     for(let j=0;j<20;j++){
       let a=t*.12+3*sin(j*24.56)+j*.4,x=12*sin(a)-9.1,z=-21+cos(a)*5,y=9.59+1.58*cos(.72*j)+sin(.63*t+j)*.36;
       const q=P(x,y,z),w=q.k*.24,f=sin(t*5+j)*w*.64;
       if(q.x<0||q.x>W||q.y<0)continue;
       curve(q.x-w,q.y-f,q.x-w*.4,q.y-w*.25,q.x,q.y,p.ridge,1.38);curve(q.x,q.y,q.x+w*.25,q.y-w*.22,q.x+w,q.y-f,p.ridge,1.38)
     }
   }
   if((id===0||ash||night||ice)&&mode!=='walk'&&mode!=='meadow'&&mode!=='agent'&&mode!=='hollow')for(const [x,z,b,f,w] of drift) {
     let u=(b+t*f*.41)%1,q=P(x*g+wind*sin(t*f+20*b)*2,.81+(1-u)*4.46*g,z+.52*cos(4*u+f)),l=w*q.k*sqrt(g);
     fade(sin(Math.PI*u),()=>arc(q.x,q.y,l,l*.44,ice?p.sun:p.flower,.48,p.wine,t*f*8+b*61))
   }
   for(let i=0;i<min(800,n);i++){
     const [x,y,z,a,f]=swarms[i],b=sin(t*f+a), intensity=pow(max(0,b),3);
     if(intensity<.024)continue;
     const q=P(x+.44*sin(t*.34+f*3.7)+sway*.33,y+.21*cos(t*f+.1)+.64*sin(.28*t+a),z+.86*b),w=min(4.35,max(.92,.024*q.k*f));
     if(q.x<0||q.x>W||q.y>H||q.y<0||q.depth<2)continue;
     if(z<0&&q.y>center.y)continue;
     fade(intensity,()=>{if(intensity>.47)glaze(q.x,q.y,w*5,p.light+'82');arc(q.x,q.y,w,w,p.light)})
   }
   if(mode==='walk'||ice)return;
   for(let j=0;j<reeds.length;j++){
     const [x,z,f,b]=reeds[j],q=P(x,0,z);
     if(q.depth>cam.r||q.y>H*1.14||q.x<-110||q.x>W+100||abs(q.x-W*.5)<W*.279)continue;
     seedAt(j+234);const s=q.k*f*(.23+.77*g)*1.3;
     plumes(q.x,q.y,s,p.straw,2,wind*(.23*sin(t*1.57+b*4)+.08*sin(t*2+f)))
   }
 }


 // These independent illustrations accompany the grammar examples.
 const spots=[],beds=[];
 function bed(x,z,h=0){return P(x,h,z)}
 function buildLesson(q){
   if(mode==='first') {
     for(let [x,z,w,h] of [[-4,-3,1.15,4.1],[-1.5,1,.61,2.4],[2,0,1,5.1],[4.2,3,.54,2.2]]) {
       const a=bed(x,z);arc(a.x,a.y,a.k*w*2,a.k*w*.4,p.deep+'bd');monolith(a.x,a.y,w*a.k,h*a.k);moss(a.x,a.y,a.k*.69)
     }
   }
   if(mode==='tuned'||mode==='first'){
     const n=mode==='tuned'?Math.round((opt.density??.6)*500):300;
     for(let i=0;i<n;i++){
       seedAt(i+321);const t=rnd(0,TAU),a=rnd(.25,mode==='first'?7.41:3.51),q=P(a*sin(t),mode==='first'?.02:.3,a*cos(t));
       beds.push({...q,scale:rnd(.14,.84)})
     }
     for(const a of beds.sort((a,b)=>b.depth-a.depth)){
        const k=a.scale*a.k;
        if(k>32&&chance(.19))fern(a.x,a.y,k,p.moss,p.deep);
        else for(let j=-2;j<=2;j++)leaf(a.x,a.y,j*k*.29,-k*rnd(.4,1),k*.13,j%2?p.lawn:p.turf,p.under,p.deep)
     }
   }
   if(mode==='hollow'){
     for(let i=0;i<900;i++){
        let x=(i%30-14.5)*.48+rnd(-.1,.1),z=(floor(i/30)-14.5)*.48+rnd(-.1,.1),wet=.51+.19*sin(.85*x+3)+.14*cos(z*1.42)+sin(.92*x-.71*z)*.16;
        const q=P(x,.01,z);spots.push({...q,wet});
        if(wet>.5)arc(q.x,q.y,q.k*.61,q.k*.25,wet>.7?'#38739b':'#428890')
     }
     humus(0,7,1750)
   }
   if(mode==='garden'){const a=P(2.28,.3,-.73);monolith(a.x,a.y,a.k*.76,a.k*4)}
   if(mode==='docs')wyrm(-1.92,-1.3,5.5);
   
   if(mode==='tuned'||mode==='frag'||mode==='docs'){
      for(let i=0;i<40;i++){
       const a=rnd(0,TAU),d=rnd(.2,3.35),u=P(d*sin(a),.31,d*cos(a));spots.push({...u,size:rnd(.18,.48)*u.k});
       if(mode!=='docs'&&i<30)mushroom(u.x,u.y,spots[i].size,0)
      }
   }
   if(mode==='agent'||mode==='meadow')humus(0,7,2200)
 }
 function study(t,S){
   const icon=(q,range=0)=>{
     if(range)arc(q.x,P(0,0,cam.r-q.depth).y,range*q.k,range*q.k*.35,null,2,p.sun);
     glaze(q.x,q.y,q.k*.94,'#fff9a596');arc(q.x,q.y,q.k*.17,q.k*.17,p.sun,1.48)
   };
   if(mode==='tuned'||mode==='frag'){
      if(mode==='frag'){
        const season=floor(t%15/5),c=p.mint;
        if(season===2)p.mint=['#cdec68','#49c77d','#f48644','#edfaff'][floor((t%5)*.8)];
        for(let i=-1;i<=1;i++){seedAt(i+32);wyrm(i*2.2,-1,4.35-abs(i),i*.36)}
        p.mint=c
      }
      for(let [i,q] of spots.entries()){
        if(i>29)break;
        const glow=mode==='frag'?+(t%15>=5)*1.6:S.glow;
        if(glow)fade(glow*(.22+.18*sin(t*2+i)),()=>glaze(q.x,q.y-q.size,q.size*1.63,p.light))
      }
   }
   if(mode==='hollow'){
     let count=min(900,floor((t%11)/8*900)),pass=0;
     spots.forEach((q,i)=>{
       if(i<count&&q.wet>.55){pass++;seedAt(i+34);mushroom(q.x,q.y,q.k*.31*q.wet,q.wet<.7)}
       else if(i>=count)arc(q.x,q.y,1.65,1.65,'#fffcef')
     });return count+' / 900 candidates   ·   '+pass+' glowcaps'
   }
   if(mode==='pond'){
     const q=P(sin(t*.48)*3.1,1.4+.26*sin(t*2),cos(t*.48)*3.1);
     icon(q);for(let j=0;j<31;j++){
       const x=q.x+q.k*.68*cos(t*.85+j),y=q.y+q.k*.37*sin(t+j);
       arc(x,y,2,2,p.sun)
     }
   }
   if(mode==='garden'){
      const u=t%16,q=P(2.28,.3,-.73),a=P(.14,.31,1.45),h=smooth(u/6)*2.32*a.k;
      seedAt(421);wyrm(-1.81,-.69,smooth(u/12)*5.51);
      let last=[q.x,q.y];
      for(let j=0;j<=u*8&&j<81;j++){
         let x=q.x+.66*q.k*sin(j*.27),y=q.y-j*.05*q.k;
         line([last,[x,y]],p.deep,4);if(j%2===0)leaf(x,y,(j%4===0?1:-1)*19,-23,12,p.moss,p.turf);last=[x,y]
      }
      line([[a.x,a.y],[a.x,a.y-h]],p.under,7);moonflower(a.x,a.y-h,.46*h,smooth(u/5),240)
   }
   if(mode==='meadow'){
     let x=cos(t*.38)*3.51,z=sin(t*.38)*3.46;icon(P(x,1.23,z),3);
     for(let i=0;i<6;i++){
        const a=i*TAU/6+t*.091,k=3.1+i*.29,X=k*cos(a),Y=k*sin(a),d=hypot(X-x,Y-z),push=1-smooth((d-1)/3.5),
             q=P(X+(X-x)*push*1.7,0,Y+(Y-z)*push*1.7),graze=smooth(sin(t*.54+i*2)*3-1)*(1-push);
        deer(q.x,q.y,q.k*(1.85+.14*sin(i)),sin(a)>0?-1:1,graze,t*(3+push*6));
        label(q.x,q.y-q.k*2.12,push>.35?'flee':graze>.4?'graze':'wander')
     }
   }
   if(mode==='mega'){
     const phase=t%15;
     for(let j=0;j<5;j++){
        let a=-3+j*1.6,q=P(a,.06,-2),k=q.k*.91,progress=smooth((phase-j*.53)/5);
        ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,max(.02,progress));ctx.translate(-q.x,-q.y);
        const pt=(x,y,z,w)=>[a+x,y,z-2,w];
        seedAt(312+j);tube([pt(-.95,0,0,.52),pt(-1.1,2,0,.31),pt(-.64,3.74+j*.16,0,.28),pt(.24,4.59+j*.19,0,.23),pt(1.22,2.43,-.2,.29),pt(1.74,0,-.4,.51)],p.bark,p.barkHi,{detail:43});
        if(phase>6)for(let i=0;i<22*smooth((phase-6)/5);i++){let u=P(a+rnd(-.09,.56),4.61+j*.19+rnd(-.28,.24),-2);arc(u.x,u.y,k*rnd(.044,.16),k*rnd(.041,.17),p.flower,1.31)}
        ctx.restore()
     }seedAt(601);const q=P(0,.25,1);hull(q.x,q.y+23,q.k*1.52);
     for(let i=0;i<12;i++){let u=rnd(-2.4,2.4);moss(q.x+u*q.k,q.y-q.k*rnd(.1,.47),max(.1,q.k*smooth((phase-4)/5)*.45),1)}
   }
   if(mode==='docs'){
      const open=.51+.48*sin(t*.83);let i=floor(t/4)%3;
      for(const q of spots){let h=q.size*3;line([[q.x,q.y],[q.x,q.y-h]],p.turf,2.5);moonflower(q.x,q.y-h,q.size,open,34)}
      let q=P(1.75,.25,-.34);deer(q.x,q.y,q.k*1.95,-1,smooth(sin(.72*t)));
      const a=[P(0,1,1.4),P(-2,3,-1.4),P(1.6,1.39,-.4)][i];
      arc(a.x,a.y,a.k*.68,a.k*.68,null,3,p.sun);
      return [['Moonflower','40 blooms, '+Math.round(open*100)+'% open','flora · night'],['Willow','Spiral branches with trailing leaves','flora · canopy'],['Meadow deer','Grazing beside the pond','fauna · graze']][i]
   }
   if(mode==='agent'){
      let k=(t%18)/2.25,m=floor(k),f=smooth(k-m),pos=j=>[3.76*sin(j*2.4),3.76*cos(j*2.4)],a=pos(m-1),b=pos(m);
      for(let j=0;j<m;j++){const [x,z]=pos(j),u=P(x,0,z);line([[u.x,u.y],[u.x,u.y-u.k]],p.under,4);moonflower(u.x,u.y-u.k,u.k*.46)}
      const q=P(mix(a[0],b[0],f),1.48+.26*sin(t*4),mix(a[1],b[1],f));
      icon(q);label(q.x,q.y-q.k*.52,'gardener');
      return m?m===7?'commit · 7 moonflowers':'spawn · moonflower '+m+' at ['+a.map(n=>n.toFixed(1)).join(', ')+']':'observe · clearing'
   }
   if(mode==='walk'){
     const v=t*2.3;
     for(let j=floor(v/3)+14;j>=floor(v/3);j--){
       let z=v-j*3+11;
       for(let i of [-1,1]){
         seedAt(42+j*6+i);
         const q=P(i*rnd(2.3,5.4),0,z),s=rnd(.74,1.52)*q.k;
         if(q.x<-3*s||q.x>W+3*s)continue;
         monolith(q.x,q.y,s*.58,s*3.77,.24);
         moss(q.x,q.y,s*1.51,1);agave(q.x-i*s,q.y,s,1,9);
         colony(q.x-i*.77*s,q.y,s*.4)
       }
     }
     return 'Chunk '+floor(v/8)+'   ·   '+p.name
   }
 }
 function label(x,y,txt){
   ctx.font='500 24px system-ui';ctx.textAlign='center';let w=ctx.measureText(txt).width;
   ctx.fillStyle=p.ink+'d8';ctx.fillRect(x-w*.5-9,y-24,w+18,35);ctx.fillStyle='#ffffe4';ctx.fillText(txt,x,y)
 }
 build();
 function live(output,t=0,S=opt){
    reset(output.getContext('2d'));ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(canvas,0,0,output.width,output.height);
    ctx.scale(output.height/H,output.height/H);seedAt(2324);
    let display;
    if(mode==='world'||mode==='eyes'||mode==='moods'||mode==='ink'||mode==='sym')visitors(t,opt);
    else display=study(t,S);
    atmosphere(t,S);
    return display
 }
 return {live,project:P,base:canvas,camera:cam};
}



// Geographical queries have no rendering dependencies. The same functions drive
// the chart, foot contacts, terrain colours, streaming and region names.
