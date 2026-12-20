
// A production rewrites a bud into a piece of tissue and zero or more
// new buds. Rules can be recursive, mutually recursive, or asymmetric.
// No anatomical part names occur in this interpreter.
function develop(rules,limit,depth){
 const nodes=[],queue=[{parent:-1,type:0,level:0,energy:1,phase:0,turn:0,tilt:0,at:0,hand:1}];
 while(queue.length&&nodes.length<limit){
    const b=queue.shift(),h=rules[b.type],i=nodes.length;
    const n={...b,i,len:h.length*b.energy,w:h.width*b.energy,children:[]};
    nodes.push(n);if(b.parent>=0)nodes[b.parent].children.push(i);
    if(b.level>=depth||b.energy<h.cut)continue;
    for(let op of h.emit){
       if(b.level>op.until||b.level%op.mod!==op.when)continue;
       for(let j=0;j<op.repeat;j++){
          const f=j/max(op.repeat,1),flip=op.mirror&&j%2===1?-1:1;
          queue.push({parent:i,type:j%2===0?op.into:op.alternate,level:b.level+1,
            energy:b.energy*op.shrink*(1-f*op.fade),turn:op.bearing+op.arc*f+op.roll*b.level,
            tilt:op.tilt+op.bend*sin(f*TAU+op.roll*b.level),
            at:op.at+f*op.spread,phase:b.phase+f*op.delay+op.beat,hand:b.hand*flip})
       }
    }
 }
 return nodes
}
// Matrices laid out as [joint position, local X, Y, Z]. The same forward
// kinematics and reaction solver are used for selection and for live motion.
function tissueFrame(p){
 const l=p.nodes.length*12;
 return {m:new Float64Array(l),old:new Float64Array(l),phase:0,cells:new Float64Array(12),
   jointAngles:new Float64Array(p.nodes.length*2),work:0,weight:0,initialized:false,low:0,high:0,dx:0,dz:0,yaw:0,energy:0}
}
function articulate(p,f,dt,inputs,elapsed){
 const ctrl=p.controller,net=ctrl.net,out=f.cells;
 f.phase+=dt*ctrl.freq;
 const filter=elapsed!==undefined&&f.initialized;
 const response=filter?1-Math.exp(-elapsed*2.34):1,bend=filter?1-Math.exp(-elapsed*3.06):1;
 for(let j=0;j<net.length;j++){
   const a=net[j],v=inputs[a.input]*a.gain;
   const z=a.wave?sin(f.phase*a.wave+a.phase+v):v;
   out[j]=mix(out[j],Math.tanh(z+out[a.a]*a.wa+out[a.b]*a.wb),response)
 }
 const m=f.m,o=f.old;let low=Infinity,high=-Infinity,energy=0;
 for(let b of p.nodes){
   const i=b.i*12,h=p.rules[b.type],motor=ctrl.motor[b.type],parent=b.parent*12;
   const sign=b.hand;
   const osc=f.phase*motor.rate+motor.offset+motor.lag*b.level+b.phase*ctrl.scatter;
   const load=.96+.58*out[motor.feedback];
   const pulse=sin(osc+out[motor.sensor]*motor.mod);
   const swing=pulse*motor.amp*sign*load;
   let a=b.turn+motor.yaw*cos(osc+motor.skew)*sign+motor.torque*out[motor.sensor];
   let pitch=b.tilt+swing+out[motor.axis]*motor.gain;
   if(parent<0){a=p.spin+.18*swing;pitch=p.pitch+.25*swing}
   // A joint cannot snap when a receptor flips or a transfer occurs.
   if(elapsed!==undefined){
      const j=b.i*2,q=f.jointAngles;
      if(filter){
         const limit=elapsed*(.255+min(1.46,dt/max(.001,elapsed))*1.08);
         a=q[j]+sat((a-q[j])*bend,-limit,limit);
         pitch=q[j+1]+sat((pitch-q[j+1])*bend,-limit,limit)
      }
      q[j]=a;q[j+1]=pitch
   }
   const u=cos(a),v=sin(a),c=cos(pitch),s=sin(pitch);
   if(parent>=0){
      const L=p.nodes[b.parent].len*b.at;
      for(let j=0;j<3;j++){
        const x=m[parent+3+j],y=m[parent+6+j],z=m[parent+9+j],q=x*u+z*v;
        m[i+j]=m[parent+j]+L*y;
        m[i+3+j]=q*c-y*s;m[i+6+j]=q*s+y*c;m[i+9+j]=z*u-x*v
      }
   }else{
      m[0]=-b.len*.45*u*s;m[1]=-b.len*.45*c;m[2]=-b.len*.45*v*s;
      m[3]=u*c;m[4]=-s;m[5]=v*c;m[6]=u*s;m[7]=c;m[8]=v*s;m[9]=-v;m[10]=0;m[11]=u
   }
   const tip=m[i+1]+m[i+7]*b.len,margin=b.w*max(.42,h.flat);
   low=min(low,tip-margin,m[i+1]-margin);high=max(high,tip+margin,m[i+1]+margin);
   energy+=abs(swing)*b.len
 }
 f.low=low;f.high=high;f.energy=energy;
 let dx=0,dz=0,weight=.0001,torque=0;
 for(let b of p.nodes){
    const i=b.i*12,h=p.rules[b.type],l=b.len;
    const x=m[i]+m[i+6]*l,y=m[i+1]+m[i+7]*l,z=m[i+2]+m[i+8]*l;
    const vx=x-o[i]-o[i+6]*l,vy=y-o[i+1]-o[i+7]*l,vz=z-o[i+2]-o[i+8]*l;
    const gap=max(0,y-low-b.w*max(.42,h.flat));
    // Contact traction and drag are different physical constraints. A low
    // contacting tip resists slipping. A broad moving surface resists flow
    // across its local normal much more than parallel flow.
    const traction=1/(1+gap*gap*64)*h.grip;
    const normal=vx*m[i+3]+vy*m[i+4]+vz*m[i+5];
    const drag=b.w*l*(1+abs(normal)*7)*h.sail;
    const c=(1-p.lift)*traction+p.lift*drag*.13;
    const d=p.lift*drag;
    const fx=-vx*c-normal*m[i+3]*d,fz=-vz*c-normal*m[i+5]*d;
    dx+=fx;dz+=fz;weight+=c+d;torque+=fx*z-fz*x
 }
 f.dx=f.initialized?dx/weight:0;f.dz=f.initialized?dz/weight:0;
 f.yaw=f.initialized?torque/weight:0;f.initialized=true;
 o.set(m)
}
const quietInputs=[0,0,0,0,0,0,0,0,0,0];
// Select a motor network by measuring travel over a cycle. Perturb the
// strongest controller and re-test it on the actual generated morphology.
function fitController(p,seed,rounds=6){
 const rand=random(seed),R=(a,b)=>a+rand()*(b-a),N=n=>floor(rand()*n);
 function candidate(){
   const count=4+N(7),net=[];
   for(let j=0;j<count;j++)net.push({a:N(count),b:N(count),wa:R(-.88,.88),wb:R(-.72,.72),
      wave:N(4)?0:1+N(2),phase:R(-3,3),input:N(10),gain:R(-2.6,2.6)});
   const motor=p.rules.map((h,i)=>({axis:N(count),feedback:N(count),sensor:N(count),
     offset:R(0,TAU),lag:R(-2.4,2.4),rate:N(5)?1:2,amp:R(.072,.53),torque:R(-.32,.32),
     yaw:R(.035,.54),skew:R(-1.1,1.1),mod:R(-1.34,1.34),gain:R(-.46,.46)}));
   return {net,motor,scatter:R(-1.83,1.83),freq:R(1.88,4.82)}
 }
 let winner,score=-Infinity,baseScore=0,fit=[];
 for(let k=0;k<rounds;k++){
    let c=candidate();
    if(k>1&&k%2){
       c={...winner,motor:winner.motor.map((u,j)=>rand()>.68?c.motor[j]:{...u,
          offset:u.offset+R(-.56,.56),lag:u.lag+R(-.62,.62),yaw:sat(u.yaw+R(-.2,.2),.01,.62)})}
    }
    p.controller=c;
    const f=tissueFrame(p);let dx=0,dz=0,effort=0,extent=.2;
    for(let j=0;j<=18;j++){
      articulate(p,f,TAU/(18*c.freq),quietInputs);
      dx+=f.dx;dz+=f.dz;effort+=f.energy;
      if(j%5===0)for(let b of p.nodes){
         const i=b.i*12,m=f.m;
         extent=max(extent,hypot(m[i]+b.len*m[i+6],m[i+1]+b.len*m[i+7],m[i+2]+b.len*m[i+8])+b.w)
      }
    }
    const travel=hypot(dx,dz),value=travel/(extent+.012*effort);
    fit.push(value);if(k===0)baseScore=value;
    if(value>score){winner=c;score=value;p.reach=extent;p.bearing=Math.atan2(dx,dz);p.advance=travel}
 }
 p.controller=winner;p.selection={fitness:score,initial:baseScore,trials:fit};
 p.scale=p.size/max(.46,p.reach);
}
// A small reaction economy. Each pigment is a resource. Each reaction
// transforms environmental supply and another organism's waste into tissue.
function generateBody(s,k,palette,environment,branching,input,output,abundance){
 const q=random(s),R=(a,b)=>a+q()*(b-a),N=(a,b)=>floor(R(a,b+1)),P=list=>list[N(0,list.length-1)],Y=chance=>q()<chance;
 const pi=Math.PI;
 let depth=N(3,6),budget=N(14,24)+floor(15*branching),nodes,rules;
 for(let attempt=0;attempt<8;attempt++){
    const types=N(3,6),radiate=N(2,7),scale=R(.84,1.21);
    rules=[];
    for(let j=0;j<types;j++){
       const emit=[],start=j===0,shape=q();
       const length=start?R(.41,1.11):R(.32,1.06);
       const width=start?R(.19,.47):R(.04,.29);
       const nProd=start?N(1,3):N(1,Y(.22+.67*branching)?3:2);
       const h={length,width,flat:R(.37,1.51),exponent:R(.36,1.66),waist:R(-.46,.39),flare:R(-.46,.69),lobes:N(2,8),
           seam:R(.011,.22),spin:R(-1.41,1.41),tilt:R(-.22,.22),spines:N(0,6),sail:R(.56,3.3),
           rim:R(.03,1.42),grip:R(.16,2.79),density:R(.16,1.51),cut:R(.15,.53),
           ocelli:q(),filaments:N(0,5),veins:N(1,7),lattice:Y(.21),emit};
       rules.push(h);
       for(let a=0;a<nProd;a++){
          const core=start&&a===0,sym=core&&Y(.63);
          const repeat=core?P([1,2,radiate,radiate]):P([1,1,2,Y(.37*branching)?N(3,5):1]);
          const into=N(0,types-1),mod=start?1:P([1,1,1,2,3]);
          const at=core?R(.47,1):R(.21,.94);
          emit.push({into,alternate:Y(.83)?into:N(0,types-1),repeat,at,spread:R(-.18,1-at),
            tilt:core&&repeat===1?R(-.7,.76):R(.19,2.83),bend:R(-.56,.56),bearing:R(0,TAU),
            arc:sym||repeat===2?TAU:R(1.47,TAU),mirror:Y(.71),roll:R(-2.33,2.33),delay:R(-5,5),beat:R(-2.6,2.6),
            until:N(1,depth+1),shrink:R(.57,.94)*scale,fade:Y(.5)?.03:R(.09,.47),mod,when:N(0,mod-1)})
       }
    }
    nodes=develop(rules,budget,depth);
    if(nodes.length>=9&&nodes.some(b=>b.children.length>1))break
 }
 const total=nodes.reduce((a,b)=>a+b.len*b.w*b.w,0),mass=nodes.reduce((a,b)=>a+b.len*b.w*b.w*rules[b.type].density,0);
 const lift=smooth((1.19-mass/total+environment.humidity*.23+(k?.36:0))/.83);
 const prefix=PREFIXES,suffix=ENDING;
 const root=P(prefix),last=P(suffix);
 const limbs=nodes.filter(b=>!b.children.length);
 const name=root+(last===root.toLowerCase()?'bloom':last)+' '+P(lift>.59?['drifter','kite','sailer','mantle','veil']:['crawler','weaver','wader','treader','rover']);
 const tint=P([palette.petal,palette.flower,palette.straw,palette.mint,palette.wood,palette.stone,GOODS[output].color]);
 const main=paint(P([palette.moss,palette.foam,palette.stone,palette.barkHi,palette.wood,palette.petal]),tint,R(.17,.63));
 const skin={ink:paint(palette.dark,palette.wine,.37),main,tip:paint(tint,GOODS[output].color,.24),
   band:paint(palette.wine,main,.47),milk:paint('#fff3d8',main,.18),light:GOODS[output].color};
 const p={s,k,nodes,rules,depth,budget,name,lift,skin,pitch:R(-2,2),spin:R(0,TAU),
    size:k?R(.46,.97):R(1.16,1.93),phase:R(0,TAU),
    synapses:Array.from({length:4},()=>N(0,3)),buoy:R(.65,1.8),stiff:R(.4,2.6),
    exchangeAt:limbs[N(0,limbs.length-1)].i,
    needs:input,offer:output,pathways:pathways(s,input,output),
    reaction:{catalyst:N(0,2),rate:R(.06,.22),cost:R(.51,1.29),yield:R(.74,1.41),production:R(.105,.24),initial:R(.38,.99),threshold:R(.12,.38)},
    sensation:{range:R(2.6,6.3),gain:R(-2.4,2.4),field:R(.08,.71),drag:R(.73,2.1),turn:R(-.76,.76),spread:R(.74,2.15),sense:N(0,5),alert:R(-1.2,1.2)},
    tissue:rules.map(()=>({intake:P(input),turn:R(-.84,.84),swelling:R(.12,.71),response:R(.18,.92)}))
 };
 // Keep the secretion, palette and motor seeds stable across detail levels.
 // Allocate most of the mass to the mantle and only a few accent tissues.
 const shape=random(s^0x8203);
 p.budget=5+floor(4*shape()+branching*(6+shape()*8));
 p.depth=min(depth,3+floor(3*branching));
 for(let [i,h] of rules.entries()){
    if(!i){h.length+=.21;h.width=.28+h.width*.54}
    else{h.width=.021+.72*h.width;h.seam*=.61}
    h.spines=h.spines>4?1:0;
    h.rim*=.68;h.filaments=h.filaments>3?1:0;
    h.lattice=h.lattice&&i>0;
    for(let e of h.emit){
       e.repeat=min(e.repeat,i?2:4);e.shrink*=.91;
       if(e.into===0&&i)e.into=1;
    }
 }
 p.nodes=develop(rules,p.budget,p.depth);
 const free=p.nodes.filter(n=>!n.children.length);
 p.exchangeAt=free[floor(shape()*free.length)].i;
 p.support={pairs:lift<.54?1+floor(2.7*shape()):0,advance:.22+.17*shape(),base:.21+.16*shape(),
   span:.35+.29*shape(),bulk:.023*shape(),upper:.42+.13*shape(),lower:.5+.15*shape(),
   offset:.33+.26*shape(),duty:.55+.13*shape(),knee:shape()*1.5-.75};
 fitController(p,s^0xd65ac3);
 return p
}


// A generated acyclic expression graph. The inputs carry last-step state,
// making hormone-mediated feedback possible without an algebraic loop.
// Instructions address only earlier registers. All outputs are bounded.
function pathways(seed,inputs,product){
 const q=random(seed^0x9a71173),int=n=>floor(q()*n),choose=a=>a[int(a.length)];
 const sources=['light','water','air','energy','proximity','motion',...inputs.map(i=>GOODS[i].name),GOODS[product].name];
 const ops=['and','or','inhibit','blend','difference','limit'],code=[];
 let slot=sources.length;
 const add=(op,a,b)=>{
   code.push({op,a,b,weight:+(.12+.76*q()).toFixed(4)});
   return slot++
 };
 const from=()=>int(slot);
 const reg=()=>add(choose(ops),from(),from());
 const digestion=inputs.map((id,i)=>add(choose(ops),6+i,reg()));
 const release=add(choose(ops),int(3),reg());
 for(let i=int(4);i>=0;i--)reg();
 const conversion=reg(),demand=reg(),secretion=reg();
 return {sources,code,release,conversion,demand,secretion,digestion}
}
function metabolize(a,light,wet,air){
 const {plan:p,registers:x,charge:A}=a,{code}=p.pathways;
 x[0]=light;x[1]=wet;x[2]=air;x[3]=a.energy;x[4]=a.near;x[5]=sat(a.drive);
 let j=6;
 for(let i of p.needs)x[j++]=A[i];
 x[j++]=A[p.offer];
 for(const u of code){
    const l=x[u.a],r=x[u.b];
    switch(u.op){
      case 'and':x[j]=l*r;break;
      case 'or':x[j]=1-(1-l)*(1-r);break;
      case 'inhibit':x[j]=l*(1-r);break;
      case 'blend':x[j]=mix(l,r,u.weight);break;
      case 'difference':x[j]=abs(l-r);break;
      case 'limit':x[j]=smooth(.5+(l-r)/(u.weight+.13));break;
    }
    j++
 }
 return x
}

