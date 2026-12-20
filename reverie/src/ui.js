
const shelf=$('#shelf'),composer=$('#composer'),lab=$('#laboratory'),scrub=$('#scrub');
const specimenKeys='First buds|Generations|Membrane width|Opening angle|Twist per generation|Buoyancy|Joint length|Tissue budget|Relative size|Ridge depth|Phase delay|Thickness|Motor trials|Arc in radians|Filaments|Cross section|Attachment point|Bend strength|Sensory gain|Recursion|Phase spread|Spiral angle|Traction|Variation|Light|Habitat supply|Blocked link|Separation|Conversion yield|Contact time|Attraction|Scent|Isolated member|Phase coupling|Energy cost|Water supply|Visitor signal|Contact radius|First link priority|Consumption|Gravity|Transfer size|Sensor gain|Drag|Clock speed|Cross current|Light frequency|History weight'.split('|');
const geoControls=[['relief','Terrain relief',.25,1.85],['tide','Water level',-.6,1.3],['growth','Vegetation',.1,1],['branching','Branching potential',0,1],['flux','Metabolic rate',.3,2]];
const newNumber=()=>floor(Math.random()*1e6);
let returnTo=null,settingsCache={},shelfTab=0;
function realmNumber(id){
 if(typeof id==='string')id=lands.findIndex(a=>slug(a.name)===slug(id));
 if(!Number.isInteger(id)||!lands[id])throw new RangeError('Choose a world from Reverie.worlds');
 return id
}
function visitSettings(data){
 const fresh=normalize(data);
 stopMotion();endWalk();finishStudy();show();removeBearing();clock=4.8;
 tune(fresh);if(touchUI&&!localFile&&location.pathname.includes('/walk'))startWalk(false);atlas.scrollIntoView({behavior:'instant'});screen.focus({preventScroll:true});
 return window.Reverie
}
function drawer(tab,button){
 if(roam)endWalk();
 if(openPanel===shelf&&shelfTab===tab&&button===opener){show();return}
 if(openPanel!==shelf)show(shelf,button);
 else if(button){opener?.setAttribute('aria-expanded','false');opener=button}
 shelfTab=tab;
 $$('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===tab));
 $$('[data-launch]').forEach(b=>b.setAttribute('aria-expanded',+b.dataset.launch===tab));
 $('#shelfName').textContent=['Choose a world','Bodies in motion','Living together'][tab];
 $('#shelfText').textContent=['Start at a landmark or grow a new world from a seed. Walk in any direction to reach another biome.',
 'Turn a living specimen, change a rule and watch its body move. Each animal has a home you can visit.',
 'Change the conditions around a colony. Watch who feeds whom, how often, and what they carry.'][tab];
 $('.worldActions').hidden=tab!==0;
 const list=$('#choices');list.replaceChildren();list.className=['lands','bodies','colonies'][tab];
 function card(src,place,title,text,go){
   const b=document.createElement('button'),im=document.createElement('img');
   im.alt='';im.src=src;im.loading='lazy';im.decoding='async';b.append(im);
   for(const [tag,t] of [['small',place],['b',title],['span',text]]){
     const el=document.createElement(tag);el.textContent=t;b.append(el)
   }
   b.onclick=()=>{if(!failed)go();else show()};list.append(b)
 }
 if(!tab)for(const l of lands)card(landscapeArt[l.realm],palettes[l.kind].name+'  ·  Seed '+l.seed,l.name,l.description,()=>visitSettings(recipe(l.realm)));
 else for(let i=(tab-1)*24;i<tab*24;i++){
    const q=cases[i];
    card(q.art,lands[q.realm].name,lessons[i][0],tab===1?q.name+' · '+q.stats.joints+' joints':q.n+' species · '+specimenKeys[i],()=>openStudy(i+1))
 }
 shelf.scrollTop=0
}
$$('[data-launch]').forEach(b=>b.onclick=()=>drawer(+b.dataset.launch,b));
$$('[data-tab]').forEach(b=>b.onclick=()=>drawer(+b.dataset.tab));
$('#backShelf').onclick=()=>{show();screen.focus({preventScroll:true})};
$('#exitMake').onclick=()=>drawer(0);
$('#makeLand').onclick=()=>{populateForm(returnTo?.state||state);show(composer)};
$('#surprise').onclick=()=>visitSettings(invent(newNumber()));
$('#rollAll').onclick=()=>populateForm(invent(newNumber()));
$('#rollLife').onclick=()=>$('#makeStrain').value=newNumber();
for(const {realm,name} of lands)$('#landType').add(new Option(name,realm));
$('#landType').onchange=()=>populateForm(recipe(+$('#landType').value));
function rangeFill(input){
 const t=(+input.value-Number(input.min))/max(.001,input.max-input.min);
 input.style.setProperty('--part',100*t+'%')
}
for(const [key,title,lo,hi] of geoControls){
 const label=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
 input.id='law-'+key;label.htmlFor=input.id;label.textContent=title;
 input.type='range';input.min=lo;input.max=hi;input.step=.01;
 label.append(output);$('#slab').append(label,input);
 input.oninput=()=>{output.textContent=Number(input.value).toFixed(2);rangeFill(input)}
}
function populateForm(data){
 settingsCache={travel:data.travel,tempo:data.tempo,wind:data.wind,trip:data.trip,fireflies:data.fireflies,style:data.style};
 $('#landType').value=data.realm;$('#makeSeed').value=data.seed;$('#makeStrain').value=data.strain;
 for(let [key] of geoControls){const input=$('#law-'+key);input.value=data[key];input.oninput()}
}
$('#growWorld').onclick=()=>{
 let v={...settingsCache,strain:+$('#makeStrain').value};
 for(let [key] of geoControls)v[key]=+$('#law-'+key).value;
 const s=recipe(+$('#landType').value,+$('#makeSeed').value,v);
 visitSettings(s)
};

function finishStudy(restore=false){
 if(!study)return;
 const previous=returnTo;study=null;returnTo=null;
 atlas.classList.remove('studying');lab.hidden=true;
 if(restore&&previous){engine.restore();clock=previous.time;tune(previous.state);if(previous.pin)setBearing(previous.pin.x,previous.pin.z,previous.pin.name,true)}
 invalidate()
}
function walkStudy(){
 if(!study)return;
 finishStudy();tune({fly:false,tilt:-.09,fov:60,zoom:1});prepareTerrain();startWalk(false)
}
function entryFor(q){
 return engine.sightings.find(a=>a.key===q.i+'/'+q.j)
}
function residentExperiment(target){
 const {x,z,member=0}=target;
 if(!Number.isFinite(x)||!Number.isFinite(z)||abs(x)>999950||abs(z)>999950)throw new RangeError('Use finite terrain coordinates.');
 const s=target.world?normalize(target.world):state;
 const world=Object.fromEntries(['seed','style','growth','fireflies','wind','trip','travel','tempo',...Object.keys(baseLaw)].map(k=>[k,s[k]??state[k]]));
 const i=floor(x/16),j=floor(z/16);
 const plan=designColony(geography(world.seed,world),i,j);
 if(!plan||!Number.isInteger(member)||!plan.species[member])throw new RangeError('No such resident in that patch');
 return {realm:world.realm,world,number:plan.address%313,x:plan.X,z:plan.Z,i,j,member}
}
function openStudy(number,value,target){
 if(!Number.isInteger(number)||number<1||number>lessons.length)throw new RangeError('Choose a study from 1 to 48');
 if(!engine||failed)throw new Error('WebGL 2 required');
 if(value!==undefined&&!Number.isFinite(value))throw new TypeError('Supply a finite number');
 const index=number-1,q=target?residentExperiment(target):cases[index],member=q.member??0,body=index<24,[title,key,lo,hi,step,initialValue,copy]=lessons[index];
 const s=recipe(q.realm,q.world?.seed,q.world);
 if(!study)returnTo={state:{...state},time:clock,pin:targetPoint};
 show();endWalk();removeBearing();study=null;
 // A fresh site starts at a known time even on its second visit.
 const time=4.8+q.number*5.6;
 
 engine.ensure(s,q);
 const yaw=q.number===29&&q.realm===3 ? .47 : 0;
 const x=q.x+5.17*sin(yaw),z=q.z+5.17*cos(yaw),h=engine.floorY(q.x,q.z);
 const y=max(engine.floorY(x,z)+.65,h+2.55);
 tune({...s,x,y,z,yaw,tilt:-Math.atan2(y-h-1.28,5.17),fly:true,fov:49});
 prepareTerrain();
 if(entryFor(q)?.clock>0)engine.replaceLife(state,q.i,q.j);
 const site=entryFor(q);
 if(!site)throw new Error('Unable to load this colony');
 const p=site.members[member].plan;
 const nativeValue=body?({division:p.rules[0].emit[0].repeat,depth:p.depth,budget:p.budget,
    lift:p.lift,arc:p.rules[0].emit[0].arc,recursion:0,cilia:p.rules[0].filaments,
    attachment:p.rules[0].emit[0].at,shrink:p.rules[0].emit[0].shrink,
    fluting:p.rules[0].seam}[key]??initialValue):site.probe[key];
 let high=key==='blocked'?site.flows.length-1:key==='exclude'?site.members.length-1:hi;
 study={number,index,q,key,site,member,body,nativeValue,value:undefined,orbit:{member,angle:1.96,pitch:-.21},last:-Infinity};
 for(let k=0;k<60;k++)site.tick(time+k*.05,state);
 clock=time+3;
 lab.hidden=false;atlas.classList.add('studying');lab.scrollTop=0;$('#sourceLab').open=false;
 $('#locationLab').textContent=lands[q.realm].name+'  ·  '+offsetText(x,q.z);
 $('#browseLab').textContent=(body?'Bodies':'Ecology')+'   /   '+(index%24+1)+' of 24';
 $('#changeCase').value=number;$('#labName').textContent=title;$('#labText').textContent=copy;
 $('#effect').textContent=specimenKeys[index];$('#copyLab').textContent='Copy example';
 scrub.min=lo;scrub.max=high;scrub.step=step;scrub.value=sat(nativeValue,lo,high);
 if(value!==undefined){scrub.value=value;adjustStudy(+scrub.value)}
 updateFacts();describeRules();lab.scrollTop=0;
 atlas.scrollIntoView({behavior:'instant'});screen.focus({preventScroll:true});invalidate();
 return window.Reverie
}
function adjustStudy(v){
 const s=study;if(!s)return;
 s.value=v;
 if(s.body){
   if(v===undefined)s.site.probe.feedback=1;
   s.site.rewrite(v===undefined?'base':s.key,v??0,s.member)
 }else s.site.probe[s.key]=v??s.nativeValue;
 s.last=-Infinity;dirty=true;updateFacts();describeRules()
}
function updateFacts(){
 const s=study;if(!s)return;
 const {index,site,body,value,key}=s,{plan,members,flows}=site,m=members[s.member],p=m.plan;
 const link=j=>String.fromCharCode(65+j),pct=q=>Math.round(100*q)+'%';
 const path=e=>link(e.from)+' → '+link(e.to);
 const amount=value===undefined?'Native':key==='exclude'?(value===-1?'None':link(value)):key==='blocked'?(value===-1?'None':path(plan.relationships[value])):String(+value.toFixed(3));
 $('#amount').textContent=amount;rangeFill(scrub);
 $('#playLab').textContent=paused?'Play':'Pause';
 const context=s.q.world?', '+JSON.stringify({world:s.q.world,x:s.q.x,z:s.q.z,member:s.member}):'';
 $('#scriptLab').textContent='Reverie.study('+s.number+(value===undefined&&!context?'':', '+String(value))+context+')\nReverie.specimen';
 if(body){
    const b=m.rig.stats;
    $('#facts').textContent=p.name+'\n'+b.joints+' joints · '+b.forks+' forks · '+b.organs+' tips';
    $('#liveFacts').textContent=p.rules.length+' tissue rules · '+p.controller.net.length+' motor cells\n'+
      p.selection.trials.length+' trials · '+p.advance.toFixed(2)+' travel per cycle\n'+
      'Makes '+plan.goods[p.offer].name+'\n\nDrag to turn · Pinch or scroll to zoom';
 }else{
    $('#facts').textContent=members.length+' species · '+flows.length+' links\n'+site.observed+' transfers · '+site.stage+'\n'+site.visits.grazed+' feeds · '+site.visits.rested+' rests';
    $('#liveFacts').textContent=members.map((a,j)=>link(j)+'  '+a.plan.name+'  '+pct(a.energy)+'\n   '+a.task+' · '+plan.goods[a.plan.offer].name+'  '+pct(a.charge[a.plan.offer])).join('\n')+
      '\n\n'+plan.relationships.map((r,i)=>path(r)+'  '+plan.goods[r.offer].name+'  ×'+flows[i].count).join('\n');
 }
 s.last=performance.now()
}
scrub.oninput=()=>adjustStudy(+scrub.value);
$('#resetLab').onclick=()=>{if(study)openStudy(study.number,undefined,study.q.world?study.q:undefined)};
$('#playLab').onclick=toggle;
$('#walkLab').onclick=walkStudy;
$('#nextLab').onclick=()=>openStudy((study.body?0:24)+(study.index+1)%24+1,undefined,study.q.world?study.q:undefined);
$('#browseLab').onclick=()=>drawer(study.body?1:2);
$('#leaveLab').onclick=()=>finishStudy(true);
$('#copyLab').onclick=async e=>{const b=e.currentTarget;b.textContent=await copyText($('#scriptLab').textContent)?'Copied':'Select the code above'};


for(const [k,label] of ['Bodies','Ecology'].entries()){
 const group=document.createElement('optgroup');group.label=label;
 for(let i=k*24;i<(k+1)*24;i++)group.append(new Option(lessons[i][0],i+1));
 $('#changeCase').append(group)
}
$('#changeCase').onchange=e=>openStudy(+e.target.value,undefined,study.q);
function describeRules(){
 const {site,member}=study,p=site.members[member].plan,z=p.pathways;
 const letter=i=>String.fromCharCode(i+65),slot=i=>z.sources[i]??'r'+(i-z.sources.length+1);
 const cells=p.controller.net;
 const signals=['visitor','hunger','light','moisture','energy','stock','pulse','phase','velocity','contact'];
 const words=[p.name,'','Tissue growth','A bud may emit daughters at successive depths. Multiplicity comes before each daughter type.',''];
 p.rules.forEach((rule,i)=>{
    const out=rule.emit.map(h=>h.repeat+'×'+letter(h.into)+(h.alternate!==h.into&&h.repeat>1?'/'+letter(h.alternate):'')).join(' + ');
    words.push(letter(i)+'  →  '+out);
 });
 words.push('','Growth stops at depth '+p.depth+' or '+p.budget+' joints.','', 'Motor inputs');
 cells.forEach((c,i)=>words.push('m'+(i+1)+'  ←  '+signals[c.input]+' + m'+(c.a+1)+' + m'+(c.b+1)));
 words.push('','Resource conversion','',...z.code.map((v,i)=>'r'+(i+1)+' = '+v.op+'('+slot(v.a)+', '+slot(v.b)+(v.op==='blend'||v.op==='limit'?', '+v.weight:'')+')'));
 words.push('','Demand     '+slot(z.demand),'Secretion  '+slot(z.secretion),'Yield      '+slot(z.conversion),'Makes      '+site.plan.goods[p.offer].name);
 $('#lawsHere').textContent=words.join('\n')
}


// The gallery and the offline edition understand the same permalink.
function walkLink(){
 const u=new URL(location.href);
 u.hash='';u.search='';
 const fields=['seed','realm','style','strain','relief','tide','branching','flux','tempo','travel','wind','trip','growth','fireflies','x','z','y','fly','fov','zoom','yaw','tilt'];
 for(const k of fields){
   const x=state[k];
   if(k==='y'&&!state.fly)continue;
   u.searchParams.set(k,typeof x==='number'?+x.toFixed(5):x)
 }
 return u.href
}
$('#shareLand').hidden=location.protocol==='file:';
$('#shareLand').onclick=async()=>report(await copyText(walkLink())?'Link to this view copied':'Clipboard unavailable');
const localFile=location.protocol==='file:';
$$('[data-gallery]').forEach(a=>a.href=localFile?'https://reverie-living-worlds.wesen3000.chatgpt.site/':location.pathname.endsWith('/walk')?'./':'../');
function launchWorld(){
 const params=new URLSearchParams(location.search);
 if(!params.size)return;
 let s;
 try{
    const patch={};
    for(const [k,val] of params){
       if(Object.hasOwn(limits,k))patch[k]=Number(val);
       else if(k==='style')patch[k]=val;
       else if(k==='fly')patch[k]=val==='true'
    }
    const safe=normalize(patch);
    const realm=safe.realm??0;
    s=recipe(realm,safe.seed,safe)
 }catch{return}
 tune(s);if(!engine||failed)return;
 const number=Number(params.get('study'));
 const tab=['worlds','bodies','ecology'].indexOf(params.get('tab'));
 if(tab>=0){drawer(tab);return}
 if(Number.isInteger(number)&&number>0&&number<=48)openStudy(number);
 else if(params.has('colony')){
   const q=cases.find(c=>c.realm===s.realm&&c.number===Number(params.get('colony')));
   if(q){openStudy(1+cases.indexOf(q));walkStudy()}
 }
}

